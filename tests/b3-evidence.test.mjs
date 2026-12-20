// B3 证据字段与分类器：全部用固定样本，不联网。
// 两个真实样本来自 PRD 第 12 节列出的示例仓库，固定在 tests/fixtures/ 里，只用于测试，不是名单的核验结果。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import evidence from '../js/evidence.js';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const E = evidence;

const MITNC = read('LICENSE').replace(/\r/g, '');
const APACHE_NC = read('tests/fixtures/apache-nc-67a3315/LICENSE').replace(/\r/g, '');
const AGPL_NC = read('tests/fixtures/agpl-nc-a9acdb2/LICENSE').replace(/\r/g, '');
const file = (name, text) => ({ name, text });
const classify = (files, opts) => E.classifyFiles(files, opts);

const I18N = (() => {
  const w = {};
  new Function('window', read('js/i18n.js'))(w);
  return w.MITNC_I18N;
})();
const ctx = {
  T: I18N.zh,
  rank: 1,
  langOf: (r) => r.l || '未标注',
  timeLabel: (iso) => (iso ? 'T(' + iso + ')' : '')
};

/* ---------- 字段 ---------- */
test('证据状态六个现行值加一个旧数据专用值，许可证类型五个', () => {
  assert.deepEqual(E.STATUSES, ['unchecked', 'failed', 'readme', 'keyword', 'clause', 'template', 'unconfirmed']);
  assert.deepEqual(E.TYPES, ['MITNC', 'ApacheNC', 'AGPLNC', 'variant', 'unknown']);
  assert.deepEqual(E.CONFIRMED, ['clause', 'template']);
});

test('旧数据映射：v=1 待复核，v=0 检查未确认，缺值未检查；类型一律未知', () => {
  assert.equal(E.legacyStatus(1), 'keyword');
  assert.equal(E.legacyStatus(0), 'unconfirmed');
  assert.equal(E.legacyStatus(null), 'unchecked');
  assert.equal(E.legacyStatus(undefined), 'unchecked');
  assert.equal(E.statusOf({ v: 1 }, null), 'keyword');
  assert.equal(E.statusOf({ v: 0 }, null), 'unconfirmed');
  assert.equal(E.statusOf({}, null), 'unchecked');
  /* 旧 other=MITNC 不进页面：没有核验记录就不可能落到具体类型 */
  assert.equal(E.typeOf(null), 'unknown');
  assert.equal(E.typeOf({ status: 'keyword', type: 'MITNC' }), 'unknown');
  assert.equal(E.typeOf({ status: 'template', type: 'MITNC' }), 'MITNC');
  assert.equal(E.typeOf({ status: 'clause', type: 'variant' }), 'variant');
  /* 与指定模板匹配却没给具体类型：不算数 */
  assert.equal(E.typeOf({ status: 'template', type: 'unknown' }), 'unknown');
});

test('只有找到关键词的三个状态算命中；只有已核对和模板匹配算已确认', () => {
  assert.deepEqual(E.STATUSES.filter(E.hasKeyword), ['keyword', 'clause', 'template']);
  assert.deepEqual(E.STATUSES.filter(E.isConfirmed), ['clause', 'template']);
});

test('核验记录校验：状态或类型不认识的整条丢掉', () => {
  const ok = E.normalizeRecord({ n: 'a/b', status: 'clause', type: 'variant', commit: 'a'.repeat(40), checkedAt: '2026-12-21T00:00:00Z', snippet: 'x' });
  assert.equal(ok.status, 'clause');
  assert.equal(ok.commit, 'a'.repeat(40));
  assert.equal(E.normalizeRecord({ n: 'a/b', status: 'matched' }), null);
  assert.equal(E.normalizeRecord({ n: 'a/b', status: 'unconfirmed' }), null);
  assert.equal(E.normalizeRecord(null), null);
  const dirty = E.normalizeRecord({ n: 'a/b', status: 'clause', type: 'nope', commit: 'javascript:alert(1)', snippet: 'y'.repeat(900), files: ['LICENSE', 'LICENSE', 7] });
  assert.equal(dirty.type, 'unknown');
  assert.equal(dirty.commit, '');
  assert.equal(dirty.snippet.length, 400);
  assert.deepEqual(dirty.files, ['LICENSE']);
});

