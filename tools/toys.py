"""The toys that get looked at most, modelled again and dressed in the artwork from paint.mjs. They take the place of the plain ones in wkit."""
import json,os
from wkit import *
PAINT,FOIL=11,12   # painted, and painted on brass
_J=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'paint.json')));SW,SH=_J['size']
def uv(n,a=.5,b=.5,sub=(0,0,1,1)):
    x,y,w,h=_J['tiles'][n];a=sub[0]+(sub[2]-sub[0])*a;b=sub[1]+(sub[3]-sub[1])*b;i=2.;return ((x+i+(w-2*i)*a)/SW,1-(y+h-i-(h-2*i)*b)/SH)
def multi(g,V,F,U,C,M=None,N=None):
    """faces that share corners but not what they are made of: C holds (surface, colour) for each"""
    V=np.asarray(V,float);m=g.M[-1] if M is None else g.M[-1]@M;V=V@m[:3,:3].T+m[:3,3]
    if N is not None:
        N=np.asarray(N,float)@m[:3,:3].T;N/=np.linalg.norm(N,axis=1)[:,None];g.nrm=getattr(g,'nrm',{});g.nrm.update({g.n+i:v for i,v in enumerate(N)})   # exact, so that flat sides stay flat
    for f,u,(k,c) in zip(F,U,C):g.f.append([i+g.n for i in f]);g.uv.append(u);g.c.append(np.r_[np.asarray(c,float)[:3],k]);g.sm.append(True)
    g.v.append(V);g.n+=len(V)
AX={'-y':((1,0,0),(0,0,1),(0,-1,0)),'+y':((-1,0,0),(0,0,1),(0,1,0)),'+x':((0,1,0),(0,0,1),(1,0,0)),'-x':((0,-1,0),(0,0,1),(-1,0,0)),'+z':((1,0,0),(0,1,0),(0,0,1)),'-z':((1,0,0),(0,-1,0),(0,0,-1))}
def rbox(g,c,size,r,skin,rest,seg=2,M=None,tone=None):
    """a box with truly round edges. skin: {'-y':(surface, colour, picture, part of it)}; rest: (surface, colour) for the other sides"""
    H=np.array(size,float)/2;r=min(r,*(H*.98));V=[];Nn=[];ix={};F=[];U=[];C=[];tn=[math.tan(pi/4*k/seg) for k in range(seg+1)]
    def vert(p):
        k=tuple(np.round(p,5))
        if k not in ix:ix[k]=len(V);V.append(p);Nn.append(p-np.clip(p,-(H-r),H-r))
        return ix[k]
    for d,(e1,e2,e3) in AX.items():
        e1,e2,e3=map(np.array,(e1,e2,e3));h1,h2,h3=[float(np.abs(H@e)) for e in(e1,e2,e3)];L=lambda h:[-(h-r)-r*t for t in tn[::-1]]+[(h-r)+r*t for t in tn];A,B=L(h1),L(h2);s=skin.get(d,rest);k,col=s[0],s[1];pic=s[2] if len(s)>2 else None;sub=s[3] if len(s)>3 else (0,0,1,1);G=[]
        for a in A:
            row=[]
            for b in B:q=e1*a+e2*b+e3*h3;i=np.clip(q,-(H-r),H-r);v=q-i;row.append((i+r*v/np.linalg.norm(v)))
            G.append(row)
        def UV(p):x=float(p@e1);y=float(p@e2);return uv(pic,min(1,max(0,(x/h1+1)/2)),min(1,max(0,(y/h2+1)/2)),sub) if pic else (x*.5+h3,y*.5)
        for i in range(len(A)-1):
            for j in range(len(B)-1):q=[G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]];F.append([vert(p) for p in q]);U.append([UV(p) for p in q]);C.append((k,col))
    multi(g,np.array(V)+np.array(c),F,U,C,M,Nn)
def pan(g,n,f,nu=1,nv=1,col=ONE,M=None,sub=(0,0,1,1)):g.grid(lambda a,b:(f(a,b),uv(n,a,b,sub)),nu,nv,col,M,us=1.)
def turn(g,n,prof,seg=36,col=ONE,M=None,reps=1,sub=(0,0,1,1)):
    """a turned shape with a picture wrapped round it"""
    P=np.array(prof,float);m=len(P);L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];L/=L[-1];V=[(r*cos(k*2*pi/seg),r*sin(k*2*pi/seg),z) for k in range(seg) for r,z in P];F=[];U=[];w=seg//reps
    for k in range(seg):
        e=(k+1)%seg;a=(k%w)/w;b=a+1/w
        for i in range(m-1):F.append([k*m+i,e*m+i,e*m+i+1,k*m+i+1]);U.append([uv(n,a,L[i],sub),uv(n,b,L[i],sub),uv(n,b,L[i+1],sub),uv(n,a,L[i+1],sub)])
    g.add(V,F,U,col,True,M)
def disc(g,n,r,z,col=ONE,M=None,seg=32,dome=0.,rings=3,sub=(0,0,1,1)):
    V=[(0,0,z+dome)];U0=[uv(n,.5,.5,sub)]
    for j in range(1,rings+1):
        q=j/rings
        for k in range(seg):t=k*2*pi/seg;V.append((r*q*cos(t),r*q*sin(t),z+dome*(1-q*q)));U0.append(uv(n,.5+.5*q*cos(t),.5+.5*q*sin(t),sub))
    F=[[0,1+k,1+(k+1)%seg] for k in range(seg)]+[[1+(j-1)*seg+k,1+j*seg+k,1+j*seg+(k+1)%seg,1+(j-1)*seg+(k+1)%seg] for j in range(1,rings) for k in range(seg)];g.add(V,F,[[U0[i] for i in f] for f in F],col,True,M)
