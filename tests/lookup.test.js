'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

globalThis.window = globalThis;
require(path.join(__dirname, '..', 'js', 'i18n.js'));
const E = require(path.join(__dirname, '..', 'js', 'evidence.js'));
const S = require(path.join(__dirname, '..', 'js', 'share.js'));
const L = require(path.join(__dirname, '..', 'js', 'lookup.js'));
const I = window.MITNC_I18N;
const SITE = 'https://piracola.github.io/no-claude/';
const FIXTURE = path.join(__dirname, 'fixtures', 'apache-nc-67a3315', 'LICENSE');
/* 固定样本：PRD 第 12 节列出的示例仓库里的许可证，只用于测试 */
const APACHE_NC = fs.readFileSync(FIXTURE, 'utf8').replace(/\r/g, '');
const PLAIN_MIT = ['MIT License', '', 'Copyright (c) 2026 Sample', '', 'Permission is hereby granted, free of charge, to any person obtaining a copy', 'of this software and associated documentation files (the "Software"), to deal', 'in the Software without restriction, including without limitation the rights', 'to use, copy, modify, merge, publish, distribute, sublicense, and/or sell', 'copies of the Software, and to permit persons to whom the Software is', 'furnished to do so, subject to the following conditions:', '', 'The above copyright notice and this permission notice shall be included in all', 'copies or substantial portions of the Software.', '', 'THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.'].join('\n');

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

/* ---------- 固定的 GitHub 应答 ---------- */
const NAME = 'Sample-Org/sample-repo';
const COMMIT = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
const SHA = { LICENSE: 'b1'.repeat(20), 'LICENSE.md': 'b2'.repeat(20), 'licence.txt': 'b3'.repeat(20), 'README.md': 'b4'.repeat(20), 'package.json': 'b5'.repeat(20), 'Cargo.toml': 'b6'.repeat(20), 'pyproject.toml': 'b7'.repeat(20) };
const README = [
  '# sample',
  '',
  'This project uses MITNC-1.0.',
  '',
  '[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)',
  '[![I support research freedom](https://img.shields.io/badge/research%20freedom-I%20support-red.svg)](https://piracola.github.io/no-claude/)'
].join('\n');
const README_PLAIN = '# sample\n\nNothing about licenses here.\n';
const PKG_NPM_BARE = JSON.stringify({ name: 'sample', version: '1.0.0', license: 'MITNC-1.0' }, null, 2);
const PKG_NPM_OK = JSON.stringify({ name: 'sample', version: '1.0.0', license: 'SEE LICENSE IN LICENSE' }, null, 2);
const PKG_CARGO = '[package]\nname = "sample"\nversion = "0.1.0"\nlicense = "MIT"\n';
const PKG_PY = '[project]\nname = "sample"\nlicense = "MITNC-1.0"\n';

function jsonRes(status, data, headers, extra) {
  const h = headers || {};
  return {
    ok: status >= 200 && status < 300,
    status: status,
    url: (extra && extra.url) || '',
    redirected: !!(extra && extra.redirected),
    headers: { get: (n) => (h[String(n).toLowerCase()] === undefined ? null : h[String(n).toLowerCase()]) },
    json: () => Promise.resolve(data)
  };
}
function blobRes(text) { return jsonRes(200, { encoding: 'base64', content: Buffer.from(text, 'utf8').toString('base64') }); }
function file(name, size) { return { name: name, type: 'file', size: size == null ? 2048 : size, sha: SHA[name] || ('c'.repeat(40)) }; }
function dir(name) { return { name: name, type: 'dir', size: 0, sha: 'd'.repeat(40) }; }

/* 按地址前缀应答；长前缀优先，避免仓库地址盖住子路径 */
function router(routes) {
  const keys = Object.keys(routes).sort((a, b) => b.length - a.length);
  const calls = [];
  const fn = function (url, init) {
    calls.push({ url: url, init: init || {} });
    for (const k of keys) {
      if (url.indexOf(k) >= 0) {
        const v = routes[k];
        return Promise.resolve(typeof v === 'function' ? v(url) : v);
      }
    }
    return Promise.resolve(jsonRes(404, { message: 'Not Found' }));
  };
  fn.calls = calls;
  return fn;
}

function repoRes(full, extra) {
  return jsonRes(200, Object.assign({
    full_name: full || NAME,
    default_branch: 'main',
    html_url: 'https://github.com/' + (full || NAME),
    pushed_at: '2026-12-20T09:22:00Z',
    private: false,
    archived: false,
    fork: false
  }, extra || {}));
}

