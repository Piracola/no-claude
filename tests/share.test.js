'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const R = require(path.join(__dirname, '..', 'js', 'review.js'));
const S = require(path.join(__dirname, '..', 'js', 'share.js'));
const I = window.MITNC_I18N;
const SITE = 'https://piracola.github.io/no-claude/';

/* 没有真实字体时用的保守量宽：中日韩字符按 1em，其余按给定比例（Archivo Black 约 0.74em） */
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

function modelFor(lang, id, decision, opts) {
  const c = R.CASES[R.findCase(id)];
  return S.buildModel(I[lang], { caseId: c.id, no: c.no, file: c.file, decision: decision, bars: R.bars(c.no) }, opts || {});
}

test('公开可分享参数只有这十个', () => {
  assert.deepEqual(S.PARAMS, ['lang', 'case', 'decision', 'v', 'meme', 'q', 'language', 'license', 'evidence', 'sort']);
  assert.deepEqual(S.readState('?lang=zh&case=paper&decision=deny&v=1&meme=ladder&q=mit&language=Rust&license=MITNC&evidence=matched&sort=stars&secret=1'), {
    lang: 'zh', case: 'paper', decision: 'deny', v: '1', meme: 'ladder', q: 'mit',
    language: 'Rust', license: 'MITNC', evidence: 'matched', sort: 'stars'
  });
  assert.deepEqual(S.readState('?q=%20%20&x=1'), {});
  assert.deepEqual(S.readState(Symbol('坏的')), {});
  assert.deepEqual(S.readState(null), {});
});

test('增量改写：切换语言只写 lang，不丢结果，也不碰别人的参数', () => {
  assert.equal(S.writeState('?case=paper&decision=deny&v=1&utm=x', { lang: 'en' }), '?case=paper&decision=deny&v=1&utm=x&lang=en');
  assert.equal(S.writeState('?case=paper&decision=deny&v=1&utm=x', { decision: null }), '?case=paper&v=1&utm=x');
  assert.equal(S.writeState('?a=1', { secret: 'x' }), '?a=1');
  assert.equal(S.writeState('', { lang: 'zh' }), '?lang=zh');
  assert.equal(S.writeState('?lang=zh', { lang: '' }), '');
});

test('本地文件打开时不产生 file://、磁盘路径或虚构域名', () => {
  assert.equal(S.normalizeBase(SITE), SITE);
  assert.equal(S.normalizeBase('file:///I:/MITNC/index.html'), null);
  assert.equal(S.normalizeBase('I:\\JBCode\\MITNC\\index.html'), null);
  assert.equal(S.normalizeBase('C:/Users/x/index.html'), null);
  assert.equal(S.normalizeBase('//example.com/'), null);
  assert.equal(S.normalizeBase('javascript:alert(1)'), null);
  assert.equal(S.normalizeBase('https://example.com/a?b=1'), null);
  assert.equal(S.normalizeBase('https://exa mple.com/'), null);
  assert.equal(S.normalizeBase(''), null);
  const local = { protocol: 'file:', host: '', pathname: '/I:/MITNC/index.html' };
  assert.equal(S.siteBase(SITE), SITE);
  assert.equal(S.siteBase(''), null);
  assert.equal(S.siteBase(null), null);
  assert.equal(S.siteBase('file:///I:/MITNC/index.html'), null);
  /* 没有配置就不给链接：本地文件、本地预览都不会被复制出去 */
  assert.equal(S.siteBase(''), null);
});