def band(g,P,side,w,M=None,col=ONE,t=.014,pic='ribbon',notch=False):
    """a length of ribbon along P, as wide as w in the direction of side, with two sides to it"""
    P=np.array(P,float);S=np.array(side,float);S/=np.linalg.norm(S);T=np.gradient(P,axis=0);N=np.cross(T,S);N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];L/=max(L[-1],1e-6);n=len(P);X=(-.5,0,.5)
    for sg in(1,-1):
        V=[];F=[];U=[]
        for i in range(n):
            for x in X:V.append(P[i]+S*x*w+N[i]*t*sg*.5+(T[i]*(-1.1 if x==0 else 0) if notch and i==n-1 else 0))
        for i in range(n-1):
            for j in range(2):q=[i*3+j,i*3+j+1,(i+1)*3+j+1,(i+1)*3+j];u=[(X[j]+.5,L[i]),(X[j+1]+.5,L[i]),(X[j+1]+.5,L[i+1]),(X[j]+.5,L[i+1])];q,u=(q[::-1],u[::-1]) if sg>0 else (q,u);F.append(q);U.append([uv(pic,*a) for a in u])
        g.add(V,F,U,col,True,M)
MADE=set()   # these keep a much plainer version for far away
def toy(f):
    MADE.add(f.__name__)
    g=S();f(g);old=PARTS.get(f.__name__,(None,[],{}));PARTS[f.__name__]=(g,old[1],old[2]);return f
PT=PAINT+T_;plain=lambda k:(GLOSS+T_,W(k))
# ---------------------------------------------------------------- blocks
def cube(g,s,a):
    q=dict(zip(('-y','+x','+y','-x','+z'),a));rbox(g,(0,0,s/2),(s,s,s),.055*s,{d:(PT,ONE,'b_'+n) for d,n in q.items()},(WOOD,PALE),3)
@toy
def block(g):cube(g,1.12,['A','heart','B','moon','duck'])
@toy
def block2(g):cube(g,1.12,['H','sun','E','ship','C'])
@toy
def bigblock(g):cube(g,2.24,['star','B','bear','S','rocket'])
# ---------------------------------------------------------------- books
def bound(g,w,d,t,n,wide=False):
    """a book on its back: spine to the left, head away from you"""
    cl=(CLOTH+T_,W(.80));top=(PT,ONE,'k_'+n) if not wide else cl;b=.075;i='moon bear tree atlas'.split().index(n)
    rbox(g,(.02,0,t-b/2),(w-.04,d,b),.032,{'+z':top},cl,2);rbox(g,(.02,0,b/2),(w-.04,d,b),.032,{},cl,2)
    if wide:g.of(PT);pan(g,'k_'+n,lambda a,q:((a-.5)*d*.70+.04,(q-.5)*d*.94,t+.003))
    rib=lambda v:max(0,1-abs(v-.075)/.02)+max(0,1-abs(v-.23)/.02)+max(0,1-abs(v-.77)/.02)+max(0,1-abs(v-.925)/.02);R_=sorted([0,.05,.075,.10,.205,.23,.255,.35,.5,.65,.745,.77,.795,.90,.925,.95,1.]);m=8;V=[];F=[];U=[]
    for v in R_:   # the spine, rounded, with its raised cords
        for k in range(m+1):a=pi*(k/m-.5);r=.11+.030*rib(v);V.append((-w/2+.045-r*cos(a),(v-.5)*(d-.02),t/2+(t/2-.004+.012*rib(v))*sin(a)))
    for j in range(len(R_)-1):
        for k in range(m):q=[j*(m+1)+k,j*(m+1)+k+1,(j+1)*(m+1)+k+1,(j+1)*(m+1)+k];F.append(q);U.append([uv('s_%d'%i,k/m,R_[j]),uv('s_%d'%i,(k+1)/m,R_[j]),uv('s_%d'%i,(k+1)/m,R_[j+1]),uv('s_%d'%i,k/m,R_[j+1])])
    g.of(PT).add(V,F,U,ONE,True);g.of(PAINT);z0,z1=b-.01,t-b+.01;x1=w/2-.075;y1=d/2-.075;hollow=lambda a:x1-.055*(1-(2*a-1)**2)
    pan(g,'pages',lambda a,q:(hollow(1-a),(q-.5)*2*y1,z0+(z1-z0)*(1-a)),6,1)
    for s in(-1,1):pan(g,'pages',lambda a,q,s=s:(-w/2+.05+(hollow(a)+w/2-.05)*(q if s<0 else 1-q),s*y1,z0+(z1-z0)*a),6,1)
    g.of(METAL)
    for s in(-1,1):   # brass corners
        for z in(t-.004,):g.prism([(w/2-.30,s*(d/2+.006)),(w/2+.006,s*(d/2+.006)),(w/2+.006,s*(d/2-.30))][::(-1 if s>0 else 1)],.016,GOLD*.8,mv(0,0,z-.004),bev=.005)
        g.box((w/2-.147,s*(d/2+.004),t-b/2),(.306,.014,b+.01),GOLD*.8,bev=.004);g.box((w/2+.004,s*(d/2-.147),t-b/2),(.014,.306,b+.01),GOLD*.8,bev=.004)
    band(g.of(CLOTH),curve([(-.2,-y1+.1,t*.55),(-.2,-d/2-.02,t*.55),(-.18,-d/2-.10,t*.22),(-.16,-d/2-.16,.02),(-.12,-d/2-.34,.012)],10),(1,0,0),.075,col=CRIM,notch=True)
@toy
def book(g):bound(g,1.95,2.6,.42,'tree')
@toy
def thinbook(g):bound(g,1.95,2.6,.28,'moon')
@toy
def bookup(g):
    M=np.eye(4);M[:3,:3]=np.array([[0,0,1],[1,0,0],[0,1,0]],float);M[:3,3]=(-.23,0,.965)
    with g.push(M):bound(g,2.5,1.93,.46,'bear',True)
