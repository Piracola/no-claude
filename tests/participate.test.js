'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const S = require(path.join(__dirname, '..', 'js', 'share.js'));
const P = require(path.join(__dirname, '..', 'js', 'participate.js'));
const I = window.MITNC_I18N;
const SITE = 'https://piracola.github.io/no-claude/';
const LANGS = ['zh', 'en'];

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

test('声援图：中英文各一张，单页不裁切，标签和末句都在画面里', () => {
  [measurer(0.62), measurer(0.74)].forEach((mk) => {
    LANGS.forEach((lang) => {
      const T = I[lang];
      const model = P.voiceModel(T, { lang: lang, site: SITE });
      assert.equal(model.brand, 'MITNC');
      assert.equal(model.tag, T.participate.voice.cardTag);
      assert.equal(model.stamp, T.participate.voice.cardStamp);
      assert.equal(model.title, T.participate.voice.cardTitle);
      const lay = S.layoutPoster(model, mk);
      assert.equal(lay.width, 1080, lang);
      assert.equal(lay.height, 1440, lang);
      assert.equal(lay.pages.length, 1, lang);
      assert.equal(lay.overflow, false, lang);
      const p = lay.pages[0];
      assert.deepEqual(S.checkPage(p), [], lang);
      const tg = p.header.tag;
      assert.ok(tg.x >= 0 && tg.y >= 0 && tg.x + tg.w <= 1080 && tg.y + tg.h <= 132, lang);
      const last = p.blocks[p.blocks.length - 1];
      assert.equal(last.kind, 'last');
      assert.equal(last.lines.join('').replace(/\s/g, ''), model.last.replace(/\s/g, ''), lang);
      assert.ok(p.footer.lines.some((l) => l.text === SITE), lang);
      /* 声援卡不是许可证，也不带任何核实标记 */
      const flat = model.blocks.map((b) => b.text).join(' ') + ' ' + model.foot + ' ' + model.stamp + ' ' + model.tag;
      assert.ok(!/MITNC-1\.0/.test(flat), lang);
      assert.ok(!/核验|verified|模板匹配|TEMPLATE MATCH/i.test(flat), lang);
    });
  });
});

test('声援文字带标记和站点地址；没有配置站点地址时不编一个', () => {
  LANGS.forEach((lang) => {
    const T = I[lang];
    const text = P.voiceText(T, { site: SITE });
    assert.ok(text.includes(T.participate.voice.cardTitle), lang);
    assert.ok(text.includes(T.participate.voice.cardLast), lang);
    assert.ok(text.includes(SITE), lang);
    assert.ok(!/file:|[A-Za-z]:\\/.test(text), lang);
    const noSite = P.voiceText(T, {});
    assert.ok(noSite.includes(T.share.text.noLink), lang);
    assert.ok(!noSite.includes('http'), lang);
  });
});

test('声援徽章：不写 License，不含 MITNC-1.0 搜索词，不冒充换证', () => {
  const withSite = P.badgeMarkdown(SITE);
  assert.ok(withSite.startsWith('[!['), withSite);
  assert.ok(withSite.endsWith('](' + SITE + ')'), withSite);
  const plain = P.badgeMarkdown('');
  assert.equal(plain, P.BADGE);
 [withSite, plain].forEach((md) => {
   assert.ok(!/license/i.test(md), md);
   assert.ok(!/MITNC/i.test(md), md);
 });
  /* 徽章图片本身不带任何许可证字样；链接目标是本站地址 */
  const img = /\]\((https:\/\/[^)]+)\)\]/.exec(plain)[1];
  assert.ok(img.startsWith('https://img.shields.io/badge/'), img);
  assert.ok(!/claude|license|MITNC/i.test(decodeURIComponent(img)), img);
  /* 两句说明：中英文都说清徽章可选、不代表换证 */
  LANGS.forEach((lang) => {
    const note = I[lang].participate.voice.badgeNote;
    assert.ok(note.length > 0, lang);
    assert.ok(/MITNC-1\.0/.test(note), lang);
  });
});

