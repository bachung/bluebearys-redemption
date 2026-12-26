"""Prop kit for the open world.  Parts are built once around their own origin (z up, front = -y) and placed many times.
Every face carries a surface id: which texture it uses and how it shines.  +32 marks faces that take the instance's tint."""
import math,numpy as np
from geo import Geo,rot,mv,sc,srgb,gear,soft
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
def crag(g,c,r,col,seed,amp,nu,nv,sq,flat):
    """a weathered stone: the same lumps as blob, with a few broad worn planes and finer knocks on top"""
    q=np.random.default_rng(seed);K=[(q.normal(size=3)*1.7,q.uniform(0,6.28),q.uniform(.5,1)) for _ in range(5)];q=np.random.default_rng(seed+90);D=[(q.normal(size=3)*4.6,q.uniform(0,6.28)) for _ in range(7)];C=[];sq=np.array(sq)
    for _ in range(9):d=q.normal(size=3);d/=np.linalg.norm(d);C.append((d,q.uniform(.80,.96)))
    V=[];uv=[]
    for i in range(nu+1):
        for j in range(nv+1):
            t=i/nu*2*pi;p=(j/nv-.5)*pi;d=np.array([cos(t)*cos(p),sin(t)*cos(p),sin(p)]);n=sum(w*sin(float(d@k)*1.6+o) for k,o,w in K)/3;v=d*(1+amp*n)
            for e,h in C:
                x=float(v@e)-h
                if x>-.06:v=v-e*.86*((x+.06)**2/.24 if x<.06 else x)
            v=v*(1+.016*sum(sin(float(d@k)+o) for k,o in D))*r*sq
            if v[2]<flat*r:v[2]=flat*r
            V.append(v+np.array(c));uv.append(np.array((t*r,p*r))*.5)
    w=nv+1;F=[];U=[]
    for i in range(nu):
        for j in range(nv):k=[i*w+j,(i+1)*w+j,(i+1)*w+j+1,i*w+j+1];F.append([a%(nu*w) for a in k]);U.append([uv[a] for a in k])
    g.add(V[:nu*w],F,U,col,True)