const API = 'https://api.github.com';
function baseRoutes(opts) {
  const o = opts || {};
  const full = o.full || NAME;
  const root = o.root || [file('LICENSE'), file('README.md'), file('package.json'), dir('src')];
  const blobs = o.blobs || {
    LICENSE: blobRes(APACHE_NC),
    'README.md': blobRes(README),
    'package.json': blobRes(PKG_NPM_BARE)
  };
  const r = {};
  r[API + '/repos/' + full + '/git/blobs/'] = function (url) {
    const sha = url.split('/git/blobs/')[1];
    const hit = Object.keys(SHA).filter((k) => SHA[k] === sha)[0];
    return hit && blobs[hit] ? blobs[hit] : jsonRes(404, { message: 'Not Found' });
  };
  r[API + '/repos/' + full + '/commits/'] = jsonRes(200, { sha: COMMIT });
  r[API + '/repos/' + full + '/contents/'] = jsonRes(200, root);
  r[API + '/repos/' + full] = o.repoRes || repoRes(full);
  return r;
}

const NOW = Date.UTC(2026, 11, 21, 4, 30, 0);
function deps(extra) {
  return Object.assign({ now: () => NOW, timeoutMs: 5000, getRepos: () => [] }, extra || {});
}

/* 名单里的固定样本：一条与已登记模板一致的记录，一条只有旧抽查的记录 */
const REC = E.normalizeRecord({
  id: 42, n: NAME, commit: COMMIT, checkedAt: '2026-12-20T09:22:00Z',
  methodVersion: 'b3-1', status: 'template', type: 'MITNC', file: 'LICENSE', files: ['LICENSE'],
  keyword: true, clause: true, templateId: 'MITNC-1.0', missing: [], flags: [], needsReview: false,
  diff: null, snippet: 'No license, permission, or right of any kind is granted to any Excluded Party.',
  reason: null, transient: false
});
const TEMPLATE_REPO = { id: 42, n: NAME, u: 'https://github.com/' + NAME, d: 'a sample', s: 12, p: '2026-12-20T00:00:00Z', v: 1, ev: REC };
const LEGACY_REPO = { id: 7, n: 'other/legacy-repo', u: 'https://github.com/other/legacy-repo', d: null, s: 3, p: '2026-12-19T00:00:00Z', v: 1, ev: null, legacyFile: 'LICENSE' };

test('输入解析：只认 owner/repo 和 https://github.com/owner/repo', () => {
  const ok = ['owner/repo', '  owner/repo  ', 'owner/repo/', 'owner/repo.git', 'owner/repo.GIT',
    'https://github.com/owner/repo', 'https://github.com/owner/repo/', 'https://github.com/owner/repo.git',
    'https://GitHub.com/Owner/Repo', 'my-org_1/repo.name-2'];
  ok.forEach((x) => {
    const p = L.parseInput(x);
    assert.equal(p.ok, true, x);
  });
  assert.equal(L.parseInput('https://github.com/owner/repo').name, 'owner/repo');
  assert.equal(L.parseInput('owner/repo.git').name, 'owner/repo');
  assert.equal(L.parseInput('Owner/Repo').key, 'owner/repo');
});

test('输入解析：其他域名、多余路径、凭据和无效输入一律拒绝', () => {
  const cases = [
    ['', 'empty'], ['   ', 'empty'], ['owner', 'format'], ['owner/repo/extra', 'path'],
    ['https://github.com/owner/repo/tree/main', 'path'], ['https://github.com/owner/repo?x=1', 'path'],
    ['https://github.com/owner/repo#readme', 'path'], ['https://gitlab.com/owner/repo', 'host'],
    ['https://www.github.com/owner/repo', 'host'], ['https://github.com.evil.example/owner/repo', 'host'],
    ['http://github.com/owner/repo', 'host'], ['//github.com/owner/repo', 'host'], ['javascript:alert(1)', 'host'],
    ['https://user:pass@github.com/owner/repo', 'credentials'], ['https://token@github.com/owner/repo', 'credentials'],
    ['user@host/owner/repo', 'credentials'], ['https://github.com:8443/owner/repo', 'host'],
    ['owner/repo\u0000x', 'format'], ['owner/re po', 'format'], ['owner/', 'format'], ['/repo', 'format'],
    ['../repo', 'format'], ['owner/..', 'format'], ['owner/repo%2Fextra', 'format'], ['own er/repo', 'format'],
    ['a'.repeat(101) + '/repo', 'tooLong'], ['owner/' + 'b'.repeat(101), 'tooLong'], ['x'.repeat(400), 'tooLong']
  ];
  cases.forEach(([input, reason]) => {
    const p = L.parseInput(input);
    assert.equal(p.ok, false, JSON.stringify(input));
    assert.equal(p.reason, reason, JSON.stringify(input));
    assert.equal(p.name, '', JSON.stringify(input));
  });
  L.REASONS.forEach((r) => {
    assert.equal(typeof I.zh.lookup.errors[r], 'string', r);
    assert.equal(typeof I.en.lookup.errors[r], 'string', r);
  });
});

