(function (root) {
  'use strict';

  /* 「查我的仓库」：用户点提交后，浏览器只向 api.github.com 读所填的公开仓库，
     许可证的判定直接调用 MITNC_EVIDENCE 的公开接口（和名单、核验脚本同一套规则）。
     输入不写进本页地址栏，不进 localStorage / sessionStorage；不登录、不带令牌、不自动重试。 */

  var NAME_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
  var COMMIT_RE = /^[0-9a-f]{40}$/;
  var MAX_PART = 100;
  var MAX_INPUT = 300;
  var HOST = 'github.com';
  var ISSUE_REPO = 'Piracola/no-claude';
  var API_BASE = 'https://api.github.com';
  var TIMEOUT_MS = 10000;
  /* 根目录许可证文件最多读三个，和核验脚本一样；多的只记文件名 */
  var MAX_LICENSE_FILES = 3;
  var PKG_KIND = { 'package.json': 'npm', 'cargo.toml': 'cargo', 'pyproject.toml': 'python' };
  var README_RE = /^readme(\.(md|markdown|txt|rst|adoc|text))?$/i;
  var STATES = ['idle', 'validating', 'querying', 'full', 'partial', 'unavailable', 'invalid'];
  var REASONS = ['empty', 'format', 'host', 'path', 'credentials', 'tooLong'];

  function str(v) { return typeof v === 'string' ? v : ''; }

  function tpl(s, vars) {
    return String(s == null ? '' : s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function utcLabel(iso) {
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(String(iso || ''));
    return m ? m[1] + ' ' + m[2] + ' UTC' : '';
  }

  function isoSeconds(ms) {
    var d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  function shortCommit(c) { return COMMIT_RE.test(String(c || '')) ? String(c).slice(0, 7) : ''; }

  function slug(name) {
    return String(name == null ? '' : name).replace(/[^A-Za-z0-9_.-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'repo';
  }

  function encPath(name) { return String(name || '').split('/').map(encodeURIComponent).join('/'); }

  function pathOf(u) {
    var m = /^https?:\/\/[^/]+(\/[^?#]*)/i.exec(String(u || ''));
    return (m ? m[1] : '').replace(/\/+$/, '').toLowerCase();
  }

  /* ---------- 输入解析 ----------
     只认 owner/repo 和 https://github.com/owner/repo，可带末尾斜杠或 .git。
     其他域名、多余路径、凭据、端口、查询串和无法识别的输入都拒绝，不猜。 */
  function bad(reason) { return { ok: false, reason: reason, name: '' }; }

  function parseInput(raw) {
    var s = String(raw == null ? '' : raw);
    if (/[\u0000-\u001f\u007f]/.test(s)) return bad('format');
    s = s.trim();
    if (!s) return bad('empty');
    if (s.length > MAX_INPUT) return bad('tooLong');

    var name = '';
    if (/^https:\/\//i.test(s)) {
      var u;
      try { u = new URL(s); } catch (e) { return bad('format'); }
      if (u.username || u.password) return bad('credentials');
      if (u.port) return bad('host');
      if (String(u.hostname).toLowerCase() !== HOST) return bad('host');
      if (u.search || u.hash) return bad('path');
      name = String(u.pathname || '').replace(/^\/+/, '');
      if (name.indexOf('%') >= 0) return bad('format');
    } else if (/^[a-z][a-z0-9+.-]*:/i.test(s) || s.indexOf('//') === 0) {
      /* 别的协议、协议相对地址：都不是本站认的写法 */
      return bad('host');
    } else if (s.indexOf('@') >= 0) {
      return bad('credentials');
    } else {
      name = s;
    }

    name = name.replace(/\/+$/, '');
    if (/\.git$/i.test(name)) name = name.slice(0, -4);
    if (!name) return bad('format');
    var parts = name.split('/');
    if (parts.length > 2) return bad('path');
    if (parts.length < 2) return bad('format');
    if (!NAME_RE.test(name)) return bad('format');
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i] || parts[i] === '.' || parts[i] === '..') return bad('format');
      if (parts[i].length > MAX_PART) return bad('tooLong');
    }
    return { ok: true, reason: '', name: name, key: name.toLowerCase() };
  }

  /* ---------- 在名单里查找 ---------- */
  function find(repos, name) {
    var key = String(name == null ? '' : name).toLowerCase();
    var list = Array.isArray(repos) ? repos : [];
    if (!key) return null;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r && typeof r.n === 'string' && r.n.toLowerCase() === key) return r;
    }
    return null;
  }

  function hit(repo, typed) {
    var E = root.MITNC_EVIDENCE || {};
    var rec = repo.ev || null;
    var status = typeof E.statusOf === 'function' ? E.statusOf(repo, rec) : 'unchecked';
    var type = typeof E.typeOf === 'function' ? E.typeOf(rec) : 'unknown';
    return {
      state: 'hit', name: repo.n, typed: typed || repo.n, repo: repo, record: rec,
      status: status, type: type,
      confirmed: typeof E.isConfirmed === 'function' ? E.isConfirmed(status) : false,
      template: status === 'template'
    };
  }

  /* 只查名单：输入不对、名单没加载出来、没收录、命中，四种结果都如实返回 */
  function query(repos, raw) {
    var p = parseInput(raw);
    if (!p.ok) return { state: 'invalid', reason: p.reason, name: '' };
    if (!Array.isArray(repos)) return { state: 'unavailable', name: p.name };
    var repo = find(repos, p.name);
    if (!repo) return { state: 'miss', name: p.name };
    return hit(repo, p.name);
  }

  /* ---------- 读 GitHub ----------
     只在用户提交后调用；只发往 api.github.com，不带令牌，不自动重试。 */
  function readResponse(r, requestedUrl) {
    var out = { ok: false, status: 0, data: null, message: '', reason: '', remaining: null, reset: '', retryAfter: '', redirected: false };
    if (!r) { out.reason = 'network'; return Promise.resolve(out); }
    out.status = Number(r.status) || 0;
    out.ok = !!r.ok;
    var finalUrl = str(r.url);
    out.redirected = !!r.redirected && pathOf(finalUrl) !== '' && pathOf(finalUrl) !== pathOf(requestedUrl);
    var h = r.headers && typeof r.headers.get === 'function' ? r.headers : null;
    var rawLeft = h ? h.get('x-ratelimit-remaining') : null;
    if (rawLeft != null && rawLeft !== '') {
      var left = Number(rawLeft);
      if (Number.isFinite(left)) out.remaining = left;
    }
    out.reset = h ? str(h.get('x-ratelimit-reset')) : '';
    out.retryAfter = h ? str(h.get('retry-after')) : '';
    return Promise.resolve()
      .then(function () { return typeof r.json === 'function' ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (data) {
        out.data = data && typeof data === 'object' ? data : null;
        out.message = out.data && typeof out.data.message === 'string' ? out.data.message : '';
        if (out.status === 404) out.reason = 'http-404';
        else if (out.status === 403 || out.status === 429) {
          var limited = out.status === 429 || out.remaining === 0 || /rate limit/i.test(out.message);
          out.reason = limited ? 'rate-limited' : 'http-403';
        } else if (!out.ok) out.reason = out.status >= 500 ? 'http-5xx' : 'http-' + out.status;
        else if (out.data == null) out.reason = 'bad-json';
        return out;
      });
  }

  function decodeBase64(b64) {
    var bin;
    try { bin = atob(String(b64 || '').replace(/\s+/g, '')); } catch (e) { return null; }
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    for (var j = 0; j < bytes.length; j++) if (bytes[j] === 0) return { notText: true };
    var text;
    try { text = new TextDecoder('utf-8').decode(bytes); } catch (e) { return null; }
    return { text: text };
  }

  function readBlob(name, data) {
    if (!data || data.encoding !== 'base64' || typeof data.content !== 'string') return { name: name, text: null, reason: 'unreadable' };
    var d = decodeBase64(data.content);
    if (!d) return { name: name, text: null, reason: 'unreadable' };
    if (d.notText) return { name: name, text: null, reason: 'not-text' };
    return { name: name, text: d.text };
  }

  /* README：提及、授权徽章、声援徽章分开看；徽章是可选的，缺少不算失败 */
  function analyzeReadme(name, text) {
    var t = String(text == null ? '' : text);
    return {
      name: name, present: true,
      mention: /MITNC-1\.0/i.test(t) || /NO\s+CLAUDE/i.test(t),
      licenseBadge: /shields\.io\/badge\/[^\s)\]\"']*license[^\s)\]\"']*mitnc/i.test(t) || /the-shop\/mitnc\/blob\/[^\s)\]\"']*LICENSE/i.test(t),
      voiceBadge: /research(?:%20|[\s-])freedom/i.test(t) || /研究自由/.test(t)
    };
  }

  /* 包元数据：只看存在的文件，给出不一致之处和对应示例（示例文案在 i18n 里） */
  function analyzePackage(kind, text) {
    var t = String(text == null ? '' : text);
    var out = { file: '', kind: kind, value: '', issues: [], sampleKey: '', unreadable: '' };
    if (kind === 'npm') {
      out.file = 'package.json';
      var data = null;
      try { data = JSON.parse(t); } catch (e) { out.issues.push('parse'); return out; }
      var lic = data && data.license;
      if (lic && typeof lic === 'object') lic = lic.type || lic.name || '';
      out.value = str(lic).trim();
      if (!out.value) out.issues.push('missing');
      else if (/^MITNC-1\.0$/i.test(out.value)) { out.issues.push('bare'); out.sampleKey = 'npm'; }
      else if (!/^(SEE LICENSE IN LICENSE|LicenseRef-MITNC-1\.0)$/i.test(out.value)) { out.issues.push('other'); out.sampleKey = 'npm'; }
      return out;
    }
    if (kind === 'cargo') {
      out.file = 'Cargo.toml';
      var key = /^\s*license\s*=\s*["']([^"']*)["']/m.exec(t);
      var fileKey = /^\s*license-file\s*=\s*["']LICENSE["']/m.test(t);
      out.value = key ? key[1] : (fileKey ? 'license-file = "LICENSE"' : '');
      if (key) {
        out.issues.push('cargo-license-key');
        if (/^MITNC-1\.0$/i.test(out.value.trim())) out.issues.push('bare');
        else if (!/^LicenseRef-MITNC-1\.0$/i.test(out.value.trim())) out.issues.push('other');
        out.sampleKey = 'cargo';
      }
      else if (!fileKey) { out.issues.push('missing'); out.sampleKey = 'cargo'; }
      return out;
    }
    out.file = 'pyproject.toml';
    var licPy = /^\s*license\s*=\s*["']([^"']*)["']/m.exec(t);
    var filesPy = /^\s*license-files\s*=\s*\[[^\]]*\]/m.test(t);
    out.value = licPy ? licPy[1] : '';
    if (!licPy) { out.issues.push('missing'); out.sampleKey = 'python'; }
    else if (/^MITNC-1\.0$/i.test(out.value.trim())) { out.issues.push('bare'); out.sampleKey = 'python'; }
    else if (!/^LicenseRef-MITNC-1\.0$/i.test(out.value.trim())) { out.issues.push('other'); out.sampleKey = 'python'; }
    if (!filesPy) { out.issues.push('no-license-files'); out.sampleKey = 'python'; }
    return out;
  }

  /* 许可证文件有排除条款，包元数据却写别的许可证；或者包元数据声称 MITNC，文件里没有排除条款 */
  function crossCheck(res) {
    var status = res.license ? res.license.status : '';
    var hasClause = status === 'keyword' || status === 'clause' || status === 'template';
    (res.packages || []).forEach(function (pkg) {
      var claims = /^(LicenseRef-MITNC-1\.0|SEE LICENSE IN LICENSE|MITNC-1\.0)$/i.test(String(pkg.value || '').trim());
      if (hasClause && pkg.issues.indexOf('other') >= 0 && pkg.issues.indexOf('mismatch') < 0) pkg.issues.push('mismatch');
      if (!hasClause && claims && pkg.issues.indexOf('claims-without-clause') < 0) pkg.issues.push('claims-without-clause');
    });
  }

  function cloneResult(r) {
    var c = {};
    Object.keys(r).forEach(function (k) { c[k] = r[k]; });
    c.notes = (r.notes || []).slice();
    return c;
  }

  /* 一次完整检查。deps: { fetch, now, timeoutMs, apiBase, controller, getRepos, cache }
     返回 { state: 'full' | 'partial' | 'unavailable', ... }；输入不对时同步返回 invalid。 */
  function check(raw, deps) {
    deps = deps || {};
    var p = parseInput(raw);
    if (!p.ok) return Promise.resolve({ state: 'invalid', reason: p.reason, name: '' });
    return inspectRepo(p, deps);
  }

  function inspectRepo(p, deps) {
    var E = root.MITNC_EVIDENCE || {};
    var now = typeof deps.now === 'function' ? deps.now : function () { return Date.now(); };
    var fetchImpl = deps.fetch || (typeof root.fetch === 'function' ? root.fetch.bind(root) : null);
    var base = deps.apiBase || API_BASE;
    var timeoutMs = deps.timeoutMs || TIMEOUT_MS;
    var maxBytes = Number.isInteger(E.MAX_FILE_BYTES) ? E.MAX_FILE_BYTES : 262144;
    var repos = typeof deps.getRepos === 'function' ? deps.getRepos() : null;
    var listRepo = Array.isArray(repos) ? find(repos, p.name) : null;
    /* 名单没加载出来是 null；加载了但没收录是 miss */
    var listState = Array.isArray(repos) ? (listRepo ? hit(listRepo, p.name) : { state: 'miss', name: p.name }) : null;

    var res = {
      state: 'unavailable', name: p.name, gh: null, license: null, readme: null, packages: [],
      list: listState,
      notes: [], failed: null, checkedAt: isoSeconds(now()),
      calls: 0, remaining: null, cached: false, cachedAt: ''
    };

    function finish() {
      if (res.failed) {
        var cached = deps.cache ? deps.cache[p.key] : null;
        if (cached) {
          var c = cloneResult(cached);
          c.state = 'partial';
          c.cached = true;
          c.cachedAt = cached.checkedAt;
          c.failed = res.failed;
          c.notes = [{ key: 'cached', reason: res.failed.reason, t: utcLabel(cached.checkedAt) }].concat(c.notes);
          return c;
        }
        res.state = res.list ? 'partial' : 'unavailable';
        /* 只有确实有本地记录（名单里有）才算部分结果；否则就是暂不可查 */
        var onList = !!(res.list && res.list.state === 'hit');
        res.state = onList ? 'partial' : 'unavailable';
        if (onList) res.notes.unshift({ key: 'local', reason: res.failed.reason });
        return res;
      }
      res.state = res.notes.length ? 'partial' : 'full';
      return res;
    }

    if (!fetchImpl) { res.failed = { reason: 'network', status: 0, message: '' }; return Promise.resolve(finish()); }

    var ctl = deps.controller || (typeof AbortController === 'function' ? new AbortController() : null);
    var timedOut = false;
    var timer = ctl ? setTimeout(function () { timedOut = true; try { ctl.abort(); } catch (e) { /* 已经取消 */ } }, timeoutMs) : null;
    var done = function (out) { if (timer) clearTimeout(timer); return out; };

    function step(path) {
      var url = base + path;
      res.calls++;
      var opts = { headers: { Accept: 'application/vnd.github+json' } };
      if (ctl) opts.signal = ctl.signal;
      return Promise.resolve()
        .then(function () { return fetchImpl(url, opts); })
        .then(function (r) { return readResponse(r, url); })
        .catch(function () { return { ok: false, status: 0, data: null, message: '', reason: timedOut ? 'timeout' : 'network', remaining: null, reset: '', retryAfter: '', redirected: false }; })
        .then(function (got) {
          if (got.remaining != null) res.remaining = got.remaining;
          return got;
        });
    }

    function blob(full, item) {
      if (Number.isInteger(item.size) && item.size > maxBytes) return Promise.resolve({ name: item.name, text: null, reason: 'too-large' });
      if (!COMMIT_RE.test(String(item.sha || ''))) return Promise.resolve({ name: item.name, text: null, reason: 'unreadable' });
      return step('/repos/' + encPath(full) + '/git/blobs/' + item.sha).then(function (b) {
        if (!b.ok) {
          res.notes.push({ key: 'blob', file: item.name, reason: b.reason });
          return { name: item.name, text: null, reason: b.reason, transient: true };
        }
        return readBlob(item.name, b.data);
      });
    }

    function readAll(entries, full) {
      var items = (entries || []).map(function (e) {
        return { name: e && e.name, type: e && e.type, size: e && e.size, sha: e && e.sha };
      }).filter(function (e) { return typeof e.name === 'string'; });
      var lic = typeof E.findLicenseFiles === 'function' ? E.findLicenseFiles(items) : [];
      var readmeItem = items.filter(function (e) { return e.type === 'file' && README_RE.test(e.name); })[0] || null;
      var pkgItems = Object.keys(PKG_KIND).map(function (f) {
        return items.filter(function (e) { return e.type === 'file' && e.name.toLowerCase() === f; })[0] || null;
      }).filter(Boolean);

      var files = [];
      var chain = Promise.resolve();
      lic.forEach(function (c, i) {
        chain = chain.then(function () {
          if (i >= MAX_LICENSE_FILES) { files.push({ name: c.name, text: null, reason: 'not-read' }); return null; }
          return blob(full, c).then(function (f) { files.push(f); });
        });
      });
     chain = chain.then(function () {
       if (typeof E.classifyFiles !== 'function') return;
        /* 模板默认用登记簿里已登记的全部模板；deps.templates 只是给测试注入固定样本用 */
        var reg = root.MITNC_LICENSES;
        var set = deps.templates || (reg && Array.isArray(reg.TEMPLATES) ? reg.TEMPLATES : null);
        var cls = E.classifyFiles(files, set ? { templates: set } : null);
        var raw = Object.assign({}, cls, {
          id: null, n: full, commit: res.gh.commit, checkedAt: res.checkedAt, methodVersion: str(E.METHOD_VERSION)
        });
        var rec = typeof E.normalizeRecord === 'function' ? E.normalizeRecord(raw) : null;
        if (rec) res.license = { record: rec, status: rec.status, type: typeof E.typeOf === 'function' ? E.typeOf(rec) : 'unknown' };
      });
      chain = chain.then(function () {
        if (!readmeItem) {
          res.readme = { name: '', present: false, mention: false, licenseBadge: false, voiceBadge: false, unreadable: '' };
          return null;
        }
        return blob(full, readmeItem).then(function (f) {
          if (typeof f.text !== 'string') {
            res.readme = { name: readmeItem.name, present: true, mention: false, licenseBadge: false, voiceBadge: false, unreadable: f.reason };
            return;
          }
          res.readme = analyzeReadme(readmeItem.name, f.text);
        });
      });
      pkgItems.forEach(function (item) {
        chain = chain.then(function () {
          var kind = PKG_KIND[item.name.toLowerCase()];
          return blob(full, item).then(function (f) {
            if (typeof f.text !== 'string') {
              res.packages.push({ file: item.name, kind: kind, value: '', issues: [], sampleKey: '', unreadable: f.reason });
              return;
            }
            res.packages.push(analyzePackage(kind, f.text));
          });
        });
      });
      return chain.then(function () { crossCheck(res); });
    }

    return step('/repos/' + encPath(p.name))
      .then(function (got) {
        if (!got.ok) {
          res.failed = { reason: got.reason || 'network', status: got.status, message: got.message, reset: got.reset, retryAfter: got.retryAfter };
          return done(finish());
        }
        var d = got.data || {};
        var full = str(d.full_name) || p.name;
        res.gh = {
          full_name: full,
          default_branch: str(d.default_branch),
          html_url: str(d.html_url) || 'https://github.com/' + full,
          pushed_at: str(d.pushed_at),
          private: d.private === true,
          archived: d.archived === true,
          fork: d.fork === true,
          redirectedFrom: got.redirected ? p.name : '',
          commit: ''
        };
        if (res.gh.private) {
          res.failed = { reason: 'private', status: got.status, message: '', reset: '', retryAfter: '' };
          return done(finish());
        }
        if (!res.gh.default_branch) {
          res.notes.push({ key: 'commit', reason: 'bad-json' });
          return done(finish());
        }
        return step('/repos/' + encPath(full) + '/commits/' + encodeURIComponent(res.gh.default_branch))
          .then(function (c) {
            var sha = c.ok && c.data ? str(c.data.sha) : '';
            if (!COMMIT_RE.test(sha)) {
              res.notes.push({ key: 'commit', reason: c.ok ? 'bad-json' : c.reason });
              return done(finish());
            }
            res.gh.commit = sha;
            return step('/repos/' + encPath(full) + '/contents/?ref=' + sha)
              .then(function (list) {
                if (!list.ok || !Array.isArray(list.data)) {
                  res.notes.push({ key: 'listing', reason: list.ok ? 'bad-json' : list.reason });
                  return done(finish());
                }
                return readAll(list.data, full).then(function () { return done(finish()); });
              });
          });
      })
      .catch(function () {
        if (!res.failed) res.failed = { reason: timedOut ? 'timeout' : 'network', status: 0, message: '', reset: '', retryAfter: '' };
        return done(finish());
      });
  }

  /* ---------- 纪念卡 ---------- */
  function cardData(res) {
    if (!res) return null;
    if (res.license && res.license.record) {
      return { name: (res.gh && res.gh.full_name) || res.name, record: res.license.record, type: res.license.type };
    }
    if (res.record) return { name: res.name, record: res.record, type: res.type };
    /* 联网没成：按名单里那条记录判定，这样离线时也能给出和依据一致的卡片 */
    if (res.list && res.list.state === 'hit' && res.list.record) {
      return { name: res.list.name, record: res.list.record, type: res.list.type };
    }
    return null;
  }

  /* 纪念卡要写核验时间和文件依据：只有与已登记模板一致、且三项都齐才发 */
  function cardReady(res) {
    var d = cardData(res);
    if (!d || !d.record) return false;
    var rec = d.record;
    return rec.status === 'template' && !!rec.file && !!rec.checkedAt && !!shortCommit(rec.commit);
  }

  function cardModel(res, T, opts) {
    opts = opts || {};
    var C = ((T && T.lookup) || {}).card || {};
    var E = root.MITNC_EVIDENCE || {};
    var d = cardData(res) || { name: str(res && res.name), record: {}, type: 'unknown' };
    var rec = d.record || {};
    var typeLabel = typeof E.typeText === 'function' ? E.typeText(T, d.type) : d.type;
    var commit = shortCommit(rec.commit);
    var blocks = [
      { kind: 'file', role: 'mono', weight: 700, size: 30, lh: 1.35, gap: 0, text: tpl(str(C.file), { name: d.name }) },
      { kind: 'title', role: 'display', weight: 900, size: 50, lh: 1.18, gap: 18, text: str(C.title) },
      { kind: 'line', role: 'sans', weight: 400, size: 30, lh: 1.45, gap: 14, text: tpl(str(C.type), { type: typeLabel }) },
      { kind: 'line', role: 'mono', weight: 400, size: 26, lh: 1.45, gap: 10, text: tpl(str(C.checkedAt), { t: utcLabel(rec.checkedAt) }) },
      { kind: 'line', role: 'mono', weight: 400, size: 26, lh: 1.45, gap: 10, text: tpl(str(C.file2), { file: str(rec.file) }) },
      { kind: 'line', role: 'mono', weight: 400, size: 26, lh: 1.45, gap: 10, text: tpl(str(C.commit), { commit: commit }) },
      { kind: 'last', role: 'display', weight: 900, size: 46, lh: 1.25, gap: 26, text: str(C.last), rule: true }
    ];
    return {
      lang: opts.lang || 'zh', brand: 'MITNC', tag: str(C.tag), decision: 'deny',
      stamp: str(C.stamp), source: tpl(str(C.source), { file: str(rec.file), commit: commit }),
      site: str(opts.site), foot: str(C.foot), bars: null,
      title: str(C.title), last: str(C.last), blocks: blocks
    };
  }

  function cardText(res, T, opts) {
    opts = opts || {};
    var C = ((T && T.lookup) || {}).card || {};
    var E = root.MITNC_EVIDENCE || {};
    var d = cardData(res) || { name: str(res && res.name), record: {}, type: 'unknown' };
    var rec = d.record || {};
    var typeLabel = typeof E.typeText === 'function' ? E.typeText(T, d.type) : d.type;
    var out = [
      tpl(str(C.file), { name: d.name }),
      str(C.title),
      tpl(str(C.type), { type: typeLabel }),
      tpl(str(C.checkedAt), { t: utcLabel(rec.checkedAt) }),
      tpl(str(C.file2), { file: str(rec.file) }),
      tpl(str(C.commit), { commit: shortCommit(rec.commit) }),
      str(C.last),
      str(C.foot),
      str(opts.site)
    ];
    return out.filter(function (x) { return x !== ''; }).join('\n');
  }

  /* ---------- 结果展示 ---------- */
  /* 未收录时的 Issue 入口：模板里没有用户输入，点了之后由用户自己在 GitHub 填 */
  function missIssueUrl(T) {
    var I = ((T && T.lookup) || {}).issue || {};
    return 'https://github.com/' + ISSUE_REPO + '/issues/new?title=' + encodeURIComponent(str(I.title)) + '&body=' + encodeURIComponent(str(I.body));
  }

  function evidenceHtml(repo, T) {
    var E = root.MITNC_EVIDENCE;
    if (!E || typeof E.evidenceHtml !== 'function') return '';
    /* 依据里带 id="evTitle"，名单的弹窗也用这个 id：这里换成自己的，页面不出现两个同名 id */
    return E.evidenceHtml(repo, { T: T }).replace('id="evTitle"', 'id="lookupEvTitle"');
  }

  function evidenceBody(res, T) {
    if (res.license && res.license.record) {
      var gh = res.gh || {};
      return evidenceHtml({ id: null, n: gh.full_name || res.name, u: gh.html_url || '', p: gh.pushed_at || '', v: null, ev: res.license.record, legacyFile: '' }, T);
    }
    if (res.repo) return evidenceHtml(res.repo, T);
    return '';
  }

  function actionsHtml(items) {
    return '<p class="lookup-actions">' + items.join('') + '</p>';
  }

  function reasonText(reason, T) {
    var ev = ((T && T.list) || {}).ev || {};
    var net = (((T && T.lookup) || {}).net) || {};
    return str((ev.reasons || {})[reason]) || str(((net.fail) || {})[reason]) || str(reason);
  }

  function noteText(n, T) {
    var N = (((T && T.lookup) || {}).net) || {};
    var S = N.notes || {};
    if (n.key === 'blob') return tpl(str(S.blob), { file: str(n.file), reason: reasonText(n.reason, T) });
    if (n.key === 'cached') return tpl(str(S.cached), { reason: reasonText(n.reason, T), t: str(n.t) });
    if (n.key === 'reused') return tpl(str(S.reused), { t: str(n.t) });
    if (n.key === 'local') return tpl(str(S.local), { reason: reasonText(n.reason, T) });
    if (n.key === 'listing') return tpl(str(S.listing), { reason: reasonText(n.reason, T) });
    return tpl(str(S.commit), { reason: reasonText(n.reason, T) });
  }

  function retryLabel(failed, nowMs) {
    var ms = 0;
    if (failed && /^\d+$/.test(str(failed.reset))) ms = Number(failed.reset) * 1000;
    else if (failed && /^\d+$/.test(str(failed.retryAfter))) ms = (nowMs || Date.now()) + Number(failed.retryAfter) * 1000;
    if (!ms) return '';
    var d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function failText(res, T, nowMs) {
    var F = ((((T && T.lookup) || {}).net) || {}).fail || {};
    var f = res.failed || {};
    if (f.reason === 'rate-limited') {
      var at = retryLabel(f, nowMs);
      return at ? tpl(str(F['rate-limited']), { t: at }) : str(F['rate-limited-no-time']);
    }
    if (f.reason && F[f.reason]) return str(F[f.reason]);
    if (f.status) return tpl(str(F.other), { status: f.status });
    return str(F.other);
  }

  function rowHtml(label, html) {
    return '<div class="ev-row"><dt>' + esc(label) + '</dt><dd>' + html + '</dd></div>';
  }

  function repoHtml(res, T) {
    var R = ((((T && T.lookup) || {}).net) || {}).repo || {};
    var gh = res.gh;
    var out = '<h4 class="lookup-sub">' + esc(str(R.title)) + '</h4>';
    if (gh.redirectedFrom) out += '<p class="lookup-msg">' + esc(tpl(str(R.redirected), { name: gh.full_name })) + '</p>';
    var rows = [
      rowHtml(str(R.name), '<a href="' + esc(gh.html_url) + '" target="_blank" rel="noopener noreferrer">' + esc(gh.full_name) + ' \u2197</a>'),
      rowHtml(str(R.branch), gh.default_branch ? '<code>' + esc(gh.default_branch) + '</code>' : esc(str(R.unknown)))
    ];
    if (gh.commit) rows.push(rowHtml(str(R.commit), '<code>' + esc(shortCommit(gh.commit)) + '</code>'));
    rows.push(rowHtml(str(R.pushed), gh.pushed_at ? esc(utcLabel(gh.pushed_at)) : esc(str(R.unknown))));
    out += '<dl class="ev-list">' + rows.join('') + '</dl>';
    return out;
  }

  function readmeHtml(res, T) {
    var R = ((((T && T.lookup) || {}).net) || {}).readme || {};
    var out = '<h4 class="lookup-sub">' + esc(str(R.title)) + '</h4>';
    var rd = res.readme;
    if (!rd) { out += '<p class="lookup-msg">' + esc(str(R.notChecked)) + '</p>'; return out; }
    if (!rd.present) {
      out += '<p class="lookup-msg">' + esc(str(R.none)) + '</p>';
      out += '<p class="note">' + esc(str(R.optional)) + '</p>';
      return out;
    }
    if (rd.unreadable) out += '<p class="lookup-msg">' + esc(tpl(str(R.unreadable), { reason: reasonText(rd.unreadable, T) })) + '</p>';
    var yn = function (v) { return esc(str(v ? R.yes : R.no)); };
    out += '<dl class="ev-list">' + [
      rowHtml(str(R.file), '<code>' + esc(rd.name) + '</code>'),
      rowHtml(str(R.mention), yn(rd.mention)),
      rowHtml(str(R.licenseBadge), yn(rd.licenseBadge)),
      rowHtml(str(R.voiceBadge), yn(rd.voiceBadge))
    ].join('') + '</dl>';
    out += '<p class="note">' + esc(str(R.optional)) + '</p>';
    return out;
  }

  function pkgHtml(res, T) {
    var P = ((((T && T.lookup) || {}).net) || {}).pkg || {};
    var code = ((((T && T.participate) || {}).maintain) || {}).code || {};
    var out = '<h4 class="lookup-sub">' + esc(str(P.title)) + '</h4>';
    if (!res.packages || !res.packages.length) {
      out += '<p class="lookup-msg">' + esc(str(P.none)) + '</p>';
      return out;
    }
    res.packages.forEach(function (pkg) {
      out += '<div class="lookup-pkg">';
      out += '<p class="lookup-pkg-file"><b>' + esc(pkg.file) + '</b>' + (pkg.value ? ' <code>' + esc(pkg.value) + '</code>' : '') + '</p>';
      if (pkg.unreadable) out += '<p class="lookup-msg">' + esc(tpl(str(P.unreadable), { reason: reasonText(pkg.unreadable, T) })) + '</p>';
      if (pkg.issues.length) {
        out += '<ul class="lookup-issues">';
        pkg.issues.forEach(function (k) { out += '<li>' + esc(str((P.issues || {})[k]) || k) + '</li>'; });
        out += '</ul>';
        if (pkg.sampleKey && code[pkg.sampleKey]) {
          out += '<p class="note">' + esc(str(P.sample)) + '</p><pre class="lookup-sample"><code>' + esc(str(code[pkg.sampleKey])) + '</code></pre>';
        }
      } else if (!pkg.unreadable) {
        out += '<p class="lookup-msg">' + esc(str(P.ok)) + '</p>';
      }
      out += '</div>';
    });
    return out;
  }

  function listHtml(res, T) {
    var L = (T && T.lookup) || {};
    var S = ((L.net) || {}).list || {};
    var E = root.MITNC_EVIDENCE || {};
    var out = '<h4 class="lookup-sub">' + esc(str(S.title)) + '</h4>';
    if (!res.list) {
      out += '<p class="lookup-msg">' + esc(str(S.notLoaded)) + '</p>';
      return out;
    }
    if (res.list.state === 'hit') {
      var statusLabel = typeof E.statusText === 'function' ? E.statusText(T, res.list.status) : res.list.status;
      out += '<p class="lookup-msg">' + esc(tpl(str(S.hit), { status: statusLabel })) + '</p>';
      out += actionsHtml(['<button type="button" class="lookup-btn" data-lookup-act="locate">' + esc(str((L.hit || {}).inList)) + '</button>']);
      return out;
    }
    out += '<p class="lookup-msg">' + esc(str(S.miss)) + '</p>';
    out += actionsHtml([
      '<a class="lookup-btn" href="#join">' + esc(str(S.join)) + '</a>',
      '<a class="lookup-btn" href="' + esc(missIssueUrl(T)) + '" target="_blank" rel="noopener noreferrer">' + esc(str(S.issue)) + ' \u2197</a>',
      '<button type="button" class="lookup-btn" data-lookup-act="copy-name">' + esc(str(S.copyName)) + '</button>'
    ]);
    out += '<p class="note">' + esc(str(S.issueNote)) + '</p>';
    return out;
  }

  function cardActionsHtml(res, T) {
    var L = (T && T.lookup) || {};
    var H = L.hit || {};
    var N = L.net || {};
    var E = root.MITNC_EVIDENCE || {};
    var ready = cardReady(res);
    var out = actionsHtml([
      ready
        ? '<button type="button" class="lookup-btn primary" data-lookup-act="card">' + esc(str(H.card)) + '</button>'
        : '<button type="button" class="lookup-btn" data-lookup-act="voice">' + esc(str(H.voice)) + '</button>'
    ]);
    if (!ready) {
      var data = cardData(res);
      var status = data && data.record ? data.record.status : '';
      var statusLabel = typeof E.statusText === 'function' ? E.statusText(T, status || 'unchecked') : status;
      out += '<p class="note">' + esc(tpl(str(H.cardWhy), { status: statusLabel })) + '</p>';
    }
    out += '<p class="note">' + esc(str(N.voiceNote)) + '</p>';
    return out;
  }

  function metaText(res, T) {
    var N = (((T && T.lookup) || {}).net) || {};
    var t = utcLabel(res.checkedAt);
    if (res.remaining != null) return tpl(str(N.meta), { t: t, n: res.calls, left: res.remaining });
    return tpl(str(N.metaNoLeft), { t: t, n: res.calls });
  }

  function unavailableHtml(res, T, nowMs) {
    var L = (T && T.lookup) || {};
    var N = L.net || {};
    var out = '<h3 class="lookup-title">' + esc(tpl(str(N.title), { name: res.name })) + '</h3>';
    out += '<p class="lookup-badge lookup-badge-unavailable">' + esc(str((N.states || {}).unavailable)) + '</p>';
    out += '<p class="lookup-msg">' + esc(failText(res, T, nowMs)) + '</p>';
    out += actionsHtml([
      '<button type="button" class="lookup-btn" data-lookup-act="recheck">' + esc(str(N.recheck)) + '</button>',
      '<button type="button" class="lookup-btn" data-lookup-act="copy-name">' + esc(str(((N.list) || {}).copyName)) + '</button>'
    ]);
    return out;
  }

  function netHtml(res, T) {
    var L = (T && T.lookup) || {};
    var N = L.net || {};
    var name = (res.gh && res.gh.full_name) || res.name;
    var out = '<h3 class="lookup-title">' + esc(tpl(str(N.title), { name: name })) + '</h3>';
    out += '<p class="lookup-badge lookup-badge-' + esc(res.state) + '">' + esc(str((N.states || {})[res.state])) + '</p>';
    (res.notes || []).forEach(function (n) { out += '<p class="lookup-msg">' + esc(noteText(n, T)) + '</p>'; });
    if (res.gh) out += repoHtml(res, T);
    if (res.license) {
      out += '<h4 class="lookup-sub">' + esc(str((N.license || {}).title)) + '</h4>';
      out += '<p class="note">' + esc(str((N.license || {}).note)) + '</p>';
      out += '<div class="lookup-evidence">' + evidenceBody(res, T) + '</div>';
    }
    out += readmeHtml(res, T);
    out += pkgHtml(res, T);
    out += listHtml(res, T);
    out += cardActionsHtml(res, T);
    if (res.cached) out += actionsHtml(['<button type="button" class="lookup-btn" data-lookup-act="recheck">' + esc(str(N.recheck)) + '</button>']);
    out += '<p class="note">' + esc(str(N.noWrite)) + '</p>';
    out += '<p class="note">' + esc(metaText(res, T)) + '</p>';
    return out;
  }

  /* 只查名单的结果（没有联网时用） */
  function missHtml(res, T) {
    var L = (T && T.lookup) || {};
    var M = L.miss || {};
    var out = '<h3 class="lookup-title">' + esc(tpl(str(M.title), { name: res.name })) + '</h3>';
    out += '<p class="lookup-msg">' + esc(str(M.body)) + '</p>';
    out += '<p class="lookup-msg">' + esc(str(M.next)) + '</p>';
    out += actionsHtml([
      '<a class="lookup-btn" href="#join">' + esc(str(M.join)) + '</a>',
      '<a class="lookup-btn" href="' + esc(missIssueUrl(T)) + '" target="_blank" rel="noopener noreferrer">' + esc(str(M.issue)) + ' \u2197</a>',
      '<button type="button" class="lookup-btn" data-lookup-act="copy-name">' + esc(str(M.copyName)) + '</button>'
    ]);
    out += '<p class="note">' + esc(str(M.issueNote)) + '</p>';
    return out;
  }

  function hitHtml(res, T) {
    var L = (T && T.lookup) || {};
    var H = L.hit || {};
    var E = root.MITNC_EVIDENCE || {};
    var statusLabel = typeof E.statusText === 'function' ? E.statusText(T, res.status) : res.status;
    var ready = cardReady(res);
    var out = '<h3 class="lookup-title">' + esc(tpl(str(H.title), { name: res.name })) + '</h3>';
    out += '<p class="note">' + esc(str(H.evidenceNote)) + '</p>';
    out += '<div class="lookup-evidence">' + evidenceBody(res, T) + '</div>';
    out += actionsHtml([
      '<button type="button" class="lookup-btn" data-lookup-act="locate">' + esc(str(H.inList)) + '</button>',
      ready
        ? '<button type="button" class="lookup-btn primary" data-lookup-act="card">' + esc(str(H.card)) + '</button>'
        : '<button type="button" class="lookup-btn" data-lookup-act="voice">' + esc(str(H.voice)) + '</button>'
    ]);
    if (!ready) out += '<p class="note">' + esc(tpl(str(H.cardWhy), { status: statusLabel })) + '</p>';
    return out;
  }

  function resultHtml(res, T, nowMs) {
    if (!res) return '';
    if (res.state === 'miss') return missHtml(res, T);
    if (res.state === 'hit') return hitHtml(res, T);
    if (res.state === 'unavailable') return unavailableHtml(res, T, nowMs);
    if (res.state === 'full' || res.state === 'partial') return netHtml(res, T);
    return '';
  }

  /* 只有输入不对才只给一句话，写在输入框旁边的状态条里 */
  function messageOf(res, T) {
    var L = (T && T.lookup) || {};
    if (!res) return '';
    if (res.state === 'invalid') return str((L.errors || {})[res.reason]);
    return '';
  }

  /* ---------- 页面上的表单 ---------- */
  var started = false;
  var ui = null;

  function say(text) { if (ui && ui.state) ui.state.textContent = str(text); }

  /* 图生成完就清掉「正在生成图片…」：图已经在弹窗里，状态条不留在半截 */
  function quiet(p) {
    if (!p || typeof p.then !== 'function') return;
    var working = str((((ui.T || {}).share || {}).status || {}).working);
    p.then(function (ok) {
      /* 出图成功才清；失败或排不下时分享模块已经写了原因，不能自己擦掉 */
      if (ok !== true) return;
      if (working && ui.state && ui.state.textContent !== working) return;
      say('');
    }, function () { /* 失败提示留着 */ });
  }

  function setState(name) {
    if (!ui || !ui.out) return;
    if (STATES.indexOf(name) < 0) name = 'idle';
    ui.out.setAttribute('data-state', name);
  }

  function siteNow() {
    var SH = root.MITNC_SHARE;
    return SH && typeof SH.currentSite === 'function' ? SH.currentSite() : '';
  }

  function nameOf(res) {
    var d = cardData(res);
    if (d && d.name) return d.name;
    return (res && res.gh && res.gh.full_name) || (res && res.name) || '';
  }

  function act(name, trigger) {
    var L = (ui.T && ui.T.lookup) || {};
    var S = L.status || {};
    var SH = root.MITNC_SHARE;
    var res = ui.current;
    if (name === 'recheck') { run(true); return; }
    if (!res) return;
    if (name === 'copy-name') {
      if (!SH || typeof SH.exportText !== 'function') { say(str(S.unavailable)); return; }
      SH.exportText(nameOf(res), {
        T: ui.T, tpl: tpl, trigger: trigger, statusEl: ui.state,
        ok: str(S.nameCopied), title: str(((L.net || {}).list || {}).copyName) || str((L.miss || {}).copyName)
      });
      return;
    }
    if (name === 'locate') { locate(res); return; }
    if (name === 'voice') {
      var P = root.MITNC_PARTICIPATE;
      if (!P || typeof P.voiceImage !== 'function') { say(str(S.unavailable)); return; }
      var made = P.voiceImage({ T: ui.T, lang: ui.lang, trigger: trigger, statusEl: ui.state });
      if (made === false) { say(str(S.unavailable)); return; }
      quiet(made);
      return;
    }
    if (name === 'card') {
      if (!SH || typeof SH.exportPoster !== 'function') { say(str(S.unavailable)); return; }
      var C = L.card || {};
      var site = siteNow();
      var model = cardModel(res, ui.T, { site: site, lang: ui.lang });
      quiet(SH.exportPoster(model, {
        T: ui.T, tpl: tpl, trigger: trigger, statusEl: ui.state,
        name: 'mitnc-memorial-' + slug(nameOf(res)) + '-' + ui.lang + '.png',
        title: str(C.dialogTitle),
        hint: str(C.hint),
        imageAlt: tpl(str(C.alt), { name: nameOf(res) }),
        text: cardText(res, ui.T, { site: site }),
        textTitle: str(C.dialogTitle)
      }));
    }
  }

  /* 定位到名单里的那张卡片：只滚动和移动焦点，不改筛选、不写地址栏 */
  function locate(res) {
    var L = (ui.T && ui.T.lookup) || {};
    var H = L.hit || {};
    var E = root.MITNC_EVIDENCE;
    var doc = ui.doc;
    var listRepo = res && res.list && res.list.repo;
    var key = listRepo && E && typeof E.repoKey === 'function' ? E.repoKey(listRepo) : '';
    var wall = doc.getElementById('wall');
    var card = null;
    if (wall && key) {
      Array.prototype.forEach.call(wall.querySelectorAll('[data-key]'), function (n) {
        if (!card && n.getAttribute('data-key') === key) card = n;
      });
    }
    var reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (card) {
      if (card.scrollIntoView) card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      card.setAttribute('tabindex', '-1');
      try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
      say(str(H.located));
      return;
    }
    var list = doc.getElementById('list');
    if (list && list.scrollIntoView) list.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    say(str(H.notShown));
  }

  function render(res) {
    setState(res.state);
    var msg = messageOf(res, ui.T);
    ui.out.innerHTML = msg ? '' : resultHtml(res, ui.T, ui.now());
    say(msg);
    if (!msg) {
      ui.out.setAttribute('tabindex', '-1');
      try { ui.out.focus({ preventScroll: true }); } catch (e) { ui.out.focus(); }
    }
  }

  function run(force) {
    var my = ++ui.token;
    if (ui.ctl) { try { ui.ctl.abort(); } catch (e) { /* 已经取消 */ } }
    ui.ctl = null;
    var raw = ui.input.value;
    setState('validating');
    var p = parseInput(raw);
    if (!p.ok) {
      if (my !== ui.token) return;
      ui.current = { state: 'invalid', reason: p.reason, name: '' };
      setState('invalid');
      ui.out.innerHTML = '';
      say(messageOf(ui.current, ui.T));
      return;
    }
    /* 本次页面内查过同一个仓库：不再发请求，除非用户点了「重新查询」 */
    var cached = ui.cache[p.key];
    if (cached && !force) {
      var c = cloneResult(cached);
      c.cached = true;
      c.cachedAt = cached.checkedAt;
      c.notes = [{ key: 'reused', t: utcLabel(cached.checkedAt) }].concat(c.notes);
      ui.current = c;
      render(c);
      return;
    }
    setState('querying');
    say(str((ui.L.states || {}).querying));
    var ctl = typeof AbortController === 'function' ? new AbortController() : null;
    ui.ctl = ctl;
    check(raw, { fetch: ui.fetch, controller: ctl, getRepos: ui.getRepos, cache: ui.cache, now: ui.now, timeoutMs: ui.timeoutMs })
      .then(function (res) {
        /* 发起新查询后，旧结果不能盖掉新结果 */
        if (my !== ui.token) return;
        ui.current = res;
        if (res.state === 'full') ui.cache[p.key] = res;
        render(res);
      });
  }

  function clear() {
    ui.token++;
    if (ui.ctl) { try { ui.ctl.abort(); } catch (e) { /* 已经取消 */ } }
    ui.ctl = null;
    ui.current = null;
    ui.input.value = '';
    ui.out.innerHTML = '';
    setState('idle');
    say('');
    try { ui.input.focus({ preventScroll: true }); } catch (e) { ui.input.focus(); }
  }

  function init(ctx) {
    ctx = ctx || {};
    var doc = ctx.doc || root.document;
    var form = doc && doc.getElementById('lookupForm');
    var input = doc && doc.getElementById('lookupInput');
    var out = doc && doc.getElementById('lookupResult');
    var stateEl = doc && doc.getElementById('lookupState');
    var T = ctx.T || {};
    if (!form || !input || !out || !stateEl || root.MITNC_BLOCKED || started || typeof T.lookup !== 'object') return;
    started = true;
    ui = {
      T: T, L: T.lookup || {}, lang: String(T.lang).indexOf('zh') === 0 ? 'zh' : 'en',
      doc: doc, form: form, input: input, out: out, state: stateEl,
      getRepos: ctx.getRepos || null, token: 0, current: null, ctl: null,
      fetch: ctx.fetch || null, timeoutMs: ctx.timeoutMs || TIMEOUT_MS,
      now: ctx.now || function () { return Date.now(); },
      cache: {}
    };
    /* 脚本没加载出来时留在结果框里的那句说明，初始化后清掉 */
    out.textContent = '';
    setState('idle');
    form.addEventListener('submit', function (e) { e.preventDefault(); run(false); });
    var clearBtn = doc.getElementById('lookupClear');
    if (clearBtn) clearBtn.addEventListener('click', clear);
    out.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-lookup-act]') : null;
      if (!b || !out.contains(b)) return;
      act(b.getAttribute('data-lookup-act'), b);
    });
  }

  var api = {
    STATES: STATES, REASONS: REASONS, MAX_PART: MAX_PART, MAX_INPUT: MAX_INPUT, HOST: HOST, ISSUE_REPO: ISSUE_REPO,
    API_BASE: API_BASE, TIMEOUT_MS: TIMEOUT_MS, MAX_LICENSE_FILES: MAX_LICENSE_FILES, PKG_KIND: PKG_KIND,
    parseInput: parseInput,
    find: find,
    query: query,
    check: check,
    cardReady: cardReady,
    cardModel: cardModel,
    cardText: cardText,
    missIssueUrl: missIssueUrl,
    resultHtml: resultHtml,
    messageOf: messageOf,
    readBlob: readBlob,
    analyzeReadme: analyzeReadme,
    analyzePackage: analyzePackage,
    crossCheck: crossCheck,
    init: init
  };

  root.MITNC_LOOKUP = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
