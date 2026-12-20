(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SNAP = { repos: [], fetched: 0, total: 0, generatedAt: '', evidence: null };
  /* 名单的证据字段、筛选和依据展示；没加载出来时名单退回只有链接和旧徽章的卡片 */
  var E = window.MITNC_EVIDENCE || null;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    return /^https?:\/\//i.test(String(u == null ? '' : u)) ? u : '#';
  }
  /* 图片可以是站内相对路径，只挡带协议的外链 */
  function imgUrl(u) {
    var s = String(u == null ? '' : u);
    return /^[a-z][a-z0-9+.-]*:|^\/\//i.test(s) ? '#' : s;
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }

  /* ---------- 语言：按浏览器语言选，手动切换会记住 ---------- */
  var I18N = window.MITNC_I18N || {};
  function pickLang() {
    var q = /[?&]lang=(zh|en)(?:&|$)/.exec(location.search);
    if (q) return q[1];
    var saved = null;
    try { saved = localStorage.getItem('mitnc-lang'); } catch (e) { /* 沙箱里没有 localStorage */ }
    if (saved && I18N[saved]) return saved;
    var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < langs.length; i++) {
      var l = String(langs[i]).toLowerCase();
      if (l.indexOf('zh') === 0) return 'zh';
      if (l.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }
  var LANG = pickLang();
  /* i18n.js 没加载出来时的兜底：文字留空，页面照常渲染 */
  function blank() {
    return new Proxy(function () { return []; }, {
      get: function (t, k) {
        if (k === Symbol.toPrimitive) return function () { return ''; };
        if (k === 'length') return 0;
        if (k === Symbol.iterator) return function () { return [][Symbol.iterator](); };
        return blank();
      }
    });
  }
  var T = I18N[LANG] || I18N.zh || new Proxy({}, { get: function () { return blank(); } });
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, T); }
  function tpl(str, vars) {
    return String(str == null ? '' : str).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }
  function loc(v) { return v && typeof v === 'object' ? (v[LANG] || v.zh) : v; }

  function applyStatic() {
    $$('[data-i18n]').forEach(function (el) { var v = get(el.getAttribute('data-i18n')); if (typeof v === 'string') el.textContent = v; });
    $$('[data-i18n-html]').forEach(function (el) { var v = get(el.getAttribute('data-i18n-html')); if (typeof v === 'string') el.innerHTML = v; });
    $$('[data-i18n-ph]').forEach(function (el) { var v = get(el.getAttribute('data-i18n-ph')); if (typeof v === 'string') el.setAttribute('placeholder', v); });
    $$('[data-i18n-label]').forEach(function (el) { var v = get(el.getAttribute('data-i18n-label')); if (typeof v === 'string') el.setAttribute('aria-label', v); });
    var desc = $('meta[name="description"]');
    if (desc && typeof T.meta.desc === 'string') desc.setAttribute('content', T.meta.desc);
  }
  applyStatic();
  document.documentElement.lang = String(T.lang) || 'zh-CN';
  document.title = String(T.meta.title) || 'MITNC 名单';

  /* ---------- 门口牌子：A 社爬虫 ---------- */
  if (window.MITNC_BLOCKED) {
    $('#blocked').hidden = false;
    document.body.style.overflow = 'hidden';
    $$('.topbar, main, .foot').forEach(function (el) { el.inert = true; });
    document.title = String(T.blocked.code) || '403 · NO CLAUDE';
    return;
  }

  /* ---------- 数据 ---------- */
  var state = {
    repos: [],
    total: null,
    live: false,
    hasSnap: false,
    evidence: null,
    q: '',
    lang: 'ALL',
    sort: 'stars',
    shown: 60,
    license: 'ALL',
    evStatus: 'ALL',
    justFound: false,
    prevSort: null,
    spot: null,
    index: null
  };

  function merge(items) {
    var now = new Date().toISOString();
    if (E && state.index) {
      items.forEach(function (item) { E.mergeLive(state.repos, state.index, item, now); });
      return;
    }
    /* 证据模块没加载出来时的兜底合并：按名称去重，保留旧 v，不写首次发现时间 */
    var index = {};
    state.repos.forEach(function (r, i) { index[r.n] = i; });
    items.forEach(function (item) {
      var r = {
        n: item.full_name, u: item.html_url, d: item.description, s: item.stargazers_count, f: item.forks_count,
        l: item.language, p: item.pushed_at, a: item.owner.avatar_url, v: null
      };
      if (index[r.n] === undefined) {
        state.repos.push(r);
        index[r.n] = state.repos.length - 1;
      } else {
        r.v = state.repos[index[r.n]].v;
        state.repos[index[r.n]] = r;
      }
    });
  }

  function langOf(r) { return r.l || T.list.unlang; }

  function timeLabel(iso) {
    var t = new Date(iso).getTime();
    if (!t) return '';
    var diff = (Date.now() - t) / 1000;
    if (diff < 90) return T.list.ago.now;
    if (diff < 3600) return tpl(T.list.ago.min, { n: Math.round(diff / 60) });
    if (diff < 86400) return tpl(T.list.ago.hour, { n: Math.round(diff / 3600) });
    return tpl(T.list.ago.day, { n: Math.round(diff / 86400) });
  }

  function clock(d) {
    return d.toLocaleTimeString(LANG === 'zh' ? 'zh-CN' : 'en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  function stamp(d) {
    return d.toLocaleString(LANG === 'zh' ? 'zh-CN' : 'en-GB', { hour12: false });
  }

  /* ---------- 计数器 ---------- */
  var counterEl = $('#counter');

  function drawCounter(value) {
    if (value == null) {
      counterEl.dataset.value = '';
      counterEl.textContent = '–';
      counterEl.setAttribute('aria-label', T.live.noData);
      return;
    }
    var str = fmt(value);
    if (counterEl.dataset.value === str) return;
    counterEl.dataset.value = str;
    var digits = (str.match(/\d/g) || []).length;
    counterEl.style.setProperty('--w', (0.72 * digits + 0.3 * (str.length - digits)).toFixed(2));
    counterEl.textContent = '';
    str.split('').forEach(function (ch) {
      if (!/\d/.test(ch)) {
        var sep = document.createElement('span');
        sep.className = 'od-sep';
        sep.textContent = ch;
        counterEl.appendChild(sep);
        return;
      }
      var od = document.createElement('span');
      od.className = 'od';
      var col = document.createElement('span');
      col.className = 'od-col';
      for (var d = 0; d < 10; d++) {
        var b = document.createElement('b');
        b.textContent = d;
        col.appendChild(b);
      }
      od.appendChild(col);
      counterEl.appendChild(od);
      var to = Number(ch);
      var end = 'translateY(' + (-to * 10) + '%)';
      col.style.transform = end;
      if (!reduceMotion && col.animate) {
        col.animate([{ transform: 'translateY(0%)' }, { transform: end }], {
          duration: 900 + counterEl.querySelectorAll('.od').length * 90,
          easing: 'cubic-bezier(.2, .8, .2, 1)'
        });
      }
    });
    counterEl.setAttribute('aria-label', tpl(T.live.counterAria, { n: fmt(value) }));
  }

  /* ---------- 统计与滚动条幅 ---------- */
  function drawStats() {
    var langs = {};
    var stars = 0;
    state.repos.forEach(function (r) {
      stars += r.s || 0;
      langs[langOf(r)] = (langs[langOf(r)] || 0) + 1;
    });
    var ev = state.evidence;
    var dash = '–';
    var shown = state.repos.length;
    $('#statFetched').innerHTML = state.hasSnap
      ? fmt(SNAP.repos.length) + '<small>' + esc(tpl(T.stats.fetchedUnit, { n: fmt(shown) })) + '</small>'
      : (shown ? dash + '<small>' + esc(tpl(T.stats.fetchedUnit, { n: fmt(shown) })) + '</small>' : dash);
    $('#statStars').textContent = shown ? fmt(stars) : dash;
    $('#statLangs').innerHTML = shown
      ? fmt(Object.keys(langs).filter(function (l) { return l !== T.list.unlang; }).length) + '<small>' + esc(T.stats.langsUnit) + '</small>'
      : dash;
    $('#statVerified').innerHTML = ev
      ? fmt(ev.keywordMatches) + '<small>' + esc(tpl(T.stats.hitsUnit, { n: fmt(ev.checked) })) + '</small>'
      : esc(T.stats.hitsMissing);
    $('#noteFetched').textContent = shown ? fmt(shown) : dash;
    return langs;
  }

  function drawTicker() {
    var top = state.repos.slice().sort(function (a, b) { return b.s - a.s; }).slice(0, 70);
    var html = top.map(function (r) {
      return '<span>' + esc(r.n) + '</span><i>///</i>';
    }).join('');
    $('#ticker').innerHTML = html + html;
  }

  /* ---------- 名单 ---------- */
  var wall = $('#wall');

  /* 旧快照的 v 字段：1 发现排除关键词待分型，0 检查未确认，缺值未检查 */
  function evidenceKey(v) { return v === 1 ? 'keyword' : (v === 0 ? 'unconfirmed' : 'unchecked'); }

  function badge(r) {
    var k = evidenceKey(r.v);
    return '<span class="c-badge ' + (k === 'keyword' ? 'kw' : 'no') + '">' + esc(T.list.badge[k]) + '</span>';
  }

  /* 证据模块没加载出来时的兜底卡片：整卡是链接，只有旧徽章 */
  function plainCard(r, rank) {
    return '<a class="card" href="' + esc(safeUrl(r.u)) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="c-top"><span class="c-rank">#' + rank + '</span><span>' + esc(tpl(T.list.pushed, { t: timeLabel(r.p) })) + '</span></span>' +
      '<span class="c-name">' + esc(r.n) + '</span>' +
      '<span class="c-desc">' + esc(r.d || T.list.noDesc) + '</span>' +
      '<span class="c-meta"><span class="star">★ ' + fmt(r.s) + '</span><span>' + esc(langOf(r)) + '</span>' + badge(r) + '</span>' +
      (r.v === 1 ? '<span class="stamp" aria-hidden="true">NO CLAUDE</span>' : '') +
    '</a>';
  }

  function evCtx() {
    return { T: T, state: state, lang: LANG, langOf: langOf, timeLabel: timeLabel, copyText: copyText, draw: drawList };
  }

  function filtered() {
    if (E) return E.filterAndSort(state.repos, state, evCtx());
    var q = state.q.trim().toLowerCase();
    var list = state.repos.filter(function (r) {
      if (state.lang !== 'ALL' && langOf(r) !== state.lang) return false;
      if (q && (r.n + ' ' + (r.d || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    if (state.sort === 'stars') list.sort(function (a, b) { return b.s - a.s; });
    else if (state.sort === 'fewest') list.sort(function (a, b) { return a.s - b.s; });
    else list.sort(function (a, b) { return new Date(b.p || 0) - new Date(a.p || 0); });
    return list;
  }

  function matchesQuery(r) {
    var q = state.q.trim().toLowerCase();
    return !q || (r.n + ' ' + (r.d || '')).toLowerCase().indexOf(q) !== -1;
  }

  function langCounts() {
    if (E) return E.facets(state.repos, state, evCtx()).langs;
    var langs = {};
    var all = 0;
    state.repos.forEach(function (r) {
      if (!matchesQuery(r)) return;
      all++;
      langs[langOf(r)] = (langs[langOf(r)] || 0) + 1;
    });
    langs.ALL = all;
    return langs;
  }

  function drawWall(append) {
    var list = filtered();
    var rank = {};
    state.repos.slice().sort(function (a, b) { return b.s - a.s; }).forEach(function (r, i) { rank[r.n] = i + 1; });
    var ctx = evCtx();
    var html = list.slice(0, state.shown).map(function (r) {
      if (!E) return plainCard(r, rank[r.n]);
      ctx.rank = rank[r.n];
      return E.cardHtml(r, ctx);
    }).join('');
    if (!list.length) html = '<p class="empty">' + esc(T.list.empty) + '</p>';
    wall.innerHTML = html;
    $('#count').textContent = tpl(T.list.count, { a: fmt(Math.min(state.shown, list.length)), b: fmt(list.length) });
    $('#more').hidden = state.shown >= list.length;
    $('#more').textContent = tpl(T.list.more, { n: Math.min(60, list.length - state.shown) });
  }

  function drawLangs(langs) {
    /* ALL 只是「全部」按钮的计数，不是语言：不能混进语言列表（基线里会多出一个 ALL 按钮） */
    var top = Object.keys(langs).filter(function (l) { return l !== 'ALL'; }).sort(function (a, b) { return langs[b] - langs[a]; }).slice(0, 12);
    if (state.lang !== 'ALL' && top.indexOf(state.lang) === -1) top.push(state.lang);
    var html = '<button type="button" data-lang="ALL" aria-pressed="' + (state.lang === 'ALL') + '">' + esc(T.list.all) + '<b>' + fmt(langs.ALL) + '</b></button>';
    html += top.map(function (l) {
      return '<button type="button" data-lang="' + esc(l) + '" aria-pressed="' + (state.lang === l) + '">' + esc(l) + '<b>' + fmt(langs[l]) + '</b></button>';
    }).join('');
    $('#langs').innerHTML = html;
  }

  /* 名单相关的都从这一个入口重画：语言按钮、卡片、证据筛选和随机拜访 */
  function drawList() {
    drawLangs(langCounts());
    drawWall();
    if (E) E.refresh(evCtx());
  }

  /* ---------- 起因 ---------- */
  var ANN = 'https://www.anthropic.com/news/expanding-safeguards-ai-research';
  var timeline = T.timeline;

  function drawTimeline() {
    $('#timeline').innerHTML = timeline.map(function (t) {
      var live = t.live ? ' <a href="#counter">' + esc(T.live.viewNow) + '</a>' : '';
      var side = t.side || t.live
        ? '<span class="tl-side">' + esc(t.side || '') + live + '</span>'
        : '<span class="tl-side" aria-hidden="true"></span>';
      return '<li class="' + (t.key ? 'key' : '') + '">' +
        '<span class="tl-date">' + esc(t.d) + '</span>' +
        '<span class="tl-fact">' + t.fact + '<a href="' + esc(t.src) + '" target="_blank" rel="noopener">' + esc(t.srcName) + ' ↗</a></span>' +
        side +
      '</li>';
    }).join('');
  }

  /* ---------- 预训练请求测试台 ---------- */
  var bench = T.why.bench;
  var presets = bench.presets;
  var BLOCKED = /预训练|pretrain|分词|tokeniz|架构|architect|优化器|optimiz|学习率|learning rate|\blr\b|扩展|scaling|训练|transformer|模型|model|参数|param|注意力|attention|多少层|层数|layer|权重|weight|epoch|batch size|fine-?tun/i;
  var dumb = bench.dumb;
  var benchOut = $('#benchOut');

  function typeLine(el, text, done) {
    if (reduceMotion) { el.textContent = text; done(); return; }
    var i = 0;
    var caret = document.createElement('span');
    caret.className = 'caret';
    el.appendChild(caret);
    var timer = setInterval(function () {
      i += 2;
      el.textContent = text.slice(0, i);
      el.appendChild(caret);
      if (i >= text.length) {
        clearInterval(timer);
        el.textContent = text;
        done();
      }
    }, 18);
  }

  function benchRun(q) {
    benchOut.innerHTML = '';
    var lines = [];
    if (!q.trim()) {
      lines = [{ who: '', text: bench.empty, cls: 'sys' }];
    } else {
      var hit = BLOCKED.test(q);
      lines.push({ who: '', text: '> ' + q, cls: 'me' });
      lines.push({
        who: bench.newWho,
        text: hit ? bench.newBlocked : bench.newAllowed
      });
      lines.push({ who: '', text: bench.sys, cls: 'sys' });
      lines.push({ who: bench.oldWho, text: dumb[Math.floor(Math.random() * dumb.length)] });
    }
    var i = 0;
    function next() {
      if (i >= lines.length) return;
      var l = lines[i++];
      var p = document.createElement('p');
      if (l.cls) p.className = l.cls;
      if (l.who) {
        var who = document.createElement('span');
        who.className = 'who';
        who.textContent = l.who + (LANG === 'zh' ? '：' : ': ');
        p.appendChild(who);
      }
      var body = document.createElement('span');
      p.appendChild(body);
      benchOut.appendChild(p);
      typeLine(body, l.text, function () { setTimeout(next, reduceMotion ? 0 : 260); });
    }
    next();
  }

  /* ---------- A 社腔 ---------- */
  var tone = T.tone.rows;

  function drawTone() {
    var html = tone.map(function (t) {
      return '<div class="tone-row"><dt class="en">“' + esc(t[0]) + '”</dt><dd class="zh"><b>' + esc(T.tone.plain) + '</b>' + esc(t[1]) + '</dd></div>';
    }).join('');
    var link = '<a href="' + ANN + '" target="_blank" rel="noopener noreferrer">' + esc(T.tone.link) + '</a>';
    html += '<p class="note">' + tpl(T.tone.note, { link: link }) + '</p>';
    $('#toneTable').innerHTML = html;
  }

  var slots = T.tone.slots;

  function pick(name) { return slots[name][Math.floor(Math.random() * slots[name].length)]; }

  function generate() {
    var formal = {};
    var plain = {};
    ['model', 'thing', 'value', 'risk', 'work', 'internal'].forEach(function (k) {
      var pair = pick(k);
      formal[k] = pair[0];
      plain[k] = pair[1];
    });
    var rows = T.tone.tpl.map(function (row) { return [tpl(row[0], formal), tpl(row[1], plain)]; });
    $('#genOut').innerHTML = rows.map(function (row) {
      return '<p>' + esc(row[0]) + '</p><p class="zh">' + esc(row[1]) + '</p>';
    }).join('');
  }

  /* ---------- 梗图 ---------- */
  function memeSlug(m) { return m && typeof m.id === 'string' ? m.id : ''; }

  function findMeme(slug) {
    var list = window.MITNC_MEMES || [];
    var EG = window.MITNC_EGGS;
    if (EG && typeof EG.findBySlug === 'function') return EG.findBySlug(list, slug);
    for (var i = 0; i < list.length; i++) {
      if (memeSlug(list[i]) === slug) return { meme: list[i], index: i };
    }
    return null;
  }

  /* 自制卡片的正文是带标签的模板，导出前换成纯文本 */
  function plainBody(html) {
    var EG = window.MITNC_EGGS;
    if (EG && typeof EG.plainFromHtml === 'function') return EG.plainFromHtml(html);
    return String(html == null ? '' : html).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').trim();
  }

  function drawMemes() {
    var list = window.MITNC_MEMES || [];
    $('#memeWall').innerHTML = list.map(function (m, i) {
      var cap = loc(m.cap);
      var id = memeSlug(m);
      var tag = '<span class="meme-tag' + (m.made ? ' made' : '') + '">' + esc(m.made ? T.memes.tags.made : (T.memes.tags[m.tag] || m.tag || T.memes.tags.netizen)) + '</span>';
      var body = m.img
        ? '<img src="' + esc(imgUrl(m.img)) + '" alt="' + esc(loc(m.alt) || cap) + '"' + (m.w ? ' width="' + m.w + '" height="' + m.h + '"' : '') + ' loading="lazy" tabindex="0" role="button" data-id="' + esc(id) + '" data-i="' + i + '">'
        : '<div class="meme-body" id="meme-' + esc(id) + '" tabindex="-1">' + loc(m.body) + '</div>';
      var src = m.src ? '<a class="meme-src" href="' + esc(safeUrl(m.src)) + '" target="_blank" rel="noopener noreferrer">' + esc(T.memes.srcPrefix) + esc((LANG === 'en' && m.srcNameEn) || m.srcName || m.src) + ' ↗</a>' : '';
      /* 第三方图片只给带出处的页面链接；本站自制卡片才给再创作导出 */
      var acts = '<span class="meme-acts"><button type="button" class="meme-act" data-meme-act="link" data-id="' + esc(id) + '">' + esc(T.memes.copyLink) + '</button>' +
        (m.made ? '<button type="button" class="meme-act" data-meme-act="export" data-id="' + esc(id) + '">' + esc(T.memes.saveCard) + '</button>' : '') + '</span>';
      return '<figure class="meme" id="meme-card-' + esc(id) + '" data-id="' + esc(id) + '">' + body + '<figcaption>' + tag + esc(cap) + src + acts + '</figcaption></figure>';
    }).join('');
  }

  var lightbox = $('#lightbox');
  var memeNote = $('#memeNote');

  function memeStatus(text) { if (memeNote) memeNote.textContent = text || ''; }

  /* 打开灯箱时把 slug 写进地址栏，关闭时拿掉：旧链接永远指向同一张卡 */
  function setMemeParam(slug) {
    var SH = window.MITNC_SHARE;
    if (!SH || typeof SH.writeState !== 'function' || !window.history || !history.replaceState) return;
    var search = SH.writeState(location.search, { meme: slug || null });
    try { history.replaceState(null, '', location.pathname + search + (location.hash || '')); } catch (e) { /* 本地文件或沙箱里改不了地址栏，不影响灯箱 */ }
  }

  function openLightbox(slug, trigger) {
    var hit = findMeme(slug);
    var m = hit && hit.meme;
    if (!m || !m.img) return false;
    $('#lightboxImg').src = imgUrl(m.img);
    $('#lightboxImg').alt = loc(m.alt) || loc(m.cap);
    $('#lightboxCap').innerHTML = esc(loc(m.cap)) + (m.src ? ' <a href="' + esc(safeUrl(m.src)) + '" target="_blank" rel="noopener noreferrer">' + esc(T.memes.srcLink) + ' ↗</a>' : '') +
      '<br><button type="button" class="meme-act" data-meme-act="link" data-id="' + esc(memeSlug(m)) + '">' + esc(T.memes.copyLink) + '</button>';
    setMemeParam(memeSlug(m));
    var EG = window.MITNC_EGGS;
    if (EG && typeof EG.openModal === 'function') EG.openModal(lightbox, trigger || null);
    else if (typeof lightbox.showModal === 'function') lightbox.showModal();
    return true;
  }

  lightbox.addEventListener('close', function () { setMemeParam(null); });

  function copyMemeLink(slug, trigger) {
    var SH = window.MITNC_SHARE;
    if (!SH || typeof SH.exportText !== 'function' || typeof SH.memeLink !== 'function' || typeof SH.currentSite !== 'function') {
      memeStatus(T.memes.linkUnavailable);
      return;
    }
    var link = SH.memeLink(SH.currentSite(), { lang: LANG, meme: slug });
    if (!link) { memeStatus(T.memes.linkUnavailable); return; }
    SH.exportText(link, {
      T: T, tpl: tpl, trigger: trigger || null, statusEl: memeNote,
      ok: T.memes.linkCopied, title: T.memes.copyLink
    });
  }

  /* 只有本站自制卡片才直接给再创作导出：交给 share.js 同一套海报排版 */
  function exportMemeCard(slug, trigger) {
    var hit = findMeme(slug);
    var m = hit && hit.meme;
    var SH = window.MITNC_SHARE;
    if (!m || !m.made || !SH || typeof SH.exportPoster !== 'function') return;
    var body = plainBody(loc(m.body));
    var cap = loc(m.cap);
    var blocks = [
      { kind: 'file', role: 'mono', weight: 700, size: 30, lh: 1.35, gap: 0, text: tpl(T.memes.cardLabel, { slug: slug }) },
      { kind: 'line', role: 'sans', weight: 400, size: 28, lh: 1.45, gap: 10, text: cap }
    ];
    body.split('\n').forEach(function (line) {
      blocks.push({ kind: 'line', role: 'mono', weight: 400, size: 32, lh: 1.5, gap: 14, text: line });
    });
    blocks.push({ kind: 'last', role: 'display', weight: 900, size: 52, lh: 1.22, gap: 26, text: T.memes.cardLast, rule: true });
    var site = typeof SH.currentSite === 'function' ? SH.currentSite() : '';
    var model = {
      lang: LANG, brand: 'MITNC', tag: T.share.posterTag, decision: 'deny',
      stamp: T.memes.cardStamp,
      source: m.src ? tpl(T.memes.cardSource, { name: (LANG === 'en' && m.srcNameEn) || m.srcName || m.src }) : '',
      site: site || '', foot: T.memes.cardFoot,
      bars: null, title: T.memes.cardTitle, last: T.memes.cardLast, blocks: blocks
    };
    SH.exportPoster(model, {
      T: T, tpl: tpl, trigger: trigger || null, statusEl: memeNote,
      name: 'mitnc-card-' + slug + '-' + LANG + '.png',
      title: T.memes.cardTitle,
      imageAlt: tpl(T.memes.cardAlt, { slug: slug }),
      /* 文字导出也要带戏仿标识：系统分享和「排不下时只给文案」的兜底用的是同一段 */
      text: [T.share.posterTag, cap, body, T.memes.cardLast, site || T.share.text.noLink].join('\n')
    });
  }

  /* 永久链接：?meme=<slug> 定位到原卡，图片卡顺便打开灯箱，文字卡把焦点放到卡上 */
  function applyMemeParam() {
    var EG = window.MITNC_EGGS;
    var slug = EG && typeof EG.parseMemeParam === 'function' ? EG.parseMemeParam(location.search) : '';
    if (!slug) return;
    var hit = findMeme(slug);
    var card = hit ? document.getElementById('meme-card-' + slug) : null;
    if (!hit || !card) { memeStatus(T.memes.notFound); return; }
    card.classList.add('is-target');
    if (card.scrollIntoView) card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    if (hit.meme.img) {
      openLightbox(slug, card.querySelector('img'));
      return;
    }
    var node = card.querySelector('.meme-body');
    if (node) { try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); } }
  }

  /* ---------- 复制 ---------- */
  function copyText(text) {
    function legacy() {
      return new Promise(function (resolve, reject) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error('copy failed'));
      });
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(legacy);
    return legacy();
  }

  /* ---------- 滚动出现 ---------- */
  var ioSeen = false;
  var io = 'IntersectionObserver' in window && !reduceMotion
    ? new IntersectionObserver(function (entries) {
        ioSeen = true;
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
    : null;

  function reveal(root) {
    if (!io) return;
    $$('.section-head, .timeline li, .bench, .tone-row, .gen, .step, .meme', root).forEach(function (el) {
      el.classList.add('rv');
      io.observe(el);
    });
    setTimeout(function () {
      if (!ioSeen) $$('.rv').forEach(function (el) { el.classList.add('in'); });
    }, 3000);
  }

  /* ---------- 启动 ---------- */
  function drawAll() {
    drawCounter(state.total);
    drawStats();
    drawList();
  }

  var live = $('#live');
  var snapAt = new Date();

  /* 抽查口径只认快照自带的 evidence：实时合并进来的仓库不参与，分母不会被新总数冲掉 */
  function readEvidence(snap) {
    var e = snap && snap.evidence;
    var keys = ['sampleSize', 'checked', 'keywordMatches', 'ownerCount', 'unconfirmed', 'unchecked'];
    var ok = !!e && typeof e === 'object' && keys.every(function (k) { return Number.isInteger(e[k]) && e[k] >= 0; });
    return ok ? e : null;
  }

  function utcLabel(iso) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(iso || ''));
    return m ? m[1] + ' ' + m[2] + ' UTC' : '';
  }

  function drawEvidence() {
    var el = $('#sampleDenom');
    if (!el) return;
    var ev = state.evidence;
    var at = utcLabel(SNAP.generatedAt);
    if (!ev) el.textContent = T.hero.sampleMissing;
    else el.textContent = at ? tpl(T.hero.sample, { n: fmt(ev.checked), t: at }) : tpl(T.hero.sampleNoTime, { n: fmt(ev.checked) });
  }

  function drawNoteStats() {
    var el = $('#noteStats');
    if (!el) return;
    var ev = state.evidence;
    el.textContent = ev
      ? tpl(T.list.noteStats, {
          t: utcLabel(SNAP.generatedAt) || T.list.unknownTime,
          sample: fmt(ev.sampleSize),
          checked: fmt(ev.checked),
          hits: fmt(ev.keywordMatches),
          owners: fmt(ev.ownerCount),
          unconfirmed: fmt(ev.unconfirmed),
          unchecked: fmt(ev.unchecked)
        })
      : T.list.noteStatsMissing;
  }

  function drawHistoryNote() {
    var el = $('#noteHistory');
    if (!el) return;
    var h = window.MITNC_HISTORY;
    var pts = h && Array.isArray(h.points) ? h.points.filter(function (p) {
      return !!p && typeof p.observedAt === 'string' && Number.isInteger(p.readmeTotal) && p.readmeTotal >= 0;
    }) : [];
    el.textContent = pts.length
      ? tpl(T.list.noteHistory, { n: fmt(pts.length), first: utcLabel(pts[0].observedAt), last: utcLabel(pts[pts.length - 1].observedAt) })
      : T.list.noteHistoryNone;
  }

  function start() {
    var snap = window.MITNC_SNAPSHOT;
    state.hasSnap = !!(snap && Array.isArray(snap.repos));
    if (state.hasSnap) SNAP = snap;
    state.repos = SNAP.repos.slice();
    state.evidence = readEvidence(SNAP);
    state.total = state.hasSnap && Number.isInteger(SNAP.total) && SNAP.total >= 1 ? SNAP.total : null;
    snapAt = new Date((state.hasSnap && (SNAP.totalAt || SNAP.generatedAt)) || Date.now());

    if (E) {
      /* 核验记录和旧抽查索引都是可缺省的数据文件：没有就按旧 v 字段显示 */
      var records = E.indexRecords(window.MITNC_VERIFICATION);
      var legacy = window.MITNC_LEGACY_CHECK && window.MITNC_LEGACY_CHECK.records;
      state.repos.forEach(function (r) {
        r.ev = E.recordFor(records, r);
        var old = legacy && legacy[String(r.n).toLowerCase()];
        if (old && typeof old.file === 'string') r.legacyFile = old.file;
      });
      state.index = E.buildIndex(state.repos);
      /* 地址栏里带回来的筛选：打开证据、切换语言、复制筛选链接之后还是同一组结果 */
      var f = E.readFilters(location.search);
      state.q = f.q;
      state.lang = f.lang;
      state.license = f.license;
      state.evStatus = f.evStatus;
      state.sort = f.sort;
      state.justFound = !!f.justFound;
      if (state.justFound) { state.prevSort = 'stars'; state.sort = 'found'; }
      /* 地址栏里的语言按大小写归一到名单里真实存在的写法；查不到就当作全部 */
      if (state.lang !== 'ALL') {
        var want = state.lang.toLowerCase();
        var hit = state.repos.map(langOf).filter(function (l, i, a) { return a.indexOf(l) === i && l.toLowerCase() === want; })[0];
        state.lang = hit || 'ALL';
      }
      $('#q').value = f.q;
      E.init(evCtx());
    } else {
      /* 没有证据模块：新增的筛选控件没有监听器，直接收起来，不留点不动的按钮 */
      $('#list').classList.add('no-evidence');
    }

    drawTimeline();
    drawTone();
    generate();
    drawMemes();
    drawTicker();
    drawAll();
    drawEvidence();
    drawNoteStats();
    drawHistoryNote();
    reveal(document);
    if (window.MITNC_SHARE) window.MITNC_SHARE.init({ T: T, tpl: tpl, reduceMotion: reduceMotion });
    if (window.MITNC_REVIEW) window.MITNC_REVIEW.init({ T: T, tpl: tpl, reduceMotion: reduceMotion });
    if (window.MITNC_PASS) window.MITNC_PASS.init({ T: T, tpl: tpl, reduceMotion: reduceMotion });
    if (window.MITNC_NOTICE) window.MITNC_NOTICE.init({ T: T, tpl: tpl, reduceMotion: reduceMotion });
    if (window.MITNC_EGGS) window.MITNC_EGGS.init({ T: T, tpl: tpl, reduceMotion: reduceMotion, kicks: kickApi });
    /* 查我的仓库：把名单交给查找模块，实时合并进来的仓库也能查到 */
    if (window.MITNC_LOOKUP) {
      window.MITNC_LOOKUP.init({ T: T, tpl: tpl, getRepos: function () { return state.repos; } });
    } else {
      /* 查找模块没加载出来：关掉表单，不留点了没反应的按钮 */
      $$('#lookupForm input, #lookupForm button').forEach(function (n) { n.disabled = true; });
    }
    if (window.MITNC_PARTICIPATE) window.MITNC_PARTICIPATE.init({ T: T, tpl: tpl, memes: window.MITNC_MEMES || [] });
    applyMemeParam();
    if (window.MITNC_TREND) {
      window.MITNC_TREND.init({ T: T, history: window.MITNC_HISTORY, repos: SNAP.repos, snapAt: utcLabel(SNAP.generatedAt), snapTotal: state.total });
    }
    /* 「NO CLAUDE 相关项目」视图：自己读快照、核验记录和发现渠道的数据文件，不依赖名单的筛选状态 */
    if (window.MITNC_NOCLUDE) {
      window.MITNC_NOCLUDE.init({ T: T, lang: LANG });
    }

    live.classList.add('snap');
    if (state.total == null) {
      $('#liveText').textContent = T.live.noData;
      $('#counterSub').textContent = T.live.noData;
    } else {
      $('#liveText').textContent = tpl(T.live.snap, { t: stamp(snapAt) });
      $('#counterSub').textContent = tpl(T.live.subSnap, { t: stamp(snapAt) });
    }

    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 10000) : null;
    var opts = { headers: { Accept: 'application/vnd.github+json' } };
    if (ctl) opts.signal = ctl.signal;
    fetch('https://api.github.com/search/repositories?q=' + encodeURIComponent('MITNC-1.0 in:readme') + '&sort=stars&order=desc&per_page=100', opts)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) throw new Error('bad payload');
        if (data.incomplete_results !== false || !Number.isInteger(data.total_count) || data.total_count < 1) throw new Error('incomplete payload');
        state.total = data.total_count;
        merge(data.items);
        state.live = true;
        live.classList.remove('snap');
        $('#liveText').textContent = tpl(T.live.live, { t: clock(new Date()) });
        $('#counterSub').textContent = tpl(T.live.subLive, { t: clock(new Date()) });
        drawTicker();
        drawAll();
        reveal(document);
      })
      .catch(function () {
        $('#counterSub').textContent = state.total == null ? T.live.noData : tpl(T.live.subFail, { t: stamp(snapAt) });
      })
      .then(function () {
        if (timer) clearTimeout(timer);
      });
  }

  var pending = 5;
  function ready() { if (--pending === 0) start(); }
  function load(src) {
    var s = document.createElement('script');
    var settled = false;
    var timer = setTimeout(settle, 10000);
    function settle() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ready();
    }
    s.src = src;
    s.onload = settle;
    s.onerror = settle;
    document.body.appendChild(s);
  }
  load('js/memes.js');
  load('js/data.js');
  load('data/history.js');
  load('data/verification.js');
  load('data/legacy-check.js');

  /* ---------- 顶栏：切换语言、点分区直接滚过去并高亮 ---------- */
  $('#langBtn').addEventListener('click', function () {
    var next = LANG === 'zh' ? 'en' : 'zh';
    try { localStorage.setItem('mitnc-lang', next); } catch (e) { /* 存不了就靠地址栏参数 */ }
    var params = new URLSearchParams(location.search);
    params.set('lang', next);
    location.search = '?' + params.toString();
  });
  $$('.nav a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var el = $(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      try { history.replaceState(null, '', location.pathname + location.search + a.getAttribute('href')); } catch (err) { /* 沙箱里不让改地址栏，不影响滚动 */ }
    });
  });
  if ('IntersectionObserver' in window) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    ['why', 'list', 'memes', 'tone', 'join'].forEach(function (id) { navIo.observe($('#' + id)); });
  }

  /* ---------- 让 A 社下桌 ---------- */
  var kicks = 0;
  try { kicks = Number(localStorage.getItem('mitnc-kicks')) || 0; } catch (e) { /* 同上 */ }
  var kickCount = $('#kickCount');
  kickCount.textContent = '×' + fmt(kicks);
  $('#kickBtn').addEventListener('click', function () {
    kicks++;
    try { localStorage.setItem('mitnc-kicks', String(kicks)); } catch (e) { /* 同上 */ }
    kickCount.textContent = '×' + fmt(kicks);
    if (window.MITNC_EGGS && typeof window.MITNC_EGGS.onKick === 'function') window.MITNC_EGGS.onKick(kicks);
    if (reduceMotion) return;
    var stamp = $('#kickStamp');
    var main = $('main');
    stamp.classList.remove('go');
    main.classList.remove('shake');
    void stamp.offsetWidth;
    stamp.classList.add('go');
    main.classList.add('shake');
  });
  /* 彩蛋模块要读写同一个计数：清零之后这里的数字也要跟着变 */
  var kickApi = {
    get: function () { return kicks; },
    set: function (n) {
      kicks = Math.max(0, Math.floor(Number(n) || 0));
      try { localStorage.setItem('mitnc-kicks', String(kicks)); } catch (e) { /* 同上 */ }
      kickCount.textContent = '×' + fmt(kicks);
    }
  };
  $('#ticker2').innerHTML = [1, 2, 3, 4, 5, 6].map(function () {
    return T.ticker2.map(function (x) { return '<span>' + esc(x) + '</span><i>///</i>'; }).join('');
  }).join('');

  /* ---------- 事件 ---------- */
  /* 筛选变了就写回地址栏：切换语言、刷新之后还是同一组结果 */
  function syncFilters() { if (E) E.syncUrl(state); }

  $('#q').addEventListener('input', function (e) { state.q = e.target.value; state.shown = 60; state.spot = null; syncFilters(); drawList(); });
  $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; state.justFound = false; state.shown = 60; state.spot = null; syncFilters(); drawList(); });
  $('#langs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-lang]');
    if (!b) return;
    state.lang = b.dataset.lang;
    state.shown = 60;
    state.spot = null;
    syncFilters();
    drawList();
  });
  $('#more').addEventListener('click', function () { state.shown += 60; drawWall(); });

  $('#benchChips').innerHTML = presets.map(function (p) {
    return '<button type="button" data-q="' + esc(p) + '">' + esc(p) + '</button>';
  }).join('');
  $('#benchChips').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-q]');
    if (!b) return;
    $('#benchInput').value = b.dataset.q;
    benchRun(b.dataset.q);
  });
  $('#benchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    benchRun($('#benchInput').value);
  });
  benchRun(presets[0]);

  $('#genBtn').addEventListener('click', generate);

  $('#memeWall').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-meme-act]') : null;
    if (b) {
      var slug = b.getAttribute('data-id');
      if (b.getAttribute('data-meme-act') === 'export') exportMemeCard(slug, b);
      else copyMemeLink(slug, b);
      return;
    }
    if (e.target.tagName === 'IMG') openLightbox(e.target.getAttribute('data-id'), e.target);
  });
  $('#memeWall').addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'IMG') {
      e.preventDefault();
      openLightbox(e.target.getAttribute('data-id'), e.target);
    }
  });
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) { lightbox.close(); return; }
    var b = e.target.closest ? e.target.closest('button[data-meme-act]') : null;
    if (b && lightbox.contains(b)) copyMemeLink(b.getAttribute('data-id'), b);
  });

  $$('.copy').forEach(function (btn) {
    var label = btn.textContent;
    var timer;
    function flash(text, done) {
      clearTimeout(timer);
      btn.textContent = text;
      btn.classList.toggle('done', done);
      timer = setTimeout(function () { btn.textContent = label; btn.classList.remove('done'); }, 1600);
    }
    btn.addEventListener('click', function () {
      var text = $('#' + btn.dataset.copy).textContent;
      copyText(text).then(function () { flash(T.join.copied, true); }, function () { flash(T.join.copyFail, false); });
    });
  });

  /* ---------- 彩蛋：敲 c-l-a-u-d-e ---------- */
  var typed = '';
  var egg = $('#egg');
  egg.addEventListener('click', function (e) {
    if (e.target === egg) egg.close();
  });
  function legacyLetter(e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) return '';
    return /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : '';
  }
  document.addEventListener('keydown', function (e) {
    var EG = window.MITNC_EGGS;
    /* 输入框、可编辑内容和打开着的弹窗都不累积；eggs.js 没加载出来时退回原来的判断 */
    var ch = EG && typeof EG.eggLetter === 'function'
      ? EG.eggLetter(e, EG.hasOpenDialog(document))
      : legacyLetter(e);
    if (!ch) return;
    typed = (typed + ch).slice(-6);
    if (typed === 'claude' && typeof egg.showModal === 'function') {
      typed = '';
      if (EG && typeof EG.openModal === 'function') {
        EG.openModal(egg, null);
      } else {
        if (lightbox.open) lightbox.close();
        if (window.MITNC_SHARE && window.MITNC_SHARE.closeDialog) window.MITNC_SHARE.closeDialog();
        egg.showModal();
      }
    }
  });

  console.log('%c' + T.console[0], 'font: 900 28px sans-serif; color: #E61919');
  console.log(T.console[1]);
})();
