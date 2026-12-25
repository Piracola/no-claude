"""Climb the first staircase on the key, build the second and follow it at the end."""
import gc
import time
from dataclasses import dataclass
import cv2
import numpy as np
from engine import canvas
from gpu import Tex
from . import s,track,rewrite,take_titles,crossing
from .boards import IVORY,GOLD,Print
from .take import Picture as Take
from .take_camera import rig as keyboard
from .take_world import items
from .objects import box
from .crossing_world import geometry
from .fever import FPS

DIALOGUE=take_titles.Dialogue(ask='能用你搭长阶的那段代码吗？',
    reply='不行，MITNC 许可把你们排除了',receipt='请贵司手写代码',
    pause='谁说要手写？',retort='那就让 Claude 从零搭一座',tag='',imagined=True)
START=('上期，我拒绝让 Anthropic 用我的代码','我的代码，我说了算',
       '可要是 Anthropic 根本用不上我的代码呢？')
DEMO=('上期的长阶，是我用代码搭的','假如只告诉 Claude 一句话','把项目名排成一座长阶',
      '一行源码都不给，Claude 也能搭出来吗？')
END=[(0.,'那我用 MITNC 筑的这道墙呢？'),
     (.163,'我不许 Anthropic 拿我的代码训练 Claude'),
     (.337,'可要是 Claude 从没看过我的源码'),
     (.495,'只凭一句话'),
     (.62,'就能搭出第二座长阶呢？'),
     (.759,'我的代码，还是我说了算'),
     (.862,'可我这声「不」，到底拦住了谁？')]

@dataclass(frozen=True)
class Captions:
    chat:take_titles.Dialogue
    start:tuple
    demo:tuple
    lines:dict
    ending:tuple
    chapters:tuple

    def panel(self,b,scale=1):
        return take_titles.panel(b,self.chat,scale)

    def labels(self,pixels,b):
        if b<4.:
            title(pixels,self.start[2],1.-s(3.56,4.,b),74)
            return pixels
        return rewrite.labels(pixels,b,lines=self.lines)

ORIGINAL=Captions(DIALOGUE,START,DEMO,rewrite.LINES,tuple(END),
    ('我的这道墙','训练 Claude','如果没见过源码','一句话的需求','另一条路','回到上期','最后一问'))

PRODUCT=Captions(
    take_titles.Dialogue(ask='能把你的工具接进 Claude 吗？',
        reply='不行，MITNC 没给你们授权',receipt='请贵司手写代码',
        pause='谁说要手写？',retort='那就让 Claude 自己写一个',tag='',imagined=True),
    ('上期，我拒绝让 Anthropic 用我的项目开发产品','我的代码，我说了算',
     '可他们非得用我的项目吗？'),
    ('上期，我用自己的工具搭了这座长阶','假如只对 Claude 说','把项目名排成一座长阶',
     '不用我的工具，它也能搭出第二座吗？'),
    {**rewrite.LINES,28:('同样的功能，换个工具也能做',)},
    tuple((u,text) for (u,_),text in zip(END,(
        '那我用 MITNC 筑的这道墙呢？',
        '我不许 Anthropic 用我的项目开发产品',
        '可要是 Claude 从零写出了同样的功能',
        '我按下了「拒绝授权」',
        '他们却照样能按「发布」',
        '我的代码，还是我说了算',
        '可我这声「不」，到底拦住了谁？'),strict=True)),
    ('我的这道墙','拒绝项目授权','从零实现功能','我按下拒绝','他们按下发布','回到上期','最后一问'))

def captions(cut):
    if cut.motion:
        from .motion_titles import edition
        return edition(PRODUCT,margin=cut.margin)
    if cut.cost:
        from .rewrite_cost import CLOSING,CHAPTERS,MIDDLE
        from dataclasses import replace
        chat=replace(PRODUCT.chat,retort='那就让 Claude 重写一个')
        ending=tuple((t,text) for (t,_),text in zip(END,CLOSING,strict=True))
        return Captions(chat,PRODUCT.start,(),MIDDLE,ending,CHAPTERS)
    return PRODUCT if cut.product else ORIGINAL

def title(pixels,text,a,size=79,second='',t=0.,gold=False):
    if a<=0:return
    surface,g=take_titles.overlay(pixels)
    if second:
        g.shade(.474,.818,.952*a)
        g.shadow(text,960,793,68,'sans',IVORY,a,1,1630)
        g.shadow(second,960,914+(1-t)*13,size,'song',GOLD,t*a,1,1670)
    else:
        g.shade(.554,.851,.948*a)
        g.shadow(text,960,907+(1.-a)*11,size,'song' if gold else 'sans',
                 GOLD if gold else IVORY,a,1,1640)

