"""Prop kit for the open world.  Parts are built once around their own origin (z up, front = -y) and placed many times.
Every face carries a surface id: which texture it uses and how it shines.  +32 marks faces that take the instance's tint."""
import math,numpy as np
from geo import Geo,rot,mv,sc,srgb,gear
WOOD,STONE,CLOTH,GLOSS,METAL,EMIT,LEAF,TILE,SOIL,GLASS,SNOW=range(11);T_=32
R=np.random.default_rng(23);u=R.uniform;pi=math.pi;sin,cos=math.sin,math.cos
W=lambda k:np.array([k,k,k]);ONE=W(1.)
OAK,DARK,PALE,RED,TEAL,GREEN,PURP,CRIM,GOLD,BLUE,CREAM,INK,PINK,ORNG=[srgb(h) for h in('#c08a5a','#7d5334','#dcb27c','#a8643c','#2f7f86','#5fae3c','#7a3fa0','#c2262b','#e0a83a','#3f78b8','#efe0c0','#23242b','#d9738a','#dd7a2e')]
MINT=srgb('#8ccfb4');SKY=srgb('#8fc4e6');NAVY=srgb('#24365e');LEAFG=srgb('#4d8a3a');MOSS=srgb('#3f6a34');CLAY=srgb('#b5633c');BONE=srgb('#e9e2d0')
class S(Geo):
    """Geo that also remembers what it is made of"""
    def __init__(s,surf=WOOD):super().__init__();s.k=surf
    def of(s,k):s.k=k;return s
    def add(s,v,faces,uvs,col,smooth=False,M=None):super().add(v,faces,uvs,np.r_[np.asarray(col,float)[:3],s.k],smooth,M)
PARTS={}
def part(col=None,**meta):
    """col: colliders in the part's own frame: ('b',x,z,hx,hz,h0,h1[,yaw]) or ('c',x,z,r,h0,h1) with game axes (x right, z forward)"""
    def d(f):
        g=S();f(g);PARTS[f.__name__]=(g,col or [],meta);return f
    return d
def ring(n,r=1,z=0,a0=0):t=np.linspace(0,2*pi,n,endpoint=False)+a0;return np.stack([r*np.cos(t),r*np.sin(t),0*t+z],1)
def curve(pts,n=24):
    P=np.array(pts,float);m=len(P);out=[]
    for t in np.linspace(0,m-1,n):
        i=min(int(t),m-2);f=t-i;p0,p1,p2,p3=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,m-1)];out.append(.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f**3))
    return np.array(out)
def blob(g,c,r,col,seed=0,amp=.12,nu=14,nv=9,sq=(1,1,1),flat=None):
    """lumpy closed ball, for foliage, rocks and cushions"""
    q=np.random.default_rng(seed);K=[(q.normal(size=3)*1.7,q.uniform(0,6.28),q.uniform(.5,1)) for _ in range(5)]
    def f(a,b):
        t=a*2*pi;p=(b-.5)*pi;d=np.array([cos(t)*cos(p),sin(t)*cos(p),sin(p)]);n=sum(w*sin(float(d@k)*1.6+o) for k,o,w in K)/3;v=d*r*(1+amp*n)*np.array(sq)
        if flat is not None and v[2]<flat*r:v[2]=flat*r
        return v+np.array(c),(t*r,p*r)
    V=[];uv=[]   # the seam shares its corners, so light runs straight across it
    for i in range(nu+1):
        for j in range(nv+1):p,u=f(i/nu,j/nv);V.append(p);uv.append(np.array(u)*.5)
    w=nv+1;F=[];U=[]
    for i in range(nu):
        for j in range(nv):q=[i*w+j,(i+1)*w+j,(i+1)*w+j+1,i*w+j+1];F.append([k%(nu*w) for k in q]);U.append([uv[k] for k in q])
    g.add(V[:nu*w],F,U,col,True)
def quad2(g,P,col,uv=((0,0),(1,0),(1,1),(0,1))):g.add(P,[[0,1,2,3],[3,2,1,0]],[uv,uv[::-1]],col,False)
# ================================================================ toy shop
LET=['A','B','C','D','E','H','L','O','T','X']
def letter(g,ch,s,col,M):
    b=lambda x,y,w,h:g.box((x*s,-.0,y*s),(w*s,.03,h*s),col,M,bev=.004)
    t=.16
    if ch=='A':b(-.22,0,t,.7);b(.22,0,t,.7);b(0,.27,.3,t);b(0,-.03,.3,t)
    if ch=='B':b(-.2,0,t,.7);b(.04,.27,.34,t);b(.04,0,.34,t);b(.04,-.27,.34,t);b(.24,.14,t*.9,.2);b(.24,-.14,t*.9,.2)
    if ch=='C':b(-.22,0,t,.7);b(.04,.27,.42,t);b(.04,-.27,.42,t)
    if ch=='E':b(-.2,0,t,.7);b(.04,.27,.4,t);b(.0,0,.32,t);b(.04,-.27,.4,t)
    if ch=='H':b(-.22,0,t,.7);b(.22,0,t,.7);b(0,0,.3,t)
    if ch=='heart':
        a=np.linspace(0,2*pi,28,endpoint=False);P=np.stack([16*np.sin(a)**3,13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a)],1)*.022*s;g.prism(P[::-1],.03,col,M@rot('x',pi/2)@mv(0,0,-.015),bev=.004)
    if ch=='star':
        P=[((.38 if k%2==0 else .17)*s*sin(k*pi/5),(.38 if k%2==0 else .17)*s*cos(k*pi/5)) for k in range(10)];g.prism(P[::-1],.03,col,M@rot('x',pi/2)@mv(0,0,-.015),bev=.004)
def abc(g,s,cs,face):
    g.of(WOOD).box((0,0,s/2),(s,s,s),PALE,bev=s*.06)
    for q in range(4):
        m=rot('z',q*pi/2)@mv(0,-s/2,s/2);g.of(WOOD+T_ if q%2==0 else WOOD)
        for(x,y,w,h) in((0,.41,.94,.10),(0,-.41,.94,.10),(-.41,0,.10,.94),(.41,0,.10,.94)):g.box((x*s,-.01*s,y*s),(w*s,.05*s,h*s),ONE if q%2==0 else cs[0],m,bev=.012*s)
        g.of(GLOSS);letter(g,face[q],s,cs[1+q%2],m)
    g.of(WOOD+T_)
    for(x,y,w,h) in((0,.41,.94,.10),(0,-.41,.94,.10),(-.41,0,.10,.94),(.41,0,.10,.94)):g.box((x*s,y*s,s),(w*s,h*s,.05*s),ONE,bev=.012*s)
    g.of(GLOSS);letter(g,face[2],s,cs[1],mv(0,0,s)@rot('x',-pi/2))
