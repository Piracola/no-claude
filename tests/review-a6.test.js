'use strict';
/* 独立审查后的修正（fix/review-a6）：每条一个测试。 */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

globalThis.window = globalThis;
const ROOT = path.join(__dirname, '..');
require(path.join(ROOT, 'js', 'i18n.js'));
const E = require(path.join(ROOT, 'js', 'evidence.js'));
const S = require(path.join(ROOT, 'js', 'share.js'));
const I = window.MITNC_I18N;
const ANN = 'https://www.anthropic.com/news/expanding-safeguards-ai-research';

function fresh(file) {
  const p = require.resolve(path.join(ROOT, 'js', file));
  delete require.cache[p];
  return require(p);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- 假的 DOM ---------- */
function fakeNode(tag) {
  return {
    tagName: String(tag).toUpperCase(), nodeType: 1, children: [], attrs: {}, handlers: {}, parentNode: null,
    className: '', textContent: '', id: '', value: '', href: '', target: '', rel: '', type: '',
    appendChild: function (c) { this.children.push(c); c.parentNode = this; return c; },
    setAttribute: function (k, v) { this.attrs[k] = String(v); },
    getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
    addEventListener: function (t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); },
    contains: function (o) { let p = o; while (p) { if (p === this) return true; p = p.parentNode; } return false; },
    closest: function () { return null; },
    focus: function () { this.focused = true; }
  };
}

function fakeLookupDoc() {
  const els = { lookupForm: fakeNode('form'), lookupInput: fakeNode('input'), lookupResult: fakeNode('div'), lookupState: fakeNode('p'), lookupClear: fakeNode('button') };
  return { els: els, getElementById: function (id) { return els[id] || null; } };
}

/* ---------- 1. 结果分区样式不在 860px 断点里 ---------- */
test('检查结果的分区样式在断点外面，桌面端也有徽章和黑底示例', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css', 'participate.css'), 'utf8');
  const at = css.indexOf('@media (max-width: 860px)');
  assert.ok(at > 0, '找得到 860px 断点');
  let depth = 0; let end = -1;
  for (let k = css.indexOf('{', at); k < css.length; k++) {
    if (css[k] === '{') depth++;
    else if (css[k] === '}') { depth--; if (depth === 0) { end = k; break; } }
  }
  assert.ok(end > at, '断点能配对');
  const head = css.slice(0, at);
  const block = css.slice(at, end);
  ['.lookup-badge', '.lookup-badge-full', '.lookup-badge-partial', '.lookup-badge-unavailable',
    '.lookup-sub', '.lookup-pkg', '.lookup-pkg-file', '.lookup-issues', '.lookup-sample'].forEach((sel) => {
    const re = new RegExp('\\' + sel + '(?![-\\w])');
    assert.ok(re.test(head), sel + ' 应在断点外');
    assert.ok(!re.test(block), sel + ' 不该关在 860px 断点里');
  });
  assert.ok(/\.lookup-sample\s*\{[^}]*background:\s*var\(--ink\)/.test(head), '示例代码块有黑底');
  assert.ok(block.includes('.pt-path'), '断点里本来的规则还在');
});

/* ---------- 2. 出图失败时提示不能被自己清掉 ---------- */
function stubShare(opts) {
  const calls = [];
  globalThis.MITNC_SHARE = {
    currentSite: function () { return ''; },
    exportText: function () { return Promise.resolve(true); },
    exportPoster: function (model, ctx) {
      calls.push(model);
      if (ctx && ctx.statusEl) ctx.statusEl.textContent = opts.fail ? I.zh.share.status.imageFailed : I.zh.share.status.working;
      return Promise.resolve(!opts.fail);
    },
    memeLink: function () { return ''; }
  };
  return calls;
}

