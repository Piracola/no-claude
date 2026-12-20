// B6 前端：NO CLAUDE 相关项目视图、依据弹窗里新增的模板版本 / 人工复核入口 / 结论历史。
// 全部用固定样本，不联网、不依赖浏览器。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import evidence from '../js/evidence.js';
import licenses from '../js/licenses.js';
import noclude from '../js/noclude.js';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8').replace(/\r/g, '');
const E = evidence;
const N = noclude;
const I18N = (() => { const w = {}; new Function('window', read('js/i18n.js'))(w); return w.MITNC_I18N; })();
const html = read('index.html');
const app = read('js/app.js');
const css = read('css/licenses.css');
const MITNC = read('tests/fixtures/mitnc-c60939f0/LICENSE');
const APACHE_NC = read('tests/fixtures/apache-nc-67a3315/LICENSE');
const AGPL_NC = read('tests/fixtures/agpl-nc-a9acdb2/LICENSE');
const SHA_A = 'a'.repeat(40);
const NOW = '2026-12-21T00:00:00Z';

const ctx = {
  T: I18N.zh,
  rank: 1,
  langOf: (r) => r.l || '未标注',
  timeLabel: (iso) => (iso ? 'T(' + iso + ')' : '')
};

function record(name, files, prev) {
  const rec = {
    n: name, status: 'clause', type: 'unknown', commit: SHA_A, checkedAt: NOW, methodVersion: E.METHOD_VERSION,
    file: files[0].name, files: files.map((f) => f.name), keyword: true, clause: true,
    flags: files.length > 1 ? ['multi-license'] : [], needsReview: files.length > 1, snippet: '', transient: false
  };
  const each = E.classifyEach(files, { templates: licenses.TEMPLATES });
  rec.fileResults = each;
  if (files.length === 1 && each[0].status === 'template') {
    rec.status = 'template'; rec.type = each[0].type; rec.templateId = each[0].templateId; rec.templateVersion = each[0].templateVersion;
    rec.flags = []; rec.needsReview = false;
  }
  if (prev) rec.history = [prev];
  return E.normalizeRecord(rec);
}

const SNAP = {
  query: 'MITNC-1.0 in:readme', generatedAt: '2026-12-20T09:22:00Z', total: 3,
  repos: [
    { id: 1, n: 'a/one', u: 'https://github.com/a/one', d: 'one', s: 10, l: 'JavaScript', p: '2026-12-20T00:00:00Z', v: 1 },
    { id: 2, n: 'b/two', u: 'https://github.com/b/two', d: 'two', s: 5, l: 'Python', p: '2026-12-19T00:00:00Z', v: 0 },
    { n: 'c/three', u: 'https://github.com/c/three', d: '', s: 1, l: '', p: '2026-12-18T00:00:00Z', v: null }
  ]
};
const DISCOVERY = {
  schema: 1, generatedAt: '2026-12-21T00:00:00Z',
  channels: [
    { id: 'readme-no-claude', kind: 'readme-query', query: '"NO CLAUDE" in:readme', queryVersion: 1, sort: 'stars', lastRunAt: NOW,
      totalCount: 1500, fetched: 2, ranges: [{ since: '2008-01-01', until: '2017-01-01', total: 900 }, { since: '2017-01-02', until: '2026-12-21', total: 600 }],
      uncovered: [{ since: '2026-12-21', until: '2026-12-21', total: 1200, reason: 'too-many' }], incomplete: false, note: '' },
    { id: 'self', kind: 'self-nomination', query: null, queryVersion: 1, sort: null, lastRunAt: NOW, totalCount: null, fetched: 0, ranges: [], uncovered: [], incomplete: false, note: '人工补录' }
  ],
  repos: [
    { id: 1, n: 'a/one', ch: ['readme-no-claude'], firstSeenAt: NOW },
    { id: 4, n: 'd/four', ch: ['readme-no-claude', 'self'], firstSeenAt: NOW }
  ]
};

