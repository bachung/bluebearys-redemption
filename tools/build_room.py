"""Model, light and bake the workshop.  usage: build_room.py assetsdir workdir mode   mode: preview | bake:<job>
jobs: floor shell furn small env cookie export"""
import bpy,sys,os,math,json,numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from geo import *;from packbin import write_bin
A,WK,MODE=sys.argv[1:4]
OAK=srgb('#c08a5a');DARK=srgb('#93643f');RED=srgb('#a8643c');PALE=srgb('#dcb27c');FLOOR=srgb('#cf9560');W=lambda k:np.array([k,k,k])
TEAL=srgb('#2f7f86');GREEN=srgb('#5fae3c');PURP=srgb('#7a3fa0');CRIM=srgb('#c2262b');GOLD=srgb('#e0a83a');BLUE=srgb('#3f78b8');CREAM=srgb('#efe0c0');INK=srgb('#23242b');PINK=srgb('#d9738a');ORNG=srgb('#dd7a2e')
floor=Geo();wall=Geo();timb=Geo();stone=Geo();furn=Geo();sm_wood=Geo();cloth=Geo();metal=Geo();gloss=Geo();emit=Geo();gA=Geo();gB=Geo();under=Geo()
HX,HY,HZ=9.5,8.0,8.5
u=R.uniform
# ---------------------------------------------------------------- floor
HOLES={(1.9,-1.35):.55,(-3.4,-3.0):.7,(3.9,2.7):.6,(-1.0,4.0):.5,(-5.6,1.2):.5,(5.2,-3.9):.65}
y=-HY-.1
def jag(x0,x1,w,end,seed):
    r=np.random.default_rng(seed);n=5;ys=np.linspace(-w/2,w/2,n+2);j=[0]+list(r.uniform(-.16,.26,n))+[0];j=[(a if k%2 else a*.3) for k,a in enumerate(j)]
    if end>0:return [(x0,-w/2)]+[(x1+j[k],ys[k]) for k in range(n+2)]+[(x0,w/2)]
    return [(x1,w/2)]+[(x0-j[k],ys[k]) for k in range(n+1,-1,-1)]+[(x1,-w/2)]
row=0
while y<HY:
    w=u(.52,.78);x=-HX-u(0,2.5)
    while x<HX:
        L=u(2.4,4.6);x1=x+L;cy=y+w/2;t=np.array(FLOOR)*u(.72,1.12)*np.array([1,u(.94,1.03),u(.88,1.04)]);z=u(-.012,.004)
        hole=[(hx,g) for (hx,hy),g in HOLES.items() if abs(hy-cy)<w/2 and x+.5<hx<x1-.5]
        if hole:
            hx,g=hole[0];sd=int(abs(hx*97)+row*7)
            floor.prism(jag(x,hx-g/2,w-.018,1,sd),.12,t,mv(0,cy,z-.12)@mv(hx)@rot('y',-.012)@mv(-hx),bev=.012)
            floor.prism(jag(hx+g/2,x1-.012,w-.018,-1,sd+1),.12,t,mv(0,cy,z-.12)@mv(x1)@rot('y',.028)@mv(-x1),bev=.012)
            floor.prism([(0,0),(.5,.03),(.62,.09),(.4,.13),(.02,.1)],.06,t*1.1,mv(hx-.2,cy-.25,.0)@rot('z',u(-.8,.8)),bev=.008)
        else:
            floor.box(((x+x1)/2,cy,z-.06),(L-.012,w-.018,.12),t,mv(0,0,0)@mv((x+x1)/2,cy)@rot('z',u(-.0015,.0015))@mv(-(x+x1)/2,-cy),bev=.014,tint=0)
            for e in(x+.09,x1-.10):
                for q in(-.3,.3):metal.lathe([(0,.008),(.016,.006),(.022,0)],W(.05),mv(e,cy+q*w,z),7)
        x=x1
    y+=w;row+=1
under.grid(lambda a,b:(((a-.5)*20,(b-.5)*17,-.3),(a,b)),2,2,W(.02))
# ---------------------------------------------------------------- walls, with the arched window
WX,WW,SILL,SPR=-3.2,2.2,1.0,4.6       # centre, half width, sill, spring line
rn=np.random.default_rng(4);ph=rn.uniform(0,6.28,8)
bump=lambda a,b:.028*(math.sin(a*.9+ph[0])*math.cos(b*1.1+ph[1])+.6*math.sin(a*2.3+ph[2]+b*1.7)+.4*math.sin(b*4.1+a*1.2+ph[3]))
PL=srgb('#dcc9b0')
def wallrect(x0,x1,z0,z1,M,nx=None,seed=0):
    nx=nx or max(2,int((x1-x0)/.5));nz=max(2,int((z1-z0)/.5))
    wall.grid(lambda a,b:((x0+(x1-x0)*a,bump(x0+(x1-x0)*a+seed,z0+(z1-z0)*b),z0+(z1-z0)*b),(x0+(x1-x0)*a+seed,z0+(z1-z0)*b)),nx,nz,PL,M,us=.28)
back=mv(0,HY,0)
wallrect(-HX,WX-WW,0,HZ,back);wallrect(WX+WW,HX,0,HZ,back);wallrect(WX-WW,WX+WW,0,SILL,back)
def above(a,b):
    x=WX-WW+2*WW*a;z0=SPR+math.sqrt(max(0,WW*WW-(x-WX)**2));z=z0+(HZ-z0)*b;return (x,0 if b<.01 else bump(x,z),z),(x,z)
wall.grid(above,32,5,PL,back,us=.28)
wallrect(-HX,HX,0,HZ,mv(0,-HY,0)@rot('z',math.pi),seed=30);wallrect(-HY,HY,0,HZ,mv(HX,0,0)@rot('z',-math.pi/2),seed=60);wallrect(-HY,HY,0,HZ,mv(-HX,0,0)@rot('z',math.pi/2),seed=90)
ST=srgb('#a89886')
def rev(a,b):
    # reveal around the opening, running to y+.7
    L1=SPR-SILL;La=math.pi*WW;T=2*L1+La;s=a*T
    if s<L1:p=(WX+WW,SILL+s)
    elif s<L1+La:t=(s-L1)/WW;p=(WX+WW*math.cos(t),SPR+WW*math.sin(t))
    else:p=(WX-WW,SPR-(s-L1-La))
    return (p[0],HY+.75*b,p[1]),(s,b)
