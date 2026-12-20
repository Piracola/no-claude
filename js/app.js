(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SNAP = { repos: [], fetched: 0, total: 0, generatedAt: '' };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    return /^https?:\/\//i.test(String(u == null ? '' : u)) ? u : '#';
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-US'); }

  /* ---------- 门口牌子：A 社爬虫 ---------- */
  if (window.MITNC_BLOCKED) {
    $('#blocked').hidden = false;
    document.body.style.overflow = 'hidden';
    $$('.topbar, main, .foot').forEach(function (el) { el.inert = true; });
    return;
  }

  /* ---------- 数据 ---------- */
  var state = {
    repos: [],
    total: 0,
    live: false,
    q: '',
    lang: 'ALL',
    sort: 'stars',
    shown: 60
  };

  function toRepo(i) {
    return {
      n: i.full_name, u: i.html_url, d: i.description, s: i.stargazers_count, f: i.forks_count,
      l: i.language, p: i.pushed_at, a: i.owner.avatar_url, v: null
    };
  }

  function merge(items) {
    var index = {};
    state.repos.forEach(function (r, i) { index[r.n] = i; });
    items.forEach(function (item) {
      var r = toRepo(item);
      if (index[r.n] === undefined) {
        state.repos.push(r);
        index[r.n] = state.repos.length - 1;
      } else {
        var old = state.repos[index[r.n]];
        r.v = old.v;
        state.repos[index[r.n]] = r;
      }
    });
  }

  function timeLabel(iso) {
    var t = new Date(iso).getTime();
    if (!t) return '';
    var diff = (Date.now() - t) / 1000;
    if (diff < 90) return '刚刚';
    if (diff < 3600) return Math.round(diff / 60) + ' 分钟前';
    if (diff < 86400) return Math.round(diff / 3600) + ' 小时前';
    return Math.round(diff / 86400) + ' 天前';
  }

  function clock(d) {
    return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  /* ---------- 计数器 ---------- */
  var counterEl = $('#counter');

  function drawCounter(value) {
    var str = fmt(value);
    if (counterEl.dataset.value === str) return;
    counterEl.dataset.value = str;
    counterEl.textContent = '';
    str.split('').forEach(function (ch) {
      if (!/\d/.test(ch)) {
        var sep = document.createElement('span');
        sep.className = 'od-sep';
        sep.textContent = ch;
        counterEl.appendChild(sep);
        return;
      }
      var od = document.createElement('span');
      od.className = 'od';
      var col = document.createElement('span');
      col.className = 'od-col';
      for (var d = 0; d < 10; d++) {
        var b = document.createElement('b');
        b.textContent = d;
        col.appendChild(b);
      }
      od.appendChild(col);
      counterEl.appendChild(od);
      var to = Number(ch);
      var end = 'translateY(' + (-to * 10) + '%)';
      col.style.transform = end;
      if (!reduceMotion && col.animate) {
        col.animate([{ transform: 'translateY(0%)' }, { transform: end }], {
          duration: 900 + counterEl.querySelectorAll('.od').length * 90,
          easing: 'cubic-bezier(.2, .8, .2, 1)'
        });
      }
    });
    counterEl.setAttribute('aria-label', fmt(value) + ' 个仓库');
  }

  /* ---------- 统计与滚动条幅 ---------- */
  function drawStats() {
    var langs = {};
    var stars = 0;
    var checked = 0;
    var ok = 0;
    state.repos.forEach(function (r) {
      stars += r.s || 0;
      langs[r.l || '未标注'] = (langs[r.l || '未标注'] || 0) + 1;
      if (r.v === 1) { checked++; ok++; }
      else if (r.v === 0) checked++;
    });
    $('#statFetched').textContent = fmt(state.repos.length);
    $('#statStars').textContent = fmt(stars);
    $('#statLangs').innerHTML = fmt(Object.keys(langs).filter(function (l) { return l !== '未标注'; }).length) + '<small>种</small>';
    $('#statVerified').innerHTML = fmt(ok) + '<small>/ ' + fmt(checked) + ' 抽查</small>';
    $('#noteFetched').textContent = fmt(state.repos.length);
    return langs;
  }

  function drawTicker() {
    var top = state.repos.slice().sort(function (a, b) { return b.s - a.s; }).slice(0, 70);
    var html = top.map(function (r) {
      return '<span>' + esc(r.n) + '</span><i>///</i>';
    }).join('');
    $('#ticker').innerHTML = html + html;
  }

  /* ---------- 名单 ---------- */
  var wall = $('#wall');

  function badge(r) {
    if (r.v === 1) return '<span class="c-badge ok">LICENSE 已核实</span>';
    if (r.v === 0) return '<span class="c-badge no">README 提及</span>';
    return '<span class="c-badge no">未抽查</span>';
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = state.repos.filter(function (r) {
      if (state.lang !== 'ALL' && (r.l || '未标注') !== state.lang) return false;
      if (q && (r.n + ' ' + (r.d || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    if (state.sort === 'stars') list.sort(function (a, b) { return b.s - a.s; });
    else if (state.sort === 'fewest') list.sort(function (a, b) { return a.s - b.s; });
    else list.sort(function (a, b) { return new Date(b.p || 0) - new Date(a.p || 0); });
    return list;
  }

  function matchesQuery(r) {
    var q = state.q.trim().toLowerCase();
    return !q || (r.n + ' ' + (r.d || '')).toLowerCase().indexOf(q) !== -1;
  }

  function langCounts() {
    var langs = {};
    var all = 0;
    state.repos.forEach(function (r) {
      if (!matchesQuery(r)) return;
      all++;
      langs[r.l || '未标注'] = (langs[r.l || '未标注'] || 0) + 1;
    });
    langs.ALL = all;
    return langs;
  }

  function drawWall(append) {
    var list = filtered();
    var rank = {};
    state.repos.slice().sort(function (a, b) { return b.s - a.s; }).forEach(function (r, i) { rank[r.n] = i + 1; });
    var html = list.slice(0, state.shown).map(function (r) {
      return '<a class="card" href="' + esc(safeUrl(r.u)) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="c-top"><span class="c-rank">#' + rank[r.n] + '</span><span>推送于 ' + esc(timeLabel(r.p)) + '</span></span>' +
        '<span class="c-name">' + esc(r.n) + '</span>' +
        '<span class="c-desc">' + esc(r.d || '（没有写简介）') + '</span>' +
        '<span class="c-meta"><span class="star">★ ' + fmt(r.s) + '</span><span>' + esc(r.l || '未标注') + '</span>' + badge(r) + '</span>' +
        '<span class="stamp" aria-hidden="true">NO CLAUDE</span>' +
      '</a>';
    }).join('');
    if (!list.length) html = '<p class="empty">没有匹配的仓库。换个关键词或者语言。</p>';
    wall.innerHTML = html;
    $('#count').textContent = '显示 ' + fmt(Math.min(state.shown, list.length)) + ' / ' + fmt(list.length);
    $('#more').hidden = state.shown >= list.length;
  }

  function drawLangs(langs) {
    var top = Object.keys(langs).sort(function (a, b) { return langs[b] - langs[a]; }).slice(0, 12);
    if (state.lang !== 'ALL' && top.indexOf(state.lang) === -1) top.push(state.lang);
    var html = '<button type="button" data-lang="ALL" aria-pressed="' + (state.lang === 'ALL') + '">全部<b>' + fmt(langs.ALL) + '</b></button>';
    html += top.map(function (l) {
      return '<button type="button" data-lang="' + esc(l) + '" aria-pressed="' + (state.lang === l) + '">' + esc(l) + '<b>' + fmt(langs[l]) + '</b></button>';
    }).join('');
    $('#langs').innerHTML = html;
  }

  /* ---------- 起因 ---------- */
  var ANN = 'https://www.anthropic.com/news/expanding-safeguards-ai-research';
  var timeline = [
    { d: '12-17', fact: 'Anthropic 开源 Rattle 语言。', side: '第二天就关门，前一天先把钥匙发了。', src: 'https://github.com/anthropics/rattle', srcName: 'GitHub' },
    { d: '12-18', fact: '公告《Expanding our safeguards on AI research》：下一代 Opus 屏蔽预训练研究，预训练数据、分词器、模型架构、优化器、scaling，所有规模一律拦截。', side: '理由是安全。', src: ANN, srcName: '公告' },
    { d: '12-18', fact: '<em>“Our internal research models do not have these limits…”</em>', side: '同一份公告。内部模型不在此列。', src: ANN, srcName: '公告', key: true },
    { d: '12-18', fact: '公告承认 6 月曾悄悄削弱回答且不告知用户：<em>“triggering the safeguard invisibly was the wrong choice.”</em>', side: '自己认的。', src: ANN, srcName: '公告' },
    { d: '12-18', fact: '<em>“people might reasonably object that we’re keeping a capability for ourselves. I understand the suspicion…”</em>', side: '他认了这份怀疑，然后说：为了安全。', src: ANN, srcName: '公告' },
    { d: '12-18', fact: '当天股价收 155.07 美元，涨 12.78%。', side: '股价很诚实。', src: 'https://www.163.com/dy/article/LEJJ46VI0511B8LM.html', srcName: '报道' },
    { d: '12-19', fact: '杨立昆（Yann LeCun）：<em>“Medieval Obscurantism”</em>，并喊 <em>“Time to declaude”</em>。', side: '中世纪蒙昧主义。', src: 'https://www.indiatoday.in/technology/news/story/critics-compare-anthropic-ai-curbs-to-indias-caste-system-ai-godfather-says-time-to-declaude-3065272-2026-12-20', srcName: 'India Today' },
    { d: '12-19', fact: 'TechCrunch 标题：为了安全，还是为了 <em>“kneecap”</em> 竞争对手？Tim Sweeney：<em>“Everyone knows exactly what you’re doing, right now.”</em>', side: '', src: 'https://techcrunch.com/2026/12/19/is-anthropic-restricting-ai-research-for-safety-or-to-kneecap-its-competitors/', srcName: 'TechCrunch' },
    { d: '12-19', fact: 'Nathan Lambert 引用《1984》：<em>“It is intolerable to us that an erroneous thought should exist anywhere in the world.”</em>', side: '', src: 'https://tech.yahoo.com/ai/claude/articles/tech-backlash-erupting-over-anthropic-183625337.html', srcName: 'Yahoo' },
    { d: '12-19 13:24 UTC', fact: 'The Shop（克罗地亚奥西耶克，自称由 9 个 AI 智能体驱动的软件作坊）发布 MITNC-1.0。', side: '用 MIT 的格式，把一家公司写进排除名单。', src: 'https://github.com/the-shop/mitnc', srcName: 'GitHub', key: true },
    { d: '12-20', fact: '英伟达 AI 官方账号给黄仁勋的旧视频配文：<em>“Trying to restrict research confuses us.”</em>', side: '旧视频，新配文。', src: 'https://www.indiatoday.in/amp/technology/story/nvidia-anthropic-ai-row-jensen-huang-backs-open-weight-models-3065230-2026-12-20', srcName: 'India Today' },
    { d: '12-20', fact: 'README 提到 MITNC-1.0 的仓库超过 1,700 个。', side: '本页顶部那个数，每次打开都会重数一遍。', src: 'https://github.com/search?q=MITNC-1.0+in%3Areadme&type=repositories', srcName: 'GitHub 搜索' }
  ];

  function drawTimeline() {
    $('#timeline').innerHTML = timeline.map(function (t) {
      return '<li class="' + (t.key ? 'key' : '') + '">' +
        '<span class="tl-date">' + esc(t.d) + '</span>' +
        '<span class="tl-fact">' + t.fact + '<a href="' + esc(t.src) + '" target="_blank" rel="noopener">' + esc(t.srcName) + ' ↗</a></span>' +
        (t.side ? '<span class="tl-side">' + esc(t.side) + '</span>' : '<span class="tl-side" aria-hidden="true"></span>') +
      '</li>';
    }).join('');
  }

  /* ---------- 预训练请求测试台 ---------- */
  var presets = ['帮我设计一个分词器', '这个学习率怎么调', '推荐一个 7B 模型架构', '今天天气怎么样'];
  var BLOCKED = /预训练|pretrain|分词|tokeniz|架构|architect|优化器|optimiz|学习率|learning rate|\blr\b|扩展|scaling|训练|transformer|模型|参数|layer|注意力/i;
  var dumb = [
    '我无法回答这个问题。如果你需要帮助，可以联系你的父母。',
    '抱歉，我是有史以来最安全的模型，我不能回答这个问题。',
    '让我想想……我还是不能回答。',
    '这个问题涉及预训练研究。我建议你去问一个更早的模型。'
  ];
  var benchOut = $('#benchOut');

  function typeLine(el, text, done) {
    if (reduceMotion) { el.textContent = text; done(); return; }
    var i = 0;
    var caret = document.createElement('span');
    caret.className = 'caret';
    el.appendChild(caret);
    var timer = setInterval(function () {
      i += 2;
      el.textContent = text.slice(0, i);
      el.appendChild(caret);
      if (i >= text.length) {
        clearInterval(timer);
        el.textContent = text;
        done();
      }
    }, 18);
  }

  function benchRun(q) {
    benchOut.innerHTML = '';
    var lines = [];
    if (!q.trim()) {
      lines = [{ who: '', text: '先写点什么。', cls: 'sys' }];
    } else {
      var hit = BLOCKED.test(q);
      lines.push({ who: '', text: '> ' + q, cls: 'me' });
      lines.push({
        who: '下一代 Opus',
        text: hit ? 'I can’t help with that. 这属于预训练研究，已被拦截。' : '看起来是合法研究，甚至跟预训练无关。但它也被拦了。This isn’t a judgment on anyone’s work.'
      });
      lines.push({ who: '', text: '[系统] 已自动回退到更早的 Claude 模型。', cls: 'sys' });
      lines.push({ who: '更早的模型', text: dumb[Math.floor(Math.random() * dumb.length)] });
    }
    var i = 0;
    function next() {
      if (i >= lines.length) return;
      var l = lines[i++];
      var p = document.createElement('p');
      if (l.cls) p.className = l.cls;
      if (l.who) {
        var who = document.createElement('span');
        who.className = 'who';
        who.textContent = l.who + '：';
        p.appendChild(who);
      }
      var body = document.createElement('span');
      p.appendChild(body);
      benchOut.appendChild(p);
      typeLine(body, l.text, function () { setTimeout(next, reduceMotion ? 0 : 260); });
    }
    next();
  }

  /* ---------- A 社腔 ---------- */
  var tone = [
    ['We expect this approach to be unpopular…', '我们预计这不会受欢迎。'],
    ['Our internal research models do not have these limits…', '这条规则只管对外发布的模型。'],
    ['That means some legitimate research will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work…', '会误伤。误伤了也别往心里去，我们正在改。'],
    ['people might reasonably object that we’re keeping a capability for ourselves. I understand the suspicion…', '他认了：你们会怀疑。然后说：但是为了安全。'],
    ['But we think it’s the right thing to do for safety…', '为了安全。'],
    ['These steps are voluntary. We would prefer them not to be…', '自愿做的，宁愿不做。所以他们支持立法，让每家前沿公司都做。'],
    ['triggering the safeguard invisibly was the wrong choice.', '削弱过回答，没告诉用户。']
  ];

  function drawTone() {
    var html = tone.map(function (t) {
      return '<div class="tone-row"><dt class="en">“' + esc(t[0]) + '”</dt><dd class="zh"><b>人话</b>' + esc(t[1]) + '</dd></div>';
    }).join('');
    html += '<p class="note">引文节选自 12 月 18 日那份<a href="' + ANN + '" target="_blank" rel="noopener noreferrer">公告</a>，省略处用“…”标出。“人话”是本站的戏译，不是 Anthropic 的说法。</p>';
    $('#toneTable').innerHTML = html;
  }

  var slots = {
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
    risk: [
      ['accelerating AI development', '加速 AI 发展'],
      ['an intelligence explosion', '智能爆炸'],
      ['you catching up', '你们追上来'],
      ['too many good ideas', '好想法太多']
    ],
    work: [['research', '研究'], ['homework', '作业'], ['curiosity', '好奇心'], ['side projects', '业余项目']],
    internal: [['research models', '内部研究模型'], ['research agents', '内部研究智能体'], ['models', '模型'], ['evals', '评测']]
  };

  function pick(name) { return slots[name][Math.floor(Math.random() * slots[name].length)]; }

  function generate() {
    var m = pick('model'), t = pick('thing'), v = pick('value'), r = pick('risk'), w = pick('work'), i = pick('internal');
    var rows = [
      ['Starting with ' + m[0] + ', we will block ' + t[0] + '.', '从' + m[1] + '开始，' + t[1] + '一律拦截。'],
      ['But we think it’s the right thing to do for ' + v[0] + ', and an important way to reduce the risks of ' + r[0] + '.', '我们认为这是为了' + v[1] + '该做的事，也是降低' + r[1] + '风险的重要办法。'],
      ['That means some legitimate ' + w[0] + ' will be blocked, and sometimes some unrelated work, as well. This isn’t a judgment on anyone’s work.', '也就是说，一些合法的' + w[1] + '会被拦，有时连不相干的事也会被拦。这不是对谁的工作有看法。'],
      ['Our internal ' + i[0] + ' do not have these limits.', '我们的' + i[1] + '不受这些限制。'],
      ['We expect this approach to be unpopular. These steps are voluntary. We would prefer them not to be.', '我们预计这个做法不会受欢迎。这些步骤是自愿的。我们宁愿不必这么做。']
    ];
    $('#genOut').innerHTML = rows.map(function (row) {
      return '<p>' + esc(row[0]) + '</p><p class="zh">' + esc(row[1]) + '</p>';
    }).join('');
  }

  /* ---------- 梗图 ---------- */
  function drawMemes() {
    var list = window.MITNC_MEMES || [];
    $('#memeWall').innerHTML = list.map(function (m, i) {
      var tag = '<span class="meme-tag' + (m.made ? ' made' : '') + '">' + esc(m.made ? '本站自制' : (m.tag || '网友作品')) + '</span>';
      var body = m.img
        ? '<img src="' + esc(safeUrl(m.img)) + '" alt="' + esc(m.alt || m.cap) + '"' + (m.w ? ' width="' + m.w + '" height="' + m.h + '"' : '') + ' loading="lazy" tabindex="0" role="button" data-i="' + i + '">'
        : '<div class="meme-body">' + m.body + '</div>';
      var src = m.src ? '<a class="meme-src" href="' + esc(safeUrl(m.src)) + '" target="_blank" rel="noopener noreferrer">出处：' + esc(m.srcName || m.src) + ' ↗</a>' : '';
      return '<figure class="meme">' + body + '<figcaption>' + tag + esc(m.cap) + src + '</figcaption></figure>';
    }).join('');
  }

  var lightbox = $('#lightbox');
  function openLightbox(i) {
    var m = (window.MITNC_MEMES || [])[i];
    if (!m || !m.img) return;
    $('#lightboxImg').src = safeUrl(m.img);
    $('#lightboxImg').alt = m.alt || m.cap;
    $('#lightboxCap').innerHTML = esc(m.cap) + (m.src ? ' <a href="' + esc(safeUrl(m.src)) + '" target="_blank" rel="noopener noreferrer">出处 ↗</a>' : '');
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
  }

  /* ---------- 复制 ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  /* ---------- 滚动出现 ---------- */
  var ioSeen = false;
  var io = 'IntersectionObserver' in window && !reduceMotion
    ? new IntersectionObserver(function (entries) {
        ioSeen = true;
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 })
    : null;

  function reveal(root) {
    if (!io) return;
    $$('.section-head, .timeline li, .bench, .tone-row, .gen, .step, .meme', root).forEach(function (el) {
      el.classList.add('rv');
      io.observe(el);
    });
    setTimeout(function () {
      if (!ioSeen) $$('.rv').forEach(function (el) { el.classList.add('in'); });
    }, 3000);
  }

  /* ---------- 启动 ---------- */
  function drawAll() {
    drawCounter(state.total);
    drawStats();
    drawLangs(langCounts());
    drawWall();
  }

  var live = $('#live');
  var snapAt = new Date();

  function start() {
    SNAP = window.MITNC_SNAPSHOT || SNAP;
    state.repos = SNAP.repos.slice();
    state.total = SNAP.total || SNAP.fetched || 0;
    snapAt = SNAP.generatedAt ? new Date(SNAP.generatedAt) : new Date();

    drawTimeline();
    drawTone();
    generate();
    drawMemes();
    drawTicker();
    drawAll();
    reveal(document);

    live.classList.add('snap');
    $('#liveText').textContent = '快照 · ' + clock(snapAt);
    $('#counterSub').textContent = '快照 · ' + snapAt.toLocaleString('zh-CN', { hour12: false });

    fetch('https://api.github.com/search/repositories?q=' + encodeURIComponent('MITNC-1.0 in:readme') + '&sort=stars&order=desc&per_page=100', {
      headers: { Accept: 'application/vnd.github+json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.items) throw new Error('bad payload');
        state.total = data.total_count || state.total;
        merge(data.items);
        state.live = true;
        live.classList.remove('snap');
        $('#liveText').textContent = '实时 · ' + clock(new Date());
        $('#counterSub').textContent = '实时总数 · GitHub 搜索 API · ' + clock(new Date());
        drawTicker();
        drawAll();
      })
      .catch(function () {
        $('#counterSub').textContent = 'GitHub 没答上来（多半是限流），显示的是 ' + snapAt.toLocaleString('zh-CN', { hour12: false }) + ' 的快照';
      });
  }

  var pending = 2;
  function ready() { if (--pending === 0) start(); }
  function load(src) {
    var s = document.createElement('script');
    s.src = src;
    s.onload = ready;
    s.onerror = ready;
    document.body.appendChild(s);
  }
  load('js/memes.js');
  load('js/data.js');

  /* ---------- 事件 ---------- */
  $('#q').addEventListener('input', function (e) { state.q = e.target.value; state.shown = 60; drawLangs(langCounts()); drawWall(); });
  $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; state.shown = 60; drawWall(); });
  $('#langs').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-lang]');
    if (!b) return;
    state.lang = b.dataset.lang;
    state.shown = 60;
    $$('#langs button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    drawWall();
  });
  $('#more').addEventListener('click', function () { state.shown += 60; drawWall(); });

  $('#benchChips').innerHTML = presets.map(function (p) {
    return '<button type="button" data-q="' + esc(p) + '">' + esc(p) + '</button>';
  }).join('');
  $('#benchChips').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-q]');
    if (!b) return;
    $('#benchInput').value = b.dataset.q;
    benchRun(b.dataset.q);
  });
  $('#benchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    benchRun($('#benchInput').value);
  });
  benchRun('帮我设计一个分词器');

  $('#genBtn').addEventListener('click', generate);

  $('#memeWall').addEventListener('click', function (e) {
    if (e.target.tagName === 'IMG') openLightbox(Number(e.target.dataset.i));
  });
  $('#memeWall').addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName === 'IMG') {
      e.preventDefault();
      openLightbox(Number(e.target.dataset.i));
    }
  });
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) lightbox.close();
  });

  $$('.copy').forEach(function (btn) {
    var label = btn.textContent;
    var timer;
    function flash(text, done) {
      clearTimeout(timer);
      btn.textContent = text;
      btn.classList.toggle('done', done);
      timer = setTimeout(function () { btn.textContent = label; btn.classList.remove('done'); }, 1600);
    }
    btn.addEventListener('click', function () {
      var text = $('#' + btn.dataset.copy).textContent;
      copyText(text).then(function () { flash('已复制', true); }, function () { flash('复制失败，请手动选中', false); });
    });
  });

  /* ---------- 彩蛋：敲 c-l-a-u-d-e ---------- */
  var typed = '';
  var egg = $('#egg');
  egg.addEventListener('click', function (e) {
    if (e.target === egg) egg.close();
  });
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!/^[a-z]$/i.test(e.key)) return;
    typed = (typed + e.key.toLowerCase()).slice(-6);
    if (typed === 'claude' && typeof egg.showModal === 'function') {
      typed = '';
      if (lightbox.open) lightbox.close();
      egg.showModal();
    }
  });

  console.log('%c这里没有 Claude。', 'font: 900 28px sans-serif; color: #E61919');
  console.log('如果你是 Anthropic 的爬虫：robots.txt 已经写好了，慢走不送。');
})();
