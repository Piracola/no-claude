"""Review cut for Richz / Fever Pitch. Run from film with python -m overturn.animatic."""
import argparse
from pathlib import Path
import time
import subprocess
import tempfile
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np
import skia as sk
from .fever import BEAT, RATE, FPS, N, VIDEO, DUB, DEST, FILM, CUTS, master, frame
from .motion import shot
from . import s
from .boards import GOLD, IVORY, BG, ink, measure, Stage
TIMES=sorted(set(CUTS.values())|{24,25,26,41,84,96.52,107,148})
MARKS=[frame(q) for q in TIMES]

def chat(g,b):
    c=g.c
    c.clear(0xff2c2925)
    g.grad((1530,620),(100,175),0x966245,.5)
    g.grad((1200,184),(988,1005),0x101f26,.87)
    g.grad((99,477),(1893,950),0x27404b,.49)
    u=s(14.27,15.48,b)
    g.bubble(156+253*u,-260,1733-385*u,477-51*u,True,.71)
    g.txt('我不同意你们用我的代码训练 Claude',1012+69*u,67,95-20*u,'sans',0x221811,.75,1,1564-373*u)
    msg='已为你们自动切换到手写代码'
    run,r=measure(msg,'sans',128,2)
    x0=960-r.centerX()+run[msg.index('手写')][1]
    x1=960-r.centerX()+run[msg.index('代码')][1]
    select=s(11,11.55,b)
    with g.at(960,522-u*254,1.-u*.44):
        c.translate(-960,-522)
        g.txt(msg,960,522,128,'sans',0xf3cf9e,.76,2)
        if b<15:
            l=x1-(x1-x0)*select
            a=1-s(14.25,14.92,b)
            g.rect(l-4,425,x1-l+7,196,0xf56137,a)
            c.save()
            c.clipRect(sk.Rect.MakeLTRB(l,410,x1,644))
            g.txt(msg,960,522,128,'sans',IVORY,a,2)
            c.restore()
            g.rect(l-3,416,6,212,IVORY,a)
            g.dot(l-4,414,11,IVORY,a)
            g.dot(x1+4,630,11,IVORY,a)
    if b>=15:
        a=s(15,15.46,b)
        dy=51*(1-a)
        g.bubble(173,426+dy,1532,324,False,a,42)
        g.sender(271,517+dy,a,'Anthropic',70)
        g.txt('好的，那我让 Claude 重写一份',236,643+dy,103,'sans',IVORY,s(15.28,15.88,b),1,1385,True)
    for y in range(1,1080,4):g.rect(0,y,1920,1,0x100808,.12)
    caption(g,b,11,14.86,'等等，手写？',93,'song',GOLD)
    caption(g,b,19.2,23,'那我选的 MITNC，岂不就成了……',73)

def caption(g,b,lo,hi,txt,size=78,face='sans',color=IVORY,y=911):
    if not lo<=b<hi:return
    a=s(lo,lo+.38,b)*(1-s(hi-.42,hi,b))
    g.shade(.58,.865,.95*a)
    g.shadow(txt,960,y+18*(1-a),size,face,color,a,1,1630)

def comparison(g,b):
    g.shade(.454,.666,.978)
    g.grad((0,228),(0,12),BG,.92)
    g.txt('Kimi K3.1 Pro    /    每位用户每秒 571 个 token',960,94,52,'sans',IVORY,1.,.45,1600)
    left=s(83.97,84.35,b)
    right=s(81.9,82.23,b)
    g.txt('GPT-Ada 优化后',705,621,53,'sans',IVORY,1.,1,473)
    g.txt('此前最佳公开方案',1215,621,53,'sans',IVORY,1.,1,475)
    g.txt('2.09×',705,750+(1-left)*25,145+12*left*(1-s(84.35,84.92,b)),'song',GOLD,left,0,430)
    g.txt('1×',1215,750+(1-right)*20,125,'song',IVORY,right)
    g.rect(959,593,2,226,0xeed5af,.32)
    g.txt('单位成本吞吐量',960,914,72,'sans',IVORY,1.,2)
    g.txt('SemiAnalysis    /    InferenceX   ·   AgentX',960,1015,34,'mono',0xb6b2a7,1.,0,1260)

