"""One continuous route in world space. The benchmark socket is the origin."""
from functools import lru_cache
from math import sin,cos,pi,atan2,hypot
import numpy as np
from .objects import box
from .take_world import desk,items,scaled_package
from . import s,track
from .shatter import clock,scatter,glitter
from engine import canvas
from eclipse37.titles import Print

def beam(rows,kind,a,c,width,tag=0,height=None):
    x,y,z=a
    dx,dy,dz=c[0]-x,c[1]-y,c[2]-z
    l=hypot(dx,dz)
    box(rows,kind,x+.5*dx,y+.5*dy,z+.5*dz,width,height or width,.502*hypot(l,dy),
        tag,.004,-atan2(dy,l),atan2(dx,dz))

def hoop(a,x,y,z,r,w,d,n,k,tag=0,angle=0.,fill=.965):
    for j in range(n):
        t=(j+.5)*2*pi/n+angle
        box(a,k,x+r*sin(t),y+r*cos(t),z,pi*r/n*fill,w,d,tag,.012,0,0,-t)

@lru_cache(None)
def city():
    a=[]
    rng=np.random.default_rng(509)
    for i in range(1080):
        x,z=rng.uniform([-42,-35],[42,42])
        h=-3.-rng.random()*11
        if abs(x)>14 or z<-14 or z>27:
            h+=rng.uniform(0.,13.)+3.*cos(z*.3)
        w,d=rng.uniform(.23,.85,2)
        box(a,43,x,h-8,z,w,8,d,i)
        box(a,0,x,h+.05,z,w*.92,.07,d*.96)
        if i%4==0:
            box(a,41,x,h-.15,z,w+.004,.028,d+.004,i%3*2)
            box(a,3,x,h+.32,z,.018,.31,.018)
    return items(a)

@lru_cache(None)
def crossing(points,lanes,spacing,radius,width):
    # Arc length parameter on the centreline is shared by the smaller cables.
    pts=np.array(points)
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    curve=track(np.column_stack([d/d[-1],pts]))
    p=curve(np.linspace(0,1,101))
    axis=np.gradient(p,axis=0)
    right=np.stack([axis[:,2],axis[:,1]*0,-axis[:,0]],1)
    right/=np.maximum(.001,np.linalg.norm(right,axis=1,keepdims=True))
    a=[]
    for j in range(100):
        beam(a,46,p[j]-[0,.085,0],p[j+1]-[0,.085,0],width,0,.061)
        for i in [-1,1]:
            normal=right[j]*width*i
            beam(a,3,p[j]+normal,p[j+1]+right[j+1]*width*i,.022)
            if j%4==0:
                box(a,0,*(p[j]+normal),.062,.087,.05)
                box(a,41,*(p[j]+normal+[0,.084,0]),.047,.018,.045,4)
        for i in range(lanes):
            offset=(i-(lanes-1)*.5)*spacing
            beam(a,42,p[j]+right[j]*offset,p[j+1]+right[j+1]*offset,radius,j*.01)
        if j%9==0:
            beam(a,43,p[j]-[0,.2,0],p[j]-[0,7.,0],.101)
            beam(a,3,p[j]-.93*right[j]*width-[0,.16,0],p[j]+.93*right[j]*width-[0,.16,0],.045)
    return items(a),p

ENTRY=((8,0,16.5),(8,.19,14.3),(7.3,.48,12.65),(4.53,.83,11.75),(1.12,1.13,10.1),
       (0,.92,7.6),(0,.52,4.08),(0,.39,2.4))
EXIT=((0,.27,11.84),(0,.32,8.88),(.39,.46,7.74),(1.85,1.06,7.23),
      (2.59,1.51,6.02),(2.37,1.78,4.53),(1.49,1.75,3.48),(.3,1.37,2.52),
      (0,.82,.75),(0,.56,-2.74),(0,.5,-7.5))

