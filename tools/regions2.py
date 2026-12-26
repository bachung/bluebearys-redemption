"""The outer loop: the kitchen at night, the model railway and the attic.  Same coordinates and helpers as regions.py."""
import math,numpy as np
from regions import *
from regions import S as Sf,A2
def rug(r,x,z,w,d,h,cols,yaw=0):
    """a woven mat: stripes across its width, a fringe at both ends"""
    n=max(6,round(w/.5));M=r.P(x,z,h,yaw)
    for i in range(n):a=-w/2+w*i/n;r.T.of(CLOTH).add([(a,-d/2,.03),(a+w/n,-d/2,.03),(a+w/n,d/2,.03),(a,d/2,.03)],[[0,1,2,3]],[[(0,0),(1,0),(1,1),(0,1)]],cols[i%len(cols)],False,M)
    for s in(-1,1):
        for j in range(round(d/.22)):r.T.of(CLOTH).box((s*(w/2+.12),-d/2+.11+j*.22,.02),(.26,.05,.02),CREAM*.7,M,bev=.004)
def cup(r,x,z,h,col,s=1.,yaw=0,rim=None,solid=True):
    T=r.T.of(GLOSS);M=r.P(x,z,h,yaw)@sc(s);T.lathe([(0,0),(.62,0),(.70,.05),(.80,.35),(.82,1.42),(.79,1.47),(.74,1.42),(.72,.4),(.55,.16),(0,.14)],col,M,24);T.tube([(.78+.42*sin(a),0,.78+.42*cos(a)) for a in np.linspace(.1,pi-.1,10)],.085,col,8,M)
    if rim is not None:T.lathe([(.825,1.05),(.835,1.10),(.835,1.22),(.825,1.27)],rim,M,24)
    if solid:r.ccyl(x,z,.82*s,h,h+1.45*s)
def jar(r,x,z,h,rad,ht,col,lid,band=None):
    T=r.T.of(GLOSS);M=r.P(x,z,h);T.lathe([(0,0),(rad*.92,0),(rad,.06),(rad,ht-.12),(rad*.93,ht)],col,M,28);T.of(WOOD).lathe([(rad*.96,ht),(rad*1.02,ht+.04),(rad*1.02,ht+.26),(rad*.9,ht+.32),(0,ht+.32)],lid,M,28);T.lathe([(.16,ht+.32),(.24,ht+.44),(.16,ht+.58),(0,ht+.60)],lid,M,14)
    if band is not None:T.of(GLOSS).lathe([(rad+.004,ht*.36),(rad+.02,ht*.38),(rad+.02,ht*.66),(rad+.004,ht*.68)],band,M,28)
    r.ccyl(x,z,rad,h,h+ht+.3)
def bowl(r,x,z,h,rad,ht,col,k=GLOSS,band=None,solid=True):
    T=r.T.of(k);M=r.P(x,z,h);T.lathe([(0,0),(rad*.45,0),(rad*.50,.08),(rad*.82,ht*.45),(rad,ht*.94),(rad*1.03,ht),(rad*.97,ht),(rad*.78,ht*.5),(rad*.4,.2),(0,.18)],col,M,32)
    if band is not None:T.lathe([(rad*.905,ht*.66),(rad*.935,ht*.66),(rad*.965,ht*.78),(rad*.945,ht*.78)],band,M,32)
    if solid:r.ccyl(x,z,rad*.92,h,h+ht)
def plates(r,x,z,h,n,rad,col,band):
    T=r.T.of(GLOSS)
    for i in range(n):T.lathe([(0,0),(rad*.6,0),(rad*.95,.13),(rad,.16),(rad*.95,.17),(rad*.6,.06),(0,.05)],col if i%2==0 else band,r.P(x+.03*sin(i*2.1),z+.03*cos(i*1.7),h+i*.10,i),30)
    r.ccyl(x,z,rad*.96,h,h+n*.10+.07)
def tallchair(r,x,z,yaw,col,seat=3.0,cush=None):
    """a kitchen chair for somebody eight bears high. it faces its own -z in blender terms: the back is behind"""
    T=r.T;M=r.P(x,z,0,yaw);c,s=cos(yaw),sin(yaw);w=lambda X,Y:(x+X*c-Y*s,z-(X*s+Y*c))
    T.of(WOOD);T.box((0,0,seat-.16),(3.6,3.5,.32),col,M,bev=.08)
    for X in(-1.5,1.5):
        T.box((X,-1.45,(seat-.3)/2),(.36,.36,seat-.3),col*.9,M,bev=.05);T.box((X,1.5,3.9),(.36,.36,7.8),col*.9,M,bev=.05);a,b=w(X,-1.45);r.cbox(a,b,.18,.18,0,seat-.3,yaw);a,b=w(X,1.5);r.cbox(a,b,.18,.18,0,7.8,yaw)
        T.box((X,0,1.2),(.2,2.8,.2),col*.8,M,bev=.03)
    for h in(4.7,6.0,7.3):T.box((0,1.52,h),(2.7,.18,.62),col,M,bev=.06)
    a,b=w(0,0);r.cbox(a,b,1.8,1.75,seat-.32,seat,yaw);a,b=w(0,1.52);r.cbox(a,b,1.6,.1,4.3,7.7,yaw)
    if cush is not None:T.of(CLOTH).box((0,-.1,seat+.22),(3.1,3.0,.46),cush,M,bev=.18);a,b=w(0,-.1);r.cbox(a,b,1.5,1.45,seat,seat+.44,yaw)
def night(r,x0,x1,z,y0,y1,moon=None,side=1):
    """painted night behind a window, seen from inside"""
    for j in range(12):
        t=j/12;c=A2((.12,.30,.55))*(1-t)+A2((.025,.05,.18))*t;y=y0+(y1-y0)*t;d=(y1-y0)/12;P=[(x0,-z,y),(x1,-z,y),(x1,-z,y+d),(x0,-z,y+d)];r.E.add(P if side>0 else P[::-1],[[0,1,2,3]],[[(0,0)]*4],c*.8)
    if moon:r.E.lathe([(0,0),(moon[2],0)],A2((1.7,1.85,2.0)),mv(moon[0],-z-(.15 if side>0 else -.15),moon[1])@rot('x',pi/2 if side>0 else -pi/2),28)