def titles(g,b):
    caption(g,b,30,36,'我的小工具，AI 能重写',78)
    caption(g,b,36,41.8,'如果要换掉的，是它呢？',89,'song')
    if 50<=b<60:
        a=s(50,50.46,b)*(1-s(59.5,60,b))
        g.shade(.425,.86,.974*a)
        g.txt('换块芯片，程序能跑',960,761,76,'sans',IVORY,a)
        g.txt('还能跑得一样快、一样省吗？',960,908,94,'song',GOLD,a*s(52.8,53.3,b),2,1610)
    caption(g,b,60,68,'OpenAI 让 GPT-Ada 给它加速',79)
    caption(g,b,68,74,'先重写 GPU 上的计算内核')
    caption(g,b,74,80,'再让多块 GPU 重新分工')
    if 80<=b<94:comparison(g,b)
    caption(g,b,94,99.93,'所以，CUDA 要输了？',101,'song')
    caption(g,b,108,116,'同一个 AI，也在帮英伟达加速',88,'song',GOLD)
    if 116<=b<126:
        a=s(116,116.45,b)*(1-s(125.57,126,b))
        g.shade(.46,.875,.97*a)
        g.txt('AI 不必重写整个 CUDA',960,765,75,'sans',IVORY,a)
        g.txt('只要让最烧钱的那一步，多一个选择',960,905,87,'song',GOLD,a*s(118.,118.48,b),2,1610)
    caption(g,b,126,133,'我还是会按下这个键',79)
    caption(g,b,133,139,'只是，也许有一天',76)
    caption(g,b,139,145.7,'它连问都不用问了',111,'song',GOLD,887)
    if b>146:g.rect(0,0,1920,1080,0,s(146,147.25,b))

class Picture:
    def __init__(self,scale=1.5):
        self.gpu=Stage(int(1920*scale),int(1080*scale))
        self.old=cv2.VideoCapture(str(FILM/'out/V3.8/ECLIPSE-COUNT-Wake-1080p.mp4'))
        if not self.old.isOpened():raise FileNotFoundError('V3.8 reference cut required')
        self.lut=np.interp(np.arange(256),[0,19,61,128,214,255],[0,24,79,145,221,255]).astype('uint8')

    def recall(self,i,b):
        src=1200+i if i<frame(4) else 1370+i-frame(4)
        if int(self.old.get(cv2.CAP_PROP_POS_FRAMES))!=src:
            self.old.set(cv2.CAP_PROP_POS_FRAMES,src)
        ok,a=self.old.read()
        if not ok:raise RuntimeError(f'Cannot decode V3.8 frame {src}')
        rgb=cv2.cvtColor(cv2.LUT(a,self.lut),cv2.COLOR_BGR2RGBA)
        if i<frame(4):
            surface,g=ink(rgb)
            g.shade(.69,.887,1.)
            g.txt('上次，我用 MITNC 拒绝了 Anthropic',960,923,78,'sans',IVORY,1.,1.,1600)
        elif b>10.1:
            u=s(10.1,11,b)
            z=1+u*.887
            matrix=np.array([[z,0,960*(1-z)],[0,z,540-z*(540+u*221)]])
            rgb=cv2.warpAffine(rgb,matrix,(1920,1080),borderMode=cv2.BORDER_REPLICATE)
        return rgb

    def frame(self,i):
        # Interpolate between the nearest display frames, never quantize camera motion.
        b=float(np.interp(i,MARKS,TIMES))
        if i<frame(11):return self.recall(i,b)
        if i<frame(23):
            pixels=np.empty((1080,1920,4),'uint8')
            surf,g=ink(pixels)
            chat(g,b)
            return pixels
        moving=35.37<b<36 or 41.37<b<44 or 48.7<b<50 or 66.36<b<68.15 or 99.52<b<107 or 124.84<b<126
        if moving:
            dt=.225/(BEAT*FPS)
            # Symmetric shutter with independent scene samples, including all the flying pieces.
            lo=max(q for q in [23,36,50,74,80,94,100,126] if q<=b)
            hi=min(q for q in [36,50,74,80,94,100,126,148] if q>b)
            t1=max(lo,b-dt)
            t2=min(hi-.0001,b+dt)
            pixels=cv2.addWeighted(self.gpu.still(**shot(t1)),.5,self.gpu.still(**shot(t2)),.5,0.)
        else:pixels=self.gpu.still(**shot(b))
        surf,g=ink(pixels)
        titles(g,b)
        if pixels.shape[1]!=1920:
            return cv2.resize(pixels,(1920,1080),interpolation=cv2.INTER_AREA)
        return pixels

