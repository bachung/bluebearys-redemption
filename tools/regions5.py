"""The Long Meadow, where it is always nearly morning.  Same coordinates and helpers as regions.py."""
import math,numpy as np
from regions import *
from regions import S as Sf,A2,nz,ss,gh
from regions2 import cup,jar,bowl
X0,X1,Z0,Z1=110.,224.,-28.,92.;ST=.75
HILL=(188.,40.);PIC=(131.,9.);PIN=(177.,-3.);FORT=(135.,70.);HENGE=(209.,-12.);HORSE=(208.,76.)
WAYS=[[(110,36),(121,36),(134,35),(150,34),(166,37),(176,39.5)],[(134,35),(133,24),(131,15)],[(134,35),(136,46),(135,57)],[(166,37),(172,24),(176,9)],[(182,-3),(194,-9),(202,-11)],[(192,47),(199,60),(206,70)],[(141,68),(152,66),(164,62),(178,50)],[(172,24),(170,14),(168.5,3),(166.6,-9),(166,-18),(166,-31)],[(164,62),(165.5,72),(163.6,82),(164,95)],[(199,60),(209,58.4),(218,57),(228,56.5)]]
def wd(x,z):
    m=99
    for P in WAYS:
        for (a,b),(c,d) in zip(P,P[1:]):t=min(1,max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));m=min(m,math.hypot(x-a-(c-a)*t,z-b-(d-b)*t))
    return m
bx=lambda z:151+6*sin(z*.047+.7)+2.2*sin(z*.13)
def brook(x,z):return abs(x-bx(z))+.5*nz(1,x*2,z*2)
def mh(x,z):
    h=1.5+1.5*nz(0,x,z)+.45*nz(1,x,z);h+=2.2*ss(196,222,x)+2.6*ss(60,90,z)*ss(150,190,x)+2.0*(1-ss(-28,-8,z))*ss(160,190,x)
    pd=wd(x,z);b=brook(x,z);h=h*(.45+.55*ss(1,8,pd))
    h=h*ss(3,17,b)+.25*(1-ss(3,17,b))
    def flat(h,c,r,w,H):d=math.hypot(x-c[0],z-c[1]);k=1-ss(r,r+w,d);return h*(1-k)+H*k
    d=math.hypot(x-HILL[0],(z-HILL[1])*1.08);h+=9.2*(1-ss(8.5,38,d))**1.25;h=flat(h,HILL,8.6,4,10.4)
    d=math.hypot((x-PIN[0])*.72,z-PIN[1]);h=h*(1-(1-ss(9,17,d)))+3.6*(1-ss(9,17,d))
    h=flat(h,PIC,9.5,6,.7);h=flat(h,FORT,13.6,6,1.5);h=flat(h,HENGE,7.6,6,4.6);h=flat(h,HORSE,6.5,6,4.2)
    h=h*ss(1.9,4.4,b)-1.75*(1-ss(.6,4.4,b))
    k=1-ss(112,124,x);h=h*(1-k)+gh(min(x,109.9),z)*k;return h
def bridge_(r,z,w=2.6):
    h2=r.h;T=r.T;q=r.q
    x0,x1=bx(z)-5.2,bx(z)+5.2;y0,y1=h2(x0,z),h2(x1,z);N=19
    for i in range(N):
        t=(i+.5)/N;x=x0+(x1-x0)*t;y=y0+(y1-y0)*t+.95*sin(pi*t);r.box(x,z,.50,w+.5*(i%2),y-.14,y,OAK*q.uniform(.62,.9),solid=False,bev=.05);r.cbox(x,z,.29,w/2,y-.3,y)
    for s in(-1,1):
        P=[(x0+(x1-x0)*t,-(z+s*w/2),y0+(y1-y0)*t+.95*sin(pi*t)+1.0) for t in np.linspace(0,1,12)];T.of(CLOTH).tube(P,.07,CRIM*.8,6)
        for t in(0,.25,.5,.75,1):x=x0+(x1-x0)*t;y=y0+(y1-y0)*t+.95*sin(pi*t);T.of(WOOD).cyl(.12,1.35,CRIM*.7,r.P(x,z+s*w/2,y-.3),10);r.ccyl(x,z+s*w/2,.14,y-.3,y+1.05)
def pencilrow(r,pts,s=1.25,gap=(),hgt=None):
    k=0;q=np.random.default_rng(5);C=[GOLD,CRIM,BLUE,GREEN,GOLD,PURP]
    for (a,b),(c,d) in zip(pts,pts[1:]):
        L=math.hypot(c-a,d-b);n=max(1,round(L/(.30*s)))
        for i in range(n):
            t=i/n;x,z=a+(c-a)*t,b+(d-b)*t
            if any(math.hypot(x-g[0],z-g[1])<g[2] for g in gap):continue
            r.put('pencil',x,z,r.h(x,z)-.35*s-.25*q.uniform(),q.uniform(0,6),s*q.uniform(.97,1.05),C[int(q.integers(0,6))]*q.uniform(.85,1.05),False,rx=q.uniform(-.03,.03));k+=1
