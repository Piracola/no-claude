"""Review the selected Lay Down cut or compare the earlier two-score edit."""
import argparse
import base64
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
import numpy as np
from .fever import ROOT,FPS
from .reprise import Cut,DEST
from .reprise_world import captions
from .rescore_page import script_notes

NAME='翻盘·第二座长阶'

def frames(c):
    # Use the original camera position for unchanged frames. Give the three
    # inserted passages their own intervals on the shared, monotonic axis.
    q=c.base.position(np.arange(c.returning-c.offset))
    intro=np.interp(np.arange(c.intro),[0,c.hit,c.intro],[-16,-8,0])
    demo=np.linspace(18.62,34.62,c.demo1-c.demo0,endpoint=False)
    outro=np.linspace(139.5,180,c.endlen,endpoint=False)
    x=np.r_[intro,q[:c.insert],demo,q[c.insert:]+16,outro]
    assert len(x)==c.count and np.all(np.diff(x)>0)
    return x

def lines(c):
    words=captions(c)
    if c.motion:
        from .motion_titles import Sequence
        yield from Sequence(c,words).rail
        return
    START,DEMO,END,DIALOGUE=words.start,words.demo,words.ending,words.chat
    yield 0,'上一期的决定',START[0]
    yield c.hit,'403',START[1]
    yield round(.861*c.intro),'拒绝之后',START[2]
    for b,title,line in [(3.86,'假想对话','假如 Anthropic 问我　'+DIALOGUE.ask),
        (6.25,'我的答复',DIALOGUE.reply),(8.1,'上期的玩笑',DIALOGUE.receipt),
        (11,'等等',DIALOGUE.pause),(15,'换个办法',DIALOGUE.retort)]:
        yield round(c.time(b)*FPS),title,line
    if c.cost:
        from .rewrite_cost import SCENES,TITLES
        for q,title,text in SCENES:
            yield c.demo_frame(q),title,'　'.join(text)
    else:
        for u,title,line in [(0,'第一座长阶',DEMO[0]),(.332,'只给需求',DEMO[1]+'　'+DEMO[2]),
                             (.678,'第二座长阶',DEMO[3])]:
            yield c.demo0+round(u*(c.demo1-c.demo0)),title,line
    for b,title,detail in script_notes(words.lines):
        if 18.62<=b<123.5:
            if c.cost:title=TITLES.get(b,title)
            elif c.product and b==28:title='换个工具'
            yield round(c.time(b)*FPS),title,detail
    for j,((u,line),title) in enumerate(zip(END,words.chapters,strict=True)):
        if j in (4,6):line=END[j-1][1]+'　'+line
        yield c.returning+round(u*c.endlen),title,line

def decode(c,*args):
    return subprocess.check_output(['ffmpeg','-v','error','-i',str(c.dest/c.file),*args])

def describe(c,other=None):
    raw=decode(c,'-vn','-ac','1','-ar','8000','-f','f32le','pipe:1')
    chunks=np.array_split(np.frombuffer(raw,'<f4')[:round(c.duration*8000)],760)
    rms=np.array([np.sqrt((v*v).mean()) for v in chunks])
    mapping=[] if other is None else np.rint(np.interp(frames(c),frames(other),np.arange(other.count))).astype(int).tolist()
    cuts=[dict(t=i/FPS,b=j+1,title=name,detail=note)
          for j,(i,name,note) in enumerate(lines(c))]
    assert all(y['t']>x['t'] for x,y in zip(cuts,cuts[1:]))
    accents=[c.demo0/FPS,c.time(36),c.returning/FPS]
    if c.motion:
        accents=[c.demo0/FPS,c.time(36),c.time(80),(c.returning+round(.495*c.endlen))/FPS]
        if c.margin:
            from .motion_titles import REPORT
            accents.insert(3,c.time(REPORT))
    elif c.cost:accents.insert(1,c.demo_frame(17)/FPS)
    return dict(title=c.title,tempo='94 BPM' if c.key=='lay' else '111 → 109 BPM',
                cuts=cuts,duration=c.duration,levels=np.rint(100*(rms/max(rms))**.77).astype(int).tolist(),
                match=mapping,accents=accents)