/* ---------- 归一化 ---------- */
test('归一化只放过换行、空白和模板指定的版权行', () => {
  const tpl = E.TEMPLATES[0];
  const base = E.normalizeText(MITNC, tpl.copyrightLine);
  const reflowed = MITNC.replace(/NO CLAUDE/g, 'NO\n   CLAUDE').replace(/ {2,}/g, ' ');
  assert.equal(E.normalizeText(reflowed, tpl.copyrightLine), base);
  const otherCopyright = MITNC.replace(/Copyright \(c\) 2026 MITNC 名单作者\nCopyright \(c\) 2026 Piracola/, 'Copyright (c) 2020 Someone Else');
  assert.equal(E.normalizeText(otherCopyright, tpl.copyrightLine), base);
  /* 大小写、标点、标题行都算差异 */
  assert.notEqual(E.normalizeText(MITNC.replace('Permission is hereby granted', 'permission is hereby granted'), tpl.copyrightLine), base);
  assert.notEqual(E.normalizeText(APACHE_NC, tpl.copyrightLine), base);
  /* 模板自己和自己一致 */
  assert.equal(E.normalizeText(tpl.text, tpl.copyrightLine), base);
});

test('已登记模板只有 MITNC-1.0，来源固定到提交', () => {
  assert.equal(E.TEMPLATES.length, 1);
  assert.equal(E.TEMPLATES[0].id, 'MITNC-1.0');
  assert.equal(E.TEMPLATES[0].type, 'MITNC');
  assert.deepEqual(E.TEMPLATES[0].source, { repo: 'the-shop/mitnc', path: 'LICENSE', commit: 'c60939f0d38bcd3368c16680de33d2cf96adb87a' });
  assert.ok(E.TEMPLATES[0].text.includes('Copyright (c) 2026 The Shop'));
});

/* ---------- 分类 ---------- */
test('本站 LICENSE 与已登记模板匹配：与指定模板匹配 / MITNC', () => {
  const r = classify([file('LICENSE', MITNC)]);
  assert.equal(r.status, 'template');
  assert.equal(r.type, 'MITNC');
  assert.equal(r.templateId, 'MITNC-1.0');
  assert.equal(r.needsReview, false);
  assert.deepEqual(r.flags, []);
  assert.ok(r.snippet.includes('No license, permission, or right of any kind'));
  assert.ok(r.snippet.length <= 242);
});

test('换版权行、换行、换文件名仍然匹配；大小写不同不算', () => {
  const reflowed = MITNC.replace(/Copyright \(c\) 2026 MITNC 名单作者\nCopyright \(c\) 2026 Piracola/, 'Copyright (c) 2026 Nobody').replace(/NO CLAUDE/g, 'NO\nCLAUDE');
  const r = classify([file('license.md', reflowed)]);
  assert.equal(r.status, 'template');
  assert.equal(r.type, 'MITNC');
  const lower = classify([file('LICENSE', MITNC.replace('EXCEPT any Excluded Party', 'except any Excluded Party'))]);
  assert.equal(lower.status, 'clause');
  assert.equal(lower.type, 'variant');
  assert.equal(lower.diff.missing, 1);
  assert.equal(lower.diff.extra, 1);
});

test('ApacheNC 样本不能只因含 NO CLAUDE 就记作 MITNC', () => {
  const r = classify([file('LICENSE', APACHE_NC)]);
  assert.equal(r.keyword, true);
  assert.equal(r.clause, true);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'variant');
  assert.equal(r.templateId, null);
  assert.equal(r.needsReview, false);
  assert.deepEqual(r.diff.missingLines, ['MIT + NO CLAUDE License (MITNC-1.0)', 'SPDX-License-Identifier: LicenseRef-MITNC-1.0']);
  assert.deepEqual(r.diff.extraLines, ['Apache + NO CLAUDE License (ApacheNC-1.0)', 'SPDX-License-Identifier: LicenseRef-ApacheNC-1.0']);
});

test('AGPLNC 样本：条款在，但不是 MITNC，也不误判为缺条款', () => {
  const r = classify([file('LICENSE', AGPL_NC)]);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'variant');
  assert.equal(r.templateId, null);
  assert.deepEqual(r.missing, []);
  assert.deepEqual(r.flags, []);
  assert.equal(r.needsReview, false);
  assert.ok(r.diff.extra > r.diff.missing);
});

