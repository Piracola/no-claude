// B3 名单接线：真实快照上的统计复算（T05）、卡片、页面结构和数据文件。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import evidence from '../js/evidence.js';
import { parseSnapshot, computeEvidence } from '../.github/scripts/update-total.mjs';
import { parseRegister, validateRegister, REGISTER_FILE, LEGACY_FILE } from '../.github/scripts/verify-licenses.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const E = evidence;
const SNAP = parseSnapshot(read('js/data.js'));
const I18N = (() => { const w = {}; new Function('window', read('js/i18n.js'))(w); return w.MITNC_I18N; })();
const html = read('index.html');
const app = read('js/app.js');
const css = read('css/trend.css');
const ctx = { T: I18N.zh, rank: 1, langOf: (r) => r.l || '未标注', timeLabel: (iso) => (iso ? 'T' : '') };
const count = (s, re) => (s.match(re) || []).length;

test('T05：快照自带的抽查口径能在本地复算；登记簿有没有核验数据都不影响这些不变量', () => {
  const register = parseRegister(read(REGISTER_FILE));
  const index = E.indexRecords(register);
  const repos = SNAP.repos.map((r) => Object.assign({}, r, { ev: E.recordFor(index, r) }));
  const by = {};
  repos.forEach((r) => { const s = E.statusOf(r, r.ev); by[s] = (by[s] || 0) + 1; });
  /* 没有核验记录的条目：状态由快照的 v 字段决定 */
  repos.forEach((r) => {
    if (r.ev) return;
    assert.equal(E.statusOf(r, r.ev), r.v === 1 ? 'keyword' : (r.v === 0 ? 'unconfirmed' : 'unchecked'), r.n);
  });
  /* 状态分布的总和等于快照条目数，每一项都是已知状态 */
  assert.equal(Object.keys(by).reduce((sum, k) => sum + by[k], 0), SNAP.repos.length);
  Object.keys(by).forEach((k) => assert.ok(E.STATUSES.includes(k), k));
  /* 快照里 v===1 的条数仍然等于快照自己记的关键词命中数 */
  const v1 = SNAP.repos.filter((r) => r.v === 1).length;
  const v0 = SNAP.repos.filter((r) => r.v === 0).length;
  const vNull = SNAP.repos.filter((r) => r.v == null).length;
  assert.equal(v1, SNAP.evidence.keywordMatches);
  /* 类型只会是已知的五种；登记簿为空时一律未知 */
  repos.forEach((r) => assert.ok(E.TYPES.includes(E.typeOf(r.ev)), r.n));
  if (index.count === 0) {
    assert.equal(repos.filter((r) => E.typeOf(r.ev) !== 'unknown').length, 0, '没有核验记录时类型一律未知');
  }
  const owners = new Set(SNAP.repos.filter((r) => r.v === 1).map((r) => r.n.split('/')[0].toLowerCase()));
  const ev = computeEvidence(SNAP.repos, SNAP.evidence);
  assert.equal(ev.sampleSize, SNAP.repos.length);
  assert.equal(ev.keywordMatches, v1);
  assert.equal(ev.checked, v1 + v0);
  assert.equal(ev.unconfirmed, v0);
  assert.equal(ev.unchecked, vNull);
  assert.equal(ev.ownerCount, owners.size);
  /* 重算出来的口径和快照里存着的一致 */
  assert.equal(SNAP.evidence.sampleSize, ev.sampleSize);
  assert.equal(SNAP.evidence.checked, ev.checked);
  assert.equal(SNAP.evidence.keywordMatches, ev.keywordMatches);
  assert.equal(SNAP.evidence.ownerCount, ev.ownerCount);
  assert.equal(SNAP.evidence.unconfirmed, ev.unconfirmed);
  assert.equal(SNAP.evidence.unchecked, ev.unchecked);
  /* 抽查口径只认快照自带的 evidence，实时合并进来的仓库不参与 */
  assert.ok(app.includes('state.evidence = readEvidence(SNAP);'));
});

