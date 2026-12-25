"""Local one-take review. Run python -m overturn.take from film/."""
import argparse
import tempfile
from pathlib import Path
import cv2
import numpy as np
from gpu import Tex
from .fever import FILM,FPS,N,BEAT,frame,master
from .take_camera import flight
from . import take_titles
from .stage import Stage
from .animatic import render

DEST=FILM/'out/翻盘/Fever Pitch 02'
VIDEO='翻盘·Fever Pitch·一镜到底.mp4'
MARKS=[0,3.86,4,6.25,8.1,11,15,18.62,23,24,25,26,28,30,36,44,48,50,59.1,
       67.1,73.3,80,84,92,94.2,96.52,100,104,108,115.2,126,133,139,148]
FRAMES=[frame(b) for b in MARKS]

class Picture:
    camera=staticmethod(flight)
    def __init__(self,scale=1.5,*,titles=take_titles,output_scale=1):
        self.titles=titles
        self.gpu=Stage(int(1920*scale),int(1080*scale))
        self.output_scale=output_scale
        self.output_size=(1920*output_scale,1080*output_scale)
        self.screen=Tex(*self.output_size,mm=True)
        self.previous=None

    def ui(self,b):
        # Hold the texels still when the dialogue itself has stopped moving.
        if not 3.68<=b<23.46:return
        for lo,hi in [(3.68,6.25),(6.97,8.1),(8.65,10),(11.55,14),(15.7,18.62),
                      (19.3,21.44),(22.,23.46)]:
            if lo<b<hi:
                b=(lo+hi)*.5
                break
        if b!=self.previous:
            data=self.titles.panel(b,self.output_scale) if self.output_scale!=1 else self.titles.panel(b)
            self.screen.push(data)
            self.previous=b

    def frame(self,i):
        b=float(np.interp(i,FRAMES,MARKS))
        return self.expose(b,1/(FPS*BEAT))

    def expose(self,b,step,*,clean=False):
        self.ui(b)
        count=1
        if (22.3<b<27.3 or 27.8<b<28.83 or 34.27<b<36.22 or 46<b<50.5 or
            92.24<b<94.95 or 100<=b<104.4 or 121.4<b<125.74):count=4
        if 99.99<b<100.45 or 34.76<b<35.81:count=6
        if 71<b<79 or 32.9<b<34.28 or 104.4<=b<106:count=2
        acc=None
        for j in range(count):
            dt=((j+.5)/count-.5)*.55*step
            u=b+dt
            for stop in [23,24,25,26,28,36,100]:
                if b>=stop:u=max(u,stop)
                else:u=min(u,stop-.0001)
            a=self.gpu.still(**self.camera(u,self.screen))
            if a.shape[1]!=self.output_size[0]:
                a=cv2.resize(a,self.output_size,interpolation=cv2.INTER_AREA)
            if acc is None:acc=a
            else:cv2.addWeighted(acc,j/(j+1),a,1/(j+1),0,acc)
        return acc if clean else self.titles.labels(acc,b)

def build(replace=False):
    DEST.mkdir(parents=True,exist_ok=True)
    if (DEST/VIDEO).exists() and not replace:raise FileExistsError(DEST/VIDEO)
    with tempfile.TemporaryDirectory(dir=DEST) as folder:
        folder=Path(folder)
        wav=folder/'mix.wav'
        master(wav,longtake=True)
        render(folder/VIDEO,wav,Picture(),MARKS[:-1],'翻盘  /  Fever Pitch  ·  一镜到底')
        (folder/VIDEO).replace(DEST/VIDEO)

if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('--replace',action='store_true')
    build(cli.parse_args().replace)
