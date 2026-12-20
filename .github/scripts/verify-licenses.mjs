// 增量核验：读同一提交下的根目录许可证文件，把结果写进 data/verification.js。
// 核验和总数刷新是两件事：这里不碰 js/data.js 和 data/history.js，失败也不影响部署。
//
// 用法（都在仓库根目录跑）：
//   node .github/scripts/verify-licenses.mjs --dry-run        不联网，只列出待核验项和顺序
//   node .github/scripts/verify-licenses.mjs                  联网核验；每核验一个就保存一次进度
//       --max-repos 25   一次最多核验多少个仓库（默认 25）
//       --max-calls 120  一次最多发多少个 API 请求（默认 120）
//       --reserve 15     配额剩余多少时停下（默认 15）
//   node .github/scripts/verify-licenses.mjs --sync-legacy    不联网，按 data/verified.json 重写 data/legacy-check.js
//   node .github/scripts/verify-licenses.mjs --baseline-first-seen   不联网，把快照里的仓库第一次见到的时间记进登记簿；
//       首次全量导入标「基线导入」，之后的算新发现。加 --dry-run 只看要写多少，不写文件。
//   node .github/scripts/verify-licenses.mjs --check           发布前检查：两个数据文件的格式、令牌泄漏、残留临时文件
//
// 模板登记簿在 js/licenses.js：核验结果记模板标识、模板版本、规则版本和被检查文件的提交。
// 模板或规则升级后，旧记录保留当时的版本号，不回写成新版本；版本对不上的记录会排进复查。
// 写文件：data/verification.js（核验记录、首次发现时间）和 data/legacy-check.js（由 data/verified.json 生成，内容不变就不重写）。
// 凭据错误（401 或非限流 403）不是仓库的事实：不写任何记录、不覆盖已有结论，本轮停止并以非零退出码结束。
// 令牌只放在请求头里，不写进任何文件或日志。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import evidence from '../../js/evidence.js';
import licenses from '../../js/licenses.js';
import { nodeIo, writeAtomically, isoSeconds, parseSnapshot, SNAPSHOT_FILE } from './update-total.mjs';
import { DISCOVERY_FILE, parseDiscovery, validateDiscovery } from './discover.mjs';

export const REGISTER_FILE = 'data/verification.js';
export const LEGACY_FILE = 'data/legacy-check.js';
export const LEGACY_SOURCE = 'data/verified.json';
export const REGISTER_SCHEMA = 1;
export const DEFAULT_MAX_REPOS = 25;
export const DEFAULT_MAX_CALLS = 120;
export const DEFAULT_RESERVE = 15;
export const MAX_FILES_PER_REPO = 3;
export const RECHECK_DAYS = 30;
export const STALE_MIN_AGE_MS = 24 * 3600 * 1000;
export const FIRST_SEEN_KINDS = ['baseline', 'discovered'];
export const SEEN_KEY_RE = /^(?:id:\d+|name:[a-z0-9_.\-/]+)$/;