test('模板删掉一条关键条款：与模板不一致、缺条款、转人工复核', () => {
  const cut = MITNC.replace(/\(c\) No Pass-Through; Independent Users\.[\s\S]*?\n\n   \(d\)/, '(d)');
  assert.notEqual(cut, MITNC);
  const r = classify([file('LICENSE', cut)]);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'variant');
  assert.deepEqual(r.missing, ['no-pass-through']);
  assert.equal(r.needsReview, true);
});

test('只剩 NO CLAUDE 字样：发现关键词待复核，类型未知，缺哪些要素写清楚', () => {
  const r = classify([file('LICENSE', 'This project is NO CLAUDE friendly. MIT License.')]);
  assert.equal(r.status, 'keyword');
  assert.equal(r.type, 'unknown');
  assert.equal(r.keyword, true);
  assert.equal(r.clause, false);
  assert.deepEqual(r.missing, ['excluded-party', 'names-anthropic', 'no-grant']);
  assert.equal(r.needsReview, true);
  assert.ok(r.snippet.includes('NO CLAUDE'));
});

test('整节删掉排除条款：仍然是待复核，不是已核对', () => {
  const cut = MITNC.replace(/2\. NO CLAUDE EXCLUSION[\s\S]*?3\. DISCLAIMER\./, '3. DISCLAIMER.');
  const r = classify([file('LICENSE', cut)]);
  assert.equal(r.status, 'keyword');
  assert.equal(r.type, 'unknown');
  assert.equal(r.needsReview, true);
});

test('普通 MIT 许可证：仅 README 提及，没有印章依据', () => {
  const r = classify([file('LICENSE', 'MIT License\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software...')]);
  assert.equal(r.status, 'readme');
  assert.equal(r.type, 'unknown');
  assert.equal(r.keyword, false);
  assert.equal(r.snippet, '');
});

test('根目录没有许可证文件、文件读不到：检查失败，类型未知', () => {
  const none = classify([]);
  assert.equal(none.status, 'failed');
  assert.equal(none.reason, 'no-license-file');
  assert.equal(none.transient, false);
  const big = classify([{ name: 'LICENSE', text: null, reason: 'too-large' }]);
  assert.equal(big.status, 'failed');
  assert.equal(big.reason, 'too-large');
  const net = classify([{ name: 'LICENSE', text: null, reason: 'network', transient: true }]);
  assert.equal(net.transient, true);
});

test('多许可冲突和只适用部分代码：标明范围、类型未知、转人工复核', () => {
  const multi = classify([file('LICENSE', MITNC), file('COPYING', APACHE_NC)]);
  assert.equal(multi.status, 'clause');
  assert.equal(multi.type, 'unknown');
  assert.deepEqual(multi.flags, ['multi-license']);
  assert.equal(multi.needsReview, true);
  assert.deepEqual(multi.files, ['LICENSE', 'COPYING']);

  const same = classify([file('LICENSE', MITNC), file('LICENSE.md', MITNC)]);
  assert.equal(same.status, 'template');
  assert.deepEqual(same.flags, []);

  const twoSpdx = classify([file('LICENSE', MITNC + '\nSPDX-License-Identifier: MIT\n')]);
  assert.deepEqual(twoSpdx.flags, ['multi-license']);
  assert.equal(twoSpdx.type, 'unknown');

  const partial = classify([file('LICENSE', MITNC + '\n\nThis license applies only to files under src/.\n')]);
  assert.equal(partial.status, 'clause');
  assert.equal(partial.type, 'unknown');
  assert.deepEqual(partial.flags, ['scope-limited']);
  assert.equal(partial.needsReview, true);
});

test('根目录文件按 LICENSE、LICENSE.md、LICENSE.txt、LICENCE、COPYING 的顺序取，大小写不敏感', () => {
  const order = ['license', 'license.md', 'license.txt', 'licence', 'copying'].map((n) => E.LICENSE_NAMES.indexOf(n));
  assert.ok(order.every((i) => i >= 0));
  assert.deepEqual(order, order.slice().sort((a, b) => a - b));
  const entries = [
    { name: 'README.md', type: 'file', size: 10, sha: 'a'.repeat(40) },
    { name: 'copying', type: 'file', size: 20, sha: 'b'.repeat(40) },
    { name: 'License.TXT', type: 'file', size: 30, sha: 'c'.repeat(40) },
    { name: 'LICENSE', type: 'dir' },
    { name: 'LICENSE.md', type: 'file', size: 40, sha: 'd'.repeat(40) }
  ];
  assert.deepEqual(E.findLicenseFiles(entries).map((f) => f.name), ['LICENSE.md', 'License.TXT', 'copying']);
  const r = classify([file('copying', 'nothing here'), file('LICENSE.md', MITNC)]);
  assert.equal(r.file, 'LICENSE.md');
  /* 两份内容不同的许可证文件就是冲突：按优先级读 LICENSE.md，但不能直接算模板匹配 */
  assert.equal(r.status, 'clause');
  assert.deepEqual(r.flags, ['multi-license']);
});

