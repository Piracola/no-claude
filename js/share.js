(function (root) {
  'use strict';

  /* 导出图固定 3:4：1080 × 1440 */
  var W = 1080, H = 1440, M = 64, HEAD_H = 132, FOOT_H = 280;
  var PARAMS = ['lang', 'case', 'decision', 'v', 'meme', 'q', 'language', 'license', 'evidence', 'sort'];
  var LANGS = ['zh', 'en'];
  var DECISIONS = ['deny', 'approve'];

  var FAMILY = {
    display: '"Archivo Black", "Arial Black", "PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
    mono: '"JetBrains Mono", ui-monospace, "Cascadia Mono", Consolas, "PingFang SC", "Microsoft YaHei", monospace',
    sans: '"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans CJK SC", "Segoe UI", sans-serif',
    serif: 'Georgia, "Times New Roman", "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", SimSun, serif'
  };

  /* 拒绝是纸面红章，批准是黑底反白：两种版式一眼能分开 */
  var THEME = {
    deny: {
      bg: '#F4F4F0', band: '#0A0A0A', brand: '#FF5A5A', text: '#0A0A0A', dim: '#5A5A54',
      accent: '#C1121F', rule: '#0A0A0A', tagBorder: '#F4F4F0', tagText: '#F4F4F0',
      stampFill: '#F4F4F0', stampBorder: '#E61919', stampText: '#C1121F',
      lastBox: null, lastText: '#C1121F'
    },
    approve: {
      bg: '#0A0A0A', band: '#F4F4F0', brand: '#C1121F', text: '#F4F4F0', dim: '#C4C4BC',
      accent: '#F4F4F0', rule: '#F4F4F0', tagBorder: '#0A0A0A', tagText: '#0A0A0A',
      stampFill: '#F4F4F0', stampBorder: '#F4F4F0', stampText: '#0A0A0A',
      lastBox: '#F4F4F0', lastText: '#0A0A0A'
    }
  };

  var CJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6\u3000-\u303F]/;
  var CLOSE = '\uFF0C\u3002\u3001\uFF1B\uFF1A\uFF1F\uFF01\uFF09\u300B\u300D\u300F\u3011\u201D\u2019\u2026\u2014';
  var OPEN = '\uFF08\u300A\u300C\u300E\u3010\u201C\u2018';

  function str(v) { return typeof v === 'string' ? v : ''; }

  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }

  function clean(v) {
    var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').trim();
    return s.length > 80 ? s.slice(0, 80) : s;
  }

  function langOf(T) { return String(T && T.lang).indexOf('zh') === 0 ? 'zh' : 'en'; }

  function fontOf(role, size, weight) {
    return (weight || 400) + ' ' + Math.round(size) + 'px ' + (FAMILY[role] || FAMILY.sans);
  }

  function setSpacing(ctx, px) {
    if (ctx && 'letterSpacing' in ctx) ctx.letterSpacing = (px || 0) + 'px';
  }

  /* ---------- 换行：按实测宽度断行 ---------- */
  /* 开引号并进后一个单元，闭标点并进前一个单元：断行时标点不会单独落到行首或行尾 */
  function tokens(text) {
    var units = [], buf = '', i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text.charAt(i);
      if (CJK.test(ch)) {
        if (buf) { units.push(buf); buf = ''; }
        units.push(ch);
      } else if (ch === ' ') {
        units.push(buf + ch); buf = '';
      } else {
        buf += ch;
      }
    }
    if (buf) units.push(buf);

    var withOpen = [], pending = '';
    units.forEach(function (u) {
      if (u.length === 1 && OPEN.indexOf(u) >= 0) { pending += u; return; }
      withOpen.push(pending + u);
      pending = '';
    });
    if (pending) withOpen.push(pending);

    var out = [];
    withOpen.forEach(function (u) {
      if (u.length === 1 && CLOSE.indexOf(u) >= 0 && out.length) out[out.length - 1] += u;
      else out.push(u);
    });
    return out;
  }

  function splitLong(measure, tk, maxW) {
    if (measure(tk.replace(/\s+$/, '')) <= maxW) return [tk];
    var out = [], cur = '', i, ch;
    for (i = 0; i < tk.length; i++) {
      ch = tk.charAt(i);
      if (cur && measure(cur + ch) > maxW) { out.push(cur); cur = ch; } else { cur += ch; }
    }
    if (cur) out.push(cur);
    /* 拆开的长词也不能让标点落到行首：挪回上一段 */
    for (i = 1; i < out.length; i++) {
      while (out[i].length && CLOSE.indexOf(out[i].charAt(0)) >= 0) {
        out[i - 1] += out[i].charAt(0);
        out[i] = out[i].slice(1);
      }
    }
    return out.filter(function (x) { return x !== ''; });
  }

  function wrapText(measure, text, maxW) {
    var src = String(text == null ? '' : text);
    if (!src) return [''];
    var out = [];
    src.split('\n').forEach(function (para) {
      var tks = [];
      tokens(para).forEach(function (tk) {
        splitLong(measure, tk, maxW).forEach(function (x) { tks.push(x); });
      });
      var cur = '';
      tks.forEach(function (tk) {
        var cand = cur + tk;
        if (!cur || measure(cand.replace(/\s+$/, '')) <= maxW) { cur = cand; return; }
        out.push(cur.replace(/\s+$/, ''));
        cur = tk.replace(/^\s+/, '');
      });
      out.push(cur.replace(/\s+$/, ''));
    });
    return out;
  }

  /* ---------- 海报排版 ---------- */
  function blocksOf(m) {
    /* 别的模块自带内容块时直接用它的：同一套排版、同一套检查 */
    if (Array.isArray(m.blocks) && m.blocks.length) return m.blocks;
    var b = [
      { kind: 'file', role: 'mono', weight: 700, size: 30, lh: 1.35, gap: 0, text: m.fileLine },
      { kind: 'who', role: 'mono', weight: 400, size: 26, lh: 1.4, gap: 8, text: m.who },
      { kind: 'ask', role: 'serif', weight: 400, size: 46, lh: 1.4, gap: 22, text: m.ask },
      { kind: 'code', role: 'display', weight: 900, size: 88, lh: 1.05, gap: 24, text: m.decision === 'approve' ? '200' : '403', deco: true },
      { kind: 'title', role: 'display', weight: 900, size: 44, lh: 1.2, gap: 16, text: m.title }
    ];
    m.lines.forEach(function (x) {
      b.push({ kind: 'line', role: 'sans', weight: 400, size: 34, lh: 1.45, gap: 14, text: x });
    });
    b.push({ kind: 'last', role: 'display', weight: 900, size: 62, lh: 1.22, gap: 26, text: m.last, rule: true });
    return b;
  }

  function colorOf(kind, th) {
    if (kind === 'file' || kind === 'who') return th.dim;
    if (kind === 'code' || kind === 'title') return th.accent;
    if (kind === 'last') return th.lastText;
    return th.text;
  }

  function flow(blocks, mk, s, deco, maxW, top, bottom) {
    var y = top, placed = [], fits = true;
    var gapK = deco >= 2 ? 0.5 : 1;
    blocks.forEach(function (b) {
      if (b.deco && deco >= 2) return;
      var size = Math.max(12, Math.round(b.size * s));
      var lh = Math.round(size * b.lh);
      var measure = mk(b.role, size, b.weight, b.spacing || 0);
      var ls = wrapText(measure, b.text, maxW);
      var lineW = 0;
      ls.forEach(function (x) { lineW = Math.max(lineW, measure(x)); });
      var ruleH = b.rule ? Math.round(18 * s) : 0;
      y += Math.round((b.gap || 0) * s * gapK) + ruleH;
      placed.push({
        kind: b.kind, role: b.role, weight: b.weight, spacing: b.spacing || 0,
        size: size, lh: lh, x: M, y: y, w: maxW, h: ls.length * lh, lines: ls, lineW: lineW,
        rule: !!b.rule, ruleY: b.rule ? y - ruleH + Math.round(8 * s) : 0
      });
      y += ls.length * lh;
      if (y > bottom) fits = false;
    });
    /* 放得下就把正文往下挪一点，免得上半张挤满、下半张空着 */
    if (fits && placed.length) {
      var shift = Math.round((bottom - y) * 0.3);
      if (shift > 0) {
        placed.forEach(function (b) { b.y += shift; if (b.rule) b.ruleY += shift; });
        y += shift;
      }
    }
    return { fits: fits, bottom: y, placed: placed };
  }

  /* 一页放不下时加页：每页都带顶栏标签和底部印章，末句一定在最后一页 */
  function paginate(blocks, mk, s, deco, maxW, top, bottom) {
    var groups = [], cur = [];
    blocks.forEach(function (b) {
      if (b.deco && deco >= 2) return;
      var trial = cur.concat([b]);
      if (cur.length && !flow(trial, mk, s, deco, maxW, top, bottom).fits) {
        groups.push(cur); cur = [b];
      } else {
        cur = trial;
      }
    });
    if (cur.length) groups.push(cur);
    return groups.map(function (g) {
      var scale = s, res = flow(g, mk, scale, deco, maxW, top, bottom), guard = 0;
      while (!res.fits && scale > 0.18 && guard++ < 12) {
        scale = scale * 0.85;
        res = flow(g, mk, scale, deco, maxW, top, bottom);
      }
      return res;
    });
  }

  function tagBox(text, mk, avail) {
    var size = 28, w = 0, h = 0, padX = 16;
    for (;;) {
      w = Math.ceil(mk('mono', size, 700, 2)(text)) + padX * 2;
      h = Math.round(size * 2);
      if (w <= avail || size <= 16) break;
      size -= 2;
    }
    var x = W - M - w, y = Math.round((HEAD_H - h) / 2);
    return {
      text: text, size: size, spacing: 2, padX: padX, x: x, y: y, w: w, h: h,
      baseline: y + Math.round(h / 2 + size * 0.36)
    };
  }

  function stampBox(m, mk, footTop) {
    var size = 44, w = 0, h = 0, ex = 0, ey = 0, cx = 0, cy = 0;
    var rot = m.decision === 'approve' ? 8 : -8;
    var rad = Math.abs(rot) * Math.PI / 180;
    for (;;) {
      w = Math.ceil(mk('display', size, 900, 2)(m.stamp)) + 48;
      h = Math.round(size * 1.6);
      ex = (w * Math.cos(rad) + h * Math.sin(rad)) / 2;
      ey = (w * Math.sin(rad) + h * Math.cos(rad)) / 2;
      cy = footTop + 22 + ey;
      if (cy + ey <= H - M || size <= 20) break;
      size -= 4;
    }
    cx = Math.max(ex + 8, W - M - ex - 6);
    cy = Math.max(cy, footTop + ey + 8);
    return {
      text: m.stamp, size: size, spacing: 2, w: w, h: h, cx: cx, cy: cy, rot: rot,
      bbox: { x: cx - ex, y: cy - ey, w: ex * 2, h: ey * 2 }
    };
  }

  function pageOf(m, res, scale, deco, mk) {
    var th = THEME[m.decision === 'approve' ? 'approve' : 'deny'];
    var maxW = W - 2 * M;
    var footTop = H - FOOT_H;
    var brandSize = 60;
    var brandW = mk('display', brandSize, 900, 0)(m.brand);
    var blocks = res.placed.map(function (b) { b.color = colorOf(b.kind, th); return b; });
    var stamp = stampBox(m, mk, footTop);
    var bc = null;
    if (deco < 1 && m.bars && m.bars.length) {
      var bx = M, offs = [];
      m.bars.forEach(function (v) { offs.push(bx); bx += Number(v) * 3 + 2; });
      bc = { x: M, y: footTop + 24, w: bx - M - 2, h: 40, bars: m.bars, offs: offs };
    }
    var colW = Math.max(240, Math.min(maxW, Math.floor(stamp.bbox.x - M - 24)));
    var fl = [];
    if (m.source) fl.push({ role: 'mono', weight: 400, delta: 0, text: m.source, color: th.dim });
    if (m.site) fl.push({ role: 'mono', weight: 400, delta: 0, text: m.site, color: th.text });
    if (m.foot) fl.push({ role: 'sans', weight: 400, delta: -2, text: m.foot, color: th.dim });
    var lines = [], textTop = 0;
    /* 底部文字先保住条形码的位置：放不下就缩字号，还放不下就让条形码让路 */
    for (var fs = 22; fs >= 14; fs -= 2) {
      lines = [];
      var y = H - M;
      for (var i = fl.length - 1; i >= 0; i--) {
        var L = fl[i];
        var size = Math.max(12, fs + L.delta), lh = Math.round(size * 1.3);
        var measure = mk(L.role, size, L.weight, 0);
        var ls = wrapText(measure, L.text, colW);
        var lineW = 0;
        ls.forEach(function (t) { lineW = Math.max(lineW, measure(t)); });
        var h = ls.length * lh;
        y -= h;
        lines.unshift({
          role: L.role, weight: L.weight, size: size, lh: lh, x: M, y: y, w: colW, h: h,
          lines: ls, lineW: lineW, color: L.color, text: L.text
        });
        y -= 8;
      }
      textTop = y + 8;
      if (!bc || textTop >= bc.y + bc.h + 8) break;
    }
    if (bc && textTop < bc.y + bc.h + 8) bc = null;
    return {
      width: W, height: H, scale: scale, deco: deco, theme: th, decision: m.decision,
      header: {
        band: { x: 0, y: 0, w: W, h: HEAD_H },
        brand: { text: m.brand, size: brandSize, x: M, baseline: Math.round(HEAD_H / 2 + brandSize * 0.36) },
        tag: tagBox(m.tag, mk, maxW - brandW - 24)
      },
      blocks: blocks,
      footer: { top: footTop, stamp: stamp, barcode: bc, lines: lines, textTop: textTop }
    };
  }

  /* 任何一块出了画布、压到印章或条形码，都算裁切 */
  function checkPage(page) {
    var bad = [], footTop = page.footer.top, s = page.footer.stamp, bc = page.footer.barcode;
    page.blocks.forEach(function (b) {
      var pad = b.kind === 'last' && page.theme.lastBox ? 18 : 0;
      if (b.x - pad < 0 || b.x + b.lineW + pad > W - 16) bad.push('x:' + b.kind);
      if (b.y - pad < HEAD_H || b.y + b.h + pad > footTop) bad.push('y:' + b.kind);
    });
    var t = page.header.tag;
    if (t.x < 0 || t.y < 0 || t.x + t.w > W || t.y + t.h > HEAD_H) bad.push('tag');
    if (s.bbox.x < 0 || s.bbox.y < 0 || s.bbox.x + s.bbox.w > W || s.bbox.y + s.bbox.h > H) bad.push('stamp');
    page.footer.lines.forEach(function (l) {
      if (l.x < 0 || l.x + l.lineW > W - 16 || l.y + l.h > H) bad.push('foot-x');
      if (l.x + l.lineW > s.bbox.x && l.y + l.h > s.bbox.y) bad.push('foot-stamp');
      if (bc && l.x < bc.x + bc.w && l.y < bc.y + bc.h) bad.push('foot-barcode');
    });
    return bad;
  }

  var SCALES = [1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58, 0.52, 0.46, 0.4, 0.34];
  var DECOS = [0, 1, 2];

  function finish(m, results, scale, deco, mk, paginated) {
    var pages = results.map(function (r) { return pageOf(m, r, scale, deco, mk); });
    var problems = [];
    pages.forEach(function (p, i) {
      var bad = checkPage(p);
      if (bad.length) problems.push({ page: i + 1, problems: bad });
    });
    return {
      width: W, height: H, scale: scale, deco: deco, paginated: paginated,
      pages: pages, problems: problems, overflow: problems.length > 0
    };
  }

  /* 先缩短装饰（条形码、状态码、间距），再降字号，最后才加页 */
  function layoutPoster(m, mk) {
    var blocks = blocksOf(m);
    var maxW = W - 2 * M;
    var top = HEAD_H + 36, bottom = H - FOOT_H - 24;
    var li, si, res;
    for (li = 0; li < DECOS.length; li++) {
      for (si = 0; si < SCALES.length; si++) {
        res = flow(blocks, mk, SCALES[si], DECOS[li], maxW, top, bottom);
        if (res.fits) return finish(m, [res], SCALES[si], DECOS[li], mk, false);
      }
    }
    var min = SCALES[SCALES.length - 1];
    return finish(m, paginate(blocks, mk, min, 2, maxW, top, bottom), min, 2, mk, true);
  }

  function drawPage(doc, page, mk) {
    var cv = doc.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var th = page.theme;
    if (!ctx) return cv;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = th.band;
    ctx.fillRect(0, 0, W, HEAD_H);

    var br = page.header.brand;
    ctx.font = fontOf('display', br.size, 900);
    setSpacing(ctx, 0);
    ctx.fillStyle = th.brand;
    ctx.fillText(br.text, br.x, br.baseline);

    var tg = page.header.tag;
    ctx.lineWidth = 3;
    ctx.strokeStyle = th.tagBorder;
    ctx.strokeRect(tg.x, tg.y, tg.w, tg.h);
    ctx.font = fontOf('mono', tg.size, 700);
    setSpacing(ctx, tg.spacing);
    ctx.fillStyle = th.tagText;
    ctx.fillText(tg.text, tg.x + tg.padX, tg.baseline);

    page.blocks.forEach(function (b) {
      if (b.rule) {
        ctx.fillStyle = th.rule;
        ctx.fillRect(b.x, b.ruleY, b.w, 4);
      }
      if (b.kind === 'last' && th.lastBox) {
        ctx.fillStyle = th.lastBox;
        ctx.fillRect(b.x - 18, b.y - 16, b.w + 36, b.h + 30);
      }
      ctx.font = fontOf(b.role, b.size, b.weight);
      setSpacing(ctx, b.spacing);
      ctx.fillStyle = b.color;
      b.lines.forEach(function (line, i) {
        ctx.fillText(line, b.x, b.y + i * b.lh + Math.round(b.size * 0.88));
      });
    });

    ctx.fillStyle = th.rule;
    ctx.fillRect(0, page.footer.top, W, 4);

    var bc = page.footer.barcode;
    if (bc) {
      ctx.fillStyle = th.text;
      bc.bars.forEach(function (v, i) { ctx.fillRect(bc.offs[i], bc.y, Number(v) * 3, bc.h); });
    }

    var st = page.footer.stamp;
    ctx.save();
    ctx.translate(st.cx, st.cy);
    ctx.rotate(st.rot * Math.PI / 180);
    ctx.fillStyle = th.stampFill;
    ctx.fillRect(-st.w / 2, -st.h / 2, st.w, st.h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = th.stampBorder;
    ctx.strokeRect(-st.w / 2, -st.h / 2, st.w, st.h);
    ctx.font = fontOf('display', st.size, 900);
    setSpacing(ctx, st.spacing);
    ctx.textAlign = 'center';
    ctx.fillStyle = th.stampText;
    ctx.fillText(st.text, 0, Math.round(st.size * 0.36));
    ctx.restore();

    page.footer.lines.forEach(function (l) {
      ctx.font = fontOf(l.role, l.size, l.weight);
      setSpacing(ctx, 0);
      ctx.fillStyle = l.color;
      l.lines.forEach(function (line, i) {
        ctx.fillText(line, l.x, l.y + i * l.lh + Math.round(l.size * 0.88));
      });
    });
    return cv;
  }

  function renderPoster(m) {
    var doc = root.document;
    if (!doc || typeof doc.createElement !== 'function') return null;
    var probe = doc.createElement('canvas');
    var ctx = probe.getContext && probe.getContext('2d');
    if (!ctx) return null;
    function mk(role, size, weight, spacing) {
      return function (text) {
        ctx.font = fontOf(role, size, weight);
        setSpacing(ctx, spacing);
        return ctx.measureText(text).width;
      };
    }
    var lay = layoutPoster(m, mk);
    lay.pages.forEach(function (p) { p.canvas = drawPage(doc, p, mk); });
    return lay;
  }

  /* ---------- 链接与状态 ---------- */
  function normalizeBase(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s || /[\\\s]/.test(s)) return null;
    if (!/^https?:\/\//i.test(s)) return null;
    var u;
    try { u = new URL(s); } catch (e) { return null; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (!u.hostname || !/^[a-z0-9.-]+$/i.test(u.hostname)) return null;
    if (u.search || u.hash || /\.\./.test(u.pathname)) return null;
    return u.protocol + '//' + u.host + (u.pathname || '/');
  }

  /* 只认配置好的正式地址：没有配置就不给链接，本地文件和本地预览都不会被复制出去 */
  function siteBase(cfg) {
    return normalizeBase(cfg);
  }

  function readState(search) {
    var out = {}, p;
    try { p = new URLSearchParams(String(search == null ? '' : search)); } catch (e) { return out; }
    PARAMS.forEach(function (k) {
      if (!p.has(k)) return;
      var v = clean(p.get(k));
      if (v) out[k] = v;
    });
    return out;
  }

  /* 增量改写：只动白名单里的键，别人的参数原样留着 */
  function writeState(search, patch) {
    var p;
    try { p = new URLSearchParams(String(search == null ? '' : search)); } catch (e) { p = new URLSearchParams(''); }
    Object.keys(patch || {}).forEach(function (k) {
      if (PARAMS.indexOf(k) < 0) return;
      var v = patch[k];
      if (v == null || v === '') p.delete(k); else p.set(k, String(v));
    });
    var s = p.toString();
    return s ? '?' + s : '';
  }

  /* 回执链接：只接受预设 ID、deny / approve 和有效版本，回放规则与 review.js 同一套 */
  function reviewLink(base, state, reviewApi) {
    if (!base || !reviewApi || typeof reviewApi.parseParams !== 'function') return null;
    var p = new URLSearchParams();
    if (LANGS.indexOf(state.lang) >= 0) p.set('lang', state.lang);
    p.set('case', str(state.caseId));
    p.set('decision', str(state.decision));
    p.set('v', str(reviewApi.VERSION));
    var parsed;
    try { parsed = reviewApi.parseParams('?' + p.toString()); } catch (e) { return null; }
    if (!parsed || parsed.notice || parsed.decision !== state.decision) return null;
    if (!reviewApi.CASES || !reviewApi.CASES[parsed.index] || reviewApi.CASES[parsed.index].id !== state.caseId) return null;
    return base + '?' + p.toString() + '#review';
  }

  /* 名单链接：关键词只有用户主动分享筛选时才写进去 */
  function listLink(base, state, opts) {
    if (!base) return null;
    var p = new URLSearchParams();
    if (LANGS.indexOf(state.lang) >= 0) p.set('lang', state.lang);
    ['language', 'license', 'evidence', 'sort'].forEach(function (k) {
      var v = clean(state[k]);
      if (v) p.set(k, v);
    });
    if (opts && opts.shareFilter) {
      var q = clean(state.q);
      if (q) p.set('q', q);
    }
    var s = p.toString();
    return base + (s ? '?' + s : '') + '#list';
  }

  function memeLink(base, state) {
    if (!base) return null;
    var p = new URLSearchParams();
    if (LANGS.indexOf(state.lang) >= 0) p.set('lang', state.lang);
    var meme = clean(state.meme);
    if (meme) p.set('meme', meme);
    var s = p.toString();
    return base + (s ? '?' + s : '') + '#memes';
  }

  /* 每个模块只导出自己需要的状态 */
  function moduleLink(base, module, state, opts) {
    if (module === 'review') return reviewLink(base, state, opts && opts.reviewApi);
    if (module === 'list') return listLink(base, state, opts);
    if (module === 'memes') return memeLink(base, state);
    return null;
  }

  function configuredBase() {
    var c = root.MITNC_SITE;
    if (typeof c !== 'string' || !c) {
      var doc = root.document;
      var meta = doc && doc.querySelector ? doc.querySelector('meta[name="mitnc-site"]') : null;
      c = meta ? meta.getAttribute('content') : '';
    }
    return normalizeBase(c);
  }

  function currentSite() { return siteBase(configuredBase()); }

  function linkAvailable() { return !!currentSite(); }

  /* ---------- 回执内容 ---------- */
  function buildModel(T, c, opts) {
    opts = opts || {};
    var R = (T && T.review) || {}, SH = (T && T.share) || {};
    var L = SH.text || {};
    var d = DECISIONS.indexOf(c.decision) >= 0 ? c.decision : 'deny';
    var texts = (R.cases && R.cases[c.caseId]) || {};
    var branch = texts[d] || {};
    var m = {
      lang: opts.lang || langOf(T),
      caseId: str(c.caseId), no: str(c.no), file: str(c.file), decision: d,
      brand: 'MITNC',
      tag: str(SH.posterTag),
      fileLine: tpl(str(R.fileLabel), { file: str(c.file) }) + (c.no ? ' · ' + str(c.no) : ''),
      who: tpl(str(L.who), {
        applicantLabel: str(R.applicant), applicantName: str(R.applicantName),
        reviewerLabel: str(R.reviewer), reviewerName: str(R.reviewerName)
      }),
      ask: str(texts.ask),
      title: str(R.titles && R.titles[d]),
      lines: Array.isArray(branch.lines) ? branch.lines.map(str) : [],
      last: str(branch.last),
      stamp: str(R.stamps && R.stamps[d]),
      source: str(SH.posterSource),
      site: str(opts.site),
      foot: str(SH.posterFoot),
      bars: Array.isArray(c.bars) ? c.bars.slice(0, 40) : null,
      labels: L,
      link: null
    };
    if (opts.site && opts.reviewApi && DECISIONS.indexOf(c.decision) >= 0) {
      m.link = reviewLink(opts.site, { lang: m.lang, caseId: m.caseId, decision: d }, opts.reviewApi);
    }
    return m;
  }

  /* 纯文本：戏仿标记、申请、回执、可访问的链接 */
  function plainText(m) {
    var L = m.labels || {};
    var out = [
      str(L.head), tpl(str(L.file), { file: m.file, no: m.no }), m.who,
      tpl(str(L.ask), { ask: m.ask }),
      tpl(str(L.result), { title: m.title })
    ];
    m.lines.forEach(function (x) { out.push(x); });
    out.push(m.last, str(L.foot), m.link || str(L.noLink));
    return out.filter(function (x) { return x !== ''; }).join('\n');
  }

  /* ---------- 浏览器能力 ---------- */
  function fontsReady(timeoutMs) {
    var f = root.document && root.document.fonts;
    if (!f || typeof f.load !== 'function') return Promise.resolve(false);
    var jobs = ['900 64px "Archivo Black"', '400 30px "JetBrains Mono"'].map(function (s) {
      try { return f.load(s, 'MITNC PARODY 0123'); } catch (e) { return Promise.reject(e); }
    });
    var all = Promise.all(jobs).then(function () { return f.ready || null; }).then(function () { return true; }, function () { return false; });
    var id = 0;
    var timer = new Promise(function (res) { id = setTimeout(function () { res(false); }, timeoutMs || 3000); });
    return Promise.race([all, timer]).then(function (ok) { clearTimeout(id); return ok; });
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var doc = root.document;
      if (!doc || !doc.body || typeof doc.execCommand !== 'function') { reject(new Error('no execCommand')); return; }
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      doc.body.appendChild(ta);
      var prev = doc.activeElement;
      var ok = false;
      try { ta.select(); ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      /* 借用的文本框会把焦点带走，复制完把焦点还给原来的元素 */
      if (prev && prev.focus) { try { prev.focus({ preventScroll: true }); } catch (e) { try { prev.focus(); } catch (e2) { /* 元素已经不在页面上 */ } } }
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  function writeClipboard(text) {
    var nav = root.navigator;
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === 'function') {
      return nav.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  function canDownload() {
    var doc = root.document;
    if (!doc || !root.URL || typeof root.URL.createObjectURL !== 'function') return false;
    return 'download' in doc.createElement('a');
  }

  function downloadBlob(blob, name) {
    if (!canDownload()) return false;
    var doc = root.document;
    var url = root.URL.createObjectURL(blob);
    var a = doc.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    doc.body.appendChild(a);
    var ok = true;
    try { a.click(); } catch (e) { ok = false; }
    a.remove();
    setTimeout(function () { try { root.URL.revokeObjectURL(url); } catch (e) { /* 已经回收 */ } }, 10000);
    return ok;
  }

  function canvasToBlob(cv) {
    return new Promise(function (resolve, reject) {
      try {
        if (typeof cv.toBlob !== 'function') { reject(new Error('no toBlob')); return; }
        cv.toBlob(function (b) { if (b) resolve(b); else reject(new Error('toBlob')); }, 'image/png');
      } catch (e) { reject(e); }
    });
  }

  function saveAll(pages, name) {
    var ok = true;
    var chain = Promise.resolve();
    pages.forEach(function (p, i) {
      chain = chain.then(function () {
        return canvasToBlob(p.canvas).then(function (blob) {
          var n = pages.length > 1 ? name.replace(/\.png$/, '-' + (i + 1) + '.png') : name;
          if (!downloadBlob(blob, n)) ok = false;
        }, function () { ok = false; });
      });
    });
    return chain.then(function () { return ok; });
  }

  function canSystemShare() {
    return !!(root.navigator && typeof root.navigator.share === 'function');
  }

  /* 取消或失败都不改页面状态 */
  function systemShare(share) {
    var nav = root.navigator;
    if (!nav || typeof nav.share !== 'function') return Promise.resolve('unsupported');
    var data = { title: 'MITNC · ' + str(share && share.tag), text: str(share && share.text) };
    try {
      return nav.share(data).then(function () { return 'shared'; }, function (err) {
        return err && err.name === 'AbortError' ? 'cancelled' : 'failed';
      });
    } catch (e) {
      return Promise.resolve('failed');
    }
  }

  /* ---------- 页面上的弹窗和提示 ---------- */
  var dom = null, lastT = null, lastTrigger = null, started = false;

  function Tof(ctx) { return (ctx && ctx.T) || lastT || {}; }

  function say(text) {
    if (!dom) return;
    /* 调用方自带提示条时只写它的，免得把别的模块的提示写到首屏 */
    if (dom.extra) dom.extra.textContent = str(text);
    else if (dom.status) dom.status.textContent = str(text);
    /* 弹窗开着时背景是 inert，状态也要在弹窗里说一遍 */
    if (dom.note && dom.dialog && dom.dialog.open) dom.note.textContent = str(text);
  }

  function bindStatus(ctx) {
    if (dom) dom.extra = (ctx && ctx.statusEl) || null;
  }

  function restoreFocus() {
    var t = lastTrigger;
    lastTrigger = null;
    var target = focusTarget(t);
    if (!target) return;
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) { /* 元素已经不在页面上 */ } }
  }

  /* 触发元素还能不能聚焦：已关闭的 dialog 里、已脱离页面或被禁用的都算不能 */
  function focusable(el) {
    if (!el || typeof el.focus !== 'function' || el.disabled) return false;
    var doc = root.document;
    if (doc && doc.body && typeof doc.body.contains === 'function' && !doc.body.contains(el)) return false;
    var dlg = typeof el.closest === 'function' ? el.closest('dialog') : null;
    if (dlg && !dlg.open) return false;
    var hidden = typeof el.closest === 'function' ? el.closest('[hidden]') : null;
    return !hidden;
  }

  /* 触发元素在已经关掉的弹窗里（灯箱里点「复制链接」后又开了文字弹窗）：
     回到页面上同一张卡的按钮，而不是让焦点掉到 body */
  function focusTarget(trigger, doc) {
    doc = doc || root.document;
    if (focusable(trigger)) return trigger;
    var id = trigger && typeof trigger.getAttribute === 'function' ? trigger.getAttribute('data-id') : '';
    if (!id || !doc || typeof doc.querySelectorAll !== 'function') return null;
    var nodes = doc.querySelectorAll('button[data-id]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n === trigger || n.getAttribute('data-id') !== id) continue;
      if (focusable(n)) return n;
    }
    return null;
  }

  function ensureDom(ctx) {
    var doc = root.document;
    if (dom) return dom;
    if (!doc || !doc.body) return null;
    var T = Tof(ctx);
    var D = (T.share && T.share.dialog) || {};
    var d = {};
    d.status = doc.createElement('p');
    d.status.className = 'share-status';
    d.status.id = 'shareStatus';
    d.status.setAttribute('role', 'status');
    d.status.setAttribute('aria-live', 'polite');
    var desk = doc.getElementById('desk');
    if (desk && desk.parentNode) desk.parentNode.insertBefore(d.status, desk.nextSibling);
    else doc.body.appendChild(d.status);

    d.dialog = doc.createElement('dialog');
    d.dialog.className = 'share-dialog';
    d.dialog.id = 'shareDialog';
    d.dialog.setAttribute('aria-labelledby', 'shareTitle');
    var form = doc.createElement('form');
    form.method = 'dialog';
    var close = doc.createElement('button');
    close.type = 'submit';
    close.className = 'lightbox-close';
    close.textContent = str(D.close);
    form.appendChild(close);
    d.dialog.appendChild(form);

    var body = doc.createElement('div');
    body.className = 'share-body';
    d.title = doc.createElement('h3');
    d.title.className = 'share-title';
    d.title.id = 'shareTitle';
    d.media = doc.createElement('div');
    d.media.className = 'share-media';
    d.hint = doc.createElement('p');
    d.hint.className = 'share-hint';
    d.actions = doc.createElement('div');
    d.actions.className = 'share-actions';
    d.note = doc.createElement('p');
    d.note.className = 'share-note';
    d.note.setAttribute('role', 'status');
    d.note.setAttribute('aria-live', 'polite');
    body.appendChild(d.title);
    body.appendChild(d.media);
    body.appendChild(d.hint);
    body.appendChild(d.note);
    body.appendChild(d.actions);
    d.dialog.appendChild(body);
   d.dialog.addEventListener('close', function () {
      /* 关掉之后马上又开了新的：别把新内容清掉 */
      if (d.dialog.open) return;
     /* 关掉就放掉画布和 data URL，不留到下一次开弹窗 */
     d.current = null;
      d.media.textContent = '';
      d.note.textContent = '';
      restoreFocus();
    });
    d.dialog.addEventListener('click', onDialogClick);
    doc.body.appendChild(d.dialog);
    dom = d;
    return dom;
  }

  function actionButton(doc, act, label) {
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'share-btn';
    b.setAttribute('data-share-act', act);
    b.textContent = str(label);
    return b;
  }

  function openDialog(ctx, spec) {
    var d = ensureDom(ctx);
    if (!d) return null;
    var doc = root.document;
    lastTrigger = spec.trigger || doc.activeElement || null;
    Array.prototype.forEach.call(doc.querySelectorAll('dialog[open]'), function (x) {
      if (x !== d.dialog) { try { x.close(); } catch (e) { /* 已经关了 */ } }
    });
    d.title.textContent = str(spec.title);
    d.media.textContent = '';
    (spec.media || []).forEach(function (n) { d.media.appendChild(n); });
    d.hint.textContent = str(spec.hint);
    d.hint.hidden = !spec.hint;
    d.note.textContent = '';
    d.actions.textContent = '';
    (spec.actions || []).forEach(function (n) { d.actions.appendChild(n); });
    d.current = spec;
    if (typeof d.dialog.showModal === 'function') {
      if (!d.dialog.open) d.dialog.showModal();
    } else {
      d.dialog.setAttribute('open', '');
    }
    return d;
  }

  function onDialogClick(e) {
    var b = e.target && e.target.closest ? e.target.closest('button[data-share-act]') : null;
    if (!b || !dom || !dom.current) return;
    var spec = dom.current;
    var T = Tof({});
    var S = (T.share && T.share.status) || {};
    var act = b.getAttribute('data-share-act');
    if (act === 'download' && spec.pages) {
      saveAll(spec.pages, spec.name).then(function (ok) { say(ok ? S.imageSaved : S.imageManual); });
    } else if (act === 'system' && (spec.systemText || spec.model)) {
      systemShare({
        tag: spec.systemTag || (spec.model && spec.model.tag),
        text: spec.systemText || plainText(spec.model)
      }).then(function (r) {
        if (r === 'shared') say(S.shared);
        else if (r === 'cancelled') say(S.cancelled);
        else say(S.shareFailed);
      });
    }
  }

  function openText(ctx, title, text, hint) {
    var doc = root.document;
    var ta = doc.createElement('textarea');
    ta.className = 'share-textarea';
    ta.readOnly = true;
    ta.rows = 8;
    ta.value = text;
    ta.setAttribute('aria-label', title);
    if (!openDialog(ctx, { title: title, media: [ta], hint: hint, actions: [], trigger: ctx.trigger })) return;
    try { ta.focus(); ta.select(); } catch (e) { /* 选不中也不影响手动复制 */ }
  }

  function shareImage(m, ctx) {
    var T = Tof(ctx);
    var S = (T.share && T.share.status) || {}, D = (T.share && T.share.dialog) || {};
    if (!ensureDom(ctx)) return;
    say(str(S.working));
    fontsReady().then(function (fontOk) {
      var lay = renderPoster(m);
      if (!lay || !lay.pages.length || !lay.pages[0].canvas) throw new Error('render');
      var doc = root.document;
      /* 排不下就不出图：宁可只给文案，也不给一张裁掉末句或标签的图 */
      if (lay.overflow) {
        say(str(S.tooLong));
        openText(ctx, str(D.text), plainText(m), str(S.tooLong));
        return null;
      }
      var media = lay.pages.map(function (p) {
        var img = doc.createElement('img');
        img.className = 'share-img';
        img.alt = tpl(str(D.imageAlt), { title: m.title });
        img.src = p.canvas.toDataURL('image/png');
        return img;
      });
      var name = 'mitnc-receipt-' + m.caseId + '-' + m.decision + '-' + m.lang + '.png';
      var actions = [actionButton(doc, 'download', str(D.download))];
      if (canSystemShare()) actions.push(actionButton(doc, 'system', str(D.system)));
      var hint = str(D.longPress);
      if (!fontOk) hint = str(D.fontFallback) + ' ' + hint;
      if (lay.pages.length > 1) hint = tpl(str(D.pages), { n: lay.pages.length }) + ' ' + hint;
      openDialog(ctx, {
        title: str(D.image), media: media, hint: hint, actions: actions,
        trigger: ctx.trigger, pages: lay.pages, name: name, model: m
      });
      return saveAll(lay.pages, name).then(function (ok) { say(ok ? S.imageSaved : S.imageManual); });
    }).catch(function () { say(str(S.imageFailed)); });
  }

  function shareText(m, ctx) {
    var T = Tof(ctx);
    var S = (T.share && T.share.status) || {}, D = (T.share && T.share.dialog) || {};
    if (!ensureDom(ctx)) return;
    var text = plainText(m);
    writeClipboard(text).then(function () { say(str(S.textCopied)); }, function () {
      openText(ctx, str(D.text), text, str(D.manual));
    });
  }

  function shareLink(m, ctx) {
    var T = Tof(ctx);
    var S = (T.share && T.share.status) || {}, D = (T.share && T.share.dialog) || {};
    if (!ensureDom(ctx)) return;
    if (!m.link) { say(str(T.share && T.share.linkUnavailable)); return; }
    writeClipboard(m.link).then(function () { say(str(S.linkCopied)); }, function () {
      openText(ctx, str(D.link), m.link, str(D.manual));
    });
  }

  function handle(name, ctx) {
    ctx = ctx || {};
    var T = Tof(ctx);
    try {
      lastT = T;
      bindStatus(ctx);
      var m = buildModel(T, ctx, { site: currentSite(), reviewApi: root.MITNC_REVIEW });
      if (!m.last) { say(str(T.share && T.share.status && T.share.status.unavailable)); return; }
      if (name === 'share-image') shareImage(m, ctx);
      else if (name === 'share-text') shareText(m, ctx);
      else if (name === 'share-link') shareLink(m, ctx);
    } catch (e) {
      var S = (T.share && T.share.status) || {};
      say(str(name === 'share-text' ? S.copyFailed : (name === 'share-link' ? S.copyFailed : S.imageFailed)));
    }
  }

  function closeDialog() {
    if (dom && dom.dialog && dom.dialog.open) { try { dom.dialog.close(); } catch (e) { /* 已经关了 */ } }
  }

  /* ---------- 通用导出：别的模块自带内容模型，复用同一套排版、弹窗、复制和保存 ---------- */
  /* 默认只预览：先看图，确认无误再点下载 */
  function exportPoster(m, ctx) {
    ctx = ctx || {};
    var T = Tof(ctx);
    var S = (T.share && T.share.status) || {}, D = (T.share && T.share.dialog) || {};
    if (!ensureDom(ctx)) return Promise.resolve(false);
    bindStatus(ctx);
    say(str(ctx.working || S.working));
    return fontsReady().then(function (fontOk) {
      var lay = renderPoster(m);
      if (!lay || !lay.pages.length || !lay.pages[0].canvas) throw new Error('render');
      var doc = root.document;
      /* 排不下就不出图：宁可只给文案，也不给一张裁掉末句或标签的图 */
      if (lay.overflow) {
        say(str(S.tooLong));
        openText(ctx, str(ctx.textTitle || D.text), str(ctx.text || ''), str(S.tooLong));
        return false;
      }
      var media = lay.pages.map(function (p) {
        var img = doc.createElement('img');
        img.className = 'share-img';
        img.alt = str(ctx.imageAlt) || tpl(str(D.imageAlt), { title: str(m.title) });
        img.src = p.canvas.toDataURL('image/png');
        return img;
      });
      var name = str(ctx.name) || 'mitnc-card.png';
      var actions = [actionButton(doc, 'download', str(D.download))];
      if (canSystemShare() && ctx.text) actions.push(actionButton(doc, 'system', str(D.system)));
      var hint = str(ctx.hint) ? str(ctx.hint) + ' ' + str(D.longPress) : str(D.longPress);
      if (!fontOk) hint = str(D.fontFallback) + ' ' + hint;
      if (lay.pages.length > 1) hint = tpl(str(D.pages), { n: lay.pages.length }) + ' ' + hint;
      openDialog(ctx, {
        title: str(ctx.title || D.image), media: media, hint: hint, actions: actions,
        trigger: ctx.trigger, pages: lay.pages, name: name,
        systemText: str(ctx.text || ''), systemTag: str(m.tag)
      });
      if (!ctx.autoDownload) return true;
      return saveAll(lay.pages, name).then(function (ok) { say(ok ? S.imageSaved : S.imageManual); return ok; });
    }).catch(function () { say(str(S.imageFailed)); return false; });
  }

  function exportText(text, ctx) {
    ctx = ctx || {};
    var T = Tof(ctx);
    var S = (T.share && T.share.status) || {}, D = (T.share && T.share.dialog) || {};
    if (!ensureDom(ctx)) return Promise.resolve(false);
    bindStatus(ctx);
    var body = str(text);
    return writeClipboard(body).then(function () {
      say(str(ctx.ok || S.textCopied));
      return true;
    }, function () {
      openText(ctx, str(ctx.title || D.text), body, str(ctx.manual || D.manual));
      return false;
    });
  }

  function closeAll() {
    var doc = root.document;
    if (!doc || !doc.querySelectorAll) return;
    Array.prototype.forEach.call(doc.querySelectorAll('dialog[open]'), function (x) {
      try { x.close(); } catch (e) { /* 已经关了 */ }
    });
  }

  function init(ctx) {
    ctx = ctx || {};
    if (started || root.MITNC_BLOCKED) return;
    var doc = root.document;
    if (!doc || !doc.body) return;
    started = true;
    if (ctx.T) lastT = ctx.T;
    ensureDom(ctx);
  }

  var api = {
    W: W, H: H, PARAMS: PARAMS, LANGS: LANGS, DECISIONS: DECISIONS,
    normalizeBase: normalizeBase,
    siteBase: siteBase,
    readState: readState,
    writeState: writeState,
    reviewLink: reviewLink,
    listLink: listLink,
    memeLink: memeLink,
    moduleLink: moduleLink,
    configuredBase: configuredBase,
    currentSite: currentSite,
    linkAvailable: linkAvailable,
    buildModel: buildModel,
    plainText: plainText,
    wrapText: wrapText,
    layoutPoster: layoutPoster,
    checkPage: checkPage,
    renderPoster: renderPoster,
    fontsReady: fontsReady,
    init: init,
    handle: handle,
    exportPoster: exportPoster,
    exportText: exportText,
    closeDialog: closeDialog,
    closeAll: closeAll,
    focusTarget: focusTarget
  };

  root.MITNC_SHARE = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
