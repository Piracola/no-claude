// B2 回归：历史采集的纯函数和写文件流程，全部用固定样本模拟，不联网、不推送。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  QUERY, QUERY_VERSION, HISTORY_SCHEMA, SNAPSHOT_FILE, HISTORY_FILE,
  isoSeconds, readTotal, fetchTotal, buildPoint, upsertPoint, hourKey,
  validateHistory, parseHistory, serializeHistory, parseSnapshot, serializeSnapshot,
  computeEvidence, refreshEvidence, run, checkRepo
} from '../.github/scripts/update-total.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

/* ---------- 固定样本 ---------- */
const SNAP = {
  generatedAt: '2026-12-20T09:22:00Z',
  query: QUERY,
  total: 100,
  totalAt: '2026-12-20T15:00:00Z',
  fetched: 4,
  repos: [
    { n: 'alice/one', o: 'alice', ot: 'User', v: 1 },
    { n: 'Alice/two', o: 'Alice', ot: 'User', v: 1 },
    { n: 'bob/three', o: 'bob', ot: 'Organization', v: 0 },
    { n: 'carol/four', o: 'carol', ot: 'User', v: null }
  ]
};
const snapText = serializeSnapshot(SNAP);
const emptyHist = serializeHistory({ schema: HISTORY_SCHEMA, points: [] });
const EVIDENCE = { sampleSize: 4, checked: 3, keywordMatches: 2, ownerCount: 1, unconfirmed: 1, unchecked: 1, checkedAt: null, methodVersion: null };

function fakeIo(files) {
  const store = new Map(Object.entries(files));
  return {
    store,
    readFile(p) { if (!store.has(p)) throw new Error('ENOENT ' + p); return store.get(p); },
    writeFile(p, d) { store.set(p, d); },
    rename(a, b) { if (!store.has(a)) throw new Error('ENOENT ' + a); store.set(b, store.get(a)); store.delete(a); },
    exists(p) { return store.has(p); },
    remove(p) { store.delete(p); }
  };
}

function okRes(total, extra) {
  return {
    ok: true, status: 200, headers: { get: () => null },
    json: async () => Object.assign({ total_count: total, incomplete_results: false }, extra || {})
  };
}

function errRes(status, headers) {
  return { ok: false, status, headers: { get: (n) => (headers || {})[n] || null }, json: async () => ({}) };
}

function queueFetch(items) {
  const seen = [];
  const fn = async (url, init) => {
    seen.push({ url, init });
    const item = items[Math.min(seen.length - 1, items.length - 1)];
    if (item instanceof Error) throw item;
    return item;
  };
  fn.seen = seen;
  return fn;
}

function freshFiles() { return { [SNAPSHOT_FILE]: snapText, [HISTORY_FILE]: emptyHist }; }
function runAt(io, at, fetchImpl) {
  return run({ io, fetchImpl, now: () => new Date(at), log: () => {} });
}
function pointsOf(io) { return parseHistory(io.readFile(HISTORY_FILE)).points; }
function assertUntouched(io, before) {
  assert.deepEqual([...io.store.entries()].sort(), Object.entries(before).sort());
}

/* ---------- 取数校验 ---------- */
test('readTotal 只认完整的正整数总数，0 命中一律不收', () => {
  assert.equal(readTotal({ total_count: 0, incomplete_results: false }).reason, 'empty-total');
  assert.deepEqual(readTotal({ total_count: 3538, incomplete_results: false }), { ok: true, total: 3538 });
  assert.equal(readTotal({ total_count: 3538, incomplete_results: true }).reason, 'incomplete');
  assert.equal(readTotal({ total_count: 3538 }).reason, 'incomplete');
  assert.equal(readTotal({ incomplete_results: false }).reason, 'bad-total');
  assert.equal(readTotal({ total_count: '3538', incomplete_results: false }).reason, 'bad-total');
  assert.equal(readTotal({ total_count: 12.5, incomplete_results: false }).reason, 'bad-total');
  assert.equal(readTotal({ total_count: -1, incomplete_results: false }).reason, 'bad-total');
  assert.equal(readTotal(null).reason, 'bad-payload');
});

