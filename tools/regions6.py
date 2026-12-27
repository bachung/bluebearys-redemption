"""Beyond the meadow walls: the Needlewood to the north, the Patchwork Fields to the south and the Far Shore to the east.
They share the meadow's ground along every edge, so that all four are one piece of country."""
import math,numpy as np
from regions import *
from regions import S as Sf,A2,nz,ss,gh
from regions2 import cup,jar,bowl,planks
from regions5 import mh,wd as mwd,bx,brook,ST,bridge_
from outdoor import STRAW,SAND_
SUN=dict(dir=(-.82,-.40,.26),e=7.4,col=(1.,.62,.34));SKYC=(.34,.27,.36);STN=srgb('#9a8f80')
def near(W,x,z):
    m=99
    for P in W:
        for (a,b),(c,d) in zip(P,P[1:]):t=min(1,max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));m=min(m,math.hypot(x-a-(c-a)*t,z-b-(d-b)*t))
    return m
def level(h,x,z,c,r,w,H):k=1-ss(r,r+w,math.hypot(x-c[0],z-c[1]));return h*(1-k)+H*k
def land(name,b,hf,col,dens,tall,flow=lambda x,z:0.,top=20,tone=(.22,.22)):
    """ground, grass and places to hide. dens(x,z) 0..1; tall: circles (x,z,r) or a function"""
    X0,X1,Z0,Z1=b;r=Region(name,*b);gx=np.arange(X0,X1+.01,ST);gz=np.arange(Z0,Z1+.01,ST);HG=np.array([[hf(x,z) for x in gx] for z in gz]);r.terrain=dict(x0=X0,z0=Z0,step=ST,h=HG);r.top=top;r.sun=SUN;r.sky=SKYC;nx,nn=len(gx),len(gz)
    def h2(x,z):
        a=(x-X0)/ST;c=(z-Z0)/ST;i=min(nx-2,max(0,int(a)));j=min(nn-2,max(0,int(c)));f,g=min(1,max(0,a-i)),min(1,max(0,c-j));return float((HG[j,i]*(1-f)+HG[j,i+1]*f)*(1-g)+(HG[j+1,i]*(1-f)+HG[j+1,i+1]*f)*g)
    r.h=h2;v=np.array([(gx[i],-gz[j],HG[j,i]) for j in range(nn) for i in range(nx)]);g=r.G;g.of(SOIL);C=[np.asarray(col(gx[i],gz[j],HG[j,i]),float) for j in range(nn) for i in range(nx)]
    for j in range(nn-1):
        for i in range(nx-1):
            a=j*nx+i;f=[a,a+nx,a+nx+1,a+1];g.f.append([k+g.n for k in f]);g.uv.append([(v[k][0]*tone[0],v[k][1]*tone[1]) for k in f]);g.c.append(np.r_[np.mean([C[k] for k in f],0),SOIL]);g.sm.append(True)
    g.v.append(v);g.n+=len(v);r.vcol=np.array(C);D=np.zeros((nn,nx));TL=np.zeros((nn,nx));FL=np.zeros((nn,nx))
    for j in range(nn):
        for i in range(nx):
            x,z=gx[i],gz[j];t=0
            for a,c,rr in tall:
                if abs(x-a)<rr+2 and abs(z-c)<rr+2:t=max(t,1-ss(rr-.7,rr+.3,math.hypot(x-a,z-c)+.5*nz(2,x*2,z*2)))
            d=dens(x,z);D[j,i]=max(d,t);TL[j,i]=t;FL[j,i]=flow(x,z) if d>.45 else 0
    r.grass=(D,TL);r.flowers=FL
    for a,c,rr in tall:r.hide.append([a,c,rr-.35,h2(a,c)+1.3])
    return r
def ropewalk(r,a,b,ha,hb,w=1.7,sag=.55,col=CRIM):
    """planks on two ropes, from a to b"""
    L=math.hypot(b[0]-a[0],b[1]-a[1]);yaw=math.atan2(b[0]-a[0],b[1]-a[1]);N=max(4,round(L/.62));q=r.q;c,s=cos(yaw),sin(yaw);y=lambda t:ha+(hb-ha)*t-sag*sin(pi*t)
    for i in range(N):
        t=(i+.5)/N;x,z=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t;r.box(x,z,w+.25*(i%2),.50,y(t)-.11,y(t),OAK*q.uniform(.65,.95),yaw+q.uniform(-.03,.03),solid=False,bev=.03);r.cbox(x,z,w/2,L/N/2+.03,y(t)-.35,y(t),yaw)
    for e in(-1,1):
        for hh,rr in((.0,.055),(.95,.05)):r.T.of(CLOTH).tube([(a[0]+(b[0]-a[0])*t+e*(w/2+.10)*c,-(a[1]+(b[1]-a[1])*t-e*(w/2+.10)*s),y(t)+hh-.05) for t in np.linspace(0,1,12)],rr,col*.85,5)
        for t in np.linspace(0,1,max(3,round(L/2.4))):x,z=a[0]+(b[0]-a[0])*t+e*(w/2+.10)*c,a[1]+(b[1]-a[1])*t-e*(w/2+.10)*s;r.T.of(CLOTH).tube([(x,-z,y(t)-.05),(x,-z,y(t)+.92)],.03,col*.7,4)
def deck(r,x,z,hx,hz,H,yaw=0,legs=True,rail=(),leg=.17):
    """a wooden platform on pencil legs. rail: the sides that have one, of 'n','s','e','w'"""
    q=r.q;n=round(hz*2/.62);c,s=cos(yaw),sin(yaw);P=lambda a,b:(x+a*c+b*s,z-a*s+b*c)
    for i in range(n):b=-hz+(i+.5)*2*hz/n;p=P(0,b);r.box(*p,hx*2+q.uniform(-.1,.15),2*hz/n-.04,H-.13,H,OAK*q.uniform(.7,1.),yaw,solid=False,bev=.03)
    for b in(-hz*.7,hz*.7):p=P(0,b);r.box(*p,hx*2,.22,H-.38,H-.13,DARK*.8,yaw,solid=False)
    r.cbox(x,z,hx,hz,H-.34,H,yaw)
    if legs:
        for a in(-1,1):
            for b in(-1,1):p=P(a*(hx-.3),b*(hz-.3));g=r.h(*p);r.T.of(WOOD).cyl(leg,H-g+.5,DARK*.9,r.P(*p,g-.4),8);r.ccyl(*p,leg+.03,g-.5,H-.3)
    for k in rail:
        a0,b0,a1,b1={'n':(-hx,-hz,hx,-hz),'s':(-hx,hz,hx,hz),'w':(-hx,-hz,-hx,hz),'e':(hx,-hz,hx,hz)}[k];L=math.hypot(a1-a0,b1-b0);m=max(2,round(L/1.3))
        for i in range(m+1):p=P(a0+(a1-a0)*i/m,b0+(b1-b0)*i/m);r.T.of(WOOD).cyl(.06,.85,PALE*.9,r.P(*p,H),6)
        A,B=P(a0,b0),P(a1,b1);r.T.of(WOOD).tube([(A[0],-A[1],H+.85),(B[0],-B[1],H+.85)],.06,CRIM*.8,6);M_=P((a0+a1)/2,(b0+b1)/2);r.cbox(*M_,abs(a1-a0)/2+.06,abs(b1-b0)/2+.06,H,H+.9,yaw)
def swag(r,P,n,cols,sag=.8,flag=.34):
    """bunting from post to post: P is a list of (x,z,h)"""
    k=0
    for (a,b,c),(d,e,f) in zip(P,P[1:]):
        g=lambda t:np.array((a+(d-a)*t,-(b+(e-b)*t),c+(f-c)*t-sag*4*t*(1-t)));r.T.of(CLOTH).tube([g(t) for t in np.linspace(0,1,9)],.022,CREAM*.8,3);u=np.array((d-a,-(e-b),0));u/=np.linalg.norm(u)
        for i in range(n):p=g((i+.5)/n);q=[p-u*flag*.5,p+u*flag*.5,p+np.array((0,0,-flag*1.25))];r.T.of(CLOTH).add(q,[[0,1,2],[2,1,0]],[[(0,0),(1,0),(.5,1)]]*2,cols[k%len(cols)],False);k+=1
def edge(r,side,gaps=(),y0=-6,y1=34,t=.55):
    X0,X1,Z0,Z1=r.b;a0,a1=(Z0,Z1) if side in 'ew' else (X0,X1);cuts=[a0]
    for g0,g1 in gaps:cuts+=[g0,g1]
    cuts.append(a1);p={'e':X1-1.1,'w':X0+1.1,'n':Z0+1.1,'s':Z1-1.1}[side]
    for a,b in zip(cuts[::2],cuts[1::2]):
        if side in 'ew':r.cbox(p,(a+b)/2,t,(b-a)/2,y0,y1)
        else:r.cbox((a+b)/2,p,(b-a)/2,t,y0,y1)
# ================================================================ the Needlewood
MILL=(131.,-66.);CRAD=(186.,-72.);LOOK=(194.,-118.);GLADE=(137.,-124.);BANK=(121.,-84.)
WW=[[(166,-24),(166,-30),(165,-40),(160,-51),(152,-57),(144,-58.5),(137,-62)],[(165,-40),(172,-54),(180,-65)],[(188,-82),(192,-95),(193,-107)],[(183,-114),(171,-107),(163,-104),(155,-104),(147,-109),(142,-116)],[(132,-77),(130,-92),(133,-107),(135,-114)],[(178,-78),(170,-90),(171,-107)]]
wwd=lambda x,z:min(near(WW,x,z),mwd(x,z) if z>-40 else 99)
def wh(x,z):
    base=mh(x,z);k=ss(0,16,-28-z);b=brook(x,z);pd=wwd(x,z)
    h=2.4+1.9*nz(0,x*1.1+40,z*1.1)+.6*nz(1,x,z)+2.6*ss(-70,-120,z)*ss(165,190,x);h=h*(.5+.5*ss(1,9,pd));h=h*ss(3,15,b)+.3*(1-ss(3,15,b))
    h+=7.2*(1-ss(3.4,15,math.hypot(x-BANK[0],z-BANK[1])))
    h=level(h,x,z,MILL,11.5,5,1.7);h=level(h,x,z,CRAD,11,6,3.4);h=level(h,x,z,LOOK,13,6,4.8);h=level(h,x,z,GLADE,10.5,5,2.3)
    h+=5.5*max(ss(-138,-147,z),1-ss(111,119,x)*1.,ss(215,223.5,x))*ss(-28,-44,z)
    h=h*ss(1.9,4.4,b)-1.75*(1-ss(.6,4.4,b));return base*(1-k)+h*k
