(function (root) {
  'use strict';

  /* 「多种参与路径」：表态、维护项目、投稿纠错，三条路互相独立。
     图片类内容全部在浏览器 Canvas 里本地排版，不上传任何输入；
     需要提交到 GitHub 的内容只给预填的 Issue 链接，由用户自己确认后提交。
     第三方梗图只给带出处的页面链接，这里不提供再创作导出。 */

  var CATEGORIES = ['meme', 'data', 'source', 'translation'];
  var ISSUE_REPO = 'Piracola/no-claude';
  var LANGS = ['zh', 'en'];
  /* 声援徽章：不写 License，不含 MITNC-1.0 搜索词，也不冒充换证 */
  var BADGE = '[![I support research freedom](https://img.shields.io/badge/research%20freedom-I%20support-red.svg)]';

  function str(v) { return typeof v === 'string' ? v : ''; }

  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }

  function loc(v, lang) {
    if (v && typeof v === 'object') return str(v[lang]) || str(v.zh) || str(v.en);
    return str(v);
  }

  function dictOf(T, lang) {
    var I = root.MITNC_I18N || {};
    return I[LANGS.indexOf(lang) >= 0 ? lang : 'zh'] || T || {};
  }

  function merge(a, b) {
    var out = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) out[k] = b[k];
    return out;
  }

  /* ---------- 声援：图、文字、徽章 ---------- */
  function voiceModel(D, opts) {
    opts = opts || {};
    var V = ((D && D.participate) || {}).voice || {};
    var blocks = [
      { kind: 'file', role: 'mono', weight: 700, size: 30, lh: 1.35, gap: 0, text: str(V.cardFile) },
      { kind: 'title', role: 'display', weight: 900, size: 52, lh: 1.18, gap: 18, text: str(V.cardTitle) }
    ];
    (Array.isArray(V.cardLines) ? V.cardLines : []).forEach(function (x) {
      blocks.push({ kind: 'line', role: 'sans', weight: 400, size: 32, lh: 1.5, gap: 16, text: str(x) });
    });
    blocks.push({ kind: 'last', role: 'display', weight: 900, size: 52, lh: 1.22, gap: 26, text: str(V.cardLast), rule: true });
    return {
      lang: opts.lang || 'zh', brand: 'MITNC', tag: str(V.cardTag), decision: 'deny',
      stamp: str(V.cardStamp), source: str(V.cardSource), site: str(opts.site), foot: str(V.cardFoot),
      bars: null, title: str(V.cardTitle), last: str(V.cardLast), blocks: blocks
    };
  }

  function voiceText(D, opts) {
    opts = opts || {};
    var V = ((D && D.participate) || {}).voice || {};
    var noLink = (((D && D.share) || {}).text || {}).noLink;
    var out = [str(V.textHead), str(V.cardTitle)].concat((Array.isArray(V.cardLines) ? V.cardLines : []).map(str));
    out.push(str(V.cardLast), str(V.cardFoot), opts.site ? str(opts.site) : str(noLink));
    return out.filter(function (x) { return x !== ''; }).join('\n');
  }

  function badgeMarkdown(site) {
    var s = str(site);
    return s ? BADGE + '(' + s + ')' : BADGE;
  }

  /* ---------- 引用卡片：公告原话 + 本站观点 ---------- */
  function quoteModel(D, opts) {
    opts = opts || {};
    var Q = ((D && D.participate) || {}).quote || {};
    var P = (D && D.pass) || {};
    var H = (D && D.hero) || {};
    var quote = str(P.quote);
    var blocks = [
      { kind: 'file', role: 'mono', weight: 700, size: 30, lh: 1.35, gap: 0, text: tpl(str(Q.file), { by: str(P.quoteBy) }) },
      { kind: 'ask', role: 'serif', weight: 400, size: 44, lh: 1.4, gap: 22, text: quote },
      { kind: 'who', role: 'mono', weight: 400, size: 26, lh: 1.4, gap: 8, text: str(Q.oursLabel) },
      { kind: 'line', role: 'sans', weight: 400, size: 34, lh: 1.45, gap: 14, text: str(Q.oursText) },
      { kind: 'last', role: 'display', weight: 900, size: 56, lh: 1.22, gap: 26, text: str(H.punch), rule: true }
    ];
    return {
      lang: opts.lang || 'zh', brand: 'MITNC', tag: str(Q.tag), decision: 'deny',
      stamp: str(Q.stamp), source: str(Q.source), site: str(opts.site), foot: str(Q.foot),
      bars: null, title: quote, last: str(H.punch), blocks: blocks
    };
  }

  function quoteText(D, opts) {
    opts = opts || {};
    var Q = ((D && D.participate) || {}).quote || {};
    var P = (D && D.pass) || {};
    var H = (D && D.hero) || {};
    var noLink = (((D && D.share) || {}).text || {}).noLink;
    var out = [
      str(Q.textHead),
      tpl(str(Q.file), { by: str(P.quoteBy) }),
      /* PRD 1.2：公告原文要带链接；海报图片上放不了可点链接，所以只加在文字里 */
      str(Q.srcUrl),
     str(P.quote),
      str(Q.oursLabel) + (String(D.lang).indexOf('zh') === 0 ? '：' : ': ') + str(Q.oursText),
     str(H.punch),
      str(Q.foot),
      opts.site ? str(opts.site) : str(noLink)
    ];
    return out.filter(function (x) { return x !== ''; }).join('\n');
  }

  /* ---------- 预填 Issue：模板里没有用户输入，点了之后由用户自己在 GitHub 填 ---------- */
  function issueUrl(cat, T) {
    var I = ((T && T.participate) || {}).issue || {};
    var c = CATEGORIES.indexOf(cat) >= 0 ? cat : 'data';
    var title = str((I.titles || {})[c]) || c;
    var body = str((I.bodies || {})[c]);
    return 'https://github.com/' + ISSUE_REPO + '/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }

  /* 别的模块（比如查我的仓库）直接调用：生成一张声援图 */
  function voiceImage(ctx) {
    ctx = ctx || {};
    var T = ctx.T || {};
    var lang = LANGS.indexOf(ctx.lang) >= 0 ? ctx.lang : 'zh';
    var SH = root.MITNC_SHARE;
    if (!SH || typeof SH.exportPoster !== 'function') return false;
    var D = dictOf(T, lang);
    var site = typeof SH.currentSite === 'function' ? SH.currentSite() : '';
    var V = (D.participate && D.participate.voice) || {};
    return SH.exportPoster(voiceModel(D, { lang: lang, site: site }), {
      T: T, tpl: tpl, trigger: ctx.trigger || null, statusEl: ctx.statusEl || null,
      name: 'mitnc-voice-' + lang + '.png',
      title: str(V.dialogTitle), hint: str(V.hint), imageAlt: str(V.alt),
      text: voiceText(D, { site: site }), textTitle: str(V.dialogTitle)
    });
  }

  /* ---------- 页面上的面板 ---------- */
  var started = false;
  var ui = null;

  function say(text) { if (ui && ui.status) ui.status.textContent = str(text); }

  /* 图生成完就清掉「正在生成图片…」：图已经在弹窗里，状态条不留在半截 */
  function quiet(p) {
    if (!p || typeof p.then !== 'function') return;
    var working = str((((ui.T || {}).share || {}).status || {}).working);
    p.then(function (ok) {
      /* 出图成功才清；失败或排不下时分享模块已经写了原因，不能自己擦掉 */
      if (ok !== true) return;
      if (working && ui.status && ui.status.textContent !== working) return;
      say('');
    }, function () { /* 失败提示留着 */ });
  }

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(doc, act, cls, text, lang) {
    var b = el(doc, 'button', cls, text);
    b.type = 'button';
    b.setAttribute('data-pt-act', act);
    if (lang) b.setAttribute('data-pt-lang', lang);
    return b;
  }

  function link(doc, href, text) {
    var a = el(doc, 'a', 'pt-btn', text);
    a.href = href;
    return a;
  }

  function external(doc, href, text) {
    var a = el(doc, 'a', 'pt-btn', text + ' \u2197');
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function voicePath(doc, P) {
    var V = P.voice || {};
    var a = el(doc, 'article', 'pt-path');
    a.setAttribute('data-path', 'voice');
    a.appendChild(el(doc, 'h3', 'pt-path-title', str(V.title)));
    a.appendChild(el(doc, 'p', 'pt-path-desc', str(V.desc)));
    var acts = el(doc, 'div', 'pt-actions');
    acts.appendChild(button(doc, 'voice-image', 'pt-btn primary', str(V.imageZh), 'zh'));
    acts.appendChild(button(doc, 'voice-image', 'pt-btn', str(V.imageEn), 'en'));
    acts.appendChild(button(doc, 'voice-text', 'pt-btn', str(V.textZh), 'zh'));
    acts.appendChild(button(doc, 'voice-text', 'pt-btn', str(V.textEn), 'en'));
    acts.appendChild(button(doc, 'voice-badge', 'pt-btn', str(V.badge)));
    a.appendChild(acts);
    a.appendChild(el(doc, 'p', 'note', str(V.badgeNote)));
    return a;
  }

  function maintainPath(doc, P) {
    var M = P.maintain || {};
    var a = el(doc, 'article', 'pt-path');
    a.setAttribute('data-path', 'maintain');
    a.appendChild(el(doc, 'h3', 'pt-path-title', str(M.title)));
    a.appendChild(el(doc, 'p', 'pt-path-desc', str(M.desc)));
    var acts = el(doc, 'div', 'pt-actions');
    acts.appendChild(link(doc, '#lookup', str(M.check)));
    acts.appendChild(link(doc, '#joinSteps', str(M.steps)));
    a.appendChild(acts);
    a.appendChild(el(doc, 'p', 'note', str(M.optional)));
    return a;
  }

  function submitPath(doc, P) {
    var S = P.submit || {};
    var a = el(doc, 'article', 'pt-path');
    a.setAttribute('data-path', 'submit');
    a.appendChild(el(doc, 'h3', 'pt-path-title', str(S.title)));
    a.appendChild(el(doc, 'p', 'pt-path-desc', str(S.desc)));
    var acts = el(doc, 'div', 'pt-actions');
    CATEGORIES.forEach(function (c) {
      acts.appendChild(external(doc, issueUrl(c, ui.T), str((S.categories || {})[c])));
    });
    a.appendChild(acts);
    var fields = el(doc, 'p', 'note', str(S.fieldsLabel));
    a.appendChild(fields);
    var ul = el(doc, 'ul', 'pt-fields');
    (Array.isArray(S.fields) ? S.fields : []).forEach(function (f) { ul.appendChild(el(doc, 'li', null, str(f))); });
    a.appendChild(ul);
    a.appendChild(el(doc, 'p', 'note', str(S.note)));
    var anon = el(doc, 'p', 'note');
    anon.appendChild(el(doc, 'b', null, str(S.anon)));
    anon.appendChild(el(doc, 'span', null, str(S.anonNote)));
    a.appendChild(anon);
    return a;
  }

  function singleBox(doc, P) {
    var S = P.single || {};
    var box = el(doc, 'div', 'pt-box');
    box.setAttribute('data-box', 'single');
    box.appendChild(el(doc, 'h3', 'pt-box-title', str(S.title)));
    box.appendChild(el(doc, 'p', 'pt-box-desc', str(S.desc)));
    if (!ui.memes.length) {
      box.appendChild(el(doc, 'p', 'note', str(S.empty)));
      return box;
    }
    var row = el(doc, 'div', 'pt-row');
    var lab = el(doc, 'label', 'pt-label', str(S.label));
    lab.setAttribute('for', 'participateMeme');
    var sel = el(doc, 'select', 'pt-select');
    sel.id = 'participateMeme';
    ui.memes.forEach(function (m) {
      var o = el(doc, 'option', null, loc(m.cap, ui.lang) || str(m.id));
      o.value = str(m.id);
      sel.appendChild(o);
    });
    ui.memeSelect = sel;
    row.appendChild(lab);
    row.appendChild(sel);
    row.appendChild(button(doc, 'single-copy', 'pt-btn', str(S.copy)));
    box.appendChild(row);
    box.appendChild(el(doc, 'p', 'note', str(S.note)));
    return box;
  }

  function quoteBox(doc, P) {
    var Q = P.quote || {};
    var box = el(doc, 'div', 'pt-box');
    box.setAttribute('data-box', 'quote');
    box.appendChild(el(doc, 'h3', 'pt-box-title', str(Q.title)));
    box.appendChild(el(doc, 'p', 'pt-box-desc', str(Q.desc)));
    var acts = el(doc, 'div', 'pt-actions');
    acts.appendChild(button(doc, 'quote-image', 'pt-btn primary', str(Q.image)));
    acts.appendChild(button(doc, 'quote-text', 'pt-btn', str(Q.text)));
    box.appendChild(acts);
    return box;
  }

  function osiBlock(doc, P) {
    var O = P.osi || {};
    var box = el(doc, 'div', 'pt-osi');
    box.appendChild(el(doc, 'p', 'pt-osi-text', str(O.text)));
    box.appendChild(el(doc, 'p', 'pt-osi-text', str(O.more)));
    var links = el(doc, 'p', 'pt-osi-links');
    links.appendChild(external(doc, str(O.licenseUrl), str(O.license)));
    links.appendChild(el(doc, 'span', 'pt-sep', ' · '));
    links.appendChild(external(doc, str(O.osdUrl), str(O.osd)));
    box.appendChild(links);
    box.appendChild(el(doc, 'p', 'note', str(O.note)));
    return box;
  }

  function render() {
    var doc = root.document;
    var P = ui.T.participate || {};
    var host = ui.host;
    host.textContent = '';
    var head = el(doc, 'div', 'pt-head');
    head.appendChild(el(doc, 'span', 'pt-title', str(P.title)));
    head.appendChild(el(doc, 'span', 'bench-tag', str(P.tag)));
    host.appendChild(head);
    host.appendChild(el(doc, 'p', 'pt-intro', str(P.intro)));

    var paths = el(doc, 'div', 'pt-paths');
    paths.appendChild(voicePath(doc, P));
    paths.appendChild(maintainPath(doc, P));
    paths.appendChild(submitPath(doc, P));
    host.appendChild(paths);

    var extra = el(doc, 'div', 'pt-extra');
    extra.appendChild(singleBox(doc, P));
    extra.appendChild(quoteBox(doc, P));
    host.appendChild(extra);
    host.appendChild(osiBlock(doc, P));

    ui.status = el(doc, 'p', 'pt-status');
    ui.status.setAttribute('role', 'status');
    ui.status.setAttribute('aria-live', 'polite');
    host.appendChild(ui.status);
  }

  function act(name, lang, trigger) {
    var P = ui.T.participate || {};
    var S = P.status || {};
    var SH = root.MITNC_SHARE;
    if (!SH || typeof SH.exportPoster !== 'function' || typeof SH.exportText !== 'function') {
      say(str(S.unavailable));
      return;
    }
    var site = typeof SH.currentSite === 'function' ? SH.currentSite() : '';
    var D = dictOf(ui.T, lang || ui.lang);
    var base = { T: ui.T, tpl: tpl, trigger: trigger || null, statusEl: ui.status };
    var V = (D.participate && D.participate.voice) || {};
    var Q = (D.participate && D.participate.quote) || {};

    if (name === 'voice-image') {
      quiet(SH.exportPoster(voiceModel(D, { lang: lang, site: site }), merge(base, {
        name: 'mitnc-voice-' + lang + '.png',
        title: str(V.dialogTitle), hint: str(V.hint), imageAlt: str(V.alt),
        text: voiceText(D, { site: site }), textTitle: str(V.dialogTitle)
      })));
    } else if (name === 'voice-text') {
      SH.exportText(voiceText(D, { site: site }), merge(base, { ok: str(S.textCopied), title: str(V.textTitle) }));
    } else if (name === 'voice-badge') {
      SH.exportText(badgeMarkdown(site), merge(base, { ok: str(S.badgeCopied), title: str(V.badge) }));
    } else if (name === 'quote-image') {
      quiet(SH.exportPoster(quoteModel(D, { lang: lang || ui.lang, site: site }), merge(base, {
        name: 'mitnc-quote-' + (lang || ui.lang) + '.png',
        title: str(Q.dialogTitle), hint: str(Q.hint),
        imageAlt: tpl(str(Q.alt), { quote: str((D.pass || {}).quote) }),
        text: quoteText(D, { site: site }), textTitle: str(Q.dialogTitle)
      })));
    } else if (name === 'quote-text') {
      SH.exportText(quoteText(D, { site: site }), merge(base, { ok: str(S.textCopied), title: str(Q.textTitle) }));
   } else if (name === 'single-copy') {
     var sel = ui.memeSelect;
      var href = sel && typeof SH.memeLink === 'function' ? SH.memeLink(site, { lang: ui.lang, meme: sel.value }) : null;
      if (!href) { say(str(S.noSite)); return; }
      SH.exportText(href, merge(base, { ok: str(S.linkCopied), title: str((P.single || {}).copy) }));
   }
  }

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var host = doc && doc.getElementById('participate');
    var T = ctx.T || {};
    var P = T.participate || {};
    if (!host || root.MITNC_BLOCKED || started || typeof P.title !== 'string') return;
    started = true;
    ui = {
      T: T, host: host, lang: String(T.lang).indexOf('zh') === 0 ? 'zh' : 'en',
      memes: Array.isArray(ctx.memes) ? ctx.memes : [], status: null, memeSelect: null
    };
    render();
    host.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-pt-act]') : null;
      if (!b || !host.contains(b)) return;
      act(b.getAttribute('data-pt-act'), b.getAttribute('data-pt-lang') || '', b);
    });
  }

  var api = {
    CATEGORIES: CATEGORIES, LANGS: LANGS, ISSUE_REPO: ISSUE_REPO, BADGE: BADGE,
    voiceModel: voiceModel,
    voiceText: voiceText,
    badgeMarkdown: badgeMarkdown,
    quoteModel: quoteModel,
    quoteText: quoteText,
    issueUrl: issueUrl,
    voiceImage: voiceImage,
    init: init
  };

  root.MITNC_PARTICIPATE = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
