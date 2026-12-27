"""The flooded bathroom and the roofs in the snow.  Same coordinates and helpers as regions.py."""
import math,numpy as np
from regions import *
from regions import S as Sf,A2
from regions2 import rug,cup,jar,planks,bulbs
SNW=np.array([.80,.84,.92])
def tiled(r,x0,z0,x1,z1,F,H,wain,lo,up,trim,holes=(),th=.3,jamb=DARK):
    """a wall tiled up to wain and plastered above; the room is on the same side as in the laundry"""
    T=r.T;L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,0)@rot('z',yaw)
    def pn_(a,b,c,d,col,k,us):
        if b-a>.01 and d-c>.01:T.of(k).grid(lambda s,t:((b+(a-b)*s,0,c+(d-c)*t),(b+(a-b)*s,c+(d-c)*t)),max(1,round((b-a)/2)),max(1,round((d-c)/2)),col,M,us=us)
    cuts=sorted({0,L,*[v for h in holes for v in h[:2]]})
    for a,b in zip(cuts,cuts[1:]):
        h=[h for h in holes if h[0]<(a+b)/2<h[1]];sp=[(F,H)] if not h else [(F,h[0][2]),(h[0][3],H)]
        for c,d in sp:
            if d<=c+.01:continue
            pn_(a,b,c,min(d,wain),lo,TILE,.5);pn_(a,b,max(c,wain),d,up,STONE,.28);m=(a+b)/2;nx,nz=(z1-z0)/L,-(x1-x0)/L;r.cbox(x0+(x1-x0)*m/L+nx*th,z0+(z1-z0)*m/L+nz*th,(b-a)/2,th,c-1,d,yaw)
            if c<wain<=d:T.of(GLOSS).box((m,-.05,wain),(b-a,.16,.34),trim,M,bev=.04);T.box((m,-.03,wain-.75),(b-a,.08,.16),trim*.8,M,bev=.03)