test('T05：每张卡片恰好一个「查看依据」按钮；印章只出现在关键词、排除条款或模板匹配的卡片上', () => {
  const index = E.indexRecords(parseRegister(read(REGISTER_FILE)));
  let stamps = 0, keyword = 0, buttons = 0;
  SNAP.repos.forEach((r) => {
    const repo = Object.assign({}, r, { ev: E.recordFor(index, r) });
    const status = E.statusOf(repo, repo.ev);
    if (E.hasKeyword(status)) keyword++;
    const card = E.cardHtml(repo, ctx);
    if (card.includes('class="stamp"')) {
      stamps++;
      assert.ok(E.hasKeyword(status), r.n + ' 不该盖章：' + status);
    } else {
      assert.ok(!E.hasKeyword(status), r.n + ' 该盖章：' + status);
      assert.ok(card.includes('c-badge no'), r.n);
    }
    assert.ok(!card.includes('已核实') && !card.includes('已采用'), r.n);
    buttons += count(card, /<button/g);
    const anchors = card.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
    anchors.forEach((a) => assert.ok(!/<button/.test(a), r.n + ' 链接里套了按钮'));
  });
  /* 盖章数等于带关键词的条数，按钮数等于条目数：不写死具体数字 */
  assert.equal(stamps, keyword);
  assert.equal(buttons, SNAP.repos.length);
});

test('核验记录文件的结构合法：每条记录都能归一化、键和内容对得上；旧抽查索引只搬文件名', () => {
  const reg = parseRegister(read(REGISTER_FILE));
  assert.equal(reg.schema, 1);
  assert.equal(reg.methodVersion, E.METHOD_VERSION);
  assert.ok(reg.generatedAt === null || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(String(reg.generatedAt)));
  /* 登记簿有没有数据都行：逐条检查结构，不写死「必须是空的」 */
  assert.deepEqual(validateRegister(reg), []);
  const index = E.indexRecords(reg);
  assert.equal(index.count, Object.keys(reg.records).length);
  Object.keys(reg.records).forEach((k) => {
    const rec = E.normalizeRecord(reg.records[k]);
    assert.ok(rec, k);
    assert.equal(E.repoKey({ id: rec.id, n: rec.n }), k);
  });
  /* 旧抽查索引只是文件名的搬运，不含结论；条数跟着 data/verified.json 走 */
  const legacy = JSON.parse(read(LEGACY_FILE).replace(/^window\.MITNC_LEGACY_CHECK = /, '').replace(/;\s*$/, ''));
  const verified = JSON.parse(read('data/verified.json'));
  assert.equal(Object.keys(legacy.records).length, verified.filter((e) => e && e.verified === true && typeof e.file === 'string' && e.file).length);
  Object.values(legacy.records).forEach((v) => assert.deepEqual(Object.keys(v), ['file']));
});