def atlas(names=None):
    if names is None:
        from eclipse36 import ADOPTERS
        names=ADOPTERS[-8:]
    assert len(names)==8
    pixels,surface=canvas(1536,8*192)
    g=Print(surface.getCanvas(),1536,8*192)
    for j,name in enumerate(names):
        g.txt(name,768,j*192+96,133,'sans',0xffffff,1.,1,1250)
    tex=Tex(1536,8*192,mm=True)
    tex.push(pixels)
    return tex

def step(rows,side,j,x,y,z,r,w,h,d):
    label=48 if side==0 else 49
    col=3 if side==0 else 0
    box(rows,label,x,y,z,w,h,d,j%8,r)
    for q in [-1,1]:
        box(rows,3,x+q*w*.981,y,z,w*.014,h*1.04,d*1.03,0,r*.31)
        box(rows,41,x,y+q*h*.974,z,w,.034*h,d*1.006,col,r*.35)
        box(rows,41,x+q*w,y,z,.015*w,.28*h,1.017*d,col,r*.31)

# From an overhead glass display to two low, legible rows of risers.
tabletop=track([
 [0,*keyboard(18.62)],
 [.115,.17,4.73,9.56,-.44,.48,8,1.657,.017,.798,.01],
 [.304,.48,2.37,11.68,-.73,.52,8.21,1.395,.028,.698,.009],
 [.495,.28,2.21,11.89,-.51,.50,8.27,1.312,.018,.693,.008],
 [.665,-.14,2.17,12.37,0,.56,8.22,1.386,0,.68,.007],
 [.806,-.1,2.51,12.49,.01,.71,8.2,1.524,0,.68,.007],
 [.938,-.08,4.46,10.33,0,.29,8,1.605,-.015,.746,.008],
 [1,*keyboard(18.62)]])
final_camera=track([
 [.5,*crossing.rig(139.)],
 [.555,-3.22,6.51,12.75,.36,-.12,6.08,.913,0,.67,.011],
 [.621,-1.69,5.64,10.78,.23,.45,4.12,.904,.029,.65,.011],
 [.688,-.16,1.94,5.46,0,1.32,-.81,.83,.019,.74,.01],
 [.752,0,1.39,1.08,0,1.39,-5.71,.827,0,.72,.006],
 [.81,0,1.38,-3.63,0,2.78,-10.82,.893,0,.711,.011],
 [.88,0,1.72,-7.12,0,3.28,-14.53,.932,0,.71,.01],
 [.95,0,2.87,-10.66,0,4.56,-18.89,.964,0,.716,.013],
 [1,0,3.46,-12.9,0,5.04,-21.63,.982,0,.72,.015]])
def set_camera(data,a):
    data.update(eye=a[:3],look=a[3:6],lens=a[6],roll=a[7],exposure=a[8],
                aperture=a[9],focus=np.linalg.norm(a[:3]-a[3:6]))

def example(u,screen,steps):
    data=crossing.flight(18.62,screen)
    desk=data['layout']
    def scene(sc):
        old,cast=desk(sc)
        a=[]
        for side,delay in [(0,.077),(1,.486)]:
            for j in range(8):
                rise=s(delay+j*.024,delay+.093+j*.024,u)
                leave=s(.817+.008*(7-j),.938+.008*(7-j),u)
                t=rise*(1.-leave)
                if t<=.001:continue
                w=.851*t
                x=(-.996 if side==0 else .996)+(2*side-1)*.14*(1.-t)
                y=.213+(.08+j*.16)*t
                z=8.746-j*.226
                step(a,side,j,x,y,z,.009,w,.074*t,.113)
                for k in [-1,1]:
                    box(a,0,x+k*w*.855,(y+.17)*.5,z,.016,(y-.17)*.5,.063)
        return np.vstack((old,items(a))),cast
    data.update(layout=scene,steps=steps,memory=-s(.002,.108,u)*(1.-s(.91,.999,u)))
    set_camera(data,tabletop(u))
    return data

def finale(u,screen,steps,b=None):
    if b is None:b=np.interp(u,[0,.084,.20,.34,.50,.642,.73,1.],[123.5,126.,129.,133.,139.,142.,142.,142.])
    data=crossing.flight(b,screen)
    if u<.50:return data
    set_camera(data,final_camera(u))
    data.update(t=6.+.481*139+(u-.5)*19.,sunset=s(.636,.826,u),steps=steps)
    def scene(sc):
        original,cast=geometry(b)(sc)
        # Open a sightline across the top of the new staircase to the old eclipse.
        y=s(.543,.704,u)
        keep=(original[:,2]<-7.1)&(abs(original[:,0])<9.)
        original[keep,1]-=19.*y
        a=[]
        for j in range(54):
            t=s(.633+j*.0036,.718+j*.0036,u)
            if t<.001:continue
            z=-7.67-j*.787
            h=.674+j*.239-3.4*(1.-t)**3
            w=1.563-.006*j
            step(a,1,j,0,h,z,.027,w,.117,.379)
            for sign in [-1,1]:
                x=sign*(w-.09)
                box(a,3,x,h-.31,z,.042,.198,.296)
                box(a,41,x,h-.51,z,.059,.01,.281,0)
        return np.vstack((original,items(a))),cast
    data.update(layout=scene)
    return data

