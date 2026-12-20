# MITNC 名单

一个静态网站，展示哪些 GitHub 仓库用了 MIT + NO CLAUDE 许可证（MITNC-1.0）。打开 `index.html` 就能看，不需要安装任何东西。

仓库：https://github.com/Piracola/no-claude

## 目录

- `index.html`：页面
- `css/style.css`：样式
- `js/i18n.js`：中英文文案
- `js/app.js`：页面逻辑（实时数字、名单筛选、测试台、声明生成器）
- `js/data.js`：仓库快照，GitHub API 答不上来时用
- `js/memes.js`：梗图清单
- `assets/`：字体和图片
- `data/`：生成 `js/data.js` 用的原始数据
- `robots.txt`：把 Anthropic 的爬虫挡在门外

## 语言

页面按浏览器的语言自动选中文或英文。顶栏右边的 EN / 中文 按钮可以手动切换，选择会记住。

## 部署

整个文件夹丢到任意静态托管（GitHub Pages、Cloudflare Pages、Vercel）即可。

## 几点说明

- 顶部的数字每次打开都会问 GitHub 搜索 API。API 限流时显示快照里的数。
- 快照的收录条件是“README 里出现 MITNC-1.0”，不等于仓库真的换了许可证。“LICENSE 已核实”那一栏是抽查了星标前 500 名的 LICENSE 文件。
- 梗图版权归各自作者，本站只做展示，每张都附了出处。
- `LICENSE` 的版权行写的是 `Piracola`，要改就改这一行。
