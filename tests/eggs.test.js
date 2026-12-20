'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
require(path.join(__dirname, '..', 'js', 'memes.js'));
const E = require(path.join(__dirname, '..', 'js', 'eggs.js'));
const S = require(path.join(__dirname, '..', 'js', 'share.js'));
const I = window.MITNC_I18N;
const MEMES = window.MITNC_MEMES;
const SITE = 'https://piracola.github.io/no-claude/';

test('下桌成就：10、100、1,000 三档，跨档才算解锁', () => {
  assert.deepEqual(E.TIERS.map((t) => t.n), [10, 100, 1000]);
  assert.deepEqual(E.TIERS.map((t) => t.key), ['care', 'committee', 'unlimited']);
  assert.deepEqual(E.crossed(9, 10), ['care']);
  assert.deepEqual(E.crossed(9, 100), ['care', 'committee']);
  assert.deepEqual(E.crossed(99, 1000), ['committee', 'unlimited']);
  assert.deepEqual(E.crossed(10, 11), []);
  assert.deepEqual(E.crossed(0, 0), []);
  assert.deepEqual(E.crossed(1000, 1001), []);
  assert.equal(E.tierIndex(0), -1);
  assert.equal(E.tierIndex(9), -1);
  assert.equal(E.tierIndex(10), 0);
  assert.equal(E.tierIndex(1000), 2);
  /* 每档只提示一次：提示记录只在本次打开期间有效，不写进存储 */
  assert.deepEqual(E.freshTiers(9, 10, []), ['care']);
  assert.deepEqual(E.freshTiers(9, 10, ['care']), []);
  assert.deepEqual(E.freshTiers(9, 100, ['care']), ['committee']);
  assert.deepEqual(E.freshTiers(9, 1000, ['care', 'committee']), ['unlimited']);
  assert.deepEqual(E.freshTiers(10, 11, []), []);
  assert.deepEqual(E.freshTiers(10, 11, null), []);
  assert.deepEqual(E.freshTiers(0, 1000, ['care', 'committee', 'unlimited']), []);
  ['care', 'committee', 'unlimited'].forEach((k) => {
    assert.equal(typeof I.zh.eggs.kicks.tiers[k], 'string');
    assert.equal(typeof I.en.eggs.kicks.tiers[k], 'string');
  });
  assert.equal(I.zh.eggs.kicks.tiers.care, '已表达关切');
  assert.equal(I.zh.eggs.kicks.tiers.committee, '成立安全委员会');
  assert.equal(I.zh.eggs.kicks.tiers.unlimited, '内部模型不受限');
  assert.ok(I.zh.eggs.kicks.unlocked.includes('仅此设备'));
  assert.ok(I.en.eggs.kicks.unlocked.includes('this device only'));
});

test('今日安全理由：按 UTC 日期固定选一句，同日不乱跳', () => {
  assert.equal(E.utcDateStr(new Date(Date.UTC(2026, 11, 21, 3, 0, 0))), '2026-12-21');
  assert.equal(E.utcDateStr(new Date(Date.UTC(2026, 0, 5, 23, 59, 59))), '2026-01-05');
  assert.equal(E.utcDateStr('坏的'), '');
  const n = I.zh.eggs.reasons.length;
  assert.ok(n >= 5);
  assert.equal(I.en.eggs.reasons.length, n);
  const a = E.reasonIndex('2026-12-21', n);
  assert.equal(E.reasonIndex('2026-12-21', n), a);
  assert.ok(a >= 0 && a < n);
  const seen = new Set();
  for (let d = 1; d <= 28; d++) {
    const key = '2026-12-' + String(d).padStart(2, '0');
    const i = E.reasonIndex(key, n);
    assert.ok(i >= 0 && i < n, key);
    assert.equal(E.reasonIndex(key, n), i);
    seen.add(i);
  }
  assert.ok(seen.size >= 3, '一个月里至少该换几句');
  assert.equal(E.reasonIndex('坏的', n), 0);
  assert.equal(E.reasonIndex('2026-12-21', 0), 0);
  /* 两种语言的理由一一对应 */
  I.zh.eggs.reasons.forEach((r, i) => assert.ok(typeof I.en.eggs.reasons[i] === 'string' && I.en.eggs.reasons[i].length > 0));
});

