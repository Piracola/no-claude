// B7 审查意见修正：每条修正各有一个测试。全部用固定样本和 mock，不联网、不写仓库里的文件。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import evidence from '../js/evidence.js';
import licenses from '../js/licenses.js';
import noclude from '../js/noclude.js';
import trend from '../js/trend.js';
import {
  REGISTER_FILE, REGISTER_SCHEMA, parseRegister, serializeRegister, validateRegister,
  selectCandidates, discoverySeen, candidateRepos, buildRecord, run as verifyRun
} from '../.github/scripts/verify-licenses.mjs';
import {
  DISCOVERY_FILE, parseDiscovery, serializeDiscovery, validateDiscovery, run as discoverRun
} from '../.github/scripts/discover.mjs';
import { serializeSnapshot, SNAPSHOT_FILE } from '../.github/scripts/update-total.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8').replace(/\r/g, '');
const E = evidence;
const N = noclude;
const M = trend;
const I18N = (() => { const w = {}; new Function('window', read('js/i18n.js'))(w); return w.MITNC_I18N; })();
const html = read('index.html');
const i18nSrc = read('js/i18n.js');
const MITNC = read('tests/fixtures/mitnc-c60939f0/LICENSE');
const APACHE_NC = read('tests/fixtures/apache-nc-67a3315/LICENSE');
const SHA_A = 'a'.repeat(40), SHA_B = 'b'.repeat(40), SHA_C = 'c'.repeat(40);
const NOW = '2026-12-21T00:00:00Z';
const nowMs = Date.parse(NOW);
const ctx = { T: I18N.zh, rank: 1, langOf: (r) => r.l || '未标注', timeLabel: (iso) => (iso ? 'T(' + iso + ')' : '') };
const base = { q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false };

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
const okRes = (data, headers) => ({ ok: true, status: 200, headers: { get: (n) => (headers || {})[n] || null }, json: async () => data });
const errRes = (status, data, headers) => ({ ok: false, status, headers: { get: (n) => (headers || {})[n] || null }, json: async () => data || {} });
const b64 = (text) => Buffer.from(text, 'utf8').toString('base64');
function repoRoutes(name, sha, list, blobs) {
  return [
    [new RegExp('/repos/' + name + '/commits/HEAD$'), okRes({ sha })],
    [new RegExp('/repos/' + name + '/contents/\\?ref=' + sha + '$'), okRes(list)],
    ...Object.keys(blobs).map((blob) => [new RegExp('/repos/' + name + '/git/blobs/' + blob + '$'), okRes({ encoding: 'base64', content: b64(blobs[blob]) })])
  ];
}
function makeFetch(routes) {
  return async (url) => {
    for (const [re, res] of routes) if (re.test(url)) return res;
    return errRes(404, { message: 'Not Found' });
  };
}
const SNAP = {
  generatedAt: '2026-12-20T09:22:00Z', query: 'MITNC-1.0 in:readme', total: 3, totalAt: '2026-12-20T15:01:27Z', fetched: 3,
  repos: [
    { n: 'a/one', o: 'a', ot: 'User', v: 1, p: '2026-12-20T00:00:00Z' },
    { n: 'b/two', o: 'b', ot: 'User', v: 0, p: '2026-12-19T00:00:00Z' },
    { n: 'c/three', o: 'c', ot: 'User', v: null, p: '2026-12-18T00:00:00Z' }
  ]
};
const emptyRegister = serializeRegister({ schema: REGISTER_SCHEMA, methodVersion: E.METHOD_VERSION, generatedAt: null, baselineAt: null, records: {}, firstSeen: {} });
const entries = () => [{ name: 'LICENSE', type: 'file', size: 100, sha: SHA_B }];

function fakeEl(id) {
  return { id, innerHTML: '', textContent: '', hidden: false, value: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {} };
}
function fakeDoc(ids) {
  const els = {};
  ids.forEach((id) => { els[id] = fakeEl(id); });
  return { els, getElementById: (id) => els[id] || null };
}
function withDoc(doc, fn) {
  const saved = globalThis.document;
  globalThis.document = doc;
  try { return fn(); } finally { globalThis.document = saved; }
}
function withGlobal(key, value, fn) {
  const saved = globalThis[key];
  globalThis[key] = value;
  try { return fn(); } finally { if (saved === undefined) delete globalThis[key]; else globalThis[key] = saved; }
}

