"""Small scenes: what bears leave behind.  Each looks for free floor near where it is wanted, clear of colliders, marks and the bears' own rounds."""
import math,json,os,numpy as np
import regions2
from regions import *
from regions2 import rug,cup,bowl
SC=[];PI=math.pi;J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'rounds.json')));AV=J['walk'];KEEP=J['keep']+[[c[0],c[1],c[2],c[3]+.1] for c in J['cover']]
def clear(r,x,z,rad,h,top=1.2):
    b=r.b
    if r.name=='rail' and regions2.offline(x,z)<rad+1.5 or r.name=='walls' and -9.5<x<10 and -9<z<9.5:return False
    if any(math.hypot(x-k[0],z-k[2])<k[3]+min(rad,1.5) and (k[1] is None or abs(k[1]-h)<2) for k in KEEP):return False
    if not(b[0]+rad<x<b[1]-rad and b[2]+rad<z<b[3]-rad):return False
    for c in r.col:
        if c[0]==2:
            if c[5]<h+.05 or c[4]>h+top:continue
            if math.hypot(x-c[1],z-c[2])<c[3]+rad:return False
        elif c[0]==0:
            if c[7]<h+.05 or c[6]>h+top:continue
            dx,dz=x-c[1],z-c[2];s,k=sin(c[5]),cos(c[5]);a=dx*k-dz*s;e=dx*s+dz*k
            if math.hypot(max(0,abs(a)-c[3]),max(0,abs(e)-c[4]))<rad:return False
        elif abs(x-c[1])<max(c[3],c[4])+rad and abs(z-c[2])<max(c[3],c[4])+rad and c[8]>h+.05 and c[6]<h+top:return False
    return True
def spot(r,x,z,rad,h=None,solid=False,reach=6):
    t=[]
    for d in np.arange(0,reach,.35):
        for a in range(1 if d==0 else max(6,int(d*9))):
            A=a*2*PI/max(1,max(6,int(d*9)));X,Z=x+d*cos(A),z+d*sin(A);H=(-2.6 if r.name=='walls' and 17.9<X<28.1 and -30<Z<-10.6 else r.h(X,Z)) if h is None else h
            if not clear(r,X,Z,rad,H):continue
            if any(math.hypot(X-m['p'][0],Z-m['p'][2])<rad+(1.6 if solid else .9) and abs(m['p'][1]-H)<2 for m in r.marks):continue
            if solid and any(math.hypot(X-p[0],Z-p[2])<rad+1.5 and abs(p[1]-H)<2 for p in AV):continue
            if h is None and abs(r.h(X+rad,Z)-r.h(X-rad,Z))+abs(r.h(X,Z+rad)-r.h(X,Z-rad))>rad*.5:continue
            return X,Z,H
class At:
    """a scene in its own frame: x to its right, z towards its front"""
    def __init__(s,r,x,z,rad,yaw=0,h=None,solid=False,reach=6):
        p=spot(r,x,z,rad,h,solid,reach);s.ok=p is not None;s.r=r;s.yaw=yaw
        if not s.ok:print('no room for a scene at',r.name,x,z)
        else:
            s.x,s.z,s.h=p;SC.append((r.name,round(float(p[0]),2),round(float(p[1]),2),round(float(p[2]),2),yaw))
            if hasattr(r,'grass'):   # nothing grows up through it
                t=r.terrain;D=r.grass[0];j,i=np.mgrid[:D.shape[0],:D.shape[1]];w=np.hypot(t['x0']+i*t['step']-s.x,t['z0']+j*t['step']-s.z);D*=np.clip((w-rad*.95)/.8,0,1)
            if math.hypot(p[0]-x,p[1]-z)>3:print(r.name,'scene moved',(x,z),'->',(round(p[0],1),round(p[1],1)))
    def xy(s,dx,dz):c,k=cos(s.yaw),sin(s.yaw);return s.x+dx*c+dz*k,s.z-dx*k+dz*c
    def __call__(s,n,dx=0,dz=0,dh=0,yaw=0,k=1,tint=None,solid=True,**o):
        if not s.ok:return s
        x,z=s.xy(dx,dz);h=(s.r.h(x,z) if hasattr(s.r,'terrain') and abs(s.h-s.r.h(s.x,s.z))<.01 else s.h)+dh;s.r.put(n,x,z,h,s.yaw+yaw,k,tint,solid,**o);return s