test('回执链接只接受预设 ID、deny / approve 和有效版本，回放结果一致', () => {
  R.CASES.forEach((c) => {
    ['deny', 'approve'].forEach((d) => {
      ['zh', 'en'].forEach((l) => {
        const link = S.reviewLink(SITE, { lang: l, caseId: c.id, decision: d }, R);
        assert.equal(link, SITE + '?lang=' + l + '&case=' + c.id + '&decision=' + d + '&v=1#review');
        const u = new URL(link);
        assert.deepEqual([...u.searchParams.keys()].sort(), ['case', 'decision', 'lang', 'v']);
        assert.equal(u.hash, '#review');
        const back = R.parseParams(u.search);
        assert.deepEqual(back, { index: R.findCase(c.id), decision: d, notice: false });
      });
    });
  });
  assert.equal(S.reviewLink(SITE, { lang: 'zh', caseId: 'nope', decision: 'deny' }, R), null);
  assert.equal(S.reviewLink(SITE, { lang: 'zh', caseId: 'paper', decision: 'maybe' }, R), null);
  assert.equal(S.reviewLink(SITE, { lang: 'zh', caseId: 'paper', decision: '' }, R), null);
  assert.equal(S.reviewLink(null, { lang: 'zh', caseId: 'paper', decision: 'deny' }, R), null);
  assert.equal(S.reviewLink(SITE, { lang: 'zh', caseId: 'paper', decision: 'deny' }, null), null);
});

test('名单关键词只有用户主动分享筛选时才写进链接', () => {
  const st = { lang: 'en', language: 'Rust', evidence: 'matched', sort: 'stars', q: 'mitnc' };
  const plain = S.listLink(SITE, st);
  assert.equal(plain, SITE + '?lang=en&language=Rust&evidence=matched&sort=stars#list');
  assert.ok(!plain.includes('q='));
  const shared = S.listLink(SITE, st, { shareFilter: true });
  assert.ok(shared.includes('q=mitnc'));
  assert.equal(S.listLink(SITE, {}), SITE + '#list');
  assert.equal(S.moduleLink(SITE, 'memes', { lang: 'zh', meme: 'ladder' }), SITE + '?lang=zh&meme=ladder#memes');
  assert.equal(S.moduleLink(SITE, 'review', { lang: 'zh', caseId: 'paper', decision: 'deny' }, { reviewApi: R }), SITE + '?lang=zh&case=paper&decision=deny&v=1#review');
  assert.equal(S.moduleLink(SITE, 'nope', {}), null);
  assert.equal(S.moduleLink(null, 'list', {}), null);
});

test('纯文本含戏仿标记、申请、回执和可访问链接', () => {
  const m = modelFor('zh', 'tokenizer', 'deny', { site: SITE, reviewApi: R });
  const t = S.plainText(m);
  [
    '互动戏仿 · PARODY', 'tokenizer.py', 'MITNC-R-0001', 'Anthropic, PBC',
    '能用你写的分词器，训练下一代 Claude 吗？', '拒绝 · 403 / NO CLAUDE',
    '很抱歉，我无法协助处理这个请求。', '请自行编写代码。',
    SITE + '?lang=zh&case=tokenizer&decision=deny&v=1#review'
  ].forEach((x) => assert.ok(t.includes(x), x));
  assert.ok(!/file:|[A-Za-z]:\\/.test(t));
  const en = S.plainText(modelFor('en', 'paper', 'approve'));
  assert.ok(en.includes('PARODY'));
  assert.ok(en.includes('The only thing in the paper that was not cited was your question.'));
  assert.ok(en.includes(I.en.share.text.noLink));
});

