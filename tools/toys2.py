"""The other rooms' things, modelled again: luggage, post, linen, pots, stones, tins, sweets, Christmas. Same sizes as the plain ones they replace."""
import toys
from toys import *
tri=lambda x:abs((x+1)%2-1)
def sleeve(g,n,P,R,seg,sq=(1.,1.),up=(0,0,1),col=ONE,reps=1,sub=(0,0,1,1),M=None,flip=False):
    """a knitted tube: the picture goes round it and along it"""
    P=np.array(P,float);R=np.broadcast_to(np.array(R,float),(len(P),));T=np.gradient(P,axis=0);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];L/=L[-1];V=[];up=np.array(up,float)
    for p,t,r in zip(P,T,R):
        s=np.cross(t,up);s/=np.linalg.norm(s)+1e-9;u=np.cross(s,t);u/=np.linalg.norm(u)+1e-9;V+=[p+s*r*sq[0]*cos(a)+u*r*sq[1]*sin(a) for a in np.linspace(0,2*pi,seg,endpoint=False)]
    F=[];U=[]
    for i in range(len(P)-1):
        for k in range(seg):e=(k+1)%seg;a,b=[tri(x*2*reps/seg) for x in(k,k+1)];F.append([i*seg+k,(i+1)*seg+k,(i+1)*seg+e,i*seg+e][::-1]);U.append([uv(n,a,L[i],sub),uv(n,a,L[i+1],sub),uv(n,b,L[i+1],sub),uv(n,b,L[i],sub)][::-1])
    if flip:F,U=[f[::-1] for f in F],[u[::-1] for u in U]
    g.add(V,F,U,col,True,M)
def cush(g,c,size,n,nu,nv,pic,sc_,col=ONE,sag=0.,sw=(0,0,0)):
    """a cushion covered in printed cloth: the print is laid on from the side each patch faces"""
    H=np.array(size)/2;pw=lambda a:math.copysign(abs(a)**(2/n),a);V=[]
    for i in range(nu):
        for j in range(nv+1):t=(i+.5)/nu*2*pi;p=(j/nv-.5)*pi;v=np.array([pw(cos(t))*pw(cos(p)),pw(sin(t))*pw(cos(p)),pw(sin(p))]);x=v*H;x[2]-=sag*max(0,v[2])*(1-min(1,v[0]**2+v[1]**2));V.append(x+np.array(c))
    V=np.array(V);w=nv+1;F=[];U=[]
    for i in range(nu):
        for j in range(nv):
            f=[(i%nu)*w+j,((i+1)%nu)*w+j,((i+1)%nu)*w+j+1,(i%nu)*w+j+1];q=V[f];m=np.abs(np.cross(q[2]-q[0],q[3]-q[1]));a,b=((0,1) if m[2]>=max(m[0],m[1]) else (1,2) if m[0]>m[1] else (0,2));F.append(f);U.append([uv(pic,tri((x[a]+sw[a])/sc_),tri((x[b]+sw[b])/sc_)) for x in q])
    g.add(V,F,U,col,True)
def shape(g,P,h,top,side,uvf=None,r=.03,dome=0.,rings=(1.,.86,.5)):
    """a flat thing cut to an outline seen from its middle, with a soft edge: biscuits and slices"""
    P=np.array(P,float);n=len(P);V=[];N=[(1.,0),(1.,h*.15),(1.,h*.55)]
    lv=[(1.-r,0.),(1.,h*.22),(1.,h*.66),(1.-r*.6,h*.93)]+[(q*(1.-r*1.6),h+dome*(1-q*q)) for q in rings]
    for q,z in lv:V+=[(x*q,y*q,z) for x,y in P]
    V.append((0,0,h+dome));F=[];U=[];C=[];f=uvf or (lambda x,y:(x*.5,y*.5));pu=lambda v:f(v[0],v[1])
    for j in range(len(lv)-1):
        for k in range(n):q=[j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k];F.append(q);U.append([pu(V[i]) for i in q]);C.append(top if j>=3 else side)
    m=(len(lv)-1)*n
    for k in range(n):q=[m+k,m+(k+1)%n,len(V)-1];F.append(q);U.append([pu(V[i]) for i in q]);C.append(top)
    F.append(list(range(n))[::-1]);U.append([(0,0)]*n);C.append(side);multi(g,V,F,U,C)
def rays(circ,n=56,c=(0,0),fat=.02):
    """the outline of a bunch of overlapping circles, seen from c"""
    o=[]
    for t in np.linspace(0,2*pi,n,endpoint=False):
        d=np.array([cos(t),sin(t)]);b=0
        for x,y,r in circ:
            p=np.array([x-c[0],y-c[1]]);k=float(p@d);s=r*r-float(p@p)+k*k
            if s>0:b=max(b,k+math.sqrt(s))
        o.append(b)
    o=np.array(o);o=np.maximum(o,(np.roll(o,1)+np.roll(o,-1))/2-fat);return [(c[0]+b*cos(t),c[1]+b*sin(t)) for b,t in zip(o,np.linspace(0,2*pi,n,endpoint=False))]
def stone(g,c,sq,seed,n,col,moss=.0,flat=None,cuts=11,top=None,amp=.10,u=.55):
    """a split and weathered stone, with moss where the rain sits"""
    q=np.random.default_rng(seed);K=[(q.normal(size=3)*1.6,q.uniform(0,6.28),q.uniform(.5,1)) for _ in range(5)];D=[(q.normal(size=3)*5.2,q.uniform(0,6.28)) for _ in range(6)];sq=np.array(sq,float);E_=[]
    for _ in range(cuts):d=q.normal(size=3);d/=np.linalg.norm(d);E_.append((d,q.uniform(.74,.93)))
    t=np.tan(np.linspace(-1,1,n+1)*pi/4);ix={};V=[];F=[]
    def vert(d):
        k=tuple(np.round(d,4))
        if k in ix:return ix[k]
        d=d/np.linalg.norm(d);v=d*(1+amp*sum(w*sin(float(d@a)+o) for a,o,w in K)/2)
        for e,h in E_:
            x=float(v@e)-h
            if x>0:v=v-e*x*.90
        v=v*(1+.016*sum(sin(float(d@a)+o) for a,o in D)/2);v=v*sq
        if flat is not None and v[2]<flat:v[2]=flat+(v[2]-flat)*.05
        if top is not None and v[2]>top:v[2]=top+(v[2]-top)*.10
        ix[k]=len(V);V.append(v+np.array(c));return ix[k]
    for e1,e2,e3 in AX.values():
        e1,e2,e3=map(np.array,(e1,e2,e3))
        for i in range(n):
            for j in range(n):F.append([vert(e3+e1*t[a]+e2*t[b]) for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))])
    V=np.array(V);U=[];C=[];nz=lambda p:sum(sin(float(p@a)*.9/max(sq)+o) for a,o in D)/3
    for f in F:
        p=V[f];m=np.cross(p[2]-p[0],p[3]-p[1]);m/=np.linalg.norm(m)+1e-9;a,b=[(1,2),(0,2),(0,1)][int(np.argmax(np.abs(m)))];U.append([(x[a]*u,x[b]*u) for x in p]);e=(p.mean(0)-np.array(c));s=np.clip((m[2]-.45)*1.8+nz(e)*.45,0,1)*moss;k=1+.10*nz(e*1.7);C.append((STONE,np.array(col)*k*(1-s)+MOSS*1.15*s))
    multi(g,V,F,U,C)
GREY=srgb('#8d8a84')
# ---------------------------------------------------------------- stones
@toy
def rock(g):stone(g,(0,0,.22),(.94,.78,.50),11,8,GREY,.75,-.32)
@toy
def boulder(g):stone(g,(0,0,.72),(2.10,1.78,1.36),17,13,GREY*.95,.8,-1.0,14)
@toy
def step(g):stone(g,(0,0,-.10),(1.16,1.10,.42),9,8,srgb('#98948a'),.45,-.3,7,.19)
@toy
def cairn(g):
    z=0
    for k,s in enumerate((.56,.46,.36,.26,.16)):h=s*.56;stone(g,(.05*sin(k*2.3),.05*cos(k*1.7),z+h*.5),(s*1.12,s,h*.62),k+3,6,GREY*(.88+.12*(k*2%3)),.35,None,7,h*.46);z+=h*.98
@toy
def pebbles(g):
    for k,(x,y,s) in enumerate(((0,0,.2),(.34,.12,.14),(-.28,.22,.16),(.1,-.34,.11),(-.3,-.2,.09))):stone(g,(x,y,s*.38),(s*1.18,s,s*.62),k+20,4,[GREY,srgb('#a89684'),srgb('#77808a')][k%3],0,None,3,u=1.6)
# ---------------------------------------------------------------- pots
def terra(g,body,rim,soil,seg,M=None,reps=2):
    turn(g.of(PT),'terra',body,seg,ONE,M,reps);g.of(STONE+T_).lathe(soft(rim,1),W(1.02),M,seg)
    if soil:
        r,z=soil;g.of(SOIL).lathe([(r,z),(r*.55,z+.07),(0,z+.05)],W(.25),M,18);q=np.random.default_rng(3)
        for k in range(7):a=k*2.4;s=r*.05*q.uniform(.6,1.3);g.of(STONE);blob(g,(r*.75*q.uniform(.3,1)*cos(a),r*.75*q.uniform(.3,1)*sin(a),z+.055),s,W(.5),k,.05,6,4)
@toy
def flowerpot(g):terra(g,[(.80,.0),(.90,.02),(.95,.12),(1.09,.93),(1.23,1.78)],[(1.20,1.76),(1.38,1.77),(1.44,1.86),(1.45,2.04),(1.44,2.20),(1.36,2.30),(1.22,2.30),(1.17,2.18),(1.16,2.0)],(1.18,2.03),32)
@toy
def smallpot(g):terra(g,[(.48,0),(.53,.01),(.57,.07),(.65,.55),(.73,1.05)],[(.70,1.04),(.82,1.045),(.845,1.10),(.845,1.31),(.79,1.38),(.71,1.375),(.68,1.30),(.67,1.12)],(.69,1.14),24)
@toy
def potside(g):
    M=mv(0,2.0,1.42)@rot('x',pi/2);terra(g,[(0,0),(.80,.0),(.90,.03),(.96,.12),(1.09,1.45),(1.23,2.93)],[(1.20,2.90),(1.38,2.91),(1.44,3.0),(1.45,3.25),(1.44,3.48),(1.37,3.58),(1.22,3.58),(1.13,3.40),(1.08,2.9)],None,32,M);g.of(STONE+T_).lathe([(1.09,2.95),(.86,.22),(0,.20)],W(.55),M,28)