stone.grid(rev,64,2,ST,us=.4)
stone.box((WX,HY+.2,SILL-.09),(2*WW+.9,1.1,.22),ST,bev=.04)
for sg in(-1,1):
    z=SILL
    while z<SPR-.05:
        hh=(SPR-SILL)/6;stone.box((WX+sg*(WW+.17+(.05 if round(z*10)%2 else 0)),HY-.03,z+hh/2),(.40,.24,hh-.02),ST*u(.85,1.1),bev=.03);z+=hh
nv=15
for k in range(nv):
    a=(k+.5)/nv*math.pi;key=k==nv//2;stone.box((WW+.2+(.06 if key else 0),0,0),(.42+(.18 if key else 0),.24+(.08 if key else 0),(WW+.2)*math.pi/nv-.02),ST*u(.85,1.1),mv(WX,HY-.03,SPR)@rot('y',-a),bev=.03)
# stone skirting
def course(L,M):
    for r_,(z0,hh) in enumerate(((0,.42),(.42,.36))):
        x=-L-(.4 if r_ else 0)
        while x<L:
            w=u(.7,1.25);stone.box((x+w/2,-.09,z0+hh/2),(w-.02,.24+u(0,.05),hh-.02),ST*u(.72,1.02),M,bev=.035);x+=w
    timb.box((0,-.12,.83),(2*L,.32,.09),DARK,M,bev=.02)
Ms=[(HX,back),(HX,mv(0,-HY,0)@rot('z',math.pi)),(HY,mv(HX,0,0)@rot('z',-math.pi/2)),(HY,mv(-HX,0,0)@rot('z',math.pi/2))]
for L,M in Ms:course(L,M)
def post(x,M):
    timb.box((x,-.16,HZ/2),(.46,.40,HZ),DARK,M,bev=.035);timb.box((x,-.18,.5),(.6,.52,1.0),DARK*.9,M,bev=.04)
    for z in(1.15,5.2):metal.box((x,-.17,z),(.50,.44,.10),W(.06),M,bev=.012)
for x in(-6.6,.25,4.9,9.2,-9.2):post(x,back)
for L,M in Ms[1:]:
    for x in((-L+.3,-3.1,3.1,L-.3) if L==HX else (-L+.3,-2.6,2.6,L-.3)):post(x,M)
for L,M in Ms:timb.box((0,-.2,7.3),(2*L,.42,.46),DARK,M,bev=.04)
for y in(-5.2,-1.9,1.4,4.7):timb.box((0,y,7.75),(2*HX,.42,.5),DARK*.9,bev=.05)
y=-HY
while y<HY:timb.box((0,y+.4,HZ-.02),(2*HX,.78,.08),DARK*.55,bev=.01);y+=.8
# window mullions
for z in(SILL+1.2,SILL+2.4,SPR):metal.box((WX,HY+.44,z),(2*WW,.06,.05),W(.04),bev=.01)
for x in(-.733,.733):metal.box((WX+x*1.0,HY+.44,SILL+(SPR-SILL)/2+.9),(.05,.06,SPR-SILL+1.8),W(.04),bev=.01)
# ---------------------------------------------------------------- props kit
def spool(M,r,h,col,wood=PALE):
    for z in(0,h-.12*h):sm_wood.cyl(r,.12*h,wood,M@mv(0,0,z),26,bev=.02*r+.004)
    n=int(9);p=[(r*.35,.12*h)]
    for i in range(n):z=.13*h+.74*h*(i/n);p+=[(r*.80,z+.01*h),(r*.86,z+.041*h),(r*.80,z+.075*h)]
    cloth.lathe(p+[(r*.35,.88*h)],col,M,26,smooth=True)
def yarn(p,r,col,seed,winds=46,tail=None):
    q=np.random.default_rng(seed);cloth.lathe([(r*.9*math.sin(a),-r*.9*math.cos(a)) for a in np.linspace(0,math.pi,12)],col*.45,mv(*p),20)
    base=[q.normal(size=3) for _ in range(7)]
    for k in range(winds):
        n_=base[k%7]+q.normal(size=3)*.16;n_/=np.linalg.norm(n_);a=np.cross(n_,[.3,.9,.2]);a/=np.linalg.norm(a);b=np.cross(n_,a);o=((k//7)-3)*.085*r+q.uniform(-.02,.02)*r;t=np.linspace(0,2*math.pi,30,endpoint=False);rr=math.sqrt(max(.05,(r*(.93+.05*(k%3)/2))**2-o*o))
        cloth.tube(np.array(p)+n_*o+(a*np.cos(t)[:,None]+b*np.sin(t)[:,None])*rr,r*.052,col*q.uniform(.8,1.1),5,closed=True)
def thread(pts,col,r=.016,n=60):
    P=np.array(pts,float);m=len(P);T=np.linspace(0,m-1,n);out=[]
    for t in T:
        i=min(int(t),m-2);f=t-i;p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,m-1)];out.append(.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3))
    cloth.tube(out,r,col,5)
def jar(M,r,h,col,lid=GOLD):
    gloss.lathe([(0,0),(r*.92,0),(r,.05*h),(r,.72*h),(r*.72,.86*h),(r*.72,.9*h)],col,M,20);sm_wood.cyl(r*.8,.14*h,lid,M@mv(0,0,.88*h),18,bev=.01)
def pot(M,r,h,col):gloss.lathe([(0,0),(r*.7,0),(r*.95,.35*h),(r,.6*h),(r*.72,.9*h),(r*.82,h),(r*.7,h),(r*.6,.85*h),(0,.8*h)],col,M,22)
def book(M,w,d,t,col):
    gloss.box((0,0,t/2),(w,d,t),CREAM,M,bev=.004);cloth.box((0,0,.012),(w+.03,d+.03,.024),col,M,bev=.006);cloth.box((0,0,t-.012),(w+.03,d+.03,.024),col,M,bev=.006);cloth.box((-w/2-.01,0,t/2),(.024,d+.03,t),col,M,bev=.006)
def button(M,r,col):
    gloss.lathe([(0,.014),(r*.72,.014),(r*.8,.03),(r*.95,.03),(r,.015),(r*.95,0),(0,0)],col,M,22)
    for a in range(4):gloss.cyl(r*.11,.004,INK,M@rot('z',a*math.pi/2+.78)@mv(r*.26,0,.013),8,bev=.001)
def crate(M,s,col=OAK):
    furn.box((0,0,s/2),(s*.94,s*.94,s*.94),DARK*.7,M,bev=.01)
    for a in range(4):
        m=M@rot('z',a*math.pi/2)
        for i in range(4):furn.box((0,-s/2,s*(.125+.25*i)),(s,.05,s*.235),col,m,bev=.012)
        for x in(-.44,.44):furn.box((x*s,-s/2-.035,s/2),(s*.12,.05,s),col*.85,m,bev=.012)
        furn.box((0,-s/2-.03,s/2),(s*1.05,.04,s*.11),col*.85,m@mv(0,0,s/2)@rot('y',.72)@mv(0,0,-s/2),bev=.01)
    for i in range(4):furn.box((0,s*(-.375+.25*i),s),(s*1.02,s*.235,.05),col,M,bev=.012)