part([('b',0,0,.55,.55,0,1.12)])(lambda g:None) if 0 else None
@part([('b',0,0,.56,.56,0,1.12)])
def block(g):abc(g,1.1,[BLUE,CRIM,NAVY],['A','heart','B','star'])
@part([('b',0,0,.56,.56,0,1.12)])
def block2(g):abc(g,1.1,[GREEN,GOLD*.8,TEAL],['H','star','E','C'])
@part([('b',0,0,1.12,1.12,0,2.24)])
def bigblock(g):abc(g,2.2,[CRIM,BLUE,CRIM],['star','B','heart','A'])
def cover(g,w,d,t,z=0):
    g.of(CLOTH).box((.02,0,z+t/2),(w-.06,d-.06,t-.05),CREAM,bev=.01)
    g.of(CLOTH+T_)
    for q in(z+.03,z+t-.03):g.box((0,0,q),(w,d,.06),ONE,bev=.015)
    g.box((-w/2+.02,0,z+t/2),(.07,d,t),ONE,bev=.02);g.of(METAL)
    for y in(-d*.38,d*.38):g.box((-w/2-.012,y,z+t/2),(.02,.06,t*.86),GOLD,bev=.004)
@part([('b',0,0,.98,1.3,0,.42)])
def book(g):cover(g,1.95,2.6,.42)
@part([('b',0,0,.98,1.3,0,.28)])
def thinbook(g):cover(g,1.95,2.6,.28)
@part([('b',0,0,.24,1.3,0,1.95)])
def bookup(g):
    with g.push(mv(0,0,.98)@rot('y',-pi/2)):cover(g,1.95,2.6,.46,-.23)
@part([('b',0,0,.62,.62,0,1.2)])
def gift(g):
    g.of(CLOTH+T_).box((0,0,.52),(1.16,1.16,1.04),ONE,bev=.03);g.box((0,0,1.08),(1.26,1.26,.20),ONE*.92,bev=.03);g.of(GLOSS)
    for a in(0,pi/2):
        m=rot('z',a);g.box((0,0,.6),(.18,1.275,1.18),GOLD,m,bev=.01)
        for sg in(-1,1):g.tube(curve([(0,0,1.19),(sg*.18,.02,1.42),(sg*.42,.0,1.46),(sg*.40,0,1.24),(0,0,1.19)],14),.045,GOLD,6,M=m@rot('z',.4))
@part([('b',0,0,1.25,.95,0,.78)])
def giftflat(g):
    g.of(CLOTH+T_).box((0,0,.36),(2.4,1.8,.72),ONE,bev=.03);g.box((0,0,.70),(2.5,1.9,.16),ONE*.9,bev=.03);g.of(GLOSS);g.box((0,0,.4),(2.52,.2,.78),CREAM,bev=.01);g.box((.4,0,.4),(.2,1.92,.785),CREAM,bev=.01)
@part([('c',0,0,.62,0,1.25)])
def ball(g):
    n=6
    for k in range(n):
        g.of(GLOSS+(T_ if k%2==0 else 0));a0=k*2*pi/n
        g.grid(lambda a,b,a0=a0:((lambda t,p:((.62*cos(t)*cos(p),.62*sin(t)*cos(p),.62+.62*sin(p)),(t,p)))(a0+a*2*pi/n,(b-.5)*pi)),5,14,ONE if k%2==0 else CREAM)
    g.of(GLOSS).cyl(.12,.03,CRIM,mv(0,0,1.225),14)
@part([('c',0,0,.75,0,1.7)])
def rings(g):
    g.of(WOOD).cyl(.78,.16,PALE,seg=28,bev=.04);z=.16
    for k,c in enumerate((CRIM,ORNG,GOLD,GREEN,BLUE)):
        r=.68-.09*k;h=.26;a=np.linspace(-pi/2,pi/2,8);g.of(GLOSS).lathe([(0,z)]+[(r-.12+.12*cos(t),z+h/2+h/2*sin(t)) for t in a]+[(0,z+h)],c,None,28);z+=h
    g.of(GLOSS).lathe([(.02,z-.02),(.16,z+.04),(.2,z+.14),(.13,z+.27),(0,z+.3)],CRIM,None,18)
@part([('c',0,0,.62,0,.95)])
def top(g):
    with g.push(mv(.0,0,0)@rot('x',.33)@mv(0,0,.02)):
        g.of(GLOSS+T_).lathe([(0,0),(.05,.05),(.62,.52),(.66,.62)],ONE,None,30);g.of(GLOSS).lathe([(.66,.62),(.62,.70),(.3,.80)],GOLD,None,30);g.of(GLOSS+T_).lathe([(.3,.80),(.10,.9),(.05,1.25)],ONE,None,24);g.of(GLOSS).lathe([(.05,1.2),(.09,1.26),(0,1.34)],CRIM,None,14)
@part([('b',0,0,.78,1.45,0,1.25)])
def car(g):
    g.of(GLOSS+T_).box((0,0,.52),(1.3,2.8,.5),ONE,bev=.16);g.box((0,.12,.95),(1.06,1.3,.56),ONE,bev=.2)
    g.of(GLOSS).box((0,.12,.98),(1.10,.95,.30),SKY*.4,bev=.05);g.box((0,.12,.98),(.86,1.34,.30),SKY*.4,bev=.05);g.box((0,-1.42,.42),(1.2,.1,.16),W(.5),bev=.04)
    for x in(-.66,.66):
        for y in(-.85,.85):g.of(GLOSS).cyl(.34,.24,INK*1.2,mv(x-.12,y,.34)@rot('y',pi/2),20,bev=.05);g.of(METAL).cyl(.17,.26,W(.5),mv(x-.13,y,.34)@rot('y',pi/2),14,bev=.03)
    g.of(EMIT)
    for x in(-.42,.42):g.lathe([(0,.0),(.11,.0),(.09,.05),(0,.06)],np.array([1.,.8,.45])*.35,mv(x,-1.40,.62)@rot('x',pi/2),10)