test('fetchTotal 区分限流、HTTP 错误、断网和坏 JSON', async () => {
  const ok = await fetchTotal(queueFetch([okRes(7)]), {});
  assert.deepEqual(ok, { ok: true, total: 7 });

  const limited = await fetchTotal(queueFetch([errRes(429, { 'x-ratelimit-reset': '1795213200' })]), {});
  assert.equal(limited.ok, false);
  assert.equal(limited.reason, 'rate-limited');
  assert.equal(limited.retryAt, isoSeconds(new Date(1795213200 * 1000)));

  assert.equal((await fetchTotal(queueFetch([errRes(403)]), {})).reason, 'rate-limited');
  assert.equal((await fetchTotal(queueFetch([errRes(500)]), {})).reason, 'http-500');
  assert.equal((await fetchTotal(queueFetch([new Error('offline')]), {})).reason, 'network');
  const badJson = { ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new Error('bad'); } };
  assert.equal((await fetchTotal(queueFetch([badJson]), {})).reason, 'bad-json');
});

test('fetchTotal 只在有令牌时带 Authorization，查询条件原样编码', async () => {
  const f1 = queueFetch([okRes(1)]);
  await fetchTotal(f1, {});
  assert.equal(f1.seen[0].init.headers.Authorization, undefined);
  assert.ok(f1.seen[0].url.includes(encodeURIComponent(QUERY)));
  const f2 = queueFetch([okRes(1)]);
  await fetchTotal(f2, { token: 'x' });
  assert.equal(f2.seen[0].init.headers.Authorization, 'Bearer x');
});

/* ---------- 采样点 ---------- */
test('hourKey 取到 UTC 小时', () => {
  assert.equal(hourKey('2026-12-20T15:01:27Z'), '2026-12-20T15');
  assert.equal(hourKey('2026-12-20T23:59:59Z'), '2026-12-20T23');
});

test('buildPoint 没有关联明细时，明细字段留空', () => {
  const p = buildPoint({ observedAt: '2026-12-21T00:17:05Z', total: 5 });
  assert.deepEqual(p, {
    observedAt: '2026-12-21T00:17:05Z', query: QUERY, queryVersion: QUERY_VERSION, readmeTotal: 5,
    snapshotAt: null, sampleSize: null, keywordMatches: null, ownerCount: null, checkedAt: null, methodVersion: null
  });
});

test('同一小时重跑只留最后一次成功采样', () => {
  const a = buildPoint({ observedAt: '2026-12-21T00:17:05Z', total: 10 });
  const b = buildPoint({ observedAt: '2026-12-21T00:41:00Z', total: 12 });
  const next = upsertPoint([a], b);
  assert.equal(next.length, 1);
  assert.equal(next[0].observedAt, '2026-12-21T00:41:00Z');
  assert.equal(next[0].readmeTotal, 12);
});

test('下一小时数值不变也记新点，数量减少如实记，跨日不合并', () => {
  let pts = [];
  pts = upsertPoint(pts, buildPoint({ observedAt: '2026-12-21T00:17:00Z', total: 10 }));
  pts = upsertPoint(pts, buildPoint({ observedAt: '2026-12-21T01:17:00Z', total: 10 }));
  pts = upsertPoint(pts, buildPoint({ observedAt: '2026-12-21T02:17:00Z', total: 8 }));
  pts = upsertPoint(pts, buildPoint({ observedAt: '2026-12-22T00:17:00Z', total: 8 }));
  assert.deepEqual(pts.map((p) => [p.observedAt, p.readmeTotal]), [
    ['2026-12-21T00:17:00Z', 10],
    ['2026-12-21T01:17:00Z', 10],
    ['2026-12-21T02:17:00Z', 8],
    ['2026-12-22T00:17:00Z', 8]
  ]);
});

test('换口径后同小时可以并存，按时间排序', () => {
  const v1 = buildPoint({ observedAt: '2026-12-21T00:17:00Z', total: 10, queryVersion: 1 });
  const v2 = buildPoint({ observedAt: '2026-12-21T00:20:00Z', total: 9, queryVersion: 2, query: 'NO CLAUDE in:readme' });
  const pts = upsertPoint(upsertPoint([], v1), v2);
  assert.equal(pts.length, 2);
  assert.deepEqual(pts.map((p) => p.queryVersion), [1, 2]);
  assert.equal(validateHistory({ schema: HISTORY_SCHEMA, points: pts }).length, 0);
});