@lru_cache(None)
def gate():
    a=[]
    # An industrial aperture two storeys deep. The sign is suspended across
    # the central bore, high above the moving lanes.
    for i,(r,w,z,k) in enumerate([(6.53,.12,5.42,3),(6.13,.24,5.92,40),
            (5.88,.084,6.22,47),(5.5,.27,6.4,40),(5.28,.042,6.79,47),
            (4.98,.14,6.91,3),(4.72,.19,6.87,40),(4.55,.052,7.14,47),
            (4.27,.16,6.7,40),(4.,.047,6.6,47),(3.67,.047,6.52,3)]):
        hoop(a,8,5,z,r,w,.085 if k!=40 else .42,84,k,i,.035*i,.95 if k==40 else .998)
    for j in range(72):
        t=2*pi*j/72
        for k,r,w,h,dep,z in [(40,6.25,.133,.57,.63,5.51),(3,6.56,.083,.27,.39,5.92),
                               (41,6.49,.019,.27,.39,5.955)]:
            box(a,k,8+sin(t)*r,5+cos(t)*r,z,w,h,dep,2,.01,0,0,-t)
    for j in range(20):
        hoop(a,8,5,6.28-.43*j,3.86,.15,.116,40,47 if j%3==0 else 40,j)
    box(a,8,8,5,7.49,3.65,1.324,.272,0,.081)
    for side in [-1,1]:
        for j in range(3):
            box(a,3 if j!=1 else 41,8,5+side*(1.377+.082*j),7.45,3.72+.071*j,.032,.365,2)
        for j in range(26):
            x=8+side*(6.45+j*.77)
            if -2.21<x<2.56:continue
            z=5.6-j*.316+1.21*sin(j*.32)
            h=8.33+5.72*cos(j*.563)**2+4.*(j%4==0)
            for k in [0,1]:
                box(a,40,x,h*.5-3.7,z-5*k,.362,3.7+h*.5,1.02,j+k,.042)
                box(a,3,x,h,z-5*k,.38,.088,1.074)
            for k in [-1,0,1]:
                box(a,3,x+.225*k,h*.5-1.,z+1.075,.015,h*.5+1.,.055)
            box(a,41,x,h*.5,z+1.138,.023,h*.489,.027,2)
            for y in [h-.61,2.,4.8]:
                box(a,41,x,y,z,.377,.034,1.094,2)
            if j%4==0:
                box(a,0,x,h+.32,z,.289,.26,.71)
                box(a,3,x,h+1.24,z,.031,.77,.031)
                box(a,41,x,h+2.05,z,.048,.065,.048,4)
        for j in range(7):
            if side<0:continue
            x=8+side*(1.49+j*.68)
            z=11.21+1.12*j
            box(a,40,x,-2.7,z,.26,4.48,.32,j,.034)
            box(a,3,x,1.82,z,.29,.034,.35)
            box(a,41,x,1.68,z,.27,.041,.34,2)
    for i in range(23):
        x=8+(i-11)*.32
        box(a,40,x,-3.01,6.8,.146,6.61,.52,i)
        box(a,41,x,1.53,7.34,.018,1.88,.019,2)
    # Cables and incoming express lanes make the amount of traffic legible.
    for i in [-1,1]:
        for j in range(10):
            x=8+i*(.12+j*.102)
            beam(a,41,(x,1.04,8.01),(x+.36*i,.12,15.5),.018,2)
            beam(a,0,(x,1.,8.01),(x+.36*i,.08,15.5),.05)
        for j in range(3):
            beam(a,3,(8+i*(3.53-j*.06),6.41,7.52),(8+i*(4.-j*.21),9.03,6.68),.046)
    return items(a)

@lru_cache(None)
def throat():
    a=[]
    for j in range(13):
        z=8.-j*.322
        hoop(a,0,1.16,z,1.53,.127,.122,28,40,j,j*.09)
        hoop(a,0,1.16,z+.136,1.42,.027,.042,28,41 if j%3==0 else 3,0,0,.896)
    for j in range(18):
        t=2*pi*j/18
        box(a,3,1.54*sin(t),1.16+1.54*cos(t),6.,.023,.04,2.37,0,.006,0,0,-t)
    return items(a)

def inbound(b,arrays):
    if b<29.4 or b>67:return
    a=[]
    lift=-(1-s(32.,35.67,b))*21.-23.*s(51.75,55.,b)
    if 31<b<55:
        shell=gate()
        if lift:
            shell=shell.copy()
            shell[:,1]+=lift
        arrays.append(shell)
        for i in range(2):
            hoop(a,8,5+lift,7.25+i*.11,5.65-i*1.49,.044,.061,42,47,2,b*.067*(-1)**i,.69)
        for j in range(96):
            t=2*pi*j/96+.012*b
            box(a,40,8+sin(t)*4.88,5+lift+cos(t)*4.88,7.16,.083,.215,.193,j,.012,0.,0.,-t)
        # The bank of shutters seals the central route. The cyan route is off axis.
        for j in range(-10,11):
            h=s(39.5+abs(j)*.096,42.07+abs(j)*.096,b)-1
            box(a,40,8+j*.27,1.737+3.37*h+lift,7.78,.127,1.55,.15,j)
            box(a,41,8+j*.27,3.29+3.37*h+lift,7.95,.121,.043,.026,1)
        for j in range(5):
            z=7.91+((.7*b+j*1.28)%6.4)
            box(a,41,8,1.08-(z-8)*.122,z,.821,.029,.047,2)
    if 31<b<59:
        tunnel=throat()
        if b>53:
            tunnel=tunnel.copy()
            tunnel[:,1]-=11.*s(53.,58.,b)
        arrays.append(tunnel)
    path,p=crossing(ENTRY,7,.083,.019,.437)
    if b<33:
        path=path.copy()
        path[:,1]-=4.9*(1.-s(29.5,32.65,b))
    if b>53:
        path=path.copy()
        path[:,1]-=9.*s(53.,58.,b)
    arrays.append(path)
    if 35<b<51:
        j=int(21+69*s(41.,51.,b))
        for i in range(7):
            pos=p[j-i].copy()
            pos[1]+=.13
            box(a,35,*pos,.197-.02*i,.05,.055,2)
    arrays.append(items(a))