/* ---------- 合并与去重 ---------- */
test('按仓库去重：快照和发现渠道的仓库合并，同一个仓库只算一个，渠道标签都留着', () => {
  const repos = N.buildRepos(SNAP, DISCOVERY);
  assert.deepEqual(repos.map((r) => r.n), ['a/one', 'b/two', 'c/three', 'd/four']);
  assert.deepEqual(repos[0].ch, ['readme-mitnc-1.0', 'readme-no-claude']);
  assert.deepEqual(repos[3].ch, ['readme-no-claude', 'self']);
  /* 快照字段保留；发现渠道来的仓库没有星标和简介 */
  assert.equal(repos[0].s, 10);
  assert.equal(repos[3].s, null);
  assert.equal(repos[3].d, '');
  /* 数字 ID 优先；旧条目缺 ID 时按大小写归一的 owner/repo 合并 */
  const byName = N.buildRepos({ repos: [{ n: 'x/y', s: 1 }] }, { repos: [{ id: 9, n: 'X/Y', ch: ['manual'] }] });
  assert.equal(byName.length, 1);
  assert.equal(byName[0].id, 9);
  assert.deepEqual(byName[0].ch, ['readme-mitnc-1.0', 'manual']);
  /* ID 不同的同名仓库不合并 */
  const two = N.buildRepos({ repos: [{ id: 1, n: 'x/y' }] }, { repos: [{ id: 2, n: 'x/y', ch: ['manual'] }] });
  assert.equal(two.length, 2);
  /* 数据文件缺失或格式不对时不炸 */
  assert.deepEqual(N.buildRepos(null, null), []);
  assert.deepEqual(N.buildRepos({}, {}), []);
  assert.equal(N.buildRepos(SNAP, { repos: [{ n: 'e/five' }] }).length, 3, '没有渠道标签的条目不进视图');
});

test('口径表：旧查询和每个渠道各列各的，命中数单独给，不相加', () => {
  const repos = N.buildRepos(SNAP, DISCOVERY);
  const rows = N.channelRows(SNAP, DISCOVERY, repos);
  assert.deepEqual(rows.map((r) => [r.id, r.count]), [['readme-mitnc-1.0', 3], ['readme-no-claude', 2], ['self', 1]]);
  assert.equal(rows[0].query, 'MITNC-1.0 in:readme');
  assert.equal(rows[0].total, 3);
  assert.equal(rows[1].total, 1500);
  assert.equal(rows[1].uncovered.length, 1, '未覆盖范围要留着');
  assert.equal(rows[2].query, '');
  /* 各口径命中数相加会大于总数：页面只给按仓库去重后的总数 */
  const sum = rows.reduce((a, r) => a + r.count, 0);
  assert.equal(sum, 6);
  assert.equal(repos.length, 4);
  /* 没有发现渠道时只有旧查询一行 */
  assert.equal(N.channelRows(SNAP, null, N.buildRepos(SNAP, null)).length, 1);
  const table = N.channelTable(rows, I18N.zh);
  assert.ok(table.includes('<table class="nc-channels">'));
  assert.ok(table.includes('MITNC-1.0 in:readme'));
  assert.ok(table.includes('本站快照（旧查询）'));
  assert.ok(table.includes('README 查询'));
  assert.ok(table.includes('作者自荐'));
  assert.ok(table.includes('1 个区间没取到'), '未覆盖范围要写出来');
  assert.ok(table.includes('接口报告总数'));
});