test('validateHistory 拦重复、乱序、零值以外的坏总数和坏时间', () => {
  const good = buildPoint({ observedAt: '2026-12-21T00:17:00Z', total: 10 });
  assert.deepEqual(validateHistory({ schema: HISTORY_SCHEMA, points: [good] }), []);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [good, good] }).length > 0);
  const later = buildPoint({ observedAt: '2026-12-21T01:17:00Z', total: 11 });
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [later, good] }).length > 0);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [Object.assign({}, good, { readmeTotal: null })] }).length > 0);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [Object.assign({}, good, { readmeTotal: 0 })] }).length > 0);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [Object.assign({}, good, { readmeTotal: -1 })] }).length > 0);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [Object.assign({}, good, { readmeTotal: 1.5 })] }).length > 0);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA, points: [Object.assign({}, good, { observedAt: '2026-12-21 00:17' })] }).length > 0);
  assert.ok(validateHistory({ schema: 99, points: [good] }).length > 0);
  assert.ok(validateHistory({ schema: HISTORY_SCHEMA }).length > 0);
});

test('历史文件序列化后能原样读回', () => {
  const hist = { schema: HISTORY_SCHEMA, points: [buildPoint({ observedAt: '2026-12-21T00:17:00Z', total: 10, evidence: EVIDENCE, snapshotAt: SNAP.generatedAt })] };
  const text = serializeHistory(hist);
  assert.ok(text.startsWith('window.MITNC_HISTORY = {'));
  assert.deepEqual(parseHistory(text), hist);
  assert.deepEqual(parseHistory(serializeHistory({ schema: HISTORY_SCHEMA, points: [] })), { schema: HISTORY_SCHEMA, points: [] });
});

/* ---------- 写文件流程 ---------- */
test('成功一次：更新总数和抽查口径，写入一个采样点，不留临时文件', async () => {
  const io = fakeIo(freshFiles());
  const r = await runAt(io, '2026-12-21T00:17:05Z', queueFetch([okRes(120)]));
  assert.equal(r.ok, true);
  assert.equal(r.changed, true);
  assert.equal(r.total, 120);
  const snap = parseSnapshot(io.readFile(SNAPSHOT_FILE));
  assert.equal(snap.total, 120);
  assert.equal(snap.totalAt, '2026-12-21T00:17:05Z');
  assert.deepEqual(snap.evidence, EVIDENCE);
  assert.deepEqual(pointsOf(io), [{
    observedAt: '2026-12-21T00:17:05Z', query: QUERY, queryVersion: 1, readmeTotal: 120,
    snapshotAt: '2026-12-20T09:22:00Z', sampleSize: 4, keywordMatches: 2, ownerCount: 1,
    checkedAt: null, methodVersion: null
  }]);
  assert.equal(io.exists(SNAPSHOT_FILE + '.tmp'), false);
  assert.equal(io.exists(HISTORY_FILE + '.tmp'), false);
});

test('同小时重跑、下一小时数值不变、跨日、数量减少：历史不重复也不丢点', async () => {
  const io = fakeIo(freshFiles());
  await runAt(io, '2026-12-21T00:17:05Z', queueFetch([okRes(120)]));
  await runAt(io, '2026-12-21T00:41:00Z', queueFetch([okRes(130)]));
  assert.equal(pointsOf(io).length, 1);
  assert.equal(pointsOf(io)[0].readmeTotal, 130);
  await runAt(io, '2026-12-21T01:17:05Z', queueFetch([okRes(130)]));
  await runAt(io, '2026-12-21T23:17:05Z', queueFetch([okRes(90)]));
  await runAt(io, '2026-12-22T00:17:05Z', queueFetch([okRes(90)]));
  assert.deepEqual(pointsOf(io).map((p) => [p.observedAt, p.readmeTotal]), [
    ['2026-12-21T00:41:00Z', 130],
    ['2026-12-21T01:17:05Z', 130],
    ['2026-12-21T23:17:05Z', 90],
    ['2026-12-22T00:17:05Z', 90]
  ]);
  assert.equal(validateHistory(parseHistory(io.readFile(HISTORY_FILE))).length, 0);
  assert.equal(parseSnapshot(io.readFile(SNAPSHOT_FILE)).total, 90);
});