@lru_cache(None)
def machines():
    a=[]
    for i in [-1,1]:
        for j in range(37):
            z=(j-18)*.52
            h=.23+1.13*sin(j*.26)**2
            x=i*(5.58+.13*cos(j))
            box(a,40,x,h*.5-2.1,z,.57,2.1+h*.5,.23,j)
            box(a,3,x,h,z,.596,.043,.234)
            box(a,41,x-i*.59,.49*h,z,.031,.36*h,.115,0)
            for k in range(4):
                box(a,0,x+(k-1.5)*.284,h+.062,z,.118,.028,.181)
    return items(a)

def silicon(b,arrays):
    if not 44<b<130:return
    a=[]
    lift=4.8*(1.-s(44.,48.,b))+6.94*s(117.,125.,b)
    box(a,46,0,-.22-lift,0,6.89,.13,5.31,1)
    rows=machines().copy()
    rows[:,1]-=lift
    arrays.append(rows)
    # Lower the HBM, carrier and die onto the socket independently.
    if b<82.:
        shrink=s(69.8,75.5,b)
        k=.91-.39*shrink
        h=1.5*s(77.,81.,b)
        chip=scaled_package(0,k,0,-h-lift,0)
        if b<55.5:chip[chip[:,3]==9,3]=46
        if 45<b<56.8:
            # Contact pins close the gap between carrier and die in two waves.
            for j in range(2):
                dh=.41*(j+1)*(1.-s(52.2+(j+1)*.55,55.4+(j+1)*.62,b))
                prev=.41*j*(1.-s(52.2+j*.55,55.4+j*.62,b))
                if dh-prev<.016:continue
                y=.226+j*.111+prev-lift
                for side in [-1,1]:
                    for m in range(18):
                        x=side*(.43+.037*m)
                        top=max(.015,(dh-prev)*(.6+.39*cos(5*m+.9*b)))
                        box(a,3,x,y+top*.5,.83,.012,top*.5,.022)
                        box(a,41,x,y+top,.83,.018,.008,.026,0)
                        box(a,41,x,y+top+(dh-prev-top)*.5,.83,.003,(dh-prev-top)*.5,.006,0)
        layer=np.where(chip[:,1]>.35,2,np.where(chip[:,1]>.2,1,0))
        for j in range(1,3):
            chip[layer==j,1]+=j*.41*(1.-s(52.2+j*.55,55.4+j*.62,b))
        arrays.append(chip)
        for q in [-1,1]:
            for j in range(-11,12):
                x=q*(2.55+.13*(j+11))
                l=.35+.54*(.5+.5*sin(.443*j))
                y=-1.8*shrink-lift
                box(a,40,x,.5*l+y,-.24,.05,l*.5,2.22,j)
                box(a,3,x,l+y,-.24,.039,.012,2.21)
                box(a,41,x,l+.022+y,.38,.011,.009,1.21,0)
        if 65.6<b<74:
            # A row of amber blocks leaves its slot. A moving compiler sweep
            # seats a new layout, row by row, without a change of lens.
            for j in range(12):
                for i in range(16):
                    d=b-65.6-j*.25-i*.056
                    up=s(0.,1.58,d)*(1.-s(2.,3.8,d))
                    if up<.002:continue
                    x=(i-7.5)*.129
                    z=(j-5.5)*.176
                    y=.46+up*(.36+.36*sin(j*.52)**2)
                    z+=up*.27*cos(i*.41)
                    x+=.22*up*sin(d*2.5)
                    box(a,44,x,y,z,.058,.099*up,.076,s(1.31,2.13,d),.007,0,up*.7,0)
            z=1.88*(s(66.,72.,b)*2-1)
            for j in [-1,1]:
                box(a,3,j*1.71,.67,z,.055,.211,.052)
            box(a,41,0,.86,z,1.74,.019,.035)
    if 69<b<82:
        for j in range(-1,2):
            for i in range(-1,2):
                if not j:continue
                u=s(70.+abs(i)+j*.42,73.+abs(i)+j*.42,b)
                y=-1.7*(1-u)-1.72*s(76.6,80.9,b)
                arrays.append(scaled_package(0,.51,3.17*i,y,3.12*j,True))
        for j in range(-1,2):
            for i in range(-1,2):
                if not (i or j):continue
                amp=s(72.,73.,b)*(1-s(76.8,79.3,b))
                if amp<=0:continue
                for k in range(-2,3):
                    start=(i*.34+k*j*.107,.46,j*.34-k*i*.107)
                    end=(3.17*i+k*j*.107,.33,3.12*j-k*i*.107)
                    u=s(72.05+abs(k)*.28,74.7+abs(k)*.27,b)
                    if u>.03:
                        for n in range(12):
                            def pt(t):
                                return (start[0]*(1-t)+end[0]*t,.36+.64*amp*sin(pi*t),start[2]*(1-t)+end[2]*t)
                            beam(a,41,pt(n*u/12),pt((n+1)*u/12),.012*amp,4 if k==0 else 0)
                        box(a,35,*pt(u),.064,.045,.064,2)
    if b>68.:
        test=s(76.,80.45,b)
        slide=s(105.,112.,b)
        x=3.17-.68*test
        z=-1.51*test+.66*slide
        y=-1.5*(1-s(70.,72.8,b))-lift
        for j,side in enumerate([-1,1]):
            arrays.append(scaled_package(j+1,.52+.252*test,side*x,y,z,not test))
            if b<77:continue
            col=2 if j else 1
            rise=s(77.,79.,b)*(1.-s(92.,94.,b))+s(102.+5.3*j,104.3+5.3*j,b)
            for i in range(-10,11):
                xx=x*side+i*.146
                box(a,0,xx,y-.012,1.92,.067,.056,2.18)
                box(a,41,xx,y+.043-.12*(1-rise),2.08,.018,.014,1.73,col)
                if rise>.2:
                    f=(b*.38+.173*i)%1.
                    box(a,35,xx,y+.076,.5+3.28*f,.015,.023,.09,0 if j==0 else 1)
            if b>104:
                for i in range(4):
                    hoop_flat(a,x*side,z,y+.21+.09*i,1.97+(.22*i+.51*(b-104.))%1.02,.018,48,col)
    arrays.append(items(a))