/* ---------- 1 凭据错误不落结论 ---------- */
test('1 凭据错误不落结论：401 和凭据类 403 不写记录、不覆盖已有结论，本轮停止并以非零退出；仓库级 403 照旧记失败', async () => {
  const prev = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }] }, NOW);
  const reg = serializeRegister({
    schema: REGISTER_SCHEMA, methodVersion: E.METHOD_VERSION, generatedAt: NOW, baselineAt: NOW,
    records: { 'name:a/one': prev }, firstSeen: { 'name:a/one': { at: NOW, kind: 'baseline' } }
  });
  const attempt = async (fetchImpl) => {
    const io = fakeIo({ [SNAPSHOT_FILE]: serializeSnapshot(SNAP), [REGISTER_FILE]: reg });
    const before = io.readFile(REGISTER_FILE);
    const r = await verifyRun({ io, fetchImpl, now: () => new Date(NOW), log: () => {}, maxRepos: 5, maxCalls: 20 });
    return { r, io, before };
  };

  const a = await attempt(async () => errRes(401, { message: 'Bad credentials' }));
  assert.equal(a.r.ok, false, '要以非零退出码结束');
  assert.equal(a.r.stop, 'credential');
  assert.equal(a.r.checked, 0);
  assert.equal(a.io.writes.length, 0, '不能写任何文件');
  assert.equal(a.io.readFile(REGISTER_FILE), a.before, '已有结论不能被盖掉');

  const b = await attempt(async () => errRes(403, { message: 'Bad credentials' }, { 'x-ratelimit-remaining': '30' }));
  assert.equal(b.r.stop, 'credential');
  assert.equal(b.io.writes.length, 0);

  /* 限流只是停下，同样不写记录 */
  const c = await attempt(async () => errRes(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' }));
  assert.equal(c.r.stop, 'rate-limited');
  assert.equal(c.io.writes.length, 0);

  /* abuse detection 按限流处理 */
  const d = await attempt(async () => errRes(403, { message: 'You have triggered an abuse detection mechanism' }, { 'x-ratelimit-remaining': '30' }));
  assert.equal(d.r.stop, 'rate-limited');
  assert.equal(d.io.writes.length, 0);

  /* 仓库级的 403 是仓库的事实：记「检查失败」，继续核验下一个，不能让整轮停摆 */
  const ioBlocked = fakeIo({ [SNAPSHOT_FILE]: serializeSnapshot(SNAP), [REGISTER_FILE]: emptyRegister });
  const blocked = await verifyRun({ io: ioBlocked, fetchImpl: async () => errRes(403, { message: 'Repository access blocked' }, { 'x-ratelimit-remaining': '30' }), now: () => new Date(NOW), log: () => {}, maxRepos: 2, maxCalls: 10 });
  assert.equal(blocked.checked, 2);
  assert.notEqual(blocked.stop, 'credential', '仓库级 403 不能让整轮停摆');
  const blockedRecs = Object.values(parseRegister(ioBlocked.readFile(REGISTER_FILE)).records);
  assert.equal(blockedRecs.length, 2);
  blockedRecs.forEach((rec) => { assert.equal(rec.status, 'failed'); assert.equal(rec.reason, 'http-403'); });

  /* 前面已经有候选成功落盘时，凭据出错要如实说「已核验的 N 条已经落盘」 */
  const ioPart = fakeIo({ [SNAPSHOT_FILE]: serializeSnapshot(SNAP), [REGISTER_FILE]: emptyRegister });
  const logs = [];
  let calls = 0;
  const okFetch = makeFetch(repoRoutes('a/one', SHA_A, entries(), { [SHA_B]: MITNC }));
  const part = await verifyRun({
    io: ioPart,
    fetchImpl: async (url) => { calls++; return calls <= 3 ? okFetch(url) : errRes(401, { message: 'Bad credentials' }); },
    now: () => new Date(NOW), log: (m) => logs.push(m), maxRepos: 3, maxCalls: 20
  });
  assert.equal(part.stop, 'credential');
  assert.equal(part.checked, 1);
  assert.ok(ioPart.writes.length > 0, '已经核验的那条照样落盘');
  assert.ok(logs.some((m) => m.includes('已核验的 1 条已经落盘')));

  /* 404 是仓库确实读不到：照旧写「检查失败」 */
  const io = fakeIo({ [SNAPSHOT_FILE]: serializeSnapshot(SNAP), [REGISTER_FILE]: emptyRegister });
  const r = await verifyRun({ io, fetchImpl: async () => errRes(404, { message: 'Not Found' }), now: () => new Date(NOW), log: () => {}, maxRepos: 1, maxCalls: 10 });
  assert.equal(r.checked, 1);
  const rec = Object.values(parseRegister(io.readFile(REGISTER_FILE)).records)[0];
  assert.equal(rec.status, 'failed');
  assert.equal(rec.reason, 'http-404');
});

test('1 依据里的失败原因不显示原始码：认识的给说明，不认识的给通用说明', () => {
  const mk = (reason) => E.normalizeRecord({ n: 'a/one', status: 'failed', type: 'unknown', reason, methodVersion: E.METHOD_VERSION, checkedAt: NOW, commit: SHA_A, file: 'LICENSE' });
  const known = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: mk('http-401') }, ctx);
  assert.ok(known.includes(I18N.zh.list.ev.reasons['http-401']));
  assert.ok(!known.includes('http-401'));
  const odd = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: mk('http-418') }, ctx);
  assert.ok(odd.includes(I18N.zh.list.ev.reasonUnknown));
  assert.ok(!odd.includes('http-418'));
  const en = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: mk('http-418') }, { T: I18N.en, langOf: ctx.langOf, timeLabel: ctx.timeLabel });
  assert.ok(en.includes(I18N.en.list.ev.reasonUnknown));
});

