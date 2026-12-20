// B1 文案回归：口径、时间线历史数字、梗图数字、卡片印章、标题和 SEO 描述。
// 只读仓库里的静态文件，不联网。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseHistory } from '../.github/scripts/update-total.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');

function loadGlobal(rel, name) {
  const window = {};
  new Function('window', read(rel))(window);
  return window[name];
}

const I18N = loadGlobal('js/i18n.js', 'MITNC_I18N');
const MEMES = loadGlobal('js/memes.js', 'MITNC_MEMES');
const html = read('index.html');
const css = read('css/style.css');
const app = read('js/app.js');
const history = parseHistory(read('data/history.js'));
const SAMPLE = history.points.find((p) => p.observedAt === '2026-12-20T15:01:27Z');
const NUM = SAMPLE ? SAMPLE.readmeTotal.toLocaleString('en-US') : '';
const lastTimeline = (lang) => I18N[lang].timeline[I18N[lang].timeline.length - 1];
const datedCard = MEMES.find((m) => m.made && JSON.stringify(m.cap).includes(NUM));

test('时间线和梗图不再注入实时总数', () => {
  for (const lang of ['zh', 'en']) {
    for (const item of I18N[lang].timeline) {
      assert.ok(!/\{n\}/.test(item.fact + (item.side || '')), lang + ' ' + item.d);
    }
  }
  assert.ok(!JSON.stringify(MEMES).includes('{n}'));
  assert.ok(!/fill\(/.test(app), 'app.js 里不该再有填数字的函数');
});

test('12-20 的历史数字和时间来自历史序列里的采样点', () => {
  assert.ok(SAMPLE, '历史序列里没有 2026-12-20T15:01:27Z 的点');
  assert.equal(NUM, '3,538');
  for (const lang of ['zh', 'en']) {
    const item = lastTimeline(lang);
    assert.equal(item.d, '12-20');
    assert.ok(item.fact.includes(NUM), lang);
    assert.ok(item.fact.includes('15:01 UTC'), lang);
    assert.equal(item.live, true, lang + ' 要有「查看当前数量」入口');
  }
  assert.ok(datedCard, '找不到写历史数字的自制梗图');
  for (const lang of ['zh', 'en']) {
    assert.ok(datedCard.cap[lang].includes(NUM), lang);
    assert.ok(datedCard.cap[lang].includes('15:01 UTC'), lang);
    assert.ok(datedCard.body[lang].includes(NUM), lang);
  }
});

test('梗图不把 README 命中说成换证', () => {
  assert.ok(!datedCard.cap.zh.includes('用许可证回了一句'));
  assert.ok(datedCard.cap.zh.includes('提到不等于换了许可证'));
  assert.ok(datedCard.cap.en.includes('A mention is not a relicensing'));
  assert.ok(datedCard.body.zh.includes('README'));
  assert.ok(datedCard.body.en.includes('README'));
});

test('页面不把抽查说成「星标前 500 名」', () => {
  const text = JSON.stringify(I18N) + html + JSON.stringify(MEMES);
  assert.ok(!text.includes('前 500'));
  assert.ok(!/top 500/.test(text));
  assert.ok(I18N.zh.list.noteStats.includes('当次按星标选取'));
  assert.ok(I18N.en.list.noteStats.includes('picked by stars at the time'));
});

test('卡片徽章按 B1 口径，全站不再出现「已核实」', () => {
  assert.deepEqual(I18N.zh.list.badge, {
    keyword: '发现排除关键词，待分型',
    unconfirmed: '检查未确认',
    unchecked: '未检查'
  });
  assert.deepEqual(Object.keys(I18N.en.list.badge).sort(), ['keyword', 'unchecked', 'unconfirmed']);
  const text = JSON.stringify(I18N) + html;
  assert.ok(!text.includes('已核实'));
  assert.ok(!text.includes('LICENSE verified'));
});

test('只有发现排除关键词的卡片才盖 NO CLAUDE 印章', () => {
  assert.ok(/r\.v === 1 \? '<span class="stamp"/.test(app));
  assert.ok(css.includes('.c-badge.kw'));
  assert.ok(!css.includes('.c-badge.ok'));
  assert.ok(app.includes("evidenceKey(v) { return v === 1 ? 'keyword'"));
});

test('标题和 SEO 描述用「README 提及」口径', () => {
  assert.ok(html.includes('<title>MITNC 名单｜A 社免进 · README 提到 MITNC-1.0 的仓库</title>'));
  const meta = /<meta name="description" content="([^"]*)"/.exec(html)[1];
  assert.ok(meta.includes('README 提到'));
  assert.ok(!meta.includes('用了'));
  assert.ok(I18N.zh.meta.desc.includes('README 提到'));
  assert.ok(!I18N.zh.meta.desc.includes('用了'));
  assert.ok(I18N.en.meta.desc.includes('README mentions'));
  assert.ok(I18N.en.meta.title.includes('README mentions'));
  assert.ok(!I18N.en.meta.desc.includes('repos that use'));
});

test('首屏计数器区块的 id、data-i18n 和先后顺序没被动', () => {
  const marks = [
    'class="counter-label" data-i18n="hero.counterLabel"',
    'id="counter"',
    'id="counterSub"',
    'id="sampleDenom"',
    'id="evidenceLink"',
    'id="kickBtn"'
  ];
  const at = marks.map((m) => html.indexOf(m));
  assert.ok(at.every((x) => x > 0), marks.join(' / '));
  assert.deepEqual(at, at.slice().sort((a, b) => a - b));
  assert.ok(html.includes('href="#evidence"'));
  assert.ok(html.includes('<p class="note" id="evidence">'));
});

test('没有快照时计数器显示破折号，不显示 0', () => {
  assert.ok(html.includes('<p class="counter" id="counter" aria-live="polite">–</p>'), '数据脚本没到之前也不该显示 0');
  assert.ok(app.includes("counterEl.textContent = '–'"));
  assert.ok(!/SNAP\.total \|\| SNAP\.fetched \|\| 0/.test(app));
  assert.ok(app.includes('Number.isInteger(SNAP.total) && SNAP.total >= 1 ? SNAP.total : null'));
  assert.ok(app.includes('data.total_count < 1'));
  assert.equal(I18N.zh.live.noData, '没有读到快照数据');
  assert.equal(I18N.en.live.noData, 'no snapshot data');
});

test('中英文文案结构一致', () => {
  const shape = (v) => {
    if (Array.isArray(v)) return v.map(shape);
    if (v && typeof v === 'object') {
      const o = {};
      Object.keys(v).sort().forEach((k) => { o[k] = shape(v[k]); });
      return o;
    }
    return typeof v;
  };
  assert.deepEqual(shape(I18N.zh), shape(I18N.en));
});