def hoop_flat(a,x,z,y,r,w,n,col):
    for i in range(n):
        t=(i+.5)*2*pi/n
        box(a,41,x+r*sin(t),y,z+r*cos(t),pi*r/n*.86,w,w,col,.007,0,t)

@lru_cache(None)
def number(figure='2.09×'):
    im,surface=canvas(1536,384)
    Print(surface.getCanvas(),1536,384).txt(figure,768,192,405,'fat',0xffffff,1.,6,1500)
    mask=im[:,:,3]>128
    mask=np.pad(mask,((1,1),(0,0)))
    a=[]
    for x in range(1536):
        edges=np.flatnonzero(np.diff(mask[:,x]))
        for u,v in edges.reshape(-1,2):
            box(a,45,(x-767.5)/206,(192-(int(u)+int(v))*.5)/206,0,.505/206,(v-u)/412,.154,0,0)
    rng=np.random.default_rng(209)
    j,i=np.where(mask[::8,::8])
    n=len(j)
    q=np.zeros((n,12),'f')
    q[:,0]=(8*i-768)/206
    q[:,1]=2.18+(192-8*j)/206
    q[:,2]=-.03
    q[:,3]=rng.choice([45,45,45,3,35,0],n)
    q[:,4:7]=rng.uniform(.015,.031,(n,3))
    q[:,6]*=rng.uniform(1.13,5.5,n)
    v=rng.normal(0.,1.48,(n,3))
    v[:,0]+=q[:,0]*1.71
    v[:,1]+=2.65+(q[:,1]-2.18)*3.
    v[:,2]+=rng.uniform(.2,4.5,n)
    return items(a),(q,v,rng.uniform(-6.,6.,(n,3)))