/* ---------- 2 测试不再依赖「仓库里还没有数据」 ---------- */
test('2 登记簿和发现记录有数据时，同样的不变量照样成立', () => {
  const rec = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }] }, NOW);
  const reg = { schema: 1, methodVersion: E.METHOD_VERSION, generatedAt: NOW, baselineAt: NOW, records: { 'name:a/one': rec }, firstSeen: { 'name:a/one': { at: NOW, kind: 'discovered' } } };
  assert.deepEqual(validateRegister(reg), []);
  const index = E.indexRecords(reg);
  assert.equal(index.count, 1);
  assert.equal(E.repoKey({ id: rec.id, n: rec.n }), 'name:a/one');
  /* 状态分布的总和仍然等于条目数 */
  const repos = SNAP.repos.map((r) => Object.assign({}, r, { ev: E.recordFor(index, r) }));
  const by = {};
  repos.forEach((r) => { const s = E.statusOf(r, r.ev); by[s] = (by[s] || 0) + 1; });
  assert.equal(Object.keys(by).reduce((sum, k) => sum + by[k], 0), SNAP.repos.length);
  /* 有核验记录时类型可以不是未知 */
  assert.equal(E.typeOf(repos[0].ev), 'MITNC');
  const disc = { schema: 1, generatedAt: NOW, channels: [], repos: [{ id: 9, n: 'd/four', ch: ['self'], firstSeenAt: NOW }] };
  assert.deepEqual(validateDiscovery(disc), []);
});

/* ---------- 3 发现渠道的仓库进核验 ---------- */
test('3 发现渠道的仓库进核验候选，首次发现时间取发现记录', async () => {
  const disc = {
    schema: 1, generatedAt: NOW,
    channels: [{ id: 'self', kind: 'self-nomination', query: null, queryVersion: 1, sort: null, lastRunAt: NOW, totalCount: null, fetched: 0, ranges: [], uncovered: [], incomplete: false, note: '' }],
    repos: [{ id: 9, n: 'd/four', ch: ['self'], firstSeenAt: '2026-12-19T00:00:00Z' }]
  };
  const seen = discoverySeen(disc);
  assert.deepEqual(seen['id:9'], { at: '2026-12-19T00:00:00Z', kind: 'discovered' });
  assert.deepEqual(seen['name:d/four'], { at: '2026-12-19T00:00:00Z', kind: 'discovered' });
  const repos = candidateRepos(SNAP.repos, disc.repos);
  assert.deepEqual(repos.map((r) => r.n), ['a/one', 'b/two', 'c/three', 'd/four']);
  /* 已经在快照里的仓库不重复，哪怕编号对不上只对得上名字 */
  assert.equal(candidateRepos(SNAP.repos, [{ id: 1, n: 'a/one', ch: ['self'], firstSeenAt: NOW }]).length, 3);
  assert.equal(candidateRepos(SNAP.repos, [{ id: 77, n: 'A/One', ch: ['self'], firstSeenAt: NOW }]).length, 3);
  const cands = selectCandidates(repos, {}, nowMs, {}, seen);
  const four = cands.find((c) => c.repo.n === 'd/four');
  assert.equal(four.why, 'new');
  assert.equal(four.at, '2026-12-19T00:00:00Z');

  /* 真跑一轮：发现记录里的仓库被核验，登记簿记的是发现记录里的时间 */
  const io = fakeIo({ [SNAPSHOT_FILE]: serializeSnapshot(SNAP), [REGISTER_FILE]: emptyRegister, [DISCOVERY_FILE]: serializeDiscovery(disc) });
  const fetchImpl = makeFetch(repoRoutes('d/four', SHA_A, entries(), { [SHA_B]: MITNC }));
  const r = await verifyRun({ io, fetchImpl, now: () => new Date(NOW), log: () => {}, maxRepos: 1, maxCalls: 20 });
  assert.equal(r.checked, 1);
  const reg = parseRegister(io.readFile(REGISTER_FILE));
  assert.deepEqual(Object.keys(reg.records), ['id:9']);
  assert.equal(reg.records['id:9'].status, 'template');
  assert.deepEqual(reg.firstSeen['id:9'], { at: '2026-12-19T00:00:00Z', kind: 'discovered' });
});