const REGISTER_RE = /^window\.MITNC_VERIFICATION = (\{[\s\S]*\});\s*$/;
const LEGACY_RE = /^window\.MITNC_LEGACY_CHECK = (\{[\s\S]*\});\s*$/;
const ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const COMMIT_RE = /^[0-9a-f]{40}$/;
const TOKEN_RE = /(gh[pousr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,}|Authorization["']?\s*:\s*["']?Bearer\s+[A-Za-z0-9._-]{20,})/;

function eolOf(src) { return String(src).indexOf('\r\n') === -1 ? '\n' : '\r\n'; }

/* ---------- 数据文件 ---------- */
export function parseRegister(src) {
  const m = REGISTER_RE.exec(String(src).trim());
  if (!m) throw new Error(REGISTER_FILE + ' 不是 window.MITNC_VERIFICATION = {…}; 的格式');
  try { return JSON.parse(m[1]); }
  catch (e) { throw new Error(REGISTER_FILE + ' 里的 JSON 读不了：' + e.message); }
}

export function serializeRegister(reg, eol) {
  const e = eol || '\n';
  const lines = Object.keys(reg.records).sort().map(function (k) {
    return JSON.stringify(k) + ': ' + JSON.stringify(reg.records[k]);
  });
  const seen = reg.firstSeen && typeof reg.firstSeen === 'object' ? reg.firstSeen : {};
  const seenLines = Object.keys(seen).sort().map(function (k) {
    return JSON.stringify(k) + ': ' + JSON.stringify(seen[k]);
  });
  return 'window.MITNC_VERIFICATION = {' + e +
    '"schema": ' + JSON.stringify(reg.schema) + ',' + e +
    '"methodVersion": ' + JSON.stringify(reg.methodVersion) + ',' + e +
    '"generatedAt": ' + JSON.stringify(reg.generatedAt == null ? null : reg.generatedAt) + ',' + e +
    '"baselineAt": ' + JSON.stringify(reg.baselineAt == null ? null : reg.baselineAt) + ',' + e +
    '"records": {' + e + (lines.length ? lines.join(',' + e) + e : '') + '},' + e +
    '"firstSeen": {' + e + (seenLines.length ? seenLines.join(',' + e) + e : '') + '}' + e +
    '};' + e;
}

export function validateRegister(reg) {
  const out = [];
  if (!reg || typeof reg !== 'object') return ['核验记录不是对象'];
  if (reg.schema !== REGISTER_SCHEMA) out.push('schema 不是 ' + REGISTER_SCHEMA);
  if (typeof reg.methodVersion !== 'string' || !reg.methodVersion) out.push('methodVersion 缺失');
  if (reg.generatedAt != null && !ISO_SECONDS.test(String(reg.generatedAt))) out.push('generatedAt 不是 UTC 秒级时间或空');
  if (reg.baselineAt != null && !ISO_SECONDS.test(String(reg.baselineAt))) out.push('baselineAt 不是 UTC 秒级时间或空');
  if (!reg.records || typeof reg.records !== 'object' || Array.isArray(reg.records)) {
    out.push('records 不是对象');
    return out;
  }
  if (reg.firstSeen != null) {
    if (typeof reg.firstSeen !== 'object' || Array.isArray(reg.firstSeen)) out.push('firstSeen 不是对象');
    else Object.keys(reg.firstSeen).forEach(function (k) {
      const e = reg.firstSeen[k];
      if (!e || typeof e !== 'object' || Array.isArray(e)) { out.push('firstSeen ' + k + ' 不合格'); return; }
      if (!SEEN_KEY_RE.test(k)) out.push('firstSeen ' + k + ' 的键格式不对');
      if (!ISO_SECONDS.test(String(e.at || ''))) out.push('firstSeen ' + k + ' 的时间不是 UTC 秒级');
      if (FIRST_SEEN_KINDS.indexOf(e.kind) < 0) out.push('firstSeen ' + k + ' 的类型不认识');
    });
  }
  Object.keys(reg.records).forEach(function (k) {
    const rec = evidence.normalizeRecord(reg.records[k]);
    if (!rec) { out.push('记录 ' + k + ' 不合格'); return; }
    if (evidence.repoKey({ id: rec.id, n: rec.n }) !== k) out.push('记录 ' + k + ' 的键和内容对不上');
  });
  return out;
}

/* 旧抽查只留下「哪个文件里出现了 NO CLAUDE 字样」；other 字段含义不明，不带进来 */
export function buildLegacy(verified) {
  const records = {};
  (Array.isArray(verified) ? verified : []).forEach(function (e) {
    if (!e || e.verified !== true || typeof e.full_name !== 'string' || typeof e.file !== 'string' || !e.file) return;
    records[e.full_name.toLowerCase()] = { file: e.file };
  });
  return { source: LEGACY_SOURCE, records: records };
}

export function parseLegacy(src) {
  const m = LEGACY_RE.exec(String(src).trim());
  if (!m) throw new Error(LEGACY_FILE + ' 不是 window.MITNC_LEGACY_CHECK = {…}; 的格式');
  try { return JSON.parse(m[1]); }
  catch (e) { throw new Error(LEGACY_FILE + ' 里的 JSON 读不了：' + e.message); }
}

export function serializeLegacy(leg, eol) {
  const e = eol || '\n';
  const lines = Object.keys(leg.records).sort().map(function (k) {
    return JSON.stringify(k) + ': ' + JSON.stringify(leg.records[k]);
  });
  return 'window.MITNC_LEGACY_CHECK = {' + e +
    '"source": ' + JSON.stringify(leg.source) + ',' + e +
    '"records": {' + e + (lines.length ? lines.join(',' + e) + e : '') + '}' + e +
    '};' + e;
}

/* ---------- 选谁核验 ----------
   顺序：上次没取到数的重试 → 新发现（登记簿里标成新发现的）→ 旧规则命中待复查 → 旧规则未确认 → 未检查 → 推送后待复查 → 版本或到期复查。
   旧快照条目沿用快照顺序（按星标），样本有偏，不外推。 */
/* 新发现的真实来源：快照自带的 fs、登记簿的 firstSeen（核验脚本自己写的）、发现记录的 firstSeenAt（发现渠道写的）。 */
export function seenAt(repo, seen, disc) {
  const own = evidence.firstSeenOf(repo);
  if (own) return own;
  const key = evidence.repoKey(repo);
  const e = seen && seen[key];
  if (e && e.kind === 'discovered') return e.at;
  const d = disc && disc[key];
  return d ? d.at : null;
}

/* 发现记录里的 firstSeenAt：data/discovery.js 写的首次发现时间 */
export function discoverySeen(discovery) {
  const out = {};
  (discovery && Array.isArray(discovery.repos) ? discovery.repos : []).forEach(function (r) {
    if (!r || typeof r.n !== 'string' || !r.n) return;
    if (!ISO_SECONDS.test(String(r.firstSeenAt || ''))) return;
    const entry = { at: r.firstSeenAt, kind: 'discovered' };
    /* 快照里的条目可能没有编号：编号和 owner/repo 两种键都记上 */
    [evidence.repoKey(r), 'name:' + String(r.n).toLowerCase()].forEach(function (k) { if (!out[k]) out[k] = entry; });
  });
  return out;
}

/* 候选：快照里的仓库，加上发现记录里还没进快照的仓库（按仓库键去重，快照优先） */
export function candidateRepos(snapRepos, discRepos) {
  const out = [];
  const seen = {};
  const push = function (r) {
    if (!r || typeof r.n !== 'string' || !r.n) return;
    const idKey = Number.isInteger(r.id) ? 'id:' + r.id : '';
    const nKey = 'name:' + String(r.n).toLowerCase();
    if ((idKey && seen[idKey]) || seen[nKey]) return;
    if (idKey) seen[idKey] = true;
    seen[nKey] = true;
    out.push(r);
  };
  (Array.isArray(snapRepos) ? snapRepos : []).forEach(push);
  (Array.isArray(discRepos) ? discRepos : []).forEach(function (r) {
    push({ id: Number.isInteger(r.id) ? r.id : null, n: r.n, v: null, p: '', fs: null });
  });
  return out;
}

/* 模板或规则升级过：旧记录按当时的版本解释，但要排进复查，等复查通过才换成新版本 */
export function versionDrift(rec) {
  if (!rec || typeof rec !== 'object') return false;
  if (typeof rec.methodVersion === 'string' && rec.methodVersion && rec.methodVersion !== evidence.METHOD_VERSION) return true;
  if (typeof rec.templateId === 'string' && rec.templateId && typeof rec.templateVersion === 'string' && rec.templateVersion) {
    return licenses.versionOf(rec.templateId) !== rec.templateVersion;
  }
  return false;
}

export function checkReason(repo, rec, nowMs, seen, disc) {
  if (!rec) {
    if (seenAt(repo, seen, disc)) return 'new';
    return repo.v === 1 ? 'legacy-keyword' : (repo.v === 0 ? 'legacy-unconfirmed' : 'legacy-unchecked');
  }
  if (rec.transient) return 'retry';
  const checked = Date.parse(rec.checkedAt);
  if (Number.isNaN(checked)) return 'due';
  const pushed = Date.parse(repo.p || '');
  if (!Number.isNaN(pushed) && pushed > checked && nowMs - checked >= STALE_MIN_AGE_MS) return 'stale';
  if (versionDrift(rec)) return 'due';
  if (rec.needsReview || rec.status === 'keyword' || rec.status === 'failed') {
    if (nowMs - checked >= RECHECK_DAYS * 86400000) return 'due';
  }
  return null;
}

const GROUP = { retry: 0, new: 1, 'legacy-keyword': 2, 'legacy-unconfirmed': 3, 'legacy-unchecked': 4, stale: 5, due: 6 };

export function selectCandidates(repos, records, nowMs, seen, disc) {
  const out = [];
  (Array.isArray(repos) ? repos : []).forEach(function (repo, index) {
    if (!repo || typeof repo.n !== 'string') return;
    const rec = records[evidence.repoKey(repo)] || null;
    const why = checkReason(repo, rec, nowMs, seen, disc);
    if (!why) return;
    out.push({ repo: repo, why: why, index: index, at: why === 'new' ? seenAt(repo, seen, disc) : (rec ? rec.checkedAt : '') });
  });
  out.sort(function (a, b) {
    if (GROUP[a.why] !== GROUP[b.why]) return GROUP[a.why] - GROUP[b.why];
    if (a.at !== b.at) return a.why === 'new' ? (a.at > b.at ? -1 : 1) : (a.at < b.at ? -1 : 1);
    return a.index - b.index;
  });
  return out;
}

/* ---------- 取文件 ---------- */
function headerValue(res, name) {
  if (!res || !res.headers || typeof res.headers.get !== 'function') return '';
  return res.headers.get(name) || '';
}

export async function github(fetchImpl, url, opts) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (opts && opts.token) headers.Authorization = 'Bearer ' + opts.token;
  let res;
  try { res = await fetchImpl(url, { headers: headers }); }
  catch (e) { return { ok: false, reason: 'network', transient: true, remaining: null }; }
  /* 没有这个响应头就当不知道，不能把空字符串当成 0 */
  const raw = headerValue(res, 'x-ratelimit-remaining');
  const left = raw === '' ? NaN : Number(raw);
  const remaining = Number.isFinite(left) ? left : null;
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  const message = data && typeof data.message === 'string' ? data.message : '';
  /* 凭据问题：401，或消息明说凭据不对的 403。都不是仓库的事实，不能写进记录。
     仓库级的 403（被封、SAML）照旧记「检查失败」；abuse detection 按限流处理。 */
  if (res.status === 401) return { ok: false, reason: 'http-401', transient: false, credential: true, remaining: remaining };
  if (res.status === 403 || res.status === 429) {
    const limited = res.status === 429 || remaining === 0 || /rate limit|abuse detection|secondary rate/i.test(message);
    const credential = !limited && /bad credentials|token expired|invalid token|requires authentication/i.test(message);
    return { ok: false, reason: limited ? 'rate-limited' : 'http-403', transient: limited, credential: credential, remaining: remaining };
  }
  if (res.status === 404) return { ok: false, reason: 'http-404', transient: false, remaining: remaining };
  if (!res.ok) {
    return { ok: false, reason: res.status >= 500 ? 'http-5xx' : 'http-' + res.status, transient: res.status >= 500, remaining: remaining };
  }
  if (data == null) return { ok: false, reason: 'bad-json', transient: true, remaining: remaining };
  return { ok: true, data: data, remaining: remaining };
}

export function readBlob(name, data) {
  if (!data || data.encoding !== 'base64' || typeof data.content !== 'string') return { name: name, text: null, reason: 'unreadable' };
  let buf;
  try { buf = Buffer.from(data.content.replace(/\s+/g, ''), 'base64'); }
  catch (e) { return { name: name, text: null, reason: 'unreadable' }; }
  if (buf.length > evidence.MAX_FILE_BYTES) return { name: name, text: null, reason: 'too-large' };
  if (buf.indexOf(0) !== -1) return { name: name, text: null, reason: 'not-text' };
  return { name: name, text: buf.toString('utf8') };
}

/* 同一提交：先取默认分支的提交号，再按这个提交列根目录，最后按 blob 取内容 */
export async function fetchRepoFiles(fetchImpl, repo, opts) {
  const o = opts || {};
  const base = 'https://api.github.com/repos/' + String(repo.n).split('/').map(encodeURIComponent).join('/');
  let calls = 0;
  let remaining = null;
  const step = async function (url) {
    if (Number.isInteger(o.maxCalls) && calls >= o.maxCalls) return { ok: false, reason: 'budget', budgetStop: true, remaining: remaining };
    calls++;
    const got = await github(fetchImpl, url, o);
    if (got.remaining != null) remaining = got.remaining;
    return got;
  };
  const fail = function (got) {
    return { ok: false, reason: got.reason, transient: !!got.transient, credential: !!got.credential, budgetStop: !!got.budgetStop, calls: calls, remaining: remaining };
  };

  const head = await step(base + '/commits/HEAD');
  if (!head.ok) return fail(head);
  const commit = head.data && typeof head.data.sha === 'string' ? head.data.sha : '';
  if (!COMMIT_RE.test(commit)) return fail({ reason: 'bad-json', transient: true });

  const list = await step(base + '/contents/?ref=' + commit);
  if (!list.ok) return fail(list);
  if (!Array.isArray(list.data)) return fail({ reason: 'bad-json', transient: true });
  const candidates = evidence.findLicenseFiles(list.data.map(function (e) {
    return { name: e && e.name, type: e && e.type, size: e && e.size, sha: e && e.sha };
  }));

  const files = [];
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (i >= MAX_FILES_PER_REPO) { files.push({ name: c.name, text: null, reason: 'not-read' }); continue; }
    if (Number.isInteger(c.size) && c.size > evidence.MAX_FILE_BYTES) { files.push({ name: c.name, text: null, reason: 'too-large' }); continue; }
    if (!COMMIT_RE.test(String(c.sha || ''))) { files.push({ name: c.name, text: null, reason: 'unreadable' }); continue; }
    const blob = await step(base + '/git/blobs/' + c.sha);
    if (!blob.ok) return fail(blob);
    files.push(readBlob(c.name, blob.data));
  }
  return { ok: true, commit: commit, files: files, calls: calls, remaining: remaining };
}

