// B6 核验脚本：多模板、模板版本、证据历史、首次发现时间的写入者。
// 全部用固定样本和 mock fetch，不联网、不写仓库里的文件。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  REGISTER_FILE, REGISTER_SCHEMA, FIRST_SEEN_KINDS,
  parseRegister, serializeRegister, validateRegister,
  checkReason, selectCandidates, seenAt, versionDrift, buildRecord, baselineFirstSeen, run
} from '../.github/scripts/verify-licenses.mjs';
import { serializeSnapshot, SNAPSHOT_FILE } from '../.github/scripts/update-total.mjs';
import evidence from '../js/evidence.js';
import licenses from '../js/licenses.js';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8').replace(/\r/g, '');
const MITNC = read('tests/fixtures/mitnc-c60939f0/LICENSE');
const APACHE_NC = read('tests/fixtures/apache-nc-67a3315/LICENSE');
const AGPL_NC = read('tests/fixtures/agpl-nc-a9acdb2/LICENSE');

const SHA_A = 'a'.repeat(40), SHA_B = 'b'.repeat(40), SHA_C = 'c'.repeat(40);
const NOW = '2026-12-21T00:00:00Z';
const LATER = '2026-12-22T00:00:00Z';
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
function freshFiles(extra, snap) {
  return Object.assign({
    [SNAPSHOT_FILE]: serializeSnapshot(snap || SNAP),
    [REGISTER_FILE]: emptyRegister
  }, extra || {});
}
const runAt = (io, fetchImpl, opts) => run(Object.assign({ io, fetchImpl, now: () => new Date(NOW), log: () => {} }, opts || {}));
const files = (text) => [{ name: 'LICENSE', type: 'file', size: 100, sha: SHA_B }];

/* ---------- 多模板 ---------- */
test('多模板：三种样本各自记下模板标识、模板版本、规则版本和被检查文件的提交', () => {
  const cases = [['a/one', MITNC, 'MITNC', 'MITNC-1.0'], ['b/two', APACHE_NC, 'ApacheNC', 'ApacheNC-1.0'], ['c/three', AGPL_NC, 'AGPLNC', 'AGPLNC-1.0']];
  cases.forEach(([name, text, type, id]) => {
    const rec = buildRecord({ n: name }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text }] }, NOW);
    assert.equal(rec.status, 'template', name);
    assert.equal(rec.type, type, name);
    assert.equal(rec.templateId, id, name);
    assert.equal(rec.templateVersion, licenses.versionOf(id), name);
    assert.equal(rec.commit, SHA_A, name);
    assert.equal(rec.methodVersion, evidence.METHOD_VERSION, name);
    assert.deepEqual(rec.fileResults.map((f) => [f.file, f.status, f.type, f.templateId]), [['LICENSE', 'template', type, id]], name);
    assert.deepEqual(rec.history, [], name);
    /* 记录能原样通过登记簿校验 */
    assert.deepEqual(validateRegister({ schema: 1, methodVersion: evidence.METHOD_VERSION, generatedAt: NOW, baselineAt: null, records: { ['name:' + name]: rec }, firstSeen: {} }), [], name);
  });
});

test('没登记的文本不落到具体类型：条款齐全但不是三种模板之一，记其他变体并转人工复核', () => {
  const other = MITNC.replace('MIT + NO CLAUDE License (MITNC-1.0)', 'BSD + NO CLAUDE License (BSDNC-1.0)')
    .replace('SPDX-License-Identifier: LicenseRef-MITNC-1.0', 'SPDX-License-Identifier: LicenseRef-BSDNC-1.0');
  const rec = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: other }] }, NOW);
  assert.equal(rec.status, 'clause');
  assert.equal(rec.type, 'variant');
  assert.equal(rec.templateId, null);
  assert.equal(rec.templateVersion, null);
  assert.equal(rec.needsReview, false);
});

test('多许可仓库：逐文件结论进记录，仓库层面仍然标冲突；类型可以落在多个筛选里', () => {
  const rec = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }, { name: 'COPYING', text: APACHE_NC }] }, NOW);
  assert.equal(rec.status, 'clause');
  assert.deepEqual(rec.flags, ['multi-license']);
  assert.equal(rec.needsReview, true);
  assert.deepEqual(rec.fileResults.map((f) => [f.file, f.type, f.templateId]), [['LICENSE', 'MITNC', 'MITNC-1.0'], ['COPYING', 'ApacheNC', 'ApacheNC-1.0']]);
  const norm = evidence.normalizeRecord(rec);
  assert.deepEqual(evidence.typesOf(norm).sort(), ['ApacheNC', 'MITNC']);
  /* 主记录的类型仍然是未知：多许可冲突不能直接算某一种 */
  assert.equal(evidence.typeOf(norm), 'unknown');
  /* 只读到一份文件时不产生逐文件结论之外的类型 */
  const single = evidence.normalizeRecord(buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }] }, NOW));
  assert.deepEqual(evidence.typesOf(single), ['MITNC']);
  assert.deepEqual(evidence.typesOf(null), []);
});

