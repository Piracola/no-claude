// B1 回归：PRD 第 5 节的固定基线必须能从本地快照重算出来。
// 样本是仓库里的 js/data.js、data/verified.json、data/repos.raw.json，不查 GitHub。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { computeEvidence, parseHistory, parseSnapshot } from '../.github/scripts/update-total.mjs';

const root = new URL('../', import.meta.url);
const read = (rel) => fs.readFileSync(new URL(rel, root), 'utf8');
const snapshot = parseSnapshot(read('js/data.js'));

test('快照明细和采样时间等于 B1 基线', () => {
  assert.equal(snapshot.generatedAt, '2026-12-20T09:22:00Z');
  assert.equal(snapshot.query, 'MITNC-1.0 in:readme');
  assert.equal(snapshot.fetched, 1367);
  assert.equal(snapshot.repos.length, 1367);
});

test('README 搜索总数 3,538 是 2026-12-20 15:01:27 UTC 的采样点', () => {
  const hist = parseHistory(read('data/history.js'));
  const point = hist.points.find((p) => p.observedAt === '2026-12-20T15:01:27Z');
  assert.ok(point, '历史序列里没有 2026-12-20T15:01:27Z 的点');
  assert.equal(point.readmeTotal, 3538);
  assert.equal(point.query, 'MITNC-1.0 in:readme');
});

test('当前快照的总数和时间与历史序列最后一个点一致', () => {
  const hist = parseHistory(read('data/history.js'));
  const last = hist.points[hist.points.length - 1];
  assert.ok(Number.isInteger(snapshot.total) && snapshot.total >= 1, '快照总数该是正整数');
  assert.equal(snapshot.total, last.readmeTotal);
  assert.equal(snapshot.totalAt, last.observedAt);
});

test('抽查口径能从快照重算：500 / 459 / 222 / 41 / 867', () => {
  const ev = computeEvidence(snapshot.repos, snapshot.evidence);
  assert.equal(ev.sampleSize, 1367);
  assert.equal(ev.checked, 500);
  assert.equal(ev.keywordMatches, 459);
  assert.equal(ev.ownerCount, 222);
  assert.equal(ev.unconfirmed, 41);
  assert.equal(ev.unchecked, 867);
  assert.equal(ev.keywordMatches + ev.unconfirmed + ev.unchecked, ev.sampleSize);
  assert.equal(ev.keywordMatches + ev.unconfirmed, ev.checked);
});

test('写进快照的 evidence 和重算结果一致', () => {
  assert.deepEqual(snapshot.evidence, computeEvidence(snapshot.repos, snapshot.evidence));
  assert.equal(snapshot.evidence.checkedAt, null);
  assert.equal(snapshot.evidence.methodVersion, null);
});

test('所有者账号按大小写归一去重后是 222，组织账号也算', () => {
  const hits = snapshot.repos.filter((r) => r.v === 1);
  const owners = new Set(hits.map((r) => r.n.split('/')[0].toLowerCase()));
  assert.equal(owners.size, 222);
  assert.equal(owners.size, new Set(hits.map((r) => r.o.toLowerCase())).size);
  assert.ok(hits.some((r) => r.ot === 'Organization'));
});

test('data/verified.json 与快照的 v 字段逐条一致：500 条抽查，459 命中，41 未确认', () => {
  const verified = JSON.parse(read('data/verified.json'));
  assert.equal(verified.length, 500);
  assert.equal(verified.filter((e) => e.verified === true).length, 459);
  assert.equal(verified.filter((e) => e.verified === false).length, 41);
  const byName = new Map(snapshot.repos.map((r) => [r.n, r]));
  for (const e of verified) {
    const repo = byName.get(e.full_name);
    assert.ok(repo, e.full_name + ' 不在快照里');
    assert.equal(repo.v, e.verified ? 1 : 0, e.full_name);
  }
});

test('旧的 other=MITNC 只是关键词命中，快照里没有“已采用”计数字段', () => {
  const verified = JSON.parse(read('data/verified.json'));
  const hits = verified.filter((e) => e.verified === true);
  assert.equal(hits.length, 459);
  assert.ok(hits.every((e) => e.other === 'MITNC'));
  assert.ok(verified.some((e) => e.verified === false && e.other === 'MIT-ish'));
  assert.deepEqual(Object.keys(snapshot.evidence).sort(), [
    'checked', 'checkedAt', 'keywordMatches', 'methodVersion',
    'ownerCount', 'sampleSize', 'unchecked', 'unconfirmed'
  ]);
});

test('快照里的 v 只取 0、1 和缺值三种', () => {
  const values = new Set(snapshot.repos.map((r) => (r.v === null || r.v === undefined ? 'missing' : r.v)));
  assert.deepEqual([...values].sort(), [0, 1, 'missing']);
  assert.equal(snapshot.repos.filter((r) => r.v === null || r.v === undefined).length, 867);
});