/* ---------- 生成记录 ---------- */
function summaryOf(rec) {
  return {
    checkedAt: rec.checkedAt || '',
    status: rec.status,
    type: rec.type || 'unknown',
    templateId: rec.templateId || null,
    templateVersion: rec.templateVersion || null,
    commit: rec.commit || '',
    methodVersion: rec.methodVersion || '',
    reason: rec.reason || null,
    /* 旧结论要能整块显示：文件、片段、标记和逐文件结论都留着 */
    file: rec.file || null,
    files: rec.files || [],
    keyword: rec.keyword === true,
    clause: rec.clause === true,
    missing: rec.missing || [],
    flags: rec.flags || [],
    needsReview: rec.needsReview === true,
    diff: rec.diff || null,
    snippet: rec.snippet || '',
    fileResults: rec.fileResults || []
  };
}

/* 结论或版本变了才留历史：旧结论带着当时的模板版本和规则版本，不回写成新版本 */
function conclusionOf(rec) {
  return [rec.status, rec.type, rec.templateId || '', rec.templateVersion || '', rec.commit || '', rec.methodVersion || ''].join('|');
}

function withHistory(next, prev) {
  const old = prev && Array.isArray(prev.history) ? prev.history.slice() : [];
  if (prev && typeof prev === 'object' && prev.status && conclusionOf(prev) !== conclusionOf(next)) old.push(summaryOf(prev));
  next.history = old.slice(-evidence.MAX_HISTORY);
  return next;
}