test('模板是数据：登记了 ApacheNC 模板，同一份样本就落到 ApacheNC', () => {
  const apacheTpl = {
    id: 'ApacheNC-1.0', type: 'ApacheNC', title: 'apache + no claude license (apachenc-1.0)',
    copyrightLine: E.TEMPLATES[0].copyrightLine, text: APACHE_NC, clauses: {}
  };
  const r = classify([file('LICENSE', APACHE_NC)], { templates: [E.TEMPLATES[0], apacheTpl] });
  assert.equal(r.status, 'template');
  assert.equal(r.type, 'ApacheNC');
  assert.equal(r.templateId, 'ApacheNC-1.0');
  /* 没登记 AGPLNC 模板时，AGPLNC 样本仍然只是其他变体 */
  const g = classify([file('LICENSE', AGPL_NC)], { templates: [E.TEMPLATES[0], apacheTpl] });
  assert.equal(g.type, 'variant');
});

/* ---------- 合并 ---------- */
test('实时合并优先按数字 ID 去重：改名也不会多出一条', () => {
  const list = [{ id: 7, n: 'old/name', u: 'https://github.com/old/name', d: 'd', s: 1, f: 0, l: 'Go', p: '2026-12-01T00:00:00Z', o: 'old', ot: 'User', v: 1, fs: null, ev: { status: 'clause' }, legacyFile: 'LICENSE.md' }];
  const index = E.buildIndex(list);
  const got = E.mergeLive(list, index, { id: 7, full_name: 'new/name', html_url: 'https://github.com/new/name', description: 'd2', stargazers_count: 9, forks_count: 2, language: 'Rust', pushed_at: '2026-12-20T00:00:00Z', owner: { login: 'new', type: 'Organization', avatar_url: 'x' }, topics: ['a'] }, '2026-12-21T00:00:00Z');
  assert.equal(got.isNew, false);
  assert.equal(list.length, 1);
  assert.equal(list[0].n, 'new/name');
  assert.equal(list[0].s, 9);
  assert.equal(list[0].l, 'Rust');
  /* 原核验证据、所有者、首次发现时间、提交标识都留着 */
  assert.equal(list[0].v, 1);
  assert.deepEqual(list[0].ev, { status: 'clause' });
  assert.equal(list[0].o, 'old');
  assert.equal(list[0].ot, 'User');
  assert.equal(list[0].fs, null);
  /* 旧抽查留下的文件名也在：实时合并之后依据里还能看到它 */
  assert.equal(list[0].legacyFile, 'LICENSE.md');
  /* 旧名字仍然指向同一条 */
  assert.equal(index.byName['old/name'], 0);
  assert.equal(index.byName['new/name'], 0);
});

test('旧记录缺 ID 时按大小写归一的 owner/repo 合并', () => {
  const list = [{ id: null, n: 'Alice/Repo', u: 'u', s: 3, v: 0, o: 'Alice', ot: 'User', fs: null, legacyFile: 'COPYING' }];
  const index = E.buildIndex(list);
  const got = E.mergeLive(list, index, { id: 99, full_name: 'alice/repo', html_url: 'u2', stargazers_count: 4, forks_count: 0, pushed_at: '2026-12-20T00:00:00Z', owner: { login: 'alice', type: 'User' } }, '2026-12-21T00:00:00Z');
  assert.equal(got.isNew, false);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 99);
  assert.equal(list[0].v, 0);
  assert.equal(list[0].o, 'Alice');
  assert.equal(list[0].fs, null);
  assert.equal(list[0].legacyFile, 'COPYING');
});