@toy
def pot(g):
    g.of(STONE+T_).lathe(soft([(0,0),(.60,0),(.62,.03),(.62,.14),(.60,.18),(.51,.24)],1),ONE,None,32);turn(g.of(PT),'terra',[(.51,.24),(.485,.50),(.465,.80),(.47,1.06)],32,ONE,None,2,(0,.25,1,1));g.of(STONE+T_).lathe(soft([(.46,1.05),(.52,1.10),(.59,1.17),(.61,1.24),(.60,1.42),(.56,1.60),(.46,1.63),(.41,1.56),(.40,1.0),(0,.9)],1),W(1.03),None,32)
# ---------------------------------------------------------------- post
@toy
def envelope(g):rbox(g,(0,0,.03),(1.02,.68,.05),.014,{'+z':(PAINT,ONE,'envelope')},(CLOTH,CREAM*.86),1);g.of(CLOTH).tube([(-.50,.10,.030),(-.50,.33,.030)],.004,CREAM*.6,3)
@toy
def note(g):leaf(g,'letter',.78,1.17,.07)
@toy
def ticket(g):
    f=lambda a,b:((a-.5)*.82,(b-.5)*.41,.016+.05*(2*a-1)**4*(a>.5)+.018*(2*a-1)**2);pan(g.of(PAINT),'ticket',f,8,2);g.of(CLOTH).grid(lambda a,b:((lambda p:(p[0],p[1],p[2]-.006))(f(1-a,b)),(a,b)),8,2,GOLD)
@toy
def album(g):
    for s in(-1,1):rbox(g,(s*.76,0,.045),(1.50,2.12,.07),.03,{},(CLOTH,CRIM*.55),1)
    z=lambda a:.085+.085*(1-abs(2*a-1))**.5*(abs(2*a-1)>.02)+.012;h=lambda a:.10+.075*sin(min(1,abs(2*a-1)*1.15)*pi)**.7
    pan(g.of(PAINT),'album',lambda a,b:((a-.5)*2.80,(b-.5)*1.94,h(a)),24,1)
    for s in(-1,1):pan(g,'pages',lambda a,b,s=s:((a-.5)*2.80*(-s),s*.97,.05+(h(a)-.05)*(b)),16,1);pan(g,'pages',lambda a,b,s=s:(s*1.40,(a-.5)*1.94*s,.05+(h(1.)-.05)*b))
    g.of(CLOTH).tube(curve([(0,-1.0,.10),(.04,-1.14,.05),(.02,-1.30,.02)],8),.018,CRIM,5)
# ---------------------------------------------------------------- luggage and linen
@toy
def suitcase(g):
    lt=(PT,ONE,'leather');rbox(g,(0,0,.55),(1.50,.58,1.04),.085,{'-y':(PT,ONE,'suit'),'+y':(PT,ONE,'suit'),'+x':lt,'-x':lt,'+z':lt},(CLOTH+T_,W(.8)),3);LT=srgb('#6a4327');D=.297
    for x in(-.53,.53):
        rbox(g,(x,0,.55),(.105,.625,1.085),.022,{},(CLOTH,LT),1);g.of(METAL)
        for y in(-1,1):g.box((x,y*.322,.80),(.17,.022,.14),GOLD*.9,bev=.008);g.box((x,y*.334,.80),(.08,.02,.075),LT,bev=.004);g.tube([(x,y*.345,.84),(x,y*.345,.745)],.010,GOLD,5)
    for x in(-.24,.24):g.of(METAL).box((x,-.305,.985),(.17,.03,.10),GOLD*.9,bev=.012);g.lathe(soft([(0,0),(.032,0),(.026,.02),(0,.024)]),GOLD*1.1,mv(x,-.318,.985)@rot('x',pi/2),10);g.box((x*.94,0,1.075),(.10,.13,.03),GOLD*.85,bev=.01)
    g.of(CLOTH).tube(curve([(-.225,0,1.07),(-.235,0,1.16),(-.16,0,1.245),(0,0,1.262),(.16,0,1.245),(.235,0,1.16),(.225,0,1.07)],16),.036,LT*.9,8);g.of(CLOTH).box((.36,-.33,.93),(.13,.012,.20),CREAM,mv(.36,-.33,.93)@rot('y',.25)@mv(-.36,.33,-.93),bev=.004)
@toy
def towels(g):
    q=np.random.default_rng(5);z=0;KN=lambda b0,b1:(PT,ONE,'knit',(0,b0,1,b1))
    def slab(z,h,skin,rest,k):M=mv(q.uniform(-.03,.03),q.uniform(-.025,.025),0)@rot('z',q.uniform(-.03,.03));rbox(g,(0,0,z+h/2),(2.22,1.78,h),h*.46,skin,rest,k,M)
    T1=(CLOTH+T_,ONE);T2=(CLOTH,CREAM)
    for h in(.17,.17):slab(z,h,{'-y':KN(.42,.52),'+y':KN(.42,.52),'+x':KN(.42,.52),'-x':KN(.42,.52)},T1,2);z+=h*.97
    for h in(.145,.145):slab(z,h,{},T2,2);z+=h*.97
    for h in(.18,.18):s=(PAINT,ONE,'quilt',(0,.25,1,.35));slab(z,h,{'-y':s,'+y':s,'+x':s,'-x':s},T2,2);z+=h*.97
    slab(z,.30,{'+z':(PT,ONE,'knit'),'-y':KN(.02,.15),'+y':KN(.02,.15),'+x':KN(.02,.15),'-x':KN(.02,.15)},T1,3)
@toy
def sockball(g):
    a=np.linspace(-pi/2,pi/2,15)
    with g.push(mv(0,0,.335)@sc(1.1,.92,.80)@rot('y',.35)):turn(g.of(PT),'knit',[(max(.0,.42*cos(t)),.42*sin(t)) for t in a],36,ONE,None,2);g.of(CLOTH+T_).tube(np.array([(.405*cos(t),.10+.03*sin(3*t),.405*sin(t)) for t in np.linspace(0,2*pi,30,endpoint=False)]),.050,W(.9),7,closed=True);g.of(CLOTH).tube(np.array([(.42*cos(t),.17+.03*sin(3*t),.39*sin(t)) for t in np.linspace(0,2*pi,30,endpoint=False)]),.040,CREAM,7,closed=True)
@toy
def sock(g):
    P=curve([(-.12,.60,.10),(-.08,.30,.10),(-.05,.02,.10),(.04,-.26,.10),(.26,-.40,.10),(.50,-.44,.095)],17);R=[.170]*4+[.165]*4+[.17,.185,.195,.185,.17,.165,.155,.12,.03];g.of(PT);sleeve(g,'knit',P,R,14,(1.12,.56),flip=True)
    g.of(CLOTH+T_);sleeve(g.of(PT),'knit',P[:4],[.188]*4,14,(1.14,.60),sub=(0,.40,1,.53),flip=True);g.of(CLOTH);k=13;g.tube(P[k:]*np.array([1,1,.62])+np.array([0,0,.036]),np.array(R[k:])*1.0+.012,CREAM,12) if 0 else None
    blob(g,(.47,-.432,.098),.150,CREAM,2,.0,14,8,(1.15,1.0,.60));blob(g,(.015,-.30,.098),.168,CREAM,2,.0,14,8,(.86,.86,.585))
@toy
def stocking(g):
    P=curve([(0,0,.02),(0,0,-.7),(-.01,0,-1.35),(-.03,0,-1.80),(.10,0,-2.16),(.46,0,-2.33),(.88,0,-2.30),(1.26,0,-2.22)],34);t=np.linspace(0,1,34);R=.335+.075*np.exp(-((t-.60)/.13)**2)+.02*np.exp(-((t-.82)/.12)**2);R=R*np.sqrt(np.clip(1-np.clip((t-.86)/.142,0,1)**2,.004,1))
    with g.push(sc(1,.72,1)):
        sleeve(g.of(PT),'knit',P[:20][::-1],R[:20][::-1],20,up=(0,1,0),reps=1);g.of(CLOTH+T_).tube(P[19:],R[19:],W(.93),20);k=26;g.of(CLOTH);g.tube(P[k:],R[k:]+.014,CREAM*.95,20);g.tube(P[k-1:k+1],R[k-1:k+1]+.024,CRIM,20);blob(g,(-.055,0,-1.96),.375,CREAM*.95,2,.0,20,12,(1,1.02,1))
        n=26;P2=[]
        for i in range(n):a=i*2*pi/n;P2+=[(.43*cos(a),.43*sin(a),0)]
        g.lathe(soft([(.30,-.36),(.43,-.34),(.475,-.24),(.475,.0),(.43,.10),(.33,.12),(.30,.02)]),CREAM,None,26)
        for i in range(n):a=i*2*pi/n;g.tube([(.472*cos(a),.472*sin(a),-.25),(.492*cos(a),.492*sin(a),-.12),(.470*cos(a),.470*sin(a),.01)],.030,CREAM*.93,4)
    g.of(CLOTH).tube([(-.2,.0,.08),(-.26,0,.24),(-.22,0,.36),(-.12,0,.36),(-.09,0,.24),(-.14,0,.08)],.03,CRIM,6)
# ---------------------------------------------------------------- little things
@toy
def thimble(g):
    turn(g.of(FOIL),'thimble',[(.274,.055),(.246,.10),(.222,.24),(.203,.40),(.188,.46),(.150,.503)],36,ONE,None,2);disc(g.of(FOIL),'thimble',.152,.503,dome=.020,seg=24,sub=(0,.3,.8,1));g.of(METAL).lathe(soft([(.24,0),(.272,.0),(.288,.018),(.288,.042),(.270,.058),(.25,.055)]),GOLD*.85,None,36)