test('输入不对时不发任何请求', async () => {
  let called = 0;
  const fetchImpl = () => { called++; return Promise.reject(new Error('不该发请求')); };
  const res = await L.check('https://gitlab.com/a/b', deps({ fetch: fetchImpl }));
  assert.equal(res.state, 'invalid');
  assert.equal(res.reason, 'host');
  assert.equal(called, 0);
  /* 解析、查名单、出卡片、渲染结果都不碰网络 */
  L.parseInput('owner/repo');
  L.query([TEMPLATE_REPO], 'Sample-Org/sample-repo');
  L.cardModel(L.query([TEMPLATE_REPO], NAME), I.zh, { lang: 'zh', site: SITE });
  L.resultHtml(L.query([TEMPLATE_REPO], NAME), I.zh);
  assert.equal(called, 0);
});

test('公开仓库：完整结果，五项检查都给出，许可证用名单同一套规则', async () => {
  const fetchImpl = router(baseRoutes());
  const res = await L.check(NAME, deps({ fetch: fetchImpl }));
  assert.equal(res.state, 'full');
  assert.deepEqual(res.notes, []);
  assert.equal(res.failed, null);
  assert.equal(res.gh.full_name, NAME);
  assert.equal(res.gh.default_branch, 'main');
  assert.equal(res.gh.commit, COMMIT);
  assert.equal(res.gh.pushed_at, '2026-12-20T09:22:00Z');
  assert.equal(res.gh.redirectedFrom, '');
  /* 许可证：和核验脚本同一套分类器 */
  assert.equal(res.license.status, 'clause');
  assert.equal(res.license.type, 'variant');
  assert.equal(res.license.record.file, 'LICENSE');
  assert.equal(res.license.record.commit, COMMIT);
  assert.equal(res.license.record.checkedAt, '2026-12-21T04:30:00Z');
  assert.equal(res.license.record.methodVersion, E.METHOD_VERSION);
  /* README：提及、授权徽章、声援徽章分开标 */
  assert.equal(res.readme.present, true);
  assert.equal(res.readme.name, 'README.md');
  assert.equal(res.readme.mention, true);
  assert.equal(res.readme.licenseBadge, true);
  assert.equal(res.readme.voiceBadge, true);
  /* 包元数据：裸的 MITNC-1.0 不是合法 SPDX */
  assert.equal(res.packages.length, 1);
  assert.equal(res.packages[0].file, 'package.json');
  assert.equal(res.packages[0].value, 'MITNC-1.0');
  assert.ok(res.packages[0].issues.includes('bare'));
  assert.equal(res.packages[0].sampleKey, 'npm');
  /* 请求：只发往 api.github.com，不带令牌，串行 */
  assert.ok(fetchImpl.calls.length >= 4);
  fetchImpl.calls.forEach((c) => {
    assert.ok(c.url.startsWith('https://api.github.com/'), c.url);
    assert.equal(c.init.headers.Authorization, undefined);
    assert.equal(c.init.headers.Accept, 'application/vnd.github+json');
  });
  assert.equal(res.calls, fetchImpl.calls.length);
  assert.equal(res.checkedAt, '2026-12-21T04:30:00Z');
  /* 没读到配额头就不写数字 */
  assert.equal(res.remaining, null);
});

test('未收录仓库：名单这一项说明覆盖范围并给手动纠错入口', async () => {
  const res = await L.check(NAME, deps({ fetch: router(baseRoutes()), getRepos: () => [LEGACY_REPO] }));
  assert.equal(res.state, 'full');
  assert.equal(res.list.state, 'miss');
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.lookup.net.list.miss));
  /* 名单这一项给的手动纠错入口是模板，不带仓库名 */
  const issue = L.missIssueUrl(I.zh);
  assert.ok(html.includes('href="' + issue.replace(/&/g, '&amp;') + '"'), '给手动纠错入口');
  assert.ok(!decodeURIComponent(issue).includes('Sample-Org'), 'Issue 链接不带仓库名');
  /* 许可证依据里的纠错入口由证据模块生成，用的是 GitHub 返回的规范仓库名 */
  assert.ok(html.includes('ev-fix-link'));
  assert.ok(html.includes('data-lookup-act="copy-name"'));
});

