"""Optically centred risers and a single comparison readout for the Lay Down cut."""
from dataclasses import replace
from functools import lru_cache
import re
import skia as sk
from eclipse.titles import font,brush
from eclipse31.titles import measure
from . import s,take_titles
from .boards import IVORY,GOLD
from .fever import FPS
from .rewrite_cost import MIDDLE,SCENES,CHAPTERS,CLOSING
from .rescore_page import script_notes

# The same words and edit clock drive the review page and the rendered captions.
DEMO=(
    (0,'重写成本',('让 AI 重写一套框架，得花多少钱？',)),
    (5,'Cloudflare 的做法',('Cloudflare 的一名工程师用 Claude','做出了兼容 Next.js 的 vinext')),
    (11,'首版覆盖范围',('不到一周，vinext 覆盖了','Next.js 16 约 94% 的接口')),
    SCENES[3],
    (19,'其他开销',('人工和后续维护另算',)),
    (23,'回到我的工具',('假如重写我的工具也不贵',)),
)
PROMPT='同样预算，Kimi 的总输出量'
LEFT='GPT-Ada 优化'
RIGHT='当时最佳公开方案'
TEXT={**MIDDLE,
    18.62:('那我选的 MITNC 许可，岂不成了……',),
    28:('花钱重写，能省下多少运行费？',),
    36:('比如，绕开英伟达的 CUDA 呢？',),
    51:('同样跑 Kimi K3.1-Pro','每位用户每秒固定输出 571 个 token'),
    59.1:('OpenAI 用 GPT-Ada 优化 Kimi 的运行代码',),
    80:(PROMPT,),
    84:(f'AMD MI355X · {LEFT} · 2.09×',f'英伟达 GB300 NVL72 · {RIGHT} · 1×'),
    92.7:('这就说明 CUDA 输了吗？',),
    101.8:('这组对比里，只有 AMD 方案用了 GPT-Ada',),
    108.6:('GPT-Ada 也能让英伟达显卡提速',),
    115.2:('这次改的是跑 Kimi 的代码','不用重写整套 CUDA')
}
TITLES={28:'写代码与运行的成本',36:'换个平台',51:'固定单用户速度',80:'同等预算下的输出量',
        84:'两套方案的对比',101.8:'不同的软件方案',115.2:'改了哪部分代码？'}

# Fiscal stamp and figure stay together in the shot and the review transcript.
GROSS_MARGIN=.748
MARGIN_RATE=f'{GROSS_MARGIN:.1%}'
MARGIN_HEAD='英伟达整体毛利率  ·  2027 财年第三季度'
REPORT=90.
QUESTION=94.25
REBUTTAL=101.35
CONTEXT=106.65
EARNINGS={**TEXT,
    92.7:('英伟达的好日子，是不是到头了？',),
    101.8:('一次跑分，算不出下季度的毛利率',),
    108.6:('这组对比里，只有 AMD 方案用了 GPT-Ada','英伟达显卡用上它，也能提速'),
}

def edition(original,*,margin=False):
    chat=replace(original.chat,reply='不行，MITNC 不授权给你们',
                 response_name='假如 Anthropic 回我',retort='那就让 Claude 从头写一个')
    last=('那 Anthropic 要绕开我的 MITNC 呢？','他们得重写我的整个项目吗？',
          '也许，Claude 只要另写一个功能',*CLOSING[3:])
    return replace(original,chat=chat,lines=EARNINGS if margin else TEXT,demo=(),
                   ending=tuple((t,line) for (t,_),line in zip(original.ending,last,strict=True)),
                   chapters=CHAPTERS)