def wood():
    q=np.random.default_rng(51);MOS,LITR,PTH=srgb('#4c6236'),srgb('#6d5838'),srgb('#7d6446')
    CL=[(*MILL,12.5),(*CRAD,12),(*LOOK,14.5),(*GLADE,12)];fl=[(MILL,10.6,.85),(CRAD,10,.55),(LOOK,12,.55),(GLADE,9.4,.25)]
    GM=srgb('#a8924a'),srgb('#7f8a3f')
    def col(x,z,h):
        n=nz(2,x,z);m=nz(1,x*1.7,z*1.7);c=MOS*(1-ss(-.2,.6,n))+LITR*ss(-.2,.6,n);c=c*(.88+.2*m);k=1-ss(0,12,-28-z);c=c*(1-k)+(GM[0]*(1-ss(-.3,.5,n))+GM[1]*ss(-.3,.5,n))*k
        p=max(1-ss(1.0,2.6,wwd(x,z)+.5*n),1-ss(2.4,4.2,brook(x,z)))
        for a,rr,w in fl:p=max(p,w*(1-ss(rr-3,rr+1,math.hypot(x-a[0],z-a[1])+m)))
        return c*(1-p)+PTH*(.85+.25*m)*p
    tall=[(159,-38,3.4),(173,-41,3.2),(150,-44,3.2),(147,-51,2.8),(151,-65,3.2),(120,-55,3.4),(119,-70,3.0),(142,-74,3.2),(141,-80,3.),(125,-97,3.2),(140,-94,3.2),(121,-112,3.2),(148,-118,3.),(124,-127,3.2),(140,-137.5,3.2),(171,-66,3.4),(174,-74,3.),(197,-64,3.2),(199,-78,3.2),(182,-88,3.2),(202,-90,3.4),(181,-98,3.2),(178,-104,2.8),(208,-105,3.2),(180,-126,3.2),(194,-134,3.2),(210,-131,3.),(165,-98,3.),(165,-116,3.2),(184,-52,3.4),(200,-48,3.4),(212,-60,3.4),(188,-40,3.4),(207,-36,3.2),(134,-40,3.4),(122,-38,3.2)]
    def dens(x,z):
        d=ss(1.2,2.8,wwd(x,z)+.4*nz(2,x,z))*ss(3.0,4.6,brook(x,z))
        for a,rr,w in fl:d*=ss(rr-1.6,rr+1.1,math.hypot(x-a[0],z-a[1])+.8*nz(1,x,z)) if w>.3 else .8
        k=ss(0,14,-28-z);return d*(1-k*(.45+.45*ss(-.3,.4,nz(3,x*1.4,z*1.4))))
    def flow(x,z):
        n=nz(2,x*1.6,z*1.6);return 1. if n>.32 else 2/3 if n<-.45 else 0
    r=land('wood',(110.,224.,-148.,-28.),wh,col,dens,tall,flow,22);T=r.T;h2=r.h;P=r.P
    r.water=dict(x0=138.,x1=164.,z0=-148.,z1=-28.,y=-.62,col=[.05,.08,.08],kind='pond');edge(r,'n');edge(r,'w');edge(r,'e');edge(r,'s',[(-9999,-9998)] if 0 else [(162.6,169.4)],-6,34,.2)
    ok=lambda x,z,p=3.2,b=4.6:wwd(x,z)>p and brook(x,z)>b and z<-31 and not any(math.hypot(x-a,z-c)<rr for a,c,rr in CL)
    HU=[srgb('#c8453a'),srgb('#3f7fb0'),srgb('#e0a63c'),srgb('#5b9a6a'),srgb('#8a5fa8'),srgb('#e8dcc0')];FG=[srgb('#3d6b46'),srgb('#2f5a44'),srgb('#4a7340'),srgb('#35604f')]
    # ---- needles stand in clumps, like bamboo; firs fill in between
    pts=[]
    def free(x,z,d):return all((x-a)**2+(z-c)**2>(d+e)**2 for a,c,e in pts)
    clumps=[(x,z) for x,z in((156,-46),(176,-47),(143,-66.5),(153,-74),(165,-59),(162,-78),(176,-88),(201,-70),(205,-82),(184,-101),(160,-112),(150,-97),(141,-101),(122,-104),(124,-117),(150,-128),(126,-137),(168,-124),(204,-137),(212,-119),(212,-97),(196,-54),(209,-47),(182,-34),(196,-34),(142,-36),(128,-48),(118,-62),(116,-93),(158,-140),(172,-116),(214,-74),(148,-86))]
    for i,(a,c) in enumerate(clumps):
        for k in range(5+i%3):
            t=k*2.4+i;d=1.05*math.sqrt(k)*1.5;x,z=a+d*cos(t),c+d*sin(t)
            if not ok(x,z,2.6) or not free(x,z,.5):continue
            pts.append((x,z,.45));r.put('needle2' if (k+i)%5==1 else 'needle',x,z,h2(x,z)-q.uniform(0,3.4),q.uniform(0,6),q.uniform(.82,1.12),HU[(i*2+k)%6],True,rx=q.uniform(-.05,.05),ry=q.uniform(-.05,.05))
    n=t=0
    while n<118 and t<6000:
        t+=1;x,z=q.uniform(113,221.5),q.uniform(-146,-33)
        if not ok(x,z,4.2,5.4) or not free(x,z,2.5) or any(math.hypot(x-a,z-c)<rr+.5 for a,c,rr in tall):continue
        pts.append((x,z,1.4));A=(q.uniform(0,6),q.uniform(.80,1.35),FG[n%4]*q.uniform(.85,1.1));n+=1
        if math.hypot(x-174,z+140)>6.5:r.put('fir',x,z,h2(x,z)-.1,*A)   # the quiet seat on top of the spools looks out over them
    for i in range(62):   # a wall of them round the edge, and up the bank behind it
        s=i/62*354;x,z=(111.5,-30-s) if s<116 else (111+s-116,-147) if s<230 else (223,-147+s-230)
        if s<346 and z<-33:r.put('fir',x+q.uniform(-1,1),z+q.uniform(-.8,.8),h2(x,z)-.2,q.uniform(0,6),q.uniform(1.1,1.5),FG[i%4]*.9,False)
    n=t=0
    while n<60 and t<4000:
        t+=1;x,z=q.uniform(113,221),q.uniform(-146,-32)
        if ok(x,z,3.0,4.8) and free(x,z,1.1):pts.append((x,z,.7));r.put('sapling',x,z,None,q.uniform(0,6),q.uniform(.7,1.2),FG[n%4]*1.1);n+=1
    CC=[(a,b,c) for a,b,c in CL];oo=lambda x,z:ok(x,z,2.4,4.8)
    r.scatter(['fern','fern','hosta'],150,oo,solid=False,sc_=(.8,1.4));r.scatter(['toadstool'],34,oo,tint=[CRIM,ORNG,PURP],sc_=(.45,.95));r.scatter(['rock','boulder','rock'],34,oo,tint=None,sc_=(.7,1.3));r.scatter(['stump'],15,oo,sc_=(.8,1.2),avoid=1.6);r.scatter(['twig','acorn','fallenleaf','fallenleaf'],90,oo,tint=[ORNG*.7,CRIM*.6,GOLD*.6],solid=False,sc_=(.7,1.2));r.scatter(['yarn'],7,oo,tint=HU,sc_=(.6,1.),avoid=1.8)
    # ---- the way in: two needles crossed over the gap in the wall
    for s in(-1,1):x=166+s*4.3;T.of(WOOD).tube([(x,28.6,h2(166,-29)-1),(166-s*1.6,28.6,h2(166,-29)+9.4)],.26,srgb('#b98f56'),12);T.of(GLOSS);blob(T,(166-s*1.75,28.6,h2(166,-29)+9.9),.62,[CRIM,BLUE][s>0],1,0,14,9);r.ccyl(x-s*.3,-28.6,.42,h2(x,-28.6)-1,h2(x,-28.6)+3)
    for s in(-1,1):r.put('gardenlamp',166+s*3.7,-31.2,None,0,.85)
    for x,z in((162.5,-46),(155.5,-57.6),(139,-56),(168.2,-51),(176,-62),(194.4,-90),(173.4,-104),(161,-107),(149.2,-111.2),(128,-86),(131.4,-101),(173,-92)):r.put('gardenlamp',x,z,None,0,.8)
    bridge_(r,-58.5);
    for i,t in enumerate(np.linspace(-3.9,3.9,6)):z=-104+.7*sin(i*2.1);r.put('step',bx(-104)+t,z,-.40+.06*sin(i*3),i*1.3,.86)
    for i in range(44):
        z=q.uniform(-145,-31);s=q.choice([-1,1]);x=bx(z)+s*q.uniform(2.6,3.7)
        if min(abs(z+58.5),abs(z+104))>2.8:r.put(['reeds','rock','fern'][i%3],x,z,h2(x,z)-.05,z,q.uniform(.6,1.))
    # ---- the Pencil Mill
    X,Z=MILL;H=1.7;C6=[GOLD,CRIM,BLUE,GREEN,PURP,TEAL]
    deck(r,X-6.6,Z+4.6,3.2,2.6,H+3.1,.25,rail=('n','w'));r.ramp(X+1.6,Z+7.2,H,X-3.6,Z+5.4,H+3.1,1.5,PALE)
    for k in range(5):r.put('pencillog',X-7.2+.5*(k==3),Z-3.6-.98*(k%3)+.5*(k>2),H+(.80 if k>2 else 0),.12,.95,C6[k])   # stacked ready
    with T.push(P(X+7.6,Z-4.0,H,.5)):   # the great sharpener
        T.of(METAL).prism([(-1.8,-.9),(1.8,-.9),(1.5,.9),(-1.5,.9)],2.3,ONE*.62,None,bev=.10);T.of(GLOSS).box((0,-.06,2.36),(3.1,.62,.10),ONE*.9,rot('x',.12),bev=.02);T.of(METAL).cyl(.17,.14,GOLD,mv(0,0,2.42),12)
        for y,R_ in((-.9,rot('x',pi/2)),(.9,rot('x',-pi/2))):   # a pencil hole with a brass collar on each face, under a red maker's plate
            T.of(METAL).cyl(.62,.10,GOLD*.9,mv(-.55,y,1.05)@R_,20);T.of(GLOSS).cyl(.46,.12,ONE*.02,mv(-.55,y,1.05)@R_,20);T.of(GLOSS).box((.85,y,1.45),(.95,.10,.62),CRIM,None,bev=.03);T.of(METAL).box((.85,y*1.06,1.45),(.62,.06,.10),GOLD,None,bev=.01);T.of(METAL).box((0,y,.16),(2.9,.10,.22),ONE*.34,None,bev=.02)
        for x,t_ in((-1.68,.16),(1.68,-.16)):   # ridges to hold on to
            for k in range(5):T.of(METAL).box((x,0,.55+.32*k),(.16,1.35,.14),ONE*.40,rot('z',t_),bev=.03)
        T.of(WOOD)
        for k in range(16):a=k*.55;T.tube(curve([((.55+.05*k)*cos(a)-2.4,(.55+.05*k)*sin(a)-1.9,.10+.05*(k%4)),((.75+.05*k)*cos(a+.5)-2.4,(.75+.05*k)*sin(a+.5)-1.9,.32+.05*(k%3)),((.6+.05*k)*cos(a+1.1)-2.4,(.6+.05*k)*sin(a+1.1)-1.9,.12)],6),.05,srgb('#e2bd86') if k%3 else C6[k%6],4)
    r.cbox(X+7.6,Z-4.,1.8,.95,H,H+2.4,.5);r.put('brazier',X+.4,Z-.4,None,0,1.1);r.put('crate',X+7.4,Z+4.4,None,.3,1.1);r.put('crate',X+8.6,Z+3.4,None,.8,1.0);r.put('bucket',X-9.2,Z-.4,None);r.put('bigspool',X+4.2,Z+8.6,None,0,.9,GREEN);r.put('banner',X-6.6,Z+2.0,H+3.0,.25,.62,None,False)
    # the pile on the bank is only held by a rope: the pile itself is put there by the game
    BX,BZ=BANK;BH=h2(BX,BZ)
    for s in(-1,1):x,z=BX+3.0+s*2.7*cos(.7),BZ+2.6-s*2.7*sin(.7);T.of(WOOD).cyl(.16,1.9,DARK,P(x,z,h2(x,z)-.4),8);r.ccyl(x,z,.2,h2(x,z)-1,h2(x,z)+1.5)
    # ---- the Cat's Cradle: needles in a ring, wool between them
    X,Z=CRAD;H=3.4
    for i in range(9):
        a=i*2*pi/9+.15;x,z=X+9.4*cos(a),Z+9.4*sin(a)
        if wwd(x,z)>1.8:r.put('needle',x,z,h2(x,z)-4,a,1.,CRIM,True,rx=.05*cos(a),ry=.05*sin(a))
        if i in(1,3,6,8):b=a+pi/9;x,z=X+9.0*cos(b),Z+9.0*sin(b);r.put('cobweb',x,z,H+2.2,-b+pi/2,1.0,CRIM,False)
    r.put('yarn',X+1.4,Z-1.6,None,.4,1.75,CRIM);r.put('yarn',X+4.6,Z+.6,None,1.,1.0,srgb('#a01522'));r.put('crate',X-5.6,Z-4.2,None,.4,1.1);r.put('basket',X-4.6,Z+5.4,None);r.put('brazier',X-2.6,Z+1.4,None);r.put('stump',X+6.2,Z-4.8,None,0,1.1);r.put('bigspool',X+5.0,Z+5.6,None,0,.95,CRIM)
    # ---- the Lookouts: four decks, joined by rope
    X,Z=LOOK;H=4.8;U=H+4.3;DK=[(X-7.2,Z+6.6),(X+7.4,Z+6.6),(X+7.6,Z-6.8),(X-7.2,Z-6.8)]
    for i,(x,z) in enumerate(DK):deck(r,x,z,2.3,2.3,U+(.9 if i==2 else 0),0,True,[('w',),('s',),('n','e'),('w','n')][i],.2)
    ropewalk(r,(X-4.9,Z+6.6),(X+5.1,Z+6.6),U,U);ropewalk(r,(X+7.5,Z+4.3),(X+7.6,Z-4.5),U,U+.9);ropewalk(r,(X+5.3,Z-6.8),(X-4.9,Z-6.8),U+.9,U)
    r.ramp(X-7.4,Z+16.6,h2(X-7.4,Z+16.6),X-7.2,Z+8.9,U,1.5,PALE);r.ramp(X-15.4,Z-6.6,h2(X-15.4,Z-6.6),X-9.5,Z-6.8,U,1.5,PALE)
    for i,(x,z) in enumerate(DK):   # a roof of felt on the tallest
        if i==2:
            for s,e in((-1,-1),(1,-1),(1,1),(-1,1)):T.of(WOOD).cyl(.08,2.7,DARK,P(x+s*2,z+e*2,U+.9),7)
            T.of(LEAF).lathe([(3.1,0),(3.0,.05),(.2,1.9),(0,1.95)],srgb('#3d6b46'),P(x,z,U+3.5,pi/4),4,smooth=False);r.cbox(x,z,2.2,2.2,U+3.5,U+4.6)
    r.put('brazier',X,Z,None,0,1.15);r.put('crate',X-2.6,Z-8.6,None,.3,1.1);r.put('crate',X+3.4,Z+9.4,None,.2,1.1);r.put('bigspool',X-10.4,Z+.4,None,0,.95,GREEN);r.put('basket',X+10.2,Z-.6,None);r.put('banner',DK[1][0]-1,DK[1][1]-2.34,U-.1,0,.6,None,False)
    # ---- the glade
    X,Z=GLADE;H=2.3
    for i in range(8):a=i*pi/4+.4;x,z=X+9.4*cos(a),Z+9.4*sin(a);(r.put('toadstool',x,z,None,a,1.5,[CRIM,srgb('#d8d0c0')][i%2]) if wwd(x,z)>2.4 else None)
    r.put('stump',X-1.6,Z-6.6,None,0,2.1);r.put('candle',X-3.6,Z-5.2,None,0,.9);r.put('candle',X+.9,Z-5.4,None,0,.8);r.put('boulder',X-8.2,Z-7.4,None,0,1.2);r.put('candle',X+7.6,Z+3.8,None,0,.9)
    # ---- the pool where the stream begins to be a stream, and the tallest stack of spools in the wood
    X,Z=174.,-140.;r.b;y=h2(X,Z)
    for k in range(3):r.put('bigspool',X,Z,y+k*2.0,k,.98,[BLUE,GOLD,BLUE][k])
    r.put('bigspool',X-2.6,Z+1.4,y,1,.9,CRIM);r.put('crate',X-4.4,Z+2.4,None,.3,1.0)
    r.put('potside',150,-79,None,1.2,1.);r.put('basket',206,-56,None);r.put('potside',118.5,-119,None,-.6,1.)
    r.mark('camp',*MILL,None,id='mill',name='The Pencil Mill',r=11);r.mark('camp',*CRAD,None,id='cradle',name='The Cat’s Cradle',r=10.5);r.mark('camp',*LOOK,None,id='lookout',name='The Lookouts',r=13);r.mark('boss',*GLADE,None,id='hunt',name='The Huntress',r=9)