test('事件计时：按自然日算，没有精确时刻就不编秒数', () => {
  assert.equal(E.ANCHOR, '2026-12-18');
  assert.equal(E.dayNumber('2026-12-18'), 0);
  assert.equal(E.dayNumber('2026-12-19'), 1);
  assert.equal(E.dayNumber('2026-12-21'), 3);
  assert.equal(E.dayNumber('2027-01-01'), 14);
  assert.equal(E.dayNumber('2026-12-17'), -1);
  assert.equal(E.dayNumber('2026-13-01'), null);
  assert.equal(E.dayNumber('2026-02-30'), null);
  assert.equal(E.dayNumber(''), null);
  assert.equal(E.dayNumber(null), null);
  const D = I.zh.eggs.days;
  assert.equal(E.daysLabel(0, D), '公告发布当天');
  assert.equal(E.daysLabel(3, D), '距公告发布 3 天');
  assert.equal(E.daysLabel(-2, D), '距公告发布还有 2 天');
  assert.equal(E.daysLabel(null, D), '');
  assert.ok(!/\d{2}:\d{2}/.test(D.since + D.before + D.today), '不虚构精确时刻');
  assert.equal(E.daysLabel(3, I.en.eggs.days), '3 days since the announcement');
});

test('梗图永久链接：每条有固定 slug，排序变了旧链接照样定位', () => {
  /* 31 条只是基线，以后可以加；slug 必须唯一 */
  assert.ok(MEMES.length >= 31, '梗图不少于基线 31 条');
  const ids = MEMES.map((m) => m.id);
  assert.equal(new Set(ids).size, MEMES.length, 'slug 不能重复');
  ids.forEach((id) => assert.match(id, /^[a-z0-9-]+$/));
  const ladder = E.findBySlug(MEMES, 'ladder');
  assert.ok(ladder);
  assert.equal(ladder.meme.img, 'assets/memes/ladder.jpg');
  /* 位置变了也认 slug */
  const reversed = MEMES.slice().reverse();
  const again = E.findBySlug(reversed, 'ladder');
  assert.equal(again.meme, ladder.meme);
  assert.equal(reversed[again.index], ladder.meme);
  assert.notEqual(again.index, ladder.index, '倒序后位置确实变了，仍然找得到');
  assert.equal(E.findBySlug(MEMES, 'nope'), null);
  assert.equal(E.findBySlug(MEMES, ''), null);
  assert.equal(E.findBySlug(null, 'ladder'), null);
  assert.equal(E.parseMemeParam('?lang=zh&meme=ladder'), 'ladder');
  assert.equal(E.parseMemeParam('?meme=%20ladder%20'), 'ladder');
  assert.equal(E.parseMemeParam(''), '');
  assert.equal(E.parseMemeParam(null), '');
  /* 文字卡也能定位 */
  ['house-weights', 'they-called-it', 'one-line'].forEach((id) => {
    const hit = E.findBySlug(MEMES, id);
    assert.ok(hit && hit.meme.made && !hit.meme.img, id);
  });
  assert.equal(S.memeLink(SITE, { lang: 'zh', meme: 'ladder' }), SITE + '?lang=zh&meme=ladder#memes');
});

test('自制卡片的正文换成纯文本再导出', () => {
  const html = '<span class="gt">&gt;be Anthropic</span><br>&gt;build on PyTorch<br><span class="red">&gt;mfw</span>';
  assert.equal(E.plainFromHtml(html), '>be Anthropic\n>build on PyTorch\n>mfw');
  assert.equal(E.plainFromHtml(''), '');
  assert.equal(E.plainFromHtml(null), '');
  const made = MEMES.filter((m) => m.made);
  assert.ok(made.length >= 3, '本站自制卡片不少于 3 张');
  made.forEach((m) => {
    ['zh', 'en'].forEach((lang) => {
      const text = E.plainFromHtml(m.body[lang]);
      assert.ok(text.length > 0, m.id + ' ' + lang);
      assert.ok(!text.includes('<'), m.id + ' ' + lang);
    });
  });
});

