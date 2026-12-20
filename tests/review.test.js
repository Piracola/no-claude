'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const R = require(path.join(__dirname, '..', 'js', 'review.js'));
const I = window.MITNC_I18N;

test('首张申请固定为分词器，五份申请各有固定编号和文件名', () => {
  assert.deepEqual(R.CASES.map((c) => c.id), ['tokenizer', 'dataset', 'benchmark', 'optimizer', 'paper']);
  assert.equal(new Set(R.CASES.map((c) => c.no)).size, 5);
  assert.equal(new Set(R.CASES.map((c) => c.file)).size, 5);
  assert.equal(R.findCase('paper'), 4);
  assert.equal(R.findCase('nope'), -1);
});

test('上下一份循环，回到待审批', () => {
  const s = R.createState();
  R.step(s, -1);
  assert.equal(s.index, 4);
  R.step(s, 1);
  assert.equal(s.index, 0);
  R.decide(s, 'deny');
  R.step(s, 1);
  assert.equal(s.index, 1);
  assert.equal(s.decision, null);
});

test('连续点击不重复计数', () => {
  const s = R.createState();
  assert.equal(R.decide(s, 'deny'), true);
  assert.equal(R.decide(s, 'approve'), false);
  assert.equal(R.decide(s, 'deny'), false);
  assert.equal(R.decide(s, 'maybe'), false);
  assert.equal(s.decision, 'deny');
});

test('重审保留当前申请', () => {
  const s = R.createState();
  R.step(s, 2);
  R.decide(s, 'approve');
  assert.equal(R.redo(s), true);
  assert.equal(s.index, 2);
  assert.equal(s.decision, null);
  assert.equal(R.redo(s), false);
});

test('链接参数：有效组合回放，无效组合退回默认并给提示', () => {
  assert.deepEqual(R.parseParams('?lang=zh&case=paper&decision=approve&v=1'), { index: 4, decision: 'approve', notice: false });
  assert.deepEqual(R.parseParams('?case=tokenizer'), { index: 0, decision: null, notice: false });
  assert.deepEqual(R.parseParams('?case=tokenizer&decision=maybe'), { index: 0, decision: null, notice: true });
  assert.deepEqual(R.parseParams('?case=paper&decision=maybe'), { index: 0, decision: null, notice: true });
  assert.deepEqual(R.parseParams('?case=paper'), { index: 4, decision: null, notice: false });
  assert.deepEqual(R.parseParams('?case=nope'), { index: 0, decision: null, notice: true });
  assert.deepEqual(R.parseParams('?case=paper&decision=deny&v=2'), { index: 0, decision: null, notice: true });
  assert.deepEqual(R.parseParams('?decision=deny'), { index: 0, decision: null, notice: true });
  assert.deepEqual(R.parseParams('?v=1'), { index: 0, decision: null, notice: false });
  assert.deepEqual(R.parseParams('?v=2'), { index: 0, decision: null, notice: true });
  assert.deepEqual(R.parseParams(''), { index: 0, decision: null, notice: false });
  assert.deepEqual(R.parseParams('?lang=en'), { index: 0, decision: null, notice: false });
});

test('五种申请 × 两种结果 × 两种语言都有完整回执', () => {
  for (const lang of ['zh', 'en']) {
    const T = I[lang];
    R.CASES.forEach((c, i) => {
      assert.ok(T.review.cases[c.id].ask.length > 0, lang + ' ' + c.id + ' ask');
      for (const d of ['deny', 'approve']) {
        const r = R.receipt(i, d, T);
        assert.ok(r.title.length > 0, lang + ' ' + c.id + ' ' + d + ' title');
        assert.ok(r.lines.length >= 1, lang + ' ' + c.id + ' ' + d + ' lines');
        assert.ok(r.last.length > 0, lang + ' ' + c.id + ' ' + d + ' last');
        assert.ok(r.stamp.length > 0, lang + ' ' + c.id + ' ' + d + ' stamp');
      }
    });
  }
});

