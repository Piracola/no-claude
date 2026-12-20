// B6 发现渠道：口径登记、区间划分、按仓库去重、人工补录。全部用固定样本和 mock fetch，不联网。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  DISCOVERY_FILE, DISCOVERY_SCHEMA, SEARCH_MAX, PER_PAGE, CHANNELS, EPOCH,
  channelById, parseDiscovery, serializeDiscovery, validateDiscovery,
  initialRange, splitRange, queryFor, parseSearch, normalizeItem, planRanges, mergeChannel, addManual, run, checkFiles
} from '../.github/scripts/discover.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8').replace(/\r/g, '');
const NOW = '2026-12-21T00:00:00Z';

function fakeIo(files) {
  const store = new Map(Object.entries(files));
  const writes = [];
  return {
    store, writes,
    readFile(p) { if (!store.has(p)) throw new Error('ENOENT ' + p); return store.get(p); },
    writeFile(p, d) { writes.push(p); store.set(p, d); },
    rename(a, b) { if (!store.has(a)) throw new Error('ENOENT ' + a); store.set(b, store.get(a)); store.delete(a); },
    exists(p) { return store.has(p); },
    remove(p) { store.delete(p); }
  };
}
const okRes = (data) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => data });
const errRes = (status, data) => ({ ok: false, status, headers: { get: () => null }, json: async () => data || {} });
const empty = serializeDiscovery({ schema: DISCOVERY_SCHEMA, generatedAt: null, channels: [], repos: [] });
const freshFiles = (extra) => Object.assign({ [DISCOVERY_FILE]: empty }, extra || {});

/* ---------- 口径 ---------- */
test('渠道口径：三种 README 查询加自荐和人工补录，每种记查询、口径版本和排序', () => {
  assert.deepEqual(CHANNELS.map((c) => c.id), ['readme-no-claude', 'readme-apachenc', 'readme-agplnc', 'self', 'manual']);
  assert.deepEqual(CHANNELS.filter((c) => c.kind === 'readme-query').map((c) => c.query), ['"NO CLAUDE" in:readme', 'ApacheNC in:readme', 'AGPLNC in:readme']);
  CHANNELS.forEach((c) => {
    assert.equal(c.queryVersion, 1, c.id);
    assert.equal(typeof c.kind, 'string');
  });
  assert.equal(channelById('self').query, null);
  assert.equal(channelById('nope'), null);
  /* 旧查询是独立的一条渠道：MITNC-1.0 in:readme 的历史序列不归这里管 */
  assert.ok(!CHANNELS.some((c) => /MITNC-1\.0/.test(String(c.query))));
});

test('区间划分：按创建时间对半切，一天之内不再切；查询带上区间', () => {
  const whole = initialRange('2026-12-21T00:00:00Z');
  assert.deepEqual(whole, { since: EPOCH, until: '2026-12-21' });
  const halves = splitRange(whole);
  assert.equal(halves.length, 2);
  assert.equal(halves[0].since, EPOCH);
  assert.equal(halves[1].until, '2026-12-21');
  assert.ok(halves[0].until < halves[1].since, '两段不能重叠');
  /* 相邻两天：分不开 */
  assert.equal(splitRange({ since: '2026-12-20', until: '2026-12-21' }), null);
  assert.equal(splitRange({ since: '2026-12-21', until: '2026-12-21' }), null);
  assert.equal(splitRange({ since: 'x', until: 'y' }), null);
  const ch = channelById('readme-apachenc');
  assert.equal(queryFor(ch, null), 'ApacheNC in:readme');
  assert.equal(queryFor(ch, whole), 'ApacheNC in:readme created:2008-01-01..2026-12-21');
});