test('类型筛选：多许可证仓库在每个匹配的类型里都出现；没有记录的条目只算未知', () => {
  const repos = N.buildRepos(SNAP, DISCOVERY);
  repos.forEach((r) => { r.ev = null; });
  repos[0].ev = record('a/one', [{ name: 'LICENSE', text: MITNC }]);
  repos[1].ev = record('b/two', [{ name: 'LICENSE', text: MITNC }, { name: 'COPYING', text: APACHE_NC }]);
  repos[2].ev = record('c/three', [{ name: 'LICENSE', text: AGPL_NC }]);
  assert.deepEqual(N.typeKeysOf(repos[0]), ['MITNC']);
  assert.deepEqual(N.typeKeysOf(repos[1]).sort(), ['ApacheNC', 'MITNC']);
  assert.deepEqual(N.typeKeysOf(repos[2]), ['AGPLNC']);
  assert.deepEqual(N.typeKeysOf(repos[3]), ['unknown']);
  const counts = N.countsByType(repos);
  assert.deepEqual(counts, { MITNC: 2, ApacheNC: 1, AGPLNC: 1, variant: 0, unknown: 1 });
  assert.equal(N.filterRepos(repos, { type: 'MITNC' }).length, 2);
  assert.equal(N.filterRepos(repos, { type: 'ApacheNC' }).length, 1);
  assert.equal(N.filterRepos(repos, { type: 'AGPLNC' }).map((r) => r.n).join(), 'c/three');
  assert.equal(N.filterRepos(repos, { type: 'ALL' }).length, 4);
  assert.equal(N.filterRepos(repos, { channel: 'self' }).map((r) => r.n).join(), 'd/four');
  assert.equal(N.filterRepos(repos, { type: 'MITNC', channel: 'self' }).length, 0);
  const buttons = N.typeButtons(counts, 'MITNC', I18N.zh);
  assert.ok(buttons.includes('data-type="MITNC" aria-pressed="true"'));
  assert.ok(buttons.includes('ApacheNC (1)'));
  assert.ok(buttons.includes('data-type="ALL"'));
});

test('排序与卡片：星标多的在前，没有星标的排最后；多类型徽章和「星标未记录」如实显示', () => {
  const repos = N.buildRepos(SNAP, DISCOVERY);
  repos.forEach((r) => { r.ev = null; });
  repos[1].ev = record('b/two', [{ name: 'LICENSE', text: MITNC }, { name: 'COPYING', text: APACHE_NC }]);
  const sorted = N.sortRepos(repos);
  assert.deepEqual(sorted.map((r) => r.n), ['a/one', 'b/two', 'c/three', 'd/four']);
  const wall = N.wallHtml(sorted, ctx, 2);
  assert.equal((wall.match(/<article class="card"/g) || []).length, 2);
  const multi = E.cardHtml(sorted[1], Object.assign({}, ctx, { types: E.typesOf(sorted[1].ev) }));
  /* 一张卡片只有一行元信息：星标、语言、状态和类型各出现一次 */
  assert.equal((multi.match(/class="c-meta"/g) || []).length, 1);
  assert.equal((multi.match(/class="star"/g) || []).length, 1);
  assert.equal((multi.match(/class="c-badge/g) || []).length, 1);
  assert.ok(multi.includes('>MITNC</span>') && multi.includes('>ApacheNC</span>'), '两个类型徽章都要有');
  const noStars = E.cardHtml(sorted[3], ctx);
  assert.ok(noStars.includes('星标未记录'));
  /* 仓库名里的尖括号和引号不会变成标签 */
  const evil = E.cardHtml({ id: 5, n: 'x/<img src=x onerror=alert(1)>', d: '"><script>alert(1)</script>', s: 0, l: '', p: '' }, ctx);
  assert.ok(!evil.includes('<img'));
  assert.ok(!evil.includes('<script>'));
  assert.ok(evil.includes('&lt;img'));
});

/* ---------- 依据弹窗 ---------- */
test('依据：匹配模板时显示模板标识、版本和指向固定提交的来源链接', () => {
  const repo = { id: 1, n: 'a/one', p: '2026-12-20T00:00:00Z', ev: record('a/one', [{ name: 'LICENSE', text: APACHE_NC }]) };
  const out = E.evidenceHtml(repo, ctx);
  assert.ok(out.includes('ApacheNC-1.0'));
  assert.ok(out.includes('版本 1.0'));
  assert.ok(out.includes('https://github.com/PolyWorldModel/apache-no-claude/blob/67a3315287fd542438fc7aec0bcc8bca504c0ff4/LICENSE'));
  /* 没匹配模板的记录不显示模板行 */
  const other = E.evidenceHtml({ id: 2, n: 'b/two', p: '', ev: E.normalizeRecord({ n: 'b/two', status: 'clause', type: 'variant', methodVersion: E.METHOD_VERSION, checkedAt: NOW }) }, ctx);
  assert.ok(!other.includes('模板来源'));
});

test('依据：模板或规则升级过时说明按当时的版本解释，不回写成新版本', () => {
  const old = E.normalizeRecord({
    n: 'a/one', status: 'template', type: 'MITNC', templateId: 'MITNC-1.0', templateVersion: '1.0', methodVersion: 'b3-1',
    commit: SHA_A, checkedAt: '2026-12-01T00:00:00Z', file: 'LICENSE'
  });
  const out = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: old }, ctx);
  assert.ok(out.includes('ev-drift'));
  assert.ok(out.includes('b3-1'), '旧规则版本要留着');
  assert.ok(out.includes(E.METHOD_VERSION), '新规则版本只作为目标出现');
  assert.ok(!out.includes('"methodVersion":"' + E.METHOD_VERSION + '"'), '记录本身没有被改写');
  /* 当前版本的记录没有这条说明 */
  const fresh = E.normalizeRecord({ n: 'a/one', status: 'template', type: 'MITNC', templateId: 'MITNC-1.0', templateVersion: '1.0', methodVersion: E.METHOD_VERSION, commit: SHA_A, checkedAt: NOW, file: 'LICENSE' });
  assert.ok(!E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: fresh }, ctx).includes('ev-drift'));
});