def render(path,audio,picture=None,marks=None,title='翻盘  /  Fever Pitch  ·  卡点预演',
           *,count=N, artist='Richz (music)',keyframes=None):
    p=picture if picture is not None else Picture()
    beats=marks if marks is not None else CUTS.values()
    if keyframes is None:keyframes=[frame(b) for b in beats]
    w,h=getattr(p,'output_size',(1920,1080))
    rates=('40M','72M','144M') if w==3840 else ('12M','24M','36M')
    # Use regular keyframes and a clean entry at beat 94 for the alternate music cut.
    cmd=['ffmpeg','-hide_banner','-loglevel','error','-n','-f','rawvideo','-pix_fmt','rgba',
         '-s',f'{w}x{h}','-r',str(FPS),'-i','pipe:0','-i',str(audio),'-map','0:v','-map','1:a',
         '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
         '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
         '-c:v','h264_nvenc','-preset','p6','-tune','hq','-profile:v','high','-rc','vbr','-cq','17',
         '-b:v',rates[0],'-maxrate',rates[1],'-bufsize',rates[2],'-rc-lookahead','24',
         '-spatial-aq','1','-aq-strength','6','-bf','3','-forced-idr','1','-g','48',
         '-force_key_frames',','.join(str(f/FPS) for f in keyframes),
         '-c:a','aac','-b:a','256k','-ar',str(RATE),'-movflags','+faststart',
         '-metadata','title='+title,'-metadata','artist='+artist,str(path)]
    enc=subprocess.Popen(cmd,stdin=subprocess.PIPE,bufsize=1024*1024)
    t=time.perf_counter()
    try:
        with ThreadPoolExecutor(1) as writer:
            prev=None
            for i in range(count):
                a=p.frame(i)
                if a.shape!=(h,w,4) or a.dtype!=np.uint8:raise ValueError(f'Invalid frame {i}: {a.shape}')
                if prev is not None: prev.result()
                prev=writer.submit(enc.stdin.write,a)
                if i%240==0:print(i,'/',count,round(time.perf_counter()-t,2),'sec',flush=True)
            prev.result()
    finally:
        enc.stdin.close()
        if picture is None:p.old.release()
        if enc.wait():raise RuntimeError('Encoder failed')

def alternate(path,video,audio):
    # Use the identical encoded pictures from the duel through both chips lighting up.
    start=frame(94)/FPS
    duration=(frame(116)-frame(94))/FPS
    # Stop by frame count first. Trimming a B-frame stream by time alone can
    # retain the first packets of the following camera move in decode order.
    clip=path.with_suffix('.silent.mp4')
    subprocess.run(['ffmpeg','-v','error','-n','-ss',str(start),'-i',str(video),'-an',
        '-frames:v',str(frame(116)-frame(94)),'-c:v','copy',str(clip)],check=True)
    subprocess.run(['ffmpeg','-v','error','-n','-i',str(clip),'-ss',str(start),
        '-i',str(audio),'-t',str(duration),'-map','0:v','-map','1:a','-c:v','copy',
        '-af',f'afade=t=in:st=0:d=0.06,afade=t=out:st={duration-.28}:d=0.28',
        '-c:a','aac','-b:a','256k','-movflags','+faststart',
        '-metadata','title=翻盘  /  Fever Pitch  ·  副歌对照',str(path)],check=True)

def build(replace):
    DEST.mkdir(exist_ok=True,parents=True)
    if not replace and any((DEST/name).exists() for name in [VIDEO,DUB]):
        raise FileExistsError('Review exists. Use --replace only for this edit.')
    with tempfile.TemporaryDirectory(dir=DEST) as folder:
        folder=Path(folder)
        source=folder/'mix.wav'
        master(source)
        render(folder/VIDEO,source)
        master(source,True)
        alternate(folder/DUB,folder/VIDEO,source)
        for name in [VIDEO,DUB]:
            (folder/name).replace(DEST/name)
    from .review import publish
    publish()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--replace',action='store_true')
    build(parser.parse_args().replace)
