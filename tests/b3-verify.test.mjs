// B3 增量核验脚本：全部用固定样本和 mock fetch，不联网、不写仓库里的文件。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  REGISTER_FILE, LEGACY_FILE, LEGACY_SOURCE, REGISTER_SCHEMA, DEFAULT_MAX_REPOS, DEFAULT_MAX_CALLS, DEFAULT_RESERVE,
  parseRegister, serializeRegister, validateRegister, buildLegacy, parseLegacy, serializeLegacy,
  checkReason, selectCandidates, github, readBlob, fetchRepoFiles, buildRecord, syncLegacy, run, checkFiles
} from '../.github/scripts/verify-licenses.mjs';
import { serializeSnapshot, SNAPSHOT_FILE, HISTORY_FILE, HISTORY_SCHEMA, serializeHistory } from '../.github/scripts/update-total.mjs';
import evidence from '../js/evidence.js';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const MITNC = read('LICENSE').replace(/\r/g, '');
const APACHE_NC = read('tests/fixtures/apache-nc-67a3315/LICENSE').replace(/\r/g, '');

const SHA_A = 'a'.repeat(40), SHA_B = 'b'.repeat(40), SHA_C = 'c'.repeat(40);
const NOW = '2026-12-21T00:00:00Z';
const nowMs = Date.parse(NOW);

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

/* 一个仓库的三步：提交号、根目录列表、blob */
function repoRoutes(name, sha, entries, blobs, headers) {
  return [
    [new RegExp('/repos/' + name + '/commits/HEAD$'), okRes({ sha }, headers)],
    [new RegExp('/repos/' + name + '/contents/\\?ref=' + sha + '$'), okRes(entries, headers)],
    ...Object.keys(blobs).map((blob) => [new RegExp('/repos/' + name + '/git/blobs/' + blob + '$'), okRes({ encoding: 'base64', content: b64(blobs[blob]) }, headers)])
  ];
}

function makeFetch(routes) {
  const seen = [];
  const fn = async (url, init) => {
    seen.push({ url, init });
    for (const [re, res] of routes) if (re.test(url)) return res;
    return errRes(404, { message: 'Not Found' });
  };
  fn.seen = seen;
  return fn;
}

const SNAP = {
  generatedAt: '2026-12-20T09:22:00Z', query: 'MITNC-1.0 in:readme', total: 3, totalAt: '2026-12-20T15:01:27Z', fetched: 3,
  repos: [
    { n: 'a/one', o: 'a', ot: 'User', v: 1, p: '2026-12-20T00:00:00Z' },
    { n: 'b/two', o: 'b', ot: 'User', v: 0, p: '2026-12-19T00:00:00Z' },
    { n: 'c/three', o: 'c', ot: 'User', v: null, p: '2026-12-18T00:00:00Z' }
  ]
};
const emptyRegister = serializeRegister({ schema: REGISTER_SCHEMA, methodVersion: evidence.METHOD_VERSION, generatedAt: null, baselineAt: null, records: {}, firstSeen: {} });
function freshFiles(extra) {
  return Object.assign({
    [SNAPSHOT_FILE]: serializeSnapshot(SNAP),
    [HISTORY_FILE]: serializeHistory({ schema: HISTORY_SCHEMA, points: [] }),
    [REGISTER_FILE]: emptyRegister
  }, extra || {});
}
const runAt = (io, fetchImpl, opts) => run(Object.assign({ io, fetchImpl, now: () => new Date(NOW), log: () => {} }, opts || {}));

/* ---------- 数据文件 ---------- */
test('核验记录文件：读写一致，空记录和已有记录都通过校验', () => {
  const reg = { schema: REGISTER_SCHEMA, methodVersion: 'b3-1', generatedAt: NOW, baselineAt: null, records: { 'name:a/one': { n: 'a/one', status: 'template', type: 'MITNC' } }, firstSeen: { 'name:a/one': { at: NOW, kind: 'baseline' } } };
  const text = serializeRegister(reg);
  assert.deepEqual(parseRegister(text), reg);
  assert.deepEqual(validateRegister(parseRegister(text)), []);
  /* 缺省字段按空值写出来：老文件没有 baselineAt 和 firstSeen 也照样能读 */
  assert.equal(serializeRegister({ schema: 1, methodVersion: evidence.METHOD_VERSION, generatedAt: null, records: {} }), emptyRegister);
  assert.deepEqual(validateRegister({ schema: 1, methodVersion: 'b3-1', generatedAt: null, records: {} }), []);
  assert.ok(text.split('\n').length > 6, '一条记录一行，方便看差异');
  assert.throws(() => parseRegister('window.MITNC_VERIFICATION = [1];'), /格式/);
});