def litter(r,names,n,box,h=None,tint=TOY,sc_=(.8,1.1),edge=None):
    x0,x1,z0,z1=box;q=r.q;k=0
    for _ in range(n*40):
        if k>=n:break
        x,z=q.uniform(x0,x1),q.uniform(z0,z1);H=r.h(x,z) if h is None else h
        if not clear(r,x,z,.3,H) or any(math.hypot(x-m['p'][0],z-m['p'][2])<1 for m in r.marks):continue
        if edge and clear(r,x,z,edge,H):continue   # things gather against other things
        r.put(names[q.integers(len(names))],x,z,H,q.uniform(0,6.28),q.uniform(*sc_),tint[q.integers(len(tint))],False);k+=1
def wallpaper(r,L):   # (part, x, z, h, yaw, tilt): paper on a wall; yaw 0 faces +z
    for n,x,z,h,y,t in L:r.put(n,x,z,h,y,.9,None,False,rx=PI/2,ry=0) if t==0 else r.put(n,x,z,h,y,.9,None,False,rx=PI/2,ry=t)
def shop(r):
    a=At(r,-24,20,1.7,.5,0);a('boardgame')('die',1.6,.5,tint=CREAM)('die',1.75,.1,yaw=.6,tint=CREAM);[a('sockball',x,z,yaw=k,k=.9,tint=TOY[k],solid=False) for k,(x,z) in enumerate(((0,1.75),(-1.75,0),(0,-1.75)))] if a.ok else 0
    a=At(r,24,20,1.6,-.4,0,True);a('cardhouse')('card',1.1,.7,yaw=.8)('card',-.9,.9,yaw=2.2)('card',.2,1.2,yaw=-.5)
    a=At(r,-27,33,1.5,1.2,0);a('drawing',0,0)('crayon',.95,.5,yaw=.6,tint=BLUE)('crayon',1.2,.1,yaw=1.9,tint=CRIM)('crayon',-.8,.9,yaw=2.7,tint=GREEN)('crumple',-1.2,-.4)('crumple',-1.0,-.9,yaw=2,k=.8)
    a=At(r,-4,46.5,1.4,0,0);a('jig',0,0,tint=SKY)('jig',.66,0,tint=SKY)('jig',0,.66,tint=GREEN)('jig',1.2,.7,yaw=.7,tint=CRIM)('jig',-.8,.4,yaw=2,tint=GOLD)('jig',.7,1.2,yaw=1.2,tint=BLUE)
    a=At(r,20.2,51.4,2.2,2.4,0,True)   # a tea party that somebody did not come to
    if a.ok:a('roundtable')('chair',0,2.0,yaw=PI,tint=BLUE)('chair',0,-2.0,tint=CRIM)('cake',-.7,.3,1.64)('note',-.6,-.8,1.65,yaw=PI,k=.6)
    litter(r,['marble','marble','die','sweet','jig','curl'],34,(-29,29,13,55),0,edge=1.1);litter(r,['crumple','ticket','thimble'],10,(-29,29,13,55),0,edge=1.)
    wallpaper(r,[('poster',-29.62,34.4,2.3,PI/2,0),('poster',-29.62,36.1,2.2,PI/2,.07),('drawing',29.62,41.5,2.2,-PI/2,-.05),('poster',12.5,12.38,2.3,0,-.05),('poster',-16.5,12.38,2.4,0,.06)])