async function lookupWithVoice(fail) {
  const doc = fakeLookupDoc();
  const L = fresh('lookup.js');
  const calls = stubShare({ fail: fail });
  globalThis.MITNC_PARTICIPATE = {
    voiceImage: function (ctx) {
      if (ctx && ctx.statusEl) ctx.statusEl.textContent = fail ? I.zh.share.status.imageFailed : I.zh.share.status.working;
      return Promise.resolve(!fail);
    },
    quoteText: function () { return ''; },
    init: function () {}
  };
  /* 离线但名单里有记录：结果是部分结果，带卡片按钮 */
  L.init({ T: I.zh, doc: doc, fetch: function () { return Promise.reject(new Error('offline')); }, getRepos: function () { return [KEYWORD_REPO]; } });
  doc.els.lookupInput.value = 'owner/repo';
  doc.els.lookupForm.handlers.submit[0]({ preventDefault: function () {} });
  await wait(30);
  const b = fakeNode('button');
  b.setAttribute('data-lookup-act', 'voice');
  b.parentNode = doc.els.lookupResult;
  doc.els.lookupResult.handlers.click[0]({ target: { closest: function (sel) { return sel === 'button[data-lookup-act]' ? b : null; } } });
  return { doc: doc, calls: calls, state: doc.els.lookupState };
}

test('查仓库：出图失败时状态条留着原因，成功才清掉「正在生成图片…」', async () => {
  const bad = await lookupWithVoice(true);
  await wait(60);
  assert.equal(bad.state.textContent, I.zh.share.status.imageFailed);

  const good = await lookupWithVoice(false);
  await wait(60);
  assert.equal(good.state.textContent, '');
});

function participateWithVoice(fail) {
  const host = fakeNode('div');
  const doc = {
    getElementById: function (id) { return id === 'participate' ? host : null; },
    createElement: function (tag) { return fakeNode(tag); }
  };
  globalThis.document = doc;
  const P = fresh('participate.js');
  stubShare({ fail: fail });
  P.init({ T: I.zh, memes: [] });
  const b = fakeNode('button');
  b.setAttribute('data-pt-act', 'voice-image');
  b.setAttribute('data-pt-lang', 'zh');
  b.parentNode = host;
  host.handlers.click[0]({ target: { closest: function (sel) { return sel === 'button[data-pt-act]' ? b : null; } } });
  const status = host.children[host.children.length - 1];
  return { status: status };
}

test('参与区：出图失败时状态条留着原因，成功才清掉', async () => {
  const bad = participateWithVoice(true);
  await wait(60);
  assert.equal(bad.status.textContent, I.zh.share.status.imageFailed);

  const good = participateWithVoice(false);
  await wait(60);
  assert.equal(good.status.textContent, '');
});

/* ---------- 3. 离线且名单命中模板匹配时发纪念卡 ---------- */
const NAME = 'Sample-Org/sample-repo';
const COMMIT = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
const REC = E.normalizeRecord({
  id: 42, n: NAME, commit: COMMIT, checkedAt: '2026-12-20T09:22:00Z',
  methodVersion: 'b3-1', status: 'template', type: 'MITNC', file: 'LICENSE', files: ['LICENSE'],
  keyword: true, clause: true, templateId: 'MITNC-1.0', missing: [], flags: [], needsReview: false,
  diff: null, snippet: 'No license, permission, or right of any kind is granted to any Excluded Party.',
  reason: null, transient: false
});
const TEMPLATE_REPO = { id: 42, n: NAME, u: 'https://github.com/' + NAME, d: 'a sample', s: 12, p: '2026-12-20T00:00:00Z', v: 1, ev: REC };
const KEYWORD_REPO = { id: 43, n: NAME, u: 'https://github.com/' + NAME, d: 'a sample', s: 12, p: '2026-12-20T00:00:00Z', v: 1, ev: E.normalizeRecord({
  id: 43, n: NAME, commit: COMMIT, checkedAt: '2026-12-20T09:22:00Z', methodVersion: 'b3-1', status: 'keyword', type: 'unknown',
  file: 'LICENSE', files: ['LICENSE'], keyword: true, clause: false, templateId: null, missing: [], flags: [], needsReview: true,
  diff: null, snippet: 'NO CLAUDE', reason: null, transient: false
}) };