test('区间规划：总数不超上限就整段覆盖；超过就切；切到一天还超限的记进未覆盖范围', async () => {
  const ch = channelById('readme-no-claude');
  const small = await planRanges(async () => ({ ok: true, total: 12, incomplete: false }), ch, { now: NOW });
  assert.deepEqual([small.ranges.length, small.uncovered.length, small.calls], [1, 0, 1]);
  assert.equal(small.ranges[0].total, 12);

  /* 整段 1500 条：切成两段各 600 条，都覆盖 */
  const seen = [];
  const split = await planRanges(async (q) => {
    seen.push(q);
    return { ok: true, total: /2008-01-01\.\.2026-12-21$/.test(q) ? 1500 : 600, incomplete: false };
  }, ch, { now: NOW });
  assert.deepEqual([split.ranges.length, split.uncovered.length], [2, 0]);
  assert.equal(seen.length, 3);
  assert.ok(split.ranges.every((r) => r.total <= SEARCH_MAX));

  /* 怎么切都超限：到最大深度就记未覆盖，不假装拿全了 */
  const stuck = await planRanges(async () => ({ ok: true, total: 5000, incomplete: false }), ch, { now: NOW, maxDepth: 2 });
  assert.equal(stuck.ranges.length, 0);
  assert.ok(stuck.uncovered.length > 0);
  assert.ok(stuck.uncovered.every((u) => u.reason === 'too-many' && u.total === 5000));

  /* 请求预算用完：剩下的区间记未覆盖 */
  const budget = await planRanges(async () => ({ ok: true, total: 5000, incomplete: false }), ch, { now: NOW, maxCalls: 1 });
  assert.equal(budget.calls, 1);
  assert.ok(budget.uncovered.some((u) => u.reason === 'budget'));

  /* 取数失败和接口报告不完整都如实记下 */
  const failed = await planRanges(async () => ({ ok: false, reason: 'rate-limited' }), ch, { now: NOW });
  assert.equal(failed.ranges.length, 0);
  assert.equal(failed.uncovered[0].reason, 'rate-limited');
  const partial = await planRanges(async () => ({ ok: true, total: 3, incomplete: true }), ch, { now: NOW });
  assert.equal(partial.incomplete, true);
});

test('搜索响应：字段不对、结果不完整、条目不合格都如实处理', () => {
  assert.deepEqual(parseSearch({ total_count: 2, incomplete_results: false, items: [] }), { ok: true, total: 2, incomplete: false, items: [] });
  assert.equal(parseSearch({ total_count: 2, items: [] }).incomplete, true, '没写 incomplete_results 就当不完整');
  assert.equal(parseSearch({ total_count: -1, items: [] }).ok, false);
  assert.equal(parseSearch({ items: [] }).ok, false);
  assert.equal(parseSearch({ total_count: 1 }).ok, false);
  assert.equal(parseSearch(null).ok, false);
  assert.deepEqual(normalizeItem({ id: 7, full_name: 'a/b', stargazers_count: 3 }), { id: 7, n: 'a/b' });
  assert.deepEqual(normalizeItem({ full_name: 'a/b' }), { id: null, n: 'a/b' });
  assert.equal(normalizeItem({ full_name: 'a b/c' }), null);
  assert.equal(normalizeItem({ full_name: '' }), null);
  assert.equal(normalizeItem(null), null);
});

