"""What grows, stands and lies about in the three far places: the Needlewood, the Patchwork Fields and the Far Shore."""
from toys2 import *
STRAW,SAND_,MIST=srgb('#d9b45a'),srgb('#e2c794'),srgb('#4d6b58')
def keep(f):MADE.add(f.__name__);return f
# ================================================================ the Needlewood
@part([('c',0,0,.42,-1,14)])
def needle(g):   # a knitting needle, planted point down by somebody very large
    g.of(WOOD).lathe([(.20,-.6),(.30,.0),(.335,.6),(.33,6.5),(.31,13.2),(.30,13.5)],srgb('#b98f56'),None,14,us=.35)
    for z in(3.1,6.6,10.2):g.of(WOOD).lathe([(.325,z-.10),(.365,z-.05),(.365,z+.05),(.325,z+.10)],srgb('#8f6a3b'),None,14)
    g.of(GLOSS+T_).lathe(soft([(0,13.35),(.55,13.35),(.80,13.55),(.86,14.0),(.70,14.55),(.34,14.8),(0,14.85)]),ONE,None,20)
@part([('c',0,0,.42,-1,14)])
def needle2(g):   # one with the beginning of a jumper still on it
    needle(g);q=np.random.default_rng(4);g.of(CLOTH+T_)
    for k in range(9):
        z=8.6+.30*k;g.tube([((.47+.05*(j%2))*cos(j*pi/9),(.47+.05*(j%2))*sin(j*pi/9),z+.05*(j%2)) for j in range(18)],.135,ONE*(1 if k%2 else .78),6,closed=True)
    P=curve([(.45,0,8.6),(.85,.1,7.4),(.62,.35,6.0),(.95,.2,4.9),(.7,.0,4.2)],18);g.tube(P,.075,ONE*.9,6)
@part([('c',0,0,.62,-1,9)])
def fir(g):   # felt, cut with pinking shears
    q=np.random.default_rng(9);g.of(WOOD).lathe([(.62,-.6),(.46,.2),(.38,2.2),(.26,6.)],srgb('#5a4030'),None,10,us=.4);g.of(LEAF+T_)
    for k in range(7):
        t=k/6;R0=3.15*(1-t)**.85+.55;z0=1.7+1.42*k;n=22;H=2.15-.5*t;V=[(0,0,z0+H)];F=[];U=[]
        for j in range(n):a=j*2*pi/n+k*.4;r=R0*(1 if j%2 else .80)*(1+.05*sin(3*a+k));V.append((r*.52*cos(a),r*.52*sin(a),z0+H*.50));V.append((r*cos(a),r*sin(a),z0-.10*(j%2)-.16*sin(2*a+k)))
        for j in range(n):
            e=(j+1)%n;a,b,c,d=1+2*j,2+2*j,2+2*e,1+2*e;F+=[[0,a,d],[a,b,c,d]];U+=[[(0,1),(0,.5),(1,.5)],[(0,.5),(0,0),(1,0),(1,.5)]]
        c=ONE*(.62+.34*t);g.add(V,F,U,c,True);g.add(V,[f[::-1] for f in F],[w[::-1] for w in U],c*.35,True)
@part([('c',0,0,.40,-.5,4)])
def sapling(g):
    q=np.random.default_rng(3);g.of(WOOD).lathe([(.22,-.3),(.15,.8),(.08,2.6)],srgb('#5a4030'),None,8,us=.4);g.of(LEAF+T_)
    for k in range(4):
        t=k/3;R0=1.35*(1-t)**.85+.25;z0=.55+.78*k;n=14;H=1.2-.25*t;V=[(0,0,z0+H)];F=[];U=[]
        for j in range(n):a=j*2*pi/n+k*.4;r=R0*(1 if j%2 else .78);V.append((r*.52*cos(a),r*.52*sin(a),z0+H*.50));V.append((r*cos(a),r*sin(a),z0-.06*(j%2)))
        for j in range(n):
            e=(j+1)%n;a,b,c,d=1+2*j,2+2*j,2+2*e,1+2*e;F+=[[0,a,d],[a,b,c,d]];U+=[[(0,1),(0,.5),(1,.5)],[(0,.5),(0,0),(1,0),(1,.5)]]
        c=ONE*(.66+.34*t);g.add(V,F,U,c,True);g.add(V,[f[::-1] for f in F],[w[::-1] for w in U],c*.35,True)