def meadow():
    r=Region('meadow',X0,X1,Z0,Z1);T=r.T;gx=np.arange(X0,X1+.01,ST);gz=np.arange(Z0,Z1+.01,ST);HG=np.array([[mh(x,z) for x in gx] for z in gz]);r.terrain=dict(x0=X0,z0=Z0,step=ST,h=HG);r.top=20;q=r.q
    def h2(x,z):
        a=(x-X0)/ST;b=(z-Z0)/ST;i=min(len(gx)-2,max(0,int(a)));j=min(len(gz)-2,max(0,int(b)));f,g=min(1,max(0,a-i)),min(1,max(0,b-j));return float((HG[j,i]*(1-f)+HG[j,i+1]*f)*(1-g)+(HG[j+1,i]*(1-f)+HG[j+1,i+1]*f)*g)
    r.h=h2;r.sun=dict(dir=(-.82,-.40,.26),e=7.4,col=(1.,.62,.34));r.sky=(.34,.27,.36)
    GR,DG,EARTH,RUST=srgb('#a8924a'),srgb('#7f8a3f'),srgb('#a07a50'),srgb('#a85a38')
    def gcol(x,z):
        n=nz(2,x,z);c=GR*(1-ss(-.3,.5,n))+DG*ss(-.3,.5,n);d=math.hypot(x-HILL[0],z-HILL[1]);k=.65*(1-ss(9,21,d+3*n));c=c*(1-k)+RUST*k
        p=1-ss(1.0,2.5,wd(x,z)+.5*n);p=max(p,1-ss(2.6,4.6,brook(x,z)))
        for a,rr,w in((PIC,8.6,.6),(FORT,13.2,.95),(PIN,9,.45),(HENGE,6.4,.6),(HORSE,5,.5),(HILL,7.6,.7)):p=max(p,w*(1-ss(rr-3,rr+1,math.hypot(x-a[0],z-a[1])+nz(1,x,z))))
        return c*(1-p)+EARTH*(.85+.25*nz(1,x,z))*p
    nx,nn=len(gx),len(gz);v=np.array([(gx[i],-gz[j],HG[j,i]) for j in range(nn) for i in range(nx)]);g=r.G;g.of(SOIL);C=[gcol(gx[i],gz[j]) for j in range(nn) for i in range(nx)];r.gcol=True
    for j in range(nn-1):
        for i in range(nx-1):
            a=j*nx+i;f=[a,a+nx,a+nx+1,a+1];g.f.append([k+g.n for k in f]);g.uv.append([(v[k][0]*.22,v[k][1]*.22) for k in f]);g.c.append(np.r_[np.mean([C[k] for k in f],0),SOIL]);g.sm.append(True)
    g.v.append(v);g.n+=len(v);r.vcol=np.array(C)
    # ---- grass, places to hide, flowers
    tall=[(124,44,3.4),(127,27,3.2),(141,27,3.0),(143,42,3.2),(120,14,3.4),(118,3,3.0),(130,-5,3.4),(142,3,3.2),(143,14,2.8),(121,58,3.4),(117,70,3.2),(126,86,3.2),(144,85,3.2),(152,76,3.0),(124,-16,3.4),
          (161,30,3.0),(160,45,3.4),(162.6,8,3.0),(160.6,-6,3.),(172,-18,3.4),(182,-17,3.2),(189,3,3.2),(181,13,3.0),(170,52,3.4),(181,62,3.4),(196,66,3.0),(192,78,3.4),(171,76,3.6),(158,72,3.0),(176,86,3.2),(200,4,3.4),(212,8,3.6),(216,-22,3.),(198,-20,3.2),(212,30,3.6),(214,48,3.4),(204,52,3.0),(203,22,3.2),(216,66,3.0),(150,-20,3.2),(173,29,2.8)]
    D=np.zeros((nn,nx));TL=np.zeros((nn,nx));FL=np.zeros((nn,nx));flat=[(PIC,9.4),(FORT,13.9),(PIN,8.4),(HENGE,7.4),(HORSE,5.6),(HILL,7.8)]
    red=[(HILL[0],HILL[1],24,9.4),(172,44,5,0),(206,50,6,0)];white=[(126,20,6),(146,22,5),(123,63,6),(160,56,6),(166,18,6),(192,-14,6),(206,62,6),(212,18,7),(138,-14,7),(170,-10,5)];blue=[(141,50,6),(118,30,5),(196,10,7),(180,74,8),(158,2,5),(214,84,7),(128,80,6)]
    for j in range(nn):
        for i in range(nx):
            x,z=gx[i],gz[j];p=wd(x,z);d=ss(1.2,2.8,p+.4*nz(2,x,z))*ss(3.0,4.6,brook(x,z));m=1
            for (a,b),rr in flat:m*=ss(rr-1.6,rr+1.1,math.hypot(x-a,z-b)+.8*nz(1,x,z))
            d*=m;d*=.62+.38*ss(-.5,.3,nz(3,x,z));t=0
            for a,b,rr in tall:t=max(t,1-ss(rr-.7,rr+.3,math.hypot(x-a,z-b)+.5*nz(2,x*2,z*2)))
            D[j,i]=max(d,t);TL[j,i]=t;n=.5+.5*nz(2,x*1.6,z*1.6)
            for a,b,rr,r0 in red:
                e=math.hypot(x-a,z-b);FL[j,i]=max(FL[j,i],(1/3)*(ss(r0-1,r0+1.4,e) if r0 else 1)*(1-ss(rr*.55,rr,e+2.5*n)>.25)*(d>.45))
            if FL[j,i]==0:
                for a,b,rr in white:FL[j,i]=2/3 if math.hypot(x-a,z-b)+3*n<rr+1 and d>.45 else FL[j,i]
                for a,b,rr in blue:FL[j,i]=1. if math.hypot(x-a,z-b)+3*n<rr+1 and d>.45 else FL[j,i]
    r.grass=(D,TL);r.flowers=FL
    for a,b,rr in tall:r.hide.append([a,b,rr-.35,h2(a,b)+1.3])
    zz=np.linspace(Z0,Z1,2);r.water=dict(x0=139.,x1=163.,z0=Z0,z1=Z1,y=-.62,col=[.10,.09,.08],kind='pond')
    # ---- a dry stone wall that once went round three sides. Most of it has fallen, so there is a way into the next land almost anywhere
    ST_=srgb('#9a8f80');e=1.1;GATES=((166,Z0+e,3.9),(164,Z1-e,3.9),(X1-e,56.6,3.9));q7=np.random.default_rng(71)
    def ruin(x0,z0,x1,z1):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);at=lambda t:(x0+(x1-x0)*t/L,z0+(z1-z0)*t/L);t=q7.uniform(1,5)
        while t<L-3:
            n=int(q7.integers(2,6));w=1.72
            for i in range(n):   # one course at the ends, two or three in the middle
                rows=1 if n>2 and i in(0,n-1) and q7.uniform()<.8 else 2 if q7.uniform()<.72 else 3;x,z=at(t+(i+.5)*w);near_=any(math.hypot(x-g[0],z-g[1])<5.6 for g in GATES)
                if near_ or brook(x,z)<5.2 or t+(i+1)*w>L-2:continue
                y=h2(x,z)
                for k in range(rows):r.box(x+q7.uniform(-.1,.1),z+q7.uniform(-.1,.1),q7.uniform(1.45,1.85)-.12*k,q7.uniform(.85,1.1)-.1*k,y-.35+k*.72,y+.42+k*.72,ST_*q7.uniform(.72,1.12),yaw+q7.uniform(-.09,.09),STONE,False,.10,.4)
                r.cbox(x,z,w/2,.5,y-2,y+.42+.72*(rows-1),yaw)
            for k in range(int(q7.integers(1,4))):   # what came down is lying where it fell
                x,z=at(min(max(t+n*w*q7.integers(0,2)+q7.uniform(-1.6,1.6),1),L-1));s_=q7.choice([-1,1])*q7.uniform(.9,2.4);x+=s_*sin(yaw);z+=s_*cos(yaw)
                if X0+2<x<X1-.6 and Z0+.6<z<Z1-.6 and brook(x,z)>5 and not any(math.hypot(x-g[0],z-g[1])<5 for g in GATES):y=h2(x,z);r.box(x,z,q7.uniform(.9,1.5),q7.uniform(.7,1.),y-.32,y+q7.uniform(.14,.36),ST_*q7.uniform(.7,1.05),q7.uniform(0,3),STONE,False,.10,.4)
            t+=n*w+q7.uniform(7.5,14)
    for a in(((X0+1,Z1-e),(X1-e,Z1-e)),((X1-e,Z1-e),(X1-e,Z0+e)),((X1-e,Z0+e),(X0+1,Z0+e))):ruin(*a[0],*a[1])
    for z in(Z0,Z1):r.cbox(X1,z,1.7,1.7,-4,30);r.put('boulder',X1-.2,z+(.2 if z<0 else -.2),None,z,2.6,None,False);r.put('cairn',X1-2.2,z+(1.9 if z<0 else -1.9),None,1,1.7)   # the corners, where three lands meet
    for g in GATES:   # a cairn each side of every way out
        n=g[0]<X1-2
        for s in(-1,1):x,z=(g[0]+s*4.3,g[1]) if n else (g[0],g[1]+s*4.3);r.put('cairn',x,z,None,s,1.5);r.put('gardenlamp',x+(.0 if n else -1.6),z+(0 if not n else 1.6 if g[1]<0 else -1.6),None,0,.8)
    q.bit_generator.state={'bit_generator': 'PCG64', 'state': {'state': 287964364060223247268657256800512417585, 'inc': 122620962813697476525009183845032774019}, 'has_uint32': 0, 'uinteger': 0}   # so that nothing after this moves when the walls change
    WH=srgb('#8f9a9a')
    for z in np.arange(Z0+.5,Z1,.78):
        if (z<-11.6 or z>65.6):r.put('picket',110.1,z,h2(110.2,z)-.1,pi/2+q.uniform(-.03,.03),q.uniform(.95,1.05),WH,False)
    for z0,z1 in((Z0,33.2),(38.8,Z1)):r.cbox(110.2,(z0+z1)/2,.45,(z1-z0)/2,-4,30)
    # ---- the way in: a fallen log, hollow all through
    LZ=36.;BK=srgb('#6b4a33');IN=srgb('#b98a58');xs=np.linspace(103.4,121.2,20)
    lh=lambda x:(h2(max(x,110.1),LZ) if x>110 else gh(x,LZ))
    def tubeskin(R0,col,out):
        for a in range(len(xs)-1):
            for i in range(30):
                P=[]
                for (u,w) in((a,i),(a+1,i),(a+1,i+1),(a,i+1)):
                    A=-.62+(2*pi-1.9)*((w)/30)-0.0;A=pi*1.5+.95+(2*pi-1.9)*(w/30);rr=R0*(1+.05*sin(5*A+xs[u]*.4)+.03*sin(11*A+xs[u]))+(.16*sin(A*3)**2 if xs[u] in(xs[0],xs[-1]) else 0);x=xs[u]+(.5*sin(4*A) if u in(0,len(xs)-1) else 0);P.append((x,-(LZ+rr*cos(A)),lh(xs[u])+1.35+rr*sin(A)))
                T.of(WOOD).add(P if out else P[::-1],[[0,1,2,3]],[[(xs[a]*.3,i*.12),(xs[a+1]*.3,i*.12),(xs[a+1]*.3,i*.12+.12),(xs[a]*.3,i*.12+.12)]],col*(.85+.3*(((i*7+a*3)%5)/5)),True)
    tubeskin(2.75,BK,False);tubeskin(2.32,IN*.8,True)
    for X in(xs[0],xs[-1]):
        for i in range(30):
            A0,A1=[pi*1.5+.95+(2*pi-1.9)*(k/30) for k in(i,i+1)];f=lambda A,R0:(X+.5*sin(4*A),-(LZ+R0*(1+.05*sin(5*A+X*.4)+.03*sin(11*A+X))*cos(A)),lh(X)+1.35+R0*sin(A)*(1+.05*sin(5*A+X*.4)+.03*sin(11*A+X)));P=[f(A0,2.32),f(A0,2.80),f(A1,2.80),f(A1,2.32)];T.of(WOOD).add(P,[[0,1,2,3],[3,2,1,0]],[[(0,0),(.1,0),(.1,.1),(0,.1)]]*2,IN,False)
    for x in np.arange(104.2,121.2,1.9):
        for s in(-1,1):r.cbox(x,LZ+s*2.62,1.0,.38,lh(x)-.6,lh(x)+3.4)
        r.cbox(x,LZ,1.0,2.5,lh(x)+3.75,lh(x)+4.15)
    for x,z,s in((122.2,33.2,1.2),(121.9,39.6,1.),(112.6,32.2,1.1),(112.4,40.2,1.2)):r.put('fern',x,z,None,x,s)
    for x,A,s in((107,1.2,.5),(114,1.9,.7),(117,1.0,.55),(111,2.2,.45)):r.put('toadstool',x,LZ+2.7*cos(A),lh(x)+1.35+2.6*sin(A),0,s,ORNG,False)
    r.light(106.5,LZ,lh(106.5)+3.2,(1.,.62,.3),2.);r.put('candle',107.4,LZ+1.75,lh(107)+.35,0,.5);r.put('candle',117.4,LZ-1.7,lh(117)+.35,0,.42);r.light(117.4,LZ-1.2,lh(117)+1.4,(1.,.62,.3),1.)
    # ---- crossings
    bridge_(r,34.6)
    for i,t in enumerate(np.linspace(-3.9,3.9,6)):z=65+.7*sin(i*2.1);r.put('step',bx(65)+t,z,-.40+.06*sin(i*3),i*1.3,.86)
    P=[(bx(3)-6,-(2.4),h2(bx(3)-6,2.4)+.35),(bx(3),-3.,.62),(bx(3)+6.2,-(3.8),h2(bx(3)+6.2,3.8)+.35)];C_=curve(P,14);T.of(WOOD).tube(C_,.72,BK*1.1,14)
    for a,b in zip(C_,C_[1:]):m=(a+b)/2;r.cbox(m[0],-m[1],.62,.62,m[2]-.9,m[2]+.62)
    for i in range(46):
        z=q.uniform(Z0+3,Z1-3);s=q.choice([-1,1]);x=bx(z)+s*q.uniform(2.6,3.7)
        if min(abs(z-34.6),abs(z-65),abs(z-3))>2.8:r.put('reeds',x,z,h2(x,z),z,q.uniform(.7,1.05))
    for i in range(26):
        z=q.uniform(Z0+3,Z1-3);x=bx(z)+q.choice([-1,1])*q.uniform(1.6,4.2)
        if min(abs(z-34.6),abs(z-65),abs(z-3))>3:r.put('rock',x,z,h2(x,z)-.1,z,q.uniform(.4,.9))
    # ---- the red tree on the hill
    X,Z=HILL[0]+3.4,HILL[1]+4.6;H0=h2(X,Z);TB=srgb('#5b4238');TR=[srgb('#c8322a'),srgb('#d8502a'),srgb('#e27a30'),srgb('#b8262c')]
    trunk=curve([(0,0,-.8),(.2,.1,2.2),(-.3,.5,5.4),(.5,.2,8.6),(.2,-.2,11.4)],18);M=r.P(X,Z,H0);T.of(WOOD).tube(trunk,np.linspace(2.0,.95,18)*(1+.55*np.exp(-np.linspace(0,7,18))),TB,22,M)
    for k in range(9):a=k*.7+.2;L=q.uniform(2.6,4.4);T.tube(curve([(1.1*cos(a),1.1*sin(a),1.1),(2.0*cos(a),2.0*sin(a),.35),(L*cos(a+.2),L*sin(a+.2),-.35)],10),np.linspace(.62,.12,10),TB*.95,9,M)
    r.ccyl(X,Z,2.0,H0-1,H0+11);crown=[]
    for k,(a,L,h0,h1) in enumerate(((.2,7.6,5.2,8.6),(1.35,7.0,6.4,10.4),(2.5,8.2,5.6,8.8),(3.6,7.2,6.8,11.2),(4.6,8.0,5.4,8.2),(5.6,7.0,7.2,11.6),(.8,4.2,9.4,14.6),(3.0,4.4,9.6,15.0),(5.1,4.0,9.2,14.4))):
        P=curve([(.2,.1,h0),(L*.45*cos(a),L*.45*sin(a),h0+(h1-h0)*.62),(L*cos(a),L*sin(a),h1)],12);T.of(WOOD).tube(P,np.linspace(.60,.10,12),TB,9,M)
        for t,rr in((11,1.55),(8,1.3),(5,.95)) if k<6 else ((11,1.5),(8,1.35)):
            for j in range(3 if t>5 else 2):b=j*2.1+k;p=P[t]+np.array([rr*1.25*cos(b),rr*1.25*sin(b),.5+.5*sin(j*2+k)]);crown.append((p,rr))
    for i,(p,rr) in enumerate(crown):r.put('leafy',X+p[0],Z-p[1],H0+p[2],i*1.7,rr*q.uniform(.80,1.05),TR[(i*5+i//3)%4],False)
    r.box(HILL[0]+9.9,HILL[1]-2.6,.9,.9,h2(HILL[0]+9.9,HILL[1]-2.6)-.4,h2(HILL[0]+9.9,HILL[1]-2.6)+1.7,ST_*.9,.3,STONE,True,.12)
    for i in range(10):a=i*2*pi/10+.3;x,z=HILL[0]+9.3*cos(a),HILL[1]+9.3*sin(a);(r.put('candle',x,z,None,a,.9) if math.hypot(x-X,z-Z)>3.6 else None)
    for i in range(70):a=q.uniform(0,6.28);d=11*math.sqrt(q.uniform());x,z=X-1+d*cos(a),Z-1+d*sin(a);r.put('fallenleaf',x,z,h2(x,z)+.02,q.uniform(0,6),q.uniform(.45,.8),TR[i%4],False)
    # ---- the picnic
    X,Z=PIC;H0=.7;BX,BZ=7.,5.4;q2=np.random.default_rng(3)
    wav=lambda x,z:H0+.05+.035*sin(x*1.9+z)+.03*sin(z*2.3-x*.7)
    for i in range(14):
        for j in range(11):
            a,b,c,d=X-BX+i,X-BX+i+1,Z-BZ+j*(10.8/11),Z-BZ+(j+1)*(10.8/11);col=CREAM*.95 if (i+j)%2 else CRIM*.95;T.of(CLOTH).add([(a,-d,wav(a,d)),(b,-d,wav(b,d)),(b,-c,wav(b,c)),(a,-c,wav(a,c))],[[0,1,2,3]],[[(a,d),(b,d),(b,c),(a,c)]],col,True)
    with T.push(r.P(X+3.6,Z+3.2,H0,.5)):   # the hamper
        T.of(WOOD);K=srgb('#b98a4e')
        for s,ax in((1,0),(-1,0)):
            for k in range(7):T.box((0,s*1.55,.24+.42*k),(4.6,.16,.36),K*(.8+.1*(k%3)),bev=.07);T.box((s*2.3,0,.24+.42*k),(.16,3.2,.36),K*(.9-.1*(k%3)),bev=.07)
        T.box((0,0,.1),(4.6,3.1,.2),K*.6,bev=.03);[T.box((x,s*1.66,1.5),(.22,.08,3.),K*.6,bev=.03) for x in(-1.6,0,1.6) for s in(-1,1)]
        T.box((0,1.95,3.55),(4.7,.2,3.1),K*.95,rot('x',-.28),bev=.08);T.of(CLOTH);pillow(T,(-.7,0,2.7),(2.4,2.4,.9),CREAM,4.,24,8)
    a=.5;c_,s_=cos(a),sin(a)
    for lx,lz,hx,hz,h1 in((0,1.55,2.4,.12,3.0),(0,-1.55,2.4,.12,3.0),(2.3,0,.12,1.6,3.0),(-2.3,0,.12,1.6,3.0),(0,0,2.2,1.5,2.6)):r.cbox(X+3.6+lx*c_+lz*s_,Z+3.2-lx*s_+lz*c_,hx,hz,H0,H0+h1,a)
    y=wav(X-3.6,Z+3.)
    for k,(col,kk) in enumerate(((None,'bread'),(LEAFG*1.1,None),(srgb('#e8b53c'),None),(None,'bread'))):
        if kk:r.put('bread',X-3.6,Z+3.,y+.42*k*.75,.2+.15*k,1.25)
        else:T.of(CLOTH);pillow(T,(X-3.6,-(Z+3.),y+.42*k*.75+.16),(3.1-.1*k,3.0,.16),col,5.,24,6)
    r.cbox(X-3.6,Z+3.,1.5,1.5,y,y+1.34,.2)
    cup(r,X-1.2,Z-2.6,wav(X-1.2,Z-2.6),BLUE,1.0,.6,CREAM);cup(r,X+4.9,Z-3.1,wav(X+4.9,Z-3.1),CRIM,1.0,2.2,CREAM);jar(r,X-5.,Z-2.6,wav(X-5,Z-2.6),.95,1.75,ORNG*.7,CRIM,CREAM)
    r.put('apple',X+.8,Z+3.9,None,0,1.25,CRIM);r.put('apple',X+2.4,Z-6.6,None,1,1.15,GREEN*1.3);r.put('apple',X-7.9,Z+.4,None,1,1.2,CRIM)
    r.put('crate',X-7.8,Z-4.2,None,.3,1.1);r.put('crate',X+8.1,Z-1.6,None,-.2,1.15);r.put('brazier',X-7.4,Z+5.2,None);r.put('brazier',X+7.2,Z-6.2,None);r.put('banner',X-1.4,Z+8.2,h2(X-1.4,Z+8.2)+4.2,0,1.);r.put('pencil',X-2.4,Z+8.25,None,0,1.32,None,True);r.put('pencil',X-.4,Z+8.25,None,0,1.32,None,True)
    # ---- the rise with the pinwheels
    X,Z=PIN
    for x,z,w,d,a,h1 in((X-8.5,Z-6.5,4.6,2.6,.3,1.5),(X-4.6,Z-7.8,3.2,2.6,.3,2.9),(X+8.8,Z+5.2,4.2,2.8,-.4,1.5),(X+3,Z+8.2,2.4,2.4,.5,1.1)):y=h2(x,z);r.box(x,z,w,d,y-1,y+h1,ST_*q.uniform(.85,1.05),a,STONE,True,.14,.4)
    r.put('crate',X-1.8,Z-2.6,None,.2,1.15);r.put('crate',X-3.0,Z-1.6,None,.5,1.05);r.put('basket',X+5.4,Z-4.4,None);r.put('brazier',X+1.6,Z+1.2,None);r.put('brazier',X-6.8,Z+3.6,None);r.put('bigspool',X+6.6,Z+.6,None,0,.95,BLUE);r.put('drum',X-7.8,Z-1.2,None,0,1.1)
    r.box(X+10.6,Z-5.4,2.6,2.6,h2(X+10.6,Z-5.4)-1,h2(X+10.6,Z-5.4)+3.3,OAK*.8,.2,WOOD,True,.1);r.ramp(X+6.2,Z-6.9,h2(X+6.2,Z-6.9),X+9.5,Z-5.9,h2(X+10.6,Z-5.4)+3.3,1.5,PALE)
    # ---- the pencil stockade
    X,Z=FORT;R0=13.;gates=[(X,Z-R0,2.7),(X+R0,Z-1.5,2.5),(X-10.6,Z+7.7,1.5)];ringp=[(X+R0*cos(a),Z+R0*sin(a)) for a in np.linspace(0,2*pi,29)]
    pencilrow(r,ringp,1.32,gates)
    for (a,b),(c,d) in zip(ringp,ringp[1:]):
        n=5
        for i in range(n):
            t=(i+.5)/n;x,z=a+(c-a)*t,b+(d-b)*t
            if any(math.hypot(x-g[0],z-g[1])<g[2]-.05 for g in gates):continue
            r.cbox(x,z,math.hypot(c-a,d-b)/n/2+.06,.24,h2(x,z)-1,h2(x,z)+3.65,math.atan2(b-d,c-a))
    for gx_,gz_,ang in((X,Z-R0,0),(X+R0,Z-1.5,pi/2)):
        for s in(-1,1):
            x,z=gx_+s*2.75*cos(ang),gz_-s*2.75*sin(ang);y=h2(x,z);T.of(WOOD).cyl(.34,5.4,DARK*.8,r.P(x,z,y-.4),16);T.of(GLOSS).cyl(.40,.3,GOLD,r.P(x,z,y+4.9),16);r.ccyl(x,z,.36,y-.4,y+5.2)
        y=h2(gx_,gz_);r.box(gx_,gz_,6.6,.42,y+4.2,y+4.62,DARK*.75,ang,WOOD,True,.06);r.put('banner',gx_,gz_-(.3 if ang==0 else 0),y+4.2,pi if ang==0 else pi/2,.62,None,False)
    y=1.5
    r.put('brazier',X,Z,None,0,1.25);r.put('crate',X-5.4,Z-8.4,None,.2,1.15);r.put('crate',X-6.7,Z-7.4,None,.6,1.05);r.put('basket',X+6.4,Z-8.2,None);r.put('crate',X+9.4,Z+5.6,None,.4,1.15);r.put('bucket',X+8.2,Z+7.2,None,0,.9);r.put('crate',X-10.2,Z-1.8,None,.1,1.1)
    # watch platform on spools, with a ruler up to it
    for x,z in((X+5.2,Z+8.2),(X+8.,Z+8.8)):
        for k in range(2):r.put('bigspool',x-1.2,z,y+2.05*.92*k,k,.92,[CRIM,TEAL][k])
    r.box(X+5.4,Z+8.5,5.4,2.7,y+3.86,y+4.10,OAK*.85,-.2,WOOD,True,.06);r.ramp(X-3.0,Z+9.2,y,X+2.9,Z+9.0,y+4.1,1.5,PALE)
    r.put('gardenlamp',X+3.9,Z-11.0,None,0,.8);r.put('gardenlamp',X-3.9,Z-11.0,None,0,.8);r.put('gardenlamp',X+11.2,Z+1.9,None,0,.8)
    # a boulder outside, tall enough to look over the wall from
    r.put('boulder',X-15.6,Z-3.4,None,.4,1.25);r.put('rock',X-17.6,Z-1.6,None,1.,1.3);r.put('boulder',X+12.8,Z+13.0,None,2.,1.1);r.put('rock',X+14.8,Z+11.6,None,2.,1.2)
    # ---- dominoes, standing where somebody stood them
    X,Z=HENGE;H0=4.6
    for i in range(11):
        a=i*2*pi/11
        if i in(5,):continue
        x,z=X+6.6*cos(a),Z+6.6*sin(a);y=h2(x,z);sz=2.35;ya=pi/2-a
        if i in(2,8):r.put('domino',x+.8*cos(a),z+.8*sin(a),y+.10,ya,sz,ONE*.95,False,rx=-pi/2+.06);r.cbox(x+2.6*cos(a),z+2.6*sin(a),1.0,2.0,y-.5,y+.42,ya)
        else:r.put('domino',x,z,y-.25,ya,sz,(ONE if i%2 else INK*3),True,rx=(.07 if i%3==0 else 0))
    r.box(X,Z,2.6,1.6,H0-.4,H0+.95,ST_,.3,STONE,True,.14);r.put('candle',X-2.2,Z+1.4,None,0,.8);r.put('candle',X+2.1,Z-1.5,None,0,.7)
    # ---- a rocking horse that got this far
    X,Z=HORSE;H0=4.2;HC=srgb('#c9b08c')
    with T.push(r.P(X,Z,H0,-2.3)@rot('x',-.06)):
        T.of(GLOSS)
        for s in(-1,1):T.tube([(s*1.15,3.6*t,.28+.62*t*t*1.4) for t in np.linspace(-1,1,16)],.24,CRIM*.8,10)
        for yy in(-1.9,1.9):T.box((0,yy,.86),(2.5,.36,.2),CRIM*.7,bev=.05)
        for s in(-1,1):
            for yy,lean in((-1.55,-.25),(1.55,.3)):T.tube(curve([(s*.62,yy*.72,3.1),(s*.86,yy,1.9),(s*1.02,yy+lean,.9)],8),np.linspace(.52,.26,8),HC,10)
        T.tube(curve([(0,1.7,3.35),(0,.8,3.55),(0,-.8,3.5),(0,-1.9,3.7),(0,-2.5,4.7),(0,-2.9,5.7)],22),np.array([.75+.35*sin(min(1,t*1.5)*pi)-.36*max(0,t-.6)/.4 for t in np.linspace(0,1,22)]),HC,18)
        T.tube(curve([(0,-2.65,5.65),(0,-3.4,5.5),(0,-4.2,4.95)],8),np.linspace(.62,.36,8),HC,14);blob(T,(0,-4.25,4.9),.40,HC*.9,2,.02,12,8)
        for s in(-1,1):blob(T,(s*.46,-3.2,5.72),.10,INK,1,0,8,6);T.lathe([(0,0),(.18,.05),(.14,.5),(0,.75)],HC*.9,mv(s*.34,-2.62,6.1)@rot('x',.2),10)
        T.of(CLOTH);blob(T,(0,-.2,4.45),1.05,CRIM,3,.02,20,10,(1.02,1.25,.42));T.of(CLOTH)
        for i in range(11):t=i/10;blob(T,(0,-2.15-.65*t,4.4+1.95*t),.42,CREAM*.9,i,.25,9,7,(.6,1,1))
        T.tube(curve([(0,1.9,3.6),(0,2.7,3.5),(.2,3.1,2.4),(0,2.9,1.6)],12),np.linspace(.32,.10,12),CREAM*.9,10)
    r.cbox(X,Z,1.2,2.6,H0,H0+3.9,-2.3);r.cbox(X-sin(-2.3)*-0+2.7*sin(-2.3)*1.,Z+2.7*cos(-2.3),.7,1.1,H0+3,H0+6.2,-2.3)
    # ---- what grows and what lies about
    clr=[(*PIC,11),(*FORT,15.5),(*PIN,11.5),(*HENGE,9),(*HORSE,7),(*HILL,12),(116,36,7)];ok=lambda x,z:wd(x,z)>2.6 and brook(x,z)>5
    r.scatter(['rock','rock','boulder'],26,ok,clear=clr,sc_=(.7,1.35));r.scatter(['fern','hosta'],40,ok,clear=clr,solid=False,sc_=(.9,1.4));r.scatter(['bush'],12,lambda x,z:wd(x,z)>6 and brook(x,z)>7,clear=clr,sc_=(.7,1.15),avoid=2.4);r.scatter(['twig','fallenleaf','fallenleaf','acorn'],60,ok,tint=[ORNG*.7,CRIM*.6,GOLD*.6],clear=clr,solid=False,sc_=(.7,1.2))
    for x,z,s in((122,82,.62),(214,-2,.7),(158,84,.75),(120,-20,.66),(217,22,.58),(196,86,.6)):   # smaller trees, in yellow and rust
        H0=h2(x,z);M=r.P(x,z,H0);P=curve([(0,0,-.6),(.2,.2,2.6),(-.1,.3,5.6)],10)*np.array([s,s,s*1.15]);T.of(WOOD).tube(P,np.linspace(.75,.32,10)*s*1.2,TB,12,M);r.ccyl(x,z,.8*s,H0-1,H0+6*s)
        for i in range(9):a=i*2.4;d=(.4+.26*i)*s;r.put('leafy',x+d*1.1*cos(a),z+d*1.1*sin(a),H0+s*(6.2+1.1*sin(i*1.9)+(1.5 if i<3 else 0)),i,s*q.uniform(.9,1.2),[GOLD*.95,ORNG*.9,srgb('#c9a437')][(i+int(x))%3],False)
    # lamps along the way
    for x,z in((125,33.4),(138,37.4),(146,37.2),(158,38.4),(170,40.2),(135.6,27),(138.6,51),(170,28),(196,56)):r.put('gardenlamp',x,z,None,0,.8)
    r.mark('camp',*PIC,None,id='picnic',name='The Picnic',r=9);r.mark('camp',*PIN,None,id='wheels',name='Pinwheel Rise',r=10);r.mark('camp',*FORT,None,id='stock',name='The Pencil Stockade',r=12);r.mark('boss',*HILL,None,id='way',name='The Wayfarer',r=8);r.mark('spot',124,36,None,id='meadowIn')
meadow()