def bench(M,w,d,h,drawers=0,col=OAK):
    n=3
    for i in range(n):furn.box((0,(i-(n-1)/2)*d/n,h-.07),(w,d/n-.012,.14),col,M,bev=.02)
    furn.box((0,-d/2+.12,h-.27),(w-.3,.08,.24),col*.85,M,bev=.015);furn.box((0,d/2-.12,h-.27),(w-.3,.08,.24),col*.85,M,bev=.015)
    for x in(-w/2+.22,w/2-.22):
        for y in(-d/2+.2,d/2-.2):furn.box((x,y,(h-.14)/2),(.24,.24,h-.14),col*.8,M,bev=.03)
    furn.box((0,0,.42),(w-.35,d-.25,.08),col*.75,M,bev=.015)
    for i in range(drawers):
        x=-w/2+.55+(i+.5)*(w-1.1)/drawers;furn.box((x,-d/2+.06,h-.42),((w-1.1)/drawers-.06,.08,.46),col*1.05,M,bev=.02);metal.lathe([(0,0),(.05,.0),(.06,.03),(.03,.07),(0,.075)],GOLD*.6,M@mv(x,-d/2+.02,h-.42)@rot('x',math.pi/2),12)
def shelf(M,w,d=.62,col=OAK):
    furn.box((0,-d/2,0),(w,d,.10),col,M,bev=.02)
    for x in(-w/2+.35,w/2-.35):furn.box((x,-.10,-.35),(.14,.14,.7),col*.8,M,bev=.02);furn.box((x,-d/2+.02,-.28),(.11,.62,.11),col*.8,M@mv(0,-d/2,-.28)@rot('x',-.72)@mv(0,d/2,.28),bev=.02)
def lantern(p,L,col=np.array([1.,.55,.18])):
    x,y,z=p;metal.tube([(x,y,z+.62),(x,y,z+L)],.014,W(.05),5)
    metal.lathe([(0,.62),(.05,.6),(.06,.5),(.24,.42),(.25,.38),(.2,.38)],W(.06),mv(x,y,z),14,smooth=False);metal.lathe([(0,-.06),(.2,-.06),(.23,0),(.2,.04),(0,.04)],W(.06),mv(x,y,z),14,smooth=False)
    for a in range(4):metal.tube([(x+.2*math.cos(a*1.57+.78),y+.2*math.sin(a*1.57+.78),z+.02),(x+.2*math.cos(a*1.57+.78),y+.2*math.sin(a*1.57+.78),z+.4)],.014,W(.05),4)
    emit.lathe([(0,.05),(.09,.07),(.125,.18),(.09,.31),(0,.35)],np.array([1.,.62,.25]),mv(x,y,z),14);LAMPS.append((x,y,z+.2))
def mallet(M,s=1,g=None):
    g=g or furn;g.box((0,0,0),(.62*s,.40*s,.40*s),PALE,M,bev=.04*s);
    for x in(-.24,.24):metal.box((x*s,0,0),(.05*s,.42*s,.42*s),W(.10),M,bev=.01)
    g.cyl(.055*s,1.3*s,OAK,M@mv(0,0,-1.32*s),14,bev=.01)
LAMPS=[]
# ---------------------------------------------------------------- back wall: gears, clock, banner
GC=srgb('#b98553')
gear(gA,1.45,14,.30,GC,np.eye(4));gear(gB,1.05,10,.28,GC*.92,np.eye(4))
GA=(1.55,7.05,1.62);GB=(3.72,7.05,1.12)
for (x,y,z),c in((GA,1),(GB,1)):
    furn.box((x,y-.02,z*.5-.1),(.34,.34,z-.2),DARK,mv(0,.52,0),bev=.03);furn.box((x,7.57,.09),(1.3,.6,.18),DARK,bev=.03);metal.lathe([(0,0),(.09,0),(.09,.95),(.06,1.0),(0,1.0)],W(.12),mv(x,7.7,z)@rot('x',math.pi/2),16)
CK=mv(6.9,7.70,5.0)@rot('x',math.pi/2)
furn.lathe([(0,0),(1.28,0),(1.36,.06),(1.36,.18),(1.24,.26),(1.12,.2),(1.10,.1),(0,.1)],DARK,CK,48,smooth=False);cloth.lathe([(1.10,.115),(0,.115)],CREAM,CK,48)
for k in range(12):furn.box((.92,0,.13),(.22 if k%3==0 else .12,.055,.02),INK,CK@rot('z',k*math.pi/6),bev=.005)
metal.box((0,.26,.16),(.07,.62,.02),W(.03),CK@rot('z',.9),bev=.005);metal.box((0,.40,.18),(.05,.95,.02),W(.03),CK@rot('z',-1.0),bev=.005);metal.cyl(.07,.06,GOLD*.5,CK@mv(0,0,.14),14)
sm_wood.cyl(.035,1.35,DARK,mv(1.95,7.62,6.05)@rot('y',math.pi/2),10)
# ---------------------------------------------------------------- right wall: bench, shelves
B1=mv(8.35,1.2,0)@rot('z',-math.pi/2);bench(B1,6.2,1.7,1.65,3)
T=1.65
with metal.push(B1):   # vise
    metal.box((-2.45,-.75,T+.2),(.42,.16,.42),TEAL*.5,bev=.03);metal.box((-2.45,-1.02,T+.2),(.42,.12,.42),TEAL*.5,bev=.03);metal.cyl(.035,.7,W(.3),mv(-2.45,-.7,T+.1)@rot('x',math.pi/2),10);metal.tube([(-2.7,-1.36,T+.1),(-2.2,-1.36,T+.1)],.02,W(.3),6)