test('实时合并进来的仓库不记首次发现时间：查询到不等于发现；旧的没有就是基线导入', () => {
  const list = [{ id: 1, n: 'a/b', s: 0, v: null }];
  const index = E.buildIndex(list);
  const got = E.mergeLive(list, index, { id: 2, full_name: 'c/d', html_url: 'u', stargazers_count: 0, forks_count: 0, pushed_at: '2026-12-20T00:00:00Z', owner: { login: 'c', type: 'User' } }, '2026-12-21T03:04:05.678Z');
  assert.equal(got.isNew, true);
  assert.equal(list.length, 2);
  assert.equal(list[1].fs, null, '不把打开页面的时间写成首次发现时间');
  assert.equal(E.firstSeenOf(list[1]), null);
  assert.equal(list[1].live, true);
  assert.equal(E.firstSeenOf(list[0]), null);
  assert.equal(E.firstSeenOf({ fs: '2026-12-21 03:04' }), null);
  assert.equal(E.mergeLive(list, index, { full_name: '' }, '2026-12-21T00:00:00Z'), null);
  /* 卡片上标「本次打开查到」，不写「首次发现」 */
  const card = E.cardHtml(list[1], ctx);
  assert.ok(card.includes(I18N.zh.list.card.live));
  assert.ok(!card.includes('首次发现'));
});

/* ---------- 筛选 ---------- */
const REPOS = [
  { id: 1, n: 'a/one', d: 'alpha', s: 10, l: 'Go', p: '2026-12-20T00:00:00Z', v: 1 },
  { id: 2, n: 'b/two', d: 'beta', s: 5, l: 'Rust', p: '2026-12-19T00:00:00Z', v: 0 },
  { id: 3, n: 'c/three', d: 'gamma', s: 1, l: 'Go', p: '2026-12-18T00:00:00Z', v: null, ev: { status: 'template', type: 'MITNC' } },
  { id: 4, n: 'd/four', d: 'delta', s: 7, l: null, p: '2026-12-17T00:00:00Z', v: null, ev: { status: 'clause', type: 'variant' } },
  { id: 5, n: 'e/five', d: 'alpha two', s: 3, l: 'Go', p: '2026-12-16T00:00:00Z', v: null, ev: { status: 'readme', type: 'unknown' } },
  { id: 6, n: 'f/six', d: 'zeta', s: 2, l: 'Rust', p: '2026-12-15T00:00:00Z', v: null, fs: null, live: true },
  { id: 7, n: 'g/seven', d: 'eta', s: 4, l: 'Rust', p: '2026-12-14T00:00:00Z', v: null, fs: '2026-12-20T01:00:00Z' }
];
const names = (list) => list.map((r) => r.n);
const base = { q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false };

test('保留关键词、语言、星标、最近推送排序，每次加载 60 条不受影响', () => {
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, q: 'alpha' }, ctx)), ['a/one', 'e/five']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, lang: 'Rust' }, ctx)), ['b/two', 'g/seven', 'f/six']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, sort: 'stars' }, ctx)), ['a/one', 'd/four', 'b/two', 'g/seven', 'e/five', 'f/six', 'c/three']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, sort: 'fewest' }, ctx)), ['c/three', 'f/six', 'e/five', 'g/seven', 'b/two', 'd/four', 'a/one']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, sort: 'recent' }, ctx)), ['a/one', 'b/two', 'c/three', 'd/four', 'e/five', 'f/six', 'g/seven']);
  /* 原始数组不被排序改动 */
  assert.equal(REPOS[0].n, 'a/one');
});

test('许可证类型和证据状态可以分别筛选，互不干扰', () => {
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, license: 'MITNC' }, ctx)), ['c/three']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, license: 'variant' }, ctx)), ['d/four']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, license: 'ApacheNC' }, ctx)), []);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, evStatus: 'keyword' }, ctx)), ['a/one']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, evStatus: 'unconfirmed' }, ctx)), ['b/two']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, evStatus: 'unchecked' }, ctx)), ['g/seven', 'f/six']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, evStatus: 'readme' }, ctx)), ['e/five']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, evStatus: 'clause', license: 'variant' }, ctx)), ['d/four']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, evStatus: 'clause', license: 'MITNC' }, ctx)), []);
});

test('最近发现排序：有首次发现时间的在前，基线导入在后；刚刚发现只看首次发现时间，不看星标', () => {
  /* 实时合并进来的 f/six 没有首次发现时间：既不排前面，也不出现在「刚刚发现」里 */
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, sort: 'found' }, ctx)), ['g/seven', 'a/one', 'b/two', 'c/three', 'd/four', 'e/five', 'f/six']);
  assert.deepEqual(names(E.filterAndSort(REPOS, { ...base, justFound: true }, ctx)), ['g/seven']);
});