test('依据：未匹配项给预填的人工复核入口，内容由用户自己提交', () => {
  const rec = E.normalizeRecord({
    n: 'a/one', status: 'clause', type: 'variant', methodVersion: E.METHOD_VERSION, commit: SHA_A, checkedAt: NOW,
    file: 'LICENSE', missing: ['no-pass-through'], flags: [], needsReview: true,
    diff: { template: 'MITNC-1.0', missing: 3, extra: 1, missingLines: [], extraLines: [] }
  });
  const repo = { id: 1, n: 'a/one', p: '', ev: rec };
  const out = E.evidenceHtml(repo, ctx);
  assert.ok(out.includes('ev-review-entry'));
  assert.ok(out.includes('提交人工复核'));
  assert.ok(out.includes('只有你自己点提交才会发出'));
  const url = E.reviewUrl(repo, rec, I18N.zh);
  assert.match(url, /^https:\/\/github\.com\/Piracola\/no-claude\/issues\/new\?title=/);
  const title = decodeURIComponent(url.split('title=')[1].split('&body=')[0]);
  const body = decodeURIComponent(url.split('&body=')[1]);
  assert.equal(title, '人工复核：a/one');
  ['a/one', 'LICENSE', SHA_A.slice(0, 7), '已核对排除条款', '其他 NO CLAUDE 变体', '不得转授权', E.METHOD_VERSION].forEach((s) => assert.ok(body.includes(s), '复核内容缺：' + s));
  assert.ok(body.includes('MITNC-1.0（1.0）') && body.includes('ApacheNC-1.0（1.0）') && body.includes('AGPLNC-1.0（1.0）'), '已登记模板清单要带上');
  assert.ok(body.includes('需要人工核对的地方'), '留给人填的地方');
  /* 匹配到模板的记录不需要复核入口 */
  const matched = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: record('a/one', [{ name: 'LICENSE', text: MITNC }]) }, ctx);
  assert.ok(!matched.includes('ev-review-entry'));
  /* 英文界面同一套键 */
  const en = E.reviewUrl(repo, rec, I18N.en);
  assert.ok(decodeURIComponent(en).includes('Manual review: a/one'));
});