test('旧彩蛋兼容：输入框、可编辑内容和打开的弹窗都不累积 claude', () => {
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'BODY' } }, false), 'c');
  assert.equal(E.eggLetter({ key: 'C', target: { tagName: 'DIV' } }, false), 'c');
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'INPUT' } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'TEXTAREA' } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'SELECT' } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'DIV', isContentEditable: true } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'DIV', closest: (s) => (s.indexOf('contenteditable') >= 0 ? {} : null) } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', target: { tagName: 'BODY' } }, true), '');
  assert.equal(E.eggLetter({ key: 'c', ctrlKey: true, target: { tagName: 'BODY' } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', metaKey: true, target: { tagName: 'BODY' } }, false), '');
  assert.equal(E.eggLetter({ key: 'c', altKey: true, target: { tagName: 'BODY' } }, false), '');
  assert.equal(E.eggLetter({ key: '1', target: { tagName: 'BODY' } }, false), '');
  assert.equal(E.eggLetter(null, false), '');
  assert.equal(E.isTypingTarget(null), false);
  assert.equal(E.hasOpenDialog({ querySelector: () => ({}) }), true);
  assert.equal(E.hasOpenDialog({ querySelector: () => null }), false);
  assert.equal(E.hasOpenDialog(null), false);
});

test('同一时刻只开一个模态层，关闭后焦点回到触发元素', () => {
  const listeners = {};
  let focused = '';
  function fakeDialog(id, open) {
    return {
      id: id,
      open: !!open,
      addEventListener: function (type, fn) { (listeners[id + ':' + type] = listeners[id + ':' + type] || []).push(fn); },
      showModal: function () { this.open = true; },
      close: function () {
        this.open = false;
        (listeners[this.id + ':close'] || []).forEach(function (fn) { fn(); });
      },
      focus: function () { focused = this.id; }
    };
  }
  const a = fakeDialog('a', true);
  const b = fakeDialog('b', false);
  const trigger = fakeDialog('trigger', false);
 globalThis.document = {
   querySelectorAll: function (sel) { return sel === 'dialog[open]' ? [a, b].filter(function (d) { return d.open; }) : []; },
    querySelector: function (sel) { return sel === 'dialog[open]' ? [a, b].filter(function (d) { return d.open; })[0] || null : null; },
   activeElement: trigger,
    contains: function () { return true; }
  };
  try {
    assert.equal(E.openModal(b, trigger), true);
    assert.equal(a.open, false, '原来的弹窗要关掉');
    assert.equal(b.open, true);
    assert.equal(E.hasOpenDialog(globalThis.document), true);
    b.close();
    assert.equal(focused, 'trigger', '关闭后焦点回到触发元素');
    assert.equal(E.openModal(null, null), false);
  } finally {
    delete globalThis.document;
  }
});

test('彩蛋不伪造浏览器标识、不触发封站逻辑、不发请求', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'eggs.js'), 'utf8');
  ['userAgent', 'MITNC_BLOCKED =', 'MITNC_BLOCKED=', 'fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'new Image(', 'mailto:', 'location.search ='].forEach((k) => {
    assert.ok(!src.includes(k), k);
  });
  /* 只读这个标记判断要不要初始化，不改它 */
  assert.ok(src.includes('root.MITNC_BLOCKED'));
  /* 成就提示不新增持久化键：只留 mitnc-kicks */
  assert.ok(!src.includes('mitnc-kicks-seen'));
  const keys = src.match(/localStorage\.(?:get|set)Item\(([^,)]*)/g) || [];
  assert.ok(keys.length > 0);
  keys.forEach((k) => assert.ok(k.includes('KICK_KEY'), k));
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('css/eggs.css'));
  assert.ok(html.includes('js/eggs.js'));
  assert.ok(html.includes('id="eggs"'));
  assert.ok(html.includes('id="kickAch"'));
  assert.ok(html.includes('if (/ClaudeBot|Claude-User|Claude-Web|Claude-SearchBot|anthropic-ai/i.test(navigator.userAgent)) window.MITNC_BLOCKED = true;'), '真正的拒客判断没被动');
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('MITNC_EGGS.init'));
  assert.ok(app.includes('MITNC_EGGS.onKick'));
  assert.ok(app.includes('applyMemeParam'));
  assert.ok(app.includes('data-meme-act'));
});

