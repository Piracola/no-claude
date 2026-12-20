'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const P = require(path.join(__dirname, '..', 'js', 'pass.js'));
const I = window.MITNC_I18N;

test('身份只有两种，默认外部用户', () => {
  assert.deepEqual(P.BADGES, ['public', 'internal']);
  const s = P.createState();
  assert.equal(s.badge, 'public');
  assert.equal(s.safety, false);
  assert.equal(P.parseBadge('internal'), 'internal');
  assert.equal(P.parseBadge('nope'), 'public');
  assert.equal(P.setBadge(s, 'nope'), false);
});

test('切换过两种身份后收尾才出现', () => {
  const s = P.createState();
  assert.equal(P.codaReady(s), false);
  assert.equal(P.setBadge(s, 'internal'), true);
  assert.equal(P.codaReady(s), true);
  assert.equal(P.setBadge(s, 'internal'), false);
});

test('全站安全模式默认关闭；开启且为外部身份时才遮挡，内部身份恢复内容', () => {
  const s = P.createState();
  assert.equal(P.shouldVeil(s), false);
  assert.equal(P.setSafety(s, true), true);
  assert.equal(P.shouldVeil(s), true);
  P.setBadge(s, 'internal');
  assert.equal(P.shouldVeil(s), false);
  P.setBadge(s, 'public');
  assert.equal(P.shouldVeil(s), true);
  assert.equal(P.setSafety(s, false), true);
  assert.equal(P.shouldVeil(s), false);
});

test('遮挡范围是演示区之外的主要内容', () => {
  const el = (id) => ({ id, children: [] });
  const why = { id: 'why', children: [el('head'), el('pass'), el('timeline'), el('bench')] };
  const main = { children: [el('review'), el('stats'), why, el('list')] };
  const foot = { id: 'foot' };
  const doc = {
    querySelector: (s) => (s === 'main' ? main : null),
    querySelectorAll: (s) => (s === '.foot' ? [foot] : [])
  };
  assert.deepEqual(P.collectRegions(doc).map((n) => n.id), ['review', 'stats', 'head', 'timeline', 'bench', 'list', 'foot']);
});

test('换工牌文案与需求文档一致', () => {
  assert.equal(I.zh.pass.question, '能帮我改进这个用于大语言模型预训练的分词器吗？');
  assert.equal(I.zh.pass.coda, '问题没变。风险没变。工牌变了。');
  assert.equal(I.en.pass.coda, 'Same question. Same risk. Different badge.');
  assert.equal(I.zh.pass.reply.public, '为了安全，已为你回退到较早的模型。');
  assert.equal(I.zh.pass.reply.internal, '欢迎回来。刚才提到的风险已经认出了你的工牌。');
  assert.equal(I.zh.pass.quote, '“Our internal research models do not have these limits…”');
  assert.equal(I.zh.pass.veil, '为了安全，内容已隐藏');
  for (const lang of ['zh', 'en']) {
    for (const b of P.BADGES) {
      assert.equal(typeof I[lang].pass.status[b], 'string');
      assert.equal(typeof I[lang].pass.reply[b], 'string');
      assert.equal(typeof I[lang].pass.badge[b], 'string');
    }
  }
});
