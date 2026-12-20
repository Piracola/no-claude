(function (root) {
  'use strict';

  var TIERS = [
    { key: 'care', n: 10 },
    { key: 'committee', n: 100 },
    { key: 'unlimited', n: 1000 }
  ];
  var KICK_KEY = 'mitnc-kicks';
  var SEEN_KEY = 'mitnc-kicks-seen';
  var ANCHOR = '2026-12-18';
  var DAY = 86400000;

  function str(v) { return typeof v === 'string' ? v : ''; }

  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }

  /* ---------- 下桌成就 ---------- */
  function tierIndex(count) {
    var n = Math.max(0, Math.floor(Number(count) || 0));
    var i = -1;
    TIERS.forEach(function (t, k) { if (n >= t.n) i = k; });
    return i;
  }

  function crossed(prev, next) {
    var a = Math.max(0, Math.floor(Number(prev) || 0));
    var b = Math.max(0, Math.floor(Number(next) || 0));
    var out = [];
    TIERS.forEach(function (t) { if (a < t.n && b >= t.n) out.push(t.key); });
    return out;
  }

  function parseSeen(v) {
    var out = [];
    String(v == null ? '' : v).split(',').forEach(function (k) {
      k = k.trim();
      if (!k || out.indexOf(k) >= 0) return;
      TIERS.forEach(function (t) { if (t.key === k) out.push(k); });
    });
    return out;
  }

  function serializeSeen(list) {
    return (Array.isArray(list) ? list : []).filter(function (k) {
      return TIERS.some(function (t) { return t.key === k; });
    }).join(',');
  }

  /* ---------- 今日安全理由：按 UTC 日期固定选一句 ---------- */
  function utcDateStr(d) {
    var t = d instanceof Date ? d : new Date(d);
    if (!t || isNaN(t.getTime())) return '';
    var m = t.getUTCMonth() + 1;
    var day = t.getUTCDate();
    return t.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function reasonIndex(dateStr, n) {
    var s = String(dateStr == null ? '' : dateStr);
    var total = Math.floor(Number(n) || 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || total <= 0) return 0;
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 1000003;
    return h % total;
  }

  /* ---------- 事件计时：按 UTC 自然日算，公告没有精确时刻 ---------- */
  function dayNumber(dateStr, anchor) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr == null ? '' : dateStr));
    var a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(anchor || ANCHOR));
    if (!m || !a) return null;
    var from = Date.UTC(Number(a[1]), Number(a[2]) - 1, Number(a[3]));
    var to = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var back = new Date(to);
    if (back.getUTCFullYear() !== Number(m[1]) || back.getUTCMonth() + 1 !== Number(m[2]) || back.getUTCDate() !== Number(m[3])) return null;
    return Math.round((to - from) / DAY);
  }

  function daysLabel(n, D) {
    if (n === null || !isFinite(n)) return '';
    if (n === 0) return str(D && D.today);
    if (n > 0) return tpl(str(D && D.since), { n: n });
    return tpl(str(D && D.before), { n: Math.abs(n) });
  }

  /* ---------- 梗图永久链接：认 slug，不认位置 ---------- */
  function slugOf(m) { return m && typeof m.id === 'string' ? m.id : ''; }

  function findBySlug(list, slug) {
    var s = String(slug == null ? '' : slug).trim();
    if (!s || !Array.isArray(list)) return null;
    for (var i = 0; i < list.length; i++) {
      if (slugOf(list[i]) === s) return { meme: list[i], index: i };
    }
    return null;
  }

  function parseMemeParam(search) {
    try {
      var p = new URLSearchParams(String(search == null ? '' : search));
      return String(p.get('meme') || '').trim();
    } catch (e) { return ''; }
  }

  /* 自制卡片的正文是带标签的模板，导出前换成纯文本 */
  function plainFromHtml(html) {
    return String(html == null ? '' : html)
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .split('\n')
      .map(function (x) { return x.trim(); })
      .filter(function (x) { return x !== ''; })
      .join('\n');
  }

  /* ---------- 旧彩蛋兼容：输入框、可编辑内容和弹窗里都不累积 claude ---------- */
  function isTypingTarget(node) {
    if (!node) return false;
    var tag = String(node.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
    if (node.isContentEditable) return true;
    if (typeof node.closest === 'function' && node.closest('[contenteditable=""], [contenteditable="true"]')) return true;
    return false;
  }

  function eggLetter(e, hasOpenDialog) {
    if (!e || e.metaKey || e.ctrlKey || e.altKey) return '';
    if (isTypingTarget(e.target)) return '';
    if (hasOpenDialog) return '';
    var k = String(e.key || '');
    return /^[a-z]$/i.test(k) ? k.toLowerCase() : '';
  }

  function hasOpenDialog(doc) {
    return !!(doc && typeof doc.querySelector === 'function' && doc.querySelector('dialog[open]'));
  }

  /* ---------- 模态层：同一时刻只开一个，关闭后焦点归位 ---------- */
  function closeOthers(doc, keep) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return;
    Array.prototype.forEach.call(doc.querySelectorAll('dialog[open]'), function (x) {
      if (x !== keep) { try { x.close(); } catch (e) { /* 已经关了 */ } }
    });
  }

  function watch(dialog) {
    if (!dialog || dialog.__watched) return;
    dialog.__watched = true;
    dialog.addEventListener('close', function () {
      var t = dialog.__trigger;
      dialog.__trigger = null;
      if (!t || typeof t.focus !== 'function') return;
      var doc = root.document;
      if (doc && typeof doc.contains === 'function' && !doc.contains(t)) return;
      try { t.focus({ preventScroll: true }); } catch (e) { try { t.focus(); } catch (e2) { /* 元素已经不在页面上 */ } }
    });
  }

  function openModal(dialog, trigger) {
    var doc = root.document;
    if (!dialog) return false;
    closeOthers(doc, dialog);
    watch(dialog);
    dialog.__trigger = trigger || (doc && doc.activeElement) || null;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    return true;
  }

  /* ---------- 页面上的彩蛋 ---------- */
  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(doc, act, cls, text) {
    var b = el(doc, 'button', cls, text);
    b.type = 'button';
    b.setAttribute('data-egg-act', act);
    return b;
  }

  var started = false;
  var ui = null;

  function localGet() {
    try { return Number(root.localStorage.getItem(KICK_KEY)) || 0; } catch (e) { return 0; }
  }

  function localSet(n) {
    try { root.localStorage.setItem(KICK_KEY, String(n)); } catch (e) { /* 存不了就只在本次页面内有效 */ }
    var doc = root.document;
    var node = doc && doc.getElementById('kickCount');
    if (node) node.textContent = '×' + Number(n).toLocaleString('en-US');
  }

  function readSeen() {
    try { return parseSeen(root.localStorage.getItem(SEEN_KEY)); } catch (e) { return []; }
  }

  function writeSeen(list) {
    try { root.localStorage.setItem(SEEN_KEY, serializeSeen(list)); } catch (e) { /* 禁用存储时每档只在本次页面内提示一次 */ }
  }

  function kicks() { return ui.store ? Math.max(0, Math.floor(Number(ui.store.get()) || 0)) : localGet(); }

  function setKicks(n) {
    var v = Math.max(0, Math.floor(Number(n) || 0));
    if (ui.store) ui.store.set(v); else localSet(v);
  }

  function say(text) {
    if (ui && ui.status) ui.status.textContent = str(text);
  }

  function toast(key) {
    var node = ui.kickNote;
    if (!node) return;
    var k = (ui.T.eggs || {}).kicks || {};
    node.textContent = tpl(str(k.unlocked), {
      title: str(k.tiers && k.tiers[key]),
      at: str(k.at && k.at[key])
    });
  }

  function refreshKicks() {
    var n = kicks();
    var k = (ui.T.eggs || {}).kicks || {};
    if (ui.kickSum) ui.kickSum.textContent = '×' + n.toLocaleString('en-US') + ' · ' + str(k.device);
    ui.tierNodes.forEach(function (node) {
      var key = node.getAttribute('data-tier');
      var need = 0;
      TIERS.forEach(function (t) { if (t.key === key) need = t.n; });
      var on = n >= need;
      node.classList.toggle('on', on);
      var st = node.querySelector('.kick-tier-state');
      if (st) st.textContent = on ? '✓' : str(k.locked);
    });
  }

  /* 每次点「让 A 社下桌」后调用：跨过新档位且这档还没提示过才提示 */
  function onKick(count) {
    if (!started) return;
    var n = Math.max(0, Math.floor(Number(count) || 0));
    var got = crossed(ui.last, n);
    ui.last = n;
    var seen = readSeen();
    var fresh = got.filter(function (key) { return seen.indexOf(key) < 0; });
    if (got.length) {
      got.forEach(function (key) { if (seen.indexOf(key) < 0) seen.push(key); });
      writeSeen(seen);
    }
    if (fresh.length) toast(fresh[fresh.length - 1]);
    refreshKicks();
  }

  function resetKicks() {
    setKicks(0);
    ui.last = 0;
    writeSeen([]);
    if (ui.kickNote) ui.kickNote.textContent = '';
    refreshKicks();
    var k = (ui.T.eggs || {}).kicks || {};
    say(str(k.resetDone));
  }

  function buildAnthropic() {
    var doc = root.document;
    var T = ui.T;
    var E = T.eggs || {};
    var B = T.blocked || {};
    var A = E.anthropic || {};
    var d = el(doc, 'dialog', 'egg-dialog egg-anthropic');
    d.id = 'eggAnthropic';
    var inner = el(doc, 'div', 'blocked-inner');
    inner.appendChild(el(doc, 'p', 'egg-sim', str(A.tag)));
    inner.appendChild(el(doc, 'p', 'blocked-code', str(B.code)));
    inner.appendChild(el(doc, 'p', 'blocked-title', str(B.title)));
    inner.appendChild(el(doc, 'p', 'blocked-p', str(B.p1)));
    inner.appendChild(el(doc, 'p', 'blocked-small', str(B.p2).replace(/<br\s*\/?>/gi, '\n')));
    inner.appendChild(el(doc, 'p', 'egg-sim-note', str(A.note)));
    var back = el(doc, 'button', 'egg-btn egg-back', str(A.back));
    back.type = 'button';
    back.setAttribute('data-egg-close', '1');
    inner.appendChild(back);
    d.appendChild(inner);
    doc.body.appendChild(d);
    return d;
  }

  function buildCaptcha() {
    var doc = root.document;
    var E = (ui.T.eggs) || {};
    var C = E.captcha || {};
    var d = el(doc, 'dialog', 'egg-dialog egg-captcha');
    d.id = 'eggCaptcha';
    var form = doc.createElement('form');
    form.method = 'dialog';
    var close = el(doc, 'button', 'lightbox-close', str(C.close));
    close.type = 'submit';
    form.appendChild(close);
    d.appendChild(form);
    var body = el(doc, 'div', 'captcha-body');
    body.appendChild(el(doc, 'p', 'egg-code', str(C.tag)));
    body.appendChild(el(doc, 'p', 'captcha-q', str(C.question)));
    body.appendChild(el(doc, 'p', 'captcha-hint', str(C.hint)));
    var grid = el(doc, 'div', 'captcha-grid');
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', str(C.question));
    (Array.isArray(C.tiles) ? C.tiles : []).forEach(function (text, i) {
      var b = el(doc, 'button', 'captcha-tile', str(text));
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('data-captcha-tile', String(i));
      grid.appendChild(b);
    });
    body.appendChild(grid);
    var acts = el(doc, 'div', 'captcha-actions');
    acts.appendChild(button(doc, 'submit', 'egg-btn primary', str(C.submit)));
    acts.appendChild(button(doc, 'skip', 'egg-btn', str(C.skip)));
    body.appendChild(acts);
    var out = el(doc, 'p', 'captcha-result');
    out.setAttribute('role', 'status');
    out.setAttribute('aria-live', 'polite');
    body.appendChild(out);
    body.appendChild(el(doc, 'p', 'egg-note', str(C.note)));
    d.appendChild(body);
    doc.body.appendChild(d);
    ui.captchaOut = out;
    return d;
  }

  function captchaSubmit() {
    var C = ((ui.T.eggs) || {}).captcha || {};
    var tiles = Array.prototype.slice.call(ui.captcha.querySelectorAll('[data-captcha-tile]'));
    var picked = tiles.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).length;
    ui.captchaOut.textContent = picked
      ? tpl(str(C.result), { n: tiles.length, k: picked })
      : str(C.resultNone);
  }

  function render() {
    var doc = root.document;
    var T = ui.T;
    var E = T.eggs || {};
    var host = ui.host;
    var today = utcDateStr(new Date());
    var reasons = Array.isArray(E.reasons) ? E.reasons : [];
    host.textContent = '';

    var head = el(doc, 'div', 'eggs-head');
    head.appendChild(el(doc, 'span', 'eggs-title', str(E.title)));
    head.appendChild(el(doc, 'span', 'bench-tag', str(E.tag)));
    host.appendChild(head);

    var rp = el(doc, 'p', 'egg-line');
    rp.appendChild(el(doc, 'b', 'egg-k', str(E.reason && E.reason.label)));
    rp.appendChild(el(doc, 'span', 'egg-v', str(reasons[reasonIndex(today, reasons.length)])));
    rp.appendChild(el(doc, 'span', 'egg-meta', 'UTC ' + today));
    host.appendChild(rp);
    host.appendChild(el(doc, 'p', 'egg-note', str(E.reason && E.reason.note)));

    var dp = el(doc, 'p', 'egg-line');
    dp.appendChild(el(doc, 'b', 'egg-k', str(E.days && E.days.label)));
    dp.appendChild(el(doc, 'span', 'egg-v', daysLabel(dayNumber(today), E.days)));
    host.appendChild(dp);
    host.appendChild(el(doc, 'p', 'egg-note', str(E.days && E.days.note)));

    var acts = el(doc, 'div', 'eggs-actions');
    acts.appendChild(button(doc, 'anthropic', 'egg-btn', str(E.anthropic && E.anthropic.btn)));
    acts.appendChild(button(doc, 'captcha', 'egg-btn', str(E.captcha && E.captcha.btn)));
    host.appendChild(acts);

    var k = E.kicks || {};
    var box = el(doc, 'div', 'eggs-kicks');
    var kp = el(doc, 'p', 'egg-line');
    kp.appendChild(el(doc, 'b', 'egg-k', str(k.label)));
    ui.kickSum = el(doc, 'span', 'egg-v');
    kp.appendChild(ui.kickSum);
    box.appendChild(kp);
    box.appendChild(el(doc, 'p', 'egg-note', str(k.note)));
    var ul = el(doc, 'ul', 'kick-tiers');
    TIERS.forEach(function (t) {
      var li = el(doc, 'li', 'kick-tier');
      li.setAttribute('data-tier', t.key);
      li.appendChild(el(doc, 'span', 'kick-tier-name', str(k.tiers && k.tiers[t.key])));
      li.appendChild(el(doc, 'span', 'kick-tier-at', str(k.at && k.at[t.key])));
      li.appendChild(el(doc, 'span', 'kick-tier-state', str(k.locked)));
      ui.tierNodes.push(li);
      ul.appendChild(li);
    });
    box.appendChild(ul);
    box.appendChild(button(doc, 'reset', 'egg-btn', str(k.reset)));
    ui.status = el(doc, 'p', 'egg-status');
    ui.status.setAttribute('role', 'status');
    ui.status.setAttribute('aria-live', 'polite');
    box.appendChild(ui.status);
    host.appendChild(box);
    refreshKicks();
  }

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var host = doc && doc.getElementById('eggs');
    var T = ctx.T || {};
    var E = T.eggs || {};
    if (!host || root.MITNC_BLOCKED || started || typeof E.title !== 'string') return;
    started = true;
    ui = {
      T: T, host: host, store: ctx.kicks || null,
      kickNote: doc.getElementById('kickAch'),
      tierNodes: [], status: null, kickSum: null, captcha: null, captchaOut: null,
      last: 0
    };
    ui.last = kicks();
    render();
    ui.anthropic = buildAnthropic();
    ui.captcha = buildCaptcha();

    host.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-egg-act]') : null;
      if (!b || !host.contains(b)) return;
      var name = b.getAttribute('data-egg-act');
      if (name === 'anthropic') openModal(ui.anthropic, b);
      else if (name === 'captcha') {
        ui.captchaOut.textContent = '';
        Array.prototype.forEach.call(ui.captcha.querySelectorAll('[data-captcha-tile]'), function (x) {
          x.setAttribute('aria-pressed', 'false');
        });
        openModal(ui.captcha, b);
      } else if (name === 'reset') resetKicks();
    });

    [ui.anthropic, ui.captcha].forEach(function (d) {
      watch(d);
      d.addEventListener('click', function (e) {
        if (e.target === d) { try { d.close(); } catch (err) { /* 已经关了 */ } return; }
        var b = e.target && e.target.closest ? e.target.closest('[data-egg-close], [data-captcha-tile], [data-egg-act]') : null;
        if (!b || !d.contains(b)) return;
        if (b.hasAttribute('data-egg-close')) { try { d.close(); } catch (err2) { /* 已经关了 */ } return; }
        if (b.hasAttribute('data-captcha-tile')) {
          b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
          return;
        }
        var name = b.getAttribute('data-egg-act');
        if (name === 'submit') captchaSubmit();
        else if (name === 'skip') { try { d.close(); } catch (err3) { /* 已经关了 */ } }
      });
    });
  }

  var api = {
    TIERS: TIERS,
    ANCHOR: ANCHOR,
    tierIndex: tierIndex,
    crossed: crossed,
    parseSeen: parseSeen,
    serializeSeen: serializeSeen,
    utcDateStr: utcDateStr,
    reasonIndex: reasonIndex,
    dayNumber: dayNumber,
    daysLabel: daysLabel,
    slugOf: slugOf,
    findBySlug: findBySlug,
    parseMemeParam: parseMemeParam,
    plainFromHtml: plainFromHtml,
    isTypingTarget: isTypingTarget,
    eggLetter: eggLetter,
    hasOpenDialog: hasOpenDialog,
    closeOthers: closeOthers,
    openModal: openModal,
    watch: watch,
    onKick: onKick,
    init: init
  };

  root.MITNC_EGGS = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