@part([('b',0,0,3.1,.46,-.3,.92)])
def pencillog(g):   # a felled pencil, waiting to be sharpened
    g.of(GLOSS+T_).lathe([(.02,-3.1),(.46,-3.1),(.46,2.5),(.455,2.5)],ONE,mv(0,0,.42)@rot('y',pi/2),6,smooth=False);g.of(WOOD).lathe([(.45,2.5),(.17,3.35),(.165,3.35)],srgb('#e2bd86'),mv(0,0,.42)@rot('y',pi/2),12);g.of(GLOSS).lathe([(.165,3.35),(0,3.75)],INK,mv(0,0,.42)@rot('y',pi/2),10);g.lathe([(0,-3.12),(.15,-3.12)],INK,mv(0,0,.42)@rot('y',pi/2)@sc(1,1,1),10)
@part([('c',0,0,1.0,-.2,.9)])
def stump(g):
    g.of(WOOD);q=np.random.default_rng(5);n=22;P=[];F=[]
    g.lathe([(1.35,-.3),(1.05,.12),(.96,.5),(.93,.82),(.86,.90)],srgb('#6b4a33'),None,18,us=.4);g.lathe([(.86,.90),(0,.92)],srgb('#d0a56c'),None,18)
    for r in(.25,.48,.70):g.lathe([(r-.02,.915),(r,.925),(r+.02,.915)],srgb('#9a6f40'),None,18)
    g.of(LEAF);[broad(g,(1.0*cos(a),1.0*sin(a),.1),a,.7,.4,.8,LEAFG*.7,5) for a in(.4,2.5,4.4)]
@part([])
def cobweb(g):   # wool, strung in rings between two needles; 5 wide, hangs from 0 to 5 up
    g.of(CLOTH+T_);C=(0,0,2.6)
    A=[k*2*pi/9+.2 for k in range(9)];R1=[2.9+.4*sin(k*2.3) for k in range(9)]
    for a,r in zip(A,R1):g.tube([C,(r*cos(a),0,2.6+r*sin(a)*.9)],.035,ONE,4)
    for j in range(5):
        P=[]
        for k in range(9):
            r=(j+1)/5.4;a=A[k];b=A[(k+1)%9]+(2*pi if k==8 else 0);p=np.array((R1[k]*r*cos(a),0,2.6+R1[k]*r*sin(a)*.9));q=np.array((R1[(k+1)%9]*r*cos(b),0,2.6+R1[(k+1)%9]*r*sin(b)*.9));P+=[p,(p+q)/2*np.array((.90,1,1))+np.array((0,0,2.6*.10))]
        g.tube(P,.028,ONE*.9,4,closed=True)
# ================================================================ the Patchwork Fields
@part([('c',0,0,.12,0,3)],hide=.5)
def sunflower(g):
    stem(g,[(0,0,-.1),(.10,0,1.3),(.02,.03,2.6),(.06,-.10,3.55)],.085,LEAFG*.75)
    for z,a in((.7,.4),(1.2,2.8),(1.8,5.0),(2.4,1.4)):broad(g,(.06,0,z),a,1.05,.62,.6,LEAFG*u(.75,.95),6,.25,1.3)
    with g.push(mv(.06,-.16,3.6)@rot('x',1.02)):
        g.of(LEAF+T_)
        for k in range(22):petal(g,k*pi/11,.14+.16*(k%2),.40,.52,.24,.12,.12,ONE*(1 if k%2 else .84),4)
        g.of(LEAF).lathe([(0,-.16),(.30,-.12),(.44,.0)],LEAFG*.7,None,14);g.of(CLOTH).lathe(soft([(.46,-.02),(.47,.06),(.36,.13),(.14,.12),(0,.10)],1),srgb('#4a2c18'),None,20)
        for k in range(24):a=k*2.4;r=.085*math.sqrt(k+.4);blob(g,(r*cos(a),r*sin(a),.13-.1*r*r),.036,srgb('#7a4a22') if k%3 else GOLD*.7,k,0,5,3)