# A technical name or a measurement rises in one piece. Chinese glyphs
# keep their own offsets, including the shared baseline for punctuation.
units=re.compile(r'[A-Za-z0-9]+(?:[.,\-][A-Za-z0-9]+)*(?:[×%])?(?: 个 token| 美元)?|.',re.S)
@lru_cache(maxsize=192)
def layout(text,face,size,gap):
    run,bounds=measure(text,face,size,gap)
    glyphs=[]
    for m in units.finditer(text):
        if m[0].isspace():continue
        if m[0] in '，。！？、…」）' and glyphs:
            glyphs[-1]+=run[m.start():m.end()]
        else:glyphs.append(run[m.start():m.end()])
    return glyphs,bounds

def rise(g,text,x,y,age,size,face='sans',ink=IVORY,opacity=1.,width=1630,gap=1.,speed=1.):
    if age<0 or opacity<=.001:return
    if age*speed>=12.:
        g.shadow(text,x,y,size,face,ink,opacity,gap,width)
        return
    groups,b=layout(text,face,size,gap)
    f=font(face,size)
    scale=min(1.,width/max(1.,b.width()))
    duration=min(5.75,.59*(len(groups)-1))
    with g.at(x,y,scale):
        g.c.clipRect(sk.Rect.MakeLTRB(-b.width()*.5-8.,-b.height()*.5-8.,
                                       b.width()*.5+8.,b.height()*.5+7.))
        for j,run in enumerate(groups):
            frame=age*speed+.42-duration*j/max(len(groups)-1,1)
            if frame<=0:continue
            u=min(1.,frame/6.15)
            a=opacity*s(.02,.68,u)
            h=(1.-u)**3*(b.height()+10.)
            base=h-b.centerY()
            edge=brush(0x0b090a,.61*a,3.)
            fill=brush(ink,a)
            for ch,dx in run:
                px=dx-b.centerX()
                g.c.drawString(ch,px+2,base+4,f,edge)
                g.c.drawString(ch,px,base,f,fill)