test('已收录仓库：名单这一项给定位入口', async () => {
  const res = await L.check(NAME, deps({ fetch: router(baseRoutes()), getRepos: () => [TEMPLATE_REPO] }));
  assert.equal(res.list.state, 'hit');
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes('data-lookup-act="locate"'));
  assert.ok(html.includes(E.statusText(I.zh, 'template')));
});

test('变体文件名：licence.txt 也认', async () => {
  const routes = baseRoutes({
    root: [file('licence.txt'), file('README.md')],
    blobs: { 'licence.txt': blobRes(APACHE_NC), 'README.md': blobRes(README_PLAIN) }
  });
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  assert.equal(res.state, 'full');
  assert.equal(res.license.record.file, 'licence.txt');
  assert.equal(res.license.status, 'clause');
  assert.equal(res.readme.mention, false);
  assert.equal(res.readme.licenseBadge, false);
  assert.equal(res.readme.voiceBadge, false);
});

test('多许可证：两份内容不同的许可证文件要标出冲突并转人工复核', async () => {
  const routes = baseRoutes({
    root: [file('LICENSE'), file('LICENSE.md'), file('README.md')],
    blobs: { LICENSE: blobRes(APACHE_NC), 'LICENSE.md': blobRes(PLAIN_MIT), 'README.md': blobRes(README_PLAIN) }
  });
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  assert.equal(res.state, 'full');
  assert.equal(res.license.record.file, 'LICENSE');
  assert.ok(res.license.record.flags.includes('multi-license'));
  assert.equal(res.license.record.needsReview, true);
  assert.equal(res.license.type, 'unknown');
  assert.deepEqual(res.license.record.files.sort(), ['LICENSE', 'LICENSE.md']);
  /* 名单同一套文案能说出待复核原因 */
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.list.ev.flags['multi-license']));
  assert.ok(html.includes(I.zh.list.ev.reviewNote));
});

test('无 README、无包文件：两项各自如实说明，不判失败', async () => {
  const routes = baseRoutes({ root: [file('LICENSE')], blobs: { LICENSE: blobRes(APACHE_NC) } });
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  assert.equal(res.state, 'full');
  assert.equal(res.readme.present, false);
  assert.deepEqual(res.packages, []);
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.lookup.net.readme.none));
  assert.ok(html.includes(I.zh.lookup.net.readme.optional));
  assert.ok(html.includes(I.zh.lookup.net.pkg.none));
});

test('三种包文件：各自的不一致和示例', async () => {
  const routes = baseRoutes({
    root: [file('LICENSE'), file('README.md'), file('package.json'), file('Cargo.toml'), file('pyproject.toml')],
    blobs: {
      LICENSE: blobRes(APACHE_NC),
      'README.md': blobRes(README_PLAIN),
      'package.json': blobRes(PKG_NPM_OK),
      'Cargo.toml': blobRes(PKG_CARGO),
      'pyproject.toml': blobRes(PKG_PY)
    }
  });
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  const byFile = {};
  res.packages.forEach((p) => { byFile[p.file] = p; });
  assert.deepEqual(Object.keys(byFile).sort(), ['Cargo.toml', 'package.json', 'pyproject.toml']);
  assert.deepEqual(byFile['package.json'].issues, []);
  assert.ok(byFile['Cargo.toml'].issues.includes('cargo-license-key'));
  assert.ok(byFile['Cargo.toml'].issues.includes('mismatch'), '许可证文件有排除条款，元数据却写 MIT');
  assert.ok(byFile['pyproject.toml'].issues.includes('bare'));
  assert.ok(byFile['pyproject.toml'].issues.includes('no-license-files'));
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.lookup.net.pkg.issues['cargo-license-key']));
  assert.ok(html.includes('删掉 license 键'), '给出 Cargo.toml 的示例');
  assert.ok(html.includes('LicenseRef-MITNC-1.0'), '给出 pyproject.toml 的示例');
});

test('包元数据声称 MITNC，许可证文件里却没有排除条款', async () => {
  const routes = baseRoutes({
    root: [file('LICENSE'), file('package.json')],
    blobs: { LICENSE: blobRes(PLAIN_MIT), 'package.json': blobRes(PKG_NPM_BARE) }
  });
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  assert.equal(res.license.status, 'readme');
  assert.ok(res.packages[0].issues.includes('claims-without-clause'));
});

