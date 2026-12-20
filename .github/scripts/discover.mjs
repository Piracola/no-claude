// 发现渠道：按不同的 README 查询找 NO CLAUDE 相关项目，按仓库去重写进 data/discovery.js。
// 每个渠道保存自己的口径（查询、口径版本、排序）；单次结果超过接口范围时按创建时间区间划分，并记下未覆盖的范围。
// 跨渠道的命中数不能相加：一个仓库可以出现在多个渠道里，页面只按仓库去重后的总数说话。
//
// 用法（都在仓库根目录跑）：
//   node .github/scripts/discover.mjs --list                        不联网，列出已登记的渠道口径
//   node .github/scripts/discover.mjs --channel readme-no-claude   联网跑一个查询渠道
//       --max-calls 40   一次最多发多少个请求（默认 40）
//       --delay 2000     两次请求之间等多少毫秒（默认 2000；搜索接口限流较紧）
//   node .github/scripts/discover.mjs --add owner/repo --channel self   不联网，人工补录（作者自荐或人工补录）
//   node .github/scripts/discover.mjs --check                       发布前检查：文件格式、令牌泄漏、残留临时文件
//   加 --dry-run 只报告要写什么，不写文件。
//
// 写文件：data/discovery.js。令牌只放在请求头里，不写进任何文件或日志。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { nodeIo, writeAtomically, isoSeconds } from './update-total.mjs';

export const DISCOVERY_FILE = 'data/discovery.js';
export const DISCOVERY_SCHEMA = 1;
export const SEARCH_MAX = 1000;        // GitHub 搜索一次最多返回 1000 条
export const PER_PAGE = 100;
export const MAX_PAGES = 10;
export const MAX_RANGE_DEPTH = 6;
export const DEFAULT_MAX_CALLS = 40;
export const DEFAULT_DELAY_MS = 2000;
export const EPOCH = '2008-01-01';     // 按创建时间划分区间时的起点

/* 渠道口径：查询、版本和排序都写死在这里，跑一次就把当时的口径记进数据文件。
   自荐和人工补录没有查询，条目由 --add 写进去。 */
export const CHANNELS = [
  { id: 'readme-no-claude', kind: 'readme-query', query: '"NO CLAUDE" in:readme', queryVersion: 1, sort: 'stars' },
  { id: 'readme-apachenc', kind: 'readme-query', query: 'ApacheNC in:readme', queryVersion: 1, sort: 'stars' },
  { id: 'readme-agplnc', kind: 'readme-query', query: 'AGPLNC in:readme', queryVersion: 1, sort: 'stars' },
  { id: 'self', kind: 'self-nomination', query: null, queryVersion: 1, sort: null },
  { id: 'manual', kind: 'manual', query: null, queryVersion: 1, sort: null }
];

const DISCOVERY_RE = /^window\.MITNC_DISCOVERY = (\{[\s\S]*\});\s*$/;
const ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const NAME_RE = /^[A-Za-z0-9_.\-]+\/[A-Za-z0-9_.\-]+$/;
const TOKEN_RE = /(gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,}|Authorization["']?\s*:\s*["']?Bearer\s+[A-Za-z0-9._-]{20,})/;

function eolOf(src) { return String(src).indexOf('\r\n') === -1 ? '\n' : '\r\n'; }

export function channelById(id) {
  const want = typeof id === 'string' ? id : '';
  for (let i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].id === want) return CHANNELS[i];
  return null;
}

/* ---------- 数据文件 ---------- */
export function parseDiscovery(src) {
  const m = DISCOVERY_RE.exec(String(src).trim());
  if (!m) throw new Error(DISCOVERY_FILE + ' 不是 window.MITNC_DISCOVERY = {…}; 的格式');
  try { return JSON.parse(m[1]); }
  catch (e) { throw new Error(DISCOVERY_FILE + ' 里的 JSON 读不了：' + e.message); }
}

