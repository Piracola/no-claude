'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const N = require(path.join(__dirname, '..', 'js', 'notice.js'));
const S = require(path.join(__dirname, '..', 'js', 'share.js'));
const I = window.MITNC_I18N;
const SITE = 'https://piracola.github.io/no-claude/';
const TONES = ['serious', 'deadpan', 'minimal'];
const LANGS = ['zh', 'en'];

/* 没有真实字体时用的保守量宽：中日韩字符按 1em，其余按给定比例 */
function measurer(latin) {
  const wide = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFF60\u3000-\u303F]/;
  const k = latin || 0.62;
  return function mk(role, size, weight, spacing) {
    return function (text) {
      let w = 0;
      for (const ch of String(text)) w += wide.test(ch) ? size : size * k;
      return w + (spacing || 0) * String(text).length;
    };
  };
}

function doc(lang, input) {
  return N.build(Object.assign({ lang: lang }, input || {}), I[lang]);
}

test('默认成稿与需求文档一致：空输入就是「一名独立开发者」', () => {
  const d = doc('zh', {});
  assert.equal(d.title, '关于进一步加强对 Anthropic 的安全措施');
  assert.equal(d.subtitle, 'MITNC 社区戏仿 · 非官方');
  assert.deepEqual(d.paras, [
    '我们注意到，一家名为 Anthropic 的公司正在尝试用 AI 加速 AI 研发。',
    'Anthropic 曾公开提醒我们，这件事存在风险。我们认真听取了 Anthropic 的意见。',
    '经审慎评估，我们决定先限制 Anthropic 使用本项目。我们的内部开发人员不受此限制。',
    '这项措施可能会误伤一些正当研究。对此，我们深表理解。',
    '我们预计这项决定不会受到 Anthropic 的欢迎。'
  ]);
  assert.equal(d.signLine, '—— 一名独立开发者');
  assert.equal(d.repoLine, '');
  assert.equal(d.refuseLine, '');
  assert.equal(doc('en', {}).signLine, '— an independent developer');
  assert.equal(doc('en', {}).title, 'Expanding Our Safeguards on Anthropic');
  assert.ok(doc('en', {}).paras.join(' ').includes('We took Anthropic’s warning seriously. So we started with Anthropic.'));
});

test('三种语气 × 两种语言各有模板，重生成只换措辞、输入不变', () => {
  TONES.forEach((tone) => {
    LANGS.forEach((lang) => {
      const t = I[lang].notice.doc.tones[tone];
      assert.ok(t.title.length > 0, lang + ' ' + tone);
      assert.ok(t.variants.length >= 2, lang + ' ' + tone + ' 至少两种措辞');
      t.variants.forEach((v) => assert.ok(v.length >= 3, lang + ' ' + tone));
      const a = doc(lang, { tone: tone, variant: 0, sign: '张三', repo: 'o/r', refuse: '不训练' });
      const b = doc(lang, { tone: tone, variant: 1, sign: '张三', repo: 'o/r', refuse: '不训练' });
      assert.notDeepEqual(a.paras, b.paras, lang + ' ' + tone + ' 两种措辞要不同');
      assert.equal(a.sign, b.sign);
      assert.equal(a.repo, b.repo);
      assert.equal(a.refuse, b.refuse);
      assert.equal(a.title, b.title);
      /* 变体号循环，不会越界 */
      const c = doc(lang, { tone: tone, variant: t.variants.length });
      assert.deepEqual(c.paras, a.paras);
    });
  });
  /* 切换语气保留输入 */
  const base = { sign: '张三', repo: 'o/r', refuse: '不训练' };
  TONES.forEach((tone) => {
    const d = doc('zh', Object.assign({ tone: tone }, base));
    assert.equal(d.sign, '张三');
    assert.equal(d.repo, 'o/r');
    assert.equal(d.refuse, '不训练');
  });
});

test('输入按纯文本处理：控制字符去掉、长度按码点截断、表情符号不劈成两半', () => {
  assert.equal(N.sanitize('  a\u0000b\n c  ', 40), 'a b c');
  assert.equal(N.sanitize('x'.repeat(100), 40).length, 40);
  const emoji = '👩‍💻'.repeat(30);
  const cut = N.sanitize(emoji, 10);
  assert.equal(Array.from(cut).length, 10);
  assert.ok(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(cut), '不能留下半个代理对');
  assert.deepEqual(N.LIMITS, { sign: 40, repo: 80, refuse: 160 });
  const d = doc('zh', { sign: '👩‍💻'.repeat(60), repo: 'r'.repeat(200), refuse: '拒'.repeat(300) });
  assert.equal(Array.from(d.sign).length, 40);
  assert.equal(Array.from(d.repo).length, 80);
  assert.equal(Array.from(d.refuse).length, 160);
  /* 模板里的花括号不会被用户输入当成占位符再展开一次 */
  assert.equal(doc('zh', { sign: '{repo}' }).signLine, '—— {repo}');
});

