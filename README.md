# MITNC 名单

一个静态网站，展示哪些 GitHub 仓库的 README 提到了 MIT + NO CLAUDE 许可证（MITNC-1.0）。打开 `index.html` 就能看，不需要安装任何东西。

仓库：https://github.com/Piracola/no-claude

## 目录

- `index.html`：页面
- `css/style.css`：样式
- `css/review.css`：审批台、换工牌演示台和全站安全模式的样式
- `css/ladder.css`：梯子（谁造了这架梯子）的样式
- `js/i18n.js`：中英文文案
- `js/app.js`：页面逻辑（实时数字、名单筛选、测试台、声明生成器）
- `js/review.js`：反向审批台（首屏申请、两种结果、重审、下一份）
- `js/pass.js`：换工牌演示和可退出的全站安全模式
- `js/ladder.js`：梯子（八个节点的资料、搭梯子、栏杆和回答）
- `js/data.js`：仓库快照（含抽查口径 `evidence`），GitHub API 答不上来时用
- `js/memes.js`：梗图清单
- `assets/`：字体和图片
- `data/history.js`：README 搜索总数的历史时间序列（普通脚本，`<script>` 就能读，file:// 下也能用）
- `data/`：生成 `js/data.js` 用的原始数据
- `tests/`：回归测试，`node --test "tests/*.test.mjs"`
- `.github/scripts/update-total.mjs`：每小时更新总数和历史序列
- `robots.txt`：把 Anthropic 的爬虫挡在门外

## 语言

页面按浏览器的语言自动选中文或英文。顶栏右边的 EN / 中文 按钮可以手动切换，选择会记住。

## 部署

整个文件夹丢到任意静态托管（GitHub Pages、Cloudflare Pages、Vercel）即可。

## 数据口径

- 顶部的数字是 GitHub 搜索 `MITNC-1.0 in:readme` 的命中总数，每次打开页面查一次，10 秒没答上来就放弃；接口限流、返回不完整或命中数为 0 时显示快照里的数。
- `js/data.js`、`js/memes.js`、`data/history.js` 任一个 10 秒内没加载完，页面也会继续渲染，缺哪个就显示对应的缺失说明，不会卡在占位符上。
- README 命中不等于换了许可证。名单里的徽章只有三种：`发现排除关键词，待分型`（抽查到根目录 LICENSE 里有 NO CLAUDE 字样，可能是别的许可证或变体）、`检查未确认`、`未检查`。
- 抽查口径写在 `js/data.js` 的 `evidence` 里，只来自快照，实时合并进来的仓库不参与，所以收到新总数也不会冲掉分母。当前快照（2026-12-20 09:22 UTC）：1367 条明细，抽查 500 个仓库（当次按星标选取，样本有偏，不能外推），459 个发现 NO CLAUDE 字样，涉及 222 个所有者账号，41 个检查未确认，867 个未检查。
- 统计区的“本页显示 N”是快照加上本次打开取回的星标前 100 名去重后的条数。

## 历史序列

`data/history.js` 是 `window.MITNC_HISTORY = { schema, points }`，每个点一行，字段是：

`observedAt`、`query`、`queryVersion`、`readmeTotal`、`snapshotAt`、`sampleSize`、`keywordMatches`、`ownerCount`、`checkedAt`、`methodVersion`。

- 同一 UTC 小时、同一口径只留最后一次成功采样；数值不变也照样记一个新小时。
- 失败（限流、超时、返回不完整、缺字段）不写文件，历史里留缺口，不补零也不插值。
- 0 命中也不写：GitHub 返回 `total_count` 为 0 一律当异常（`empty-total`），不更新快照、不记点，站点不会显示 0。
- 明细字段是关联快照的采样时间和结果，不是本小时重查；没有对应数据就留 `null`。
- 现有的两个点按 Git 历史补录：提交 `78d1104`（totalAt 2026-12-20T14:57:30Z，3524）和 `75d2762`（totalAt 2026-12-20T15:01:27Z，3538）。首版快照里的 1704 没有记录采样时间，没有补录。

## 每小时更新

三个命令都要在仓库根目录跑。

- `node .github/scripts/update-total.mjs`：查一次总数，校验通过才写 `js/data.js` 和 `data/history.js`（先写临时文件、读回来校验、再替换）。
- `node .github/scripts/update-total.mjs --refresh-evidence`：不联网，只按快照重算 `evidence`。
- `node .github/scripts/update-total.mjs --check`：检查快照格式、历史序列、令牌泄漏和残留临时文件；不合格就停在提交之前，不提交也不发布，线上继续用上一份有效数据。
- `.github/workflows/pages.yml` 每小时第 17 分钟跑一次，任务串行；先更新，再跑 `--check`，通过后才提交 `js/data.js` 和 `data/history.js` 并发布。
- 取数那一步失败时退出码是 1，但工作流里它是 `continue-on-error`，后面的检查、提交和发布照常走，用的是上一份有效数据。

## 新首屏和换工牌

- 首屏左侧是立场文案，右侧是审批台：五份固定编号的虚构申请，可以拒绝、批准、重审、切换，末尾循环。
- 当前申请和结果会写进地址栏（`case`、`decision`、`v`），换语言或打开带参数的地址能看到同一份申请和结果；回放不算新点击。
- 起因区的「同一个问题，换张工牌」演示台：「全站安全模式」开启后，除演示台外的页面内容会被遮挡，按 Esc、点「退出演示」或刷新即可退出，不保存。
- 结果里的「保存图片」「复制文案」「复制链接」留给后续批次。

## 谁造了这架梯子

- 起因区之后、名单之前多了一节 `#ladder`。顶栏导航还是五项，梯子不在导航里；起因区末尾有一个局部跳转，梯子开头有「跳过梯子」，结尾有「回到审批台」「查看真实名单」。
- 八阶按一手来源里的首次公开年份排：Linux 内核（1991）、Python（1991）、NumPy（2006）、PyTorch（2017）、Transformer 论文（2017）、Hugging Face 生态（2018）、FlashAttention（2022）、开放权重 BLOOM（2022）。同年不比较先后，上一阶不是下一阶的直接技术依赖。
- 每阶展开贡献者、首次公开、成果、开放方式、论文、源码、模型权重和一手来源。来源是论文、官方文档、发布公告、官方仓库或仓库元数据。
- 点任意一阶、按「再搭一阶」，或把一阶的标题滚进视口顶部那一段，就多搭一阶；搭满八阶后顶端出现红色栏杆和两句戏仿台词。栏杆和工牌跟「同一个问题，换张工牌」是同一份状态。
- 减少动态效果时直接显示完整阶梯；打印时把折叠的内容全部展开；脚本没加载出来时显示一句说明和两个出口。
- 这一节不写 Claude 的实际技术栈：没有一手证据。

## 几点说明

- 顶部的数字每次打开都会问 GitHub 搜索 API。API 限流时显示快照里的数。
- 快照的收录条件是“README 里出现 MITNC-1.0”，不等于仓库真的换了许可证。
- 梗图版权归各自作者，本站只做展示，每张都附了出处。
- `LICENSE` 的版权行写的是 `Piracola`，要改就改这一行。
