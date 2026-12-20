(function (root) {
  'use strict';

  var BADGES = ['public', 'internal'];
  var KEY = 'mitnc-pass-badge';

  function str(v) { return typeof v === 'string' ? v : ''; }

  function parseBadge(v) {
    return BADGES.indexOf(v) >= 0 ? v : 'public';
  }

  function createState() {
    return { badge: 'public', seen: { public: true, internal: false }, safety: false };
  }

  function setBadge(state, b) {
    if (BADGES.indexOf(b) < 0 || b === state.badge) return false;
    state.badge = b;
    state.seen[b] = true;
    return true;
  }

  function codaReady(state) {
    return !!(state.seen.public && state.seen.internal);
  }

  /* 全站安全模式不写进任何存储，刷新即退出 */
  function setSafety(state, on) {
    on = !!on;
    if (state.safety === on) return false;
    state.safety = on;
    return true;
  }

  function shouldVeil(state) {
    return state.safety && state.badge === 'public';
  }

  /* 演示区之外的主要内容：main 的直接子元素，起因区里除演示台以外的子元素，页脚 */
  function collectRegions(doc) {
    var out = [];
    var main = doc.querySelector('main');
    if (!main) return out;
    Array.prototype.forEach.call(main.children, function (node) {
      if (node.id !== 'why') { out.push(node); return; }
      Array.prototype.forEach.call(node.children, function (child) {
        if (child.id !== 'pass') out.push(child);
      });
    });
    Array.prototype.forEach.call(doc.querySelectorAll('.foot'), function (node) { out.push(node); });
    return out;
  }

  var started = false;
  /* 给其他模块（梯子）读身份、订阅变化、切换身份用；原有行为不变 */
  var S = null;
  var chooser = null;
  var listeners = [];

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var pass = doc && doc.getElementById('pass');
    var P = (ctx.T && ctx.T.pass) || {};
    /* 换工牌演示台已经从页面删掉了，只留下梯子的身份按钮和页脚的全站安全模式开关 */
    if (root.MITNC_BLOCKED || started || typeof P.question !== 'string') return;
    started = true;
    S = createState();
    var saved = null;
    try { saved = root.sessionStorage.getItem(KEY); } catch (e) { /* 禁用存储时用默认身份 */ }
    if (saved) setBadge(S, parseBadge(saved));

    var status = doc.getElementById('passStatus');
    var reply = doc.getElementById('passReply');
    var coda = doc.getElementById('passCoda');
    var live = doc.getElementById('passLive');
    var toggle = doc.getElementById('safetyToggle');
    var bar = doc.getElementById('safetyBar');
    var veilText = doc.getElementById('safetyVeilText');
    var barInternal = doc.getElementById('safetyInternal');
    var badgeButtons = pass ? Array.prototype.slice.call(pass.querySelectorAll('[data-badge-btn]')) : [];
    var regions = collectRegions(doc);
    var chrome = Array.prototype.slice.call(doc.querySelectorAll('.topbar .brand, .topbar .topbar-sign, .topbar .nav, .topbar .lang, .topbar .live'));
    var savedScroll = 0;
    var savedFocus = null;

    function say(text) {
      if (live) live.textContent = text;
    }

    function applyVeil() {
      var hide = shouldVeil(S);
      regions.forEach(function (node) {
        node.classList.toggle('is-veiled', hide);
        node.inert = hide;
      });
      chrome.forEach(function (node) { node.inert = hide; });
      if (doc.body) doc.body.classList.toggle('safety-on', S.safety);
      if (bar) bar.hidden = !S.safety;
      if (veilText) veilText.hidden = !hide;
    }

    function render() {
      if (pass) pass.setAttribute('data-badge', S.badge);
      badgeButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-badge-btn') === S.badge));
      });
      if (status) status.textContent = str(P.status && P.status[S.badge]);
      if (reply) reply.textContent = str(P.reply && P.reply[S.badge]);
      if (coda) coda.hidden = !codaReady(S);
      if (toggle) toggle.setAttribute('aria-pressed', String(S.safety));
      if (barInternal) barInternal.setAttribute('aria-pressed', String(S.badge === 'internal'));
      applyVeil();
      listeners.forEach(function (fn) {
        try { fn(S.badge); } catch (e) { /* 订阅者出错不影响演示台 */ }
      });
    }

    function remember() {
      try { root.sessionStorage.setItem(KEY, S.badge); } catch (e) { /* 存不了就只在本次页面内有效 */ }
    }

    function choose(badge) {
      if (!setBadge(S, badge)) return false;
      remember();
      render();
      return true;
    }
    chooser = choose;

    function setSafetyMode(on) {
      if (!setSafety(S, on)) return;
      if (S.safety) {
        savedScroll = root.scrollY || root.pageYOffset || 0;
        savedFocus = doc.activeElement;
      }
      render();
      say(str(S.safety ? P.safetyOn : P.safetyOff));
      if (!S.safety) {
        if (root.scrollTo) root.scrollTo({ top: savedScroll, left: 0, behavior: 'instant' });
        if (savedFocus && savedFocus.focus) {
          try { savedFocus.focus({ preventScroll: true }); } catch (e) { savedFocus.focus(); }
        }
        savedFocus = null;
      }
    }

    function exitDemo() {
      var wasOn = S.safety;
      S.safety = false;
      S.badge = 'public';
      S.seen = { public: true, internal: false };
      remember();
      render();
      say(str(P.exited));
      if (wasOn && root.scrollTo) root.scrollTo({ top: savedScroll, left: 0, behavior: 'instant' });
      savedFocus = null;
      if (badgeButtons[0]) {
        try { badgeButtons[0].focus({ preventScroll: true }); } catch (e) { badgeButtons[0].focus(); }
      } else if (toggle) {
        /* 没有演示台了：退出后把焦点还给页脚的安全模式按钮，不让它停在隐藏的安全条上 */
        try { toggle.focus({ preventScroll: true }); } catch (e) { toggle.focus(); }
      }
    }

    badgeButtons.forEach(function (b) {
      b.addEventListener('click', function () { choose(b.getAttribute('data-badge-btn')); });
    });
    if (toggle) {
      toggle.addEventListener('click', function () { setSafetyMode(!S.safety); });
    }
    if (barInternal) {
      barInternal.addEventListener('click', function () { choose(S.badge === 'internal' ? 'public' : 'internal'); });
    }
    [doc.getElementById('passExit'), doc.getElementById('safetyExit')].forEach(function (b) {
      if (b) b.addEventListener('click', exitDemo);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && S.safety) setSafetyMode(false);
    });

    render();
  }

  /* ---- 追加的公开方法：只在初始化之后有状态 ---- */
  function isReady() { return !!S; }
  function getBadge() { return S ? S.badge : 'public'; }
  function onBadge(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    if (S) fn(S.badge);
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }
  function chooseBadge(badge) { return chooser ? chooser(badge) : false; }

  var api = {
    BADGES: BADGES,
    isReady: isReady,
    getBadge: getBadge,
    onBadge: onBadge,
    chooseBadge: chooseBadge,
    parseBadge: parseBadge,
    createState: createState,
    setBadge: setBadge,
    codaReady: codaReady,
    setSafety: setSafety,
    shouldVeil: shouldVeil,
    collectRegions: collectRegions,
    init: init
  };

  root.MITNC_PASS = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