test('依据：结论变更历史列出来；最近一次只是网络失败时说明显示的是上一次有效结论', () => {
  const prev = { checkedAt: '2026-12-01T00:00:00Z', status: 'template', type: 'MITNC', templateId: 'MITNC-1.0', templateVersion: '1.0', commit: SHA_A, methodVersion: 'b3-1', reason: null };
  const failed = E.normalizeRecord({
    n: 'a/one', status: 'failed', type: 'unknown', reason: 'network', transient: true, methodVersion: E.METHOD_VERSION, checkedAt: NOW, history: [prev]
  });
  const out = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: failed }, ctx);
  assert.ok(out.includes('结论变更记录'));
  assert.ok(out.includes('2026-12-01 00:00 UTC'));
  assert.ok(out.includes('MITNC-1.0 1.0'), '旧结论带着当时的模板版本');
  assert.ok(out.includes('ev-effective'));
  assert.ok(out.includes('上一次有效结论'));
  assert.ok(out.includes('与指定模板匹配'), '状态按上一次有效结论显示');
  /* 没有历史就不显示这两块 */
  const plain = E.evidenceHtml({ id: 1, n: 'a/one', p: '', ev: E.normalizeRecord({ n: 'a/one', status: 'clause', type: 'variant', methodVersion: E.METHOD_VERSION, checkedAt: NOW }) }, ctx);
  assert.ok(!plain.includes('结论变更记录'));
  assert.ok(!plain.includes('ev-effective'));
});

test('首次发现时间：登记簿里标成新发现的才算新增，基线导入的不算', () => {
  const reg = {
    schema: 1, methodVersion: E.METHOD_VERSION, generatedAt: null, baselineAt: NOW, records: {},
    firstSeen: {
      'id:1': { at: NOW, kind: 'discovered' },
      'id:2': { at: '2026-12-01T00:00:00Z', kind: 'baseline' },
      'name:c/three': { at: 'nope', kind: 'discovered' },
      'id:4': { at: NOW, kind: 'nope' }
    }
  };
  globalThis.MITNC_VERIFICATION = reg;
  try {
    assert.equal(E.firstSeenOf({ id: 1, n: 'a/one' }), NOW);
    assert.equal(E.firstSeenKindOf({ id: 1, n: 'a/one' }), 'discovered');
    assert.equal(E.firstSeenOf({ id: 2, n: 'b/two' }), null, '基线导入不算新增');
    assert.equal(E.firstSeenKindOf({ id: 2, n: 'b/two' }), 'baseline');
    assert.equal(E.firstSeenOf({ n: 'c/three' }), null, '时间格式不对的条目丢掉');
    assert.equal(E.firstSeenOf({ id: 4, n: 'd/four' }), null, '类型不认识的条目丢掉');
    assert.equal(E.firstSeenOf({ id: 9, n: 'e/five' }), null);
    /* 快照自带的 fs 优先 */
    assert.equal(E.firstSeenOf({ id: 2, n: 'b/two', fs: '2026-12-20T00:00:00Z' }), '2026-12-20T00:00:00Z');
    /* 刚刚发现只看新发现 */
    const pool = [{ id: 1, n: 'a/one' }, { id: 2, n: 'b/two' }];
    assert.deepEqual(pool.filter((r) => E.firstSeenOf(r)).map((r) => r.n), ['a/one']);
  } finally {
    delete globalThis.MITNC_VERIFICATION;
  }
  assert.equal(E.firstSeenOf({ id: 1, n: 'a/one' }), null, '登记簿没了就回到缺省');
});