def script(scores):
    def stamp(t):
        f=round(t*FPS)
        return f'{f//(60*FPS):02d}:{f//FPS%60:02d}:{f%FPS:02d}'
    out=['# 翻盘 · 第二座长阶','',
         '上期，我拒绝让 Anthropic 用我的代码。假如我只说“把项目名排成一座长阶”，Claude 没见过我的源码，也能搭出第二座呢？','',
         '片中的对话和第二座长阶都是设想。两座长阶都由本片的渲染程序搭建，没有把项目交给 Claude 做重写测试。','',
         'CUDA 这一段讲改写软件怎样影响更换平台的成本。回到红键时，蓝桥从旁边绕过去。红键一直亮着，我的拒绝还在。','',
         '时间码按分、秒、帧排列，每秒 24 帧。','',
         '| Lay Down | Wake Me Up × After Hours | 镜头 | 画面文字 |','|---|---|---|---|']
    for x,y in zip(scores['a']['cuts'],scores['b']['cuts'],strict=True):
        assert x['detail']==y['detail']
        out.append(f"| {stamp(x['t'])} | {stamp(y['t'])} | {x['title']} | {x['detail']} |")
    out+=['','芯片和路线为示意。2.09 倍只对应片中两套测试方案，详见[测试条件与出处](../文案二版/翻盘·逐句文案.md#数据说明)。','']
    (DEST/(NAME+'.md')).write_text('\n'.join(out),'utf8')

def product_script(c,meta):
    out=[f'# 翻盘 · {c.dest.name}','']
    if c.cost:
        chat=captions(c).chat
        out+=[
            f'我说“{chat.receipt}”，他们说“{chat.retort}”。真让 AI 重写一套现成框架，得花多少钱？','',
            '如果 Anthropic 做产品只缺我项目里的一个功能，绕开我的拒绝又要花多少？','',
            '片中的对话和发布情节属于假想。两座长阶演示两种框架能实现的一些相同功能，每级台阶不代表固定的覆盖率。','']
    else:
        out+=['我按下了「拒绝授权」，他们却照样能按「发布」？','',
            '上期，我拒绝让 Anthropic 用我的项目开发产品。如果 Claude 能从零写出同样的功能，我的拒绝究竟改变了什么？','',
            '片中对话和第二座长阶属于假想。两座长阶都由本片的渲染程序搭建。片中没有实际向 Claude 提交项目，也没有展示 Anthropic 的真实发布记录。','']
    out+=['配乐为 Caravan Palace 的《Lay Down》。时间码依次为分、秒、帧，每秒 24 帧。','',
          '| 时间码 | 镜头 | 画面文字 |','|---|---|---|']
    for item in meta['cuts']:
        f=round(item['t']*FPS)
        out.append(f"| {f//(60*FPS):02d}:{f//FPS%60:02d}:{f%FPS:02d} | {item['title']} | {item['detail']} |")
    if c.cost:
        out+=['','## 这两笔账怎么算','',
            '根据 [Cloudflare 的开发记录](https://blog.cloudflare.com/vinext/)，一名工程师借助 Claude，用不到一周在 Vite 上搭出了 vinext。发布时，Cloudflare 报告其覆盖了 Next.js 16 约 94% 的 API。这个比例描述接口覆盖范围，无法保证所有项目都能无缝迁移。','',
            '约 1,100 美元是当时的 Claude API 调用费。项目还用到了已有的构建工具、文档和测试。工程师的工时、迁移、长期维护需要单独估算。这个数字不能直接当成重写其他项目的报价。','',
            '[OpenAI 的实验说明](https://openai.com/index/voyager/)提到，GPT-Ada 改写了显卡上的计算内核和多卡调度逻辑，在 AMD 和英伟达平台都做了优化。实验保留了原有平台，改动集中在跑 Kimi 的软件上。','',
            '片中的 [InferenceX 测试](https://inferencex.semianalysis.com/news/2026-12-21-kimi-k31-pro-mi355x-gpt-ada)把 Kimi K3.1-Pro 的单用户输出速度固定在每秒 571 个 token。按相同总拥有成本计算，GPT-Ada 优化的 AMD MI355X 方案的吞吐量，是当时最佳公开英伟达 GB300 NVL72 方案的 2.09 倍。这组数据不能单独得出改写代码花了多少钱或多久能回本。','']
    if c.margin:
        from .motion_titles import MARGIN_RATE
        out+=['## 英伟达毛利率的口径','',
            f'[英伟达 2027 财年第三季度财报](https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx)于 2026 年 11 月 17 日发布。截至 2026 年 10 月 25 日的季度，公司按美国通用会计准则（GAAP）计算的整体毛利率为 {MARGIN_RATE}。也就是说，每 100 美元营收中，扣除营收成本后约有 {MARGIN_RATE[:-1]} 美元毛利。公司还要负担研发、销售和管理等费用。','',
            '这个比例覆盖英伟达全部业务。单款显卡的利润率和下一季度的业绩都无法从这次 Kimi 测试中推算。','']
    out+=['','[本项目许可原文](../../../../LICENSE)第 2 条列明了排除对象与用途。本片聚焦 Anthropic 自己用项目开发产品的情形。','']
    if not c.cost:
        out+=['CUDA 段讨论替换工具的成本。2.09 倍只对应片中的两套测试方案，详见[测试条件与出处](../文案二版/翻盘·逐句文案.md#数据说明)。','']
    (c.dest/f'翻盘·{c.dest.name}.md').write_text('\n'.join(out),'utf8')