# ================================================================ the Patchwork Fields
CROW=(135.,122.);BARN=(189.,124.);FAIR=(177.,150.);WIND=(139.,172.);KING=(201.,186.)
zb=lambda z:[(bx(z)-6.4,z),(bx(z)+6.4,z)]
FW=[[(164,88),(164,94),(165,104),(170,118),(175,134),(176.5,141)],[(165,104),zb(113)[1],zb(113)[0],(141,118)],[(170,118),(182,122)],[(168.5,156),zb(166)[1],zb(166)[0],(145,170)],[(184,157),(192,168),(197,176)],[(193,135),(199,150),(197,164),(192,168)],[(135,133.5),(134,150),(136,161)]]
fwd_=lambda x,z:min(near(FW,x,z),mwd(x,z) if z<104 else 99)
TH=.21;CW,CH=17.5,15.5
def patch(x,z):
    """which patch of the quilt, how far across it (0..1 twice), and the distance to its nearest seam"""
    u=(x-110)*cos(TH)+(z-92)*sin(TH);v=-(x-110)*sin(TH)+(z-92)*cos(TH)+60;j=math.floor(v/CH);u+=CW*(.5 if j%2 else 0);i=math.floor(u/CW);a,b=u/CW-i,v/CH-j;return i,j,a,b,min(a*CW,(1-a)*CW,b*CH,(1-b)*CH)
KIND={}   # filled in below: what grows where
def kind(i,j):return (i*7+j*5+(i*j)%3)%9
def fh(x,z):
    base=mh(x,z);k=ss(0,14,z-92);b=brook(x,z);pd=fwd_(x,z);h=2.3+2.2*nz(0,x*.8+9,z*.8)+3.0*ss(150,212,z)*ss(170,215,x)
    h=h*(.45+.55*ss(1,9,pd));i,j,a,c,e=patch(x,z);pf=(1-abs(2*a-1)**5)*(1-abs(2*c-1)**5);h+=.62*(pf-.55)*ss(1.6,4.5,pd)
    h=h*ss(3,15,b)+.25*(1-ss(3,15,b));h+=5.4*(1-ss(9,27,math.hypot(x-WIND[0]+4,z-WIND[1])))
    h=level(h,x,z,CROW,11.5,5,1.6);h=level(h,x,z,(BARN[0]+6,BARN[1]),16.5,5,2.6);h=level(h,x,z,FAIR,11,5,2.0);h=level(h,x,z,(WIND[0]-1,WIND[1]),11.2,6,6.4);h=level(h,x,z,KING,11,5,4.2)
    h+=4.*max(ss(203,211.5,z),1-ss(111,118,x),ss(216,223.5,x))*ss(92,106,z);h=h*ss(1.9,4.4,b)-1.75*(1-ss(.6,4.4,b));return base*(1-k)+h*k