for x,y,r,h,c in((-1.5,.35,.17,.42,GREEN),(-1.1,.5,.14,.5,ORNG),(1.9,.4,.2,.5,BLUE),(2.35,.45,.17,.38,CRIM),(2.75,.3,.15,.46,GOLD)):jar(B1@mv(x,y,T),r,h,c)
pot(B1@mv(-.45,.35,T),.26,.5,TEAL);
for k in range(6):sm_wood.tube([(-.45+.02*k,.35,T+.3),(-.62+.07*k,.3+.06*math.sin(k*2),T+.95+.06*(k%3))],.018,PALE,6,M=B1);cloth.lathe([(0,0),(.035,.02),(.03,.09),(0,.15)],[CRIM,BLUE,GOLD,GREEN,PURP,INK][k],B1@mv(-.62+.07*k,.3+.06*math.sin(k*2),T+.94+.06*(k%3)),8)
spool(B1@mv(.45,.3,T),.22,.46,CRIM);spool(B1@mv(.95,.45,T),.19,.40,GOLD);spool(B1@mv(.72,.1,T),.17,.34,BLUE)
mallet(B1@mv(.6,-.45,T+.2)@rot('z',.5)@rot('x',math.pi/2),.55,sm_wood)
for k,c in enumerate((PINK,TEAL,GOLD)):book(B1@mv(1.35,-.1,T+.12*k)@rot('z',.2*k-.2),.62,.44,.12,c)
yarn(tuple((B1@np.array([-.9,-.35,T+.24,1]))[:3]),.24,PINK,5,34)
for (yy,zz,ww) in((1.2,3.55,5.6),(1.6,5.0,4.4)):
    M=mv(HX-.08,yy,zz)@rot('z',-math.pi/2);shelf(M,ww);x=-ww/2+.35;q=np.random.default_rng(int(zz*10));k=0
    while x<ww/2-.35:
        t=q.integers(0,6);c=[CRIM,BLUE,GOLD,GREEN,PURP,ORNG,TEAL,PINK][(k*3+int(zz))%8];k+=1
        if t<=1:r=q.uniform(.13,.2);jar(M@mv(x+r,-.32,.05),r,q.uniform(.35,.55),c);x+=2*r+.08
        elif t==2:r=q.uniform(.14,.2);spool(M@mv(x+r,-.32,.05),r,q.uniform(.32,.46),c);x+=2*r+.08
        elif t==3:
            for _ in range(q.integers(3,6)):
                w=q.uniform(.07,.13);h=q.uniform(.42,.6);book(M@mv(x+w,-.32,.05)@rot('y',-math.pi/2),h,.4,w,[CRIM,BLUE,TEAL,PURP,GOLD][q.integers(0,5)]);x+=w+.012
            x+=.06
        elif t==4:r=.2;pot(M@mv(x+r,-.32,.05),r,q.uniform(.4,.55),c);x+=2*r+.08
        else:x+=.25
# ---------------------------------------------------------------- left wall: thread shelves + sewing machine table
B2=mv(-8.4,3.1,0)@rot('z',math.pi/2);bench(B2,4.6,1.6,1.75,2,RED)
SM=B2@mv(-.2,0,1.75)@sc(1.25)
with metal.push(SM):
    k=INK*1.3;metal.box((0,0,.08),(1.7,.6,.16),k,bev=.04);metal.box((.62,0,.55),(.30,.34,.85),k,bev=.09);metal.box((-.05,0,.98),(1.55,.30,.30),k,bev=.10);metal.box((-.68,0,.74),(.24,.28,.5),k,bev=.07)
    metal.lathe([(0,0),(.26,0),(.30,.03),(.30,.09),(.24,.12),(.22,.07),(0,.07)],GOLD*.7,mv(.80,0,.92)@rot('y',math.pi/2),28);metal.tube([(-.68,0,.5),(-.68,0,.17)],.015,W(.6),6);metal.box((-.68,0,.18),(.12,.2,.02),W(.6),bev=.004)
    metal.tube([(.1,-.155,.98),(-.1,-.16,1.03),(-.3,-.16,.95),(-.5,-.157,1.0)],.012,GOLD,5);metal.tube([(.35,-.155,.98),(.2,-.158,.92),(0,-.158,.94)],.010,GOLD,5)
spool(SM@mv(.3,0,1.13),.09,.22,CRIM)
cloth.grid(lambda a,b:((-1.5+1.5*a,-.55+.9*b+.06*math.sin(a*5),.02+.05*math.sin(a*9+b*3)*math.sin(b*7)+.05),(a,b)),16,10,CRIM,B2@mv(-.2,-.1,1.75))
jar(B2@mv(1.75,.3,1.75),.2,.5,PURP);jar(B2@mv(1.35,.45,1.75),.16,.42,ORNG)
for zz in(3.7,5.0):
    M=mv(-HX+.08,3.0,zz)@rot('z',math.pi/2);shelf(M,4.4)
    for k in range(9):r=.17+.03*((k*7)%3);spool(M@mv(-1.9+k*.47,-.32,.05),r,.36+.05*((k*5)%4),[CRIM,GOLD,GREEN,BLUE,PURP,ORNG,TEAL,PINK,CREAM][(k*4+int(zz))%9])
# giant scissors + needles leaning on the left wall
SC=mv(-9.05,-1.2,.1)@rot('y',.16)@rot('x',.0)@rot('z',math.pi/2)
for s in(-1,1):
    m=SC@mv(0,0,1.7)@rot('y',s*.10);metal.prism([(-.02,0),(.15,0),(.13,1.2),(.02,2.1),(-.02,2.1)],.05,W(.55),m@mv(-.05*s,-.03*s,0)@sc(s,1,1)@rot('x',math.pi/2),bev=.008)
    a=np.linspace(0,2*math.pi,26,endpoint=False);gloss.tube(np.stack([.26*np.cos(a)-s*.28,0*a,.42*np.sin(a)-1.05],1),.065,CRIM,8,M=m,closed=True);gloss.tube([(0,0,.1),(-s*.06,0,-.3),(-s*.2,0,-.66)],.07,CRIM,8,M=m)
metal.cyl(.08,.14,GOLD*.6,SC@mv(0,.07,1.7)@rot('x',math.pi/2),14)
# ---------------------------------------------------------------- front wall: door, chest, crates
D=mv(0.4,-HY,0)@rot('z',math.pi)
for sg in(-1,1):
    for i in range(4):furn.box((sg*(.22+.43*i),-.16,2.1),(.42,.14,4.2),OAK*.8,D,bev=.02)
    for z in(.7,3.4):metal.box((sg*.95,-.25,z),(1.6,.04,.16),W(.07),D,bev=.01)
    a=np.linspace(0,2*math.pi,20,endpoint=False);metal.tube(np.stack([sg*.25+.13*np.cos(a),-.28+0*a,2.0+.13*np.sin(a)],1),.022,GOLD*.5,6,M=D,closed=True)