test('核验记录校验：状态不认识、键和内容对不上、schema 不对都报出来', () => {
  assert.ok(validateRegister({ schema: 2, methodVersion: 'b3-1', records: {} }).some((p) => p.includes('schema')));
  assert.ok(validateRegister({ schema: 1, methodVersion: '', records: {} }).some((p) => p.includes('methodVersion')));
  assert.ok(validateRegister({ schema: 1, methodVersion: 'b3-1', records: [] }).some((p) => p.includes('records')));
  assert.ok(validateRegister({ schema: 1, methodVersion: 'b3-1', generatedAt: '昨天', records: {} }).some((p) => p.includes('generatedAt')));
  assert.ok(validateRegister({ schema: 1, methodVersion: 'b3-1', records: { 'name:a/one': { n: 'a/one', status: 'matched' } } }).some((p) => p.includes('不合格')));
  assert.ok(validateRegister({ schema: 1, methodVersion: 'b3-1', records: { 'name:a/one': { n: 'b/two', status: 'clause' } } }).some((p) => p.includes('对不上')));
  assert.ok(validateRegister({ schema: 1, methodVersion: 'b3-1', records: { 'name:a/one': { n: 'a/one', status: 'unconfirmed' } } }).some((p) => p.includes('不合格')));
});

test('旧抽查索引只带文件名，不带含义不明的 other 字段', () => {
  const verified = JSON.parse(read(LEGACY_SOURCE));
  const leg = buildLegacy(verified);
  assert.equal(Object.keys(leg.records).length, 459);
  assert.deepEqual(leg.records['mahyarnajibi/sniper'], { file: 'LICENSE' });
  assert.equal(leg.records['wahyd4/work-in-australia'], undefined);
  assert.ok(!JSON.stringify(leg).includes('MIT-ish'));
  assert.deepEqual(parseLegacy(serializeLegacy(leg)), leg);
  /* 仓库里已有的文件就是按这个函数生成的 */
  assert.equal(read(LEGACY_FILE).replace(/\r/g, ''), serializeLegacy(buildLegacy(verified)));
});

/* ---------- 选谁 ---------- */
const rec = (over) => Object.assign({ n: 'x/y', status: 'clause', type: 'variant', checkedAt: '2026-12-20T00:00:00Z', transient: false, needsReview: false }, over || {});

test('待核验判定：新发现、旧规则命中、未确认、未检查、重试、推送后复查、到期复查、跳过', () => {
  assert.equal(checkReason({ n: 'a/b', v: null, fs: '2026-12-21T00:00:00Z' }, null, nowMs), 'new');
  assert.equal(checkReason({ n: 'a/b', v: 1 }, null, nowMs), 'legacy-keyword');
  assert.equal(checkReason({ n: 'a/b', v: 0 }, null, nowMs), 'legacy-unconfirmed');
  assert.equal(checkReason({ n: 'a/b', v: null }, null, nowMs), 'legacy-unchecked');
  assert.equal(checkReason({ n: 'a/b' }, rec({ transient: true }), nowMs), 'retry');
  /* 推送时间晚于检查时间，且距上次检查超过一天 */
  assert.equal(checkReason({ n: 'a/b', p: '2026-12-20T12:00:00Z' }, rec(), nowMs), 'stale');
  assert.equal(checkReason({ n: 'a/b', p: '2026-12-20T12:00:00Z' }, rec({ checkedAt: '2026-12-20T20:00:00Z' }), nowMs), null);
  /* 推送时间早于检查时间：不复查 */
  assert.equal(checkReason({ n: 'a/b', p: '2026-12-19T00:00:00Z' }, rec(), nowMs), null);
  /* 待复核和失败超过 30 天再查 */
  assert.equal(checkReason({ n: 'a/b' }, rec({ needsReview: true, checkedAt: '2026-11-01T00:00:00Z' }), nowMs), 'due');
  assert.equal(checkReason({ n: 'a/b' }, rec({ status: 'failed', checkedAt: '2026-11-01T00:00:00Z' }), nowMs), 'due');
  assert.equal(checkReason({ n: 'a/b' }, rec({ status: 'template', type: 'MITNC', checkedAt: '2026-01-01T00:00:00Z' }), nowMs), null);
  assert.equal(checkReason({ n: 'a/b' }, rec({ checkedAt: '乱写' }), nowMs), 'due');
});

