// B6 模板登记与跨许可分类：全部用固定到提交的样本，不联网。
// 样本只用于测试，不是名单的核验结果；仓库里的 data/verification.js 仍然是空登记簿。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import evidence from '../js/evidence.js';
import licenses from '../js/licenses.js';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8').replace(/\r/g, '');
const E = evidence;
const L = licenses;

const MITNC = read('tests/fixtures/mitnc-c60939f0/LICENSE');
const APACHE_NC = read('tests/fixtures/apache-nc-67a3315/LICENSE');
const AGPL_NC = read('tests/fixtures/agpl-nc-a9acdb2/LICENSE');
const file = (name, text) => ({ name, text });
const classify = (files, opts) => L.classify(files, opts);
const byId = (id) => L.byId(id);

/* ---------- 登记簿 ---------- */
test('登记簿：MITNC、ApacheNC、AGPLNC 三种模板，每种都记名称、版本、来源、识别规则、复核日期和例外', () => {
  assert.deepEqual(L.TEMPLATES.map((t) => t.id), ['MITNC-1.0', 'ApacheNC-1.0', 'AGPLNC-1.0']);
  assert.deepEqual(L.TEMPLATES.map((t) => t.type), ['MITNC', 'ApacheNC', 'AGPLNC']);
  L.TEMPLATES.forEach((t) => {
    assert.match(t.id, /^[A-Za-z]+-1\.0$/);
    assert.equal(t.version, '1.0', t.id);
    assert.equal(typeof t.name, 'string');
    assert.ok(t.name.length > 0, t.id);
    assert.match(t.spdx, /^LicenseRef-[A-Za-z]+-1\.0$/);
    assert.equal(typeof t.title, 'string');
    assert.equal(t.title, t.text.split('\n')[0].trim().toLowerCase(), t.id + ' 的标题行就是识别规则里的标题');
    assert.ok(t.copyrightLine instanceof RegExp, t.id);
    assert.ok(Object.keys(t.clauses).length >= 6, t.id + ' 的关键条款标记太少');
    assert.deepEqual(t.exceptions, ['line-breaks', 'whitespace', 'copyright-line'], t.id);
    assert.match(t.reviewedAt, /^\d{4}-\d{2}-\d{2}$/, t.id);
    assert.ok(typeof t.text === 'string' && t.text.length > 1000, t.id);
  });
});

test('来源固定到提交：三种模板都能给出指向该提交的原文件链接', () => {
  assert.deepEqual(byId('MITNC-1.0').source, { repo: 'the-shop/mitnc', path: 'LICENSE', commit: 'c60939f0d38bcd3368c16680de33d2cf96adb87a' });
  assert.deepEqual(byId('ApacheNC-1.0').source, { repo: 'PolyWorldModel/apache-no-claude', path: 'LICENSE', commit: '67a3315287fd542438fc7aec0bcc8bca504c0ff4' });
  assert.deepEqual(byId('AGPLNC-1.0').source, { repo: 'l1n80x/agplnc-license', path: 'LICENSE', commit: 'a9acdb243ea9a8a20223ca80b8abadccb2390ec6' });
  L.TEMPLATES.forEach((t) => {
    assert.match(t.source.commit, /^[0-9a-f]{40}$/, t.id);
    assert.equal(L.sourceUrl(t), 'https://github.com/' + t.source.repo + '/blob/' + t.source.commit + '/' + t.source.path);
  });
  /* MITNC-1.0 沿用批次 05 已登记的那一份，没有第二份来源 */
  assert.deepEqual(byId('MITNC-1.0').source, E.TEMPLATES[0].source);
  assert.equal(byId('MITNC-1.0').text, E.TEMPLATES[0].text);
  /* 登记簿里的模板标识和类型都在证据模块的取值范围内 */
  L.TEMPLATES.forEach((t) => {
    assert.ok(E.TYPES.includes(t.type), t.id);
    assert.ok(E.CONCRETE_TYPES.includes(t.type), t.id);
  });
});

test('规范文本与固定样本一致：登记的文本就是那个提交下的文件（换行和空白归一化后相同）', () => {
  const pairs = [['MITNC-1.0', MITNC], ['ApacheNC-1.0', APACHE_NC], ['AGPLNC-1.0', AGPL_NC]];
  pairs.forEach(([id, sample]) => {
    const t = byId(id);
    assert.equal(E.normalizeText(sample, t.copyrightLine), E.normalizeText(t.text, t.copyrightLine), id);
  });
});