export function serializeDiscovery(d, eol) {
  const e = eol || '\n';
  const repos = (Array.isArray(d.repos) ? d.repos : []).slice().sort(function (a, b) {
    const x = String(a.n).toLowerCase(), y = String(b.n).toLowerCase();
    return x < y ? -1 : (x > y ? 1 : 0);
  });
  const lines = repos.map(function (r) { return JSON.stringify(r); });
  return 'window.MITNC_DISCOVERY = {' + e +
    '"schema": ' + JSON.stringify(d.schema) + ',' + e +
    '"generatedAt": ' + JSON.stringify(d.generatedAt == null ? null : d.generatedAt) + ',' + e +
    '"channels": ' + JSON.stringify(Array.isArray(d.channels) ? d.channels : []) + ',' + e +
    '"repos": [' + (lines.length ? e + lines.join(',' + e) + e : '') + ']' + e +
    '};' + e;
}

export function validateDiscovery(d) {
  const out = [];
  if (!d || typeof d !== 'object') return ['发现记录不是对象'];
  if (d.schema !== DISCOVERY_SCHEMA) out.push('schema 不是 ' + DISCOVERY_SCHEMA);
  if (d.generatedAt != null && !ISO_SECONDS.test(String(d.generatedAt))) out.push('generatedAt 不是 UTC 秒级时间或空');
  if (!Array.isArray(d.channels)) out.push('channels 不是数组');
  else d.channels.forEach(function (c) {
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id) { out.push('渠道条目不合格'); return; }
    if (!ISO_SECONDS.test(String(c.lastRunAt || ''))) out.push('渠道 ' + c.id + ' 的 lastRunAt 不是 UTC 秒级时间');
    if (!Array.isArray(c.ranges) || !Array.isArray(c.uncovered)) out.push('渠道 ' + c.id + ' 的区间不是数组');
  });
  if (!Array.isArray(d.repos)) out.push('repos 不是数组');
  else d.repos.forEach(function (r) {
    if (!r || typeof r !== 'object' || typeof r.n !== 'string' || !NAME_RE.test(r.n)) { out.push('仓库条目不合格'); return; }
    if (!Array.isArray(r.ch) || !r.ch.length) out.push('仓库 ' + r.n + ' 没有记渠道');
    if (!ISO_SECONDS.test(String(r.firstSeenAt || ''))) out.push('仓库 ' + r.n + ' 的 firstSeenAt 不是 UTC 秒级时间');
  });
  return out;
}

/* ---------- 区间划分 ----------
   搜索接口一次最多给 1000 条。总数超过时按创建时间对半划分，直到每个区间的总数都不超过上限；
   分到一天还超限的区间记进未覆盖范围，不假装拿全了。 */
export function initialRange(now) {
  const d = now instanceof Date ? now : new Date(now);
  const until = Number.isNaN(d.getTime()) ? EPOCH : d.toISOString().slice(0, 10);
  return { since: EPOCH, until: until };
}