def fields():
    q=np.random.default_rng(77);GM=srgb('#a8924a'),srgb('#7f8a3f');PTH=srgb('#a87f52')
    QC=[srgb(c) for c in('#d6a63e','#8a7bb0','#c9705a','#6f9a4a','#7f9a48','#8a9a4e','#cfb068','#9aa84a','#6e8a3c')]   # by what grows there
    fl=[(CROW,11,.35),((BARN[0]+2,BARN[1]),12,.8),(FAIR,10,.7),((WIND[0],WIND[1]),10,.55),(KING,10,.95)];CL=[(*CROW,12.5),(BARN[0]+6,BARN[1],17.5),(*FAIR,12.5),(WIND[0]-1,WIND[1],13.5),(*KING,15.5)]
    def col(x,z,h):
        n=nz(2,x,z);m=nz(1,x,z);i,j,a,b,e=patch(x,z);c=QC[kind(i,j)]*(.9+.14*((i+2*j)%3)/2);c=c*(.92+.14*m)*(1 if (int(a*CW/1.1)%2) or kind(i,j) in(6,7) else .84);c=c*(.62+.38*ss(.05,.9,e));k=1-ss(1,9,z-92);c=c*(1-k)+(GM[0]*(1-ss(-.3,.5,n))+GM[1]*ss(-.3,.5,n))*k
        p=max(1-ss(1.0,2.4,fwd_(x,z)+.5*n),1-ss(2.5,4.4,brook(x,z)))
        for a_,rr,w in fl:p=max(p,w*(1-ss(rr-3,rr+1,math.hypot(x-a_[0],z-a_[1])+m)))
        return c*(1-p)+PTH*(.85+.25*m)*p
    tall=[(172,100,3.4),(157,98,3.2),(150,103,3.),(176,112,3.2),(160,120,3.4),(146,131,3.4),(124,112,3.2),(122,131,3.4),(127,139,3.2),(184,137.5,3.2),(178,116,2.6),(174,128,2.8),(203,143.5,3.4),(192,149,3.2),(189,160,3.2),(206,160,3.4),(165,143,3.),(166,165,3.4),(178,168,3.4),(127,160,3.2),(150,158,3.),(149,183,3.4),(126,186,3.2),(140,189,3.4),(160,180,3.4),(172,190,3.4),(183,182,3.2),(186,196,3.4),(214,172,3.2),(160,199,3.4),(214,112,3.4),(202,103,3.4),(188,104,3.2),(140,100,3.4),(124,99,3.2)]
    CROP={}
    def dens(x,z):
        d=ss(1.2,2.8,fwd_(x,z)+.4*nz(2,x,z))*ss(3.0,4.6,brook(x,z))
        for a,rr,w in fl:d*=ss(rr-1.6,rr+1.1,math.hypot(x-a[0],z-a[1])+.8*nz(1,x,z)) if w>.4 else .55
        i,j,a,b,e=patch(x,z);K=kind(i,j);k=ss(0,8,z-92);return d*(1-k+k*{0:1.,1:.35,2:.35,3:.4,4:.3,5:.4,6:.62,7:1.,8:.2}[K]*ss(.3,1.1,e))
    def flow(x,z):i,j,*_=patch(x,z);return {7:1/3 if (i+j)%2 else 2/3}.get(kind(i,j),0.) if nz(2,x*2,z*2)>-.15 else 0.
    r=land('fields',(110.,224.,92.,212.),fh,col,dens,tall,flow,22);T=r.T;h2=r.h;P=r.P
    r.water=dict(x0=136.,x1=166.,z0=92.,z1=212.,y=-.62,col=[.10,.09,.08],kind='pond');edge(r,'s');edge(r,'w');edge(r,'e');edge(r,'n',[(160.6,167.4)],-6,34,.2)
    ok=lambda x,z,p=2.4,b=4.8:fwd_(x,z)>p and brook(x,z)>b and z>95.5 and 112.5<x<221.5 and z<209.5 and not any(math.hypot(x-a,z-c)<rr for a,c,rr in CL);tl=lambda x,z:any(math.hypot(x-a,z-c)<rr+.2 for a,c,rr in tall)
    # ---- seams, in running stitch
    U=lambda u,v:(110+u*cos(TH)-(v-60)*sin(TH),92+u*sin(TH)+(v-60)*cos(TH))
    def stitch(u0,v0,u1,v1,c):
        L=math.hypot(u1-u0,v1-v0);n=round(L/1.16)
        for k in range(n):
            t=(k+.5)/n;x,z=U(u0+(u1-u0)*t,v0+(v1-v0)*t)
            if 111.5<x<222.5 and 96<z<210.5 and fwd_(x,z)>1.3 and brook(x,z)>4.4 and not any(math.hypot(x-a,z-c)<rr-1.2 for a,c,rr in CL):d=U(u1,v1);e=U(u0,v0);w=math.atan2(d[0]-e[0],d[1]-e[1]);y=h2(x,z);s=(h2(x+.4*sin(w),z+.4*cos(w))-h2(x-.4*sin(w),z-.4*cos(w)))/.8;r.put('stitch',x,z,y+.03,w,1.,c,False,rx=math.atan(s))
    for j in range(0,16):
        o=CW*(.5 if j%2 else 0)
        for i in range(-1,11):
            u=i*CW-o;c=[CREAM,CRIM*.9,CREAM,BLUE*1.1][(i+j)%4];stitch(u,j*CH,u+CW,j*CH,c);stitch(u,j*CH,u,(j+1)*CH,c)
    # ---- crops, in rows
    seen=set();ROW={1:('lavender',1.5,1.9,1.05),2:('tulip',1.55,2.2,.62),3:('sunflower',2.5,3.0,1.0),4:('hosta',1.9,2.3,.95),5:('pincushion',3.0,3.4,.85),8:('corn',1.75,2.3,1.05)};TU=[CRIM,GOLD,PINK if 'PINK' in globals() else srgb('#e08aa8'),ORNG]
    for z in np.arange(94,211,4.):
        for x in np.arange(111,224,4.):seen.add(patch(x,z)[:2])
    for i,j in sorted(seen):
        K=kind(i,j)
        if K not in ROW:continue
        n,du,dv,s0=ROW[K]
        for a in np.arange(1.5,CW-1.2,dv):
            for b in np.arange(1.4,CH-1.1,du):
                u,v=(i*CW-CW*(.5 if j%2 else 0))+a,j*CH+b;x,z=U(u,v);x+=q.uniform(-.14,.14);z+=q.uniform(-.14,.14)
                if not ok(x,z,2.0,5.2) or tl(x,z) or q.uniform()<.05:continue
                r.put(n,x,z,None,(-.95 if K==3 else 0)+q.uniform(-.3,.3) if K==3 else q.uniform(0,6),s0*q.uniform(.85,1.12),{2:TU[(i+j)%4],3:GOLD*1.12,5:[CRIM,ORNG,CRIM*.9][int(q.integers(3))]}.get(K),K==5)
                if K in(3,8):r.hide.append([x,z,.75,h2(x,z)+1.3])
    hay=0
    for i,j in sorted(seen):
        if kind(i,j)==6:
            for a,b in((4.6,4.),(12.4,9.8),(6.,12.)):
                x,z=U((i*CW-CW*(.5 if j%2 else 0))+a,j*CH+b)
                if ok(x,z,3.4,6) and not tl(x,z):r.put('hayroll' if hay%4 else 'haybale',x,z,None,q.uniform(0,3),q.uniform(.95,1.2));hay+=1
    # ---- way in: two bobbins and a sampler
    for s in(-1,1):r.put('bigspool',164+s*4.6,93.4,None,0,1.0,[CRIM,GOLD][s>0]);r.put('bigspool',164+s*4.6,93.4,h2(164+s*4.6,93.4)+2.05,0,.8,[GOLD,CRIM][s>0]);r.put('gardenlamp',164+s*3.4,97,None,0,.85)
    y=h2(164,93.4);swag(r,[(159.4,93.4,y+4.0),(168.6,93.4,y+4.0)],11,[CRIM,CREAM,GOLD,BLUE],.7,.5)
    for x,z in((167.4,111),(159.6,110),(142.4,113.4),(178,119.4),(172.4,129),(167,160.6),(147,166.4),(189.6,162.6),(194.8,141),(136.4,142),(131.8,155)):r.put('gardenlamp',x,z,None,0,.8)
    bridge_(r,113.);bridge_(r,166.)
    for i in range(52):
        z=q.uniform(95,209);s=q.choice([-1,1]);x=bx(z)+s*q.uniform(2.6,3.7)
        if min(abs(z-113),abs(z-166))>2.8:r.put(['reeds','reeds','rock'][i%3],x,z,h2(x,z)-.05,z,q.uniform(.6,1.))
    for i in range(6):z=[128,140,152,178,190,202][i];r.put('step',bx(z)-2.,z,-.40,i,.86);r.put('step',bx(z),z+.6,-.42,i*2,.86);r.put('step',bx(z)+2.,z-.2,-.40,i*3,.86)
    # hedge of bushes and small trees along the far edges
    AU=[GOLD*.95,ORNG*.9,srgb('#c9a437'),srgb('#a8b04a')];TB=srgb('#5b4238')
    for i in range(46):
        s=i/46*348;x,z=(112,96+s) if s<114 else (112+s-114,210.4) if s<224 else (222.4,210-s+224)
        [r.put('leafy',x+q.uniform(-1.6,1.6),z+q.uniform(-1.2,1.2),h2(x,z)+.5+.7*(k==1),q.uniform(0,6),q.uniform(.75,1.05),AU[(i+k)%4]*q.uniform(.75,1.05),False) for k in range(3)]
    for x,z,s in((116,106,.7),(128,150,.62),(219,130,.7),(214,199,.72),(152,203,.66),(118,199,.7),(182,204,.62),(216,152,.6),(178,96.5,.6)):
        H0=h2(x,z);M=P(x,z,H0);C_=curve([(0,0,-.6),(.2,.2,2.6),(-.1,.3,5.6)],10)*np.array([s,s,s*1.15]);T.of(WOOD).tube(C_,np.linspace(.75,.32,10)*s*1.2,TB,12,M);r.ccyl(x,z,.8*s,H0-1,H0+6*s)
        for i in range(9):a=i*2.4;d=(.4+.26*i)*s;r.put('leafy',x+d*1.1*cos(a),z+d*1.1*sin(a),H0+s*(6.2+1.1*sin(i*1.9)+(1.5 if i<3 else 0)),i,s*q.uniform(.9,1.2),AU[(i+int(x))%4],False)
        for k in range(5):a=q.uniform(0,6.28);r.put('apple',x+1.9*cos(a),z+1.9*sin(a),None,a,q.uniform(.5,.7),[CRIM,GREEN*1.3][k%2],False)
    # ---- Scarecrow Acre: the ones that never move. The rest are put there by the game
    X,Z=CROW;H=1.6
    for a,b,w in((-8.4,-5.6,.4),(8.6,-6.2,-.5),(-9.2,5.8,1.2),(2.4,9.4,3.0),(9.0,4.6,-1.4),(-1.0,-9.6,.1)):r.put('scarecrow',X+a,Z+b,None,w,1.05,None,True)
    r.put('brazier',X-.6,Z+.4,None,0,1.1);r.put('cart',X+4.6,Z-6.6,None,.5);r.put('haybale',X-5.6,Z+7.6,None,.4);r.put('haybale',X-6.4,Z+8.9,None,.1);r.put('haybale',X-5.9,Z+8.2,H+1.0,.9);r.put('crate',X+6.8,Z+7.6,None,.3,1.1);r.put('basket',X-7.4,Z-.6,None);r.put('banner',X+.4,Z+9.62,H+4.1,pi,.62,None,False)
    for s in(-1.4,2.2):r.put('pencil',X+s*1.,Z+9.8,None,0,1.32,None,True)
    # ---- the Hay Barn
    BX,BZ=BARN[0]+11.5,BARN[1];H=2.6;hx,hz=6.8,6.6;RD=srgb('#a8392c');WT=srgb('#e9dfc8');EV=6.6;RG_=10.6
    def wallp(x0,z0,x1,z1,h0,h1,out):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);n=max(1,round(L/.62))
        for i in range(n):t=(i+.5)/n;r.box(x0+(x1-x0)*t,z0+(z1-z0)*t,L/n-.03,.22,h0+q.uniform(0,.04),h1,RD*q.uniform(.82,1.12),yaw,solid=False,bev=.03,us=.3)
        r.cbox((x0+x1)/2,(z0+z1)/2,L/2,.20,h0-1,h1,yaw)
    wallp(BX+hx,BZ+hz,BX+hx,BZ-hz,H,H+EV,1);wallp(BX-hx,BZ-hz,BX+hx,BZ-hz,H,H+EV,1);wallp(BX-hx,BZ+hz,BX-2.4,BZ+hz,H,H+EV,1);wallp(BX+.4,BZ+hz,BX+hx,BZ+hz,H,H+EV,1);wallp(BX-2.4,BZ+hz,BX+.4,BZ+hz,H+3.2,H+EV,1)
    for z0,z1,h0 in((-hz,-2.7,0),(2.7,hz,0),(-2.7,2.7,4.5)):wallp(BX-hx,BZ+z0,BX-hx,BZ+z1,H+h0,H+EV,1)
    for sx in(-1,1):   # gables
        n=20
        for i in range(n):
            t=(i+.5)/n*2-1;hh=(RG_-EV)*(1-abs(t));x=BX+sx*hx
            if sx<0 and abs(t)<.16:hh0=2.0
            else:hh0=0
            if hh>hh0+.1:r.box(x,BZ+t*hz,.2,hz*2/n-.03,H+EV+hh0,H+EV+hh,RD*q.uniform(.82,1.12),0,solid=False,bev=.02)
        r.cbox(BX+sx*hx,BZ,.2,hz*.6,H+EV,H+EV+2)
    for s in(-1,1):   # roof, shingled in felt
        N=9;sl=math.atan2(RG_-EV,hz);LL=math.hypot(hz+.9,(RG_-EV)*(hz+.9)/hz)
        for i in range(N):
            t0=i/N;y0,y1=(hz+.9)*(1-t0),(hz+.9)*(1-(i+1.18)/N);h0=H+EV+(RG_-EV)*(1-y0/hz)+.12;h1=H+EV+(RG_-EV)*(1-y1/hz)+.12;c=srgb('#5d5348')*(.85+.3*((i*5)%4)/4);V=[(BX-hx-.6,-(BZ+s*y0),h0+.12),(BX+hx+.6,-(BZ+s*y0),h0+.12),(BX+hx+.6,-(BZ+s*y1),h1),(BX-hx-.6,-(BZ+s*y1),h1)];T.of(WOOD).add(V if s>0 else V[::-1],[[0,1,2,3],[3,2,1,0]],[[(0,0),(4,0),(4,.4),(0,.4)]]*2,c,False)
        for k in range(3):a,b=[(hz+.9)*(1-(k+e)/3) for e in(0,1)];m=(a+b)/2;r.cbox(BX,BZ+s*m,hx+.6,abs(a-b)/2,H+EV+(RG_-EV)*(1-a/hz),H+EV+(RG_-EV)*(1-b/hz)+.25)
    for z in(-hz,hz):r.box(BX,BZ+z,hx*2+.3,.3,H+EV-.2,H+EV+.05,WT*.9,0,solid=False)
    for x,z in((BX-hx,BZ-2.8),(BX-hx,BZ+2.8)):r.box(x,z,.34,.3,H,H+4.7,WT,0,solid=False)
    r.box(BX-hx,BZ,.34,5.9,H+4.5,H+4.8,WT,0,solid=False)
    for s in(-1,1):   # the doors, thrown open
        with T.push(P(BX-hx-1.3,BZ+s*4.6,H,s*.95)):
            T.of(WOOD);[T.box((-1.25+.5*k,0,2.2),(.47,.14,4.3),RD*q.uniform(.85,1.1),bev=.02) for k in range(6)];[T.box((0,-.10*e,2.2),(3.2,.08,.3),WT,rot('y',.93*w),bev=.02) for e in(-1,1) for w in(-1,1)];[T.box((0,-.10*e,z),(3.0,.08,.26),WT,bev=.02) for e in(-1,1) for z in(.3,4.1)]
        r.cbox(BX-hx-1.3,BZ+s*4.6,1.5,.16,H,H+4.4,s*.95)
    LF=H+4.1;planks_=[(BX+3.2,BZ,3.5,hz-.15)]   # the loft, half the barn deep
    for i in range(20):z=BZ-hz+.15+(i+.5)*(2*hz-.3)/20;r.box(BX+3.3,z,6.8,(2*hz-.3)/20-.03,LF-.14,LF,OAK*q.uniform(.7,1.),0,solid=False,bev=.02)
    r.cbox(BX+3.3,BZ,3.4,hz-.15,LF-.36,LF);[ (T.of(WOOD).cyl(.16,LF-H,DARK,P(BX+.2,BZ+z,H),8),r.ccyl(BX+.2,BZ+z,.2,H,LF)) for z in(-5,-1.6,1.6,5)]
    r.ramp(BX-5.2,BZ-5.6,H,BX+.1,BZ-5.6,LF,1.3,PALE);[r.put('haybale',BX+x,BZ+z,LF+y,w,1.05) for x,z,y,w in((5.2,4.8,0,.1),(5.0,3.4,0,1.5),(5.2,4.2,1.05,.3),(5.4,-4.6,0,.2),(3.0,5.3,0,.0))];[r.put('haybale',BX+x,BZ+z,H+y,w,1.1) for x,z,y,w in((5.2,-4.8,0,1.5),(5.4,-2.2,0,1.6),(5.3,-3.6,1.1,1.5),(4.4,5.4,0,.1))]
    r.put('lantern',BX-2.4,BZ,H+6.2,0,1.2,None,False);r.light(BX-2.4,BZ,H+5.8,(1.,.62,.3),7.);T.of(CLOTH).tube([(BX-2.4,-BZ,H+7),(BX-2.4,-BZ,H+RG_)],.03,CREAM*.6,4)
    T.of(WOOD).box((BX-hx-1.0,-BZ,H+EV+1.7),(3.0,.3,.34),DARK,bev=.04);r.put('cart',BARN[0]-2.4,BARN[1]+8.2,None,2.9);r.put('hayroll',BARN[0]-5.8,BARN[1]-6.6,None,.7,1.15);r.put('hayroll',BARN[0]-7.0,BARN[1]+4.8,None,-.4,1.1);r.put('brazier',BARN[0]-1.0,BARN[1]-1.2,None,0,1.1);r.put('crate',BARN[0]+2.2,BARN[1]-8.6,None,.2,1.1);r.put('crate',BARN[0]+3.4,BARN[1]-8.0,None,.7,1.0);r.put('banner',BX-hx-.2,BZ+4.7,H+5.9,-pi/2,.62,None,False)
    # ---- the windmill. Its sails are hung by the game
    X,Z=WIND[0]-8.6,WIND[1];H=6.4;CRE=srgb('#e6dac0');n=26;TW=lambda t:3.7-1.35*t
    for i in range(n):
        t0,t1=i/n,(i+1.12)/n;T.of(WOOD).lathe([(TW(t0)+.10,H-.5+12.5*t0),(TW(t1),H-.5+12.5*t1)],(CRE if i%2 else CRE*.9)*q.uniform(.94,1.05),P(X,Z),20,smooth=False)
    T.of(WOOD).lathe([(3.0,0),(2.9,.3),(2.1,1.8),(.6,2.8),(0,2.95)],srgb('#8f3a2c'),P(X,Z,H+12.),20);T.tube([(X+2.0,-Z,H+9.0+2.8),(X+4.7,-Z,H+9.1)],.28,DARK,10) if 0 else T.box((X+2.6,-Z,H+9.),(3.2,.5,.5),DARK,bev=.05)
    for k in range(4):r.ccyl(X,Z,TW((k+.5)/4),H-1+3.2*k,H+3.2*(k+1))
    r.ccyl(X,Z,2.7,H+12.6,H+14.6);r.box(X+3.55,Z+1.2,.24,1.5,H,H+2.7,DARK*.9,0,solid=False);r.box(X+3.66,Z+1.2,.10,1.8,H+2.7,H+2.95,CRIM*.8,0,solid=False)
    for a,hh in((.5,5.4),(-.7,8.0),(2.4,6.2),(-2.3,4.4)):
        t=(hh+.5)/12.5;x,z=X+(TW(t)+.02)*cos(a),Z+(TW(t)+.02)*sin(a);T.of(WOOD).box((0,0,0),(.95,.16,1.15),WT,P(x,z,H+hh,pi/2-a),bev=.03);r.E.of(EMIT).box((0,-.10,0),(.62,.03,.82),np.array((5.,2.9,1.1)),P(x,z,H+hh,pi/2-a),bev=.0)
    # a gallery half way up, reached by a stair that goes round
    GA=H+4.6;R1=5.3
    for i in range(24):
        a=i*2*pi/24;x,z=X+4.2*cos(a),Z+4.2*sin(a);r.box(x,z,2.2,1.42,GA-.13,GA,OAK*q.uniform(.7,1.),-a,solid=False,bev=.02);r.cbox(x,z,1.1,.72,GA-.36,GA,-a)
        if i%2==0 and not(5<=i<=7):x,z=X+5.2*cos(a),Z+5.2*sin(a);T.of(WOOD).cyl(.06,.9,PALE*.9,P(x,z,GA),6)
        if i%4==2:x,z=X+4.9*cos(a),Z+4.9*sin(a);T.of(WOOD).tube([(x,-z,GA-.2),(X+3.3*cos(a),-(Z+3.3*sin(a)),GA-2.4)],.12,DARK,6)
    r.ramp(X+1.6,Z+14.6,h2(X+1.6,Z+14.6),X+1.4,Z+5.0,GA,1.5,PALE)
    X,Z=WIND;r.put('brazier',X+2.6,Z-1.2,None,0,1.1);r.put('sandbag',X+5.4,Z-6.4,None,.3,1.5);r.put('sandbag',X+4.2,Z-7.2,None,.8,1.5);r.put('sandbag',X+4.9,Z-6.8,H+.62,.5,1.4);r.put('cart',X+4.4,Z+7.4,None,2.4);r.put('crate',X-3.2,Z-8.6,None,.3,1.1);r.put('basket',X+7.0,Z+2.2,None);r.put('hayroll',X-1.6,Z+9.4,None,1.2,1.1);r.put('banner',X-8.6+3.9,Z-2.2,H+4.3,pi/2,.6,None,False)
    # ---- the Straw King's ring, trodden into the corn
    X,Z=KING;H=4.2;k=0
    for a in np.arange(0,2*pi,.155):
        for d in(12.4,14.2):
            x,z=X+d*cos(a+.05*(d>13)),Z+d*sin(a+.05*(d>13))
            if fwd_(x,z)>2.3:r.put('corn',x,z,None,q.uniform(0,6),q.uniform(.95,1.2),None,False);r.hide.append([x,z,.8,h2(x,z)+1.3]);k+=1
    for t in np.linspace(0,1,120):a=t*17;d=1.6+8.2*t;x,z=X+d*cos(a),Z+d*sin(a);r.put('strawlay',x,z,H+.02,pi/2-a+q.uniform(-.3,.3),q.uniform(.9,1.3),None,False)
    for x,z,y,w in((-2.3,-8.2,0,0),(0,-8.4,0,.0),(2.3,-8.2,0,0),(0,-8.5,1.05,0),(-2.4,-8.3,1.05,.2),(2.4,-8.3,1.05,-.2)):r.put('haybale',X+x,Z+z,H+y,w,1.08)
    r.put('scarecrow',X-6.4,Z-7.0,None,.6,1.2);r.put('scarecrow',X+6.6,Z-6.8,None,-.6,1.2);r.put('candle',X-8.6,Z+2.6,None,0,.9);r.put('candle',X+8.6,Z+2.4,None,0,.9)
    # ---- the fair: poles, bunting, stalls. The roundabout and the shooting gallery are the game's
    X,Z=FAIR;H=2.0;PO=[(X+10.2*cos(a),Z+10.2*sin(a)) for a in np.linspace(.3,2*pi+.3,8,endpoint=False)]
    for i,(x,z) in enumerate(PO):r.put('cane' if i%2 else 'roofpost',x,z,None,i,1.0 if i%2 else 1.55)
    y=[h2(*p)+4.0 for p in PO];L=[(p[0],p[1],b) for p,b in zip(PO,y)]
    for i in range(8):
        a,b=L[i],L[(i+1)%8];m=((a[0]+b[0])/2,(a[1]+b[1])/2);swag(r,[a,b],8,[CRIM,CREAM,GOLD,BLUE,GREEN],.9,.42)
    for ox,oz,w,c in((-7.6,6.2,2.4,(CRIM,CREAM)),(7.4,6.6,-2.5,(BLUE,CREAM))):   # two stalls
        x,z=X+ox,Z+oz
        with T.push(P(x,z,H,w)):
            T.of(WOOD).box((0,0,.5),(3.2,1.1,1.0),OAK,bev=.04);T.box((0,0,1.04),(3.5,1.4,.10),PALE,bev=.03);[T.cyl(.07,3.0,PALE,mv(sx*1.65,sy*.7,0),7) for sx in(-1,1) for sy in(-1,1)];T.of(CLOTH)
            for i in range(8):a_=-1.9+i*.475;V=[(a_,-1.15,2.55),(a_+.475,-1.15,2.55),(a_+.475,.0,3.25),(a_,.0,3.25),(a_+.475,1.0,2.8),(a_,1.0,2.8),(a_,-1.17,2.25),(a_+.2375,-1.17,2.15),(a_+.475,-1.17,2.25)];T.add(V,[[0,1,2,3],[3,2,1,0],[3,2,4,5],[5,4,2,3],[6,7,8,1,0],[0,1,8,7,6]],[[(0,0)]*4]*4+[[(0,0)]*5]*2,c[i%2],False)
        r.cbox(x,z,1.75,.7,H,H+1.1,w)
        for k in range(3):r.put(['cake','apple','jar'][k] if k<2 else 'smallpot',x+(k-1)*1.0*cos(w),z-(k-1)*1.0*sin(w),H+1.09,k,[.6,.5,.45][k],[None,CRIM,GOLD][k],False)
    r.put('toadstool',X+9.8,Z-3.6,None,0,.8,ORNG) if 0 else None
    r.scatter(['twig','fallenleaf','fallenleaf','acorn'],70,ok,tint=[ORNG*.7,CRIM*.6,GOLD*.6],solid=False,sc_=(.7,1.2));r.scatter(['rock'],14,lambda x,z:ok(x,z,2.6) and patch(x,z)[4]<1.2,sc_=(.6,1.1))
    r.mark('camp',*CROW,None,id='crow',name='Scarecrow Acre',r=11);r.mark('camp',*BARN,None,id='barn',name='The Hay Barn',r=13);r.mark('camp',*WIND,None,id='sails',name='The Windmill',r=11);r.mark('boss',*KING,None,id='straw',name='The Straw King',r=9.5);r.mark('spot',*FAIR,None,id='fair')