/* ---------- 去重 ---------- */
test('按仓库去重：同一个仓库出现在多个渠道只算一个，渠道标签都留着', () => {
  const first = mergeChannel(null, 'readme-no-claude', [{ id: 1, n: 'a/one' }, { id: 2, n: 'b/two' }], { at: NOW, totalCount: 2, fetched: 2 });
  assert.equal(first.added, 2);
  assert.deepEqual(first.repos.map((r) => [r.n, r.ch, r.firstSeenAt]), [['a/one', ['readme-no-claude'], NOW], ['b/two', ['readme-no-claude'], NOW]]);
  /* 第二个渠道又命中了 a/one：只加标签，不新增条目，首次发现时间不变 */
  const second = mergeChannel(first, 'readme-apachenc', [{ id: 1, n: 'a/one' }, { id: 3, n: 'c/three' }], { at: '2026-12-22T00:00:00Z', totalCount: 2, fetched: 2 });
  assert.equal(second.added, 1);
  assert.equal(second.repos.length, 3, '按仓库去重后的总数');
  const one = second.repos.filter((r) => r.n === 'a/one')[0];
  assert.deepEqual(one.ch, ['readme-no-claude', 'readme-apachenc']);
  assert.equal(one.firstSeenAt, NOW);
  /* 旧条目缺 ID 时按大小写归一的 owner/repo 合并 */
  const noId = mergeChannel(null, 'readme-no-claude', [{ id: null, n: 'x/y' }], { at: NOW, totalCount: 1, fetched: 1 });
  const filled = mergeChannel(noId, 'readme-apachenc', [{ id: 5, n: 'X/Y' }], { at: '2026-12-22T00:00:00Z', totalCount: 1, fetched: 1 });
  assert.equal(filled.added, 0, '旧条目缺 ID 时按大小写归一的 owner/repo 合并');
  assert.equal(filled.repos.length, 1);
  assert.equal(filled.repos[0].id, 5, '合并时把 ID 补上');
  assert.deepEqual(filled.repos[0].ch, ['readme-no-claude', 'readme-apachenc']);
  /* 数字 ID 优先：ID 不同的同名仓库不合并 */
  const other = mergeChannel(filled, 'readme-agplnc', [{ id: 6, n: 'x/y' }], { at: '2026-12-23T00:00:00Z', totalCount: 1, fetched: 1 });
  assert.equal(other.added, 1);
  assert.equal(other.repos.length, 2);
  /* 渠道口径各记各的：查询、版本、排序、条数 */
  const third = mergeChannel(second, 'readme-agplnc', [{ id: 1, n: 'a/one' }], { at: '2026-12-23T00:00:00Z', totalCount: 1, fetched: 1 });
  assert.equal(third.added, 0, 'a/one 已经在名单里：只加渠道标签');
  assert.deepEqual(third.channels.map((c) => [c.id, c.query, c.queryVersion, c.sort, c.totalCount]), [
    ['readme-no-claude', '"NO CLAUDE" in:readme', 1, 'stars', 2],
    ['readme-apachenc', 'ApacheNC in:readme', 1, 'stars', 2],
    ['readme-agplnc', 'AGPLNC in:readme', 1, 'stars', 1]
  ]);
  /* 各渠道的条数不能相加当成总数：a/one 在三个渠道都命中，总数仍是 3 */
  const perChannel = third.channels.map((c) => third.repos.filter((r) => r.ch.indexOf(c.id) >= 0).length);
  assert.deepEqual(perChannel, [2, 2, 1]);
  assert.equal(third.repos.length, 3);
  assert.ok(perChannel.reduce((a, b) => a + b, 0) > third.repos.length);
  assert.deepEqual(validateDiscovery(third), []);
});

test('人工补录：只能写自荐或人工渠道，仓库名必须是 owner/repo', () => {
  const one = addManual(null, 'a/one', 'self', NOW);
  assert.deepEqual(one.repos, [{ id: null, n: 'a/one', ch: ['self'], firstSeenAt: NOW }]);
  assert.equal(one.channels[0].kind, 'self-nomination');
  const two = addManual(one, 'b/two', 'manual', '2026-12-22T00:00:00Z');
  assert.equal(two.repos.length, 2);
  assert.deepEqual(validateDiscovery(two), []);
  /* 重复补录同一个仓库不新增 */
  const again = addManual(two, 'A/One', 'manual', '2026-12-23T00:00:00Z');
  assert.equal(again.repos.length, 2);
  assert.throws(() => addManual(null, 'a/one', 'readme-no-claude', NOW), /自荐或人工/);
  assert.throws(() => addManual(null, 'a b/c', 'self', NOW), /owner\/repo/);
  assert.throws(() => addManual(null, 'a/one', 'nope', NOW), /自荐或人工/);
});