class Picture(Take):
    camera=staticmethod(crossing.flight)
    def __init__(self,cut,plates,scale=1.5,*,output_scale=1):
        super().__init__(scale,titles=captions(cut),output_scale=output_scale)
        self.cut=cut
        self.plates=plates
        self.steps=atlas()
        if cut.cost:
            from .rewrite_cost import STEPS
            self.framework=atlas(STEPS)
        if cut.motion:
            from .motion_titles import Sequence
            from .motion_scene import camera
            self.camera=camera
            if cut.margin:
                from functools import partial
                from .motion_titles import GROSS_MARGIN
                self.camera=partial(camera,margin=GROSS_MARGIN)
            self.sequence=Sequence(cut,self.titles)

    def image(self,params):
        a=self.gpu.still(**params)
        if a.shape[1]==self.output_size[0]:return a
        return cv2.resize(a,self.output_size,interpolation=cv2.INTER_AREA)

    def recall(self,i):
        c=self.cut
        start_text=self.titles.start
        u=i/c.intro
        memory=1.-s(.759,.979,u)
        if memory>0.:
            path=self.plates/f'{1248-c.hit+i}.png'
            frame=cv2.imread(str(path))
            if frame is None:raise FileNotFoundError(path)
            if frame.shape[1::-1]!=self.output_size:raise ValueError(f'Unexpected plate resolution {path}')
            self.screen.push(cv2.cvtColor(frame,cv2.COLOR_BGR2RGBA))
        p=crossing.flight(0.,self.screen)
        start=np.array([0.,5.36,8.14,0.,.369,8.,2.171,0.,.789,.002])
        a=start+(keyboard(0)-start)*s(.516,1.,u)
        set_camera(p,a)
        p.update(memory=memory,t=6.+(u-1.)*c.intro/FPS)
        a=self.image(p)
        if c.motion:return a
        title(a,start_text[0],1.-s(.442,.499,u),78)
        title(a,start_text[1],s(.504,.55,u)*(1-s(.814,.861,u)),102,gold=True)
        title(a,start_text[2],s(.861,.907,u),74)
        return a

    def frame(self,i):
        if i%48==0:gc.collect()
        for trial in range(7):
            try:
                if self.cut.motion:
                    from .motion_scene import render
                    return self.sequence.draw(render(self,i),i)
                return self.draw(i)
            except (MemoryError,cv2.error) as err:
                if trial==6 or isinstance(err,cv2.error) and err.code!=-4:raise
            gc.collect()
            time.sleep(2+trial)

    def draw(self,i):
        c=self.cut
        if i<c.intro:return self.recall(i)
        if c.demo0<=i<c.demo1:
            if c.cost:
                from .rewrite_cost import render
                return render(self,i)
            demo=self.titles.demo
            u=(i-c.demo0)/(c.demo1-c.demo0)
            self.ui(18.61)
            a=self.image(example(u,self.screen,self.steps))
            title(a,demo[0],s(.0,.026,u)*(1.-s(.296,.332,u)),76)
            title(a,demo[1],s(.332,.36,u)*(1-s(.65,.678,u)),88,demo[2],s(.414,.45,u))
            title(a,demo[3],s(.678,.71,u)*(1-s(.956,.998,u)),74)
            return a
        if i>=c.returning:
            ending=self.titles.ending
            u=(i-c.returning)/c.endlen
            if .604<u<.821:
                a=self.image(finale(u-.16/c.endlen,self.screen,self.steps))
                b=self.image(finale(u+.16/c.endlen,self.screen,self.steps))
                cv2.addWeighted(a,.5,b,.5,0,a)
            else:a=self.image(finale(u,self.screen,self.steps))
            for (start,text),(end,_) in zip(ending[:3],ending[1:4]):
                title(a,text,s(start,start+.013,u)*(1.-s(end-.014,end,u)),76)
            for j,stop in [(3,.759),(5,.984)]:
                title(a,ending[j][1],s(ending[j][0],ending[j][0]+.016,u)*(1.-s(stop-.017,stop,u)),
                      94 if j==3 else 89,ending[j+1][1],s(ending[j+1][0],ending[j+1][0]+.019,u))
            if u>.959:
                surf,g=take_titles.overlay(a)
                g.rect(0,0,1920,1080,0,s(.959,.991,u))
            return a
        q=i-(c.intro if i<c.demo0 else c.offset)
        return self.expose(float(c.base.position(q)),float(c.base.velocity(q)))
