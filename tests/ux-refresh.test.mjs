// 2026-12-21 这一轮的界面改动：删换工牌演示台、小节编号、宽屏、趋势读到懂。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import trend from '../js/trend.js';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const html = read('index.html');
const css = read('css/style.css');
const I18N = (() => { const w = {}; new Function('window', read('js/i18n.js'))(w); return w.MITNC_I18N; })();

test('换工牌演示台从页面删掉；全站安全模式入口还在页脚', () => {
  assert.ok(!html.includes('id="pass"'));
  assert.ok(!html.includes('href="#pass"'));
  assert.ok(!html.includes('pass-sample'));
  assert.equal((html.match(/id="safetyToggle"/g) || []).length, 1);
  assert.ok(html.indexOf('id="safetyToggle"') > html.indexOf('<footer'));
  assert.ok(read('js/pass.js').includes('if (pass) pass.setAttribute'));
  assert.ok(html.includes('id="passLive" aria-live="polite"'));
  assert.ok(read('js/pass.js').includes('} else if (toggle) {'));
});

test('小节编号用小数点：01.1、02.1、02.2、02.3，不再有加号', () => {
  const zh = I18N.zh; const en = I18N.en;
  const keys = ['why', 'ladder', 'list', 'lookup', 'trend', 'noclude', 'memes', 'tone', 'join'];
  const got = keys.map((k) => zh[k].no);
  assert.deepEqual(got, ['01', '01.1', '02', '02.1', '02.2', '02.3', '03', '04', '05']);
  assert.deepEqual(keys.map((k) => en[k].no), got);
  for (const n of got) assert.ok(/^\d{2}(\.\d+)?$/.test(n), n);
  assert.ok(!html.includes('>01+<') && !html.includes('>02+<') && !html.includes('>02++<'));
});

test('趋势图短跨度的刻度带时间，不再三个「12-20」', () => {
  const t = Date.parse('2026-12-20T14:57:30Z');
  assert.equal(trend.tickLabel(t, 'd7', 8 * 3600e3), '12-20 14:57');
  assert.equal(trend.tickLabel(t, 'h24', 3 * 3600e3), '14:57');
  assert.equal(trend.tickLabel(t, 'all', 900 * 24 * 3600e3), '2026-12-20');
  const span3 = 3 * 24 * 3600e3;
  const three = [0, 1, 2, 3, 4].map((i) => trend.tickLabel(t + (span3 * i) / 4, 'all', span3));
  assert.ok(three.every((s) => /^\d{2}-\d{2} \d{2}:\d{2}$/.test(s)), three.join(' | '));
  assert.equal(new Set(three).size, 5);
});

test('趋势主表有「比上一次」，断档单独写出来', () => {
  const pts = [
    { observedAt: '2026-12-20T14:57:30Z', query: 'q', queryVersion: 1, readmeTotal: 10 },
    { observedAt: '2026-12-20T15:01:27Z', query: 'q', queryVersion: 1, readmeTotal: 14 },
    { observedAt: '2026-12-20T19:56:57Z', query: 'q', queryVersion: 1, readmeTotal: 20 }
  ];
  const el = { innerHTML: '', hidden: true };
  trend.render(el, { T: I18N.zh, history: { points: pts }, repos: [], snapAt: null, snapTotal: null, nowMs: Date.parse('2026-12-21T00:00:00Z') }, 'all');
  const out = el.innerHTML;
  assert.ok(out.includes('比上一次'));
  assert.ok(out.includes('+4'));
  assert.ok(out.includes('trend-gaprow'));
  assert.ok(out.includes('隔了'));
  assert.ok(out.includes('trend-grid'));
  assert.ok(out.includes('较最早一次'));
});

test('宽屏限制内容宽度；核验 CI 提到每小时 80 个', () => {
  assert.ok(css.includes('@media (min-width: 1680px)'));
  assert.ok(css.includes('max-width: 1480px'));
  assert.ok(read('css/trend.css').includes('@media (max-width: 480px)'));
  assert.ok(read('css/trend.css').includes('.trend-xaxis span:not(.first):not(.last) { display: none; }'));
  assert.ok(read('.github/workflows/pages.yml').includes('--max-repos 80 --max-calls 400'));
  assert.ok(I18N.zh.list.stampHelp.includes('印章'));
  assert.ok(I18N.en.list.stampHelp.includes('stamp'));
});