# ---------------------------------------------------------------- presents
def bow(g,z,k=1.,a0=.35):
    g.of(PAINT)
    for a,s in((a0,1.),(a0+pi,1.),(a0+1.25,.72),(a0+1.25+pi,.72)):band(g,curve([(.02,0,0),(.20*s,0,.20*s),(.46*s,0,.27*s),(.60*s,0,.15*s),(.42*s,0,.045),(.04,0,.025)],15),(0,1,0),.20,mv(0,0,z)@rot('z',a)@sc(k))
    for a in(a0+.62,a0+pi-.5):band(g,curve([(.03,0,.03),(.24,0,.07),(.46,.03,.028),(.60,.02,.016)],10),(0,1,0),.17,mv(0,0,z)@rot('z',a)@sc(k),notch=True)
    g.of(GLOSS);pillow(g,(0,0,z+.055*k),(.19*k,.21*k,.13*k),GOLD*1.05,3.,14,8)
def parcel(g,w,d,h,lid,pic,sc_):
    u=lambda a,b,o=.1:(0,o,min(1,a/sc_),min(1,o+b/sc_));lw,ld=w+.10,d+.10;z=h-lid
    rbox(g,(0,0,z/2+.01),(w,d,z),.03,{'-y':(PT,ONE,pic,u(w,z)),'+y':(PT,ONE,pic,u(w,z)),'+x':(PT,ONE,pic,u(d,z)),'-x':(PT,ONE,pic,u(d,z))},(CLOTH+T_,W(.7)),2)
    rbox(g,(0,0,h-lid/2),(lw,ld,lid),.028,{'+z':(PT,W(.95),pic,u(lw,ld,0)),'-y':(PT,W(.95),pic,u(lw,lid,.4)),'+y':(PT,W(.95),pic,u(lw,lid,.4)),'+x':(PT,W(.95),pic,u(ld,lid,.4)),'-x':(PT,W(.95),pic,u(ld,lid,.4))},(CLOTH+T_,W(.7)),2)
    g.of(PAINT)
    for L,l,S_,M in((w/2,lw/2,(0,1,0),None),(d/2,ld/2,(0,1,0),rot('z',pi/2))):
        q=[(L+.012,.02),(L+.012,z*.5),(L+.012,z-.02),(l+.008,z+.03),(l+.012,h-.05),(l-.03,h+.010),(l*.5,h+.012)];P=[(-x,0,y) for x,y in q]+[(0,0,h+.012)]+[(x,0,y) for x,y in q[::-1]];band(g,P,S_,.19,M,t=.012)
    bow(g,h+.012,min(1.,.62*min(w,d)/.72))
    g.of(CLOTH).box((0,0,0),(.34,.20,.010),CREAM,mv(w*.27,-d*.27,h+.02)@rot('z',.5),bev=.004);g.tube(curve([(w*.27-.13,-d*.27-.07,h+.03),(w*.12,-d*.14,h+.05),(.02,0,h+.07)],8),.008,CRIM,4)
@toy
def gift(g):parcel(g,1.16,1.16,1.18,.22,'wrapstar',1.26)
@toy
def giftflat(g):parcel(g,2.40,1.80,.78,.18,'wrapbear',2.5)
# ---------------------------------------------------------------- round things
@toy
def ball(g):
    r=.62;n=6
    for k in range(n):
        g.of(PAINT+(T_ if k%2==0 else 0));a0=k*2*pi/n
        def f(a,b):t=a0+a*2*pi/n;p=(b-.5)*pi*.996;q=r*(1-.022*max(0,1-min(a,1-a)*2/.10));return (q*cos(t)*cos(p),q*sin(t)*cos(p),r+q*sin(p))
        g.grid(lambda a,b:(f(a,b),uv('gore',a,b)),10,18,ONE if k%2==0 else CREAM,us=1.)
    for z,s in((2*r-.004,1),(.004,-1)):g.of(GLOSS).lathe([(0,0),(.13,0),(.12,.022),(.05,.030),(0,.030)][::1],CRIM,mv(0,0,z)@(np.eye(4) if s>0 else rot('x',pi)),24)
@toy
def rings(g):
    g.of(WOOD).lathe(soft([(0,.0),(.56,0),(.80,.05),(.80,.12),(.70,.16),(0,.16)]),PALE,None,36);g.lathe([(.075,.1),(.07,1.55)],PALE,None,16);z=.165
    for k,c in enumerate((CRIM,ORNG,GOLD,GREEN,BLUE)):
        r=.70-.092*k;h=.262;a=np.linspace(-pi/2,pi/2,11);x=.012*sin(k*2.1);y=.012*cos(k*3.3);g.of(GLOSS).lathe([(.08,z+.02)]+[(r-.125+.125*cos(t),z+h/2+(h/2-.004)*sin(t)) for t in a]+[(.08,z+h-.02)],c,mv(x,y,0),40);z+=h
        g.of(GLOSS).lathe([(r+.001,z-h/2-.018),(r+.005,z-h/2),(r+.001,z-h/2+.018)],CREAM,mv(x,y,0),40)
    g.of(GLOSS).lathe(soft([(.10,z-.02),(.16,z+.05),(.205,z+.15),(.16,z+.25),(0,z+.30)]),CRIM,None,28)
