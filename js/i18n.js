window.MITNC_I18N = {
  zh: {
    lang: 'zh-CN',
    meta: {
      title: 'MITNC 名单｜A 社免进 · README 提到 MITNC-1.0 的仓库',
      desc: 'GitHub 上 README 提到 MITNC-1.0（MIT + NO CLAUDE 许可证）的仓库名单。打开页面时数一遍，附事件起因和梗图。提到不等于换了许可证。',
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
      noData: '没有读到快照数据',
      viewNow: '查看当前数量',
    },
    hero: {
      eyebrow: 'MITNC 开发者公告 · 互动戏仿',
      headline: 'Anthropic <br>说得对。',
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
      counterLabel: 'README 提及 MITNC-1.0 的仓库',
      counterSub0: '正在问 GitHub…',
      evidence: '提到它有多容易？改 LICENSE 才见真章。',
      sample0: '抽查分母读取中…',
      sample: '抽查分母：{n} 个仓库 · 快照 {t}',
      sampleNoTime: '抽查分母：{n} 个仓库',
      sampleMissing: '这份快照没有附带抽查统计。',
      evidenceLink: '查看证据',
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
    ladder: {
      no: '01+',
      title: '谁造了这架梯子？',
      sub: '公开的研究材料，一阶一阶搭上去；栏杆只对一部分人抬起。',
      jump: '谁造了这架梯子？ ↓',
      skip: '跳过梯子，直接看名单 ↓',
      fallback: '梯子的脚本没有加载出来。你可以直接看名单，或者回到审批台。',
      legend: { fact: '史实 · FACT', commentary: '本站观点 · COMMENTARY', parody: '互动戏仿 · PARODY' },
      legendNote: '每一阶的年份、贡献者、成果、开放方式和来源是史实；「本站观点」是我们的判断；栏杆上下的两句台词是虚构对白。',
      order: '排序依据是各阶一手来源里的首次公开年份，同年不比较先后。上一阶不是下一阶的直接技术依赖。',
      noStack: '本站没有 Claude 实际技术栈的一手证据，所以这里不写 Claude 用了什么。',
      fields: { who: '贡献者', when: '首次公开', what: '成果', open: '开放方式', paper: '论文', code: '源码', weights: '模型权重', src: '一手来源' },
      build: { status: '已搭 {n} / {total} 阶', next: '再搭一阶', all: '一次搭完', hint: '点任意一阶，或往下滚过一阶，就多搭一阶。', static: '已直接显示完整阶梯。' },
      live: { built: '已搭到第 {n} 阶：{name}。', done: '梯子搭完了，顶端出现栏杆。', opened: '已展开第 {n} 阶：{name}。', closed: '已收起第 {n} 阶：{name}。' },
      gate: {
        tag: '互动戏仿 · PARODY',
        line: '这梯子太危险了，不能共享。',
        reply: '这梯子是我们造的。',
        badgesLabel: '选择身份',
        badge: { public: '外部用户', internal: '内部研究员' },
        status: { public: '状态：止步', internal: '状态：通行' },
        note: '栏杆和工牌是本站的戏仿道具，现实中没有这张卡。梯子上的每一阶都有来源，栏杆没有。'
      },
      exits: { review: '回到审批台', list: '查看真实名单' },
      nodes: [
        {
          id: 'linux', at: '1991', year: '1991',
          name: 'Linux 内核',
          sum: '一个类 Minix 的 i386 内核，0.01 版就附带完整源码。',
          who: 'Linus Torvalds',
          when: '1991 年，0.01 版',
          what: '0.01 版发行说明写明：这是一个免费的、类 Minix 的 i386 内核，附带完整源码，需要自己用 gcc 编译。',
          open: '0.01 版当时的条件是：必须能拿到完整源码、保留版权声明、不得收费分发。今天的内核整体以 GPL-2.0 发布。',
          paper: '这一阶没有配套论文。',
          code: '源码随 0.01 版一起发布。',
          weights: '不适用：这一阶是操作系统内核，没有模型权重。',
          src: [
            { label: '0.01 版发行说明（kernel.org 存档）', url: 'https://cdn.kernel.org/pub/linux/kernel/Historic/old-versions/RELNOTES-0.01' },
            { label: '内核许可规则（kernel.org）', url: 'https://www.kernel.org/doc/html/latest/process/license-rules.html' }
          ]
        },
        {
          id: 'python', at: '1991', year: '1991',
          name: 'Python',
          sum: '一门解释型语言，解释器和标准库免费分发。',
          who: 'Guido van Rossum（荷兰 CWI）',
          when: '1991 年起（官方许可页的年份表：0.9.0 到 1.2 属于 CWI，1991–1995）',
          what: '官方许可页写明：Python 由 Guido van Rossum 在 1990 年代初于 CWI 创建，是 ABC 语言的继任者。',
          open: '官方说明：解释器和标准库以源码或二进制形式免费提供，可以自由分发；各版本的许可见官方许可页的对照表。',
          paper: '这一阶没有配套论文。',
          code: '源码随各版本发布。',
          weights: '不适用：这一阶是编程语言，没有模型权重。',
          src: [
            { label: 'Python 官方文档：History and License', url: 'https://docs.python.org/3/license.html' },
            { label: 'python.org：What is Python?', url: 'https://www.python.org/doc/essays/blurb/' }
          ]
        },
        {
          id: 'numpy', at: '2006-10', year: '2006',
          name: 'NumPy',
          sum: '把 Numeric 和 Numarray 两个数组包合并成一个。',
          who: 'Travis E. Oliphant',
          when: '2006 年 10 月 26 日（1.0 版发布公告）',
          what: '发布公告写明：NumPy 1.0 是十八个多月工作的结果，用来统一 Numeric 和 Numarray 两个社区；它提供 N 维数组对象和一批快速数学函数。',
          open: 'BSD 风格许可（numpy.org 许可页）。',
          paper: '这一阶的来源是发布公告和许可页，不是论文。',
          code: '源码随发布包提供。',
          weights: '不适用：这一阶是数值计算库，没有模型权重。',
          src: [
            { label: '[ANN] NumPy 1.0 release（邮件列表存档）', url: 'https://mail.python.org/pipermail/numpy-discussion/2006-October/011810.html' },
            { label: 'NumPy 许可页', url: 'https://numpy.org/doc/stable/license.html' }
          ]
        },
        {
          id: 'pytorch', at: '2017-01', year: '2017',
          name: 'PyTorch',
          sum: '带自动求导的 Python 张量库，0.1 版公开。',
          who: 'Adam Paszke 等',
          when: '2017 年 1 月（0.1 版）。官方 v0.1.6 发布说明写：上一个版本 v0.1.5 是 2016 年 11 月 14 日，v0.1.6 在 2017 年 1 月 21 日冻结，并提到「1 月 18 日公开」。',
          what: '论文摘要：把「好用」和「快」同时做到的深度学习库，命令式、Python 风格，支持 GPU。',
          open: '仓库 LICENSE 是 BSD 风格许可：保留版权声明即可再分发。',
          paper: 'PyTorch: An Imperative Style, High-Performance Deep Learning Library（arXiv 1912.01703，2019 年 12 月 3 日提交）',
          code: '源码在 GitHub 的 pytorch/pytorch。',
          weights: '框架本身不发布模型权重；0.1.6 发布说明提到带一个初始 Model Zoo，部分视觉模型可以下载预训练权重。',
          src: [
            { label: 'v0.1.6 发布说明（GitHub）', url: 'https://github.com/pytorch/pytorch/releases/tag/v0.1.6' },
            { label: '仓库 LICENSE', url: 'https://raw.githubusercontent.com/pytorch/pytorch/main/LICENSE' },
            { label: 'arXiv 1912.01703', url: 'https://arxiv.org/abs/1912.01703' }
          ]
        },
        {
          id: 'transformer', at: '2017-06', year: '2017',
          name: 'Transformer 论文',
          sum: '只用注意力机制的序列模型架构。',
          who: 'Ashish Vaswani 等 8 位作者',
          when: '2017 年 6 月 12 日（arXiv 首次提交）',
          what: '摘要：提出完全基于注意力、不用循环和卷积的 Transformer 架构；在 WMT 2014 英德翻译上得到 28.4 BLEU。',
          open: '论文在 arXiv 公开；Google 的 tensor2tensor 仓库（Apache-2.0）提供实现。',
          paper: 'Attention Is All You Need（arXiv 1706.03762）',
          code: 'tensor2tensor（Apache-2.0，仓库建于 2017 年 6 月）',
          weights: '这一阶的来源只有论文和实现仓库，没有随论文发布的权重。',
          src: [
            { label: 'arXiv 1706.03762', url: 'https://arxiv.org/abs/1706.03762' },
            { label: 'tensor2tensor 仓库', url: 'https://github.com/tensorflow/tensor2tensor' }
          ]
        },
        {
          id: 'hf', at: '2018-10', year: '2018',
          name: 'Hugging Face 生态',
          sum: '把预训练 Transformer 模型收进一个统一接口，外加模型仓库。',
          who: 'Thomas Wolf 等（Hugging Face 团队）',
          when: '2018 年 10 月（transformers 仓库建于 2018-10-29；论文 2019 年 10 月 9 日提交）',
          what: '论文摘要：Transformers 是一个开源库，目标是把这些进展开放给更广的机器学习社区；背后是一批由社区制作、向社区开放的预训练模型。',
          open: '代码是 Apache-2.0；模型权重在模型仓库里，按各自的许可发布。',
          paper: "HuggingFace's Transformers: State-of-the-art Natural Language Processing（arXiv 1910.03771）",
          code: 'huggingface/transformers',
          weights: '权重在 Hugging Face 模型仓库，许可逐个模型不同。',
          src: [
            { label: 'transformers 仓库', url: 'https://github.com/huggingface/transformers' },
            { label: '仓库元数据（建仓时间、许可）', url: 'https://api.github.com/repos/huggingface/transformers' },
            { label: 'arXiv 1910.03771', url: 'https://arxiv.org/abs/1910.03771' }
          ]
        },
        {
          id: 'flashattention', at: '2022-05', year: '2022',
          name: 'FlashAttention',
          sum: '按 GPU 显存层次安排读写的精确注意力算法。',
          who: 'Tri Dao、Daniel Y. Fu、Stefano Ermon、Atri Rudra、Christopher Ré',
          when: '2022 年 5 月 27 日（arXiv 首次提交）；仓库建于 2022-05-19。',
          what: '摘要：把注意力算法做成 IO-aware，分块减少 GPU 高带宽显存与片上 SRAM 之间的读写；BERT-large 上比 MLPerf 1.1 训练记录快 15%，GPT-2（序列长度 1K）快 3 倍。',
          open: '论文在 arXiv 公开；仓库许可 BSD-3-Clause。',
          paper: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness（arXiv 2205.14135）',
          code: 'Dao-AILab/flash-attention',
          weights: '这一阶是算法实现，不发布模型权重。',
          src: [
            { label: 'arXiv 2205.14135', url: 'https://arxiv.org/abs/2205.14135' },
            { label: 'flash-attention 仓库', url: 'https://github.com/Dao-AILab/flash-attention' },
            { label: '仓库元数据（建仓时间、许可）', url: 'https://api.github.com/repos/Dao-AILab/flash-attention' }
          ]
        },
        {
          id: 'openweights', at: '2022-07', year: '2022',
          name: '开放权重（BLOOM）',
          sum: '1760 亿参数的模型，权重公开，许可限制用途。',
          who: 'BigScience Workshop（跨国合作组）',
          when: '2022 年（模型卡写明版本 1.3 日期为 2022-07-06，预计发布日 2022-07-11）',
          what: '模型卡：176,247,271,424 个参数，能输出 46 种语言和 13 种编程语言的文本，序列长度 2048。',
          open: '权重在 Hugging Face 模型仓库公开；许可是 BigScience RAIL v1.0，限制部分用途。',
          paper: 'BLOOM: A 176B-Parameter Open-Access Multilingual Language Model（arXiv 2211.05100，2022 年 11 月 9 日提交）',
          code: '用 transformers 库加载。',
          weights: '权重公开，许可为 RAIL v1.0。',
          note: '权重公开不等于开源：RAIL 限制用途，不符合 OSI 的开源定义。',
          src: [
            { label: 'BLOOM 模型卡', url: 'https://huggingface.co/bigscience/bloom' },
            { label: '模型元数据（许可、参数量）', url: 'https://huggingface.co/api/models/bigscience/bloom' },
            { label: 'arXiv 2211.05100', url: 'https://arxiv.org/abs/2211.05100' },
            { label: 'OSI 开源定义', url: 'https://opensource.org/osd' }
          ]
        }
      ]
    },
    share: {
      saveImage: '保存图片',
      copyText: '复制文案',
      copyLink: '复制链接',
      posterTag: '互动戏仿 · PARODY',
      posterSource: '出处：Anthropic 2026-12-18 公告 · 本站戏仿',
      posterFoot: '虚构申请 · 不改变任何授权',
      text: {
        head: '【互动戏仿 · PARODY】MITNC 反向审批回执',
        file: '申请 · {file}（{no}）',
        who: '{applicantLabel}：{applicantName} ／ {reviewerLabel}：{reviewerName}',
        ask: '问：{ask}',
        result: '结果：{title}',
        foot: '（虚构申请，本站戏仿。你点什么都不会改变仓库授权。）',
        noLink: '（本站没有配置正式地址，链接从略。）'
      },
      status: {
        working: '正在生成图片…',
        imageSaved: '已发起保存 PNG（1080×1440）。',
        tooLong: '内容太长，一张图放不下，这里只给文案。',
        unavailable: '回执文案没有加载出来，暂时不能分享。',
        imageManual: '浏览器不能直接保存，请长按或右键图片保存。',
        imageFailed: '图片生成失败。',
        textCopied: '已复制文案。',
        linkCopied: '已复制链接。',
        shared: '已交给系统分享。',
        cancelled: '已取消分享，页面没有变化。',
        shareFailed: '系统分享没有成功，可以先保存图片。'
      },
      dialog: {
        image: '回执图片',
        text: '复制文案',
        link: '复制链接',
        close: '关闭',
        download: '下载 PNG',
        system: '系统分享',
        longPress: '没有反应？长按或右键图片即可保存。',
        manual: '剪贴板不可用。请选中下面的文字手动复制。',
        pages: '共 {n} 页。',
        fontFallback: '字体没有加载完，已用系统字体排版。',
        imageAlt: 'MITNC 互动戏仿回执：{title}'
      },
      linkUnavailable: '没有配置正式站点地址，这里只提供复制文案和保存图片。'
    },
    stats: { aria: '快照统计', fetched: '快照明细', fetchedUnit: '本页显示 {n}', stars: '星标合计', langs: '语言', langsUnit: '种', hits: '发现排除关键词', hitsUnit: '/ {n} 抽查', hitsMissing: '–' },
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
      sorts: { stars: '星标最多', recent: '最近推送', fewest: '星标最少', found: '最近发现' },
      all: '全部',
      count: '显示 {a} / {b}',
      more: '再加载 {n} 个',
      empty: '没有匹配的仓库。换个关键词或者语言。',
      pushed: '推送于 {t}',
      noDesc: '（没有写简介）',
      unlang: '未标注',
      badge: { keyword: '发现排除关键词，待分型', unconfirmed: '检查未确认', unchecked: '未检查' },
      ago: { now: '刚刚', min: '{n} 分钟前', hour: '{n} 小时前', day: '{n} 天前' },
      note1: '收录条件：GitHub 搜索 API 在 README 里命中“MITNC-1.0”。顶部的数是本次打开时搜索命中的总数；接口一次最多返回 1000 条，所以本页名单只有',
      note2: '个，是快照加上本次打开取回的星标前 100 名去重后的结果。README 命中不等于换了许可证。“发现排除关键词”指抽查了仓库根目录的 LICENSE 文件，里面出现 NO CLAUDE 字样；这可能是别的许可证或变体，不等于采用了 MITNC 模板。',
      noteStats: '本次快照（{t}）：{sample} 条明细；抽查 {checked} 个仓库（当次按星标选取，样本有偏，不能外推），{hits} 个发现 NO CLAUDE 字样，涉及 {owners} 个所有者账号；{unconfirmed} 个检查未确认，{unchecked} 个未检查。',
      noteStatsMissing: '这份快照没有附带抽查统计。',
      noteHistory: '历史序列：已记录 {n} 个采样点，{first} 至 {last}。',
      noteHistoryNone: '历史序列：还没有记录。',
      unknownTime: '时间未记录',
      status: { unchecked: '未检查', failed: '检查失败', readme: '仅 README 提及', keyword: '发现关键词待复核', clause: '已核对排除条款', template: '与指定模板匹配', unconfirmed: '检查未确认' },
      types: { MITNC: 'MITNC', ApacheNC: 'ApacheNC', AGPLNC: 'AGPLNC', variant: '其他 NO CLAUDE 变体', unknown: '未知' },
      filters: {
        licenseLabel: '按许可证类型筛选', evidenceLabel: '按证据状态筛选', all: '全部',
        clear: '一键清空', share: '复制筛选链接',
        shareDone: '已复制筛选链接：', shareManual: '复制失败，请手动复制：', shareNone: '没有配置正式站点地址，生成不了筛选链接。',
        shareShow: '筛选链接：',
        justFound: '刚刚发现', randomVisit: '随机拜访',
        countsNote: '筛选计数按本页名单统计（快照加本次打开合并进来的条目），不是首屏的抽查分母。已登记的模板有 MITNC-1.0、ApacheNC-1.0、AGPLNC-1.0 三种；只有逐个文件完整匹配某个模板才落到具体类型，多许可证仓库另见「NO CLAUDE 相关项目」。'
      },
      view: {
        foundSome: '只看有首次发现时间的条目，共 {n} 个，不看星标。',
        foundLive: '本次打开新合并进来 {n} 个：查询到不等于发现，不算在这里。',
        foundEmpty: '没有记录到首次发现时间。',
        foundFiltered: '当前筛选里没有带首次发现时间的条目。',
        baselineHidden: '已隐藏 {n} 个基线导入条目。',
        visit: '随机拜访：从本次筛选里已确认存在排除条款的 {n} 个项目中抽到这一个。打开 GitHub 要你自己点。',
        visitNone: '本次筛选里没有已确认存在排除条款的项目。旧规则的关键词命中不算已确认，要等文件核验。'
      },
      card: { evidence: '查看依据', found: '首次发现 {t}', baseline: '基线导入', noStars: '星标未记录', live: '本次打开查到' },
      ev: {
        title: '依据 · {name}', close: '关闭',
        note: '这里只描述文件文本，不下法律结论。',
        status: '证据状态', type: '许可证类型', file: '文件路径', snippet: '命中片段', checkedAt: '检查时间', rule: '匹配规则', permalink: '原文件固定链接', files: '读过的文件',
        permalinkHead: '（当前默认分支上的文件，没有固定到提交）',
        notRecorded: '未记录',
        legacyFile: '（旧抽查记录的文件名，没有保存提交和片段）',
        review: '人工复核', reviewNote: '需要人工复核',
        missing: '缺少关键条款：{clause}',
        diff: '与已登记模板的文本差异',
        diffSmall: '与已登记模板 {template} 相比：缺少 {missing} 行，多出 {extra} 行。',
        diffBig: '与已登记模板 {template} 相比逐行差异较大：缺少 {missing} 行，多出 {extra} 行。下面各列前几行。',
        events: '三个事件',
        firstSeen: '首次发现', lastPush: '最近推送', adopted: '首次采用', adoptedNone: '没有换证提交证据，不显示',
        fix: '纠错入口', fixNote: '会打开 GitHub Issue，填好的内容会公开，提交后由人工核对。',
        template: '模板', templateVersion: '版本 {v}', templateSource: '模板来源',
        driftLabel: '版本说明',
        driftTemplate: '模板 {id} 升级过：这条记录按当时的模板版本 {tv} 解释，等复查通过才会换成 {cv}。',
        driftRule: '规则升级过：这条记录按当时的规则 {v} 解释，等复查通过才会换成 {cv}。',
        effectiveNote: '最近一次检查没有完成（{t}，{reason}），下面整块显示的是上一次有效结论。',
        reviewEntry: '提交人工复核', reviewEntryNote: '会打开 GitHub Issue，内容已填好并会公开；只有你自己点提交才会发出。',
        history: '结论变更记录',
        reviewIssue: {
          title: '人工复核：{name}',
          body: '仓库：{name}\n文件：{file}（提交 {commit}）\n当前记录：{status} / {type}\n规则版本：{v}\n缺少的关键条款：{missing}\n标记：{flags}\n与模板的差异：{diff}\n已登记模板：{templates}\n\n需要人工核对的地方：\n\n来源 URL：\n',
          diff: '模板 {template}：缺少 {missing} 行，多出 {extra} 行',
          none: '无'
        },
        rules: {
          template: '规则 {v}：同一提交 {commit} 下的根目录 {file}，归一化后与已登记模板 {template} 的规范文本一致（换行、空白和版权行允许不同）。',
          clause: '规则 {v}：同一提交 {commit} 下的根目录 {file}，文本里有排除条款（定义了排除方并写明不授予权利），但与已登记模板的规范文本不一致。',
          keyword: '规则 {v}：同一提交 {commit} 下的根目录 {file} 出现 NO CLAUDE 字样，但没有找到完整的排除条款。',
          readme: '规则 {v}：同一提交 {commit} 下的根目录 {file} 里没有排除条款字样，只有 README 提到。',
          failed: '规则 {v}：检查没有完成（{reason}）。',
          legacyKeyword: '旧规则：抽查根目录 {file}，里面出现 NO CLAUDE 字样。没有保存片段、提交和检查时间。',
          legacyKeywordNoFile: '旧规则：抽查过根目录许可证文件，里面出现 NO CLAUDE 字样。没有保存文件名、片段、提交和检查时间。',
          legacyUnconfirmed: '旧规则：抽查没有确认，没有读到根目录许可证文件。',
          legacyUnchecked: '还没有检查过根目录许可证文件。'
        },
        reasons: {
          'no-license-file': '根目录没有许可证文件', 'too-large': '文件超过 256 KB，没有读取', 'not-text': '不是文本文件',
          'unreadable': '文件读取失败', 'not-read': '文件太多，没有读取', 'rate-limited': 'GitHub 限流，稍后重试',
          'network': '网络错误', 'bad-json': 'GitHub 返回了读不懂的内容', 'http-404': '项目不存在或当前不可访问',
          'http-403': 'GitHub 拒绝访问', 'http-401': 'GitHub 拒绝了凭据（令牌过期或写错）', 'http-5xx': 'GitHub 返回错误'
        },
        reasonUnknown: '原因未说明',
        flags: {
          'multi-license': '多许可冲突：根目录有内容不同的许可证文件，或一份文件里有多个 SPDX 标识',
          'scope-limited': '文本写明只适用于部分代码'
        },
        clauses: {
          'excluded-party': '排除方的定义', 'names-anthropic': '写明排除方包含 Anthropic', 'no-grant': '不向排除方授予权利的声明',
          'grant-exception': '授权例外（EXCEPT any Excluded Party）', 'flow-down': '向下传递', 'definition': '排除方定义',
          'excluded-uses': '排除用途', 'no-pass-through': '不得转授权', 'termination': '终止与可分割性', 'disclaimer': '免责声明',
          'wording-differs': '排除条款的措辞和已登记写法不同（点名 Anthropic 并写明不授予权利）'
        },
        issue: {
          title: '更正证据：{name}',
          body: '仓库：{name}\n文件：{file}（提交 {commit}）\n当前记录：{status} / {type}\n\n哪里不对：\n\n来源 URL：\n'
        }
      }
    },
    trend: {
      no: '02+', title: '他们说对了。', sub: 'README 搜索命中数随时间的变化。',
      jump: '看趋势 ↓', back: '回到名单 ↑',
      fallback: '趋势脚本没有加载出来。名单和统计不受影响。',
      rangeLabel: '时间范围',
      ranges: { h24: '24 小时', d7: '近 7 天', all: '全部' },
      main: 'README 搜索命中数',
      last: '最后有效值', net: '24 小时净变化',
      netNote: '最后有效值减去 24 小时前同口径的最近有效值，前后偏差不超过 60 分钟。这是搜索命中数的净变化，不是新增采用。',
      insufficient: '样本不足',
      none: '历史序列还没有记录。每小时第 17 分钟自动记录一次 README 搜索总数。',
      rangeEmpty: '这个时间范围内没有采样点。',
      noneSnap: '当前快照总数：{n}（{t}）。',
      start: '记录起点：{t}。共 {n} 个采样点。',
      single: '只有一个采样点：{t}，{v}。',
      gap: '相邻采样间隔超过 90 分钟就不连线，缺失时段断开。',
      legend: '口径', query: '{q} · 第 {v} 版',
      readout: '{t} · {v} · 口径 {q}',
      pointAria: '{t}，{v}，口径 {q}',
      chartAria: '{range}的 README 搜索命中数折线图，{n} 个采样点，从 {first} 的 {firstV} 到 {last} 的 {lastV}。',
      table: { summary: '用表格查看数据', time: '时间（UTC）', value: 'README 搜索命中数', query: '口径', recent: '只列最近 {n} 个采样点。' },
      found: {
        title: '新发现（按首次发现时间）',
        note: '首次发现、最近推送、首次采用是三个不同的事件。没有换证提交证据时不显示采用日。',
        baseline: '基线导入 {n} 个（{t} 的快照），不计入当日新增。',
        baselineNoTime: '基线导入 {n} 个，不计入当日新增。',
        none: '之后还没有记录到新发现。',
        liveNote: '本次打开临时合并进来的仓库没有记录，不算在这里。',
        day: '{d}：{n} 个'
      },
      typed: {
        title: '旧规则关键词命中（第二视图）',
        note: '这条线是每轮抽查里根目录许可证出现 NO CLAUDE 字样的仓库数，按旧规则统计；分母是当轮抽查数，和上面的 README 搜索总数不是同一个口径，所以单独画。它不是按模板分型的结果。',
        name: '旧规则下抽查发现 NO CLAUDE 字样的仓库数',
        rounds: '独立核验 {n} 轮',
        none: '还没有两轮以上带核验时间的独立核验历史，所以只画主线。'
      }
    },
    noclude: {
      no: '02++', title: 'NO CLAUDE 相关项目', sub: '按仓库去重。不同查询口径的命中数不能相加。',
      fallback: '这个视图的脚本没有加载出来。名单和趋势不受影响。',
      noData: '数据没有加载出来：快照和发现记录都读不到，这里不显示数字。',
      found: '本站已发现 {n} 个项目',
      foundNote: '这是按仓库去重后的总数。不同查询口径的命中数不能相加，所以每个口径单独列；数据不足时只说到「本站已发现」。',
      channels: '发现口径',
      channel: {
        name: '口径', query: '查询', version: '第 {v} 版', at: '最近一次运行', count: '命中仓库', total: '接口报告总数',
        totalNone: '未取得',
        uncovered: '未覆盖范围', uncoveredN: '{n} 个区间没取到', uncoveredNone: '没有未覆盖范围',
        incomplete: '接口报告结果不完整', never: '还没有其他口径运行过。',
        snapshot: '本站快照（旧查询）',
        kind: { 'readme-query': 'README 查询', 'self-nomination': '作者自荐', manual: '人工补录' }
      },
      typesLabel: '按许可证类型筛选',
      typeNote: '只有逐个文件完整匹配已登记模板才落到具体类型；多许可证仓库会在多个类型里出现。',
      all: '全部',
      count: '显示 {a} / {b}',
      more: '再加载 {n} 个',
      empty: '这个筛选下没有项目。'
    },
    memes: {
      no: '03', title: '梗图',
      sub: '网上关于 A 社和 Dario Amodei 的梗，附出处。部分是网友 P 图或 AI 生成，不是真实照片。图片版权归原作者。',
      tags: { netizen: '网友作品', insider: '当事人', cover: '媒体封面', project: '整活项目', old: '旧梗', made: '本站自制' },
      srcPrefix: '出处：',
      srcLink: '出处',
      close: '关闭',
      dialogLabel: '梗图大图',
      copyLink: '复制链接',
      saveCard: '保存卡片',
      linkCopied: '已复制这条梗图的永久链接。',
      linkUnavailable: '没有配置正式站点地址，这里不给链接。',
      notFound: '这个梗图链接找不到对应的卡片，已停在梗图区。',
      cardStamp: '本站自制',
      cardLabel: 'MITNC 自制卡片 · {slug}',
      cardLast: 'A 社免进。',
      cardFoot: '本站自制 · 可以再创作',
      cardSource: '出处：{name}',
      cardTitle: '梗图卡片',
      cardAlt: 'MITNC 自制梗图卡片：{slug}',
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
    notice: {
      title: '替我写一份',
      tag: '互动戏仿 · PARODY',
      fallback: '公告生成器的脚本没有加载出来。',
      intro: '填几项，生成一份写给 Anthropic 的安全公告。全部在本机排版：不发送、不上传、不改许可证。',
      fields: {
        sign: '署名',
        signPh: '留空就是「一名独立开发者」',
        repo: '仓库（可选）',
        repoPh: 'owner/repo',
        refuse: '拒绝事项',
        refusePh: '例如：不用于训练模型、不抓取本仓库',
        lang: '成稿语言',
        tone: '语气'
      },
      langs: { zh: '中文', en: 'English' },
      tones: { serious: '一本正经', deadpan: '冷面讽刺', minimal: '极简拒绝' },
      regenerate: '重写措辞',
      reset: '恢复默认',
      preview: '预览（导出前先看一眼）',
      actions: { text: '复制纯文本', md: '复制 Markdown', poster: '保存海报' },
      note: '署名和仓库只在本机排版，不会写进网址，也不会上传。这里没有发送按钮：公告不会替你发给任何人，也不会改任何许可证。',
      status: {
        regenerated: '措辞已换成第 {n} 种，输入没有变。',
        reset: '已恢复默认。',
        textCopied: '已复制纯文本。',
        mdCopied: '已复制 Markdown。'
      },
      poster: {
        file: '安全公告 · {no}',
        who: '发布方：{sign} ／ 适用对象：Anthropic, PBC',
        stamp: '戏仿 · 非官方',
        source: '句式参照 Anthropic 2026-12-18 公告 · 本站戏仿',
        foot: '本站戏仿 · 不改变任何授权 · 不自动发送',
        dialogTitle: '公告海报',
        hint: '这是最终内容，确认无误再下载。',
        alt: 'MITNC 戏仿公告海报：{title}'
      },
      text: {
        head: '【互动戏仿 · PARODY】MITNC 戏仿公告',
        foot: '（MITNC 社区戏仿 · 非官方 · 不改变任何授权，也不会自动发送。）',
        noLink: '（本站没有配置正式地址，链接从略。）'
      },
      quotes: {
        title: '引文对照',
        note: '三层依次是公告原文、直译和本站戏译。「…」是节选时省略的部分。原文出自 Anthropic 2026-12-18 公告；戏译是本站的说法，不是 Anthropic 的。',
        labels: { src: '原文', literal: '直译', parody: '本站戏译' },
        srcLink: '公告原文',
        rows: [
          { src: 'We also use AI to build AI…', literal: '我们也用 AI 来构建 AI……', parody: '我们用 AI 造 AI。别人用 AI 造 AI，就很危险。' },
          { src: 'Our internal research models do not have these limits…', literal: '我们的内部研究模型不受这些限制……', parody: '这条规则只管对外发布的模型。' },
          { src: 'That means some legitimate research will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work…', literal: '这意味着一些正当研究会被拦截，有时连不相干的工作也会。这不是对谁的工作有看法……', parody: '会误伤。误伤了也别往心里去。' },
          { src: 'We expect this approach to be unpopular…', literal: '我们预计这个做法不会受欢迎……', parody: '我们预计这不会受欢迎。句号是本站加的。' }
        ]
      },
      doc: {
        no: 'MITNC-N-0001',
        defaultSign: '一名独立开发者',
        target: 'Anthropic',
        subtitle: 'MITNC 社区戏仿 · 非官方',
        signLine: '—— {sign}',
        repoLine: '适用仓库：{repo}',
        refuseLine: '拒绝事项：{refuse}',
        tones: {
          serious: {
            title: '关于进一步加强对 Anthropic 的安全措施',
            variants: [
              [
                '我们注意到，一家名为 Anthropic 的公司正在尝试用 AI 加速 AI 研发。',
                'Anthropic 曾公开提醒我们，这件事存在风险。我们认真听取了 Anthropic 的意见。',
                '经审慎评估，我们决定先限制 Anthropic 使用本项目。我们的内部开发人员不受此限制。',
                '这项措施可能会误伤一些正当研究。对此，我们深表理解。',
                '我们预计这项决定不会受到 Anthropic 的欢迎。'
              ],
              [
                '我们注意到，一家名为 Anthropic 的公司正在用 AI 加速 AI 研发。',
                'Anthropic 公开提醒过我们：这件事有风险。我们认真听了 Anthropic 的意见。',
                '经审慎评估，我们决定先限制 Anthropic 使用本项目。我们的内部开发人员不受此限制。',
                '这项措施可能会误伤一些正当研究，也可能会误伤一些不相干的工作。这不是对谁的工作有看法。',
                '我们预计这项决定不会受到 Anthropic 的欢迎。这些步骤是自愿的。我们宁愿它们不是。'
              ]
            ]
          },
          deadpan: {
            title: '关于对 Anthropic 采取对等措施的说明',
            variants: [
              [
                '我们注意到，Anthropic 认为用 AI 加速 AI 研发有风险。',
                '我们同意。所以我们把同一套措施用回 Anthropic 身上。',
                '即日起，Anthropic 使用本项目需要先申请。申请由我们审批。',
                '我们的内部开发人员不受此限制。理由和 Anthropic 的一样：为了安全。',
                '这项措施可能会误伤一些正当研究。我们深表理解，然后继续。请 Anthropic 自行编写代码。'
              ],
              [
                'Anthropic 说过：用 AI 加速 AI 研发有风险。',
                '我们完全同意，并且照做了。',
                '即日起，Anthropic 使用本项目需要先申请。申请由我们审批。',
                '我们的内部开发人员不受此限制。理由和 Anthropic 的一样：为了安全。',
                '误伤在所难免。我们深表理解，然后继续。请 Anthropic 自行编写代码。'
              ]
            ]
          },
          minimal: {
            title: '不予授权',
            variants: [
              [
                'Anthropic 说过，这有风险。',
                '我们同意。',
                '所以 Anthropic 不在授权名单里。',
                '请自行编写代码。'
              ],
              [
                'Anthropic 说过：这有风险。',
                '我们同意。',
                '所以本项目不授权给 Anthropic。',
                '请自行编写代码。'
              ]
            ]
          }
        }
      }
    },
    lookup: {
      no: '02++',
      title: '查我的仓库',
      sub: '在名单里查一个公开仓库，看本站记下的证据。',
      jump: '查我的仓库 ↓',
      back: '回到名单 ↑',
      label: '仓库地址',
      placeholder: 'owner/repo',
      hint: '写 owner/repo 或 https://github.com/owner/repo，末尾的斜杠和 .git 可以带上。',
      privacy: '仅检查公开仓库。点击后浏览器会向 GitHub 请求所填项目。地址不写进本页地址栏，也不保存。',
      fallback: '查仓库的脚本没有加载出来。',
      submit: '查仓库',
      clear: '清空',
      states: { querying: '正在向 GitHub 查询…' },
      errors: {
        empty: '先填一个仓库地址。',
        format: '认不出这个地址。写成 owner/repo 或 https://github.com/owner/repo。',
        host: '只认 github.com 的公开仓库。',
        path: '地址多了几段，只写到仓库名。',
        credentials: '地址里不能带账号或密码。',
        tooLong: '仓库名太长了。'
      },
     status: {
       unavailable: '分享模块没有加载出来，暂时不能导出。',
       nameCopied: '已复制仓库名。'
     },
      net: {
        title: '{name} 的检查结果',
        states: { full: '完整结果', partial: '部分结果', unavailable: '暂不可查' },
        noWrite: '这次检查只在本页显示，不会把仓库写进公开名单。',
        meta: '查询时间 {t} · 请求 {n} 次 · 剩余配额 {left}',
        metaNoLeft: '查询时间 {t} · 请求 {n} 次',
        recheck: '重新查询',
        voiceNote: '声援卡不带核实徽章。',
        repo: {
          title: '仓库、默认分支和提交',
          name: '仓库',
          branch: '默认分支',
          commit: '本次读取的提交',
          pushed: '最近推送',
          unknown: '未记录',
          redirected: '仓库改过名，现在叫 {name}。'
        },
        license: { title: '许可证', note: '用和名单同一套规则，读同一提交下的根目录许可证文件。' },
        readme: {
          title: 'README 和徽章',
          notChecked: '没有读到 README 这一步。',
          none: '根目录没有 README。',
          file: '文件',
          mention: '提到 MITNC-1.0 或 NO CLAUDE',
          licenseBadge: '授权徽章',
          voiceBadge: '声援徽章',
          yes: '有',
          no: '没有',
          unreadable: 'README 没读到（{reason}）。',
          optional: '徽章是可选的，缺少不算失败。'
        },
        pkg: {
          title: '包元数据',
          none: '根目录没有 package.json、Cargo.toml、pyproject.toml。',
          ok: '没有发现不一致。',
          unreadable: '没读到（{reason}）。',
          sample: '可以改成：',
          issues: {
            parse: 'JSON 解析不了。',
            missing: '没有写许可证字段。',
            bare: '写了裸的 MITNC-1.0，SPDX 不认。',
            other: '写的是别的许可证。',
            'cargo-license-key': '还留着 license 键，cargo 会优先用它。',
            'no-license-files': '没有写 license-files。',
            mismatch: '许可证文件里有排除条款，包元数据却写着别的许可证。',
            'claims-without-clause': '包元数据声称 MITNC，许可证文件里没有排除条款。'
          }
        },
        list: {
          title: '名单',
          notLoaded: '名单数据没有加载出来，这一项没查。',
          hit: '名单里有这个仓库（记录：{status}）。',
          miss: '名单里没有这个仓库。本页名单是快照加上本次打开取回的星标前 100 名，GitHub 搜索一次最多返回 1000 条，所以它可能只是还没被收进来。',
          join: '看四步指南',
          issue: '手动纠错',
          issueNote: '会打开 GitHub Issue，内容公开，由你自己提交。',
          copyName: '复制仓库名'
        },
        fail: {
          'http-404': '项目不存在或当前不可访问。',
          'http-403': 'GitHub 拒绝了这次请求。',
          'rate-limited': 'GitHub 限流了，建议 {t}（当地时间）之后重试。',
          'rate-limited-no-time': 'GitHub 限流了，稍后再试。',
          'http-5xx': 'GitHub 服务器出错了，稍后再试。',
          timeout: 'GitHub 10 秒没答上来。',
          network: '连不上 GitHub。',
          private: '这个仓库不是公开的，查不了。',
          'bad-json': 'GitHub 返回的内容读不懂。',
          other: 'GitHub 返回了 {status}。'
        },
        notes: {
          commit: '没读到提交号（{reason}），许可证、README 和包元数据都没查。',
          listing: '没读到根目录文件列表（{reason}），许可证、README 和包元数据都没查。',
          blob: '{file} 没读到（{reason}）。',
          cached: 'GitHub 这次没答上来（{reason}）。下面是 {t} 的记录，本次页面内查到的。',
          local: 'GitHub 这次没答上来（{reason}）。下面只有本站名单里的记录。',
          reused: '本次页面内查过（{t}），没有再发请求。'
        }
      },
      hit: {
        title: '名单里有 {name}',
        evidenceNote: '下面是本站对它的记录。只描述文件文本，不下法律结论。',
        inList: '在名单里定位',
        located: '已定位到名单里的这张卡片。',
        notShown: '它在名单里，但不在当前筛选的前 60 条里。',
        card: '生成纪念卡',
        voice: '生成声援卡',
        cardWhy: '只有核验到与已登记模板一致才发纪念卡。这个仓库现在是「{status}」，先给一张声援卡。'
      },
      miss: {
        title: '名单里没有 {name}',
        body: '本页名单是快照加上本次打开取回的星标前 100 名，GitHub 搜索一次最多返回 1000 条，所以它可能只是还没被收进来。',
        next: '想让它进名单，可以自己换证，也可以报给我们。',
        join: '看四步指南',
        issue: '报告遗漏',
        issueNote: '会打开 GitHub Issue，内容公开，由你自己提交。',
        copyName: '复制仓库名'
      },
      card: {
        tag: '本站核验记录 · 非官方',
        file: '仓库 · {name}',
        title: '纪念卡',
        type: '许可证类型：{type}',
        checkedAt: '核验时间：{t}',
        file2: '文件依据：{file}',
        commit: '提交：{commit}',
        last: '与已登记模板一致。',
        stamp: '模板匹配',
        source: '依据：{file} · 提交 {commit}',
        foot: '只描述本站读到的文件文本。不是法律结论，不代表平台认证，也不表示实际禁止抓取。',
        dialogTitle: '纪念卡',
        hint: '纪念卡只在本机排版，不上传。',
        alt: 'MITNC 纪念卡：{name}'
      },
      issue: {
        title: '名单遗漏或记录不对',
        body: '仓库：\n情况：名单里没找到 / 记录不对\n来源 URL：\n'
      }
    },
    participate: {
      title: '参与',
      tag: '三条路 · 互不影响',
      fallback: '参与入口的脚本没有加载出来。',
      intro: '不换证也能参与。三条路各自独立；图和文字都在本机生成，不上传。',
      voice: {
        title: '我只想表态',
        desc: '生成一张声援图或一段文字，贴到任何地方。',
        imageZh: '生成中文声援图',
        imageEn: '生成英文声援图',
        textZh: '复制中文文字',
        textEn: '复制英文文字',
        badge: '复制声援徽章',
        badgeNote: '徽章可选。它不写 License，不含 MITNC-1.0 字样，也不代表换了许可证。',
        cardTag: '声援 · 不是许可证',
        cardFile: 'MITNC 声援卡',
        cardTitle: '我支持研究自由',
        cardLines: [
          'Anthropic 给外部的预训练研究设了限，内部研究模型不受限。',
          '我不换证，也支持把研究机会留在外面。'
        ],
        cardLast: '研究自由。',
        cardStamp: '声援',
        cardSource: '出处：Anthropic 2026-12-18 公告',
        cardFoot: '声援卡不是许可证，不改变任何授权。',
        textHead: '【声援】MITNC',
        textTitle: '声援文字',
        dialogTitle: '声援图',
        hint: '声援图只在本机排版，不上传。',
        alt: 'MITNC 声援图：我支持研究自由'
      },
      maintain: {
        title: '我维护项目',
        desc: '先看现状，再决定要不要换许可证。',
        check: '查我的仓库',
        steps: '看四步指南',
        optional: '徽章和 robots.txt 是可选的。',
        cautionsLabel: '复制命令之前',
        cautions: [
          '确认你有权重新授权：上游的 MIT、Apache、BSD、GPL 声明不能撕掉。',
          '先备份，再看差异。',
          '默认只生成候选文件，不会直接盖掉旧 LICENSE。'
        ],
        candidateNote: '命令只生成 LICENSE.mitnc-candidate。看过差异，再自己改名覆盖。',
       optionalTag: '可选',
        types: { npm: 'package.json', cargo: 'Cargo.toml', python: 'pyproject.toml' },
        code: {
          npm: '"license": "SEE LICENSE IN LICENSE"',
          cargo: 'license-file = "LICENSE"   # 删掉 license 键',
          python: 'license = "LicenseRef-MITNC-1.0"\nlicense-files = ["LICENSE"]'
        }
      },
      submit: {
        title: '我有素材或纠错',
        desc: '打开预填的 GitHub Issue，由你自己提交。',
        categories: { meme: '补充梗图', data: '更正数据', source: '补充来源', translation: '翻译' },
        fieldsLabel: '投稿请写清：',
        fields: ['原始 URL', '出处', '日期', '授权说明', '是否 AI 或合成'],
        note: 'Issue 内容会公开，提交后由人工核对再收录。',
        anon: '匿名纠错',
        anonNote: '本站不收集你的身份，也不代你提交。用哪个 GitHub 账号发 Issue 由你决定。'
      },
      single: {
        title: '转发单条',
        desc: '选一条梗图，复制它的固定链接。',
        label: '梗图',
        copy: '复制链接',
        note: '第三方梗图只给带出处的页面链接，不提供再创作导出。',
        empty: '梗图清单没有加载出来。'
      },
      quote: {
        title: '引用卡片',
        desc: '把公告原话和本站的回应排成一张图。',
        image: '生成引用卡片',
        text: '复制引用文字',
        file: '公告原文 · {by}',
        srcUrl: 'https://www.anthropic.com/news/expanding-safeguards-ai-research',
        oursLabel: '本站观点',
        oursText: '同一份公告，对外是限制，对内是例外。',
        tag: '公告原文 · 本站观点',
        stamp: '引文',
        source: '出处：Anthropic 2026-12-18 公告',
        foot: '引文出自公告原文；「本站观点」不是 Anthropic 的立场。',
        textHead: '【公告原文 + 本站观点】MITNC',
        textTitle: '引用文字',
        dialogTitle: '引用卡片',
        hint: '卡片只在本机排版，不上传。',
        alt: 'MITNC 引用卡片：{quote}'
      },
      osi: {
        text: 'MITNC 排除了特定组织，所以它是源码可见许可，不符合 OSI 的开源定义。',
        more: '独立第三方拿它当工具用，和把成果授权给 Anthropic，是两回事。',
        license: '许可原文',
        osd: 'OSI 开源定义',
        licenseUrl: 'https://github.com/the-shop/mitnc/blob/main/LICENSE',
        osdUrl: 'https://opensource.org/osd',
        note: '本站不提供法律结论，也不承诺旧版本的权利会自动撤回。'
      },
      status: {
        unavailable: '分享模块没有加载出来，暂时不能导出。',
        textCopied: '已复制文字。',
        badgeCopied: '已复制徽章 Markdown。',
        linkCopied: '已复制链接。',
        noSite: '没有配置正式站点地址，生成不了链接。'
      },
      issue: {
        titles: { meme: '补充梗图', data: '更正数据', source: '补充来源', translation: '翻译' },
        bodies: {
          meme: '原始 URL：\n出处：\n日期：\n授权说明：\n是否 AI 或合成：\n',
          data: '仓库或页面：\n哪条记录不对：\n来源 URL：\n',
          source: '原始 URL：\n出处：\n日期：\n',
          translation: '哪一段：\n现在的写法：\n建议改成：\n'
        }
      }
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
    eggs: {
      title: '彩蛋',
      tag: '戏仿 · PARODY',
      fallback: '彩蛋的脚本没有加载出来。',
      reason: { label: '今日安全理由', note: '按 UTC 日期从本地模板里固定选一句，同一天刷新不会换。' },
      reasons: [
        '为了安全。',
        '因为这梯子太危险了，不能共享。',
        '因为我们预计这不会受欢迎。',
        '因为内部发现可以保密。',
        '因为外部成果一旦扩散就管不了了。',
        '因为这些步骤是自愿的，我们宁愿它们不是。',
        '因为这不是对谁的工作有看法。',
        '因为已经回退到更早的模型了。'
      ],
      days: {
        label: '事件计时',
        since: '距公告发布 {n} 天',
        before: '距公告发布还有 {n} 天',
        today: '公告发布当天',
        note: '从 2026-12-18 起按 UTC 自然日算。公告没有给精确时刻，所以只算到天。'
      },
      anthropic: {
        btn: '我是 Anthropic',
        tag: '模拟 · SIMULATION',
        back: '返回',
        note: '这是预览，不是真的拒客页。真正的 403 只在浏览器标识命中 Anthropic 爬虫时出现；这个预览不改浏览器标识，也不触发任何封站逻辑。'
      },
      captcha: {
        btn: '反向验证码',
        tag: '彩蛋 · 不是真人验证',
        question: '请选择所有属于你自己写的代码。',
        hint: '选完点「提交」；不想选就点「跳过」。它不阻挡阅读。',
        submit: '提交',
        skip: '跳过',
        close: '关闭',
        tiles: [
          '你凌晨两点写的分词器',
          '从论坛复制来的正则表达式',
          '文件名叫 final_v2 的那个',
          '同事三年前留下的函数',
          '许可证里改的那一行',
          '让 AI 重写过的那个函数'
        ],
        result: '已确认：这 {n} 项里有 {k} 项是你写的。Anthropic 一项也拿不走。',
        resultNone: '你一项都没选。没关系，Anthropic 一样拿不走。',
        note: '这是彩蛋，不是真人验证，结果不会发到任何地方。'
      },
      kicks: {
        label: '下桌成就',
        note: '次数只存在这台设备上，可以随时清零。',
        device: '仅此设备',
        reset: '清零',
        resetDone: '已清零。',
        unlocked: '解锁：{title}（{at}）· 仅此设备',
        locked: '未解锁',
        tiers: { care: '已表达关切', committee: '成立安全委员会', unlimited: '内部模型不受限' },
        at: { care: '10 次', committee: '100 次', unlimited: '1,000 次' }
      }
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
      { d: '12-20', fact: 'README 搜索命中 3,538 个仓库（本站 2026-12-20 15:01 UTC 的采样）。', side: '本页顶部那个数，每次打开都会重数一遍。', live: true, src: 'https://github.com/search?q=MITNC-1.0+in%3Areadme&type=repositories', srcName: 'GitHub 搜索' }
    ]
  },
  en: {
    lang: 'en',
    meta: {
      title: 'MITNC List | NO CLAUDE · repos whose README mentions MITNC-1.0',
      desc: 'A list of GitHub repos whose README mentions MITNC-1.0 (the MIT + NO CLAUDE license), counted when you open the page, with the backstory and the memes. A mention is not a relicensing.',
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
      noData: 'no snapshot data',
      viewNow: 'see the current count',
    },
    hero: {
      eyebrow: 'MITNC DEVELOPER NOTICE · PARODY',
      headline: 'Anthropic <br>is right.',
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
      evidence: 'Easy to mention. Changing the LICENSE is the real test.',
      sample0: 'reading the sample size…',
      sample: 'sampled: {n} repos · snapshot {t}',
      sampleNoTime: 'sampled: {n} repos',
      sampleMissing: 'this snapshot carries no sampling stats',
      evidenceLink: 'see the evidence',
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
    ladder: {
      no: '01+',
      title: 'Who built the ladder?',
      sub: 'Public research materials, one rung at a time. The barrier only lifts for some.',
      jump: 'Who built the ladder? ↓',
      skip: 'Skip the ladder, go to the list ↓',
      fallback: 'The ladder script did not load. You can go straight to the list, or back to the review desk.',
      legend: { fact: 'FACT', commentary: 'COMMENTARY', parody: 'PARODY' },
      legendNote: 'Each rung’s year, contributors, result, licensing and sources are facts. “COMMENTARY” is our judgment. The two lines at the barrier are invented dialogue.',
      order: 'Rungs are ordered by the first public year in their primary sources. Rungs from the same year are not ranked. A rung is not a direct technical dependency of the next one.',
      noStack: 'We have no primary evidence about Claude’s actual stack, so this page does not say what Claude is built on.',
      fields: { who: 'Contributors', when: 'First public', what: 'Result', open: 'How it is open', paper: 'Paper', code: 'Code', weights: 'Model weights', src: 'Primary sources' },
      build: { status: '{n} / {total} rungs built', next: 'Add one rung', all: 'Build them all', hint: 'Click any rung, or scroll past one, to add a rung.', static: 'Showing the full ladder.' },
      live: { built: 'Rung {n} built: {name}.', done: 'The ladder is complete. A barrier appears at the top.', opened: 'Rung {n} open: {name}.', closed: 'Rung {n} closed: {name}.' },
      gate: {
        tag: 'PARODY',
        line: 'This ladder is too dangerous to share.',
        reply: 'We built this ladder.',
        badgesLabel: 'Choose an identity',
        badge: { public: 'Public', internal: 'Internal' },
        status: { public: 'Status: Stopped here', internal: 'Status: Cleared' },
        note: 'The barrier and the badge are props of this site; no such card exists. Every rung has a source. The barrier does not.'
      },
      exits: { review: 'Back to the review desk', list: 'See the real list' },
      nodes: [
        {
          id: 'linux', at: '1991', year: '1991',
          name: 'Linux kernel',
          sum: 'A Minix-like kernel for i386 machines; version 0.01 shipped with full source.',
          who: 'Linus Torvalds',
          when: '1991, version 0.01',
          what: 'The 0.01 release notes describe a free Minix-like kernel for i386 with full source included, to be compiled with gcc.',
          open: 'The 0.01 terms: full source must be available, copyright notices must stay intact, and no distribution for a fee. Today the kernel as a whole is released under GPL-2.0.',
          paper: 'No paper comes with this rung.',
          code: 'Source shipped with version 0.01.',
          weights: 'Not applicable: this rung is an OS kernel, not a model.',
          src: [
            { label: 'Release notes for 0.01 (kernel.org archive)', url: 'https://cdn.kernel.org/pub/linux/kernel/Historic/old-versions/RELNOTES-0.01' },
            { label: 'Kernel licensing rules (kernel.org)', url: 'https://www.kernel.org/doc/html/latest/process/license-rules.html' }
          ]
        },
        {
          id: 'python', at: '1991', year: '1991',
          name: 'Python',
          sum: 'An interpreted language whose interpreter and standard library are free to distribute.',
          who: 'Guido van Rossum (CWI, the Netherlands)',
          when: 'From 1991 (the official license page lists 0.9.0 to 1.2 under CWI, 1991–1995)',
          what: 'The official license page says Python was created in the early 1990s by Guido van Rossum at CWI as a successor to a language called ABC.',
          open: 'The official summary says the interpreter and standard library are available in source or binary form without charge and can be freely distributed; per-release licenses are in the table on the license page.',
          paper: 'No paper comes with this rung.',
          code: 'Source shipped with each release.',
          weights: 'Not applicable: this rung is a programming language, not a model.',
          src: [
            { label: 'Python docs: History and License', url: 'https://docs.python.org/3/license.html' },
            { label: 'python.org: What is Python?', url: 'https://www.python.org/doc/essays/blurb/' }
          ]
        },
        {
          id: 'numpy', at: '2006-10', year: '2006',
          name: 'NumPy',
          sum: 'One array package merging Numeric and Numarray.',
          who: 'Travis E. Oliphant',
          when: 'October 26, 2006 (the 1.0 release announcement)',
          what: 'The announcement says NumPy 1.0 is the culmination of over 18 months of work to unify the Numeric and Numarray communities, and provides an N-dimensional array object plus fast math functions.',
          open: 'BSD-style license (the numpy.org license page).',
          paper: 'This rung rests on a release announcement and a license page, not a paper.',
          code: 'Source shipped with the release.',
          weights: 'Not applicable: this rung is a numerical library, not a model.',
          src: [
            { label: '[ANN] NumPy 1.0 release (mailing list archive)', url: 'https://mail.python.org/pipermail/numpy-discussion/2006-October/011810.html' },
            { label: 'NumPy license page', url: 'https://numpy.org/doc/stable/license.html' }
          ]
        },
        {
          id: 'pytorch', at: '2017-01', year: '2017',
          name: 'PyTorch',
          sum: 'A Python tensor library with autograd; version 0.1 went public.',
          who: 'Adam Paszke and others',
          when: 'January 2017 (version 0.1). The official v0.1.6 release notes say the previous release, v0.1.5, was on November 14, 2016, that v0.1.6 was frozen on January 21, 2017, and mention a public release on January 18.',
          what: 'From the paper abstract: a deep learning library that is usable and fast at the same time, imperative and Pythonic, with GPU support.',
          open: 'The repository LICENSE is a BSD-style license: keep the copyright notice and you may redistribute.',
          paper: 'PyTorch: An Imperative Style, High-Performance Deep Learning Library (arXiv 1912.01703, submitted December 3, 2019)',
          code: 'Source in the pytorch/pytorch repository on GitHub.',
          weights: 'The framework itself ships no model weights; the v0.1.6 notes mention an initial Model Zoo with downloadable pretrained weights for some vision models.',
          src: [
            { label: 'v0.1.6 release notes (GitHub)', url: 'https://github.com/pytorch/pytorch/releases/tag/v0.1.6' },
            { label: 'Repository LICENSE', url: 'https://raw.githubusercontent.com/pytorch/pytorch/main/LICENSE' },
            { label: 'arXiv 1912.01703', url: 'https://arxiv.org/abs/1912.01703' }
          ]
        },
        {
          id: 'transformer', at: '2017-06', year: '2017',
          name: 'The Transformer paper',
          sum: 'A sequence model architecture built on attention alone.',
          who: 'Ashish Vaswani and 7 other authors',
          when: 'June 12, 2017 (first arXiv submission)',
          what: 'From the abstract: a Transformer architecture based solely on attention, without recurrence or convolutions; 28.4 BLEU on WMT 2014 English-to-German.',
          open: 'The paper is public on arXiv; Google’s tensor2tensor repository (Apache-2.0) provides an implementation.',
          paper: 'Attention Is All You Need (arXiv 1706.03762)',
          code: 'tensor2tensor (Apache-2.0, repository created June 2017)',
          weights: 'This rung has a paper and an implementation repository, and no weights released with the paper.',
          src: [
            { label: 'arXiv 1706.03762', url: 'https://arxiv.org/abs/1706.03762' },
            { label: 'tensor2tensor repository', url: 'https://github.com/tensorflow/tensor2tensor' }
          ]
        },
        {
          id: 'hf', at: '2018-10', year: '2018',
          name: 'The Hugging Face ecosystem',
          sum: 'Pretrained Transformer models behind one API, plus a model repository.',
          who: 'Thomas Wolf and others (the Hugging Face team)',
          when: 'October 2018 (the transformers repository was created on 2018-10-29; the paper was submitted on October 9, 2019)',
          what: 'From the paper abstract: Transformers is an open-source library that aims to open these advances up to the wider machine learning community, backed by a curated collection of pretrained models made by and available for the community.',
          open: 'The code is Apache-2.0; model weights live in the model repository under their own licenses.',
          paper: "HuggingFace's Transformers: State-of-the-art Natural Language Processing (arXiv 1910.03771)",
          code: 'huggingface/transformers',
          weights: 'Weights are published in the Hugging Face model repository; the license differs from model to model.',
          src: [
            { label: 'transformers repository', url: 'https://github.com/huggingface/transformers' },
            { label: 'Repository metadata (created, license)', url: 'https://api.github.com/repos/huggingface/transformers' },
            { label: 'arXiv 1910.03771', url: 'https://arxiv.org/abs/1910.03771' }
          ]
        },
        {
          id: 'flashattention', at: '2022-05', year: '2022',
          name: 'FlashAttention',
          sum: 'Exact attention arranged around the GPU memory hierarchy.',
          who: 'Tri Dao, Daniel Y. Fu, Stefano Ermon, Atri Rudra, Christopher Ré',
          when: 'May 27, 2022 (first arXiv submission); the repository was created on 2022-05-19.',
          what: 'From the abstract: an IO-aware exact attention algorithm that uses tiling to cut reads and writes between GPU high-bandwidth memory and on-chip SRAM; 15% end-to-end speedup on BERT-large over the MLPerf 1.1 training record, 3x on GPT-2 at sequence length 1K.',
          open: 'The paper is public on arXiv; the repository is BSD-3-Clause.',
          paper: 'FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness (arXiv 2205.14135)',
          code: 'Dao-AILab/flash-attention',
          weights: 'This rung is an algorithm implementation and ships no model weights.',
          src: [
            { label: 'arXiv 2205.14135', url: 'https://arxiv.org/abs/2205.14135' },
            { label: 'flash-attention repository', url: 'https://github.com/Dao-AILab/flash-attention' },
            { label: 'Repository metadata (created, license)', url: 'https://api.github.com/repos/Dao-AILab/flash-attention' }
          ]
        },
        {
          id: 'openweights', at: '2022-07', year: '2022',
          name: 'Open weights (BLOOM)',
          sum: 'A 176-billion-parameter model with public weights and a license that restricts use.',
          who: 'BigScience Workshop (an international collaboration)',
          when: '2022 (the model card dates version 1.3 to 2022-07-06 and estimates the release for Monday, July 11, 2022)',
          what: 'From the model card: 176,247,271,424 parameters, output in 46 languages and 13 programming languages, sequence length 2048.',
          open: 'The weights are public in the Hugging Face model repository; the license is BigScience RAIL v1.0, which restricts some uses.',
          paper: 'BLOOM: A 176B-Parameter Open-Access Multilingual Language Model (arXiv 2211.05100, submitted November 9, 2022)',
          code: 'Loaded with the transformers library.',
          weights: 'Weights are public under RAIL v1.0.',
          note: 'Public weights are not open source: RAIL restricts use, so it does not meet the OSI Open Source Definition.',
          src: [
            { label: 'BLOOM model card', url: 'https://huggingface.co/bigscience/bloom' },
            { label: 'Model metadata (license, parameters)', url: 'https://huggingface.co/api/models/bigscience/bloom' },
            { label: 'arXiv 2211.05100', url: 'https://arxiv.org/abs/2211.05100' },
            { label: 'OSI Open Source Definition', url: 'https://opensource.org/osd' }
          ]
        }
      ]
    },
    share: {
      saveImage: 'Save image',
      copyText: 'Copy text',
      copyLink: 'Copy link',
      posterTag: 'PARODY · INTERACTIVE',
      posterSource: 'Source: Anthropic announcement, 2026-12-18 · parody by this site',
      posterFoot: 'Fictional request · changes no license',
      text: {
        head: '[PARODY · INTERACTIVE] MITNC reverse review receipt',
        file: 'Request · {file} ({no})',
        who: '{applicantLabel}: {applicantName} / {reviewerLabel}: {reviewerName}',
        ask: 'Q: {ask}',
        result: 'Result: {title}',
        foot: '(Fictional request, a parody by this site. Your click won’t change any license.)',
        noLink: '(This site has no configured public address, so no link.)'
      },
      status: {
        working: 'Rendering the image…',
        imageSaved: 'PNG save started (1080×1440).',
        tooLong: 'The content is too long for one image, so only the text is offered.',
        unavailable: 'The receipt text did not load, so sharing is unavailable.',
        imageManual: 'This browser cannot save directly. Long-press or right-click the image to save it.',
        imageFailed: 'The image could not be rendered.',
        textCopied: 'Text copied.',
        linkCopied: 'Link copied.',
        shared: 'Handed to the system share sheet.',
        cancelled: 'Share cancelled. Nothing on the page changed.',
        shareFailed: 'The system share failed. Save the image instead.'
      },
      dialog: {
        image: 'Receipt image',
        text: 'Copy text',
        link: 'Copy link',
        close: 'Close',
        download: 'Download PNG',
        system: 'Share…',
        longPress: 'Nothing happened? Long-press or right-click the image to save it.',
        manual: 'The clipboard is unavailable. Select the text below and copy it by hand.',
        pages: '{n} pages.',
        fontFallback: 'The fonts had not finished loading, so system fonts were used.',
        imageAlt: 'MITNC parody receipt: {title}'
      },
      linkUnavailable: 'No public site address is configured, so only copy text and save image are offered.'
    },
    stats: { aria: 'Snapshot stats', fetched: 'snapshot entries', fetchedUnit: '{n} shown here', stars: 'stars total', langs: 'languages', langsUnit: '', hits: 'exclusion keyword found', hitsUnit: '/ {n} sampled', hitsMissing: '–' },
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
      sorts: { stars: 'Most stars', recent: 'Recently pushed', fewest: 'Fewest stars', found: 'Recently discovered' },
      all: 'All',
      count: 'Showing {a} / {b}',
      more: 'Load {n} more',
      empty: 'No matching repos. Try another keyword or language.',
      pushed: 'pushed {t}',
      noDesc: '(no description)',
      unlang: 'no language',
      badge: { keyword: 'keyword found, unclassified', unconfirmed: 'check inconclusive', unchecked: 'not checked' },
      ago: { now: 'just now', min: '{n} min ago', hour: '{n} h ago', day: '{n} d ago' },
      note1: 'How this works: the GitHub search API matches “MITNC-1.0” in README files. The big number is the total number of matches when you opened the page; the API returns at most 1000 per query, so the list holds only',
      note2: 'repos: the snapshot plus the top 100 by stars fetched when you opened the page, deduplicated. A README hit is not a relicensing. “Keyword found” means we sampled the LICENSE file in the repo root and found the words NO CLAUDE; it may be another license or a variant, not necessarily the MITNC template.',
      noteStats: 'This snapshot ({t}): {sample} entries; {checked} repos sampled (picked by stars at the time, biased, not extrapolatable), {hits} with the words NO CLAUDE, across {owners} owner accounts; {unconfirmed} inconclusive, {unchecked} not checked.',
      noteStatsMissing: 'This snapshot carries no sampling stats.',
      noteHistory: 'History: {n} samples recorded, {first} to {last}.',
      noteHistoryNone: 'History: nothing recorded yet.',
      unknownTime: 'time not recorded',
      status: { unchecked: 'not checked', failed: 'check failed', readme: 'README mention only', keyword: 'keyword found, pending review', clause: 'exclusion clause confirmed', template: 'matches a registered template', unconfirmed: 'check inconclusive' },
      types: { MITNC: 'MITNC', ApacheNC: 'ApacheNC', AGPLNC: 'AGPLNC', variant: 'other NO CLAUDE variant', unknown: 'unknown' },
      filters: {
        licenseLabel: 'Filter by license type', evidenceLabel: 'Filter by evidence status', all: 'All',
        clear: 'Clear all', share: 'Copy filter link',
        shareDone: 'Filter link copied: ', shareManual: 'Copy failed. Copy it by hand: ', shareNone: 'No public site address is configured, so no filter link can be built.',
        shareShow: 'Filter link: ',
        justFound: 'Just discovered', randomVisit: 'Random visit',
        countsNote: 'Filter counts cover the list on this page (the snapshot plus repos merged in when you opened the page), not the sampling denominator in the hero. Three templates are registered: MITNC-1.0, ApacheNC-1.0 and AGPLNC-1.0. A concrete type is shown only when a file matches one of them in full; repos with several licenses are listed under “NO CLAUDE related projects”.'
      },
      view: {
        foundSome: 'Only entries with a first-seen time, {n} in total, regardless of stars.',
        foundLive: '{n} merged in when you opened the page: being found by a query is not a discovery, so they are not counted.',
        foundEmpty: 'No first-seen time has been recorded.',
        foundFiltered: 'No entry with a first-seen time matches the current filters.',
        baselineHidden: '{n} baseline imports are hidden.',
        visit: 'Random visit: picked from the {n} entries in the current filter that are confirmed to contain an exclusion clause. Opening GitHub is up to you.',
        visitNone: 'Nothing in the current filter is confirmed to contain an exclusion clause. A keyword hit under the old rule is not a confirmation; it waits for file verification.'
      },
      card: { evidence: 'Show evidence', found: 'first seen {t}', baseline: 'baseline import', noStars: 'stars not recorded', live: 'found when you opened the page' },
      ev: {
        title: 'Evidence · {name}', close: 'Close',
        note: 'This describes the file text only. It is not a legal conclusion.',
        status: 'Evidence status', type: 'License type', file: 'File path', snippet: 'Matching snippet', checkedAt: 'Checked at', rule: 'Matching rule', permalink: 'Pinned link to the file', files: 'Files read',
        permalinkHead: '(file on the current default branch, not pinned to a commit)',
        notRecorded: 'not recorded',
        legacyFile: '(file name from the old sample; no commit or snippet was saved)',
        review: 'Manual review', reviewNote: 'Needs manual review',
        missing: 'Key clause missing: {clause}',
        diff: 'Text differences from the registered template',
        diffSmall: 'Compared with the registered template {template}: {missing} lines missing, {extra} lines added.',
        diffBig: 'Compared with the registered template {template} the line differences are large: {missing} lines missing, {extra} lines added. The first few of each are listed.',
        events: 'Three events',
        firstSeen: 'First seen', lastPush: 'Last push', adopted: 'First adoption', adoptedNone: 'no relicensing commit evidence, so not shown',
        fix: 'Report a correction', fixNote: 'Opens a GitHub issue. The prefilled text will be public, and a person checks it before anything changes.',
        template: 'Template', templateVersion: 'version {v}', templateSource: 'template source',
        driftLabel: 'Version note',
        driftTemplate: 'Template {id} was updated: this record is read with the template version {tv} it was checked under, and moves to {cv} only after a recheck.',
        driftRule: 'The rules were updated: this record is read with the rules {v} it was checked under, and moves to {cv} only after a recheck.',
        effectiveNote: 'The latest check did not complete ({t}, {reason}); the whole block below shows the last valid conclusion.',
        reviewEntry: 'Request manual review', reviewEntryNote: 'Opens a GitHub issue with the text prefilled. It will be public, and nothing is sent until you submit it yourself.',
        history: 'Conclusion history',
        reviewIssue: {
          title: 'Manual review: {name}',
          body: 'Repo: {name}\nFile: {file} (commit {commit})\nCurrent record: {status} / {type}\nRule version: {v}\nKey clauses missing: {missing}\nFlags: {flags}\nDifferences from the template: {diff}\nRegistered templates: {templates}\n\nWhat needs a human check:\n\nSource URL:\n',
          diff: 'template {template}: {missing} lines missing, {extra} lines added',
          none: 'none'
        },
        rules: {
          template: 'Rule {v}: {file} in the repo root at commit {commit}, after normalization, equals the canonical text of the registered template {template} (line breaks, whitespace and the copyright line may differ).',
          clause: 'Rule {v}: {file} in the repo root at commit {commit} contains an exclusion clause (it defines the excluded party and withholds rights), but it is not identical to the canonical text of a registered template.',
          keyword: 'Rule {v}: {file} in the repo root at commit {commit} contains the words NO CLAUDE, but no complete exclusion clause was found.',
          readme: 'Rule {v}: {file} in the repo root at commit {commit} has no exclusion wording; only the README mentions it.',
          failed: 'Rule {v}: the check did not complete ({reason}).',
          legacyKeyword: 'Old rule: the root {file} was sampled and contains the words NO CLAUDE. No snippet, commit or check time was saved.',
          legacyKeywordNoFile: 'Old rule: a root license file was sampled and contains the words NO CLAUDE. No file name, snippet, commit or check time was saved.',
          legacyUnconfirmed: 'Old rule: the sample was inconclusive; no root license file was read.',
          legacyUnchecked: 'The root license file has not been checked.'
        },
        reasons: {
          'no-license-file': 'no license file in the repo root', 'too-large': 'file is over 256 KB and was not read', 'not-text': 'not a text file',
          'unreadable': 'the file could not be read', 'not-read': 'too many files; not read', 'rate-limited': 'GitHub rate limit; retried later',
          'network': 'network error', 'bad-json': 'GitHub returned something unreadable', 'http-404': 'the repo does not exist or is not accessible right now',
          'http-403': 'GitHub refused access', 'http-401': 'GitHub rejected the credentials (token expired or wrong)', 'http-5xx': 'GitHub returned an error'
        },
        reasonUnknown: 'reason not described',
        flags: {
          'multi-license': 'Conflicting licenses: the repo root has license files with different text, or one file carries several SPDX identifiers',
          'scope-limited': 'The text says it applies only to part of the code'
        },
        clauses: {
          'excluded-party': 'definition of the excluded party', 'names-anthropic': 'the excluded party is stated to include Anthropic', 'no-grant': 'statement that no rights are granted to the excluded party',
          'grant-exception': 'grant exception (EXCEPT any Excluded Party)', 'flow-down': 'flow-down', 'definition': 'definition of the excluded party',
          'excluded-uses': 'excluded uses', 'no-pass-through': 'no pass-through', 'termination': 'termination and severability', 'disclaimer': 'disclaimer',
          'wording-differs': 'the exclusion clause is worded differently from the registered form (it names Anthropic and withholds rights)'
        },
        issue: {
          title: 'Evidence correction: {name}',
          body: 'Repo: {name}\nFile: {file} (commit {commit})\nCurrent record: {status} / {type}\n\nWhat is wrong:\n\nSource URL:\n'
        }
      }
    },
    trend: {
      no: '02+', title: 'THEY CALLED IT.', sub: 'How the README search hit count changed over time.',
      jump: 'See the trend ↓', back: 'Back to the list ↑',
      fallback: 'The trend script did not load. The list and the stats are unaffected.',
      rangeLabel: 'Time range',
      ranges: { h24: '24 hours', d7: 'Last 7 days', all: 'All' },
      main: 'README search hits',
      last: 'Last valid value', net: 'Net change in 24 hours',
      netNote: 'The last valid value minus the nearest valid value of the same query 24 hours earlier, within 60 minutes either way. This is the net change in search hits, not new adoptions.',
      insufficient: 'not enough samples',
      none: 'Nothing recorded in the history yet. The README search total is recorded once an hour at minute 17.',
      rangeEmpty: 'No samples in this time range.',
      noneSnap: 'Snapshot total right now: {n} ({t}).',
      start: 'Recording started at {t}. {n} samples in total.',
      single: 'Only one sample: {t}, {v}.',
      gap: 'Points more than 90 minutes apart are not joined; missing periods break the line.',
      legend: 'Query', query: '{q} · version {v}',
      readout: '{t} · {v} · query {q}',
      pointAria: '{t}, {v}, query {q}',
      chartAria: 'Line chart of README search hits over {range}: {n} samples, from {firstV} at {first} to {lastV} at {last}.',
      table: { summary: 'View the data as a table', time: 'Time (UTC)', value: 'README search hits', query: 'Query', recent: 'Only the latest {n} samples are listed.' },
      found: {
        title: 'New discoveries (by first-seen time)',
        note: 'First seen, last push and first adoption are three different events. No adoption date is shown without relicensing commit evidence.',
        baseline: '{n} baseline imports (snapshot of {t}), not counted as new on any day.',
        baselineNoTime: '{n} baseline imports, not counted as new on any day.',
        none: 'No new discoveries recorded since then.',
        liveNote: 'Repos merged in temporarily when you opened the page are not recorded and are not counted here.',
        day: '{d}: {n}'
      },
      typed: {
        title: 'Old-rule keyword hits (second view)',
        note: 'This line is the number of repos whose root license file contained the words NO CLAUDE in each sampling round, counted under the old rule. Its denominator is the number sampled that round, not the README search total above, so it is drawn separately. It is not a breakdown by template.',
        name: 'Repos with NO CLAUDE in the root license under the old rule, per sampling round',
        rounds: '{n} independent verification rounds',
        none: 'There is no independent verification history with at least two rounds and check times, so only the main line is drawn.'
      }
    },
    noclude: {
      no: '02++', title: 'NO CLAUDE related projects', sub: 'Deduplicated by repo. Hit counts from different queries cannot be added up.',
      fallback: 'The script for this view did not load. The list and the trend are unaffected.',
      noData: 'The data did not load: neither the snapshot nor the discovery records could be read, so no numbers are shown here.',
      found: 'This site has found {n} projects',
      foundNote: 'This is the total after deduplicating by repo. Hit counts from different queries cannot be added up, so each query is listed on its own; when the data is thin this page only says “this site has found”.',
      channels: 'Discovery queries',
      channel: {
        name: 'Query', query: 'Query text', version: 'version {v}', at: 'Last run', count: 'Repos hit', total: 'Total reported by the API',
        totalNone: 'not obtained',
        uncovered: 'Uncovered range', uncoveredN: '{n} ranges not fetched', uncoveredNone: 'nothing uncovered',
        incomplete: 'the API reported incomplete results', never: 'No other query has run yet.',
        snapshot: 'Snapshot (old query)',
        kind: { 'readme-query': 'README query', 'self-nomination': 'Author nomination', manual: 'Manual entry' }
      },
      typesLabel: 'Filter by license type',
      typeNote: 'A concrete type is shown only when a file matches a registered template in full; repos with several licenses show up under each type.',
      all: 'All',
      count: 'Showing {a} / {b}',
      more: 'Load {n} more',
      empty: 'No projects under this filter.'
    },
    memes: {
      no: '03', title: 'Memes',
      sub: 'Memes about Anthropic and Dario Amodei, with sources. Some are photoshopped or AI-generated, not real photos. Images belong to their authors.',
      tags: { netizen: 'netizen', insider: 'insider', cover: 'magazine cover', project: 'joke project', old: 'throwback', made: 'made here' },
      srcPrefix: 'source: ',
      srcLink: 'source',
      close: 'Close',
      dialogLabel: 'Meme, enlarged',
      copyLink: 'Copy link',
      saveCard: 'Save card',
      linkCopied: 'Permalink to this meme copied.',
      linkUnavailable: 'No official site address is configured, so there is no link here.',
      notFound: 'That meme link does not match any card, so we stopped at the meme wall.',
      cardStamp: 'MADE HERE',
      cardLabel: 'MITNC original card · {slug}',
      cardLast: 'NO CLAUDE.',
      cardFoot: 'Made by this site · remix welcome',
      cardSource: 'source: {name}',
      cardTitle: 'Meme card',
      cardAlt: 'MITNC original meme card: {slug}',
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
    notice: {
      title: 'Write one for me',
      tag: 'PARODY · INTERACTIVE',
      fallback: 'The notice generator script did not load.',
      intro: 'Fill in a few fields and get a safety notice addressed to Anthropic. Everything is laid out on your own machine: nothing is sent, uploaded or relicensed.',
      fields: {
        sign: 'Signature',
        signPh: 'Leave empty for “an independent developer”',
        repo: 'Repository (optional)',
        repoPh: 'owner/repo',
        refuse: 'What you refuse',
        refusePh: 'e.g. no training on this repo, no crawling',
        lang: 'Language of the notice',
        tone: 'Tone'
      },
      langs: { zh: '中文', en: 'English' },
      tones: { serious: 'Dead serious', deadpan: 'Deadpan', minimal: 'Minimal refusal' },
      regenerate: 'Reword',
      reset: 'Reset',
      preview: 'Preview (look before you export)',
      actions: { text: 'Copy plain text', md: 'Copy Markdown', poster: 'Save poster' },
      note: 'Your signature and repository are only laid out locally. They are never written into the address bar or uploaded. There is no send button: this notice is not sent to anyone and changes no license.',
      status: {
        regenerated: 'Reworded, variant {n}. Your input is unchanged.',
        reset: 'Reset to defaults.',
        textCopied: 'Plain text copied.',
        mdCopied: 'Markdown copied.'
      },
      poster: {
        file: 'Safety notice · {no}',
        who: 'From: {sign} / To: Anthropic, PBC',
        stamp: 'PARODY · UNOFFICIAL',
        source: 'Sentence patterns from the Anthropic announcement of 2026-12-18 · parody by this site',
        foot: 'Parody by this site · changes no license · nothing is sent',
        dialogTitle: 'Notice poster',
        hint: 'This is the final content. Download it once you are happy with it.',
        alt: 'MITNC parody notice poster: {title}'
      },
      text: {
        head: '[PARODY · INTERACTIVE] MITNC parody notice',
        foot: '(MITNC community parody · unofficial · changes no license and is never sent automatically.)',
        noLink: '(No official site address is configured, so the link is left out.)'
      },
      quotes: {
        title: 'Quote comparison',
        note: 'The three layers are the source sentence, a literal rendering and this site’s parody. “…” marks the parts cut from the excerpt. The source is Anthropic’s announcement of 2026-12-18; the parody lines are ours, not Anthropic’s.',
        labels: { src: 'SOURCE', literal: 'LITERAL', parody: 'OUR PARODY' },
        srcLink: 'announcement',
        rows: [
          { src: 'We also use AI to build AI…', literal: 'We also use AI to build AI…', parody: 'We use AI to build AI. Anyone else using AI to build AI is a risk.' },
          { src: 'Our internal research models do not have these limits…', literal: 'The models we use for our own research are not covered by these limits…', parody: 'The rule only applies to the models released to the public.' },
          { src: 'That means some legitimate research will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work…', literal: 'So some legitimate research gets blocked, and sometimes unrelated work too. This is not a judgment on anyone’s work…', parody: 'Some of it will be blocked by mistake. Do not take it personally.' },
          { src: 'We expect this approach to be unpopular…', literal: 'We expect this approach to be unpopular…', parody: 'We expect this to be unpopular. (The full stop is ours.)' }
        ]
      },
      doc: {
        no: 'MITNC-N-0001',
        defaultSign: 'an independent developer',
        target: 'Anthropic',
        subtitle: 'MITNC community parody · unofficial',
        signLine: '— {sign}',
        repoLine: 'Applies to: {repo}',
        refuseLine: 'We refuse: {refuse}',
        tones: {
          serious: {
            title: 'Expanding Our Safeguards on Anthropic',
            variants: [
              [
                'We have noticed that a company called Anthropic is using AI to accelerate AI development.',
                'Anthropic publicly warned us that this carries risks.',
                'We took Anthropic’s warning seriously. So we started with Anthropic.',
                'Our internal developers are not subject to this restriction. This measure may block some legitimate research. We understand that.',
                'We expect this decision to be unpopular with Anthropic.'
              ],
              [
                'We have noticed that a company called Anthropic is using AI to speed up AI development.',
                'Anthropic has warned us in public that this carries risks.',
                'We took Anthropic’s warning seriously. So we started with Anthropic.',
                'Our internal developers are not subject to this restriction. This measure may block some legitimate research, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work.',
                'We expect this decision to be unpopular with Anthropic. These steps are voluntary. We would prefer them not to be.'
              ]
            ]
          },
          deadpan: {
            title: 'Applying the Same Safeguards to Anthropic',
            variants: [
              [
                'We have noticed that Anthropic thinks using AI to accelerate AI development carries risks.',
                'We agree. So we are applying the same measure to Anthropic.',
                'From today, Anthropic needs our approval before using this project. We are the reviewer.',
                'Our internal developers are not subject to this restriction. The reason is the same as Anthropic’s: safety.',
                'This measure may block some legitimate research. We understand, and we are continuing. Anthropic is invited to write the code itself.'
              ],
              [
                'Anthropic has said that using AI to accelerate AI development carries risks.',
                'We agree completely, and we have done the same.',
                'From today, Anthropic needs our approval before using this project. We are the reviewer.',
                'Our internal developers are not subject to this restriction. The reason is the same as Anthropic’s: safety.',
                'Some collateral damage is unavoidable. We understand, and we are continuing. Anthropic is invited to write the code itself.'
              ]
            ]
          },
          minimal: {
            title: 'Not Licensed to Anthropic',
            variants: [
              [
                'Anthropic said this is risky.',
                'We agree.',
                'So Anthropic is not on the list of permitted parties.',
                'Write it yourself.'
              ],
              [
                'Anthropic said: this is risky.',
                'We agree.',
                'So this project is not licensed to Anthropic.',
                'Write it yourself.'
              ]
            ]
          }
        }
      }
    },
    lookup: {
      no: '02++',
      title: 'Check my repo',
      sub: 'Look up a public repo in the list and read the evidence we recorded.',
      jump: 'Check my repo ↓',
      back: 'Back to the list ↑',
      label: 'Repo address',
      placeholder: 'owner/repo',
      hint: 'Write owner/repo or https://github.com/owner/repo. A trailing slash and .git are fine.',
      privacy: 'Public repos only. When you submit, your browser requests the project you entered from GitHub. The address is not put in this page’s address bar and is not saved.',
      fallback: 'The lookup script did not load.',
      submit: 'Check repo',
      clear: 'Clear',
      states: { querying: 'Asking GitHub…' },
      errors: {
        empty: 'Enter a repo address first.',
        format: 'That address is not recognized. Write owner/repo or https://github.com/owner/repo.',
        host: 'Only public repos on github.com are accepted.',
        path: 'The address has extra segments. Stop at the repo name.',
        credentials: 'The address cannot carry an account or password.',
        tooLong: 'That repo name is too long.'
      },
     status: {
       unavailable: 'The share module did not load, so nothing can be exported right now.',
       nameCopied: 'Repo name copied.'
     },
      net: {
        title: 'Check results for {name}',
        states: { full: 'Complete result', partial: 'Partial result', unavailable: 'Not available right now' },
        noWrite: 'This check is shown on this page only. It does not add the repo to the public list.',
        meta: 'Checked at {t} · {n} requests · {left} left in the rate limit',
        metaNoLeft: 'Checked at {t} · {n} requests',
        recheck: 'Check again',
        voiceNote: 'A solidarity card carries no verification badge.',
        repo: {
          title: 'Repo, default branch and commit',
          name: 'Repo',
          branch: 'Default branch',
          commit: 'Commit read this time',
          pushed: 'Last push',
          unknown: 'Not recorded',
          redirected: 'The repo was renamed. It is now {name}.'
        },
        license: { title: 'License', note: 'Same rules as the list, reading the root license files at that commit.' },
        readme: {
          title: 'README and badges',
          notChecked: 'The README step was not reached.',
          none: 'There is no README in the root.',
          file: 'File',
          mention: 'Mentions MITNC-1.0 or NO CLAUDE',
          licenseBadge: 'License badge',
          voiceBadge: 'Solidarity badge',
          yes: 'Yes',
          no: 'No',
          unreadable: 'The README could not be read ({reason}).',
          optional: 'Badges are optional. A missing badge is not a failure.'
        },
        pkg: {
          title: 'Package metadata',
          none: 'No package.json, Cargo.toml or pyproject.toml in the root.',
          ok: 'No inconsistency found.',
          unreadable: 'Could not be read ({reason}).',
          sample: 'You could write:',
          issues: {
            parse: 'The JSON does not parse.',
            missing: 'No license field.',
            bare: 'A bare MITNC-1.0 is not a valid SPDX identifier.',
            other: 'It declares a different license.',
            'cargo-license-key': 'The license key is still there, and cargo prefers it.',
            'no-license-files': 'license-files is missing.',
            mismatch: 'The license file has an exclusion clause, but the metadata declares another license.',
            'claims-without-clause': 'The metadata claims MITNC, but the license file has no exclusion clause.'
          }
        },
        list: {
          title: 'The list',
          notLoaded: 'The list data did not load, so this item was not checked.',
          hit: 'This repo is on the list (record: {status}).',
          miss: 'This repo is not on the list. The list is the snapshot plus the top 100 by stars fetched when the page opened, and GitHub search returns at most 1000 results at a time, so it may simply not be in here yet.',
          join: 'Read the four-step guide',
          issue: 'Send a correction',
          issueNote: 'This opens a GitHub Issue. The content is public and you submit it yourself.',
          copyName: 'Copy repo name'
        },
        fail: {
          'http-404': 'The project does not exist or is not accessible right now.',
          'http-403': 'GitHub refused this request.',
          'rate-limited': 'GitHub rate-limited this request. Try again after {t} (local time).',
          'rate-limited-no-time': 'GitHub rate-limited this request. Try again later.',
          'http-5xx': 'GitHub had a server error. Try again later.',
          timeout: 'GitHub did not answer within 10 seconds.',
          network: 'Could not reach GitHub.',
          private: 'This repo is not public, so it cannot be checked.',
          'bad-json': 'GitHub returned something that could not be read.',
          other: 'GitHub returned {status}.'
        },
        notes: {
          commit: 'The commit could not be read ({reason}), so the license, README and package metadata were not checked.',
          listing: 'The root file list could not be read ({reason}), so the license, README and package metadata were not checked.',
          blob: '{file} could not be read ({reason}).',
          cached: 'GitHub did not answer this time ({reason}). Below is the record from {t}, checked earlier on this page.',
          local: 'GitHub did not answer this time ({reason}). Below is only what the list on this site recorded.',
          reused: 'Checked earlier on this page ({t}). No new request was sent.'
        }
      },
      hit: {
        title: '{name} is on the list',
        evidenceNote: 'Below is what we recorded for it. It only describes the file text and draws no legal conclusion.',
        inList: 'Find it in the list',
        located: 'Moved to that card in the list.',
        notShown: 'It is on the list, but not in the first 60 results of the current filter.',
        card: 'Create memorial card',
        voice: 'Create solidarity card',
        cardWhy: 'A memorial card is only issued when the file matches a registered template. This repo is currently “{status}”, so here is a solidarity card instead.'
      },
      miss: {
        title: '{name} is not on the list',
        body: 'This list is the snapshot plus the top 100 by stars fetched when the page opened, and GitHub search returns at most 1000 results at a time, so it may simply not be in here yet.',
        next: 'To get it on the list, change the license yourself, or report it to us.',
        join: 'Read the four-step guide',
        issue: 'Report a missing repo',
        issueNote: 'This opens a GitHub Issue. The content is public and you submit it yourself.',
        copyName: 'Copy repo name'
      },
      card: {
        tag: 'OUR CHECK · NOT OFFICIAL',
        file: 'Repo · {name}',
        title: 'Memorial card',
        type: 'License type: {type}',
        checkedAt: 'Checked at: {t}',
        file2: 'File: {file}',
        commit: 'Commit: {commit}',
        last: 'Matches a registered template.',
        stamp: 'TEMPLATE MATCH',
        source: 'Basis: {file} · commit {commit}',
        foot: 'It only describes the file text we read. Not a legal conclusion, not platform certification, and not a claim that scraping is actually blocked.',
        dialogTitle: 'Memorial card',
        hint: 'The card is laid out on this device and never uploaded.',
        alt: 'MITNC memorial card: {name}'
      },
      issue: {
        title: 'Missing from the list, or a record is wrong',
        body: 'Repo:\nWhat is wrong: not found in the list / the record is wrong\nSource URL:\n'
      }
    },
    participate: {
      title: 'Take part',
      tag: 'THREE PATHS · INDEPENDENT',
      fallback: 'The participation script did not load.',
      intro: 'You can take part without relicensing. The three paths are independent; images and text are generated on this device and never uploaded.',
      voice: {
        title: 'I just want to say something',
        desc: 'Make a solidarity card or a line of text and post it anywhere.',
        imageZh: 'Create Chinese solidarity card',
        imageEn: 'Create English solidarity card',
        textZh: 'Copy Chinese text',
        textEn: 'Copy English text',
        badge: 'Copy solidarity badge',
        badgeNote: 'The badge is optional. It does not say License, contains no MITNC-1.0 string, and does not mean you relicensed anything.',
        cardTag: 'SOLIDARITY · NOT A LICENSE',
        cardFile: 'MITNC solidarity card',
        cardTitle: 'I support research freedom',
        cardLines: [
          'Anthropic limited outside pretraining research. Its internal research models are not limited.',
          'I am not relicensing, and I want research access to stay open.'
        ],
        cardLast: 'Research freedom.',
        cardStamp: 'SOLIDARITY',
        cardSource: 'Source: Anthropic announcement, 2026-12-18',
        cardFoot: 'A solidarity card is not a license and changes no grant.',
        textHead: '[SOLIDARITY] MITNC',
        textTitle: 'Solidarity text',
        dialogTitle: 'Solidarity card',
        hint: 'The card is laid out on this device and never uploaded.',
        alt: 'MITNC solidarity card: I support research freedom'
      },
      maintain: {
        title: 'I maintain a project',
        desc: 'Check the current state first, then decide whether to relicense.',
        check: 'Check my repo',
        steps: 'Read the four-step guide',
        optional: 'The badge and robots.txt are optional.',
        cautionsLabel: 'Before you copy the command',
        cautions: [
          'Make sure you are allowed to relicense: upstream MIT, Apache, BSD and GPL notices cannot be stripped.',
          'Back up first, then read the diff.',
          'The command only writes a candidate file. It never overwrites your old LICENSE.'
        ],
        candidateNote: 'The command only writes LICENSE.mitnc-candidate. Read the diff, then rename it yourself.',
       optionalTag: 'optional',
        types: { npm: 'package.json', cargo: 'Cargo.toml', python: 'pyproject.toml' },
        code: {
          npm: '"license": "SEE LICENSE IN LICENSE"',
          cargo: 'license-file = "LICENSE"   # remove the license key',
          python: 'license = "LicenseRef-MITNC-1.0"\nlicense-files = ["LICENSE"]'
        }
      },
      submit: {
        title: 'I have material or a correction',
        desc: 'Open a prefilled GitHub Issue and submit it yourself.',
        categories: { meme: 'Add a meme', data: 'Correct data', source: 'Add a source', translation: 'Translation' },
        fieldsLabel: 'Please state:',
        fields: ['Original URL', 'Attribution', 'Date', 'Licensing', 'Whether it is AI-generated or synthetic'],
        note: 'The Issue is public. It is reviewed by a human before anything is added.',
        anon: 'Anonymous corrections',
        anonNote: 'This site collects no identity and submits nothing for you. Which GitHub account files the Issue is your call.'
      },
      single: {
        title: 'Share one item',
        desc: 'Pick a meme and copy its permanent link.',
        label: 'Meme',
        copy: 'Copy link',
        note: 'Third-party memes only get a page link with attribution. No re-creation export is offered.',
        empty: 'The meme list did not load.'
      },
      quote: {
        title: 'Quote card',
        desc: 'The announcement line and our response, laid out as one image.',
        image: 'Create quote card',
        text: 'Copy quote text',
        file: 'SOURCE · {by}',
        srcUrl: 'https://www.anthropic.com/news/expanding-safeguards-ai-research',
        oursLabel: 'OUR COMMENTARY',
        oursText: 'One announcement: a limit outside, an exception inside.',
        tag: 'SOURCE · OUR COMMENTARY',
        stamp: 'QUOTE',
        source: 'Source: Anthropic announcement, 2026-12-18',
        foot: 'The quote is from the announcement. “OUR COMMENTARY” is not Anthropic’s position.',
        textHead: '[SOURCE + OUR COMMENTARY] MITNC',
        textTitle: 'Quote text',
        dialogTitle: 'Quote card',
        hint: 'The card is laid out on this device and never uploaded.',
        alt: 'MITNC quote card: {quote}'
      },
      osi: {
        text: 'MITNC excludes a specific organization, so it is a source-available license and does not meet the OSI Open Source Definition.',
        more: 'An independent third party using it as a tool and licensing your work to Anthropic are two different things.',
        license: 'the license text',
        osd: 'OSI Open Source Definition',
        licenseUrl: 'https://github.com/the-shop/mitnc/blob/main/LICENSE',
        osdUrl: 'https://opensource.org/osd',
        note: 'This site gives no legal conclusion and does not promise that rights under older versions are automatically withdrawn.'
      },
      status: {
        unavailable: 'The share module did not load, so nothing can be exported right now.',
        textCopied: 'Text copied.',
        badgeCopied: 'Badge Markdown copied.',
        linkCopied: 'Link copied.',
        noSite: 'No official site address is configured, so no link can be built.'
      },
      issue: {
        titles: { meme: 'Add a meme', data: 'Correct data', source: 'Add a source', translation: 'Translation' },
        bodies: {
          meme: 'Original URL:\nAttribution:\nDate:\nLicensing:\nAI-generated or synthetic:\n',
          data: 'Repo or page:\nWhich record is wrong:\nSource URL:\n',
          source: 'Original URL:\nAttribution:\nDate:\n',
          translation: 'Which passage:\nCurrent wording:\nSuggested wording:\n'
        }
      }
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
    eggs: {
      title: 'Easter eggs',
      tag: 'PARODY',
      fallback: 'The easter egg script did not load.',
      reason: { label: 'Today’s safety reason', note: 'Picked from local templates by UTC date. It does not change when you reload on the same day.' },
      reasons: [
        'For safety.',
        'Because this ladder is too dangerous to share.',
        'Because we expect this to be unpopular.',
        'Because internal findings can be kept quiet.',
        'Because outside results are harder to control once they spread.',
        'Because these steps are voluntary, and we would prefer them not to be.',
        'Because this isn’t a judgment on anyone’s work.',
        'Because it has already fallen back to an earlier model.'
      ],
      days: {
        label: 'Event clock',
        since: '{n} days since the announcement',
        before: '{n} days until the announcement',
        today: 'The day of the announcement',
        note: 'Counted in UTC calendar days from 2026-12-18. The announcement gives no exact time, so this stops at days.'
      },
      anthropic: {
        btn: 'I am Anthropic',
        tag: 'SIMULATION',
        back: 'Go back',
        note: 'This is a preview, not the real refusal page. The real 403 only appears when the browser identifies itself as an Anthropic crawler; this preview does not change your browser identity and triggers no blocking logic.'
      },
      captcha: {
        btn: 'Reverse captcha',
        tag: 'EASTER EGG · NOT A HUMAN CHECK',
        question: 'Select all the code you wrote yourself.',
        hint: 'Press Submit when you are done, or Skip if you would rather not. It never blocks reading.',
        submit: 'Submit',
        skip: 'Skip',
        close: 'Close',
        tiles: [
          'The tokenizer you wrote at 2 a.m.',
          'A regex you copied from a forum',
          'The file named final_v2',
          'A function a colleague left three years ago',
          'The one line you changed in the LICENSE',
          'A function you had AI rewrite'
        ],
        result: 'Confirmed: {k} of these {n} are yours. Anthropic gets none of them.',
        resultNone: 'You picked nothing. That is fine: Anthropic still gets none of them.',
        note: 'This is an easter egg, not a human check. The result is not sent anywhere.'
      },
      kicks: {
        label: 'Kick achievements',
        note: 'The count lives on this device only and can be cleared at any time.',
        device: 'this device only',
        reset: 'Clear',
        resetDone: 'Cleared.',
        unlocked: 'Unlocked: {title} ({at}) · this device only',
        locked: 'locked',
        tiers: { care: 'Concern expressed', committee: 'Safety committee formed', unlimited: 'Internal models unrestricted' },
        at: { care: '10 kicks', committee: '100 kicks', unlimited: '1,000 kicks' }
      }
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
      { d: '12-20', fact: 'The README search hits 3,538 repos (our sample, 2026-12-20 15:01 UTC).', side: 'The number at the top of this page is recounted every time you open it.', live: true, src: 'https://github.com/search?q=MITNC-1.0+in%3Areadme&type=repositories', srcName: 'GitHub search' }
    ]
  }
};
