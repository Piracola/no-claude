// 向 GitHub 查 MITNC-1.0 的仓库总数，写进 js/data.js 的 total 字段
import fs from 'node:fs';

const file = 'js/data.js';
const headers = { Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;

const res = await fetch('https://api.github.com/search/repositories?q=' + encodeURIComponent('MITNC-1.0 in:readme') + '&per_page=1', { headers });
if (!res.ok) throw new Error('GitHub 返回 ' + res.status);
const total = (await res.json()).total_count;
if (!Number.isInteger(total)) throw new Error('没拿到总数');

const src = fs.readFileSync(file, 'utf8');
const m = /"total":(\d+)(?:,"totalAt":"[^"]*")*/.exec(src);
if (!m) throw new Error(file + ' 里找不到 total 字段');

if (Number(m[1]) === total) {
  console.log('总数没变：' + total);
} else {
  const at = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const next = src.replace(m[0], '"total":' + total + ',"totalAt":"' + at + '"');
  fs.writeFileSync(file + '.tmp', next);
  fs.renameSync(file + '.tmp', file);
  console.log('总数更新为 ' + total);
}