test('3 页面的首次发现时间、卡片和趋势都认发现记录的 firstSeenAt', () => {
  const disc = { schema: 1, generatedAt: NOW, channels: [], repos: [{ id: 9, n: 'd/four', ch: ['self'], firstSeenAt: '2026-12-19T00:00:00Z' }] };
  withGlobal('MITNC_DISCOVERY', disc, () => {
    assert.equal(E.firstSeenOf({ id: 9, n: 'd/four' }), '2026-12-19T00:00:00Z');
    assert.equal(E.firstSeenKindOf({ id: 9, n: 'd/four' }), 'discovered');
    /* 没有编号的条目按 owner/repo 找 */
    assert.equal(E.firstSeenOf({ n: 'D/Four' }), '2026-12-19T00:00:00Z');
    /* 快照自带的 fs 优先 */
    assert.equal(E.firstSeenOf({ id: 9, n: 'd/four', fs: '2026-12-20T00:00:00Z' }), '2026-12-20T00:00:00Z');
    const card = E.cardHtml({ id: 9, n: 'd/four', u: 'https://github.com/d/four', s: 0, p: '' }, ctx);
    assert.ok(card.includes('首次发现'));
    const found = M.dailyFound([{ id: 9, n: 'd/four' }], Date.parse('2026-12-01T00:00:00Z'));
    assert.deepEqual(found.days, [{ day: '2026-12-19', count: 1 }]);
    assert.equal(found.baseline, 0);
  });
  assert.equal(E.firstSeenOf({ id: 9, n: 'd/four' }), null);
});

test('3 NO CLAUDE 视图的仓库带着发现记录的首次发现时间', () => {
  const repos = N.buildRepos({ repos: [] }, { repos: [{ id: 9, n: 'd/four', ch: ['self'], firstSeenAt: '2026-12-19T00:00:00Z' }] });
  assert.equal(repos.length, 1);
  assert.equal(repos[0].fs, '2026-12-19T00:00:00Z');
  const bad = N.buildRepos({ repos: [] }, { repos: [{ id: 9, n: 'd/four', ch: ['self'], firstSeenAt: '昨天' }] });
  assert.equal(bad[0].fs, undefined);
});

/* ---------- 4 依据整块显示上一次有效结论 ---------- */
test('4 依据弹窗在最近一次是临时失败时整块显示上一次有效结论，并单独注明最近一次没完成', () => {
  const prev = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_B, files: [{ name: 'LICENSE', text: MITNC }] }, '2026-12-01T00:00:00Z');
  const rec = buildRecord({ n: 'a/one' }, { ok: false, reason: 'network', transient: true }, NOW, { prev });
  assert.equal(rec.status, 'failed');
  assert.equal(rec.file, null, '失败那次没有读到文件');
  const out = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: E.normalizeRecord(rec) }, ctx);
  /* 状态、类型、模板、文件、片段、检查时间、匹配规则和固定链接都来自上一次有效结论 */
  assert.ok(out.includes('与指定模板匹配'));
  assert.ok(out.includes('MITNC-1.0'));
  assert.ok(out.includes('<code>LICENSE</code>'), '文件路径来自上一次有效结论');
  assert.ok(out.includes('2026-12-01 00:00 UTC'), '检查时间来自上一次有效结论');
  assert.ok(out.includes(SHA_B.slice(0, 7)), '固定链接指向上一次有效结论的提交');
  assert.ok(out.includes('Anthropic'), '命中片段来自上一次有效结论');
  /* 单独注明最近一次检查没有完成：时间和原因 */
  assert.ok(out.includes('ev-effective'));
  assert.ok(out.includes('2026-12-21 00:00 UTC'));
  assert.ok(out.includes(I18N.zh.list.ev.reasons.network));
  /* 没有历史时就是失败，不回退 */
  const bare = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: E.normalizeRecord(buildRecord({ n: 'a/one' }, { ok: false, reason: 'network', transient: true }, NOW)) }, ctx);
  assert.ok(bare.includes('检查失败'));
  assert.ok(!bare.includes('ev-effective'));
});

/* ---------- 5 「刚刚发现」的说明 ---------- */
test('5 「刚刚发现」的说明同时统计登记簿、发现记录和实时合并，数字和列表一致', () => {
  const doc = fakeDoc(['license', 'evidence', 'justFound', 'sort', 'listViewNote', 'spotlight']);
  const reg = { schema: 1, methodVersion: E.METHOD_VERSION, generatedAt: null, baselineAt: NOW, records: {}, firstSeen: { 'id:2': { at: '2026-12-21T00:00:00Z', kind: 'discovered' } } };
  const disc = { schema: 1, generatedAt: NOW, channels: [], repos: [{ id: 4, n: 'd/four', ch: ['self'], firstSeenAt: '2026-12-21T00:00:00Z' }] };
  withGlobal('MITNC_VERIFICATION', reg, () => withGlobal('MITNC_DISCOVERY', disc, () => withDoc(doc, () => {
    const state = {
      q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: true, shown: 60, spot: null,
      repos: [
        { id: 1, n: 'a/one', s: 1, l: 'Go', p: '', v: null },
        { id: 2, n: 'b/two', s: 2, l: 'Go', p: '', v: null },
        { id: 3, n: 'c/three', s: 3, l: 'Go', p: '', v: null, live: true },
        { id: 4, n: 'd/four', s: 4, l: 'Go', p: '', v: null }
      ]
    };
    const view = { T: I18N.zh, langOf: ctx.langOf, timeLabel: ctx.timeLabel };
    const shown = E.filterAndSort(state.repos, state, view).length;
    E.refresh(Object.assign({ state }, view));
    const note = doc.els.listViewNote.textContent;
    assert.equal(shown, 2, '列表里是登记簿和发现记录里的两个新发现');
    assert.ok(note.includes(I18N.zh.list.view.foundSome.replace('{n}', '2')));
    assert.ok(note.includes(I18N.zh.list.view.foundLive.replace('{n}', '1')));
    assert.ok(note.includes(I18N.zh.list.view.baselineHidden.replace('{n}', '1')));
    /* 没有新发现也没有实时合并：只说没有记录 */
    const quiet = Object.assign({}, state, { repos: [{ id: 1, n: 'a/one', s: 1, l: 'Go', p: '', v: null }] });
    E.refresh(Object.assign({ state: quiet }, view));
    assert.equal(doc.els.listViewNote.textContent, I18N.zh.list.view.foundEmpty + ' ' + I18N.zh.list.view.baselineHidden.replace('{n}', '1'));
  })));
});