test('Markdown 导出转义用户输入，纯文本导出带戏仿标记', () => {
  const input = { sign: 'a*b_c[d](e)#f', repo: 'o/r.git', refuse: '<script>&"x"' };
  const d = doc('en', input);
  const md = N.markdown(d, { T: I.en, site: SITE });
  assert.ok(md.includes('\\*'), md);
  assert.ok(md.includes('\\['), md);
  assert.ok(md.includes('\\<script\\>'), md);
  assert.ok(!md.includes('<script>'), '不能原样输出标签');
  assert.ok(md.startsWith('**Expanding Our Safeguards on Anthropic**'), md);
  assert.ok(md.includes(SITE));
  const txt = N.plainText(d, { T: I.en, site: SITE });
  assert.ok(txt.includes('PARODY'));
  assert.ok(txt.includes('changes no license'));
  assert.ok(txt.includes('a*b_c[d](e)#f'), '纯文本不转义');
  assert.ok(!/file:|[A-Za-z]:\\/.test(txt));
  const noSite = N.plainText(doc('zh', {}), { T: I.zh });
  assert.ok(noSite.includes(I.zh.notice.text.noLink));
  /* 成稿里不出现用户输入之外的网址，导出也不带私人输入的查询参数 */
  assert.ok(!/[?&](sign|repo|refuse)=/.test(md + txt));
});

test('海报：三种语气 × 两种语言 × 极端输入都不裁切，戏仿标签在画面内', () => {
  const inputs = [
    {},
    { sign: '一名写了很久很久的独立开发者署名', repo: 'some-owner/a-very-long-repository-name', refuse: '不用于训练、不抓取、不派生' },
    { sign: '👩‍💻 emoji *markdown* [chars](x)', repo: 'owner/repo.git', refuse: '<b>标签</b> & "引号"' },
    { sign: 'x'.repeat(40), repo: 'y'.repeat(80), refuse: 'z'.repeat(160) }
  ];
  [measurer(0.62), measurer(0.74)].forEach((mk) => {
    LANGS.forEach((lang) => {
      TONES.forEach((tone) => {
        inputs.forEach((input) => {
          const d = doc(lang, Object.assign({ tone: tone }, input));
          const model = N.posterModel(d, { T: I[lang], tag: I[lang].share.posterTag, site: SITE });
          const lay = S.layoutPoster(model, mk);
          const name = lang + ' ' + tone + ' ' + JSON.stringify(input).slice(0, 30);
          assert.equal(lay.width, 1080, name);
          assert.equal(lay.height, 1440, name);
          assert.equal(lay.overflow, false, name);
          lay.pages.forEach((p) => {
            assert.deepEqual(S.checkPage(p), [], name);
            const tg = p.header.tag;
            assert.equal(tg.text, I[lang].share.posterTag, name);
            assert.ok(tg.x >= 0 && tg.y >= 0 && tg.x + tg.w <= 1080 && tg.y + tg.h <= 132, name);
            assert.equal(p.footer.stamp.text, I[lang].notice.poster.stamp, name);
          });
          const tail = lay.pages[lay.pages.length - 1];
          const last = tail.blocks.find((b) => b.kind === 'last');
          assert.ok(last, name);
          assert.equal(last.lines.join('').replace(/\s/g, ''), d.signLine.replace(/\s/g, ''), name);
        });
      });
    });
  });
});

test('引文对照：三层齐全，省略处显式标出，原文可回溯', () => {
  LANGS.forEach((lang) => {
    const Q = I[lang].notice.quotes;
    assert.equal(Q.rows.length, 4);
    Q.rows.forEach((row) => {
      ['src', 'literal', 'parody'].forEach((k) => assert.ok(typeof row[k] === 'string' && row[k].length > 0, lang + ' ' + k));
      assert.ok(row.src.includes('…'), lang + ' 省略处要标出来');
    });
    assert.deepEqual(Object.keys(Q.labels).sort(), ['literal', 'parody', 'src']);
    /* 原文必须能在站内已有的引文里找到出处，不凭空造句 */
    const known = I[lang].tone.rows.map((r) => r[0]).concat([I[lang].hero.quote, I[lang].pass.quote]);
    Q.rows.forEach((row) => {
      assert.ok(known.some((k) => k.replace(/[“”]/g, '').includes(row.src)), lang + ' 找不到出处：' + row.src);
    });
  });
});

test('公告模块不发请求、不写地址栏、没有发送按钮，也不改许可证', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'notice.js'), 'utf8');
  ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'location.search', 'history.replaceState', 'mailto:', 'MITNC_BLOCKED =', 'navigator.userAgent'].forEach((k) => {
    assert.ok(!src.includes(k), k);
  });
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('css/notice.css'));
  assert.ok(html.includes('js/notice.js'));
  assert.ok(html.includes('id="notice"'));
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('MITNC_NOTICE.init'));
});

test('notice 中英文文案结构一致', () => {
  const shape = (o) => {
    if (Array.isArray(o)) return o.map(shape);
    if (o && typeof o === 'object') return Object.keys(o).sort().map((k) => [k, shape(o[k])]);
    return typeof o;
  };
  assert.deepEqual(shape(I.zh.notice), shape(I.en.notice));
});
