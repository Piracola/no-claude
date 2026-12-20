(function (root) {
  'use strict';

  /* 顺序固定：按一手来源里的首次公开年份排，同年不比较先后 */
  var IDS = ['linux', 'python', 'numpy', 'pytorch', 'transformer', 'hf', 'flashattention', 'openweights'];
  var MIN_NODES = 6;
  var BADGES = ['public', 'internal'];

  function str(v) { return typeof v === 'string' ? v : ''; }

  /* 'YYYY' 或 'YYYY-MM' → 可比较的数字；没写月份按 0 */
  function sortKey(at) {
    var m = /^(\d{4})(?:-(\d{2}))?$/.exec(str(at));
    if (!m) return NaN;
    return Number(m[1]) * 100 + (m[2] ? Number(m[2]) : 0);
  }

  function createState() {
    return { built: 0, open: {}, badge: 'public' };
  }

  /* 搭梯子：搭到第 n 阶。只增不减，已经搭好的不会退回 */
  function buildTo(state, n, total) {
    var max = typeof total === 'number' ? total : IDS.length;
    var want = Math.max(0, Math.min(max, Math.floor(Number(n) || 0)));
    if (want <= state.built) return false;
    state.built = want;
    return true;
  }

  function nextRung(state, total) { return buildTo(state, state.built + 1, total); }

  function complete(state, total) {
    return state.built >= (typeof total === 'number' ? total : IDS.length);
  }

  /* 顶端的栏杆：外部身份止步，内部身份通行 */
  function gateAllows(badge) { return badge === 'internal'; }

  function setBadge(state, badge) {
    if (BADGES.indexOf(badge) < 0 || badge === state.badge) return false;
    state.badge = badge;
    return true;
  }

  /* 文案里的节点按固定顺序取，缺哪个就不画哪个 */
  function order(T) {
    var list = (T && T.ladder && Array.isArray(T.ladder.nodes)) ? T.ladder.nodes : [];
    var byId = {};
    list.forEach(function (n) { if (n && typeof n.id === 'string') byId[n.id] = n; });
    return IDS.filter(function (id) { return !!byId[id]; }).map(function (id) { return byId[id]; });
  }

  function safeUrl(u) { return /^https:\/\//i.test(str(u)) ? u : '#'; }

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(doc, act, cls, text) {
    var b = el(doc, 'button', cls, text);
    b.type = 'button';
    b.setAttribute('data-act', act);
    return b;
  }

  function tpl(s, vars) {
    return str(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; });
  }

  function pad(i) { return (i < 10 ? '0' : '') + i; }

  var started = false;

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var host = doc && doc.getElementById('ladderRoot');
    var T = ctx.T || {};
    var L = T.ladder || {};
    var list = order(T);
    if (!host || root.MITNC_BLOCKED || started || !list.length) return;
    started = true;

    var reduceMotion = !!ctx.reduceMotion;
    var total = list.length;
    var S = createState();
    var recs = [];
    var steps = [];
    var badgeBtns = [];
    var statusEl, nextBtn, allBtn, gate, gateLine, gateStatus, live;

    if (reduceMotion) {
      S.built = total;
      list.forEach(function (n) { S.open[n.id] = true; });
    }

    live = el(doc, 'p', 'sr-only');
    live.id = 'ladderLive';
    live.setAttribute('aria-live', 'polite');

    function say(text) { live.textContent = text; }

    function nameAt(i) { return str(list[i] && list[i].name); }

    function mountNode(n, i) {
      var li = el(doc, 'li', 'ladder-node');
      li.id = 'ladder-node-' + n.id;
      li.setAttribute('data-node', n.id);

      var h = el(doc, 'h3', 'ladder-h');
      var head = el(doc, 'button', 'ladder-head');
      head.type = 'button';
      head.setAttribute('aria-expanded', 'false');
      head.setAttribute('aria-controls', 'ladder-panel-' + n.id);
      var rung = el(doc, 'span', 'ladder-rung');
      rung.setAttribute('aria-hidden', 'true');
      head.appendChild(rung);
      head.appendChild(el(doc, 'span', 'ladder-year', str(n.year)));
      head.appendChild(el(doc, 'span', 'ladder-name', str(n.name)));
      head.appendChild(el(doc, 'span', 'ladder-sum', str(n.sum)));
      h.appendChild(head);
      li.appendChild(h);

      var panel = el(doc, 'div', 'ladder-panel');
      panel.id = 'ladder-panel-' + n.id;
      panel.hidden = true;
      panel.appendChild(el(doc, 'p', 'ladder-tag fact', str(L.legend && L.legend.fact)));

      var dl = el(doc, 'dl', 'ladder-facts');
      ['who', 'when', 'what', 'open', 'paper', 'code', 'weights'].forEach(function (k) {
        dl.appendChild(el(doc, 'dt', null, str(L.fields && L.fields[k])));
        dl.appendChild(el(doc, 'dd', null, str(n[k])));
      });
      panel.appendChild(dl);

      var src = el(doc, 'p', 'ladder-src');
      src.appendChild(el(doc, 'span', 'ladder-src-k', str(L.fields && L.fields.src)));
      (Array.isArray(n.src) ? n.src : []).forEach(function (s, k) {
        if (k) src.appendChild(el(doc, 'span', 'ladder-src-sep', ' · '));
        var a = el(doc, 'a', null, str(s && s.label));
        a.href = safeUrl(s && s.url);
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        src.appendChild(a);
      });
      panel.appendChild(src);

      if (n.note) {
        var note = el(doc, 'p', 'ladder-note');
        note.appendChild(el(doc, 'span', 'ladder-tag commentary', str(L.legend && L.legend.commentary)));
        note.appendChild(el(doc, 'span', null, str(n.note)));
        panel.appendChild(note);
      }
      li.appendChild(panel);
      return { id: n.id, li: li, head: head, panel: panel, rung: rung, index: i };
    }

    function mountGate() {
      var G = L.gate || {};
      gate = el(doc, 'div', 'ladder-gate');
      gate.id = 'ladderGate';
      gate.hidden = true;
      gate.appendChild(el(doc, 'p', 'ladder-tag parody', str(G.tag)));
      gateLine = el(doc, 'p', 'ladder-gate-line', str(G.line));
      gateLine.id = 'ladderGateLine';
      gateLine.tabIndex = -1;
      gate.appendChild(gateLine);
      var bar = el(doc, 'div', 'ladder-bar');
      bar.setAttribute('aria-hidden', 'true');
      gate.appendChild(bar);
      gate.appendChild(el(doc, 'p', 'ladder-tag parody', str(G.tag)));
      gate.appendChild(el(doc, 'p', 'ladder-gate-reply', str(G.reply)));

      var badges = el(doc, 'div', 'ladder-badges');
      badges.setAttribute('role', 'group');
      badges.setAttribute('aria-label', str(G.badgesLabel));
      BADGES.forEach(function (b) {
        var btn = el(doc, 'button', 'ladder-badge', str(G.badge && G.badge[b]));
        btn.type = 'button';
        btn.setAttribute('data-badge-btn', b);
        btn.setAttribute('aria-pressed', 'false');
        badges.appendChild(btn);
        badgeBtns.push(btn);
      });
      gate.appendChild(badges);

      gateStatus = el(doc, 'p', 'ladder-gate-status');
      gateStatus.setAttribute('aria-live', 'polite');
      gate.appendChild(gateStatus);
      gate.appendChild(el(doc, 'p', 'note', str(G.note)));
      return gate;
    }

    function mount() {
      host.textContent = '';
      host.setAttribute('data-state', reduceMotion ? 'static' : 'build');

      var grid = el(doc, 'div', 'ladder-grid');
      var side = el(doc, 'div', 'ladder-side');
      statusEl = el(doc, 'p', 'ladder-status');
      statusEl.id = 'ladderStatus';
      side.appendChild(statusEl);

      /* 梯子只是图，内容全在右边的列表里 */
      var draw = el(doc, 'div', 'ladder-draw');
      draw.setAttribute('aria-hidden', 'true');
      var top = el(doc, 'div', 'ladder-top');
      top.appendChild(el(doc, 'div', 'ladder-bar'));
      draw.appendChild(top);
      var rail = el(doc, 'ol', 'ladder-rail');
      list.forEach(function (n, i) {
        var li = el(doc, 'li', 'ladder-step');
        li.appendChild(el(doc, 'span', null, pad(i + 1)));
        var bar = el(doc, 'i');
        li.appendChild(bar);
        li.appendChild(el(doc, 'b', null, str(n.year)));
        rail.appendChild(li);
        steps.push({ li: li, bar: bar });
      });
      draw.appendChild(rail);
      side.appendChild(draw);

      var buildBox = el(doc, 'div', 'ladder-build');
      nextBtn = button(doc, 'next', 'ladder-btn', str(L.build && L.build.next));
      allBtn = button(doc, 'all', 'ladder-btn', str(L.build && L.build.all));
      buildBox.appendChild(nextBtn);
      buildBox.appendChild(allBtn);
      side.appendChild(buildBox);
      side.appendChild(el(doc, 'p', 'ladder-hint', str(L.build && (reduceMotion ? L.build.static : L.build.hint))));

      var main = el(doc, 'div', 'ladder-main');
      var ol = el(doc, 'ol', 'ladder-rungs');
      list.forEach(function (n, i) {
        var rec = mountNode(n, i);
        recs.push(rec);
        ol.appendChild(rec.li);
      });
      main.appendChild(ol);
      main.appendChild(mountGate());

      grid.appendChild(side);
      grid.appendChild(main);
      host.appendChild(grid);
      host.appendChild(live);
    }

    function sync() {
      var done = complete(S, total);
      host.setAttribute('data-built', String(S.built));
      host.setAttribute('data-badge', S.badge);
      steps.forEach(function (st, i) { st.li.classList.toggle('is-built', i < S.built); });
      recs.forEach(function (rec, i) {
        var open = !!S.open[rec.id];
        rec.li.classList.toggle('is-built', i < S.built);
        rec.head.setAttribute('aria-expanded', String(open));
        rec.panel.hidden = !open;
      });
      statusEl.textContent = tpl(str(L.build && L.build.status), { n: S.built, total: total });
      /* 用 aria-disabled 而不是 disabled：焦点不会被浏览器丢掉 */
      nextBtn.setAttribute('aria-disabled', String(done));
      allBtn.setAttribute('aria-disabled', String(done));
      gate.hidden = !done;
      badgeBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-badge-btn') === S.badge));
      });
      gateStatus.textContent = str(L.gate && L.gate.status && L.gate.status[S.badge]);
    }

    /* 一次搭到第 n 阶；新出现的横档依次落下 */
    function build(n, quiet) {
      var before = S.built;
      if (!buildTo(S, n, total)) return false;
      for (var i = before; i < S.built; i++) {
        var delay = ((i - before) * 70) + 'ms';
        if (steps[i]) steps[i].bar.style.animationDelay = delay;
        if (recs[i]) recs[i].rung.style.animationDelay = delay;
      }
      sync();
      if (complete(S, total)) {
        say(str(L.live && L.live.done));
        if (!quiet && gateLine && gateLine.focus) {
          try { gateLine.focus({ preventScroll: true }); } catch (e) { gateLine.focus(); }
        }
      } else if (!quiet) {
        say(tpl(str(L.live && L.live.built), { n: S.built, name: nameAt(S.built - 1) }));
      }
      return true;
    }

    function toggle(rec) {
      var now = !S.open[rec.id];
      S.open[rec.id] = now;
      build(rec.index + 1, true);
      sync();
      say(tpl(str(L.live && (now ? L.live.opened : L.live.closed)), { n: rec.index + 1, name: nameAt(rec.index) }));
    }

    /* 身份跟换工牌演示台是同一份状态；pass.js 没起来时本模块自己记 */
    var pass = root.MITNC_PASS && typeof root.MITNC_PASS.onBadge === 'function' ? root.MITNC_PASS : null;
    if (pass) {
      pass.onBadge(function (b) {
        if (setBadge(S, b)) sync();
      });
    }

    function chooseBadge(b) {
      if (pass && pass.isReady && pass.isReady()) { pass.chooseBadge(b); return; }
      setBadge(S, b);
      sync();
    }

    function act(name) {
      if (name === 'next') build(S.built + 1, false);
      else if (name === 'all') build(total, false);
    }

    mount();
    sync();

    host.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null;
      if (!t || !host.contains(t)) return;
      var head = t.closest('button.ladder-head');
      if (head) {
        for (var i = 0; i < recs.length; i++) { if (recs[i].head === head) { toggle(recs[i]); break; } }
        return;
      }
      /* 点梯子的图也搭一阶：图对读屏隐藏，键盘走按钮 */
      if (t.closest('.ladder-draw')) { build(S.built + 1, false); return; }
      var b = t.closest('button[data-act]');
      if (b) {
        if (b.getAttribute('aria-disabled') === 'true') return;
        act(b.getAttribute('data-act'));
        return;
      }
      var badge = t.closest('button[data-badge-btn]');
      if (badge) chooseBadge(badge.getAttribute('data-badge-btn'));
    });

    /* 滚动经过一阶就多搭一阶：标题进了视口顶部那一段就算经过；只读位置，不改滚动，也不拦滚动 */
    if (!reduceMotion) {
      var pending = false;
      var sweep = function () {
        pending = false;
        var band = (root.innerHeight || 800) * 0.15;
        for (var i = 0; i < recs.length; i++) {
          if (i < S.built) continue;
          if (recs[i].head.getBoundingClientRect().top <= band) build(i + 1, true);
        }
      };
      var onScroll = function () {
        if (pending) return;
        pending = true;
        if (root.requestAnimationFrame) root.requestAnimationFrame(sweep);
        else setTimeout(sweep, 16);
      };
      root.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }
  }

  /* 自己挑语言：app.js 已经把语言写进 <html lang>，没有就按地址栏、已存偏好、浏览器语言 */
  function pickLang() {
    var doc = root.document;
    var attr = doc && doc.documentElement ? String(doc.documentElement.getAttribute('lang') || '') : '';
    if (/^zh/i.test(attr)) return 'zh';
    if (/^en/i.test(attr)) return 'en';
    var q = /[?&]lang=(zh|en)(?:&|$)/.exec(root.location ? String(root.location.search) : '');
    if (q) return q[1];
    var saved = null;
    try { saved = root.localStorage.getItem('mitnc-lang'); } catch (e) { /* 沙箱里没有 localStorage */ }
    if (saved === 'zh' || saved === 'en') return saved;
    var nav = root.navigator || {};
    var langs = nav.languages && nav.languages.length ? nav.languages : [nav.language || ''];
    for (var i = 0; i < langs.length; i++) {
      var l = String(langs[i] || '').toLowerCase();
      if (l.indexOf('zh') === 0) return 'zh';
      if (l.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  function boot() {
    var I = root.MITNC_I18N || {};
    var T = I[pickLang()] || I.zh || {};
    var reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    init({ T: T, reduceMotion: reduce });
  }

  var api = {
    IDS: IDS,
    MIN_NODES: MIN_NODES,
    BADGES: BADGES,
    sortKey: sortKey,
    createState: createState,
    buildTo: buildTo,
    nextRung: nextRung,
    complete: complete,
    gateAllows: gateAllows,
    setBadge: setBadge,
    order: order,
    safeUrl: safeUrl,
    init: init,
    boot: boot
  };

  root.MITNC_LADDER = api;
  if (typeof module === 'object' && module.exports) module.exports = api;

  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