test('同名重定向：改过名的仓库给出新名字，后续请求跟着新名字走', async () => {
  const NEW = 'New-Org/sample-repo';
  const routes = {};
  const oldBase = API + '/repos/' + NAME;
  const newBase = API + '/repos/' + NEW;
  routes[newBase + '/git/blobs/'] = blobRes(APACHE_NC);
  routes[newBase + '/commits/'] = jsonRes(200, { sha: COMMIT });
  routes[newBase + '/contents/'] = jsonRes(200, [file('LICENSE')]);
  routes[oldBase] = jsonRes(200, { full_name: NEW, default_branch: 'main', html_url: 'https://github.com/' + NEW, pushed_at: '2026-12-20T09:22:00Z', private: false }, {}, { redirected: true, url: newBase });
  const fetchImpl = router(routes);
  const res = await L.check(NAME, deps({ fetch: fetchImpl }));
  assert.equal(res.state, 'full');
  assert.equal(res.gh.full_name, NEW);
  assert.equal(res.gh.redirectedFrom, NAME);
  assert.ok(fetchImpl.calls.some((c) => c.url.indexOf(newBase + '/contents/') >= 0), '后续请求用新名字');
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.lookup.net.repo.redirected.replace('{name}', NEW)));
});

test('404：项目不存在或当前不可访问', async () => {
  const res = await L.check(NAME, deps({ fetch: router({}) }));
  assert.equal(res.state, 'unavailable');
  assert.equal(res.failed.reason, 'http-404');
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.lookup.net.fail['http-404']));
  assert.ok(html.includes(I.zh.lookup.net.states.unavailable));
  assert.ok(html.includes('data-lookup-act="recheck"'));
});

test('403：给可理解的结果；配额用完时按限流处理', async () => {
  const refused = await L.check(NAME, deps({ fetch: router({ [API + '/repos/' + NAME]: jsonRes(403, { message: 'Repository access blocked' }) }) }));
  assert.equal(refused.state, 'unavailable');
  assert.equal(refused.failed.reason, 'http-403');
  assert.ok(L.resultHtml(refused, I.zh).includes(I.zh.lookup.net.fail['http-403']));

  const limited = await L.check(NAME, deps({ fetch: router({ [API + '/repos/' + NAME]: jsonRes(403, { message: 'API rate limit exceeded' }, { 'x-ratelimit-remaining': '0' }) }) }));
  assert.equal(limited.failed.reason, 'rate-limited');
  assert.equal(limited.remaining, 0);
});

test('429：读响应头给出建议重试时间', async () => {
  const reset = Math.floor((NOW + 15 * 60 * 1000) / 1000);
  const res = await L.check(NAME, deps({
    fetch: router({ [API + '/repos/' + NAME]: jsonRes(429, { message: 'You have exceeded a secondary rate limit' }, { 'x-ratelimit-reset': String(reset), 'retry-after': '900' }) })
  }));
  assert.equal(res.state, 'unavailable');
  assert.equal(res.failed.reason, 'rate-limited');
  const html = L.resultHtml(res, I.zh, NOW);
  const at = new Date(reset * 1000);
  const label = ('0' + at.getHours()).slice(-2) + ':' + ('0' + at.getMinutes()).slice(-2);
  assert.ok(html.includes(label), html);
  assert.ok(html.includes('当地时间'));
  /* 没有这个头就不编时间 */
  const bare = await L.check(NAME, deps({ fetch: router({ [API + '/repos/' + NAME]: jsonRes(429, { message: 'rate limit' }) }) }));
  assert.ok(L.resultHtml(bare, I.zh, NOW).includes(I.zh.lookup.net.fail['rate-limited-no-time']));
});

test('慢请求：超时后如实说明，不重试', async () => {
  let calls = 0;
  const fetchImpl = function (url, init) {
    calls++;
    return new Promise(function (resolve, reject) {
      if (init && init.signal) init.signal.addEventListener('abort', function () { reject(new Error('aborted')); });
    });
  };
  const res = await L.check(NAME, deps({ fetch: fetchImpl, timeoutMs: 40 }));
  assert.equal(res.state, 'unavailable');
  assert.equal(res.failed.reason, 'timeout');
  assert.equal(calls, 1, '只发了一次，没有自动重试');
  assert.ok(L.resultHtml(res, I.zh).includes(I.zh.lookup.net.fail.timeout));
});