export function buildRecord(repo, got, checkedAt, opts) {
  const o = opts || {};
  const templates = o.templates || licenses.TEMPLATES;
  const base = {
    id: Number.isInteger(repo.id) ? repo.id : null,
    n: repo.n,
    commit: got && got.ok ? got.commit : '',
    checkedAt: checkedAt,
    methodVersion: evidence.METHOD_VERSION,
    file: null, files: [], keyword: false, clause: false, templateId: null, templateVersion: null,
    missing: [], flags: [], needsReview: false, diff: null, snippet: '', fileResults: []
  };
  if (!got || !got.ok) {
    return withHistory(Object.assign(base, { status: 'failed', type: 'unknown', reason: got ? got.reason : 'network', transient: !!(got && got.transient) }), o.prev);
  }
  const r = evidence.classifyFiles(got.files, { templates: templates });
  return withHistory(Object.assign(base, {
    status: r.status, type: r.type, file: r.file, files: r.files,
    keyword: r.keyword, clause: r.clause, templateId: r.templateId, templateVersion: r.templateVersion,
    missing: r.missing, flags: r.flags, needsReview: r.needsReview,
    diff: r.diff, snippet: r.snippet, reason: r.reason, transient: r.transient,
    fileResults: evidence.classifyEach(got.files, { templates: templates })
  }), o.prev);
}