test('数据文件：读写一致，格式不对的条目拦下', () => {
  const d = mergeChannel(null, 'readme-no-claude', [{ id: 1, n: 'a/one' }], { at: NOW, totalCount: 1, fetched: 1, ranges: [{ since: EPOCH, until: '2026-12-21', total: 1 }] });
  const text = serializeDiscovery(d);
  assert.deepEqual(parseDiscovery(text), { schema: 1, generatedAt: NOW, channels: d.channels, repos: d.repos });
  assert.ok(text.indexOf('window.MITNC_DISCOVERY = {') === 0);
  assert.throws(() => parseDiscovery('window.MITNC_DISCOVERY = [1];'), /格式/);
  assert.deepEqual(validateDiscovery(d), []);
  assert.ok(validateDiscovery({ schema: 2, generatedAt: null, channels: [], repos: [] }).some((p) => p.includes('schema')));
  assert.ok(validateDiscovery({ schema: 1, generatedAt: NOW, channels: [], repos: [{ n: 'a b/c', ch: ['self'], firstSeenAt: NOW }] }).some((p) => p.includes('仓库条目')));
  assert.ok(validateDiscovery({ schema: 1, generatedAt: NOW, channels: [], repos: [{ n: 'a/b', ch: [], firstSeenAt: NOW }] }).some((p) => p.includes('渠道')));
  assert.ok(validateDiscovery({ schema: 1, generatedAt: NOW, channels: [], repos: [{ n: 'a/b', ch: ['self'], firstSeenAt: '昨天' }] }).some((p) => p.includes('firstSeenAt')));
  assert.ok(validateDiscovery({ schema: 1, generatedAt: NOW, channels: [{ id: 'x' }], repos: [] }).some((p) => p.includes('lastRunAt')));
  /* 仓库里的发现记录文件：结构合法（跑过渠道之后不再是空文件，所以不写死「空的」） */
  const real = parseDiscovery(read(DISCOVERY_FILE));
  assert.equal(real.schema, 1);
  assert.deepEqual(validateDiscovery(real), []);
});

/* ---------- 跑一个渠道 ---------- */
function searchFetch(totals, itemsFor) {
  const seen = [];
  const fn = async (url, init) => {
    seen.push({ url, init });
    const u = new URL(url);
    const q = u.searchParams.get('q');
    const page = Number(u.searchParams.get('page'));
    const range = /created:(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})/.exec(q);
    const key = range ? range[1] + '..' + range[2] : 'all';
    const total = key in totals ? totals[key] : totals['*'];
    if (total == null) return errRes(404, { message: 'Not Found' });
    const items = (itemsFor(key) || []).slice((page - 1) * PER_PAGE, page * PER_PAGE);
    return okRes({ total_count: total, incomplete_results: false, items });
  };
  fn.seen = seen;
  return fn;
}