furn.box((0,-.18,4.4),(4.2,.36,.4),DARK,D,bev=.04)
for sg in(-1,1):furn.box((sg*1.95,-.18,2.2),(.34,.36,4.4),DARK,D,bev=.04)
CH=mv(-5.4,-7.0,0)@rot('z',math.pi+.08);furn.box((0,0,.55),(2.2,1.1,1.1),RED,CH,bev=.04)
furn.lathe([(0,-1.1),(.55,-1.1),(.55,1.1),(0,1.1)],RED,CH@mv(0,0,1.12)@rot('x',0)@rot('y',math.pi/2)@sc(.75,1,1),24,smooth=False,a0=-math.pi/2*1,a1=math.pi*1.5)
for x in(-.8,.8):metal.box((x,0,.56),(.14,1.14,1.13),GOLD*.35,CH,bev=.01)
metal.box((0,-.57,1.0),(.26,.06,.34),GOLD*.5,CH,bev=.02)
crate(mv(7.9,-6.6,0)@rot('z',.15),1.3);crate(mv(6.45,-6.9,0)@rot('z',-.1),1.05,PALE);crate(mv(7.7,-6.7,1.33)@rot('z',.5),.9,PALE)
crate(mv(-8.4,-5.2,0)@rot('z',.2),1.2)
for k,(x,y,z,a,c) in enumerate(((3.6,-6.9,0,.3,CRIM),(4.25,-7.1,0,-.2,BLUE),(3.95,-7.0,.5,.7,GOLD),(3.2,-6.3,0,1.0,GREEN),(-8.5,-5.2,1.23,.4,PURP))):
    m=mv(x,y,z)@rot('z',a);sm_wood.box((0,0,.25),(.5,.5,.5),PALE,m,bev=.03);
    for q in range(4):cloth.box((0,-.252,.25),(.36,.01,.36),c,m@rot('z',q*math.pi/2),bev=.004)
    cloth.box((0,0,.502),(.36,.36,.01),c,m,bev=.004)
# ---------------------------------------------------------------- corners + floor dressing
yarn((-7.4,-2.6,.62),.62,GREEN,1,60);yarn((-6.75,-3.75,.46),.46,PURP,2,52);yarn((7.0,-3.6,.55),.55,CRIM,3,56);yarn((7.1,5.9,.5),.5,BLUE,4,52);yarn((-7.2,6.9,.48),.48,GOLD,6,48)
spool(mv(8.1,6.6,0),.62,1.35,TEAL);spool(mv(-8.6,6.5,0),.55,1.2,CRIM);spool(mv(-7.9,.1,.42)@rot('y',math.pi/2)@rot('z',.4)@mv(0,0,-.45),.42,.9,ORNG)
gear(furn,1.25,12,.22,GC*.85,mv(-6.0,-5.4,.10)@rot('z',.2)@rot('x',.03));gear(furn,.8,9,.18,GC,mv(5.6,7.3,.72)@rot('x',1.32)@rot('z',.3));gear(furn,.62,8,.16,GC*.9,mv(8.9,-3.0,.6)@rot('y',-1.32))
Z=.012
for col,p in((CRIM,[(2.6,-3.4),(3.4,-2.9),(4.4,-3.1),(5.2,-2.3),(6.6,-3.0)]),(GREEN,[(-6.9,-2.7),(-5.6,-1.9),(-4.6,-2.6),(-3.6,-2.1),(-2.9,-2.9),(-2.2,-4.2)]),(PURP,[(-6.4,-3.9),(-5.0,-4.0),(-4.2,-4.9),(-2.6,-4.6),(-1.0,-5.3)]),(GOLD,[(4.6,-4.6),(3.0,-5.0),(1.9,-4.5),(.6,-5.2)]),(BLUE,[(6.7,5.6),(5.6,4.8),(4.4,5.2),(3.2,4.5),(2.4,5.1)]),(ORNG,[(-6.9,.2),(-5.8,1.4),(-4.6,1.0),(-4.0,2.0)]),(CRIM,[(-1.8,2.4),(-.8,2.9),(.2,2.4),(1.0,3.0)]),(GOLD,[(-6.6,6.4),(-5.3,5.6),(-4.2,6.0),(-2.9,5.2)]),(TEAL,[(6.2,.6),(5.3,1.3),(5.9,2.3),(4.9,2.9)])):thread([(x,y,Z+.003*(i%2)) for i,(x,y) in enumerate(p)],col,.02,14*len(p))
q=np.random.default_rng(8)
for k in range(26):
    x,y=q.uniform(-7,7),q.uniform(-6.2,6.4)
    if math.hypot(x,y)<2.2:x*=2.4
    button(mv(x,y,.004)@rot('z',q.uniform(0,6)),q.uniform(.07,.13),[CRIM,BLUE,GOLD,CREAM,TEAL,PURP][k%6])
