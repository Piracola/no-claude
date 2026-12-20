# MITNC 名单

一个静态网站，展示哪些 GitHub 仓库用了 MIT + NO CLAUDE 许可证（MITNC-1.0）。打开 `index.html` 就能看，不需要安装任何东西。

仓库：https://github.com/Piracola/no-claude

## 目录

- `index.html`：页面
- `css/style.css`：样式
- `css/review.css`：审批台、换工牌演示台和全站安全模式的样式
- `js/i18n.js`：中英文文案
- `js/app.js`：页面逻辑（实时数字、名单筛选、测试台、声明生成器）
- `js/review.js`：反向审批台（首屏申请、两种结果、重审、下一份）
- `js/pass.js`：换工牌演示和可退出的全站安全模式
- `js/data.js`：仓库快照，GitHub API 答不上来时用
- `js/memes.js`：梗图清单
- `tests/`：纯逻辑回归测试，用 `node --test` 运行
- `assets/`：字体和图片
- `data/`：生成 `js/data.js` 用的原始数据
- `robots.txt`：把 Anthropic 的爬虫挡在门外

## 语言

页面按浏览器的语言自动选中文或英文。顶栏右边的 EN / 中文 按钮可以手动切换，选择会记住。

## 部署

整个文件夹丢到任意静态托管（GitHub Pages、Cloudflare Pages、Vercel）即可。

## 新首屏和换工牌

- 首屏左侧是立场文案，右侧是审批台：五份固定编号的虚构申请，可以拒绝、批准、重审、切换，末尾循环。
- 当前申请和结果会写进地址栏（`case`、`decision`、`v`），换语言或打开带参数的地址能看到同一份申请和结果；回放不算新点击。
- 起因区的「同一个问题，换张工牌」演示台：「全站安全模式」开启后，除演示台外的页面内容会被遮挡，按 Esc、点「退出演示」或刷新即可退出，不保存。
- 结果里的「保存图片」「复制文案」「复制链接」留给后续批次。

## 几点说明

- 顶部的数字每次打开都会问 GitHub 搜索 API。API 限流时显示快照里的数。
- 快照的收录条件是“README 里出现 MITNC-1.0”，不等于仓库真的换了许可证。“LICENSE 已核实”那一栏是抽查了星标前 500 名的 LICENSE 文件。
- 梗图版权归各自作者，本站只做展示，每张都附了出处。
- `LICENSE` 的版权行写的是 `Piracola`，要改就改这一行。