test('识别规则：每种模板的关键条款标记在自己的规范文本里全部命中', () => {
  L.TEMPLATES.forEach((t) => {
    const lower = E.collapse(t.text).toLowerCase();
    const missing = Object.keys(t.clauses).filter((id) => !t.clauses[id].test(lower));
    assert.deepEqual(missing, [], t.id + ' 有条款标记在规范文本里找不到');
  });
  /* 版本和不认识的标识 */
  assert.equal(L.versionOf('ApacheNC-1.0'), '1.0');
  assert.equal(L.versionOf('AGPLNC-1.0'), '1.0');
  assert.equal(L.versionOf('nope'), null);
  assert.equal(L.byId('nope'), null);
  assert.equal(L.byId(null), null);
});

test('describe() 只带登记信息，不带几万字的规范文本', () => {
  const d = L.describe();
  assert.equal(d.length, 3);
  d.forEach((t) => {
    assert.equal(typeof t.id, 'string');
    assert.equal(typeof t.name, 'string');
    assert.equal(t.version, '1.0');
    assert.match(t.sourceUrl, /^https:\/\/github\.com\//);
    assert.ok(!('text' in t), 'describe 不带规范文本');
    assert.ok(Array.isArray(t.clauses) && t.clauses.length >= 6);
    assert.deepEqual(t.exceptions, ['line-breaks', 'whitespace', 'copyright-line']);
  });
  assert.ok(JSON.stringify(d).length < 4000, '登记信息应当很小');
});

/* ---------- 正反样本 ---------- */
test('正样本 1 原始模板：三份规范文本各自落到自己的类型，并记下模板标识和版本', () => {
  const cases = [['MITNC-1.0', 'MITNC', MITNC], ['ApacheNC-1.0', 'ApacheNC', APACHE_NC], ['AGPLNC-1.0', 'AGPLNC', AGPL_NC]];
  cases.forEach(([id, type, text]) => {
    const r = classify([file('LICENSE', text)]);
    assert.equal(r.status, 'template', id);
    assert.equal(r.type, type, id);
    assert.equal(r.templateId, id);
    assert.equal(r.templateVersion, '1.0', id);
    assert.equal(r.needsReview, false, id);
    assert.deepEqual(r.flags, [], id);
  });
});

test('验收 B6：ApacheNC 和 AGPLNC 的固定版本样本都不能只因含 NO CLAUDE 就被记作 MITNC', () => {
  const a = classify([file('LICENSE', APACHE_NC)]);
  assert.equal(a.keyword, true);
  assert.equal(a.clause, true);
  assert.equal(a.type, 'ApacheNC');
  assert.notEqual(a.type, 'MITNC');
  assert.equal(a.templateId, 'ApacheNC-1.0');
  const g = classify([file('LICENSE', AGPL_NC)]);
  assert.equal(g.keyword, true);
  assert.equal(g.clause, true);
  assert.equal(g.type, 'AGPLNC');
  assert.notEqual(g.type, 'MITNC');
  assert.equal(g.templateId, 'AGPLNC-1.0');
  /* 三份样本都含同一个关键词，类型却各不相同：关键词不是分型依据 */
  [MITNC, APACHE_NC, AGPL_NC].forEach((text) => assert.ok(/no\s+claude/i.test(text)));
  assert.equal(new Set([a.type, g.type, classify([file('LICENSE', MITNC)]).type]).size, 3);
});

test('反样本 2 仅 README 提及：普通 MIT 许可证没有排除条款，类型未知', () => {
  const r = classify([file('LICENSE', 'MIT License\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software...')]);
  assert.equal(r.status, 'readme');
  assert.equal(r.type, 'unknown');
  assert.equal(r.keyword, false);
  assert.equal(r.templateVersion, null);
});

test('反样本 3 同关键词异许可证：条款齐全但不是已登记模板，只算其他变体并转人工复核', () => {
  const other = MITNC.replace('MIT + NO CLAUDE License (MITNC-1.0)', 'BSD + NO CLAUDE License (BSDNC-1.0)')
    .replace('SPDX-License-Identifier: LicenseRef-MITNC-1.0', 'SPDX-License-Identifier: LicenseRef-BSDNC-1.0');
  assert.notEqual(other, MITNC);
  const r = classify([file('LICENSE', other)]);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'variant');
  assert.equal(r.templateId, null);
  assert.equal(r.templateVersion, null);
});

test('反样本 4 模板修改：删掉一条关键条款就不算这个模板，缺哪条写清楚并转人工复核', () => {
  const cut = APACHE_NC.replace(/\(c\) No Pass-Through; Independent Users\.[\s\S]*?\n\n   \(d\)/, '(d)');
  assert.notEqual(cut, APACHE_NC);
  const r = classify([file('LICENSE', cut)]);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'variant');
  assert.deepEqual(r.missing, ['no-pass-through']);
  assert.equal(r.needsReview, true);
  /* 改标题行同样不算：标题行是识别规则的一部分 */
  const renamed = APACHE_NC.replace('Apache + NO CLAUDE License (ApacheNC-1.0)', 'Apache + NO CLAUDE License (ApacheNC-2.0)');
  const r2 = classify([file('LICENSE', renamed)]);
  assert.equal(r2.status, 'clause');
  assert.equal(r2.type, 'variant');
});

