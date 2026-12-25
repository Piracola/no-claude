"""Still photography for the pitch. Camera coordinates are in board squares."""
from pathlib import Path
import numpy as np
import skia as sk
from gpu import (api, I, U, T, FRAME, Tex, Program, create, attach, link, check, shader,
                 draw, gen, param, mip, F)
from engine import pictex, canvas, no
from eclipse36.picture import Mesh, Material, enable, clear
from eclipse.titles import brush
from eclipse37.titles import Print
from . import unit, Shot, sin, cos
from .objects import cube, piece, spires, arrange

HERE=Path(__file__).resolve().parent

def source(name):
    return (HERE/name).read_text(encoding='utf8')

class Finish(Material):
    def __init__(self):
        self.id=create()
        for file,stage in [('chess.vert',0x8b31),('surface.frag',0x8b30)]:
            src=source(file)
            if file=='surface.frag':
                src=src.replace('/* TAKE_MATERIALS */',source('take.glsl')+source('crossing.glsl'))
            attach(self.id,shader(src,stage))
        link(self.id)
        check(self.id,'Program',0x8b82)
        self.address={}

def lettering():
    arr,surface=canvas(2048,512*13)
    c=surface.getCanvas()
    pen=Print(c,2048,512*13)
    for j,(label,face,sz,gap) in enumerate([
        ('拒绝授权','bold',373,18),('MITNC','sans',368,15),('CUDA','bold',451,9),
        ('Kimi','bold',435,2),('AMD','bold',415,10),('NVIDIA','bold',366,10),
        ('K3.1 Pro','mono',217,16),('MI355X','mono',314,12),('GB300 NVL72','mono',287,3),
        ('滚','song',434,0),('木','song',434,0),('协','song',434,0),('议','song',434,0)]):
        c.save()
        if j>=9:
            c.translate(1024,0)
            c.scale(4,1)
            c.translate(-1024,0)
        pen.txt(label,1024,j*512+256,sz,face,0xffffff,1.,gap,1736)
        c.restore()
    return pictex(arr)

def circuitry():
    rng=np.random.default_rng(418)
    arr,surf=canvas(2048,2048)
    c=surf.getCanvas()
    c.clear(0xff000000)
    for turn in range(4):
        c.translate(2048,0)
        c.rotate(90)
        for i in range(84):
            u=1024+(i-41.5)*21.
            q=1024+(i-41.5)*11.
            y0=18.*rng.integers(0,7)
            y1=98+abs(i-41.5)*7.5
            y2=y1+abs(u-q)
            hot=rng.choice([0xfbc646,0xaf0a01,0x920000,0x551205,0x46e9ae])
            path=sk.Path()
            path.moveTo(u,y0)
            path.lineTo(u,y1)
            path.lineTo(q,y2)
            path.lineTo(q,max(y2+38.,984-rng.integers(0,5)*41.))
            c.drawPath(path,brush(int(hot),1.,rng.uniform(2.25,5.)))
            c.drawCircle(u,y0,6.25,brush(0xff9625))
            c.drawCircle(u,y0,2.7,brush(0))
            if i%4==0:
                for j in range(6):
                    c.drawRect(sk.Rect.MakeXYWH(u+6,19*j+11,9,12),brush(0xa60203))
    return pictex(arr)

def target(w,h):
    a=Tex(w,h,True,True,True)
    a.go()
    mip(T)
    a.target()
    rb=gen('Renderbuffers')
    api('BindRenderbuffer',U,U)(0x8d41,rb)
    api('RenderbufferStorage',U,U,I,I)(0x8d41,0x81a6,w,h)
    api('FramebufferRenderbuffer',U,U,U,U)(FRAME,0x8d00,0x8d41,rb)
    assert api('CheckFramebufferStatus',U,out=U)(FRAME)==0x8cd5
    return a

class Stage:
    def __init__(self,w=2560,h=1440):
        self.w,self.h=w,h
        self.size=(w,h)
        self.sky=Program(source('sky.glsl'))
        self.light=Finish()
        self.grade=Program(source('proof.glsl'))
        self.cube=Mesh(cube(),[3,3,1],True)
        self.chess={k:Mesh(piece(k,80),[3,3,1],True) for k in ('pawn','rook','king','queen','bishop')}
        self.noise=pictex(np.random.default_rng(371).integers(0,256,(512,512,4),'u1'))
        for k in [0x2802,0x2803]:param(T,k,0x2901)
        self.label=lettering()
        self.wires=circuitry()
        self.sun=target(3072,3072)
        self.mirror=target(w//2,h//2)
        self.scene=target(w,h)
        self.out=Tex(w,h,True)
        self.clearColor=api('ClearColor',F,F,F,F)
        self.towers=spires(9)

    def still(self,t,eye=None,look=None,lens=None,roll=0,exposure=.93,aperture=.008,route=0,
              layout=arrange,glow=1.,focus=None,turn=None,lift=0.,beat=-1.,screen=None,crossing=False,
              memory=0.,steps=None,sunset=0.,refined=False):
        sc=Shot(t,False,True)
        if beat>=0:sc.part=3
        if turn is not None:sc.flip=turn
        boxes,cast=layout(sc)
        if 'splinter' in cast and 'splinter' not in self.chess:
            from .shatter import prism
            self.chess['splinter']=Mesh(prism(),[3,3,1],True)
        eye=np.array(eye if eye is not None else sc.eye,dtype=float)
        look=np.array(look if look is not None else sc.aim,dtype=float)
        front=unit(look-eye)
        R=unit(np.cross(front,[0,1,0]))
        A=unit(np.cross(R,front))
        args=dict(eye=eye,right=R*cos(roll)+A*sin(roll),up=A*cos(roll)-R*sin(roll),
                  front=front,focal=lens or sc.f,res=self.size,t=t,part=sc.part,lift=lift)
        self.sun.target()
        self.clearColor(1.,1.,1.,1.)
        clear(0x4100)
        args.update(grainTex=self.noise)
        def subjects(mode):
            self.light(**args,engraving=self.label,trace=self.wires,route=route,crossing=float(crossing),
                       beat=beat,screenTex=screen if screen is not None else self.noise,
                       memory=memory,refined=float(refined),stepsTex=steps if steps is not None else self.noise,
                       lightMap=self.sun if mode!=1 else self.noise,
                       bounce=self.mirror if mode==0 else self.noise,**{'pass':mode})
            enable(0x0b71)
            if mode!=1 and not crossing:self.cube.draw(self.towers)
            self.cube.draw(boxes)
            for k,instances in cast.items():
                if len(instances):self.chess[k].draw(instances)
            no(0x0b71)
        subjects(1)
        self.mirror.target()
        self.clearColor(0,0,0,0)
        clear(0x4100)
        if sc.part in [0,3,4]:subjects(2)
        self.mirror.go()
        mip(T)
        self.scene.target()
        clear(0x4100)
        Material.__call__(self.sky,**args,revolt=0.,crossing=float(crossing),beat=beat,sunset=sunset)
        draw(4,0,3)
        subjects(0)
        self.scene.go()
        mip(T)
        self.out.target()
        self.grade(field=self.scene,grainTex=self.noise,size=self.size,focus=focus or np.linalg.norm(eye-look),
                   aperture=aperture,gain=exposure,t=t,glow=glow,lift=lift,beat=beat,refined=float(refined))
        return self.out.frame()