test('交叉计数：语言按钮看许可证和证据，许可证看语言和证据', () => {
  const all = E.facets(REPOS, { ...base, lang: 'Go' }, ctx);
  assert.equal(all.langs.ALL, 3);
  assert.equal(all.langs.Go, 3);
  assert.equal(all.langs.Rust, 3);
  assert.equal(all.langs['未标注'], 1);
  assert.deepEqual(all.license, { unknown: 2, MITNC: 1, ALL: 3 });
  assert.deepEqual(all.evidence, { keyword: 1, template: 1, readme: 1, ALL: 3 });
  /* 选了证据状态之后，语言按钮和许可证选项的计数都跟着变 */
  const f = E.facets(REPOS, { ...base, lang: 'Go', evStatus: 'keyword' }, ctx);
  assert.equal(f.langs.ALL, 1);
  assert.equal(f.langs.Go, 1);
  assert.equal(f.langs.Rust, undefined);
  assert.deepEqual(f.license, { unknown: 1, ALL: 1 });
  assert.deepEqual(f.evidence, { keyword: 1, template: 1, readme: 1, ALL: 3 });
  /* 「全部」也跟着关键词变：关键词只命中两条时，许可证下拉的「全部」就是 2 */
  const k = E.facets(REPOS, { ...base, q: 'alpha' }, ctx);
  assert.equal(k.license.ALL, 2);
  assert.equal(k.evidence.ALL, 2);
  assert.equal(k.langs.ALL, 2);
});

test('随机拜访只从已确认存在排除条款的项目里抽', () => {
  const pool = E.confirmedPool(E.filterAndSort(REPOS, base, ctx));
  assert.deepEqual(names(pool), ['d/four', 'c/three']);
  assert.equal(E.pickRandom(pool, () => 0).n, 'd/four');
  assert.equal(E.pickRandom(pool, () => 0.99).n, 'c/three');
  assert.equal(E.pickRandom(pool, () => 1).n, 'd/four');
  assert.equal(E.pickRandom([], () => 0), null);
  /* 只有旧规则关键词命中的不算已确认 */
  assert.deepEqual(E.confirmedPool([{ n: 'a/b', v: 1 }]), []);
});

/* ---------- 链接 ---------- */
test('地址栏参数能还原同一组筛选；不认识的取值退回默认', () => {
  assert.deepEqual(E.readFilters('?lang=en&language=Rust&evidence=matched&license=MITNC&sort=found&q=mit'), {
    q: 'mit', lang: 'Rust', license: 'MITNC', evStatus: 'template', sort: 'found', justFound: false
  });
  assert.deepEqual(E.readFilters('?evidence=keyword'), { q: '', lang: 'ALL', license: 'ALL', evStatus: 'keyword', sort: 'stars', justFound: false });
  assert.deepEqual(E.readFilters('?license=MIT&evidence=nope&sort=random&language=%20'), { q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false });
  assert.deepEqual(E.readFilters(''), { q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false });
  assert.deepEqual(E.readFilters(null), { q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false });
  assert.equal(E.readFilters('?just=1').justFound, true);
  assert.equal(E.readFilters('?just=0').justFound, false);
  assert.equal(E.readFilters('?q=' + 'x'.repeat(200)).q.length, 80);
});

test('筛选链接只带非默认项，复制后再读回来是同一组结果', async () => {
  const share = (await import('../js/share.js')).default || globalThis.MITNC_SHARE;
  const f = { q: 'alpha', lang: 'Rust', license: 'variant', evStatus: 'clause', sort: 'found' };
  const link = share.listLink('https://piracola.github.io/no-claude/', E.linkState(f, 'en'), { shareFilter: true });
  assert.equal(link, 'https://piracola.github.io/no-claude/?lang=en&language=Rust&license=variant&evidence=clause&sort=found&q=alpha#list');
  assert.deepEqual(E.readFilters(link.slice(link.indexOf('?'), link.indexOf('#'))), { ...f, justFound: false });
  const plain = E.linkState(base, 'zh');
  /* 交给分享模块的键名就是地址栏参数名 */
  assert.deepEqual(plain, { lang: 'zh', language: '', license: '', evidence: '', sort: '', q: '' });
  assert.equal(share.listLink('https://piracola.github.io/no-claude/', plain, { shareFilter: true }), 'https://piracola.github.io/no-claude/?lang=zh#list');
  /* 「刚刚发现」也要能带走，否则打开链接只剩排序不同、基线条目又回来了 */
  globalThis.MITNC_SHARE = share;
  assert.equal(E.shareLink('https://piracola.github.io/no-claude/', { ...base, justFound: true, sort: 'found' }, 'zh'), 'https://piracola.github.io/no-claude/?lang=zh&sort=found&just=1#list');
  assert.equal(E.shareLink('https://piracola.github.io/no-claude/', base, 'zh'), 'https://piracola.github.io/no-claude/?lang=zh#list');
});