test('核验顺序：重试、新发现、待复查、未确认、未检查、推送后复查、到期复查', () => {
  const repos = [
    { n: 'r/retry', v: 1 },
    { n: 'r/due', v: 1 },
    { n: 'r/unchecked', v: null },
    { n: 'r/legacy', v: 1 },
    { n: 'r/stale', v: 1, p: '2026-12-20T12:00:00Z' },
    { n: 'r/unconfirmed', v: 0 },
    { n: 'r/new-old', v: null, fs: '2026-12-20T00:00:00Z' },
    { n: 'r/new-new', v: null, fs: '2026-12-21T00:00:00Z' },
    { n: 'r/done', v: 1 }
  ];
  const records = {
    'name:r/retry': rec({ n: 'r/retry', transient: true }),
    'name:r/due': rec({ n: 'r/due', needsReview: true, checkedAt: '2026-10-01T00:00:00Z' }),
    'name:r/stale': rec({ n: 'r/stale' }),
    'name:r/done': rec({ n: 'r/done', status: 'template', type: 'MITNC' })
  };
  assert.deepEqual(selectCandidates(repos, records, nowMs).map((c) => c.repo.n), [
    'r/retry', 'r/new-new', 'r/new-old', 'r/legacy', 'r/unconfirmed', 'r/unchecked', 'r/stale', 'r/due'
  ]);
  assert.deepEqual(selectCandidates([], {}, nowMs), []);
  assert.deepEqual(selectCandidates([null, { n: 5 }], {}, nowMs), []);
});