/* ---------- 跑一轮 ---------- */
function saveRegister(io, reg, eol) {
  writeAtomically(io, REGISTER_FILE, serializeRegister(reg, eol), [function (back) {
    const bad = validateRegister(parseRegister(back));
    if (bad.length) throw new Error('新核验记录没通过校验：' + bad.join('；'));
  }]);
}

export function syncLegacy(io) {
  if (!io.exists(LEGACY_SOURCE)) return { changed: false, missing: true };
  const src = io.readFile(LEGACY_SOURCE);
  const out = serializeLegacy(buildLegacy(JSON.parse(src)), eolOf(src));
  let current = '';
  try { current = io.readFile(LEGACY_FILE); } catch (e) { current = ''; }
  if (current === out) return { changed: false };
  writeAtomically(io, LEGACY_FILE, out, [parseLegacy]);
  return { changed: true };
}

export async function run(input) {
  const io = input.io;
  const fetchImpl = input.fetchImpl || fetch;
  const now = input.now || function () { return new Date(); };
  const log = input.log || function () {};
  const maxRepos = Number.isInteger(input.maxRepos) ? input.maxRepos : DEFAULT_MAX_REPOS;
  const maxCalls = Number.isInteger(input.maxCalls) ? input.maxCalls : DEFAULT_MAX_CALLS;
  const reserve = Number.isInteger(input.reserve) ? input.reserve : DEFAULT_RESERVE;

  const regSrc = io.readFile(REGISTER_FILE);
  const reg = parseRegister(regSrc);
  const problems = validateRegister(reg);
  if (problems.length) throw new Error(REGISTER_FILE + ' 有问题：' + problems.join('；'));
  const eol = eolOf(regSrc);
  const snap = parseSnapshot(io.readFile(SNAPSHOT_FILE));
  /* 发现渠道的仓库也要核验：读不到发现记录就直接报错，不能悄悄只核验快照 */
  const discovery = io.exists(DISCOVERY_FILE) ? parseDiscovery(io.readFile(DISCOVERY_FILE)) : { repos: [] };
  const discSeen = discoverySeen(discovery);
  const records = Object.assign({}, reg.records);
  const firstSeen = Object.assign({}, reg.firstSeen || {});
  const nowMs = now().getTime();
  const candidates = selectCandidates(candidateRepos(snap.repos, discovery.repos), records, nowMs, firstSeen, discSeen);
  if (!candidates.length) {
    log('没有待核验的项目');
    return { ok: true, checked: 0, changed: false, stop: 'nothing-to-do', pending: 0, calls: 0 };
  }

  let calls = 0, checked = 0, stop = null, remaining = null;
  for (const c of candidates) {
    if (checked >= maxRepos) { stop = 'max-repos'; break; }
    if (remaining != null && remaining <= reserve) { stop = 'reserve'; break; }
    const got = await fetchRepoFiles(fetchImpl, c.repo, { token: input.token || '', maxCalls: maxCalls - calls });
    calls += got.calls || 0;
    if (got.remaining != null) remaining = got.remaining;
    if (got.budgetStop) { stop = 'max-calls'; break; }
    if (!got.ok && got.reason === 'rate-limited') { stop = 'rate-limited'; break; }
    /* 凭据问题不是仓库的事实：不写记录、不覆盖已有结论，本轮直接停 */
    if (got.credential) { stop = 'credential'; break; }
    const key = evidence.repoKey(c.repo);
    const prev = records[key] || null;
    const rec = buildRecord(c.repo, got, isoSeconds(now()), { prev: prev });
    records[key] = rec;
    /* 第一次见到这个仓库就把时间记下来：登记簿还没做过基线导入时算基线导入，之后的才算新发现 */
    if (!firstSeen[key]) {
      const d = discSeen[key];
      firstSeen[key] = d ? { at: d.at, kind: 'discovered' } : { at: rec.checkedAt, kind: reg.baselineAt == null ? 'baseline' : 'discovered' };
    }
    /* 每核验一个就落盘：中途失败或被杀掉，下次从进度接着跑 */
    saveRegister(io, Object.assign({}, reg, {
      generatedAt: isoSeconds(now()), methodVersion: evidence.METHOD_VERSION, records: records, firstSeen: firstSeen
    }), eol);
    checked++;
    log(c.why + ' · ' + c.repo.n + ' · ' + rec.status + (rec.type !== 'unknown' ? ' / ' + rec.type : '') + (rec.reason ? '（' + rec.reason + '）' : ''));
  }
  const pending = candidates.length - checked;
  if (stop === 'credential') {
    log('GitHub 拒绝了凭据（401 或凭据类 403）：' + (checked ? '已核验的 ' + checked + ' 条已经落盘，' : '没有写任何记录，') + '本轮到此停止。请检查 GITHUB_TOKEN 是否过期或写错。');
  }
  log('核验 ' + checked + ' 个，请求 ' + calls + ' 次，剩余待核验 ' + pending + ' 个' +
    (stop ? '，本次停在：' + stop : '') + (remaining != null ? '，配额剩余 ' + remaining : ''));
  return { ok: stop !== 'credential', checked: checked, changed: checked > 0, stop: stop, pending: pending, calls: calls, remaining: remaining };
}