@part([],hide=.85)
def corn(g):   # rows of it, high enough for a bear
    q=np.random.default_rng(21)
    for i in range(4):
        x,y=[(-.42,-.3),(.40,-.22),(-.12,.42),(.5,.44)][i];h=q.uniform(2.5,3.1);g.of(LEAF).tube(curve([(x,y,-.1),(x+.03,y,h*.5),(x+q.uniform(-.15,.15),y+q.uniform(-.1,.1),h)],7),.045,srgb('#8f9a4a'),5)
        for k in range(6):broad(g,(x,y,.35+.38*k),k*2.4+i,q.uniform(.75,1.05),.17,1.0,srgb('#7f9440')*q.uniform(.75,1.15),6,.3,1.9)
        g.of(CLOTH);blob(g,(x+.10,y-.05,h*.62),.13,GOLD*1.1,i,.05,8,7,(1,1,2.1));g.of(LEAF)
        for k in range(5):a=k*1.26;blade(g,(x,y,h-.05),.5,.04,a,.9,STRAW*.95,3)
@part([('c',0,0,1.2,0,2.1)])
def hayroll(g):   # rolled up like a rug; stands on its edge, faces front
    g.of(CLOTH);M=mv(0,0,1.15)@rot('x',pi/2);q=np.random.default_rng(2);g.lathe([(0,-1.0),(1.08,-1.0),(1.18,-.90),(1.2,0),(1.18,.90),(1.08,1.0),(0,1.0)],STRAW*.92,M,28)
    for s in(-1,1):
        t=np.linspace(0,1,70);r=.10+.98*t;a=t*34;g.tube(np.stack([r*np.cos(a),np.full(70,s*1.01),1.15+r*np.sin(a)],1),.042,STRAW*.70,4)
    for y in(-.5,.5):g.tube([(1.215*cos(a),y,1.15+1.215*sin(a)) for a in np.linspace(0,2*pi,26,endpoint=False)],.035,CRIM*.8,5,closed=True)
    for k in range(46):a=q.uniform(0,2*pi);y=q.uniform(-.95,.95);p=np.array((1.19*cos(a),y,1.15+1.19*sin(a)));b=q.uniform(-.7,.7);g.tube([p,p+np.array((.10*cos(a)-.22*sin(a)*cos(b),.26*sin(b),.10*sin(a)+.22*cos(a)*cos(b)))],.014,STRAW*q.uniform(.8,1.25),3)
@part([('b',0,0,1.05,.62,0,1.0)])
def haybale(g):
    g.of(CLOTH);pillow(g,(0,0,.5),(2.1,1.24,1.0),STRAW*.92,9.,32,10);q=np.random.default_rng(6)
    for x in(-.55,.55):g.tube([(x,.635*c,.5+.515*s) for c,s in[(1,-.9),(1,.9),(.9,1),(-.9,1),(-1,.9),(-1,-.9)]],.035,CRIM*.8,5)
    for k in range(60):
        s=q.integers(0,3);a,b=q.uniform(-1,1,2);p=np.array([(a,-.62,.5+.45*b),(a,.62,.5+.45*b),(a,.6*b,1.0)][s]);d=np.array([q.uniform(-.2,.2),(-.08,.08,q.uniform(-.2,.2))[s],q.uniform(-.1,.14) if s<2 else .07]);g.tube([p,p+d],.014,STRAW*q.uniform(.75,1.3),3)
@part([('c',0,0,.95,0,1.15)])
def pincushion(g):   # a tomato, the kind you keep pins in
    q=np.random.default_rng(8);g.of(CLOTH+T_);n=8
    def f(a,b):t=a*2*pi;p=(b-.5)*pi;w=1-.10*abs(cos(n/2*t))**6*cos(p);R0=1.0*w;return np.array([R0*cos(t)*cos(p),R0*sin(t)*cos(p),.62+.60*sin(p)*(1-.12*cos(p)**8)-.10*max(0,sin(p))**9]),(t,p)
    g.grid(f,40,12,ONE,us=.6);g.of(LEAF)
    for k in range(6):broad(g,(0,0,1.14),k*pi/3,.66,.30,.12,LEAFG*.8,5,.2,1.6)
    g.of(CLOTH).tube([(0,0,1.10),(.02,0,1.32),(.10,.02,1.42)],.05,LEAFG*.6,5)
    for a,p,c in((.5,.75,CREAM),(2.2,.55,BLUE),(3.7,.9,GOLD),(5.1,.5,CREAM)):d=np.array((cos(a)*cos(p),sin(a)*cos(p),sin(p)));b=np.array((0,0,.62));g.of(METAL).tube([b+d*.7,b+d*1.42],.018,SILV if 'SILV' in globals() else ONE*.7,5);g.of(GLOSS);blob(g,b+d*1.44,.085,c,1,0,8,6)
