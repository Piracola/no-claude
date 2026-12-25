"""The cyan signal moves from the framework to the side channel, then past the key."""
from math import pi,sin,cos,atan2,exp
import cv2
import numpy as np
from . import s,track,crossing
from .objects import box
from .crossing_world import beam,crossing as path,ENTRY,EXIT,hoop,items,geometry
from .reprise_world import finale,final_camera,set_camera

def decorate(data,fn):
    original=data['layout']
    def scene(sc):
        solid,cast=original(sc)
        extra=[]
        fn(solid,extra)
        if extra:solid=np.vstack((solid,items(extra)))
        return solid,cast
    data['layout']=scene
    data['refined']=True

def link_steps(data,beat):
    """Pair successive interfaces across the two stacks while the new side boots."""
    def links(_,rows):
        for j in range(6):
            age=beat-(6.12+.5*j)
            u=s(0.,.85,age)*(1.-s(14.2,14.95,beat))
            if u<.001:continue
            z=8.765-.224*j
            y=.29+.159*j
            for side in [-1,1]:
                box(rows,3,side*.157,y,z,.038,.034,.056)
                box(rows,41,side*.141,y,z+.066,.019,.014,.012,3 if side<0 else 0)
            x=-.15+.3*u
            beam(rows,41,(-.15,y,z),(x,y,z),.008)
            if age<1.03:box(rows,35,x,y,z,.025,.023,.026,2)
    decorate(data,links)

def cursor(rows,point,r,phase,heading=0.):
    """A faceted pilot light held inside two counter-rotating frames."""
    if r<.003:return
    x,y,z=point
    box(rows,35,x,y,z,.29*r,.29*r,.29*r,2,.015,phase*.67,phase*.58,phase)
    for k in range(2):
        for j in range(4):
            t=j*pi/2.+(1 if k else -1)*phase*.48
            size=(.73 if k else 1.07)*r
            d=size*sin(t)
            box(rows,41 if k else 3,x+d*cos(heading),y+size*cos(t),z-d*sin(heading),
                size*.97,.049*r,.075*r,0,.002,0,heading,-t)

def follow(rows,p,f,scale,phase,turn=1.):
    at=f*(len(p)-1)
    i=int(np.clip(at,0,len(p)-2))
    v=p[i+1]-p[i]
    pos=p[i]+(at-i)*v+[0,.12+1.34*scale,0]
    ang=atan2(-v[0],-v[2])*turn
    cursor(rows,pos,scale,phase,ang)
    for k in range(1,7):
        tail=at-.97*k
        if tail<0 or turn<.001:continue
        j=int(tail)
        xyz=p[j]+(tail-j)*(p[j+1]-p[j])
        box(rows,35,*(xyz+[0,.08+.86*scale,0]),.087*(1.-k*.11)*turn,.012,.026,2,.005,0,ang,0)

def iris(b,rows):
    # Counterweights swing into their sockets as the CUDA aperture locks.
    lift=-21.*(1.-s(32.,35.67,b))
    t=s(35.63,40.88,b)
    reach=s(34.6,35.98,b)
    for j in range(28):
        a=j*2*pi/28+.29*(1-t)
        r=5.65+.41*(1-t)
        x=8+r*sin(a)
        y=5+lift+r*cos(a)
        box(rows,40,x,y,7.09,.135,.39,.122,j,.02,0,0,-a)
        box(rows,3,x,y,7.24,.093,.29,.033,j,.01,0,0,-a)
        if j%2==0:
            box(rows,41,x,y,7.301,.032,.248*max(.001,reach),.023,2,.004,0,0,-a)
    for side in [-1,1]:
        # Piston locks on both ends of the suspended sign.
        f=s(35.67,37.08,b)
        for j in range(3):
            y=5+lift+.62*(j-1)
            x=8+side*(4.72-.49*f)
            box(rows,40,x,y,7.52,.58,.19,.24,0,.032)
            box(rows,3,x,y,7.779,.42,.071,.03)
            box(rows,41,x-.32*side,y,7.83,.041,.114,.022,2)
    for j in range(3):
        y=5+lift
        a=.44*b*(-1 if j==1 else 1)
        r=6.85+.158*j
        for k in range(30):
            t=a+k*pi/15
            if (k+j)%5<2:continue
            box(rows,41,8+sin(t)*r,y+cos(t)*r,5.993,.62,.016,.032,2,.003,0,0,-t)