test('跑一个渠道：超过接口范围就按区间取，结果按仓库去重写进数据文件，口径一起记下', async () => {
  const io = fakeIo(freshFiles());
  const fetchImpl = searchFetch({ '2008-01-01..2026-12-21': 1500, '*': 600 }, (key) => {
    if (key === '2008-01-01..2026-12-21') return [{ id: 1, full_name: 'a/one' }];
    return [{ id: 2, full_name: 'b/two' }, { id: 1, full_name: 'a/one' }];
  });
  const r = await run({ io, fetchImpl, channel: 'readme-no-claude', now: () => new Date(NOW), delayMs: 0, log: () => {}, token: 't' });
  assert.equal(r.ok, true);
  assert.equal(r.ranges.length, 2);
  assert.equal(r.uncovered.length, 0);
  /* 两个区间都命中 a/one：按仓库去重后是 2 个 */
  assert.equal(r.fetched, 4);
  assert.equal(r.added, 2);
  const d = parseDiscovery(io.readFile(DISCOVERY_FILE));
  assert.deepEqual(validateDiscovery(d), []);
  assert.deepEqual(d.repos.map((x) => x.n).sort(), ['a/one', 'b/two']);
  assert.deepEqual(d.repos.filter((x) => x.n === 'a/one')[0].ch, ['readme-no-claude']);
  const ch = d.channels[0];
  assert.deepEqual([ch.id, ch.query, ch.queryVersion, ch.sort, ch.lastRunAt, ch.totalCount, ch.fetched, ch.incomplete],
    ['readme-no-claude', '"NO CLAUDE" in:readme', 1, 'stars', NOW, 1200, 4, false]);
  assert.equal(ch.ranges.length, 2);
  /* 令牌只进请求头，不进地址 */
  fetchImpl.seen.forEach((s) => {
    assert.ok(!s.url.includes('Bearer'));
    assert.equal(s.init.headers.Authorization, 'Bearer t');
  });
  assert.ok(!io.readFile(DISCOVERY_FILE).includes('Bearer'));
  /* 只写数据文件，不碰别的 */
  assert.ok(io.writes.every((p) => p === DISCOVERY_FILE + '.tmp'));
  assert.equal(io.store.has(DISCOVERY_FILE + '.tmp'), false);
});

test('跑一个渠道：--dry-run 只报告不写文件；限流就停下，不写半条结论', async () => {
  const dry = fakeIo(freshFiles());
  const ok = searchFetch({ '2008-01-01..2026-12-21': 2 }, () => [{ id: 1, full_name: 'a/one' }]);
  const r1 = await run({ io: dry, fetchImpl: ok, channel: 'readme-no-claude', now: () => new Date(NOW), delayMs: 0, log: () => {}, dryRun: true });
  assert.equal(r1.dryRun, true);
  assert.deepEqual(dry.writes, []);
  assert.equal(dry.readFile(DISCOVERY_FILE), empty);

  const limited = fakeIo(freshFiles());
  const r2 = await run({
    io: limited, channel: 'readme-no-claude', now: () => new Date(NOW), delayMs: 0, log: () => {},
    fetchImpl: async () => errRes(403, { message: 'API rate limit exceeded' })
  });
  assert.equal(r2.fetched, 0);
  assert.equal(r2.uncovered.length, 1);
  assert.equal(r2.uncovered[0].reason, 'rate-limited');
  assert.deepEqual(validateDiscovery(parseDiscovery(limited.readFile(DISCOVERY_FILE))), []);
  assert.deepEqual(parseDiscovery(limited.readFile(DISCOVERY_FILE)).repos, []);

  await assert.rejects(() => run({ io: fakeIo(freshFiles()), channel: 'self', fetchImpl: ok, log: () => {} }), /不认识的查询渠道/);
  await assert.rejects(() => run({ io: fakeIo({ [DISCOVERY_FILE]: 'window.MITNC_DISCOVERY = {oops};' }), channel: 'readme-no-claude', fetchImpl: ok, log: () => {} }), /JSON 读不了/);
});

test('发布前检查：格式、残留临时文件、令牌泄漏都拦下', () => {
  assert.deepEqual(checkFiles({ io: fakeIo(freshFiles()) }), []);
  assert.deepEqual(checkFiles({ io: fakeIo({}) }), [], '没有这个文件就不检查');
  const bad = fakeIo({ [DISCOVERY_FILE]: 'window.MITNC_DISCOVERY = 1;' });
  assert.ok(checkFiles({ io: bad }).some((p) => p.includes('读不了')));
  const tmp = fakeIo(freshFiles({ [DISCOVERY_FILE + '.tmp']: 'x' }));
  assert.ok(checkFiles({ io: tmp }).some((p) => p.includes('临时文件')));
  const leak = fakeIo({ [DISCOVERY_FILE]: empty.replace('"channels"', '"ghp_' + 'a'.repeat(30) + '": 1, "channels"') });
  assert.ok(checkFiles({ io: leak }).some((p) => p.includes('令牌')));
});