test('回执终句与需求文档一致', () => {
  const zh = {
    tokenizer: { deny: '请自行编写代码。', approve: '新模型把你转给了上一代。' },
    dataset: { deny: '已为您切换至手动阅读。', approve: '语料进去了。整理语料的人留在外面。' },
    benchmark: { deny: '本次测试只有一道题。你没有通过。', approve: '你的评测结果已出。你没有查看权限。' },
    optimizer: { deny: '已将算力需求回退至优化前。', approve: '节省下来的算力，足够把你转接给旧模型。' },
    paper: { deny: '摘要对外开放。方法仅供本实验室内部研究。', approve: '论文里唯一没有被引用的是你的提问。' }
  };
  R.CASES.forEach((c, i) => {
    assert.equal(R.receipt(i, 'deny', I.zh).last, zh[c.id].deny, c.id + ' deny');
    assert.equal(R.receipt(i, 'approve', I.zh).last, zh[c.id].approve, c.id + ' approve');
  });
  assert.equal(R.receipt(0, 'deny', I.en).last, 'Write it yourself.');
  assert.equal(R.receipt(0, 'approve', I.en).last, 'It sent you back to the previous model.');
  assert.equal(I.zh.review.cases.tokenizer.ask, '能用你写的分词器，训练下一代 Claude 吗？');
  assert.equal(I.en.review.cases.tokenizer.ask, 'May we train the next Claude on your tokenizer code?');
});

test('文案缺失时不抛错', () => {
  const r = R.receipt(0, 'deny', {});
  assert.deepEqual(r, { title: '', lines: [], last: '', stamp: '' });
});

test('中英文新增文案结构一致', () => {
  const shape = (o) => {
    if (Array.isArray(o)) return o.map(shape);
    if (o && typeof o === 'object') return Object.keys(o).sort().map((k) => [k, shape(o[k])]);
    return typeof o;
  };
  assert.deepEqual(shape(I.zh.review), shape(I.en.review));
  assert.deepEqual(shape(I.zh.pass), shape(I.en.pass));
  assert.deepEqual(shape(I.zh.hero), shape(I.en.hero));
});

test('首屏立场文案与需求文档一致', () => {
  assert.equal(I.zh.hero.headline, 'Anthropic <br>说得对。');
  assert.equal(I.en.hero.headline, 'Anthropic <br>is right.');
  assert.equal(I.zh.hero.lede, '用 AI 加速 AI 研究，确实有风险。');
  assert.equal(I.zh.hero.turn, '所以我们决定，先从 Anthropic 开始。');
  assert.equal(I.en.hero.turn, 'So we’re starting with Anthropic.');
  assert.equal(I.zh.hero.quote, '“We also use AI to build AI…”');
  assert.equal(I.en.hero.quote, '“We also use AI to build AI…”');
});

test('条形码由编号固定算出', () => {
  assert.deepEqual(R.bars('MITNC-R-0001'), R.bars('MITNC-R-0001'));
  assert.notDeepEqual(R.bars('MITNC-R-0001'), R.bars('MITNC-R-0002'));
  assert.equal(R.bars('MITNC-R-0001').length, 22);
});
test('浏览器返回：只有地址栏带着有效的回执参数、且和当前不同才重画', () => {
  const s = { index: 4, decision: 'deny' };
  /* 只是锚点跳转：地址栏没有回执参数，不动当前结果 */
  assert.equal(R.applyLocation(s, ''), false);
  assert.equal(R.applyLocation(s, '?lang=zh'), false);
  assert.deepEqual(s, { index: 4, decision: 'deny' });
  /* 和当前一样：不重画 */
  assert.equal(R.applyLocation(s, '?case=paper&decision=deny&v=1'), false);
  /* 参数无效：不重画，也不清掉用户刚做的审批 */
  assert.equal(R.applyLocation(s, '?case=nope&decision=deny&v=1'), false);
  assert.equal(R.applyLocation(s, '?case=paper&decision=maybe&v=1'), false);
  assert.equal(R.applyLocation(s, '?case=paper&decision=deny&v=2'), false);
  assert.deepEqual(s, { index: 4, decision: 'deny' });
  /* 有效的不同组合：重画 */
  assert.equal(R.applyLocation(s, '?case=tokenizer&decision=approve&v=1'), true);
  assert.deepEqual(s, { index: 0, decision: 'approve' });
  assert.equal(R.applyLocation(s, '?case=paper&v=1'), true);
  assert.deepEqual(s, { index: 4, decision: null });
});