test('不完整响应、限流、断网、HTTP 错误、坏 JSON、缺字段：一律不写文件，历史留缺口', async () => {
  const cases = [
    ['incomplete', okRes(999, { incomplete_results: true })],
    ['rate-limited', errRes(429, { 'x-ratelimit-reset': '1795213200' })],
    ['network', new Error('offline')],
    ['http-503', errRes(503)],
    ['bad-json', { ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new Error('bad'); } }],
    ['bad-total', okRes(undefined)],
    ['empty-total', okRes(0)]
  ];
  for (const [reason, response] of cases) {
    const before = freshFiles();
    const io = fakeIo(before);
    const r = await runAt(io, '2026-12-21T00:17:05Z', queueFetch([response]));
    assert.equal(r.ok, false, reason);
    assert.equal(r.reason, reason);
    assert.equal(r.changed, false);
    assertUntouched(io, before);
  }
});

test('限流之后恢复：只补上恢复那一小时，失败的小时不补零', async () => {
  const io = fakeIo(freshFiles());
  await runAt(io, '2026-12-21T00:17:05Z', queueFetch([okRes(120)]));
  await runAt(io, '2026-12-21T01:17:05Z', queueFetch([errRes(403)]));
  assert.equal(pointsOf(io).length, 1);
  const r = await runAt(io, '2026-12-21T02:17:05Z', queueFetch([okRes(121)]));
  assert.equal(r.ok, true);
  assert.deepEqual(pointsOf(io).map((p) => [p.observedAt, p.readmeTotal]), [
    ['2026-12-21T00:17:05Z', 120],
    ['2026-12-21T02:17:05Z', 121]
  ]);
  assert.ok(pointsOf(io).every((p) => Number.isInteger(p.readmeTotal) && p.readmeTotal > 0));
});

test('校验没通过时清掉临时文件，不给下一次 --check 留尾巴', async () => {
  const io = fakeIo(freshFiles());
  const realRead = io.readFile;
  io.readFile = (p) => (p.endsWith('.tmp') ? '被改坏了' : realRead(p));
  await assert.rejects(runAt(io, '2026-12-21T00:17:05Z', queueFetch([okRes(120)])), /临时文件内容对不上/);
  assert.equal(io.exists(SNAPSHOT_FILE + '.tmp'), false);
  assert.equal(io.exists(HISTORY_FILE + '.tmp'), false);
  assert.equal(parseSnapshot(io.readFile(SNAPSHOT_FILE)).total, 100);
});

test('写临时文件失败时旧文件原样保留', async () => {
  const before = freshFiles();
  const io = fakeIo(before);
  io.writeFile = () => { throw new Error('磁盘满了'); };
  await assert.rejects(runAt(io, '2026-12-21T00:17:05Z', queueFetch([okRes(120)])), /磁盘满了/);
  assertUntouched(io, before);
});

test('已有历史文件不合格时，先报错，不动任何文件', async () => {
  const dup = serializeHistory({ schema: HISTORY_SCHEMA, points: [
    buildPoint({ observedAt: '2026-12-21T00:17:00Z', total: 10 }),
    buildPoint({ observedAt: '2026-12-21T00:41:00Z', total: 11 })
  ] });
  const before = { [SNAPSHOT_FILE]: snapText, [HISTORY_FILE]: dup };
  const io = fakeIo(before);
  await assert.rejects(runAt(io, '2026-12-21T01:17:05Z', queueFetch([okRes(120)])), /历史文件有问题/);
  assertUntouched(io, before);
});

test('refreshEvidence 只加抽查口径，重复跑不再改动', () => {
  const io = fakeIo(freshFiles());
  const first = refreshEvidence({ io });
  assert.equal(first.changed, true);
  assert.deepEqual(parseSnapshot(io.readFile(SNAPSHOT_FILE)).evidence, EVIDENCE);
  const text = io.readFile(SNAPSHOT_FILE);
  assert.equal(refreshEvidence({ io }).changed, false);
  assert.equal(io.readFile(SNAPSHOT_FILE), text);
});

