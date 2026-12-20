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

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var pass = doc && doc.getElementById('pass');
    var P = (ctx.T && ctx.T.pass) || {};
    if (!pass || root.MITNC_BLOCKED || started || typeof P.question !== 'string') return;
    started = true;
    var S = createState();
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
    var badgeButtons = Array.prototype.slice.call(pass.querySelectorAll('[data-badge-btn]'));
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
      pass.setAttribute('data-badge', S.badge);
      badgeButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-badge-btn') === S.badge));
      });
      if (status) status.textContent = str(P.status && P.status[S.badge]);
      if (reply) reply.textContent = str(P.reply && P.reply[S.badge]);
      if (coda) coda.hidden = !codaReady(S);
      if (toggle) toggle.setAttribute('aria-pressed', String(S.safety));
      if (barInternal) barInternal.setAttribute('aria-pressed', String(S.badge === 'internal'));
      applyVeil();
    }

    function remember() {
      try { root.sessionStorage.setItem(KEY, S.badge); } catch (e) { /* 存不了就只在本次页面内有效 */ }
    }

    function choose(badge) {
      if (!setBadge(S, badge)) return;
      remember();
      render();
    }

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

  var api = {
    BADGES: BADGES,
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