def bath():
    r=Region('bath',-78,-34,51,95);T=r.T;q=np.random.default_rng(17);H=14.;F=-3.;WL=-.5;r.base=0;r.top=13.5
    r.sun=dict(dir=(.20,-.60,-.77),e=7.,col=(.62,.80,1.));r.sky=(.075,.085,.12);r.water=dict(x0=-78,x1=-34,z0=51,z1=95,y=WL,col=[.07,.30,.33],kind='pool')
    ROSE=srgb('#d8a3a6');RSD=srgb('#b9767f');PLUM=srgb('#6b3b52');CRM=srgb('#efe0cc');JADE=srgb('#3f8f86');WHT=srgb('#f1efe8')
    tiles(r.G,-78,-34,51,95,2.,srgb('#d9e6e0'),srgb('#3e6f86'),h=F,q=q);r.cbox(-56,73,23,23,F-1,F)
    W_=dict(F=F,H=H,wain=7.2,lo=ROSE,up=srgb('#8f6d86'),trim=PLUM)
    tiled(r,-34,51,-78,51,holes=[(23.8,27.2,0.,3.5)],**W_);tiled(r,-78,51,-78,95,**W_);tiled(r,-78,95,-34,95,holes=[(14,31,5.2,11.8)],**W_);tiled(r,-34,95,-34,51,holes=[(1.7,4.3,.3,4.0)],**W_)
    T.of(STONE).grid(lambda a,b:((-78+44*a,-51-44*b,H),(44*a,44*b)),12,12,srgb('#7d6478'),us=.25)
    r.slabs=[((-56,-73,16.2),(48,48,.4)),((-79,-73,6),(.3,48,20)),((-33,-69.8,6),(.3,41.6,20)),((-33,-95.4,6),(.3,4,20)),((-33,-92,10),(.3,3,12)),((-68.8,-50.2,6),(15,.3,20)),((-45.3,-50.2,6),(24,.3,20)),((-59.5,-50.2,9),(4,.3,11)),((-71.2,-95.8,6),(14.2,.3,20)),((-40.4,-95.8,6),(13,.3,20)),((-55.5,-95.8,0.5),(17.2,.3,9.4)),((-55.5,-95.8,14.2),(17.2,.3,4.8))]
    # doorway: a short passage from the laundry
    for x in(-61.35,-57.65):r.box(x,50.6,.34,1.3,-.5,3.6,DARK,bev=.04)
    r.box(-59.5,50.6,4.1,1.3,3.5,3.9,DARK,solid=False,bev=.05);r.box(-59.5,50.45,3.5,1.5,-.6,-.06,OAK*.8,bev=.04)
    # the window at the far end: moon through reeded glass
    for x in np.linspace(-64,-47,7):r.box(x,95.05,.20,.3,5.2,11.8,CREAM*.75,solid=False,bev=.03)
    for y in(5.2,8.5,11.8):r.box(-55.5,95.05,17,.3,y-.13,y+.13,CREAM*.75,solid=False,bev=.03)
    for j in range(12):
        t=j/12;c=A2((.13,.30,.52))*(1-t)+A2((.03,.07,.2))*t;y=4.6+7.6*t;r.E.add([(-67,-97.5,y),(-44,-97.5,y),(-44,-97.5,y+.64),(-67,-97.5,y+.64)][::1],[[0,1,2,3]],[[(0,0)]*4],c*.9)
    r.E.lathe([(0,0),(1.0,0)],A2((1.6,1.8,2.0)),mv(-52.6,-97.3,10.2)@rot('x',pi/2),26);r.areas.append(dict(p=(-55.5,94.4,8.5),d=(.1,-.35,-1),size=(16,6),e=380,col=(.50,.72,1.)));r.box(-55.5,94.3,18,1.3,4.7,5.12,CREAM*.8,bev=.06)
    for x,n,t,s in((-62,'bottle',PINK,1.1),(-60.4,'bottle',MINT,.9),(-50.2,'candle',CREAM,1.),(-48.8,'candle',CREAM*.95,.7)):r.put(n,x,94.4,5.12,.3,s,t)
    # ---------------- the landing: a raised step of dry tile
    def deck(x0,x1,z0,z1,h,ca,cb,lip=WHT):
        T.of(STONE).box(((x0+x1)/2,-(z0+z1)/2,(F+h-.05)/2),(x1-x0-.1,z1-z0-.1,h-.05-F),srgb('#b9a9a4'),bev=.02);tiles(T,x0,x1,z0,z1,1.,ca,cb,h=h,q=q,k=TILE);r.cbox((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,F,h)
        for a,b,w,d in(((x0+x1)/2,z0,x1-x0+.24,.24),((x0+x1)/2,z1,x1-x0+.24,.24),(x0,(z0+z1)/2,.24,z1-z0),(x1,(z0+z1)/2,.24,z1-z0)):T.of(GLOSS).box((a,-b,h-.13),(w,d,.3),lip,bev=.07)
    deck(-68,-49,51,60,0,CRM,ROSE);rug(r,-59.5,56.2,6.4,3.8,0,[JADE,CREAM*.9,JADE*.8,PLUM],0)
    # a bathroom scale to stand on, linen, slippers, a stack for getting up to the tub
    r.box(-52.2,53.6,2.8,2.6,0,.46,WHT*.9,k=GLOSS,bev=.12);T.of(METAL).lathe([(0,.0),(.55,0),(.58,.05),(.5,.09)],W(.5),r.P(-52.2,52.9,.45),20);T.of(EMIT).lathe([(0,.02),(.42,.02)],A2((1.,.9,.7))*.3,r.P(-52.2,52.9,.52),18) if False else None
    for n,x,z,h,a,s,c in(('basket',-66.0,53.0,0,.4,1.05,None),('towels',-63.2,52.6,0,.1,1.0,PINK),('towels',-63.0,52.7,1.35,.3,.9,CREAM),('towels',-50.9,58.0,0,.4,1.0,MINT),('bottle',-54.6,52.2,0,.2,1.15,GOLD),('bottle',-55.9,51.9,0,.5,.9,PINK),('soap',-67.0,57.2,0,.3,1.2,MINT),('soap',-66.6,57.3,.74,.7,1.05,PINK),('towels',-67.1,59.2,0,.0,1.02,SKY),('lantern',-59.5,51.6,4.2,0,1.,None),('bucket',-49.9,52.2,0,1.,1.0,None),('crate',-67.0,55.0,0,.2,1.15,None)):r.put(n,x,z,h,a,s,c)
    r.put('candle',-49.7,59.2,0,0,1.);r.put('candle',-57.2,51.7,0,0,.8);r.put('candle',-61.9,51.7,0,0,1.)
    def slipper(x,z,yaw,c):
        M=r.P(x,z,0,yaw);T.of(CLOTH);blob(T,(0,0,.14),1.0,c*.7,2,.03,18,8,(.62,1.35,.16));blob(T,(0,-.55,.42),.72,c,3,.05,18,10,(.9,1.15,.72));r.cbox(x,z,.55,1.2,0,.85,yaw)
    # M is unused above on purpose: slippers lie square to the mat
    # ---------------- the tub: a hill of foam with a rim to run round
    cx,cz,hx,hz,RT=-71.6,76.,6.1,13.6,4.6;se=lambda t,a,b,n=.42:(a*np.sign(cos(t))*abs(cos(t))**n,b*np.sign(sin(t))*abs(sin(t))**n)
    prof=[(-.9,-2.2),(-.45,-1.2),(-.22,1.5),(-.14,3.9),(.06,4.32),(.02,4.58),(-.35,4.62),(-1.02,4.60),(-1.16,4.45),(-1.22,3.4),(-1.4,2.0)]
    def tubf(a,b):
        k=b*(len(prof)-1);i=min(int(k),len(prof)-2);f=k-i;d=prof[i][0]*(1-f)+prof[i+1][0]*f;y=prof[i][1]*(1-f)+prof[i+1][1]*f;X,Y=se(-a*2*pi+.0001,hx+d,hz+d);return (cx+X,-(cz+Y),y),(a*20,b*6)
    T.of(GLOSS).grid(tubf,72,len(prof)*2-2,WHT)
    for z in(cz-9,cz+9):
        for x in(cx-4,cx+4):T.of(METAL);blob(T,(x,-z,-2.5),.9,GOLD*.8,3,.05,14,8,(1,1.2,.8))
    for a,b,w,d in((cx-hx+.55,cz,.55,hz-.6),(cx+hx-.55,cz,.55,hz-.6),(cx,cz-hz+.55,hx-.6,.55),(cx,cz+hz-.55,hx-.6,.55)):r.cbox(a,b,w,d,F,RT+.02)
    FM=3.72;r.cbox(cx,cz,hx-1.,hz-1.,1.5,FM);T.of(SNOW)
    foam=lambda x,z,h,rr,n:[blob(T,(x+rr*q.uniform(-.4,.4),-(z+rr*q.uniform(-.7,.7)),h+k/n*rr*.75),rr*q.uniform(.34,.60),W(.84)*A2((.96,.98,1.02)),k,.05,14,9) for k in range(n)]
    MO=((-74.6,68.,1.5),(-69.4,72.4,1.5),(-73.8,77.,1.6),(-69.2,81.6,1.5),(-74.2,85.4,1.5));BL=[];SM=[]   # one skin of foam: every bubble is a dome, and they melt together
    for x,z,rr in MO:
        for k in range(15):t=q.uniform(0,6.28);d=rr*np.sqrt(q.uniform(0,1))*.86;s=rr*q.uniform(.30,.48);BL.append((x+d*cos(t),z+d*sin(t),s*1.05,s,(1-d/rr)*rr*.52))
        BL.append((x,z,rr*.8,rr*.7,rr*.36));r.hide.append([x,z,rr*1.05,FM+1.05])
    for k in range(46):x,z=q.uniform(cx-4.6,cx+4.6),q.uniform(cz-12,cz+12);s=q.uniform(.28,.75);BL.append((x,z,s,s*.5,0))
    for x,z,rr in MO:
        for k in range(70):t=q.uniform(0,6.28);d=rr*np.sqrt(q.uniform(0,1))*1.0;s=q.uniform(.16,.34)*rr*.72;b=max([0]+[p[4]+p[3]*np.sqrt(max(0,1-((x+d*cos(t)-p[0])**2+(z+d*sin(t)-p[1])**2)/p[2]**2)) for p in BL if p[2]>.4 and (x+d*cos(t)-p[0])**2+(z+d*sin(t)-p[1])**2<p[2]**2]);SM.append((x+d*cos(t),z+d*sin(t),s,s*.85,max(0,b-s*.35)))
    BL=np.array(BL+SM)
    def FH(x,z):
        d2=((x-BL[:,0])**2+(z-BL[:,1])**2)/BL[:,2]**2;h=np.where(d2<1,BL[:,4]+BL[:,3]*np.sqrt(np.clip(1-d2,0,1)),0);m=h.max();return float(np.log(np.exp(np.clip(h,0,3)*24).sum()-len(h)+1)/24) if m>0 else 0.
    NX,NZ=76,168;HM=np.array([[FH(cx+(hx-1.1)*(1-2*a/NX),cz-(hz-1.1)+2*(hz-1.1)*b/NZ) for b in range(NZ+1)] for a in range(NX+1)]);HM=(HM*8+np.roll(HM,1,0)+np.roll(HM,-1,0)+np.roll(HM,1,1)+np.roll(HM,-1,1))/12
    T.grid(lambda a,b:((cx+(hx-1.1)*(1-2*a),-(cz-(hz-1.1)+2*(hz-1.1)*b),FM-.02+.05*sin(a*23+b*9)*sin(b*31)+HM[int(round(a*NX)),int(round(b*NZ))]),(a*9,b*24)),NX,NZ,W(.82)*A2((.96,.985,1.)))
    for x,z in((-65.0,70.),(-65.1,71.4),(-65.0,84.6)):foam(x,z,3.6,.7,6);foam(x+.12,z,2.4,.5,4)   # running over the side
    # taps
    T.of(METAL)
    for s in(-1,1):T.lathe([(.5,0),(.5,.12),(.28,.2),(.26,1.3),(.34,1.4),(.34,1.6)],GOLD*.9,r.P(cx+s*2.0,63.0,RT),20);[T.box((0,0,0),(1.7,.24,.24),GOLD,r.P(cx+s*2.0,63.0,RT+1.75,k*pi/2+.3),bev=.1) for k in(0,1)];T.of(GLOSS).lathe([(0,.0),(.2,0),(.16,.08),(0,.1)],[SKY,CRIM][s>0],r.P(cx+s*2.0,63.0,RT+1.86),12);T.of(METAL)
    T.tube(curve([(cx,-63.0,RT),(cx,-63.0,RT+2.2),(cx,-63.4,RT+3.0),(cx,-64.6,RT+3.2),(cx,-65.5,RT+2.6),(cx,-65.6,RT+2.0)],26),.42,GOLD*.9,14);T.lathe([(.44,0),(.52,.04),(.52,.24),(.44,.28)],GOLD,mv(cx,-65.6,RT+1.9),18);r.ccyl(cx,63.0,.45,RT,RT+3.);r.mark('tap',cx,65.6,RT+1.7)
    # curtain rail and curtain
    T.tube([(-77.8,-63.,12.4),(-66.2,-63.,12.4),(-65.6,-63.6,12.4),(-65.6,-89,12.4),(-66.2,-89.6,12.4),(-77.8,-89.6,12.4)],.10,GOLD,8)
    def curt(z0,z1,y0,c1,c2):
        n=46;P=lambda a,b:(-65.6+(.34*sin(a*34)+.10*sin(a*13))*(.35+.65*b),-(z0+(z1-z0)*a),12.2-(12.2-y0)*b)
        for k in range(8):b0,b1=k/8,(k+1)/8;T.of(CLOTH).grid(lambda a,b:(P(a,b0+(b1-b0)*b),(a*8,b)),n,2,c1 if k%2 else c2);T.grid(lambda a,b:((lambda p:(p[0]-.02,p[1],p[2]))(P(1-a,b0+(b1-b0)*b)),(a*8,b)),n,2,(c1 if k%2 else c2)*.8)
    curt(63.8,68.6,5.4,CREAM*.95,srgb('#c86f7c'));curt(86.6,89.,5.4,CREAM*.95,srgb('#c86f7c'))
    r.put('duck',-72.8,73.2,FM,2.4,2.3,GOLD);r.put('candle',-66.05,66.4,RT);r.put('candle',-66.05,81.0,RT,0,.8);r.put('candle',-77.1,71.0,RT,0,1.1);r.put('candle',-77.1,83.4,RT);r.put('candle',-71.6,89.0,RT,0,1.2);r.put('bottle',-75.6,89.0,RT,.2,1.0,MINT);r.put('bottle',-67.6,63.0,RT,.2,.9,PURP);r.put('soap',-66.1,77.0,RT,pi/2,.8,PINK)
    # ways up: a stool and a hamper standing in the water
    def stool(x,z,h,w,c,yaw=0):
        M=r.P(x,z,0,yaw);T.of(WOOD).box((0,0,h-.14),(w,w*.8,.28),c,M,bev=.07)
        for a in(-1,1):
            for b in(-1,1):T.box((a*w*.40,b*w*.30,(F+h)/2),(.3,.3,h-F),c*.85,M,bev=.05)
        r.cbox(x,z,w/2,w*.4,F,h,yaw)
    stool(-64.4,62.6,1.35,2.8,PALE);r.box(-63.6,66.4,2.6,3.0,F,2.9,srgb('#a9784f'),bev=.08);[r.box(-63.6,66.4,2.66,3.06,y,y+.12,srgb('#7d5334'),solid=False,bev=.03) for y in(-.2,.8,1.8,2.7)];r.put('towels',-63.6,66.4,2.9,.1,.9,CREAM,solid=False)
    # toothbrush bridge from the far end of the rim down to the mat
    r.ramp(-66.0,85.4,RT-.02,-57.0,81.6,.14,1.25,srgb('#49a39a'),k=GLOSS,ticks=False);M=r.P(-61.5,83.5,2.36,math.atan2(9,-3.8))
    # ---------------- the bath mat: slats lashed together, and a camp on it
    X0,X1,Z0,Z1=-57.6,-42.4,72.6,85.4
    for k in range(16):x=X0+.48+k*.95;r.box(x,79,.84,12.8,-.24,.12,PALE*q.uniform(.60,.86),solid=False,bev=.05)
    for z in(74,79,84):r.box(-50,z,15.1,.6,-.7,-.24,DARK,solid=False)
    for x in(-57,-43):
        for z in(73.2,84.8):T.of(WOOD).cyl(.28,3.7,DARK,mv(x,-z,F),12);T.of(CLOTH).tube(ring(16,.32,.30),.06,CREAM*.6,6,mv(x,-z,0),closed=True)
    r.cbox(-50,79,7.6,6.4,F,.12)
    for n,x,z,h,a,s,c in(('crate',-56.2,74.4,.12,.2,1.1,None),('crate',-54.6,74.0,.12,-.1,1.,None),('crate',-55.5,74.2,1.58,.3,.95,None),('crate',-44.0,83.8,.12,.1,1.15,None),('crate',-44.2,82.2,.12,-.2,1.,None),('basket',-56.0,83.6,.12,0,1.,None),('towels',-52.8,84.2,.12,.1,1.05,CRIM),('soap',-50.6,84.4,.12,.2,1.2,MINT),('basket',-43.9,76.4,.12,1,1.,None),('sockball',-48.6,83.9,.12,1,1.1,GOLD),('soap',-46.8,74.0,.12,.5,1.2,PINK),('bigspool',-50.8,77.6,.12,0,.8,RED)):r.put(n,x,z,h,a,s,c)
    r.put('brazier',-52.8,75.2,.12);r.put('brazier',-45.2,79.6,.12);r.put('candle',-57.0,78.0,.12)
    r.box(-50,85.0,12,.18,6.0,6.14,DARK,solid=False);[r.box(x,85.0,.22,.22,-.2,6.3,DARK,bev=.03) for x in(-56,-44)];r.put('banner',-53,84.9,6.0,pi);r.put('banner',-47,84.9,6.0,pi)
    r.mark('camp',-50,79,.12,id='mat',name='The Bath Mat',r=9)
    # ---------------- east: a step stool and the washbasin
    r.box(-39.4,60.0,4.4,2.2,F,1.15,srgb('#6fae9f'),bev=.08);r.box(-39.4,57.4,4.4,3.0,F,2.5,srgb('#6fae9f'),bev=.08);[T.of(CLOTH).box((-39.4,-z,h),(3.8,w,.05),CREAM*.8,bev=.01) for z,h,w in((60.2,1.17,1.5),(57.6,2.52,2.4))]
    bx,bz=-37.6,68.6;T.of(GLOSS).lathe([(1.9,F),(1.7,F+.4),(1.2,1.0),(1.1,3.6),(1.5,5.0),(2.2,5.9)],WHT,r.P(bx,bz),30)
    def basin(a,b):
        P=[(.30,5.6),(.75,6.1),(.97,7.1),(1.0,7.55),(.97,7.65),(.84,7.62),(.80,7.4),(.62,6.5),(.2,6.2),(0,6.15)];k=b*(len(P)-1);i=min(int(k),len(P)-2);f=k-i;d=P[i][0]*(1-f)+P[i+1][0]*f;y=P[i][1]*(1-f)+P[i+1][1]*f;X,Y=se(-a*2*pi+.0001,3.4,4.6,.6);return (bx+X*d,-(bz+Y*d),y),(a*14,b*5)
    T.of(GLOSS).grid(basin,48,20,WHT);r.ccyl(bx,bz,1.7,F,6.0);r.cbox(bx,bz,2.7,3.6,5.9,6.3);[r.cbox(*v,6.0,7.64) for v in((bx-2.95,bz,.42,3.4),(bx+3.0,bz,.5,3.4),(bx,bz-4.0,2.6,.5),(bx,bz+4.0,2.6,.5))]
    T.of(METAL).tube(curve([(-34.9,-bz,7.6),(-34.9,-bz,9.0),(-35.6,-bz,9.5),(-36.6,-bz,9.3),(-36.8,-bz,8.7)],18),.26,GOLD*.9,12);[T.lathe([(.3,0),(.2,.1),(.2,.6),(.45,.7),(.45,.95),(0,1.0)],GOLD*.9,r.P(-34.9,bz+s*1.9,7.6),16) for s in(-1,1)];r.box(-34.7,bz,1.3,9.0,7.2,7.62,WHT,k=GLOSS,bev=.08)
    r.put('soap',-38.4,72.0,7.62,.2,.7,PINK);r.put('candle',-34.9,64.9,7.62,0,.9);r.put('bottle',-34.9,72.2,7.62,.3,.8,GOLD)
    # mirror, and a glass shelf with a mug on it
    M=mv(-34.05,-bz,11.2)@rot('z',-pi/2);T.of(METAL).lathe([(2.35,-.05),(2.62,0),(2.62,.14),(2.4,.2)],GOLD,M@rot('x',pi/2)@sc(1.2,.95,1),44);T.of(METAL).lathe([(2.38,.08),(0,.08)],A2((.55,.68,.72)),M@rot('x',pi/2)@sc(1.2,.95,1),44)
    r.box(-35.0,77.6,1.9,7.4,8.8,8.98,A2((.55,.75,.74)),k=GLOSS,bev=.03);[T.of(METAL).box((-34.6,-z,8.6),(1.0,.18,.4),GOLD,bev=.05) for z in(74.6,80.6)]
    cup(r,-35.1,76.0,8.98,SKY*.9,1.0,.4,CREAM);[T.of(GLOSS).box((0,0,1.9),(.16,.10,3.8),c,r.P(-35.1+dx,76+dz,8.98)@rot('x',a)@rot('y',b),bev=.04) for dx,dz,a,b,c in((.1,.1,.12,.1,CRIM),(-.1,-.1,-.14,-.08,MINT))];r.put('bottle',-35.0,79.4,8.98,0,.7,PURP)
    # towel rail along the east wall
    T.of(METAL).tube([(-34.4,-82.6,8.2),(-35.2,-82.6,8.2),(-35.2,-88.6,8.2),(-34.4,-88.6,8.2)],.13,GOLD,8)
    for z0,w,c,l in((83.0,2.4,CRIM*.8,5.6),(85.8,2.4,CREAM,4.6)):
        for s in(0,1):T.of(CLOTH).grid(lambda a,b:((-35.2+(.16 if s else -.16)*(1+.0*b)+.07*sin(a*9+s)*b,-(z0+w*(a if s else 1-a)),8.32-l*b*(1. if s==0 else .7)),(a,b*2)),8,8,c)
    # ---------------- south: the warm shore, with the radiator and the night light
    deck(-77.6,-35,90.4,95,.3,CRM,ROSE)
    for k in range(9):x=-73.6+k*1.15;r.T.of(GLOSS).box((x,-94.1,2.3),(.92,.9,3.5),WHT*.95,bev=.28)
    r.cbox(-69.0,94.1,5.3,.5,.3,4.1);T.of(METAL).tube([(-74.6,-94.1,.9),(-76.6,-94.1,.9),(-76.6,-94.1,-1.5)],.16,GOLD,8);T.lathe([(.3,-.2),(.34,0),(.3,.2),(0,.2)],GOLD,mv(-74.9,-94.1,.9)@rot('y',pi/2),12);r.mark('radiator',-69,93,.3)
    r.put('towels',-71.2,94.1,4.1,0,.9,SKY);r.put('towels',-67,94.1,4.1,.1,.85,CRIM)
    lx,lz=-38.8,93.5;T.of(STONE).lathe([(0,0),(1.7,0),(1.7,.5),(1.25,.7),(1.0,3.6),(1.3,3.8),(1.35,4.0),(1.3,4.05)],WHT,r.P(lx,lz,.3),28);[T.lathe([(1.25-.065*k*1.,.7+k*.95),(1.27-.065*k,.72+k*.95),(1.21-.065*k,1.12+k*.95),(1.19-.065*k,1.14+k*.95)],CRIM,r.P(lx,lz,.33),28) for k in range(4)] if False else None
    for k in range(3):y0=.8+k*.95;w=lambda y:1.25-(y-.7)*.25/2.9;T.of(STONE).lathe([(w(y0)+.012,y0),(w(y0+.46)+.012,y0+.46)],CRIM,r.P(lx,lz,.3),28)
    T.of(METAL).tube(ring(24,1.25,4.75),.05,GOLD,6,r.P(lx,lz,0),closed=True);[T.cyl(.04,.45,GOLD,r.P(lx+1.25*cos(a),lz+1.25*sin(a),4.32),6) for a in np.linspace(0,2*pi,10,endpoint=False)];T.of(CLOTH).lathe([(1.0,5.6),(.7,6.1),(.2,6.5),(0,6.55)],CRIM,r.P(lx,lz),24);r.E.lathe([(0,4.4),(.62,4.45),(.72,5.0),(.6,5.6),(0,5.62)],A2((1.,.66,.30))*3.4,r.P(lx,lz),20);r.ccyl(lx,lz,1.3,.3,4.3);r.ccyl(lx,lz,.8,4.3,6.4);r.light(lx,lz-.2,6.9,(1.,.66,.32),14);r.light(lx-1.6,lz-1.4,4.9,(1.,.66,.32),10)
    for n,x,z,h,a,s,c in(('towels',-44.2,93.6,.3,.1,1.05,GOLD),('bucket',-47.4,93.4,.3,1,1.1,None),('crate',-59.8,93.8,.3,.2,1.1,None),('crate',-61.4,93.6,.3,-.2,1.2,None),('drum',-55.6,93.8,.3,0,1.,CRIM),('basket',-51.2,93.3,.3,0,1.,None)):r.put(n,x,z,h,a,s,c)
    r.put('candle',-64.0,92.0,.3);r.put('candle',-42.2,94.2,.3,0,1.1);r.put('candle',-57.6,94.3,.3,0,.8)
    # tiles that came loose make stepping stones to the tub
    for x,z,a in((-60.4,64.6,.3),(-59.2,69.0,-.2)):r.box(x,z,2.2,2.2,F,-.12,ROSE*.9,yaw=a,k=TILE,bev=.06)
    r.box(-45.6,57.8,3.4,3.0,F,-.05,JADE,yaw=.15,k=GLOSS,bev=.12)
    # things sunk
    for n,x,z,a,s,c in(('duck',-45,66,.4,1.2,GOLD),('bottle',-62.6,76.6,1.2,1.,MINT),('sockball',-47,90,.2,1.2,CRIM),('spool',-55.4,88.6,1.,1.1,BLUE),('peg',-40.6,78,1.6,1.,None),('ball',-61.8,88.4,.4,1.,CRIM)):r.put(n,x,z,F,a,s,c,rx=.5)
    for x,z,c in((-47,63.6,GOLD),(-61.8,79,GOLD),(-40.4,88.,GOLD)):r.mark('duck',x,z,WL)
    T.of(METAL)
    for k in range(5):T.lathe([(1.5-.25*k,F+.02),(1.42-.25*k,F+.05),(1.35-.25*k,F+.02)],W(.4),r.P(-52,67),28)
    for y,rr,c in((12.9,.30,GOLD*.7),(13.5,.2,W(.4))):T.tube([(-34.7,-51.8,y),(-34.7,-94.6,y)],rr,c,10);T.tube([(-77.2,-51.7,y),(-34.8,-51.7,y)],rr,c,10)
    r.areas.append(dict(p=(-71.6,76,13.2),d=(0,-1,.01),size=(9,22),e=520,col=(.78,.90,1.)));r.areas.append(dict(p=(-55,73,13.4),d=(0,-1,.01),size=(36,36),e=300,col=(.95,.66,.70)))
# =========================================================================================== the roofs, in the snow
def roof():
    r=Region('roof',-8,48,-112,-63.4);T=r.T;q=np.random.default_rng(29);ST=-6.;r.base=0;r.top=19
    r.sun=dict(dir=(-.46,-.66,-.60),e=5.4,col=(.60,.76,1.));r.sky=(.075,.105,.20);r.snow=1
    BRK=srgb('#8b4f43');BRD=srgb('#6e3d38');SLT=srgb('#55607a');LEAD=srgb('#6b7488');WARM=A2((1.,.60,.26))
    r.G.of(SNOW)
    def top(x0,x1,z0,z1,h,step=2.,skip=None):
        for i in range(round((x1-x0)/step)):
            for j in range(round((z1-z0)/step)):
                a,b,c,d=x0+i*step,x0+(i+1)*step,z0+j*step,z0+(j+1)*step
                if skip and skip((a+b)/2,(c+d)/2):continue
                r.G.add([(a,-d,h),(b,-d,h),(b,-c,h),(a,-c,h)],[[0,1,2,3]],[[(a*.2,d*.2),(b*.2,d*.2),(b*.2,c*.2),(a*.2,c*.2)]],SNW*q.uniform(.96,1.03))
    HS=[(20,46,-72,-63,5.),(14,44,-97,-79,6.2),(-7,11,-93,-66,6.),(-7,11,-112,-94,9.)]   # houses: x0 x1 z0 z1 eaves
    top(-8,48,-112,-64,ST,2.,lambda x,z:any(a<x<b and c<z<d for a,b,c,d,_ in HS));r.cbox(20,-88,30,26,ST-1,ST)
    def house(x0,x1,z0,z1,h,lit=.55,far=False):
        """brick below, with windows somebody has left on"""
        for (xa,za,xb,zb,n) in((x0,z1,x1,z1,'s'),(x1,z0,x0,z0,'n'),(x1,z1,x1,z0,'e'),(x0,z0,x0,z1,'w')):
            L=math.hypot(xb-xa,zb-za);yaw=math.atan2(za-zb,xb-xa);M=mv(xa,-za,0)@rot('z',yaw);T.of(STONE).grid(lambda a,b:((L*a,0,ST+(h-ST)*b),(L*a,(h-ST)*b)),max(1,round(L/3)),4,BRK*q.uniform(.8,1.),M,us=.3)
            for i in range(int(L/3.4)):
                for y in(ST+1.6,ST+5.6):
                    if y+2.2>h-.8:continue
                    x=1.7+i*3.4+(L-int(L/3.4)*3.4)/2-.0;on=q.uniform()<lit
                    if on:r.E.add([(x-.62,-.03,y),(x+.62,-.03,y),(x+.62,-.03,y+2.1),(x-.62,-.03,y+2.1)],[[0,1,2,3]],[[(0,0)]*4],WARM*q.uniform(.7,1.5),False,M)
                    else:T.of(GLASS).add([(x-.62,-.03,y),(x+.62,-.03,y),(x+.62,-.03,y+2.1),(x-.62,-.03,y+2.1)],[[0,1,2,3]],[[(0,0)]*4],W(.03),False,M)
                    if far:continue
                    T.of(WOOD);[T.box(c,s,CREAM*.6,M,bev=.02) for c,s in(((x,-.06,y-.08),(1.6,.24,.16)),((x,-.05,y+2.15),(1.5,.14,.14)),((x,-.05,y+1.05),(.08,.10,2.1)),((x,-.05,y+1.05),(1.24,.10,.08)))]
                    T.of(SNOW).box((x,-.10,y+.03),(1.5,.26,.12),SNW,M,bev=.05)
    for a in HS[:2]+HS[3:]:house(*a)
    house(-7,11,-93,-66,6.)
    def lip(P,h,w=.34):   # a soft roll of snow along an edge
        n=len(P);T.of(SNOW);L=[]
        for (a,b) in zip(P,P[1:]):
            m=max(2,int(math.dist(a,b)/.7))
            for i in range(m):t=i/m;L.append((a[0]+(b[0]-a[0])*t,-(a[1]+(b[1]-a[1])*t),h+.05*q.uniform(-1,1)))
        L.append((P[-1][0],-P[-1][1],h));T.tube(L,[w*q.uniform(.75,1.2) for _ in L],SNW,8)
    def gutter(P,h):T.of(METAL).tube([(x,-z,h) for x,z in P],.16,W(.16),8)
    def icicles(x0,z0,x1,z1,h,n):
        T.of(GLASS)
        for i in range(n):t=q.uniform();l=q.uniform(.25,.9);T.lathe([(0,-l),(.035,-l*.5),(.06,0)],A2((.62,.78,.92)),mv(x0+(x1-x0)*t,-(z0+(z1-z0)*t),h),6)
    def flat(x0,x1,z0,z1,h,par=(),ph=.55):
        top(x0,x1,z0,z1,h,1.);r.cbox((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,ST,h)
        for a,b,c,d in par:   # low wall round an edge, with gaps where none is given
            w,dd=abs(c-a)+.5,abs(d-b)+.5;r.box((a+c)/2,(b+d)/2,w,dd,h-.6,h+ph,BRD,k=STONE,bev=.05);r.box((a+c)/2,(b+d)/2,w+.16,dd+.16,h+ph,h+ph+.14,srgb('#a99f98'),k=STONE,solid=False,bev=.05);T.of(SNOW).box(((a+c)/2,-(b+d)/2,h+ph+.20),(w+.06,dd+.06,.20),SNW,bev=.09)
    def stack(x,z,h,w,d,ht,n,smoke=True,yaw=0):
        """chimney stack with pots on"""
        r.box(x,z,w,d,h-1,h+ht,BRK*q.uniform(.85,1.05),k=STONE,bev=.05,yaw=yaw)
        for y in np.arange(h+.3,h+ht-.3,.42):r.box(x,z,w+.012,d+.012,y,y+.05,BRD*.75,k=STONE,solid=False,bev=.005,yaw=yaw)
        r.box(x,z,w+.36,d+.36,h+ht,h+ht+.30,srgb('#a5847a'),k=STONE,bev=.05,yaw=yaw);T.of(SNOW).box((0,0,h+ht+.34),(w+.26,d+.26,.18),SNW,r.P(x,z,0,yaw),bev=.08);c,s=cos(yaw),sin(yaw)
        for i in range(n):o=(i-(n-1)/2)*(w/n);r.put('pot',x+o*c,z-o*s,h+ht+.28,0,.85,CLAY*q.uniform(.8,1.1))
        if smoke:r.mark('smoke',x,z,h+ht+1.9)
    # ---------------- the attic we came out of: its slope goes up behind
    n=16;sl=(18.5-7.8)/15.
    for i in range(n):
        z0,z1=-63.2+i*15/n,-63.2+(i+1)*15/n+.12;y0,y1=7.9+sl*i*15/n,7.9+sl*(i+1)*15/n;x=-8.
        while x<48:e=min(48,x+q.uniform(1.2,2.2));snow=q.random()<.55+.4*i/n;T.of(SNOW if snow else STONE).add([(x+.01,-z1,y1),(e-.01,-z1,y1),(e-.01,-z0,y0+.10),(x+.01,-z0,y0+.10)],[[0,1,2,3]],[[(x*.3,.4),(e*.3,.4),(e*.3,0),(x*.3,0)]],SNW*q.uniform(.93,1.02) if snow else SLT*q.uniform(.7,1.1));x=e
    for x,s_ in((-7.4,-1),(47.4,1)):   # the end walls, seen from the street side
        for i in range(n):
            z0,z1=-63.2+i*15/n,-63.2+(i+1)*15/n;yy=7.8+sl*(i+.5)*15/n;P=[(x,-z0,ST),(x,-z1,ST),(x,-z1,yy),(x,-z0,yy)];T.of(STONE).add(P if s_<0 else P[::-1],[[0,1,2,3]],[[(z0*.3,ST*.3),(z1*.3,ST*.3),(z1*.3,yy*.3),(z0*.3,yy*.3)][::(1 if s_<0 else -1)]],BRK*q.uniform(.85,1.0))
    T.of(SNOW).box((20,48.2,18.7),(56.4,.9,.5),SNW,bev=.2);lip([(-8,-63.5),(48,-63.5)],7.95,.42);icicles(-8,-63.7,48,-63.7,7.85,70)
    for a,b in((-8,28.6),(31.4,48)):r.box((a+b)/2,-63.2,b-a,.5,ST,7.9,BRK,k=STONE,bev=.02)
    r.box(30,-63.2,2.8,.5,ST,4.98,BRK,k=STONE,bev=.02);r.box(30,-63.2,2.8,.5,7.5,7.9,BRK,k=STONE,bev=.02)
    r.cbox(20,-60.5,28,2.6,7.4,40);[r.box(x,-63.4,.3,.7,5,7.6,CREAM*.7,bev=.04) for x in(28.6,31.4)];r.box(30,-63.4,3.2,.8,7.4,7.7,CREAM*.7,bev=.05,solid=False);r.put('lantern',30,-64.0,8.4) if False else None
    r.light(30,-63.9,7.0,(1.,.66,.34),9)
    M=r.P(30,-64.2,7.75);T.of(METAL).tube([(0,.6,0),(0,.1,.1),(0,0,-.2)],.04,W(.1),6,M);r.E.lathe([(0,-.62),(.13,-.55),(.16,-.36),(.08,-.22),(0,-.2)],WARM*3,M,12);T.lathe([(.22,-.24),(.05,-.14),(0,-.12)],W(.1),M,12)
    # ---------------- first roof: where you step out
    flat(20,46,-72,-64,5.,par=[(20,-64,20,-68.6),(46,-64,46,-72),(33.4,-72,46,-72),(20,-72,26.6,-72)]);T.of(METAL)
    stack(23.2,-65.6,5.,2.2,1.6,2.6,2);stack(42.8,-66.4,5.,2.6,1.8,3.0,3)
    for n_,x,z,h,a,s,c in(('crate',37.0,-65.2,5.,.2,1.1,None),('crate',38.6,-65.0,5.,-.1,1.,None),('snowbear',34.4,-66.2,5.,.5,1.,None),('snowbear',35.6,-65.6,5.,.1,.7,None),('bucket',40.4,-70.6,5.,0,.9,None),('towels',21.6,-70.8,5.,.2,.8,CRIM)):r.put(n_,x,z,h,a,s,c)
    r.put('roofpost',26.8,-71.6,5.);r.put('roofpost',33.2,-71.6,5.)
    # a plank over the lane, for bears without yarn
    r.ramp(30,-71.4,5.02,30,-79.8,6.24,1.3,PALE*.8,ticks=False)
    # ---------------- the flats: the chimney-pot camp
    flat(14,44,-97,-79,6.2,par=[(14,-79,27.4,-79),(32.6,-79,44,-79),(44,-79,44,-86.4),(44,-91.4,44,-97),(14,-97,22,-97),(28,-97,44,-97),(14,-79,14,-83),(14,-89.4,14,-97)])
    stack(20.4,-84.4,6.2,3.0,2.0,3.4,3);stack(38.4,-93.4,6.2,3.4,2.0,3.0,4);stack(35.4,-82.4,6.2,2.0,2.0,4.4,2,yaw=.0);stack(17.4,-94.8,6.2,2.2,1.6,2.4,2)
    # a long skylight with a party going on under it
    sx,sz=28.6,-89.6;r.box(sx,sz,6.4,3.2,6.0,6.75,CREAM*.55,bev=.05)
    for s in(-1,1):r.E.add([(sx-3.1,-(sz+s*1.55),6.78),(sx+3.1,-(sz+s*1.55),6.78),(sx+3.1,-sz,7.55),(sx-3.1,-sz,7.55)][::s],[[0,1,2,3]],[[(0,0)]*4],WARM*1.3)
    for k in range(6):
        for s in(-1,1):T.of(WOOD).box((0,0,0),(.12,1.80,.12),CREAM*.6,mv(sx-3.1+k*1.24,-(sz+s*.78),7.18)@rot('x',s*.46),bev=.02)
    T.box((sx,-sz,7.58),(6.6,.24,.16),CREAM*.6,bev=.03);r.cbox(sx,sz,3.2,1.6,6.2,7.0);r.cbox(sx,sz,3.1,.7,7.0,7.5);r.light(sx,sz,8.4,(1.,.64,.32),18);r.light(sx-3.6,sz+2.6,7.0,(1.,.64,.32),7);r.light(sx+3.6,sz-2.6,7.0,(1.,.64,.32),7)
    # water tank on legs, the high post
    tx,tz=41.0,-82.2
    for a in(-1,1):
        for b in(-1,1):r.box(tx+a*1.3,tz+b*1.3,.24,.24,6.2,9.0,DARK,bev=.03)
    r.box(tx,tz,3.4,3.4,8.8,9.05,OAK*.7,bev=.04);T.of(WOOD).lathe([(0,0),(1.4,0),(1.46,.1),(1.46,2.1),(1.4,2.2),(0,2.2)],PALE*.7,r.P(tx,tz,9.05),26);T.of(METAL);[T.lathe([(1.48,y),(1.5,y+.03),(1.5,y+.13),(1.48,y+.16)],W(.2),r.P(tx,tz,9.05),26) for y in(.3,1.1,1.8)];T.of(SNOW).lathe([(1.45,2.18),(1.40,2.36),(.8,2.46),(0,2.48)],SNW,r.P(tx,tz,9.05),24);r.ccyl(tx,tz,1.48,9.05,11.42)
    r.put('crate',38.6,-80.4,6.2,.1,1.25);r.put('crate',40.2,-80.2,6.2,-.1,1.) if False else None
    for n_,x,z,h,a,s,c in(('crate',23.6,-81.0,6.2,.2,1.1,None),('crate',25.0,-80.8,6.2,-.2,1.,None),('crate',24.2,-80.9,7.66,.4,.9,None),('drum',33.8,-95.0,6.2,0,1.,CRIM),('crate',31.8,-95.6,6.2,.3,1.1,None),('basket',42.2,-88.8,6.2,0,1.,None),('towels',22.4,-95.4,6.2,.2,1.,NAVY*2),('snowbear',16.0,-86.8,6.2,-1.2,1.1,None),('gift',36.4,-86.6,6.2,.3,1.,CRIM),('giftflat',37.6,-87.2,6.2,-.2,1.,GREEN),('gift',36.8,-88.0,6.2,1.1,.8,GOLD),('bigspool',24.0,-92.6,6.2,0,.8,BLUE),('crate',15.8,-90.6,6.2,.1,1.1,None)):r.put(n_,x,z,h,a,s,c)
    r.put('brazier',31.0,-85.0,6.2);r.put('brazier',24.4,-87.0,6.2);r.put('brazier',34.0,-92.0,6.2)
    r.mark('camp',29,-87,6.2,id='pots',name='The Chimney Pots',r=11)
    # ---------------- the long roof: two slopes, a ridge, and a run for sledges
    RX,EV,RD=2.,6.,10.;zz0,zz1=-93.,-66.;m=14
    for s in(-1,1):
        for i in range(m):   # courses of slate, each under the next
            a,b=9.*i/m,9.*(i+1)/m+.10;x0,x1=RX+s*(9.-a),RX+s*(9.-b);y0,y1=EV+(RD-EV)*a/9,EV+(RD-EV)*b/9;z=zz0
            while z<zz1:
                e=min(zz1,z+2.25);P=[(x0,-z,y0+.02),(x0,-e,y0+.02),(x1,-e,y1),(x1,-z,y1)];r.G.add(P if s<0 else P[::-1],[[0,1,2,3]],[[(z*.2,a*.2),(e*.2,a*.2),(e*.2,b*.2),(z*.2,b*.2)]],SNW*q.uniform(.94,1.02));z=e
        r.col.append([1,RX+s*4.5,-79.5,13.5,4.5,s*pi/2,ST,RD,EV]);lip([(RX+s*9.05,zz0),(RX+s*9.05,zz1)],EV+.02,.30);gutter([(RX+s*9.3,zz0),(RX+s*9.3,zz1)],EV-.18);icicles(RX+s*9.3,zz0,RX+s*9.3,zz1,EV-.3,26)
    r.box(RX,-79.5,.9,27,RD-.3,RD+.14,srgb('#8d5a4e'),k=STONE,bev=.1);T.of(SNOW).box((RX,79.5,RD+.18),(.72,26.8,.16),SNW,bev=.07)
    for zg,s in((zz1,1),(zz0,-1)):T.of(STONE).add([(-7,-zg,EV-.02),(11,-zg,EV-.02),(RX,-zg,RD)][::s],[[0,1,2]],[[(0,0),(5,0),(2.5,1.2)][::s]],BRK*.9)
    # dormers with lit windows: something to hide behind and to crash into
    def dormer(z,s,w=2.6):
        x=RX+s*5.2;y=EV+(RD-EV)*(1-5.2/9)-.4;M=r.P(x,z,0,-s*pi/2+pi if False else (pi/2 if s>0 else -pi/2))
        r.box(x-s*.9,z,3.4,w,y-.6,y+2.2,SLT*.8,k=STONE,bev=.04);r.E.add([(-.75,-.83,y+.55),(.75,-.83,y+.55),(.75,-.83,y+1.95),(-.75,-.83,y+1.95)],[[0,1,2,3]],[[(0,0)]*4],WARM*1.3,False,M)
        T.of(WOOD);[T.box(c,sz_,CREAM*.7,M,bev=.02) for c,sz_ in(((0,-.86,y+.48),(1.9,.2,.16)),((0,-.86,y+2.0),(1.8,.16,.14)),((0,-.86,y+1.25),(.09,.1,1.4)),((-.82,-.86,y+1.25),(.14,.14,1.5)),((.82,-.86,y+1.25),(.14,.14,1.5)))]
        for t in(-1,1):T.of(SNOW).box((0,0,0),(w*.62,4.0,.22),SNW,M@mv(t*w*.27,.75,y+2.62)@rot('y',t*.62),bev=.09)
        r.cbox(x-s*.9,z,1.7,w/2,y+2.2,y+2.9);r.light(x+s*1.6,z,y+1.3,(1.,.62,.3),6)
    for z,s in((-72.6,1),(-84.6,1),(-76.6,-1),(-88.6,-1)):dormer(z,s)
    stack(RX,-69.4,9.4,2.2,1.6,2.9,2);stack(RX+.0,-80.8,9.4,1.8,1.6,2.4,1,False)
    # chimney standing on its own between two roofs: a stepping stone
    r.box(15.6,-69.6,2.8,2.8,ST,5.7,BRK,k=STONE,bev=.05);r.box(15.6,-69.6,3.2,3.2,5.7,6.0,srgb('#a5847a'),k=STONE,bev=.05);T.of(SNOW).box((15.6,69.6,6.06),(3.0,3.0,.16),SNW,bev=.07)
    r.box(12.4,-86.2,3.8,1.2,5.95,6.12,PALE*.8,bev=.03)   # a board from the long roof to the flats
    # ---------------- the round lead: where the lamplighter walks
    flat(-7,11,-112,-94,9.,par=[(-7,-112,11,-112),(-7,-94,-7,-112),(11,-94,11,-112),(-7,-94,-1.6,-94),(5.6,-94,11,-94)]);r.box(2,-93.6,6.8,1.3,8.5,9.02,srgb('#a99f98'),k=STONE,bev=.05)
    cx,cz=2.,-103.
    T.of(METAL).lathe([(7.4,0),(7.5,.03),(7.3,.06),(7.2,.02)],LEAD,r.P(cx,cz,9.0),60)
    for k in range(8):a=k*pi/4+pi/8;x,z=cx+8.0*cos(a),cz+8.0*sin(a);r.put('roofpost',x,z,9.)
    r.mark('boss',cx,cz,9.,id='lamp',name='The Lamplighter',r=8.4)
    # the clock he winds: a brick tower at the back of the roof with a lit face, and a fire in every corner
    r.box(cx,-114.8,6.4,4.2,ST,19.2,BRK*.95,k=STONE,bev=.06);r.cbox(cx,-114.8,3.2,2.1,ST,30)
    for y in np.arange(9.6,18.6,.62):r.box(cx,-114.8,6.43,4.23,y,y+.06,BRD*.75,k=STONE,solid=False,bev=.005)
    r.box(cx,-114.8,7.1,4.9,19.2,19.8,srgb('#a5847a'),k=STONE,solid=False,bev=.08);T.of(SNOW).box((cx,114.8,19.92),(6.9,4.7,.28),SNW,bev=.12);T.of(METAL).lathe([(4.6,20.0),(3.4,21.2),(1.2,22.4),(.3,24.8),(0,26.0)],W(.14),r.P(cx,-114.8,0,pi/4),4,smooth=False);r.put('pot',cx-2.7,-114.8,19.8,0,.8,CLAY);r.put('pot',cx+2.7,-114.8,19.8,0,.8,CLAY)
    KM=mv(cx,112.66,14.9)@rot('x',pi/2);T.of(METAL).lathe([(2.36,-.02),(2.42,.16),(2.20,.20),(2.12,.05)],GOLD*.8,KM,48);r.E.lathe([(0,.05),(2.14,.05)][::-1],WARM*.95,KM,40);T.of(METAL)
    for i in range(12):a=i*pi/6;T.box((0,1.82,.09),(.10 if i%3 else .17,.34 if i%3 else .50,.05),W(.03),KM@rot('z',a),bev=.01)
    T.box((0,.72,.12),(.17,1.7,.05),W(.03),KM@rot('z',-.42),bev=.02);T.box((0,.52,.12),(.21,1.2,.05),W(.03),KM@rot('z',1.25),bev=.02);T.lathe([(.20,.05),(.18,.2),(0,.22)],GOLD,KM,16);r.light(cx,-111.6,14.2,(1.,.64,.32),26)
    for sx,sz_ in((-1,-1),(1,-1),(-1,1),(1,1)):r.put('brazier',cx+sx*7.7,cz+sz_*7.6,9.)
    # ---------------- strings of lights across everything
    bulbs(r,[(26.8,-71.6,7.6),(20.4,-84.4,10.4)],2.2);bulbs(r,[(33.2,-71.6,7.6),(35.4,-82.4,11.2)],2.2);bulbs(r,[(20.4,-84.4,10.2),(28.6,-89.6,9.4),(35.4,-82.4,11.0)],2.6);bulbs(r,[(35.4,-82.4,10.8),(38.4,-93.4,9.8)],2.6);bulbs(r,[(17.4,-94.8,9.2),(11,-100,10.4)],2.2);bulbs(r,[(2,-69.4,12.6),(15.6,-69.6,7.4)],2.2,sag=.9)
    r.box(28.6,-89.6,.12,.12,7.5,9.5,DARK,solid=False,bev=.02)
    # weather vane on the tall stack
    M=r.P(35.4,-82.4,12.6,.6);T.of(METAL).cyl(.05,2.6,W(.12),M,8);T.box((0,0,1.7),(1.6,.05,.05),W(.12),M,bev=.01);T.box((0,0,1.7),(.05,1.6,.05),W(.12),M,bev=.01);T.prism([(-1.0,0),(.7,0),(.7,-.25),(1.2,.12),(.7,.45),(.7,.22),(-.6,.22),(-1.1,.5)],.05,GOLD,M@mv(0,.02,2.4)@rot('x',pi/2),bev=.01)
    # ---------------- the town beyond, and the lane below
    for (x,z,w,d,h) in((60,-80,14,16,8),(64,-104,16,18,12),(30,-128,20,16,7),(4,-130,18,16,11),(-24,-122,18,18,9),(-28,-92,18,20,5),(-26,-70,14,14,10),(58,-128,18,14,10),(80,-92,14,30,14),(-48,-104,18,30,13),(16,-150,60,14,14)):
        house(x-w/2,x+w/2,z-d/2,z+d/2,h,.42,True);f=w>d;hw=(d if f else w)/2+.5;L=(w if f else d)+1.
        for s in(-1,1):
            P=[(-L/2,s*hw,h-.1),(L/2,s*hw,h-.1),(L/2,0,h+hw*.62),(-L/2,0,h+hw*.62)];T.of(SNOW).add(P[::-1] if s>0 else P,[[0,1,2,3]],[[(0,0),(4,0),(4,2),(0,2)]],SNW*.92,False,mv(x,-z,0)@rot('z',0 if f else pi/2))
        for s in(-1,1):T.of(STONE).add([(s*L/2-s*.5,-hw+.5,h-.1),(s*L/2-s*.5,hw-.5,h-.1),(s*L/2-s*.5,0,h+hw*.6)][::s],[[0,1,2]],[[(0,0),(3,0),(1.5,1)]],BRK*.8,False,mv(x,-z,0)@rot('z',0 if f else pi/2))
        r.box(x+w*.2,z,1.6,1.4,h+hw*.2,h+hw*.62+1.6,BRD,k=STONE,solid=False,bev=.04);r.put('pot',x+w*.2,z,h+hw*.62+1.6,0,.9,CLAY,solid=False)
    # a church, because there is always one
    X,Z=72,-140;r.box(X,Z,9,9,ST,20,srgb('#7d7690'),k=STONE,solid=False,bev=.1);T.of(SNOW).lathe([(6.6,20),(.2,38),(0,38.4)],SNW*.8,r.P(X,Z,0,pi/4),4,smooth=False);r.E.lathe([(0,0),(2.2,0)],WARM*1.1,mv(X-4.6,-Z,15.)@rot('y',-pi/2),24);T.of(METAL).box((X-4.7,-Z,15.6),(.1,.2,1.5),W(.02),bev=.01);T.box((X-4.7,-Z+.5,15.),(.1,1.1,.2),W(.02),bev=.01)
    for x,z in((30,-75.4),(12.6,-75.6),(12.4,-90),(46.6,-88),(13,-105),(26,-103),(40,-104)):M=r.P(x,z,ST);T.of(METAL).cyl(.09,5.0,W(.10),M,8);r.E.lathe([(0,5.0),(.26,5.1),(.32,5.5),(.14,5.9),(0,5.95)],WARM*2.4,M,12);r.light(x,z,ST+4.6,(1.,.62,.30),16)
for f in(bath,roof):f()