@toy
def top(g):
    with g.push(rot('x',.33)@mv(0,0,.02)):
        g.of(METAL).lathe([(0,0),(.022,.03),(.045,.09),(.06,.10)],W(.55),None,16);turn(g.of(PT),'topband',[(.06,.10),(.20,.20),(.40,.35),(.57,.49),(.645,.57)],48);g.of(METAL).lathe(soft([(.645,.57),(.682,.59),(.682,.635),(.645,.655)]),GOLD*.8,None,48)
        turn(g.of(PT),'topband',[(.645,.655),(.60,.705),(.46,.775),(.28,.835)],48,W(.9),None,2,(0,.62,1,1));g.of(GLOSS).lathe(soft([(.28,.835),(.25,.875),(.12,.905),(.055,.93)]),CRIM,None,30);g.of(METAL).lathe([(.034,.92),(.034,1.13)],W(.6),None,14)
        for k in range(7):g.lathe([(.034,.945+k*.026),(.044,.953+k*.026),(.034,.961+k*.026)],W(.5),None,14)
        g.of(WOOD).lathe(soft([(.034,1.12),(.085,1.14),(.105,1.20),(.075,1.27),(.045,1.29)]),PALE,None,20);g.of(GLOSS).lathe(soft([(.045,1.285),(.075,1.31),(.06,1.355),(0,1.37)]),CRIM,None,20)
@toy
def drum(g):
    turn(g.of(PT),'drum',[(.80,.10),(.806,.30),(.808,.52),(.806,.75),(.80,.96)],48)
    for z in(.0,.925):g.of(GLOSS+T_).lathe(soft([(.79,z),(.875,z+.012),(.885,z+.06),(.875,z+.125),(.80,z+.135)]),W(.42),None,48);g.of(METAL).lathe([(.886,z+.045),(.897,z+.062),(.886,z+.080)],GOLD*.8,None,48)
    g.of(CLOTH).lathe([(.80,1.050),(.775,1.072),(.755,1.064)],CREAM*.9,None,40);disc(g.of(PAINT),'head',.76,1.062,dome=.010,seg=40);disc(g.of(CLOTH),'head',.70,.012,M=rot('x',pi)@mv(0,0,-.03)) if 0 else None
    n=12
    for k in range(n):
        a=k*2*pi/n;b=a+pi/n;p=lambda t,z,r=.852:(r*cos(t),r*sin(t),z);g.of(CLOTH).tube([p(a,.10),p(a+(b-a)*.5,.53,.838),p(b,.96),p(b+(b-a)*.5,.53,.838),p(a+2*pi/n,.10)],.017,CREAM*.95,5)
        with g.push(rot('z',b)@mv(.846,0,.60)):g.of(CLOTH).prism([(-.05,.10),(-.034,-.10),(.034,-.10),(.05,.10)],.026,DARK*.55,rot('z',pi/2)@rot('x',pi/2)@mv(0,0,-.013),bev=.006)
def reel(g,r,h,cap,n,seg):
    g.of(WOOD).lathe(soft([(0,0),(r*.93,0),(r,cap*.22),(r,cap*.72),(r*.90,cap),(r*.5,cap*1.04)]),PALE,None,seg);z=h-cap;g.lathe(soft([(r*.5,z-cap*.04),(r*.90,z),(r,z+cap*.28),(r,z+cap*.78),(r*.93,h-.004),(r*.86,h)]),PALE,None,seg);disc(g.of(PAINT),'spoolcap',r*.87,h,seg=seg)
    p=[(r*.45,cap*.9)];H=z-cap
    for i in range(n):
        q=(i+.5)/n;b=r*(.80+.055*sin(q*pi)+.012*sin(i*2.3));w=H/n;y=cap+H*i/n;p+=[(b-.18*w,y+w*.06),(b+.16*w,y+w*.28),(b+.24*w,y+w*.5),(b+.16*w,y+w*.72),(b-.18*w,y+w*.94)]
    g.of(CLOTH+T_).lathe(p+[(r*.45,z+cap*.1)],ONE,None,seg);b=r*.87;t=np.linspace(0,1,26);g.tube(np.stack([b*np.cos(t*4.2),b*np.sin(t*4.2),cap+H*(.18+.62*t)],1),r*.020,W(1.12),5)
    e=4.2;g.tube(curve([(b*cos(e),b*sin(e),cap+H*.80),(r*1.02*cos(e+.25),r*1.02*sin(e+.25),cap+H*.55),(r*1.06*cos(e+.35),r*1.06*sin(e+.35),cap*.6),(r*1.12*cos(e+.5),r*1.12*sin(e+.5),.02),(r*1.5*cos(e+.8),r*1.5*sin(e+.8),.018),(r*1.55*cos(e+1.2),r*1.55*sin(e+1.2),.018)],18),r*.020,W(1.12),5)
@toy
def spool(g):reel(g,.44,.92,.12,9,24)
@toy
def bigspool(g):reel(g,1.05,2.10,.24,15,36)
# ---------------------------------------------------------------- crates
@toy
def crate(g):
    s=1.3;q=np.random.default_rng(12);g.of(WOOD).box((0,0,s/2),(s*.92,s*.92,s*.94),DARK*.45,bev=.01)
    for a in range(4):
        m=rot('z',a*pi/2);pic='crate1' if a%2==0 else 'crate2'
        for i in range(4):x=q.uniform(-.008,.008);rbox(g,(x,-s/2+.012+q.uniform(-.008,.004),s*(.125+.25*i)),(s*.97,.055,s*.242),.014,{'-y':(PAINT,W(q.uniform(.92,1.05)),pic,(0,i/4,1,(i+1)/4))},(WOOD,OAK*.8),1,m@mv(0,0,s*(.125+.25*i))@rot('y',q.uniform(-.008,.008))@mv(0,0,-s*(.125+.25*i)))
        for z in(.062,.938):rbox(g,(0,-s/2-.036,s*z),(s*1.0,.05,s*.115),.014,{},(WOOD,OAK*.72*q.uniform(.92,1.06)),1,m)
        rbox(g,(-s*.485,-s/2+.02,s/2),(s*.12,s*.12,s*1.0),.02,{},(WOOD,OAK*.66*q.uniform(.92,1.08)),1,m);g.of(METAL)
        for z in(.062,.938):
            for x in(-.40,.40,0):g.lathe([(.020,0),(.016,.010),(0,.013)],W(.30),m@mv(x*s,-s/2-.060,z*s)@rot('x',pi/2),8)
            g.box((-s*.525,-s/2-.036,s*z),(s*.17,.062,s*.075),W(.16),m,bev=.008);g.box((-s*.548,-s/2+.05,s*z),(.03,s*.14,s*.075),W(.16),m,bev=.008)
    for i in range(4):rbox(g,(q.uniform(-.008,.008),s*(-.375+.25*i),s+.004),(s*1.03,s*.243,.05),.014,{},(WOOD,OAK*q.uniform(.80,1.04)),1)
    for a in(0,pi):g.of(CLOTH).tube(curve([(-.20,-s/2-.03,.86),(-.17,-s/2-.10,.80),(0,-s/2-.13,.735),(.17,-s/2-.10,.80),(.20,-s/2-.03,.86)],14),.024,PALE*.8,7,M=rot('z',a+pi/2));[g.lathe(soft([(0,0),(.042,.0),(.042,.03),(0,.045)]),PALE*.62,rot('z',a+pi/2)@mv(x,-s/2-.016,.86)@rot('x',pi/2),12) for x in(-.20,.20)]
