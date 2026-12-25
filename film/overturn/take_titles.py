"""Dialogue printed on the physical key, plus the editorial overlay."""
from functools import lru_cache
from dataclasses import dataclass
import numpy as np
import cv2
import skia as sk
from engine import canvas
from .boards import ink,GOLD,IVORY,measure,Print,brush
from .animatic import caption,comparison
from . import s

@lru_cache(1)
def background(scale=1):
    pixels,surface=canvas(1920*scale,1080*scale)
    c=surface.getCanvas()
    c.scale(scale,scale)
    c.clear(0xff16202a)
    g=Print(c,1920,1080)
    g.grad((1530,620),(100,175),0x966245,.52)
    g.grad((1200,184),(988,1005),0x101f26,.87)
    g.grad((99,477),(1893,950),0x27404b,.53)
    g.grad((960,660),(960,1080),0x09090a,.93)
    return pixels

@dataclass(frozen=True)
class Dialogue:
    ask:str='能用你的代码训练 Claude 吗？'
    reply:str='我不同意你们用我的代码训练 Claude'
    receipt:str='已为你们自动切换到手写代码'
    pause:str='等等，手写？'
    retort:str='好的，那我让 Claude 重写一份'
    tag:str='那我选的 MITNC，岂不就成了……'
    imagined:bool=False
    response_name:str='Anthropic'

def panel(b,words=Dialogue(),scale=1):
    pixels=background(scale).copy()
    surface,g=ink(pixels)
    move=s(14.06,15.58,b)
    y=365*move
    width=1416 if words.imagined else 1196
    g.bubble(129,94-y,width,248,False,1.)
    if words.imagined:
        g.sender(213,166-y,1.,'',58)
        g.txt('假如 Anthropic 问我',260,166-y,56,'sans',0xf3b183,1.,1,left=True)
    else:
        g.sender(213,166-y,1.,'Anthropic',58)
    g.txt(words.ask,196,265-y,81,'sans',IVORY,1.,1,width-122,True)
    out=s(6.25,6.97,b)
    pos=483-y+36*(1-out)
    g.bubble(304,pos-86,1480,172,True,out)
    g.txt(words.reply,1040,pos,84,'sans',0x211814,out,1,1373)
    row=words.receipt
    run,r=measure(row,'sans',98,2)
    x0=960-r.centerX()+run[row.index('手写')][1]
    x1=960-r.centerX()+run[row.index('代码')][1]
    a=s(8.1,8.65,b)
    with g.at(960,718-y-66*move+26*(1-a),1.+.109*s(10.,11.,b)-.32*move):
        g.c.translate(-960,-521)
        g.txt(row,960,521,98,'sans',GOLD,a,2)
        if 10.84<b<15.42:
            f=s(10.89,11.35,b)
            l=x1-(x1-x0)*f
            k=1-s(14.17,15.3,b)
            g.rect(l-4,447,x1-l+7,142,0xfd5523,k)
            g.c.save()
            g.c.clipRect(sk.Rect.MakeLTRB(l,445,x1,601))
            g.txt(row,960,521,98,'sans',IVORY,k,2)
            g.c.restore()
            g.rect(l-3,435,6,167,IVORY,k)
            g.dot(l-3,437,10,IVORY,k)
            g.dot(x1+3,601,10,IVORY,k)
    if 11<=b<14.67:
        g.txt(words.pause,960,933,99,'song',IVORY,s(11.06,11.52,b)*(1-s(14.,14.67,b)),2)
    if b>14.72:
        a=s(14.8,15.48,b)
        dy=108*(1-a)
        g.bubble(127,423+dy,1576,324,False,a,42)
        if words.response_name=='Anthropic':
            g.sender(225,511+dy,a,words.response_name,67)
        else:
            g.sender(225,511+dy,a,'',67)
            g.txt(words.response_name,277,511+dy,56,'sans',0xf3b183,a,1,left=True)
        g.txt(words.retort,196,639+dy,105,'sans',IVORY,s(15.,15.56,b),1,1439,True)
        g.txt(words.tag,960,917,83,'sans',IVORY,
              s(18.62,19.29,b)*(1-s(21.45,22.,b)),1,1593)
    return pixels