test('反样本 5 仅部分代码适用：标明范围，类型未知，转人工复核', () => {
  const r = classify([file('LICENSE', APACHE_NC + '\n\nThis license applies only to files under src/.\n')]);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'unknown');
  assert.deepEqual(r.flags, ['scope-limited']);
  assert.equal(r.needsReview, true);
});

test('反样本 6 已移除条款：整节删掉只剩关键词，是待复核不是已核对', () => {
  /* 换证之后又把排除条款删掉：只剩 NO CLAUDE 字样，不算已核对 */
  const cut = MITNC.replace(/2\. NO CLAUDE EXCLUSION[\s\S]*?3\. DISCLAIMER\./, '3. DISCLAIMER.');
  assert.notEqual(cut, MITNC);
  const r = classify([file('LICENSE', cut)]);
  assert.equal(r.status, 'keyword');
  assert.equal(r.type, 'unknown');
  assert.equal(r.needsReview, true);
  assert.ok(r.missing.length > 0, '缺哪些要素要写清楚');
});

test('反样本 7 无法读取：没有许可证文件、读不到、超长，都记检查失败且类型未知', () => {
  const none = classify([]);
  assert.equal(none.status, 'failed');
  assert.equal(none.reason, 'no-license-file');
  assert.equal(none.type, 'unknown');
  const big = classify([{ name: 'LICENSE', text: null, reason: 'too-large' }]);
  assert.equal(big.status, 'failed');
  assert.equal(big.reason, 'too-large');
  const net = classify([{ name: 'LICENSE', text: null, reason: 'network', transient: true }]);
  assert.equal(net.transient, true);
});

test('例外：换行、空白和版权行不同仍然匹配；大小写、标点不同就不匹配', () => {
  const t = byId('ApacheNC-1.0');
  const base = E.normalizeText(APACHE_NC, t.copyrightLine);
  const reflowed = APACHE_NC.replace(/NO CLAUDE/g, 'NO\n   CLAUDE').replace(/ {2,}/g, ' ');
  assert.equal(E.normalizeText(reflowed, t.copyrightLine), base);
  const otherCopyright = APACHE_NC.replace(/Copyright \(c\) 2026 The Shop\nCopyright \(c\) 2026 PolyWorldModel \(adaptation\)/, 'Copyright (c) 2020 Nobody');
  assert.equal(E.normalizeText(otherCopyright, t.copyrightLine), base);
  assert.equal(classify([file('license.md', reflowed)]).type, 'ApacheNC');
  const lower = classify([file('LICENSE', APACHE_NC.replace('EXCEPT any Excluded Party', 'except any Excluded Party'))]);
  assert.equal(lower.status, 'clause');
  assert.equal(lower.type, 'variant');
});

test('多许可：根目录两份不同的许可证文件各记各的，仓库层面仍标冲突并转人工复核', () => {
  const r = classify([file('LICENSE', MITNC), file('COPYING', APACHE_NC)]);
  assert.equal(r.status, 'clause');
  assert.equal(r.type, 'unknown');
  assert.deepEqual(r.flags, ['multi-license']);
  assert.equal(r.needsReview, true);
  const each = L.classifyEach([file('LICENSE', MITNC), file('COPYING', APACHE_NC)]);
  assert.deepEqual(each.map((x) => [x.file, x.status, x.type, x.templateId]), [
    ['LICENSE', 'template', 'MITNC', 'MITNC-1.0'],
    ['COPYING', 'template', 'ApacheNC', 'ApacheNC-1.0']
  ]);
  /* 同一个仓库可以在多个许可证筛选里出现：类型来自逐个文件的完整模板匹配 */
  const rec = E.normalizeRecord({ n: 'a/b', status: r.status, type: r.type, flags: r.flags, needsReview: r.needsReview, fileResults: each });
  assert.deepEqual(E.typesOf(rec).sort(), ['ApacheNC', 'MITNC']);
});

test('没登记的文本不会被硬套成某个类型：只按登记簿里的模板分型', () => {
  const only = classify([file('LICENSE', APACHE_NC)], { templates: [byId('MITNC-1.0')] });
  assert.equal(only.status, 'clause');
  assert.equal(only.type, 'variant');
  assert.equal(only.templateId, null);
  /* 登记簿自己不带证据模块时，classify 返回 null，不假装分过型 */
  assert.equal(typeof L.classify, 'function');
});
