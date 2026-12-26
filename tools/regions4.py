"""The living room on Christmas Eve.  Same coordinates and helpers as regions.py."""
import math,numpy as np
from regions import *
from regions import S as Sf,A2
from regions2 import rug,cup,jar,planks,bulbs
C=(10.5,90.);A0=2.85;TURN=2.25*2*pi;Y0,Y1=2.6,12.8;R0,R1=8.6,3.4
def way(t):   # the ribbon round the tree: t 0..1 for the climb, below 0 for the tail that lies on the floor
    if t<0:u=1+t*6;a=A0+t*6*.95;r=11.-2.4*u;return a,r,Y0*max(0,u)
    return A0+TURN*t,R0+(R1-R0)*t,Y0+(Y1-Y0)*t
def spot(a,r):return C[0]+r*sin(a),C[1]+r*cos(a)
def present(r,x,z,w,d,h,col,rib,yaw=0,y=0,lid=True,solid=True,bow=True):
    M=r.P(x,z,y,yaw);T=r.T;T.of(CLOTH).box((0,0,h/2-.05),(w,d,h-.1),col,M,bev=.06)
    if lid:T.box((0,0,h-.18),(w+.16,d+.16,.36),col*.88,M,bev=.05)
    k=min(w,d)*.13;T.of(GLOSS).box((0,0,h/2),(k,d+.2,h+.03),rib,M,bev=.02);T.box((0,0,h/2),(w+.2,k,h+.03),rib,M,bev=.02)
    if bow:
        for a in(.4,.4+pi/2):
            for s in(-1,1):T.tube(curve([(0,0,h),(s*k*1.0,.05,h+k*1.5),(s*k*2.6,0,h+k*1.7),(s*k*2.5,0,h+k*.5),(0,0,h)],14),k*.30,rib*1.08,7,M@rot('z',a))
    if solid:r.cbox(x,z,w/2+.04,d/2+.04,y,y+h,yaw)