def laundry(r):
    f=-.4;a=At(r,-62,31,2.0,1.0,f);[a('sock',-1.2+.8*(k%4),-.7+1.3*(k//4),yaw=.3*sin(k*3),tint=TOY[k*3%10],solid=False) for k in range(8)] if a.ok else 0;a('note',1.7,.9,yaw=.4)   # the odd-sock club
    a=At(r,-37,22,1.6,-1.,f);[a('peg',cos(k)*1.1,sin(k)*1.1,yaw=-k,solid=False,k=.9) for k in range(6)] if a.ok else 0;a('thimble',0,0)('candle',.0,.55,k=.5,solid=False,tint=CREAM)
    a=At(r,-62,48,1.5,.6,f,True);a('washboard')('sock',.9,.8,yaw=1,tint=SKY)('soap',-.9,.8,yaw=.4,solid=False)
    a=At(r,-37.5,51,1.4,2.2,f);a('drawing')('crayon',.9,.6,tint=CRIM)('crumple',-1,.5)
    litter(r,['sock','sock','peg','crumple','soap'],22,(-65,-35,19,55),f,edge=1.2);litter(r,['sock'],6,(-65,-35,19,55),f)
def garden(r):
    a=At(r,48,33,2.6,.4)   # a picnic for two
    if a.ok:
        rug(r,a.x,a.z,3.6,3.0,a.h+.04,[CRIM,CREAM],.4);x,z=a.xy(.9,.5);cup(r,x,z,a.h+.06,CREAM,.42,1.,BLUE,False);x,z=a.xy(-.9,-.4);cup(r,x,z,a.h+.06,CREAM,.42,2.,CRIM,False);a('cake',0,0,.07)('biscuit',.4,.95,.07,yaw=.4,k=.8)('biscuit',-.5,.9,.07,yaw=1.4,k=.8)('basket',2.6,-1.2,k=.6)
    for x,z in((66,9),(83,33),(66,54),(39,17)):a=At(r,x,z,.9,x,None,True);a('cairn')('pebbles',.9,.3,solid=False)('daisy',-.7,.6,k=.5,solid=False)
    a=At(r,101,47,1.7,2.);a('kite',0,0,.3,k=.8,solid=False)('curl',1.2,.8,tint=CREAM)
    a=At(r,61,37,1.4,.3);a('drawing',0,0,.05)('acorn',1,.4,solid=False)('acorn',.9,.8,yaw=2,solid=False)
    a=At(r,80,56,1.5,1.4);a('marble',0,0,.05,tint=BLUE)('marble',.5,.3,.05,tint=CRIM)('marble',-.4,.5,.05,tint=GOLD)('marble',.2,-.5,.05,tint=GREEN)('curl',.1,.1,.03,k=1.6,tint=CREAM)
    litter(r,['fallenleaf','fallenleaf','fallenleaf','pebbles','acorn','twig'],90,(36,106,-8,60),None,[ORNG,GOLD,CRIM*.8,GREEN,OAK])
def fort(r):
    for x,z,y in((56,-20,1.2),(87,-29.5,-1.4),(63,-33,.3)):a=At(r,x,z,1.5,y,None,True);a('dummy')('pebbles',.9,.6,solid=False)
    a=At(r,79,-14.5,1.6,PI,None,True);a('rack')
    a=At(r,64.5,-14.8,1.6,PI,None,True);a('rack')
    for x,z,y in((57,-13.8,.1),(85.6,-32.4,.2)):
        a=At(r,x,z,2.0,y,None,True)
        if a.ok:
            for k in range(3):a('sandbag',-1.15+1.15*k,0,yaw=.06*k)
            for k in range(2):a('sandbag',-.55+1.15*k,.05,.36,yaw=-.08*k)
    a=At(r,60.5,-54.5,1.8,.6)   # letters he never sent
    [a('envelope',.5*sin(k*2.4),.45*cos(k*1.7),.045*k,yaw=k*1.3,solid=False) for k in range(9)] if a.ok else 0;a('envelope',1.3,.6,yaw=.4)('envelope',-1.2,.9,yaw=2.2)('crumple',1.2,-.6)('crumple',-1.3,-.5)('crayon',.9,1.2,yaw=1.2,tint=BLUE)
    a=At(r,83,-52,1.6,-.5);a('drawing')('crayon',1,.5,tint=CRIM)('candle',-1.2,.2,k=.7,solid=False,tint=CRIM)
    a=At(r,84,-44.5,1.4,.9);a('boardgame',k=.8)('die',1.3,.4,tint=CREAM)
    litter(r,['crumple','envelope','curl','marble','pebbles'],26,(50,93,-61,-13),None,[CRIM,NAVY,CREAM,GOLD],edge=1.3)
def kitchen(r):
    a=At(r,-53,-4,1.7,0,0);[a('biscuit',1.25*cos(k*1.05),1.25*sin(k*1.05),yaw=-k*1.05-PI/2,solid=False) for k in range(6)] if a.ok else 0;a('cake',0,0,k=.9)
    x,z=-56,-27;q=r.q
    for k in range(9):   # somebody walked through the flour
        if clear(r,x,z,.3,0):r.put('ghostpaw',x,z,.004,-1.2+.5*sin(k*.9),1,None,False)
        x-=1.35*sin(1.2-.5*sin(k*.9));z+=1.35*cos(1.2-.5*sin(k*.9))*-1*-.6
    a=At(r,-54,-19,1.4,1.6,0);a('matchbox')('ticket',.9,.6)('crumple',-.8,.6)
    a=At(r,-80,-9.5,1.3,.8,0);a('sweet',0,0,tint=CRIM)('sweet',.4,.2,yaw=1,tint=GOLD)('sweet',.1,.5,yaw=2,tint=MINT)('sweet',-.4,.3,yaw=.4,tint=PINK)('sweet',.1,.2,.24,yaw=.7,tint=SKY)('note',-1,-.5)
    a=At(r,-61,-2.6,1.5,.2,0);a('drawing')('crayon',1,.5,tint=BLUE)('crayon',-1,.6,yaw=1.7,tint=CRIM)
    litter(r,['sweet','crumple','marble','biscuit'],20,(-82,-49,-46,1),0,edge=1.2)
def rail(r):
    a=At(r,-22.5,-31.5,1.6,.5,None,True);a('suitcase',0,0,tint=CRIM*.8)('suitcase',-.3,-.75,yaw=.3,tint=NAVY*1.6)('suitcase',.1,-.1,1.12,yaw=1.4,k=.7,tint=GREEN*.7)('ticket',1.2,.7,.04)
    a=At(r,-41,-29.5,1.4,1.3,None,True);a('suitcase',0,0,tint=OAK)('suitcase',.2,.8,yaw=.4,k=.8,tint=PURP)('thimble',-1,.5,.02)
    a=At(r,-31,-24,1.3,-.4);a('drawing',0,0,.05)
    a=At(r,-12,-34,1.2,1.7,None,True);a('cairn')
    litter(r,['ticket','fallenleaf','pebbles','fallenleaf','crumple'],40,(-44,-10,-63,-21),None,[GOLD,ORNG,GREEN,OAK])
def attic(r):
    f=5;a=At(r,8,-56,2.0,.4,f,True);a('album')('candle',2.1,-.3,k=.8,solid=False,tint=CREAM)('sockball',.2,1.7,k=.9,tint=BLUE,solid=False)
    a=At(r,41,-38,1.7,-.7,f,True);a('suitcase',0,0,tint=OAK)('suitcase',.1,.8,yaw=.2,k=.85,tint=CRIM*.7)('suitcase',0,.1,1.12,yaw=1.5,k=.75,tint=NAVY*1.7)
    a=At(r,22,-62,1.5,.2,f);a('boardgame',k=.9)('die',1.4,.3,tint=CREAM)
    a=At(r,-2,-46,1.4,1.4,f);[a('envelope',.35*sin(k*2.4),.3*cos(k*1.7),.045*k,yaw=k*.6,solid=False) for k in range(6)] if a.ok else 0;a('curl',.2,.1,.28,k=.5,tint=CRIM)
    a=At(r,44,-55,1.5,.5,f);a('jig',0,0,tint=GREEN)('jig',.66,0,tint=SKY)('jig',.1,1.0,yaw=1,tint=PINK)('jig',-.9,.3,yaw=2,tint=GOLD)
    a=At(r,16,-36.5,1.4,PI,f);a('drawing')('crayon',.9,.6,tint=BLUE)
    litter(r,['crumple','note','marble','curl','card','thimble'],34,(-6,46,-62,-34),f,[CREAM,CRIM,BLUE,GOLD,PURP],edge=1.3)
def walls(r):
    for x,z,y,f in((-29,3,1.2,0),(17,-27,.4,None),(-22,-13,PI,0)):a=At(r,x,z,1.2,y,None if f is None else f,True);a('tally')('note',.9,.8,yaw=.4)('crumple',-.8,.7)
    a=At(r,-15,-8,1.5,-.9);a('matchbox',0,0)('candle',1.1,.2,k=.55,solid=False,tint=CREAM)('thimble',.8,.9)('drawing',-.6,1.2,yaw=.3,k=.8)
    a=At(r,-27,6.5,1.5,.9);a('boardgame',k=.8)('die',1.3,.2,tint=CREAM)
    a=At(r,38,-20,1.3,-1.2);a('envelope')('envelope',.2,.1,.05,yaw=.5)('crayon',.8,.7,tint=CRIM)
    litter(r,['crumple','ticket','marble','curl','thimble','card'],30,(-32,48,-30,9),None,[CREAM,GOLD,CRIM,TEAL],edge=1.2)
def run(r):
    n=len(r.inst);f=globals().get(r.name)
    if r.name in('shop','laundry','garden','fort','kitchen','rail','attic','walls') and f:q=r.q;r.q=np.random.default_rng(91);f(r);r.q=q;print('dressing',r.name,len(r.inst)-n,'pieces')