# ================================================================ the Far Shore
CAST=(252.,8.);DCK=(263.,75.);SHIP=(292.,12.);JET=(321.,50.);TORCH=(303.,84.);SEA=-1.05
SW=[[(220,56.8),(228,56.5),(238,54),(250,47),(268,47),(284,50),(298,50)],[(250,47),(251,34),(252,22)],[(256,47),(260,57),(262,64)],[(268,47),(276,34),(284,22)],[(265,9),(281,12)],[(273,76),(286,79),(297,82)]]
swd=lambda x,z:min(near(SW,x,z),mwd(x,z) if x<236 else 99)
tide=lambda z:305+5*sin(z*.055+1.)+2*sin(z*.17)+9*math.exp(-((z-84)/11)**2)
def sh(x,z):
    base=mh(x,z);k=ss(0,14,x-224);t=tide(z)-x;pd=swd(x,z);dn=2.6+1.8*nz(0,x*1.3,z*1.3)+1.2*nz(1,x*.8,z*.8)
    h=dn*ss(46,72,t)*(.45+.55*ss(1,8,pd))+1.5*ss(8,50,t)+.10*nz(1,x*2,z*2)-1.0+1.0*ss(-3,14,t);h-=3.6*ss(0,16,-t)
    h=level(h,x,z,CAST,13.4,5,1.6);h=level(h,x,z,DCK,11,6,1.1);rk=1-ss(4.5,12,math.hypot(x-TORCH[0],(z-TORCH[1])*1.1));h=h*(1-rk)+(3.6+.5*nz(1,x*2,z*2))*rk
    h+=5.*max(ss(-19,-27.5,z),ss(84,91.5,z))*ss(224,238,x)*(1-ss(278,300,x));return base*(1-k)+h*k