/* ---------- 首次发现时间的长期写入者 ----------
   不联网：把快照里的仓库第一次见到的时间写进登记簿。登记簿还没有 baselineAt 时是首次全量导入，
   全部标「基线导入」；之后才出现的新仓库算新发现。重复跑不会改已经记下的时间。 */
export function baselineFirstSeen(input) {
  const io = input.io;
  const now = input.now || function () { return new Date(); };
  const regSrc = io.readFile(REGISTER_FILE);
  const reg = parseRegister(regSrc);
  const problems = validateRegister(reg);
  if (problems.length) throw new Error(REGISTER_FILE + ' 有问题：' + problems.join('；'));
  const snap = parseSnapshot(io.readFile(SNAPSHOT_FILE));
  const firstSeen = Object.assign({}, reg.firstSeen || {});
  const at = isoSeconds(now());
  const kind = reg.baselineAt == null ? 'baseline' : 'discovered';
  let added = 0;
  (Array.isArray(snap.repos) ? snap.repos : []).forEach(function (repo) {
    if (!repo || typeof repo.n !== 'string') return;
    const key = evidence.repoKey(repo);
    if (firstSeen[key]) return;
    firstSeen[key] = { at: at, kind: kind };
    added++;
  });
  const baselineAt = reg.baselineAt == null ? (added ? at : null) : reg.baselineAt;
  const total = Object.keys(firstSeen).length;
  if (!added) return { changed: false, added: 0, kind: kind, baselineAt: baselineAt, total: total };
  if (input.dryRun === true) return { changed: true, added: added, kind: kind, baselineAt: baselineAt, total: total, dryRun: true };
  saveRegister(io, Object.assign({}, reg, { baselineAt: baselineAt, firstSeen: firstSeen }), eolOf(regSrc));
  return { changed: true, added: added, kind: kind, baselineAt: baselineAt, total: total };
}

