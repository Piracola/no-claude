"""One worked example on the dialogue key. All cues in this insert are local beats."""
from functools import lru_cache
import cv2
import numpy as np
from . import s,track,take_titles,crossing,rewrite
from .boards import GOLD,IVORY,ink
from .take_camera import rig as keyboard
from .take_world import items
from .objects import box

# The two sets of steps represent example features, not the adoption list or
# a denominator for Cloudflare's estimate of Next.js 16 API coverage.
STEPS=('页面路由','动态路由','服务端渲染','中间件','数据缓存','流式渲染','Next.js 16','vinext')
RISE=(1.75,6.75)
SCENES=(
    (0,'重写成本',('让 AI 重写一套现成框架，得花多少钱？',)),
    (5,'Cloudflare 的做法',('Cloudflare 的一名工程师用 Claude','做了个 Next.js 替代品，叫 vinext')),
    (11,'首版覆盖范围',('不到一周，vinext 就支持了','Next.js 16 约 94% 的接口')),
    (17,'模型调用费',('Claude API 调用费','约 1,100 美元')),
    (19,'还要算什么？',('人工和后续维护，还得另算',)),
    (23,'回到我的项目',('如果我的工具也能低成本重写',)),
)

MIDDLE={**rewrite.LINES,
    18.62:('那我选的 MITNC 许可，岂不就成了……',),
    28:('写完代码，还得算算运行成本',),
    36:('绕开英伟达的 CUDA，能省钱吗？',),
    51:('让两种显卡都跑 Kimi','每位用户每秒 571 个 token'),
    73.3:('再让多张显卡重新分工',),
    80:('Kimi K3.1-Pro　每位用户每秒 571 个 token','花同样的钱，哪套方案能生成更多 token？'),
    101.8:('这组对比里，英伟达那边没用 GPT-Ada',),
    108.6:('用上 GPT-Ada，英伟达显卡也能提速',),
    115.2:('2.09 倍，比的是运行效率','改代码花的钱，多久能省回来？'),
}
TITLES={28:'运行成本',36:'绕开 CUDA 划算吗？',51:'同速跑 Kimi',101.8:'对照组的条件',115.2:'两笔不同的账'}
CLOSING=(
    '那我用 MITNC 筑的这道墙呢？',
    'Anthropic 也许只需要我项目里的一个功能',
    '要是 Claude 从头写也花不了多少钱',
    '我按下了「拒绝授权」',
    '他们却照样能按「发布」',
    '我的代码，还是我说了算',
    '可绕开我，到底要花多少钱？',
)
CHAPTERS=('回到 MITNC','需要整个项目吗？','只重写一个功能','我按下拒绝','他们按下发布','回到上期','最后一问')

# The glass first tilts down to the Next.js risers. As the cyan half rises,
# the lens pulls back enough to read both, then follows the stacks into the key.
camera=track([
    [0,*keyboard(18.62)],
    [1.38,.07,5.08,9.12,-.22,.34,8.03,1.815,.009,.8,.009],
    [3.4,.63,3.37,10.74,-.78,.49,8.15,1.505,.026,.69,.011],
    [5.7,.62,2.12,11.68,-.93,.53,8.17,1.43,.024,.685,.009],
    [7.8,.18,2.03,12.04,-.36,.47,8.23,1.392,.016,.68,.008],
    [10.5,-.12,2.23,12.32,.03,.5,8.24,1.389,0,.676,.007],
    [13.82,0,1.91,12.03,0,.48,8.21,1.365,0,.677,.007],
    [15.06,0,2.13,12.11,0,.6,8.14,1.4,0,.701,.008],
    [16.2,-.22,4.72,10.39,0,.33,8.04,1.626,-.022,.746,.009],
    [17.1,-.09,5.59,8.55,0,.18,8.02,1.936,-.009,.856,.005],
    [20,0,5.29,8.26,0,.19,8.,1.983,0,.835,.003],
    [22.7,0,5.18,8.22,0,.19,8.,2.014,0,.823,.003],
    [25,.016,5.28,8.27,0,.19,8.,1.975,0,.836,.003],
    [28,*keyboard(18.62)]])