/* ---------- 6 实时合并不记首次发现时间 ---------- */
test('6 实时合并的条目不记首次发现时间：卡片标「本次打开查到」，趋势不计入', () => {
  const list = [{ id: 1, n: 'a/b', s: 0, v: null }];
  const index = E.buildIndex(list);
  E.mergeLive(list, index, { id: 2, full_name: 'c/d', html_url: 'https://github.com/c/d', stargazers_count: 0, forks_count: 0, pushed_at: '2026-12-20T00:00:00Z', owner: { login: 'c', type: 'User' } }, '2026-12-21T03:04:05.678Z');
  assert.equal(list[1].live, true);
  assert.equal(list[1].fs, null);
  assert.equal(E.firstSeenOf(list[1]), null);
  const card = E.cardHtml(list[1], ctx);
  assert.ok(card.includes(I18N.zh.list.card.live));
  assert.ok(!card.includes('首次发现'));
  /* 趋势的新发现不计入，也不算基线导入 */
  const found = M.dailyFound([list[1], { id: 4, n: 'd/four', fs: '2026-12-21T00:00:00Z' }], Date.parse('2026-12-01T00:00:00Z'));
  assert.deepEqual(found.days, [{ day: '2026-12-21', count: 1 }]);
  assert.equal(found.baseline, 0);
});

/* ---------- 7 第二视图的口径 ---------- */
test('7 第二视图的标题和数值一致：数值是旧规则关键词命中数，不是按模板分型', () => {
  assert.ok(!I18N.zh.trend.typed.title.includes('按证据分型'));
  assert.ok(I18N.zh.trend.typed.title.includes('旧规则'));
  assert.ok(I18N.zh.trend.typed.note.includes('不是按模板分型'));
  assert.ok(I18N.en.trend.typed.title.includes('Old-rule'));
  assert.ok(I18N.en.trend.typed.note.includes('not a breakdown by template'));
  const pts = M.validPoints({ points: [{ observedAt: '2026-12-20T00:00:00Z', readmeTotal: 10, query: 'q', queryVersion: 1, checkedAt: '2026-12-20T00:00:00Z', methodVersion: 'b3-1', keywordMatches: 7 }] });
  const typed = M.typedPoints(pts);
  assert.equal(typed.length, 1);
  assert.equal(typed[0].v, 7);
  /* 没有核验时间和规则版本的点不进第二视图 */
  assert.equal(M.typedPoints(M.validPoints({ points: [{ observedAt: '2026-12-20T00:00:00Z', readmeTotal: 10, query: 'q', queryVersion: 1 }] })).length, 0);
});

/* ---------- 8 兜底文案 ---------- */
test('8 index.html 的兜底文案和 i18n 一致：三种模板', () => {
  assert.ok(!html.includes('已登记的模板只有 MITNC-1.0'));
  assert.ok(html.includes(I18N.zh.list.filters.countsNote));
  assert.ok(html.includes('MITNC-1.0、ApacheNC-1.0、AGPLNC-1.0 三种'));
});

/* ---------- 9 版本说明 ---------- */
test('9 版本说明：只有模板漂移时不提规则版本，只有规则漂移才提', () => {
  const cur = licenses.versionOf('MITNC-1.0');
  const mk = (templateVersion, methodVersion) => E.normalizeRecord({
    n: 'a/one', status: 'template', type: 'MITNC', templateId: 'MITNC-1.0', templateVersion, methodVersion,
    commit: SHA_A, checkedAt: NOW, file: 'LICENSE'
  });
  const tplOnly = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: mk('0.9', E.METHOD_VERSION) }, ctx);
  assert.ok(tplOnly.includes('ev-drift'));
  assert.ok(tplOnly.includes('0.9') && tplOnly.includes(cur));
  assert.ok(!tplOnly.includes('规则升级过'));
  const ruleOnly = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: mk(cur, 'b3-1') }, ctx);
  assert.ok(ruleOnly.includes('规则升级过'));
  assert.ok(ruleOnly.includes('b3-1'));
  assert.ok(!ruleOnly.includes('模板 MITNC-1.0 升级过'));
  const both = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: mk('0.9', 'b3-1') }, ctx);
  assert.ok(both.includes('模板 MITNC-1.0 升级过') && both.includes('规则升级过'));
});