def report_clip(c):
    """Copy only the complete, closed GOPs between the comparison and the return."""
    first=round(c.time(80)*FPS)
    count=c.returning-first
    seconds=count/FPS
    assert first in c.marks and c.returning in c.marks
    title='翻盘·英伟达片段'
    with TemporaryDirectory(dir=c.dest) as folder:
        clip=Path(folder)/(title+'.mp4')
        subprocess.run(['ffmpeg','-v','error','-ss',str(first/FPS),'-i',str(c.dest/c.file),
            '-t',str(seconds),'-map','0:v','-map','0:a','-c:v','copy','-frames:v',str(count),
            '-af',f'afade=t=in:d=0.08,afade=t=out:st={seconds-.24}:d=0.24',
            '-c:a','aac','-b:a','256k','-metadata','title='+title,'-movflags','+faststart',str(clip)],check=True)
        clip.replace(c.dest/clip.name)
        return clip.name

def publish(product=False,cost=False,motion=False,margin=False):
    a=Cut('lay',product=product,cost=cost,motion=motion,margin=margin)
    cost,motion=a.cost,a.motion
    if a.product:
        meta=dict(main=a.file,continuous=True,single=True,**describe(a))
        product_script(a,meta)
    else:
        b=Cut('wake')
        scores={'a':describe(a,b),'b':describe(b,a)}
        script(scores)
        meta=dict(main=a.file,dub=b.file,continuous=True,scores=scores)
    t=a.demo_frame(12.6)/FPS if cost else (a.demo0+.78*(a.demo1-a.demo0))/FPS
    if motion:t=a.time(87)
    if margin:t=a.time(97.1)
    img=decode(a,'-ss',str(t),'-frames:v','1','-vf','scale=1280:720','-q:v','3','-f','mjpeg','pipe:1')
    if margin:(a.dest/'英伟达毛利率.jpg').write_bytes(img)
    elif motion:(a.dest/'芯片对比.jpg').write_bytes(img)
    page=(ROOT/'review.html').read_text('utf8')
    hint='按 V 在同一镜头换配乐，按空格暂停或继续。'
    if a.product:
        hint='按空格暂停或继续。片中与 Anthropic 的对话为假想。'
        page='\n'.join(line for line in page.splitlines() if 'id="dub"' not in line)
        page=page.replace('<span>同一段翻盘镜头</span><button id="a">A　尾奏</button><button id="b">B　副歌</button>','')
    changes=[] if a.product else [('同一段翻盘镜头','配乐'),('A　尾奏',a.title),('B　副歌',b.title)]
    jumps=['重写框架','调用费','CUDA 对比','回到拒绝键'] if cost else ['两座长阶','CUDA 主闸','回到拒绝键']
    if motion:jumps=['逐字上滑','CUDA 主闸','芯片对比','绕过拒绝键']
    if margin:jumps.insert(3,'英伟达财报')
    buttons=''.join(f'<button data-preview="{n}">{text}</button>' for n,text in enumerate(jumps))
    if cost:
        page=page.replace('<a id="mp4">',f'<a href="翻盘·{a.dest.name}.md">文案与出处</a>　<a id="mp4">')
    if margin:
        page=page.replace('<a id="mp4">',f'<a href="{report_clip(a)}">只看英伟达片段</a>　<a id="mp4">')
    for old,new in changes+[('Fever Pitch · 逐拍分镜',a.dest.name),('卡点预演</em>',a.dest.name+'</em>'),
        ('Richz &nbsp;·&nbsp; Fever Pitch',a.title),('124 BPM','94 BPM'),
        ('完整预演','从头播放'),
        ('逐拍分镜','逐句文案'),('拍数从 0 起','序号'),("'拍 '+c.b","'第 '+c.b+' 段'"),
        ('A、B 均从白兵走向黑王开始，播到两块芯片同时点亮之后。',hint),
        ('<div id="detail">',f'<div class="controls picks"><span>提前两秒看</span>{buttons}</div><div id="detail">'),
        ('</style>','''.picks{padding-top:8px}.picks button{background:none;color:#edc290;border-color:#473e32}
@media(max-width:670px){.controls{justify-content:flex-start;gap:6px}.controls button{font-size:12px;padding:7px}
.bar span{font-size:12px;letter-spacing:0}.bar{gap:6px}.bar em{white-space:nowrap}header{flex-wrap:wrap;gap:5px}}
</style>'''),('POSTER_DATA',base64.b64encode(img).decode()),('/*DATA*/{}',json.dumps(meta,ensure_ascii=False))]:
        if old not in page:raise ValueError(old)
        page=page.replace(old,new)
    if motion:
        picks=f'<div class="controls picks"><span>提前两秒看</span>{buttons}</div>'
        page=page.replace(picks,'').replace('<small id="status">按空格播放',
            f'<span>提前两秒看</span>{buttons}<small id="status">空格播放或暂停')
        page=page.replace('  if(play)v.play()',"""  if(play&&v.getBoundingClientRect().top<0)v.scrollIntoView({block:'nearest'});
  if(play)v.play()""")
        page=page.replace('</style>','''header{min-height:65px}
canvas{height:50px}#seek{margin-top:12px}
.controls{padding-top:10px;justify-content:flex-start}.controls span{color:var(--quiet);margin:0 3px 0 8px}
.controls [data-preview]{background:transparent;color:#edc290;border-color:#594638}
.controls [data-preview]:hover{background:#30271e}
@media(max-width:1220px){.controls small{display:none}}
@media(max-width:630px){.controls button{padding:6px 7px}.controls{gap:5px}}
</style>''')
    (a.dest/f'翻盘·{a.dest.name}.html').write_text(page,'utf8')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--product',action='store_true')
    group.add_argument('--cost',action='store_true')
    group.add_argument('--motion',action='store_true')
    group.add_argument('--margin',action='store_true')
    publish(**vars(parser.parse_args()))
