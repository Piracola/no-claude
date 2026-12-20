// 向 GitHub 查 MITNC-1.0 的 README 搜索命中总数，写进 js/data.js，并追加到 data/history.js 的时间序列。
// 历史文件是普通脚本（window.MITNC_HISTORY = …），静态站用 <script> 就能读，file:// 下也能读。
//
// 用法：
//   node .github/scripts/update-total.mjs                     联网取数，校验通过才写文件
//   node .github/scripts/update-total.mjs --refresh-evidence  不联网，只按快照重算抽查口径
//   node .github/scripts/update-total.mjs --check             发布前检查：文件格式、历史序列、令牌泄漏
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const QUERY = 'MITNC-1.0 in:readme';
export const QUERY_VERSION = 1;
export const SNAPSHOT_FILE = 'js/data.js';
export const HISTORY_FILE = 'data/history.js';
export const HISTORY_SCHEMA = 1;

const SNAPSHOT_RE = /^window\.MITNC_SNAPSHOT = (\{[\s\S]*\});\s*$/;
const HISTORY_RE = /^window\.MITNC_HISTORY = (\{[\s\S]*\});\s*$/;
const ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const TOKEN_RE = /(gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,}|Authorization["']?\s*:\s*["']?Bearer\s+[A-Za-z0-9._-]{20,})/;
const TEXT_EXT = /\.(js|mjs|json|html|css|md|txt|yml|yaml)$/i;

function isCount(v) { return Number.isInteger(v) && v >= 0; }
function isPositive(v) { return Number.isInteger(v) && v >= 1; }
function eolOf(src) { return String(src).indexOf('\r\n') === -1 ? '\n' : '\r\n'; }

export function isoSeconds(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error('时间无效：' + value);
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/* ---------- 快照 ---------- */
export function parseSnapshot(src) {
  const m = SNAPSHOT_RE.exec(String(src).trim());
  if (!m) throw new Error(SNAPSHOT_FILE + ' 不是 window.MITNC_SNAPSHOT = {…}; 的格式');
  return JSON.parse(m[1]);
}

export function serializeSnapshot(snap, eol) {
  return 'window.MITNC_SNAPSHOT = ' + JSON.stringify(snap) + ';' + (eol || '\n');
}

/* 仓库所有者账号：大小写归一后去重 */
export function ownerKey(repo) {
  const name = String((repo && repo.o) || String((repo && repo.n) || '').split('/')[0] || '');
  return name.toLowerCase();
}

/* 抽查口径只按快照里的旧 v 字段算：1 发现 NO CLAUDE 字样，0 检查未确认，缺值未检查。
   checkedAt 和 methodVersion 属于以后的独立核验流程，这里原样保留，没有就是 null。 */
export function computeEvidence(repos, prev) {
  const list = Array.isArray(repos) ? repos : [];
  const owners = new Set();
  let checked = 0;
  let keywordMatches = 0;
  let unconfirmed = 0;
  let unchecked = 0;
  list.forEach(function (r) {
    if (r && r.v === 1) { checked++; keywordMatches++; owners.add(ownerKey(r)); }
    else if (r && r.v === 0) { checked++; unconfirmed++; }
    else unchecked++;
  });
  const keep = prev && typeof prev === 'object' ? prev : {};
  return {
    sampleSize: list.length,
    checked: checked,
    keywordMatches: keywordMatches,
    ownerCount: owners.size,
    unconfirmed: unconfirmed,
    unchecked: unchecked,
    checkedAt: typeof keep.checkedAt === 'string' ? keep.checkedAt : null,
    methodVersion: typeof keep.methodVersion === 'string' ? keep.methodVersion : null
  };
}

/* ---------- 取数 ---------- */
export function readTotal(payload) {
  if (!payload || typeof payload !== 'object') return { ok: false, reason: 'bad-payload' };
  if (payload.incomplete_results !== false) return { ok: false, reason: 'incomplete' };
  if (!isCount(payload.total_count)) return { ok: false, reason: 'bad-total' };
  /* 0 命中只可能是索引维护或查询异常：宁可不更新，也不让站点显示 0 */
  if (payload.total_count < 1) return { ok: false, reason: 'empty-total' };
  return { ok: true, total: payload.total_count };
}

function headerValue(res, name) {
  if (!res || !res.headers || typeof res.headers.get !== 'function') return '';
  return res.headers.get(name) || '';
}

function retryAt(res) {
  const reset = Number(headerValue(res, 'x-ratelimit-reset'));
  if (!Number.isFinite(reset) || reset <= 0) return '';
  return isoSeconds(new Date(reset * 1000));
}

/* 失败一律不写文件：不完整、限流、超时、缺字段都保留上一份成功值，历史里留缺口 */
export async function fetchTotal(fetchImpl, options) {
  const opts = options || {};
  const query = opts.query || QUERY;
  const headers = { Accept: 'application/vnd.github+json' };
  if (opts.token) headers.Authorization = 'Bearer ' + opts.token;
  const url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(query) + '&per_page=1';
  let res;
  try { res = await fetchImpl(url, { headers: headers }); }
  catch (e) { return { ok: false, reason: 'network' }; }
  if (res.status === 403 || res.status === 429) {
    return { ok: false, reason: 'rate-limited', status: res.status, retryAt: retryAt(res) };
  }
  if (!res.ok) return { ok: false, reason: 'http-' + res.status, status: res.status };
  let payload;
  try { payload = await res.json(); }
  catch (e) { return { ok: false, reason: 'bad-json' }; }
  return readTotal(payload);
}

/* ---------- 历史序列 ---------- */
export function hourKey(iso) { return String(iso).slice(0, 13); }

function pointKey(p) { return hourKey(p.observedAt) + '|' + p.query + '|' + p.queryVersion; }

export function buildPoint(input) {
  const ev = input.evidence && typeof input.evidence === 'object' ? input.evidence : null;
  return {
    observedAt: isoSeconds(input.observedAt),
    query: input.query || QUERY,
    queryVersion: input.queryVersion || QUERY_VERSION,
    readmeTotal: input.total,
    snapshotAt: input.snapshotAt || null,
    sampleSize: ev ? ev.sampleSize : null,
    keywordMatches: ev ? ev.keywordMatches : null,
    ownerCount: ev ? ev.ownerCount : null,
    checkedAt: ev ? ev.checkedAt : null,
    methodVersion: ev ? ev.methodVersion : null
  };
}

/* 同一 UTC 小时、同一口径只留最后一次成功采样；数值不变也照样记一个新小时 */
export function upsertPoint(points, point) {
  const key = pointKey(point);
  const next = (Array.isArray(points) ? points : []).filter(function (p) { return pointKey(p) !== key; });
  next.push(point);
  next.sort(function (a, b) {
    if (a.observedAt !== b.observedAt) return a.observedAt < b.observedAt ? -1 : 1;
    return a.queryVersion - b.queryVersion;
  });
  return next;
}

export function validateHistory(hist) {
  const out = [];
  if (!hist || typeof hist !== 'object') return ['历史文件不是对象'];
  if (hist.schema !== HISTORY_SCHEMA) out.push('schema 不是 ' + HISTORY_SCHEMA);
  if (!Array.isArray(hist.points)) { out.push('points 不是数组'); return out; }
  const seen = new Set();
  let prev = '';
  hist.points.forEach(function (p, i) {
    const at = '第 ' + (i + 1) + ' 个点：';
    if (!p || typeof p !== 'object') { out.push(at + '不是对象'); return; }
    if (!ISO_SECONDS.test(String(p.observedAt)) || Number.isNaN(Date.parse(p.observedAt))) out.push(at + 'observedAt 不是 UTC 秒级时间');
    if (typeof p.query !== 'string' || !p.query) out.push(at + 'query 缺失');
    if (!Number.isInteger(p.queryVersion) || p.queryVersion < 1) out.push(at + 'queryVersion 不是正整数');
    if (!isPositive(p.readmeTotal)) out.push(at + 'readmeTotal 不是正整数');
    ['sampleSize', 'keywordMatches', 'ownerCount'].forEach(function (k) {
      if (p[k] != null && !isCount(p[k])) out.push(at + k + ' 不是非负整数或空');
    });
    ['snapshotAt', 'checkedAt'].forEach(function (k) {
      if (p[k] != null && !ISO_SECONDS.test(String(p[k]))) out.push(at + k + ' 不是 UTC 秒级时间或空');
    });
    if (p.methodVersion != null && typeof p.methodVersion !== 'string') out.push(at + 'methodVersion 不是字符串或空');
    const key = pointKey(p);
    if (seen.has(key)) out.push(at + '同一小时同一口径重复');
    seen.add(key);
    const at2 = String(p.observedAt);
    if (at2 < prev) out.push(at + '时间乱序');
    if (at2 > prev) prev = at2;
  });
  return out;
}

export function parseHistory(src) {
  const m = HISTORY_RE.exec(String(src).trim());
  if (!m) throw new Error(HISTORY_FILE + ' 不是 window.MITNC_HISTORY = {…}; 的格式');
  return JSON.parse(m[1]);
}

export function serializeHistory(hist, eol) {
  const e = eol || '\n';
  const lines = hist.points.map(function (p) { return JSON.stringify(p); });
  return 'window.MITNC_HISTORY = {' + e +
    '"schema": ' + JSON.stringify(hist.schema) + ',' + e +
    '"points": [' + e + lines.join(',' + e) + e + ']' + e +
    '};' + e;
}

/* ---------- 写文件 ---------- */
export function nodeIo() {
  return {
    readFile: function (p) { return fs.readFileSync(p, 'utf8'); },
    writeFile: function (p, d) { fs.writeFileSync(p, d); },
    rename: function (a, b) { fs.renameSync(a, b); },
    exists: function (p) { return fs.existsSync(p); },
    remove: function (p) { fs.rmSync(p, { force: true }); }
  };
}

/* 先写临时文件、读回来校验，再替换正式文件 */
export function writeAtomically(io, file, text, validators) {
  const tmp = file + '.tmp';
  io.writeFile(tmp, text);
  try {
    const back = io.readFile(tmp);
    if (back !== text) throw new Error(file + ' 临时文件内容对不上');
    (validators || []).forEach(function (v) { v(back); });
  } catch (e) {
    if (io.remove) io.remove(tmp);
    throw e;
  }
  io.rename(tmp, file);
}

export function refreshEvidence(input) {
  const io = input.io;
  const snapSrc = io.readFile(SNAPSHOT_FILE);
  const snap = parseSnapshot(snapSrc);
  const evidence = computeEvidence(snap.repos, snap.evidence);
  const next = Object.assign({}, snap, { evidence: evidence });
  const out = serializeSnapshot(next, eolOf(snapSrc));
  if (out === snapSrc) return { changed: false, evidence: evidence };
  writeAtomically(io, SNAPSHOT_FILE, out, [parseSnapshot]);
  return { changed: true, evidence: evidence };
}

export async function run(input) {
  const io = input.io;
  const fetchImpl = input.fetchImpl || fetch;
  const now = input.now || function () { return new Date(); };
  const log = input.log || function () {};
  const snapSrc = io.readFile(SNAPSHOT_FILE);
  const snap = parseSnapshot(snapSrc);
  const histSrc = io.readFile(HISTORY_FILE);
  const hist = parseHistory(histSrc);
  const problems = validateHistory(hist);
  if (problems.length) throw new Error('历史文件有问题：' + problems.join('；'));

  const got = await fetchTotal(fetchImpl, { token: input.token || '', query: input.query });
  if (!got.ok) {
    log('没取到总数（' + got.reason + '），保留上一份数据' + (got.retryAt ? '，建议 ' + got.retryAt + ' 之后再试' : ''));
    return { ok: false, reason: got.reason, changed: false };
  }

  const observedAt = isoSeconds(now());
  const evidence = computeEvidence(snap.repos, snap.evidence);
  const point = buildPoint({
    observedAt: observedAt,
    total: got.total,
    query: input.query,
    snapshotAt: snap.generatedAt || null,
    evidence: evidence
  });
  const nextHist = { schema: HISTORY_SCHEMA, points: upsertPoint(hist.points, point) };
  const nextSnap = Object.assign({}, snap, { total: got.total, totalAt: observedAt, evidence: evidence });
  const snapOut = serializeSnapshot(nextSnap, eolOf(snapSrc));
  const histOut = serializeHistory(nextHist, eolOf(histSrc));

  if (snapOut === snapSrc && histOut === histSrc) {
    log('总数没变：' + got.total + '，文件也没变');
    return { ok: true, changed: false, total: got.total, observedAt: observedAt };
  }

  const snapTmp = SNAPSHOT_FILE + '.tmp';
  const histTmp = HISTORY_FILE + '.tmp';
  io.writeFile(snapTmp, snapOut);
  io.writeFile(histTmp, histOut);
  let checked = null;
  try {
    if (io.readFile(snapTmp) !== snapOut || io.readFile(histTmp) !== histOut) throw new Error('临时文件内容对不上');
    const nextSnapParsed = parseSnapshot(snapOut);
    checked = parseHistory(histOut);
    const bad = validateHistory(checked);
    if (bad.length) throw new Error('新历史文件没通过校验：' + bad.join('；'));
    const mine = checked.points.filter(function (p) {
      return p.observedAt === point.observedAt && p.query === point.query && p.queryVersion === point.queryVersion;
    })[0];
    if (!mine || nextSnapParsed.total !== mine.readmeTotal || nextSnapParsed.totalAt !== mine.observedAt) {
      throw new Error('新快照和历史序列里对应的点对不上');
    }
  } catch (e) {
    if (io.remove) { io.remove(snapTmp); io.remove(histTmp); }
    throw e;
  }
  io.rename(snapTmp, SNAPSHOT_FILE);
  io.rename(histTmp, HISTORY_FILE);
  log('总数 ' + got.total + '（' + observedAt + '），历史共 ' + checked.points.length + ' 个点');
  return { ok: true, changed: true, total: got.total, observedAt: observedAt, points: checked.points.length };
}

/* ---------- 发布前检查 ---------- */
export function checkRepo(input) {
  const io = input.io;
  const files = input.files || [];
  const problems = [];
  let snap = null;
  try { snap = parseSnapshot(io.readFile(SNAPSHOT_FILE)); }
  catch (e) { problems.push(SNAPSHOT_FILE + ' 读不了：' + e.message); }
  if (snap) {
    if (!isPositive(snap.total)) problems.push(SNAPSHOT_FILE + ' 的 total 不是正整数');
    if (snap.totalAt != null && !ISO_SECONDS.test(String(snap.totalAt))) problems.push(SNAPSHOT_FILE + ' 的 totalAt 不是 UTC 秒级时间');
    if (!Array.isArray(snap.repos)) problems.push(SNAPSHOT_FILE + ' 的 repos 不是数组');
    if (snap.evidence != null) {
      if (typeof snap.evidence !== 'object') {
        problems.push(SNAPSHOT_FILE + ' 的 evidence 不是对象');
      } else {
        const missing = ['sampleSize', 'checked', 'keywordMatches', 'ownerCount', 'unconfirmed', 'unchecked']
          .filter(function (k) { return !isCount(snap.evidence[k]); });
        if (missing.length) problems.push(SNAPSHOT_FILE + ' 的 evidence 字段不是非负整数：' + missing.join('、'));
      }
    }
  }
  try {
    const bad = validateHistory(parseHistory(io.readFile(HISTORY_FILE)));
    bad.forEach(function (b) { problems.push(HISTORY_FILE + '：' + b); });
  } catch (e) { problems.push(HISTORY_FILE + ' 读不了：' + e.message); }
  [SNAPSHOT_FILE, HISTORY_FILE].forEach(function (f) {
    if (io.exists(f + '.tmp')) problems.push('有临时文件没清掉：' + f + '.tmp');
  });
  files.forEach(function (f) {
    let text = '';
    try { text = io.readFile(f); } catch (e) { problems.push(f + ' 读不了：' + e.message); return; }
    if (TOKEN_RE.test(text)) problems.push(f + ' 里有令牌或带令牌的请求头');
  });
  return problems;
}

function publishedFiles() {
  const roots = ['index.html', 'robots.txt', 'README.md', 'css', 'js', 'data', '.github'];
  const out = [];
  roots.forEach(function (root) {
    if (!fs.existsSync(root)) return;
    if (fs.statSync(root).isFile()) { out.push(root); return; }
    fs.readdirSync(root, { recursive: true }).forEach(function (rel) {
      const p = path.join(root, String(rel));
      if (fs.statSync(p).isFile() && TEXT_EXT.test(p)) out.push(p);
    });
  });
  return out;
}

async function main(argv) {
  const io = nodeIo();
  if (argv.indexOf('--check') !== -1) {
    const problems = checkRepo({ io: io, files: publishedFiles() });
    problems.forEach(function (p) { console.error('✗ ' + p); });
    if (problems.length) process.exitCode = 1;
    else console.log('检查通过：快照、历史序列、令牌扫描都没问题');
    return;
  }
  if (argv.indexOf('--refresh-evidence') !== -1) {
    const r = refreshEvidence({ io: io });
    console.log((r.changed ? '已重算抽查口径：' : '抽查口径没变：') + JSON.stringify(r.evidence));
    return;
  }
  const r = await run({ io: io, token: process.env.GITHUB_TOKEN || '', log: console.log });
  if (!r.ok) {
    console.error('没更新：' + r.reason);
    process.exitCode = 1;   // 让 Actions 日志能看出这一小时没取到数；工作流里这一步是 continue-on-error
  }
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  main(process.argv.slice(2)).catch(function (e) {
    console.error(e && e.message ? e.message : e);
    process.exitCode = 1;
  });
}