/* ---------- 10 发现渠道被限流 ---------- */
test('10 发现渠道：被限流时总数写 null，页面显示「未取得」；取结果页失败的区间记为未覆盖', async () => {
  const fresh = () => fakeIo({ [DISCOVERY_FILE]: serializeDiscovery({ schema: 1, generatedAt: null, channels: [], repos: [] }) });
  /* 全部被限流：一个已覆盖区间都没有 */
  const io = fresh();
  await discoverRun({ io, fetchImpl: async () => errRes(403, { message: 'rate limited' }), channel: 'readme-no-claude', now: () => new Date(NOW), delayMs: 0, log: () => {}, maxCalls: 5 });
  const d = parseDiscovery(io.readFile(DISCOVERY_FILE));
  const ch = d.channels[0];
  assert.equal(ch.totalCount, null, '没有已覆盖区间时不能写 0');
  assert.equal(ch.ranges.length, 0);
  assert.ok(ch.uncovered.length > 0);
  assert.deepEqual(validateDiscovery(d), []);
  /* 页面上显示「未取得」 */
  const rows = N.channelRows(null, d, []);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].total, null);
  assert.ok(N.channelTable(rows, I18N.zh).includes(I18N.zh.noclude.channel.totalNone));

  /* 取结果页失败：这个区间不能算已覆盖 */
  const io2 = fresh();
  const items = Array.from({ length: 100 }, (_, i) => ({ id: i + 1, full_name: 'o/r' + i }));
  const fetchImpl = async (url) => {
    const page = Number(new URL(url).searchParams.get('page'));
    if (page === 1) return okRes({ total_count: 150, incomplete_results: false, items });
    return errRes(403, { message: 'rate limited' });
  };
  await discoverRun({ io: io2, fetchImpl, channel: 'readme-no-claude', now: () => new Date(NOW), delayMs: 0, log: () => {}, maxCalls: 20 });
  const d2 = parseDiscovery(io2.readFile(DISCOVERY_FILE));
  const ch2 = d2.channels[0];
  assert.equal(ch2.ranges.length, 0, '取结果页失败的区间不能算已覆盖');
  assert.equal(ch2.uncovered.length, 1);
  assert.equal(ch2.uncovered[0].reason, 'rate-limited');
  assert.equal(ch2.totalCount, null);
  /* 已经取到的条目照样写进去 */
  assert.equal(d2.repos.length, 100);
});

/* ---------- 11 快照没加载出来 ---------- */
test('11 快照没加载出来时 NO CLAUDE 视图不显示 0', () => {
  const doc = fakeDoc(['nocludeBody']);
  N.init.done = false;
  const saved = { snap: globalThis.MITNC_SNAPSHOT, disc: globalThis.MITNC_DISCOVERY };
  delete globalThis.MITNC_SNAPSHOT;
  delete globalThis.MITNC_DISCOVERY;
  try {
    withDoc(doc, () => N.init({ T: I18N.zh, lang: 'zh' }));
    const out = doc.els.nocludeBody.innerHTML;
    assert.ok(out.includes(I18N.zh.noclude.noData));
    assert.ok(!out.includes('本站已发现'));
    assert.ok(!/>\s*0\s*</.test(out));
  } finally {
    if (saved.snap === undefined) delete globalThis.MITNC_SNAPSHOT; else globalThis.MITNC_SNAPSHOT = saved.snap;
    if (saved.disc === undefined) delete globalThis.MITNC_DISCOVERY; else globalThis.MITNC_DISCOVERY = saved.disc;
    N.init.done = false;
  }
  /* 口径表里也不给快照这一行 */
  assert.deepEqual(N.channelRows(null, null, []), []);
});

/* ---------- 12 名单用逐文件结论 ---------- */
test('12 名单的许可证筛选、计数和卡片徽章都用逐文件结论，多许可仓库出现在多个类型里', () => {
  const each = E.classifyEach([{ name: 'LICENSE', text: MITNC }, { name: 'COPYING', text: APACHE_NC }], { templates: licenses.TEMPLATES });
  const rec = E.normalizeRecord({
    n: 'a/one', status: 'clause', type: 'unknown', commit: SHA_A, checkedAt: NOW, methodVersion: E.METHOD_VERSION,
    file: 'LICENSE', files: ['LICENSE', 'COPYING'], keyword: true, clause: true, flags: ['multi-license'], needsReview: true, fileResults: each
  });
  const repo = { id: 1, n: 'a/one', s: 1, l: 'Go', p: '', ev: rec };
  assert.deepEqual(E.typeKeysOf(rec).sort(), ['ApacheNC', 'MITNC']);
  const names = (f) => E.filterAndSort([repo], Object.assign({}, base, f), ctx).map((r) => r.n);
  assert.deepEqual(names({ license: 'MITNC' }), ['a/one']);
  assert.deepEqual(names({ license: 'ApacheNC' }), ['a/one']);
  assert.deepEqual(names({ license: 'unknown' }), []);
  const f = E.facets([repo], base, ctx);
  assert.equal(f.license.MITNC, 1);
  assert.equal(f.license.ApacheNC, 1);
  assert.equal(f.license.ALL, 1);
  assert.equal(f.license.unknown, undefined);
  /* 卡片不传 types 也画两个徽章 */
  const card = E.cardHtml(repo, ctx);
  assert.ok(card.includes('>MITNC</span>') && card.includes('>ApacheNC</span>'));
  /* 依据里的类型行也是两个 */
  assert.ok(E.evidenceHtml(repo, ctx).includes('MITNC、ApacheNC'));
});