export function splitRange(range) {
  const a = Date.parse(String(range && range.since) + 'T00:00:00Z');
  const b = Date.parse(String(range && range.until) + 'T00:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b) || !(b > a)) return null;
  const DAY = 86400000;
  const mid = a + Math.floor((b - a) / 2 / DAY) * DAY;
  const midDay = new Date(mid).toISOString().slice(0, 10);
  if (midDay === range.since) return null;
  return [
    { since: range.since, until: midDay },
    { since: new Date(mid + DAY).toISOString().slice(0, 10), until: range.until }
  ];
}

export function queryFor(channel, range) {
  const base = channel && typeof channel.query === 'string' ? channel.query : '';
  if (!range) return base;
  return base + ' created:' + range.since + '..' + range.until;
}

export function parseSearch(payload) {
  if (!payload || typeof payload !== 'object') return { ok: false, reason: 'bad-payload' };
  if (!Number.isInteger(payload.total_count) || payload.total_count < 0) return { ok: false, reason: 'bad-payload' };
  if (!Array.isArray(payload.items)) return { ok: false, reason: 'bad-payload' };
  return { ok: true, total: payload.total_count, incomplete: payload.incomplete_results !== false, items: payload.items };
}

export function normalizeItem(item) {
  if (!item || typeof item !== 'object' || typeof item.full_name !== 'string' || !NAME_RE.test(item.full_name)) return null;
  return { id: Number.isInteger(item.id) ? item.id : null, n: item.full_name };
}

/* fetchTotal(query) -> { ok, total, incomplete } | { ok: false, reason } */
export async function planRanges(fetchTotal, channel, opts) {
  const o = opts || {};
  const maxDepth = Number.isInteger(o.maxDepth) ? o.maxDepth : MAX_RANGE_DEPTH;
  const queue = [{ range: o.range || initialRange(o.now), depth: 0 }];
  const covered = [], uncovered = [];
  let calls = 0, incomplete = false;
  while (queue.length) {
    const job = queue.shift();
    if (Number.isInteger(o.maxCalls) && calls >= o.maxCalls) {
      uncovered.push(Object.assign({}, job.range, { total: null, reason: 'budget' }));
      continue;
    }
    calls++;
    const got = await fetchTotal(queryFor(channel, job.range));
    if (!got || got.ok !== true) {
      uncovered.push(Object.assign({}, job.range, { total: null, reason: (got && got.reason) || 'network' }));
      continue;
    }
    if (got.incomplete === true) incomplete = true;
    if (got.total <= SEARCH_MAX) { covered.push(Object.assign({}, job.range, { total: got.total })); continue; }
    const halves = job.depth < maxDepth ? splitRange(job.range) : null;
    if (!halves) { uncovered.push(Object.assign({}, job.range, { total: got.total, reason: 'too-many' })); continue; }
    halves.forEach(function (r) { queue.push({ range: r, depth: job.depth + 1 }); });
  }
  return { ranges: covered, uncovered: uncovered, incomplete: incomplete, calls: calls };
}

/* ---------- 合并 ----------
   按仓库数字 ID 去重，旧条目缺 ID 时按大小写归一的 owner/repo 合并；
   同一个仓库可以记多个渠道，首次发现时间只记第一次。 */
function idKey(r) { return r && r.id != null ? 'id:' + r.id : ''; }
function nameKey(r) { return 'name:' + String((r && r.n) || '').toLowerCase(); }

export function mergeChannel(prev, channelId, items, meta) {
  const m = meta || {};
  const base = prev && typeof prev === 'object' ? prev : {};
  const ch = channelById(channelId);
  const channels = (Array.isArray(base.channels) ? base.channels : [])
    .filter(function (c) { return c && typeof c === 'object' && c.id !== channelId; })
    .map(function (c) { return Object.assign({}, c); });
  channels.push({
    id: channelId,
    kind: ch ? ch.kind : 'manual',
    query: ch ? ch.query : null,
    queryVersion: ch ? ch.queryVersion : 1,
    sort: ch ? ch.sort : null,
    lastRunAt: m.at,
    totalCount: Number.isInteger(m.totalCount) ? m.totalCount : null,
    fetched: Number.isInteger(m.fetched) ? m.fetched : 0,
    ranges: Array.isArray(m.ranges) ? m.ranges : [],
    uncovered: Array.isArray(m.uncovered) ? m.uncovered : [],
    incomplete: m.incomplete === true,
    note: typeof m.note === 'string' ? m.note : ''
  });
  const repos = (Array.isArray(base.repos) ? base.repos : []).map(function (r) {
    return Object.assign({}, r, { ch: Array.isArray(r.ch) ? r.ch.slice() : [] });
  });
  const byId = {}, byName = {};
  repos.forEach(function (r, i) {
    if (r.id != null) byId[idKey(r)] = i;
    byName[nameKey(r)] = i;
  });
  let added = 0;
  (Array.isArray(items) ? items : []).forEach(function (it) {
    if (!it || typeof it.n !== 'string') return;
    /* 数字 ID 优先；旧条目缺 ID 时才按大小写归一的 owner/repo 合并 */
    const ik = idKey(it), nk = nameKey(it);
    let at;
    if (ik && byId[ik] !== undefined) at = byId[ik];
    else if (byName[nk] !== undefined && (it.id == null || repos[byName[nk]].id == null)) at = byName[nk];
    else at = undefined;
    if (at === undefined) {
      repos.push({ id: it.id == null ? null : it.id, n: it.n, ch: [channelId], firstSeenAt: m.at });
      const at2 = repos.length - 1;
      if (it.id != null) byId[ik] = at2;
      byName[nk] = at2;
      added++;
      return;
    }
    const r = repos[at];
    if (r.id == null && it.id != null) { r.id = it.id; byId[ik] = at; }
    if (r.ch.indexOf(channelId) < 0) r.ch.push(channelId);
  });
  return { schema: DISCOVERY_SCHEMA, generatedAt: m.at, channels: channels, repos: repos, added: added };
}

/* 人工补录：只写自荐或人工渠道，不联网、不核验 */
export function addManual(prev, name, channelId, at) {
  const ch = channelById(channelId);
  if (!ch || ch.kind === 'readme-query') throw new Error('人工补录只能写进自荐或人工渠道：' + channelId);
  if (!NAME_RE.test(String(name || ''))) throw new Error('仓库名要写成 owner/repo：' + name);
  return mergeChannel(prev, channelId, [{ id: null, n: String(name) }], {
    at: at, totalCount: null, fetched: 0, ranges: [], uncovered: [], incomplete: false, note: '人工补录'
  });
}

/* ---------- 联网跑一个渠道 ---------- */
export async function run(input) {
  const io = input.io;
  const fetchImpl = input.fetchImpl || fetch;
  const now = input.now || function () { return new Date(); };
  const log = input.log || function () {};
  const maxCalls = Number.isInteger(input.maxCalls) ? input.maxCalls : DEFAULT_MAX_CALLS;
  const delay = Number.isInteger(input.delayMs) ? input.delayMs : DEFAULT_DELAY_MS;
  const channel = channelById(input.channel);
  if (!channel || channel.kind !== 'readme-query') throw new Error('不认识的查询渠道：' + input.channel);

  const src = io.readFile(DISCOVERY_FILE);
  const prev = parseDiscovery(src);
  const problems = validateDiscovery(prev);
  if (problems.length) throw new Error(DISCOVERY_FILE + ' 有问题：' + problems.join('；'));

  let calls = 0;
  const cache = new Map();
  const headers = { Accept: 'application/vnd.github+json' };
  if (input.token) headers.Authorization = 'Bearer ' + input.token;
  const search = async function (q, page) {
    const key = q + '|' + page;
    if (cache.has(key)) return cache.get(key);
    if (calls >= maxCalls) return { ok: false, reason: 'budget' };
    calls++;
    const url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) +
      '&sort=' + encodeURIComponent(channel.sort || 'stars') + '&order=desc&per_page=' + PER_PAGE + '&page=' + page;
    let res;
    try { res = await fetchImpl(url, { headers: headers }); }
    catch (e) { return { ok: false, reason: 'network' }; }
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (res.status === 403 || res.status === 429) return { ok: false, reason: 'rate-limited' };
    if (!res.ok) return { ok: false, reason: 'http-' + res.status };
    const parsed = parseSearch(data);
    const out = parsed.ok ? { ok: true, total: parsed.total, incomplete: parsed.incomplete, items: parsed.items } : { ok: false, reason: parsed.reason };
    cache.set(key, out);
    return out;
  };
  const sleep = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); };

  const plan = await planRanges(function (q) { return search(q, 1); }, channel, {
    now: now(), maxCalls: maxCalls - calls, maxDepth: MAX_RANGE_DEPTH
  });
  log('区间划分：覆盖 ' + plan.ranges.length + ' 个，未覆盖 ' + plan.uncovered.length + ' 个' + (plan.incomplete ? '，接口报告结果不完整' : ''));

  const items = [];
  const covered = [];
  const uncovered = plan.uncovered.slice();
  for (const r of plan.ranges) {
    const q = queryFor(channel, r);
    let ok = true, reason = null;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const got = await search(q, page);
      if (!got.ok) { log('取结果失败（' + got.reason + '）：' + q); ok = false; reason = got.reason; break; }
      got.items.forEach(function (it) { const n = normalizeItem(it); if (n) items.push(n); });
      if (got.items.length < PER_PAGE) break;
      if (delay) await sleep(delay);
    }
    /* 取结果页失败：这个区间不能算已覆盖，记进未覆盖范围 */
    if (ok) covered.push(r);
    else uncovered.push(Object.assign({}, r, { reason: reason || 'unknown' }));
  }

  const at = isoSeconds(now());
  log('取结果：覆盖 ' + covered.length + ' 个区间，未覆盖 ' + uncovered.length + ' 个' + (plan.incomplete ? '，接口报告结果不完整' : ''));
  /* 一个已覆盖区间都没有（被限流、预算用完）时不写总数：0 会被读成「接口报告 0 条」 */
  const totalCount = covered.length ? covered.reduce(function (sum, r) { return sum + (Number.isInteger(r.total) ? r.total : 0); }, 0) : null;
  const next = mergeChannel(prev, channel.id, items, {
    at: at, totalCount: totalCount, fetched: items.length,
    ranges: covered, uncovered: uncovered, incomplete: plan.incomplete
  });
  if (input.dryRun === true) return { ok: true, changed: true, dryRun: true, added: next.added, fetched: items.length, ranges: covered, uncovered: uncovered, calls: calls };
  writeAtomically(io, DISCOVERY_FILE, serializeDiscovery(next, eolOf(src)), [function (back) {
    const bad = validateDiscovery(parseDiscovery(back));
    if (bad.length) throw new Error('新发现记录没通过校验：' + bad.join('；'));
  }]);
  return { ok: true, changed: true, added: next.added, fetched: items.length, ranges: covered, uncovered: uncovered, calls: calls };
}