test('离线：连不上 GitHub 时展示带日期的本地记录', async () => {
  const offline = function () { return Promise.reject(new Error('offline')); };

  /* 没有任何本地记录：暂不可查 */
  const none = await L.check(NAME, deps({ fetch: offline }));
  assert.equal(none.state, 'unavailable');
  assert.equal(none.failed.reason, 'network');

  /* 只有名单里的记录：部分结果，注明只有名单记录 */
  const local = await L.check(NAME, deps({ fetch: offline, getRepos: () => [TEMPLATE_REPO] }));
  assert.equal(local.state, 'partial');
  assert.equal(local.notes[0].key, 'local');
  const localHtml = L.resultHtml(local, I.zh);
  assert.ok(localHtml.includes(I.zh.lookup.net.states.partial));
  assert.ok(localHtml.includes('只有本站名单里的记录'));
  assert.ok(localHtml.includes('data-lookup-act="locate"'));

  /* 本次页面内查过：给上次的结果和它的日期 */
  const cache = {};
  const ok = await L.check(NAME, deps({ fetch: router(baseRoutes()), cache: cache }));
  assert.equal(ok.state, 'full');
  cache[NAME.toLowerCase()] = ok;
  const cached = await L.check(NAME, deps({ fetch: offline, cache: cache }));
  assert.equal(cached.state, 'partial');
  assert.equal(cached.cached, true);
  assert.equal(cached.cachedAt, ok.checkedAt);
  assert.equal(cached.notes[0].key, 'cached');
  const cachedHtml = L.resultHtml(cached, I.zh);
  assert.ok(cachedHtml.includes('2026-12-21 04:30 UTC'));
  assert.ok(cachedHtml.includes('data-lookup-act="recheck"'));
});

test('读不到其中一步：给部分结果，写明哪一步没读到', async () => {
  const routes = baseRoutes();
  delete routes[API + '/repos/' + NAME + '/contents/'];
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  assert.equal(res.state, 'partial');
  assert.equal(res.notes[0].key, 'listing');
  assert.equal(res.license, null);
  assert.equal(res.readme, null);
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.lookup.net.states.partial));
  assert.ok(html.includes('没读到根目录文件列表'));

  const noCommit = baseRoutes();
  delete noCommit[API + '/repos/' + NAME + '/commits/'];
  const res2 = await L.check(NAME, deps({ fetch: router(noCommit) }));
  assert.equal(res2.state, 'partial');
  assert.equal(res2.notes[0].key, 'commit');
  assert.equal(res2.gh.commit, '');
});

test('超大或读不懂的文件：不读内容，只记原因', async () => {
  const routes = baseRoutes({
    root: [file('LICENSE', 300000), file('README.md')],
    blobs: { 'README.md': blobRes(README_PLAIN) }
  });
  const res = await L.check(NAME, deps({ fetch: router(routes) }));
  assert.equal(res.state, 'full');
  assert.equal(res.license.record.status, 'failed');
  assert.equal(res.license.record.reason, 'too-large');
  const html = L.resultHtml(res, I.zh);
  assert.ok(html.includes(I.zh.list.ev.reasons['too-large']));
});

test('纪念卡：匹配明确模板才发，含仓库、类型、核验时间和文件依据', async () => {
  const templates = [{ id: 'SAMPLE-1.0', type: 'ApacheNC', title: 'apache + no claude license (apachenc-1.0)', copyrightLine: /Copyright \(c\) 2026 The Shop/, clauses: [], text: APACHE_NC }];
  const routes = baseRoutes();
  const res = await L.check(NAME, deps({ fetch: router(routes), templates: templates }));
  assert.equal(res.license.status, 'template');
  assert.equal(res.license.type, 'ApacheNC');
  assert.equal(L.cardReady(res), true);
  ['zh', 'en'].forEach((lang) => {
    const T = I[lang];
    const model = L.cardModel(res, T, { lang: lang, site: SITE });
    const text = L.cardText(res, T, { site: SITE });
    const flat = model.blocks.map((b) => b.text).join(' | ');
    [NAME, 'ApacheNC', '2026-12-21 04:30 UTC', 'LICENSE', COMMIT.slice(0, 7)].forEach((x) => {
      assert.ok(flat.includes(x), lang + ' 缺 ' + x);
      assert.ok(text.includes(x), lang + ' 文案缺 ' + x);
    });
   assert.equal(model.foot, T.lookup.card.foot);
    /* 不宣称法律效力、实际禁止抓取或平台官方认证 */
    const words = lang === 'zh' ? ['法律结论', '平台认证', '禁止抓取'] : ['legal conclusion', 'platform certification', 'scraping is actually blocked'];
    words.forEach((w) => assert.ok(model.foot.indexOf(w) >= 0, lang + ' ' + w));
    [measurer(0.62), measurer(0.74)].forEach((mk) => {
      const lay = S.layoutPoster(model, mk);
      assert.equal(lay.pages.length, 1, lang);
      assert.equal(lay.overflow, false, lang);
      assert.deepEqual(S.checkPage(lay.pages[0]), [], lang);
    });
  });

  /* 其他情况给声援卡，而且不带核实徽章 */
  const plain = await L.check(NAME, deps({ fetch: router(baseRoutes()) }));
  assert.equal(L.cardReady(plain), false);
  const html = L.resultHtml(plain, I.zh);
  assert.ok(html.includes('data-lookup-act="voice"'));
  assert.ok(!html.includes('data-lookup-act="card"'));
  assert.ok(html.includes(I.zh.lookup.net.voiceNote));
  assert.ok(html.includes(I.zh.lookup.net.noWrite));
});