for k in range(60):x,y=q.uniform(-7.5,7.5),q.uniform(-6.6,6.8);sm_wood.box((0,0,.012),(q.uniform(.06,.2),q.uniform(.015,.04),.014),PALE,mv(x,y,0)@rot('z',q.uniform(0,6)),bev=.003)
# pincushion + needles
cloth.lathe([(0,0),(.4,0),(.62,.16),(.66,.32),(.5,.5),(.2,.56),(0,.52)],CRIM,mv(6.3,6.8,0),22)
for a,l in((.3,.9),(2.1,.7),(4,.8)):metal.tube([(6.3+.2*math.cos(a),6.8+.2*math.sin(a),.4),(6.3+.45*math.cos(a),6.8+.45*math.sin(a),.4+l)],.012,W(.6),5);gloss.lathe([(0,-.05),(.045,-.02),(.045,.02),(0,.05)],GOLD if a<1 else BLUE,mv(6.3+.45*math.cos(a),6.8+.45*math.sin(a),.4+l),10)
for p,L in(((-6.2,-1.9,4.6),2.9),((5.4,-1.9,4.4),3.1),((5.9,4.7,4.9),2.6),((-.6,-5.2,4.5),3.0)):lantern(p,L)
gear(sm_wood,.9,11,.16,GC*.8,mv(.6,1.4,6.3)@rot('x',.12));
for a in range(3):metal.tube([(.6+.7*math.cos(a*2.09),1.4+.7*math.sin(a*2.09),6.35),(.6,1.4,7.5)],.012,W(.06),4)
# ================================================================ to blender
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def img(n,cs='sRGB'):i=bpy.data.images.load(os.path.abspath(f'{A}/{n}'));i.colorspace_settings.name=cs;return i
def material(name,tex=None,nor=None,rough=.8,metalc=0,emitk=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metalc;b.inputs['Specular IOR Level'].default_value=.3
    c=N.new('ShaderNodeAttribute');c.attribute_name='tint';o=c.outputs['Color']
    if tex:
        t=N.new('ShaderNodeTexImage');t.image=img(tex);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(t.outputs['Color'],x.inputs[6]);L.new(o,x.inputs[7]);o=x.outputs[2]
        u_=N.new('ShaderNodeUVMap');u_.uv_map='uv';L.new(u_.outputs[0],t.inputs[0])
    L.new(o,b.inputs['Base Color'])
    if emitk:L.new(o,b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=emitk
    return m
MT={'wood':material('wood','wood.jpg',None,.7),'plaster':material('plaster','plaster.jpg',None,.9),'cloth':material('cloth',rough=.95),'gloss':material('gloss',rough=.35),'metal':material('metal',rough=.45,metalc=.0),'emit':material('emit',emitk=9)}
def mesh(name,parts,smooth_angle=35):
    """parts: [(Geo,material)] -> one object"""
    m=bpy.data.meshes.new(name);V=np.concatenate([np.concatenate(g.v) for g,_ in parts]);F=[];UV=[];C=[];MI=[];o=0
    for k,(g,mt) in enumerate(parts):
        m.materials.append(MT[mt]);F+=[[i+o for i in f] for f in g.f];UV+=[p for u_ in g.uv for p in u_];C+=[c for c,f in zip(g.c,g.f) for _ in f];MI+=[k]*len(g.f);o+=g.n
    m.from_pydata(V.tolist(),[],F);uvl=m.uv_layers.new(name='uv');uvl.data.foreach_set('uv',np.array(UV,np.float32).ravel())
    ca=m.color_attributes.new('tint','FLOAT_COLOR','CORNER');C=np.array(C,np.float32);ca.data.foreach_set('color',np.c_[C,np.ones(len(C),np.float32)].ravel());m.polygons.foreach_set('material_index',MI);m.polygons.foreach_set('use_smooth',[True]*len(F))
    ob=bpy.data.objects.new(name,m);S.collection.objects.link(ob);m.set_sharp_from_angle(angle=math.radians(smooth_angle));m.update();return ob
O={'floor':mesh('floor',[(floor,'wood')]),'shell':mesh('shell',[(wall,'plaster'),(stone,'plaster'),(timb,'wood')]),'furn':mesh('furn',[(furn,'wood')]),
 'small':mesh('small',[(cloth,'cloth'),(sm_wood,'wood'),(metal,'metal'),(gloss,'gloss')]),'emit':mesh('emit',[(emit,'emit')]),'gearA':mesh('gearA',[(gA,'wood')]),'gearB':mesh('gearB',[(gB,'wood')]),'under':mesh('under',[(under,'cloth')])}
for k,(p,a) in {'gearA':(GA,0),'gearB':(GB,math.pi/10)}.items():O[k].matrix_world=Matrix.Translation(p)@Matrix.Rotation(math.pi/2,4,'X')@Matrix.Rotation(a,4,'Z')
bm=bpy.data.meshes.new('banner');bm.from_pydata([(1.98,7.66,6.02),(3.22,7.66,6.02),(3.22,7.66,4.1),(1.98,7.66,4.1)],[],[(3,2,1,0)]);ul=bm.uv_layers.new(name='uv');ul.data.foreach_set('uv',[0,0,1,0,1,1,0,1]);ca=bm.color_attributes.new('tint','FLOAT_COLOR','CORNER');ca.data.foreach_set('color',[1.]*16);bm.materials.append(material('banner','banner.jpg'));O['banner']=bpy.data.objects.new('banner',bm);S.collection.objects.link(O['banner'])
gm=bpy.data.meshes.new('glass');gy=HY+.5;gm.from_pydata([(WX-WW,gy,SILL),(WX+WW,gy,SILL),(WX+WW,gy,SILL+5.8),(WX-WW,gy,SILL+5.8)],[],[(0,1,2,3)]);ul=gm.uv_layers.new(name='uv');ul.data.foreach_set('uv',[0,0,1,0,1,1,0,1]);O['glass']=bpy.data.objects.new('glass',gm);S.collection.objects.link(O['glass'])
gmat=bpy.data.materials.new('glass');gmat.use_nodes=True;N=gmat.node_tree.nodes;L=gmat.node_tree.links;N.clear();t=N.new('ShaderNodeTexImage');t.image=img('glass.jpg');tr=N.new('ShaderNodeBsdfTransparent');em=N.new('ShaderNodeEmission');em.inputs[1].default_value=3.2;ad=N.new('ShaderNodeAddShader');ou=N.new('ShaderNodeOutputMaterial');L.new(t.outputs[0],tr.inputs[0]);L.new(t.outputs[0],em.inputs[0]);L.new(tr.outputs[0],ad.inputs[0]);L.new(em.outputs[0],ad.inputs[1]);L.new(ad.outputs[0],ou.inputs[0]);gm.materials.append(gmat)
# ---- lights.  Sun is parallel; the game uses a far spot with the same irradiance + the rendered cookie.
SD=Vector((3.6,-8.4,-4.4)).normalized();WC=Vector((WX,HY+.5,SILL+2.9));SUN=16.0;DIST=40
def light(n,ty,loc,**k):
    l=bpy.data.lights.new(n,ty);o=bpy.data.objects.new(n,l);o.location=loc;S.collection.objects.link(o)
    for a,b in k.items():setattr(l,a,b)
    return o
sun=light('sun','SUN',(0,0,20),energy=SUN,angle=.012,color=(1,.86,.66));sun.rotation_euler=SD.to_track_quat('-Z','Y').to_euler()
sky=light('sky','AREA',(WX,HY+.3,SILL+2.9),shape='RECTANGLE',size=4.2,size_y=5.2,energy=620,color=(1,.84,.62));sky.rotation_euler=(-math.pi/2,0,0)
fillL=light('fill','AREA',(1.5,-4.5,7.0),shape='RECTANGLE',size=9,size_y=5,energy=420,color=(1,.80,.62));fillL.rotation_euler=(math.radians(18),0,0)
LO=[light(f'lamp{i}','POINT',p,energy=120,shadow_soft_size=.13,color=(1,.55,.22)) for i,p in enumerate(LAMPS)]
O['emit'].visible_shadow=False
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.0,.0,.0,1)
S.render.engine='CYCLES';C=S.cycles;C.use_denoising=False;C.max_bounces=8;C.diffuse_bounces=6;C.sample_clamp_indirect=8;C.transparent_max_bounces=8;S.render.threads_mode='AUTO'
S.view_settings.view_transform='AgX';S.view_settings.exposure=0;S.render.image_settings.media_type='IMAGE'
print({k:(len(o.data.vertices),len(o.data.polygons)) for k,o in O.items()})
def cam(loc,tgt,lens=24,kind='PERSP'):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S.collection.objects.link(o);o.location=loc;c.type=kind;c.lens=lens;o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.camera=o;return o
def render(path,w_,h_,spp,fmt='PNG'):
    S.render.resolution_x=w_;S.render.resolution_y=h_;S.render.resolution_percentage=100;C.samples=spp;S.render.image_settings.file_format=fmt
    if fmt=='OPEN_EXR':S.render.image_settings.color_depth='16'
    S.render.filepath=path;bpy.ops.render.render(write_still=True)
job=MODE.split(':')[1] if ':' in MODE else MODE
if job=='preview':
    v=int(sys.argv[4]);loc,t=[((.2,-5.2,1.9),(-.2,3,1.7)),((4,5,2.4),(-3,-5,1.2)),((-5,-1,2.2),(6,2,1.8)),((3,-3,2.4),(-8,2,1.8))][v];cam(loc,t,20);render(f'{WK}/prev{v}.png',900,520,24)
elif job=='cookie':
    for k,o in O.items():
        o.hide_render=k not in('glass','shell','small');
        if k!='glass':o.data.materials.clear();b=bpy.data.materials.new('blk');b.use_nodes=True;b.node_tree.nodes.clear();ou=b.node_tree.nodes.new('ShaderNodeOutputMaterial');e=b.node_tree.nodes.new('ShaderNodeEmission');e.inputs[1].default_value=0;b.node_tree.links.new(e.outputs[0],ou.inputs[0]);o.data.materials.append(b);o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons))
    L.remove(tr.outputs[0].links[0]);em.inputs[1].default_value=1
    for l in[sun,sky,fillL]+LO:l.hide_render=True
    pos=WC-SD*DIST;c=cam(pos,WC,50);c.data.sensor_fit='AUTO';ang=2*math.atan(3.45/DIST);c.data.angle=ang;c.data.clip_start=5;c.data.clip_end=200;S.view_settings.view_transform='Standard'
    render(f'{WK}/cookie.png',1024,1024,32);json.dump({'pos':list(pos),'tgt':list(WC),'angle':ang},open(f'{WK}/sun.json','w'))