/* ---------- 取数 ---------- */
test('GitHub 响应：限流、拒绝、找不到、服务器错误、断网、坏 JSON 分开处理', async () => {
  const call = (res) => github(async () => res, 'https://api.github.com/x', { token: 'secret-token' });
  assert.deepEqual(await call(okRes({ sha: SHA_A }, { 'x-ratelimit-remaining': '42' })), { ok: true, data: { sha: SHA_A }, remaining: 42 });
  assert.deepEqual(await call(errRes(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' })), { ok: false, reason: 'rate-limited', transient: true, credential: false, remaining: 0 });
  assert.deepEqual(await call(errRes(429, {}, { 'x-ratelimit-remaining': '30' })), { ok: false, reason: 'rate-limited', transient: true, credential: false, remaining: 30 });
  /* 消息明说凭据不对的 403 和 401 是凭据问题：不能当成仓库的事实写进记录 */
  assert.deepEqual(await call(errRes(403, { message: 'Bad credentials' }, { 'x-ratelimit-remaining': '30' })), { ok: false, reason: 'http-403', transient: false, credential: true, remaining: 30 });
  assert.deepEqual(await call(errRes(401, { message: 'Bad credentials' })), { ok: false, reason: 'http-401', transient: false, credential: true, remaining: null });
  /* 仓库级的 403（被封、SAML）不是凭据问题：照旧记「检查失败」 */
  assert.deepEqual(await call(errRes(403, { message: 'Repository access blocked' }, { 'x-ratelimit-remaining': '30' })), { ok: false, reason: 'http-403', transient: false, credential: false, remaining: 30 });
  /* abuse detection 按限流处理 */
  assert.deepEqual(await call(errRes(403, { message: 'You have triggered an abuse detection mechanism' }, { 'x-ratelimit-remaining': '30' })), { ok: false, reason: 'rate-limited', transient: true, credential: false, remaining: 30 });
  assert.deepEqual(await call(errRes(404, { message: 'Not Found' })), { ok: false, reason: 'http-404', transient: false, remaining: null });
  assert.deepEqual(await call(errRes(502, {})), { ok: false, reason: 'http-5xx', transient: true, remaining: null });
  assert.deepEqual(await call(errRes(418, {})), { ok: false, reason: 'http-418', transient: false, remaining: null });
  const net = await github(async () => { throw new Error('offline'); }, 'https://api.github.com/x', {});
  assert.deepEqual(net, { ok: false, reason: 'network', transient: true, remaining: null });
  const bad = await github(async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => { throw new Error('not json'); } }), 'https://api.github.com/x', {});
  assert.equal(bad.reason, 'bad-json');
});

test('令牌只进请求头，不进地址', async () => {
  const fetchImpl = makeFetch(repoRoutes('a/one', SHA_A, [{ name: 'LICENSE', type: 'file', size: 10, sha: SHA_B }], { [SHA_B]: MITNC }));
  await fetchRepoFiles(fetchImpl, { n: 'a/one' }, { token: 'ghp_' + 'x'.repeat(30) });
  assert.equal(fetchImpl.seen.length, 3);
  fetchImpl.seen.forEach((s) => {
    assert.ok(!s.url.includes('ghp_'), s.url);
    assert.equal(s.init.headers.Authorization, 'Bearer ghp_' + 'x'.repeat(30));
  });
});

test('blob 解码：超长、二进制、编码不对都不当文本用', () => {
  assert.equal(readBlob('LICENSE', { encoding: 'base64', content: b64('hello') }).text, 'hello');
  assert.equal(readBlob('LICENSE', { encoding: 'base64', content: b64('a\u0000b') }).reason, 'not-text');
  assert.equal(readBlob('LICENSE', { encoding: 'base64', content: b64('x'.repeat(evidence.MAX_FILE_BYTES + 1)) }).reason, 'too-large');
  assert.equal(readBlob('LICENSE', { encoding: 'utf-8', content: 'hello' }).reason, 'unreadable');
  assert.equal(readBlob('LICENSE', null).reason, 'unreadable');
});

test('同一提交取文件：提交号 → 根目录列表 → blob；大小写不敏感地找许可证文件', async () => {
  const entries = [
    { name: 'README.md', type: 'file', size: 5, sha: SHA_C },
    { name: 'copying', type: 'file', size: 7, sha: SHA_C },
    { name: 'License.MD', type: 'file', size: 9, sha: SHA_B },
    { name: 'LICENSE', type: 'dir', size: 0, sha: SHA_C }
  ];
  const fetchImpl = makeFetch(repoRoutes('a/one', SHA_A, entries, { [SHA_B]: MITNC, [SHA_C]: 'other' }));
  const got = await fetchRepoFiles(fetchImpl, { n: 'a/one' }, {});
  assert.equal(got.ok, true);
  assert.equal(got.commit, SHA_A);
  assert.equal(got.calls, 4);
  assert.deepEqual(got.files.map((f) => f.name), ['License.MD', 'copying']);
  assert.deepEqual(fetchImpl.seen.map((s) => s.url), [
    'https://api.github.com/repos/a/one/commits/HEAD',
    'https://api.github.com/repos/a/one/contents/?ref=' + SHA_A,
    'https://api.github.com/repos/a/one/git/blobs/' + SHA_B,
    'https://api.github.com/repos/a/one/git/blobs/' + SHA_C
  ]);
});

test('取文件：找不到项目、提交号不对、超配额都如实返回，不猜原因', async () => {
  const gone = await fetchRepoFiles(makeFetch([]), { n: 'a/one' }, {});
  assert.deepEqual([gone.ok, gone.reason, gone.transient], [false, 'http-404', false]);
  const weird = await fetchRepoFiles(makeFetch([[/commits\/HEAD$/, okRes({ sha: 'main' })]]), { n: 'a/one' }, {});
  assert.deepEqual([weird.ok, weird.reason, weird.transient], [false, 'bad-json', true]);
  const budget = await fetchRepoFiles(makeFetch(repoRoutes('a/one', SHA_A, [{ name: 'LICENSE', type: 'file', size: 1, sha: SHA_B }], { [SHA_B]: MITNC })), { n: 'a/one' }, { maxCalls: 2 });
  assert.deepEqual([budget.ok, budget.reason, budget.budgetStop, budget.calls], [false, 'budget', true, 2]);
  const big = await fetchRepoFiles(makeFetch(repoRoutes('a/one', SHA_A, [{ name: 'LICENSE', type: 'file', size: evidence.MAX_FILE_BYTES + 1, sha: SHA_B }], {})), { n: 'a/one' }, {});
  assert.equal(big.ok, true);
  assert.deepEqual(big.files, [{ name: 'LICENSE', text: null, reason: 'too-large' }]);
  assert.equal(big.calls, 2, '超长的文件不下载');
});

test('生成记录：成功走分类器，失败只写检查失败和原因', () => {
  const ok = buildRecord({ n: 'a/one', id: 5 }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }] }, NOW);
  assert.equal(ok.status, 'template');
  assert.equal(ok.type, 'MITNC');
  assert.equal(ok.id, 5);
  assert.equal(ok.commit, SHA_A);
  assert.equal(ok.checkedAt, NOW);
  assert.equal(ok.methodVersion, evidence.METHOD_VERSION);
  assert.equal(evidence.repoKey(ok), 'id:5');
  const bad = buildRecord({ n: 'a/one' }, { ok: false, reason: 'network', transient: true }, NOW);
  assert.equal(bad.status, 'failed');
  assert.equal(bad.type, 'unknown');
  assert.equal(bad.reason, 'network');
  assert.equal(bad.transient, true);
  assert.equal(bad.commit, '');
  assert.equal(evidence.normalizeRecord(bad).status, 'failed');
});