@part([('c',0,0,.85,0,1.1)])
def drum(g):
    g.of(GLOSS+T_).lathe([(.80,.06),(.80,1.0)],ONE,None,30);g.of(WOOD)
    for z in(0,.96):g.lathe([(.80,z),(.88,z),(.88,z+.13),(.78,z+.13)],GOLD,None,30)
    g.of(CLOTH).lathe([(.80,1.05),(0,1.06)],CREAM,None,30);g.of(CLOTH)
    for k in range(12):
        a=k*pi/6;b=a+pi/12;g.tube([(.83*cos(a),.83*sin(a),.1),(.84*cos(b),.84*sin(b),1.0),(.83*cos(a+pi/6),.83*sin(a+pi/6),.1)],.02,CREAM,4)
@part([('c',0,0,.42,0,.9)])
def spool(g):
    for z in(0,.8):g.of(WOOD).cyl(.44,.12,PALE,mv(0,0,z),24,bev=.03)
    p=[(.2,.12)]
    for i in range(9):z=.13+.66*i/9;p+=[(.33,z+.01),(.37,z+.036),(.33,z+.066)]
    g.of(CLOTH+T_).lathe(p+[(.2,.8)],ONE,None,24)
@part([('c',0,0,1.0,0,2.1)])
def bigspool(g):
    for z in(0,1.86):g.of(WOOD).cyl(1.05,.24,PALE,mv(0,0,z),34,bev=.06)
    p=[(.5,.24)]
    for i in range(16):z=.25+1.58*i/16;p+=[(.80,z+.01),(.86,z+.05),(.80,z+.09)]
    g.of(CLOTH+T_).lathe(p+[(.5,1.86)],ONE,None,34)