# ---------------------------------------------------------------- tin things
@toy
def car(g):
    Y=np.array([-1.40,-1.36,-1.24,-1.0,-.76,-.58,-.44,-.30,-.05,.25,.52,.74,.94,1.12,1.28,1.37,1.40]);T=np.array([.56,.66,.755,.80,.825,.85,.98,1.17,1.235,1.245,1.225,1.15,1.02,.90,.80,.69,.56]);X=np.array([.32,.39,.44,.475,.51,.54,.56,.575,.585,.585,.58,.57,.55,.52,.47,.41,.34]);z0=.24;R_=[];side=[]
    for y,t,w in zip(Y,T,X):
        b=min(.64,t-.10);h=[(w*.90,z0),(w,z0+.07),(w*1.01,z0+(b-z0)*.55),(w,b),(w*.93,b+(t-b)*.40),(w*.86,b+(t-b)*.72),(w*.72,b+(t-b)*.93),(w*.38,t),(0,t+.008)];R_+=[(x,y,z) for x,z in h]+[(-x,y,z) for x,z in h[-2::-1]]
    m=17;n=len(Y);F=[];U=[];q=lambda i,j:uv('carside',(R_[i*m+j][1]+1.4)/2.8,min(1,(R_[i*m+j][2]-.2)/1.05))
    for i in range(n-1):
        for j in range(m-1):f=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)];F.append([a*m+b for a,b in f]);U.append([q(a,b) for a,b in f])
    g.of(PT).add(R_,F,U,ONE,True);P0=R_[:m];g.add([(x,y-.002,z) for x,y,z in P0],[list(range(m))],[[uv('carfront',.5+x/.86,min(1,(z-.20)/.42)) for x,y,z in P0]],ONE,False);P1=R_[-m:];g.of(GLOSS+T_).add(P1,[list(range(m))[::-1]],[[(x,z) for x,y,z in P1[::-1]]],W(.8),False)
    g.of(GLOSS).box((0,0,.235),(.98,2.60,.05),INK,bev=.02);sb=(1.24/3-.052,1-.66-.155,1.24/3+.052,1-.66+.155);pan(g.of(PT),'carside',lambda a,b:(-.592,.03-.26*0+(.5-a)*.29+(1.24/3*2.8-1.4)-.03,.2+(sb[1]+(sb[3]-sb[1])*b)*1.05),1,1,sub=sb)
    for a in np.linspace(0,1,2):pass
    g.of(GLOSS)   # windscreens
    for M,w,y0,z1,y1,z2 in((None,.50,-.575,.875,-.335,1.15),):g.add([(-w,y0,z1),(w,y0,z1),(w*.86,y1,z2),(-w*.86,y1,z2)],[[0,1,2,3]],[[(0,0)]*4],SKY*.22,False,mv(0,-.012,.012));g.of(METAL).tube([(0,y0-.02,z1+.01),(0,y1-.02,z2+.012)],.012,W(.6),6)
    for sx in(-1,1):
        for y in(-.86,.86):
            def fen(a,b,y=y,sx=sx):t=pi*(1.08-1.16*a);r=.415+.035*sin(pi*b);x=.47+.30*b;return (sx*x,y+r*1.04*cos(t),.335+r*sin(t))
            g.of(GLOSS+T_).grid(lambda a,b:((fen(a,b) if sx<0 else fen(1-a,b)),(a,b)),14,5,W(.36));g.grid(lambda a,b:((lambda p:(p[0],p[1]*1.0,p[2]-.012))(fen(1-a,b) if sx<0 else fen(a,b)),(a,b)),14,2,W(.10))
            M=mv(sx*.615,y,.335)@rot('y',pi/2*sx);t=np.linspace(-pi*.5,pi*.5,9);g.of(CLOTH).lathe([(.20,-.10)]+[(.245+.09*cos(a),.085*sin(a)) for a in t]+[(.20,.10)],INK*.9,M,28);g.of(GLOSS).lathe(soft([(.215,.045),(.20,.075),(.13,.055),(.07,.075)]),CREAM,M,24);g.of(METAL).lathe(soft([(.085,.07),(.075,.11),(.035,.125),(0,.127)]),W(.55),M,18)
            for k in range(5):g.of(GLOSS).box((.125,0,.066),(.07,.030,.012),CRIM,M@rot('z',k*2*pi/5),bev=.004)
        g.of(GLOSS+T_).box((sx*.62,0,.235),(.26,1.05,.035),W(.34),bev=.012)
        g.of(METAL).lathe(soft([(0,-.13),(.06,-.12),(.105,-.03),(.112,.03),(.095,.035)]),W(.62),mv(sx*.40,-1.36,.66)@rot('x',pi/2),20);g.of(EMIT).lathe([(0,.030),(.095,.028),(.098,.02)][::-1],np.array([1.,.8,.45])*.30,mv(sx*.40,-1.36,.66)@rot('x',pi/2),16)
        g.of(GLOSS).lathe([(.045,0),(.04,.03),(0,.04)],CRIM*1.2,mv(sx*.30,1.385,.52)@rot('x',-pi/2),12)
    g.of(METAL)
    for y,s in((-1.49,-1),(1.47,1)):g.tube(curve([(-.62,y-s*.12,.34),(-.45,y,.34),(0,y+s*.02,.34),(.45,y,.34),(.62,y-s*.12,.34)],14),.034,W(.6),8);[g.box((x,y-s*.06,.34),(.04,.14,.05),W(.4),bev=.01) for x in(-.3,.3)]
    M=mv(0,1.36,.74)@rot('x',-pi/2-.25);g.lathe([(.030,-.05),(.030,.19)],GOLD*.8,M,10)   # the key in its back
    for s in(-1,1):g.tube([(s*(.10+.085*cos(t)),0,.26+.075*sin(t)) for t in np.linspace(0,2*pi,14,endpoint=False)],.022,GOLD*.8,6,M=M,closed=True)