/* ---------- 版本 ---------- */
test('模板或规则升级后，旧记录按当时的版本解释：不去核验就一个字节都不改', async () => {
  const old = {
    n: 'a/one', id: null, status: 'template', type: 'MITNC', templateId: 'MITNC-1.0', templateVersion: '1.0',
    methodVersion: 'b3-1', commit: SHA_A, checkedAt: '2026-12-20T12:00:00Z', file: 'LICENSE', files: ['LICENSE'],
    keyword: true, clause: true, missing: [], flags: [], needsReview: false, diff: null, snippet: '', reason: null, transient: false
  };
  /* 版本没变、没有新推送：不需要复查，登记簿原样保留 */
  const current = Object.assign({}, old, { methodVersion: evidence.METHOD_VERSION });
  const snapOne = Object.assign({}, SNAP, { repos: [SNAP.repos[0]] });
  const io = fakeIo(freshFiles({ [REGISTER_FILE]: serializeRegister({
    schema: REGISTER_SCHEMA, methodVersion: 'b3-1', generatedAt: '2026-12-01T00:00:00Z', baselineAt: null,
    records: { 'name:a/one': current }, firstSeen: { 'name:a/one': { at: '2026-12-01T00:00:00Z', kind: 'baseline' } }
  }) }, snapOne));
  const before = io.readFile(REGISTER_FILE);
  const r = await runAt(io, makeFetch([]));
  assert.deepEqual([r.checked, r.changed, r.stop], [0, false, 'nothing-to-do']);
  assert.equal(io.readFile(REGISTER_FILE), before);
  assert.deepEqual(io.writes, []);
  /* 版本对不上的旧记录不会被悄悄改写：它排进复查，等真的复查过才换成新版本 */
  assert.equal(checkReason({ n: 'a/one' }, old, nowMs), 'due');
  assert.equal(versionDrift(old), true);
});

test('版本漂移：规则版本或模板版本对不上就复查；没写版本号的旧记录不误判', () => {
  assert.equal(versionDrift({ methodVersion: 'b3-1' }), true);
  assert.equal(versionDrift({ methodVersion: evidence.METHOD_VERSION }), false);
  assert.equal(versionDrift({ templateId: 'MITNC-1.0', templateVersion: '0.9', methodVersion: evidence.METHOD_VERSION }), true);
  assert.equal(versionDrift({ templateId: 'MITNC-1.0', templateVersion: '1.0', methodVersion: evidence.METHOD_VERSION }), false);
  /* 模板从登记簿里拿掉了：旧记录仍然按当时的版本解释，但要复查 */
  assert.equal(versionDrift({ templateId: 'Gone-1.0', templateVersion: '1.0', methodVersion: evidence.METHOD_VERSION }), true);
  assert.equal(versionDrift({}), false);
  assert.equal(versionDrift(null), false);
  const base = { n: 'a/b', status: 'template', type: 'MITNC', checkedAt: '2026-12-20T00:00:00Z', transient: false, needsReview: false };
  assert.equal(checkReason({ n: 'a/b' }, Object.assign({}, base, { methodVersion: 'b3-1' }), nowMs), 'due');
  assert.equal(checkReason({ n: 'a/b' }, base, nowMs), null);
  /* 排队顺序不变：重试仍然排在最前 */
  const records = { 'name:r/retry': Object.assign({}, base, { n: 'r/retry', transient: true }), 'name:r/old': Object.assign({}, base, { n: 'r/old', methodVersion: 'b3-1' }) };
  const list = selectCandidates([{ n: 'r/old', v: 1 }, { n: 'r/retry', v: 1 }], records, nowMs, {});
  assert.deepEqual(list.map((c) => [c.repo.n, c.why]), [['r/retry', 'retry'], ['r/old', 'due']]);
});