def lounge():
    r=Region('lounge',-31,31,57,110);T=r.T;q=np.random.default_rng(24);H=20.;r.base=0;r.top=19.5
    r.sun=dict(dir=(-.80,-.55,.16),e=7.,col=(.52,.70,1.));r.sky=(.05,.06,.10)
    GRN=[srgb('#5d8f74'),srgb('#6b9e82')];OK=srgb('#8a4a2c');BRK=srgb('#9a4b3a')
    planks(r,-30,30,71,109,0,srgb('#b5733f'),q);r.cbox(0,90,31,20,-1,0)
    kw=dict(lower=OK,upper=GRN,stripe=1.5)
    wall(r,30,71,-30,71,0,H,[(2.1,5.9,0,4.3)],**kw);wall(r,-30,71,-30,109,0,H,[(19.7,22.3,.0,4.0)],**kw);wall(r,-30,109,30,109,0,H,**kw);wall(r,30,109,30,71,0,H,[(11.5,18.5,4,14.5),(27.5,34.5,4,14.5)],**kw)
    T.of(STONE).grid(lambda a,b:((-30+60*a,-71-38*b,H),(60*a,38*b)),16,12,CREAM*.62,us=.25)
    for x in(-30,30):r.box(x*.985,90,.7,38,H-1.3,H,CREAM*.8,solid=False,bev=.12)
    for z in(71.4,108.6):r.box(0,z,60,.7,H-1.3,H,CREAM*.8,solid=False,bev=.12)
    T.of(STONE).lathe([(3.6,H-.02),(3.5,H-.22),(3.2,H-.2),(3.1,H-.02)],CREAM*.85,mv(0,-90,0),40);T.lathe([(1.4,H-.02),(1.2,H-.4),(.5,H-.5),(0,H-.5)],CREAM*.85,mv(0,-90,0),30)
    r.slabs=[((0,-90,20.8),(64,42,.4)),((-4,-70.2,10),(56,.3,22)),((30,-70.2,10),(4,.3,22)),((26,-70.2,12.8),(4,.3,16.4)),((0,-109.9,10),(64,.3,22)),((-31.2,-80,10),(.3,21,22)),((-31.2,-102.4,10),(.3,17.8,22)),((-31.2,-92.0,12.5),(.3,3,17)),((31.2,-71.5,10),(.3,4.2,22)),((31.2,-86,10),(.3,7.2,22)),((31.2,-104.2,10),(.3,11.6,22)),((31.2,-90,2),(.3,42,4)),((31.2,-90,17.6),(.3,42,6.2)),((26,-64,5),(6,15,.4)),((23.5,-64,2),(.3,15,6)),((28.5,-64,2),(.3,15,6))]
    # ---------------- the hall from the toy shop: paper chains and parcels nobody has fetched
    passage(r,'z',26,3.8,4.3,56.35,71)
    for s,x in((1,24.12),(-1,27.88)):   # wallpaper over the boards
        T.of(STONE).grid(lambda a,b:((x,-(56.6+14.2*(1-a if s>0 else a)),4.28*b),(a*14,b*4)),8,3,srgb('#7d3b3a'),us=.3);r.box(x,63.7,.10,14.2,1.45,1.6,OK,solid=False,bev=.02);r.box(x,63.7,.12,14.2,0,.34,OK*.8,solid=False,bev=.02)
    T.of(STONE).grid(lambda a,b:((24.1+3.8*a,-56.6-14.2*b,4.27),(a*4,b*14)),3,8,CREAM*.55,us=.3);rug(r,26,63.4,11.6,1.9,.01,[CRIM*.8,CRIM*.8,CREAM*.8,GREEN*.7,CREAM*.8],pi/2)
    for z0,k in((57.4,0),(61.9,1),(66.4,2)):bulbs(r,[(24.25+3.5*(k%2),z0,4.1),(27.75-3.5*(k%2),z0+4.4,4.1)],p=2.6,every=2.6,sag=.45)
    for x,z,n,c,s,a in((24.75,58.6,'gift',CRIM,.85,.1),(24.8,60.0,'giftflat',GREEN,.5,1.57),(27.2,64.8,'gift',BLUE,.9,-.2),(27.15,66.2,'gift',GOLD,.7,.3),(27.2,65.0,None,0,0,0),(24.75,68.8,'gift',PURP,.85,.2)):
        if n:r.put(n,x,z,0,a,s,c)
    r.put('drawing',24.2,63.5,2.7,pi/2,1.,None,False,rx=pi/2);r.put('poster',27.8,61.2,2.6,-pi/2,.9,None,False,rx=pi/2)
    # sugar canes either side of the way in
    for x,a in((23.2,0),(28.7,pi)):r.put('cane',x,72.6,0,a,1.15)
    bulbs(r,[(22.2,71.3,5.6),(26,71.3,5.0),(29.6,71.3,5.6)],p=2.4,every=4,sag=.5)
    # ---------------- windows: snow outside, curtains, a seat under each
    E=r.E
    for z in(78.,94.):
        r.cbox(30.35,z,.25,3.7,3.6,14.8)
        for y in(4.05,7.5,11.,14.4):r.box(30.05,z,.3,7.2,y-.13,y+.13,CREAM*.85,solid=False,bev=.03)
        for dz in(-3.5,-1.17,1.17,3.5):r.box(30.05,z+dz,.3,.24,4,14.5,CREAM*.85,solid=False,bev=.03)
        r.box(28.5,z,3.2,8.4,0,2.9,OK*.95,bev=.07);r.box(28.5,z,3.0,8.0,2.9,3.25,CRIM*.8,k=CLOTH,bev=.12);r.box(28.2,z,4.0,2.2,0,1.5,OK*.9,bev=.06)
        for s in(-1,1):
            for u in(0,1):T.of(CLOTH).grid(lambda a,b:((29.35-(.12 if u else 0)+.20*sin(a*26+s),-(z+s*(3.2+1.9*(a if (s>0)==(u>0) else 1-a))),14.9-11.2*b),(a*3,b*8)),18,6,CRIM*(.72 if u else .62),us=.4)
        T.of(METAL).tube([(29.4,-(z-5.6),15.0),(29.4,-(z+5.6),15.0)],.11,GOLD,8);[T.lathe([(0,-.2),(.2,-.1),(.2,.1),(0,.2)],GOLD,mv(29.4,-(z+s*5.6),15.0),12) for s in(-1,1)]
        for k in range(5):T.of(SNOW);blob(T,(29.85,-(z-2.8+1.4*k),4.2),.62,W(.9),k,.08,10,6,(.35,1.2,.42))
        r.areas.append(dict(p=(30.6,z,9.4),d=(-1,-.35,.05),size=(7,10),e=520,col=(.50,.70,1.)))
    n=14
    for j in range(n):
        t=j/n;c=A2((.10,.17,.34))*(1-t)+A2((.02,.035,.11))*t;y0=-2+22*t;y1=y0+22/n;E.add([(38,-110,y0),(38,-66,y0),(38,-66,y1),(38,-110,y1)][::-1],[[0,1,2,3]],[[(0,0)]*4],c*.8)
    for k,(z,w,h) in enumerate(((70,9,9),(79,8,6.6),(88,9,10),(97,10,7.4),(106,8,9))):
        P=[(37.4,-(z-w/2),-2),(37.4,-(z+w/2),-2),(37.4,-(z+w/2),h),(37.4,-z,h+w*.4),(37.4,-(z-w/2),h)];E.add(P[::-1],[[0,1,2,3,4]],[[(0,0)]*5],A2((.030,.036,.075)));E.add([(37.3,-(z-w/2-.2),h),(37.3,-z,h+w*.4+.1),(37.3,-z,h+w*.4+.6),(37.3,-(z-w/2-.2),h+.5)],[[0,1,2,3]],[[(0,0)]*4],A2((.20,.26,.40)));E.add([(37.3,-z,h+w*.4+.1),(37.3,-(z+w/2+.2),h),(37.3,-(z+w/2+.2),h+.5),(37.3,-z,h+w*.4+.6)],[[0,1,2,3]],[[(0,0)]*4],A2((.20,.26,.40)))
        for i in range(2):Z=z-w*.2+i*w*.4;Y=h*.55;E.add([(37.2,-(Z-.5),Y),(37.2,-(Z+.5),Y),(37.2,-(Z+.5),Y+1.2),(37.2,-(Z-.5),Y+1.2)][::-1],[[0,1,2,3]],[[(0,0)]*4],A2((1.6,.85,.32))*.8)
    # ---------------- the fire
    fx=-13.;BX=lambda x0,x1,z0,z1,h0,h1,c,**k:r.box((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,h0,h1,c,**k)
    def bricks(x0,x1,z,h0,h1,back=0):
        for j in range(int((h1-h0)/.62)):
            y=h0+j*.62;o=.55*(j%2);x=x0-o
            while x<x1-.02:
                a,b=max(x0,x),min(x1,x+1.1);x+=1.1
                if b-a>.1:T.of(STONE).box(((a+b)/2,-z,y+.31),(b-a-.05,.22,.56),BRK*q.uniform(.7,1.15),bev=.05)
    for x0,x1 in((fx-8.5,fx-4.6),(fx+4.6,fx+8.5)):BX(x0,x1,104.2,109,0,7.9,BRK*.5,k=STONE);bricks(x0,x1,104.15,0,7.8)
    BX(fx-4.6,fx+4.6,104.2,109,6.1,7.9,BRK*.5,k=STONE);bricks(fx-4.6,fx+4.6,104.15,6.1,7.8);BX(fx-4.7,fx+4.7,108.2,109,0,6.2,W(.05),k=STONE);[BX(a,b,104.4,108.3,0,6.2,W(.07),k=STONE,solid=False) for a,b in((fx-4.75,fx-4.6),(fx+4.6,fx+4.75))]
    BX(fx-7.4,fx+7.4,105.2,109,8.4,H,CREAM*.72,k=STONE);BX(fx-9.4,fx+9.4,102.2,109,7.9,8.4,OK*1.15,bev=.12);BX(fx-9.0,fx+9.0,102.7,104.4,7.4,7.9,OK*.9,bev=.10,solid=False)
    BX(fx-8.6,fx+8.6,100.6,104.3,0,.42,srgb('#6d6a72'),k=STONE,bev=.10)
    for s in(-1,1):   # firedogs and logs
        T.of(METAL).tube([(fx+s*2.4,-105,.42),(fx+s*2.4,-105,1.7),(fx+s*2.4,-104.8,2.0)],.13,W(.07),8);blob(T,(fx+s*2.4,-104.8,2.15),.24,GOLD*.7,1,0,12,8)
    r.cbox(fx,106.3,4.4,1.9,0,1.7)
    for k,(dx,dz,h,a) in enumerate(((-.6,105.9,.95,.10),(.7,106.9,1.0,-.12),(0,106.3,1.72,.25))):T.of(WOOD).lathe([(0,-3.0),(.50,-2.95),(.55,-1.),(.52,1.2),(.5,2.95),(0,3.0)],DARK*.55,mv(fx+dx,-dz,h)@rot('z',a)@rot('y',pi/2),12)
    for k in range(46):   # a bed of embers under and between the logs
        ex,ez=fx+q.uniform(-2.9,2.9),q.uniform(104.9,107.6);ht=max(0,1-abs(ex-fx)/3.2);blob((r.E if k%3==0 else T.of(STONE)),(ex,-ez,.52+q.uniform(0,.2)*ht),q.uniform(.12,.24),A2((3.0,.75,.12))*(.5+ht) if k%3==0 else W(.05),k,.03,8,6)
    for dx,dz,s in((-2.0,105.7,2.5),(0,105.5,3.5),(2.0,105.8,2.8)):r.put('brazier',fx+dx,dz,1.5-1.74*s,0,s,None,False)
    r.areas.append(dict(p=(fx,104.0,3.),d=(0,.10,-1),size=(8,4.6),e=330,col=(1.,.50,.20)))
    # what is on the mantelpiece
    for n_,x,s,a,c in(('candle',-21.4,1.1,0,CRIM),('candle',-20.2,.8,0,CREAM),('nutman',-18.6,1.0,.1,None),('globe',-15.6,.95,0,None),('ginger',-9.6,.95,-.1,None),('nutman',-7.2,1.0,-.1,None),('candle',-5.9,.85,0,CREAM),('candle',-11.4,.9,0,CRIM)):r.put(n_,x,106.6 if n_!='candle' else 106.9,8.4,a,s,c)
    M=mv(fx,-105.1,13.6)@rot('x',-pi/2)@rot('z',pi);T.of(METAL).lathe([(2.6,0),(2.9,.05),(2.95,.22),(2.6,.3)],GOLD*.9,M,40);T.of(CLOTH).lathe([(2.62,.12),(0,.12)],CREAM*.95,M,40)   # the clock says five to
    for k in range(12):a=k*pi/6;T.of(GLOSS).box((0,2.2,.16),(.12,.42 if k%3==0 else .26,.04),INK*1.5,M@rot('z',-a),bev=.01)
    T.box((0,.65,.2),(.16,1.5,.04),INK*1.5,M@rot('z',.04),bev=.01);T.box((0,.9,.24),(.10,2.0,.04),INK*1.5,M@rot('z',.52),bev=.01);T.of(METAL).lathe([(0,.3),(.16,.3),(.16,.12)],GOLD,M,12)
    for k,(x,c) in enumerate(((-20.4,CRIM),(-17.6,BLUE*1.2),(-14.6,GREEN),(-11.4,CRIM*.9),(-8.4,GOLD),(-5.6,PURP))):r.put('stocking',x,102.0,7.7,0,1.05,c,False)
    G=[(fx-9.2+18.4*k/6,101.95,8.15) for k in range(7)]
    for a,b in zip(G,G[1:]):   # a garland along the edge
        for i in range(9):t=i/9;x=a[0]+(b[0]-a[0])*t;y=8.15-.9*4*t*(1-t);[spray_(T,(x,-101.95,y),(q.normal(),-.8+q.normal()*.5,q.normal()*.8),q.uniform(.45,.7),.13,FIR*q.uniform(.9,1.4)) for _ in range(3)]
    bulbs(r,G,p=2.2,every=5.2,sag=.9)
    for x in(-23.8,-2.2):r.box(x,105.4,2.4,2.4,0,1.5,OK*.8,bev=.08);r.put('bigspool' if x<-9 else 'crate',x,105.4,1.5,0,.8 if x<-9 else 1.0,GOLD if x<-9 else None)
    # a basket of logs, a coal bucket, and a stack of parcels that leads up to the shelf
    r.put('basket',-25.6,101.8,0,.4,1.15);r.put('bucket',-1.2,102.2,0,0,1.15)
    present(r,.9,106.4,3.0,3.0,3.2,srgb("#2f6f7a"),CREAM);present(r,.35,106.5,1.7,2.3,1.7,CRIM,GOLD,.08,3.2);present(r,-2.2,107.7,2.5,2.1,6.6,GREEN*.9,CRIM,0,0) ;r.box(3.6,106.8,1.9,1.9,0,1.6,srgb('#7a4a8c'),yaw=.1,k=CLOTH,bev=.06)
    # ---------------- the rug: where he marches up and down
    RX,RZ=-13.,89.8;T.of(CLOTH)
    for k,(a,b,c) in enumerate(((0,2.2,CREAM*.85),(2.2,2.7,GOLD*.8),(2.7,5.2,CRIM*.72),(5.2,5.6,CREAM*.8),(5.6,7.9,GREEN*.55),(7.9,8.3,GOLD*.8),(8.3,9.4,CRIM*.62))):T.lathe([(b,.0),(b,.045),(max(a,.001),.045)],c,mv(RX,-RZ,.0),64)
    for k in range(8):   # snowflakes and stars woven in
        a=k*pi/4;M=mv(RX+4.0*sin(a),-(RZ+4.0*cos(a)),.052)@rot('z',a)
        for j in range(3):T.box((0,0,0),(.12,1.5,.012),CREAM*.9,M@rot('z',j*pi/3),bev=.002)
        M=mv(RX+6.75*sin(a+.39),-(RZ+6.75*cos(a+.39)),.052)@rot('z',a);T.box((0,0,0),(1.1,1.1,.012),CRIM*.8,M,bev=.002);T.box((0,0,0),(1.1,1.1,.014),CRIM*.8,M@rot('z',pi/4),bev=.002)
    for k in range(120):a=k*2*pi/120;T.of(CLOTH).box((0,-9.55,.02),(.07,.34,.02),CREAM*.8,mv(RX,-RZ,0)@rot('z',a),bev=.004)
    r.mark('boss',RX,RZ,0,id='nut',name='The Nutcracker',r=8.6)
    # ---------------- the armchair where the knitting is
    ax,az,yw=-24.0,77.2,.72;M=r.P(ax,az,0,yw);CH=srgb('#8f7480');PI=CH*.55;PL_=lambda c,z,col,**k:pillow(T,c,z,col,M=M,**k);T.of(CLOTH)   # looks towards the fire
    # yaw 0 faces +z; -y in the part is the front
    PL_((0,0,1.75),(7.3,6.7,2.5),CH*.9,n=14.,nu=44,nv=16);PL_((0,-.35,3.3),(5.1,5.9,1.0),CH*1.12,n=9.,nu=44,nv=14,pipe=PI);PL_((0,2.9,5.9),(6.7,1.6,7.6),CH,n=8.,nu=44,nv=20);PL_((0,2.35,5.8),(4.6,.9,4.6),CH*1.10,n=6.,nu=40,nv=16)
    for s in(-1,1):PL_((s*3.1,-.1,3.55),(1.45,6.6,3.3),CH*.95,n=5.,nu=40,nv=20);r.cbox(*lp(ax,az,yw,s*3.1,.1),.68,3.2,0,5.1,yw);T.of(WOOD);[T.lathe([(.22,0),(.34,.4),(.30,.75)],DARK,M@mv(s*3.0,y,0),10) for y in(-2.8,2.8)];T.of(CLOTH)
    r.cbox(*lp(ax,az,yw,0,.2),2.5,2.9,0,3.8,yw);r.cbox(*lp(ax,az,yw,0,-2.9),3.3,.75,0,9.6,yw)
    for a in range(3):
        for b in range(3):T.of(GLOSS).lathe([(0,0),(.12,.02),(0,.08)],CH*.6,M@mv(-1.35+1.35*a,1.92,4.9+1.3*b)@rot('x',pi/2),8)
    def scarf(a,b):   # the red scarf, not finished: down from the seat and along the floor
        s=b*13.;P=[(.42,3.95),(.62,3.86),(1.6,3.85),(3.05,3.85),(3.42,3.68),(3.56,3.0),(3.9,1.6),(4.6,.35),(6.0,.07),(13.,.06)];k=0
        for (u0,h0),(u1,h1) in zip(P,P[1:]):
            L=math.hypot(u1-u0,h1-h0)
            if s<=k+L or (u1,h1)==P[-1]:f=min(1,(s-k)/L);u=u0+(u1-u0)*f;h=h0+(h1-h0)*f;break
            k+=L
        return (-.4+(a-.5)*1.7+.5*sin(s*.55),-u,h+.03+.03*sin(a*9)),(a*1.7,s)
    for k in range(26):T.of(CLOTH).grid(lambda a,b:scarf(1-a,(k+b)/26),6,2,CRIM*(1.05 if k%2 else .82),M,us=.8)
    r.col.append(rampc(*lp(ax,az,yw,-.4,6.4),0.,*lp(ax,az,yw,-.4,3.0),3.8,.85))
    for s in(-1,1):T.of(METAL).tube([(-.4+s*.45,-1.15,3.93),(-.4+s*1.75,.2,4.9)],[.03,.065],W(.75),10,M);blob(T,tuple((M@np.array([-.4+s*1.75,.2,4.9,1]))[:3]),.13,GOLD,1,0,10,7)
    r.put('basket',*lp(ax,az,yw,-5.0,1.6),0,yw,1.2);[r.put('yarn',*lp(ax,az,yw,-5.0+dx,1.6+dz),.9+h,k,.55,c,False) for k,(dx,dz,h,c) in enumerate(((-.3,.1,0,CRIM),(.4,-.2,.05,CREAM),(.05,.45,.1,CRIM*.9)))]
    r.box(*lp(ax,az,yw,3.2,6.6),3.0,2.4,0,1.5,CH*.9,yaw=yw,k=CLOTH,bev=.3)   # footstool
    lx,lz=lp(ax,az,yw,-5.6,-3.2);T.of(WOOD).lathe([(0,0),(1.2,0),(1.25,.15),(.9,.35),(.25,.6),(.16,1.),(.14,10.2),(.2,10.4)],DARK,r.P(lx,lz),20);T.of(CLOTH).lathe([(2.3,9.9),(1.35,13.),(1.30,13.),(2.22,9.92)],CREAM*1.0,r.P(lx,lz),30);T.lathe([(2.2,9.93),(1.3,12.98)][::-1],CREAM*.8,r.P(lx,lz),30);r.E.lathe([(0,10.4),(.5,10.6),(.62,11.1),(.3,11.7),(0,11.8)],A2((1.,.70,.38))*2.6,r.P(lx,lz),16);r.ccyl(lx,lz,1.2,0,.5);r.ccyl(lx,lz,.2,.5,12);r.light(lx,lz,10.2,(1.,.68,.36),26);r.light(*lp(ax,az,yw,1.2,6.2),7.0,(1.,.66,.40),9)
    # ---------------- milk and biscuits on a stool, for whoever comes
    sx,sz=-26.6,86.6;T.of(WOOD).lathe([(0,3.0),(2.1,3.0),(2.2,3.12),(2.2,3.36),(2.1,3.44),(0,3.44)],OK*1.1,r.P(sx,sz),32)
    for k in range(3):a=k*2*pi/3+.3;T.tube([(1.7*cos(a),1.7*sin(a),0),(1.1*cos(a),1.1*sin(a),3.0)],[.16,.20],OK*.9,8,r.P(sx,sz))
    r.ccyl(sx,sz,2.15,3.0,3.44);[r.ccyl(sx+1.6*sin(a),sz+1.6*cos(a),.2,0,3) for a in(.4,2.5,4.6)];T.of(GLOSS).lathe([(0,3.44),(.9,3.46),(1.2,3.58),(1.16,3.62),(.85,3.52),(0,3.50)],CREAM,r.P(sx+.5,sz+.5),26);[r.put('biscuit',sx+.5+dx,sz+.5+dz,3.52+.06*k,k*1.3,.55,None,False) for k,(dx,dz) in enumerate(((-.3,.1),(.3,-.1),(0,.35)))]
    cup(r,sx-.9,sz-.9,3.44,CREAM,.62,.4,CRIM);r.put('note',sx+.9,sz-1.1,3.45,.4,.8,None,False);present(r,-27.6,89.6,1.7,1.7,1.7,BLUE,CREAM,.2)
    # ---------------- the sofa, along the wall by the way in
    SF=srgb('#38596b');T.of(CLOTH);PS=SF*.5;pillow(T,(-6,-74.6,1.7),(19.2,6.4,2.0),SF*.9,18.,56,14);r.cbox(-6,74.6,9.5,3.1,0,3.35);[pillow(T,(-12+6*k,-72.25,5.1),(6.1,2.2,6.4),SF,7.,40,18) for k in range(3)];r.cbox(-6,72.2,9.5,.95,3.3,8.1)
    for k in range(3):pillow(T,(-12+6*k,-75.2,2.92),(5.98,5.1,1.04),SF*1.12,9.,44,14,pipe=PS)
    for x in(-15.6,3.6):pillow(T,(x,-74.6,2.9),(1.75,6.5,4.05),SF*.95,5.,40,20);r.cbox(x,74.6,.8,3.15,0,4.85)
    for x,a,c in((-13.6,.2,CRIM),(-11.6,-.3,GOLD*.9),(1.2,.25,CRIM)):pillow(T,(0,0,1.1),(2.3,1.0,2.3),c*.85,3.4,32,16,M=r.P(x,74.0,3.4,a)@rot('x',-.25));r.cbox(x,73.9,1.0,.5,3.4,5.5,a)
    for x in(-14.8,2.8):
        for z in(72.4,77.2):T.of(WOOD).lathe([(.24,0),(.36,.5),(.32,.8)],DARK,mv(x,-z,0),10)
    present(r,-8.8,79.0,2.2,2.0,1.75,GOLD*.9,CRIM,.12);T.of(CLOTH).grid(lambda a,b:((-3.6+3.6*a,-(74.6+3.5*b if b<.6 else 76.7+1.4*(b-.6)/.4*.9),3.50-.0 if b<.6 else 3.5-2.4*(b-.6)/.4),(a*4,b*5)),8,10,CREAM*.8,us=.6)
    # ---------------- the piano: the keys work
    px,pz=13.6,73.6;PN=srgb('#3b2320');T.of(GLOSS).box((px,-(pz-.8),3.7),(13.6,2.4,7.4),PN,bev=.10);r.cbox(px,pz-.8,6.8,1.2,0,7.4);T.box((px,-pz-.2,7.5),(14.0,3.2,.3),PN*1.1,bev=.08);T.box((px,-(pz+1.45),2.95),(13.6,2.3,.5),PN,bev=.06);r.cbox(px,pz+1.5,6.8,1.2,2.6,3.3)
    for s in(-1,1):T.box((px+s*6.55,-(pz+1.5),1.5),(.5,2.2,3.0),PN,bev=.06);r.cbox(px+s*6.55,pz+1.5,.25,1.1,0,3.0);T.box((px+s*6.4,-(pz+1.5),3.45),(.7,2.4,.6),PN*1.1,bev=.06)
    for k in range(14):T.of(GLOSS).box((px-5.655+k*.87,-(pz+1.72),3.27),(.83,1.8,.22),CREAM*1.05,bev=.03)
    for k in range(13):
        if k%7 not in(2,6):T.box((px-5.22+k*.87,-(pz+1.22),3.40),(.46,1.0,.24),INK*1.2,bev=.03)
    T.of(CLOTH).box((px,-(pz+.42),5.6),(3.2,.10,2.2),CREAM*.95,mv(0,0,0),bev=.01);[T.of(GLOSS).box((px-1.2+.35*(i%7),-(pz+.50),6.3-.55*(i//7)+.08*sin(i*2.)),(.12,.03,.10),INK,bev=.005) for i in range(21)]
    r.box(px-1.5,77.7,3.4,2.0,0,1.65,PN*1.2,bev=.08);T.of(CLOTH).box((px-1.5,-77.7,1.72),(3.2,1.8,.2),CRIM*.8,bev=.08);r.put('candle',px-5.8,pz-.6,7.65,0,.9,CREAM);r.put('candle',px+5.8,pz-.6,7.65,0,.9,CREAM);r.put('ginger',px+2.0,pz-.6,7.65,.0,.8);r.put('nutman',px-3.0,pz-.6,7.65,.1,.75)
    r.mark('piano',px,pz+1.72,3.4)
    # ---------------- the tree
    cx,cz=C;T.of(WOOD).lathe([(0,0),(1.05,0),(.95,2.),(.75,8.),(.45,13.),(.18,17.),(0,17.2)],DARK*.9,r.P(cx,cz),16);r.ccyl(cx,cz,.9,0,16)
    T.of(CLOTH).lathe([(4.6,.02),(4.7,.05),(4.3,.10),(2.6,.55),(1.5,1.5),(1.2,1.55)],CRIM*.75,r.P(cx,cz),40);T.lathe([(4.75,.03),(4.85,.10),(4.6,.14)],CREAM*.9,r.P(cx,cz),40);r.ccyl(cx,cz,2.4,0,.6)
    T.of(LEAF)
    def needles(y,a,b,n,c,ph):   # layered, pleated skirts of needles that fill the gaps between the boughs
        def f(u,v):
            k=round(u*n*2);A=u*2*pi+ph+.018*sin(k*7.3);o=k%2;R=.25+(a-.25)*v**.8;R*=1-(.15+.10*sin(k*2.7))*o*v;z=y+b*(1-v)**1.15-(.42 if not o else 0)*v+.12*sin(k*5.1)*v;return (cx+R*sin(A),-cz+R*cos(A)*-1,z),(u*9,v*2)
        T.grid(f,n*2,4,FIR*c,us=.5)
    for y,a,b in((2.6,5.6,5.2),(6.4,4.4,4.4),(9.8,3.2,3.8),(12.8,2.0,2.8)):
        for m in range(4):needles(y+m*b*.21,a*(1-m*.17),b*(.62-.06*m),34-m*5,(.62,.80,1.0,1.12)[m],m*.4+y)
        T.lathe([(.2,y+.8),(a*.9,y+.04),(a,y)],FIR*.45,r.P(cx,cz),22)
    for i in range(26):   # lights further in, so that it glows from the inside
        t=i/26;w=way(t);p=spot(w[0]+.05,max(1.6,w[1]-2.0));r.E.lathe([(0,-.22),(.10,-.12),(.10,.02),(0,.12)],A2([(1.,.62,.26),(1.,.42,.30),(1.,.80,.42)][i%3])*2.4,mv(p[0],-p[1],w[2]+1.9),8)
        if i%3==0:r.light(p[0],p[1],w[2]+1.7,(1.,.66,.34),4.5)
    def bg(a,y,L,k=0.,tint=None):   # a bough whose tip is L out from the trunk
        s=(L-.3)/5;x,z=spot(a,.3);r.put('bough',x,z,y,a,s,(1.,1.,1.) if tint is None else tint,False)
    tn=lambda:A2((1.,1.,1.))*q.uniform(.82,1.16)
    t=0.
    while t<1.0:   # under the ribbon
        a,rr,y=way(t);L=rr+1.45;s=(L-.3)/5;bg(a,y-.32+.50*s,L,tint=tn());t+=1.95/(TURN*rr)
    t=0.
    while t<1.0:   # and between one turn and the next, further in
        a,rr,y=way(t);L=max(1.6,rr-1.25);bg(a+.1,y+2.55+.2*(rr/9),L,tint=tn());t+=1.7/(TURN*L)
    for k in range(22):   # the skirt of it
        a=k*2*pi/22;d=((a-A0+.05)%(2*pi));bg(a,3.1+q.uniform(-.15,.15),(9.6 if d>.3 else 9.0)-(.0),tint=tn()) if d<5.2 else bg(a,3.6,6.6,tint=tn())
    for k in range(34):   # the top
        u=k/34;a=k*2.4;bg(a,13.35+3.6*u,3.7*(1-u)+.55,tint=tn())
    # the ribbon itself
    def strip(t0,t1,n):
        top=lambda a,b:((lambda w:((lambda p:(p[0],-p[1],w[2]+.02+.03*sin(a*n*.9)))(spot(w[0],w[1]+(.5-b)*2.1)),(w[1]*(t0+(t1-t0)*a)*3,b)))(way(t0+(t1-t0)*a)))
        dn=lambda a,b:((lambda v:((v[0][0],v[0][1],v[0][2]-.14),v[1]))(top(a,1-b)))
        T.of(CLOTH).grid(top,n,4,CRIM*.95,us=.6);T.grid(dn,n,3,CRIM*.6,us=.6);T.of(METAL)
        for e in(-1,1):T.tube([(lambda w:(lambda p:(p[0],-p[1],w[2]+.05))(spot(w[0],w[1]+e*1.05)))(way(t0+(t1-t0)*i/n)) for i in range(n+1)],.075,GOLD,6)
    strip(-1/6,0,14);strip(0,1,110)
    K=[-1/6+i/6/7 for i in range(7)]+[i/58 for i in range(59)]
    for t0,t1 in zip(K,K[1:]):
        w0,w1=way(t0),way(t1);p0,p1=spot(w0[0],w0[1]),spot(w1[0],w1[1]);r.col.append(rampc(p0[0],p0[1],w0[2],p1[0],p1[1],w1[2],1.05,.12))
    for k in range(20):   # nobody falls through the middle: a wall that hugs the inner edge of the ribbon all the way up
        y=2.4+k*.5;t=max(0,(y-Y0)/(Y1-Y0));r.ccyl(cx,cz,R0+(R1-R0)*min(1,t)-1.05,y,y+.52,1)
    # the doily at the top, and the star
    T.of(CLOTH).lathe([(3.3,Y1-.06),(3.42,Y1),(3.3,Y1+.05),(.3,Y1+.06)],CREAM*.95,r.P(cx,cz),32);T.lathe([(.3,Y1-.12),(3.3,Y1-.08)],CREAM*.6,r.P(cx,cz),32);r.ccyl(cx,cz,3.35,Y1-.2,Y1+.05)
    for k in range(16):a=k*2*pi/16;T.lathe([(.42,Y1-.05),(.44,Y1),(.42,Y1+.04),(.18,Y1+.05)],CREAM*.95,r.P(cx+3.5*sin(a),cz+3.5*cos(a)),12)
    a1,_,_=way(1.);r.mark('star',cx,cz,17.6)
    # lights along the outside edge, and glass wherever it can hang
    L=[]
    for i in range(65):t=i/64;w=way(t);p=spot(w[0]-.02,w[1]+1.32);L.append((p[0],p[1],w[2]-.12))
    bulbs(r,L,p=2.3,every=7.6,sag=.10);BC=[CRIM*1.1,GOLD*1.1,srgb('#5f93c9'),CREAM,srgb('#7a4a8c'),srgb('#2f8f7a')]
    for i in range(46):
        t=(i+.5)/46;w=way(t);p=spot(w[0],w[1]+1.5+.12*sin(i*2.));r.put('bauble',p[0],p[1],w[2]-.42,i,.62+.30*((i*7)%5)/5,BC[(i*5)%6],False)
    for i in range(16):a=i*2.4;u=i/16;p=spot(a,(3.4*(1-u)+.5));r.put('bauble',p[0],p[1],13.0+3.4*u-.55*(1-u),i,.5,BC[i%6],False)
    # ---------------- parcels under it, some of them empty
    PC=[(1.6,12.3,2.6,2.2,1.75,CRIM,GOLD),(1.05,12.6,1.9,1.9,1.4,BLUE,CREAM),(.55,12.9,3.4,2.6,2.6,srgb('#7a4a8c'),GOLD),(.05,12.2,2.2,2.2,1.6,CREAM*.9,CRIM),(-.55,12.6,3.0,3.0,3.1,GREEN*.9,CREAM),(-1.05,13.0,2.0,2.4,1.7,GOLD*.95,CRIM),(-1.75,12.9,2.6,2.0,2.2,srgb('#2f6f7a'),GOLD),(-2.45,12.4,2.2,2.2,1.5,CRIM,CREAM)]
    for a,rr,w,d,h,c,rb in PC:x,z=spot(a,rr);present(r,x,z,w,d,h,c,rb,a+q.uniform(-.3,.3))
    for a,rr,w,c,rb,y in((.55,12.9,1.7,CREAM*.9,CRIM,2.6),(-.55,12.6,1.8,CRIM,GOLD,3.1)):x,z=spot(a,rr);present(r,x+.3,z-.2,w,w,1.3,c,rb,a+.4,y)
    for a,rr,n_,s,c in((-.2,7.4,'rings',1.1,None),(.7,7.0,'drum',1.,CRIM),(1.4,6.6,'duck',1.,GOLD),(-1.3,7.0,'ball',1.1,CRIM),(-2.0,6.6,'bigblock',.9,CRIM),(3.6,6.0,'car',1.1,BLUE),(2.2,7.2,'top',1.1,GOLD)):x,z=spot(a,rr);r.put(n_,x,z,0,a,s,c)
    r.mark('camp',cx,cz-1,0,id='tree',name='Under the Tree',r=12)
    # torn paper, odds and ends
    for n_,x,z,h,a,s,c in(('crumple',2.6,81.4,0,.3,1.6,None),('crumple',4.2,80.3,0,1.3,1.3,None),('gift',-1.8,97.6,0,.3,1.1,GOLD),('gift',24.6,87.2,0,.2,1.15,CRIM),('giftflat',24.8,85.0,0,1.4,.95,GREEN),('crate',27.8,107.2,0,.2,1.2,None),('crate',26.0,107.4,0,-.1,1.1,None),('crate',27.0,107.3,1.75,.4,1.0,None),('snowbear',22.0,107.0,0,pi,1.35,None),('cane',18.4,107.6,0,pi/2,1.0,None),('ginger',13.4,106.6,0,pi+.1,1.5,None),('rack',-29.0,99.6,0,pi/2,1.,None),('cardhouse',7.6,107.0,0,.2,.9,None),('boardgame',-3.4,83.2,0,.5,1.,None),('die',-1.7,82.3,0,.4,1.,CREAM)):r.put(n_,x,z,h,a,s,c)
    r.put('lantern',26,58.2,3.9,0,.8,None,False);r.put('candle',23.0,103.0,0,0,1.);r.put('candle',-28.6,96.2,0,0,1.1)
    # the way through to the bathroom
    passage(r,'x',92.0,2.6,4.0,-34.2,-29.9,floor=.3);r.box(-29.2,92.0,1.4,3.2,0,.16,OK,bev=.04);r.put('candle',-29.2,89.6,0,0,.9)
    # books by the way through, pictures on the walls, a wreath over the sofa
    BC=OK*.9;bx_=-28.9;r.cbox(bx_,102.2,1.1,4.4,0,13.2)
    for z in(97.9,106.5):T.of(WOOD).box((bx_,-z,6.6),(2.2,.25,13.2),BC,bev=.04)
    T.box((-29.9,-102.2,6.6),(.12,8.6,13.2),BC*.6,bev=.01)
    for y in(.3,3.4,6.5,9.6,13.1):T.box((bx_,-102.2,y),(2.2,8.6,.24),BC,bev=.04)
    for y in(.42,3.52,6.62,9.72):
        z=98.2
        while z<105.4:
            w=q.uniform(.26,.62);h=q.uniform(1.7,2.6)
            if q.random()<.1:z+=.9;continue
            T.of(CLOTH).box((bx_+.15,-(z+w/2),y+h/2),(1.5+q.uniform(-.1,.2),w-.03,h),[CRIM,NAVY,GREEN,GOLD*.7,PURP,DARK,srgb('#6d8f9a')][q.integers(7)]*q.uniform(.6,.95),bev=.03);T.of(METAL).box((bx_+.95,-(z+w/2),y+h*.78),(.04,w-.05,.05),GOLD,bev=.005);z+=w
    def frame(x,z,yaw,h,w,hh_,n_,s,c=GOLD*.7):   # yaw: which way it looks
        M=r.P(x,z,h,yaw);T.of(METAL)
        for a in(-1,1):T.box((a*w/2,-.06,0),(.24,.2,hh_+.24),c,M,bev=.05);T.box((0,-.06,a*hh_/2),(w+.24,.2,.24),c,M,bev=.05)
        T.of(CLOTH).box((0,-.01,0),(w,.05,hh_),CREAM*.55,M,bev=.005);p=lp(x,z,yaw,0,.05);r.put(n_,p[0],p[1],h,yaw,s,None,False,rx=pi/2)
    frame(-29.86,82.2,pi/2,9.6,3.4,2.6,'drawing',2.0);frame(-29.86,87.4,pi/2,8.6,2.2,2.8,'poster',1.5);frame(-6,71.16,0,12.4,5.2,3.8,'drawing',3.0);frame(8.6,71.16,0,11.6,2.6,3.2,'poster',1.7);frame(17.4,71.16,0,12.0,3.4,2.6,'drawing',2.0);frame(8.0,108.84,pi,9.2,3.4,2.6,'drawing',2.0)
    for wx,wz,wa,wh,wr in((-14.6,71.3,0,12.2,1.7),(26,71.3,0,7.6,1.35)):
        for k in range(26):
            a=k*2*pi/26;x,z=lp(wx,wz,wa,wr*sin(a),.12);spray_(T,(x,-z,wh+wr*cos(a)),(cos(a),-.35,-sin(a)),.85,.20,FIR*q.uniform(.9,1.4));spray_(T,(x,-z,wh+wr*cos(a)),(sin(a)+.6*cos(a),-.5,cos(a)-.6*sin(a)),.6,.16,FIR*q.uniform(.9,1.4))
            if k%4==0:T.of(GLOSS);blob(T,(x,-(z+.22),wh+wr*cos(a)),.13,CRIM*1.2,1,0,8,6)
        T.of(CLOTH)
        for s in(-1,1):T.tube(curve([(wx,-(wz+.3),wh-wr),(wx+s*.5,-(wz+.4),wh-wr+.36),(wx+s*.8,-(wz+.36),wh-wr),(wx,-(wz+.3),wh-wr)],12),.11,CRIM,7);T.tube([(wx,-(wz+.3),wh-wr),(wx+s*.3,-(wz+.36),wh-wr-.6),(wx+s*.42,-(wz+.34),wh-wr-1.1)],[.10,.12,.10],CRIM*.9,6)
    r.mark('door',26,57.4,0);r.mark('door',-32,92.0,.3)
    r.areas.append(dict(p=(0,90,19.6),d=(0,-1,.01),size=(46,26),e=900,col=(1.,.76,.54)));r.areas.append(dict(p=(cx,cz-14.,9),d=(0,-.1,1),size=(16,14),e=240,col=(1.,.66,.38)));r.areas.append(dict(p=(cx-14,cz,9),d=(1,-.1,0),size=(16,14),e=200,col=(1.,.60,.34)))
def spray_(T,p,d,l,w,c):T.of(LEAF);d=np.array(d,float);d/=np.linalg.norm(d)+1e-6;p=np.array(p,float);T.tube([p,p+d*l*.6,p+d*l+(0,0,-.1*l)],[w*.7,w,w*.1],c,4)
def lp(x,z,yaw,dx,dz):c,s=cos(yaw),sin(yaw);return x+dx*c+dz*s,z-dx*s+dz*c
def rampc(xa,za,ha,xb,zb,hb,hw,over=0.):
    L=math.hypot(xb-xa,zb-za);yaw=math.atan2(xb-xa,zb-za);k=over/L;return [1,(xa+xb)/2,(za+zb)/2,hw,L/2+over,yaw,min(ha,hb)-.35,ha-(hb-ha)*k,hb+(hb-ha)*k]
lounge()