@part([('c',0,0,.30,0,2.6)])
def scarecrow(g):   # button eyes, straw cuffs, somebody's old coat
    q=np.random.default_rng(14);g.of(WOOD);g.cyl(.075,2.0,OAK*.8,mv(0,.05,-.3),8);g.tube([(-1.02,0,1.32),(1.02,0,1.36)],.055,OAK*.75,7)
    g.of(CLOTH);C=srgb('#5b6f8c')
    g.lathe(soft([(.0,.52),(.42,.50),(.40,.9),(.33,1.36),(.20,1.52),(0,1.55)]),C,None,18)
    for s in(-1,1):g.tube(curve([(s*.18,0,1.38),(s*.55,0,1.36),(s*.92,0,1.33)],8),np.linspace(.20,.15,8),C*.95,10)
    for x,z in((.26,.9),(-.24,1.12)):g.box((x,-.37 if z<1 else -.33,z),(.20,.05,.20),CRIM if x>0 else GOLD,None,bev=.01)
    for s in(-1,1):
        for k in range(12):a=q.uniform(0,6.28);g.tube([(s*.94,0,1.33),(s*(1.12+.1*q.uniform()),.10*cos(a),1.33+.10*sin(a))],.012,STRAW*q.uniform(.8,1.3),3)
    for k in range(26):a=k*2.4;g.tube([(.36*cos(a),.36*sin(a),.56),(.46*cos(a),.46*sin(a),.28+.1*q.uniform())],.014,STRAW*q.uniform(.8,1.3),3)
    blob(g,(0,-.02,1.86),.34,srgb('#d9b98a'),2,.03,18,12,(1,.94,.96))
    for s in(-1,1):blob(g,(s*.27,0,2.10),.12,srgb('#cfae7e'),3,.03,10,7,(1,.6,1));g.of(GLOSS).lathe(soft([(0,0),(.055,0),(.055,.02),(0,.026)]),INK,mv(s*.13,-.325,1.93)@rot('x',pi/2),12);g.of(CLOTH)
    g.of(GLOSS);blob(g,(0,-.36,1.82),.05,INK,1,0,8,6,(1.2,.8,.8));g.of(CLOTH).tube(curve([(-.12,-.335,1.73),(0,-.35,1.69),(.12,-.335,1.73)],8),.012,INK,4)
    M=mv(0,.02,2.10)@rot('x',-.08);g.lathe(soft([(0,.0),(.66,-.03),(.68,.0),(.30,.05),(.27,.30),(.10,.36),(0,.36)],1),STRAW*.85,M,22);g.tube([(.29*cos(a),.29*sin(a),.09) for a in np.linspace(0,2*pi,16,endpoint=False)],.04,CRIM*.8,5,M,closed=True)
    for k in range(14):a=q.uniform(0,6.28);g.tube([(.20*cos(a),.20*sin(a),1.58),(.34*cos(a),.34*sin(a),1.50)],.012,STRAW,3)