@toy
def plane(g):
    turn(g.of(GLOSS+T_),'tail',[(.05,1.42),(.13,1.2),(.24,.75),(.345,.2),(.375,-.3),(.36,-.75),(.33,-.95)][::-1],28,ONE,rot('x',-pi/2)@rot('z',pi/2)@mv(0,0,0)) if 0 else g.of(GLOSS+T_).lathe([(.33,-.95),(.36,-.75),(.375,-.3),(.345,.2),(.24,.75),(.13,1.2),(.05,1.42),(0,1.44)],ONE,rot('x',-pi/2),28)
    g.of(METAL).lathe(soft([(0,-1.20),(.12,-1.20),(.29,-1.12),(.355,-.98),(.35,-.90)]),W(.55),rot('x',-pi/2),28);g.of(GLOSS)
    for k in range(7):a=k*2*pi/7;g.lathe([(.05,0),(.05,.05),(0,.06)],INK,rot('x',pi/2)@mv(.19*cos(a),.19*sin(a),1.13),10)
    for z,w in((-.20,3.1),(.64,3.5)):rbox(g,(0,-.38,z),(w,.80,.075),.034,{'+z':(PT,ONE,'wing'),'-z':(PT,ONE,'wing')},(GLOSS+T_,W(.9)),2)
    g.of(WOOD)
    for x in(-1.25,-.42,.42,1.25):
        for y in(-.62,-.14):g.tube([(x,y,-.17),(x,y+.04,.61)],.022,PALE,6)
    g.of(METAL)
    for s in(-1,1):
        for a,b in((-.17,.61),(.61,-.17)):g.tube([(s*.42,-.38,a),(s*1.25,-.36,b)],.007,W(.5),4)
        g.tube([(s*.20,-.55,-.28),(s*.42,-.60,-.62)],.022,W(.35),6);g.of(CLOTH).lathe([(.05,-.05)]+[(.105+.045*cos(a),.045*sin(a)) for a in np.linspace(-pi/2,pi/2,7)]+[(.05,.05)],INK,mv(s*.46,-.60,-.66)@rot('y',pi/2),18);g.of(GLOSS).lathe([(.10,.03),(.05,.055),(0,.058)],CRIM,mv(s*.46,-.60,-.66)@rot('y',pi/2*s),14);g.of(METAL)
    rbox(g,(0,1.18,.10),(1.30,.42,.05),.022,{},(GLOSS+T_,ONE),2);rbox(g,(0,1.24,.40),(.05,.46,.60),.022,{'+x':(PT,ONE,'tail'),'-x':(PT,ONE,'tail')},(GLOSS+T_,ONE),2)
    g.of(WOOD)   # the airscrew
    for s in(0,pi):g.grid(lambda a,b:((lambda r,w:((b-.5)*w*cos(.5),-1.235+(b-.5)*w*sin(.5)+.0,r))(.05+.62*a,.05+.16*sin(pi*min(1,a*1.05))**.7),(a,b)),8,3,DARK,rot('y',s));g.grid(lambda a,b:((lambda r,w:((.5-b)*w*cos(.5),-1.215+(.5-b)*w*sin(.5),r))(.05+.62*a,.05+.16*sin(pi*min(1,a*1.05))**.7),(a,b)),8,3,DARK,rot('y',s))
    g.of(METAL).lathe(soft([(0,0),(.09,0),(.075,.08),(0,.13)]),GOLD*.8,mv(0,-1.19,0)@rot('x',pi/2),16);F_=srgb('#a9703f');g.of(CLOTH)   # and somebody flying it
    blob(g,(0,.16,.50),.19,F_,3,.02,16,11,(1.05,1,.95));blob(g,(0,.02,.46),.09,srgb('#e6c9a0'),3,.0,12,8,(1.1,.8,.8));[blob(g,(s*.14,.18,.64),.07,F_,3,0,10,8,(1,.6,1)) for s in(-1,1)];g.of(GLOSS);blob(g,(0,-.055,.485),.030,INK,3,0,9,6);[blob(g,(s*.075,-.005,.545),.022,INK,3,0,8,6) for s in(-1,1)];g.of(CLOTH).tube([(.17*cos(t),.17+.14*sin(t),.345) for t in np.linspace(0,2*pi,18,endpoint=False)],.045,CRIM,7,closed=True);band(g,curve([(.08,.30,.36),(.12,.50,.42),(.05,.75,.38),(.14,1.0,.46)],12),(0,0,1),.10,col=CRIM)
