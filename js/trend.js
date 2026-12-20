(function (root) {
  'use strict';

  /* 趋势：README 搜索总数的历史主线，缺什么就说什么，不补零、不插值。 */

  var RANGES = ['h24', 'd7', 'all'];
  var DEFAULT_RANGE = 'd7';
  var RANGE_MS = { h24: 24 * 3600e3, d7: 7 * 24 * 3600e3, all: Infinity };
  var GAP_MS = 90 * 60e3;
  var NET_TOLERANCE_MS = 60 * 60e3;
  var DAY_MS = 24 * 3600e3;
  var MAX_DOTS = 240;
  var MAX_TABLE_ROWS = 500;
  var ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

  function str(v) { return typeof v === 'string' ? v : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }
  function utcLabel(iso) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(iso || ''));
    return m ? m[1] + ' ' + m[2] + ' UTC' : '';
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- 历史点 ---------- */
  function validPoints(history) {
    var pts = history && Array.isArray(history.points) ? history.points : [];
    var out = [];
    pts.forEach(function (p) {
      if (!p || typeof p !== 'object') return;
      var t = Date.parse(p.observedAt);
      if (Number.isNaN(t)) return;
      if (!Number.isInteger(p.readmeTotal) || p.readmeTotal < 0) return;
      if (typeof p.query !== 'string' || !p.query) return;
      if (!Number.isInteger(p.queryVersion) || p.queryVersion < 1) return;
      out.push({
        t: t, iso: String(p.observedAt), v: p.readmeTotal, query: p.query, queryVersion: p.queryVersion,
        checkedAt: str(p.checkedAt) || null,
        methodVersion: str(p.methodVersion) || null,
        keywordMatches: Number.isInteger(p.keywordMatches) && p.keywordMatches >= 0 ? p.keywordMatches : null
      });
    });
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }

  function seriesKey(p) { return p.query + '|' + p.queryVersion; }

  /* 换了口径就分开画：一条线只对应一个查询和一个口径版本 */
  function seriesOf(points) {
    var map = {}, order = [];
    points.forEach(function (p) {
      var k = seriesKey(p);
      if (!map[k]) { map[k] = { key: k, query: p.query, queryVersion: p.queryVersion, points: [] }; order.push(map[k]); }
      map[k].points.push(p);
    });
    return order;
  }

  function inRange(points, range, nowMs) {
    var ms = RANGE_MS[range];
    if (!(ms > 0)) return points.slice();
    var from = nowMs - ms;
    return points.filter(function (p) { return p.t >= from; });
  }

  /* 缺失时段断线：相邻两点间隔超过阈值就分成两段 */
  function segments(points, gapMs) {
    var gap = gapMs || GAP_MS;
    var out = [];
    var cur = [];
    points.forEach(function (p, i) {
      if (i && p.t - points[i - 1].t > gap) { out.push(cur); cur = []; }
      cur.push(p);
    });
    if (cur.length) out.push(cur);
    return out;
  }

  /* 24 小时净变化：最后有效值减 24 小时前同口径的最近有效值，前后偏差不超过 60 分钟 */
  function netChange(points) {
    if (!points.length) return { ok: false, reason: 'empty' };
    var last = points[points.length - 1];
    var target = last.t - DAY_MS;
    var best = null, bestDiff = Infinity;
    points.forEach(function (p) {
      if (p === last || p.query !== last.query || p.queryVersion !== last.queryVersion) return;
      var d = Math.abs(p.t - target);
      if (d <= NET_TOLERANCE_MS && d < bestDiff) { best = p; bestDiff = d; }
    });
    if (!best) return { ok: false, reason: 'insufficient', last: last };
    return { ok: true, value: last.v - best.v, last: last, base: best };
  }

  function niceTicks(min, max, count) {
    if (!(max > min)) {
      var delta = Math.max(1, Math.round(Math.abs(min) * 0.01));
      min -= delta; max += delta;
    }
    var raw = (max - min) / (count || 4);
    var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
    var norm = raw / mag;
    var step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
    var lo = Math.floor(min / step) * step;
    var hi = Math.ceil(max / step) * step;
    var ticks = [];
    for (var v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
    return { min: lo, max: hi, ticks: ticks };
  }

  /* 坐标用 0 到 100 的百分比：图和按钮都按百分比摆，窄屏不用重算 */
  function buildChart(seriesList, opts) {
    var o = opts || {};
    var all = [];
    seriesList.forEach(function (s) { all = all.concat(s.points); });
    if (!all.length) return null;
    var xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity, first = null, last = null;
    all.forEach(function (p) {
      if (p.t < xMin) xMin = p.t;
      if (p.t > xMax) xMax = p.t;
      if (p.v < yMin) yMin = p.v;
      if (p.v > yMax) yMax = p.v;
      if (!first || p.t < first.t) first = p;
      if (!last || p.t >= last.t) last = p;
    });
    var ys = niceTicks(yMin, yMax, 4);
    if (xMin === xMax) { xMin -= 30 * 60e3; xMax += 30 * 60e3; }
    var xOf = function (t) { return (t - xMin) / (xMax - xMin) * 100; };
    var yOf = function (v) { return (1 - (v - ys.min) / (ys.max - ys.min)) * 100; };
    var step = all.length > MAX_DOTS ? Math.ceil(all.length / MAX_DOTS) : 1;
    var lines = [], dots = [];
    seriesList.forEach(function (s, si) {
      segments(s.points, o.gapMs).forEach(function (seg) {
        if (seg.length > 1) {
          lines.push({ key: s.key, index: si, points: seg.map(function (p) { return [xOf(p.t), yOf(p.v)]; }) });
        }
        seg.forEach(function (p, i) {
          if (step > 1 && i % step !== 0 && i !== seg.length - 1) return;
          dots.push({ key: s.key, index: si, x: xOf(p.t), y: yOf(p.v), t: p.t, iso: p.iso, v: p.v, query: s.query, queryVersion: s.queryVersion, label: s.label || '' });
        });
      });
    });
    var span = xMax - xMin;
    var n = all.length === 1 ? 1 : (span >= 2 * DAY_MS ? 5 : (span >= 6 * 3600e3 ? 4 : (span >= 2 * 3600e3 ? 3 : 2)));
    var ticksX = [];
    for (var i = 0; i < n; i++) {
      var t = n === 1 ? xMin + (xMax - xMin) / 2 : xMin + (xMax - xMin) * i / (n - 1);
      ticksX.push({ x: xOf(t), t: t, first: i === 0, last: i === n - 1 && n > 1 });
    }
    return {
      xMin: xMin, xMax: xMax, yMin: ys.min, yMax: ys.max,
      lines: lines, dots: dots, ticksX: ticksX,
      ticksY: ys.ticks.map(function (v) { return { v: v, y: yOf(v) }; }),
      count: all.length, first: first, last: last
    };
  }

  function tickLabel(t, range, spanMs) {
    var d = new Date(t);
    var hm = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
    if (range === 'h24') return hm;
    if (spanMs > 400 * DAY_MS) return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
    /* 四天以内的跨度只写月日会重复（五个刻度挤在三四天里）：带上小时和分钟 */
    if (spanMs < 4 * DAY_MS) return pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + hm;
    return pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }

  /* ---------- 新发现 ----------
     没有首次发现时间的条目是基线导入：单独计数，不算进任何一天。
     首次发现时间认快照的 fs、登记簿的 firstSeen 和发现记录的 firstSeenAt（走证据模块的同一套）。 */
  function firstSeen(repo) {
    var E = root.MITNC_EVIDENCE;
    if (E && typeof E.firstSeenOf === 'function') return E.firstSeenOf(repo);
    var fs = repo && repo.fs;
    return typeof fs === 'string' && ISO_SECONDS.test(fs) ? fs : null;
  }

  function dailyFound(repos, fromMs) {
    var days = {}, baseline = 0;
    (repos || []).forEach(function (r) {
      /* 实时合并进来的条目不算：查询到不等于发现 */
      if (r && r.live) return;
      var fs = firstSeen(r);
      if (!fs) { baseline++; return; }
      if (Date.parse(fs) < fromMs) return;
      var d = fs.slice(0, 10);
      days[d] = (days[d] || 0) + 1;
    });
    return {
      baseline: baseline,
      days: Object.keys(days).sort().reverse().map(function (d) { return { day: d, count: days[d] }; })
    };
  }

  /* ---------- 第二视图 ----------
     只有带核验时间和规则版本的历史点才算独立核验；至少两轮才画。 */
  function typedPoints(points) {
    var out = [];
    points.forEach(function (p) {
      if (!p.checkedAt || !p.methodVersion || p.keywordMatches == null) return;
      var t = Date.parse(p.checkedAt);
      if (Number.isNaN(t)) return;
      out.push({ t: t, iso: p.checkedAt, v: p.keywordMatches, query: p.query || '', queryVersion: p.queryVersion, methodVersion: p.methodVersion, label: p.methodVersion });
    });
    out.sort(function (a, b) { return a.t - b.t; });
    return out;
  }

  function roundsOf(typed) {
    var seen = {}, out = [];
    typed.forEach(function (p) {
      var k = p.iso + '|' + p.methodVersion + '|' + p.query + '|' + p.queryVersion;
      if (seen[k]) return;
      seen[k] = true;
      out.push({ checkedAt: p.iso, methodVersion: p.methodVersion });
    });
    return out;
  }

  function typedSeries(typed) {
    var map = {}, order = [];
    typed.forEach(function (p) {
      /* 规则版本、查询口径、口径版本都相同才算同一条线 */
      var k = p.methodVersion + '|' + p.query + '|' + p.queryVersion;
      if (!map[k]) { map[k] = { key: k, query: p.query, queryVersion: p.queryVersion, label: p.methodVersion, points: [] }; order.push(map[k]); }
      map[k].points.push(p);
    });
    return order;
  }

  /* ---------- 画 ---------- */
  function queryLabel(T, s) { return tpl(T.query, { q: s.query, v: s.queryVersion }); }

  function legend(T, series) {
    if (series.length < 2) return '';
    return '<span class="trend-legend"><span class="trend-legend-k">' + esc(T.legend) + '</span>' +
      series.map(function (s, i) { return '<span class="trend-legend-i trend-s' + i + '">' + esc(s.label || queryLabel(T, s)) + '</span>'; }).join('') + '</span>';
  }

  function readout(T, d) {
    return tpl(T.readout, { t: utcLabel(d.iso), v: fmt(d.v), q: d.label || tpl(T.query, { q: d.query, v: d.queryVersion }) });
  }

  function figure(name, T, chart, series, range, id) {
    var span = chart.xMax - chart.xMin;
    var aria = tpl(T.chartAria, {
      range: (T.ranges && T.ranges[range]) || range, n: fmt(chart.count),
      first: utcLabel(chart.first.iso), firstV: fmt(chart.first.v), last: utcLabel(chart.last.iso), lastV: fmt(chart.last.v)
    });
    /* 初始选中的是时间上最新的点，不是数组里最后一个：多口径时数组按口径分组 */
    var lastDot = chart.dots.reduce(function (a, b) { return !a || b.t >= a.t ? b : a; }, null);
    var textOf = function (d) { return readout(T, d); };
    var html = '<figure class="trend-fig">';
    html += '<figcaption class="trend-cap"><span class="trend-cap-name">' + esc(name) + '</span>' + legend(T, series) + '</figcaption>';
    html += '<div class="trend-plot">';
    html += '<div class="trend-yaxis" aria-hidden="true">' + chart.ticksY.map(function (k) {
      return '<span style="top:' + k.y.toFixed(2) + '%">' + esc(fmt(k.v)) + '</span>';
    }).join('') + '</div>';
    html += '<div class="trend-area">';
    html += '<div class="trend-grid" aria-hidden="true">' + chart.ticksY.map(function (k) {
      return '<span style="top:' + k.y.toFixed(2) + '%"></span>';
    }).join('') + '</div>';
    html += '<svg class="trend-svg" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="' + esc(aria) + '">';
    html += chart.lines.map(function (l) {
      return '<polyline class="trend-line trend-s' + l.index + '" vector-effect="non-scaling-stroke" points="' +
        l.points.map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); }).join(' ') + '"/>';
    }).join('');
    html += '</svg>';
    html += chart.dots.map(function (d, i) {
      return '<button type="button" class="trend-dot trend-s' + d.index + '" style="left:' + d.x.toFixed(2) + '%;top:' + d.y.toFixed(2) + '%"' +
        ' data-dot="' + i + '" data-readout="' + id + '" data-text="' + esc(textOf(d)) + '" aria-pressed="' + (d === lastDot ? 'true' : 'false') + '"' +
        ' aria-label="' + esc(tpl(T.pointAria, { t: utcLabel(d.iso), v: fmt(d.v), q: d.label || tpl(T.query, { q: d.query, v: d.queryVersion }) })) + '"></button>';
    }).join('');
    html += '</div>';
    html += '<div class="trend-xaxis" aria-hidden="true">' + chart.ticksX.map(function (k) {
      return '<span class="' + (k.first ? 'first' : (k.last ? 'last' : '')) + '" style="left:' + k.x.toFixed(2) + '%">' + esc(tickLabel(k.t, range, span)) + '</span>';
    }).join('') + '</div>';
    html += '</div>';
    html += '<p class="trend-readout" id="' + id + '" aria-live="polite">' + esc(textOf(lastDot)) + '</p>';
    html += '</figure>';
    return html;
  }

  function table(T, rows, cols) {
    var shown = rows.slice(-MAX_TABLE_ROWS);
    var html = '<details class="trend-table"><summary>' + esc(T.table.summary) + '</summary>';
    if (shown.length < rows.length) html += '<p class="trend-note">' + esc(tpl(T.table.recent, { n: fmt(shown.length) })) + '</p>';
    html += '<table><thead><tr>' + cols.map(function (c) { return '<th scope="col">' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody>';
    html += shown.map(function (p) {
      return '<tr>' + cols.map(function (c) { return '<td>' + esc(c.value(p)) + '</td>'; }).join('') + '</tr>';
    }).join('');
    html += '</tbody></table></details>';
    return html;
  }

  function spanLabel(T, ms) {
    var mins = Math.round(ms / 60000);
    var h = Math.floor(mins / 60);
    var d = Math.floor(h / 24);
    var tb = T.table || {};
    if (d >= 1) return tpl(tb.dh || '{d} d {h} h', { d: d, h: h % 24 });
    if (h >= 1) return tpl(tb.hm || '{h} h {m} min', { h: h, m: mins % 60 });
    return tpl(tb.mins || '{m} min', { m: mins });
  }

  /* 主表：每次采样一行，写出比上一次多了多少；中间断了也写进去。 */
  function mainTable(T, rows) {
    var shown = rows.slice(-MAX_TABLE_ROWS);
    var start = rows.length - shown.length;
    var tb = T.table || {};
    var html = '<details class="trend-table"><summary>' + esc(tb.summary) + '</summary>';
    if (shown.length < rows.length) html += '<p class="trend-note">' + esc(tpl(tb.recent, { n: fmt(shown.length) })) + '</p>';
    html += '<table><thead><tr>' + [tb.time, tb.value, tb.change, tb.query].map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
    html += shown.map(function (p, i) {
      var prev = i ? shown[i - 1] : (start > 0 ? rows[start - 1] : null);
      var gap = prev && p.t - prev.t > GAP_MS ? '<tr class="trend-gaprow"><td colspan="4">' + esc(tpl(tb.gapRow, { span: spanLabel(T, p.t - prev.t) })) + '</td></tr>' : '';
      var change = !prev ? esc(tb.first) : (prev.query === p.query && prev.queryVersion === p.queryVersion ? esc((p.v - prev.v > 0 ? '+' : '') + fmt(p.v - prev.v)) : esc(tb.newQuery));
      return gap + '<tr><td>' + esc(utcLabel(p.iso)) + '</td><td>' + esc(fmt(p.v)) + '</td><td>' + change + '</td><td>' + esc(queryLabel(T, p)) + '</td></tr>';
    }).join('');
    html += '</tbody></table></details>';
    return html;
  }

  function kpis(T, pts) {
    var net = netChange(pts);
    var last = pts.length ? pts[pts.length - 1] : null;
    var html = '<div class="trend-kpis">';
    html += '<div class="trend-kpi"><span class="trend-k">' + esc(T.last) + '</span><span class="trend-v">' + (last ? esc(fmt(last.v)) : '–') +
      '</span><span class="trend-t">' + (last ? esc(utcLabel(last.iso)) : '') + '</span></div>';
    html += '<div class="trend-kpi"><span class="trend-k">' + esc(T.net) + '</span><span class="trend-v">' +
      (net.ok ? esc((net.value > 0 ? '+' : '') + fmt(net.value)) : esc(T.insufficient)) +
      '</span><span class="trend-t">' + (net.ok ? esc(utcLabel(net.base.iso)) : '') + '</span></div>';
    if (last && pts.length > 1 && seriesOf(pts).length === 1) {
      var delta = last.v - pts[0].v;
      html += '<div class="trend-kpi"><span class="trend-k">' + esc(T.since) + '</span><span class="trend-v">' + esc((delta > 0 ? '+' : '') + fmt(delta)) +
        '</span><span class="trend-t">' + esc(utcLabel(pts[0].iso)) + '</span></div>';
    }
    html += '</div><p class="trend-note">' + esc(T.netNote) + '</p>';
    return html;
  }

  function foundBlock(T, ctx, range, nowMs) {
    var F = T.found || {};
    var f = dailyFound(ctx.repos, nowMs - RANGE_MS[range]);
    var html = '<section class="trend-found"><h3 class="trend-h3">' + esc(F.title) + '</h3>';
    if (f.baseline) {
      html += '<p class="trend-note">' + esc(ctx.snapAt ? tpl(F.baseline, { n: fmt(f.baseline), t: ctx.snapAt }) : tpl(F.baselineNoTime, { n: fmt(f.baseline) })) + '</p>';
    }
    if (f.days.length) {
      html += '<ul class="trend-days">' + f.days.map(function (d) {
        return '<li>' + esc(tpl(F.day, { d: d.day, n: fmt(d.count) })) + '</li>';
      }).join('') + '</ul>';
    } else {
      html += '<p class="trend-note">' + esc(F.none) + '</p>';
    }
    html += '<p class="trend-note">' + esc(F.note) + '</p><p class="trend-note">' + esc(F.liveNote) + '</p></section>';
    return html;
  }

  function typedBlock(T, pts) {
    var X = T.typed || {};
    var typed = typedPoints(pts);
    var rounds = roundsOf(typed);
    var html = '<section class="trend-typed"><h3 class="trend-h3">' + esc(X.title) + '</h3>';
    if (rounds.length < 2) {
      html += '<p class="trend-note">' + esc(X.none) + '</p></section>';
      return html;
    }
    var series = typedSeries(typed);
    var chart = buildChart(series, {});
    html += '<p class="trend-note">' + esc(X.note) + '</p><p class="trend-note">' + esc(tpl(X.rounds, { n: fmt(rounds.length) })) + '</p>';
    html += figure(X.name, T, chart, series, 'all', 'trendReadoutTyped');
    html += table(T, typed, [
      { label: T.table.time, value: function (p) { return utcLabel(p.iso); } },
      { label: X.name, value: function (p) { return fmt(p.v); } },
      { label: T.table.query, value: function (p) { return p.methodVersion; } }
    ]);
    html += '</section>';
    return html;
  }

  function render(el, ctx, range) {
    var T = (ctx.T && ctx.T.trend) || {};
    var nowMs = ctx.nowMs;
    var pts = validPoints(ctx.history);
    var inR = inRange(pts, range, nowMs);
    var html = '<div class="trend-range" role="group" aria-label="' + esc(T.rangeLabel) + '">';
    html += RANGES.map(function (r) {
      return '<button type="button" data-range="' + r + '" aria-pressed="' + (r === range) + '">' + esc((T.ranges && T.ranges[r]) || r) + '</button>';
    }).join('') + '</div>';
    html += '<p class="trend-lead">' + esc(T.lead) + '</p>';
    html += kpis(T, pts);
    if (!pts.length) {
      html += '<p class="trend-none">' + esc(T.none) + '</p>';
      if (ctx.snapTotal != null) html += '<p class="trend-note">' + esc(tpl(T.noneSnap, { n: fmt(ctx.snapTotal), t: ctx.snapAt || '' })) + '</p>';
    } else {
      var series = seriesOf(inR);
      var chart = buildChart(series, {});
      if (chart) {
        html += figure(T.main, T, chart, series, range, 'trendReadout');
        if (chart.count === 1) html += '<p class="trend-note">' + esc(tpl(T.single, { t: utcLabel(chart.first.iso), v: fmt(chart.first.v) })) + '</p>';
        html += '<p class="trend-note">' + esc(T.gap) + '</p>';
      } else {
        html += '<p class="trend-none">' + esc(T.rangeEmpty) + '</p>';
      }
      html += '<p class="trend-note">' + esc(tpl(T.start, { t: utcLabel(pts[0].iso), n: fmt(pts.length) })) + '</p>';
      html += '<p class="trend-hint">' + esc(T.hint) + '</p>';
      html += mainTable(T, inR);
    }
    html += foundBlock(T, ctx, range, nowMs);
    html += typedBlock(T, pts);
    el.innerHTML = html;
    el.hidden = false;
  }

  function init(ctx) {
    var doc = root.document;
    if (!doc || !ctx || init.done) return;
    var el = doc.getElementById('trendRoot');
    var fallback = doc.getElementById('trendFallback');
    if (!el) return;
    init.done = true;
    var state = { range: DEFAULT_RANGE, ctx: ctx };
    var data = function () {
      return { T: ctx.T, history: ctx.history, repos: ctx.repos, snapAt: ctx.snapAt, snapTotal: ctx.snapTotal, nowMs: Date.now() };
    };
    var draw = function () {
      try { render(el, data(), state.range); }
      catch (e) {
        el.innerHTML = '';
        el.hidden = true;
        if (fallback) fallback.hidden = false;
        return;
      }
      if (fallback) fallback.hidden = true;
    };
    el.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-range],[data-dot]') : null;
      if (!b) return;
      if (b.hasAttribute('data-range')) {
        var r = b.getAttribute('data-range');
        if (RANGES.indexOf(r) < 0) return;
        state.range = r;
        draw();
        var again = el.querySelector('[data-range="' + r + '"]');
        if (again) again.focus();
        return;
      }
      say(b);
    });
    el.addEventListener('focusin', function (e) {
      if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-dot')) say(e.target);
    });
    function say(dot) {
      var out = doc.getElementById(dot.getAttribute('data-readout'));
      var text = dot.getAttribute('data-text');
      if (out && text) out.textContent = text;
      var group = el.querySelectorAll('[data-readout="' + dot.getAttribute('data-readout') + '"]');
      Array.prototype.forEach.call(group, function (x) { x.setAttribute('aria-pressed', String(x === dot)); });
    }
    draw();
  }

  var api = {
    RANGES: RANGES, DEFAULT_RANGE: DEFAULT_RANGE, GAP_MS: GAP_MS, NET_TOLERANCE_MS: NET_TOLERANCE_MS, DAY_MS: DAY_MS,
    validPoints: validPoints, seriesOf: seriesOf, inRange: inRange, segments: segments, netChange: netChange,
    niceTicks: niceTicks, buildChart: buildChart, tickLabel: tickLabel,
    firstSeen: firstSeen, dailyFound: dailyFound,
    typedPoints: typedPoints, roundsOf: roundsOf, typedSeries: typedSeries,
    render: render, init: init
  };

  root.MITNC_TREND = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
