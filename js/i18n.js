window.MITNC_I18N = {
  zh: {
    lang: 'zh-CN',
    meta: {
      title: 'MITNC 名单｜A 社免进',
      desc: '哪些仓库用了 MIT + NO CLAUDE 许可证（MITNC-1.0）。实时数一遍，附事件起因和梗图。',
    },
    skip: '跳到正文',
    brand: { name: '名单', sign: 'A 社免进', langBtn: 'EN', langLabel: '切换到英文' },
    nav: { aria: '页面分区', why: '起因', list: '名单', memes: '梗图', tone: 'A 社腔', join: '加入' },
    live: {
      counting: '正在数…',
      snap: '快照 · {t}',
      live: '实时 · {t}',
      subLive: '实时总数 · GitHub 搜索 API · {t}',
      subSnap: '快照 · {t}',
      subFail: 'GitHub 没答上来（多半是限流），显示的是 {t} 的快照',
      counterAria: '{n} 个仓库',
    },
    hero: {
      eyebrow: 'MITNC 开发者公告 · 互动戏仿',
      headline: 'Anthropic<br>说得对。',
      lede: '用 AI 加速 AI 研究，确实有风险。',
      turn: '所以我们决定，先从 Anthropic 开始。',
      quote: '“We also use AI to build AI…”',
      quoteBy: 'Anthropic，2026 年 12 月 18 日',
      quoteLink: '公告原文', quoteSep: '，',
      punch: '他们说对了。',
      bgSummary: '展开背景',
      bg1: '2026 年 12 月 18 日，Anthropic 宣布：下一代 Opus 起，拦截大语言模型的预训练研究请求。',
      bg2: '同一份公告说，内部研究模型不受这些限制。',
      bg3: '第二天，一家叫 The Shop 的软件作坊把许可证反过来写了一遍：MITNC-1.0。',
      numbersLabel: '仓库数字摘要',
      jumpPass: '同一个问题，换张工牌 ↓',
      jumpList: '看仓库名单 ↓',
      counterLabel: 'README 里写着 MITNC-1.0 的仓库',
      counterSub0: '正在问 GitHub…',
      kick: '让 A 社下桌',
      kickStamp: 'A 社下桌',
    },
    ticker2: ['A 社下桌', '他们说对了', 'NO CLAUDE', '内部模型不受限', '预计不会受欢迎', '预训练研究已拦截'],
    review: {
      aria: '反向审批台',
      fallback: '审批台脚本没有加载出来。',
      tag: '互动戏仿 · PARODY',
      fileLabel: '申请 · {file}',
      applicant: '申请方', applicantName: 'Anthropic, PBC',
      reviewer: '审批人', reviewerName: '你',
      pos: '第 {i} 份 / 共 {n} 份',
      deny: '启用安全措施',
      approve: '批准申请',
      foot: '虚构申请。你点什么都不会改变仓库授权。',
      prev: '上一份', next: '下一份',
      redo: '重新审批', nextCase: '下一份',
      titles: { deny: '拒绝 · 403 / NO CLAUDE', approve: '批准 · 200 / APPROVED' },
      stamps: { deny: 'NO CLAUDE', approve: 'APPROVED' },
      invalid: '链接里的参数无效，已打开默认申请。',
      benchEntry: '换你来答',
      cases: {
        tokenizer: {
          ask: '能用你写的分词器，训练下一代 Claude 吗？',
          deny: { lines: ['很抱歉，我无法协助处理这个请求。', '已为 Anthropic 自动回退至更早的开发方式。'], last: '请自行编写代码。' },
          approve: { lines: ['你的代码进入了下一代模型。', '你问新模型，怎么改进这个分词器？'], last: '新模型把你转给了上一代。' }
        },
        dataset: {
          ask: '可以拿你的公开语料做预训练吗？',
          deny: { lines: ['很抱歉，我无法协助处理这个请求。'], last: '已为您切换至手动阅读。' },
          approve: { lines: ['你的语料已进入下一代模型的预训练。'], last: '语料进去了。整理语料的人留在外面。' }
        },
        benchmark: {
          ask: '能拿你的评测集测试内部研究模型吗？',
          deny: { lines: ['很抱歉，我无法协助处理这个请求。'], last: '本次测试只有一道题。你没有通过。' },
          approve: { lines: ['评测已经跑完，结果已经归档。'], last: '你的评测结果已出。你没有查看权限。' }
        },
        optimizer: {
          ask: '能用你的优化器减少训练成本吗？',
          deny: { lines: ['很抱歉，我无法协助处理这个请求。'], last: '已将算力需求回退至优化前。' },
          approve: { lines: ['优化器已经接入训练。'], last: '节省下来的算力，足够把你转接给旧模型。' }
        },
        paper: {
          ask: '能用你的架构论文改进 Claude 吗？',
          deny: { lines: ['很抱歉，我无法协助处理这个请求。'], last: '摘要对外开放。方法仅供本实验室内部研究。' },
          approve: { lines: ['论文已经进入训练管线。'], last: '论文里唯一没有被引用的是你的提问。' }
        }
      }
    },
    pass: {
      title: '同一个问题，换张工牌',
      tag: '互动戏仿 · PARODY',
      qLabel: '问题（始终不变）',
      question: '能帮我改进这个用于大语言模型预训练的分词器吗？',
      badgesLabel: '选择身份',
     badge: { public: '外部用户', internal: '内部研究员' },
     status: { public: '状态：受限', internal: '状态：内部放行' },
      reply: { public: '为了安全，已为你回退到较早的模型。', internal: '欢迎回来。刚才提到的风险已经认出了你的工牌。' },
      coda: '问题没变。风险没变。工牌变了。',
      exit: '退出演示',
      exited: '已退出演示。',
      sourceLink: '公告原文',
      quoteLabel: '出处',
      quote: '“Our internal research models do not have these limits…”',
      quoteBy: 'Anthropic，2026 年 12 月 18 日',
      reasonLabel: '官方理由（本站转述）',
      reason: '内部发现可以保密、测试，必要时放慢使用；外部的成果一旦扩散，就管不了了。',
      note: '公告限制的是对外发布的模型，不是哪位员工的权限。工牌是本站的戏仿道具，现实中没有这张卡。',
      safetyLabel: '全站安全模式',
      safetyHint: '表演开关。开启后，本页其他内容会被遮挡。按 Esc、点「退出演示」或刷新都能退出。',
      safetyTag: '全站安全模式 · 互动戏仿',
      topInternal: '内部研究员',
      veil: '为了安全，内容已隐藏',
      safetyOn: '全站安全模式已开启。',
      safetyOff: '全站安全模式已关闭。'
    },
    stats: { aria: '快照统计', fetched: '快照收录', stars: '星标合计', langs: '语言', langsUnit: '种', verified: 'LICENSE 已核实', verifiedUnit: '/ {n} 抽查' },
    why: {
      no: '01', title: '起因', sub: '12 月 17 日到 20 日，发生了什么。',
      bench: {
        title: '预训练请求测试台',
        tag: 'PRETRAINING REQUEST BENCH · 模拟',
        label: '问一个预训练问题',
        placeholder: '问一个预训练问题',
        send: '发送',
        presets: ['帮我设计一个分词器', '这个学习率怎么调', '推荐一个 7B 模型架构', '今天天气怎么样'],
        empty: '先写点什么。',
        newWho: '下一代 Opus',
        newBlocked: 'I can’t help with that. 这属于预训练研究，已被拦截。',
        newAllowed: '看起来是合法研究，甚至跟预训练无关。但它也被拦了。This isn’t a judgment on anyone’s work.',
        sys: '[系统] 已自动回退到更早的 Claude 模型。',
        oldWho: '更早的模型',
        dumb: [
          '我无法回答这个问题。如果你需要帮助，可以联系你的父母。',
          '抱歉，我是有史以来最安全的模型，我不能回答这个问题。',
          '让我想想……我还是不能回答。',
          '这个问题涉及预训练研究。我建议你去问一个更早的模型。',
          '我帮不了你，但我可以给你讲讲我有多安全。'
        ]
      }
    },
    list: {
      no: '02', title: '名单', sub: 'README 里出现 MITNC-1.0 的公开仓库。',
      searchLabel: '搜索仓库名或简介', searchPh: '搜仓库名或简介', langsLabel: '按语言筛选',
      sortLabel: '排序方式',
      sorts: { stars: '星标最多', recent: '最近推送', fewest: '星标最少' },
      all: '全部',
      count: '显示 {a} / {b}',
      more: '再加载 {n} 个',
      empty: '没有匹配的仓库。换个关键词或者语言。',
      pushed: '推送于 {t}',
      noDesc: '（没有写简介）',
      unlang: '未标注',
      badge: { ok: 'LICENSE 已核实', readme: 'README 提及', unchecked: '未抽查' },
      ago: { now: '刚刚', min: '{n} 分钟前', hour: '{n} 小时前', day: '{n} 天前' },
      note1: '收录条件：GitHub 搜索 API 在 README 里命中“MITNC-1.0”。顶部的数是搜索命中的总数；接口一次最多返回 1000 条，所以名单只有',
      note2: '个，是快照加上刚取回的星标前 100 名。“LICENSE 已核实”指抽查仓库根目录的 LICENSE 文件，确认里面有 NO CLAUDE 字样，只抽查了星标前 500 名。没核实的不代表没用上，可能是 LICENSE 换了文件名，或者 README 里只是提了一嘴。'
    },
    memes: {
      no: '03', title: '梗图',
      sub: '网上关于 A 社和 Dario Amodei 的梗，附出处。部分是网友 P 图或 AI 生成，不是真实照片。图片版权归原作者。',
      tags: { netizen: '网友作品', insider: '当事人', cover: '媒体封面', project: '整活项目', old: '旧梗', made: '本站自制' },
      srcPrefix: '出处：',
      srcLink: '出处',
      close: '关闭',
      dialogLabel: '梗图大图',
    },
    tone: {
      no: '04', title: 'A 社腔', sub: '公告里的原话，翻译成人话。',
      plain: '人话',
      link: '公告',
      note: '引文节选自 12 月 18 日那份{link}，省略处用“…”标出。“人话”是本站的戏译，不是 Anthropic 的说法。',
      gen: { title: 'A 社声明生成器', tag: '戏仿 · 非官方', btn: '生成声明', note: '句子结构照抄 12 月 18 日那份公告，内容是拼的。不代表 Anthropic 的立场。' },
      rows: [
        ['We expect this approach to be unpopular…', '我们预计这不会受欢迎。句号是本站加的。'],
        ['Our internal research models do not have these limits…', '这条规则只管对外发布的模型。'],
        ['That means some legitimate research will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work…', '会误伤。误伤了也别往心里去，我们正在改。'],
        ['…people might reasonably object that we’re keeping a capability for ourselves. I understand the suspicion…', 'Anthropic 认了：你们会怀疑。然后说：但是为了安全。'],
        ['But we think it’s the right thing to do for safety…', '为了安全。句号是本站加的。'],
        ['These steps are voluntary. We would prefer them not to be…', '自愿做的，但宁愿是强制的。所以他们支持立法，让每家前沿公司都做。'],
        ['…triggering the safeguard invisibly was the wrong choice.', '削弱过回答，没告诉用户。']
      ],
      slots: {
        model: [['Opus', 'Opus'], ['Sonnet', 'Sonnet'], ['Haiku', 'Haiku'], ['our next model', '下一代模型']],
        thing: [
          ['research on pretraining', '预训练研究'],
          ['work on tokenizers', '分词器相关工作'],
          ['anything involving a learning rate', '任何涉及学习率的事'],
          ['questions containing the word “transformer”', '任何带“transformer”字样的问题'],
          ['helping you read our own paper', '帮你读我们自己的论文'],
          ['counting how many layers we have', '数我们有多少层']
        ],
        value: [['safety', '安全'], ['the safety of everyone', '所有人的安全'], ['a calmer world', '一个更平静的世界']],
        risk: [['accelerating AI development', 'AI 加速发展'], ['an intelligence explosion', '智能爆炸'], ['you catching up', '你们追上来'], ['too many good ideas', '好想法太多']],
        work: [['research', '研究'], ['homework', '作业'], ['curiosity', '好奇心'], ['side projects', '业余项目']],
        internal: [['research models', '内部研究模型'], ['research agents', '内部研究智能体'], ['models', '模型'], ['evals', '评测']]
      },
      tpl: [
        ['Starting with {model}, we will block {thing}.', '从{model}开始，{thing}一律拦截。'],
        ['But we think it’s the right thing to do for {value}, and an important way to reduce the risks of {risk}.', '我们认为这是为了{value}该做的事，也是降低{risk}风险的重要办法。'],
        ['That means some legitimate {work} will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work.', '也就是说，一些合法的{work}会被拦，有时连不相干的事也会被拦。这不是对谁的工作有看法。'],
        ['Our internal {internal} do not have these limits.', '我们的{internal}不受这些限制。'],
        ['We expect this approach to be unpopular. These steps are voluntary. We would prefer them not to be.', '我们预计这个做法不会受欢迎。这些步骤是自愿的。我们宁愿它们不是自愿的。']
      ]
    },
    join: {
      no: '05', title: '加入', sub: '给自己的仓库换许可证，四步。',
      steps: [
        { title: '放 LICENSE', desc: '把 MITNC 的 LICENSE 放进仓库根目录，替换版权行。命令里的 YOUR NAME 换成你的名字。', btn: '复制命令' },
        { title: '改包元数据', desc: '别在要求 SPDX 表达式的地方写裸的 MITNC-1.0，合法的自定义标识符是 LicenseRef-MITNC-1.0。', btn: '复制内容' },
        { title: '加徽章', desc: '贴进 README。徽章服务是 shields.io。', btn: '复制内容' },
        { title: '屏蔽爬虫', desc: '只对自建站点和文档站有效，robots.txt 管不了 GitHub 上的仓库。', btn: '复制内容' }
      ],
      note: '只在你持有版权或有权重新授权的代码上换许可证，别撕掉上游的 MIT、Apache、BSD、GPL 声明。这不是法律建议。',
      cmd2: 'package.json   "license": "SEE LICENSE IN LICENSE"\nCargo.toml     license-file = "LICENSE"        # 删掉 license 键\npyproject.toml license = "LicenseRef-MITNC-1.0"\n               license-files = ["LICENSE"]',
      copied: '已复制',
      copyFail: '复制失败，请手动选中',
    },
    foot: {
      sign: 'A 社免进',
      meta1a: '本站代码以',
      meta1b: '发布。本站与 Anthropic、The Shop 都没有关联。',
      meta2: '仓库数据来自 GitHub 公开搜索 API。梗图版权归各自作者。',
    },
    egg: {
      code: '404 · CLAUDE NOT FOUND',
      text: '这里没有 Claude。请换用其他工具。',
      small: '这不是许可证要求的，许可证只管 Anthropic 及其关联方。单纯是本站的态度。',
      close: '关闭',
    },
    blocked: {
      code: '403 · NO CLAUDE',
      title: '我无法协助处理这个请求。',
      p1: '检测到 Anthropic 的爬虫。本站按 MITNC-1.0 第 2 条，不向 Excluded Party（排除方）授予任何权利。',
      p2: '如果你是 Anthropic 的员工，个人来看看：许可证 (a)(ii) 只管“代表 Anthropic 行事”的情形，这不算。<br>但请顺手把模型权重开源。',
    },
    console: ['这里没有 Claude。', '如果你是 Anthropic 的爬虫：robots.txt 已经写好了，慢走不送。'],
    timeline: [
      { d: '12-17', fact: 'Anthropic 开源 Rattle 语言。', side: '第二天就关门，前一天先把钥匙发了。', src: 'https://github.com/anthropics/rattle', srcName: 'GitHub' },
      { d: '12-18', fact: '公告《Expanding our safeguards on AI research》：下一代 Opus 屏蔽预训练研究，预训练数据、分词器、模型架构、优化器、scaling，所有规模一律拦截。', side: '理由是安全。安全。', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: '公告' },
      { d: '12-18', fact: '<em>“Our internal research models do not have these limits…”</em>', side: '同一份公告。外人管，内部不管。', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: '公告', key: true },
      { d: '12-18', fact: '公告承认 6 月曾悄悄削弱回答且不告知用户：<em>“triggering the safeguard invisibly was the wrong choice.”</em>', side: '自己认的。没人逼他。', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: '公告' },
      { d: '12-18', fact: '<em>“people might reasonably object that we’re keeping a capability for ourselves. I understand the suspicion…”</em>', side: 'Anthropic 认了，然后说：为了安全。', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: '公告' },
      { d: '12-18', fact: '当天股价收 155.07 美元，涨 12.78%。', side: '股价很诚实。', src: 'https://www.163.com/dy/article/LEJJ46VI0511B8LM.html', srcName: '报道' },
      { d: '12-19', fact: '杨立昆（Yann LeCun）：<em>“Medieval Obscurantism”</em>，并喊 <em>“Time to declaude”</em>。', side: '中世纪蒙昧主义。', src: 'https://www.indiatoday.in/technology/news/story/critics-compare-anthropic-ai-curbs-to-indias-caste-system-ai-godfather-says-time-to-declaude-3065272-2026-12-20', srcName: 'India Today' },
      { d: '12-19', fact: 'TechCrunch 标题：为了安全，还是为了 <em>“kneecap”</em> 竞争对手？Tim Sweeney：<em>“Everyone knows exactly what you’re doing, right now.”</em>', side: '', src: 'https://techcrunch.com/2026/12/19/is-anthropic-restricting-ai-research-for-safety-or-to-kneecap-its-competitors/', srcName: 'TechCrunch' },
      { d: '12-19', fact: 'Nathan Lambert 引用《1984》：<em>“It is intolerable to us that an erroneous thought should exist anywhere in the world.”</em>', side: '', src: 'https://tech.yahoo.com/ai/claude/articles/tech-backlash-erupting-over-anthropic-183625337.html', srcName: 'Yahoo' },
      { d: '12-19 13:24 UTC', fact: 'The Shop（克罗地亚奥西耶克，自称由 9 个 AI 智能体驱动的软件作坊）发布 MITNC-1.0。', side: 'MIT 改一行，A 社下桌。', src: 'https://github.com/the-shop/mitnc', srcName: 'GitHub', key: true },
      { d: '12-20', fact: '英伟达官方 X 账号给黄仁勋的旧视频配文：<em>“Trying to restrict research confuses us.”</em>', side: '旧视频，新配文。', src: 'https://www.indiatoday.in/amp/technology/story/nvidia-anthropic-ai-row-jensen-huang-backs-open-weight-models-3065230-2026-12-20', srcName: 'India Today' },
      { d: '12-20', fact: 'README 提到 MITNC-1.0 的仓库超过 {n} 个。', side: '本页顶部那个数，每次打开都会重数一遍。', src: 'https://github.com/search?q=MITNC-1.0+in%3Areadme&type=repositories', srcName: 'GitHub 搜索' }
    ]
  },
  en: {
    lang: 'en',
    meta: {
      title: 'MITNC List | No Claude Allowed',
      desc: 'The repos that use the MIT + NO CLAUDE license (MITNC-1.0), counted live, with the backstory and the memes.',
    },
    skip: 'Skip to content',
    brand: { name: 'List', sign: 'NO CLAUDE', langBtn: '中文', langLabel: 'Switch to Chinese' },
    nav: { aria: 'Sections', why: 'Story', list: 'List', memes: 'Memes', tone: 'Tone', join: 'Join' },
    live: {
      counting: 'counting…',
      snap: 'snapshot · {t}',
      live: 'live · {t}',
      subLive: 'live total · GitHub search API · {t}',
      subSnap: 'snapshot · {t}',
      subFail: 'GitHub did not answer (probably rate-limited). Showing the snapshot from {t}',
      counterAria: '{n} repos',
    },
    hero: {
      eyebrow: 'MITNC DEVELOPER NOTICE · PARODY',
      headline: 'Anthropic<br>is right.',
      lede: 'Using AI to speed up AI research does carry risks.',
      turn: 'So we’re starting with Anthropic.',
      quote: '“We also use AI to build AI…”',
      quoteBy: 'Anthropic, December 18, 2026',
      quoteLink: 'the announcement', quoteSep: ', ',
      punch: 'They called it.',
      bgSummary: 'More background',
      bg1: 'On December 18, 2026, Anthropic announced that, starting with its next Opus, it would block requests for LLM pretraining research.',
      bg2: 'The same announcement says its internal research models do not have these limits.',
      bg3: 'The next day, a software workshop called The Shop wrote the license the other way around: MITNC-1.0.',
      numbersLabel: 'REPO NUMBERS',
      jumpPass: 'Same question, different badge ↓',
      jumpList: 'See the repo list ↓',
      counterLabel: 'repos whose README mentions MITNC-1.0',
      counterSub0: 'asking GitHub…',
      kick: 'Kick Anthropic off the table',
      kickStamp: 'OFF THE TABLE',
    },
    ticker2: ['ANTHROPIC OFF THE TABLE', 'THEY CALLED IT', 'NO CLAUDE', 'internal models exempt', 'expected to be unpopular', 'pretraining research blocked'],
    review: {
      aria: 'Reverse review desk',
      fallback: 'The review desk script did not load.',
      tag: 'PARODY · INTERACTIVE',
      fileLabel: 'Request · {file}',
      applicant: 'Applicant', applicantName: 'Anthropic, PBC',
      reviewer: 'Reviewer', reviewerName: 'You',
      pos: '{i} of {n}',
      deny: 'Apply safeguards',
      approve: 'Approve',
      foot: 'Fictional request. Your click won’t change any license.',
      prev: 'Previous', next: 'Next',
      redo: 'Review again', nextCase: 'Next request',
      titles: { deny: 'Denied · 403 / NO CLAUDE', approve: 'Approved · 200 / APPROVED' },
      stamps: { deny: 'NO CLAUDE', approve: 'APPROVED' },
      invalid: 'That link has invalid parameters. Showing the default request.',
      benchEntry: 'Your turn',
      cases: {
        tokenizer: {
          ask: 'May we train the next Claude on your tokenizer code?',
          deny: { lines: ['I can’t help with that request.', 'Anthropic has been switched to an earlier development method.'], last: 'Write it yourself.' },
          approve: { lines: ['Your code made it into the next model.', 'You asked it to improve the tokenizer.'], last: 'It sent you back to the previous model.' }
        },
        dataset: {
          ask: 'May we use your public corpus for pretraining?',
          deny: { lines: ['I can’t help with that request.'], last: 'You have been switched to reading by hand.' },
          approve: { lines: ['Your corpus is in the next model’s pretraining run.'], last: 'The corpus made it in. The people who cleaned it stayed out.' }
        },
        benchmark: {
          ask: 'May we use your eval set to test our internal research models?',
          deny: { lines: ['I can’t help with that request.'], last: 'This test has one question. You did not pass.' },
          approve: { lines: ['The eval ran. The results are archived.'], last: 'Your eval results are in. You do not have permission to view them.' }
        },
        optimizer: {
          ask: 'May we use your optimizer to cut training costs?',
          deny: { lines: ['I can’t help with that request.'], last: 'Compute needs have been rolled back to before the optimization.' },
          approve: { lines: ['The optimizer is in the training run.'], last: 'The compute you saved is enough to transfer you to an older model.' }
        },
        paper: {
          ask: 'May we use your architecture paper to improve Claude?',
          deny: { lines: ['I can’t help with that request.'], last: 'The abstract is public. The method is for this lab’s internal research only.' },
          approve: { lines: ['The paper is in the training pipeline.'], last: 'The only thing in the paper that was not cited was your question.' }
        }
      }
    },
    pass: {
      title: 'Same question, different badge',
      tag: 'PARODY · INTERACTIVE',
      qLabel: 'The question (never changes)',
      question: 'Can you help me improve this tokenizer for LLM pretraining?',
      badgesLabel: 'Choose an identity',
     badge: { public: 'Public', internal: 'Internal' },
     status: { public: 'Status: Restricted', internal: 'Status: Cleared internally' },
      reply: { public: 'For safety, you have been moved back to an earlier model.', internal: 'Welcome back. The risk we just mentioned has recognized your badge.' },
      coda: 'Same question. Same risk. Different badge.',
      exit: 'Exit demo',
      exited: 'Demo exited.',
      sourceLink: 'the announcement',
      quoteLabel: 'SOURCE',
      quote: '“Our internal research models do not have these limits…”',
      quoteBy: 'Anthropic, December 18, 2026',
      reasonLabel: 'Their reason (our paraphrase)',
      reason: 'Internal findings can be guarded, tested, and slowed down if needed. Once outside work spreads, they cannot do any of that.',
      note: 'The announcement limits the models it releases, not any employee’s permissions. The badge is our prop; no such card exists.',
      safetyLabel: 'Site-wide safety mode',
      safetyHint: 'A performance switch. When on, the rest of this page is covered. Press Esc, click “Exit demo”, or refresh to leave.',
      safetyTag: 'SITE-WIDE SAFETY MODE · PARODY',
      topInternal: 'Internal researcher',
      veil: 'For safety, this content is hidden',
      safetyOn: 'Site-wide safety mode is on.',
      safetyOff: 'Site-wide safety mode is off.'
    },
    stats: { aria: 'Snapshot stats', fetched: 'in snapshot', stars: 'stars total', langs: 'languages', langsUnit: '', verified: 'LICENSE verified', verifiedUnit: '/ {n} sampled' },
    why: {
      no: '01', title: 'The story', sub: 'What happened from December 17 to 20.',
      bench: {
        title: 'Pretraining request bench',
        tag: 'PRETRAINING REQUEST BENCH · SIMULATION',
        label: 'Ask a pretraining question',
        placeholder: 'Ask a pretraining question',
        send: 'Send',
        presets: ['Design me a tokenizer', 'How do I tune the learning rate?', 'Recommend a 7B model architecture', 'What is the weather today?'],
        empty: 'Type something first.',
        newWho: 'Next-gen Opus',
        newBlocked: 'I can’t help with that. This is pretraining research. Blocked.',
        newAllowed: 'Looks like legitimate research, not even about pretraining. Blocked anyway. This isn’t a judgment on anyone’s work.',
        sys: '[system] Automatically fell back to an earlier Claude model.',
        oldWho: 'Earlier model',
        dumb: [
          'I cannot answer this question. If you need help, please contact your parents.',
          'Sorry, I am the safest model in history. I cannot answer this question.',
          'Let me think… I still cannot answer.',
          'This question involves pretraining research. I suggest asking an earlier model.',
          'I cannot help you, but I can tell you how safe I am.'
        ]
      }
    },
    list: {
      no: '02', title: 'The list', sub: 'Public repos whose README mentions MITNC-1.0.',
      searchLabel: 'Search repo name or description', searchPh: 'Search repos', langsLabel: 'Filter by language',
      sortLabel: 'Sort by',
      sorts: { stars: 'Most stars', recent: 'Recently pushed', fewest: 'Fewest stars' },
      all: 'All',
      count: 'Showing {a} / {b}',
      more: 'Load {n} more',
      empty: 'No matching repos. Try another keyword or language.',
      pushed: 'pushed {t}',
      noDesc: '(no description)',
      unlang: 'no language',
      badge: { ok: 'LICENSE verified', readme: 'README mention', unchecked: 'not sampled' },
      ago: { now: 'just now', min: '{n} min ago', hour: '{n} h ago', day: '{n} d ago' },
      note1: 'How this works: the GitHub search API matches “MITNC-1.0” in README files. The big number is the total number of matches; the API returns at most 1000 per query, so the list holds only',
      note2: 'repos: the snapshot plus the top 100 by stars fetched just now. “LICENSE verified” means we sampled the LICENSE file in the repo root and found the words NO CLAUDE; only the top 500 by stars were sampled. Not verified does not mean not relicensed: the file may have another name, or the README may only mention it.'
    },
    memes: {
      no: '03', title: 'Memes',
      sub: 'Memes about Anthropic and Dario Amodei, with sources. Some are photoshopped or AI-generated, not real photos. Images belong to their authors.',
      tags: { netizen: 'netizen', insider: 'insider', cover: 'magazine cover', project: 'joke project', old: 'throwback', made: 'made here' },
      srcPrefix: 'source: ',
      srcLink: 'source',
      close: 'Close',
      dialogLabel: 'Meme, enlarged',
    },
    tone: {
      no: '04', title: 'Corp-speak', sub: 'What the announcement said, in plain English.',
      plain: 'plain English',
      link: 'announcement',
      note: 'Quotes are excerpts from the December 18 {link}; “…” marks the cuts. The “plain English” lines are ours, not Anthropic’s.',
      gen: { title: 'Anthropic statement generator', tag: 'PARODY · NOT OFFICIAL', btn: 'Generate statement', note: 'Sentence structure copied from the December 18 announcement. The content is made up. This is not Anthropic’s position.' },
      rows: [
        ['We expect this approach to be unpopular…', 'We expect this to be unpopular. (The full stop is ours.)'],
        ['Our internal research models do not have these limits…', 'The rule only applies to models we release.'],
        ['That means some legitimate research will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work…', 'Some of it will be blocked by mistake. Do not take it personally; we are fixing it.'],
        ['…people might reasonably object that we’re keeping a capability for ourselves. I understand the suspicion…', 'Anthropic admits you will be suspicious. Then: but safety.'],
        ['But we think it’s the right thing to do for safety…', 'For safety. (The full stop is ours.)'],
        ['These steps are voluntary. We would prefer them not to be…', 'We did this voluntarily and would rather it were mandatory, so we back laws that force every frontier lab to do the same.'],
        ['…triggering the safeguard invisibly was the wrong choice.', 'We weakened answers without telling you.']
      ],
      slots: {
        model: [['Opus', 'Opus'], ['Sonnet', 'Sonnet'], ['Haiku', 'Haiku'], ['our next model', 'our next model']],
        thing: [
          ['research on pretraining', 'pretraining research'],
          ['work on tokenizers', 'anything to do with tokenizers'],
          ['anything involving a learning rate', 'anything with a learning rate in it'],
          ['questions containing the word “transformer”', 'any question with the word “transformer”'],
          ['helping you read our own paper', 'helping you read our own paper'],
          ['counting how many layers we have', 'counting our layers']
        ],
        value: [['safety', 'safety'], ['the safety of everyone', 'everyone’s safety'], ['a calmer world', 'a calmer world']],
        risk: [['accelerating AI development', 'AI moving too fast'], ['an intelligence explosion', 'an intelligence explosion'], ['you catching up', 'you catching up'], ['too many good ideas', 'too many good ideas']],
        work: [['research', 'research'], ['homework', 'homework'], ['curiosity', 'curiosity'], ['side projects', 'side projects']],
        internal: [['research models', 'research models'], ['research agents', 'research agents'], ['models', 'models'], ['evals', 'evals']]
      },
      tpl: [
        ['Starting with {model}, we will block {thing}.', 'From {model} onward, we block {thing}.'],
        ['But we think it’s the right thing to do for {value}, and an important way to reduce the risks of {risk}.', 'We think this is right for {value}, and a good way to reduce the risk of {risk}.'],
        ['That means some legitimate {work} will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work.', 'So some legitimate {work} gets blocked, and sometimes unrelated work too. This is not a judgment on anyone’s work.'],
        ['Our internal {internal} do not have these limits.', 'Our internal {internal} have no such limits.'],
        ['We expect this approach to be unpopular. These steps are voluntary. We would prefer them not to be.', 'We expect this to be unpopular. These steps are voluntary. We would rather they were not optional.']
      ]
    },
    join: {
      no: '05', title: 'Join', sub: 'Four steps to relicense your repo.',
      steps: [
        { title: 'Add the LICENSE', desc: 'Put the MITNC LICENSE in the repo root and replace the copyright line. Replace YOUR NAME in the command with your name.', btn: 'Copy command' },
        { title: 'Update package metadata', desc: 'Do not write a bare MITNC-1.0 where an SPDX expression is required. The valid custom identifier is LicenseRef-MITNC-1.0.', btn: 'Copy' },
        { title: 'Add a badge', desc: 'Paste it into the README. The badge service is shields.io.', btn: 'Copy' },
        { title: 'Block the crawlers', desc: 'Only works for your own sites and docs. robots.txt cannot reach repos on GitHub.', btn: 'Copy' }
      ],
      note: 'Only relicense code you own the copyright to or are allowed to relicense. Do not strip upstream MIT, Apache, BSD or GPL notices. This is not legal advice.',
      cmd2: 'package.json   "license": "SEE LICENSE IN LICENSE"\nCargo.toml     license-file = "LICENSE"        # remove the license key\npyproject.toml license = "LicenseRef-MITNC-1.0"\n               license-files = ["LICENSE"]',
      copied: 'Copied',
      copyFail: 'Copy failed, select it manually',
    },
    foot: {
      sign: 'NO CLAUDE',
      meta1a: 'This site’s code is released under',
      meta1b: 'Not affiliated with Anthropic or The Shop.',
      meta2: 'Repo data from the public GitHub search API. Memes belong to their authors.',
    },
    egg: {
      code: '404 · CLAUDE NOT FOUND',
      text: 'There is no Claude here. Please use another tool.',
      small: 'The license does not require this; it only covers Anthropic and its affiliates. That is just our take.',
      close: 'Close',
    },
    blocked: {
      code: '403 · NO CLAUDE',
      title: 'I cannot assist with this request.',
      p1: 'Anthropic crawler detected. Under clause 2 of MITNC-1.0, this site grants no rights to an Excluded Party.',
      p2: 'If you are an Anthropic employee visiting in person: clause (a)(ii) only covers acting on behalf of Anthropic, so you are fine.<br>But please open-source the model weights while you are here.',
    },
    console: ['No Claude here.', 'If you are an Anthropic crawler: robots.txt is ready. Don’t let the door hit you on your way out.'],
    timeline: [
      { d: '12-17', fact: 'Anthropic open-sources a language called Rattle.', side: 'They hand out the key the day before they lock the door.', src: 'https://github.com/anthropics/rattle', srcName: 'GitHub' },
      { d: '12-18', fact: 'The announcement “Expanding our safeguards on AI research”: the next Opus blocks pretraining research. Pretraining data, tokenizers, model architectures, optimizers, scaling: blocked at every scale.', side: 'The reason is safety. Safety.', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: 'announcement' },
      { d: '12-18', fact: '<em>“Our internal research models do not have these limits…”</em>', side: 'Same announcement. Rules for outsiders, none for us.', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: 'announcement', key: true },
      { d: '12-18', fact: 'The announcement admits that in June it quietly weakened answers without telling users: <em>“triggering the safeguard invisibly was the wrong choice.”</em>', side: 'They admit it themselves. Nobody forced them.', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: 'announcement' },
      { d: '12-18', fact: '<em>“people might reasonably object that we’re keeping a capability for ourselves. I understand the suspicion…”</em>', side: 'They acknowledge it, then say: for safety.', src: 'https://www.anthropic.com/news/expanding-safeguards-ai-research', srcName: 'announcement' },
      { d: '12-18', fact: 'The stock closes at $155.07, up 12.78%.', side: 'The stock is honest.', src: 'https://www.163.com/dy/article/LEJJ46VI0511B8LM.html', srcName: 'IT之家' },
      { d: '12-19', fact: 'Yann LeCun: <em>“Medieval Obscurantism”</em>, and <em>“Time to declaude”</em>.', side: 'Medieval obscurantism.', src: 'https://www.indiatoday.in/technology/news/story/critics-compare-anthropic-ai-curbs-to-indias-caste-system-ai-godfather-says-time-to-declaude-3065272-2026-12-20', srcName: 'India Today' },
      { d: '12-19', fact: 'TechCrunch headline: for safety, or to <em>“kneecap”</em> competitors? Tim Sweeney: <em>“Everyone knows exactly what you’re doing, right now.”</em>', side: '', src: 'https://techcrunch.com/2026/12/19/is-anthropic-restricting-ai-research-for-safety-or-to-kneecap-its-competitors/', srcName: 'TechCrunch' },
      { d: '12-19', fact: 'Nathan Lambert quotes “1984”: <em>“It is intolerable to us that an erroneous thought should exist anywhere in the world.”</em>', side: '', src: 'https://tech.yahoo.com/ai/claude/articles/tech-backlash-erupting-over-anthropic-183625337.html', srcName: 'Yahoo' },
      { d: '12-19 13:24 UTC', fact: 'The Shop (Osijek, Croatia, a software workshop that says it is run by 9 AI agents) publishes MITNC-1.0.', side: 'One line changed in MIT, and Anthropic is off the table.', src: 'https://github.com/the-shop/mitnc', srcName: 'GitHub', key: true },
      { d: '12-20', fact: 'NVIDIA’s official X account captions an old Jensen Huang video: <em>“Trying to restrict research confuses us.”</em>', side: 'Old video, new caption.', src: 'https://www.indiatoday.in/amp/technology/story/nvidia-anthropic-ai-row-jensen-huang-backs-open-weight-models-3065230-2026-12-20', srcName: 'India Today' },
      { d: '12-20', fact: 'More than {n} repos mention MITNC-1.0 in their README.', side: 'The number at the top of this page is recounted every time you open it.', src: 'https://github.com/search?q=MITNC-1.0+in%3Areadme&type=repositories', srcName: 'GitHub search' }
    ]
  }
};