# ---------------------------------------------------------------- cloth, paper and card
@toy
def kite(g):
    def f(a,b,k=1):z=-1.2+2.8*b;w=.9*(1-abs(z-.4)/(1.2 if z>.4 else 1.6));x=(2*a-1)*w;return (x,.10*(1-(abs(x)/.9)**1.5)-.05,z)
    g.of(PT);n=14
    for s in(1,-1):
        def h(a,b):p=f(a if s>0 else 1-a,b);return ((p[0],p[1]-.006*s,p[2]),uv('kite',.5+p[0]/1.8,b))
        g.grid(h,8,n,ONE if s>0 else W(.8),us=1.)
    g.of(WOOD).tube([(0,.065,1.66),(0,.07,.4),(0,.065,-1.26)],.024,PALE,6);g.tube(curve([(-.94,-.035,.4),(-.5,.035,.4),(0,.075,.4),(.5,.035,.4),(.94,-.035,.4)],12),.022,PALE,6);P=curve([(0,0,-1.2),(.3,.1,-1.9),(-.2,.0,-2.7),(.25,.1,-3.5)],26);g.of(CLOTH).tube(P,.016,CREAM,5)
    for i,k in enumerate((5,10,15,20,25)):
        p=P[k];c=[CRIM,GOLD,BLUE,CREAM,GREEN][i]
        for s in(-1,1):band(g.of(CLOTH),curve([(0,0,0),(s*.12,.02,.10),(s*.26,0,.06),(s*.25,-.02,-.08),(s*.10,0,-.05),(0,0,0)],10),(0,1,0),.13,mv(*p)@rot('y',.3*sin(k)),col=c)
        blob(g,tuple(p),.045,c*.8,1,0,8,6)
@toy
def banner(g):
    g.of(WOOD).cyl(.05,1.9,DARK,mv(-.95,0,0)@rot('y',pi/2),12);g.of(METAL);[g.lathe(soft([(.0,-.02),(.06,0),(.095,.07),(.06,.14),(0,.17)]),GOLD*.8,mv(s*.95,0,0)@rot('y',s*pi/2),16) for s in(-1,1)]
    def f(a,b):x=(a-.5)*1.6;t=1-b;return (x,.05*sin(t*5+a*2.4)+.022*sin(a*13+t*1.5)*t,-.05-3.15*t-.35*(1-abs(a-.5)*2)*t**6)
    g.of(PT)
    for s in(1,-1):g.grid(lambda a,b:((lambda p:(p[0],p[1]-.008*s,p[2]))(f(a if s>0 else 1-a,b)),uv('banner',a,b)),14,20,CRIM*(1.05 if s>0 else .7),us=1.)
    g.of(CLOTH)
    for k in range(5):g.tube([((k-2)*.38+.055*cos(t),.0,.01+.075*sin(t)) for t in np.linspace(0,2*pi,10,endpoint=False)],.030,CRIM*.8,6,closed=True)
    for k in range(9):
        a=k/8;p=f(a,0);g.lathe([(0,0),(.022,-.012),(.030,-.05),(.018,-.07),(.036,-.16),(.030,-.175),(0,-.178)][::-1],GOLD*1.1,mv(*p),8)
@toy
def domino(g):
    rbox(g,(0,0,.82),(.84,.20,1.64),.045,{'-y':(PT,ONE,'domino'),'+y':(PT,ONE,'domino')},(GLOSS+T_,ONE),3);g.of(METAL);[g.lathe([(.034,0),(.028,.010),(0,.013)],GOLD*.8,rot('z',a)@mv(0,-.099,.82)@rot('x',pi/2),12) for a in(0,pi)]
def leaf(g,n,w,h,curl,back=CREAM*.8):
    f=lambda a,b:((a-.5)*w,(b-.5)*h,.018+curl*((2*a-1)**4*.5+max(0,2*b-1)**5*.35+max(0,1-2*b)**4*.8));pan(g.of(PAINT),n,f,8,8);g.of(CLOTH).grid(lambda a,b:((lambda p:(p[0],p[1],p[2]-.005))(f(1-a,b)),(a,b)),8,8,back)
@toy
def poster(g):
    leaf(g,'poster',1.2,1.6,.07);g.of(METAL);[g.lathe(soft([(0,0),(.035,0),(.040,.018),(0,.032)]),c,mv(x,.72,.045),12) for x,c in((-.5,GOLD*.8),(.5,GOLD*.8))]
@part([])
def sale(g):
    leaf(g,'sale',1.5,2.0,.08);g.of(METAL);[g.lathe(soft([(0,0),(.035,0),(.040,.018),(0,.032)]),GOLD*.8,mv(x,.92,.045),12) for x in(-.64,.64)]
@toy
def drawing(g):leaf(g,'drawing',1.45,1.45,.05)
def pasteboard(g,M):rbox(g,(0,0,0),(.62,.020,.92),.009,{'-y':(PAINT,ONE,'cardface'),'+y':(PAINT,ONE,'cardback')},(CLOTH,CREAM),1,M)
@toy
def card(g):pasteboard(g,mv(0,0,.012)@rot('x',-pi/2))
@toy
def cardhouse(g):
    q=0
    for f,n in((0,3),(1,2),(2,1)):
        z=f*.80
        for k in range(n):
            x=(k-(n-1)/2)*.62
            for s in(-1,1):pasteboard(g,mv(x+s*.145,0,z+.40)@rot('z',pi/2 if (q%3) else -pi/2)@rot('x',(s if q%3 else -s)*.36));q+=1
        for k in range(n-1):pasteboard(g,mv((k-(n-2)/2)*.62,0,z+.80)@rot('x',-pi/2 if k%2 else pi/2)@rot('y',pi/2))