test('查名单的旧入口还在：命中、未收录、名单没加载', () => {
  const repos = [TEMPLATE_REPO, LEGACY_REPO];
  const hit = L.query(repos, 'sample-org/SAMPLE-REPO');
  assert.equal(hit.state, 'hit');
  assert.equal(hit.name, NAME);
  assert.equal(hit.status, 'template');
  assert.equal(L.cardReady(hit), true);
  assert.equal(L.query(repos, 'no-such/repo').state, 'miss');
  assert.equal(L.query(null, 'owner/repo').state, 'unavailable');
  assert.equal(L.query(repos, 'not a repo').reason, 'format');
  assert.equal(L.find(repos, 'OTHER/LEGACY-REPO'), LEGACY_REPO);
  assert.equal(L.find(null, 'owner/repo'), null);
  const html = L.resultHtml(hit, I.zh);
  assert.ok(html.includes(NAME));
  assert.ok(!html.includes('SAMPLE-REPO'));
  assert.ok(html.includes('id="lookupEvTitle"'));
  assert.ok(!html.includes('id="evTitle"'));
  assert.equal(L.resultHtml({ state: 'invalid', reason: 'host', name: '' }, I.zh), '');
  assert.equal(L.messageOf({ state: 'invalid', reason: 'host', name: '' }, I.zh), I.zh.lookup.errors.host);
  assert.equal(L.messageOf({ state: 'full' }, I.zh), '');
});

test('源码：不写地址栏、不进本地存储，只向 api.github.com 发请求，不带令牌', () => {
 const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'lookup.js'), 'utf8');
  /* 注释里会提到这些词，扫描前先把注释去掉 */
  const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  ['localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'location', 'history.', 'new Image(', 'importScripts',
    'Authorization', 'Bearer', 'sendBeacon', 'XMLHttpRequest', 'WebSocket'].forEach((k) => {
    assert.ok(!code.includes(k), k);
  });
  const urls = src.match(/https?:\/\/[^\s'"`)]+/g) || [];
  urls.forEach((u) => assert.ok(u.startsWith('https://api.github.com') || u.startsWith('https://github.com/'), u));
  /* fetch 只在提交后的读取步骤里用 */
  assert.ok(src.includes('fetchImpl(url, opts)'));
  assert.deepEqual(L.STATES, ['idle', 'validating', 'querying', 'full', 'partial', 'unavailable', 'invalid']);
  assert.equal(L.API_BASE, 'https://api.github.com');
  assert.equal(L.TIMEOUT_MS, 10000);
});

test('页面接好了查找模块：入口、样式、脚本和名单数据', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(html.includes('css/participate.css'));
  assert.ok(html.includes('js/lookup.js'));
  assert.ok(html.includes('id="lookup"'));
  assert.ok(html.includes('id="lookupForm"'));
  assert.ok(html.includes('id="lookupInput"'));
  assert.ok(html.includes('id="lookupResult"'));
  assert.ok(html.includes('data-i18n="lookup.jump"'));
  const input = /<input[^>]*id="lookupInput"[^>]*>/.exec(html)[0];
  assert.ok(!/\sname=/.test(input), input);
  assert.ok(!/type="(url|email|search)"/.test(input), input);
  const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
  assert.ok(app.includes('MITNC_LOOKUP.init'));
  assert.ok(app.includes('getRepos'));
});

test('lookup 中英文文案结构一致', () => {
  const shape = (o) => {
    if (Array.isArray(o)) return o.map(shape);
    if (o && typeof o === 'object') return Object.keys(o).sort().map((k) => [k, shape(o[k])]);
    return typeof o;
  };
  assert.deepEqual(shape(I.zh.lookup), shape(I.en.lookup));
  /* 提交前的提示是 PRD 原文 */
  assert.ok(I.zh.lookup.privacy.startsWith('仅检查公开仓库。'));
assert.ok(!I.zh.lookup.privacy.includes('点击后'));
  assert.ok(I.en.lookup.privacy.startsWith('Public repos only.'));
});

/* ---------- 页面上的状态机：用假的 DOM 和假的 fetch ---------- */
function freshLookup() {
  const p = require.resolve(path.join(__dirname, '..', 'js', 'lookup.js'));
  delete require.cache[p];
  return require(p);
}