elif job=='env':
    c=cam((0.3,-.3,1.3),(.3,5,1.3));c.data.type='PANO';c.data.panorama_type='EQUIRECTANGULAR';c.rotation_euler=(math.pi/2,0,0);C.sample_clamp_indirect=4;render(f'{WK}/env.exr',384,192,160,'OPEN_EXR')
elif job in('floor','shell','furn','small','gears'):
    spp=int(sys.argv[4]);obs=[O[job]] if job!='gears' else [O['gearA'],O['gearB'],O['banner']]
    S.render.bake.use_clear=True;S.render.bake.margin=6;acc={}
    for ob in obs:
        me=ob.data;bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;vert=job in('small','gears')
        if vert:a=me.color_attributes.new('light','FLOAT_COLOR','CORNER');me.color_attributes.active_color=a
        else:
            l=me.uv_layers.new(name='lm');me.uv_layers.active=l
            if job=='floor':
                n=len(me.loops);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);P=np.zeros(len(me.vertices)*3);me.vertices.foreach_get('co',P);P=P.reshape(-1,3)[vi];l.data.foreach_set('uv',np.stack([(P[:,0]+12.4)/24.8,(P[:,1]+8.8)/17.6],1).astype(np.float32).ravel())
            else:
                bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0015,area_weight=0);bpy.ops.object.mode_set(mode='OBJECT')
            sz=(2048,1456) if job=='floor' else (2048,2048);im=bpy.data.images.new('lm',*sz,float_buffer=True)
            for m in me.materials:n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;x=m.node_tree.nodes.new('ShaderNodeUVMap');x.uv_map='lm';m.node_tree.links.new(x.outputs[0],n.inputs[0]);m.node_tree.nodes.active=n
            S.render.bake.target='IMAGE_TEXTURES'
        if vert:S.render.bake.target='VERTEX_COLORS'
        tot=0
        for ps,filt,k in(('sun',{'INDIRECT'},1.0),('rest',{'DIRECT','INDIRECT'},1.0)):
            sun.hide_render=ps!='sun';em.inputs[1].default_value=0 if ps=='sun' else 3.2
            for l_ in[sky,fillL]+LO:l_.hide_render=ps=='sun'
            C.samples=max(1,int(spp*k));bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt)
            if vert:b=np.zeros(len(me.loops)*4,np.float32);a.data.foreach_get('color',b);b=b.reshape(-1,4)[:,:3]
            else:b=np.zeros(sz[0]*sz[1]*4,np.float32);im.pixels.foreach_get(b);b=b.reshape(sz[1],sz[0],4).copy()
            tot=tot+b;print(ob.name,ps,'mean',b[...,:3].mean(),'p99',np.percentile(b[...,:3],99),flush=True)
        acc[ob.name+'_light']=tot*math.pi
        if not vert:q=np.zeros(len(me.loops)*2,np.float32);me.uv_layers['lm'].data.foreach_get('uv',q);acc[ob.name+'_uv1']=q.reshape(-1,2)
    np.savez(f'{WK}/bake_{job}.npz',**acc)