test('筛选变化写回地址栏：不新增历史记录，不动别人的参数，默认项被清掉', () => {
  const calls = [];
  const loc = { search: '?lang=zh&case=abc', pathname: '/no-claude/', hash: '#list' };
  const hist = { replaceState: (a, b, url) => calls.push(url) };
  assert.equal(E.syncUrl({ q: ' gate ', lang: 'Go', license: 'MITNC', evStatus: 'keyword', sort: 'recent', justFound: true }, loc, hist), true);
  assert.equal(calls[0], '/no-claude/?lang=zh&case=abc&q=gate&language=Go&license=MITNC&evidence=keyword&sort=recent&just=1#list');
  assert.deepEqual(E.readFilters(calls[0].slice(calls[0].indexOf('?'), calls[0].indexOf('#'))), { q: 'gate', lang: 'Go', license: 'MITNC', evStatus: 'keyword', sort: 'recent', justFound: true });
  E.syncUrl({ q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false }, loc, hist);
  assert.equal(calls[1], '/no-claude/?lang=zh&case=abc#list');
  /* 改不了地址栏（沙箱、老浏览器）就当没写，不影响筛选 */
  assert.equal(E.syncUrl({ q: 'x' }, null, null), false);
  assert.equal(E.syncUrl({ q: 'x' }, loc, { replaceState: () => { throw new Error('no'); } }), false);
});

/* ---------- 卡片与依据 ---------- */
test('未检查、仅 README 提及、检查未确认的卡片没有印章；找到关键词的才有', () => {
  for (const repo of [{ n: 'a/b', v: null }, { n: 'a/b', v: 0 }, { n: 'a/b', ev: { status: 'readme' } }, { n: 'a/b', ev: { status: 'failed' } }]) {
    const html = E.cardHtml({ u: 'https://github.com/a/b', s: 0, ...repo }, ctx);
    assert.ok(!html.includes('class="stamp"'), repo.v + ' ' + (repo.ev && repo.ev.status));
    assert.ok(html.includes('c-badge no'));
  }
  for (const repo of [{ n: 'a/b', v: 1 }, { n: 'a/b', ev: { status: 'keyword' } }, { n: 'a/b', ev: { status: 'clause', type: 'variant' } }, { n: 'a/b', ev: { status: 'template', type: 'MITNC' } }]) {
    const html = E.cardHtml({ u: 'https://github.com/a/b', s: 0, ...repo }, ctx);
    assert.ok(html.includes('<span class="stamp" aria-hidden="true">NO CLAUDE</span>'), (repo.ev && repo.ev.status) || 'v=1');
    assert.ok(html.includes('c-badge kw'));
  }
});

test('卡片里没有套在链接里的按钮，仓库名和简介按纯文本转义', () => {
  const html = E.cardHtml({ id: 5, n: '<img src=x onerror=alert(1)>', u: 'https://github.com/a/b', d: '"><script>alert(1)</script>', s: 12, l: 'Go', p: '2026-12-20T00:00:00Z', v: 1 }, ctx);
  assert.ok(!/<img|<script/.test(html));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  const anchors = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
  assert.equal(anchors.length, 1);
  anchors.forEach((a) => assert.ok(!/<button|<a\b/.test(a.slice(a.indexOf('>') + 1, -4))));
  assert.equal((html.match(/<button/g) || []).length, 1);
  assert.ok(html.includes('data-evidence="id:5"'));
  assert.equal(E.cardHtml({ n: 'a/b', u: 'javascript:alert(1)', s: 0 }, ctx).includes('javascript:'), false);
});