def detail(b,boxes,rows):
    if 33.<b<47.:iris(b,rows)
    if 36.<b<51.45:
        _,p=path(ENTRY,7,.083,.019,.437)
        u=.18+.78*s(40.4,51.58,b)
        size=.143*s(36.1,37.2,b)*(1.-s(50.,51.4,b))
        if size>.001:follow(rows,p,u,size,2.4*b)
    if 45.6<b<53.1:
        # Passing the train of cyan hoops sends a wave down the bore.
        for j in range(13):
            z=8.08-j*.322
            u=b-48.4-.174*j
            r=1.395-.055*exp(-4.*abs(u))
            if abs(u)<.92:
                for k in range(8):
                    t=pi*k/4.+.12*j
                    box(rows,41,r*sin(t),1.16+r*cos(t),z,.46*exp(-3*abs(u)),.033,.024,0,.005,0,0,-t)
    if 50.1<b<65.9:
        # Rows of pilot lamps chase the contacts as the die seats.
        scale=s(50.1,51.52,b)*(1-s(62.,65.9,b))
        for sign in [-1,1]:
            for j in range(18):
                x=sign*(.449+.039*j)
                gap=1.-s(53.3,56.64,b)
                z=.793+.16*gap
                age=b-52.37-j*.13
                pulse=exp(-abs(age)*2.9)
                y=.307+.648*gap
                box(rows,3,x,y,z,.013,.013,.044)
                box(rows,41,x,y+.012,z+.038,.012,.012,.019*max(.02,scale),4 if pulse>.61 else 0)
                if pulse>.04:
                    box(rows,35,x,y,z+.05,.014,.013,.12*pulse,2)
        for j in range(4):
            r=2.28+.035*j
            for k in range(4):
                t=k*pi*.5
                box(rows,41,sin(t)*r,.119+.022*j,cos(t)*r,2.2*scale,.008,.006,0,.003,0,t,0)
    if 71.7<b<79.1:
        # Packages exchange a moving set of packets along the fan-out paths.
        for i,j in ((x,z) for x in (-1,0,1) for z in (-1,0,1) if x or z):
            for tier in range(2):
                t=(b-72.4-.55*tier-.13*(i+j))*.39
                if not .01<t<1.85:continue
                t=t%1.
                a=s(72.,73.,b)*(1-s(76.8,79.3,b))
                x=(.34+2.83*t)*i
                z=(.34+2.78*t)*j
                r=.045*sin(t*pi)*a
                if r>.005:box(rows,35,x,.36+.64*a*sin(pi*t),z,r,r,1.7*r,2,.007,0,atan2(i,j))
    if 76.6<b<94.1:
        settle=s(76.6,80.,b)*(1.-s(91.45,94.1,b))
        # Widen the two sockets as one, moving their cooling banks out of shot.
        shift=np.sign(boxes[:,0])
        mask=(abs(boxes[:,0])<4.80)&(abs(boxes[:,0])>.35)&(boxes[:,1]>-.89)
        banks=(abs(boxes[:,0])>=4.80)&(abs(boxes[:,0])<6.36)&(abs(boxes[:,2])<10.05)
        boxes[mask,0]+=.785*settle*shift[mask]
        boxes[banks,1]-=3.94*settle
        boxes[banks,0]+=4.18*settle*shift[banks]
        # The illuminated vias at each socket lock onto their result in turn.
        for sign,q in [(1,82.35),(-1,84.)]:
            u=s(q-.37,q+.17,b)*(1.-s(91.55,92.69,b))
            if u<.01:continue
            x=sign*(2.49+.785*settle)
            z=-1.51
            for a in range(4):
                angle=(a+.5)*pi*.5
                for j in range(2):
                    t=angle+(1 if j else -1)*pi*.25
                    dx,dz=sin(t),cos(t)
                    origin=np.array([x+1.97*(1 if sin(angle)>0 else -1),.13,z+1.97*(1 if cos(angle)>0 else -1)])
                    end=origin-np.array([dx,0,dz])*.68*u
                    beam(rows,41,origin,end,.015,3 if sign==-1 else 4)
    if 93.35<b<99.99:
        # Strain builds along the outside of the frame before the number bursts.
        u=s(93.35,96.52,b)
        for side in [-1,1]:
            x=side*(3.98+6.*(1.-s(92.,96.52,b)))
            for j in range(13):
                a=s(94.+j*.33,94.6+j*.33,b)
                box(rows,41,x+side*.16,1.31+.144*j,.081,.087*u,.019,.05,3 if a<.5 else 4)
    if 100.02<b<103.8:
        # Resonance propagates out from the number's mounting point.
        t=(b-100.02)
        for k in range(3):
            r=(t-.13*k)*4.
            if r<.05 or r>9.:continue
            for j in range(72):
                a=(j+.5)*pi/36+.27*k
                box(rows,41,r*sin(a),.35+.54*r*.08,r*cos(a),r*.032,.011*(1-r/10.),.021,3,.004,0,a)