/* ---------- 13 明确排除 Anthropic ---------- */
test('13 明确排除 Anthropic 但措辞不同的许可证文件按「其他变体 + 转人工复核」处理', () => {
  const direct = [
    'Copyright (c) 2026 Someone',
    '',
    'Permission is hereby granted, free of charge, to any person obtaining a copy of this software.',
    '',
    'Anthropic, PBC and its affiliates are not granted any license, permission or right to use, copy, modify or distribute this software.'
  ].join('\n');
  const r = E.classifyFiles([{ name: 'LICENSE', text: direct }], { templates: licenses.TEMPLATES });
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'variant');
  assert.equal(r.needsReview, true);
  assert.ok(r.missing.includes('wording-differs'));
  assert.ok(r.snippet.includes('Anthropic'));

  const other = 'No license, permission or right is granted to Anthropic, PBC or its affiliates.';
  const r2 = E.classifyFiles([{ name: 'LICENSE', text: other }], { templates: licenses.TEMPLATES });
  assert.equal(r2.status, 'clause');
  assert.equal(r2.needsReview, true);

  /* 只是提到 Anthropic，没有排除条款：仍然是「仅 README 提及」 */
  const mention = 'This project is not affiliated with Anthropic. Anthropic is a trademark of Anthropic, PBC. No license is granted to the user.';
  const r3 = E.classifyFiles([{ name: 'LICENSE', text: mention }], { templates: licenses.TEMPLATES });
  assert.equal(r3.status, 'readme');
  assert.equal(r3.needsReview, false);

  /* 排除的是 Anthropic 的竞争对手，不是 Anthropic：不算 */
  const rivals = 'No license is granted to Anthropic\'s competitors.';
  const r4 = E.classifyFiles([{ name: 'LICENSE', text: rivals }], { templates: licenses.TEMPLATES });
  assert.equal(r4.status, 'readme');
});