@toy
def marble(g):
    g.of(GLOSS+T_);blob(g,(0,0,.15),.15,ONE,1,0,16,10)
    for k in range(3):a=np.linspace(-1.25,1.25,12);g.of(GLOSS).tube([(.1515*cos(t)*cos(t*1.5+k*2.09),.1515*cos(t)*sin(t*1.5+k*2.09),.15+.1515*sin(t)) for t in a],.006*np.cos(a*.95)+.001,[CREAM,GOLD,CREAM][k],4)
@toy
def die(g):
    d=lambda n:(PT,ONE,'die',((n-1)%3/3,1-((n-1)//3+1)/2,((n-1)%3+1)/3,1-((n-1)//3)/2));rbox(g,(0,0,.2),(.4,.4,.4),.062,dict(zip(('+z','-y','+x','+y','-x','-z'),map(d,(1,2,3,5,4,6)))),(GLOSS+T_,ONE),3)
@toy
def crayon(g):
    r=.09;M=mv(0,0,.09)@rot('z',-pi/2);pan(g.of(PT),'crayon',lambda a,b:((a-.5)*.86+.0,-r*cos(b*2*pi-pi/2),r*sin(b*2*pi-pi/2)),1,16,ONE,M@rot('x',0));g.of(GLOSS+T_)
    for s in(-1,1):g.lathe([(0,0),(.070,0),(.080,.008),(.084,.03)],W(.86),M@mv(.0+s*.465,0,0)@rot('y',-s*pi/2),16) if s<0 else g.lathe(soft([(.084,0),(.080,.03),(.072,.055),(.040,.17),(.030,.195),(0,.20)],1),W(.86),M@mv(.42,0,0)@rot('y',pi/2),16)
@toy
def matchbox(g):
    st=(PAINT,ONE,'match',(0,.02,1,.34));rbox(g,(0,0,.135),(1.0,.62,.27),.018,{'+z':(PAINT,ONE,'match',(0,.375,1,.985)),'-y':st,'+y':st,'-z':(PAINT,ONE,'match',(0,.375,1,.985))},(CLOTH,CREAM*.5),1);x=.44
    g.of(CLOTH);g.box((x,0,.045),(.62,.555,.03),BLUE*.8,bev=.004)
    for y in(-1,1):g.box((x,y*.27,.125),(.62,.02,.19),BLUE*.8,bev=.004)
    g.box((x+.30,0,.125),(.02,.555,.19),BLUE*.8,bev=.004)
    for k in range(7):M=mv(.52+.012*sin(k*3),-.21+.07*k,.10+.045*(k%2))@rot('z',.05*sin(k*4));g.of(WOOD).box((0,0,0),(.40,.034,.034),PALE,M,bev=.004);g.of(GLOSS);blob(g,(.52+.012*sin(k*3)+.19,-.21+.07*k,.10+.045*(k%2)),.030,CRIM,1,0,8,5,(1.4,1,1))
@toy
def jig(g):
    a=lambda x,y,b,n=9:[(x+.085*cos(b+t),y+.085*sin(b+t)) for t in np.linspace(-2.2,2.2,n)];o=lambda x,y,b,n=9:[(x+.085*cos(b+t),y+.085*sin(b+t)) for t in np.linspace(2.2,-2.2,n)]
    P=[(-.3,-.3),(-.06,-.3)]+o(0,-.235,pi/2)[::1]+[(.06,-.3),(.3,-.3),(.3,-.06)]+a(.37,0,0)+[(.3,.06),(.3,.3),(.06,.3)]+a(0,.37,pi/2)+[(-.06,.3),(-.3,.3)];g.of(CLOTH+T_).prism(P,.058,W(.8),bev=.006);f=lambda x,y:uv('t_meadow',.45+x*.8,.60+y*.8)
    I=[(x*.982,y*.982,.0605) for x,y in P];g.of(PAINT).add(I,[list(range(len(I)))],[[f(x,y) for x,y,z in I]],ONE,False)
@toy
def pencil(g):
    for k in range(6):
        a=k*pi/3;c0,c1=[(.142*cos(a+s*pi/6),.142*sin(a+s*pi/6)) for s in(-1,1)];t=PT if k%2==0 else GLOSS+T_;g.of(t);f=lambda u,v:(c0[0]+(c1[0]-c0[0])*v,c0[1]+(c1[1]-c0[1])*v,.36+2.34*u)
        if k%2==0:g.grid(lambda u,v:(f(u,1-v),uv('pencil',1-u,1-v)),2,1,ONE,us=1.)
        else:g.grid(lambda u,v:(f(u,1-v),(u,v)),1,1,W(.94))
    n=24;w=lambda k:2.70+.055*(abs(((k/n*6)%1)-.5)*2)**2*1.
    V=[];F=[]
    for k in range(n):
        a=k*2*pi/n;hx=.142*cos(pi/6)/cos(((a+pi/6)%(pi/3))-pi/6);V+=[(hx*cos(a),hx*sin(a),2.66),(.118*cos(a),.118*sin(a),2.765),(.047*cos(a),.047*sin(a),3.05)]
    for k in range(n):e=(k+1)%n;F+=[[k*3,e*3,e*3+1,k*3+1],[k*3+1,e*3+1,e*3+2,k*3+2]]
    g.of(WOOD).add(V,F,[[(V[i][0]*2+V[i][1],V[i][2]*.6) for i in f] for f in F],PALE*1.05,True);g.of(GLOSS+T_).lathe([(.047,3.05),(.012,3.185),(0,3.2)],W(.6),None,12)
    g.of(METAL).lathe([(.144,.18),(.156,.195),(.147,.21),(.156,.225),(.147,.24),(.147,.29),(.156,.305),(.147,.32),(.156,.335),(.144,.36)],GOLD,None,18);g.of(CLOTH).lathe(soft([(0,0),(.12,.0),(.14,.04),(.14,.18)],1),PINK,None,16)
@toy
def candle(g):
    g.of(METAL).lathe(soft([(0,.0),(.56,0),(.68,.05),(.72,.11),(.68,.125),(.58,.07),(.46,.055),(.44,.13),(.42,.13)],1),GOLD*.75,None,32);g.tube(np.array([(.80+.13*cos(a),.045*sin(a)*0,.14+.12*sin(a)) for a in np.linspace(0,2*pi,16,endpoint=False)]),.026,GOLD*.75,6,closed=True);q=np.random.default_rng(4);g.of(CLOTH+T_)
    for (a,b,k) in((.08,.45,.86),(.45,.75,.98),(.75,.965,1.12)):g.lathe([(.40+.006*sin(z*9),z) for z in np.linspace(a,b,4)],W(k),None,28)
    g.lathe(soft([(.40,.96),(.405,1.0),(.375,1.035),(.30,1.0),(.16,.955),(0,.95)],1),W(1.25),None,28)
    for k in range(8):
        a=k*.785+q.uniform(-.2,.2);h=q.uniform(.15,.72);g.tube([(.385*cos(a),.385*sin(a),1.02),(.412*cos(a),.412*sin(a),.97),(.418*cos(a),.418*sin(a),1.0-h*.6),(.420*cos(a),.420*sin(a),1.0-h),(.412*cos(a),.412*sin(a),.965-h)],[.03,.045,.036,.058,.012],W(1.08-.18*h),7)
        if k%3==0:blob(g,(.52*cos(a),.52*sin(a),.085),.07,W(.95),k,.1,8,5,(1.2,1.2,.45))
    g.of(WOOD).tube([(0,0,.94),(.005,0,1.03),(.018,0,1.10)],.017,W(.04),5);g.of(EMIT).lathe([(0,1.07),(.032,1.11),(.034,1.16),(.014,1.23),(0,1.27)],np.array([1.,.55,.18])*3.0,None,10)
# ---------------------------------------------------------------- bath and laundry
@toy
def bottle(g):
    g.of(GLOSS+T_).lathe([(0,.02),(.60,.02),(.70,.0),(.735,.03),(.75,.10),(.74,.20),(.735,.40),(.735,1.60),(.745,1.80),(.725,1.95),(.67,2.10),(.55,2.23),(.41,2.32),(.32,2.40),(.285,2.50),(.28,2.62)],ONE,None,36);g.of(GLOSS).lathe(soft([(.30,2.46),(.345,2.48),(.35,2.54),(.30,2.56)]),CREAM*.9,None,24)
    for k in range(20):a=k*pi/10;g.tube([(.335*cos(a),.335*sin(a),2.58),(.335*cos(a),.335*sin(a),2.90)],.030,CREAM,4)
    g.lathe(soft([(.335,2.56),(.35,2.60),(.35,2.88),(.34,2.96),(.28,3.0),(0,3.0)],1),CREAM,None,24)
    for a0,n in((-pi/2,'l_bubble'),(pi/2,'l_bubble')):pan(g.of(PAINT),n,lambda a,b:(.756*cos(a0+(a-.5)*1.75),.756*sin(a0+(a-.5)*1.75),.40+1.26*b),12,1)
@toy
def soap(g):rbox(g,(0,0,.31),(1.94,1.28,.62),.22,{'+z':(PT,ONE,'soap'),'-z':(PT,ONE,'soap')},(GLOSS+T_,W(.97)),4)
@toy
def bucket(g):
    Z=W(.42);g.of(METAL).lathe([(0,.03),(.70,.03),(.76,0),(.80,.01),(.815,.05),(.80,.10)],Z,None,36);g.lathe([(.80,.10),(.84,.40),(.865,.60),(.885,.62),(.89,.66),(.875,.69),(.91,1.0),(.945,1.26),(.965,1.28),(.97,1.32),(.955,1.35),(1.0,1.64)],Z*1.05,None,36);g.lathe(soft([(1.0,1.62),(1.055,1.64),(1.065,1.70),(1.03,1.745),(.98,1.72),(.965,1.65)],1),Z*1.1,None,36);g.lathe([(.965,1.66),(.78,.16),(0,.13)],Z*.75,None,36)
    for s in(-1,1):g.box((s*1.005,0,1.50),(.05,.34,.30),Z,rot('y',0),bev=.02);g.lathe(soft([(0,0),(.05,0),(.045,.03),(0,.035)]),Z*1.3,mv(s*1.03,0,1.42)@rot('y',s*pi/2),10);g.tube(np.array([(s*(1.05),.075*cos(a),1.56+.075*sin(a)) for a in np.linspace(0,2*pi,10,endpoint=False)]),.024,Z,5,closed=True)
    g.tube(curve([(1.05,0,1.58),(1.0,0,1.9),(.72,0,2.28),(0,0,2.5),(-.72,0,2.28),(-1.0,0,1.9),(-1.05,0,1.58)],26),.032,Z*.85,6);g.of(WOOD).lathe(soft([(.035,-.32),(.07,-.31),(.09,-.2),(.095,0),(.09,.2),(.07,.31),(.035,.32)],1),CRIM*.7,mv(0,0,2.5)@rot('y',pi/2),14)
@toy
def duck(g):
    def f(a,b):
        t=a*2*pi;p=(b-.5)*pi;x,y,z=cos(t)*cos(p),sin(t)*cos(p),sin(p);tl=max(0,y)**2.2;w=1-.42*max(0,y)**1.5;fl=max(z,-.55);return np.array([.60*x*w,.10+.80*y*(1+.06*tl),.31+.40*fl+.42*tl*(1 if z>-.3 else .6)-.05*(1-abs(y))*max(0,z)]),(a,b)
    g.of(GLOSS+T_).grid(f,28,16,ONE,us=1.);g.lathe(soft([(.36,.44),(.29,.60),(.30,.72)]),ONE,mv(0,-.36,0)@rot('x',-.12)@mv(0,0,.02),24);blob(g,(0,-.40,.90),.37,ONE,1,0,24,14,(1,1.02,.98));g.tube(curve([(0,-.40,1.24),(.0,-.36,1.33),(.02,-.27,1.36)],7),[.05,.045,.04,.034,.026,.018,.005],ONE,6)
    for s in(-1,1):
        blob(g,(s*.55,.17,.42),.32,W(.93),2,.0,16,9,(.26,1.15,.66))
        for k in range(3):g.tube(curve([(s*(.632-.01*k),.05+.13*k,.47-.045*k),(s*.640,.24+.09*k,.40-.03*k),(s*.60,.40+.05*k,.47-.02*k)],7),.014,W(.72),4)
        g.of(GLOSS);blob(g,(s*.185,-.685,.99),.072,CREAM,1,0,12,8,(1,.55,1.15));blob(g,(s*.182,-.712,.99),.050,W(.015),1,0,10,7,(1,.55,1.15));blob(g,(s*.170,-.738,1.015),.014,W(.95),1,0,6,4);blob(g,(s*.27,-.63,.84),.055,PINK,1,0,10,6,(1,.45,.7));g.of(GLOSS+T_)
    g.of(GLOSS);blob(g,(0,-.78,.875),.19,ORNG,1,0,18,9,(1.15,1.05,.30));blob(g,(0,-.74,.815),.155,ORNG*.75,1,0,16,8,(1.05,1.0,.26))
    for s in(-1,1):blob(g,(s*.045,-.90,.918),.011,DARK*.5,1,0,5,3)
# ---------------------------------------------------------------- furniture and forts
@toy
def sandbag(g):
    B=srgb('#b39a6e');g.of(CLOTH);pillow(g,(0,0,.205),(1.28,.76,.43),B,2.9,26,10,.04)
    for s in(-1,1):pillow(g,(s*.635,0,.20),(.10,.56,.12),B*.88,3.,14,6)
    P=np.array([(-.60,0,.27),(-.40,.0,.355),(0,0,.385),(.40,0,.355),(.60,0,.27)]);C=curve(P,22);g.tube(C+np.array([0,.01,.008]),.012,B*.6,4)
    for k in range(1,21,2):p=C[k];g.tube([p+(0,-.045,.006),p+(0,0,.024),p+(0,.045,.006)],.009,CRIM*.8,4)
@toy
def dummy(g):
    S_=srgb('#c0a06c');g.of(WOOD).lathe(soft([(0,0),(.58,0),(.60,.03),(.60,.10),(.54,.15),(.20,.19),(0,.19)],1),DARK,None,28);g.cyl(.085,2.0,OAK,mv(0,0,.12),12);g.lathe(soft([(.06,-.86),(.075,-.80),(.075,.80),(.06,.86)],1),OAK*.9,mv(0,0,1.35)@rot('y',pi/2),12);g.of(CLOTH)
    blob(g,(0,0,1.18),.44,S_,4,.05,26,16,(1,.82,1.18));blob(g,(0,-.01,2.0),.37,S_*1.05,6,.03,26,16,(1.04,.96,.96));blob(g,(0,-.31,1.90),.15,S_*1.18,2,.0,16,9,(1.15,.75,.85))
    for s in(-1,1):
        blob(g,(s*.27,.02,2.27),.135,S_,s+4,.03,14,9,(1,.6,1));blob(g,(s*.27,-.055,2.27),.082,S_*1.2,1,0,12,7,(1,.35,1));blob(g,(s*.82,0,1.35),.175,S_*.92,s+8,.05,16,10)
        g.of(METAL).lathe(soft([(0,.0),(.075,0),(.078,.022),(.05,.030),(0,.022)]),[W(.03),CRIM][s>0],mv(s*.135,-.335,2.05)@rot('x',pi/2+.05),16);g.of(CLOTH)
        for a in(.6,-.6):g.tube([(s*.135-.035,-.372,2.05-.035*math.copysign(1,a)),(s*.135+.035,-.372,2.05+.035*math.copysign(1,a))],.007,CREAM,4)
        g.tube(np.array([(s*.66,.10*cos(t),1.35+.10*sin(t)) for t in np.linspace(0,2*pi,12,endpoint=False)]),.022,CRIM*.8,5,closed=True)
    blob(g,(0,-.415,1.945),.045,W(.03),1,0,10,6,(1.3,.7,.9));g.tube(curve([(-.09,-.40,1.86),(-.04,-.43,1.835),(0,-.43,1.86),(.04,-.43,1.835),(.09,-.40,1.86)],12),.011,INK,4)
    g.tube(curve([(0,-.36,1.66),(0,-.30,2.0-.0),(0,-.22,2.33)],3)*0+np.array([(0,-.02,2.36),(0,.10,2.35),(0,.2,2.3)]),.008,S_*.5,4);pan(g.of(PAINT),'head',lambda a,b:(lambda x,z:(x,-.30-.078*(1-(x/.44)**2-(z/.52)**2)**.5*1.0-.0,1.17+z))((a-.5)*.60,(b-.5)*.60),1,1) if 0 else None
    n=26;V=[(0,-.408,1.18)];U0=[uv('head',.5,.5)]
    for r in(.10,.20,.28):
        for k in range(n):t=k*2*pi/n;x,z=r*cos(t),r*sin(t);V.append((x,-.372*math.sqrt(max(.05,1-(x/.47)**2-(z/.55)**2))-.034,1.18+z));U0.append(uv('head',.5+.5*r/.28*cos(t),.5+.5*r/.28*sin(t)))
    F=[[0,1+k,1+(k+1)%n] for k in range(n)]+[[1+j*n+k,1+j*n+n+k,1+j*n+n+(k+1)%n,1+j*n+(k+1)%n] for j in range(2) for k in range(n)];g.of(PAINT).add(V,F,[[U0[i] for i in f] for f in F],ONE,True);g.of(CLOTH)
    for z,r in((.80,.30),(1.62,.27)):g.tube(ring(18,r,z)*np.array([1,.86,1]),.034,CRIM*.8,6,closed=True)
    q=np.random.default_rng(3)
    for k in range(16):a=q.uniform(0,6.28);h=q.uniform(.45,.60);g.tube([(.12*cos(a),.12*sin(a),.74),(.20*cos(a),.20*sin(a),.66),(q.uniform(.24,.36)*cos(a),q.uniform(.24,.36)*sin(a),h)],[.016,.012,.004],GOLD*q.uniform(.6,.95),3)
@toy
def sofa(g):
    FL=1.9;g.of(PT);cush(g,(0,0,.60),(3.5,1.95,.58),9.,40,12,'floral',FL,W(.94));cush(g,(0,.75,1.52),(3.6,.56,1.80),7.,40,16,'floral',FL)
    for x in(-1.7,1.7):
        cush(g,(x,0,.98),(.50,2.05,1.12),5.,30,16,'floral',FL,W(.95),sw=(.4,.3,.2));g.of(CLOTH+T_)
        g.tube(np.array([(x+math.copysign(abs(cos(t))**.42,cos(t))*.222,-1.005,.98+math.copysign(abs(sin(t))**.42,sin(t))*.50) for t in np.linspace(0,2*pi,30,endpoint=False)]),.022,W(.62),5,closed=True);g.of(PT)
    for x in(-.73,.73):cush(g,(x,-.12,1.0),(1.42,1.55,.34),5.,32,12,'floral',FL,W(1.02),-.03,(.6,.2,0));cush(g,(x,.44,1.72),(1.40,.34,1.12),4.5,28,14,'floral',FL,W(.98),0,(.3,0,.5))
    with g.push(mv(-1.05,-.02,1.42)@rot('z',.35)@rot('x',-.35)):g.of(PAINT);cush(g,(0,0,0),(.78,.24,.74),3.6,24,12,'quilt',.80,sw=(.4,0,.37))
    g.of(WOOD)
    for x in(-1.55,1.55):
        for y in(-.78,.78):g.lathe(soft([(0,0),(.075,0),(.085,.03),(.11,.16),(.14,.24),(.12,.30),(.12,.36)],1),DARK,mv(x,y,0),18)
_table=PARTS['roundtable'];
@toy
def roundtable(g):
    o=_table[0];n=0;g.of(WOOD).lathe(soft([(0,0),(.68,0),(.74,.05),(.70,.11),(.40,.17),(.24,.28),(.15,.45),(.24,.68),(.25,.90),(.14,1.10),(.16,1.24),(.32,1.42),(.32,1.46)],1),DARK,None,30);g.lathe(soft([(0,1.46),(1.50,1.46),(1.60,1.48),(1.645,1.53),(1.63,1.59),(1.58,1.615),(1.3,1.62)],1),RED,None,52)
    N=52;f=lambda a:1.18+.05*cos(a*13);V=[(0,0,1.628)];U0=[uv('floral',.5,.5)]
    for q in(.5,.97,1.):
        for k in range(N):a=k*2*pi/N;r=q*f(a);V.append((r*cos(a),r*sin(a),1.628-(.006 if q==1. else 0)));U0.append(uv('floral',.5+.48*q*cos(a),.5+.48*q*sin(a)))
    F=[[0,1+k,1+(k+1)%N] for k in range(N)]+[[1+j*N+k,1+j*N+N+k,1+j*N+N+(k+1)%N,1+j*N+(k+1)%N] for j in range(2) for k in range(N)];g.of(PAINT).add(V,F,[[U0[i] for i in f_] for f_ in F],W(.95),True)
    c=mv(.2,.1,1.65);K=lambda P:soft(P,1);g.of(GLOSS);body=K([(0,0),(.24,0),(.27,.045),(.40,.15),(.455,.29),(.42,.44),(.29,.55),(.235,.575),(.235,.60),(0,.60)]);g.lathe(body,MINT,c,30);g.lathe([(.452,.235),(.468,.262),(.470,.29),(.468,.318),(.452,.345)],CREAM,c,30)
    for k in range(9):a=k*2*pi/9;dotm=c@mv(.471*cos(a),.471*sin(a),.29);blob(g,tuple(dotm[:3,3]),.024,CRIM,1,0,7,5)
    g.lathe(K([(.255,.585),(.262,.61),(.20,.665),(.08,.70),(.035,.715),(.045,.74),(.085,.775),(.07,.83),(0,.85)]),MINT*.92,c,24)
    with g.push(c):t=np.linspace(0,1,12);P=curve([(.36,0,.20),(.56,0,.25),(.66,0,.42),(.72,0,.56),(.80,0,.61)],12);g.tube(P,.085-.043*t**.7+.012*np.clip(t-.85,0,1)*6,MINT,10);g.tube(curve([(-.36,0,.45),(-.55,0,.53),(-.70,0,.42),(-.66,0,.24),(-.50,0,.13),(-.38,0,.15)],16),.042,CREAM,8)
    for x,y,a in((.78,-.82,.5),(-.10,1.08,2.4)):
        m=mv(x,y,1.635)@rot('z',a);g.lathe(K([(0,.012),(.14,.012),(.26,.05),(.275,.058),(.26,.036),(.15,0),(0,0)]),CREAM,m,24);g.lathe(K([(0,.03),(.08,.03),(.09,.045),(.145,.10),(.17,.20),(.175,.23),(.16,.225),(.14,.18)]),MINT,m,20);g.lathe([(.152,.185),(0,.186)],srgb('#6b3a1c'),m,16)
        with g.push(m):g.tube(curve([(.155,0,.20),(.23,0,.20),(.245,0,.13),(.19,0,.09),(.135,0,.09)],9),.018,CREAM,6)
    m=mv(-.62,-.55,1.635);g.lathe(K([(0,.012),(.20,.012),(.33,.045),(.34,.055),(.20,0),(0,0)]),CREAM,m,26)
    for k,(x,y) in enumerate(((-.10,-.05),(.10,-.02),(0,.10))):g.of(CLOTH).lathe(K([(0,0),(.08,0),(.09,.02),(.085,.04),(0,.045)]),srgb('#c98a44'),m@mv(x,y,.03+.02*(k==2)),14);g.of(GLOSS);blob(g,(x-.62,y-.55,1.635+.075+.02*(k==2)),.022,CRIM,1,0,6,4)
@toy
def chair(g):
    g.of(WOOD+T_)
    for x in(-.5,.5):
        g.lathe(soft([(.045,0),(.065,.03),(.075,.12),(.05,.20),(.058,.24),(.082,.50),(.05,.72),(.075,.76),(.08,1.0)],1),ONE,mv(x,-.5,0),14);g.lathe(soft([(.045,0),(.065,.03),(.075,.12),(.05,.20),(.058,.24),(.082,.50),(.05,.72),(.075,.76),(.075,1.10),(.055,1.30),(.066,1.75),(.055,2.25),(.045,2.32),(.05,2.35),(.095,2.39),(.10,2.47),(.05,2.55),(0,2.565)],1),ONE,mv(x,.5,0),14)
        g.lathe([(.032,-.5),(.045,-.2),(.045,.2),(.032,.5)],W(.9),mv(x,0,.42)@rot('x',pi/2),8);g.of(METAL).lathe([(.078,.0),(.085,.015),(.078,.03)],GOLD*.8,mv(x,-.5,.745),14);g.of(WOOD+T_)
    g.lathe([(.032,-.5),(.045,-.2),(.045,.2),(.032,.5)],W(.9),mv(0,-.5,.34)@rot('y',pi/2),8);rbox(g,(0,0,1.05),(1.22,1.22,.13),.045,{},(WOOD+T_,ONE),2)
    P=[(-.5,2.02),(.5,2.02),(.5,2.18),(.34,2.24),(.18,2.33),(0,2.36),(-.18,2.33),(-.34,2.24),(-.5,2.18)];g.of(WOOD+T_).prism(P,.075,ONE,mv(0,.538,0)@rot('x',pi/2),bev=.02);rbox(g,(0,.5,1.48),(.98,.065,.13),.025,{},(WOOD+T_,ONE),1)
    for x in(-.25,.25):g.lathe(soft([(.025,1.52),(.045,1.62),(.03,1.76),(.045,1.90),(.025,2.04)],1),ONE,mv(x,.5,0),8)
    rbox(g,(0,.5,1.78),(.24,.05,.52),.02,{'-y':(PT,W(1.1),'b_heart',(.14,.0,.86,1.)),'+y':(PT,W(1.1),'b_heart',(.14,.0,.86,1.))},(WOOD+T_,ONE),1)
    g.of(PAINT);cush(g,(0,-.02,1.165),(1.10,1.08,.17),4.,28,10,'quilt',1.1,sw=(.55,.55,0));g.of(CLOTH)
    for x in(-1,1):g.tube(curve([(x*.44,.46,1.16),(x*.50,.56,1.20),(x*.52,.60,1.05),(x*.56,.62,.86)],8),.018,CRIM,5)
# ---------------------------------------------------------------- things to eat
@toy
def biscuit(g):
    O=rays([(0,.30,.235),(0,-.08,.215),(0,-.22,.20),(-.20,.485,.10),(.20,.485,.10),(-.285,.02,.115),(.285,.02,.115),(-.155,-.42,.125),(.155,-.42,.125)],60,(0,.0),.035);c=srgb('#a35f28')
    shape(g,O,.095,(PAINT,ONE),(CLOTH,c),lambda x,y:uv('biscuit',.5+x/1.16,.5+(y-.03)/1.16),.05,.012)
@toy
def bread(g):
    O=[]
    for t in np.linspace(0,2*pi,56,endpoint=False):
        x=math.copysign(abs(cos(t))**.42,cos(t))*1.10;y=math.copysign(abs(sin(t))**.42,sin(t))*1.08;y=y+.06*(y>0)*(1-abs(abs(x)-.55)/.55) if y>.6 else y;x=x*(1.06 if y>.55 else 1.);O.append((x,y))
    shape(g,O,.285,(CLOTH,srgb('#f0dcb0')),(GLOSS,srgb('#a4672c')),None,.03,.02,(1.,.9,.6));q=np.random.default_rng(8);g.of(CLOTH)
    for k in range(26):a=q.uniform(0,6.28);r=q.uniform(.1,.95);g.lathe([(0,.0),(q.uniform(.015,.05),.002),(0,.004)],srgb('#cfae78'),mv(r*cos(a)*.98,r*sin(a)*.95,.288+.02*(1-r*r)),7)
@toy
def apple(g):
    n=30;m=16
    def f(a,b):
        t=a*2*pi;p=b*pi;r=.76*sin(p)**.86*(1-.10*(b<.32)*(1-b/.32))*(1+.035*cos(5*t)*max(0,.55-b)*2);z=.60-.60*cos(p)-.0;z=z+.10*math.exp(-(p/.35)**2)-.24*math.exp(-((pi-p)/.42)**2)+(.05*cos(5*t)*max(0,.35-b)*2);r=r*(1.03 if b>.45 else 1.);return (r*cos(t),r*sin(t),z),(a*2,b)
    g.of(GLOSS+T_).grid(f,n,m,ONE,us=1.);g.of(WOOD).tube(curve([(0,0,.93),(.02,0,1.18),(.10,0,1.42),(.13,.0,1.46)],9),[.028]*6+[.034,.045,.040],DARK*.5,6);g.of(LEAF);broad(g,(.05,0,1.26),.5,.72,.36,.5,LEAFG,8,m=4)
    g.of(GLOSS);q=np.random.default_rng(2)
    for k in range(16):a=q.uniform(0,6.28);b=q.uniform(.35,.8);p=np.array(f(a/6.2832,b)[0]);g.lathe([(0,0),(.012,.001),(0,.003)],CREAM,mv(*(p*np.array([1.002,1.002,1])))@rot('z',a)@rot('y',b*pi if b<.5 else b*pi),5)
@toy
def cake(g):
    g.of(GLOSS).lathe(soft([(0,.0),(.30,0),(.34,.02),(.52,.045),(.625,.085),(.62,.10),(.46,.075),(0,.07)],1),CREAM,None,36);g.lathe([(.612,.089),(.622,.094),(.612,.099)],CRIM,None,36)
    turn(g.of(PAINT),'icing',[(.452,.075),(.455,.20),(.455,.34),(.450,.455)],40,ONE,None,2);C_=srgb('#e58a9c');g.of(GLOSS).lathe(soft([(.449,.44),(.452,.475),(.42,.50),(.30,.505),(0,.505)],1),C_,None,40)
    for k in range(10):
        a=k*2*pi/10;x,y=.345*cos(a),.345*sin(a);g.lathe(soft([(0,.0),(.075,0),(.082,.02),(.055,.045),(.058,.055),(.030,.08),(0,.10)],1),CREAM*1.05,mv(x,y,.50),9)
        if k%2==0:blob(g,(x,y,.605),.050,CRIM,k,0,12,8);g.of(WOOD).tube(curve([(x,y,.65),(x+.02,y+.01,.70),(x+.05,y+.02,.73)],5),.007,LEAFG*.6,3);g.of(GLOSS)
    for k in range(24):a=k*2*pi/24;blob(g,(.462*cos(a),.462*sin(a),.095),.036,CREAM*1.05,k,0,7,5)
    q=np.random.default_rng(4)
    for k in range(18):a=q.uniform(0,6.28);r=q.uniform(0,.24);g.tube([(r*cos(a),r*sin(a),.512),(r*cos(a)+.03*cos(k),r*sin(a)+.03*sin(k),.512)],.007,[CRIM,GOLD,GREEN,SKY,CREAM][k%5],4)
@toy
def sweet(g):
    a=np.linspace(-pi/2,pi/2,9);turn(g.of(PT),'candy',[(max(.02,.145*cos(t)),.185*sin(t)) for t in a],20,ONE,mv(0,0,.14)@rot('y',pi/2),1,(0,0,.75,.40))
    for s in(-1,1):
        def f(u,v,s=s):t=u*2*pi;r=.022+(.16*v**.8)*(1+.16*cos(9*t)*v);return (s*(.165+.17*v+.02*cos(9*t)*v),r*cos(t)*(1 if s>0 else -1),.14+r*sin(t)*(1-.25*v)),(u,v)
        g.of(GLOSS+T_).grid(f,27,3,W(.92),us=1.);g.grid(lambda u,v:(lambda q:(q[0],q[1]))(f(1-u,v)),27,3,W(.75),us=1.);g.of(CLOTH).tube(np.array([(s*.172,.032*cos(t),.14+.032*sin(t)) for t in np.linspace(0,2*pi,8,endpoint=False)]),.010,GOLD,4,closed=True)
# ---------------------------------------------------------------- out of doors
@toy
def toadstool(g):
    B=BONE;g.of(STONE).lathe(soft([(0,0),(.36,0),(.47,.10),(.44,.26),(.33,.55),(.27,.95),(.28,1.30),(.33,1.50)],1),B,None,28)
    n=48   # a frill round the stalk
    def fr(a,b):t=a*2*pi;w=.030*cos(12*t)*b;r=.29+.24*b**.9+w;return (r*cos(t),r*sin(t),1.03-.20*b*b+w*.6),(a*3,b*.3)
    g.of(CLOTH).grid(fr,n,4,B*.95,us=1.);g.grid(lambda a,b:(lambda q:((q[0][0],q[0][1],q[0][2]-.012),q[1]))(fr(1-a,b)),n,4,B*.70,us=1.)
    turn(g.of(PT),'cap',[(1.08,1.33),(1.125,1.37),(1.125,1.45),(1.07,1.60),(.95,1.76),(.76,1.92),(.52,2.04),(.26,2.10),(.012,2.12)],44,ONE)
    V=[];F=[];U=[];C=[];m=60   # gills
    for k in range(m):
        a=k*2*pi/m;d=.035 if k%2 else 0
        for r,z in((.29,1.50),(.62,1.475),(.92,1.42),(1.085,1.335)):V.append((r*cos(a),r*sin(a),z-d*(r<1.05)*(1.2 if r<.7 else 1)))
    for k in range(m):
        e=(k+1)%m
        for j in range(3):F.append([k*4+j,e*4+j,e*4+j+1,k*4+j+1]);U.append([(0,0),(.1,0),(.1,.1),(0,.1)]);C.append((CLOTH,B*(.52 if k%2 else .74)))
    multi(g,V,F,U,C);g.of(LEAF)
    for k in range(7):a=k*.9+.3;broad(g,(.40*cos(a),.40*sin(a),.0),a,.34,.10,.9,LEAFG*.9,4)
def lamphead(g,z,s,glow):
    """a six-sided lantern: a tray, bars, panes with a flame behind them, a roof and a ring"""
    I=W(.055);n=6;P=lambda r,h:[(r*cos(k*pi/3),r*sin(k*pi/3),h) for k in range(n)];g.of(METAL);g.lathe(soft([(.05,z-.16*s),(.10*s,z-.11*s),(.12*s,z-.03*s),(.32*s,z),(.33*s,z+.05*s),(.28*s,z+.07*s),(0,z+.07*s)],1),I,None,18)
    for k in range(n):
        a=k*pi/3;g.tube([(.255*s*cos(a),.255*s*sin(a),z+.06*s),(.300*s*cos(a),.300*s*sin(a),z+.60*s)],.020*s,I,5);b=a+pi/3;m=lambda r,h,t=.5:((r*cos(a)*(1-t)+r*cos(b)*t),(r*sin(a)*(1-t)+r*sin(b)*t),h);g.tube([m(.276*s,z+.33*s,0),m(.276*s,z+.33*s,1)],.010*s,I,4)
    for a,b,w in((.10,.20,1.),(.20,.42,1.25),(.42,.58,.8)):g.of(EMIT).lathe([(.225*s+.03*s*a,z+a*s),(.225*s+.03*s*b,z+b*s)],np.array(glow)*w,mv(0,0,0),6)
    g.of(METAL).lathe([(.42*s,z+.60*s),(.43*s,z+.625*s),(.30*s,z+.74*s),(.17*s,z+.90*s),(.12*s,z+.94*s)],I,None,6,smooth=False);g.lathe(soft([(.0,z+.60*s),(.42*s,z+.60*s)],0),I*.6,None,6);g.lathe(soft([(.12*s,z+.93*s),(.145*s,z+.95*s),(.12*s,z+.99*s),(.05*s,z+1.03*s),(.07*s,z+1.07*s),(0,z+1.13*s)],1),I,None,12)
@toy
def gardenlamp(g):
    I=W(.055);g.of(METAL).lathe(soft([(0,0),(.38,0),(.40,.03),(.38,.08),(.22,.13),(.17,.22),(.20,.30),(.13,.38),(.075,.50)],1),I,None,20)
    g.lathe([(.075,.50),(.070,.62)]+[(.068-.0004*k,.62+.21*k) for k in range(1,10)]+[(.062,2.62)],I,None,12);g.lathe(soft([(.062,1.42),(.105,1.45),(.105,1.51),(.062,1.54)],1),I*1.4,None,14);g.lathe(soft([(.06,2.60),(.11,2.64),(.09,2.72),(.07,2.86),(.11,2.92)],1),I,None,14)
    for s in(-1,1):g.tube(curve([(s*.06,0,2.42),(s*.26,0,2.46),(s*.33,0,2.60),(s*.24,0,2.68),(s*.19,0,2.60)],12),.018,I,5)
    lamphead(g,3.02,1.0,(.52,.33,.155))
@toy
def roofpost(g):
    I=W(.10);g.of(METAL).lathe([(.055,0),(.052,.4),(.050,.8),(.048,1.2),(.046,1.6),(.045,2.0),(.045,2.40)],I,None,10);g.lathe(soft([(.05,1.9),(.085,1.93),(.05,1.98)],1),I*1.3,None,10);g.tube(curve([(0,0,2.05),(.16,0,2.10),(.20,0,2.22),(.10,0,2.26)],8),.014,I,5);lamphead(g,2.52,.66,(3.0,1.8,.78))
# ---------------------------------------------------------------- Christmas
@toy
def bauble(g):
    g.of(METAL).tube(np.array([(.055*cos(a),0,-.105+.095*sin(a)) for a in np.linspace(0,2*pi,12,endpoint=False)]),.014,GOLD,5,closed=True);n=24
    P=[(.125 if k%2 else .112,z) for z in(0,1) for k in range(n)];V=[(P[k][0]*cos(k%n*2*pi/n)*(1.12 if k<n else 1),P[k][0]*sin(k%n*2*pi/n)*(1.12 if k<n else 1),-.365 if k<n else -.215) for k in range(2*n)];g.add(V,[[k,(k+1)%n,(k+1)%n+n,k+n] for k in range(n)],[[(0,0),(.1,0),(.1,.1),(0,.1)]]*n,GOLD*.95,True);g.lathe(soft([(.122,-.217),(.10,-.195),(.03,-.185),(0,-.18)]),GOLD,None,18)
    a=np.linspace(-pi/2,pi/2,17);turn(g.of(PT),'bauble',[(max(.004,.52*cos(t)),-.86+.52*sin(t)) for t in a],36)
@toy
def cane(g):
    P=curve([(0,0,0),(0,0,.6),(0,0,1.2),(0,0,1.75),(.06,0,2.08),(.30,0,2.26),(.56,0,2.14),(.64,0,1.86),(.64,0,1.70)],54);_c=PARTS['cane'][0];b=np.concatenate(_c.v);z=b[:,2].max();w=b[:,0].max()-b[:,0].min();k=z/2.42;P=P*k;x0=(b[:,0].max()+b[:,0].min())/2;P[:,0]+=x0-(P[:,0].max()+P[:,0].min())/2;r=.135*k;T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];S_=np.array([0,1.,0]);seg=18
    V=[];F=[];U=[];C=[];A_=[0,.10,.36,.42,.52,.60,.64,.72,.78,.90];seg=len(A_)*2   # the stripes run along the mesh, so their edges stay clean
    K_=[CREAM*1.05,CRIM,CRIM,CREAM*1.05,CREAM*1.05,CREAM*1.05,GREEN*.7,CREAM*1.05,CREAM*1.05,CREAM*1.05];A2_=[(q+h)/2 for h in(0,1) for q in A_];K2=K_*2
    for p,t,l in zip(P,T,L):N_=np.cross(t,S_);V+=[p+(S_*cos(a)+N_*sin(a))*r for a in [2*pi*q-l/k*3.4 for q in A2_]]
    for i in range(len(P)-1):
        for j in range(seg):e=(j+1)%seg;F.append([i*seg+j,(i+1)*seg+j,(i+1)*seg+e,i*seg+e][::-1]);U.append([(0,0),(.1,0),(.1,.1),(0,.1)]);C.append((GLOSS,K2[j]))
    multi(g,V,F,U,C);g.of(GLOSS)
    for p in(P[0],P[-1]):blob(g,tuple(p),r*.99,CREAM,1,0,14,8,(1,1,.55))
@toy
def nutman(g):
    g.of(GLOSS);rbox(g,(0,0,.06),(.92,.72,.12),.03,{},(GLOSS,GREEN*.7),2);rbox(g,(0,0,.125),(.80,.60,.03),.01,{},(GLOSS,GOLD),1);g.of(GLOSS)
    for s in(-1,1):
        g.lathe(soft([(.0,.14),(.175,.14),(.18,.20),(.155,.42),(.17,.47),(.165,.52)],1),W(.025),mv(s*.18,0,0),16);blob(g,(s*.18,-.14,.20),.12,W(.025),1,0,12,8,(1,1.3,.7));g.lathe([(.14,.5),(.150,.75),(.150,1.02)],CREAM*1.05,mv(s*.18,0,0),16);g.lathe([(.168,.50),(.174,.515),(.168,.53)],GOLD,mv(s*.18,0,0),16)
        with g.push(mv(s*.45,0,1.66)@rot('y',-s*.07)):g.lathe(soft([(0,-.62),(.075,-.62),(.095,-.30),(.105,-.05),(.08,.03),(0,.05)],1),CRIM,None,14);g.lathe([(.090,-.58),(.105,-.57),(.108,-.47),(.094,-.46)],GOLD,None,14);blob(g,(0,-.01,-.68),.095,CREAM,1,0,12,8,(1,1,1.1));g.lathe(soft([(0,.09),(.09,.075),(.15,.02),(.15,-.01),(.10,.0)],1),GOLD,None,16);[g.tube([(.14*cos(a),.14*sin(a),.0),(.155*cos(a),.155*sin(a),-.10)],.014,GOLD*1.1,4) for a in np.linspace(0,2*pi,11,endpoint=False)]
    g.lathe(soft([(0,.97),(.36,.97),(.40,1.02),(.355,1.20),(.36,1.45),(.375,1.66),(.30,1.74),(0,1.76)],1),CRIM*.92,None,28);pan(g.of(PAINT),'nutcoat',lambda a,b:(.372*sin((a-.5)*2.3),-.372*cos((a-.5)*2.3),1.0+.70*b),14,1);g.of(GLOSS)
    g.lathe([(.374,1.055),(.384,1.065),(.384,1.135),(.374,1.145)],W(.02),None,28) if 0 else None
    g.lathe(soft([(0,1.74),(.27,1.74),(.305,1.80),(.31,2.0),(.305,2.20),(0,2.24)],1),srgb('#e6b186'),None,28);pan(g.of(PAINT),'nutface',lambda a,b:(.314*sin((a-.5)*2.0),-.314*cos((a-.5)*2.0),1.70+.53*b),14,4);g.of(CLOTH)
    for k in range(15):a=(k/14-.5)*2.7+pi;r=.32;blob(g,(r*sin(a)*1.,-r*cos(a)*1.,1.98-.02*(k%2)),.085,W(.85),k,.12,9,7,(1,.9,1.9))
    for k in range(9):a=(k/8-.5)*1.5;blob(g,(.315*sin(a),-.315*cos(a),1.735-.075*cos(a*2)),.066,W(.88),k,.12,9,6,(1,.9,1.5))
    g.of(GLOSS);blob(g,(0,-.335,1.945),.045,srgb('#dc9a72'),1,0,10,7,(1,1.1,1.1));g.lathe(soft([(.33,2.17),(.345,2.20),(.335,2.40),(.37,2.58),(.36,2.62),(0,2.635)],1),W(.025),None,28);g.lathe([(.343,2.18),(.360,2.19),(.360,2.245),(.343,2.255)],GOLD,None,28);g.lathe([(.366,2.555),(.378,2.565),(.374,2.60),(.362,2.61)],GOLD,None,28)
    pan(g,'x',0) if 0 else None;M=mv(0,-.345,2.39)@rot('x',pi/2);g.lathe(soft([(0,.0),(.085,0),(.075,.025),(0,.035)]),GOLD*1.1,M,14);blob(g,(0,-.37,2.39),.035,CRIM,1,0,8,5);g.of(CLOTH);blob(g,(0,-.33,2.56),.07,CRIM,3,.15,10,7,(.8,.8,1.7))
@toy
def ginger(g):
    B=srgb('#a5602b');H=1.55;w=1.0;d=.80;zt=2.50;f=lambda y,s:lambda a,b:((a-.5)*2*w*s,y,b*H)
    for y,s in((-d,1),(d,-1)):
        pan(g.of(PAINT),'ginger',f(y,s),1,1,sub=(0,.0,1,.98));t=[(-w,y,H),(w,y,H),(0,y,zt)];t=t if s>0 else t[::-1];g.of(CLOTH).add(t,[[0,1,2]],[[(p[0]*.5,p[2]*.5) for p in t]],B*.72,False)
        g.of(GLOSS);O=mv(0,y-s*.0,1.86)@rot('x',s*pi/2)
        g.lathe([(0,.0),(.20,0),(.20,.02),(0,.03)],W(.9),O,20);disc(g.of(PAINT),'biscuit',.165,.034,M=O,seg=20,sub=(.28,.62,.72,1.));g.of(SNOW)
        for q in(-1,1):
            P=curve([(q*(.20+.62*k),y-s*.02,2.26-.62*k*.92+.03*sin(k*20)) for k in np.linspace(0,1,8)],16);g.of(GLOSS).tube(P,.022,W(.9),5)
    for s in(-1,1):g.of(CLOTH).add([(s*w,-d*s,0),(s*w,d*s,0),(s*w,d*s,H),(s*w,-d*s,H)],[[0,1,2,3]],[[(0,0),(.8,0),(.8,.8),(0,.8)]],B*.72,False);pan(g.of(PAINT),'ginger',lambda a,b,s=s:(s*(w+.006),(a-.5)*1.5*s,.50+.62*b),1,1,sub=(.06,.37,.34,.74));g.of(GLOSS);[g.tube([(s*(w+.01),y,0),(s*(w+.01),y,H)],.045,W(.9),6) for y in(-d,d)]
    A=.763;Lr=1.52;q_=np.random.default_rng(3)
    for s in(-1,1):
        M=mv(s*.60,0,2.075)@rot('y',s*A);rbox(g,(0,0,0),(Lr,1.98,.10),.03,{},(CLOTH,B*.85),2,M)
        for i in range(5):   # overlapping biscuit tiles
            for k in range(7+(i%2)):
                y=(k-(6+(i%2))/2)*.275;x=s*(-.60+.30*i);x0=min(.985,max(-.985,y));wd=.26 if abs(y)<.90 else .16
                rbox(g,(0,0,0),(.34,wd,.05),.022,{},(CLOTH,B*q_.uniform(.95,1.35)),1,M@mv(x+s*.02,np.clip(y,-.90,.90),.075)@rot('y',s*.07))
        g.of(GLOSS)
        for k in range(12):
            i,j=divmod(k,4);g.lathe(soft([(0,.0),(.10,0),(.115,.03),(.075,.075),(0,.09)],1),[CRIM,GREEN*1.3,GOLD,CREAM,PINK][k%5],M@mv(s*(-.42+.36*i),-.68+.45*j,.105),14)
        g.of(SNOW);e=M@mv(s*Lr/2,0,.02)
        for k in range(14):p=(e@np.array([.0,-.96+.148*k,0,1]))[:3];h=.10+.10*((k*7)%5)/4;g.of(GLOSS).tube([p+(0,0,.03),p+(s*.02,0,-h*.5),p+(s*.015,0,-h)],[.062,.045,.012],W(.92),6)
        for y in(-1.0,1.0):P=[(M@np.array([s*(-Lr/2+Lr*t),y,.03+.03*sin(t*24),1]))[:3] for t in np.linspace(0,1,15)];g.tube(P,.062,W(.92),7)
    g.tube([(0,-1.0+2.0*t,2.655+.02*sin(t*30)) for t in np.linspace(0,1,14)],.10,W(.92),8)
    for k in range(7):blob(g,(0,-.84+.28*k,2.755),.055,[CRIM,GOLD,GREEN*1.3][k%3],k,0,9,6)
    with g.push(mv(.52,.35,2.52)):rbox(g,(0,0,0),(.32,.32,.62),.04,{},(CLOTH,B*.9),1);g.of(GLOSS);pillow(g,(0,0,.32),(.42,.42,.12),W(.92),3.,14,8)
_globe=PARTS['globe'][0]
@toy
def globe(g):
    g.of(WOOD).lathe(soft([(0,0),(1.10,0),(1.14,.06),(1.12,.14),(1.02,.17)],1),DARK*.8,None,40);turn(g.of(PAINT),'globebase',[(1.02,.16),(.99,.30),(.97,.42),(.95,.52)],40,ONE,None,2);g.of(WOOD).lathe(soft([(.95,.51),(1.0,.54),(.98,.62),(.86,.66),(.80,.66)],1),DARK*.8,None,40);g.of(METAL).lathe(soft([(.80,.64),(.86,.66),(.86,.72),(.80,.74)],1),GOLD*.9,None,40)
    g.of(SNOW);blob(g,(0,0,.78),.84,W(.85),4,.05,26,10,(1,1,.34))
    for x,y,s in((-.45,.12,1.15),(.45,.30,.95),(-.18,.48,1.0),(.52,-.22,.55),(-.50,-.30,.6)):
        for k in range(4):r=.25*s*(1-k*.22);h=.95+k*.17*s;g.of(CLOTH).lathe([(r*.35,h+.02),(r,h),(r*.92,h+.03),(.02,h+.30*s)],FIR*(1.+.12*k),mv(x,y,0),12);g.of(SNOW).lathe([(r*.93,h+.032),(r*.45,h+.17*s)],W(.85),mv(x,y,0),12)
        g.of(WOOD).cyl(.035*s,.22,DARK,mv(x,y,.80),6)
    with g.push(mv(.06,-.12,.98)):
        rbox(g,(0,0,.20),(.52,.40,.42),.015,{'-y':(PAINT,ONE,'ginger',(0,.0,1,.98))},(GLOSS,CRIM*.8),1);g.of(CLOTH).prism([(-.34,.0),(.34,0),(0,.30)],.50,DARK*.7,mv(0,.25,.40)@rot('x',pi/2),bev=.012);g.of(SNOW)
        for s in(-1,1):g.box((0,0,0),(.42,.53,.05),W(.88),mv(s*.17,0,.575)@rot('y',s*.72),bev=.02)
        g.of(CLOTH).box((.15,.08,.68),(.09,.09,.18),CRIM*.7,bev=.01);g.of(EMIT).box((0,-.205,.13),(.09,.01,.02),np.array([1.,.65,.3])*1.4,bev=.002)
    q=np.random.default_rng(6);g.of(GLOSS)
    for k in range(44):d=q.normal(size=3);d/=np.linalg.norm(d);r=q.uniform(.45,.95);p=np.array([0,0,1.62])+d*r;(p[2]>.98) and blob(g,tuple(p),.020,W(.95),k,0,5,4)
    g.of(GLASS);blob(g,(0,0,1.62),1.02,np.array((.80,.90,1.)),1,0,40,26)
@toy
def washboard(g):
    for x in(-1.15,1.15):rbox(g,(x,0,1.7),(.25,.30,3.4),.05,{},(WOOD,PALE),2)
    rbox(g,(0,0,3.06),(2.12,.24,.56),.04,{'-y':(PAINT,ONE,'powder',(.04,.40,.96,.90))} if 0 else {},(WOOD,PALE*.95),2);rbox(g,(0,0,.5),(2.12,.24,.24),.04,{},(WOOD,PALE*.95),2);pan(g.of(PAINT),'plaque',lambda a,b:((a-.5)*.98,-.128,2.83+.46*b),sub=(0,0,1,1));g.of(METAL)
    n=20;z=lambda k:.62+(2.78-.62)*k/(n*6)
    for s in(-1,1):g.grid(lambda a,b,s=s:((s*(a-.5)*2.10*-1*-1,s*(.055*sin(b*n*2*pi))-s*.045,.62+2.16*b),(a*2,b*2)),1,n*6,W(.55),us=1.)
@toy
def yarn(g):
    r=.92;q=np.random.default_rng(4);g.of(CLOTH+T_).lathe([(r*.955*sin(a),r-r*.955*cos(a)) for a in np.linspace(0,pi,16)],W(.42),None,28);B=[q.normal(size=3) for _ in range(6)];N=26;m=4
    for k in range(42):
        n=B[k%6]+q.normal(size=3)*.05;n/=np.linalg.norm(n);a=np.cross(n,[.3,.9,.2]);a/=np.linalg.norm(a);b=np.cross(n,a);rs=r*(.935+.055*((k*5)%6)/5);o=((k//6)-3)*.150*r;rr=math.sqrt(rs*rs-o*o);w=r*.072;V=[];F=[];U=[]
        for i in range(N):
            t=i*2*pi/N;d=a*cos(t)+b*sin(t);e=(n*o+d*rr)/rs;f=np.cross(e,np.cross(n,d));f/=np.linalg.norm(f)
            for j in range(m):h=j*2*pi/m;V.append(np.array([0,0,r])+n*o+d*rr+e*w*.72*cos(h)+f*w*sin(h))
        for i in range(N):
            for j in range(m):F.append([i*m+j,((i+1)%N)*m+j,((i+1)%N)*m+(j+1)%m,i*m+(j+1)%m]);U.append([(i*.2,j*.1),(i*.2+.2,j*.1),(i*.2+.2,j*.1+.1),(i*.2,j*.1+.1)])
        g.add(V,F,U,W(q.uniform(.82,1.1)),True)
    g.tube(curve([(.80,-.40,.40),(.98,-.52,.12),(1.10,-.70,.05),(1.35,-.75,.045),(1.45,-.50,.045),(1.70,-.42,.045)],16),.045,ONE,6)
MADE.update(('basket',))
@toy
def snowbear(g):
    C=W(.88);g.of(SNOW);blob(g,(0,0,.42),.56,W(.86),3,.05,24,14,(1,1,.9),-.75);blob(g,(0,-.02,1.12),.42,C,5,.03,24,14)
    for s in(-1,1):blob(g,(s*.30,0,1.44),.15,C,6+s,.03,14,9,(1,.75,1));blob(g,(s*.50,-.18,.52),.17,C,2+s,.05,12,8,(.8,1.1,1.));blob(g,(s*.27,-.48,.13),.17,C,8+s,.05,12,8,(1,1.1,.85))
    blob(g,(0,-.36,1.02),.17,W(.92),1,.0,16,9,(1.2,.75,.85));g.of(GLOSS)
    for s in(-1,1):blob(g,(s*.145,-.385,1.215),.045,W(.015),1,0,12,8);blob(g,(s*.130,-.425,1.232),.012,W(.95),1,0,5,4)
    blob(g,(0,-.485,1.075),.058,W(.02),1,0,12,7,(1.25,.8,.85));g.tube(curve([(-.075,-.475,.985),(-.03,-.495,.965),(0,-.495,.985),(.03,-.495,.965),(.075,-.475,.985)],10),.010,W(.03),4)
    for z in(.60,.40):g.lathe(soft([(0,0),(.055,0),(.055,.02),(0,.025)]),[CRIM,BLUE][z<.5],mv(0,-.545+.03*(z>.5),z)@rot('x',pi/2-.12*(z>.5)),14)
    A=[(.375*cos(a),.375*sin(a),.835+.02*sin(2*a)) for a in np.linspace(0,2*pi,22,endpoint=False)];g.of(CLOTH).tube(A,.082,CRIM,9,closed=True)
    for dx,l in((0,.50),(.13,.40)):
        P=curve([(.26+dx*.6,-.30,.84),(.32+dx*.7,-.44,.68),(.31+dx*.8,-.50,.52),(.30+dx,-.50,.84-l)],10);band(g.of(CLOTH),P,(1,.25,0),.155,col=CRIM*1.05,t=.04)
        for k in range(4):g.tube([P[-1]+(-.06+.04*k,0,.0),P[-1]+(-.065+.043*k,-.01,-.07)],.010,CREAM,3)
    for z in(0,):g.of(CLOTH);[g.tube(np.array([(.459*cos(a)*1.0,.459*sin(a)*1.0,.80+.035*k+.02*sin(2*a)) for a in np.linspace(-2.6,-.5,12)]),.012,CREAM,4) for k in(0,2)]
# ---------------------------------------------------------------- flowers cut from felt and paper
from wkit import stem
def petal(g,a,el,r0,L,wd,cup,tip,col,n=5,m=2):
    """one petal: rises at el, curls at the tip; both sides, with no leaf veins in it"""
    d=np.array([cos(a),sin(a),0]);s=np.array([-sin(a),cos(a),0])
    def f(u,v):t=v;w=wd*math.sin(min(1,.16+t*.93)**.72*pi)**.7*(1 if t<.97 else .55);x=2*u-1;h=L*t*sin(el)+cup*wd*x*x-tip*L*t**3;return d*(r0+L*t*cos(el))+s*w*.5*x+np.array([0,0,h]),(u+3,v+3)
    g.grid(f,m,n,col,us=1.);g.grid(lambda u,v:f(1-u,v),m,n,col*.88,us=1.)
@toy
def daisy(g):
    stem(g,[(0,0,0),(.10,0,.9),(.02,.03,1.9),(.06,-.05,2.55)]);broad(g,(.05,0,.5),.4,.9,.3,.8,LEAFG*.8);broad(g,(.05,0,.9),3.4,.75,.26,.8,LEAFG*.9)
    with g.push(mv(.06,-.05,2.55)@rot('x',.42)):
        g.of(LEAF+T_);q=np.random.default_rng(2)
        for k in range(18):petal(g,k*pi/9+q.uniform(-.04,.04),.10+.13*(k%2)+q.uniform(-.04,.04),.13,.72+q.uniform(-.04,.04),.215,.16,.10,ONE*(1 if k%2 else .90),4)
        g.of(LEAF).lathe([(0,-.09),(.12,-.07),(.17,.0)],LEAFG*.8,None,10);g.of(CLOTH).lathe(soft([(.215,.0),(.235,.05),(.19,.12),(.09,.155),(0,.16)],1),GOLD*1.05,None,16)
        for k in range(10):a=k*2.4;r=.055*math.sqrt(k+.4);blob(g,(r*cos(a),r*sin(a),.155-.9*r*r),.027,ORNG,k,0,5,3)
@toy
def tulip(g):
    stem(g,[(0,0,0),(-.05,0,.9),(0,.04,1.7),(.02,0,2.2)],.06)
    for k in range(3):broad(g,(0,0,.02),k*2.2+.5,1.5,.36,1.15,LEAFG*u(.7,.95),9,.5,.6,4,.03)
    g.of(LEAF+T_)
    for k in range(6):   # six petals, wrapped round one another
        a=k*pi/3;r=.30 if k%2 else .265
        def f(s,t,a=a,r=r):w=1.42*math.sin(min(1,t*.93+.10)*pi)**.6;R_=r*(math.sin(min(1,.16+t*.80)*pi*.60))*(1.+.10*t**4)*(1-.05*(2*s-1)**2);b=a+(s-.5)*w;return np.array([R_*cos(b)+.02,R_*sin(b),2.12+t*.74-.05*(2*s-1)**2*t]),(s+3,t+3)
        c=ONE*(1 if k%2 else .84);g.grid(f,4,6,c,us=1.);g.grid(lambda s,t,f=f:f(1-s,t),4,6,c*.75,us=1.)