test('按实测宽度换行：中文标点不落行首，开引号不落行尾，超长词拆开', () => {
  const mk = measurer();
  const m = (size) => mk('sans', size, 400, 0);
  const zh = S.wrapText(m(40), '这是一段需要换行的中文句子，标点不能落在行首。', 400, 0);
  assert.ok(zh.length >= 2);
  zh.forEach((l, i) => {
    assert.ok(m(40)(l) <= 400, '超宽 ' + l);
    if (i > 0) assert.ok('，。、；：？！）'.indexOf(l.charAt(0)) < 0, '行首标点 ' + l);
  });
  assert.equal(zh.join(''), '这是一段需要换行的中文句子，标点不能落在行首。');

  const quote = S.wrapText(m(40), '他说「这样不行」，然后就走了。', 240, 0);
  quote.forEach((l) => assert.ok('「“（'.indexOf(l.charAt(l.length - 1)) < 0, '行尾开引号 ' + l));

  const en = S.wrapText(m(40), 'May we train the next Claude on your tokenizer code?', 400, 0);
  assert.ok(en.length >= 2);
  en.forEach((l) => { assert.equal(l, l.trim()); assert.ok(m(40)(l) <= 400); });
  assert.equal(en.join(' '), 'May we train the next Claude on your tokenizer code?');

  const longWord = S.wrapText(m(40), 'supercalifragilisticexpialidocious', 200, 0);
  assert.ok(longWord.length >= 3);
  longWord.forEach((l) => assert.ok(m(40)(l) <= 200));
  assert.equal(longWord.join(''), 'supercalifragilisticexpialidocious');

  /* 刚好卡在边上的连续标点：也不能落到行首 */
  const tight = S.wrapText(m(40), '一二三四五六七八九十。」', 400);
  assert.ok(tight.length >= 2);
  tight.forEach((l, i) => {
    assert.ok(l.length > 0, '出现空行');
    if (i > 0) assert.ok('，。、；：？！）」』”’…—'.indexOf(l.charAt(0)) < 0, '行首标点 ' + l);
  });
  assert.equal(tight.join(''), '一二三四五六七八九十。」');

  /* 超长词带标点：拆开后标点仍然不落行首 */
  const wordPunct = S.wrapText(m(40), 'supercalifragilisticexpialidocious。', 200);
  wordPunct.forEach((l, i) => {
    assert.ok(l.length > 0);
    assert.ok(m(40)(l) <= 240, '超宽 ' + l);
    if (i > 0) assert.ok('。'.indexOf(l.charAt(0)) < 0, '行首标点 ' + l);
  });
  assert.equal(wordPunct.join(''), 'supercalifragilisticexpialidocious。');

  const open = S.wrapText(m(40), '「abc', 40);
  assert.equal(open.join(''), '「abc');
  open.forEach((l) => assert.ok(l.length > 0, '出现空行'));

  assert.deepEqual(S.wrapText(m(40), '', 200), ['']);
  assert.deepEqual(S.wrapText(m(40), '第一行\n第二行', 400), ['第一行', '第二行']);
});

test('五种申请 × 两种结果 × 两种语言：单页、无裁切，戏仿标签和末句都在画面内', () => {
  /* 两种拉丁字宽都试一遍：真实字体比 0.62em 宽时结论也要成立 */
  [measurer(0.62), measurer(0.74)].forEach((mk) => {
  ['zh', 'en'].forEach((lang) => {
    R.CASES.forEach((c) => {
      ['deny', 'approve'].forEach((d) => {
        const model = modelFor(lang, c.id, d, { site: SITE, reviewApi: R });
        const lay = S.layoutPoster(model, mk);
        const name = lang + ' ' + c.id + ' ' + d;
        assert.equal(lay.width, 1080);
        assert.equal(lay.height, 1440);
        assert.equal(lay.pages.length, 1, name);
        assert.deepEqual(lay.problems, [], name);
        const p = lay.pages[0];
        const last = p.blocks[p.blocks.length - 1];
        assert.equal(last.kind, 'last', name);
        assert.equal(last.lines.join('').replace(/\s/g, ''), model.last.replace(/\s/g, ''), name);
        assert.ok(last.y + last.h <= p.footer.top, name);
        const tg = p.header.tag;
        assert.equal(tg.text, I[lang].share.posterTag);
        assert.ok(tg.x >= 0 && tg.y >= 0 && tg.x + tg.w <= 1080 && tg.y + tg.h <= 132, name);
        assert.equal(p.footer.stamp.text, I[lang].review.stamps[d]);
        assert.ok(p.footer.lines.some((l) => l.text === SITE), name);
      });
    });
  });
  });
});