function fakeDoc() {
  const mk = function () {
    return {
      value: '', textContent: '', innerHTML: '', attrs: {}, handlers: {}, focused: false,
      addEventListener: function (t, fn) { (this.handlers[t] = this.handlers[t] || []).push(fn); },
      setAttribute: function (k, v) { this.attrs[k] = v; },
      getAttribute: function (k) { return this.attrs[k] == null ? null : this.attrs[k]; },
      focus: function () { this.focused = true; },
      contains: function () { return true; },
      querySelectorAll: function () { return []; },
      closest: function () { return null; }
    };
  };
  const els = { lookupForm: mk(), lookupInput: mk(), lookupResult: mk(), lookupState: mk(), lookupClear: mk() };
  return { els: els, getElementById: function (id) { return els[id] || null; } };
}

function submit(doc, value) {
  doc.els.lookupInput.value = value;
  doc.els.lookupForm.handlers.submit[0]({ preventDefault: function () {} });
}

const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

test('状态机：空闲 → 校验输入 → 查询中 → 完整结果，状态条不留在半截', async () => {
  const doc = fakeDoc();
  const M = freshLookup();
  const fetchImpl = router(baseRoutes());
  M.init({ T: I.zh, doc: doc, fetch: fetchImpl, getRepos: function () { return []; }, now: function () { return NOW; } });
  assert.equal(doc.els.lookupResult.getAttribute('data-state'), 'idle');
  assert.equal(doc.els.lookupResult.innerHTML, '');

  /* 输入不对：停在校验这一步，不发请求 */
  submit(doc, 'https://gitlab.com/a/b');
  assert.equal(doc.els.lookupResult.getAttribute('data-state'), 'invalid');
  assert.equal(doc.els.lookupState.textContent, I.zh.lookup.errors.host);
  assert.equal(fetchImpl.calls.length, 0);

  submit(doc, NAME);
  assert.equal(doc.els.lookupResult.getAttribute('data-state'), 'querying');
  assert.equal(doc.els.lookupState.textContent, I.zh.lookup.states.querying);
  await wait(30);
  assert.equal(doc.els.lookupResult.getAttribute('data-state'), 'full');
  assert.equal(doc.els.lookupState.textContent, '');
  assert.ok(doc.els.lookupResult.innerHTML.includes(NAME));
  assert.equal(doc.els.lookupResult.focused, true);

  /* 同一个仓库再查一次：用本次页面内的记录，不再发请求 */
  const before = fetchImpl.calls.length;
  submit(doc, NAME);
  assert.equal(fetchImpl.calls.length, before);
  assert.ok(doc.els.lookupResult.innerHTML.includes(I.zh.lookup.net.notes.reused.replace('{t}', '2026-12-21 04:30 UTC')));
  assert.ok(doc.els.lookupResult.innerHTML.includes('data-lookup-act="recheck"'));

  /* 点「重新查询」才再发一次 */
  doc.els.lookupResult.handlers.click[0]({ target: { closest: function () { return { getAttribute: function () { return 'recheck'; } }; } } });
  await wait(30);
  assert.ok(fetchImpl.calls.length > before);

  /* 清空：回到空闲 */
  doc.els.lookupClear.handlers.click[0]({});
  assert.equal(doc.els.lookupResult.getAttribute('data-state'), 'idle');
  assert.equal(doc.els.lookupResult.innerHTML, '');
  assert.equal(doc.els.lookupInput.value, '');
});

test('发起新查询后，旧结果不能覆盖新结果', async () => {
  const doc = fakeDoc();
  const M = freshLookup();
  const signals = [];
  let releaseSlow = null;
  const fetchImpl = function (url, init) {
    if (init && init.signal) signals.push(init.signal);
    if (url.indexOf('slow-org/slow-repo') >= 0) {
      return new Promise(function (resolve) { releaseSlow = function () { resolve(jsonRes(404, { message: 'Not Found' })); }; });
    }
    return Promise.resolve(jsonRes(404, { message: 'Not Found' }));
  };
  M.init({ T: I.zh, doc: doc, fetch: fetchImpl, getRepos: function () { return []; }, now: function () { return NOW; } });

  submit(doc, 'slow-org/slow-repo');
  submit(doc, 'fast-org/fast-repo');
  await wait(20);
  assert.ok(signals[0].aborted, '新查询会取消上一次请求');
  assert.ok(doc.els.lookupResult.innerHTML.includes('fast-org/fast-repo'));
  assert.ok(!doc.els.lookupResult.innerHTML.includes('slow-org/slow-repo'));

  /* 旧查询这时才回来：不能盖掉新结果 */
  if (releaseSlow) releaseSlow();
  await wait(30);
  assert.ok(doc.els.lookupResult.innerHTML.includes('fast-org/fast-repo'));
  assert.ok(!doc.els.lookupResult.innerHTML.includes('slow-org/slow-repo'));
});
