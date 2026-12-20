(function (root) {
  'use strict';

  /* 顺序和编号是固定的：刷新、换语言都不会变成另一份申请 */
  var CASES = [
    { id: 'tokenizer', no: 'MITNC-R-0001', file: 'tokenizer.py' },
    { id: 'dataset', no: 'MITNC-R-0002', file: 'corpus.txt' },
    { id: 'benchmark', no: 'MITNC-R-0003', file: 'eval.jsonl' },
    { id: 'optimizer', no: 'MITNC-R-0004', file: 'optimizer.py' },
    { id: 'paper', no: 'MITNC-R-0005', file: 'architecture.pdf' }
  ];
  var VERSION = '1';
  var DECISIONS = ['deny', 'approve'];

  function str(v) { return typeof v === 'string' ? v : ''; }

  function findCase(id) {
    for (var i = 0; i < CASES.length; i++) {
      if (CASES[i].id === id) return i;
    }
    return -1;
  }

  function wrapIndex(i) {
    var n = CASES.length;
    return ((i % n) + n) % n;
  }

  function createState() {
    return { index: 0, decision: null };
  }

  /* 已经有结果时再点不生效：连续点击不会重复计数 */
  function decide(state, d) {
    if (DECISIONS.indexOf(d) < 0 || state.decision) return false;
    state.decision = d;
    return true;
  }

  function redo(state) {
    var had = state.decision !== null;
    state.decision = null;
    return had;
  }

  function step(state, delta) {
    state.index = wrapIndex(state.index + delta);
    state.decision = null;
  }

  /* 只认预设 ID、deny / approve 和版本号；无效组合退回默认申请并给轻提示 */
  function parseParams(search) {
    var out = { index: 0, decision: null, notice: false };
    var p;
    try { p = new URLSearchParams(String(search == null ? '' : search)); } catch (e) { return out; }
    if (!p.has('case') && !p.has('decision') && !p.has('v')) return out;
    var d = p.get('decision');
    if ((p.has('v') && p.get('v') !== VERSION) || (d !== null && DECISIONS.indexOf(d) < 0)) { out.notice = true; return out; }
    if (!p.has('case')) { out.notice = d !== null; return out; }
    var i = findCase(p.get('case'));
    if (i < 0) { out.notice = true; return out; }
    out.index = i;
    out.decision = d;
    return out;
  }

  /* 浏览器返回时用：地址栏没有回执参数（只是锚点跳转）或参数无效时不动当前结果 */
  function applyLocation(state, search) {
    var s = String(search == null ? '' : search);
    if (!/[?&](case|decision|v)=/.test(s)) return false;
    var p = parseParams(s);
    if (p.notice || (p.index === state.index && p.decision === state.decision)) return false;
    state.index = p.index;
    state.decision = p.decision;
    return true;
  }

  /* 条形码：由编号算出的固定宽窄，不随刷新变化 */
  function bars(seed) {
    var s = String(seed == null ? '' : seed);
    var h = 1;
    var i;
    for (i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 65521;
    var out = [];
    for (i = 0; i < 22; i++) {
      h = (h * 75 + 74) % 65537;
      out.push(1 + (h % 4));
    }
    return out;
  }

  function receipt(index, decision, T) {
    var R = (T && T.review) || {};
    var texts = (R.cases && R.cases[CASES[index].id]) || {};
    var branch = texts[decision] || {};
    return {
      title: str(R.titles && R.titles[decision]),
      lines: Array.isArray(branch.lines) ? branch.lines.map(str) : [],
      last: str(branch.last),
      stamp: str(R.stamps && R.stamps[decision])
    };
  }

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

  var started = false;

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var desk = doc && doc.getElementById('desk');
    var T = ctx.T || {};
    if (!desk || root.MITNC_BLOCKED || started || typeof T.review.pos !== 'string') return;
    started = true;
    var tpl = ctx.tpl || function (s) { return String(s == null ? '' : s); };
    var reduceMotion = !!ctx.reduceMotion;
    var S = createState();
    var parsed = parseParams(root.location ? root.location.search : '');
    S.index = parsed.index;
    if (parsed.decision) decide(S, parsed.decision);

    function render() {
      var R = T.review || {};
      var c = CASES[S.index];
      var texts = (R.cases && R.cases[c.id]) || {};
      desk.textContent = '';
      desk.setAttribute('data-state', S.decision || 'pending');

      var head = el(doc, 'div', 'desk-head');
      head.appendChild(el(doc, 'span', 'desk-no', c.no));
      head.appendChild(el(doc, 'span', 'desk-pos', tpl(str(R.pos), { i: S.index + 1, n: CASES.length })));
      head.appendChild(el(doc, 'span', 'desk-tag', str(R.tag)));
      desk.appendChild(head);

      var bar = el(doc, 'div', 'desk-bar');
      bar.setAttribute('aria-hidden', 'true');
      bars(c.no).forEach(function (w) {
        var i = el(doc, 'i');
        i.style.width = (w * 3) + 'px';
        bar.appendChild(i);
      });
      desk.appendChild(bar);

      var title = el(doc, 'h2', 'desk-title', tpl(str(R.fileLabel), { file: c.file }));
      title.id = 'deskTitle';
      title.tabIndex = -1;
      desk.appendChild(title);

      var meta = el(doc, 'p', 'desk-meta');
      meta.appendChild(el(doc, 'span', 'desk-k', str(R.applicant)));
      meta.appendChild(el(doc, 'span', 'desk-v', str(R.applicantName)));
      var sep = el(doc, 'i', 'desk-sep');
      sep.setAttribute('aria-hidden', 'true');
      meta.appendChild(sep);
      meta.appendChild(el(doc, 'span', 'desk-k', str(R.reviewer)));
      meta.appendChild(el(doc, 'span', 'desk-v', str(R.reviewerName)));
      desk.appendChild(meta);

      desk.appendChild(el(doc, 'p', 'desk-ask', str(texts.ask)));

      var actions = el(doc, 'div', 'desk-actions');
      if (!S.decision) {
        actions.appendChild(button(doc, 'deny', 'desk-btn deny', str(R.deny)));
        actions.appendChild(button(doc, 'approve', 'desk-btn approve', str(R.approve)));
      } else {
        var rc = receipt(S.index, S.decision, T);
        var box = el(doc, 'div', 'receipt ' + S.decision);
        var h = el(doc, 'h3', 'receipt-title', rc.title);
        h.id = 'deskResult';
        h.tabIndex = -1;
        h.setAttribute('aria-describedby', 'deskBody');
        box.appendChild(h);
        var body = el(doc, 'div', 'receipt-body');
        body.id = 'deskBody';
        rc.lines.forEach(function (line) { body.appendChild(el(doc, 'p', 'receipt-line', line)); });
        body.appendChild(el(doc, 'p', 'receipt-last', rc.last));
        box.appendChild(body);
        var stamp = el(doc, 'span', 'desk-stamp ' + S.decision, rc.stamp);
        stamp.setAttribute('aria-hidden', 'true');
        box.appendChild(stamp);
        desk.appendChild(box);
        var shareRow = shareButtons();
        if (shareRow) desk.appendChild(shareRow);
        actions.appendChild(button(doc, 'redo', 'desk-btn', str(R.redo)));
        actions.appendChild(button(doc, 'next', 'desk-btn', str(R.nextCase)));
      }
      desk.appendChild(actions);

      desk.appendChild(el(doc, 'p', 'desk-foot', str(R.foot)));

      if (!S.decision) {
        var nav = el(doc, 'div', 'desk-nav');
        nav.appendChild(button(doc, 'prev', 'desk-link', str(R.prev)));
        nav.appendChild(button(doc, 'next', 'desk-link', str(R.next)));
        desk.appendChild(nav);
      }
    }

    /* A3 的入口：三个按钮都交给 share.js；没有配置正式地址时不出现「复制链接」 */
    function shareButtons() {
      var SH = root.MITNC_SHARE;
      var L = (T && T.share) || {};
      if (!SH || typeof SH.handle !== 'function') return null;
      var row = el(doc, 'div', 'desk-share');
      [['share-image', L.saveImage], ['share-text', L.copyText], ['share-link', L.copyLink]].forEach(function (p) {
        if (typeof p[1] !== 'string' || !p[1]) return;
        if (p[0] === 'share-link' && typeof SH.linkAvailable === 'function' && !SH.linkAvailable()) return;
        row.appendChild(button(doc, p[0], 'desk-btn', p[1]));
      });
      return row.childNodes.length ? row : null;
    }

    function focus(id) {
      var node = doc.getElementById(id);
      if (!node || !node.focus) return;
      try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); }
    }

    function syncUrl() {
      if (!root.history || !root.history.replaceState || !root.location) return;
      var p;
      try { p = new URLSearchParams(root.location.search); } catch (e) { return; }
      p.set('case', CASES[S.index].id);
      p.set('v', VERSION);
      if (S.decision) p.set('decision', S.decision); else p.delete('decision');
      var url = root.location.pathname + '?' + p.toString() + (root.location.hash || '');
      try { root.history.replaceState(null, '', url); } catch (e) { /* 本地文件或沙箱里改不了地址栏，不影响审批 */ }
    }

    function act(name, trigger) {
      var focusId = 'deskTitle';
      if (name === 'deny' || name === 'approve') {
        if (!decide(S, name)) return;
        focusId = 'deskResult';
      } else if (name === 'redo') {
        if (!redo(S)) return;
      } else if (name === 'next') {
        step(S, 1);
      } else if (name === 'prev') {
        step(S, -1);
      } else if (name === 'share-image' || name === 'share-text' || name === 'share-link') {
        var SH = root.MITNC_SHARE;
        if (SH && typeof SH.handle === 'function') {
          var sc = CASES[S.index];
          SH.handle(name, {
            T: T, tpl: tpl, caseId: sc.id, no: sc.no, file: sc.file,
            decision: S.decision, bars: bars(sc.no), trigger: trigger || null
          });
        }
        return;
      } else if (name === 'bench') {
        S.index = 0;
        S.decision = null;
        render();
        syncUrl();
        if (desk.scrollIntoView) desk.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        focus('deskTitle');
        return;
      } else {
        return;
      }
      render();
      syncUrl();
      focus(focusId);
    }

    desk.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-act]') : null;
      if (b && desk.contains(b)) act(b.getAttribute('data-act'), b);
    });

    var benchYou = doc.getElementById('benchYou');
    if (benchYou) {
      benchYou.addEventListener('click', function (e) {
        e.preventDefault();
        act('bench');
      });
    }

    /* 浏览器返回：只有地址栏带着有效的回执参数、且和当前不同才重画；点锚点不算 */
    root.addEventListener('popstate', function () {
      if (applyLocation(S, root.location ? root.location.search : '')) render();
    });

    render();
    if (parsed.notice) {
      var note = el(doc, 'p', 'desk-notice', str(T.review && T.review.invalid));
      note.setAttribute('role', 'status');
      desk.insertBefore(note, desk.firstChild);
      syncUrl();
    }
  }

  var api = {
    CASES: CASES,
    VERSION: VERSION,
    findCase: findCase,
    wrapIndex: wrapIndex,
    createState: createState,
    decide: decide,
    redo: redo,
    step: step,
    parseParams: parseParams,
    applyLocation: applyLocation,
    bars: bars,
    receipt: receipt,
    init: init
  };

  root.MITNC_REVIEW = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