test('引用卡片：引文出自站内已有的公告原文，出处可回溯', () => {
  [measurer(0.62), measurer(0.74)].forEach((mk) => {
    LANGS.forEach((lang) => {
      const T = I[lang];
      const model = P.quoteModel(T, { lang: lang, site: SITE });
      const ask = model.blocks.find((b) => b.kind === 'ask');
      assert.equal(ask.text, T.pass.quote, lang);
      /* 引文必须能在站内其他地方的引文里找到同一句 */
      const known = [T.hero.quote, T.pass.quote];
      assert.ok(known.includes(ask.text), lang);
      assert.equal(model.blocks[0].text, T.participate.quote.file.replace('{by}', T.pass.quoteBy));
      const ours = model.blocks.find((b) => b.kind === 'line');
      assert.equal(ours.text, T.participate.quote.oursText);
      assert.equal(model.last, T.hero.punch);
      const lay = S.layoutPoster(model, mk);
      assert.equal(lay.pages.length, 1, lang);
      assert.equal(lay.overflow, false, lang);
      assert.deepEqual(S.checkPage(lay.pages[0]), [], lang);
      const text = P.quoteText(T, { site: SITE });
      assert.ok(text.includes(T.pass.quote), lang);
      assert.ok(text.includes(T.pass.quoteBy), lang);
      assert.ok(text.includes(T.participate.quote.oursLabel), lang);
      assert.ok(text.includes(SITE), lang);
    });
  });
});

test('预填 Issue：四个分类，模板里没有用户输入，只指向本站仓库', () => {
  assert.deepEqual(P.CATEGORIES, ['meme', 'data', 'source', 'translation']);
  LANGS.forEach((lang) => {
    const T = I[lang];
    P.CATEGORIES.forEach((cat) => {
      const url = P.issueUrl(cat, T);
      assert.ok(url.startsWith('https://github.com/Piracola/no-claude/issues/new?'), url);
      const u = new URL(url);
      assert.deepEqual([...u.searchParams.keys()].sort(), ['body', 'title']);
      assert.equal(u.searchParams.get('title'), T.participate.issue.titles[cat]);
      assert.equal(u.searchParams.get('body'), T.participate.issue.bodies[cat]);
      /* 模板只留空字段，不带任何查询参数以外的输入 */
      assert.ok(!/[?&](repo|owner|q|sign|message)=/.test(url), url);
      /* 分类名和按钮名一致 */
      assert.equal(T.participate.submit.categories[cat], T.participate.issue.titles[cat], lang + ' ' + cat);
    });
    /* 梗图投稿要写清原始 URL、出处、日期、授权说明、是否 AI 或合成 */
    const meme = T.participate.issue.bodies.meme;
    ['URL', T.participate.submit.fields[1], T.participate.submit.fields[2], T.participate.submit.fields[3]].forEach((x) => {
      assert.ok(meme.includes(x), lang + ' ' + x);
    });
    assert.equal(T.participate.submit.fields.length, 5, lang);
    /* 提醒内容会公开，只由用户自己提交 */
    assert.ok(T.participate.submit.note.length > 0, lang);
    assert.ok(T.participate.submit.anon.length > 0 && T.participate.submit.anonNote.length > 0, lang);
  });
  /* 不认识的分类退回「更正数据」，不拼出奇怪的链接 */
  assert.equal(P.issueUrl('nope', I.zh), P.issueUrl('data', I.zh));
});

test('三条路互相独立：不换证也能表态，维护项目先查现状', () => {
  LANGS.forEach((lang) => {
    const T = I[lang].participate;
    assert.deepEqual(Object.keys(T).sort(), ['fallback', 'intro', 'issue', 'maintain', 'osi', 'quote', 'single', 'status', 'submit', 'tag', 'title', 'voice'].sort());
    assert.ok(T.voice.title.length > 0 && T.maintain.title.length > 0 && T.submit.title.length > 0, lang);
    /* 表态这条路不要求仓库 */
    assert.ok(!/仓库|repo/i.test(T.voice.desc), lang + ' 表态不要求仓库：' + T.voice.desc);
    /* 维护项目这条路先给查仓库的入口 */
    assert.ok(T.maintain.check.length > 0 && T.maintain.steps.length > 0, lang);
    assert.ok(T.maintain.optional.length > 0, lang);
    /* 第三方梗图只给带出处的页面链接 */
    assert.ok(/出处|attribution/i.test(T.single.note), lang);
  });
});