test('离线且名单记录是模板匹配：发纪念卡，文字和依据一致', async () => {
  const L = fresh('lookup.js');
  const offline = function () { return Promise.reject(new Error('offline')); };
  const res = await L.check(NAME, { fetch: offline, getRepos: function () { return [TEMPLATE_REPO]; }, now: function () { return Date.UTC(2026, 11, 21, 4, 30, 0); } });
  assert.equal(res.state, 'partial');
  assert.equal(res.license, null);
  assert.equal(L.cardReady(res), true, '名单记录是模板匹配，可以发纪念卡');
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes('data-lookup-act="card"'), '给的是纪念卡按钮');
  assert.ok(!html.includes('data-lookup-act="voice"'));
  assert.ok(!html.includes(I.zh.lookup.hit.cardWhy.replace('{status}', E.statusText(I.zh, 'unchecked'))), '不再自相矛盾地说「未检查」');
  assert.ok(html.includes(E.statusText(I.zh, 'template')), '名单那一行写的是模板匹配');
  const model = L.cardModel(res, I.zh, { lang: 'zh', site: '' });
  const flat = model.blocks.map((b) => b.text).join(' | ');
  [NAME, '2026-12-20 09:22 UTC', 'LICENSE', COMMIT.slice(0, 7)].forEach((x) => assert.ok(flat.includes(x), '纪念卡缺 ' + x));
});

test('离线且名单记录不是模板匹配：仍给声援卡，理由和依据一致', async () => {
  const L = fresh('lookup.js');
  const res = await L.check(NAME, { fetch: function () { return Promise.reject(new Error('offline')); }, getRepos: function () { return [KEYWORD_REPO]; } });
  assert.equal(L.cardReady(res), false);
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes('data-lookup-act="voice"'));
  assert.ok(html.includes(I.zh.lookup.hit.cardWhy.replace('{status}', E.statusText(I.zh, 'keyword'))));
});

/* ---------- 4. 触发元素在已关闭的弹窗里时，焦点回到同一张卡的按钮 ---------- */
function el(opts) {
  const o = opts || {};
  const node = fakeNode('button');
  node.open = !!o.open;
  node.disabled = !!o.disabled;
  node.hiddenAncestor = !!o.hidden;
  node.detached = !!o.detached;
  if (o.id) node.setAttribute('data-id', o.id);
  node.closest = function (sel) {
    if (sel === 'dialog') return o.inDialog ? { open: !!o.open } : null;
    if (sel === '[hidden]') return o.hidden ? { hidden: true } : null;
    return null;
  };
  return node;
}

test('焦点：触发元素还能聚焦就回到它自己', () => {
  globalThis.document = { body: { contains: function () { return true; } } };
  const t = el({ id: 'ladder' });
  assert.equal(S.focusTarget(t), t);
});

test('焦点：触发元素在已关闭的弹窗里，回到同一张卡的按钮', () => {
  const inLightbox = el({ id: 'ladder', inDialog: true, open: false });
  const card = el({ id: 'ladder' });
  const other = el({ id: 'one-line' });
  globalThis.document = {
    body: { contains: function () { return true; } },
    querySelectorAll: function () { return [other, inLightbox, card]; }
  };
  assert.equal(S.focusTarget(inLightbox), card);
  /* 弹窗还开着时不动 */
  const openBox = el({ id: 'ladder', inDialog: true, open: true });
  assert.equal(S.focusTarget(openBox), openBox);
  /* 找不到同一张卡就不乱聚焦 */
  globalThis.document = { body: { contains: function () { return true; } }, querySelectorAll: function () { return [other]; } };
  assert.equal(S.focusTarget(inLightbox), null);
  /* 没有 data-id 的触发元素也不乱找 */
  const noId = el({ inDialog: true, open: false });
  assert.equal(S.focusTarget(noId), null);
  assert.equal(S.focusTarget(null), null);
});