/* ---------- 跑一轮 ---------- */
function threeRepos(headers) {
  return makeFetch([
    ...repoRoutes('a/one', SHA_A, [{ name: 'LICENSE', type: 'file', size: 100, sha: SHA_B }], { [SHA_B]: MITNC }, headers),
    ...repoRoutes('b/two', SHA_A, [{ name: 'README.md', type: 'file', size: 10, sha: SHA_C }], {}, headers),
    ...repoRoutes('c/three', SHA_A, [{ name: 'LICENSE', type: 'file', size: 100, sha: SHA_B }], { [SHA_B]: APACHE_NC }, headers)
  ]);
}

test('跑一轮：按顺序核验，每核验一个保存一次进度，不碰快照和历史', async () => {
  const io = fakeIo(freshFiles());
  const fetchImpl = threeRepos({ 'x-ratelimit-remaining': '4000' });
  const r = await runAt(io, fetchImpl, { token: 't' });
  assert.deepEqual([r.ok, r.checked, r.changed, r.stop, r.pending], [true, 3, true, null, 0]);
  const reg = parseRegister(io.readFile(REGISTER_FILE));
  assert.equal(reg.generatedAt, NOW);
  assert.deepEqual(Object.keys(reg.records).sort(), ['name:a/one', 'name:b/two', 'name:c/three']);
  assert.equal(reg.records['name:a/one'].status, 'template');
  assert.equal(reg.records['name:a/one'].type, 'MITNC');
  assert.equal(reg.records['name:a/one'].commit, SHA_A);
  assert.equal(reg.records['name:b/two'].status, 'failed');
  assert.equal(reg.records['name:b/two'].reason, 'no-license-file');
  /* ApacheNC 样本在批次 08 登记了模板：落到 ApacheNC，不再是「其他变体」 */
  assert.equal(reg.records['name:c/three'].status, 'template');
  assert.equal(reg.records['name:c/three'].type, 'ApacheNC');
  assert.equal(reg.records['name:c/three'].templateId, 'ApacheNC-1.0');
  assert.equal(reg.records['name:c/three'].templateVersion, '1.0');
  assert.equal(reg.records['name:c/three'].methodVersion, evidence.METHOD_VERSION);
  assert.equal(reg.records['name:a/one'].templateVersion, '1.0');
  /* 第一次见到就记下首次发现时间；登记簿还没做过基线导入，所以算基线导入 */
  assert.deepEqual(reg.firstSeen['name:a/one'], { at: NOW, kind: 'baseline' });
  assert.equal(reg.baselineAt, null);
  assert.deepEqual(validateRegister(reg), []);
  /* 进度：每个仓库一次写入（临时文件 + 替换） */
  assert.equal(io.writes.filter((p) => p === REGISTER_FILE + '.tmp').length, 3);
  assert.equal(io.store.has(REGISTER_FILE + '.tmp'), false);
  /* 总数和历史不在核验脚本的写盘范围里 */
  assert.equal(io.readFile(SNAPSHOT_FILE), serializeSnapshot(SNAP));
  assert.equal(io.readFile(HISTORY_FILE), serializeHistory({ schema: HISTORY_SCHEMA, points: [] }));
  assert.ok(io.writes.every((p) => p === REGISTER_FILE + '.tmp'));
  assert.ok(!io.readFile(REGISTER_FILE).includes('ghp_'));
  /* 旧规则的关键词命中先查：a/one 排第一 */
  assert.match(fetchImpl.seen[0].url, /a\/one/);
});