/* ---------- 证据历史 ---------- */
test('结论或版本变了才留历史：旧结论带着当时的模板版本和规则版本', () => {
  const prev = {
    n: 'a/one', status: 'template', type: 'MITNC', templateId: 'MITNC-1.0', templateVersion: '1.0',
    methodVersion: 'b3-1', commit: SHA_A, checkedAt: '2026-12-01T00:00:00Z', history: []
  };
  const rec = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_B, files: [{ name: 'LICENSE', text: APACHE_NC }] }, NOW, { prev });
  assert.equal(rec.type, 'ApacheNC');
  assert.equal(rec.methodVersion, evidence.METHOD_VERSION);
  assert.equal(rec.history.length, 1);
  const old = rec.history[0];
  assert.deepEqual([old.checkedAt, old.status, old.type, old.templateId, old.templateVersion, old.commit, old.methodVersion, old.reason], [
    '2026-12-01T00:00:00Z', 'template', 'MITNC', 'MITNC-1.0', '1.0', SHA_A, 'b3-1', null
  ]);
  /* 旧结论带着当时读到的文件、片段、标记和逐文件结论：最近一次只是临时失败时，整块都按它显示 */
  ['file', 'files', 'keyword', 'clause', 'missing', 'flags', 'needsReview', 'diff', 'snippet', 'fileResults'].forEach((k) => assert.ok(k in old, k));
  /* 结论和版本都没变：不追加 */
  const same = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }] }, NOW, {
    prev: Object.assign({}, prev, { methodVersion: evidence.METHOD_VERSION })
  });
  assert.deepEqual(same.history, []);
  /* 只换规则版本也要留：不然旧结果会被悄悄当成新版本 */
  const upgraded = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_A, files: [{ name: 'LICENSE', text: MITNC }] }, NOW, { prev });
  assert.equal(upgraded.history.length, 1);
  assert.equal(upgraded.history[0].methodVersion, 'b3-1');
  /* 历史有上限 */
  const long = Object.assign({}, prev, { history: Array.from({ length: 30 }, () => ({ checkedAt: NOW, status: 'clause', type: 'variant' })) });
  const capped = buildRecord({ n: 'a/one' }, { ok: true, commit: SHA_B, files: [{ name: 'LICENSE', text: AGPL_NC }] }, NOW, { prev: long });
  assert.equal(capped.history.length, evidence.MAX_HISTORY);
});

test('最近一次只是网络失败时，页面按上一次有效结论展示；没有历史就显示失败', () => {
  const prev = {
    n: 'a/one', status: 'template', type: 'ApacheNC', templateId: 'ApacheNC-1.0', templateVersion: '1.0',
    methodVersion: evidence.METHOD_VERSION, commit: SHA_A, checkedAt: '2026-12-20T00:00:00Z', history: []
  };
  const rec = buildRecord({ n: 'a/one' }, { ok: false, reason: 'network', transient: true }, NOW, { prev });
  assert.equal(rec.status, 'failed');
  assert.equal(rec.transient, true);
  assert.equal(rec.history.length, 1);
  const norm = evidence.normalizeRecord(rec);
  assert.equal(evidence.effectiveOf(norm).status, 'template');
  assert.equal(evidence.typeOf(norm), 'ApacheNC');
  assert.equal(evidence.statusOf({ n: 'a/one' }, norm), 'template');
  /* 没有历史的失败就是失败；不是网络原因的失败也不回退 */
  const bare = evidence.normalizeRecord(buildRecord({ n: 'a/one' }, { ok: false, reason: 'http-404', transient: false }, NOW));
  assert.equal(evidence.statusOf({ n: 'a/one' }, bare), 'failed');
  assert.equal(evidence.effectiveOf(bare), bare);
});

/* ---------- 首次发现时间 ---------- */
test('firstSeen 的写入者：首次全量导入标基线导入，重复跑不改已经记下的时间', () => {
  const io = fakeIo(freshFiles());
  const r1 = baselineFirstSeen({ io, now: () => new Date(NOW) });
  assert.deepEqual([r1.changed, r1.added, r1.kind, r1.baselineAt, r1.total], [true, 3, 'baseline', NOW, 3]);
  const reg = parseRegister(io.readFile(REGISTER_FILE));
  assert.deepEqual(reg.firstSeen['name:a/one'], { at: NOW, kind: 'baseline' });
  assert.deepEqual(reg.records, {}, '基线导入不写核验结论');
  assert.deepEqual(validateRegister(reg), []);
  const before = io.readFile(REGISTER_FILE);
  const r2 = baselineFirstSeen({ io, now: () => new Date(LATER) });
  assert.deepEqual([r2.changed, r2.added], [false, 0]);
  assert.equal(io.readFile(REGISTER_FILE), before);
  /* --dry-run 只报告，不写文件 */
  const dry = fakeIo(freshFiles());
  const r3 = baselineFirstSeen({ io: dry, now: () => new Date(NOW), dryRun: true });
  assert.deepEqual([r3.changed, r3.added, r3.dryRun], [true, 3, true]);
  assert.deepEqual(dry.writes, []);
  assert.equal(dry.readFile(REGISTER_FILE), emptyRegister);
});