def shore():
    q=np.random.default_rng(99);GM=srgb('#a8924a'),srgb('#7f8a3f');SD,WS=srgb('#dcc08e'),srgb('#a98d68')
    def col(x,z,h):
        n=nz(2,x,z);m=nz(1,x*1.5,z*1.5);k=1-ss(2,17,x-224+4*n);g=GM[0]*(1-ss(-.3,.5,n))+GM[1]*ss(-.3,.5,n);p=1-ss(1.,2.5,swd(x,z)+.5*n);g=g*(1-p)+srgb('#a07a50')*p;c=SD*(.92+.12*m);w=1-ss(SEA+.10,SEA+.75,h+.08*m);c=c*(1-w)+WS*w;c=c*(1-.10*p*(1-k));return c*(1-k)+g*k
    fl=[(CAST,13.5),(DCK,10.5),(TORCH,6)]
    tall=[(234,46,3.4),(232,66,3.4),(244,60,3.2),(243,40,3.2),(258,34,3.2),(243,26,3.4),(236,12,3.4),(238,-4,3.4),(247,-12,3.2),(262,-10,3.2),(268,20,3.0),(230,28,3.4),(230,-14,3.4),(248,72,3.2),(247,84,3.2),(234,80,3.4),(268,58,3.),(275,64,2.8),(271,-2,3.),(276,24,2.6)]
    def dens(x,z):
        d=ss(1.2,2.8,swd(x,z)+.4*nz(2,x,z))
        for a,rr in fl:d*=ss(rr-1.6,rr+1.1,math.hypot(x-a[0],z-a[1])+.8*nz(1,x,z))
        t=tide(z)-x;k=ss(4,20,x-224);return d*((1-k)+k*ss(38,62,t)*ss(-.15,.35,nz(1,x*1.1,z*1.1)+.12)*.8)
    flow=lambda x,z:(1. if nz(2,x*1.6,z*1.6)>.3 else 2/3 if nz(2,x*1.6,z*1.6)<-.4 else 0) if x<244 else 0
    r=land('shore',(224.,350.,-28.,92.),sh,col,dens,tall,flow,20,(.30,.30));T=r.T;h2=r.h;P=r.P
    r.water=dict(x0=270.,x1=1100.,z0=-600.,z1=660.,y=SEA,col=[.05,.13,.16],kind='sea',shore=True);edge(r,'n');edge(r,'s');edge(r,'w',[(52.6,59.6)],-6,34,.2)
    # ---- the line of corks that says no further
    LN=[(tide(z)+(17 if 34<z<66 else 8.5),z) for z in np.arange(-28,93,3.)]
    LN=[(max(a,336) if 36<z<64 else a,z) for a,z in LN]
    for (a,b),(c,d) in zip(LN,LN[1:]):
        L=math.hypot(c-a,d-b);w=math.atan2(b-d,c-a);r.cbox((a+c)/2,(b+d)/2,L/2+.1,.4,-8,30,w);n=max(1,round(L/1.5));T.of(CLOTH).tube([(a+(c-a)*t,-(b+(d-b)*t),SEA+.02) for t in(0,.5,1)],.035,CREAM*.8,4)
        for i in range(n):t=(i+.5)/n;r.put('buoy',a+(c-a)*t,b+(d-b)*t,SEA+.05,w+q.uniform(-.2,.2),1.,[CRIM,CREAM][(i+int(b))%2],False,rx=q.uniform(-.2,.2))
    ok=lambda x,z,p=2.4:swd(x,z)>p and x>228 and x<tide(z)-1.5 and not any(math.hypot(x-a[0],z-a[1])<rr+1.5 for a,rr in fl) and math.hypot((x-SHIP[0])*.7,z-SHIP[1])>9
    r.scatter(['scallop'],110,lambda x,z:ok(x,z,1.) and x>tide(z)-26,tint=[srgb('#e8b8a0'),CREAM,srgb('#d88a78'),srgb('#e6d2a8')],solid=False,sc_=(.35,1.0));r.scatter(['starfish'],34,lambda x,z:ok(x,z,1.) and x>tide(z)-18,tint=[ORNG,srgb('#d8604a'),srgb('#c8788a')],solid=False,sc_=(.6,1.2));r.scatter(['pebbles','rock'],50,lambda x,z:ok(x,z,2),solid=False,sc_=(.5,1.));r.scatter(['driftwood'],11,lambda x,z:ok(x,z,3) and x>262,sc_=(.8,1.4),avoid=2);r.scatter(['boulder'],9,lambda x,z:ok(x,z,4),sc_=(.7,1.2),avoid=2.4);r.scatter(['twig'],16,ok,solid=False)
    for x,z,s,c in((276,58,1.,BLUE),(269,30,.9,CRIM),(281,40,1.1,GOLD),(246,16+18,.8,GREEN),(290,66,1.,CRIM)):r.put('sandpail',x,z,None,x,s,c)
    for x,z,c in((277.4,57,CRIM),(282.6,41.4,BLUE),(270.4,31.4,GOLD)):r.put('spade',x,z,None,x*.7,1.05,c)
    r.put('ball',280,60.5,None,1,1.15);r.put('parasol',273,53,None,.3,1.0,CRIM)
    for i,(x,z,s,k) in enumerate(((286,59.5,.9,0),(292,40,.8,1),(283,33,1.,2),(294,68,.8,0),(279,-14,.9,1))):r.put('merlonsand',x,z,h2(x,z)-.1,k,s)   # half-hearted castles
    # ---- way in: lolly sticks, a rope, and the first sight of the sea
    for s in(-1,1):
        for k in range(4):x=225.5+3.6*k;z=56.5-.35*k+s*3.4;r.put('lollypost',x,z,h2(x,z)-.6,.1*s,.8,[CRIM,BLUE][k%2])
        T.of(CLOTH).tube(curve([(225.5+3.6*k,-(56.5-.35*k+s*3.4),h2(225.5+3.6*k,56.5+s*3.4)+1.05-(.0 if k%1==0 else .2)) for k in(0,1,2,3)],10),.05,CREAM*.8,5);r.put('gardenlamp',226.2,56.5+s*4.4,None,0,.85)
    for x,z in((241,50.4),(253.4,49.8),(266,44.4),(279,52),(253.6,28),(257.4,60),(279.6,30.8),(271,10.8),(284,76.4)):r.put('gardenlamp',x,z,None,0,.8)
    # ---- the Sandcastle
    X,Z=CAST;H=1.6;SC=srgb('#d9b980');R0=12.;WL=3.3;q3=np.random.default_rng(4)
    corner=[(-10.,-10.),(10.,-10.),(10.,10.),(-10.,10.)];GT=2.5
    def sandwall(x0,z0,x1,z1,hh=WL,w=2.2,walk=True):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);n=max(1,round(L/1.2));V=[];M=P(x0,z0,H-.4,yaw)
        def f(s,t):   # up one side, over the top and down the other
            c=[(-w/2-.35,0),(-w/2-.02,hh+.3),(-w/2+.18,hh+.4),(w/2-.18,hh+.4),(w/2+.02,hh+.3),(w/2+.35,0)];i=min(4,int(t*5));a=t*5-i;y=c[i][0]+(c[i+1][0]-c[i][0])*a;zz=c[i][1]+(c[i+1][1]-c[i][1])*a;b=.05*nz(1,(x0+s*L)*3+i,z0*3+t*9);return ((s*L,y+b,zz+b),(s*L,t*6))
        T.of(SOIL).grid(f,n,10,SC,M,us=.3);T.grid(lambda s,t:((0,(-w/2-.35+(w+.7)*s)*(1-.13*t),t*(hh+.35)),(s,t)),2,2,SC*.95,M);T.grid(lambda s,t:((L,(w/2+.35-(w+.7)*s)*(1-.13*t),t*(hh+.35)),(s,t)),2,2,SC*.95,M);r.cbox((x0+x1)/2,(z0+z1)/2,L/2,w/2+.05,H-1,H+hh,yaw)
        for i in range(int(L/2.6)):
            for e in(-1,1):t=(i+.5)*2.6/L;ox,oz=e*(w/2-.18)*sin(yaw),e*(w/2-.18)*cos(yaw);r.box(x0+(x1-x0)*t+ox,z0+(z1-z0)*t+oz,1.05,.42,H+hh-.05,H+hh+.62,SC*q3.uniform(.94,1.06),yaw,SOIL,True,.10,.3)
    A=10.
    sandwall(X-A,Z-A,X+A,Z-A);sandwall(X+A,Z-A,X+A,Z-GT);sandwall(X+A,Z+GT,X+A,Z+A);sandwall(X+A,Z+A,X+GT,Z+A);sandwall(X-GT,Z+A,X-A,Z+A);sandwall(X-A,Z+A,X-A,Z+2.6);sandwall(X-A,Z-2.6,X-A,Z-A)   # the gap in the west wall is filled in by the game
    for i,(a,b) in enumerate(corner):   # towers, turned out of a pail
        x,z=X+a,Z+b;th=[5.2,6.2,5.2,6.8][i];T.of(SOIL).lathe([(2.6,-.5),(2.5,.2),(2.05,th),(1.95,th+.12),(0,th+.12)],SC,P(x,z,H),26,us=.3);r.ccyl(x,z,2.3,H-1,H+th+.1)
        for k in range(8):t=k*pi/4;r.box(x+1.72*cos(t),z+1.72*sin(t),.42,.62,H+th,H+th+.62,SC,-t,SOIL,True,.08,.3)
        T.of(WOOD).cyl(.05,2.4,PALE,P(x,z,H+th),6);T.of(CLOTH);c=[CRIM,GOLD,CRIM,BLUE][i];T.add([(x+.05,-z,H+th+2.35),(x+1.25,-z,H+th+2.0),(x+.05,-z,H+th+1.65)],[[0,1,2],[2,1,0]],[[(0,0),(1,0),(0,1)]]*2,c,False)
    r.box(X,Z-4.4,7.4,5.4,H-.3,H+2.6,SC*.98,0,SOIL,True,.22,.3);r.box(X,Z-4.9,4.4,3.4,H+2.6,H+5.0,SC,0,SOIL,True,.2,.3)   # the keep
    for a in(-1,1):
        for b in(-1.,1.):T.of(SOIL).lathe([(.72,0),(.55,1.3),(.5,1.35),(0,2.4)],SC,P(X+a*3.3,Z-4.4+b*2.4,H+2.6),14,us=.3);r.ccyl(X+a*3.3,Z-4.4+b*2.4,.6,H+2.6,H+4.6)
    r.ramp(X+7.2,Z+6.6,H,X+7.2,Z-1.4,H+2.6+.0,1.5,PALE) if 0 else r.ramp(X-7.6,Z+7.4,H,X-7.6,Z+.0,H+WL,1.4,PALE);r.ramp(X+.6,Z+3.6,H,X+.6,Z-1.75,H+2.6,1.6,PALE)
    r.box(X-7.7,Z-1.2,2.3,2.4,H+WL-.16,H+WL,OAK*.9,0,WOOD,True,.03)
    for k in range(16):t=k/15;a=pi*t;T.of(CLOTH) if 0 else None
    for ang in np.linspace(0,2*pi,40,endpoint=False):   # shells pressed into the walls
        a=(X+(A+1.24)*max(-1,min(1,1.5*cos(ang))),Z+(A+1.24)*max(-1,min(1,1.5*sin(ang))))
        if min(abs(a[0]-X),99)>3.4 or abs(a[1]-Z)<9:
            if abs(a[1]-Z)>3.4 or abs(a[0]-X)<9:r.put('scallop',a[0],a[1],H+1.6+.3*sin(ang*7),math.atan2(cos(ang)*(abs(cos(ang))>.67),sin(ang)*(abs(sin(ang))>.67)) if 0 else (pi/2-math.copysign(0,1) if abs(a[0]-X)>A+1 and a[0]>X else -pi/2 if abs(a[0]-X)>A+1 else 0 if a[1]>Z else pi),.55,[CREAM,srgb('#e8b8a0')][int(ang*9)%2],False,rx=pi/2)
    r.put('brazier',X+3.8,Z+4.6,None,0,1.1);r.put('crate',X+6.8,Z-5.6,None,.2,1.1);r.put('sandpail',X-4.2,Z+7.2,None,0,1.2,BLUE);r.put('spade',X-3.0,Z+8.0,None,1,1.1,CRIM);r.put('basket',X-5.8,Z-6.2,None) if 0 else None;r.put('banner',X,Z-3.14,H+4.7,pi,.6,None,False)
    # ---- the good ship Walnut, a long way from any bath
    X,Z=SHIP;H=-.35;DKH=3.0;L=11.;q4=np.random.default_rng(6);wd_=lambda s:4.1*(1-max(0,s)**2.6)*(1-.22*max(0,-s)**3)   # half width along it, s −1 stern to 1 bow
    HC=[srgb('#8a5a34'),srgb('#7a4d2a')];RC=srgb('#b8332c')
    def hull(s,t):
        x=X+s*L+ (1.2*t*max(0,s)**3);w=max(.02,wd_(s))*(.32+.68*sin(min(1,t*1.05)*pi/2)**.8);y=H-.6+t*(DKH+1.75+1.3*max(0,s)**3+.7*max(0,-s)**3);return x,w,y
    N,Mv=26,9
    for e in(-1,1):
        for j in range(Mv):
            c=RC if j==Mv-1 else CREAM if j==Mv-2 else HC[j%2];V=[];F=[];U=[]
            for i in range(N+1):
                s=-1+2*i/N
                for t in(j/Mv,(j+1.06)/Mv):x,w,y=hull(s,t);V.append((x,-(Z+e*(w+(.05 if t==j/Mv else 0))),y))
            for i in range(N):f=[2*i,2*i+2,2*i+3,2*i+1];f=f if e>0 else f[::-1];F.append(f);U.append([(V[k][0]*.35,V[k][2]*.35) for k in f]);F.append(f[::-1]);U.append(U[-1][::-1])
            T.of(WOOD).add(V,F,U,c*(1+.06*((j*3)%4-1.5)),True)
    x,w,y=hull(-1,1.);T.of(WOOD).add([(X-L,-(Z-w),y),(X-L,-(Z+w),y),(X-L,-(Z+w*.86),H+1),(X-L,-(Z-w*.86),H+1),(X-L,-(Z+w*.4),H-.6),(X-L,-(Z-w*.4),H-.6)],[[0,1,2,3],[3,2,4,5]],[[(0,0),(2,0),(2,1),(0,1)]]*2,HC[0],False)
    for i in range(30):   # the deck
        s=-1+2*(i+.5)/30;w=wd_(s)*.985
        if w>.5:x=X+s*L;r.box(x,Z,2*L/30-.03,2*w,DKH+H-.13,DKH+H,OAK*q4.uniform(.8,1.08),0,solid=False,bev=.02);r.cbox(x,Z,L/30+.02,w,H-2,DKH+H)
    for e in(-1,1):   # gunwales, with a gap amidships for the plank
        for i in range(22):
            s0,s1=-1+2*i/22,-1+2*(i+1)/22;m=(s0+s1)/2
            if e>0 and -.28<m<.02:continue
            a=(X+s0*L,Z+e*wd_(s0));b=(X+s1*L,Z+e*wd_(s1));l=math.hypot(b[0]-a[0],b[1]-a[1]);r.cbox((a[0]+b[0])/2,(a[1]+b[1])/2,l/2+.05,.16,DKH+H-.5,DKH+H+1.0,math.atan2(a[1]-b[1],b[0]-a[0]))
        T.of(WOOD).tube([(hull(s,1)[0],-(Z+e*hull(s,1)[1]),hull(s,1)[2]+.04) for s in np.linspace(-1,.985,24)],.13,RC*.9,8)
    y=DKH+H;r.box(X-L+2.7,Z,4.6,5.6,y,y+2.5,HC[0]*1.1,0,WOOD,True,.06);r.box(X-L+2.7,Z,5.0,6.0,y+2.5,y+2.68,RC*.9,0,WOOD,True,.05)   # the cabin
    for s in(-1,0,1):T.of(GLOSS).cyl(.42,.10,GOLD,P(X-L+5.0,Z+s*1.7,y+1.5)@rot('y',pi/2),20);r.E.of(EMIT).cyl(.32,.04,np.array((5.,2.9,1.1)),P(X-L+5.1,Z+s*1.7,y+1.5)@rot('y',pi/2),18)
    r.light(X-L+6.2,Z,y+1.9,(1.,.66,.34),6.);r.ramp(X-L+6.9,Z-3.0,y,X-L+3.6,Z-3.0,y+2.68,1.0,PALE) if 0 else [r.put('crate',X-L+5.9,Z-2.2,y,.2,1.0),r.put('crate',X-L+6.0,Z+2.4,y,.4,1.05)]
    T.of(WOOD).cyl(.30,10.5,DARK,P(X+1.2,Z,y-.5),14,r2=.18);r.ccyl(X+1.2,Z,.32,y-.5,y+10);T.of(WOOD).cyl(.95,.16,OAK,P(X+1.2,Z,y+7.6),18);r.ccyl(X+1.2,Z,.95,y+7.55,y+7.76);[T.of(WOOD).box((X+1.2+.34*(1 if k%2 else -1),-Z,y+1.+.62*k),(.55,.10,.09),PALE,bev=.02) for k in range(11)]
    T.of(CLOTH);SL=CREAM*1.0   # what is left of the sail, furled up under the yard
    T.of(WOOD).tube([(X+1.2,-(Z-3.4),y+7.0),(X+1.2,-(Z+3.4),y+7.0)],.12,DARK,8);T.of(CLOTH);[blob(T,(X+1.35,-(Z-3.0+.75*k),y+6.72-.10*(k%2)),.46,[CRIM,CREAM][k%2],k,.10,12,8,(.8,1.,.8)) for k in range(9)]
    for e in(-1,1):
        for s in(-.35,.42):T.of(CLOTH).tube([(X+s*L,-(Z+e*wd_(s)),y+.9),(X+1.2,-(Z+e*.2),y+7.4)],.035,CREAM*.6,4)
    T.of(CLOTH).tube([(hull(.985,1)[0],-Z,hull(.985,1)[2]),(X+1.2,-Z,y+9.6)],.035,CREAM*.6,4);T.of(WOOD).tube([(hull(.9,1)[0]-.6,-Z,hull(.95,1)[2]-.5),(hull(1,1)[0]+2.7,-Z,hull(1,1)[2]+1.3)],np.array((.20,.10)),DARK,9)
    T.of(CLOTH);T.add([(X+1.2,-Z,y+10.),(X+3.4,-Z-.25,y+9.6),(X+3.2,-Z+.2,y+8.9),(X+1.2,-Z,y+8.9)],[[0,1,2,3],[3,2,1,0]],[[(0,0),(1,0),(1,1),(0,1)]]*2,INK*1.6,False)
    r.ramp(X-1.4,Z+11.4,h2(X-1.4,Z+11.4),X-1.4,Z+3.9,y,1.8,PALE);r.put('drum',X+5.4,Z+1.6,y,0,1.0);r.put('crate',X+7.0,Z-1.4,y,.5,1.0);r.put('brazier',X-.6,Z-1.9,y,0,.9)
    r.put('crate',X-6.0,Z+8.0,None,.4,1.1);r.put('crate',X-7.2,Z+7.2,None,.1,1.1);r.put('sandpail',X+4.0,Z+9.0,None,0,1.1,CRIM);r.put('brazier',X-7.4,Z+11.6,None);r.put('barrel_',X+2.6,Z+7.6,None) if 0 else None
    # ---- the Deckchairs: the chairs are the game's
    X,Z=DCK;H=1.1
    for i in range(12):a,b=X-6.6+1.1*i,X-6.6+1.1*(i+1);T.of(CLOTH).add([(a,-(Z+3.2),H+.045),(b,-(Z+3.2),H+.045),(b,-(Z-3.0),H+.045),(a,-(Z-3.0),H+.045)],[[0,1,2,3]],[[(0,0),(1,0),(1,3),(0,3)]],[CREAM*.95,BLUE*.95][i%2],False)   # a towel big enough for everybody
    r.put('parasol',X-6.6,Z+5.6,None,0,1.05,CRIM);r.put('parasol',X+6.8,Z+5.0,None,.4,1.0,GOLD);r.put('parasol',X+1.2,Z-7.2,None,.7,1.05,BLUE);r.put('ball',X-2.6,Z-6.0,None,.5,1.2);r.put('sandpail',X+8.0,Z-3.0,None,0,1.0,GREEN);r.put('bucket',X-8.6,Z-1.6,None);r.put('crate',X+5.2,Z-8.0,None,.3,1.1);r.put('brazier',X+9.0,Z+1.2,None);r.put('basket',X-7.8,Z-7.0,None);r.put('banner',X-.2,Z+9.42,H+4.2,pi,.62,None,False)
    for s in(-1.6,1.6):r.put('pencil',X+s-.2,Z+9.6,None,0,1.32,None,True)
    # ---- the jetty, and the round end of it
    X,Z=JET;y=.55
    for i in range(27):x=294.5+i*.616;r.box(x,Z,.54,3.2+.4*(i%2),y-.13,y,PALE*q.uniform(.8,1.02),0,solid=False,bev=.03);
    r.cbox(302.6,Z,8.6,1.6,y-.4,y);[r.put('lollypost',x,Z+s*1.9,y-1.9,pi/2,1.,[CRIM,CREAM][k%2]) for k,x in enumerate((298,303.,308.)) for s in(-1,1)];r.ramp(290.4,Z,h2(290.4,Z),294.4,Z,y,3.2,PALE,ticks=False)
    n=30
    for i in range(n):b=-10.2+(i+.5)*20.4/n;w=math.sqrt(max(.1,10.2**2-b*b));r.box(X,Z+b,2*w,20.4/n-.04,y-.13,y,PALE*q.uniform(.78,1.0),0,solid=False,bev=.03);r.cbox(X,Z+b,w,20.4/n/2+.01,y-.4,y)
    for i in range(20):
        a=i*2*pi/20
        if abs(math.atan2(sin(a-pi),cos(a-pi)))<.24:continue
        x,z=X+9.9*cos(a),Z+9.9*sin(a);r.put('lollypost',x,z,y-1.9,pi/2-a,1.,[CRIM,CREAM,BLUE][i%3],False);r.cbox(x,z,.35,1.62,y-1,y+1.35,-a)
    P0=[(X+9.9*cos(a),Z+9.9*sin(a),y+.95) for a in np.linspace(-pi+.30,pi-.30,20)];T.of(CLOTH).tube([(a,-b,c-.12*(i%2)) for i,(a,b,c) in enumerate(P0)],.055,CREAM*.8,5)
    r.put('gardenlamp',X-9.2,Z-2.6,y,0,.9);r.put('gardenlamp',X-9.2,Z+2.6,y,0,.9);r.put('gardenlamp',X+8.4,Z-4.2,y,0,.9);r.put('gardenlamp',X+8.4,Z+4.2,y,0,.9)
    # ---- a torch, stood on its end, left on
    X,Z=TORCH;H=h2(X,Z)
    for i in range(13):a=i*2.4;d=5.2+1.3*(i%3);x,z=X+d*cos(a),Z+d*.8*sin(a);(r.put(['boulder','rock','boulder'][i%3],x,z,min(h2(x+1.5*cos(t),z+1.5*sin(t)) for t in(0,1.05,2.1,3.14,4.2,5.25))-.25,a,1.15) if x>X-3 or abs(z-82)>3 else None)
    T.of(GLOSS).lathe(soft([(0,0),(1.55,0),(1.6,.1),(1.6,6.2),(1.65,6.35),(2.25,7.4),(2.3,7.5),(2.3,8.3)],1),CRIM,P(X,Z,H-.2),32);T.of(METAL).lathe([(2.3,8.3),(2.4,8.35),(2.4,8.7),(2.25,8.75),(2.1,8.7)],ONE*.8,P(X,Z,H-.2),32);[T.of(METAL).lathe([(1.61,h_),(1.70,h_+.04),(1.70,h_+.20),(1.61,h_+.24)],ONE*.75,P(X,Z,H-.2),32) for h_ in(.4,3.2,5.9)];r.E.of(EMIT).cyl(2.12,.05,np.array((7.,5.4,3.)),P(X,Z,H+8.35),28)
    T.of(GLOSS).box((X-1.65,-Z,H+4.6),(.24,.5,1.0),GOLD,bev=.06);r.ccyl(X,Z,1.62,H-1,H+6.2);r.ccyl(X,Z,2.3,H+6.6,H+8.5);r.light(X,Z,H+10.2,(1.,.85,.6),16.)
    # pools left by the tide
    for x,z,s in((284,-12,1.3),(290,-17,1.),(279,-18,.9)):
        for k in range(8):a=k*pi/4+x;r.put('rock',x+2.4*s*cos(a),z+2.0*s*sin(a),None,a,q.uniform(.7,1.2),srgb('#a89a8a') if 0 else None)
        r.put('starfish',x+.6,z+.3,None,1,1.,ORNG,False);r.put('scallop',x-.7,z-.4,None,2,.9,CREAM,False)
    r.mark('camp',*CAST,None,id='castle',name='The Sandcastle',r=12);r.mark('camp',*SHIP,None,id='ship',name='The Good Ship Walnut',r=12);r.mark('camp',*DCK,None,id='chairs',name='The Deckchairs',r=10.5);r.mark('boss',*JET,None,id='cap',name='Captain Barnacle',r=8.5)
import os
for n in os.environ.get('LAND','wood fields shore').split():globals()[n]()