/* ---------- 发布前检查 ---------- */
export function checkFiles(input) {
  const io = input.io;
  const problems = [];
  if (!io.exists(DISCOVERY_FILE)) return problems;
  try {
    const bad = validateDiscovery(parseDiscovery(io.readFile(DISCOVERY_FILE)));
    bad.forEach(function (b) { problems.push(DISCOVERY_FILE + '：' + b); });
  } catch (e) { problems.push(DISCOVERY_FILE + ' 读不了：' + e.message); }
  if (io.exists(DISCOVERY_FILE + '.tmp')) problems.push('有临时文件没清掉：' + DISCOVERY_FILE + '.tmp');
  let text = '';
  try { text = io.readFile(DISCOVERY_FILE); } catch (e) { return problems; }
  if (TOKEN_RE.test(text)) problems.push(DISCOVERY_FILE + ' 里有令牌或带令牌的请求头');
  return problems;
}

function intArg(argv, name, fallback) {
  const i = argv.indexOf(name);
  if (i < 0) return fallback;
  const v = Number(argv[i + 1]);
  return Number.isInteger(v) && v >= 0 ? v : fallback;
}

async function main(argv) {
  const io = nodeIo();
  if (argv.indexOf('--check') !== -1) {
    const problems = checkFiles({ io: io });
    problems.forEach(function (p) { console.error('✗ ' + p); });
    if (problems.length) process.exitCode = 1;
    else console.log('检查通过：发现记录格式、令牌扫描都没问题');
    return;
  }
  if (argv.indexOf('--list') !== -1) {
    CHANNELS.forEach(function (c) {
      console.log(c.id + ' · ' + c.kind + (c.query ? ' · ' + c.query + ' · 第 ' + c.queryVersion + ' 版' : ' · 没有查询，条目靠人工补录'));
    });
    return;
  }
  const dryRun = argv.indexOf('--dry-run') !== -1;
  const addAt = argv.indexOf('--add');
  if (addAt !== -1) {
    const name = argv[addAt + 1] || '';
    const channelId = argv[argv.indexOf('--channel') + 1] || '';
    const src = io.readFile(DISCOVERY_FILE);
    const prev = parseDiscovery(src);
    const at = isoSeconds(new Date());
    const next = addManual(prev, name, channelId, at);
    if (dryRun) { console.log('（不写文件）' + name + ' → ' + channelId); return; }
    writeAtomically(io, DISCOVERY_FILE, serializeDiscovery(next, eolOf(src)), [function (back) {
      const bad = validateDiscovery(parseDiscovery(back));
      if (bad.length) throw new Error('新发现记录没通过校验：' + bad.join('；'));
    }]);
    console.log('已补录 ' + name + ' → ' + channelId);
    return;
  }
  const channelId = argv[argv.indexOf('--channel') + 1] || '';
  const r = await run({
    io: io,
    channel: channelId,
    token: process.env.GITHUB_TOKEN || '',
    maxCalls: intArg(argv, '--max-calls', DEFAULT_MAX_CALLS),
    delayMs: intArg(argv, '--delay', DEFAULT_DELAY_MS),
    dryRun: dryRun,
    log: console.log
  });
  console.log((r.dryRun ? '（不写文件）' : '') + '渠道 ' + channelId + '：取回 ' + r.fetched + ' 条，新增仓库 ' + r.added + ' 个，未覆盖区间 ' + r.uncovered.length + ' 个，请求 ' + r.calls + ' 次');
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  main(process.argv.slice(2)).catch(function (e) {
    console.error(e && e.message ? e.message : e);
    process.exitCode = 1;
  });
}