test('焦点：触发元素被禁用、隐藏或已脱离页面时也不聚焦它', () => {
  const card = el({ id: 'ladder' });
  const doc = function (nodes) {
    return { body: { contains: function (n) { return !n.detached; } }, querySelectorAll: function () { return nodes; } };
  };
  globalThis.document = doc([card]);
  assert.equal(S.focusTarget(el({ id: 'ladder', disabled: true })), card);
  assert.equal(S.focusTarget(el({ id: 'ladder', hidden: true })), card);
  const gone = el({ id: 'ladder' });
  gone.detached = true;
  globalThis.document = doc([card, gone]);
  assert.equal(S.focusTarget(gone), card);
});

/* ---------- 5. 弹窗里的状态行有样式，且不是 display:none ---------- */
test('.share-note 有和 .share-hint 协调的样式', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css', 'share.css'), 'utf8');
  const rule = /\.share-note\s*\{([^}]*)\}/.exec(css);
  assert.ok(rule, '有 .share-note 规则');
  assert.ok(/font-size:\s*13px/.test(rule[1]), '和 .share-hint 同一字号');
  assert.ok(/max-width:\s*46em/.test(rule[1]), '和 .share-hint 同一宽度');
  assert.ok(!/display:\s*none/.test(rule[1]));
  assert.ok(/\.share-note:empty/.test(css), '空的时候不留空隙，但不能用 display:none');
  const empty = /\.share-note:empty\s*\{([^}]*)\}/.exec(css);
  assert.ok(!/display:\s*none/.test(empty[1]));
});

/* ---------- 6. 静态兜底文案和 i18n 一致 ---------- */
test('index.html 的查仓库隐私提示和 i18n 一致，不再说「不上传」', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = /<p class="note" data-i18n="lookup\.privacy">([^<]+)<\/p>/.exec(html);
  assert.ok(m, '找得到那句静态文案');
  assert.equal(m[1], I.zh.lookup.privacy);
  assert.ok(!m[1].includes('不上传'));
  assert.ok(m[1].startsWith('仅检查公开仓库。点击后浏览器会向 GitHub 请求所填项目。'));
});

/* ---------- 7. 引用文字带公告链接 ---------- */
test('引用文字导出带公告原文链接，中英文一致', () => {
  const P = require(path.join(ROOT, 'js', 'participate.js'));
  ['zh', 'en'].forEach((lang) => {
    const D = I[lang];
    assert.equal(D.participate.quote.srcUrl, ANN, lang);
    const text = P.quoteText(D, { site: 'https://piracola.github.io/no-claude/' });
    assert.ok(text.includes(ANN), lang + ' 文字里没有公告链接');
    assert.ok(text.includes(D.pass.quoteBy), lang + ' 缺作者和日期');
    assert.ok(text.includes(D.pass.quote), lang + ' 缺原文');
    /* 链接紧跟在「公告原文 · 作者」那一行后面 */
    const lines = text.split('\n');
    const at = lines.indexOf(ANN);
    assert.ok(at > 0 && lines[at - 1].includes(D.pass.quoteBy), lang);
  });
  /* 和站内「公告原文」那一行用的是同一个地址 */
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const link = /<a[^>]*href="(https:\/\/www\.anthropic\.com\/news\/expanding-safeguards-ai-research)"[^>]*data-i18n="(hero\.quoteLink|pass\.sourceLink)"/.exec(html);
  assert.ok(link, '站内有公告原文链接');
  assert.equal(link[1], ANN);
  /* 海报图片上放不了可点链接，保持现状 */
  const model = P.quoteModel(I.zh, { lang: 'zh', site: '' });
  assert.ok(!model.blocks.some((b) => String(b.text).includes(ANN)));
});