test('基线之后才出现的仓库算新发现，排队时优先；基线条目不算新增', () => {
  const base = fakeIo(freshFiles());
  baselineFirstSeen({ io: base, now: () => new Date(NOW) });
  const snap2 = Object.assign({}, SNAP, { repos: SNAP.repos.concat([{ n: 'd/four', o: 'd', ot: 'User', v: null, p: '2026-12-21T00:00:00Z' }]) });
  const io = fakeIo(freshFiles({ [REGISTER_FILE]: base.readFile(REGISTER_FILE) }, snap2));
  const r = baselineFirstSeen({ io, now: () => new Date(LATER) });
  assert.deepEqual([r.changed, r.added, r.kind], [true, 1, 'discovered']);
  const reg = parseRegister(io.readFile(REGISTER_FILE));
  assert.deepEqual(reg.firstSeen['name:d/four'], { at: LATER, kind: 'discovered' });
  assert.equal(reg.baselineAt, NOW, '基线导入时间不变');
  assert.equal(seenAt({ n: 'a/one' }, reg.firstSeen), null, '基线条目不算新发现');
  assert.equal(seenAt({ n: 'd/four' }, reg.firstSeen), LATER);
  const list = selectCandidates(snap2.repos, {}, nowMs, reg.firstSeen);
  assert.deepEqual(list.map((c) => [c.repo.n, c.why])[0], ['d/four', 'new']);
  /* 新发现按时间新的在前 */
  const seen = { 'name:d/four': { at: LATER, kind: 'discovered' }, 'name:e/five': { at: NOW, kind: 'discovered' } };
  const two = selectCandidates([{ n: 'e/five', v: null }, { n: 'd/four', v: null }], {}, nowMs, seen);
  assert.deepEqual(two.map((c) => c.repo.n), ['d/four', 'e/five']);
  /* 没有登记 firstSeen 时退回旧规则 */
  assert.equal(seenAt({ n: 'a/one' }, null), null);
  assert.equal(checkReason({ n: 'a/one', v: 1 }, null, nowMs, {}), 'legacy-keyword');
});

test('增量核验第一次见到仓库时也记首次发现时间；已有记录不覆盖', async () => {
  const io = fakeIo(freshFiles());
  const fetchImpl = makeFetch([
    ...repoRoutes('a/one', SHA_A, files(MITNC), { [SHA_B]: MITNC }),
    ...repoRoutes('b/two', SHA_A, [{ name: 'README.md', type: 'file', size: 10, sha: SHA_C }], {}),
    ...repoRoutes('c/three', SHA_A, files(AGPL_NC), { [SHA_B]: AGPL_NC })
  ]);
  const r = await runAt(io, fetchImpl, { maxRepos: 3 });
  assert.equal(r.checked, 3);
  const reg = parseRegister(io.readFile(REGISTER_FILE));
  assert.deepEqual(Object.keys(reg.firstSeen).sort(), ['name:a/one', 'name:b/two', 'name:c/three']);
  assert.equal(reg.firstSeen['name:a/one'].kind, 'baseline');
  assert.equal(reg.records['name:c/three'].type, 'AGPLNC');
  assert.deepEqual(validateRegister(reg), []);
  /* 再跑一轮：都已核验过、版本没变，不改任何东西 */
  const before = io.readFile(REGISTER_FILE);
  const again = await runAt(io, makeFetch([]));
  assert.deepEqual([again.checked, again.changed, again.stop], [0, false, 'nothing-to-do']);
  assert.equal(io.readFile(REGISTER_FILE), before);
});

test('登记簿校验：firstSeen 的时间、类型、键格式和 baselineAt 不对都拦下', () => {
  const reg = (extra) => Object.assign({ schema: 1, methodVersion: evidence.METHOD_VERSION, generatedAt: null, records: {} }, extra);
  assert.deepEqual(validateRegister(reg({ baselineAt: null, firstSeen: {} })), []);
  assert.deepEqual(validateRegister(reg({})), [], '老文件没有新字段也能过');
  assert.ok(validateRegister(reg({ firstSeen: { 'name:a/one': { at: '昨天', kind: 'baseline' } } })).some((p) => p.includes('时间')));
  assert.ok(validateRegister(reg({ firstSeen: { 'name:a/one': { at: NOW, kind: 'new' } } })).some((p) => p.includes('类型')));
  assert.ok(validateRegister(reg({ firstSeen: { 'a/one': { at: NOW, kind: 'baseline' } } })).some((p) => p.includes('键')));
  assert.ok(validateRegister(reg({ firstSeen: [] })).some((p) => p.includes('firstSeen')));
  assert.ok(validateRegister(reg({ firstSeen: { 'name:a/one': null } })).some((p) => p.includes('不合格')));
  assert.ok(validateRegister(reg({ baselineAt: 'x' })).some((p) => p.includes('baselineAt')));
  assert.deepEqual(FIRST_SEEN_KINDS, ['baseline', 'discovered']);
});
