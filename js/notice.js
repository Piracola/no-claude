(function (root) {
  'use strict';

  var TONES = ['serious', 'deadpan', 'minimal'];
  var LANGS = ['zh', 'en'];
  /* 输入长度上限：按码点算，够写一句署名或一条仓库地址，又不会把海报撑爆 */
  var LIMITS = { sign: 40, repo: 80, refuse: 160 };
  var ANN = 'https://www.anthropic.com/news/expanding-safeguards-ai-research';

  function str(v) { return typeof v === 'string' ? v : ''; }

  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }

  /* 输入按纯文本处理：去掉控制字符、折叠空白、按码点截断（不会把表情符号劈成两半） */
  function sanitize(v, max) {
    var s = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    var cps = Array.from(s);
    return cps.length > max ? cps.slice(0, max).join('') : s;
  }

  /* Markdown 导出时把用户输入里的特殊字符全部转义 */
  function escapeMd(v) {
    return String(v == null ? '' : v).replace(/[\\`*_{}\[\]()#+\-.!|~<>&"']/g, function (c) { return '\\' + c; });
  }

  function normalize(input) {
    var raw = input || {};
    return {
      sign: sanitize(raw.sign, LIMITS.sign),
      repo: sanitize(raw.repo, LIMITS.repo),
      refuse: sanitize(raw.refuse, LIMITS.refuse),
      tone: TONES.indexOf(raw.tone) >= 0 ? raw.tone : 'serious',
      lang: LANGS.indexOf(raw.lang) >= 0 ? raw.lang : 'zh',
      variant: Math.max(0, Math.floor(Number(raw.variant) || 0))
    };
  }

  function docDict(lang) {
    var I = root.MITNC_I18N || {};
    return I[LANGS.indexOf(lang) >= 0 ? lang : 'zh'] || {};
  }

  /* 成稿：模板按语气分别写，重生成只换 variant，输入原样保留 */
  function build(input, T) {
    var st = normalize(input);
    var N = (T && T.notice) || {};
    var d = N.doc || {};
    var tone = (d.tones && d.tones[st.tone]) || {};
    var vars = Array.isArray(tone.variants) ? tone.variants : [];
    var count = vars.length;
    var v = count ? st.variant % count : 0;
    var sign = st.sign || str(d.defaultSign);
    return {
      tone: st.tone, lang: st.lang, variant: v, variantCount: count,
      no: str(d.no), title: str(tone.title), subtitle: str(d.subtitle),
      paras: (vars[v] || []).map(str),
      sign: sign, repo: st.repo, refuse: st.refuse,
      target: str(d.target) || 'Anthropic',
      signLine: tpl(str(d.signLine), { sign: sign }),
      repoLine: st.repo ? tpl(str(d.repoLine), { repo: st.repo }) : '',
      refuseLine: st.refuse ? tpl(str(d.refuseLine), { refuse: st.refuse }) : ''
    };
  }

  function plainText(d, opts) {
    opts = opts || {};
    var N = (opts.T && opts.T.notice) || {};
    var L = N.text || {};
    var out = [str(L.head), d.title, d.subtitle].concat(d.paras);
    if (d.repoLine) out.push(d.repoLine);
    if (d.refuseLine) out.push(d.refuseLine);
    out.push(d.signLine, str(L.foot), opts.site ? str(opts.site) : str(L.noLink));
    return out.filter(function (x) { return x !== ''; }).join('\n');
  }

  function markdown(d, opts) {
    opts = opts || {};
    var N = (opts.T && opts.T.notice) || {};
    var L = N.text || {};
    var D = N.doc || {};
    var out = ['**' + d.title + '**', '', '*' + d.subtitle + '*', ''];
    d.paras.forEach(function (p) { out.push(p, ''); });
    if (d.repo) out.push(tpl(str(D.repoLine), { repo: escapeMd(d.repo) }), '');
    if (d.refuse) out.push(tpl(str(D.refuseLine), { refuse: escapeMd(d.refuse) }), '');
    out.push(tpl(str(D.signLine), { sign: escapeMd(d.sign) }));
    out.push('', str(L.foot));
    out.push(opts.site ? str(opts.site) : str(L.noLink));
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  /* 海报内容块：交给 share.js 同一套排版，1080 × 1440，戏仿标签在图像像素里 */
  function posterModel(d, opts) {
    opts = opts || {};
    var N = (opts.T && opts.T.notice) || {};
    var P = N.poster || {};
    var toneLabel = str(N.tones && N.tones[d.tone]);
    var blocks = [
      { kind: 'file', role: 'mono', weight: 700, size: 30, lh: 1.35, gap: 0, text: tpl(str(P.file), { no: d.no }) + (toneLabel ? ' · ' + toneLabel : '') },
      { kind: 'who', role: 'mono', weight: 400, size: 26, lh: 1.4, gap: 8, text: tpl(str(P.who), { sign: d.sign, target: d.target }) },
      { kind: 'title', role: 'display', weight: 900, size: 50, lh: 1.18, gap: 18, text: d.title },
      { kind: 'line', role: 'sans', weight: 400, size: 28, lh: 1.45, gap: 10, text: d.subtitle }
    ];
    d.paras.forEach(function (p) {
      blocks.push({ kind: 'line', role: 'sans', weight: 400, size: 32, lh: 1.5, gap: 16, text: p });
    });
    if (d.repoLine) blocks.push({ kind: 'line', role: 'mono', weight: 400, size: 24, lh: 1.45, gap: 14, text: d.repoLine });
    if (d.refuseLine) blocks.push({ kind: 'line', role: 'mono', weight: 400, size: 24, lh: 1.45, gap: 14, text: d.refuseLine });
    blocks.push({ kind: 'last', role: 'display', weight: 900, size: 46, lh: 1.25, gap: 26, text: d.signLine, rule: true });
    return {
      lang: d.lang, brand: 'MITNC', tag: str(opts.tag), decision: 'deny',
      stamp: str(P.stamp), source: str(P.source), site: str(opts.site), foot: str(P.foot),
      bars: null, title: d.title, last: d.signLine, blocks: blocks
    };
  }

  /* ---------- 页面上的表单、预览和引文对照 ---------- */
  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function button(doc, act, cls, text) {
    var b = el(doc, 'button', cls, text);
    b.type = 'button';
    b.setAttribute('data-notice-act', act);
    return b;
  }

  function merge(a, b) {
    var out = {}, k;
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) if (Object.prototype.hasOwnProperty.call(b, k)) out[k] = b[k];
    return out;
  }

  var started = false;
  var state = null;
  var ui = null;

  function say(text) {
    if (ui && ui.status) ui.status.textContent = str(text);
  }

  function render() {
    var doc = root.document;
    var D = docDict(state.lang);
    var d = build(state, D);
    var box = ui.preview;
    box.textContent = '';
    box.appendChild(el(doc, 'p', 'np-tag', str(D.notice && D.notice.tag)));
    box.appendChild(el(doc, 'h4', 'np-title', d.title));
    box.appendChild(el(doc, 'p', 'np-sub', d.subtitle));
    d.paras.forEach(function (p) { box.appendChild(el(doc, 'p', 'np-p', p)); });
    if (d.repoLine) box.appendChild(el(doc, 'p', 'np-line', d.repoLine));
    if (d.refuseLine) box.appendChild(el(doc, 'p', 'np-line', d.refuseLine));
    box.appendChild(el(doc, 'p', 'np-sign', d.signLine));
    ui.current = d;
    ui.toneButtons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-notice-tone') === d.tone));
    });
    if (ui.langSelect) ui.langSelect.value = d.lang;
  }

  function siteNow() {
    var SH = root.MITNC_SHARE;
    return SH && typeof SH.currentSite === 'function' ? SH.currentSite() : null;
  }

  function act(name, trigger) {
    var N = ui.T.notice || {};
    var S = N.status || {};
    var A = N.actions || {};
    var d = ui.current;
    if (!d) return;
    if (name === 'regenerate') {
      state.variant = d.variant + 1;
      render();
      say(tpl(str(S.regenerated), { n: ui.current.variant + 1 }));
      return;
    }
    if (name === 'reset') {
      state = normalize({ lang: ui.lang });
      ui.inputs.sign.value = '';
      ui.inputs.repo.value = '';
      ui.inputs.refuse.value = '';
      render();
      say(str(S.reset));
      return;
    }
    var SH = root.MITNC_SHARE;
    if (!SH || typeof SH.exportText !== 'function' || typeof SH.exportPoster !== 'function') {
      say(str((ui.T.share && ui.T.share.status && ui.T.share.status.unavailable)));
      return;
    }
    var D = docDict(d.lang);
    var site = siteNow();
    var text = plainText(d, { T: D, site: site });
    var base = { T: ui.T, tpl: ui.tpl, trigger: trigger || null, statusEl: ui.status };
    if (name === 'text') {
      SH.exportText(text, merge(base, { ok: str(S.textCopied), title: str(A.text) }));
    } else if (name === 'md') {
      SH.exportText(markdown(d, { T: D, site: site }), merge(base, { ok: str(S.mdCopied), title: str(A.md) }));
    } else if (name === 'poster') {
      var P = (D.notice && D.notice.poster) || {};
      SH.exportPoster(posterModel(d, { T: D, tag: str(D.share && D.share.posterTag), site: site }), merge(base, {
        name: 'mitnc-notice-' + d.tone + '-' + d.lang + '.png',
        title: str(N.poster && N.poster.dialogTitle),
        hint: str(N.poster && N.poster.hint),
        imageAlt: tpl(str(P.alt), { title: d.title }),
        text: text,
        textTitle: str(A.text)
      }));
    }
  }

  function field(doc, id, label, ph, max, value) {
    var wrap = el(doc, 'div', 'notice-field');
    var lab = el(doc, 'label', 'notice-label', label);
    lab.setAttribute('for', id);
    var input = el(doc, 'input', 'notice-input');
    input.type = 'text';
    input.id = id;
    input.autocomplete = 'off';
    input.maxLength = max;
    input.placeholder = ph;
    input.value = value || '';
    wrap.appendChild(lab);
    wrap.appendChild(input);
    return { wrap: wrap, input: input };
  }

  function renderQuotes(host, T) {
    var doc = root.document;
    var N = (T && T.notice && T.notice.quotes) || {};
    var rows = Array.isArray(N.rows) ? N.rows : [];
    host.textContent = '';
    var head = el(doc, 'div', 'nq-head');
    head.appendChild(el(doc, 'span', 'nq-title', str(N.title)));
    head.appendChild(el(doc, 'span', 'bench-tag', str(T.notice && T.notice.tag)));
    host.appendChild(head);
    rows.forEach(function (row) {
      var r = el(doc, 'div', 'nq-row');
      [['src', row.src], ['literal', row.literal], ['parody', row.parody]].forEach(function (pair) {
        var cell = el(doc, 'div', 'nq-cell');
        cell.appendChild(el(doc, 'span', 'nq-k', str(N.labels && N.labels[pair[0]])));
        cell.appendChild(el(doc, 'p', 'nq-t nq-' + pair[0], str(pair[1])));
        if (pair[0] === 'src') {
          var a = doc.createElement('a');
          a.className = 'nq-src-link';
          a.href = ANN;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.textContent = str(N.srcLink) + ' ↗';
          cell.appendChild(a);
        }
        r.appendChild(cell);
      });
      host.appendChild(r);
    });
    host.appendChild(el(doc, 'p', 'nq-note', str(N.note)));
  }

  function init(ctx) {
    ctx = ctx || {};
    var doc = root.document;
    var host = doc && doc.getElementById('notice');
    var T = ctx.T || {};
    var N = T.notice || {};
    if (!host || root.MITNC_BLOCKED || started || typeof N.title !== 'string') return;
    started = true;
    var uiLang = String(T.lang).indexOf('zh') === 0 ? 'zh' : 'en';
    ui = { T: T, tpl: ctx.tpl || tpl, lang: uiLang, inputs: {}, toneButtons: [], status: null, preview: null, current: null };
    state = normalize({ lang: uiLang });
    host.textContent = '';

    var head = el(doc, 'div', 'notice-head');
    head.appendChild(el(doc, 'span', 'notice-title', str(N.title)));
    head.appendChild(el(doc, 'span', 'bench-tag', str(N.tag)));
    host.appendChild(head);
    host.appendChild(el(doc, 'p', 'notice-intro', str(N.intro)));

    var F = N.fields || {};
    var form = el(doc, 'div', 'notice-form');
    var s = field(doc, 'noticeSign', str(F.sign), str(F.signPh), LIMITS.sign);
    var r = field(doc, 'noticeRepo', str(F.repo), str(F.repoPh), LIMITS.repo);
    var f = field(doc, 'noticeRefuse', str(F.refuse), str(F.refusePh), LIMITS.refuse);
    ui.inputs.sign = s.input;
    ui.inputs.repo = r.input;
    ui.inputs.refuse = f.input;
    form.appendChild(s.wrap);
    form.appendChild(r.wrap);
    form.appendChild(f.wrap);

    var langWrap = el(doc, 'div', 'notice-field');
    var langLab = el(doc, 'label', 'notice-label', str(F.lang));
    langLab.setAttribute('for', 'noticeLang');
    var sel = el(doc, 'select', 'notice-input');
    sel.id = 'noticeLang';
    LANGS.forEach(function (l) {
      var o = el(doc, 'option', null, str(N.langs && N.langs[l]) || l);
      o.value = l;
      sel.appendChild(o);
    });
    sel.value = uiLang;
    ui.langSelect = sel;
    langWrap.appendChild(langLab);
    langWrap.appendChild(sel);
    form.appendChild(langWrap);

    var toneWrap = el(doc, 'div', 'notice-field notice-tones-field');
    var toneLab = el(doc, 'span', 'notice-label', str(F.tone));
    toneLab.id = 'noticeToneLabel';
    toneWrap.appendChild(toneLab);
    var tones = el(doc, 'div', 'notice-tones');
    tones.setAttribute('role', 'group');
    tones.setAttribute('aria-labelledby', 'noticeToneLabel');
    TONES.forEach(function (t) {
      var b = el(doc, 'button', 'notice-tone', str(N.tones && N.tones[t]) || t);
      b.type = 'button';
      b.setAttribute('data-notice-tone', t);
      b.setAttribute('aria-pressed', 'false');
      ui.toneButtons.push(b);
      tones.appendChild(b);
    });
    toneWrap.appendChild(tones);
    form.appendChild(toneWrap);
    host.appendChild(form);

    var tools = el(doc, 'div', 'notice-tools');
    tools.appendChild(button(doc, 'regenerate', 'notice-btn', str(N.regenerate)));
    tools.appendChild(button(doc, 'reset', 'notice-btn', str(N.reset)));
    host.appendChild(tools);

    var pv = el(doc, 'div', 'notice-preview');
    pv.appendChild(el(doc, 'p', 'notice-preview-label', str(N.preview)));
    var box = el(doc, 'div', 'notice-doc');
    ui.preview = box;
    pv.appendChild(box);
    host.appendChild(pv);

    var actions = el(doc, 'div', 'notice-actions');
    actions.appendChild(button(doc, 'text', 'notice-btn', str(N.actions && N.actions.text)));
    actions.appendChild(button(doc, 'md', 'notice-btn', str(N.actions && N.actions.md)));
    actions.appendChild(button(doc, 'poster', 'notice-btn primary', str(N.actions && N.actions.poster)));
    host.appendChild(actions);

    ui.status = el(doc, 'p', 'notice-status');
    ui.status.setAttribute('role', 'status');
    ui.status.setAttribute('aria-live', 'polite');
    host.appendChild(ui.status);
    host.appendChild(el(doc, 'p', 'notice-note', str(N.note)));

    var quotes = el(doc, 'div', 'notice-quotes');
    host.appendChild(quotes);
    renderQuotes(quotes, T);

    function onInput() {
      state.sign = sanitize(ui.inputs.sign.value, LIMITS.sign);
      state.repo = sanitize(ui.inputs.repo.value, LIMITS.repo);
      state.refuse = sanitize(ui.inputs.refuse.value, LIMITS.refuse);
      render();
    }
    ui.inputs.sign.addEventListener('input', onInput);
    ui.inputs.repo.addEventListener('input', onInput);
    ui.inputs.refuse.addEventListener('input', onInput);
    sel.addEventListener('change', function () { state.lang = sel.value === 'en' ? 'en' : 'zh'; render(); });

    host.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-notice-act], button[data-notice-tone]') : null;
      if (!b || !host.contains(b)) return;
      var tone = b.getAttribute('data-notice-tone');
      if (tone) {
        /* 切换语气保留输入，只回到这种语气的第一种措辞 */
        state.tone = tone;
        state.variant = 0;
        render();
        return;
      }
      act(b.getAttribute('data-notice-act'), b);
    });

    render();
  }

  var api = {
    TONES: TONES,
    LANGS: LANGS,
    LIMITS: LIMITS,
    sanitize: sanitize,
    escapeMd: escapeMd,
    normalize: normalize,
    build: build,
    plainText: plainText,
    markdown: markdown,
    posterModel: posterModel,
    init: init
  };

  root.MITNC_NOTICE = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