test('页面结构：趋势在名单之后、梗图之前，控件和弹窗都在', () => {
  const at = (s) => html.indexOf(s);
  assert.ok(at('id="list"') < at('id="trend"'));
  assert.ok(at('id="trend"') < at('id="memes"'));
  assert.ok(html.includes('<section class="section" id="trend" aria-labelledby="trendTitle">'));
  assert.ok(html.includes('<link rel="stylesheet" href="css/trend.css">'));
  assert.ok(at('js/evidence.js') < at('js/app.js'));
  assert.ok(at('js/trend.js') < at('js/app.js'));
  ['license', 'evidence', 'clearFilters', 'shareFilters', 'justFound', 'randomVisit', 'filterShareStatus', 'listViewNote', 'spotlight', 'evidenceDialog', 'evidenceBody'].forEach((id) => {
    assert.ok(html.includes('id="' + id + '"'), id);
  });
  assert.ok(html.includes('<option value="found" data-i18n="list.sorts.found">'));
  assert.ok(html.includes('<p class="note" id="evidence">'));
  assert.ok(html.includes('href="#trend"'));
  assert.ok(html.includes('href="#list" data-i18n="trend.back"'));
  /* 顶栏还是五项导航，趋势不占导航 */
  const nav = /<nav class="nav"[\s\S]*?<\/nav>/.exec(html)[0];
  assert.equal(count(nav, /<a href="#/g), 5);
  assert.ok(!nav.includes('#trend'));
});

test('app.js：加载两个可缺省的数据文件，读取地址栏筛选，初始化证据和趋势', () => {
  assert.ok(app.includes("load('data/verification.js');"));
  assert.ok(app.includes("load('data/legacy-check.js');"));
  assert.ok(app.includes('var pending = 5;'));
  assert.ok(app.includes('E.readFilters(location.search)'));
  assert.ok(app.includes('E.init(evCtx());'));
  assert.ok(app.includes('window.MITNC_TREND.init('));
  assert.ok(app.includes('E.mergeLive(state.repos, state.index, item, now)'));
  /* 兜底卡片还在：证据模块没加载出来时名单照常显示 */
  assert.ok(app.includes("r.v === 1 ? '<span class=\"stamp\""));
  assert.ok(!/fill\(/.test(app));
});

test('样式：卡片按钮浮在整卡链接之上，趋势点有键盘焦点样式，打印和窄屏有规则', () => {
  assert.ok(css.includes('.c-link::after'));
  assert.ok(css.includes('.c-foot {'));
  assert.ok(css.includes('z-index: 1'));
  /* 焦点样式来自 style.css 的全局 :focus-visible；这里确认趋势点没有被去掉轮廓 */
  assert.ok(read('css/style.css').includes(':focus-visible'));
  assert.ok(!/\.trend-dot[^{]*\{[^}]*outline:\s*none/.test(css));
  assert.ok(css.includes('@media print'));
  assert.ok(css.includes('@media (max-width: 600px)'));
  assert.ok(css.includes('.spotlight[hidden] { display: none; }'));
  assert.ok(css.includes('.trend[hidden] { display: none; }'));
});

test('带上核验记录后，同一份快照可以按许可证类型和证据状态筛出结果', () => {
  const reg = { schema: 1, methodVersion: 'b3-1', generatedAt: null, records: {
    'name:qist/tvgate': { n: 'qist/tvgate', status: 'template', type: 'MITNC', file: 'LICENSE', commit: 'a'.repeat(40), checkedAt: '2026-12-21T00:00:00Z', snippet: 'x' },
    'name:weiyangzen/raisin': { n: 'weiyangzen/raisin', status: 'clause', type: 'variant', file: 'LICENSE', commit: 'b'.repeat(40), checkedAt: '2026-12-21T00:00:00Z', snippet: 'y' }
  } };
  const index = E.indexRecords(reg);
  const repos = SNAP.repos.map((r) => Object.assign({}, r, { ev: E.recordFor(index, r) }));
  const f = { q: '', lang: 'ALL', license: 'ALL', evStatus: 'ALL', sort: 'stars', justFound: false };
  assert.deepEqual(E.filterAndSort(repos, Object.assign({}, f, { license: 'MITNC' }), ctx).map((r) => r.n), ['qist/tvgate']);
  assert.deepEqual(E.filterAndSort(repos, Object.assign({}, f, { license: 'variant' }), ctx).map((r) => r.n), ['weiyangzen/raisin']);
  assert.deepEqual(E.filterAndSort(repos, Object.assign({}, f, { evStatus: 'template' }), ctx).map((r) => r.n), ['qist/tvgate']);
  assert.equal(E.filterAndSort(repos, Object.assign({}, f, { evStatus: 'keyword' }), ctx).length, 458);
  assert.equal(E.filterAndSort(repos, Object.assign({}, f, { evStatus: 'unconfirmed' }), ctx).length, 41);
  assert.equal(E.filterAndSort(repos, Object.assign({}, f, { evStatus: 'unchecked' }), ctx).length, 866);
  const facets = E.facets(repos, f, ctx);
  assert.deepEqual(facets.license, { unknown: 1365, MITNC: 1, variant: 1, ALL: 1367 });
  assert.equal(facets.evidence.ALL, 1367);
  /* 随机拜访的池子只有已确认存在排除条款的两项 */
  assert.deepEqual(E.confirmedPool(E.filterAndSort(repos, f, ctx)).map((r) => r.n).sort(), ['qist/tvgate', 'weiyangzen/raisin']);
  /* 抽查分母不跟着核验记录变 */
  assert.deepEqual(computeEvidence(SNAP.repos, SNAP.evidence), SNAP.evidence);
});

test('工作流：核验是单独一步，失败不影响总数更新和部署；产物不合格就丢弃', () => {
  const yml = read('.github/workflows/pages.yml');
  const steps = yml.split(/\n      - /).slice(1);
  const verify = steps.find((s) => s.includes('verify-licenses.mjs') && !s.includes('--check'));
  assert.ok(verify, '没有核验步骤');
  assert.ok(verify.includes('continue-on-error: true'));
  const commit = steps.find((s) => s.includes('git commit'));
  assert.ok(commit.includes('data/verification.js'));
  assert.ok(commit.includes('data/legacy-check.js'));
  assert.ok(yml.includes('verify-licenses.mjs --check'));
  assert.ok(yml.includes('git checkout -- data/verification.js data/legacy-check.js'));
  /* 核验步骤排在总数更新之后 */
  assert.ok(yml.indexOf('update-total.mjs\n') < yml.indexOf('verify-licenses.mjs'));
});