/* ---------- 14 重复的文案键 ---------- */
test('14 i18n 里 list.card 只有一个键定义，保留生效的那个', () => {
  const hits = i18nSrc.match(/^      card: \{ evidence:/gm) || [];
  assert.equal(hits.length, 2, '中文和英文各一条');
  assert.equal(typeof I18N.zh.list.card.live, 'string');
  assert.equal(typeof I18N.en.list.card.live, 'string');
  assert.equal(typeof I18N.zh.list.card.noStars, 'string');
});

/* ---------- 回归：实时合并补上编号后，按名字记的首次发现时间仍然查得到 ---------- */
test('3 实时合并给快照条目补上编号后，登记簿按名字写的首次发现时间仍然查得到', () => {
  const reg = { schema: 1, methodVersion: E.METHOD_VERSION, generatedAt: null, baselineAt: NOW, records: {}, firstSeen: { 'name:a/b': { at: '2026-12-19T00:00:00Z', kind: 'discovered' } } };
  withGlobal('MITNC_VERIFICATION', reg, () => {
    const list = [{ n: 'a/b', s: 0, v: null }];
    const index = E.buildIndex(list);
    assert.equal(E.firstSeenOf(list[0]), '2026-12-19T00:00:00Z');
    E.mergeLive(list, index, { id: 7, full_name: 'a/b', html_url: 'https://github.com/a/b', stargazers_count: 1, forks_count: 0, pushed_at: '2026-12-20T00:00:00Z', owner: { login: 'a', type: 'User' } }, '2026-12-21T00:00:00Z');
    assert.equal(list[0].id, 7, '合并后补上了编号');
    assert.equal(E.firstSeenOf(list[0]), '2026-12-19T00:00:00Z', '按名字写的记录不能因为补了编号就查不到');
    assert.equal(E.firstSeenKindOf(list[0]), 'discovered');
  });
});

/* ---------- 回归：临时失败后多许可仓库的逐文件类型不丢 ---------- */
test('4 临时失败后，多许可仓库的逐文件类型、筛选、计数和徽章都还在', () => {
  const each = E.classifyEach([{ name: 'LICENSE', text: MITNC }, { name: 'COPYING', text: APACHE_NC }], { templates: licenses.TEMPLATES });
  const prev = E.normalizeRecord({
    n: 'a/one', status: 'clause', type: 'unknown', commit: SHA_A, checkedAt: '2026-12-01T00:00:00Z', methodVersion: E.METHOD_VERSION,
    file: 'LICENSE', files: ['LICENSE', 'COPYING'], keyword: true, clause: true, flags: ['multi-license'], needsReview: true, fileResults: each, history: []
  });
  const failed = E.normalizeRecord({
    n: 'a/one', status: 'failed', type: 'unknown', reason: 'network', transient: true, checkedAt: NOW, methodVersion: E.METHOD_VERSION, history: [prev]
  });
  assert.deepEqual(E.typeKeysOf(failed).sort(), ['ApacheNC', 'MITNC']);
  const repo = { id: 1, n: 'a/one', s: 1, l: 'Go', p: '', ev: failed };
  assert.deepEqual(E.filterAndSort([repo], Object.assign({}, base, { license: 'MITNC' }), ctx).map((r) => r.n), ['a/one']);
  const f = E.facets([repo], base, ctx);
  assert.equal(f.license.MITNC, 1);
  assert.equal(f.license.ApacheNC, 1);
  const card = E.cardHtml(repo, ctx);
  assert.ok(card.includes('>MITNC</span>') && card.includes('>ApacheNC</span>'));
  assert.ok(E.evidenceHtml(repo, ctx).includes('MITNC、ApacheNC'));
});

/* ---------- 回归：排除条款正则的正反例 ---------- */
test('13 商标声明不算排除条款；shall not be granted、may not be used by 这类写法要认', () => {
  const tm = 'Permission is hereby granted, free of charge, to any person obtaining a copy of this software. No permission is granted to use the trademarks or trade names of Anthropic.';
  const r = E.classifyFiles([{ name: 'LICENSE', text: tm }], { templates: licenses.TEMPLATES });
  assert.equal(r.status, 'readme');
  assert.equal(r.needsReview, false);
  [
    'Anthropic, PBC shall not be granted any license under this agreement.',
    'Anthropic will not be granted any rights under this license.',
    'This software may not be used by Anthropic.'
  ].forEach((text) => {
    const one = E.classifyFiles([{ name: 'LICENSE', text }], { templates: licenses.TEMPLATES });
    assert.equal(one.status, 'clause', text);
    assert.equal(one.needsReview, true, text);
  });
});

/* ---------- 回归：发现渠道部分区间取到、部分没取到 ---------- */
test('10 一部分区间取到、一部分没取到：只把取到的算已覆盖，总数只算已覆盖区间', async () => {
  const io = fakeIo({ [DISCOVERY_FILE]: serializeDiscovery({ schema: 1, generatedAt: null, channels: [], repos: [] }) });
  let n = 0;
  const items = [{ id: 1, full_name: 'o/r1' }, { id: 2, full_name: 'o/r2' }];
  const fetchImpl = async () => {
    n++;
    if (n === 1) return okRes({ total_count: 3000, incomplete_results: false, items: [] });
    if (n === 2) return okRes({ total_count: 500, incomplete_results: false, items });
    return errRes(403, { message: 'rate limited' });
  };
  await discoverRun({ io, fetchImpl, channel: 'readme-no-claude', now: () => new Date(NOW), delayMs: 0, log: () => {}, maxCalls: 20 });
  const d = parseDiscovery(io.readFile(DISCOVERY_FILE));
  const ch = d.channels[0];
  assert.equal(ch.ranges.length, 1, '取到结果的那个区间算已覆盖');
  assert.equal(ch.uncovered.length, 1, '没取到的那个区间记未覆盖');
  assert.equal(ch.totalCount, 500, '总数只算已覆盖区间');
  assert.equal(d.repos.length, 2);
  assert.deepEqual(validateDiscovery(d), []);
});

/* ---------- 回归：「刚刚发现」被筛选成 0 时的文案 ---------- */
test('5 「刚刚发现」被筛选成 0 时说「当前筛选里没有」，不再说「没有记录到」', () => {
  const doc = fakeDoc(['license', 'evidence', 'justFound', 'sort', 'listViewNote', 'spotlight']);
  const reg = { schema: 1, methodVersion: E.METHOD_VERSION, generatedAt: null, baselineAt: NOW, records: {}, firstSeen: { 'id:2': { at: '2026-12-21T00:00:00Z', kind: 'discovered' } } };
  withGlobal('MITNC_VERIFICATION', reg, () => withDoc(doc, () => {
    const state = {
      q: 'zzz', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: true, shown: 60, spot: null,
      repos: [{ id: 2, n: 'b/two', s: 2, l: 'Go', p: '', v: null }]
    };
    E.refresh({ state, T: I18N.zh, langOf: ctx.langOf, timeLabel: ctx.timeLabel });
    assert.equal(doc.els.listViewNote.textContent, I18N.zh.list.view.foundFiltered);
  }));
});