def pillow(g,c,size,col,n=7.,nu=28,nv=12,sag=0.,M=None,pipe=None):
    """a bar with soft edges: a box and a ball at once"""
    H=np.array(size)/2;V=[];uv=[];pw=lambda a:math.copysign(abs(a)**(2/n),a)
    for i in range(nu+1):
        for j in range(nv+1):
            t=(i+.5)/nu*2*pi;p=(j/nv-.5)*pi;v=np.array([pw(cos(t))*pw(cos(p)),pw(sin(t))*pw(cos(p)),pw(sin(p))]);x=v*H;x[2]-=sag*max(0,v[2])*(1-min(1,v[0]**2+v[1]**2));V.append(x+np.array(c));uv.append((x[0]*.5+x[1]*.35,x[2]*.5+x[1]*.35))
    w=nv+1;F=[];U=[]
    for i in range(nu):
        for j in range(nv):k=[i*w+j,(i+1)*w+j,(i+1)*w+j+1,i*w+j+1];F.append([a%(nu*w) for a in k]);U.append([uv[a] for a in k])
    g.add(V[:nu*w],F,U,col,True,M)
    if pipe is not None:   # the seam, corded
        q=[np.array([pw(cos(t)),pw(sin(t)),0])*H*1.004 for t in np.linspace(0,2*pi,nu+20,endpoint=False)+.01];q=[a for k,a in enumerate(q) if np.linalg.norm(a-q[k-1])>.06];g.tube([a+np.array(c) for a in q],.055,pipe,6,M,closed=True)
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
    r=.92;q=np.random.default_rng(4);g.of(CLOTH+T_);g.lathe([(r*.93*sin(a),r-r*.93*cos(a)) for a in np.linspace(0,pi,16)],W(.42),None,28);B=[q.normal(size=3) for _ in range(6)];N=30;m=5
    for k in range(36):   # wound in six directions, each strand lying on the ball
        n=B[k%6]+q.normal(size=3)*.05;n/=np.linalg.norm(n);a=np.cross(n,[.3,.9,.2]);a/=np.linalg.norm(a);b=np.cross(n,a);rs=r*(.925+.055*((k*5)%6)/5);o=((k//6)-2.5)*.135*r;rr=math.sqrt(rs*rs-o*o);w=r*.068;V=[];F=[];U=[];up=n*(rr/rs)-0
        for i in range(N):
            t=i*2*pi/N;d=a*cos(t)+b*sin(t);e=(n*o+d*rr)/rs;f=np.cross(e,np.cross(n,d));f/=np.linalg.norm(f)
            for j in range(m):h=j*2*pi/m;V.append(np.array([0,0,r])+n*o+d*rr+e*w*.8*cos(h)+f*w*sin(h))
        for i in range(N):
            for j in range(m):F.append([i*m+j,((i+1)%N)*m+j,((i+1)%N)*m+(j+1)%m,i*m+(j+1)%m]);U.append([(i*.2,j*.1),(i*.2+.2,j*.1),(i*.2+.2,j*.1+.1),(i*.2,j*.1+.1)])
        g.add(V,F,U,W(q.uniform(.8,1.1)),True)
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
def soap(g):g.of(GLOSS+T_);pillow(g,(0,0,.31),(1.94,1.28,.64),ONE,5.,36,14,.05);pillow(g,(0,0,.585),(1.24,.64,.05),ONE*.80,4.,28,6)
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
    g.tube(ring(40,1.38,1.24),.09,PALE*.8,6,closed=True);g.of(CLOTH);blob(g,(0,0,.86),1.16,CREAM*.96,3,.10,32,12,(1,1,.36))
    for x,y,z,a,t,w,c in((.34,.30,1.20,.35,.12,1.02,SKY),(-.42,-.30,1.19,-.5,-.10,.98,PINK*.9),(-.30,.52,1.22,1.1,.14,.80,CREAM*1.04),(.42,-.50,1.20,2.2,.12,.78,CREAM*.84)):   # folded, not dropped
        for k in range(2):pillow(g,(0,0,k*.125),(w,w*.72,.15),c*(1-.10*(1-k)),4.5,24,8,.02,mv(x,y,z)@rot('z',a)@rot('x',t))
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
    g.of(GLOSS+T_).lathe([(0,0),(.64,0),(.71,.03),(.74,.10),(.74,1.80),(.725,1.95),(.67,2.10),(.55,2.23),(.41,2.32),(.32,2.40),(.285,2.50),(.28,2.62)],ONE,None,32);g.of(GLOSS).lathe([(.32,2.5),(.36,2.52),(.36,2.95),(.3,3.0),(0,3.0)],CREAM,None,20);g.box((0,-.60,1.05),(.95,.32,1.1),CREAM,bev=.05);g.of(GLOSS);letter(g,'star',.8,CRIM,mv(0,-.765,1.1))
@part([('c',0,0,1.0,0,1.7)])
def bucket(g):
    g.of(METAL).lathe([(0,0),(.78,0),(.80,.05),(1.0,1.66),(1.06,1.7),(1.0,1.74),(.94,1.66),(.76,.2),(0,.16)],W(.45),None,30);g.tube(ring(30,.90,.75),.03,W(.4),5,closed=True);g.tube(curve([(1.0,0,1.6),(.8,0,2.2),(0,0,2.5),(-.8,0,2.2),(-1.,0,1.6)],20),.035,W(.35),5);g.of(WOOD).cyl(.08,.6,PALE,mv(-.3,0,2.5)@rot('y',pi/2),10)
@part([('c',0,0,.42,0,.62)])
def sockball(g):
    g.of(CLOTH+T_);blob(g,(0,0,.34),.42,ONE,6,.07,30,18,(1.1,.9,.8));g.of(CLOTH);g.tube(ring(30,.40,.36),.05,CREAM,7,closed=True,M=rot('x',.3))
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
def broad(g,p,ang,L,wd,rise,col,n=6,fold=.25,droop=1.,m=2,wave=0.):
    """a broad leaf with a midrib fold; m strips across, and a wavy edge if asked"""
    V=[];d=np.array([cos(ang),sin(ang),0]);s=np.array([-sin(ang),cos(ang),0]);p=np.array(p);U=[]
    for i in range(n+1):
        t=i/n;c=p+d*L*(t-.12*t*t)+np.array([0,0,rise*L*(math.sin(t*pi*.62)-droop*.55*t*t)]);w=wd*math.sin(min(1,t*1.02+.03)**.75*pi)**.8 if i<n else 0
        for k in range(m+1):x=2*k/m-1;V.append(c+s*w/2*x+np.array([0,0,fold*w*.5*(abs(x)**1.5 if m>2 else abs(x))+wave*w*x*x*math.sin(t*15+(2 if x>0 else 0))]))
    F=[];W_=[];r=m+1
    for i in range(n):
        for k in range(m):F.append([r*i+k,r*i+k+1,r*i+k+r+1,r*i+k+r]);W_.append([(k/m,i/n),((k+1)/m,i/n),((k+1)/m,(i+1)/n),(k/m,(i+1)/n)])
    g.add(V,F,W_,col,True);g.add(V,[f[::-1] for f in F],[w[::-1] for w in W_],col,True)   # two skins, so each keeps smooth normals
@part([('c',0,0,.12,0,2.0)],hide=.7)
def hosta(g):
    g.of(LEAF)
    for k in range(13):a=k*2.4;broad(g,(0,0,.02),a,u(.9,1.35),u(.42,.60),u(.75,1.3),LEAFG*u(.7,1.15)*np.array([.9,1,.75]),10,.34,1.,4,.05)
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
    for k in range(3):broad(g,(0,0,.02),k*2.2+.5,1.5,.36,1.15,LEAFG*u(.7,.95),9,.5,.6,4,.03)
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
    g.of(STONE).lathe(soft([(0,0),(.40,0),(.46,.1),(.31,.6),(.26,1.2),(.30,1.5)]),BONE,None,28);g.lathe(soft([(.26,.94),(.38,.83),(.51,.78),(.48,.86),(.36,.96),(.26,1.04)],1),BONE*.9,None,28)
    g.of(GLOSS+T_).lathe(soft([(1.04,1.34),(1.13,1.40),(1.02,1.74),(.62,2.02),(0,2.11)]),ONE,None,40);g.of(CLOTH).lathe([(.28,1.46),(1.06,1.35)],BONE*.7,None,40);q=np.random.default_rng(3);g.of(CLOTH)
    for k in range(13):
        a=k*2.4;t=.15+.075*k;r=1.06*math.sin(t*pi/2);z=1.42+.68*cos(t*pi/2)
        if r<1.0:blob(g,(r*cos(a),r*sin(a),z),.05+.07*q.uniform(),CREAM,k,0,8,5,(1,1,.5))
@part([('c',0,0,.85,0,.62)])
def rock(g):g.of(STONE);crag(g,(0,0,.28),.88,srgb('#8b8a86'),11,.30,24,15,(1.05,.85,.62),-.4)
@part([('c',0,0,1.9,0,1.9)])
def boulder(g):g.of(STONE);crag(g,(0,0,.8),1.98,srgb('#7f807e'),17,.34,44,26,(1.1,.9,.72),-.5)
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
    with g.push(mv(0,0,.34)@rot('x',1.2)):g.of(GLOSS).lathe([(0,-.50),(.03,-.47),(.05,-.41),(.14,-.35),(.23,-.25),(.29,-.12),(.325,.03),(.33,.15),(.31,.25)],OAK*.7,None,24);g.of(WOOD).lathe([(.32,.17),(.38,.17),(.405,.22),(.40,.29),(.36,.38),(.27,.46),(.15,.51),(.06,.53),(.045,.60),(.055,.67),(0,.68)],DARK*.7,None,24)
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
@part([('b',0,0,.62,.62,0,1.15),('b',0,-.52,.6,.1,1.15,2.4)])
def chair(g):
    g.of(WOOD+T_)
    for x in(-.5,.5):
        g.lathe(soft([(.06,0),(.08,.1),(.05,.2),(.08,.55),(.05,.7),(.08,1.0)],1),ONE,mv(x,-.5,0),14);g.lathe(soft([(.06,0),(.08,.1),(.05,.2),(.08,.55),(.05,.7),(.07,1.0),(.06,2.28),(.045,2.32),(.05,2.35),(.10,2.40),(.10,2.48),(.04,2.55),(0,2.56)],1),ONE,mv(x,.5,0),14)
    g.box((0,0,1.05),(1.2,1.2,.14),ONE,bev=.04);g.box((0,.5,2.15),(1.0,.08,.24),ONE,bev=.03);g.box((0,.5,1.55),(1.0,.07,.14),ONE,bev=.03);g.of(CLOTH);blob(g,(0,-.02,1.14),.54,CRIM,2,.04,28,12,(1,1,.22))
@part([('c',0,0,1.6,1.4,1.68),('c',0,0,.4,0,1.5)])
def roundtable(g):
    g.of(WOOD).lathe([(0,0),(.7,0),(.72,.08),(.3,.2),(.16,.45),(.22,.9),(.15,1.2),(.3,1.45)],DARK,None,24);g.lathe([(0,1.45),(1.6,1.45),(1.64,1.54),(1.6,1.62),(0,1.62)],RED,None,48);g.of(CLOTH).lathe([(1.1,1.625),(1.1,1.64),(0,1.645)],CREAM*.62,None,44)
    c,b=mv(.2,.1,1.65),mv(0,0,0);g.of(GLOSS).lathe(soft([(0,0),(.24,0),(.27,.045),(.40,.15),(.455,.29),(.42,.44),(.29,.55),(.235,.575),(.235,.60),(0,.60)]),MINT,c,34)
    g.lathe([(.452,.255),(.466,.262),(.470,.29),(.466,.318),(.452,.325)],CREAM,c,34);g.lathe(soft([(.255,.585),(.262,.61),(.20,.665),(.08,.70),(.035,.715),(.045,.74),(.085,.775),(.07,.83),(0,.85)]),MINT*.92,c,28)   # band, lid and knob
    with g.push(c):
        t=np.linspace(0,1,14);P=curve([(.36,0,.20),(.56,0,.25),(.66,0,.42),(.72,0,.56),(.80,0,.61)],14);g.tube(P,.085-.043*t**.7+.012*np.clip(t-.85,0,1)*6,MINT,12);g.tube(curve([(-.36,0,.45),(-.55,0,.53),(-.70,0,.42),(-.66,0,.24),(-.50,0,.13),(-.38,0,.15)],20),.042,CREAM,9)
    for x,y,a in((.78,-.82,.5),(-.10,1.08,2.4)):
        m=mv(x,y,1.635)@rot('z',a);g.lathe(soft([(0,.012),(.14,.012),(.26,.05),(.275,.058),(.26,.036),(.15,0),(0,0)]),CREAM,m,26);g.lathe(soft([(0,.03),(.08,.03),(.09,.045),(.145,.10),(.17,.20),(.175,.23),(.16,.225),(.14,.18)]),MINT,m,24);g.lathe([(.152,.185),(0,.186)],srgb('#6b3a1c'),m,20)
        with g.push(m):g.tube(curve([(.155,0,.20),(.23,0,.20),(.245,0,.13),(.19,0,.09),(.135,0,.09)],12),.018,CREAM,7)
@part([('b',0,0,1.9,1.05,0,1.05),('b',0,-.78,1.85,.30,0,2.35),('b',-1.7,0,.25,1.02,0,1.5),('b',1.7,0,.25,1.02,0,1.5)])
def sofa(g):
    g.of(CLOTH+T_);pillow(g,(0,0,.60),(3.5,1.95,.58),ONE*.92,9.,40,12);pillow(g,(0,.75,1.52),(3.6,.56,1.80),ONE,7.,40,16,0,None,ONE*.74)
    for x in(-1.7,1.7):pillow(g,(x,0,.98),(.50,2.05,1.12),ONE*.9,5.,32,16)
    for x in(-.73,.73):pillow(g,(x,-.12,1.0),(1.42,1.55,.34),ONE*1.02,5.,34,12,-.03,None,ONE*.74);pillow(g,(x,.44,1.72),(1.40,.34,1.12),ONE*.97,4.5,30,14)
    g.of(WOOD)
    for x in(-1.55,1.55):
        for y in(-.78,.78):g.cyl(.09,.36,DARK,mv(x,y,0),14,r2=.13)
# ---- the bathroom and the roof
@part([('c',0,0,.40,0,1.0)],glow=(0,1.5,0,1.,.62,.28,4.))
def candle(g):
    g.of(GLOSS).lathe([(0,0),(.62,0),(.70,.06),(.66,.12),(.44,.10)],GOLD*.7,None,20);q=np.random.default_rng(4);g.of(CLOTH+T_).lathe([(.40,.10),(.40,.98),(.36,1.04),(.20,.98),(0,.96)],ONE,None,20)
    for k in range(6):a=k*1.05;h=q.uniform(.2,.7);g.tube([(.40*cos(a),.40*sin(a),1.0),(.425*cos(a),.425*sin(a),1.0-h*.5),(.415*cos(a),.415*sin(a),1.0-h)],[.05,.045,.065],ONE,6)
    g.of(WOOD).cyl(.02,.14,W(.05),mv(0,0,.96),5);g.of(EMIT).lathe([(0,1.07),(.032,1.11),(.034,1.16),(.014,1.23),(0,1.27)],np.array([1.,.55,.18])*3.0,None,10)
@part([('c',0,0,.62,0,1.7)])
def pot(g):   # chimney pot
    g.of(STONE+T_).lathe(soft([(0,0),(.60,0),(.62,.02),(.62,.15),(.60,.17),(.51,.24),(.46,1.05),(.52,1.14),(.60,1.20),(.60,1.42),(.54,1.61),(.44,1.62),(.41,1.55),(.40,1.1),(0,1.0)],1),ONE,None,32)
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
# ---- small things that bears leave lying about
def dot(g,x,y,z,r,c,sx=1,sy=1,n=12,M=None,a=0):
    t=np.linspace(0,2*pi,n,endpoint=False);X=r*sx*np.cos(t);Y=r*sy*np.sin(t);g.add(np.c_[x+X*cos(a)-Y*sin(a),y+X*sin(a)+Y*cos(a),0*t+z],[list(range(n))],[[(0,0)]*n],c,False,M)
def sheet(g,w,h,c,M=None,curl=.03,z=0,back=True):
    f=lambda a,b:(((a-.5)*w,(b-.5)*h,z+.015+curl*((2*a-1)**4+(2*b-1)**4)*.5),(a*w,b*h));g.of(CLOTH).grid(f,5,5,c,M)
    if back:g.grid(lambda a,b:((lambda p:((p[0],p[1],p[2]-.004)))(f(1-a,b)[0]),(a,b)),5,5,c*.8,M)
def face(g,x,y,z,s,c,mad=False,M=None):   # a bear, as drawn with crayons
    g.of(CLOTH);dot(g,x,y-.62*s,z,.52*s,c,.85,1.05,14,M)
    for k in(-1,1):dot(g,x+k*.36*s,y+.36*s,z+.001,.19*s,c*.9,M=M);dot(g,x+k*.30*s,y-1.18*s,z+.001,.17*s,c*.95,1,1.3,M=M)
    dot(g,x,y,z+.002,.46*s,c*1.05,1.05,1,16,M);dot(g,x,y-.12*s,z+.003,.19*s,CREAM,1.2,1,M=M);dot(g,x,y-.06*s,z+.004,.07*s,INK,1.3,1,8,M)
    for k in(-1,1):dot(g,x+k*.18*s,y+.10*s,z+.004,.055*s,INK,1.6 if mad else 1,.5 if mad else 1,8,M,-k*.5 if mad else 0)
@part([])
def drawing(g):   # him and me
    sheet(g,1.7,1.25,CREAM*1.02);z=.034;face(g,-.36,.12,z,.36,BLUE*1.2);face(g,.36,.12,z,.36,CRIM*1.1);g.of(CLOTH)
    dot(g,0,-.13,z,.17,BLUE*1.1,1,.28);dot(g,.05,-.13,z+.002,.10,CRIM,1,.4);dot(g,-.08,.40,z,.07,PINK);dot(g,.06,.40,z,.07,PINK);dot(g,-.01,.33,z+.001,.075,PINK,1.2,1.1,4)
    dot(g,.66,.44,z,.11,GOLD*1.3)
    for k in range(13):dot(g,-.72+k*.12,-.47,z,.075,GREEN,.3,1,5,a=.25*sin(k*2.))
@part([])
def poster(g):   # lost: one bear
    sheet(g,1.15,1.6,CREAM*.95,curl=.05);z=.052;g.of(CLOTH);dot(g,0,.18,z-.004,.46,W(.72),1,1,20);face(g,0,.30,z,.30,CRIM*1.05)
    for k,w in enumerate((.78,.9,.6)):g.box((0,-.36-k*.14,z),(w,.045 if k else .10,.004),INK*(1.6 if k else 1),bev=.001)
    g.box((0,.68,z),(.8,.11,.004),CRIM*.8,bev=.001);g.of(METAL).cyl(.04,.05,GOLD,mv(0,.74,z),8)
@part([])
def note(g):
    sheet(g,.8,1.05,CREAM,curl=.06);g.of(CLOTH)
    for k in range(6):g.box((-.03+.05*sin(k*3),.34-k*.13,.045),(.56-.12*(k%3==2),.022,.004),INK*1.8,bev=.001)
@part([])
def envelope(g):   # sealed, never sent
    g.of(CLOTH).box((0,0,.03),(1.0,.66,.05),CREAM*.95,bev=.01);g.prism([(-.49,.32),(0,-.06),(.49,.32)],.012,CREAM*.82,mv(0,0,.052),bev=.002);g.of(GLOSS).cyl(.10,.03,CRIM,mv(0,-.04,.058),12)
@part([])
def crumple(g):g.of(CLOTH);blob(g,(0,0,.17),.2,CREAM*.95,9,.55,9,7)
@part([])
def marble(g):
    g.of(GLOSS+T_);blob(g,(0,0,.15),.15,ONE,1,0,14,9);g.of(GLOSS).tube([(.151*cos(a),.151*sin(a)*.5,.15+.151*sin(a)*.86) for a in np.linspace(0,2*pi,16,endpoint=False)],.012,CREAM,4,closed=True)
@part([])
def die(g):
    g.of(GLOSS+T_).box((0,0,.2),(.4,.4,.4),ONE,bev=.05);g.of(GLOSS)
    for x,y in((-.1,-.1),(.1,.1),(0,0),(-.1,.1),(.1,-.1)):g.cyl(.036,.006,W(.03),mv(x,y,.398),8,bev=.001)
    for q,L in((0,((0,.2),)),(pi/2,((-.1,.1),(.1,.3))),(pi,((-.1,.1),(0,.2),(.1,.3))),(-pi/2,((-.1,.1),(.1,.3),(-.1,.3),(.1,.1)))):
        for x,h in L:g.cyl(.036,.006,W(.03),rot('z',q)@mv(x,-.198,h)@rot('x',pi/2),8,bev=.001)
@part([])
def crayon(g):
    M=mv(0,0,.09)@rot('x',pi/2);g.of(CLOTH+T_).cyl(.09,.95,ONE,M@mv(0,0,-.5),12,bev=.01);g.of(GLOSS+T_).lathe([(.085,.44),(.075,.46),(.028,.64),(0,.65)],ONE*.8,M,12);g.of(CLOTH)
    for z in(-.40,.33):g.lathe([(.092,z),(.092,z+.04)],INK,M,12)
@part([])
def jig(g):
    a=lambda x,y,b,n=7:[(x+.085*cos(b+t),y+.085*sin(b+t)) for t in np.linspace(-2.2,2.2,n)]
    g.of(CLOTH+T_).prism([(-.3,-.3),(.3,-.3),(.3,-.06)]+a(.37,0,0)+[(.3,.06),(.3,.3),(.06,.3)]+a(0,.37,pi/2)+[(-.06,.3),(-.3,.3)],.06,ONE,bev=.008)
def card_(g,M,c,s=0):
    g.of(GLOSS).box((0,0,0),(.62,.018,.9),CREAM,M,bev=.004);g.of(GLOSS)
    for k in(-1,1):
        m=M@rot('z',0 if k<0 else pi)
        if k<0:
            for x,z in((-.2,.32),(.2,-.32),(0,0),(0,.2),(0,-.2)):g.box((x,-.011,z),(.08,.004,.08),c,m@mv(x,0,z)@rot('y',pi/4)@mv(-x,0,-z),bev=.001)
        else:g.box((0,-.011,0),(.5,.004,.78),NAVY,m,bev=.001);g.box((0,-.014,0),(.3,.004,.55),CREAM*.7,m,bev=.001)
@part([])
def card(g):card_(g,mv(0,0,.012)@rot('x',-pi/2),CRIM)
@part([('b',0,0,.95,.36,0,2.35)])
def cardhouse(g):
    q=0
    for f,n in((0,3),(1,2),(2,1)):
        z=f*.80
        for k in range(n):
            x=(k-(n-1)/2)*.62
            for s in(-1,1):card_(g,mv(x+s*.145,0,z+.40)@rot('z',pi/2)@rot('x',s*.36),CRIM if q%3 else INK);q+=1
        for k in range(n-1):card_(g,mv((k-(n-2)/2)*.62,0,z+.80)@rot('x',-pi/2)@rot('y',pi/2),INK)
@part([])
def boardgame(g):   # snakes, ladders, and whose turn it is
    g.of(CLOTH).box((0,0,.03),(2.6,2.6,.06),NAVY,bev=.01);C=[CREAM,GOLD,MINT,PINK,SKY]
    for i in range(6):
        for j in range(6):g.box((-1.+.4*i,-1.+.4*j,.062),(.37,.37,.008),C[(i*2+j*3)%5]*.95,bev=.002)
    g.of(GLOSS)
    for x,y,b,c in((-.6,-1.,1.1,OAK),(.6,-.6,1.4,OAK)):
        for s in(-.09,.09):g.box((x+s,y+b/2,.075),(.03,b,.014),DARK,bev=.003)
        for k in range(int(b/.16)):g.box((x,y+.08+k*.16,.075),(.18,.03,.012),DARK,bev=.003)
    g.tube(curve([(.2,1.0,.08),(-.1,.7,.08),(.25,.4,.08),(-.05,.1,.08),(.15,-.3,.08)],16),[.06]*13+[.045,.03,.015],GREEN,6);dot(g,.2,1.02,.145,.03,INK)
    for x,y,c in((-1.,-.95,CRIM),(-.55,.25,BLUE),(.95,.6,GOLD),(1.05,1.0,GREEN)):g.lathe([(0,.06),(.10,.06),(.11,.10),(.045,.17),(.035,.26),(.075,.31),(.075,.37),(0,.43)],c,mv(x,y,0),12)
@part([])
def curl(g):t=np.linspace(0,1,40);g.of(CLOTH+T_).tube(np.stack([(.10+.55*t)*np.cos(t*15),(.10+.55*t)*np.sin(t*15)*.8,.035+0*t],1),.032,ONE,5)
@part([])
def sock(g):
    g.of(CLOTH+T_);P=curve([(-.1,.55,.10),(-.06,.2,.10),(0,-.12,.10),(.2,-.34,.10),(.42,-.42,.09)],14)
    n=8;V=[];r=[.17]*9+[.18,.18,.16,.12,.05];T=np.gradient(P,axis=0)
    for i in range(14):
        s=np.cross(T[i],[0,0,1]);s/=np.linalg.norm(s)
        for k in range(n):a=2*pi*k/n;V.append(P[i]+s*r[i]*1.15*cos(a)+np.array([0,0,.5*r[i]*sin(a)]))
    g.add(V,[[i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k][::-1] for i in range(13) for k in range(n)],[[(0,0),(.1,0),(.1,.1),(0,.1)]]*(13*n),ONE,True);g.of(CLOTH).box((-.10,.52,.10),(.42,.09,.19),CREAM,bev=.04);g.box((-.08,.34,.10),(.41,.05,.185),CREAM,bev=.03)
@part([])
def pebbles(g):
    for k,(x,y,s) in enumerate(((0,0,.2),(.34,.12,.14),(-.28,.22,.16),(.1,-.34,.11),(-.3,-.2,.09))):g.of(STONE);blob(g,(x,y,s*.4),s,W(.42+.09*(k%3)),k,.09,16,10,(1.15,1,.62))
@part([('c',0,0,.5,0,1.4)])
def cairn(g):
    z=0
    for k,s in enumerate((.52,.42,.34,.24,.15)):h=s*.58;g.of(STONE);blob(g,(.05*sin(k*2.3),.05*cos(k*1.7),z+h*.5),s,W(.36+.07*(k*2%3)),k+3,.06,24,12,(1.1,1,.55));z+=h*.98
@part([])
def sweet(g):
    g.of(GLOSS+T_);blob(g,(0,0,.13),.15,ONE,2,0,10,7,(1.25,1,.9))
    for s in(-1,1):g.of(GLOSS+T_).lathe([(.03,0),(.14,.16),(.11,.15),(0,.02)],ONE*.8,mv(s*.17,0,.13)@rot('y',s*pi/2),8,smooth=False)
@part([])
def thimble(g):g.of(METAL).lathe(soft([(.26,0),(.275,.03),(.24,.06),(.20,.42),(.15,.505),(0,.52)]),GOLD*.8,None,30);[g.lathe([(.245-.01*k,.10+.07*k),(.252-.01*k,.115+.07*k),(.243-.01*k,.13+.07*k)],GOLD*.55,None,30) for k in range(4)]
@part([])
def matchbox(g):
    g.of(CLOTH).box((0,0,.13),(1.0,.62,.26),GOLD*.9,bev=.015);g.box((0,-.02,.262),(.7,.4,.004),CRIM,bev=.001);g.box((.2,0,.12),(.95,.56,.19),CREAM*.7,bev=.01);g.of(WOOD)
    for k in range(4):g.box((.72+.02*k,-.18+.12*k,.24),(.62,.045,.045),PALE,rot('z',.1*sin(k*4)),bev=.004);
@part([])
def ticket(g):g.of(CLOTH).box((0,0,.015),(.8,.42,.02),GOLD*1.15,bev=.004);g.box((-.08,0,.027),(.44,.28,.004),CREAM,bev=.001);g.box((-.08,.05,.031),(.34,.05,.004),CRIM,bev=.001);g.box((.28,0,.027),(.015,.36,.004),INK,bev=.001)
@part([('b',0,0,.75,.32,0,1.25)])
def suitcase(g):
    g.of(CLOTH+T_).box((0,0,.55),(1.5,.6,1.05),ONE,bev=.09);g.of(METAL)
    for x in(-.42,.42):g.of(CLOTH).box((x,0,.55),(.12,.64,1.09),DARK*.8,bev=.02);g.of(METAL).box((x,-.325,.86),(.15,.03,.11),GOLD,bev=.01)
    g.of(CLOTH).tube([(-.2,0,1.07),(-.18,0,1.24),(.18,0,1.24),(.2,0,1.07)],.04,DARK*.8,6);g.box((.1,-.302,.5),(.32,.01,.2),CREAM,rot('y',.2),bev=.003);g.box((-.12,-.303,.62),(.24,.01,.24),CRIM,rot('y',-.15),bev=.003)
@part([('c',0,0,.50,0,.5)])
def cake(g):
    g.of(GLOSS).lathe([(0,0),(.42,0),(.62,.07),(.60,.09),(0,.06)],CREAM,None,22);g.of(CLOTH).lathe([(.44,.08),(.44,.30)],DARK*1.3,None,22);g.of(GLOSS).lathe([(.45,.28),(.47,.33),(.45,.46),(.38,.50),(0,.50)],PINK*1.1,None,22)
    for k in range(9):a=k*.7;blob(g,(.46*cos(a),.46*sin(a),.27-.05*(k%2)),.06,PINK*1.1,k,0,6,5)
    for k in range(6):a=k*1.05;blob(g,(.28*cos(a),.28*sin(a),.54),.06,CRIM,k,0,8,6)
@part([])
def biscuit(g):   # gingerbread, in our image
    g.of(CLOTH);c=srgb('#a8652f')
    for x,y,r,h in((0,.30,.24,.10),(0,-.08,.22,.10),(0,-.22,.19,.10)):g.cyl(r,h,c,mv(x,y,0),16,bev=.03)
    for s in(-1,1):g.cyl(.10,.09,c,mv(s*.20,.48,0),12,bev=.03);g.cyl(.11,.09,c,mv(s*.28,.02,0),12,bev=.03);g.cyl(.12,.09,c,mv(s*.15,-.42,0),12,bev=.03)
    g.of(GLOSS)
    for s in(-1,1):dot(g,s*.09,.34,.103,.028,CREAM,n=8)
    for y in(.02,-.1,-.22):dot(g,0,y,.103,.03,CRIM,n=8)
    g.tube([(-.08,.22,.10),(0,.19,.10),(.08,.22,.10)],.012,CREAM,4)
@part([('b',0,0,1.5,1.05,0,.18)])
def album(g):   # an open photo album
    g.of(CLOTH).box((0,0,.05),(3.0,2.1,.08),CRIM*.55,bev=.02)
    for s in(-1,1):g.of(CLOTH).grid(lambda a,b,s=s:((s*(1.42-1.40*(1-a if s<0 else a)) if False else (-1.42+1.40*a if s<0 else .02+1.40*a),-.98+1.96*b,.10+.07*sin(pi*(a if s>0 else 1-a))**.6),(a,b)),8,2,INK*1.6)
    for x,y,a,c in((-1.05,.45,.08,GREEN),(-.40,.42,-.06,SKY),(-.72,-.42,.03,GOLD),(.40,.45,-.05,PINK),(1.05,.42,.07,MINT),(.72,-.45,-.04,CREAM)):
        m=mv(x,y,.185)@rot('z',a);g.of(CLOTH).box((0,0,0),(.60,.72,.012),CREAM,m,bev=.002);g.box((0,.05,.008),(.50,.50,.006),c*.6,m,bev=.001);face(g,-.11,.12,.014,.15,BLUE*1.1,M=m);face(g,.12,.12,.014,.15,CRIM,M=m)
@part([('c',0,0,.42,0,2.3)])
def dummy(g):   # for practising on: somebody has drawn whiskers on it
    g.of(WOOD).cyl(.6,.14,DARK,seg=16,bev=.03);g.cyl(.09,2.2,OAK,None,10);g.box((0,0,1.35),(1.7,.13,.13),OAK*.9,bev=.03);S_=srgb('#b99a68');g.of(CLOTH)
    blob(g,(0,0,1.18),.44,S_,4,.10,16,10,(1,.8,1.15));blob(g,(0,0,2.0),.36,S_*1.05,6,.08,16,10)
    for s in(-1,1):blob(g,(s*.27,0,2.28),.13,S_,s+4,.05,9,7);blob(g,(s*.8,0,1.35),.17,S_*.9,s+8,.1,9,7);g.tube([(s*.06-.05,-.36,2.12),(s*.06+.05+s*.05,-.33,2.02)],.018,INK,4);g.tube([(s*.06+.05+s*.05,-.33,2.12),(s*.06-.05,-.36,2.02)],.018,INK,4)
    for z in(.86,1.62):g.tube(ring(14,.36 if z<1 else .30,z)*np.array([1,.85,1]),.035,DARK,5,closed=True)
    for r,c in((.26,CRIM),(.17,CREAM),(.08,CRIM)):g.lathe([(0,0),(r,0),(r,.02),(0,.02)],c,mv(0,-.33-.012*(.3-r)*10,1.18)@rot('x',pi/2+.0),16)
    q=np.random.default_rng(3)
    for k in range(9):a=q.uniform(0,6.28);g.tube([(.1*cos(a),.1*sin(a),.70),(.22*cos(a),.22*sin(a),.55)],.012,GOLD*.8,3)
@part([('b',0,0,1.05,.3,0,2.1)])
def rack(g):   # needles, blunt and otherwise
    for x in(-.95,.95):g.of(WOOD).box((x,0,1.0),(.14,.16,2.0),DARK,bev=.03);g.box((x,0,.05),(.18,.62,.10),DARK,bev=.03)
    for z in(.55,1.6):g.box((0,.02,z),(1.9,.10,.14),OAK,bev=.03)
    for k in range(5):
        M=mv(-.68+.34*k,-.10,.05)@rot('x',-.07);h=1.9-.12*(k%3);g.of(METAL).lathe([(0,0),(.02,.12),(.028,h-.2),(.035,h-.05),(.02,h),(0,h)],W(.55),M,7)
        if k%2==0:g.of(CLOTH).lathe([(.03,h-.62),(.05,h-.6),(.05,h-.32),(.03,h-.30)],[CRIM,BLUE,GOLD][k//2],M,8)
@part([('b',0,0,.62,.36,0,.42)])
def sandbag(g):
    g.of(CLOTH);blob(g,(0,0,.20),.40,srgb('#a98f64'),5,.14,14,8,(1.55,.92,.58));g.tube([(-.52,-.1,.24),(-.2,-.20,.36),(.2,-.18,.37),(.52,-.08,.24)],.014,DARK,4)
@part([('b',0,0,.55,.10,0,2.0)])
def tally(g):   # somebody has been counting the days
    M=rot('x',-.12);g.of(WOOD).box((0,.05,1.0),(1.1,.09,2.0),PALE*.9,M,bev=.03);g.of(CLOTH)
    for r_ in range(5):
        for c in range(2 if r_<4 else 1):
            x=-.36+c*.46;z=1.72-r_*.34
            for k in range(4):g.box((x+k*.075,-.0,z),(.022,.006,.22),INK,M@mv(x+k*.075,0,z)@rot('y',.06*sin(k*5+r_))@mv(-x-k*.075,0,-z),bev=.001)
            if r_*2+c<8:g.box((x+.11,-.003,z),(.36,.006,.024),INK,M@mv(x+.11,0,z)@rot('y',-.35)@mv(-x-.11,0,-z),bev=.001)
@part([])
def ghostpaw(g):   # floury footprints, one stride of them
    for s in(-1,1):
        x,y=s*.24,s*.34;g.of(CLOTH);dot(g,x,y,.008,.15,W(.80),.9,1.1,12)
        for k in(-1,0,1):dot(g,x+k*.11,y+.21-.03*abs(k),.008,.05,W(.76),n=7)

# ---- the living room at Christmas
FIR=srgb('#1f5a3c')
def spray(g,p,d,l,w,c,seg=5):   # one soft finger of needles
    p=np.array(p,float);d=np.array(d,float);d/=np.linalg.norm(d);P=[p,p+d*l*.35+(0,0,-.02*l),p+d*l*.72+(0,0,-.09*l),p+d*l+(0,0,-.20*l)];g.tube(P,[w*.55,w,w*.72,w*.08],c,seg)
@part([])
def bough(g):   # five long, pointing the way it faces
    n=9;f=lambda t:np.array([0,-5*t,-.95*t**1.7]);g.of(LEAF);q=np.random.default_rng(8)
    g.tube([f(t) for t in np.linspace(0,1,7)],[.16,.2,.22,.2,.17,.12,.02],FIR*.9,5)
    for i in range(n):
        t=.10+.84*i/(n-1);l=1.55*(1-.62*t)+.1
        for s in(-1,1):spray(g,f(t),(s*.86,-.62,-.10+.14*(i%2)),l*q.uniform(.9,1.1),.20*(1-.35*t),FIR*q.uniform(.85,1.35))
        if i%2==0:spray(g,f(t)+(0,0,.05),(0,-.8,.42),l*.55,.17*(1-.3*t),FIR*q.uniform(1.1,1.5))
@part([])
def bauble(g):   # hangs from its origin
    g.of(METAL).tube([(0,0,0),(.04,0,-.10),(0,0,-.2),(-.04,0,-.10),(0,0,0)],.018,GOLD,5);g.lathe([(0,-.36),(.12,-.36),(.12,-.2),(.09,-.18),(0,-.18)],GOLD,None,12);g.of(GLOSS+T_);blob(g,(0,0,-.86),.52,ONE,1,0,18,12)
    g.of(GLOSS).lathe([(.520,-.94),(.535,-.93),(.535,-.79),(.520,-.78)],GOLD*1.1,None,22)
@part([('c',0,0,.24,0,4.2)])
def cane(g):   # sugar stick, planted
    L=3.2+.62*(pi+.25);q=.62;g.of(GLOSS)   # two colours wound round it
    def at(t):
        t=min(max(t,0),L)
        if t<3.2:return (0,0,t),(1,0)
        a=(t-3.2)/.62;return (.62-.62*cos(a),0,3.2+.62*sin(a)),(cos(a),-sin(a))
    def ring(u,t):
        p,n=at(t);A=2*pi*u;R=.19 if 0<t<L else .19 if t<=0 else .10;return (p[0]+R*cos(A)*n[0],R*sin(A),p[2]+R*cos(A)*n[1]),(u,t)
    k=-2
    while k*q<L:g.grid(lambda u,v,k=k:ring(u,(k+v+u*2)*q),14,3,CREAM if k%2 else CRIM*1.1);k+=1
    e,n=at(L);blob(g,e,.13,CREAM,2,.0,8,6)
@part([])
def stocking(g):   # hangs from its origin, toe to the right
    P=curve([(0,0,.02),(0,0,-.7),(-.01,0,-1.35),(-.03,0,-1.80),(.10,0,-2.16),(.46,0,-2.33),(.88,0,-2.30),(1.26,0,-2.22)],34);t=np.linspace(0,1,34);R=.335+.075*np.exp(-((t-.60)/.13)**2)+.02*np.exp(-((t-.82)/.12)**2);R=R*np.sqrt(np.clip(1-np.clip((t-.86)/.142,0,1)**2,.004,1))
    with g.push(sc(1,.72,1)):   # a leg, a heel and one foot
        g.of(CLOTH+T_);g.tube(P,R,ONE,18);g.of(CLOTH);k=26;g.tube(P[k:],R[k:]+.014,CREAM*.95,18);g.tube(P[k-1:k+1],R[k-1:k+1]+.024,CREAM*.8,18)
        blob(g,(-.055,0,-1.96),.375,CREAM*.95,2,.0,20,12,(1,1.02,1))
        for h in(-.62,-.80):g.tube([(0,0,h-.05),(0,0,h+.05)],[.352,.352],CREAM*.95,18)
        g.lathe(soft([(.30,-.36),(.43,-.34),(.47,-.24),(.47,.0),(.43,.10),(.33,.12),(.30,.02)]),CREAM,None,26)
    g.tube([(-.2,.0,.08),(-.26,0,.24),(-.22,0,.36),(-.12,0,.36),(-.09,0,.24),(-.14,0,.08)],.03,CREAM*.8,6)
@part([('b',0,0,1.1,.9,0,2.2)])
def ginger(g):   # a gingerbread house with somebody's teeth in it
    B=srgb('#a5622f');g.of(CLOTH);g.box((0,0,.8),(2.0,1.6,1.6),B,bev=.05);g.prism([(-1.0,1.55),(1.0,1.55),(0,2.5)],1.6,B,rot('x',pi/2)@mv(0,0,-.8),bev=.03)
    for s in(-1,1):g.box((0,0,0),(1.52,1.95,.12),B*1.15,mv(s*.60,0,2.06)@rot('y',s*.76),bev=.04);g.of(GLOSS);[g.lathe([(0,0),(.11,.01),(.09,.08),(0,.10)],[CRIM,GREEN*1.6,GOLD,CREAM,PINK][k%5],mv(s*(.25+.32*(k//4)),-.66+.44*(k%4),2.40-.31*(k//4))@rot('y',s*.76),9) for k in range(12)];g.of(CLOTH)
    g.of(SNOW)
    for s in(-1,1):g.tube([(s*(1.22-1.22*t),-.86,1.42+1.14*t) for t in np.linspace(0,1,6)],.07,W(.9),6)
    g.box((0,-.82,.45),(.5,.06,.9),CREAM*.9,bev=.02);g.of(CLOTH).box((0,-.86,.43),(.38,.05,.78),B*.55,bev=.02);g.of(EMIT)
    for x in(-.62,.62):g.box((x,-.82,.85),(.34,.04,.38),np.array([1.,.62,.25])*1.4,bev=.01)
    g.of(SNOW)
    for x in(-.62,.62):g.box((x,-.84,.85),(.36,.05,.05),W(.9),bev=.01);g.box((x,-.84,.85),(.05,.05,.40),W(.9),bev=.01)
@part([('c',0,0,1.05,0,2.7)])
def globe(g):   # a snow globe with a very small shop in it
    g.of(WOOD).lathe([(0,0),(1.1,0),(1.12,.12),(.95,.3),(.98,.55),(.8,.62),(0,.62)],DARK,None,30);g.of(METAL).lathe([(.985,.36),(1.0,.38),(1.0,.46),(.985,.48)],GOLD,None,30);g.of(SNOW);blob(g,(0,0,.75),.86,W(.85),4,.06,18,8,(1,1,.34))
    for x,y,s in((-.35,.15,1.),(.3,.3,.8),(.05,-.35,.6)):g.of(LEAF);[g.lathe([(.26*s*(1-k*.25),.9+k*.18*s),(0,.9+(k+1.5)*.2*s)],FIR,mv(x,y,0),8) for k in range(3)]
    g.of(CLOTH).box((.12,-.02,1.1),(.42,.34,.40),CRIM,bev=.02);g.prism([(-.27,0),(.27,0),(0,.26)],.4,DARK,mv(.12,.18,1.3)@rot('x',pi/2),bev=.01);g.of(EMIT).box((.12,-.20,1.08),(.12,.02,.14),np.array([1.,.65,.3])*1.6,bev=.004)
    g.of(GLASS);blob(g,(0,0,1.62),1.02,np.array((.75,.85,.95)),1,0,26,16)
@part([('c',0,0,.5,0,2.6)])
def nutman(g):   # a small one, for the shelf
    g.of(GLOSS)
    for s in(-1,1):g.cyl(.15,.9,W(.9),mv(s*.18,0,.12),10);g.cyl(.18,.34,INK*1.5,mv(s*.18,0,.12),10);g.cyl(.09,.62,CRIM,mv(s*.44,0,1.05),8);blob(g,(s*.44,0,1.03),.11,CREAM,1,0,8,6)
    g.box((0,0,.06),(.9,.7,.12),GREEN,bev=.03);g.cyl(.36,.78,CRIM,mv(0,0,.98),16);g.cyl(.37,.10,INK*2,mv(0,0,1.06),16);g.cyl(.30,.50,srgb('#e8b48a'),mv(0,0,1.74),16);g.box((0,-.27,1.80),(.26,.10,.16),CREAM,bev=.01);g.cyl(.34,.42,INK*2,mv(0,0,2.18),16);g.cyl(.36,.07,GOLD,mv(0,0,2.2),16);g.box((0,-.24,1.62),(.46,.16,.26),W(.9),bev=.06)
    for s in(-1,1):g.box((0,-.36,1.22+.18*s),(.36,.04,.05),GOLD,bev=.01);blob(g,(s*.12,-.28,2.0),.045,INK,1,0,8,5)
# ================================================================ the meadow
@part([])
def leafy(g):   # a cloud of leaves, for the crown of a tree
    g.of(LEAF+T_);q=np.random.default_rng(31)
    for k in range(210):
        d=q.normal(size=3);d/=np.linalg.norm(d);d[2]=d[2]*.8+.12;p=d*np.array([2.1,2.1,1.35])*q.uniform(.62,1.04);broad(g,p,math.atan2(d[1],d[0])+q.uniform(-.8,.8),q.uniform(.55,.85),q.uniform(.40,.58),q.uniform(-.5,.35),ONE*q.uniform(.62,1.1),3,.25)
    blob(g,(0,0,0),1.75,ONE*.34,5,.16,12,8,(1,1,.62))
@part([],hide=.8)
def plume(g):   # pampas: a sheaf of long leaves with feather heads
    q=np.random.default_rng(12);g.of(LEAF)
    for k in range(26):a=k*2.4;r=.05*k**.6;blade(g,(r*cos(a),r*sin(a),-.1),q.uniform(1.3,2.3),.085,a,q.uniform(.5,1.1),srgb('#a98d4c')*q.uniform(.7,1.05),5)
    for k in range(7):
        a=k*2.4+.4;h=q.uniform(2.5,3.4);P=curve([(0,0,0),(.10*cos(a),.10*sin(a),h*.5),(.34*cos(a),.34*sin(a),h)],8);g.of(LEAF).tube(P,.022,srgb('#b79a58'),4);e=P[-1];g.of(CLOTH)
        for j in range(4):b=a+j*pi/4;T_x=np.array([-sin(b),cos(b),0]);U=np.array([.30*cos(a),.30*sin(a),.95]);L=1.05;V=[e-U*.12]+[e+U*L*t+T_x*s*.17*sin(min(1,t*1.15+.08)*pi)**.7 for t in(.2,.45,.7,.9) for s in(-1,1)]+[e+U*L*1.08];F=[[0,1,2]]+[[1+2*i,3+2*i,4+2*i,2+2*i] for i in range(3)]+[[7,9,8]];uv=[[(0,0)]*len(f) for f in F];g.add(V,F+[f[::-1] for f in F],uv+uv,srgb('#f3e3c4')*(.9+.1*(j%2)),True)
@part([('c',0,0,.55,0,.8)])
def apple(g):g.of(GLOSS+T_).lathe([(0,.10),(.16,.03),(.40,.05),(.68,.34),(.76,.72),(.66,1.06),(.42,1.22),(.16,1.18),(0,1.02)],ONE,None,26);g.of(WOOD).tube(curve([(0,0,1.0),(.03,0,1.25),(.12,0,1.45)],7),.035,DARK*.5,5);g.of(LEAF);broad(g,(.05,0,1.28),.5,.7,.34,.5,LEAFG,5)
@part([('b',0,0,1.2,1.2,0,.30)])
def bread(g):pillow(g.of(CLOTH),(0,0,.15),(2.3,2.3,.30),srgb('#f0dcb0'),6.,28,8);g.of(GLOSS);pillow(g,(0,0,.15),(2.42,2.42,.24),srgb('#a4672c'),6.,28,8)
@part([('c',0,0,.16,0,1.1)])
def stake(g):   # a tent peg with a turn of string
    g.of(WOOD).lathe([(0,-.3),(.06,-.2),(.13,.7),(.15,.95),(.10,1.05),(0,1.06)],PALE,rot('x',.16),12);g.of(CLOTH);[g.tube(ring(12,.15,.62+.05*k),.03,CREAM*.8,4,rot('x',.16),closed=True) for k in range(3)]
