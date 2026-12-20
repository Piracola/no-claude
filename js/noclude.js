(function (root) {
  'use strict';

  /* 「NO CLAUDE 相关项目」视图（B6 多许可证发现与复核）。
     按仓库去重：同一个仓库被多个查询口径命中只算一个；各口径的命中数单独列，不相加。
     多许可证仓库靠逐个文件的模板匹配，可以在多个类型筛选里出现。
     只有旧查询一个口径时只说「本站已发现」，不编总数。 */

  var E = root.MITNC_EVIDENCE || null;
  var SNAPSHOT_CHANNEL = 'readme-mitnc-1.0';
  var PAGE = 60;
  var TYPE_KEYS = ['MITNC', 'ApacheNC', 'AGPLNC', 'variant', 'unknown'];

  function str(v) { return typeof v === 'string' ? v : ''; }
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

  /* ---------- 纯函数：合并、去重、计数、筛选 ---------- */
  function idKey(r) { return r && r.id != null ? 'id:' + r.id : ''; }
  function nameKey(r) { return 'name:' + String((r && r.n) || '').toLowerCase(); }

  var ISO_SECONDS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
  /* 快照自带的 fs 优先；发现记录里的 firstSeenAt 同样是首次发现时间 */
  function seenOf(r) {
    if (r && typeof r.fs === 'string' && ISO_SECONDS.test(r.fs)) return r.fs;
    var at = r && r.firstSeenAt;
    return typeof at === 'string' && ISO_SECONDS.test(at) ? at : undefined;
  }

  /* 快照的仓库算「旧查询」这个口径；发现渠道的仓库按它自己的渠道标签并进来。
     数字 ID 优先，旧条目缺 ID 时按大小写归一的 owner/repo 合并。 */
  function buildRepos(snap, discovery) {
    var out = [], byId = {}, byName = {};
    function add(r, channel) {
      if (!r || typeof r.n !== 'string' || !r.n) return;
      var ik = idKey(r), nk = nameKey(r);
      var at;
      if (ik && byId[ik] !== undefined) at = byId[ik];
      else if (byName[nk] !== undefined && (r.id == null || out[byName[nk]].id == null)) at = byName[nk];
      else at = undefined;
      if (at === undefined) {
        out.push({
          id: r.id == null ? null : r.id, n: r.n, u: str(r.u), d: str(r.d), s: Number.isInteger(r.s) ? r.s : null,
          l: str(r.l), p: str(r.p), o: str(r.o), ot: str(r.ot), v: r.v, fs: seenOf(r), ch: []
        });
        at = out.length - 1;
        if (r.id != null) byId[ik] = at;
        byName[nk] = at;
      } else if (out[at].id == null && r.id != null) {
        out[at].id = r.id;
        byId[ik] = at;
      }
      if (channel && out[at].ch.indexOf(channel) < 0) out[at].ch.push(channel);
    }
    (snap && Array.isArray(snap.repos) ? snap.repos : []).forEach(function (r) { add(r, SNAPSHOT_CHANNEL); });
    (discovery && Array.isArray(discovery.repos) ? discovery.repos : []).forEach(function (r) {
      (Array.isArray(r && r.ch) ? r.ch : []).forEach(function (c) { add(r, c); });
    });
    return out;
  }

  function channelRows(snap, discovery, repos) {
    var rows = [];
    var countOf = function (id) {
      return repos.filter(function (r) { return r.ch.indexOf(id) >= 0; }).length;
    };
    /* 快照没加载出来就不给旧查询这一行：不能把读不到的数据写成 0 */
    if (snap && Array.isArray(snap.repos)) {
      rows.push({
        id: SNAPSHOT_CHANNEL, kind: 'readme-query', query: str(snap.query), queryVersion: null, sort: 'stars',
        at: str(snap.generatedAt || snap.totalAt), count: countOf(SNAPSHOT_CHANNEL),
        total: Number.isInteger(snap.total) ? snap.total : null,
        uncovered: [], incomplete: false, fromSnapshot: true
      });
    }
    (discovery && Array.isArray(discovery.channels) ? discovery.channels : []).forEach(function (c) {
      if (!c || typeof c.id !== 'string' || !c.id) return;
      rows.push({
        id: c.id, kind: str(c.kind) || 'manual', query: str(c.query), queryVersion: Number.isInteger(c.queryVersion) ? c.queryVersion : null,
        sort: str(c.sort) || null, at: str(c.lastRunAt), count: countOf(c.id),
        total: Number.isInteger(c.totalCount) ? c.totalCount : null,
        uncovered: Array.isArray(c.uncovered) ? c.uncovered : [], incomplete: c.incomplete === true, fromSnapshot: false
      });
    });
    return rows;
  }

  /* 一个仓库可能匹配不止一种模板；没有逐文件结论时退回主记录的类型 */
  function typeKeysOf(repo) {
    if (!E) return ['unknown'];
    if (typeof E.typeKeysOf === 'function') return E.typeKeysOf(repo && repo.ev);
    var ts = typeof E.typesOf === 'function' ? E.typesOf(repo && repo.ev) : [];
    if (ts && ts.length) return ts.slice();
    var one = typeof E.typeOf === 'function' ? E.typeOf(repo && repo.ev) : 'unknown';
    return [one || 'unknown'];
  }

  function countsByType(repos) {
    var out = {};
    TYPE_KEYS.forEach(function (t) { out[t] = 0; });
    (repos || []).forEach(function (r) {
      typeKeysOf(r).forEach(function (t) { out[t] = (out[t] || 0) + 1; });
    });
    return out;
  }

  function filterRepos(repos, filter) {
    var f = filter || {};
    return (repos || []).filter(function (r) {
      if (f.channel && f.channel !== 'ALL' && r.ch.indexOf(f.channel) < 0) return false;
      if (f.type && f.type !== 'ALL' && typeKeysOf(r).indexOf(f.type) < 0) return false;
      return true;
    });
  }

  function sortRepos(repos) {
    return (repos || []).slice().sort(function (a, b) {
      var sa = Number.isInteger(a.s) ? a.s : -1, sb = Number.isInteger(b.s) ? b.s : -1;
      if (sa !== sb) return sb - sa;
      return a.n.toLowerCase() < b.n.toLowerCase() ? -1 : (a.n.toLowerCase() > b.n.toLowerCase() ? 1 : 0);
    });
  }

  /* ---------- 渲染 ---------- */
  function channelTable(rows, T) {
    var N = (T && T.noclude) || {};
    var C = N.channel || {};
    var K = C.kind || {};
    var html = '<div class="nc-table-wrap"><table class="nc-channels"><caption class="sr-only">' + esc(N.channels) + '</caption><thead><tr>' +
      '<th scope="col">' + esc(C.name || '') + '</th>' +
      '<th scope="col">' + esc(C.query || '') + '</th>' +
      '<th scope="col">' + esc(C.at || '') + '</th>' +
      '<th scope="col">' + esc(C.count || '') + '</th>' +
      '<th scope="col">' + esc(C.total || '') + '</th>' +
      '<th scope="col">' + esc(C.uncovered || '') + '</th>' +
      '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr>' +
        '<th scope="row">' + esc(r.fromSnapshot ? C.snapshot : (K[r.kind] || r.kind)) + '</th>' +
        '<td><code>' + esc(r.query || '—') + '</code>' + (r.queryVersion ? '<span class="nc-dim">' + esc(tpl(C.version, { v: r.queryVersion })) + '</span>' : '') + '</td>' +
        '<td>' + esc(utcLabel(r.at) || '—') + '</td>' +
        '<td>' + fmt(r.count) + '</td>' +
        '<td>' + (r.total == null ? esc(C.totalNone || '—') : fmt(r.total)) + '</td>' +
        '<td>' + (r.uncovered.length ? esc(tpl(C.uncoveredN, { n: r.uncovered.length })) : esc(C.uncoveredNone)) +
          (r.incomplete ? '<span class="nc-dim">' + esc(C.incomplete) + '</span>' : '') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table></div>';
    return html;
  }

  function typeButtons(counts, current, T) {
    var N = (T && T.noclude) || {};
    var L = (T && T.list) || {};
    var labels = L.types || {};
    var html = '<button type="button" class="pick-btn nc-type" data-type="ALL" aria-pressed="' + (current === 'ALL' ? 'true' : 'false') + '">' +
      esc(N.all) + ' (' + fmt(counts.ALL || 0) + ')</button>';
    TYPE_KEYS.forEach(function (t) {
      html += '<button type="button" class="pick-btn nc-type" data-type="' + esc(t) + '" aria-pressed="' + (current === t ? 'true' : 'false') + '">' +
        esc(labels[t] || t) + ' (' + fmt(counts[t] || 0) + ')</button>';
    });
    return html;
  }

  function wallHtml(repos, ctx, shown) {
    if (!E || typeof E.cardHtml !== 'function') return '';
    return repos.slice(0, shown).map(function (r, i) {
      return E.cardHtml(r, {
        T: ctx.T, rank: i + 1, langOf: ctx.langOf, timeLabel: ctx.timeLabel,
        types: typeof E.typesOf === 'function' ? E.typesOf(r.ev) : []
      });
    }).join('');
  }

  /* ---------- 页面 ---------- */
  function init(ctx) {
    var doc = root.document;
    if (!doc || !ctx || init.done) return;
    var host = doc.getElementById('nocludeBody');
    if (!host) return;
    init.done = true;
    var T = ctx.T || {};
    var N = T.noclude || {};
    var snap = root.MITNC_SNAPSHOT || null;
    var discovery = root.MITNC_DISCOVERY || null;
    /* 数据没加载出来就明说，绝不显示「本站已发现 0 个项目」 */
    if (!(snap && Array.isArray(snap.repos)) && !(discovery && Array.isArray(discovery.repos))) {
      host.innerHTML = '<p class="note nc-note">' + esc(N.noData) + '</p>';
      return;
    }
    var register = root.MITNC_VERIFICATION || null;
    var legacy = root.MITNC_LEGACY_CHECK || null;
    var records = E && typeof E.indexRecords === 'function' ? E.indexRecords(register) : { byKey: {}, count: 0 };
    var repos = buildRepos(snap, discovery);
    repos.forEach(function (r) {
      if (E && typeof E.recordFor === 'function') r.ev = E.recordFor(records, r);
      if (legacy && legacy.records && legacy.records[r.n.toLowerCase()]) r.legacyFile = legacy.records[r.n.toLowerCase()].file;
      r.legacyChecked = !!(legacy && legacy.records && legacy.records[r.n.toLowerCase()]);
    });
    var rows = channelRows(snap, discovery, repos);
    var state = { type: 'ALL', channel: 'ALL', shown: PAGE };
    var lastTrigger = null;

    var viewCtx = {
      T: T,
      langOf: function (r) { return (r && r.l) || (T.list && T.list.unlang) || ''; },
      timeLabel: function (iso) {
        var ms = Date.parse(iso);
        if (Number.isNaN(ms)) return (T.list && T.list.unknownTime) || '';
        var diff = Date.now() - ms;
        var A = (T.list && T.list.ago) || {};
        if (diff < 60000) return A.now || '';
        if (diff < 3600000) return tpl(A.min, { n: Math.floor(diff / 60000) });
        if (diff < 86400000) return tpl(A.hour, { n: Math.floor(diff / 3600000) });
        return tpl(A.day, { n: Math.floor(diff / 86400000) });
      }
    };

    host.innerHTML =
      '<p class="nc-found"><b>' + esc(tpl(N.found, { n: fmt(repos.length) })) + '</b></p>' +
      '<p class="note nc-note">' + esc(N.foundNote) + '</p>' +
      '<h3 class="nc-sub">' + esc(N.channels) + '</h3>' +
      channelTable(rows, T) +
      (rows.length === 1 && rows[0].fromSnapshot ? '<p class="note nc-note">' + esc(N.channel && N.channel.never) + '</p>' : '') +
      '<div class="nc-controls"><div class="nc-types" role="group" id="ncTypes" aria-label="' + esc(N.typesLabel) + '"></div>' +
      '<span class="count" id="ncCount"></span></div>' +
      '<p class="note nc-note">' + esc(N.typeNote) + '</p>' +
      '<div class="wall" id="ncWall"></div>' +
      '<button class="more" id="ncMore" type="button" hidden></button>';

    var typeBox = doc.getElementById('ncTypes');
    var wall = doc.getElementById('ncWall');
    var countEl = doc.getElementById('ncCount');
    var moreBtn = doc.getElementById('ncMore');
    var dialog = doc.getElementById('evidenceDialog');
    var body = doc.getElementById('evidenceBody');

    function draw() {
      var list = sortRepos(filterRepos(repos, state));
      var counts = countsByType(repos);
      counts.ALL = repos.length;
      if (typeBox) typeBox.innerHTML = typeButtons(counts, state.type, T);
      if (wall) wall.innerHTML = list.length ? wallHtml(list, viewCtx, state.shown) : '<p class="note nc-empty">' + esc(N.empty) + '</p>';
      if (countEl) countEl.textContent = tpl(N.count, { a: fmt(Math.min(state.shown, list.length)), b: fmt(list.length) });
      if (moreBtn) {
        var rest = list.length - state.shown;
        moreBtn.hidden = rest <= 0;
        moreBtn.textContent = tpl(N.more, { n: fmt(Math.min(PAGE, rest)) });
      }
    }

    function find(key) {
      for (var i = 0; i < repos.length; i++) if ((E && typeof E.repoKey === 'function' ? E.repoKey(repos[i]) : nameKey(repos[i])) === key) return repos[i];
      return null;
    }

    function openEvidence(key, from) {
      var repo = find(key);
      if (!repo || !dialog || !body || !E || typeof E.evidenceHtml !== 'function') return;
      lastTrigger = from || null;
      body.innerHTML = E.evidenceHtml(repo, viewCtx);
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }

    if (typeBox) {
      typeBox.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-type]') : null;
        if (!b) return;
        state.type = b.getAttribute('data-type') || 'ALL';
        state.shown = PAGE;
        draw();
      });
    }
    if (moreBtn) {
      moreBtn.addEventListener('click', function () { state.shown += PAGE; draw(); });
    }
    if (wall) {
      wall.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-evidence]') : null;
        if (!b) return;
        e.preventDefault();
        openEvidence(b.getAttribute('data-evidence'), b);
      });
    }
    if (dialog) {
      dialog.addEventListener('close', function () {
        if (lastTrigger && lastTrigger.isConnected) {
          try { lastTrigger.focus({ preventScroll: true }); } catch (err) { lastTrigger.focus(); }
        }
        lastTrigger = null;
      });
    }

    draw();
  }

  var api = {
    SNAPSHOT_CHANNEL: SNAPSHOT_CHANNEL, PAGE: PAGE, TYPE_KEYS: TYPE_KEYS,
    buildRepos: buildRepos, channelRows: channelRows, typeKeysOf: typeKeysOf, countsByType: countsByType,
    filterRepos: filterRepos, sortRepos: sortRepos, channelTable: channelTable, typeButtons: typeButtons, wallHtml: wallHtml,
    init: init
  };

  root.MITNC_NOCLUDE = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