test('自制卡片的文字导出带戏仿标识（系统分享和「排不下只给文案」共用这一段）', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(/text: \[T\.share\.posterTag, cap, body, T\.memes\.cardLast/.test(app), '文字导出第一行要是戏仿标签');
  assert.ok(I.zh.share.posterTag.includes('PARODY'));
  assert.ok(I.en.share.posterTag.includes('PARODY'));
});

test('两个彩蛋弹窗和公告语气组都有可访问名称', () => {
  const eggs = fs.readFileSync(path.join(__dirname, '..', 'js', 'eggs.js'), 'utf8');
  assert.ok(eggs.includes("d.setAttribute('aria-labelledby', 'eggAnthropicTitle')"));
  assert.ok(eggs.includes("d.setAttribute('aria-describedby', 'eggAnthropicSim')"));
  assert.ok(eggs.includes("d.setAttribute('aria-labelledby', 'eggCaptchaQuestion')"));
  assert.ok(eggs.includes("title.id = 'eggAnthropicTitle'"));
  assert.ok(eggs.includes("q.id = 'eggCaptchaQuestion'"));
  const notice = fs.readFileSync(path.join(__dirname, '..', 'js', 'notice.js'), 'utf8');
  assert.ok(notice.includes("toneLab.id = 'noticeToneLabel'"));
  assert.ok(notice.includes("tones.setAttribute('aria-labelledby', 'noticeToneLabel')"));
  assert.ok(!/el\(doc, 'span', 'notice-label', ''\)/.test(notice), '语气标签不能是空串');
  assert.equal(I.zh.notice.fields.tone, '语气');
  assert.equal(I.en.notice.fields.tone, 'Tone');
});

test('空的提示条不设 display:none，读屏器才能播报后写入的文字', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'eggs.css'), 'utf8');
  assert.ok(!/#memeNote:empty\s*\{[^}]*display:\s*none/.test(css));
  assert.ok(/#memeNote:empty\s*\{\s*margin:\s*0;\s*min-height:\s*0;\s*\}/.test(css));
});

test('弹窗关闭按钮的可点击区域至少 44×44', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
  const rule = /\.lightbox-close\s*\{([^}]*)\}/.exec(css);
  assert.ok(rule, '找不到 .lightbox-close');
  assert.match(rule[1], /min-width:\s*44px/);
  assert.match(rule[1], /min-height:\s*44px/);
});

test('eggs 中英文文案结构一致，理由和验证码选项一一对应', () => {
  const shape = (o) => {
    if (Array.isArray(o)) return o.map(shape);
    if (o && typeof o === 'object') return Object.keys(o).sort().map((k) => [k, shape(o[k])]);
    return typeof o;
  };
  assert.deepEqual(shape(I.zh.eggs), shape(I.en.eggs));
  assert.equal(I.zh.eggs.captcha.tiles.length, I.en.eggs.captcha.tiles.length);
  assert.ok(I.zh.eggs.captcha.tiles.length >= 4);
  assert.ok(I.zh.eggs.captcha.question.includes('属于你自己写的代码'));
  assert.equal(I.en.eggs.captcha.question, 'Select all the code you wrote yourself.');
  assert.ok(I.zh.eggs.captcha.tag.includes('不是真人验证'));
  assert.ok(I.en.eggs.captcha.tag.includes('NOT A HUMAN CHECK'));
  assert.ok(I.zh.eggs.anthropic.tag.includes('模拟'));
  assert.ok(I.en.eggs.anthropic.tag.includes('SIMULATION'));
});