@part([('b',0,0,1.7,.75,0,1.6)])
def cart(g):   # a barrow of apples and pincushions
    g.of(WOOD);g.box((0,0,.86),(3.0,1.4,.10),OAK,bev=.03)
    for s in(-1,1):g.box((0,s*.72,1.10),(3.0,.08,.42),CRIM*.8,bev=.03);g.box((s*1.5,0,1.10),(.08,1.4,.42),CRIM*.7,bev=.03);g.tube([(s*.62,-.62*1,0.05),(s*.62,-.62,.86)],.05,OAK*.7,6) if 0 else None
    for s in(-1,1):
        M=mv(-.75,s*.86,.55)@rot('x',pi/2);g.lathe([(.44,-.05),(.55,-.05),(.55,.05),(.44,.05),(.44,-.05)],DARK,M,20);[g.box((0,0,0),(.94,.07,.06),OAK*.8,M@rot('z',k*pi/3),bev=.01) for k in range(3)];g.of(GLOSS).cyl(.10,.16,GOLD,M@mv(0,0,-.08),10);g.of(WOOD);g.box((1.05,s*.55,.42),(.12,.12,.84),OAK*.7,bev=.02);g.box((2.05,s*.45,1.02),(1.2,.09,.10),OAK*.8,rot('y',.10),bev=.02)
    q=np.random.default_rng(3);g.of(GLOSS)
    for i in range(17):x=-1.2+.6*(i%5)+q.uniform(-.1,.1);y=-.45+.45*(i//5%3)+q.uniform(-.05,.05);blob(g,(x,y,1.22+(.34 if i>14 else 0)),.30,[CRIM,GREEN*1.3,GOLD][i%3],i,.02,10,7,(1,1,.9))
# ================================================================ the Far Shore
@part([])
def scallop(g):
    g.of(GLOSS+T_);n=22
    def f(a,b):t=(a-.5)*2.5;r=.62*b*(1+.045*cos(t*13));h=.24*math.sin(min(1,b*1.02)*pi*.62+.30)*(cos(t*.9))*(1+.12*cos(t*13)*b);return np.array([r*sin(t),-r*cos(t)+.3,max(0,h)]),(a*2,b)
    g.grid(f,n*2,6,ONE,us=1.);g.grid(lambda a,b:(f(1-a,b)[0]-np.array((0,0,.02)),(a,b)),n*2,6,ONE*.7,us=1.);g.box((0,.32,.06),(.34,.12,.08),ONE*.85,bev=.03)
@part([])
def starfish(g):
    g.of(CLOTH+T_);V=[(0,0,.17)];n=30;F=[];U=[]
    for j in range(n):a=j*2*pi/n;k=.5+.5*cos(5*a);r=.17+.42*k**1.6;V+=[(r*.55*cos(a),r*.55*sin(a),.115),(r*cos(a),r*sin(a),.0)]
    for j in range(n):e=(j+1)%n;F+=[[0,1+2*j,1+2*e],[1+2*j,2+2*j,2+2*e,1+2*e]];U+=[[(0,0),(1,0),(1,1)],[(0,0),(1,0),(1,1),(0,1)]]
    g.add(V,F,U,ONE,True)
    for i in range(5):
        for t in(.16,.27,.38):a=i*2*pi/5;blob(g,(t*cos(a),t*sin(a),.145-.16*t),.030,ONE*1.3,i,0,6,4)
@part([('c',0,0,.62,0,1.15)])
def sandpail(g):
    g.of(GLOSS+T_).lathe([(0,0),(.46,0),(.50,.04),(.64,1.02),(.69,1.05),(.69,1.13),(.62,1.14),(.60,1.05),(.52,.75),(0,.74)],ONE,None,28);g.of(CLOTH);blob(g,(0,0,.80),.57,SAND_,3,.07,16,8,(1,1,.45));g.of(METAL).tube(curve([(-.66,0,1.0),(-.62,-.45,1.35),(0,-.75,1.55),(.62,-.45,1.35),(.66,0,1.0)],16),.035,ONE*.75,6);g.of(GLOSS)
    for k in range(5):a=k*2*pi/5-pi/2;M=mv(.575*cos(a),.575*sin(a),.56)@rot('z',a+pi/2)@rot('x',-.13);P=[((.17 if i%2==0 else .075)*sin(i*pi/5),(.17 if i%2==0 else .075)*cos(i*pi/5)) for i in range(10)];g.prism(P[::-1],.02,CREAM,M@rot('x',pi/2)@mv(0,0,-.005),bev=.003)
@part([('c',0,0,.12,0,2)])
def spade(g):   # stuck in the sand
    M=rot('x',.10);g.of(WOOD).cyl(.075,1.75,PALE,M@mv(0,0,.55),10);g.of(GLOSS+T_).box((0,0,2.32),(.62,.16,.15),ONE,M,bev=.06);g.tube([(-.24,0,2.3),(0,0,2.02),(.24,0,2.3)],.05,ONE,6,M);g.prism([(-.34,.55),(-.36,.05),(-.22,-.45),(0,-.62),(.22,-.45),(.36,.05),(.34,.55)][::-1],.07,ONE,M@mv(0,.035,.35)@rot('x',pi/2),bev=.02)
@part([])
def buoy(g):   # a cork, on the line that says no further
    g.of(CLOTH).lathe(soft([(0,-.34),(.30,-.32),(.36,0),(.30,.32),(0,.34)]),srgb('#c79a62'),rot('y',pi/2),16);g.of(GLOSS+T_).lathe([(.365,-.12),(.385,-.08),(.385,.08),(.365,.12)],ONE,rot('y',pi/2),16)
@part([('c',0,0,.30,-1,3.2)])
def lollypost(g):   # an ice-lolly stick, driven in
    g.of(WOOD);P=[(-.28,-1.5),(.28,-1.5),(.28,2.9)]+[(.28*cos(a),2.9+.28*sin(a)) for a in np.linspace(.3,pi-.3,6)]+[(-.28,2.9)];g.prism(P,.13,PALE*1.02,mv(0,.065,0)@rot('x',pi/2),us=.4,bev=.03);g.of(CLOTH+T_)
    for k in range(3):g.tube([(.33*c,.13*s,2.0+.10*k) for c,s in((1,1),(-1,1),(-1,-1),(1,-1))],.05,ONE,5,closed=True)
@part([('b',0,0,.72,.80,0,1.1)])
def parasolbase(g):g.of(STONE).cyl(.7,.35,ONE*.7,None,20)
@part([('c',0,0,.16,0,5.2),('c',0,0,2.6,4.5,5.0)])
def parasol(g):   # the paper sort, from the top of a pudding
    g.of(WOOD).cyl(.085,5.6,PALE,mv(0,0,-.3),10);n=16;g.of(CLOTH+T_)
    for j in range(n):
        a,b=j*2*pi/n,(j+1)*2*pi/n;c=ONE if j%2 else CREAM*1.02;r=2.75
        def f(u_,v,a=a,b=b):t=a+(b-a)*u_;w=1-.035*sin(u_*pi)*v;return np.array([r*v*w*cos(t),r*v*w*sin(t),5.35-.95*v**1.35]),(u_,v)
        for col,rev in((c,False),(c*.62,True)):g.grid((lambda u_,v,f=f:f(1-u_,v)) if not rev else f,3,5,col,None,1.)
        g.of(WOOD).tube([(0,0,4.55),(1.5*cos(a),1.5*sin(a),4.93)],.022,PALE*.8,4);g.of(CLOTH+T_)
    g.of(WOOD);blob(g,(0,0,5.42),.13,PALE,1,0,8,6)
@part([('b',0,0,1.05,.92,0,1.7)])
def merlonsand(g):   # what comes out of a square bucket
    g.of(SOIL);C=SAND_*1.0;V=[(x*w,y*w*.88,z) for z,w in((0,1.05),(1.35,.90)) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))];F=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]];g.add(V,F,[[(0,0),(1,0),(1,1),(0,1)]]*5,C,False)
    for s in(-1,1):
        g.box((s*.60,-.0,1.52),(.52,1.5,.36),C,None,bev=.06)
