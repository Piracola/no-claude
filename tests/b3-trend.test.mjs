// B3 趋势：固定样本，不联网。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import trend from '../js/trend.js';
import { parseSnapshot, parseHistory } from '../.github/scripts/update-total.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const M = trend;
const I18N = (() => { const w = {}; new Function('window', read('js/i18n.js'))(w); return w.MITNC_I18N; })();
const HISTORY = parseHistory(read('data/history.js'));
const SNAP = parseSnapshot(read('js/data.js'));

const NOW = Date.parse('2026-12-21T12:00:00Z');
const HOUR = 3600e3, DAY = 24 * HOUR;
const at = (offsetMs) => new Date(NOW + offsetMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
const P = (offsetMs, total, over) => Object.assign({ observedAt: at(offsetMs), query: 'MITNC-1.0 in:readme', queryVersion: 1, readmeTotal: total }, over || {});
const pts = (list) => M.validPoints({ points: list });
const snapAt = '2026-12-20 09:22 UTC';
/* 固定样本：Git 历史里 2026-12-20 的两个真实采样。仓库里的 history.js 每小时都在变，断言精确值的测试都用它 */
const FIXED2 = { points: [
  { observedAt: '2026-12-20T14:57:30Z', query: 'MITNC-1.0 in:readme', queryVersion: 1, readmeTotal: 3524 },
  { observedAt: '2026-12-20T15:01:27Z', query: 'MITNC-1.0 in:readme', queryVersion: 1, readmeTotal: 3538 }
] };
const FIXED_TOTAL = 3538;

test('只有时间可解析、总数是非负整数、有查询和口径版本的点才算有效', () => {
  const good = pts([P(-2 * HOUR, 10), P(-HOUR, 12), P(0, 11)]);
  assert.deepEqual(good.map((p) => p.v), [10, 12, 11]);
  assert.deepEqual(good.map((p) => p.t), [-2 * HOUR, -HOUR, 0].map((o) => NOW + o));
  const bad = pts([
    P(0, 10),
    { observedAt: '昨天', query: 'q', queryVersion: 1, readmeTotal: 1 },
    { observedAt: at(0), query: 'q', queryVersion: 1, readmeTotal: 1.5 },
    { observedAt: at(0), query: 'q', queryVersion: 1, readmeTotal: -1 },
    { observedAt: at(0), query: '', queryVersion: 1, readmeTotal: 1 },
    { observedAt: at(0), query: 'q', queryVersion: 0, readmeTotal: 1 },
    { observedAt: at(0), query: 'q', queryVersion: 1 },
    null
  ]);
  assert.equal(bad.length, 1);
  assert.deepEqual(M.validPoints(null), []);
  assert.deepEqual(M.validPoints({ points: 'x' }), []);
});

test('仓库里的历史序列：有效点按时间排序，最后一点和快照总数一致', () => {
  const real = M.validPoints(HISTORY);
  assert.ok(real.length >= 1);
  assert.equal(real[real.length - 1].v, SNAP.total);
  for (let i = 1; i < real.length; i++) assert.ok(real[i].t >= real[i - 1].t, '时间乱序');
  real.forEach((p) => assert.equal(p.methodVersion, null));
});

test('口径变了就分成两条线，不画在一条线上', () => {
  const s = M.seriesOf(pts([P(-3 * HOUR, 10), P(-2 * HOUR, 11, { queryVersion: 2 }), P(-HOUR, 12, { queryVersion: 2 }), P(0, 13, { query: 'NO CLAUDE in:readme' })]));
  assert.deepEqual(s.map((x) => x.key), ['MITNC-1.0 in:readme|1', 'MITNC-1.0 in:readme|2', 'NO CLAUDE in:readme|1']);
  assert.deepEqual(s.map((x) => x.points.length), [1, 2, 1]);
});

test('时间范围：24 小时、近 7 天、全部', () => {
  const all = pts([P(-30 * DAY, 1), P(-8 * DAY, 2), P(-6 * DAY, 3), P(-2 * HOUR, 4), P(-30 * 60e3, 5)]);
  assert.deepEqual(M.inRange(all, 'h24', NOW).map((p) => p.v), [4, 5]);
  assert.deepEqual(M.inRange(all, 'd7', NOW).map((p) => p.v), [3, 4, 5]);
  assert.deepEqual(M.inRange(all, 'all', NOW).map((p) => p.v), [1, 2, 3, 4, 5]);
  assert.deepEqual(M.inRange(all, 'nope', NOW).map((p) => p.v), [1, 2, 3, 4, 5]);
  assert.deepEqual(M.inRange(all, 'h24', NOW + 3 * DAY), []);
});

test('缺失时段断线：间隔超过 90 分钟就分段，正好 90 分钟不断', () => {
  const list = pts([P(-5 * HOUR, 1), P(-4 * HOUR, 2), P(-2 * HOUR, 3), P(-HOUR, 4), P(-30 * 60e3, 5)]);
  assert.deepEqual(M.segments(list).map((s) => s.map((p) => p.v)), [[1, 2], [3, 4, 5]]);
  const edge = pts([P(-90 * 60e3, 1), P(0, 2)]);
  assert.equal(M.segments(edge).length, 1);
  const over = pts([P(-91 * 60e3, 1), P(0, 2)]);
  assert.equal(M.segments(over).length, 2);
  assert.deepEqual(M.segments([]), []);
});

test('24 小时净变化：上升、下降、偏差 60 分钟以内、样本不足、口径不同', () => {
  const up = M.netChange(pts([P(-24 * HOUR - 20 * 60e3, 100), P(-HOUR, 130)]));
  assert.equal(up.ok, true);
  assert.equal(up.value, 30);
  assert.equal(up.base.v, 100);
  assert.equal(up.last.v, 130);

  const down = M.netChange(pts([P(-24 * HOUR + 20 * 60e3, 130), P(0, 100)]));
  assert.equal(down.ok, true);
  assert.equal(down.value, -30, '下降如实显示负数');

  const edge = M.netChange(pts([P(-24 * HOUR - 60 * 60e3, 100), P(0, 101)]));
  assert.equal(edge.ok, true);
  const late = M.netChange(pts([P(-24 * HOUR - 61 * 60e3, 100), P(0, 101)]));
  assert.equal(late.ok, false);
  assert.equal(late.reason, 'insufficient');

  /* 24 小时前那个位置只有别的口径的点：不能拿来减 */
  const other = M.netChange(pts([P(-24 * HOUR, 100, { queryVersion: 2 }), P(0, 101)]));
  assert.equal(other.ok, false);
  /* 同口径有多个候选时取最近的那个 */
  const nearest = M.netChange(pts([P(-24 * HOUR - 50 * 60e3, 1), P(-24 * HOUR + 10 * 60e3, 2), P(0, 5)]));
  assert.equal(nearest.base.v, 2);
  assert.equal(nearest.value, 3);
  /* 最后有效值自己不是基线 */
  assert.equal(M.netChange(pts([P(0, 5)])).ok, false);
  assert.deepEqual(M.netChange([]), { ok: false, reason: 'empty' });
  /* 仓库里的真实数据：按现有历史序列独立算一遍预期，不写死「样本不足」 */
  const real = M.validPoints(HISTORY);
  const got = M.netChange(real);
  if (!real.length) {
    assert.deepEqual(got, { ok: false, reason: 'empty' });
  } else {
    const last = real[real.length - 1];
    const target = last.t - 24 * HOUR;
    const base = real.filter((p) => p !== last && p.query === last.query && p.queryVersion === last.queryVersion && Math.abs(p.t - target) <= 60 * 60e3)
      .sort((a, b) => Math.abs(a.t - target) - Math.abs(b.t - target))[0];
    if (base) {
      assert.equal(got.ok, true);
      assert.equal(got.value, last.v - base.v);
      assert.equal(got.base, base);
    } else {
      assert.equal(got.ok, false);
      assert.equal(got.reason, 'insufficient');
    }
  }
});

test('画图：缺点断成两条线，单点只画点，坐标都在 0 到 100 之间', () => {
  const gapped = M.buildChart(M.seriesOf(pts([P(-5 * HOUR, 10), P(-4 * HOUR, 12), P(-HOUR, 9), P(0, 11)])), {});
  assert.equal(gapped.lines.length, 2);
  assert.equal(gapped.dots.length, 4);
  assert.equal(gapped.count, 4);
  assert.equal(gapped.first.v, 10);
  assert.equal(gapped.last.v, 11);
  gapped.dots.concat(gapped.ticksX).forEach((d) => assert.ok(d.x >= 0 && d.x <= 100));
  gapped.dots.concat(gapped.ticksY).forEach((d) => assert.ok(d.y >= 0 && d.y <= 100));
  assert.ok(gapped.yMin <= 9 && gapped.yMax >= 12);
  assert.equal(gapped.ticksX.length, 3);

  const single = M.buildChart(M.seriesOf(pts([P(0, 3538)])), {});
  assert.equal(single.lines.length, 0);
  assert.equal(single.dots.length, 1);
  assert.equal(single.ticksX.length, 1);
  assert.ok(single.yMin < 3538 && single.yMax > 3538, '单点也要有上下留白');

  const flat = M.buildChart(M.seriesOf(pts([P(-HOUR, 7), P(0, 7)])), {});
  assert.equal(flat.lines.length, 1);
  assert.ok(flat.yMin < 7 && flat.yMax > 7);
  assert.equal(M.buildChart([], {}), null);
});

test('画图：点太多时按钮变稀，但每段最后一个点保留', () => {
  const many = [];
  for (let i = 0; i < 1000; i++) many.push(P(-(1000 - i) * HOUR, 1000 + i));
  const chart = M.buildChart(M.seriesOf(pts(many)), {});
  assert.ok(chart.dots.length <= 241, String(chart.dots.length));
  assert.equal(chart.lines.length, 1);
  assert.equal(chart.dots[chart.dots.length - 1].v, 1999);
  assert.equal(chart.dots[0].v, 1000);
});

test('刻度：取整齐的数', () => {
  assert.deepEqual(M.niceTicks(9, 12, 4), { min: 9, max: 12, ticks: [9, 10, 11, 12] });
  assert.deepEqual(M.niceTicks(3524, 3538, 4), { min: 3520, max: 3540, ticks: [3520, 3525, 3530, 3535, 3540] });
  assert.deepEqual(M.niceTicks(0, 3, 4), { min: 0, max: 3, ticks: [0, 1, 2, 3] });
  const same = M.niceTicks(5, 5, 4);
  assert.ok(same.min < 5 && same.max > 5);
});

test('新发现按 firstSeenAt 按天统计；基线导入和临时合并的不算', () => {
  const repos = [
    { n: 'a', fs: '2026-12-21T01:00:00Z' },
    { n: 'b', fs: '2026-12-21T09:00:00Z' },
    { n: 'c', fs: '2026-12-20T23:00:00Z' },
    { n: 'd' },
    { n: 'e' },
    { n: 'f', fs: '2026-12-21T02:00:00Z', live: true },
    { n: 'g', fs: '2026-12-01T00:00:00Z' }
  ];
  const f = M.dailyFound(repos, NOW - 7 * DAY);
  assert.equal(f.baseline, 2);
  assert.deepEqual(f.days, [{ day: '2026-12-21', count: 2 }, { day: '2026-12-20', count: 1 }]);
  assert.deepEqual(M.dailyFound(repos, NOW - 6 * HOUR).days, [{ day: '2026-12-21', count: 1 }]);
  assert.deepEqual(M.dailyFound(repos, 0).days.map((d) => d.day), ['2026-12-21', '2026-12-20', '2026-12-01']);
  assert.deepEqual(M.dailyFound(SNAP.repos, 0), { baseline: 1367, days: [] });
});

test('第二视图：只有带核验时间和规则版本的点才算，至少两轮才画', () => {
  const none = M.typedPoints(M.validPoints(HISTORY));
  assert.deepEqual(none, []);
  const one = M.typedPoints(pts([P(-2 * HOUR, 10, { checkedAt: at(-2 * HOUR), methodVersion: 'b3-1', keywordMatches: 4 })]));
  assert.equal(one.length, 1);
  assert.equal(M.roundsOf(one).length, 1);
  const two = M.typedPoints(pts([
    P(-3 * HOUR, 10, { checkedAt: at(-3 * HOUR), methodVersion: 'b3-1', keywordMatches: 4 }),
    P(-2 * HOUR, 10, { checkedAt: at(-2 * HOUR), methodVersion: 'b3-1', keywordMatches: 5 }),
    P(-HOUR, 10, { checkedAt: at(-HOUR), methodVersion: 'b3-1', keywordMatches: 6 }),
    P(0, 10, { checkedAt: at(0), methodVersion: 'b3-1', keywordMatches: null })
  ]));
  assert.equal(two.length, 3);
  assert.equal(M.roundsOf(two).length, 3);
  assert.deepEqual(M.typedSeries(two).map((s) => s.label), ['b3-1']);
  const mixed = M.typedPoints(pts([
    P(-2 * HOUR, 10, { checkedAt: at(-2 * HOUR), methodVersion: 'b3-1', keywordMatches: 4 }),
    P(-HOUR, 10, { checkedAt: at(-HOUR), methodVersion: 'b3-2', keywordMatches: 5 })
  ]));
  assert.deepEqual(M.typedSeries(mixed).map((s) => s.label), ['b3-1', 'b3-2']);
  /* 同一规则版本换了查询口径版本：分开画，不连成一条线 */
  const crossed = M.typedPoints(pts([
    P(-2 * HOUR, 10, { checkedAt: at(-2 * HOUR), methodVersion: 'b3-1', keywordMatches: 4 }),
    P(-HOUR, 10, { checkedAt: at(-HOUR), methodVersion: 'b3-1', keywordMatches: 5, queryVersion: 2 })
  ]));
  assert.equal(M.typedSeries(crossed).length, 2);
});

/* ---------- 页面片段 ---------- */
test('初始选中的点是时间上最新的点：多口径时不是数组里最后一个', () => {
  const html = render('all', { points: [P(-5 * HOUR, 10), P(-4 * HOUR, 11, { queryVersion: 2 }), P(-0.5 * HOUR, 12)] }).innerHTML;
  const pressed = /<button[^>]*class="trend-dot[^"]*"[^>]*aria-pressed="true"[^>]*>/.exec(html)[0];
  assert.ok(/data-text="[^"]*12[^"]*"/.test(pressed), pressed);
});