elif job=='export':
    from PIL import Image,ImageFilter
    from scipy import ndimage as ndi
    LM={'floor':6.0,'shell':10.0,'furn':6.0,'small':6.0};Z_={k:dict(np.load(f'{WK}/bake_{k}.npz')) for k in('floor','shell','furn','small','gears')}
    # the unwrap is deterministic: redo it here and check it against the baked coverage
    def lmuv(k):
        ob=O[k];me=ob.data;bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob;me.uv_layers.active=me.uv_layers.new(name='lm')
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0015,area_weight=0);bpy.ops.object.mode_set(mode='OBJECT')
        q=np.zeros(len(me.loops)*2,np.float32);me.uv_layers['lm'].data.foreach_get('uv',q);q=q.reshape(-1,2);al=Z_[k][k+'_light'][...,3];h,w_=al.shape
        ls=np.zeros(len(me.polygons),int);lt=ls.copy();me.polygons.foreach_get('loop_start',ls);me.polygons.foreach_get('loop_total',lt);cc=np.add.reduceat(q,ls)/lt[:,None]
        print(k,'uv covered',(al[np.clip((cc[:,1]*h).astype(int),0,h-1),np.clip((cc[:,0]*w_).astype(int),0,w_-1)]>.01).mean(),'filled',(al>.01).mean(),'range',q.min(),q.max());return q
    for k in('shell','furn'):Z_[k][k+'_uv1']=lmuv(k)
    parts=[];conv=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
    def emitpart(ob,mi,name,uv1=None,light=None,world=False,meta={}):
        me=ob.data;me.calc_loop_triangles();nt=len(me.loop_triangles);T=np.zeros(nt*3,int);me.loop_triangles.foreach_get('loops',T);T=T.reshape(-1,3);mt=np.zeros(nt,int);me.loop_triangles.foreach_get('material_index',mt)
        if mi is not None:T=T[mt==mi]
        n=len(me.loops);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);P=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',P);P=P.reshape(-1,3)[vi];Nn=np.zeros(n*3,np.float32);me.corner_normals.foreach_get('vector',Nn);Nn=Nn.reshape(-1,3);UV=np.zeros(n*2,np.float32);me.uv_layers['uv'].data.foreach_get('uv',UV);UV=UV.reshape(-1,2);c=np.zeros(n*4,np.float32);me.color_attributes['tint'].data.foreach_get('color',c);c=np.clip(c.reshape(-1,4),0,1)
        used=np.unique(T);key=[np.round(P*2e4),np.round(Nn*60),np.round(UV*4096),np.round(c[:,:3]*255)]
        if uv1 is not None:key.append(np.round(uv1*8192))
        if light is not None and name.startswith('small'):   # thin props lying on the floor bake to black: lend them the floor's light
            from scipy.spatial import cKDTree
            fl=Z_['floor']['floor_light'];H_,W_=fl.shape[:2];ix_=np.clip((P[:,0]+12.4)/24.8*W_,0,W_-1).astype(int);iy_=np.clip((P[:,1]+8.8)/17.6*H_,0,H_-1).astype(int);light=light.copy();hemi=(.30+.50*(Nn[:,2:3]*.5+.5))
            near=fl[iy_,ix_,:3]*hemi*np.exp(-np.maximum(0,P[:,2:3]-.05)*1.2);good=light[:,:3].sum(1)>.02;t_=cKDTree(P[good]);d_,j_=t_.query(P,k=6);nb_=light[good][j_][:,:,:3].mean(1)*.8
            light=np.maximum(light[:,:3],np.where(P[:,2:3]<.5,np.maximum(near,np.where(d_.mean(1)[:,None]<.4,nb_*.7,0)),np.where(good[:,None],0,nb_)))
        if light is not None:key.append(np.round(np.sqrt(np.clip(light/LM['small'],0,1))*64))
        K=np.concatenate(key,1)[used].astype(np.int32);_,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();src=used[ix];mp=np.zeros(n,int);mp[used]=inv
        at=dict(position=conv(P[src]),normal=conv(Nn[src]),uv=UV[src],color=np.round(np.sqrt(c[src])*255),index=mp[T].astype(np.uint32))
        if uv1 is not None:at['uv1']=uv1[src]
        if light is not None:l=np.sqrt(np.clip(light[src]/LM['small'],0,1))*255;at['light']=np.c_[l,np.full(len(l),255)].astype(np.uint8)
        parts.append((name,at,meta));print(name,len(src),'v',len(T),'t')
    import packbin
    def lmimg(k):
        a=Z_[k][k+'_light'];h,w_=a.shape[:2];al=a[...,3]>.01;rgb=a[...,:3]
        if k=='floor':rgb=ndi.gaussian_filter(rgb,(1.2,1.2,0))
        else:   # island-safe light blur: normalised by coverage
            m=al.astype(np.float32);nb=ndi.gaussian_filter(rgb*m[...,None],(.9,.9,0));d=ndi.gaussian_filter(m,.9)[...,None];rgb=np.where(d>.02,nb/np.maximum(d,.02),rgb)
        print(k,'p99.9',np.percentile(rgb,99.9));e=np.sqrt(np.clip(rgb/LM[k],0,1))[::-1];Image.fromarray(np.uint8(e*255+.5)).save(f'{A}/lm_{k}.webp',quality=93,method=6)
    for k in('floor','shell','furn'):lmimg(k)
    emitpart(O['floor'],None,'floor',Z_['floor']['floor_uv1'],meta={'mat':'wood','lm':'floor'})
    for i,(n_,mt) in enumerate((('walls','plaster'),('stone','plaster'),('timber','wood'))):emitpart(O['shell'],i,n_,Z_['shell']['shell_uv1'],meta={'mat':mt,'lm':'shell'})
    emitpart(O['furn'],None,'furn',Z_['furn']['furn_uv1'],meta={'mat':'wood','lm':'furn'})
    for i,m_ in enumerate(('cloth','wood','metal','gloss')):emitpart(O['small'],i,'small_'+m_,light=Z_['small']['small_light'],meta={'mat':m_})
    for k in('gearA','gearB'):emitpart(O[k],None,k,light=Z_['gears'][k+'_light'],meta={'mat':'wood','pos':[(GA if k=='gearA' else GB)[0],(GA if k=='gearA' else GB)[2],-(GA if k=='gearA' else GB)[1]]})
    emitpart(O['banner'],None,'banner',light=Z_['gears']['banner_light'],meta={'mat':'banner'})
    emitpart(O['emit'],None,'emit',meta={'mat':'emit'});emitpart(O['under'],None,'under',meta={'mat':'under'})
    g=np.array([v.co[:] for v in gm.vertices]);parts.append(('glass',dict(position=conv(g),normal=np.tile([[0,0,1.]],(4,1)),uv=np.array([[0,0],[1,0],[1,1],[0,1.]]),index=np.array([0,1,2,0,2,3],np.uint32)),{'mat':'glass'}))
    sj=json.load(open(f'{WK}/sun.json'));cv=lambda p:[p[0],p[2],-p[1]]
    write_bin(f'{A}/room.bin',parts,{'lmax':LM,'sun':{'pos':cv(sj['pos']),'target':cv(sj['tgt']),'angle':sj['angle'],'intensity':SUN,'color':[1,.86,.66]},'lamps':[cv(p) for p in LAMPS],'window':{'x':WX,'hw':WW,'sill':SILL,'spring':SPR,'z':-(HY+.5)}})
    Image.open(f'{WK}/cookie.png').convert('RGB').save(f'{A}/cookie.jpg',quality=92)
    e=bpy.data.images.load(f'{WK}/env.exr');w_,h=e.size;p=np.zeros(w_*h*4,np.float32);e.pixels.foreach_get(p);p=np.clip(p,0,60);p.astype(np.float16).tofile(f'{A}/env.bin');print('env',w_,h,p.mean())
print('done',job)