/* ---------- 页面结构与文案 ---------- */
test('页面结构：新视图在趋势之后、梗图之前；脚本顺序和样式都接上', () => {
  const at = (s) => html.indexOf(s);
  assert.ok(at('id="trend"') < at('id="noclude"'));
  assert.ok(at('id="noclude"') < at('id="memes"'));
  assert.ok(html.includes('<section class="section" id="noclude" aria-labelledby="nocludeTitle">'));
  assert.ok(html.includes('id="nocludeBody"'));
  assert.ok(html.includes('data-i18n="noclude.fallback"'), '脚本没加载出来时有话说');
  assert.ok(html.includes('<link rel="stylesheet" href="css/licenses.css">'));
  assert.ok(at('js/evidence.js') < at('js/licenses.js'), '登记簿要用证据模块里的 MITNC 模板');
  assert.ok(at('js/licenses.js') < at('js/noclude.js'));
  assert.ok(at('js/noclude.js') < at('js/app.js'));
  assert.ok(at('data/discovery.js') < at('js/app.js'));
  assert.ok(app.includes('window.MITNC_NOCLUDE.init({ T: T, lang: LANG });'));
  /* 顶栏还是五项导航：新视图不抢导航 */
  assert.equal((html.match(/<nav class="nav"[\s\S]*?<\/nav>/) || [''])[0].split('<a ').length - 1, 5);
  /* 样式文件里有新视图和依据弹窗新增的类 */
  ['.nc-found', '.nc-channels', '.nc-type', '.ev-review-entry', '.ev-history', '.ev-drift'].forEach((c) => assert.ok(css.includes(c), '样式缺：' + c));
});

test('文案：中英文新键一一对应；已登记模板的说明不再说只有 MITNC-1.0', () => {
  const shape = (v) => {
    if (Array.isArray(v)) return v.map(shape);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).sort().forEach((k) => { o[k] = shape(v[k]); });
      return o;
    }
    return typeof v;
  };
  assert.deepEqual(shape(I18N.zh.noclude), shape(I18N.en.noclude));
  assert.deepEqual(shape(I18N.zh.list), shape(I18N.en.list));
  ['found', 'foundNote', 'channels', 'typesLabel', 'typeNote', 'all', 'count', 'more', 'empty', 'fallback'].forEach((k) => {
    assert.equal(typeof I18N.zh.noclude[k], 'string', k);
    assert.equal(typeof I18N.en.noclude[k], 'string', k);
  });
  ['name', 'query', 'version', 'at', 'count', 'total', 'uncovered', 'uncoveredN', 'uncoveredNone', 'incomplete', 'never', 'snapshot'].forEach((k) => {
    assert.equal(typeof I18N.zh.noclude.channel[k], 'string', k);
    assert.equal(typeof I18N.en.noclude.channel[k], 'string', k);
  });
  ['template', 'templateVersion', 'templateSource', 'driftLabel', 'driftTemplate', 'driftRule', 'effectiveNote', 'reviewEntry', 'reviewEntryNote', 'history', 'reasonUnknown'].forEach((k) => {
    assert.equal(typeof I18N.zh.list.ev[k], 'string', k);
    assert.equal(typeof I18N.en.list.ev[k], 'string', k);
  });
  assert.equal(typeof I18N.zh.list.ev.reviewIssue.body, 'string');
  assert.equal(typeof I18N.en.list.ev.reviewIssue.body, 'string');
  assert.equal(typeof I18N.zh.list.card.noStars, 'string');
  /* 旧文案说「已登记的模板只有 MITNC-1.0」，登记三种之后必须改掉 */
  assert.ok(!I18N.zh.list.filters.countsNote.includes('只有 MITNC-1.0'));
  assert.ok(!I18N.en.list.filters.countsNote.includes('only registered template is MITNC-1.0'));
  assert.ok(I18N.zh.list.filters.countsNote.includes('ApacheNC-1.0') && I18N.zh.list.filters.countsNote.includes('AGPLNC-1.0'));
  /* 跨口径不相加、只有本站已发现：两句话都要在 */
  assert.ok(I18N.zh.noclude.sub.includes('不能相加'));
  assert.ok(I18N.zh.noclude.found.includes('本站已发现'));
  assert.ok(I18N.en.noclude.found.includes('This site has found'));
});