test('换证指南：三条提醒在复制命令之前，默认只生成候选文件', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const cautions = html.indexOf('join-cautions');
  const firstCopy = html.indexOf('data-copy="cmd1"');
  assert.ok(cautions > 0 && firstCopy > cautions, '提醒要在复制命令之前');
  const cmd1 = /<code id="cmd1">([\s\S]*?)<\/code>/.exec(html)[1];
  assert.ok(cmd1.includes('LICENSE.mitnc-candidate'), cmd1);
  assert.ok(!/mv "\$tmp" LICENSE\s*$/m.test(cmd1), '不能直接覆盖旧 LICENSE');
  assert.ok(cmd1.includes('diff -u LICENSE LICENSE.mitnc-candidate'), cmd1);
  /* 按项目类型分别给代码块 */
  ['cmd2a', 'cmd2b', 'cmd2c'].forEach((id) => {
    assert.ok(html.includes('id="' + id + '"'), id);
    assert.ok(html.includes('data-copy="' + id + '"'), id);
  });
  ['package.json', 'Cargo.toml', 'pyproject.toml'].forEach((x) => {
    assert.ok(html.includes('participate.maintain.types'), x);
  });
  /* 徽章和 robots.txt 标成可选 */
  const opt = (html.match(/class="step-opt"/g) || []).length;
  assert.equal(opt, 2);
  /* 保留四步指南 */
  assert.equal((html.match(/<article class="step">/g) || []).length, 4);
  assert.ok(html.includes('id="joinSteps"'));
  assert.ok(html.includes('id="participate"'));
});

test('参与模块不发请求、不写地址栏、不进本地存储', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'participate.js'), 'utf8');
  ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB',
    'document.cookie', 'location', 'history.', 'new Image(', 'importScripts'].forEach((k) => {
    assert.ok(!src.includes(k), k);
  });
  /* 源码里的网址只有三处：GitHub Issue 基址和徽章图片 */
  const urls = src.match(/https?:\/\/[^\s'"`)]+/g) || [];
  urls.forEach((u) => {
    assert.ok(u.startsWith('https://github.com/') || u.startsWith('https://img.shields.io/'), u);
  });
  /* 不提供第三方梗图的再创作导出：这里没有任何导出图片的入口参数 */
  assert.ok(!/memeExport|exportMeme|recreate/i.test(src));
});

test('页面接好了参与模块', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('css/participate.css'));
  assert.ok(html.includes('js/participate.js'));
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('MITNC_PARTICIPATE.init'));
  /* OSI 说明：链到许可原文和开源定义，不给法律结论 */
  LANGS.forEach((lang) => {
    const O = I[lang].participate.osi;
    assert.ok(O.licenseUrl.startsWith('https://github.com/the-shop/mitnc'));
    assert.equal(O.osdUrl, 'https://opensource.org/osd');
    assert.ok(/OSI/.test(O.text));
    assert.ok(O.note.length > 0);
  });
});

test('participate 中英文文案结构一致', () => {
  const shape = (o) => {
    if (Array.isArray(o)) return o.map(shape);
    if (o && typeof o === 'object') return Object.keys(o).sort().map((k) => [k, shape(o[k])]);
    return typeof o;
  };
  assert.deepEqual(shape(I.zh.participate), shape(I.en.participate));
  /* 三条路的字段一一对应 */
  ['voice', 'maintain', 'submit', 'single', 'quote', 'osi', 'status', 'issue'].forEach((k) => {
    assert.deepEqual(Object.keys(I.zh.participate[k]).sort(), Object.keys(I.en.participate[k]).sort(), k);
  });
});