@part([('c',0,0,.92,0,1.75)])
def yarn(g):
    r=.92;q=np.random.default_rng(4);g.of(CLOTH+T_);g.lathe([(r*.9*sin(a),r-r*.9*cos(a)) for a in np.linspace(0,pi,12)],W(.42),None,20);B=[q.normal(size=3) for _ in range(6)]
    for k in range(38):
        n=B[k%6]+q.normal(size=3)*.16;n/=np.linalg.norm(n);a=np.cross(n,[.3,.9,.2]);a/=np.linalg.norm(a);b=np.cross(n,a);o=((k//6)-3)*.10*r+q.uniform(-.02,.02)*r;t=np.linspace(0,2*pi,24,endpoint=False);rr=math.sqrt(max(.05,(r*(.93+.05*(k%3)/2))**2-o*o))
        g.tube(np.array([0,0,r])+n*o+(a*np.cos(t)[:,None]+b*np.sin(t)[:,None])*rr,r*.062,W(q.uniform(.8,1.1)),4,closed=True)
@part([('b',0,0,.68,.68,0,1.32)])
def crate(g):
    s=1.3;g.of(WOOD).box((0,0,s/2),(s*.94,s*.94,s*.94),DARK*.6,bev=.01)
    for a in range(4):
        m=rot('z',a*pi/2)
        for i in range(4):g.box((0,-s/2,s*(.125+.25*i)),(s,.05,s*.235),OAK*u(.85,1.1),m,bev=.012)
        for x in(-.44,.44):g.box((x*s,-s/2-.035,s/2),(s*.12,.05,s),OAK*.8,m,bev=.012)
        g.box((0,-s/2-.03,s/2),(s*1.05,.04,s*.11),OAK*.8,m@mv(0,0,s/2)@rot('y',.72)@mv(0,0,-s/2),bev=.01)
    for i in range(4):g.box((0,s*(-.375+.25*i),s),(s*1.02,s*.235,.05),OAK*u(.85,1.1),bev=.012)
@part([('b',0,0,.14,3.0,0,.10)])
def ruler(g):
    g.of(WOOD).box((0,0,.05),(.9,6.,.10),GOLD*1.1,bev=.015);g.of(GLOSS)
    for k in range(60):g.box((.45-(.11 if k%10==0 else .07 if k%5==0 else .04),-2.95+k*.1,.101),((.22 if k%10==0 else .14 if k%5==0 else .08),.014,.004),INK,bev=.001)
@part([('c',0,0,.13,0,3.2)])
def pencil(g):
    a=lambda r,z:ring(6,r,z);g.of(GLOSS+T_).lathe([(.14,.36),(.14,2.7)],ONE,None,6,smooth=False);g.of(WOOD).lathe([(.14,2.7),(.05,3.05)],PALE,None,12);g.of(GLOSS+T_).lathe([(.05,3.05),(0,3.2)],ONE*.6,None,12);g.of(METAL).lathe([(.142,.18),(.15,.2),(.145,.27),(.15,.34),(.142,.36)],GOLD,None,16);g.of(CLOTH).lathe([(0,0),(.12,.0),(.14,.04),(.14,.18)],PINK,None,16)
@part([('b',0,0,.42,.10,0,1.65)])
def domino(g):
    g.of(GLOSS+T_).box((0,0,.82),(.84,.20,1.64),ONE,bev=.05);g.of(GLOSS)
    for q in(0,pi):
        m=rot('z',q);g.box((0,-.1,.82),(.66,.012,.03),W(.02),m,bev=.002)
        for(x,z) in((-.2,.25),(.2,.55),(-.2,.55),(.2,.25),(0,1.22),(-.2,1.42),(.2,1.02)):g.cyl(.065,.012,W(.02),m@mv(x,-.098,z)@rot('x',pi/2),12,bev=.003)
@part([],glow=(0,.5,0,1.0,.55,.22,7.))
def lantern(g):   # paper lantern, origin at its centre, hangs from a cord
    g.of(EMIT+T_).lathe([(.18,-.52),(.44,-.36),(.56,-.12),(.58,.0),(.56,.12),(.44,.36),(.18,.52)],np.array([1.,.62,.30])*.36,None,20);g.of(WOOD)
    for z in(-.55,.55):g.cyl(.2,.07,DARK*.5,mv(0,0,z-.035),16,bev=.01)
    g.of(CLOTH).tube([(0,0,.55),(0,0,5.)],.02,W(.05),4);g.tube([(0,0,-.55),(0,0,-.95)],.03,CRIM,5)
    for z in np.linspace(-.42,.42,7):r=.585*math.sqrt(max(0,1-(z/.62)**2))+.012;g.of(WOOD).tube(ring(20,r,z),.010,DARK*.4,3,closed=True)
@part([])
def kite(g):
    g.of(CLOTH+T_);quad2(g,[(0,0,1.6),(.9,0,.4),(0,0,-1.2),(-.9,0,.4)],ONE);g.of(WOOD).tube([(0,.03,1.65),(0,.03,-1.25)],.025,PALE,4);g.tube([(-.92,.03,.4),(.92,.03,.4)],.025,PALE,4);P=curve([(0,0,-1.2),(.3,.1,-1.9),(-.2,.0,-2.7),(.25,.1,-3.5)],20);g.of(CLOTH).tube(P,.02,CREAM,4)
    for k in(5,10,15):p=P[k];g.of(CLOTH+T_).prism([(0,0),(.22,.12),(.22,-.12)],.03,ONE,mv(*p)@rot('x',pi/2));g.prism([(0,0),(-.22,-.12),(-.22,.12)],.03,ONE,mv(*p)@rot('x',pi/2))
@part([])
def plane(g):   # tin biplane
    g.of(GLOSS+T_).lathe([(0,-1.2),(.12,-1.1),(.34,-.6),(.38,.2),(.26,.9),(.05,1.3)],ONE,rot('x',pi/2)@rot('z',0),18);g.of(GLOSS)
    for z in(-.18,.62):g.box((0,-.35,z),(3.4,.75,.07),CREAM,bev=.03)
    g.of(METAL)
    for x in(-1.2,-.5,.5,1.2):g.tube([(x,-.45,-.18),(x,-.35,.62)],.02,W(.4),4)
    g.of(GLOSS+T_).box((0,1.15,.1),(1.2,.4,.05),ONE,bev=.02);g.box((0,1.2,.35),(.05,.4,.55),ONE,bev=.02);g.of(WOOD).box((0,-1.26,0),(1.5,.03,.16),DARK,rot('y',.5),bev=.01)
# ================================================================ laundry
@part([('b',0,0,.95,.62,0,.62)])
def soap(g):g.of(GLOSS+T_).box((0,0,.31),(1.9,1.24,.62),ONE,bev=.2);g.box((0,0,.615),(1.2,.6,.03),ONE*.8,bev=.02)
@part([('b',0,0,1.12,.9,0,1.35)])
def towels(g):
    for k,(h,c) in enumerate(((.34,1.),(.30,.86),(.36,1.05),(.30,.92))):
        z=[0,.34,.64,1.0][k];g.of(CLOTH+(T_ if k%2==0 else 0));q=[-.04,.05,-.02,.03][k];cc=ONE*c if k%2==0 else CREAM
        with g.push(mv(q,0,z)@rot('z',q)):
            g.box((0,0,h*.27),(2.2,1.76,h*.46),cc,bev=.10);g.box((0,0,h*.73),(2.2,1.76,h*.46),cc,bev=.10);g.lathe([(.0,-.86),(h*.46,-.86),(h*.46,.86),(0,.86)],cc,mv(-1.02,0,h*.5)@rot('x',pi/2),12)
@part([('c',0,0,1.35,0,1.2)],hide=1.1)
def basket(g):   # wicker, filled with linen
    g.of(WOOD);n=26
    for k in range(9):
        z=.08+.13*k;r=1.08+.032*k;P=ring(52,r,z);P[:,:2]*=(1+.022*np.cos(np.arange(52)*pi+k*pi))[:,None];g.tube(P,.062,PALE*u(.62,.85),5,closed=True)
    for k in range(n):a=k*2*pi/n;g.tube([(1.08*cos(a),1.08*sin(a),0),(1.36*cos(a),1.36*sin(a),1.22)],.04,PALE*.55,4)
    g.tube(ring(40,1.38,1.24),.09,PALE*.8,6,closed=True);g.of(CLOTH);blob(g,(0,0,.92),1.12,CREAM,3,.22,18,8,(1,1,.42));blob(g,(.35,.2,1.15),.6,SKY,5,.25,12,7,(1,1,.4));blob(g,(-.4,-.2,1.1),.6,PINK*.9,7,.25,12,7,(1,1,.45))
@part([('b',0,0,.15,.42,0,1.95)])
def peg(g):
    for s in(-1,1):g.of(WOOD).prism([(0,0),(.13,.0),(.17,.5),(.10,1.2),(.14,1.9),(.02,1.95),(.03,1.1),(0,.6)],.34,PALE,mv(0,.17,0)@sc(s,1,1)@rot('x',pi/2),bev=.015)
    g.of(METAL).tube(ring(16,.21,1.15),.03,W(.5),5,closed=True)
@part([('c',0,0,.55,0,1.1)])
def duck(g):
    g.of(GLOSS+T_);g.lathe([(0,0),(.45,.02),(.62,.2),(.60,.38),(.38,.56),(0,.62)],ONE,sc(1,1.25,1),24);g.lathe([(.36*sin(a),-.36*cos(a)) for a in np.linspace(0,pi,10)],ONE,mv(0,-.38,.86),20)
    for s in(-1,1):blob(g,(s*.55,.1,.36),.3,ONE*.95,2,.05,10,6,(.35,1.2,.7))
    g.prism([(-.2,0),(.2,0),(0,.35)],.1,ONE,mv(0,.62,.42)@rot('x',.7),bev=.03);g.of(GLOSS);blob(g,(0,-.76,.78),.17,ORNG,1,.0,10,6,(1.1,1.2,.45))
    for s in(-1,1):blob(g,(s*.2,-.62,.98),.055,W(.02),1,0,8,5)
@part([('c',0,0,.75,0,3.0)])
def bottle(g):
    g.of(GLOSS+T_).lathe([(0,0),(.66,0),(.74,.1),(.74,1.9),(.60,2.25),(.30,2.4),(.28,2.6)],ONE,None,28);g.of(GLOSS).lathe([(.32,2.5),(.36,2.52),(.36,2.95),(.3,3.0),(0,3.0)],CREAM,None,20);g.box((0,-.60,1.05),(.95,.32,1.1),CREAM,bev=.05);g.of(GLOSS);letter(g,'star',.8,CRIM,mv(0,-.765,1.1))
@part([('c',0,0,1.0,0,1.7)])
def bucket(g):
    g.of(METAL).lathe([(0,0),(.78,0),(.80,.05),(1.0,1.66),(1.06,1.7),(1.0,1.74),(.94,1.66),(.76,.2),(0,.16)],W(.45),None,30);g.tube(ring(30,.90,.75),.03,W(.4),5,closed=True);g.tube(curve([(1.0,0,1.6),(.8,0,2.2),(0,0,2.5),(-.8,0,2.2),(-1.,0,1.6)],20),.035,W(.35),5);g.of(WOOD).cyl(.08,.6,PALE,mv(-.3,0,2.5)@rot('y',pi/2),10)
@part([('c',0,0,.42,0,.62)])
def sockball(g):
    g.of(CLOTH+T_);blob(g,(0,0,.34),.42,ONE,6,.12,14,9,(1.1,.9,.8));g.of(CLOTH);g.tube(ring(18,.40,.36),.05,CREAM,5,closed=True,M=rot('x',.3))
@part([('b',0,0,1.3,.28,0,3.4)])
def washboard(g):
    for x in(-1.15,1.15):g.of(WOOD).box((x,0,1.7),(.26,.30,3.4),PALE,bev=.04)
    g.box((0,0,3.1),(2.2,.26,.5),PALE,bev=.04);g.box((0,0,.5),(2.2,.26,.24),PALE,bev=.04);g.of(METAL)
    for k in range(20):g.tube([(-1.04,0,.7+k*.11),(1.04,0,.7+k*.11)],.052,W(.5),6)
# ================================================================ garden.  tufts are drawn by the game; these are the bigger plants
def blade(g,p,h,w,ang,bend,col,n=4):
    V=[];d=np.array([cos(ang),sin(ang),0]);s=np.array([-sin(ang),cos(ang),0]);p=np.array(p)
    for i in range(n+1):
        t=i/n;c=p+np.array([0,0,h*t*(1-.18*bend*t)])+d*bend*h*t*t*.55;ww=w*(1-t)**.6*(.75+t*.8 if t<.5 else 1.15)
        V+=[c-s*ww/2,c+s*ww/2] if i<n else [c]
    F=[];U=[]
    for i in range(n-1):F.append([2*i,2*i+1,2*i+3,2*i+2]);U.append([(0,i/n),(1,i/n),(1,(i+1)/n),(0,(i+1)/n)])
    F.append([2*n-2,2*n-1,2*n]);U.append([(0,1),(1,1),(.5,1)]);g.add(V,F+[f[::-1] for f in F],U+[u_[::-1] for u_ in U],col,True)
def broad(g,p,ang,L,wd,rise,col,n=6,fold=.25,droop=1.):
    """a broad leaf with a midrib fold"""
    V=[];d=np.array([cos(ang),sin(ang),0]);s=np.array([-sin(ang),cos(ang),0]);p=np.array(p);U=[]
    for i in range(n+1):
        t=i/n;c=p+d*L*(t-.12*t*t)+np.array([0,0,rise*L*(math.sin(t*pi*.62)-droop*.55*t*t)]);w=wd*math.sin(min(1,t*1.02+.03)**.75*pi)**.8 if i<n else 0
        V+=[c-s*w/2+np.array([0,0,fold*w*.5]),c,c+s*w/2+np.array([0,0,fold*w*.5])]
    F=[];W_=[]
    for i in range(n):
        for k in(0,1):F.append([3*i+k,3*i+k+1,3*i+k+4,3*i+k+3]);W_.append([(k/2,i/n),((k+1)/2,i/n),((k+1)/2,(i+1)/n),(k/2,(i+1)/n)])
    g.add(V,F+[f[::-1] for f in F],W_+[w[::-1] for w in W_],col,True)
@part([('c',0,0,.12,0,2.0)],hide=.7)
def hosta(g):
    g.of(LEAF)
    for k in range(13):a=k*2.4;broad(g,(0,0,.02),a,u(.9,1.35),u(.42,.60),u(.75,1.3),LEAFG*u(.7,1.15)*np.array([.9,1,.75]))
@part([],hide=.7)
def fern(g):
    g.of(LEAF)
    for k in range(9):
        a=k*2.4+.3;L=u(1.2,1.7);d=np.array([cos(a),sin(a),0]);s=np.array([-sin(a),cos(a),0]);P=[d*L*t*.85+np.array([0,0,L*(1.15*t-1.0*t*t)]) for t in np.linspace(0,1,12)];g.tube(P,.012,MOSS,3)
        for i in range(1,12):
            t=i/11;w=.36*math.sin(pi*(t*.9+.1))**.7
            for sg in(-1,1):p=P[i];q=p+s*sg*w+d*.10+np.array([0,0,-.06]);m=(p+q)/2+d*.055;m2=(p+q)/2-d*.055;g.add([p,m2,q,m],[[0,1,2,3],[3,2,1,0]],[[(0,0),(1,0),(1,1),(0,1)]]*2,LEAFG*np.array([.8,1,.7])*u(.75,1.05),True)
def stem(g,pts,r=.05,col=LEAFG*.8):g.of(LEAF).tube(curve(pts,12),r,col,6)
@part([('c',0,0,.10,0,3)])
def daisy(g):
    stem(g,[(0,0,0),(.10,0,.9),(.02,.03,1.9),(.06,-.05,2.55)]);broad(g,(.05,0,.5),.4,.9,.3,.8,LEAFG*.8);broad(g,(.05,0,.9),3.4,.75,.26,.8,LEAFG*.9)
    with g.push(mv(.06,-.05,2.55)@rot('x',.42)):
        g.of(LEAF+T_)
        for k in range(16):
            a=k*2*pi/16;m=rot('z',a)@rot('y',-.12-.10*(k%2));g.push(m);broad(g,(.14,0,0),0,.72,.24,.10,ONE*(1 if k%2 else .9),4,.12);g.pop()
        g.of(CLOTH).lathe([(0,.16),(.12,.14),(.22,.06),(.24,-.02),(0,-.05)],GOLD,None,16)
@part([('c',0,0,.10,0,3)])
def tulip(g):
    stem(g,[(0,0,0),(-.05,0,.9),(0,.04,1.7),(.02,0,2.2)],.06)
    for k in range(3):broad(g,(0,0,.02),k*2.2+.5,1.5,.36,1.15,LEAFG*u(.7,.95),7,.5,.6)
    g.of(LEAF+T_)
    for k in range(6):
        a=k*pi/3;r=.30 if k%2 else .27;g.grid(lambda s,t,a=a,r=r:(((r*(math.sin(min(1,.18+t*.95)*pi*.62)))*cos(a+(s-.5)*1.25*math.sin(min(1,t*1.0+.12)*pi)**.5),(r*(math.sin(min(1,.18+t*.95)*pi*.62)))*sin(a+(s-.5)*1.25*math.sin(min(1,t*1.0+.12)*pi)**.5),2.12+t*.72),(s,t)),4,6,ONE*(1 if k%2 else .86));
@part([('c',0,0,.10,0,2)])
def bell(g):   # bluebells
    P=curve([(0,0,0),(.05,0,1.0),(.0,0,1.8),(-.35,0,2.2),(-.75,0,2.05)],20);g.of(LEAF).tube(P,.04,LEAFG*.7,5)
    for k in range(4):blade(g,(0,0,0),u(1.0,1.5),.14,k*1.7,.8,LEAFG*.8)
    for i,k in enumerate((11,13,15,17,19)):
        p=P[k];g.of(LEAF+T_);a=np.linspace(0,1,6);sg=.12 if i%2 else -.12;g.lathe([(.03,0),(.10,-.05),(.125,-.16),(.12,-.26),(.19,-.36)],ONE,mv(p[0],p[1]+sg,p[2]-.05),8)
@part([('c',0,0,.10,0,2)])
def lavender(g):
    for k in range(9):
        a=k*2.4;r=.04+.03*k;P=curve([(r*cos(a)*.3,r*sin(a)*.3,0),(r*cos(a),r*sin(a),.8),(r*cos(a)*2.6,r*sin(a)*2.6,1.35+.12*(k%4))],7);g.of(LEAF).tube(P,.018,LEAFG*.8,3);e=P[-1];g.of(LEAF+T_)
        for i in range(5):g.lathe([(0,0),(.055,.03),(.04,.07),(0,.09)],ONE*(.8+.08*i),mv(e[0],e[1],e[2]+i*.085),5)
@part([('c',0,0,.42,0,1.55),('c',0,0,1.05,1.2,2.0)],glow=(0,1.0,0,1.,.35,.2,2.))
def toadstool(g):
    g.of(STONE).lathe([(0,0),(.40,0),(.44,.1),(.30,.6),(.26,1.2),(.30,1.5)],BONE,None,20);g.lathe([(.27,.92),(.50,.80),(.46,.88),(.27,1.0)],BONE*.9,None,20)
    g.of(GLOSS+T_).lathe([(1.06,1.34),(1.12,1.42),(1.0,1.72),(.62,2.0),(0,2.1)],ONE,None,28);g.of(CLOTH).lathe([(.28,1.46),(1.06,1.34)],BONE*.7,None,28);q=np.random.default_rng(3);g.of(CLOTH)
    for k in range(13):
        a=k*2.4;t=.15+.075*k;r=1.06*math.sin(t*pi/2);z=1.42+.68*cos(t*pi/2)
        if r<1.0:blob(g,(r*cos(a),r*sin(a),z),.05+.07*q.uniform(),CREAM,k,0,8,5,(1,1,.5))
@part([('c',0,0,.85,0,.62)])
def rock(g):g.of(STONE);blob(g,(0,0,.28),.85,srgb('#8b8a86'),11,.30,14,9,(1.05,.85,.62),-.4)
@part([('c',0,0,1.9,0,1.9)])
def boulder(g):g.of(STONE);blob(g,(0,0,.8),1.9,srgb('#7f807e'),17,.34,20,12,(1.1,.9,.72),-.5)
@part([('c',0,0,1.05,-.5,.10)])
def step(g):   # stepping stone
    q=np.random.default_rng(9);P=[(1.1*(1+.10*sin(3*a+1)+.05*sin(5*a))*cos(a),1.1*(1+.10*sin(3*a+1)+.05*sin(5*a))*sin(a)) for a in np.linspace(0,2*pi,18,endpoint=False)];g.of(STONE).prism(P,.40,srgb('#8f8d86'),mv(0,0,-.30),bev=.05)
@part([('c',0,0,1.32,0,2.3)])
def flowerpot(g):g.of(STONE+T_).lathe([(0,0),(.88,0),(.95,.05),(1.22,1.75),(1.40,1.78),(1.44,1.85),(1.44,2.22),(1.38,2.3),(1.20,2.3),(1.16,2.0),(0,1.95)],ONE,None,30);g.of(SOIL).lathe([(1.18,2.02),(.5,2.14),(0,2.1)],W(.25),None,20)
@part([('c',0,0,.8,0,1.4)])
def smallpot(g):g.of(STONE+T_).lathe([(0,0),(.52,0),(.56,.03),(.72,1.02),(.84,1.05),(.84,1.34),(.78,1.38),(.70,1.36),(.66,1.1),(0,1.1)],ONE,None,24);g.of(SOIL).lathe([(.68,1.14),(0,1.2)],W(.25),None,16)
@part([('b',0,1.9,1.25,.6,0,2.6),('b',0,-1.35,1.25,2.4,0,.0)])
def potside(g):   # a big flower pot on its side: somewhere to hide
    g.of(STONE+T_);M=mv(0,2.0,1.42)@rot('x',pi/2);g.lathe([(0,0),(.88,0),(.95,.05),(1.22,2.9),(1.40,2.93),(1.44,3.0),(1.44,3.5),(1.38,3.58),(1.22,3.58),(1.10,3.2),(.86,.2),(0,.2)],ONE,M,30)
@part([('b',0,0,.30,.10,0,3.6)])
def picket(g):g.of(WOOD+T_).prism([(-.30,0),(.30,0),(.30,3.2),(0,3.7),(-.30,3.2)],.14,ONE,mv(0,.07,0)@rot('x',pi/2),us=.4,bev=.03)
@part([('c',0,0,.22,0,3.6)],glow=(0,3.4,0,1.,.62,.28,9.))
def gardenlamp(g):
    g.of(METAL).lathe([(0,0),(.36,0),(.36,.08),(.16,.18),(.07,.4),(.06,2.8),(.12,2.95),(.30,3.02),(.30,3.08),(0,3.08)],W(.05),None,16);g.of(EMIT).lathe([(0,3.1),(.16,3.12),(.20,3.3),(.16,3.52),(0,3.56)],np.array([1.,.64,.30])*.5,None,14);g.of(METAL)
    for k in range(4):a=k*pi/2+.78;g.tube([(.27*cos(a),.27*sin(a),3.08),(.27*cos(a),.27*sin(a),3.62)],.022,W(.05),4)
    g.lathe([(.40,3.60),(.34,3.68),(.10,3.92),(.05,4.05),(0,4.08)],W(.05),None,8,smooth=False)
@part([('c',0,0,.95,-.3,.06)])
def lily(g):
    n=26;P=[(0,0)]+[(1.0*cos(a),1.0*sin(a)) for a in np.linspace(.22,2*pi-.22,n)];g.of(LEAF).prism(P,.07,LEAFG*np.array([.7,.95,.7]),bev=.02);g.of(LEAF)
    for k in range(1,9):a=.22+k*(2*pi-.44)/9;g.tube([(0,0,.07),(.92*cos(a),.92*sin(a),.075)],.016,LEAFG*.5,3)
@part([])
def lotus(g):
    for L,(n,el,r) in enumerate(((9,.25,.62),(8,.65,.52),(6,1.05,.42))):
        for k in range(n):
            g.of(LEAF+T_);g.push(rot('z',k*2*pi/n+L*.3)@rot('y',-el));broad(g,(.08,0,.02),0,r,.24,.10,ONE*(1-.06*L),4,.35);g.pop()
    g.of(CLOTH).lathe([(0,.18),(.1,.17),(.12,.05),(0,.03)],GOLD,None,10)
@part([],hide=.5)
def reeds(g):
    for k in range(11):
        a=k*2.4;r=.09*k**.8;g.of(LEAF);blade(g,(r*cos(a),r*sin(a),-.3),u(2.2,3.4),.10,a,u(.2,.5),LEAFG*u(.6,.85),5)
        if k%3==0:x,y=r*cos(a+1),r*sin(a+1);g.tube([(x,y,-.3),(x*1.1,y*1.1,2.6)],.022,LEAFG*.6,4);g.of(CLOTH).lathe([(0,0),(.07,.03),(.075,.5),(.0,.56)],DARK*.55,mv(x*1.1,y*1.1,2.5),8)
@part([('c',0,0,1.5,0,3.0)])
def bush(g):
    g.of(LEAF);q=np.random.default_rng(8);pts=[]
    for k in range(230):
        d=q.normal(size=3);d/=np.linalg.norm(d);d[2]=abs(d[2])*.95+.02;p=d*np.array([1.45,1.45,1.75])*q.uniform(.86,1.05);p[2]+=.55;a=math.atan2(d[1],d[0])+q.uniform(-.6,.6);broad(g,p,a,q.uniform(.45,.7),q.uniform(.26,.38),q.uniform(-.1,.7),MOSS*q.uniform(.65,1.25)*np.array([.95,1,.85]),3,.3)
    blob(g,(0,0,1.15),1.35,MOSS*.30,3,.15,14,9,(1,1,1.1))
@part([('c',0,0,.35,0,1.0)])
def acorn(g):
    with g.push(mv(0,0,.34)@rot('x',1.2)):g.of(GLOSS).lathe([(0,-.45),(.05,-.40),(.26,-.2),(.33,.05),(.30,.25)],OAK*.7,None,16);g.of(WOOD).lathe([(.34,.18),(.40,.24),(.34,.42),(.1,.5),(.05,.66),(0,.66)],DARK*.7,None,16)
@part([('c',0,0,.05,0,.2)])
def twig(g):
    g.of(WOOD);P=curve([(-1.6,0,.08),(-.6,.12,.14),(.4,-.08,.10),(1.5,.1,.12)],14);g.tube(P,np.linspace(.09,.04,14),DARK*.55,6);g.tube([P[5],P[5]+np.array([.3,.45,.12])],.035,DARK*.5,5);g.tube([P[9],P[9]+np.array([.25,-.4,.1])],.03,DARK*.5,5)
@part([])
def fallenleaf(g):g.of(LEAF+T_);broad(g,(-.5,0,.03),0,1.0,.62,.10,ONE,6,.25);g.tube([(-.5,0,.03),(-.8,.05,.04)],.018,ONE*.6,3)
# ================================================================ Big Red's fort
@part([('b',0,0,.95,.5,0,2.6)],)
def merlon(g):
    for k in range(3):
        for x in((-.48,.48) if k%2==0 else (0,)):g.of(WOOD+(T_ if (k+int(x>0))%2==0 else 0)).box((x,0,.44+.87*k),(.94 if k%2==0 else 1.9,.98,.86),ONE if (k+int(x>0))%2==0 else CREAM*.8,bev=.05)
@part([])
def banner(g):   # hangs from its origin
    g.of(WOOD).cyl(.05,1.9,DARK,mv(-.95,0,0)@rot('y',pi/2),8);g.of(CLOTH);n=8
    def f(a,b):x=(a-.5)*1.6;z=-b*3.2;return (x,.06*sin(b*5+a*2),z-(.0 if b<1 else .35*(1-abs(a-.5)*2))),(a,b)
    g.grid(f,n,10,CRIM*.8);g.grid(lambda a,b:((f(1-a,b)[0][0],f(1-a,b)[0][1]+.012,f(1-a,b)[0][2]),(a,b)),n,10,CRIM*.6)
    for k in range(3):g.of(CLOTH).lathe([(0,0),(.30-.10*k,0),(.30-.1*k,.015+.01*k),(0,.02+.01*k)],[CREAM*.8,CRIM*.5,CREAM*.8][k],mv(0,-.03,-1.45)@rot('x',pi/2),22)
    for s in(-1,1):g.lathe([(0,0),(.10,0),(.10,.02),(0,.03)],CREAM*.8,mv(s*.22,-.03,-1.18)@rot('x',pi/2),14)
@part([('c',0,0,.35,0,2.3)],glow=(0,2.2,0,1.,.38,.14,8.))
def brazier(g):
    g.of(METAL)
    for k in range(3):a=k*2*pi/3;g.tube([(.42*cos(a),.42*sin(a),0),(.12*cos(a),.12*sin(a),1.0),(.36*cos(a),.36*sin(a),1.7)],.035,W(.06),5)
    g.lathe([(0,1.45),(.30,1.5),(.44,1.75),(.46,1.8),(.40,1.8),(.26,1.6),(0,1.55)],W(.08),None,18);g.of(EMIT);blob(g,(0,0,1.86),.30,np.array([1.,.34,.10])*.6,3,.25,12,8,(1,1,1.25))
@part([('b',0,0,.62,.62,0,1.15),('b',0,.52,.6,.1,1.15,2.4)])
def chair(g):
    g.of(WOOD+T_)
    for x in(-.5,.5):
        g.lathe([(.06,0),(.08,.1),(.05,.2),(.08,.55),(.05,.7),(.08,1.0)],ONE,mv(x,-.5,0),10);g.lathe([(.06,0),(.08,.1),(.05,.2),(.08,.55),(.05,.7),(.07,1.0),(.06,2.3),(.09,2.4),(0,2.48)],ONE,mv(x,.5,0),10)
    g.box((0,0,1.05),(1.2,1.2,.14),ONE,bev=.04);g.box((0,.5,2.15),(1.0,.08,.24),ONE,bev=.03);g.box((0,.5,1.55),(1.0,.07,.14),ONE,bev=.03);g.of(CLOTH);blob(g,(0,-.02,1.14),.54,CRIM,2,.05,14,7,(1,1,.22))
@part([('c',0,0,1.6,1.4,1.68),('c',0,0,.4,0,1.5)])
def roundtable(g):
    g.of(WOOD).lathe([(0,0),(.7,0),(.72,.08),(.3,.2),(.16,.45),(.22,.9),(.15,1.2),(.3,1.45)],DARK,None,18);g.lathe([(0,1.45),(1.6,1.45),(1.64,1.54),(1.6,1.62),(0,1.62)],RED,None,34);g.of(CLOTH).lathe([(1.1,1.625),(1.1,1.64),(0,1.645)],CREAM,None,30)
    g.of(GLOSS).lathe([(0,1.65),(.28,1.65),(.42,1.8),(.40,2.05),(.22,2.2),(0,2.24)],MINT,mv(.2,.1,0),20);g.tube(curve([(.58,.1,1.85),(.85,.1,1.98),(.98,.1,2.18)],8),.06,MINT,7)
@part([('b',0,0,1.9,1.05,0,2.7)])
def sofa(g):
    g.of(CLOTH+T_);g.box((0,0,.62),(3.4,1.9,.55),ONE,bev=.14);g.box((0,.75,1.55),(3.5,.5,1.7),ONE,bev=.2)
    for x in(-1.7,1.7):g.box((x,0,.95),(.42,1.95,1.1),ONE*.9,bev=.18)
    for x in(-.75,.75):g.box((x,-.12,1.0),(1.45,1.5,.32),ONE*1.08,bev=.12)
    g.of(WOOD)
    for x in(-1.6,1.6):
        for y in(-.8,.8):g.lathe([(.08,0),(.12,.12),(.09,.36)],DARK,mv(x,y,0),10)
# ---- the bathroom and the roof
@part([('c',0,0,.40,0,1.0)],glow=(0,1.5,0,1.,.62,.28,4.))
def candle(g):
    g.of(GLOSS).lathe([(0,0),(.62,0),(.70,.06),(.66,.12),(.44,.10)],GOLD*.7,None,20);q=np.random.default_rng(4);g.of(CLOTH+T_).lathe([(.40,.10),(.40,.98),(.36,1.04),(.20,.98),(0,.96)],ONE,None,20)
    for k in range(6):a=k*1.05;h=q.uniform(.2,.7);g.tube([(.40*cos(a),.40*sin(a),1.0),(.425*cos(a),.425*sin(a),1.0-h*.5),(.415*cos(a),.415*sin(a),1.0-h)],[.05,.045,.065],ONE,6)
    g.of(WOOD).cyl(.02,.14,W(.05),mv(0,0,.96),5);g.of(EMIT).lathe([(0,1.08),(.07,1.16),(.085,1.24),(.05,1.38),(0,1.54)],np.array([1.,.55,.18])*3.2,None,10)
@part([('c',0,0,.62,0,1.7)])
def pot(g):   # chimney pot
    g.of(STONE+T_).lathe([(0,0),(.62,0),(.62,.16),(.50,.24),(.46,1.05),(.52,1.14),(.60,1.20),(.60,1.42),(.52,1.62),(.42,1.62),(.40,1.1),(0,1.0)],ONE,None,20)
@part([('c',0,0,.10,0,2.6)],glow=(0,2.75,0,1.,.66,.34,7.))
def roofpost(g):   # a little lamp on a stick
    g.of(METAL).cyl(.05,2.5,W(.10),None,8);g.lathe([(0,2.42),(.16,2.46),(.20,2.52),(.18,2.54)],W(.10),None,12);g.lathe([(.22,3.0),(.10,3.14),(.03,3.24),(0,3.26)],W(.10),None,12)
    for k in range(4):a=k*pi/2+.78;g.tube([(.17*cos(a),.17*sin(a),2.52),(.19*cos(a),.19*sin(a),3.02)],.016,W(.10),4)
    g.of(EMIT).lathe([(0,2.56),(.10,2.62),(.12,2.78),(.06,2.95),(0,2.98)],np.array([1.,.60,.26])*3.0,None,12)
@part([('c',0,0,.55,0,1.5)])
def snowbear(g):   # built by somebody with mittens
    g.of(SNOW);blob(g,(0,0,.42),.56,W(.86),3,.10,16,10,(1,1,.9),-.75);blob(g,(0,-.02,1.12),.42,W(.88),5,.08,14,9)
    for s in(-1,1):blob(g,(s*.30,0,1.44),.15,W(.86),6+s,.08,9,6)
    g.of(GLOSS)
    for s in(-1,1):blob(g,(s*.14,-.38,1.20),.045,W(.02),1,0,8,5)
    blob(g,(0,-.44,1.06),.07,W(.03),1,0,8,5,(1.2,1,.8));g.of(CLOTH);g.tube(ring(18,.36,.84),.085,CRIM,7,closed=True);g.tube([(.30,-.24,.84),(.36,-.34,.6),(.34,-.36,.38)],[.08,.09,.07],CRIM,6)