def burst(b,arrays,figure='2.09×'):
    if not 91.<b<107:return
    lettering,bits=number(figure)
    if b<100:
        u=s(91.8,95.31,b)
        if not u:return
        slab=lettering.copy()
        slab[:,0]-=np.sign(slab[:,0])*.22*(1-u)
        slab[:,1]+=2.18-4.*(1.-u)
        slab[:,10]=.015*(1.-u)
        arrays.append(slab)
        a=[]
        for side in [-1,1]:
            x=side*(3.98+6.*(1.-s(92.,96.52,b)))
            for y in [1.27,3.09]:
                box(a,3,x-side*.46,y,0,.48,.039,.17)
            box(a,40,x,2.18,0,.107,.98,.153)
            box(a,41,x-side*.11,2.18,.15,.034,.96,.036,4)
        arrays.append(items(a))
    else:
        dt=clock(b)[0]
        arrays.append(scatter(bits,dt,b))
        arrays.append(scatter(glitter(),dt,b))

@lru_cache(None)
def lock():
    a=[]
    # The negative space outside the button is a chasm, crossed by the blue rail.
    for i in range(4):
        box(a,40,0,-1.4-i*2.05,6,1.18+.1*i,1.01,.74+.1*i,i,.043)
        box(a,41,0,-.416-i*2.05,6,1.21+.1*i,.035,.75+.1*i,1)
    box(a,0,0,-.18,6,1.24,.191,.787,0,.046)
    box(a,3,0,.016,6,1.25,.021,.79)
    box(a,6,0,.066,6,1.19,.028,.738)
    box(a,5,0,.254,6,1.15,.176,.686,0,.055)
    for i in range(-12,13):
        if abs(i)<3:continue
        x=i*.76
        h=.22+.21*cos(.31*i)
        for j in range(2):
            box(a,40,x,h-3.75,6-j*.27,.361,3.55,.135,i)
            box(a,41,x,h-.174,6-j*.27,.36,.014,.144,1)
        box(a,3,x,h-.13,6,.295,.019,.096)
        box(a,41,x,h-2.52,6.18,.016,2.27,.033,1)
        if abs(i)>5:
            box(a,40,x,.32,6,.294,.67,.18,i)
            box(a,41,x,1.01,6,.299,.027,.199,1)
    for i in [-1,1]:
        for j in range(16):
            z=6+i*(1.09+.337*j)
            box(a,40,0,-3.68,z,.837,3.88,.149,j)
            box(a,3,0,.19,z,.96,.031,.149)
            box(a,46,0,.228,z,.936,.016,.145)
            for q in [-1,1]:
                box(a,41,q*.786,.27,z,.027,.026,.161,1 if i==1 else 3)
        for j in range(34):
            x=i*(4.86+.47*(j%7))
            z=-5.6+((j*1.732)%16.)
            y=-.36+1.45*sin(j*1.834)
            box(a,43,x,y-4,z,.216,4,.32,j)
            box(a,3,x,y+.01,z,.206,.021,.312)
            box(a,41,x,y-.12,z,.219,.022,.326,0)
    return items(a)

def ending(b,arrays):
    if b<113:return
    # The ridge is lowered out of the path of the previous chip camera.
    p=lock().copy()
    p[:,1]-=8.3*(1.-s(117.6,124.6,b))
    arrays.append(p)
    if b<128.:return
    a=[]
    path,centres=crossing(EXIT,5,.083,.025,.299)
    # Construct the bypass just ahead of the traffic.
    u=1.16*s(130.84,142.48,b)
    if u>0:
        arc=path.copy()
        reveal=np.clip((u-np.argmin((arc[:,0,None]-centres[:,0])**2+
                                  (arc[:,2,None]-centres[:,2])**2,axis=1)*.01)*8.,0.,1.)
        arc[:,1]-=4.3*(1-reveal)**2
        arrays.append(arc[reveal>0])
    for j in range(11):
        z=5.87-j*.93
        if j<5:continue
        r=1.14+.23*cos(.721*j)
        h=-6.7*(1-s(133.+j*.61,135.+j*.65,b))
        hoop(a,0,h+1.04,z,r,.062,.093,32,40,j,.15*j)
        hoop(a,0,h+1.04,z+.096,r-.058,.019,.026,32,41,0,.15*j,.92)
    arrays.append(items(a))

def geometry(b,*,figure='2.09×'):
    def layout(sc):
        groups=[]
        if b<42.:
            desk(b,groups,{},board_exit=False)
            for a in groups:a[:,:3]+=[8,0,9]
        if b>20.:
            groups.append(city())
            inbound(b,groups)
            silicon(b,groups)
            burst(b,groups,figure)
            ending(b,groups)
        return np.vstack(groups),{}
    return layout
