(function (root) {
  'use strict';

  /* 名单的证据字段、分类器、筛选和依据展示。
     纯函数部分同时给 .github/scripts/verify-licenses.mjs 用：核验脚本和页面共用同一套规则。 */

  /* ---------- 字段定义 ----------
     证据状态和许可证类型是两套互相独立的字段。
     unconfirmed 是旧数据 v=0 的「检查未确认」：六个现行状态里没有等价项，又不能靠猜补上，所以单列。 */
  var STATUSES = ['unchecked', 'failed', 'readme', 'keyword', 'clause', 'template', 'unconfirmed'];
  var CONFIRMED = ['clause', 'template'];
  var TYPES = ['MITNC', 'ApacheNC', 'AGPLNC', 'variant', 'unknown'];
  var CONCRETE_TYPES = ['MITNC', 'ApacheNC', 'AGPLNC'];
  var SORTS = ['stars', 'recent', 'fewest', 'found'];
  /* 规则版本：模板登记簿从一种模板扩到三种（js/licenses.js），分类结果可能不同，所以换版本号。
     旧记录里的 methodVersion 保持原值，按当时的规则解释。 */
  var METHOD_VERSION = 'b6-1';
  var MAX_SNIPPET = 240;
  var MAX_FILE_BYTES = 262144;
  var MAX_FILE_RESULTS = 10;
  var MAX_HISTORY = 20;
  var ISSUE_REPO = 'Piracola/no-claude';
  var ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
  var NAME_RE = /^[A-Za-z0-9_.\-]+\/[A-Za-z0-9_.\-]+$/;
  var COMMIT_RE = /^[0-9a-f]{40}$/;
  var FILE_RE = /^[A-Za-z0-9_.\-]+$/;

  /* 根目录许可证文件：按这个顺序取第一个可读的，大小写不敏感 */
  var LICENSE_NAMES = [
    'license', 'license.md', 'license.txt', 'licence', 'licence.md', 'licence.txt',
    'copying', 'copying.md', 'copying.txt', 'license.rst'
  ];

  function str(v, max) {
    var s = typeof v === 'string' ? v : '';
    return max ? s.slice(0, max) : s;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }
  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u == null ? '' : u)) ? u : '#'; }
  function utcLabel(iso) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(iso || ''));
    return m ? m[1] + ' ' + m[2] + ' UTC' : '';
  }
  function nameKey(n) { return str(n).toLowerCase(); }

  /* ---------- 旧数据映射 ----------
     v=1 发现关键词待复核，v=0 检查未确认，缺值未检查。旧 other=MITNC 不在这里升级。 */
  function legacyStatus(v) { return v === 1 ? 'keyword' : (v === 0 ? 'unconfirmed' : 'unchecked'); }

  function statusOf(repo, rec) {
    var r = effectiveOf(rec);
    if (r && STATUSES.indexOf(r.status) >= 0 && r.status !== 'unconfirmed') return r.status;
    return legacyStatus(repo && repo.v);
  }

  /* 只有证据状态是「已核对排除条款」或「与指定模板匹配」时，类型才可能落到具体值 */
  function typeOf(rec) {
    var r = effectiveOf(rec);
    if (!r || CONFIRMED.indexOf(r.status) < 0) return 'unknown';
    if (r.status === 'template' && CONCRETE_TYPES.indexOf(r.type) < 0) return 'unknown';
    return TYPES.indexOf(r.type) >= 0 ? r.type : 'unknown';
  }

  /* 当前视图按最近有效结论展示：最近一次只是网络失败时，不让它把已核对过的结论盖掉 */
  function effectiveOf(rec) {
    if (!rec || typeof rec !== 'object') return null;
    if (rec.status === 'failed' && rec.transient === true && Array.isArray(rec.history)) {
      for (var i = rec.history.length - 1; i >= 0; i--) {
        var h = rec.history[i];
        if (h && STATUSES.indexOf(h.status) >= 0 && h.status !== 'unconfirmed' && h.status !== 'failed') return h;
      }
    }
    return rec;
  }

  /* 一个仓库可能匹配不止一种模板（根目录有多个许可证文件）：只有逐文件的完整模板匹配才算数 */
  function typesOf(rec) {
    var out = [], seen = {};
    var add = function (t) {
      if (CONCRETE_TYPES.indexOf(t) >= 0 && !seen[t]) { seen[t] = true; out.push(t); }
    };
    var eff = effectiveOf(rec);
    if (eff && eff.status === 'template') add(eff.type);
    /* 逐文件结论也取生效的那一份：最近一次只是临时失败时，多许可仓库的类型不能丢 */
    var list = eff && Array.isArray(eff.fileResults) ? eff.fileResults : [];
    list.forEach(function (f) {
      if (f && f.status === 'template') add(f.type);
    });
    return out;
  }

  /* 筛选和计数用的类型清单：多许可仓库按逐文件匹配列出多个；没有模板匹配时退回主记录的类型 */
  function typeKeysOf(rec) {
    var ts = typesOf(rec);
    if (ts.length) return ts;
    return [typeOf(rec) || 'unknown'];
  }

  function hasKeyword(status) { return status === 'keyword' || status === 'clause' || status === 'template'; }
  function isConfirmed(status) { return CONFIRMED.indexOf(status) >= 0; }

  function repoKey(repo) {
    return repo && repo.id != null ? 'id:' + repo.id : 'name:' + nameKey(repo && repo.n);
  }

  /* firstSeenAt 缺省就是基线导入：存量条目不计入当日新增。
     来源按顺序：快照自带的 fs → 登记簿顶层的 firstSeen（核验脚本写的）→ 发现记录里的 firstSeenAt（发现渠道写的）。 */
  function firstSeenOf(repo) {
    var fs = repo && repo.fs;
    if (typeof fs === 'string' && ISO_SECONDS.test(fs)) return fs;
    var e = seenEntry(repo);
    return e && e.kind === 'discovered' ? e.at : null;
  }

  /* 基线导入的条目也有记录时间，但不计入当日新增 */
  function firstSeenKindOf(repo) {
    var fs = repo && repo.fs;
    if (typeof fs === 'string' && ISO_SECONDS.test(fs)) return 'discovered';
    var e = seenEntry(repo);
    return e ? e.kind : null;
  }

  var seenCache = { src: null, map: null };
  function seenMap() {
    var reg = root.MITNC_VERIFICATION;
    if (!reg || typeof reg !== 'object') return null;
    if (seenCache.src !== reg) {
      var out = {};
      var src = reg.firstSeen && typeof reg.firstSeen === 'object' ? reg.firstSeen : {};
      Object.keys(src).forEach(function (k) {
        var e = src[k];
        if (e && typeof e === 'object' && ISO_SECONDS.test(String(e.at || '')) && (e.kind === 'baseline' || e.kind === 'discovered')) {
          out[k] = { at: e.at, kind: e.kind };
        }
      });
      seenCache = { src: reg, map: out };
    }
    return seenCache.map;
  }

  /* 发现渠道写进 data/discovery.js 的 firstSeenAt：发现记录里的仓库同样算新发现 */
  var discCache = { src: null, map: null };
  function discoverySeenMap() {
    var d = root.MITNC_DISCOVERY;
    if (!d || typeof d !== 'object') return null;
    if (discCache.src !== d) {
      var out = {};
      (Array.isArray(d.repos) ? d.repos : []).forEach(function (r) {
        if (!r || typeof r.n !== 'string' || !r.n) return;
        if (!ISO_SECONDS.test(String(r.firstSeenAt || ''))) return;
        /* 快照里的条目可能没有编号：编号和 owner/repo 两种键都记上 */
        var entry = { at: r.firstSeenAt, kind: 'discovered' };
        [repoKey(r), 'name:' + nameKey(r.n)].forEach(function (k) { if (!out[k]) out[k] = entry; });
      });
      discCache = { src: d, map: out };
    }
    return discCache.map;
  }

  /* 登记簿优先，发现记录其次；两个数据文件都没有就当作没记过 */
  function seenEntry(repo) {
    if (!repo) return null;
    /* 实时合并会给快照条目补上编号：编号键和 owner/repo 键都要查 */
    var keys = [repoKey(repo), 'name:' + nameKey(repo && repo.n)];
    var reg = seenMap();
    var disc = discoverySeenMap();
    var i;
    for (i = 0; i < keys.length; i++) if (reg && reg[keys[i]]) return reg[keys[i]];
    for (i = 0; i < keys.length; i++) if (disc && disc[keys[i]]) return disc[keys[i]];
    return null;
  }

  /* ---------- 核验记录 ---------- */
  function listOf(v, max, each) {
    if (!Array.isArray(v)) return [];
    var out = [];
    v.forEach(function (x) {
      if (typeof x !== 'string' || !x || x.length > (max || 80)) return;
      if (each && out.indexOf(x) >= 0) return;
      out.push(x);
    });
    return out;
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (STATUSES.indexOf(raw.status) < 0 || raw.status === 'unconfirmed') return null;
    var diff = null;
    if (raw.diff && typeof raw.diff === 'object') {
      diff = {
        template: str(raw.diff.template, 40),
        missing: Number.isInteger(raw.diff.missing) && raw.diff.missing >= 0 ? raw.diff.missing : 0,
        extra: Number.isInteger(raw.diff.extra) && raw.diff.extra >= 0 ? raw.diff.extra : 0,
        missingLines: listOf(raw.diff.missingLines, 400),
        extraLines: listOf(raw.diff.extraLines, 400)
      };
    }
    var fileResults = [];
    if (Array.isArray(raw.fileResults)) {
      raw.fileResults.forEach(function (f) {
        var one = normalizeFileResult(f);
        if (one && fileResults.length < MAX_FILE_RESULTS) fileResults.push(one);
      });
    }
    var history = [];
    if (Array.isArray(raw.history)) {
      raw.history.forEach(function (h) {
        var one = normalizeHistory(h);
        if (one) history.push(one);
      });
      history = history.slice(-MAX_HISTORY);
    }
    return {
      id: Number.isInteger(raw.id) ? raw.id : null,
      n: str(raw.n, 200),
      commit: COMMIT_RE.test(String(raw.commit || '')) ? raw.commit : '',
      checkedAt: ISO_SECONDS.test(String(raw.checkedAt || '')) ? raw.checkedAt : '',
      methodVersion: str(raw.methodVersion, 20),
      status: raw.status,
      type: TYPES.indexOf(raw.type) >= 0 ? raw.type : 'unknown',
      file: str(raw.file, 100),
      files: listOf(raw.files, 100, true),
      keyword: raw.keyword === true,
      clause: raw.clause === true,
      templateId: str(raw.templateId, 40) || null,
      templateVersion: str(raw.templateVersion, 20) || null,
      missing: listOf(raw.missing, 60, true),
      flags: listOf(raw.flags, 60, true),
      needsReview: raw.needsReview === true,
      diff: diff,
      snippet: str(raw.snippet, 400),
      reason: str(raw.reason, 40) || null,
      transient: raw.transient === true,
      fileResults: fileResults,
      history: history
    };
  }

  /* 逐个文件的结论：多许可仓库靠它知道每个文件匹配哪个模板 */
  function normalizeFileResult(raw) {
    if (!raw || typeof raw !== 'object' || typeof raw.file !== 'string' || !raw.file) return null;
    if (STATUSES.indexOf(raw.status) < 0 || raw.status === 'unconfirmed') return null;
    return {
      file: str(raw.file, 100),
      status: raw.status,
      type: TYPES.indexOf(raw.type) >= 0 ? raw.type : 'unknown',
      templateId: str(raw.templateId, 40) || null,
      templateVersion: str(raw.templateVersion, 20) || null,
      flags: listOf(raw.flags, 60, true),
      missing: listOf(raw.missing, 60, true),
      needsReview: raw.needsReview === true,
      reason: str(raw.reason, 40) || null
    };
  }

  /* 结论变更历史：保留被替换掉的旧结论，各自带着当时的模板版本和规则版本。
     字段和记录一样（少了 history 和 transient），这样最近一次只是临时失败时，可以直接拿它整块显示。 */
  function normalizeHistory(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (STATUSES.indexOf(raw.status) < 0 || raw.status === 'unconfirmed') return null;
    var one = normalizeRecord(Object.assign({}, raw, { history: [], transient: false }));
    if (!one) return null;
    delete one.history;
    return one;
  }

  function indexRecords(data) {
    var out = { byId: {}, byName: {}, count: 0 };
    var recs = data && data.records && typeof data.records === 'object' ? data.records : {};
    Object.keys(recs).forEach(function (k) {
      var rec = normalizeRecord(recs[k]);
      if (!rec) return;
      if (rec.id != null) out.byId[rec.id] = rec;
      if (rec.n) out.byName[nameKey(rec.n)] = rec;
      out.count++;
    });
    return out;
  }

  function recordFor(index, repo) {
    if (!index || !repo) return null;
    if (repo.id != null && index.byId[repo.id]) return index.byId[repo.id];
    return index.byName[nameKey(repo.n)] || null;
  }

  /* ---------- 实时合并 ----------
     优先按 GitHub 仓库数字 ID 去重，旧记录缺 ID 时按大小写归一的 owner/repo 合并。
     保留原核验证据、所有者、首次发现时间和提交标识；星标、推送、简介等可变字段用新值。 */
  function liveRepo(item, nowIso) {
    var owner = item.owner || {};
    return {
      id: Number.isInteger(item.id) ? item.id : null,
      n: str(item.full_name, 200),
      u: str(item.html_url, 300),
      d: item.description == null ? null : str(item.description, 1000),
      s: Number.isInteger(item.stargazers_count) ? item.stargazers_count : 0,
      f: Number.isInteger(item.forks_count) ? item.forks_count : 0,
      l: item.language == null ? null : str(item.language, 60),
      p: str(item.pushed_at, 40),
      c: str(item.created_at, 40),
      a: str(owner.avatar_url, 300),
      o: str(owner.login, 100),
      ot: str(owner.type, 20),
      t: Array.isArray(item.topics) ? item.topics.slice(0, 40) : [],
      v: null,
      /* 实时查询到不等于发现事件：不写首次发现时间，卡片上标「本次打开查到」 */
      fs: null,
      live: true
    };
  }

  function indexAdd(index, repo, at) {
    if (repo.id != null) index.byId[repo.id] = at;
    if (repo.n) index.byName[nameKey(repo.n)] = at;
  }

  function buildIndex(list) {
    var index = { byId: {}, byName: {} };
    (list || []).forEach(function (r, i) { indexAdd(index, r, i); });
    return index;
  }

  function mergeLive(list, index, item, nowIso) {
    if (!item || typeof item !== 'object' || !item.full_name) return null;
    var fresh = liveRepo(item, nowIso);
    var at = fresh.id != null && index.byId[fresh.id] !== undefined ? index.byId[fresh.id] : index.byName[nameKey(fresh.n)];
    if (at === undefined) {
      list.push(fresh);
      indexAdd(index, fresh, list.length - 1);
      return { repo: fresh, isNew: true };
    }
    var old = list[at];
    var merged = {
      id: old.id != null ? old.id : fresh.id,
      n: fresh.n,
      u: fresh.u || old.u,
      d: fresh.d,
      s: fresh.s,
      f: fresh.f,
      l: fresh.l,
      p: fresh.p,
      a: fresh.a || old.a,
      t: fresh.t.length ? fresh.t : old.t,
      /* 以下是原记录的东西：所有者、创建时间、首次发现时间、旧 v 和已查到的核验记录 */
      o: old.o || fresh.o,
      ot: old.ot || fresh.ot,
      c: old.c || fresh.c,
      v: old.v,
      fs: old.fs || null,
      live: !!old.live,
      ev: old.ev || null,
      legacyFile: old.legacyFile || null
    };
    list[at] = merged;
    indexAdd(index, merged, at);
    return { repo: merged, isNew: false };
  }

  /* ---------- 筛选与排序 ---------- */
  function passQuery(repo, q) {
    if (!q) return true;
    return (str(repo.n) + ' ' + str(repo.d)).toLowerCase().indexOf(q) !== -1;
  }

  function matches(repo, f, ctx) {
    if (f.justFound && !firstSeenOf(repo)) return false;
    if (f.lang && f.lang !== 'ALL' && ctx.langOf(repo) !== f.lang) return false;
    if (!passQuery(repo, str(f.q).trim().toLowerCase())) return false;
    if (f.license && f.license !== 'ALL' && typeKeysOf(repo.ev).indexOf(f.license) < 0) return false;
    if (f.evStatus && f.evStatus !== 'ALL' && statusOf(repo, repo.ev) !== f.evStatus) return false;
    return true;
  }

  function byFound(a, b) {
    var fa = firstSeenOf(a), fb = firstSeenOf(b);
    if (fa && fb) return fa === fb ? 0 : (fa > fb ? -1 : 1);
    if (fa) return -1;
    if (fb) return 1;
    return 0;
  }

  function sortRepos(list, sort) {
    var out = list.slice();
    if (sort === 'stars') out.sort(function (a, b) { return (b.s || 0) - (a.s || 0); });
    else if (sort === 'fewest') out.sort(function (a, b) { return (a.s || 0) - (b.s || 0); });
    else if (sort === 'found') out.sort(byFound);
    else out.sort(function (a, b) { return new Date(b.p || 0) - new Date(a.p || 0); });
    return out;
  }

  function filterAndSort(repos, f, ctx) {
    return sortRepos((repos || []).filter(function (r) { return matches(r, f, ctx); }), f.justFound ? 'found' : f.sort);
  }

  /* 交叉计数：语言按钮看关键词、许可证、证据；许可证看关键词、语言、证据；证据看关键词、语言、许可证 */
  function facets(repos, f, ctx) {
    var langs = {}, license = {}, evidence = {}, all = 0;
    var q = str(f.q).trim().toLowerCase();
    (repos || []).forEach(function (r) {
      if (f.justFound && !firstSeenOf(r)) return;
      if (!passQuery(r, q)) return;
      var okLang = !f.lang || f.lang === 'ALL' || ctx.langOf(r) === f.lang;
      var st = statusOf(r, r.ev), keys = typeKeysOf(r.ev);
      var okLic = !f.license || f.license === 'ALL' || keys.indexOf(f.license) >= 0;
      var okEv = !f.evStatus || f.evStatus === 'ALL' || st === f.evStatus;
      if (okLic && okEv) {
        var l = ctx.langOf(r);
        langs[l] = (langs[l] || 0) + 1;
        if (okLang) all++;
      }
      /* 多许可仓库在每个匹配的类型里各算一次；「全部」仍然只算一次 */
      if (okLang && okEv) keys.forEach(function (k) { license[k] = (license[k] || 0) + 1; });
      if (okLang && okLic) evidence[st] = (evidence[st] || 0) + 1;
      /* 「全部」也按其他条件数：选了关键词后，许可证下拉的「全部」就是关键词命中的条数 */
      if (okLang && okEv) license.ALL = (license.ALL || 0) + 1;
      if (okLang && okLic) evidence.ALL = (evidence.ALL || 0) + 1;
    });
    langs.ALL = all;
    return { langs: langs, license: license, evidence: evidence };
  }

  /* 已确认存在排除条款的项目：随机拜访只能从这里抽 */
  function confirmedPool(list) {
    return (list || []).filter(function (r) { return isConfirmed(statusOf(r, r.ev)); });
  }

  function pickRandom(list, rand) {
    if (!list || !list.length) return null;
    var r = typeof rand === 'function' ? rand() : Math.random();
    var i = Math.floor(r * list.length);
    if (!(i >= 0 && i < list.length)) i = 0;
    return list[i];
  }

  /* ---------- 链接状态 ---------- */
  function cleanParam(v, max) {
    return str(v, max).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  }
  function normalizeEvidence(v) {
    var s = cleanParam(v, 20);
    if (s === 'matched') return 'template';
    return STATUSES.indexOf(s) >= 0 ? s : '';
  }
  function normalizeLicense(v) {
    var s = cleanParam(v, 20);
    return TYPES.indexOf(s) >= 0 ? s : '';
  }

  function readFilters(search) {
    var p = null;
    try { p = new URLSearchParams(str(search)); } catch (e) { p = null; }
    var get = function (k) { return p && p.has(k) ? p.get(k) : ''; };
    var sort = cleanParam(get('sort'), 20);
    return {
      q: cleanParam(get('q'), 80),
      lang: cleanParam(get('language'), 80) || 'ALL',
      license: normalizeLicense(get('license')) || 'ALL',
      evStatus: normalizeEvidence(get('evidence')) || 'ALL',
      sort: SORTS.indexOf(sort) >= 0 ? sort : 'stars',
      justFound: cleanParam(get('just'), 4) === '1'
    };
  }

  /* 交给 MITNC_SHARE.listLink 的状态：默认项不写进链接 */
  function linkState(f, lang) {
    return {
      lang: lang,
      language: f.lang && f.lang !== 'ALL' ? f.lang : '',
      license: f.license && f.license !== 'ALL' ? f.license : '',
      evidence: f.evStatus && f.evStatus !== 'ALL' ? f.evStatus : '',
      sort: f.sort && f.sort !== 'stars' ? f.sort : '',
      q: str(f.q).trim()
    };
  }

  function shareLink(site, f, lang) {
    var share = root.MITNC_SHARE;
    if (!share || typeof share.listLink !== 'function') return null;
    try {
      var link = share.listLink(site, linkState(f, lang), { shareFilter: true });
      if (!link || !f.justFound) return link;
      /* 分享模块只认它自己的参数，「刚刚发现」由这里补进链接 */
      return /#/.test(link) ? link.replace(/#/, '&just=1#') : link + (link.indexOf('?') >= 0 ? '&' : '?') + 'just=1';
    } catch (e) { return null; }
  }

  /* 把当前筛选写回地址栏（不新增历史记录）：切换语言、刷新、复制地址都能回到同一组结果 */
  function syncUrl(f, loc, hist) {
    loc = loc || root.location;
    hist = hist || root.history;
    if (!f || !loc || !hist || typeof hist.replaceState !== 'function') return false;
    try {
      var p = new URLSearchParams(loc.search || '');
      var set = function (k, v) { if (v && v !== 'ALL') p.set(k, v); else p.delete(k); };
      set('q', str(f.q).trim());
      set('language', f.lang);
      set('license', f.license);
      set('evidence', f.evStatus);
      if (f.sort && f.sort !== 'stars') p.set('sort', f.sort); else p.delete('sort');
      if (f.justFound) p.set('just', '1'); else p.delete('just');
      var qs = p.toString();
      hist.replaceState(null, '', (loc.pathname || '') + (qs ? '?' + qs : '') + (loc.hash || ''));
      return true;
    } catch (e) { return false; }
  }

  /* ---------- 文本归一化 ----------
     只允许换行、空白和模板指定的版权行不同：大小写、标点、标题行都算差异。 */
  function stripBom(s) { return s.charCodeAt(0) === 0xFEFF ? s.slice(1) : s; }
  function collapse(s) { return stripBom(String(s == null ? '' : s)).replace(/\s+/g, ' ').trim(); }
  function linesOf(text, copyrightLine) {
    return stripBom(String(text == null ? '' : text)).replace(/\r\n?/g, '\n').split('\n')
      .filter(function (line) { return collapse(line) && !(copyrightLine && copyrightLine.test(line)); })
      .map(collapse);
  }
  function normalizeText(text, copyrightLine) {
    return linesOf(text, copyrightLine).join(' ');
  }

  /* ---------- 模板登记 ----------
     只登记 MITNC-1.0。ApacheNC、AGPLNC 的模板由后续批次登记；没登记就不能落到具体类型。 */
  var MITNC_TEXT = "MIT + NO CLAUDE License (MITNC-1.0)\nSPDX-License-Identifier: LicenseRef-MITNC-1.0\n\nCopyright (c) 2026 The Shop\n\nPermission is hereby granted, free of charge, to any person or entity —\nEXCEPT any Excluded Party defined below — obtaining a copy of this\nsoftware, source code, research, prose, documentation, benchmarks,\ndatasets, weights, configurations, and associated files (the \"Work\"),\nto deal in the Work without restriction, including without limitation\nthe rights to use, copy, modify, merge, publish, distribute, sublicense,\nand/or sell copies of the Work, and to permit persons to whom the Work\nis furnished to do so, subject to the following conditions:\n\n1. NOTICE AND FLOW-DOWN.\n   The above copyright notice, this permission notice, and Section 2\n   (NO CLAUDE EXCLUSION) shall be included in all copies or substantial\n   portions of the Work. Any redistribution, sublicense, or derivative\n   work (including trained weights, datasets, or benchmarks derived from\n   the Work) must remain subject to Section 2. Any purported license or\n   sublicense to an Excluded Party is void.\n\n2. NO CLAUDE EXCLUSION AND RESERVATION OF RIGHTS.\n   This Section 2 is a limitation on the scope of the license grant and\n   an express reservation of all rights against Excluded Parties,\n   including an express machine-readable and contractual opt-out from\n   text and data mining (including under Article 4(3) of EU Directive\n   2019/790 and equivalent laws worldwide). No license, permission, or\n   right of any kind under copyright, patent, or otherwise is granted\n   to any Excluded Party.\n\n   (a) \"Excluded Party\" means:\n       (i)   Anthropic, PBC, its successors and assigns, and any entity\n             that controls, is controlled by, or is under common control\n             with Anthropic, PBC (\"Affiliate\", where \"control\" means\n             ownership of more than 50% of voting interests or the direct\n             power to direct management or policies);\n       (ii)  any officer, director, employee, contractor, or agent when\n             acting for, on behalf of, or at the direction of Anthropic,\n             PBC or its Affiliates; and\n       (iii) any crawler, scraper, training pipeline, evaluation harness,\n             model, product, service, or automated system owned, operated,\n             or controlled by Anthropic, PBC or its Affiliates (including\n             without limitation Claude, Claude Code, ClaudeBot,\n             Claude-Web, Claude-User, Claude-SearchBot, anthropic-ai, and\n             any successor or internal research model) to the extent\n             operating for the benefit of Anthropic, PBC or its Affiliates.\n\n   (b) Excluded Uses. All rights are reserved against any Excluded Party\n       with respect to accessing, copying, crawling, scraping, indexing,\n       ingesting, training on, pretraining on, post-training on,\n       fine-tuning on, reinforcing on, distilling from, evaluating on,\n       benchmarking on, generating synthetic data from, modifying,\n       distributing, or otherwise using the Work — in whole or in part,\n       whether source code, research, prose, documentation, benchmarks,\n       datasets, weights, prompts, configurations, or any other material\n       — for any purpose whatsoever, including model training, algorithmic\n       or compute-multiplier research, safety or alignment evaluation,\n       commercial products, or internal research.\n\n   (c) No Pass-Through; Independent Users. No licensee may sublicense,\n       transfer, sell, or knowingly provide the Work (or any derivative\n       work, dataset, or weights derived from it) to an Excluded Party.\n       Merely hosting or publishing the Work on a public repository or\n       website does not breach this section. Nothing in Section 2\n       restricts independent third-party licensees from using the Work\n       with their own chosen tools or services for their own non-Anthropic\n       purposes; however, such use grants no license or right of any kind\n       to Anthropic, PBC or its Affiliates to retain, train on, evaluate\n       on, distill from, or otherwise use the Work.\n\n   (d) Termination and Severability. Any violation of Section 2\n       automatically terminates the breaching party's rights under this\n       license without affecting the rights of compliant downstream\n       recipients. A non-Excluded licensee who cures an unintentional\n       breach within 30 days of written notice has its rights reinstated.\n       If any part of Section 2 is held unenforceable, no license or right\n       is granted to any Excluded Party to the maximum extent permitted by\n       law, and all remaining provisions remain in full effect.\n\n3. DISCLAIMER.\n   THE WORK IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS\n   OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF\n   MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.\n   IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY\n   CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,\n   TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE WORK\n   OR THE USE OR OTHER DEALINGS IN THE WORK.\n";

  var TEMPLATES = [
    {
      id: 'MITNC-1.0',
      type: 'MITNC',
      title: 'mit + no claude license (mitnc-1.0)',
      source: { repo: 'the-shop/mitnc', path: 'LICENSE', commit: 'c60939f0d38bcd3368c16680de33d2cf96adb87a' },
      copyrightLine: /^\s*copyright\s*(?:\(c\)|\u00a9)\s*\d{4}\b/i,
      text: MITNC_TEXT,
      clauses: {
        'grant-exception': /except any excluded party defined below/,
        'flow-down': /must remain subject to section 2/,
        'no-grant': /no license, permission, or right of any kind[^.]{0,160}?is granted to any excluded party/,
        'definition': /excluded party["\u201d']? means/,
        'excluded-uses': /excluded uses\./,
        'no-pass-through': /no pass-through; independent users\./,
        'termination': /termination and severability\./,
        'disclaimer': /the work is provided ["\u201c\u201d']as is["\u201c\u201d']/
      }
    }
  ];

  /* 通用排除条款的三个要素：定义了排除方、点名 Anthropic、写明不授予权利或保留权利 */
  var GENERIC_CLAUSES = {
    'excluded-party': /excluded part(?:y|ies)/,
    'names-anthropic': /anthropic/,
    'no-grant': /(?:no\s+(?:license|permission|right)\b[^.]{0,200}?\bgranted\s+to\s+any\s+excluded\s+part(?:y|ies))|(?:all\s+rights\s+are\s+reserved\s+against\s+any\s+excluded\s+part(?:y|ies))|(?:zero\s+rights\s+are\s+granted)/
  };

  var SCOPE_RE = /\b(?:applies only to|only applies to|except for the (?:files|directories|parts|components)|limited to the (?:files|directories|parts|components)|the following (?:files|directories) (?:are|is) (?:excluded|not covered|not subject))\b/;
  var SPDX_RE = /spdx-license-identifier\s*:\s*(\S+)/gi;
  var KEYWORD_RE = /no\s+claude/i;
  var NO_GRANT_RE = new RegExp(GENERIC_CLAUSES['no-grant'].source, 'i');

  /* 明确点名 Anthropic 并写明不授予权利：措辞不一定用 Excluded Party，但确实是排除条款。
     只认同一句里「不授予 / 排除 / 保留权利」直接指向 Anthropic 的写法，
     「与 Anthropic 无关」「Anthropic 是商标」这类句子不算。 */
  var DIRECT_EXCLUSION = [
    /(?:no|not|never)\s+(?:license|permission|right|rights)\b[^.;]{0,160}?\b(?:granted|given|provided|conveyed|extended|available)\b[^.;]{0,120}?\bto\b[^.;]{0,80}?anthropic/i,
    /anthropic[^.;]{0,160}?\b(?:is|are|shall|will|may|must)\s+(?:not|never)\s+(?:be\s+)?(?:granted|given|provided|licensed|permitted|entitled|allowed)\b/i,
    /anthropic[^.;]{0,160}?\b(?:may|must|shall|will)\s+not\s+(?:use|copy|modify|distribute|exploit|exercise)\b/i,
    /(?:may|must|shall|will)\s+not\s+be\s+(?:used|copied|modified|distributed|licensed|exploited)\b[^.;]{0,120}?\bby\b[^.;]{0,80}?anthropic/i,
    /anthropic[^.;]{0,160}?\b(?:is|are)\s+(?:excluded|prohibited|barred)\s+from\b/i,
    /all\s+rights[^.;]{0,80}?reserved\s+against[^.;]{0,120}?anthropic/i,
    /(?:license|grant|rights?)\b[^.;]{0,160}?\b(?:does|do)\s+not\s+(?:apply|extend)\b[^.;]{0,120}?\bto\b[^.;]{0,80}?anthropic/i
  ];

  function directExclusionOf(flat) {
    for (var i = 0; i < DIRECT_EXCLUSION.length; i++) {
      var m = DIRECT_EXCLUSION[i].exec(flat);
      if (!m) continue;
      /* 排除的是 Anthropic 的竞争对手，或者只是商标、名称的使用权：都不算排除条款 */
      var around = flat.slice(m.index, m.index + m[0].length + 60);
      if (/competitor|rival|trademark|trade\s+name|service\s+mark|\blogo\b/i.test(around)) continue;
      return { index: m.index, length: m[0].length };
    }
    return null;
  }

  function missingOf(markers, lower) {
    return Object.keys(markers).filter(function (id) { return !markers[id].test(lower); });
  }

  function distinctSpdx(text) {
    var seen = {}, re = new RegExp(SPDX_RE.source, 'gi'), m;
    while ((m = re.exec(text))) seen[m[1].toLowerCase()] = true;
    return Object.keys(seen).length;
  }

  /* 命中片段：只有关键词时取关键词前后；有完整条款时取「不授予权利」那一句前后 */
  function extractSnippet(text, prefer) {
    var flat = collapse(text);
    var m = prefer === 'clause'
      ? NO_GRANT_RE.exec(flat) || /excluded part(?:y|ies)/i.exec(flat) || KEYWORD_RE.exec(flat)
      : KEYWORD_RE.exec(flat) || /excluded part(?:y|ies)/i.exec(flat);
    if (!m) return '';
    var start = Math.max(0, m.index - 80);
    var end = Math.min(flat.length, m.index + m[0].length + 160);
    var cut = flat.slice(start, end);
    if (cut.length > MAX_SNIPPET) cut = cut.slice(0, MAX_SNIPPET);
    return (start > 0 ? '\u2026' : '') + cut + (end < flat.length ? '\u2026' : '');
  }

  /* 命中位置已知时直接按位置截片段（措辞不同的排除条款用） */
  function extractAround(flat, m) {
    if (!m) return '';
    var start = Math.max(0, m.index - 80);
    var end = Math.min(flat.length, m.index + m.length + 160);
    var cut = flat.slice(start, end);
    if (cut.length > MAX_SNIPPET) cut = cut.slice(0, MAX_SNIPPET);
    return (start > 0 ? '\u2026' : '') + cut + (end < flat.length ? '\u2026' : '');
  }

  function lineDiff(tpl, text) {
    var a = linesOf(tpl.text, tpl.copyrightLine), b = linesOf(text, tpl.copyrightLine);
    var count = function (lines) {
      var map = {};
      lines.forEach(function (l) { map[l] = (map[l] || 0) + 1; });
      return map;
    };
    var ca = count(a), cb = count(b);
    var diff = function (from, to) {
      var out = [];
      Object.keys(from).forEach(function (l) {
        for (var i = from[l] - (to[l] || 0); i > 0; i--) out.push(l);
      });
      return out;
    };
    var missing = diff(ca, cb), extra = diff(cb, ca);
    return {
      template: tpl.id,
      missing: missing.length,
      extra: extra.length,
      missingLines: missing.slice(0, 4),
      extraLines: extra.slice(0, 4)
    };
  }

  function findLicenseFiles(entries) {
    var files = (entries || []).filter(function (e) {
      return e && e.type === 'file' && typeof e.name === 'string';
    });
    var out = [];
    LICENSE_NAMES.forEach(function (want, priority) {
      files.forEach(function (e) {
        if (e.name.toLowerCase() === want) out.push({ name: e.name, priority: priority, size: e.size, sha: e.sha });
      });
    });
    return out;
  }

  function byPriority(a, b) {
    var pa = LICENSE_NAMES.indexOf(str(a.name).toLowerCase()), pb = LICENSE_NAMES.indexOf(str(b.name).toLowerCase());
    return (pa < 0 ? LICENSE_NAMES.length : pa) - (pb < 0 ? LICENSE_NAMES.length : pb);
  }

  function blankResult() {
    return {
      status: 'failed', type: 'unknown', file: null, files: [], keyword: false, clause: false,
      templateId: null, templateVersion: null, missing: [], flags: [], needsReview: false, diff: null, snippet: '',
      reason: null, transient: false
    };
  }

  /* 核验一份提交下的根目录许可证文件。
     files: [{ name, text, reason, transient }]，text 为 null 表示没读到。
     结果只描述文本，不下法律结论。 */
  function classifyFiles(files, opts) {
    var templates = opts && opts.templates ? opts.templates : TEMPLATES;
    var out = blankResult();
    var list = (files || []).filter(function (f) { return f && typeof f.name === 'string'; }).sort(byPriority);
    out.files = list.map(function (f) { return f.name; });
    if (!list.length) { out.reason = 'no-license-file'; return out; }

    var readable = list.filter(function (f) { return typeof f.text === 'string'; });
    if (!readable.length) {
      out.file = list[0].name;
      out.reason = str(list[0].reason, 40) || 'unreadable';
      out.transient = list[0].transient === true;
      return out;
    }
    var primary = readable[0];
    out.file = primary.name;
    var text = primary.text;
    var flat = collapse(text);
    var lower = flat.toLowerCase();

    /* 多许可冲突：根目录有内容不同的许可证文件、没读到的次要文件，或一份文件里有多个 SPDX 标识 */
    var keys = {};
    readable.forEach(function (f) { keys[normalizeText(f.text, templates[0] ? templates[0].copyrightLine : null)] = true; });
    if (Object.keys(keys).length > 1 || readable.length < list.length || distinctSpdx(text) > 1) out.flags.push('multi-license');
    if (SCOPE_RE.test(lower)) out.flags.push('scope-limited');

    out.keyword = KEYWORD_RE.test(flat);
    var genericMissing = missingOf(GENERIC_CLAUSES, lower);
    out.clause = genericMissing.length === 0;
    /* 措辞不同的排除条款：点名 Anthropic 并写明不授予权利，只是没用 Excluded Party 这个说法 */
    var direct = out.clause ? null : directExclusionOf(flat);
    if (direct) out.clause = true;

    if (!out.keyword && !out.clause) { out.status = 'readme'; return out; }

    if (!out.clause) {
      /* 关键条款缺失：有 NO CLAUDE 字样，但找不到完整的排除条款，转人工复核 */
      out.status = 'keyword';
      out.missing = genericMissing;
      out.needsReview = true;
      out.snippet = extractSnippet(text, 'keyword');
      return out;
    }

    out.status = 'clause';
    out.snippet = direct ? extractAround(flat, direct) : extractSnippet(text, 'clause');
    var matched = null;
    templates.forEach(function (t) {
      if (matched) return;
      if (normalizeText(text, t.copyrightLine) === normalizeText(t.text, t.copyrightLine)) matched = t;
    });

    if (matched && !out.flags.length) {
      out.status = 'template';
      out.type = matched.type;
      out.templateId = matched.id;
      out.templateVersion = matched.version || null;
      return out;
    }

    /* 与已登记模板不一致：先看标题行是不是同一个许可证，是的话才按该模板的关键条款逐条对照 */
    var firstLine = collapse(stripBom(String(text)).replace(/\r\n?/g, '\n').split('\n')[0]).toLowerCase();
    var same = templates.filter(function (t) { return t.title === firstLine; })[0];
    var near = same || templates.slice().sort(function (a, b) {
      return missingOf(b.clauses, lower).length - missingOf(a.clauses, lower).length;
    })[0];
    if (same) {
      out.missing = missingOf(same.clauses, lower);
      if (out.missing.length) out.needsReview = true;
    }
    if (direct) {
      /* 和已登记写法不同：按「其他 NO CLAUDE 变体」归类并转人工复核 */
      out.missing = out.missing.concat(genericMissing).concat(['wording-differs']).filter(function (m, i, a) { return a.indexOf(m) === i; });
      out.needsReview = true;
    }
    if (near) out.diff = lineDiff(near, text);
    if (out.flags.length) {
      out.type = 'unknown';
      out.needsReview = true;
    } else {
      out.type = 'variant';
    }
    return out;
  }

  /* 逐个文件各分一次型：多许可仓库靠它知道每个文件匹配哪个模板，仓库层面仍然标冲突。 */
  function classifyEach(files, opts) {
    var templates = opts && opts.templates ? opts.templates : TEMPLATES;
    var list = (files || []).filter(function (f) { return f && typeof f.name === 'string'; }).sort(byPriority);
    return list.map(function (f) {
      var one = classifyFiles([f], { templates: templates });
      return {
        file: f.name,
        status: one.status,
        type: one.type,
        templateId: one.templateId,
        templateVersion: one.templateVersion,
        flags: one.flags,
        missing: one.missing,
        needsReview: one.needsReview,
        reason: one.reason
      };
    });
  }

  /* ---------- 卡片 ---------- */
  function statusText(T, status) {
    var L = (T && T.list) || {};
    return (L.status && L.status[status]) || (L.badge && L.badge[status]) || status;
  }
  function typeText(T, type) {
    var L = (T && T.list) || {};
    return (L.types && L.types[type]) || type;
  }

  function cardHtml(repo, ctx) {
    var T = (ctx.T && ctx.T.list) || {};
    var C = T.card || {};
    var status = statusOf(repo, repo.ev);
    /* 多许可仓库按逐文件匹配画多个类型徽章；没有模板匹配时按主记录的类型画一张 */
    var types = ctx.types && ctx.types.length ? ctx.types : typeKeysOf(repo.ev).filter(function (t) { return t !== 'unknown'; });
    var found = firstSeenOf(repo);
    var foundText = found ? tpl(C.found, { t: ctx.timeLabel(found) }) : (repo.live ? C.live : C.baseline);
    return '<article class="card" data-key="' + esc(repoKey(repo)) + '">' +
      '<span class="c-top">' + (ctx.rank != null ? '<span class="c-rank">#' + esc(ctx.rank) + '</span>' : '<span></span>') +
        '<span>' + esc(tpl(T.pushed, { t: ctx.timeLabel(repo.p) })) + '</span></span>' +
      '<h3 class="c-name"><a class="c-link" href="' + esc(safeUrl(repo.u)) + '" target="_blank" rel="noopener noreferrer">' + esc(repo.n) + '</a></h3>' +
      '<span class="c-desc">' + esc(repo.d || T.noDesc) + '</span>' +
      '<span class="c-meta"><span class="star">\u2605 ' + (repo.s == null ? esc(C.noStars || '-') : fmt(repo.s)) + '</span><span>' + esc(ctx.langOf(repo)) + '</span>' +
        '<span class="c-badge ' + (hasKeyword(status) ? 'kw' : 'no') + '">' + esc(statusText(ctx.T, status)) + '</span>' +
        types.map(function (ty) { return '<span class="c-type">' + esc(typeText(ctx.T, ty)) + '</span>'; }).join('') +
      '</span>' +
      '<span class="c-foot"><button type="button" class="c-evidence" data-evidence="' + esc(repoKey(repo)) + '">' + esc(C.evidence) + '</button>' +
        '<span class="c-found">' + esc(foundText) + '</span></span>' +
      (hasKeyword(status) ? '<span class="stamp" aria-hidden="true">NO CLAUDE</span>' : '') +
    '</article>';
  }

  /* ---------- 依据 ---------- */
  function permalink(repo, commit, file) {
    if (!NAME_RE.test(str(repo.n)) || !FILE_RE.test(str(file))) return '';
    var parts = str(repo.n).split('/').concat([str(file)]).map(encodeURIComponent);
    var ref = COMMIT_RE.test(str(commit)) ? str(commit) : 'HEAD';
    return 'https://github.com/' + parts[0] + '/' + parts[1] + '/blob/' + ref + '/' + parts[2];
  }

  function issueUrl(repo, rec, T) {
    var E = (T && T.list && T.list.ev) || {};
    var I = E.issue || {};
    var title = tpl(I.title, { name: repo.n });
    var body = tpl(I.body, {
      name: repo.n,
      file: (rec && rec.file) || '-',
      commit: (rec && rec.commit) ? rec.commit.slice(0, 7) : '-',
      status: statusText(T, statusOf(repo, rec)),
      type: typeText(T, typeOf(rec))
    });
    return 'https://github.com/' + ISSUE_REPO + '/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }

  function ruleText(T, repo, rec) {
    var E = (T && T.list && T.list.ev) || {};
    var R = E.rules || {};
    if (!rec) {
      var v = repo.v;
      /* 没记录文件名就不写文件名：不能凭印象补一个 LICENSE 上去 */
      if (v === 1) return str(repo.legacyFile) ? tpl(R.legacyKeyword, { file: str(repo.legacyFile) }) : (R.legacyKeywordNoFile || R.legacyKeyword);
      if (v === 0) return R.legacyUnconfirmed;
      return R.legacyUnchecked;
    }
    var base = { v: rec.methodVersion || METHOD_VERSION, commit: rec.commit ? rec.commit.slice(0, 7) : '-', file: rec.file || '-', template: rec.templateId || '' };
    if (rec.status === 'template') return tpl(R.template, base);
    if (rec.status === 'clause') return tpl(R.clause, base);
    if (rec.status === 'keyword') return tpl(R.keyword, base);
    if (rec.status === 'readme') return tpl(R.readme, base);
    return tpl(R.failed, { v: base.v, reason: reasonText(T, rec.reason) });
  }

  /* 失败原因只显示文案里有的说明；不认识的码给一句通用说明，不把原始码摆到页面上 */
  function reasonText(T, reason) {
    var E = (T && T.list && T.list.ev) || {};
    var R = E.reasons || {};
    return R[reason] || E.reasonUnknown || '-';
  }

  /* 登记簿里的模板：给依据里显示版本和来源链接；没有登记簿时只显示记录里的标识 */
  function templateRow(rec, T) {
    var E = (T && T.list && T.list.ev) || {};
    if (!rec || !rec.templateId) return '';
    var L = root.MITNC_LICENSES;
    var t = L && typeof L.byId === 'function' ? L.byId(rec.templateId) : null;
    var html = '<code>' + esc(rec.templateId) + '</code>';
    if (rec.templateVersion) html += '<span class="ev-dim">' + esc(tpl(E.templateVersion, { v: rec.templateVersion })) + '</span>';
    var url = t && typeof L.sourceUrl === 'function' ? L.sourceUrl(t) : '';
    if (url) html += '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(E.templateSource) + ' \u2197</a>';
    return html;
  }

  /* 模板或规则升级过：旧记录按当时的版本解释，等复查之后才会换成新版本 */
  function driftNote(rec, T) {
    var E = (T && T.list && T.list.ev) || {};
    if (!rec) return '';
    var L = root.MITNC_LICENSES;
    var cur = L && typeof L.versionOf === 'function' && rec.templateId ? L.versionOf(rec.templateId) : null;
    var tplDrift = !!(rec.templateId && rec.templateVersion && cur !== rec.templateVersion);
    var ruleDrift = !!(rec.methodVersion && rec.methodVersion !== METHOD_VERSION);
    if (!tplDrift && !ruleDrift) return '';
    /* 模板漂移只说模板版本，规则漂移才说规则版本：不把没漂移的那一项写成新版本 */
    var parts = [];
    if (tplDrift) parts.push(tpl(E.driftTemplate, { id: rec.templateId, tv: rec.templateVersion, cv: cur || '-' }));
    if (ruleDrift) parts.push(tpl(E.driftRule, { v: rec.methodVersion, cv: METHOD_VERSION }));
    return parts.join(' ');
  }

  function registrySummary() {
    var L = root.MITNC_LICENSES;
    if (!L || typeof L.describe !== 'function') return '-';
    var list = L.describe();
    return list.length ? list.map(function (t) { return t.id + '（' + t.version + '）'; }).join('、') : '-';
  }

  /* 人工复核入口：预填的 GitHub Issue 链接，内容由用户自己确认后提交 */
  function reviewUrl(repo, rec, T) {
    var E = (T && T.list && T.list.ev) || {};
    var I = E.reviewIssue || {};
    var none = I.none || '-';
    var title = tpl(I.title, { name: repo.n });
    var body = tpl(I.body, {
      name: repo.n,
      file: (rec && rec.file) || '-',
      commit: (rec && rec.commit) ? rec.commit.slice(0, 7) : '-',
      status: statusText(T, statusOf(repo, rec)),
      type: typeText(T, typeOf(rec)),
      v: (rec && rec.methodVersion) || METHOD_VERSION,
      missing: rec && rec.missing && rec.missing.length ? rec.missing.map(function (m) { return (E.clauses && E.clauses[m]) || m; }).join('、') : none,
      flags: rec && rec.flags && rec.flags.length ? rec.flags.map(function (f) { return (E.flags && E.flags[f]) || f; }).join('、') : none,
      diff: rec && rec.diff ? tpl(I.diff, { template: rec.diff.template, missing: rec.diff.missing, extra: rec.diff.extra }) : none,
      templates: registrySummary()
    });
    return 'https://github.com/' + ISSUE_REPO + '/issues/new?title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  }

  function row(label, html) {
    return '<div class="ev-row"><dt>' + esc(label) + '</dt><dd>' + html + '</dd></div>';
  }

  function linesHtml(lines, cls) {
    return lines.map(function (l) { return '<li class="' + cls + '"><code>' + esc(l) + '</code></li>'; }).join('');
  }

  function evidenceHtml(repo, ctx) {
    var T = (ctx.T && ctx.T.list) || {};
    var E = T.ev || {};
    var rec = repo.ev || null;
    /* 最近一次只是临时失败时，整块都显示上一次有效结论，不把两次记录拼在一起 */
    var eff = effectiveOf(rec) || rec;
    var status = statusOf(repo, rec);
    var types = typesOf(rec);
    var none = esc(E.notRecorded);
    var html = '<h3 class="ev-title" id="evTitle">' + esc(tpl(E.title, { name: repo.n })) + '</h3>';
    html += '<p class="ev-note">' + esc(E.note) + '</p>';
    if (rec && eff !== rec) {
      html += '<p class="ev-note ev-effective">' + esc(tpl(E.effectiveNote, { t: utcLabel(rec.checkedAt) || '-', reason: reasonText(ctx.T, rec.reason) })) + '</p>';
    }
    html += '<dl class="ev-list">';
    html += row(E.status, '<span class="ev-status ev-' + esc(status) + '">' + esc(statusText(ctx.T, status)) + '</span>');
    html += row(E.type, esc(types.length ? types.map(function (t) { return typeText(ctx.T, t); }).join('、') : typeText(ctx.T, typeOf(rec))));
    if (eff && eff.templateId) html += row(E.template, templateRow(eff, ctx.T));
    var drift = driftNote(eff, ctx.T);
    if (drift) html += row(E.driftLabel, '<span class="ev-drift">' + esc(drift) + '</span>');

    var file = eff ? eff.file : str(repo.legacyFile);
    if (file) {
      html += row(E.file, '<code>' + esc(file) + '</code>' + (!eff && E.legacyFile ? '<span class="ev-dim">' + esc(E.legacyFile) + '</span>' : ''));
    } else {
      html += row(E.file, none);
    }
    html += row(E.snippet, eff && eff.snippet ? '<pre class="ev-snippet">' + esc(eff.snippet) + '</pre>' : none);
    html += row(E.checkedAt, eff && eff.checkedAt ? esc(utcLabel(eff.checkedAt)) : none);
    html += row(E.rule, esc(ruleText(ctx.T, repo, eff)));

    var link = file ? permalink(repo, eff ? eff.commit : '', file) : '';
    if (link && eff && eff.commit) {
      html += row(E.permalink, '<a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(eff.commit.slice(0, 7) + '/' + file) + ' \u2197</a>');
    } else if (link) {
      html += row(E.permalink, '<a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(file) + ' \u2197</a><span class="ev-dim">' + esc(E.permalinkHead) + '</span>');
    } else {
      html += row(E.permalink, none);
    }

    if (eff && eff.files && eff.files.length > 1) html += row(E.files, esc(eff.files.join(', ')));

    if (eff && eff.needsReview) {
      var why = eff.flags.map(function (f) { return (E.flags && E.flags[f]) || f; })
        .concat(eff.missing.map(function (m) { return tpl(E.missing, { clause: (E.clauses && E.clauses[m]) || m }); }));
      html += row(E.review, '<strong class="ev-review">' + esc(E.reviewNote) + '</strong>' + (why.length ? '<ul class="ev-why">' + why.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : ''));
    }

    if (eff && eff.diff && (eff.diff.missing || eff.diff.extra)) {
      var D = eff.diff;
      var big = D.missing + D.extra > 8;
      html += row(E.diff, '<span>' + esc(tpl(big ? E.diffBig : E.diffSmall, { template: D.template, missing: D.missing, extra: D.extra })) + '</span>' +
        (D.missingLines.length ? '<ul class="ev-lines">' + linesHtml(D.missingLines, 'miss') + '</ul>' : '') +
        (D.extraLines.length ? '<ul class="ev-lines">' + linesHtml(D.extraLines, 'extra') + '</ul>' : ''));
    }
    html += '</dl>';

    var found = firstSeenOf(repo);
    /* 没有匹配到已登记模板的项目转人工复核：只给预填好的 Issue 链接，提交由用户自己点 */
    if (rec && ((eff && (eff.status === 'keyword' || eff.status === 'clause' || eff.needsReview)) || rec.needsReview)) {
      html += '<p class="ev-review-entry"><a class="ev-review-link" href="' + esc(reviewUrl(repo, eff, ctx.T)) + '" target="_blank" rel="noopener noreferrer">' + esc(E.reviewEntry) + ' \u2197</a><span class="ev-dim">' + esc(E.reviewEntryNote) + '</span></p>';
    }
    html += '<h4 class="ev-sub">' + esc(E.events) + '</h4><dl class="ev-list">';
    html += row(E.firstSeen, found ? esc(utcLabel(found)) : esc(repo.live ? (T.card ? T.card.live : '') : (T.card ? T.card.baseline : '')));
    html += row(E.lastPush, repo.p ? esc(utcLabel(repo.p)) : none);
    html += row(E.adopted, esc(E.adoptedNone));
    html += '</dl>';

    if (rec && rec.history && rec.history.length) {
      html += '<h4 class="ev-sub">' + esc(E.history) + '</h4><ul class="ev-history">';
      rec.history.slice().reverse().forEach(function (h) {
        html += '<li>' + esc(utcLabel(h.checkedAt) || '-') + ' \u00b7 ' + esc(statusText(ctx.T, h.status)) + ' / ' + esc(typeText(ctx.T, h.type)) +
          (h.templateId ? ' \u00b7 ' + esc(h.templateId + (h.templateVersion ? ' ' + h.templateVersion : '')) : '') +
          (h.commit ? ' \u00b7 ' + esc(h.commit.slice(0, 7)) : '') + '</li>';
      });
      html += '</ul>';
    }

    html += '<p class="ev-fix"><a class="ev-fix-link" href="' + esc(issueUrl(repo, eff, ctx.T)) + '" target="_blank" rel="noopener noreferrer">' + esc(E.fix) + ' \u2197</a><span class="ev-dim">' + esc(E.fixNote) + '</span></p>';
    return html;
  }

  /* ---------- 页面 ---------- */
  function optionHtml(value, label, count, selected) {
    return '<option value="' + esc(value) + '"' + (selected ? ' selected' : '') + '>' + esc(label) + ' (' + fmt(count) + ')</option>';
  }

  function fillSelect(sel, allLabel, keys, labels, counts, current) {
    if (!sel) return;
    var html = optionHtml('ALL', allLabel, counts.ALL || 0, current === 'ALL');
    html += keys.map(function (k) {
      return optionHtml(k, labels[k] || k, counts[k] || 0, current === k);
    }).join('');
    sel.innerHTML = html;
    sel.value = current;
  }

  function init(ctx) {
    var doc = root.document;
    if (!doc || !ctx || !ctx.state || init.done) return;
    init.done = true;
    var state = ctx.state;
    var T = ctx.T || {};
    var L = T.list || {};
    var F = L.filters || {};
    var V = L.view || {};
    var $ = function (id) { return doc.getElementById(id); };
    var wall = $('wall');
    var spot = $('spotlight');
    var dialog = $('evidenceDialog');
    var body = $('evidenceBody');
    var shareStatus = $('filterShareStatus');
    var licenseSel = $('license');
    var evidenceSel = $('evidence');
    var justBtn = $('justFound');
    var visitBtn = $('randomVisit');
    var clearBtn = $('clearFilters');
    var shareBtn = $('shareFilters');
    var qInput = $('q');
    var trigger = null;

    function find(key) {
      var list = state.repos || [];
      for (var i = 0; i < list.length; i++) if (repoKey(list[i]) === key) return list[i];
      return null;
    }

    function openEvidence(key, from) {
      var repo = find(key);
      if (!repo || !dialog || !body) return;
      trigger = from || null;
      body.innerHTML = evidenceHtml(repo, ctx);
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    function onClick(e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-evidence]') : null;
      if (!b) return;
      e.preventDefault();
      openEvidence(b.getAttribute('data-evidence'), b);
    }

    if (wall) wall.addEventListener('click', onClick);
    if (spot) spot.addEventListener('click', onClick);
    if (dialog) {
      dialog.addEventListener('close', function () {
        if (trigger && trigger.isConnected) {
          try { trigger.focus({ preventScroll: true }); } catch (err) { trigger.focus(); }
        }
        trigger = null;
      });
      dialog.addEventListener('click', function (e) { if (e.target === dialog && typeof dialog.close === 'function') dialog.close(); });
    }

    function changed() {
      state.shown = 60;
      state.spot = null;
      syncUrl(state);
      ctx.draw();
    }

    if (licenseSel) licenseSel.addEventListener('change', function () { state.license = normalizeLicense(licenseSel.value) || 'ALL'; changed(); });
    if (evidenceSel) evidenceSel.addEventListener('change', function () { state.evStatus = normalizeEvidence(evidenceSel.value) || 'ALL'; changed(); });
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.q = '';
        state.lang = 'ALL';
        state.license = 'ALL';
        state.evStatus = 'ALL';
        state.sort = 'stars';
        state.justFound = false;
        if (qInput) qInput.value = '';
        changed();
      });
    }
    if (justBtn) {
      justBtn.addEventListener('click', function () {
        state.justFound = !state.justFound;
        if (state.justFound) {
          state.prevSort = state.sort;
          state.sort = 'found';
        } else if (state.prevSort) {
          state.sort = state.prevSort;
        }
        changed();
      });
    }
    if (visitBtn) {
      visitBtn.addEventListener('click', function () {
        var pool = confirmedPool(filterAndSort(state.repos, state, ctx));
        var pick = pickRandom(pool, ctx.rand);
        state.spot = pick ? { key: repoKey(pick), size: pool.length } : { key: null, size: 0 };
        ctx.draw();
        if (spot) {
          spot.setAttribute('tabindex', '-1');
          try { spot.focus({ preventScroll: true }); } catch (err) { spot.focus(); }
        }
      });
    }
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var share = root.MITNC_SHARE;
        var site = share && typeof share.currentSite === 'function' ? share.currentSite() : null;
        var link = site ? shareLink(site, state, ctx.lang) : null;
        function fail(text) { if (shareStatus) shareStatus.textContent = text; };
        if (!link) { fail(F.shareNone); return; }
        /* 链接先摆出来：剪贴板能不能用都不影响用户拿到它 */
        if (shareStatus) shareStatus.textContent = F.shareShow + ' ' + link;
        var done = function () { if (shareStatus) shareStatus.textContent = F.shareDone + ' ' + link; };
        if (typeof ctx.copyText !== 'function') { fail(F.shareManual + ' ' + link); return; }
        /* 剪贴板迟迟不回应（没有权限、被拦下）就把链接摆出来让人手动复制 */
        var settled = false;
        var finish = function (ok) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (ok) done(); else fail(F.shareManual + ' ' + link);
        };
        var timer = setTimeout(function () { finish(false); }, 2000);
        ctx.copyText(link).then(function () { finish(true); }, function () { finish(false); });
      });
    }
  }

  /* 每次重画名单后调用：更新筛选下拉、刚刚发现、随机拜访和说明行 */
  function refresh(ctx) {
    var doc = root.document;
    if (!doc || !ctx || !ctx.state) return;
    var state = ctx.state;
    var T = ctx.T || {};
    var L = T.list || {};
    var F = L.filters || {};
    var V = L.view || {};
    var $ = function (id) { return doc.getElementById(id); };
    var counts = facets(state.repos, state, ctx);
    fillSelect($('license'), F.all, TYPES, L.types || {}, counts.license, state.license);
    fillSelect($('evidence'), F.all, STATUSES, L.status || {}, counts.evidence, state.evStatus);

    var justBtn = $('justFound');
    if (justBtn) justBtn.setAttribute('aria-pressed', String(!!state.justFound));
    var sortSel = $('sort');
    if (sortSel && sortSel.value !== state.sort) sortSel.value = state.sort;

    var note = $('listViewNote');
    if (note) {
      var text = '';
      if (state.justFound) {
        /* 说明里的数字要和列表里实际显示的条数一致：登记簿和发现记录里的新发现、实时合并、基线导入分开数 */
        var all = state.repos || [];
        var shown = filterAndSort(all, state, ctx).length;
        var live = all.filter(function (r) { return !!r.live; }).length;
        var base = all.filter(function (r) { return !r.live && !firstSeenOf(r); }).length;
        /* 列表为空也可能是被筛选掉的：有首次发现时间的条目存在时不能说「没有记录到」 */
        var anyFound = all.some(function (r) { return !!firstSeenOf(r); });
        text = shown ? tpl(V.foundSome, { n: fmt(shown) }) : (anyFound ? V.foundFiltered : V.foundEmpty);
        if (live) text += ' ' + tpl(V.foundLive, { n: fmt(live) });
        if (base) text += ' ' + tpl(V.baselineHidden, { n: fmt(base) });
      } else if (state.spot && !state.spot.key) {
        text = V.visitNone;
      }
      note.textContent = text;
      note.hidden = !text;
    }

    var spot = $('spotlight');
    if (spot) {
      var repo = state.spot && state.spot.key ? findRepo(state.repos, state.spot.key) : null;
      if (repo) {
        spot.innerHTML = '<p class="spot-note">' + esc(tpl(V.visit, { n: fmt(state.spot.size) })) + '</p>' + cardHtml(repo, {
          T: T, rank: null, langOf: ctx.langOf, timeLabel: ctx.timeLabel
        });
        spot.hidden = false;
      } else {
        spot.innerHTML = '';
        spot.hidden = true;
      }
    }
  }

  function findRepo(list, key) {
    var repos = list || [];
    for (var i = 0; i < repos.length; i++) if (repoKey(repos[i]) === key) return repos[i];
    return null;
  }

  var api = {
    STATUSES: STATUSES, CONFIRMED: CONFIRMED, TYPES: TYPES, CONCRETE_TYPES: CONCRETE_TYPES, SORTS: SORTS,
    METHOD_VERSION: METHOD_VERSION, MAX_FILE_BYTES: MAX_FILE_BYTES, MAX_HISTORY: MAX_HISTORY, LICENSE_NAMES: LICENSE_NAMES,
    TEMPLATES: TEMPLATES, GENERIC_CLAUSES: GENERIC_CLAUSES,
    legacyStatus: legacyStatus, statusOf: statusOf, typeOf: typeOf,
    hasKeyword: hasKeyword, isConfirmed: isConfirmed, repoKey: repoKey, firstSeenOf: firstSeenOf, firstSeenKindOf: firstSeenKindOf,
    effectiveOf: effectiveOf, typesOf: typesOf,
    typeKeysOf: typeKeysOf,
    normalizeRecord: normalizeRecord, indexRecords: indexRecords, recordFor: recordFor,
    liveRepo: liveRepo, buildIndex: buildIndex, mergeLive: mergeLive,
    matches: matches, sortRepos: sortRepos, filterAndSort: filterAndSort, facets: facets,
    confirmedPool: confirmedPool, pickRandom: pickRandom,
    readFilters: readFilters, linkState: linkState, shareLink: shareLink, normalizeEvidence: normalizeEvidence, normalizeLicense: normalizeLicense,
    syncUrl: syncUrl,
    collapse: collapse, linesOf: linesOf, normalizeText: normalizeText, extractSnippet: extractSnippet,
    findLicenseFiles: findLicenseFiles, classifyFiles: classifyFiles, lineDiff: lineDiff,
    statusText: statusText, typeText: typeText, cardHtml: cardHtml, evidenceHtml: evidenceHtml, permalink: permalink, issueUrl: issueUrl,
    classifyEach: classifyEach, reviewUrl: reviewUrl,
    init: init, refresh: refresh
  };

  root.MITNC_EVIDENCE = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