@part([('c',0,0,.34,-.2,.34)])
def driftwood(g):
    P=curve([(-1.7,0,.12),(-.8,.18,.26),(.2,-.05,.22),(1.2,.15,.34),(1.9,.0,.62)],16);g.of(WOOD).tube(P,np.linspace(.26,.10,16),srgb('#b8a68e'),9);g.tube(curve([(.3,0,.25),(.6,-.5,.5),(.7,-.9,.95)],8),np.linspace(.12,.03,8),srgb('#b8a68e')*.95,7);g.tube(curve([(-.6,.1,.3),(-.8,.6,.45),(-1.2,.9,.8)],8),np.linspace(.10,.03,8),srgb('#b8a68e')*.9,7)
MADE.update(('needle','needle2','fir','sapling','sunflower','corn','scarecrow','parasol','cart','hayroll','haybale','pincushion','scallop','sandpail'))
@part([])
def stitch(g):   # one stitch, faces along the seam
    g.of(CLOTH+T_).tube([(0,-.42,-.05),(0,-.30,.045),(0,0,.075),(0,.30,.045),(0,.42,-.05)],[.05,.085,.09,.085,.05],ONE,6)
@part([])
def strawlay(g):   # a swathe trodden flat
    q=np.random.default_rng(5);g.of(CLOTH)
    for k in range(26):x=q.uniform(-.5,.5);y=q.uniform(-.7,.7);a=q.uniform(-.35,.35);l=q.uniform(.5,.9);g.tube([(x-l*.5*sin(a),y-l*.5*cos(a),.02),(x,y,.06),(x+l*.5*sin(a),y+l*.5*cos(a),.03)],.016,STRAW*q.uniform(.65,1.15),3)