test('依据：文件路径、命中片段、检查时间、匹配规则、原文件固定链接和纠错入口都在', () => {
  const repo = { id: 9, n: 'a/b', u: 'https://github.com/a/b', s: 1, p: '2026-12-20T00:00:00Z', v: 1, fs: '2026-12-21T00:00:00Z', ev: {
    n: 'a/b', status: 'clause', type: 'variant', file: 'LICENSE', files: ['LICENSE', 'COPYING'], commit: 'c'.repeat(40), checkedAt: '2026-12-21T02:03:04Z',
    methodVersion: 'b3-1', snippet: 'No license <b>is granted</b> to any Excluded Party', needsReview: true, flags: ['multi-license'], missing: ['no-grant'],
    diff: { template: 'MITNC-1.0', missing: 1, extra: 2, missingLines: ['x <y>'], extraLines: [] }
  } };
  const html = E.evidenceHtml(repo, ctx);
  assert.ok(html.includes('<code>LICENSE</code>'));
  assert.ok(html.includes('No license &lt;b&gt;is granted&lt;/b&gt; to any Excluded Party'));
  assert.ok(!html.includes('<b>is granted</b>'));
  assert.ok(html.includes('2026-12-21 02:03 UTC'));
  assert.ok(html.includes('b3-1'));
  assert.ok(html.includes('https://github.com/a/b/blob/' + 'c'.repeat(40) + '/LICENSE'));
  assert.ok(html.includes('https://github.com/Piracola/no-claude/issues/new?title='));
  assert.ok(html.includes('COPYING'));
  assert.ok(html.includes(I18N.zh.list.ev.flags['multi-license']));
  assert.ok(html.includes(I18N.zh.list.ev.clauses['no-grant']));
  assert.ok(html.includes('x &lt;y&gt;'));
  /* 首次发现、最近推送、首次采用是三个事件；没有换证提交证据就不显示采用日 */
  assert.ok(html.includes('2026-12-21 00:00 UTC'));
  assert.ok(html.includes('2026-12-20 00:00 UTC'));
  assert.ok(html.includes(I18N.zh.list.ev.adoptedNone));
});

test('依据：旧记录只有文件路径，其余写未记录；固定链接只能指向 github.com', () => {
  const html = E.evidenceHtml({ n: 'a/b', u: 'u', s: 0, v: 1, legacyFile: 'LICENSE.md' }, ctx);
  assert.ok(html.includes('<code>LICENSE.md</code>'));
  assert.ok(html.includes('https://github.com/a/b/blob/HEAD/LICENSE.md'));
  assert.ok(html.includes(I18N.zh.list.ev.notRecorded));
  assert.ok(html.includes(I18N.zh.list.ev.rules.legacyKeyword.slice(0, 6)));
  assert.equal(E.permalink({ n: 'a/b' }, 'c'.repeat(40), '../../etc/passwd'), '');
  assert.equal(E.permalink({ n: 'a b/c' }, 'c'.repeat(40), 'LICENSE'), '');
  assert.equal(E.permalink({ n: 'a/b' }, 'not-a-sha', 'LICENSE'), 'https://github.com/a/b/blob/HEAD/LICENSE');
  /* 没有文件名就写未记录，不能凭印象补一个 LICENSE */
  const bare = E.evidenceHtml({ n: 'a/b', u: 'u', s: 0, v: 1 }, ctx);
  assert.ok(!bare.includes('LICENSE'));
  assert.ok(bare.includes(I18N.zh.list.ev.rules.legacyKeywordNoFile));
  assert.equal(bare.includes(I18N.zh.list.ev.notRecorded), true);
});

test('中英文文案：状态、类型、筛选和依据的键一一对应', () => {
  const shape = (v) => {
    if (Array.isArray(v)) return v.map(shape);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).sort().forEach((k) => { o[k] = shape(v[k]); });
      return o;
    }
    return typeof v;
  };
  assert.deepEqual(shape(I18N.zh.list), shape(I18N.en.list));
  assert.deepEqual(shape(I18N.zh.trend), shape(I18N.en.trend));
  E.STATUSES.forEach((s) => assert.equal(typeof I18N.zh.list.status[s], 'string'));
  E.TYPES.forEach((t) => assert.equal(typeof I18N.zh.list.types[t], 'string'));
  assert.equal(I18N.zh.list.status.keyword, '发现关键词待复核');
  assert.equal(I18N.zh.list.status.template, '与指定模板匹配');
  assert.equal(I18N.zh.list.types.variant, '其他 NO CLAUDE 变体');
});