function render(range, history, extra) {
  const el = { innerHTML: '', hidden: true };
  M.render(el, Object.assign({ T: I18N.zh, history: history || HISTORY, repos: SNAP.repos, snapAt: snapAt, snapTotal: SNAP.total, nowMs: NOW }, extra || {}), range || 'd7');
  return el;
}
const count = (html, re) => (html.match(re) || []).length;

test('固定样本：默认近 7 天，两个点，24 小时净变化是样本不足，基线导入 1,367，没有第二视图', () => {
  const el = render('d7', FIXED2, { snapTotal: FIXED_TOTAL });
  const html = el.innerHTML;
  assert.equal(el.hidden, false);
  assert.ok(html.includes('aria-pressed="true" data-range="d7"'.replace(' data-range', ' data-range')) || html.includes('data-range="d7" aria-pressed="true"'));
  assert.ok(html.includes('3,538'));
  assert.ok(html.includes(I18N.zh.trend.insufficient));
  assert.ok(!html.includes('+14'), '不能把净变化写成新增');
  assert.equal(count(html, /<polyline/g), 1);
  assert.equal(count(html, /class="trend-dot/g), 2);
  assert.ok(html.includes('基线导入 1,367 个（2026-12-20 09:22 UTC 的快照），不计入当日新增。'));
  assert.ok(html.includes(I18N.zh.trend.found.none));
  assert.ok(html.includes(I18N.zh.trend.typed.none));
  assert.ok(!html.includes('trendReadoutTyped'));
  assert.ok(html.includes('2026-12-20 14:57 UTC') && html.includes('2026-12-20 15:01 UTC'));
  assert.ok(html.includes('记录起点：2026-12-20 14:57 UTC。共 2 个采样点。'));
});

test('每个点都能用键盘读到时间和值，并且有表格替代', () => {
  const html = render('all', FIXED2, { snapTotal: FIXED_TOTAL }).innerHTML;
  assert.equal(count(html, /<button type="button" class="trend-dot/g), 2);
  assert.ok(html.includes('aria-label="2026-12-20 15:01 UTC，3,538，口径 MITNC-1.0 in:readme · 第 1 版"'));
  assert.ok(html.includes('data-text="2026-12-20 15:01 UTC · 3,538 · 口径 MITNC-1.0 in:readme · 第 1 版"'));
  assert.ok(html.includes('<details class="trend-table">'));
  assert.ok(html.includes('<th scope="col">时间（UTC）</th>'));
  assert.equal(count(html, /<tr><td>/g), 2);
  assert.ok(html.includes('role="img"'));
  assert.ok(!html.includes('onmouseover')) ;
});

test('没有历史：说明记录起点和当前快照总数，不显示 0', () => {
  const html = render('d7', { points: [] }, { snapTotal: FIXED_TOTAL }).innerHTML;
  assert.ok(html.includes(I18N.zh.trend.none));
  assert.ok(html.includes('当前快照总数：3,538（2026-12-20 09:22 UTC）。'));
  assert.ok(!html.includes('<polyline'));
  assert.ok(!/>0</.test(html));
});

test('只有一个点：展示该点，不画线；范围内没有点：说清楚', () => {
  const one = render('d7', { points: [P(-HOUR, 42)] }).innerHTML;
  assert.ok(one.includes('只有一个采样点：'));
  assert.ok(one.includes('42'));
  assert.equal(count(one, /<polyline/g), 0);
  const stale = render('h24', { points: [P(-3 * DAY, 42)] }).innerHTML;
  assert.ok(stale.includes(I18N.zh.trend.rangeEmpty));
  assert.ok(stale.includes('42'), '最后有效值仍然显示');
});

test('缺点：两段线；口径变化：两条线和图例；下降：负数如实显示', () => {
  const gapped = render('d7', { points: [P(-5 * HOUR, 10), P(-4 * HOUR, 12), P(-HOUR, 9), P(0, 11)] }).innerHTML;
  assert.equal(count(gapped, /<polyline/g), 2);
  const versions = render('d7', { points: [P(-2 * HOUR, 10), P(-HOUR, 11, { queryVersion: 2 }), P(0, 12, { queryVersion: 2 })] }).innerHTML;
  /* 旧口径只有一个点，不画线；新口径两个点一条线 */
  assert.equal(count(versions, /<polyline/g), 1);
  assert.equal(count(versions, /class="trend-dot/g), 3);
  assert.ok(versions.includes('trend-legend'));
  assert.ok(versions.includes('MITNC-1.0 in:readme · 第 2 版'));
  const down = render('d7', { points: [P(-24 * HOUR, 130), P(0, 100)] }).innerHTML;
  assert.ok(down.includes('-30'));
  assert.ok(!down.includes('+30'));
});

test('有至少两轮独立核验历史时才画第二视图，且单独成图', () => {
  const html = render('d7', { points: [
    P(-3 * HOUR, 10, { checkedAt: at(-3 * HOUR), methodVersion: 'b3-1', keywordMatches: 4 }),
    P(-2 * HOUR, 11, { checkedAt: at(-2 * HOUR), methodVersion: 'b3-1', keywordMatches: 5 }),
    P(-HOUR, 12, { checkedAt: at(-HOUR), methodVersion: 'b3-1', keywordMatches: 5 })
  ] }).innerHTML;
  assert.ok(html.includes('trendReadoutTyped'));
  assert.ok(html.includes(I18N.zh.trend.typed.rounds.replace('{n}', '3')));
  assert.equal(count(html, /<svg/g), 2);
  assert.ok(html.includes('独立核验 3 轮'));
});

test('英文文案和中文结构一致，图表里的查询口径按纯文本转义', () => {
  const el = { innerHTML: '', hidden: true };
  M.render(el, { T: I18N.en, history: { points: [P(-HOUR, 5, { query: '<img src=x>' }), P(0, 6, { query: '<img src=x>' })] }, repos: [], snapAt: null, snapTotal: null, nowMs: NOW }, 'all');
  assert.ok(!el.innerHTML.includes('<img'));
  assert.ok(el.innerHTML.includes('&lt;img src=x&gt;'));
  assert.ok(el.innerHTML.includes('THEY CALLED IT.') === false);
  assert.ok(el.innerHTML.includes(I18N.en.trend.last));
  const shape = (v) => {
    if (Array.isArray(v)) return v.map(shape);
    if (v && typeof v === 'object') { const o = {}; Object.keys(v).sort().forEach((k) => { o[k] = shape(v[k]); }); return o; }
    return typeof v;
  };
  assert.deepEqual(shape(I18N.zh.trend), shape(I18N.en.trend));
});