@lru_cache(maxsize=5)
def ramps(st,ed,color,opacity,w,h):
    # Store just the nonzero rows of the alpha and premultiplied RGB ramps.
    t=np.clip(((np.arange(h)+.5)*1080/h-st)/(ed-st),0.,1.)*opacity
    y0,y1=np.flatnonzero(t>0)[[0,-1]]
    t=t[y0:y1+1,None,None]
    ink=np.array([color>>16&255,color>>8&255,color&255,0])
    add=cv2.repeat(np.rint(t*ink).astype('uint8'),1,w)
    coef=np.clip(np.rint(255-t*np.array([255,255,255,0])),0,255).astype('uint8')
    return slice(y0,y1+1),cv2.repeat(coef,1,w),add

def overlay(pixels):
    surface,g=ink(pixels)
    def shade(start,end,color,alpha):
        if alpha<=0:return
        rows,atten,ink=ramps(start[1],end[1],color,alpha,pixels.shape[1],pixels.shape[0])
        buf=pixels[rows]
        cv2.multiply(buf,atten,buf,scale=1/255.)
        cv2.add(buf,ink,buf)
    g.grad=shade
    return surface,g

def labels(pixels,b):
    surface,g=overlay(pixels)
    caption(g,b,-.4,4.01,'上次，我用 MITNC 拒绝了 Anthropic',77,'sans',IVORY,945)
    caption(g,b,30,35.25,'我的小工具，AI 能重写',78)
    if 35.94<=b<42.:
        a=s(35.94,36.,b)*(1-s(41.19,42.,b))
        g.shade(.567,.857,.95*a)
        g.shadow('如果要换掉的是它呢？',960,903,92,'song',IVORY,a,2,1620)
    if 49.3<=b<59.3:
        a=s(49.3,50.06,b)*(1-s(58.5,59.3,b))
        g.shade(.425,.86,.974*a)
        g.txt('换块芯片，程序能跑',960,761,76,'sans',IVORY,a)
        g.txt('还能跑得一样快、一样省吗？',960,908,94,'song',GOLD,a*s(52.8,53.3,b),2,1610)
    caption(g,b,59.1,67.05,'OpenAI 让 GPT-Ada 给它加速',79)
    caption(g,b,67.1,73.3,'先重写 GPU 上的计算内核')
    caption(g,b,73.3,79.6,'再让多块 GPU 重新分工')
    if 79.77<b<92.52:
        a=s(79.77,80.38,b)*(1-s(91.73,92.52,b))
        if a<1:
            before=pixels.copy()
        comparison(g,b)
        if a<1:
            cv2.addWeighted(pixels,a,before,1-a,0,pixels)
    caption(g,b,94.2,99.94,'所以，CUDA 要输了？',101,'song')
    caption(g,b,108,115.2,'同一个 AI，也在帮英伟达加速',88,'song',GOLD)
    if 115.2<=b<123.65:
        a=s(115.2,115.65,b)*(1-s(122.96,123.65,b))
        g.shade(.46,.875,.97*a)
        g.txt('AI 不必重写整个 CUDA',960,765,75,'sans',IVORY,a)
        g.txt('只要让最烧钱的那一步，多一个选择',960,905,87,'song',GOLD,a*s(116.8,117.28,b),2,1610)
    caption(g,b,126,133,'我还是会按下这个键',79)
    caption(g,b,133,139,'只是，也许有一天',76)
    caption(g,b,139,145.7,'它连问都不用问了',111,'song',GOLD,887)
    if b>146:g.rect(0,0,1920,1080,0,s(146,147.25,b))
    return pixels