# =========================================================================================== the kitchen
def kitchen():
    r=Region('kitchen',-82,-47,-46,3);T=r.T;q=np.random.default_rng(51);H=16.5;CT=7.
    r.sun=dict(dir=(-.20,-.60,.775),e=9.,col=(.55,.74,1.));r.sky=(.05,.07,.11)
    SAGE=srgb('#6f8f7d');BUT=srgb('#e8d6a4');SLAB=srgb('#8a6a4a');ENA=srgb('#e9e4d6');BLK=srgb('#24252b');COP=srgb('#c0713c')
    tiles(r.G,-82,-47,-46,3,3.5,srgb('#c9bfae'),srgb('#5d7f7d'));r.cbox(-64.5,-21.5,17.7,24.7,-1.4,0);r.cbox(-55,-46.4,4.2,.4,9.2,14.8)
    ww=dict(lower=SAGE,upper=BUT*.9,wains=4.6)
    wall(r,-47,-46,-82,-46,0,H,[(4,12,9.4,14.6)],**ww);wall(r,-82,-46,-82,3,0,H,**ww);wall(r,-82,3,-47,3,0,H,[(15.4,19.4,0,4.2)],**ww);wall(r,-47,3,-47,-46,0,H,[(26.6,30.2,0,3.4)],**ww)
    T.of(STONE).grid(lambda a,b:((-82+35*a,46-49*b,H),(35*a,49*b)),10,14,srgb('#8f8a78'),us=.25)
    for z in range(-42,3,8):r.box(-64.5,z,35,.8,H-.9,H,DARK*.75,solid=False)
    # tiles above the worktop
    for i in range(23):
        for j in range(2):
            x=-81.2+i*1.5;y=7.05+j*1.5
            if x+1.5>-47:continue
            T.of(TILE).add([(x,45.96,y),(x+1.44,45.96,y),(x+1.44,45.96,y+1.44),(x,45.96,y+1.44)],[[0,1,2,3]],[[(.02,.02),(.48,.02),(.48,.48),(.02,.48)]],(MINT if (i+j)%3 else CREAM)*q.uniform(.75,.95))
    # the window, and the moon in it
    for x in np.linspace(-59,-51,4):r.box(x,-46.1,.24,.36,9.4,14.6,CREAM*.75,solid=False,bev=.03)
    for y in(9.4,12.,14.6):r.box(-55,-46.1,8.4,.36,y-.13,y+.13,CREAM*.75,solid=False,bev=.03)
    r.box(-55,-45.5,9.4,1.2,8.9,9.3,CREAM*.85,bev=.06);night(r,-66,-45.4,-52,6,19,(-54.0,13.6,.95));r.areas.append(dict(p=(-55,-45.4,12),d=(0,-.35,1),size=(8,5),e=760,col=(.42,.66,1.)))
    # ---------------- the worktop
    CX0,CX1,CZ0,CZ1=-82,-47,-46,-35;r.box((CX0+CX1)/2,(CZ0+CZ1)/2,CX1-CX0,CZ1-CZ0,CT-.42,CT,SLAB,solid=False,bev=.08,us=.28);r.box(-64.5,-40.9,35,10.2,.6,CT-.42,SAGE*.8,solid=False,bev=.02);r.box(-64.5,-41.3,35,9.4,0,.6,DARK*.5,solid=False,bev=.02);r.cbox(-64.5,-40.5,17.5,5.5,0,CT)
    r.box(-78.2,-27.5,7.6,15,CT-.42,CT,SLAB,solid=False,bev=.08,us=.28);r.box(-78.4,-27.4,7.0,14.6,.6,CT-.42,SAGE*.8,solid=False,bev=.02);r.box(-78.6,-27.4,6.4,14.4,0,.6,DARK*.5,solid=False,bev=.02);r.cbox(-78.2,-27.5,3.8,7.5,0,CT)
    def door(x0,x1,h0,h1,z,col=SAGE,face='z',knob=1):
        w=x1-x0;m=(x0+x1)/2
        if face=='z':B=lambda X,Y,W_,H_,D,c,k=WOOD:T.of(k).box((0,0,0),(W_,D,H_),c,mv(X,-z-D/2+.02,Y),bev=.05)
        else:B=lambda X,Y,W_,H_,D,c,k=WOOD:T.of(k).box((0,0,0),(D,W_,H_),c,mv(z+D/2-.02,-X,Y),bev=.05)
        B(m,(h0+h1)/2,w-.16,h1-h0-.16,.14,col*.95);B(m,(h0+h1)/2,w-1.1,h1-h0-1.1,.22,col*1.12)
        kx=m+(w/2-.42)*knob;T.of(METAL).lathe([(0,0),(.10,0),(.08,.10),(.19,.20),(.16,.32),(0,.36)],GOLD*.8,(mv(kx,-z-.14,(h0+h1)/2+.3)@rot('x',pi/2)) if face=='z' else (mv(z+.14,-kx,(h0+h1)/2+.3)@rot('y',pi/2)),14)
    for a in(-81.6,-78.4,-75.2):pass
    for i,a in enumerate((-74.2,)):door(a,a+3.6,.8,6.4,-35.8,knob=1)
    door(-50.6,-47.2,.8,6.4,-35.8,knob=-1)
    for i,a in enumerate((-34.4,-29.6,-24.8)):door(a,a+4.6,.8,6.4,-74.9,face='x',knob=(1 if i%2 else -1))
    # the oven, still warm
    r.box(-65.4,-35.75,9.6,.3,.7,6.5,BLK*1.6,k=GLOSS,solid=False,bev=.06);r.box(-65.4,-35.5,8.0,.2,1.5,4.9,BLK,k=GLOSS,solid=False,bev=.06)
    r.E.add([(-68.6,35.36,2.0),(-62.2,35.36,2.0),(-62.2,35.36,4.4),(-68.6,35.36,4.4)],[[0,1,2,3]],[[(0,0)]*4],A2((1.5,.42,.10))*.55);[T.of(METAL).box((-65.4,35.32,y),(6.4,.04,.05),W(.10),bev=.005) for y in(2.6,3.2,3.8)]
    T.of(METAL).tube([(-69.2,35.1,5.3),(-61.6,35.1,5.3)],.12,W(.6),10);[T.box((x,35.35,5.3),(.18,.5,.18),W(.5),bev=.03) for x in(-68.8,-62.0)]
    for i in range(5):T.of(GLOSS).cyl(.30,.28,ENA*.85,mv(-68.6+i*1.6,35.55,5.95)@rot('x',pi/2),20,bev=.05);T.of(METAL).box((-68.6+i*1.6,35.22,5.95+.0),(.06,.06,.44),CRIM,bev=.01)
    r.light(-65.4,-33.9,2.9,(1.,.42,.12),15)
    # drawers left open, one further than the next
    for i,(h,o) in enumerate(((1.5,4.6),(3.0,3.45),(4.5,2.3),(5.95,1.15))):
        x0,x1=-57.6,-52.6;y0=h-1.36
        T.of(WOOD);r.box((x0+x1)/2,-35+o/2-.2,x1-x0-.3,o+.4,h-1.2,h-1.05,OAK*.7,solid=False,bev=.02)
        for x in(x0+.14,x1-.14):r.box(x,-35+o/2-.2,.22,o+.4,h-1.2,h-.02,OAK*.8,solid=False,bev=.03)
        r.box((x0+x1)/2,-35+o+.08,x1-x0,.26,h-1.32,h+.04,SAGE*1.05,solid=False,bev=.05);[T.of(METAL).lathe([(0,0),(.10,0),(.08,.10),(.19,.20),(.16,.32),(0,.36)],GOLD*.8,mv(x,35-o-.21,h-.62)@rot('x',pi/2),14) for x in(-56.4,-53.8)]
        # what is in them: folded cloths, right up to the rim, so there is something to stand on
        c=(CRIM,CREAM,SKY,GOLD)[i];n=4
        for k in range(n):r.box(x0+.38+(k+.5)*(x1-x0-.76)/n,-35+o/2,(x1-x0-.86)/n,o-.1,h-1.05,h-.06+.03*(k%2),(c if k%2==0 else CREAM)*q.uniform(.7,.9),k=CLOTH,solid=False,bev=.10)
        r.cbox((x0+x1)/2,-35+o/2+.1,(x1-x0)/2,o/2+.12,h-1.4,h)
    # ---------------- what stands on it.  the hob
    r.box(-65.4,-40.6,10.4,8.2,CT,CT+.16,BLK*1.3,k=GLOSS,bev=.06)
    for x,z,R_ in((-68.2,-42.6,1.5),(-62.6,-42.6,1.75),(-68.2,-38.8,1.75),(-62.6,-38.8,1.4)):
        T.of(METAL).lathe([(R_*.55,.0),(R_*.60,.10),(R_*.45,.16),(0,.18)],W(.18),r.P(x,z,CT+.16),26);T.lathe([(R_,0),(R_+.08,.03),(R_,.06)],W(.3),r.P(x,z,CT+.16),30)
        for k in range(4):T.box((R_*.72,0,.27),(R_*.75,.13,.12),W(.12),r.P(x,z,CT+.16,k*pi/2+.78),bev=.02)
    r.light(-62.6,-42.6,CT+.9,(.25,.5,1.),7)
    # a stock pot on the big back ring, a frying pan on the front one
    T.of(METAL);M=r.P(-68.2,-42.6,CT+.5);T.lathe([(0,0),(1.6,0),(1.7,.08),(1.7,2.3),(1.78,2.36),(1.7,2.42),(1.6,2.3)],COP*.8,M,34);T.lathe([(1.72,2.42),(1.2,2.62),(0,2.74)],COP*.9,M,34);T.lathe([(0,2.7),(.12,2.74),(.10,2.9),(.24,3.0),(0,3.12)],GOLD*.6,M,16);[T.tube([(s*1.7,-.3,1.8),(s*2.05,-.25,1.85),(s*2.05,.25,1.85),(s*1.7,.3,1.8)],.08,GOLD*.6,8,M) for s in(-1,1)];r.ccyl(-68.2,-42.6,1.75,CT,CT+3.1)
    M=r.P(-68.0,-38.6,CT+.46,.5);T.of(METAL).lathe([(0,0),(1.5,0),(1.95,.48),(2.02,.5),(1.95,.54),(1.48,.1),(0,.08)],BLK*1.6,M,34);T.of(WOOD).box((0,-3.1,.62),(.42,2.6,.2),DARK,M,bev=.08);r.ccyl(-68.0,-38.6,1.95,CT,CT+.95)
    # jars, mugs, bowls, bread
    for x,rr,h,c,b in((-80.2,1.25,3.0,ENA*.9,CRIM),(-77.4,1.1,2.4,ENA*.9,CRIM),(-75.0,.95,1.9,ENA*.9,CRIM)):jar(r,x,-44.5,CT,rr,h,c,OAK,b*.9)
    for x,z,c,s,a in((-79.6,-39.8,BLUE,1.,.6),(-77.6,-41.2,GOLD,1.,2.4),(-59.0,-37.0,CRIM,1.05,-.7),(-49.0,-37.6,TEAL,1.,1.2)):cup(r,x,z,CT,c*.9,s,a,CREAM)
    bowl(r,-78.2,-36.6,CT,1.9,1.6,ENA,band=BLUE);plates(r,-73.0,-37.6,CT,7,1.5,ENA,SKY)
    T.of(WOOD).cyl(.40,3.6,OAK,mv(-76.6,35.6-1.6,CT+.40)@rot('z',.5)@rot('y',pi/2),18,bev=.06);T.of(WOOD);[T.lathe([(.16,0),(.2,.2),(.14,.7),(.2,.9),(0,1.0)],CRIM,mv(-76.6,34.0,CT+.40)@rot('z',.5)@rot('y',a)@mv(0,0,-3.6*0),12) for a in(-pi/2,)]
    # toaster
    M=r.P(-55.6,-43.4,CT,.12);T.of(METAL).box((0,0,1.5),(3.9,2.0,2.5),W(.62),M,bev=.42);T.of(GLOSS);[T.box((s*1.98,0,1.5),(.22,1.9,2.3),CRIM*.8,M,bev=.1) for s in(-1,1)];T.box((0,0,.16),(3.6,1.8,.32),BLK,M,bev=.05);[T.box((0,y,2.76),(2.9,.32,.04),BLK*.6,M,bev=.01) for y in(-.42,.42)];T.of(WOOD).box((0,.42,3.0),(2.3,.24,1.3),srgb('#c98b4a'),M,bev=.10);T.of(GLOSS).box((2.2,-.3,1.7),(.36,.5,.16),BLK,M,bev=.04);r.cbox(-55.6,-43.4,2.05,1.0,CT,CT+2.78,.12)
    # bread bin with a rolled front, and cookbooks up to it
    M=r.P(-50.6,-43.2,CT);T.of(WOOD).box((0,.0,1.75),(5.4,3.8,3.4),OAK*.9,M,bev=.22);[T.box((0,-1.92,.6+k*.42),(4.8,.12,.34),PALE*.85,M,bev=.05) for k in range(6)];T.of(METAL).box((0,-2.05,.55),(1.2,.14,.2),GOLD*.7,M,bev=.05);r.cbox(-50.6,-43.2,2.7,1.9,CT,CT+3.45)
    r.put('book',-54.2,-39.8,CT,.25,1.,CRIM*.8);r.put('book',-54.0,-39.9,CT+.42,-.1,.95,TEAL);r.put('thinbook',-54.1,-39.7,CT+.82,.4,.95,GOLD*.8);r.put('crate',-51.6,-40.0,CT,.1,1.25);r.put('crate',-73.6,-40.4,CT,.4,1.1)
    r.put('towels',-59.2,-44.2,CT,.1,1.,SKY);r.put('towels',-80.0,-31.0,CT,1.3,1.1,CREAM);r.put('bookup',-71.6,-44.4,CT,.1,1.1,GREEN*.7);r.put('bookup',-72.2,-44.5,CT,.04,1.15,CRIM*.8);r.put('bookup',-72.7,-44.4,CT,-.08,1.05,NAVY*1.6)
    # washing-up in the bowl by the tap
    M=r.P(-78.2,-26.0,CT);T.of(GLOSS).lathe([(0,0),(2.4,0),(2.5,.1),(2.9,1.8),(3.02,1.86),(2.9,1.92),(2.7,1.8),(2.4,.2),(0,.16)],CRIM*.75,M,40);T.lathe([(2.78,1.36),(0,1.40)],A2((.42,.62,.66)),M,40);r.ccyl(-78.2,-26.0,2.85,CT,CT+1.88)
    for a in range(26):
        b=a*2.4;rr=sqrt_(a/26)*2.5;T.of(GLOSS).lathe([(0,.0),(.30,.05),(.34,.22),(.22,.40),(0,.46)],W(.85)*A2((.94,.99,1.)),r.P(-78.2+rr*cos(b),-26.0+rr*sin(b),CT+1.34,b)@sc(.6+.5*((a*7)%5)/5),14)
    T.of(METAL).tube(curve([(-81.4,26,CT),(-81.4,26,CT+3.4),(-80.6,26,CT+4.6),(-79.4,26,CT+4.4),(-79.1,26,CT+3.7)],22),.20,W(.6),12);T.lathe([(.5,0),(.4,.3),(.24,.5)],W(.5),r.P(-81.4,-26,CT),18)
    for i in range(6):z=-32.6+i*.0;T.of(METAL)
    for i in range(7):T.of(WOOD).tube([(-80.6+i*.8,22.6,CT+.05),(-80.6+i*.8,22.6,CT+1.7)],.05,PALE,6)
    for i,c in enumerate((ENA,SKY,ENA)):T.of(GLOSS).lathe([(0,0),(1.0,0),(1.55,.2),(1.62,.24),(1.0,.08),(0,.07)],c,mv(-79.8+i*1.6,22.6,CT+1.7)@rot('z',0)@rot('y',1.35),30)
    r.box(-78.2,-22.6,6.0,1.9,CT,CT+.10,PALE*.8,bev=.02);r.cbox(-78.2,-22.6,2.8,.5,CT,CT+2.6)
    r.put('bottle',-76.0,-31.6,CT,.5,1.2,GREEN);r.put('soap',-76.2,-29.6,CT,.4,1.,MINT)
    # a shelf over it all, with a rail of pans in front
    r.box(-72.4,-44.7,16,2.6,12.0,12.4,OAK*.85,bev=.06);[r.box(x,-45.2,.4,1.6,11.0,12.0,DARK,solid=False,bev=.05) for x in(-79.4,-72.4,-65.4)]
    for x,rr,h,c in((-79.0,.8,1.6,GREEN*.6),(-77.0,.7,1.3,CRIM*.7),(-75.2,.85,1.8,GOLD*.6),(-67.2,.8,1.5,BLUE*.7)):jar(r,x,-45.0,12.4,rr,h,c,PALE)
    plates(r,-70.4,-44.8,12.4,5,1.1,ENA,MINT)
    T.of(METAL).tube([(-74,39.6,12.6),(-57,39.6,12.6)],.10,W(.45),10)
    for x in(-73.4,-65.5,-57.6):T.tube([(x,39.6,12.6),(x,39.6,H-.9)],.05,W(.35),6)
    for x,s,k in((-72.0,1.1,0),(-69.2,.85,1),(-60.4,1.0,0),(-58.4,.75,1)):
        T.tube(curve([(x,39.6,12.7),(x+.05,39.6,12.3),(x,39.6,12.05)],6),.035,W(.4),6);M=mv(x,39.6,12.1)@rot('x',pi/2 if k==0 else pi/2)@rot('z',0);T.box((x,39.6,11.4),(.18,.08,1.5),W(.2),bev=.03);T.lathe([(0,0),(s*.95,0),(s*1.15,.5),(s*1.2,.52),(s*.92,.08),(0,.07)],(COP if k==0 else W(.35))*.9,mv(x,39.45,10.7-s*1.1)@rot('x',pi/2),28)
    # ---------------- the fridge, left ajar
    FR=ENA*.92;r.box(-78.8,-15.4,6.4,.5,0,13,FR,k=GLOSS,bev=.12);r.box(-78.8,-6.6,6.4,.5,0,13,FR,k=GLOSS,bev=.12);r.box(-78.8,-11,6.4,9.3,12.5,13,FR,k=GLOSS,bev=.12);r.box(-78.8,-11,6.4,8.6,0,.9,FR,k=GLOSS,bev=.05);r.box(-81.7,-11,.4,8.6,.9,12.5,W(.75),k=GLOSS,bev=.03)
    for h in(4.45,8.3):
        r.cbox(-79.6,-11,2.1,4.2,h-.16,h)
        for i in range(9):T.of(METAL).tube([(-81.5,15.0-i*1.0,h-.06),(-77.5,15.0-i*1.0,h-.06)],.05,W(.6),6)
        T.tube([(-77.5,15.2,h-.06),(-77.5,6.8,h-.06)],.07,W(.6),6)
    a=.42;dx,dz=cos(a),-sin(a);X0,Z0=-75.6,-15.5;r.box(X0+4.3*dx,Z0+4.3*dz,8.6,.7,.15,12.9,FR,yaw=a,k=GLOSS,bev=.16)
    MD=mv(X0,-Z0,0)@rot('z',a)
    for h in(2.2,5.6,8.8):T.of(GLOSS).box((4.3,-.75,h),(7.4,.9,.12),W(.7),MD,bev=.03);T.box((4.3,-1.16,h+.4),(7.4,.08,.7),SKY*.8,MD,bev=.02)
    for k,(X,h,c) in enumerate(((1.6,2.3,ENA),(3.2,2.3,ENA),(5.4,2.3,ORNG),(2.2,5.7,CRIM),(6.0,5.7,GREEN),(4.4,8.9,GOLD))):T.of(GLOSS).lathe([(0,0),(.36,0),(.40,.05),(.40,1.4),(.18,1.95),(.18,2.2),(0,2.22)],c*.85,MD@mv(X,-.72,h),16)
    r.E.add([(-81.4,14.4,12.4),(-81.4,7.6,12.4),(-79.6,7.6,12.4),(-79.6,14.4,12.4)],[[0,1,2,3]],[[(0,0)]*4],A2((1.6,1.85,2.0)));r.light(-77.6,-11,10.4,(.74,.92,1.),7);r.light(-76.9,-11,3.4,(.74,.92,1.),3.4)
    # cheese, butter, milk, eggs: also a staircase
    r.box(-78.0,-8.6,2.2,2.6,.9,2.7,srgb('#efe3b4'),yaw=.1,k=GLOSS,bev=.14);T.of(GLOSS).prism([(0,0),(2.6,0),(2.6,1.7)],1.5,GOLD*.95,mv(-80.9,11.0,4.45)@rot('z',.3),bev=.04);r.cbox(-79.9,-12.0,1.3,.8,4.45,5.9,.3)
    for z in(-13.2,-12.0):T.of(GLOSS).box((-78.8,-z,2.2),(1.1,1.1,2.6),ENA,bev=.05);T.prism([(-.55,0),(.55,0),(0,.6)],1.1,SKY,mv(-78.8,-z-.55,3.5)@rot('x',pi/2)@mv(0,0,-1.1),bev=.02);r.cbox(-78.8,z,.55,.55,.9,4.0)
    for i in range(4):T.of(GLOSS).lathe([(0,0),(.3,.08),(.46,.42),(.36,.9),(0,1.12)],srgb('#d9a77c'),mv(-80.4+(i%2)*1.1,8.2+(i//2)*1.1,8.3),14)
    # ---------------- the table in the middle, and the way across from it
    TX,TZ,TH=-65.6,-17.6,5.2;r.box(TX,TZ,14,9.4,TH-.42,TH,OAK*.95,bev=.12,us=.3)
    for sx in(-1,1):
        for sz in(-1,1):T.of(WOOD).lathe([(.34,0),(.46,.3),(.36,.7),(.50,1.6),(.40,2.6),(.52,3.6),(.52,4.8)],OAK*.7,mv(TX+sx*5.9,-(TZ+sz*3.7),0),16);r.ccyl(TX+sx*5.9,TZ+sz*3.7,.5,0,4.8)
    cl=(CRIM*.75,CREAM*.8)
    for i in range(20):   # gingham runner that hangs over both ends
        for j in range(8):x=TX-7.05+i*14.1/20;z=TZ-2.6+j*.65;c=cl[(i+j)%2] if (i%2==0 or j%2==0) else cl[1];T.of(CLOTH).add([(x,-z-.65,TH+.012),(x+.705,-z-.65,TH+.012),(x+.705,-z,TH+.012),(x,-z,TH+.012)],[[0,1,2,3]],[[(0,0),(1,0),(1,1),(0,1)]],c*q.uniform(.92,1.05))
    for s in(-1,1):
        for j in range(8):
            for k in range(3):
                z=TZ-2.6+j*.65;X=TX+s*(7.08+.05*k);h=TH-.6*k;P=[(X,-z-.65,h-.6),(X,-z,h-.6),(X,-z,h),(X,-z-.65,h)];T.of(CLOTH).add(P if s>0 else P[::-1],[[0,1,2,3],[3,2,1,0]],[[(0,0),(1,0),(1,1),(0,1)]]*2,cl[(j+k)%2])
    r.ramp(TX-2.2,TZ-4.3,TH+.02,TX-3.4,-35.6,CT+.02,1.9,PALE*.9,th=.24);T.of(METAL)   # a ruler from the table to the worktop
    bowl(r,-67.4,-17.4,TH,1.7,1.25,CREAM,band=GREEN*.7)
    for x,z,h,c,s in((-67.9,-17.0,1.05,ORNG,.78),(-66.7,-17.0,1.05,CRIM*.8,.74),(-67.2,-18.3,1.05,GOLD,.74),(-67.3,-17.4,1.9,CRIM*.8,.72)):T.of(GLOSS).lathe(soft([(0,.12),(.2,.0),(.52,.0),(.86,.36),(.97,.86),(.82,1.40),(.42,1.60),(.14,1.50),(0,1.30)]),c,r.P(x,z,TH+h-.55,x*9)@rot('x',.16)@sc(s),30);T.of(WOOD).tube([(x,-z,TH+h-.55+1.28*s),(x+.03,-z+.05,TH+h-.55+1.62*s),(x+.09,-z+.10,TH+h-.55+1.84*s)],[.035,.028,.045],DARK*.6,6)
    M=r.P(-61.6,-15.6,TH);T.of(METAL).lathe([(0,0),(.95,0),(1.0,.06),(.95,.14),(.24,.2),(.18,.9),(.34,1.0),(.34,1.1)],GOLD*.6,M,26);T.of(GLOSS).cyl(.24,1.0,CREAM,mv(-61.6,15.6,TH+1.05),16,bev=.05);r.ccyl(-61.6,-15.6,.95,TH,TH+.9);r.E.lathe([(0,0),(.11,.14),(.09,.34),(0,.62)],A2((2.6,1.5,.5)),mv(-61.6,15.6,TH+2.08),10);r.light(-61.6,-15.6,TH+2.8,(1.,.66,.30),17)
    M=r.P(-61.4,-19.4,TH);T.of(GLOSS).lathe([(0,0),(1.7,0),(1.75,.1),(.4,.24),(.4,.0)],MINT,M,30);T.of(CLOTH).lathe([(1.45,.24),(1.5,.3),(1.5,1.2),(1.4,1.3),(0,1.34)],srgb('#a8643c'),M,30,a0=.5,a1=5.6);T.of(GLOSS).lathe([(1.52,.95),(1.55,1.30),(1.2,1.40),(0,1.42)],PINK*1.05,M,30,a0=.5,a1=5.6);[T.lathe(soft([(0,0),(.17,.0),(.24,.18),(.16,.36),(0,.36)]),CRIM,M@mv(1.1*cos(b),1.1*sin(b),1.4),16) for b in np.linspace(.9,5.2,7)];r.ccyl(-61.4,-19.4,1.5,TH,TH+1.38)
    for b in(.5,5.6):   # where the slice was taken: sponge, cream and icing, in the glowing layer so the baked light still fits
        for h0,h1,R_,kc_ in((.24,.62,1.46,(.62,.33,.12)),(.62,.74,1.47,(1.0,.86,.62)),(.74,1.22,1.47,(.62,.33,.12)),(1.22,1.40,1.40,(.95,.30,.36))):
            fc_=[tuple((M@np.array([R*cos(b),R*sin(b),z,1.]))[:3]) for R,z in((0,h0),(R_,h0),(R_,h1),(0,h1))];r.E.add(fc_+fc_[::-1],[[0,1,2,3],[4,5,6,7]],[[(0,0)]*4]*2,A2(kc_))
    cup(r,-70.6,-16.4,TH,MINT,.95,2.4,CREAM);cup(r,-70.2,-19.8,TH,PINK,.95,-.6,CREAM);r.put('thinbook',-64.0,-20.6,TH,.3,1.,NAVY*1.5)
    for x,z,a,c in((-71.0,-10.9,.12,None),(-60.8,-24.4,pi-.14,None),(-56.0,-16.8,pi/2+.1,CRIM*.8)):tallchair(r,x,z,a+pi,DARK*1.1,3.0,c)
    r.put('book',-54.4,-19.2,0,.3,1.1,CRIM*.8);r.put('book',-54.2,-19.4,.46,.1,1.05,NAVY*1.6);r.put('book',-54.4,-19.2,.90,.5,1.,TEAL);r.put('thinbook',-54.3,-19.2,1.32,.2,1.,GOLD*.8)
    rug(r,-65.6,-8.0,15,4.4,.0,(CRIM*.6,CREAM*.7,TEAL*.7,CREAM*.7),0)
    # pendant over the table
    T.of(GLOSS).lathe([(1.9,0),(1.95,.05),(1.2,.95),(.3,1.35),(.22,1.6)],TEAL*.8,mv(TX,-TZ,11.2),34);T.lathe([(1.85,.02),(1.14,.9),(.0,1.2)],CREAM*.9,mv(TX,-TZ,11.2),34);T.tube([(TX,-TZ,12.7),(TX,-TZ,H)],.05,INK,6);r.E.lathe([(0,0),(.34,.2),(.40,.5),(.2,.85)],A2((2.4,1.5,.7))*.8,mv(TX,-TZ,11.25),16);r.light(TX,TZ,10.6,(1.,.72,.40),50)
    # ---------------- dresser on the east wall, broom, bucket, bowl for a cat nobody has seen
    r.box(-49.0,-11.6,3.6,13,0,5.6,OAK*.75,bev=.08);r.box(-48.0,-11.6,1.8,13,5.6,12.6,OAK*.6,solid=False,bev=.06);r.cbox(-48.0,-11.6,.95,6.5,5.6,12.6);r.box(-48.6,-11.6,2.9,13.4,12.6,13.0,OAK*.8,bev=.08)
    for i in range(3):door(-17.8+i*4.2,-13.8+i*4.2,.4,4.0,0,OAK*.8,'x') if False else None
    for i in range(3):
        z=-15.8+i*4.2;M=mv(-50.82,-z,0);T.of(WOOD).box((0,0,2.2),(.12,3.8,3.2),OAK*.9,M,bev=.05);T.box((0,0,4.7),(.14,3.8,1.2),OAK*.95,M,bev=.05);T.of(METAL).lathe([(0,0),(.10,0),(.17,.2),(0,.3)],GOLD*.8,M@mv(-.06,0,4.7)@rot('y',-pi/2),12)
        for j,h in enumerate((7.9,10.2)):
            r.box(-48.75,z,1.9,4.0,h-.16,h,OAK*.7,solid=False,bev=.03) if False else None
        for h in(6.0,8.6,11.0):
            for s in(-1,1):T.of(GLOSS).lathe([(0,0),(.55,0),(.92,.12),(.98,.14),(.55,.05),(0,.04)],(ENA if (i+s)%2 else SKY),mv(-49.05,-z-s*.95,h+.6)@rot('y',-pi/2-.18),24) if h<11.3 else None
    for h in(7.9,10.3):r.box(-49.0,-11.6,.5,12.6,h-.14,h,OAK*.8,solid=False,bev=.03)
    r.put('lantern',-49.6,-6.4,5.6+.0,0,1.) if False else None
    T.of(WOOD).tube([(-48.0,-1.2,0.9),(-47.7,-1.9,11.2)],.16,PALE,10);T.of(CLOTH).lathe([(1.0,0),(.8,.9),(.3,1.6),(0,1.7)],GOLD*.6,mv(-48.4,-.9,0)@sc(1,.5,1),18);r.ccyl(-48.4,.9,.8,0,1.6)
    r.put('bucket',-51.2,-.2,0,0,1.15,BLUE);r.put('sockball',-53.2,.8,0,.5,1.,CREAM);r.put('towels',-80,.8,0,.1,1.2,GOLD)
    bowl(r,-71.6,1.0,0,1.25,.62,CRIM*.8,band=CREAM);r.put('basket',-79.4,-3.6,0,.4,1.25)
    r.put('bucket',-73.0,-4.4,0,0,1.,CRIM)
    for i in range(9):   # sugar lumps along the floor: a trail to follow
        x,z=((-55.4,-29.2),(-56.6,-28.4),(-58.6,-28.8),(-60.4,-27.6),(-62.0,-28.4),(-50.6,-31.0),(-51.4,-30.4),(-51.0,-30.9),(-49.8,-22.0))[i];h=.62 if i==7 else 0;r.box(x,z,.66,.66,h,h+.62,W(.86),yaw=q.uniform(0,1.5),k=STONE,bev=.06)
    r.put('peg',-60.4,-10.6,0,.7,1.);r.put('domino',-58.2,-3.0,0,1.2);r.put('acorn',-73.4,-24.8,0,0,1.2);r.put('spool',-70.6,-30.8,0,0,1.1,GOLD);r.put('crate',-72.0,-32.4,0,.3,1.2);r.put('crate',-49.4,-33.2,0,.1,1.2);r.put('gift',-49.4,-33.0,1.6,.3,.9,TEAL) if False else None
    r.put('brazier',-58.0,-40.2,CT);r.put('brazier',-73.8,-42.8+.4,CT) if False else None;r.put('banner',-70.0,-43.3,11.95,0);r.put('banner',-76.4,-43.3,11.95,0)
    # ---------------- through the wall: the way to the laundry, and a siding of the railway
    for s in(-1,1):r.box(-64.6+s*2.15,6.5,.3,7,-1,4.4,DARK,bev=.04)
    r.box(-64.6,6.5,4.6,7,4.2,4.6,DARK*.8,solid=False,bev=.04);r.box(-64.6,4.4,4.0,2.8,-.3,0,OAK*.8,bev=.02);r.ramp(-64.6,5.8,0,-64.6,10.1,-.40,4.0,OAK*.8,ticks=False)
    for s in(-1,1):r.box(-46.0,-25.4+s*1.95,2.2,.3,-.4,3.6,DARK,bev=.04)
    r.box(-46.0,-25.4,2.2,4.2,3.4,3.7,DARK*.8,solid=False,bev=.04);r.box(-46.0,-25.4,2.2,3.6,-.3,0,OAK*.7,bev=.02)
    r.mark('gate',-64.6,6.5,-.1,id='kitchen');r.mark('camp',-65,-39.5,CT,id='counter',name='The Worktop',r=10)
    r.slabs=[((-64.5,21.5,H+.3),(37,52,.4)),((-82.9,21.5,8),(.3,52,18)),((-46.0,21.5,12),(.3,52,10)),((-71,46.9,8),(24,.3,18)),((-48.4,46.9,8),(5,.3,18)),((-55,46.9,4.6),(8.2,.3,9)),((-55,46.9,16.4),(8.2,.3,3.2))]
    r.top=15
sqrt_=math.sqrt
def planks(r,x0,x1,z0,z1,h,col,q,w=.92,al='x',g=None):
    """floorboards with staggered ends"""
    g=(g or r.G).of(WOOD);A,B,C_,D=(x0,x1,z0,z1) if al=='x' else (z0,z1,x0,x1);n=max(1,round((D-C_)/w));w=(D-C_)/n
    for i in range(n):
        a=A;o=q.uniform(0,3)
        while a<B-.01:
            b=min(B,a+q.uniform(3.4,6.4));b=B if B-b<.9 else b;c0,c1=C_+i*w+.012,C_+(i+1)*w-.012;c=col*q.uniform(.72,1.12)
            P=[(a+.01,-c1,h),(b-.01,-c1,h),(b-.01,-c0,h),(a+.01,-c0,h)] if al=='x' else [(c0,-(b-.01),h),(c1,-(b-.01),h),(c1,-(a+.01),h),(c0,-(a+.01),h)]
            uv=[(a*.35+o,c1*.35),(b*.35+o,c1*.35),(b*.35+o,c0*.35),(a*.35+o,c0*.35)] if al=='x' else [(-b*.35+o,c0*.35),(-b*.35+o,c1*.35),(-a*.35+o,c1*.35),(-a*.35+o,c0*.35)]
            g.add(P,[[0,1,2,3]],[uv],c);a=b
def bulbs(r,P,p=3.2,every=4.6,sag=.5):
    cs=[(1.,.62,.26),(1.,.42,.30),(.55,.80,1.),(1.,.80,.42),(.62,1.,.60)];L=[];k=0;T=r.T
    for (a,b) in zip(P,P[1:]):
        A,B=A2(a),A2(b);d=math.dist(a,b);m=max(2,int(d/.8))
        for i in range(m):t=i/m;c=A*(1-t)+B*t;L.append((c[0],-c[1],c[2]-sag*4*t*(1-t)))
    L.append((P[-1][0],-P[-1][1],P[-1][2]));T.of(GLOSS).tube(L,.022,GREEN*.25,4);acc=99
    for i,v in enumerate(L[:-1]):
        acc+=math.dist(v,L[i+1])
        if i%2==0:c=cs[k%5];k+=1;r.E.lathe([(0,-.30),(.07,-.24),(.09,-.14),(.05,-.03),(0,-.03)],A2(c)*2.6,mv(*v),8);T.of(GLOSS).lathe([(.05,-.05),(.055,.02),(0,.03)],GREEN*.3,mv(*v),8)
        if acc>=every:acc=0;r.light(v[0],-v[1],v[2]-.45,cs[(k-1)%5],p)
# =========================================================================================== the model railway
TC=(-27.,-42.);THX,THZ,TR=12.2,17.2,9.;TL=2*(2*(THZ-TR)+2*(THX-TR))+2*pi*TR
def loop(s):
    """a point on the line and the way it runs there: x, z, dx, dz.  js/rail.js has the same thing"""
    s%=TL;a=2*(THZ-TR);b=2*(THX-TR);c=pi*TR/2;X,Z=TC;ex,ez=THX-TR,THZ-TR
    if s<a:return X+THX,Z-ez+s,0,1
    s-=a
    if s<c:t=s/TR;return X+ex+TR*cos(t),Z+ez+TR*sin(t),-sin(t),cos(t)
    s-=c
    if s<b:return X+ex-s,Z+THZ,-1,0
    s-=b
    if s<c:t=s/TR;return X-ex-TR*sin(t),Z+ez+TR*cos(t),-cos(t),-sin(t)
    s-=c
    if s<a:return X-THX,Z+ez-s,0,-1
    s-=a
    if s<c:t=s/TR;return X-ex-TR*cos(t),Z-ez-TR*sin(t),sin(t),-cos(t)
    s-=c
    if s<b:return X-ex+s,Z-THZ,1,0
    s-=b;t=s/TR;return X+ex+TR*sin(t),Z-ez-TR*cos(t),cos(t),sin(t)
def offline(x,z):return min(math.hypot(x-p[0],z-p[1]) for p in LOOP)
LOOP=[loop(i*.5) for i in range(int(TL/.5))]
def rail():
    r=Region('rail',-45,-9,-65,-19);T=r.T;q=np.random.default_rng(77);H=13.
    r.sun=dict(dir=(.22,-.90,.20),e=3.6,col=(1.,.86,.80));r.sky=(.115,.095,.16)
    GRS=srgb('#6d8f4c');GR2=srgb('#4d7044');BAL=srgb('#8f8579');SAND=srgb('#c9a876');ROCK=srgb('#94806c')
    nzz=lambda x,z:sin(x*.7+1.3*sin(z*.4))*.5+sin(z*.9+x*.31)*.35+sin(x*1.7-z*1.3)*.15
    PATH=[((-45,-25.4),(-41.6,-27.4)),((-41.6,-27.4),(-33,-29.8)),((-33,-29.8),(-26,-31.4)),((-22.6,-19),(-23.4,-26)),((-23.4,-26),(-26,-31.4)),((-26,-31.4),(-27,-36)),((-33,-29.8),(-36.4,-38)),((-36.4,-38),(-35.6,-48)),((-19.4,-33),(-26,-31.4)),((-19.4,-33),(-18.2,-46))]
    def seg(x,z,a,b):ax,az=a;bx_,bz=b;dx,dz=bx_-ax,bz-az;t=max(0,min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return math.hypot(x-ax-t*dx,z-az-t*dz)
    def gcol(x,z):
        n=nzz(x,z);c=GRS*(.62+.18*n)+GR2*(.30-.1*n);d=offline(x,z)+.25*n;k=min(1,max(0,(2.5-d)/.7));p=min(seg(x,z,*s) for s in PATH)+.25*n;j=min(1,max(0,(1.2-p)/.6));c=c*(1-j)+SAND*.8*j;return c*(1-k)+BAL*(.8+.15*n)*k
    gx=np.arange(-45,-8.99,.5);gz=np.arange(-65,-18.99,.5);V=[(x,-z,0.) for z in gz for x in gx];C=[gcol(x,z) for z in gz for x in gx];g=r.G;g.of(SOIL);nx=len(gx)
    for j in range(len(gz)-1):
        for i in range(nx-1):a=j*nx+i;f=[a,a+nx,a+nx+1,a+1];g.f.append([k+g.n for k in f]);g.uv.append([(V[k][0]*.22,V[k][1]*.22) for k in f]);g.c.append(np.r_[np.mean([C[k] for k in f],0),SOIL]);g.sm.append(True)
    g.v.append(np.array(V));g.n+=len(V);r.vcol=np.array(C);r.cbox(-27,-42,18,23,-1.4,0)
    # ---------------- painted walls: dusk, and hills cut out of plywood
    def sky(x0,z0,x1,z1,holes=()):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,0)@rot('z',yaw);cuts=sorted({0,L,*[v for h in holes for v in h[:2]]});nx_,nz_=(z1-z0)/L,-(x1-x0)/L;ST=[(0,(.95,.52,.34)),(.18,(.86,.42,.42)),(.42,(.42,.27,.50)),(1,(.13,.13,.34))]
        def col(t):
            for (a,A),(b,B) in zip(ST,ST[1:]):
                if t<=b:u=(t-a)/(b-a);return A2(A)*(1-u)+A2(B)*u
            return A2(ST[-1][1])
        for a,b in zip(cuts,cuts[1:]):
            hh=[h for h in holes if h[0]<(a+b)/2<h[1]];sp=[(0,H)] if not hh else [(0,hh[0][2]),(hh[0][3],H)]
            for c,d in sp:
                if d<=c+.01:continue
                ys=[c]+[y for y in np.arange(1,H,1.) if c<y<d]+[d]
                for y0,y1 in zip(ys,ys[1:]):
                    n=max(1,round((b-a)/3))
                    for i in range(n):u,v=a+(b-a)*i/n,a+(b-a)*(i+1)/n;T.of(STONE).add([(v,0,y0),(u,0,y0),(u,0,y1),(v,0,y1)],[[0,1,2,3]],[[(u*.3,y0*.3),(v*.3,y0*.3),(v*.3,y1*.3),(u*.3,y1*.3)]],col((y0+y1)/2/H),False,M)
                m=(a+b)/2;r.cbox(x0+(x1-x0)*m/L+nx_*.4,z0+(z1-z0)*m/L+nz_*.4,(b-a)/2,.4,c-(1 if c<=0 else 0),d,yaw)
        for lay,(yy,am,cc,off) in enumerate(((4.6,1.9,srgb('#5b4a78'),.10),(2.9,1.3,srgb('#3f5a5e'),.24))):
            xs=np.arange(0,L+.01,1.);P=[(x,yy+am*(.6*sin(x*.33+lay*2+L)+.4*sin(x*.81+lay))) for x in xs]
            for (a,ya),(b,yb) in zip(P,P[1:]):
                m=(a+b)/2;h=[h for h in holes if h[0]-.6<m<h[1]+.6];y0=0. if not h else h[0][3]+.3
                if min(ya,yb)<=y0:continue
                if h and h[0][2]>.5:   # a door high up: paint below it as well
                    yt=min(h[0][2]-.4,min(ya,yb));T.of(WOOD).add([(b,off,0),(a,off,0),(a,off,yt),(b,off,yt)],[[0,1,2,3]],[[(a*.2,0),(b*.2,0),(b*.2,yt*.2),(a*.2,yt*.2)]],cc,False,M)
                T.of(WOOD).add([(b,off,y0),(a,off,y0),(a,off,ya),(b,off,yb)],[[0,1,2,3]],[[(a*.2,y0*.2),(b*.2,y0*.2),(b*.2,yb*.2),(a*.2,ya*.2)]],cc*q.uniform(.93,1.05),False,M)
        T.of(WOOD).box((L/2,.18,H-.2),(L,.4,.4),DARK*.6,M,bev=.05)
        for a,b,c,d in holes:
            for x in(a-.16,b+.16):T.of(WOOD).box((x,.14,(c+d)/2),(.34,.62,d-c),DARK,M,bev=.04)
            T.box(((a+b)/2,.14,d+.16),(b-a+.7,.66,.34),DARK,M,bev=.05)
    sky(-9,-65,-45,-65);sky(-45,-65,-45,-19,[(37.7,41.5,0,3.4)]);sky(-45,-19,-9,-19,[(21.4,23.8,0,2.8)]);sky(-9,-19,-9,-65,[(21.7,24.3,5.,8.2)])
    r.E.add([(-45,65,H),(-9,65,H),(-9,19,H),(-45,19,H)][::-1],[[0,1,2,3]],[[(0,0)]*4],A2((.030,.030,.085)))
    for i in range(90):x,z=q.uniform(-44,-10),q.uniform(-64,-20);r.E.lathe([(0,0),(q.uniform(.03,.09),0)],A2((1.6,1.5,1.2))*q.uniform(.4,1.4),mv(x,-z,H-.06)@rot('x',pi),6)
    # a paper moon on two strings
    a=np.linspace(-2.2,2.2,22);O=[(1.7*cos(t),1.7*sin(t)) for t in a];I=[(.62+1.32*cos(t),1.32*sin(t)) for t in a[::-1]];MM=mv(-34.5,55.5,10.2)@rot('z',-.5)@rot('x',pi/2)@rot('z',pi+.4)
    for k in range(21):p0,p1=O[k],O[k+1];q0,q1_=I[21-k],I[20-k];r.E.add([(*p0,0),(*p1,0),(*q1_,0),(*q0,0)],[[0,1,2,3],[3,2,1,0]],[[(0,0)]*4]*2,A2((2.3,2.0,1.35)),False,MM)
    r.light(-34.5,-55.0,9.4,(1.,.88,.62),16)
    # ---------------- the line
    n=int(TL/.86)
    for i in range(n):
        x,z,dx,dz=loop(i*TL/n);yaw=math.atan2(dx,dz);T.of(WOOD).box((0,0,.05),(3.1,.34,.12),srgb('#6b4a30')*q.uniform(.7,1.1),r.P(x,z,0,yaw),bev=.02)
    n=130
    for i in range(n):
        x,z,dx,dz=loop((i+.5)*TL/n);yaw=math.atan2(dx,dz)
        for s in(-1,1):
            rr=TL/n*(1.0 if abs(dx)<1e-6 or abs(dz)<1e-6 else (1+s*1.1/TR*-1 if True else 1))+.05
            T.of(METAL).box((s*1.1,0,.18),(.13,max(rr,TL/n*1.13 if s else 0) if not(abs(dx)<1e-6 or abs(dz)<1e-6) else rr,.16),W(.55),r.P(x,z,0,yaw),bev=.02)
    # ---------------- contour hills: cork cut in layers, half a step each
    def hill(x,z,R0,R1,n,h0=0.,sx=1.,sz=1.,seed=0,hs=.5,top=None,flat=False):
        qq=np.random.default_rng(seed);ph=qq.uniform(0,6.28,3)
        for i in range(n):
            t=i/max(1,n-1);R_=R0+(R1-R0)*t;P=[]
            for k in range(26):
                b=2*pi*k/26;w=1+.045*sin(3*b+ph[0]+i*.2)+.03*sin(5*b+ph[1]-i*.35);P.append((R_*w*sx*cos(b),R_*w*sz*sin(b)))
            c=(GR2*(1.15-.25*t)+ROCK*.35*t) if i<n-1 or top is None else top;T.of(CLOTH).prism(P,.10,c*1.05,mv(x,-z,h0+(i+1)*hs-.10),bev=.03);T.of(SOIL).prism([(a*.985,b*.985) for a,b in P],hs,ROCK*(.8+.2*(i%2)),mv(x,-z,h0+i*hs-.02),bev=.01)
            if sx==sz:r.ccyl(x,z,R_*sx*.985,h0+i*hs-(1 if i==0 else .5),h0+(i+1)*hs)
            else:   # an oval out of three circles
                a,b=(sx,sz) if sx>sz else (sz,sx);d=R_*(a-b)
                for m in(-1,0,1):r.ccyl(x+(m*d if sx>sz else 0),z+(m*d if sz>sx else 0),R_*b*.985,h0+i*hs-(1 if i==0 else .5),h0+(i+1)*hs)
    hill(-26.6,-44.6,7.6,2.9,10,sz=1.12,sx=1.,seed=4)
    # the tunnel at the far end, and a wood on top of it
    TX0,TX1=-34.4,-19.6
    for z0,z1 in((-65,-62.6),(-54.9,-53.7)):r.box((TX0+TX1)/2,(z0+z1)/2,TX1-TX0,z1-z0,-.2,4.62,ROCK*.75,k=STONE,bev=.10)
    r.box((TX0+TX1)/2,-59.35,TX1-TX0+.6,11.3,4.62,5.0,GR2*1.1,k=CLOTH,bev=.12)
    for s,x in((-1,TX0),(1,TX1)):   # stone portals
        for z in(-62.2,-55.3):r.box(x,z,.9,.8,0,4.3,BONE*.62,k=STONE,solid=False,bev=.05)
        r.box(x,-58.75,1.0,8.6,4.2,5.05,BONE*.66,k=STONE,solid=False,bev=.08);r.box(x+s*.1,-58.75,1.1,1.2,3.9,5.25,BONE*.75,k=STONE,solid=False,bev=.06)
    for x in np.arange(-32,-20,4):r.box(x,-58.8,.5,7.8,4.2,4.62,DARK*.7,solid=False,bev=.04)
    r.light(-27,-58.8,3.7,(1.,.55,.22),6)
    hill(-24.2,-60.8,3.0,1.2,4,5.0,seed=8)
    def slope(x,z,w,d,y,n,s,al):   # stepped flank beside the tunnel
        for i in range(n):
            o=i*.62;h=y-(i+1)*.5
            if al=='x':r.box(x+s*(w/2+o+.31),z,.62,d-i*.35,-.2,h,(GR2 if i%2 else GRS)*.85,k=CLOTH,bev=.07)
            else:r.box(x,z+s*(d/2+o+.31),w-i*.35,.62,-.2,h,(GR2 if i%2 else GRS)*.85,k=CLOTH,bev=.07)
    slope((TX0+TX1)/2,-54.3,TX1-TX0,1.2,4.62+.38,9,1,'z')
    # ---------------- footbridges: station to tunnel hill, tunnel hill to hill, hill to the hole in the sky
    def bridge(x0,z0,x1,z1,y,w=1.9,col=CRIM*.75,posts=(),rail_=True):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,y)@rot('z',yaw);n=max(2,round(L/.42));mx,mz=(x0+x1)/2,(z0+z1)/2
        for i in range(n):T.of(WOOD).box(((i+.5)*L/n,0,-.07),(L/n-.05,w,.14),PALE*q.uniform(.7,.95),M,bev=.02)
        for s in(-1,1):
            T.box((L/2,s*(w/2-.1),-.24),(L,.16,.26),col,M,bev=.03)
            if rail_:
                T.box((L/2,s*(w/2+.02),.86),(L,.10,.12),col,M,bev=.02);k=max(1,round(L/1.7))
                for i in range(k+1):T.box((i*L/k,s*(w/2+.02),.36),(.12,.12,1.0),col,M,bev=.02)
        r.cbox(mx,mz,L/2,w/2,y-.36,y,yaw)
        for x,z in posts:r.box(x,z,.5,.5,0,y-.3,col*.8,bev=.05)
    # ---------------- the station
    PL=1.2;r.box(-43.35,-44.0,3.3,17.0,0,PL,srgb('#b0896a'),k=STONE,bev=.06);r.box(-41.85,-44.0,.34,17.0,PL-.02,PL+.03,CREAM*.9,solid=False,bev=.01)
    for i in range(3):r.box(-43.4,-35.2+.35*i+.1,2.4,.4,0,.9-.35*i,OAK*.9,bev=.03)
    r.box(-44.35,-41.0,1.2,6.4,PL,4.6,CREAM*.95,k=STONE,bev=.05);T.of(WOOD);r.box(-44.0,-41.0,2.9,7.4,4.6,4.9,CRIM*.6,bev=.08);T.of(CLOTH+0)
    for z in(-43.4,-41.0,-38.6):r.E.add([(-43.72,-z-.5,2.4),(-43.72,-z+.5,2.4),(-43.72,-z+.5,3.7),(-43.72,-z-.5,3.7)][::1],[[0,1,2,3]],[[(0,0)]*4],A2((1.7,1.05,.42)));r.box(-43.70,z,.10,.08,2.4,3.7,DARK,solid=False,bev=.01);r.box(-43.70,z,.10,1.2,3.0,3.08,DARK,solid=False,bev=.01)
    for z in(-44.3,-37.7):r.box(-42.75,z,.16,.16,PL,4.6,CRIM*.7,bev=.03)
    r.light(-42.9,-41.0,3.9,(1.,.72,.38),11);r.box(-42.72,-41,.1,2.8,3.75,4.35,NAVY*1.4,solid=False,bev=.03);[r.box(-42.66,-42.0+i*.5,.06,.30,3.95,4.15,CREAM,solid=False,bev=.01) for i in range(5)]
    r.ramp(-43.6,-46.6,PL,-43.6,-51.9,5.0,1.9,OAK*.85,ticks=False)
    for i in range(12):t=(i+.5)/12;r.box(-43.6,-46.6-5.3*t,1.8,.10,PL+3.8*t-.02,PL+3.8*t+.07,DARK,solid=False,bev=.02)
    r.box(-43.6,-53.3,2.6,2.8,4.64,5.0,PALE*.8,bev=.05);[r.box(x,z,.4,.4,0,4.7,CRIM*.6,bev=.05) for x in(-44.6,-42.6) for z in(-54.4,)]
    bridge(-42.4,-53.6,-34.2,-55.2,5.0);bridge(-27.0,-54.2,-26.8,-46.9,5.0,1.7,TEAL*.8);bridge(-24.6,-42.6,-8.9,-42.0,5.0,1.9,CRIM*.75,posts=((-18.0,-42.3),(-11.4,-42.1)))
    r.box(-7.4,-42.0,3.4,2.6,4.64,5.0,OAK*.8,bev=.03)
    for s in(-1,1):r.box(-7.4,-42+s*1.45,3.4,.3,4.6,8.2,DARK,bev=.04)
    r.box(-7.4,-42,3.4,3.2,8.2,8.5,DARK*.8,solid=False,bev=.04)
    # ---------------- a small town
    def house(x,z,yaw,w,d,h,col,roof,chim=True,tw_=0):
        M=r.P(x,z,0,yaw);T.of(WOOD).box((0,0,h/2),(w,d,h),col,M,bev=.05);P=[(-w/2-.3,0),(w/2+.3,0),(0,w*.52)];T.prism(P,d+.5,roof,M@mv(0,d/2+.25,h)@rot('x',pi/2),bev=.05);r.cbox(x,z,w/2,d/2,0,h+.3,yaw);r.cbox(x,z,w/4,d/2,h,h+w*.30,yaw)
        for s in(-1,1):
            for k in(range(-1,2) if d>3.6 else (-.5,.5)):
                X=s*(w/2+.03);Y=k*d*.29;r.E.add([(X,Y-.34,h*.42),(X,Y+.34,h*.42),(X,Y+.34,h*.42+.9),(X,Y-.34,h*.42+.9)][::(1 if s>0 else -1)],[[0,1,2,3]],[[(0,0)]*4],A2((1.8,1.08,.40))*(1 if q.random()<.75 else .06),False,M);T.of(WOOD).box((X,Y,h*.42-.06),(.16,.9,.12),CREAM,M,bev=.02);T.box((X,Y,h*.42+.45),(.10,.05,.9),CREAM,M,bev=.01)
        T.of(GLOSS).box((0,-d/2-.02,.75),(.9,.10,1.5),CRIM*.7,M,bev=.03);T.of(METAL).lathe([(0,0),(.06,.03),(0,.07)],GOLD,M@mv(.3,-d/2-.08,.75)@rot('x',pi/2),8)
        if chim:T.of(STONE).box((w*.24,d*.22,h+w*.42),(.5,.5,1.1),CLAY,M,bev=.03)
        if tw_:T.of(WOOD).box((0,-d/2+.9,h+1.6),(1.7,1.7,3.2),col*1.05,M,bev=.05);T.lathe([(1.35,0),(.0,2.6)],roof,M@mv(0,-d/2+.9,h+3.2)@rot('z',pi/4),4,smooth=False);r.cbox(x-sin(yaw)*(-(-d/2+.9))*-1*0+(-d/2+.9)*-sin(yaw)*0,z,.1,.1,0,.1,yaw)
    house(-31.2,-34.0,.5,2.6,3.4,2.5,srgb('#c96f52'),TEAL*.55);house(-20.6,-29.6,-.35,2.4,3.0,2.3,srgb('#d8b56a'),CRIM*.5);house(-28.8,-28.6,pi+.15,2.5,2.8,2.2,srgb('#7fa7a4'),srgb('#7a4a34'))
    house(-12.0,-23.6,.3,3.0,4.2,3.0,CREAM*.85,srgb('#5b3f52'),False);house(-42.0,-60.6,2.2,2.8,3.4,2.6,srgb('#b88a9a'),NAVY*1.3);house(-11.4,-58.8,-.5,2.6,3.2,2.6,srgb('#8fae7a'),CLAY*.8)
    # trees like bottle brushes
    def tree(x,z,h=0,s=1.,k=0):
        M=r.P(x,z,h,q.uniform(0,6))@sc(s);T.of(WOOD).cyl(.14,.8,DARK*.8,M,8,bev=.02);T.of(CLOTH)
        if k==0:
            for i in range(4):T.lathe([(1.05-.21*i,.55+i*.62),(.42-.08*i,1.0+i*.62),(.1,1.32+i*.62)],GR2*q.uniform(.55,.8),M,12)
            r.ccyl(x,z,.42*s,h,h+2.6*s)
        else:blob(T,(0,0,1.75),1.05,GRS*q.uniform(.6,.85),int(x*7+z*3)%97,.25,12,8);r.ccyl(x,z,.34*s,h,h+2.2*s)
    TREES=[(-43.4,-30.6,0,1.2,0),(-41.6,-31.6,0,.9,0),(-43.8,-32.6,0,1.0,1),(-43.0,-21.2,0,1.3,0),(-40.2,-20.8,0,1.0,0),(-37.0,-20.6,0,1.2,1),(-30.0,-20.6,0,1.1,0),(-27.4,-20.4,0,.9,0),(-16.4,-20.8,0,1.2,0),(-10.6,-28.4,0,1.2,0),(-11.2,-31.0,0,.9,0),(-10.4,-34.2,0,1.1,1),(-10.6,-37.4,0,1.2,0),(-10.8,-47.4,0,1.1,0),(-10.4,-50.4,0,1.3,0),(-11.6,-52.8,0,.9,0),(-13.6,-62.4,0,1.2,0),(-16.4,-63.6,0,1.,0),(-37.4,-63.4,0,1.2,0),(-40.0,-63.8,0,1.0,0),(-43.8,-57.6,0,.9,1),(-31.6,-62.6,5.0,1.0,0),(-29.4,-63.4,5.0,1.2,0),(-30.6,-60.2,5.0,.8,1),(-21.4,-63.6,5.0,1.0,0),(-20.8,-57.0,5.0,.9,0),(-24.4,-60.6,7.0,1.0,0),(-28.4,-42.2,5.0,1.0,0),(-27.8,-45.8,5.0,.8,1),(-19.0,-36.4,0,1.,0),(-33.8,-50.8,0,1.,0),(-20.4,-50.6,0,1.1,1),(-34.6,-36.0,0,.8,0)]
    for t in TREES:tree(*t)
    for x,z in((-41.0,-28.8),(-25.0,-21.6),(-30.4,-31.6),(-24.2,-33.8),(-18.0,-31.6),(-35.2,-41.0),(-19.0,-47.6),(-41.4,-34.2)):   # street lamps
        T.of(METAL).lathe([(.20,0),(.12,.2),(.05,.5),(.05,2.9),(.09,3.0)],W(.10),r.P(x,z),10);r.E.lathe([(0,3.0),(.17,3.08),(.22,3.3),(.12,3.55),(0,3.6)],A2((2.6,1.75,.8)),r.P(x,z),12);T.lathe([(.26,3.5),(.05,3.78),(0,3.8)],W(.08),r.P(x,z),12);r.ccyl(x,z,.12,0,3.2);r.light(x,z,3.1,(1.,.72,.36),7)
    # water tower, a signal, buffers on the siding, coal, crates of freight
    M=r.P(-19.2,-24.0+2.4,0)
    x,z=-18.4,-39.0;T.of(WOOD);[r.box(x+a*.9,z+b*.9,.24,.24,0,3.4,DARK,bev=.03) for a in(-1,1) for b in(-1,1)];T.of(WOOD).lathe([(0,3.4),(1.5,3.4),(1.55,3.5),(1.45,5.6),(1.5,5.7)],OAK*.8,r.P(x,z),24);T.of(METAL).lathe([(1.7,5.6),(0,6.7)],TEAL*.6,r.P(x,z),24);[T.lathe([(1.54-.03*k,3.8+.7*k),(1.60-.03*k,3.8+.7*k),(1.60-.03*k,3.98+.7*k),(1.54-.03*k,3.98+.7*k)],W(.25),r.P(x,z),24) for k in range(3)];r.ccyl(x,z,1.5,3.4,6.0)
    for n_,x,z,h,a,s,c in(('crate',-42.6,-49.2,PL,.2,.9,None),('crate',-42.5,-36.6,PL,-.1,.85,None),('towels',-44.2,-36.6,PL,1.5,.8,GOLD),('drum',-44.2,-22.4,0,0,1.,CRIM),('block',-36.4,-22.4,0,.4,1.,None),('block2',-35.2,-21.9,0,-.2,1.,None),('block',-35.8,-22.2,1.12,.1,1.,None),('bigblock',-32.2,-39.6,0,.3,1.,None) if False else ('car',-22.8,-34.6,0,.8,1.,RED),('car',-34.4,-31.8,0,2.6,1.,BLUE),('top',-37.6,-47.0,0,0,1.,GOLD),('rock',-17.8,-53.8,0,.3,1.,None),('boulder',-12.0,-55.6,0,1.,.8,None),('rock',-42.6,-55.8,0,2.,1.1,None),('boulder',-34.6,-44.4,0,0,.8,None),('crate',-12.2,-40.4,0,.2,1.1,None),('crate',-11.2,-39.6,0,-.3,1.,None),('crate',-11.8,-40.0,1.46,.4,.9,None),('bigspool',-11.0,-44.8,0,0,1.,CRIM),('gift',-24.4,-36.0,0,.4,.8,GREEN)):r.put(n_,x,z,h,a,s,c)
    # stones round the foot of the hill
    for i in range(10):
        b=i*.63+.2;r.put('rock',-26.6+8.3*cos(b),-44.6+9.2*sin(b),0,b,.32+.1*(i%3),None,solid=False) if offline(-26.6+8.3*cos(b),-44.6+9.2*sin(b))>2.9 else None
    # the siding that goes nowhere: two rails to the kitchen
    for s in(-1,1):T.of(METAL).box((s*.5,0,.05),(.08,5.6,.08),W(.4),r.P(-43.6,-25.4,0,pi/2),bev=.01)
    for i in range(7):T.of(WOOD).box((0,-2.4+i*.8,.02),(1.5,.22,.06),srgb('#6b4a30')*q.uniform(.7,1.1),r.P(-43.6,-25.4,0,pi/2),bev=.01)
    r.box(-22.4,-18.0,2.4,2.2,-.3,0,OAK*.7,bev=.02) if False else None
    bulbs(r,[(-44.0,-37.6,5.0),(-41.6,-34.2,4.4),(-41.0,-28.8,3.9)],2.4);bulbs(r,[(-25.0,-21.6,3.6),(-20.6,-29.6,4.2),(-24.2,-33.8,3.6),(-30.4,-31.6,3.6),(-31.2,-34,4.2)],2.6)
    r.areas.append(dict(p=(-27,-42,12.6),d=(0,-1,.01),size=(30,40),e=300,col=(.62,.58,.86)))
    r.mark('camp',-27,-42,0,id='express',name='The Night Express',r=17);r.top=13
# =========================================================================================== the attic
def attic():
    r=Region('attic',-6,46,-63,-33);T=r.T;q=np.random.default_rng(91);F=5.;KN=2.8;RG_=18.5;ZM=-48.;r.base=F;r.top=14
    r.sun=dict(dir=(-.86,-.42,.12),e=11.,col=(.62,.78,1.));r.sky=(.035,.05,.095)
    BD=srgb('#8f7355');RAF=srgb('#6f5540');PLK=srgb('#5c4a3c');GREY=srgb('#a79c90')
    planks(r,-6,46,-63,-33,F,BD,q,1.05);r.cbox(20,-48,26,15,F-1,F)
    sl=(RG_-F-KN)/15.;roofy=lambda z:F+KN+sl*(15-abs(z-ZM))
    # ---------------- knee walls, gables, and the two slopes of the roof
    def face(x0,z0,x1,z1,h,holes=()):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,0)@rot('z',yaw);cuts=sorted({0,L,*[v for k in holes for v in k[:2]]});nx_,nz_=(z1-z0)/L,-(x1-x0)/L
        for a,b in zip(cuts,cuts[1:]):
            hh=[k for k in holes if k[0]<(a+b)/2<k[1]];sp=[(F,F+h)] if not hh else [(F,hh[0][2]),(hh[0][3],F+h)]
            for c,d in sp:
                if d<=c+.01:continue
                y=c;i=0
                while y<d-.01:e=min(d,y+.72);m=max(1,round((b-a)/5));[T.of(WOOD).add([(a+(b-a)*(j+1)/m,0,y),(a+(b-a)*j/m,0,y),(a+(b-a)*j/m,0,e-.02),(a+(b-a)*(j+1)/m,0,e-.02)],[[0,1,2,3]],[[((a+(b-a)*j/m)*.3,y*.3),((a+(b-a)*(j+1)/m)*.3,y*.3),((a+(b-a)*(j+1)/m)*.3,e*.3),((a+(b-a)*j/m)*.3,e*.3)]],PLK*q.uniform(.7,1.05),False,M) for j in range(m)];y=e;i+=1
                m=(a+b)/2;r.cbox(x0+(x1-x0)*m/L+nx_*.4,z0+(z1-z0)*m/L+nz_*.4,(b-a)/2,.4,c-(1 if c<=F else 0),d+(4 if d>=F+h-.01 else 0),yaw)
        for a,b,c,d in holes:
            for x in(a-.14,b+.14):T.of(WOOD).box((x,.10,(c+d)/2),(.30,.5,d-c),DARK,M,bev=.04)
            T.box(((a+b)/2,.10,d+.14),(b-a+.6,.52,.30),DARK,M,bev=.04)
    face(46,-63,-6,-63,KN,[(14.6,17.4,F,F+2.5)]);face(-6,-33,46,-33,KN,[(35.4,37.8,F,F+2.55)])
    def gable(x,s,hole=None,door=None):
        """end wall in upright boards, cut to the roof"""
        n=40
        for i in range(n):
            z0=-63+30*i/n;z1=z0+30/n-.02;m=(z0+z1)/2;y0,y1=F,roofy(m);sp=[(y0,y1)]
            if hole and abs(m-hole[0])<hole[2]:d=math.sqrt(hole[2]**2-(m-hole[0])**2);sp=[(y0,hole[1]-d),(hole[1]+d,y1)]
            if door and door[0]<m<door[1]:sp=[(door[3],y1)]
            for c,d in sp:P=[(x,-z0,c),(x,-z1,c),(x,-z1,d),(x,-z0,d)];T.of(WOOD).add(P if s<0 else P[::-1],[[0,1,2,3]],[[(c*.3,z0*.3),(c*.3,z1*.3),(d*.3,z1*.3),(d*.3,z0*.3)]],PLK*q.uniform(.75,1.08))
        if door:r.cbox(x+s*-.4 if False else x-.4*(1 if s>0 else -1)*-1*-1,(-63+door[0])/2,.4,(door[0]+63)/2,F-1,RG_);r.cbox(x-.4*(1 if s>0 else -1),(door[1]-33)/2,.4,(-33-door[1])/2,F-1,RG_);r.cbox(x-.4*(1 if s>0 else -1),(door[0]+door[1])/2,.4,(door[1]-door[0])/2,door[3],RG_)
        else:r.cbox(x-.4*(1 if s>0 else -1),-48,.4,15,F-1,RG_)
    gable(-6,1,door=(-43.3,-40.7,F,8.2));gable(46,-1,hole=(-48,12.6,2.3))
    for z in(-43.45,-40.55):r.box(-5.95,z,.4,.34,F,8.2,DARK,solid=False,bev=.04)
    r.box(-5.95,-42,.42,3.3,8.2,8.5,DARK,solid=False,bev=.04)
    # the round window and the moon behind it
    M=mv(46.0,48,12.6)@rot('y',-pi/2);T.of(WOOD).lathe([(2.25,-.2),(2.75,-.2),(2.8,.0),(2.7,.24),(2.35,.24),(2.25,.1)],CREAM*.7,M,40);T.box((0,0,.0),(4.6,.16,.16),CREAM*.7,M,bev=.02);T.box((0,0,.0),(.16,4.6,.16),CREAM*.7,M,bev=.02)
    r.E.lathe([(2.4,0),(0,0)],A2((.16,.30,.62)),mv(46.7,48,12.6)@rot('y',pi/2),40);r.E.lathe([(1.2,0),(0,0)],A2((1.9,2.05,2.2)),mv(46.6,47.6,13.2)@rot('y',pi/2),30);r.areas.append(dict(p=(45.4,-48,12.6),d=(-1,-.35,.05),size=(4,4),e=300,col=(.45,.68,1.)))
    SKYL=((3.,-1),(13.5,1),(20.,-1),(27.5,1),(37.,-1))   # skylights: x, and which slope
    for s in(-1,1):   # roof boards, lying across the rafters
        n=20
        for i in range(n):
            u0=i/n;u1=(i+1)/n-.002;z0,z1=ZM+s*15*(1-u0),ZM+s*15*(1-u1);y0,y1=roofy(z0),roofy(z1);x=-6.
            while x<45.99:
                e=min(46,x+q.uniform(4,8));e=46 if 46-e<1 else e;cut=[k for k in SKYL if k[1]==s and .34<(u0+u1)/2<.66 and k[0]-1.7<e and k[0]+1.7>x]
                sp=[(x,e)]
                for k in cut:sp=[w for a,b in sp for w in((a,min(b,k[0]-1.7)),(max(a,k[0]+1.7),b)) if w[1]-w[0]>.02]
                for a,b in sp:P=[(a,-z0,y0),(b,-z0,y0),(b,-z1,y1),(a,-z1,y1)];T.of(WOOD).add(P if s<0 else P[::-1],[[0,1,2,3]],[[(a*.3,u0*5),(b*.3,u0*5),(b*.3,u1*5),(a*.3,u1*5)][::(1 if s<0 else -1)]],PLK*q.uniform(.62,.95))
                x=e
        ang=math.atan2(RG_-F-KN,15);LL=math.hypot(15,RG_-F-KN)
        for x in np.arange(-4,46,3.33):
            if any(abs(x-k[0])<1.75 and k[1]==s for k in SKYL):continue
            zc=ZM+s*7.5;yc=F+KN+(RG_-F-KN)/2-.18;T.of(WOOD).box((0,0,0),(.42,LL,.55),RAF*q.uniform(.8,1.05),mv(x,-zc,yc)@rot('x',s*ang),bev=.05)
        for k in SKYL:
            if k[1]!=s:continue
            for X in(-1.75,1.75):T.of(WOOD).box((0,0,0),(.36,LL*.36,.6),RAF,mv(k[0]+X,-(ZM+s*7.5),yc)@rot('x',s*ang),bev=.05)
            for u in(-.17,.17):T.box((0,0,0),(3.6,.36,.6),RAF,mv(k[0],-(ZM+s*7.5),yc)@rot('x',s*ang)@mv(0,u*LL,0),bev=.05)
            M=mv(k[0],-(ZM+s*7.5),yc+.45)@rot('x',s*ang);r.E.add([(-1.7,-LL*.165,0),(1.7,-LL*.165,0),(1.7,LL*.165,0),(-1.7,LL*.165,0)][::-1],[[0,1,2,3]],[[(0,0)]*4],A2((.22,.40,.80))*1.1,False,M);T.of(WOOD).box((0,0,-.2),(.14,LL*.33,.14),CREAM*.6,M,bev=.02);T.box((0,0,-.2),(3.4,.14,.14),CREAM*.6,M,bev=.02)
            r.areas.append(dict(p=(k[0],ZM+s*7.2,yc-.4),d=(0,-1,-s*.25),size=(3.2,4),e=95,col=(.46,.68,1.)))
    T.of(WOOD).box((20,48,RG_-.35),(52,.7,.8),RAF*.9,bev=.06)
    r.cbox(20,-48,26,15,RG_,RG_+1)
    for s in(-1,1):   # the slopes, for heads and for yarn: steps are close enough
        for i in range(7):z=ZM+s*(15-(i+.5)*15/7);r.cbox(20,z,26,15/14,roofy(z)+.3,roofy(z)+1.6)
    # tie beams you can walk on
    BEAMS=(1.,11.,21.,31.,41.);BY=11.4
    for x in BEAMS:
        zz=15-(BY-F-KN)/sl;r.box(x,ZM,.95,2*zz-.2,BY-.7,BY,RAF*1.1,bev=.06);r.box(x,ZM,.5,.5,BY,RG_-.6,RAF*.9,bev=.05)
        for s in(-1,1):T.of(WOOD).box((0,0,0),(.3,3.2,.34),RAF*.9,mv(x,-(ZM+s*1.5),BY+1.2)@rot('x',-s*.85),bev=.04)
    r.box(26,-44.0,10.4,1.5,BY,BY+.18,PALE*.7,bev=.03);r.box(6,-51.2,10.4,1.5,BY,BY+.18,PALE*.7,bev=.03)   # two boards laid from beam to beam
    # ---------------- what has been carried up and forgotten
    def trunk(x,z,h,yaw,w,d,ht,col,lid=True,strap=GOLD*.55):
        M=r.P(x,z,h,yaw);T.of(WOOD).box((0,0,ht/2),(w,d,ht),col,M,bev=.06);T.of(METAL)
        for X in(-w*.36,0,w*.36):T.box((X,0,ht/2),(.16,d+.05,ht+.04),strap,M,bev=.02)
        for X in(-w/2,w/2):
            for Y in(-d/2,d/2):T.box((X,Y,ht/2),(.16,.16,ht),strap,M,bev=.03)
        T.box((0,-d/2-.05,ht*.78),(.5,.1,.42),strap*1.3,M,bev=.03)
        if lid:
            T.of(WOOD);n=10;P=[(-d/2,0)]+[(-d/2*cos(pi*k/n),.02+d*.20*sin(pi*k/n)) for k in range(n+1)]+[(d/2,0)];T.prism([(a,b) for a,b in P[1:-1]][::-1],w,col*1.08,M@mv(-w/2,0,ht)@rot('z',pi/2)@rot('x',pi/2),bev=.03);T.of(METAL)
            for X in(-w*.36,0,w*.36):T.prism([(a*1.02,b*1.04+.02) for a,b in P[1:-1]][::-1],.16,strap,M@mv(X-.08,0,ht)@rot('z',pi/2)@rot('x',pi/2),bev=.01)
        r.cbox(x,z,w/2,d/2,h,h+ht+(d*.17 if lid else 0),yaw)
    def case(x,z,h,yaw,w,d,ht,col):
        M=r.P(x,z,h,yaw);T.of(CLOTH).box((0,0,ht/2),(w,d,ht),col,M,bev=.12);T.of(METAL);[T.box((X,0,ht/2),(.12,d+.04,ht+.03),GOLD*.5,M,bev=.02) for X in(-w*.3,w*.3)];T.of(WOOD).tube([(-.4,-d/2-.02,ht*.7),(-.35,-d/2-.2,ht*.7),(.35,-d/2-.2,ht*.7),(.4,-d/2-.02,ht*.7)],.06,DARK,6,M);r.cbox(x,z,w/2,d/2,h,h+ht,yaw)
    def hatbox(x,z,h,rad,ht,col,band):M=r.P(x,z,h);T.of(CLOTH).lathe([(0,0),(rad,0),(rad,ht*.72),(rad*1.05,ht*.72),(rad*1.05,ht),(rad,ht+.03),(0,ht+.05)],col,M,30);T.lathe([(rad*1.06,ht*.76),(rad*1.07,ht*.78),(rad*1.07,ht*.92),(rad*1.06,ht*.94)],band,M,30);r.ccyl(x,z,rad,h,h+ht)
    def sheet(x,z,rx,rz,ht,seed):   # something under a dust sheet
        qq=np.random.default_rng(seed);ph=qq.uniform(0,6.28,4)
        def f(a,b):
            t=a*2*pi;w=1+.05*sin(6*t+ph[0])*b+.04*sin(11*t+ph[1])*b;p=min(1,b*1.18);R_=(.18+.82*sin(p*pi/2)**.8) if b<.55 else 1.+.10*(b-.55)/.45;y=ht*(1-.10*b) if b<.5 else ht*.95*(1-(b-.5)/.5)
            return (x+rx*R_*w*cos(t),-(z+rz*R_*w*sin(t)),F+max(.01,y+.06*sin(4*t+ph[2])*(1-b))),(t*rx*.5,b*ht)
        T.of(CLOTH).grid(lambda a,b:f(a,b),34,14,srgb('#c8c6cc')*.9);r.cbox(x,z,rx*.86,rz*.86,F-.5,F+ht*.92)
    # wardrobe: the long way up to the beams
    r.box(1.2,-59.6,5.0,3.0,F,F+5.4,DARK*.9,bev=.08);r.box(1.2,-59.6,5.4,3.4,F+5.4,F+5.75,DARK,bev=.08)
    for s in(-1,1):r.box(1.2+s*1.18,-58.05,2.2,.14,F+.5,F+5.0,OAK*.6,solid=False,bev=.05);T.of(METAL).lathe([(0,0),(.12,.08),(0,.2)],GOLD*.8,mv(1.2+s*.24,57.95,F+2.8)@rot('x',pi/2),12)
    trunk(5.6,-59.8,F,.05,3.2,2.2,1.4,CRIM*.45);trunk(8.6,-60.4,F,-.1,2.8,2.,1.1,TEAL*.4) if False else None
    trunk(5.2,-60.0,F+1.75,.12,2.6,1.9,1.2,NAVY*1.1,lid=False);r.put('crate',4.6,-60.4,F+2.95,.1,.72)
    r.box(1.2,-55.6,1.3,5.4,F+5.75,F+5.9,PALE*.7,bev=.03)
    # around the west door
    trunk(-1.6,-37.2,F,.3,3.6,2.3,1.5,srgb('#5a4632'));case(-1.4,-37.3,F+1.9,.5,2.4,1.6,.7,CRIM*.6);hatbox(1.6,-36.0,F,1.0,1.1,PINK*.6,CREAM);hatbox(1.6,-36.0,F+1.1,.8,.9,TEAL*.6,GOLD)
    sheet(-3.2,-50.6,1.7,2.0,3.2,3);sheet(8.4,-38.0,2.2,1.3,2.4,5);sheet(15.6,-59.6,2.4,1.5,3.0,7);sheet(41.6,-59.4,1.8,1.8,3.6,9);sheet(24.6,-36.4,2.0,1.2,2.2,12)
    trunk(8.0,-47.6,F,.8,3.4,2.2,1.4,srgb('#47603f'));trunk(12.4,-52.2,F,-.35,3.0,2.0,1.4,srgb('#6b3b32'));case(12.2,-52.1,F+1.74,.1,2.2,1.5,.7,GOLD*.5);case(16.8,-43.4,F,1.1,2.6,1.7,.8,BLUE*.5);case(16.7,-43.5,F+.8,.8,2.2,1.5,.7,srgb('#7a5a3a'));hatbox(18.9,-54.6,F,1.1,1.2,GOLD*.55,CRIM)
    # rolled carpets, a frame or two, a bird cage, a globe, a gramophone
    for x,z,a,c in((4.8,-52.4,1.2,CRIM*.5),(5.6,-53.2,1.1,NAVY)):M=mv(x,-z,F+.55)@rot('z',a)@rot('y',pi/2)@mv(0,0,-3);T.of(CLOTH).cyl(.55,6.0,c,M,18,bev=.05);T.lathe([(.48,6.01),(.36,6.02),(.34,6.01)],CREAM*.5,M,18);T.lathe([(.24,6.01),(.12,6.02),(.1,6.01)],CREAM*.5,M,18);r.cbox(x,z,3.,.5,F,F+1.08,a)
    for x,z,a,w,h_,c in((21.8,-61.6,.0,3.6,2.8,TEAL*.35),(25.4,-61.8,.1,2.6,3.4,CRIM*.3),(11.2,-34.4,pi,3.0,2.4,GREEN*.3)):M=r.P(x,z,F,a)@rot('x',-.20);T.of(METAL);[T.box((X,0,h_/2),(.3,.2,h_+.3),GOLD*.55,M,bev=.05) for X in(-w/2,w/2)];[T.box((0,0,y),(w,.2,.3),GOLD*.55,M,bev=.05) for y in(.0+.15,h_)];T.of(CLOTH).box((0,.04,h_/2),(w-.2,.06,h_-.2),c,M,bev=.01);T.of(GLOSS).lathe([(0,0),(.6,.0),(.5,.03)],CREAM*.6,M@mv(0,-.0,h_*.55)@rot('x',pi/2),18);r.cbox(x,z,w/2,.4,F,F+h_,a)
    M=r.P(35.4,-60.4,F);T.of(METAL).lathe([(1.0,0),(1.05,.1),(1.0,.2)],GOLD*.5,M,24);[T.tube([(1.0*cos(a),1.0*sin(a),.1),(1.0*cos(a),1.0*sin(a),2.0),(.6*cos(a),.6*sin(a),2.7),(0,0,3.0)],.035,GOLD*.55,5,M) for a in np.linspace(0,2*pi,14,endpoint=False)];T.lathe([(1.0,1.4),(1.05,1.45),(1.0,1.5)],GOLD*.5,M,24);r.ccyl(35.4,-60.4,1.05,F,F+2.6)
    M=r.P(43.2,-52.6,F);T.of(WOOD).lathe([(.8,0),(.7,.15),(.16,.3),(.12,1.0)],DARK,M,20);T.of(GLOSS).lathe([(0,0),(.7,.15),(1.12,.7),(1.25,1.25),(1.12,1.8),(.7,2.35),(0,2.5)],SKY*.55,M@mv(0,0,.95)@rot('x',.4),28);[blob(T,(1.05*cos(a)*cos(b),1.05*sin(a)*cos(b),2.2+1.05*sin(b)),.42,GREEN*.4,k,.3,8,6,(1,1,1)) for k,(a,b) in enumerate(((.3,.2),(1.7,-.3),(3.1,.5),(4.4,.0),(5.4,-.5)))];r.ccyl(43.2,-52.6,1.15,F,F+3.4)
    # ---------------- the airfield: a chalked runway, planes folded out of the evening paper
    CH=W(.80)
    for i in range(9):r.box(21.4+i*2.2,-48,1.2,.18,F-.004,F+.012,CH,solid=False,bev=.002)
    for z in(-51.2,-44.8):r.box(30.4,z,21,.12,F-.004,F+.012,CH*.8,solid=False,bev=.002)
    for k,(x,z) in enumerate(((20.4,-50.2),(20.4,-49.4),(20.4,-46.6),(20.4,-45.8))):r.box(x,z,1.4,.3,F-.004,F+.012,CH,solid=False,bev=.002)
    T.of(CLOTH).lathe([(1.5,0),(1.62,.0)],CH,r.P(33.6,-48,F+.014),40,smooth=False)
    def paper(x,z,h,yaw,s,rx=0.,col=BONE):
        M=r.P(x,z,h,yaw)@rot('x',rx)@sc(s);N=(0,-1.5,.16);K=(0,1.25,.0);T.of(CLOTH)
        for S_ in(-1,1):P=[(.02*S_,-1.5,.30),(1.05*S_,1.25,.46),(.10*S_,1.25,.34)];Q_=[(0,-1.5,.30),(.10*S_,1.25,.34),(0,1.25,-.12)];[T.add(X,[[0,1,2],[2,1,0]],[[(0,0),(1,0),(1,1)],[(1,1),(1,0),(0,0)]],col*c) for X,c in((P,.95),(Q_,.72))]
    for x,z,a,s in((24.8,-46.2,-1.7,1.),(27.4,-50.0,-1.45,1.1),(38.2,-46.0,1.5,.9)):paper(x,z,F+.12,a,s)
    for i in range(14):x,z=q.uniform(20,42),q.uniform(-58,-38);r.box(x,z,.9,1.25,F,F+.02,BONE*q.uniform(.55,.85),yaw=q.uniform(0,3),k=CLOTH,solid=False,bev=.003)
    for i in range(6):r.box(39.8+.06*(i%2),-43.4,1.7,2.2,F+i*.2,F+i*.2+.19,BONE*q.uniform(.6,.85),yaw=.2+.05*i,k=CLOTH,solid=False,bev=.03)
    r.cbox(39.8,-43.4,.85,1.1,F,F+1.2,.2)
    # a control tower out of boxes, with a sock for the wind
    trunk(35.8,-54.4,F,.2,3.6,2.4,1.45,srgb('#3f4f66'));case(35.6,-54.3,F+1.85,.0,2.8,1.9,1.2,CRIM*.5);r.put('crate',35.6,-54.4,F+3.05,.3,.95);T.of(WOOD).cyl(.05,3.6,PALE,mv(38.4,55.4,F),8);T.of(CLOTH).lathe([(.42,0),(.40,.6),(.32,1.4),(.22,2.0),(.24,2.0),(.34,1.4),(.43,.6)],ORNG*.8,mv(38.4,55.4,F+3.5)@rot('z',.6)@rot('y',pi/2+.25),16)
    trunk(24.0,-41.0,F,-.2,3.4,2.2,1.4,srgb('#6a4a5a'));r.put('crate',42.6,-46.8,F,.2,1.15);r.put('crate',42.8,-45.2,F,-.1,1.);r.put('crate',42.7,-46.2,F+1.53,.5,.9);r.put('drum',29.0,-56.6,F,0,1.,CRIM);r.put('bigspool',21.2,-57.6,F,0,1.,BLUE);r.put('book',27.0,-39.2,F,.4,1.,NAVY*1.5);r.put('book',27.1,-39.1,F+.42,.1,.9,GOLD*.7)
    for n_,x,z,h,a,s,c in(('towels',-3.6,-57.6,F,.2,1.,SKY),('basket',10.2,-42.4,F,0,1.,None),('ball',7.2,-35.2,F,0,1.2,CRIM),('rings',14.8,-36.2,F,0,1.2,None),('block',18.6,-35.6,F,.4,1.,None),('block2',19.8,-36.0,F,-.1,1.,None),('plane',34.6,-37.4,F,.8,1.1,CRIM),('sockball',33.4,-59.6,F,1.,1.1,GOLD),('crate',28.0,-35.0,F,.2,1.,None),('crate',34.0,-34.8,F,-.1,1.1,None),('bookup',10.0,-61.8,F,0,1.2,CRIM*.7),('bookup',10.6,-61.8,F,.05,1.1,TEAL),('bookup',11.1,-61.7,F,-.05,1.15,GOLD*.6),('top',20.2,-40.2,F,0,1.,GOLD),('domino',-2.4,-46.4,F,.4,1.,None)):r.put(n_,x,z,h,a,s,c)
    # cobwebs in the corners of the beams
    for x in(1.,21.,41.):
        for s in(-1,1):
            for k in range(4):a=.12+.24*k;T.of(CLOTH).tube([(x+.1,48-s*6.6,BY-.75-1.9*sin(a*0+.1)*0),(x+.1+1.7*cos(a),48-s*(6.6-1.7*sin(a)*0),BY-.75-1.7*sin(a))],.012,W(.7),3)
    # lamps
    r.put('brazier',30.8,-52.8,F);r.put('brazier',36.6,-43.0,F);r.put('banner',31.0,-47.52,BY-.75,0) if False else None;r.put('banner',30.45,-44.6,BY-.7,pi/2);r.put('banner',30.45,-51.4,BY-.7,pi/2)
    r.put('lantern',1.0,-42.0,F+4.3);r.put('lantern',11.0,-48.0,F+4.9,sc_=.8)
    bulbs(r,[(-5.6,-42,8.4),(-1.0,-41.0,8.6),(1.0,-44.0,9.6),(6,-46.4,9.2),(11,-48.4,10.2)],2.6);bulbs(r,[(31.0,-39.6,10.4),(30.8,-35.6,8.2),(30.6,-33.3,7.9)],2.6)
    r.mark('camp',31,-48,F,id='field',name='The Paper Airfield',r=10.5)
    # ---------------- through the wall to the chimney
    r.box(30.6,-31.6,2.4,3.2,F-.36,F,OAK*.7,bev=.02);[r.box(30.6+s*1.32,-31.6,.26,3.0,F-.4,F+2.8,DARK,bev=.03) for s in(-1,1)];r.box(30.6,-31.6,2.9,3.0,F+2.55,F+2.85,DARK*.8,solid=False,bev=.03)
for f in(kitchen,rail,attic):f()
