'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const L = require(path.join(__dirname, '..', 'js', 'ladder.js'));
const P = require(path.join(__dirname, '..', 'js', 'pass.js'));
const I = window.MITNC_I18N;
const LANGS = ['zh', 'en'];
const FIELDS = ['who', 'when', 'what', 'open', 'paper', 'code', 'weights'];

test('节点顺序固定，首版不少于六个', () => {
  assert.ok(L.IDS.length >= L.MIN_NODES);
  for (const lang of LANGS) {
    assert.deepEqual(L.order(I[lang]).map((n) => n.id), L.IDS, lang);
  }
});

test('按一手来源里的首次公开年份排序，同年不比较先后', () => {
  for (const lang of LANGS) {
    const nodes = L.order(I[lang]);
    let last = -Infinity;
    for (const n of nodes) {
      assert.match(n.at, /^\d{4}(-\d{2})?$/, lang + ' ' + n.id);
      assert.equal(n.year, n.at.slice(0, 4), lang + ' ' + n.id);
      const key = L.sortKey(n.at);
      assert.ok(Number.isFinite(key), lang + ' ' + n.id);
      assert.ok(key >= last, lang + ' ' + n.id + ' 年份不能倒退');
      last = key;
    }
  }
});

test('每一阶都写全贡献者、首次公开、成果、开放方式、论文、源码、模型权重和一手来源', () => {
  for (const lang of LANGS) {
    const T = I[lang];
    for (const k of FIELDS) assert.equal(typeof T.ladder.fields[k], 'string', lang + ' 字段名 ' + k);
    assert.equal(typeof T.ladder.fields.src, 'string');
    for (const n of L.order(T)) {
      for (const k of ['name', 'sum'].concat(FIELDS)) {
        assert.ok(typeof n[k] === 'string' && n[k].length > 0, lang + ' ' + n.id + ' ' + k);
      }
      assert.ok(Array.isArray(n.src) && n.src.length >= 1, lang + ' ' + n.id + ' 至少一条一手来源');
      for (const s of n.src) {
        assert.ok(typeof s.label === 'string' && s.label.length > 0, lang + ' ' + n.id + ' 来源名称');
        assert.match(s.url, /^https:\/\//, lang + ' ' + n.id + ' 来源地址');
      }
    }
  }
});

test('中英节点一一对应，排序时间和来源地址一致', () => {
  const zh = L.order(I.zh);
  const en = L.order(I.en);
  assert.equal(zh.length, en.length);
  zh.forEach((n, i) => {
    assert.equal(n.id, en[i].id);
    assert.equal(n.at, en[i].at);
    assert.equal(n.year, en[i].year);
    assert.deepEqual(n.src.map((s) => s.url), en[i].src.map((s) => s.url));
  });
});

test('史实、作者判断、虚构对白三种标签在两种语言里都有', () => {
  for (const lang of LANGS) {
    const g = I[lang].ladder.legend;
    for (const k of ['fact', 'commentary', 'parody']) {
      assert.ok(typeof g[k] === 'string' && g[k].length > 0, lang + ' ' + k);
    }
    assert.ok(I[lang].ladder.legendNote.length > 0);
    assert.ok(I[lang].ladder.order.length > 0);
    assert.ok(I[lang].ladder.noStack.length > 0);
  }
});

test('栏杆上下的台词、标题和结尾入口与需求文档一致', () => {
  assert.equal(I.zh.ladder.title, '谁造了这架梯子？');
  assert.equal(I.en.ladder.title, 'Who built the ladder?');
  assert.equal(I.zh.ladder.gate.line, '这梯子太危险了，不能共享。');
  assert.equal(I.zh.ladder.gate.reply, '这梯子是我们造的。');
  assert.equal(I.en.ladder.gate.line, 'This ladder is too dangerous to share.');
  assert.equal(I.en.ladder.gate.reply, 'We built this ladder.');
  assert.equal(I.zh.ladder.exits.review, '回到审批台');
  assert.equal(I.zh.ladder.exits.list, '查看真实名单');
  assert.ok(I.en.ladder.exits.review.length > 0 && I.en.ladder.exits.list.length > 0);
  for (const lang of LANGS) {
    const g = I[lang].ladder.gate;
    for (const b of L.BADGES) {
      assert.ok(typeof g.badge[b] === 'string' && g.badge[b].length > 0, lang + ' ' + b);
      assert.ok(typeof g.status[b] === 'string' && g.status[b].length > 0, lang + ' ' + b);
    }
  }
});

test('没有一手证据就不把任何一阶写成 Claude 的技术栈', () => {
  for (const lang of LANGS) {
    for (const n of L.order(I[lang])) {
      assert.ok(!/claude/i.test(n.name + n.sum + n.what), lang + ' ' + n.id);
    }
  }
});

test('搭梯子每次多一阶，搭好的不退回', () => {
  const s = L.createState();
  assert.equal(s.built, 0);
  assert.equal(L.complete(s), false);
  assert.equal(L.nextRung(s), true);
  assert.equal(s.built, 1);
  assert.equal(L.buildTo(s, 1), false);
  assert.equal(L.buildTo(s, 0), false);
  assert.equal(s.built, 1);
  assert.equal(L.buildTo(s, 4), true);
  assert.equal(s.built, 4);
  assert.equal(L.buildTo(s, 99), true);
  assert.equal(s.built, L.IDS.length);
  assert.equal(L.complete(s), true);
  assert.equal(L.nextRung(s), false);
  assert.equal(L.buildTo(s, -3), false);
  const short = L.createState();
  L.buildTo(short, 99, 3);
  assert.equal(short.built, 3);
  assert.equal(L.complete(short, 3), true);
});

test('到顶的栏杆：外部身份止步，内部身份通行', () => {
  const s = L.createState();
  assert.equal(s.badge, 'public');
  assert.equal(L.gateAllows('public'), false);
  assert.equal(L.gateAllows('internal'), true);
  assert.equal(L.gateAllows('nope'), false);
  assert.equal(L.setBadge(s, 'internal'), true);
  assert.equal(s.badge, 'internal');
  assert.equal(L.setBadge(s, 'internal'), false);
  assert.equal(L.setBadge(s, 'nope'), false);
  assert.equal(s.badge, 'internal');
});

test('来源地址只认 https', () => {
  assert.equal(L.safeUrl('https://arxiv.org/abs/1706.03762'), 'https://arxiv.org/abs/1706.03762');
  assert.equal(L.safeUrl('http://example.com'), '#');
  assert.equal(L.safeUrl('javascript:alert(1)'), '#');
  assert.equal(L.safeUrl(''), '#');
  assert.equal(L.safeUrl(null), '#');
});

test('pass.js 追加的公开方法：没初始化时不改状态，原有接口都在', () => {
  assert.equal(P.isReady(), false);
  assert.equal(P.getBadge(), 'public');
  assert.equal(P.chooseBadge('internal'), false);
  assert.equal(P.getBadge(), 'public');
  let called = 0;
  const off = P.onBadge(() => { called++; });
  assert.equal(typeof off, 'function');
  assert.equal(called, 0);
  off();
  assert.equal(typeof P.onBadge('not a function'), 'function');
  assert.deepEqual(P.BADGES, ['public', 'internal']);
  assert.equal(P.createState().badge, 'public');
  assert.equal(P.shouldVeil(P.createState()), false);
});