@toy
def boardgame(g):
    rbox(g,(0,0,.035),(2.6,2.6,.07),.02,{'+z':(PAINT,ONE,'board')},(CLOTH,NAVY),1);g.of(GLOSS);g.box((0,0,.0705),(.012,2.58,.004),NAVY*.6,bev=.001)
    for x,y,c in((-.95,-.98,BLUE),(-.62,-1.05,CRIM),(.35,-.36,GOLD*1.1),(-.35,.62,GREEN)):g.lathe(soft([(0,0),(.105,0),(.11,.03),(.055,.09),(.038,.20),(.06,.215),(.04,.235),(.075,.29),(.055,.35),(0,.375)]),c,mv(x,y,.07),20)
# ---------------------------------------------------------------- the till
@part([])
def till(g):
    w=1.42;rbox(g,(0,0,.27),(3.2,2.25,.54),.06,{},(WOOD,DARK*.9),2);rbox(g,(0,-1.10,.29),(2.7,.10,.36),.03,{},(WOOD,OAK*.75),2);g.of(METAL).lathe(soft([(0,.0),(.09,0),(.09,.02),(.05,.05),(.10,.10),(.08,.16),(0,.18)]),GOLD*.8,mv(0,-1.14,.29)@rot('x',pi/2),20);g.lathe([(.05,0),(.045,.016),(0,.018)],GOLD*.7,mv(.9,-1.15,.29)@rot('x',pi/2),14)
    Q=[(-1.02,.54),(-1.05,.80),(-.98,.98),(-.52,1.30),(-.40,1.42),(-.34,1.70),(-.30,2.20),(-.18,2.44),(.05,2.56),(.55,2.56),(.82,2.42),(.95,2.10),(.98,.54)];pts=curve([(0,a,b) for a,b in Q],40)[:,1:]
    for s in(-1,1):   # cast sides
        P=[(s*w,y,z) for y,z in pts];P=P if s>0 else P[::-1];f=lambda y,z:uv('till',.5+(y if s>0 else -y)/2.15,(z-.50)/2.12);g.of(FOIL).add(P,[list(range(len(P)))],[[f(y,z) for x,y,z in P]],ONE,False);g.of(METAL).tube([(s*(w-.01),y,z) for y,z in pts],.045,GOLD*.75,7)
    g.of(GLOSS).grid(lambda a,b:((lambda p:((a-.5)*2*w,p[0],p[1]))(pts[int(round(b*39))]),(a*2,b*2)),1,39,CRIM*.62)
    def fp(a,b,k=.004):i=b*(len(pts)-1);j=min(len(pts)-2,int(i));y,z=pts[j]+(pts[j+1]-pts[j])*(i-j);return y-k,z
    fr=np.array([fp(0,b) for b in np.linspace(0,1,200)]);sel=[b for b,(y,z) in zip(np.linspace(0,1,200),fr) if y<0 and 1.50<z<2.42];b0,b1=sel[0],sel[-1]
    pan(g.of(FOIL),'till',lambda a,b:((a-.5)*.98,*fp(0,b0+(b1-b0)*b,.012)),1,8)
    for s in(-1,1):pan(g,'till',lambda a,b:(s*.94+(a-.5)*.82,*fp(0,b0+(b1-b0)*b,.010)),1,8,sub=(.0,.0,1,1));g.of(METAL).tube([(s*.51,*fp(0,b0+(b1-b0)*b,.012)) for b in np.linspace(0,1,8)],.022,GOLD*.8,6);g.of(FOIL)
    for i in range(10):   # keys, in two steps
        c,r=i%5,i//5;x=-.96+.48*c;y=-.74-.26*(r)+.0;z=1.06+.20*(1-r)+.10;g.of(METAL).lathe([(.03,-.35),(.03,0)],W(.35),mv(x,y,z),8);M=mv(x,y,z)@rot('x',.42);g.of(METAL).lathe(soft([(.12,-.015),(.168,0),(.168,.035),(.150,.044)]),GOLD*.8,M,24);disc(g.of(PAINT),'keys',.153,.040,M=M,seg=24,rings=2,sub=((c+.5)/5-.0800,.75-.5*r-.160,(c+.5)/5+.0800,.75-.5*r+.160))
    rbox(g,(0,.24,2.93),(2.55,.56,.78),.09,{},(GLOSS,CRIM*.62),3);pan(g.of(PAINT),'dial',lambda a,b:((a-.5)*2.2,-.046,2.66+.54*b));pan(g,'dial',lambda a,b:((.5-a)*2.2,.526,2.66+.54*b));g.of(METAL)
    for y in(-.05,.53):g.tube([(x,y,z) for x,z in((-1.13,2.63),(1.13,2.63),(1.13,3.23),(-1.13,3.23))],.030,GOLD*.85,6,closed=True)
    g.lathe(soft([(0,0),(.30,0),(.34,.05),(.18,.12),(.10,.22),(.13,.30),(.07,.40),(0,.43)]),GOLD*.8,mv(0,.24,3.30),24);g.lathe(soft([(0,0),(.20,0),(.20,.05),(.08,.09),(.07,.16)]),W(.5),mv(w+.02,.25,1.55)@rot('y',pi/2),18)
    g.tube(curve([(w+.15,.25,1.55),(w+.20,.10,1.75),(w+.20,-.12,2.05),(w+.20,-.20,2.20)],10),.042,W(.5),8);g.of(WOOD).lathe(soft([(.03,0),(.08,.03),(.10,.14),(.08,.26),(0,.30)]),DARK,mv(w+.16,-.20,2.22)@rot('y',pi/2),16)
    band(g.of(CLOTH),curve([(-1.22,.55,2.52),(-1.22,.70,2.95),(-1.22,1.02,3.05),(-1.22,1.16,2.7),(-1.22,1.10,2.2),(-1.22,1.22,1.75),(-1.22,1.42,1.62)],18),(1,0,0),.24,col=CREAM);[g.lathe(soft([(0,0),(.13,0),(.13,.06),(0,.06)]),W(.3),mv(x,y,-.0),12) for x in(-1.4,1.4) for y in(-.95,.95)]