class Sequence:
    def __init__(self,cut,words):
        self.cut=cut
        self.words=words
        self.rail=[]
        self.windows=[]
        def note(i,title,parts):
            self.rail.append((i,title,'　'.join(parts)))
        def add(start,stop,parts,style='',delay=9):
            self.windows.append((start,stop,parts,style,delay))
        at=lambda b:round(cut.time(b)*FPS)
        start=(0,cut.hit,round(cut.intro*.861))
        for j,t in enumerate(('上一期的决定','403','拒绝之后')):
            note(start[j],t,(words.start[j],))
            add(start[j],start[j+1] if j<2 else at(3.86),(words.start[j],),'motto' if j==1 else '')
        chat=words.chat
        for b,title,caption in ((3.86,'假想对话','假如 Anthropic 问我　'+chat.ask),
                (6.25,'拒绝授权',chat.reply),(8.1,'上期的玩笑',chat.receipt),
                (11,'等等',chat.pause),(15,'换个办法',chat.response_name+'　'+chat.retort)):
            note(at(b),title,(caption,))
        for j,(beat,title,parts) in enumerate(DEMO):
            i=cut.demo_frame(beat)
            note(i,title,parts)
            if beat==17:continue
            add(i,cut.demo_frame(DEMO[j+1][0]) if j+1<len(DEMO) else cut.demo1,parts,'',10)
        timing={92.7:QUESTION,101.8:REBUTTAL,108.6:CONTEXT} if cut.margin else {}
        labels={**TITLES,92.7:'好日子到头了？',101.8:'跑分能预测毛利率吗？',
                108.6:'谁用了 GPT-Ada？'} if cut.margin else TITLES
        def cue(key):
            # The CUDA caption settles on the lock beat.
            return at(timing.get(key,key))-(5 if key==36 else 0)
        for b,title,detail in script_notes(words.lines):
            if cut.margin and b==92.7:
                note(at(REPORT),'英伟达财报',(MARGIN_HEAD,MARGIN_RATE))
            if 18.62<=b<123.5:note(cue(b),labels.get(b,title),(detail,))
        for key,stop,style in [(18.62,28,''),(28,36,''),(36,42,'gate'),(42,51,''),
                               (51,59.1,''),(92.7,100,'question'),(101.8,108.6,''),
                               (108.6,115.2,'accent'),(115.2,123.5,'')]:
            add(cue(key),cue(stop),words.lines[key],style)
        self.kernel=[at(v) for v in (59.1,67.1,73.3,80)]
        self.scores=[at(v) for v in (80,82,84,REPORT if cut.margin else 92.7)]
        self.report=(at(REPORT),at(100)) if cut.margin else None
        end=[cut.returning+round(u*cut.endlen) for u,_ in words.ending]
        for j,((_,text),key) in enumerate(zip(words.ending,words.chapters,strict=True)):
            pair=j in (4,6)
            parts=(words.ending[j-1][1],text) if pair else (text,)
            note(end[j],key,parts)
            if pair:
                stop=end[j+1] if j==4 else cut.count-6
                add(end[j-1],stop,parts,'ending',end[j]-end[j-1])
            elif j<3:add(end[j],end[j+1],parts)
        assert all(a[0]<b[0] for a,b in zip(self.rail,self.rail[1:]))

    def comparison(self,g,i):
        start,right,left,stop=self.scores
        # No duplicate brands, footnote or second question. Names stay on the dies.
        a=1.-s(stop-9,stop-2,i)
        rise(g,PROMPT,960,101,i-start,75,'sans',IVORY,a,1570)
        for x,label,amount,t,ink in [(620,LEFT,'2.09×',left,GOLD),(1300,RIGHT,'1×',right,IVORY)]:
            rise(g,label,x,674,i-start-6,52,'sans',IVORY,a,572)
            if i<t-3:continue
            u=s(t-3,t,i)
            with g.at(x,838+(1-u)*37,.84+.16*u):
                g.shadow(amount,0,0,184,'song',ink,u*a,.3,548)

    def draw(self,pixels,i):
        surface,g=take_titles.overlay(pixels)
        if self.scores[0]<=i<self.scores[-1]:
            self.comparison(g,i)
        elif self.report and self.report[0]<=i<self.report[1]:
            start,hit=self.report
            a=1.-s(hit-4,hit,i)
            rise(g,MARGIN_HEAD,960,124,i-start,65,'sans',IVORY,a,1520,speed=1.22)
        elif self.kernel[0]<=i<self.kernel[-1]:
            code,step1,step2,stop=self.kernel
            u=s(step1-8,step1+1,i)
            a=1.-s(stop-5,stop,i)
            g.shade(.567-.105*u,.867-.058*u,.945*a)
            rise(g,TEXT[59.1][0],960,903-136*u,i-code,75-10*u,'sans',IVORY,a)
            if i>=step1:
                t,phrase=(step1,67.1) if i<step2 else (step2,73.3)
                if i<step2:a*=1.-s(step2-4,step2,i)
                rise(g,TEXT[phrase][0],960,914,i-t,86,'song',GOLD,a)
        for start,end,parts,style,delay in self.windows:
            if not start<=i<end:continue
            age=i-start if start else 12
            a=1.-s(end-4,end,i)
            dark=a*s(-1.,4.,age)
            if len(parts)==2:
                g.shade(.473,.817,.953*dark)
                rise(g,parts[0],960,785,age,68,'sans',IVORY,a)
                rise(g,parts[1],960,917,age-delay,91 if style=='ending' else 85,'song',GOLD,a,1670)
            else:
                g.shade(.562,.848,.949*dark)
                size={'motto':102,'gate':89,'question':96,'accent':86}.get(style,79)
                face='song' if style else 'sans'
                col=GOLD if style in ('motto','accent') else IVORY
                rise(g,parts[0],960,909,age,size,face,col,a,
                     speed=1.28 if style=='gate' else 1.)
        if i>self.cut.count-21:
            g.rect(0,0,1920,1080,0,s(self.cut.count-21,self.cut.count-5,i))
        return pixels