test('批准与拒绝版式明确不同', () => {
  const mk = measurer();
  const deny = S.layoutPoster(modelFor('zh', 'tokenizer', 'deny'), mk).pages[0];
  const ok = S.layoutPoster(modelFor('zh', 'tokenizer', 'approve'), mk).pages[0];
  assert.notEqual(deny.theme.bg, ok.theme.bg);
  assert.notEqual(deny.theme.band, ok.theme.band);
  assert.notEqual(deny.footer.stamp.rot, ok.footer.stamp.rot);
  assert.notEqual(deny.footer.stamp.text, ok.footer.stamp.text);
  assert.equal(deny.theme.lastBox, null);
  assert.ok(ok.theme.lastBox);
});

test('极长内容不裁切末句和标签：先缩装饰和字号，再加页', () => {
  const mk = measurer();
  const long = 'x'.repeat(4000);
  const model = modelFor('zh', 'paper', 'approve', { site: SITE, reviewApi: R });
  model.ask = long;
  model.lines = [long, long];
  model.last = '末句在这里。' + long;
  const lay = S.layoutPoster(model, mk);
  assert.equal(lay.overflow, false);
  assert.ok(lay.pages.length >= 2);
  lay.pages.forEach((p) => {
    assert.deepEqual(S.checkPage(p), []);
    const tg = p.header.tag;
    assert.equal(tg.text, I.zh.share.posterTag);
    assert.ok(tg.x >= 0 && tg.y >= 0 && tg.x + tg.w <= 1080 && tg.y + tg.h <= 132);
  });
  const tail = lay.pages[lay.pages.length - 1];
  const lastBlock = tail.blocks.find((b) => b.kind === 'last');
  assert.ok(lastBlock);
  assert.equal(lastBlock.lines.join(''), model.last);
});

test('单块长到任何一页都放不下时如实标记 overflow，调用方据此不出图', () => {
  const mk = measurer();
  const model = modelFor('zh', 'paper', 'approve');
  model.ask = 'x'.repeat(60000);
  const lay = S.layoutPoster(model, mk);
  assert.equal(lay.overflow, true);
  assert.ok(lay.problems.length > 0);
});

test('share 中英文文案结构一致', () => {
  const shape = (o) => {
    if (Array.isArray(o)) return o.map(shape);
    if (o && typeof o === 'object') return Object.keys(o).sort().map((k) => [k, shape(o[k])]);
    return typeof o;
  };
  assert.deepEqual(shape(I.zh.share), shape(I.en.share));
  ['saveImage', 'copyText', 'copyLink', 'posterTag', 'posterSource', 'posterFoot', 'linkUnavailable'].forEach((k) => {
    assert.equal(typeof I.zh.share[k], 'string');
    assert.equal(typeof I.en.share[k], 'string');
  });
  assert.equal(I.zh.share.posterTag, '互动戏仿 · PARODY');
  assert.equal(I.en.share.posterTag, 'PARODY · INTERACTIVE');
});

test('分享模块不发请求、不读计数，也不引入远程图片', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'share.js'), 'utf8');
  ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'new Image(', 'mitnc-kicks', 'counter', 'http://', 'https://'].forEach((k) => {
    assert.ok(!src.includes(k), k);
  });
});

test('页面接好了分享模块和正式站点地址', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('<meta name="mitnc-site" content="https://piracola.github.io/no-claude/">'));
  assert.ok(html.includes('css/share.css'));
  assert.ok(html.includes('js/share.js'));
  const review = fs.readFileSync(path.join(__dirname, '..', 'js', 'review.js'), 'utf8');
  ['share-image', 'share-text', 'share-link'].forEach((k) => assert.ok(review.includes(k), k));
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('MITNC_SHARE.init'));
});