test('computeEvidence 保留已有的核验时间和规则版本', () => {
  const ev = computeEvidence(SNAP.repos, { checkedAt: '2026-12-25T00:00:00Z', methodVersion: 'kw-1' });
  assert.equal(ev.checkedAt, '2026-12-25T00:00:00Z');
  assert.equal(ev.methodVersion, 'kw-1');
  assert.deepEqual(computeEvidence([], undefined), {
    sampleSize: 0, checked: 0, keywordMatches: 0, ownerCount: 0, unconfirmed: 0, unchecked: 0,
    checkedAt: null, methodVersion: null
  });
});

/* ---------- 发布前检查 ---------- */
test('checkRepo 能挑出坏历史、残留临时文件和令牌', () => {
  const clean = fakeIo(freshFiles());
  assert.deepEqual(checkRepo({ io: clean, files: [SNAPSHOT_FILE, HISTORY_FILE] }), []);

  const badHist = fakeIo({ [SNAPSHOT_FILE]: snapText, [HISTORY_FILE]: 'window.MITNC_HISTORY = {"schema":1,"points":[{"observedAt":"x"}]};' });
  assert.ok(checkRepo({ io: badHist, files: [] }).length > 0);

  const tmp = fakeIo(Object.assign(freshFiles(), { [HISTORY_FILE + '.tmp']: 'x' }));
  assert.ok(checkRepo({ io: tmp, files: [] }).some((p) => p.includes('临时文件')));

  const leak = fakeIo(Object.assign(freshFiles(), { 'js/app.js': 'const h = { Authorization: "Bearer abcdef1234567890abcdef" };' }));
  const problems = checkRepo({ io: leak, files: ['js/app.js'] });
  assert.equal(problems.length, 1);
  assert.ok(problems[0].includes('js/app.js') && problems[0].includes('令牌'));

  const badEvidence = fakeIo({
    [SNAPSHOT_FILE]: serializeSnapshot(Object.assign({}, SNAP, { evidence: { sampleSize: 4, checked: 'x' } })),
    [HISTORY_FILE]: emptyHist
  });
  assert.ok(checkRepo({ io: badEvidence, files: [] }).some((p) => p.includes('evidence')));

  const zeroTotal = fakeIo({
    [SNAPSHOT_FILE]: serializeSnapshot(Object.assign({}, SNAP, { total: 0 })),
    [HISTORY_FILE]: emptyHist
  });
  assert.ok(checkRepo({ io: zeroTotal, files: [] }).some((p) => p.includes('total')));
});

test('仓库里的快照、历史序列和脚本都通过发布前检查', () => {
  const io = {
    readFile: (p) => read(p),
    writeFile: () => { throw new Error('测试不写文件'); },
    rename: () => { throw new Error('测试不写文件'); },
    exists: (p) => fs.existsSync(new URL(p, root))
  };
  const files = [
    'index.html', 'robots.txt', 'README.md', 'css/style.css',
    'js/data.js', 'js/i18n.js', 'js/app.js', 'js/memes.js',
    'data/history.js', 'data/verified.json', 'data/repos.raw.json',
    '.github/scripts/update-total.mjs', '.github/workflows/pages.yml'
  ];
  assert.deepEqual(checkRepo({ io, files }), []);
});

test('仓库里的历史序列有序、不重复，补录的两个点都在，最后一点和当前快照对得上', () => {
  const hist = parseHistory(read('data/history.js'));
  assert.equal(hist.schema, HISTORY_SCHEMA);
  assert.deepEqual(validateHistory(hist), []);
  assert.ok(hist.points.length >= 2);
  const snap = parseSnapshot(read('js/data.js'));
  const last = hist.points[hist.points.length - 1];
  assert.equal(last.observedAt, snap.totalAt);
  assert.equal(last.readmeTotal, snap.total);
  assert.equal(last.snapshotAt, snap.generatedAt);
  assert.equal(last.sampleSize, snap.evidence.sampleSize);
  assert.equal(last.keywordMatches, snap.evidence.keywordMatches);
  assert.equal(last.ownerCount, snap.evidence.ownerCount);
  const seen = hist.points.map((p) => p.observedAt + ' ' + p.readmeTotal);
  assert.ok(seen.includes('2026-12-20T14:57:30Z 3524'), seen.join(' / '));
  assert.ok(seen.includes('2026-12-20T15:01:27Z 3538'), seen.join(' / '));
});