test('跑一轮：受上限、配额余量和限流控制，停下时不写半条结论', async () => {
  const limited = fakeIo(freshFiles());
  const r1 = await runAt(limited, threeRepos(), { maxRepos: 2 });
  assert.deepEqual([r1.checked, r1.stop, r1.pending], [2, 'max-repos', 1]);
  assert.deepEqual(Object.keys(parseRegister(limited.readFile(REGISTER_FILE)).records).sort(), ['name:a/one', 'name:b/two']);

  const calls = fakeIo(freshFiles());
  const r2 = await runAt(calls, threeRepos(), { maxCalls: 5 });
  /* 5 次请求够查两个仓库（3 次 + 2 次），第三个在发第一个请求前就被拦下，不留半条结论 */
  assert.deepEqual([r2.checked, r2.stop, r2.calls, r2.pending], [2, 'max-calls', 5, 1]);
  assert.deepEqual(Object.keys(parseRegister(calls.readFile(REGISTER_FILE)).records).sort(), ['name:a/one', 'name:b/two']);

  const reserve = fakeIo(freshFiles());
  const r3 = await runAt(reserve, threeRepos({ 'x-ratelimit-remaining': '10' }), { reserve: 15 });
  assert.deepEqual([r3.checked, r3.stop, r3.remaining], [1, 'reserve', 10]);

  const rate = fakeIo(freshFiles());
  const rateFetch = makeFetch([[/a\/one\/commits\/HEAD$/, errRes(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' })]]);
  const r4 = await runAt(rate, rateFetch);
  assert.deepEqual([r4.checked, r4.changed, r4.stop, r4.pending], [0, false, 'rate-limited', 3]);
  assert.equal(rate.readFile(REGISTER_FILE), emptyRegister);
  assert.deepEqual(rate.writes, []);
});

test('跑一轮：没有待核验项就什么都不写；核验记录本身有问题就停下', async () => {
  const done = fakeIo(freshFiles({ [REGISTER_FILE]: serializeRegister({
    schema: REGISTER_SCHEMA, methodVersion: 'b3-1', generatedAt: NOW,
    records: Object.fromEntries(SNAP.repos.map((r) => ['name:' + r.n, rec({ n: r.n, status: 'template', type: 'MITNC' })]))
  }) }));
  const r = await runAt(done, makeFetch([]));
  assert.deepEqual([r.ok, r.checked, r.changed, r.stop], [true, 0, false, 'nothing-to-do']);
  assert.deepEqual(done.writes, []);

  const broken = fakeIo(freshFiles({ [REGISTER_FILE]: 'window.MITNC_VERIFICATION = {oops};' }));
  await assert.rejects(() => runAt(broken, makeFetch([])), /JSON 读不了/);
  const wrongShape = fakeIo(freshFiles({ [REGISTER_FILE]: 'window.MITNC_VERIFICATION = [1];' }));
  await assert.rejects(() => runAt(wrongShape, makeFetch([])), /格式/);
  const dirty = fakeIo(freshFiles({ [REGISTER_FILE]: serializeRegister({ schema: 1, methodVersion: 'b3-1', generatedAt: null, records: { 'name:a/one': { n: 'a/one', status: 'ok' } } }) }));
  await assert.rejects(() => runAt(dirty, makeFetch([])), /有问题/);
});

test('跑一轮：中途取数失败记成可重试的检查失败，下次先重试它', async () => {
  const io = fakeIo(freshFiles());
  const flaky = makeFetch([
    [/a\/one\/commits\/HEAD$/, errRes(500, {})],
    ...repoRoutes('b/two', SHA_A, [{ name: 'README.md', type: 'file', size: 10, sha: SHA_C }], {}),
    ...repoRoutes('c/three', SHA_A, [{ name: 'LICENSE', type: 'file', size: 100, sha: SHA_B }], { [SHA_B]: APACHE_NC })
  ]);
  await runAt(io, flaky, { maxRepos: 3 });
  const first = parseRegister(io.readFile(REGISTER_FILE)).records['name:a/one'];
  assert.deepEqual([first.status, first.reason, first.transient], ['failed', 'http-5xx', true]);
  const again = await runAt(io, makeFetch(repoRoutes('a/one', SHA_A, [{ name: 'LICENSE', type: 'file', size: 100, sha: SHA_B }], { [SHA_B]: MITNC })), { maxRepos: 1 });
  assert.equal(again.checked, 1);
  const reg = parseRegister(io.readFile(REGISTER_FILE));
  assert.equal(reg.records['name:a/one'].status, 'template');
  assert.equal(reg.records['name:a/one'].transient, false);
});

/* ---------- 旧索引与发布前检查 ---------- */
test('旧抽查索引：内容一致就不重写，不一致才重写', () => {
  const verified = [{ full_name: 'A/B', verified: true, file: 'LICENSE' }, { full_name: 'c/d', verified: false, file: null }];
  const source = JSON.stringify(verified);
  const io = fakeIo({ [LEGACY_SOURCE]: source });
  assert.deepEqual(syncLegacy(io), { changed: true });
  assert.deepEqual(parseLegacy(io.readFile(LEGACY_FILE)).records, { 'a/b': { file: 'LICENSE' } });
  const writes = io.writes.length;
  assert.deepEqual(syncLegacy(io), { changed: false });
  assert.equal(io.writes.length, writes);
  assert.deepEqual(syncLegacy(fakeIo({})), { changed: false, missing: true });
});

test('发布前检查：格式、旧索引对不上、残留临时文件、令牌泄漏都拦下', () => {
  const verified = JSON.parse(read(LEGACY_SOURCE));
  const good = fakeIo({ [REGISTER_FILE]: emptyRegister, [LEGACY_FILE]: serializeLegacy(buildLegacy(verified), '\r\n'), [LEGACY_SOURCE]: read(LEGACY_SOURCE) });
  assert.deepEqual(checkFiles({ io: good }), []);

  const bad = fakeIo({ [REGISTER_FILE]: 'window.MITNC_VERIFICATION = 1;', [LEGACY_FILE]: serializeLegacy({ source: LEGACY_SOURCE, records: {} }), [LEGACY_SOURCE]: read(LEGACY_SOURCE) });
  const problems = checkFiles({ io: bad });
  assert.ok(problems.some((p) => p.includes('读不了')));
  assert.ok(problems.some((p) => p.includes('对不上')));

  const tmp = fakeIo({ [REGISTER_FILE]: emptyRegister, [REGISTER_FILE + '.tmp']: 'x' });
  assert.ok(checkFiles({ io: tmp }).some((p) => p.includes('临时文件')));

  const leak = fakeIo({ [REGISTER_FILE]: emptyRegister.replace('"records"', '"ghp_' + 'a'.repeat(30) + '": 1, "records"') });
  assert.ok(checkFiles({ io: leak }).some((p) => p.includes('令牌')));
});

test('默认值：一次最多 25 个仓库、120 次请求、留 15 次配额', () => {
  assert.deepEqual([DEFAULT_MAX_REPOS, DEFAULT_MAX_CALLS, DEFAULT_RESERVE], [25, 120, 15]);
});
