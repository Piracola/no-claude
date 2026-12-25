"""Longer personal cut. Re-render the previous episode's clean plates on the key."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys
import hashlib
import gc
import numpy as np
import cv2
from .fever import RATE,FPS,FILM,foley,write_mix
from .rescore import Edit,LAY_STEP,WAKE_IN,WAKE_SKIP,WAKE_HIT,WAKE_STEP

DEST=FILM/'out/翻盘/第二座长阶'
PRODUCT_DIR=DEST.parent/'拒绝授权'
COST_DIR=DEST.parent/'重写成本'
MOTION_DIR=DEST.parent/'绕开我'
RELEASE_DIR=DEST.parent/'发布'

def record(folder,scale=1):
    from eclipse38.picture import Picture
    from eclipse34.titles import DROP
    stage=Picture(1920*scale,1080*scale)
    cv2.setNumThreads(3)
    for k in range(1142,1358):
        pixels=stage.frame(k,clean=not DROP<=k<DROP+37)
        path=folder/f'{k}.png'
        ok=cv2.imwrite(str(path),cv2.cvtColor(pixels,cv2.COLOR_RGBA2BGR),[cv2.IMWRITE_PNG_COMPRESSION,1])
        if not ok:raise OSError(str(path))

class Cut:
    def __init__(self,key,*,product=False,cost=False,motion=False,margin=False):
        self.margin=margin
        self.motion=motion=motion or margin
        self.cost=cost=cost or motion
        self.product=product or cost
        if self.product and key!='lay':raise ValueError('The product edit uses Lay Down only')
        self.dest=MOTION_DIR if motion else COST_DIR if cost else PRODUCT_DIR if product else DEST
        if margin:self.dest=RELEASE_DIR
        edit=self.base=Edit(key,crossing=True)
        self.key=key
        self.file='翻盘-1080p.mp4' if margin else f'翻盘·{self.dest.name}·{edit.title}.mp4'
        self.title=edit.title
        self.opening=12*LAY_STEP if key=='lay' else 16*WAKE_STEP
        self.before=2*self.opening+(16*LAY_STEP if cost else 0.)
        self.after=16*(LAY_STEP if key=='lay' else 60/109)
        self.offset=round(self.before*FPS)
        self.intro=round(self.opening*FPS)
        self.hit=round((6*LAY_STEP+.061 if key=='lay' else 8*WAKE_STEP)*FPS)
        self.insert=self.oldframe(18.62)
        self.returning=self.oldframe(123.5)+self.offset
        self.count=round((edit.duration+self.before+self.after)*FPS)
        self.duration=self.count/FPS
        self.demo0=self.intro+self.insert
        self.demo1=self.offset+self.insert
        self.endlen=self.count-self.returning
        self.marks=sorted(set([0,self.hit,self.demo0,self.demo1,self.returning,
             round(self.returning+.31*self.endlen),round(self.returning+.62*self.endlen),
             round(self.returning+.81*self.endlen)]+
             [int(i)+(self.intro if i<self.insert else self.offset)
               for i in edit.frames if i<self.returning-self.offset]))

        if cost:
            from .rewrite_cost import SCENES
            self.marks=sorted(set(self.marks+[self.demo_frame(q) for q,_,_ in SCENES]))

    def demo_frame(self,q):
        return self.demo0+round(q*(self.demo1-self.demo0)/28)

    def oldframe(self,b):
        return int(np.argmin(abs(self.base.position(np.arange(self.base.count))-b)))

    def time(self,b):
        return (self.oldframe(b)+(self.intro if b<18.62 else self.offset))/FPS

    def at(self,b):
        if b<123.5:
            return self.base.at(b)+round(RATE*(self.opening if b<18.62 else self.before))
        u=np.interp(b,[123.5,126,133,139,146,148],[0,.084,.34,.51,.93,1.])
        return round(RATE*(self.returning+self.endlen*u)/FPS)

    def mix(self):
        song=self.base
        if hashlib.sha256(song.src.read_bytes()).hexdigest()!=song.digest:
            raise ValueError('Recording changed: '+song.title)
        lay=self.key=='lay'
        start=0. if lay else WAKE_IN-self.before
        src=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(song.src),
                '-vn','-ss',str(start),'-t','182' if lay else '100','-ar',str(RATE),'-ac','2',
                '-f','f32le','pipe:1']),'<f4').reshape(-1,2)
        n=self.count*(RATE//FPS)
        music=src[:n].copy()
        def join(mid,width,offset):
            a,b=[round(RATE*q) for q in (mid-.5*width,mid+.5*width)]
            skip=round(RATE*offset)
            f=(.5-.5*np.cos(np.linspace(0,np.pi,b-a,dtype='float32')))[:,None]
            music[a:b]+=f*(src[a+skip:b+skip]-music[a:b])
            music[b:]=src[b+skip:n+skip]
        t=self.before
        end=self.duration
        if lay:
            # The original sax outro now plays through the sixteen previously cut beats.
            if self.cost:
                # Bring the recording's instrumental phrase under the two frameworks.
                # Then resume the original vocal and outro at the same visual hits.
                join(.061+31.92*LAY_STEP,.49,64*LAY_STEP)
                join(.061+47.82*LAY_STEP,.43,-16*LAY_STEP)
                join(.061+83.75*LAY_STEP,2.22,120*LAY_STEP)
            else:
                join(.061+67.75*LAY_STEP,2.22,136*LAY_STEP)
            envelope=[(0,-9),(.21,-.7),(8,-.7),(10.3,0),(t+9.4,0),
                      (t+10.21,-1.1),(t+27.5,-1.1),(t+30.56,-.4),(t+37,.55),
                      (t+40.65,0),(t+41,.4),(t+46.2,.2),(t+50.9,-1.1),
                      (end-11,-1.7),(end-7,-2.7),(end-4.5,-4.6),(end-2.21,-6),
                      (end-1.43,-7),(end-.91,-13),(end-.41,-66),(end-.27,-96)]
        else:
            drop=t+WAKE_HIT
            join(276.753-start,1.91,WAKE_SKIP)
            # Return to a matching instrumental bar before the last vocal entry.
            join(drop+25.8*60/109,2.1,WAKE_SKIP-self.after)
            envelope=[(0,-96),(.21,-11),(.81,-3.6),(7,-2.8),(t+10.5,-2.6),
                      (t+15.4,-1.6),(t+17.31,-.5),(t+24.6,-.5),(t+30,-1.5),
                      (t+40,-.7),(drop-.24,-.75),(drop,.85),(drop+5,.5),
                      (drop+11,-.9),(drop+15,-1.5),(end-6,-1.7),(end-3.64,-2.6),
                      (end-2.54,-6.5),(end-2.01,-21),(end-1.79,-96)]
        seconds=np.arange(n)/RATE
        music*=np.power(10.,np.interp(seconds,*zip(*envelope))/20.).astype('f')[:,None]
        music[:720]*=np.linspace(0,1,720)[:,None]
        music[seconds>=envelope[-1][0]]=0
        effects=foley(np.zeros_like(music),self.at,True)
        # Reuse the exact licensed impact and click excerpts already in the project.
        import soundfile as sf
        from .fever import ROOT
        fx,rate=sf.read(next((ROOT/'audio').glob('music-20s-*.wav')),dtype='float32')
        assert rate==RATE
        def strike(center,left,mark,right,gain):
            x=fx[round(left*RATE):round(right*RATE)].copy()
            x[:240]*=np.linspace(0,1,240)[:,None]
            x[-2400:]*=np.linspace(1,0,2400)[:,None]
            pos=round((center+left-mark)*RATE)
            effects[pos:pos+len(x)]+=gain*x
        strike(self.hit/FPS,4.89,5.037,6.42,.73)
        strike((self.hit+27)/FPS,12.33,12.49,14.92,.51)
        if self.cost:
            from .rewrite_cost import RISE
            for start in RISE:
                for j in range(7):
                    strike(self.demo_frame(start+.5*j+.25)/FPS,0,.067,.29,.26+.031*j)
            strike(self.demo_frame(17)/FPS,3.34,3.463,3.81,1.06)
            strike(self.demo_frame(17)/FPS,4.93,5.037,5.85,.67)
        else:
            for start in [.105,.509]:
                for j in range(6):
                    strike((self.demo0+(start+.032*j)*(self.demo1-self.demo0))/FPS,0,.067,.29,.28+.027*j)
        strike((self.returning+self.endlen*.69)/FPS,7.98,8.005,9.89,.94)
        return music+effects*(.82 if lay else .69)

    def build(self,plates,replace=False,master=False):
        from .animatic import render
        from .reprise_world import Picture
        cv2.setNumThreads(5)
        if master and not self.margin:raise ValueError('The 4K master uses the final margin cut')
        target=RELEASE_DIR/'翻盘-4K.mp4' if master else self.dest/self.file
        if target.exists() and not replace:raise FileExistsError(target)
        target.parent.mkdir(parents=True,exist_ok=True)
        with TemporaryDirectory(dir=target.parent) as directory:
            temp=Path(directory)
            wav=temp/'mix.wav'
            write_mix(wav,self.mix(),self.title)
            gc.collect()
            movie=Picture(self,plates,scale=2 if master else 1.5,output_scale=2 if master else 1)
            render(temp/self.file,wav,movie,title=target.stem,count=self.count,
                   artist=self.base.credit,keyframes=self.marks)
            (temp/self.file).replace(target)

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('name',choices=['lay','wake','both','plates'])
    cli.add_argument('--plates',type=Path)
    version=cli.add_mutually_exclusive_group()
    version.add_argument('--product',action='store_true',help='Product-use script for Lay Down')
    version.add_argument('--cost',action='store_true',help='Framework cost example for Lay Down')
    version.add_argument('--motion',action='store_true',help='Animated subtitles and staged comparison')
    version.add_argument('--margin',action='store_true',help='NVIDIA earnings and the benchmark reversal')
    cli.add_argument('--master',action='store_true',help='Native 4K publication master for --margin')
    cli.add_argument('--replace',action='store_true')
    args=cli.parse_args()
    if args.master and args.name!='plates' and not args.margin:cli.error('--master requires --margin')
    if (args.product or args.cost or args.motion or args.margin) and args.name!='lay':cli.error('This version requires lay')
    if args.name=='plates':
        if not args.plates:cli.error('plates requires --plates FOLDER')
        record(args.plates,2 if args.master else 1)
        return
    if args.plates:
        for key in (['lay','wake'] if args.name=='both' else [args.name]):
            Cut(key,product=args.product,cost=args.cost,motion=args.motion,margin=args.margin).build(args.plates,args.replace,args.master)
        return
    with TemporaryDirectory() as tmp:
        def run(key):
            cmd=[sys.executable,'-X','utf8','-u','-m','overturn.reprise',key,'--plates',tmp]
            if args.product and key!='plates':cmd+=['--product']
            if args.cost and key!='plates':cmd+=['--cost']
            if args.motion and key!='plates':cmd+=['--motion']
            if args.margin and key!='plates':cmd+=['--margin']
            if args.master:cmd+=['--master']
            if args.replace:cmd+=['--replace']
            subprocess.run(cmd,check=True)
        run('plates')
        for key in (['lay','wake'] if args.name=='both' else [args.name]):run(key)

if __name__=='__main__':main()