/* ---------- 发布前检查 ---------- */
export function checkFiles(input) {
  const io = input.io;
  const problems = [];
  try {
    const bad = validateRegister(parseRegister(io.readFile(REGISTER_FILE)));
    bad.forEach(function (b) { problems.push(REGISTER_FILE + '：' + b); });
  } catch (e) { problems.push(REGISTER_FILE + ' 读不了：' + e.message); }
  if (io.exists(LEGACY_SOURCE)) {
    try {
      const src = io.readFile(LEGACY_SOURCE);
      const want = serializeLegacy(buildLegacy(JSON.parse(src)), eolOf(src));
      const got = io.readFile(LEGACY_FILE);
      if (got !== want) problems.push(LEGACY_FILE + ' 和 ' + LEGACY_SOURCE + ' 对不上，跑 --sync-legacy 重写');
    } catch (e) { problems.push(LEGACY_FILE + ' 读不了：' + e.message); }
  }
  [REGISTER_FILE, LEGACY_FILE].forEach(function (f) {
    if (io.exists(f + '.tmp')) problems.push('有临时文件没清掉：' + f + '.tmp');
    let text = '';
    try { text = io.readFile(f); } catch (e) { return; }
    if (TOKEN_RE.test(text)) problems.push(f + ' 里有令牌或带令牌的请求头');
  });
  /* 发现渠道的数据文件是可选的：有就一起检查格式、临时文件和令牌 */
  if (io.exists(DISCOVERY_FILE)) {
    try {
      const bad = validateDiscovery(parseDiscovery(io.readFile(DISCOVERY_FILE)));
      bad.forEach(function (b) { problems.push(DISCOVERY_FILE + '：' + b); });
    } catch (e) { problems.push(DISCOVERY_FILE + ' 读不了：' + e.message); }
    if (io.exists(DISCOVERY_FILE + '.tmp')) problems.push('有临时文件没清掉：' + DISCOVERY_FILE + '.tmp');
    let text = '';
    try { text = io.readFile(DISCOVERY_FILE); } catch (e) { return problems; }
    if (TOKEN_RE.test(text)) problems.push(DISCOVERY_FILE + ' 里有令牌或带令牌的请求头');
  }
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
    else console.log('检查通过：核验记录、旧抽查索引、令牌扫描都没问题');
    return;
  }
  if (argv.indexOf('--sync-legacy') !== -1) {
    const r = syncLegacy(io);
    console.log(r.missing ? '没有 ' + LEGACY_SOURCE + '，没动 ' + LEGACY_FILE : (r.changed ? '已重写 ' + LEGACY_FILE : LEGACY_FILE + ' 没变'));
    return;
  }
  if (argv.indexOf('--baseline-first-seen') !== -1) {
    const r = baselineFirstSeen({ io: io, dryRun: argv.indexOf('--dry-run') !== -1 });
    if (!r.changed) console.log('没有要补记的仓库；登记簿里已有 ' + r.total + ' 条首次发现时间');
    else console.log((r.dryRun ? '（不写文件）' : '') + '补记 ' + r.added + ' 个仓库的首次发现时间，标成「' + (r.kind === 'baseline' ? '基线导入' : '新发现') +
      '」，登记簿共 ' + r.total + ' 条；基线导入时间：' + (r.baselineAt || '无'));
    return;
  }
  if (argv.indexOf('--dry-run') !== -1) {
    const reg = parseRegister(io.readFile(REGISTER_FILE));
    const snap = parseSnapshot(io.readFile(SNAPSHOT_FILE));
    const discovery = io.exists(DISCOVERY_FILE) ? parseDiscovery(io.readFile(DISCOVERY_FILE)) : { repos: [] };
    const maxRepos = intArg(argv, '--max-repos', DEFAULT_MAX_REPOS);
    const list = selectCandidates(candidateRepos(snap.repos, discovery.repos), reg.records, Date.now(), reg.firstSeen || {}, discoverySeen(discovery));
    const shown = list.slice(0, maxRepos);
    shown.forEach(function (c, i) { console.log((i + 1) + '. ' + c.why + ' · ' + c.repo.n); });
    console.log('待核验 ' + list.length + ' 个，本次上限 ' + maxRepos + ' 个；不联网、不写文件');
    return;
  }
  const legacy = syncLegacy(io);
  if (legacy.changed) console.log('已按 ' + LEGACY_SOURCE + ' 重写 ' + LEGACY_FILE);
  const r = await run({
    io: io,
    token: process.env.GITHUB_TOKEN || '',
    maxRepos: intArg(argv, '--max-repos', DEFAULT_MAX_REPOS),
    maxCalls: intArg(argv, '--max-calls', DEFAULT_MAX_CALLS),
    reserve: intArg(argv, '--reserve', DEFAULT_RESERVE),
    log: console.log
  });
  if (!r.changed) console.log('核验记录没有变化');
  if (r.ok === false) {
    console.error('✗ 令牌问题：GitHub 拒绝了凭据（401 或凭据类 403）。' + (r.checked ? '已核验的 ' + r.checked + ' 条已经落盘，' : '本轮没有写入任何记录，') + '已有结论保持原样。');
    process.exitCode = 1;
  }
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === self) {
  main(process.argv.slice(2)).catch(function (e) {
    console.error(e && e.message ? e.message : e);
    process.exitCode = 1;
  });
}