@lru_cache(1)
def fee(scale=1):
    pixels=take_titles.background(scale).copy()
    surf,g=ink(pixels)
    g.grad((1176,665),(620,282),0x142e41,.61)
    g.grad((982,765),(971,1050),0x090e14,.92)
    g.txt('Cloudflare',166,149,63,'sans',IVORY,1.,.2,500,True)
    g.txt('vinext',1625,149,65,'sans',0x9fdfff)
    g.line(166,228,1754,228,0x97d8ff,3,.7)
    for k in range(45):
        x=167+36*k
        g.rect(x,232,2,16 if k%4==0 else 8,0x79c9ef,.54)
    g.txt(SCENES[3][2][0],960,362,85,'sans',IVORY,1.,2)
    g.txt('约',430,587,94,'sans',GOLD)
    g.txt('1,100',931,590,274,'song',GOLD,1.,3,762)
    g.txt('美元',1498,587,96,'sans',GOLD,1.,2)
    g.line(166,787,1754,787,0xc5a075,2,.67)
    return pixels

def render(movie,i):
    from .reprise_world import step,set_camera,title
    c=movie.cut
    beat=28*(i-c.demo0)/(c.demo1-c.demo0)
    # Return to the original chat for the personal question, so the model
    # bill cannot be mistaken for a quote to reimplement the narrator's tool.
    if not 9.<beat<23.08:
        movie.ui(18.61)
    else:
        chat=take_titles.panel(18.61,movie.titles.chat,movie.output_scale) if beat>22.28 else None
        if chat is None:
            if movie.previous!='invoice':
                movie.screen.push(fee(movie.output_scale))
                movie.previous='invoice'
        else:
            p=s(22.28,23.08,beat)
            movie.screen.push(cv2.addWeighted(fee(movie.output_scale),1.-p,chat,p,0))
            movie.previous=None
    data=crossing.flight(18.62,movie.screen)
    desk=data['layout']
    def scene(sc):
        original,cast=desk(sc)
        a=[]
        for side,delay in enumerate(RISE):
            for j in range(7):
                start=delay+.5*j
                t=s(start,start+.64,beat)*(1.-s(14.98+.148*(6-j),15.96+.148*(6-j),beat))
                if t<.003:continue
                x=(side*2-1)*(.995+.19*(1.-t))
                z=8.704-.224*j
                w=.86*t
                top=j==6
                y=.215+(.078+.159*j+(.061 if top else 0.))*t
                h=(.134 if top else .073)*t
                step(a,side,6+side if top else j,x,y,z,.009,w,h,.1115)
                for k in [-1,1]:
                    box(a,0,x+k*w*.88,(y+.177)*.5,z,.016,(y-.177)*.5,.06)
        return np.vstack((original,items(a))),cast
    grid=s(.04,1.91,beat)*(1.-s(16.38,17.06,beat))
    data.update(layout=scene,steps=movie.framework,memory=-grid)
    set_camera(data,camera(beat))
    if c.motion:
        from .motion_scene import link_steps
        link_steps(data,beat)
    pixels=movie.image(data)
    if c.motion:return pixels
    for j in (0,1,2,4,5):
        lo,_,text=SCENES[j]
        hi=SCENES[j+1][0] if j+1<len(SCENES) else 28.
        if not lo<=beat<hi:continue
        f=s(lo,lo+.29,beat)*(1.-s(hi-.38,hi,beat))
        if len(text)==1:
            title(pixels,text[0],f,76 if not j else 80)
        else:
            title(pixels,text[0],f,84,text[1],s(lo+.78,lo+1.15,beat))
    return pixels