# Advance only the camera descent and the sign lift. Both edits reach the
# same downbeat at 100 and use the same shutter samples through the break.
report_clock=track([[85,85],[86,86],[88.2,89.1],[89.4,91.37],[90,92.7],
                    [92.15,95.73],[93.9,96.95],[97.5,98.56],[99,99.27],[100,100],[101,101]])
report_speed=report_clock.derivative()

def gauge(b,rows,ratio):
    if not 95.0<b<100.:return
    # A single illuminated inset along the lower edge of the physical frame.
    open_by=s(95.0,96.65,b)
    length=7.62*open_by
    y=1.18
    box(rows,0,0,y,0.,length*.5,.039,.082,0,.012)
    fill=length*ratio*s(95.77,97.37,b)
    if fill>.005:
        box(rows,41,(fill-length)*.5,y,.087,fill*.5,.024,.014,3)
        box(rows,41,fill-length*.5,y,.103,.018,.058,.018,4)

def camera(b,screen,*,margin=None):
    data=crossing.flight(b,screen)
    if b<30:return data
    if margin is not None and 91.<b<107.:data['layout']=geometry(b,figure=f'{margin:.1%}')
    eye=data['eye'].copy()
    look=data['look'].copy()
    # Bank into the bypass, skim the contact plane, then pull up for the fan-out.
    arc=s(41.35,45.31,b)*(1.-s(45.31,48.9,b))
    eye+=np.array([-.59,.55,-.16])*arc
    data['roll']-=.048*arc
    skim=s(50.5,52.75,b)*(1.-s(52.75,58.84,b))
    eye+=np.array([.39,-.06,-.28])*skim
    look+=np.array([.124,.024,-.12])*skim
    data['roll']-=skim*.032
    dive=s(64.6,68.7,b)*(1.-s(68.7,74.83,b))
    eye+=np.array([-1.25,.0,-.19])*dive
    look+=np.array([-.31,.046,-.28])*dive
    data['roll']+=.072*dive
    # Settle into a perpendicular, level comparison before showing either number.
    hold=s(76.8,80.,b)*(1.-s(91.58,94.85,b))
    if hold:
        top=11.83-.19*s(80.,91.,b)
        eye=eye*(1-hold)+np.array([0.,top,-.13])*hold
        look=look*(1-hold)+np.array([0.,.1,-.26])*hold
        data['lens']=data['lens']*(1-hold)+1.101*hold
        data['roll']*=1-hold
    data.update(eye=eye,look=look,focus=np.linalg.norm(eye-look))
    def layout(solid,rows):
        detail(b,solid,rows)
        if margin is not None:
            if 91.8<b<95.31:
                # Lift the figure out of the gap in front of the packages, clear of both dies.
                sign=solid[:,3]==45
                solid[sign,2]+=.98*(1.-s(93.65,95.31,b))
            gauge(b,rows,margin)
    decorate(data,layout)
    return data

# Let the key travel under the press before the camera discovers the bypass.
exit_clock=track([[0,123.5],[.084,126.],[.24,127.7],[.405,129.24],[.486,130.32],
                  [.532,132.7],[.617,137.5],[.708,141.42],[.755,142.],[1,142.]])
exit_cam=track([
    [.10,*crossing.rig(126.25)],
    [.215,1.29,4.62,10.58,.12,.35,6.59,1.048,-.023,.68,.016],
    [.285,1.12,5.29,11.74,.10,.19,6.92,.976,-.038,.692,.014],
    [.358,.35,4.35,10.75,.21,.25,7.28,1.098,-.013,.724,.014],
    [.418,-.06,3.26,9.94,.19,.28,7.13,1.201,0,.741,.011],
    [.468,-.31,2.45,8.98,.016,.115,6.48,1.092,0,.722,.012],
    [.496,-.37,2.13,8.66,0,.11,6.21,1.067,.001,.72,.009],
    [.538,-.92,3.35,9.68,.21,.37,6.43,1.022,.009,.733,.009],
    [.595,-2.12,5.36,11.57,.64,.33,6.16,.898,-.029,.682,.009],
    [.636,-1.84,5.93,10.78,.68,.58,4.91,.867,-.039,.672,.009],
    [.675,.51,3.68,6.55,.25,1.18,.39,.835,-.014,.741,.009],
    [.707,.31,2.41,3.97,.04,1.13,-1.28,.822,.021,.73,.009],
    [.733,.026,1.67,2.58,0,1.19,-3.38,.814,.012,.728,.008],
    [.752,*final_camera(.752)],
    [.81,*final_camera(.81)],
    [.88,*final_camera(.88)],
    [.95,*final_camera(.95)],
    [1,*final_camera(1.)]])

def outro(u,screen,steps):
    b=float(exit_clock(u)[0])
    data=finale(u,screen,steps,b)
    if u>.10:
        a=exit_cam(u)
        if u<.166:
            v=s(.10,.166,u)
            a=(1-v)*crossing.rig(b)+v*a
        set_camera(data,a)
    # Keep the glows moving at the original speed as the mechanical action pauses.
    data['t']=6.+.481*123.5+21.792*u
    press=s(.491,.501,u)*(1.-s(.516,.544,u))
    data['glow']+=.71*press
    if .49<u<.54:data['lens']*=1.+.019*press
    def sculpt(boxes,rows):
        if u<.682:
            key=(boxes[:,3]==5)&(np.abs(boxes[:,2]-6.)<.02)
            boxes[key,1]-=.136*press
            if .49<u<.603:
                for side in [-1,1]:
                    for j in range(3,13):
                        k=u-.493-.0031*j
                        wave=sin(pi*s(0.,.024,k))
                        if wave<.01:continue
                        x=side*.76*j
                        h=.22+.21*cos(.31*j)
                        box(rows,41,x,h+.078,6.,.346,.027,.34,1)
                        m=(abs(boxes[:,0]-x)<.37)&(abs(boxes[:,2]-5.83)<.51)
                        boxes[m,1]+=.24*wave
        # Light all six input cells, then isolate one function.
        if .134<u<.512:
            for j in range(6):
                k=u-.135-.012*j
                a=s(0,.025,k)*(1-s(.294-.006*j,.348-.006*j,k))
                if a<.001:continue
                z=7.41+.65*j
                lift=.285+.079*a
                for side in [-1,1]:
                    x=side*.351
                    box(rows,0,x,lift,z,.312,.052*a,.258,0,.021)
                    box(rows,3,x,lift+.05*a,z,.288,.019*a,.223)
                    box(rows,11,x,lift+.072*a,z,.258,.014*a,.199,0)
                    for l in range(-2,3):
                        col=0 if j==0 and u>.336 else 3
                        h=a*(1.-s(.315,.372,u)) if j else a
                        if h<.01:continue
                        box(rows,41,x+l*.094,lift+.1*a,z,.031,.014*h,.13*h,col)
        if .31<u<.832:
            _,p=path(EXIT,5,.083,.025,.299)
            v=.2+.79*s(.562,.833,u)
            amp=.164*s(.321,.365,u)*(1.-s(.795,.832,u))
            if amp>.002:follow(rows,p,v,amp,49.*u,s(.556,.578,u))
        # A second light sweeps outward along every ring as the lens passes it.
        if .689<u<.837:
            for j in range(5,11):
                z=5.87-j*.93
                radius=1.14+.23*cos(.721*j)
                light=exp(-abs(data['eye'][2]-z-1.18)*1.85)
                if light>.023:
                    hoop(rows,0,1.04,z+.158,radius-.104,.025*light,.024,42,41,4,7*u,.78)
        if .781<u<.976:
            for j in range(32):
                d=u-.781-.0047*j
                u0=s(0,.014,d)*(1-s(.015,.055,d))
                if u0<.004:continue
                w=1.56-.006*j
                z=-7.67-j*.787
                y=.674+.239*j
                for side in [-1,1]:
                    box(rows,41,side*w,y+.111,z,.024,.032*u0,.379,3)
    decorate(data,sculpt)
    return data

def render(movie,i):
    c=movie.cut
    if i<c.intro:return movie.recall(i)
    if c.demo0<=i<c.demo1:
        from .rewrite_cost import render as framework
        return framework(movie,i)
    if i>=c.returning:
        u=(i-c.returning)/c.endlen
        if .482<u<.831:
            a=movie.image(outro(u-.18/c.endlen,movie.screen,movie.steps))
            b=movie.image(outro(u+.18/c.endlen,movie.screen,movie.steps))
            return cv2.addWeighted(a,.5,b,.5,0,a)
        return movie.image(outro(u,movie.screen,movie.steps))
    q=i-(c.intro if i<c.demo0 else c.offset)
    beat=float(c.base.position(q))
    step=float(c.base.velocity(q))
    if c.margin and 86.<beat<100.:
        step*=float(report_speed(beat)[0])
        beat=float(report_clock(beat)[0])
    return movie.expose(beat,step,clean=True)
