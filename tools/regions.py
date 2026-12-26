"""The open world, laid out in game coordinates (x right, z toward the shop front, h up).  One unit is one bear."""
import math,numpy as np
from geo import *
from wkit import *
from build_textures import pn
RG={};A2=lambda a:np.array(a,float)
class Region:
    def __init__(s,name,x0,x1,z0,z1,**k):
        s.name=name;s.b=(x0,x1,z0,z1);s.G=S(SOIL);s.T=S(WOOD);s.E=S(EMIT);s.inst=[];s.col=[];s.lights=[];s.marks=[];s.hide=[];s.sun=None;s.h=lambda x,z:0.;s.opt=k;s.q=np.random.default_rng(len(name)*7+3);RG[name]=s;s.areas=[]
    def P(s,x,z,h=0,yaw=0):return mv(x,-z,h)@rot('z',yaw)
    def put(s,n,x,z,h=None,yaw=0,sc_=1,tint=None,solid=True,rx=0,ry=0):
        h=s.h(x,z) if h is None else h;M=s.P(x,z,h,yaw)@rot('x',rx)@rot('y',ry)@sc(sc_);s.inst.append((n,M,ONE if tint is None else A2(tint)));g,cs,me=PARTS[n];c,si=cos(yaw),sin(yaw)
        if solid:
            for q in cs:
                if q[0]=='b':
                    _,X,Z,hx,hz,h0,h1,*y=q;X*=sc_;Z*=sc_;s.col.append([0,x+X*c+Z*si,z-X*si+Z*c,hx*sc_,hz*sc_,yaw+(y[0] if y else 0),h+h0*sc_,h+h1*sc_])
                else:_,X,Z,r,h0,h1=q;X*=sc_;Z*=sc_;s.col.append([2,x+X*c+Z*si,z-X*si+Z*c,r*sc_,h+h0*sc_,h+h1*sc_])
        if 'hide' in me and solid:s.hide.append([x,z,me['hide']*sc_,h+1.25*sc_])
        if 'glow' in me:X,y,Z,*cl,p=me['glow'];s.lights.append((x+(X*c+Z*si)*sc_,z,h+y*sc_,cl,p*sc_**2))
        return s
    def cbox(s,x,z,hx,hz,h0,h1,yaw=0):s.col.append([0,x,z,hx,hz,yaw,h0,h1])
    def ccyl(s,x,z,r,h0,h1,bare=0):s.col.append([2,x,z,r,h0,h1]+([1] if bare else []))
    def box(s,x,z,w,d,h0,h1,col,yaw=0,k=WOOD,solid=True,bev=.04,us=.35,g=None):
        (g or s.T).of(k).box((0,0,(h0+h1)/2),(w,d,h1-h0),col,s.P(x,z,0,yaw),bev=bev,us=us)
        if solid:s.cbox(x,z,w/2,d/2,h0,h1,yaw)
    def ramp(s,xa,za,ha,xb,zb,hb,w,col,k=WOOD,th=.14,ticks=True):
        """a plank from a up to b"""
        L=math.hypot(xb-xa,zb-za);yaw=math.atan2(xb-xa,zb-za);sl=math.atan2(hb-ha,L);LL=math.hypot(L,hb-ha);M=s.P((xa+xb)/2,(za+zb)/2,(ha+hb)/2,yaw)@rot('x',-sl);s.T.of(k).box((0,0,-th/2),(w,LL,th),col,M,bev=.03,us=.35)
        if ticks:
            s.T.of(GLOSS)
            for i in range(int(LL/.25)):s.T.box((w/2-(.16 if i%4==0 else .09),-LL/2+.1+i*.25,.003),((.30 if i%4==0 else .17),.022,.006),INK,M,bev=.001)
        s.col.append([1,(xa+xb)/2,(za+zb)/2,w/2,L/2,yaw,min(ha,hb)-.4,ha,hb])
    def light(s,x,z,h,col,p):s.lights.append((x,z,h,col,p))
    def mark(s,kind,x,z,h=None,**k):s.marks.append({'k':kind,'p':[round(x,3),round(s.h(x,z) if h is None else h,3),round(z,3)],**k})
    def scatter(s,names,n,area,tint=None,sc_=(.8,1.2),clear=(),solid=True,avoid=1.2):
        """area(x,z)->keep?  clear: [(x,z,r)]"""
        x0,x1,z0,z1=s.b;k=t=0
        while k<n and t<n*60:
            t+=1;x,z=s.q.uniform(x0+1,x1-1),s.q.uniform(z0+1,z1-1)
            if not area(x,z) or any(math.hypot(x-a,z-b)<r for a,b,r in clear):continue
            if solid and any(math.hypot(x-c[1],z-c[2])<avoid+(max(c[3],c[4]) if c[0]!=2 else c[3]) for c in s.col):continue
            s.put(names[s.q.integers(len(names))],x,z,None,s.q.uniform(0,6.28),s.q.uniform(*sc_),None if tint is None else tint[s.q.integers(len(tint))],solid);k+=1
def tiles(g,x0,x1,z0,z1,step,ca,cb,h=0,k=TILE,div=1,jit=.06,q=np.random.default_rng(2),hf=None,skip=None):
    g.of(k);nx=round((x1-x0)/step);nz=round((z1-z0)/step)
    for i in range(nx):
        for j in range(nz):
            if skip and skip(x0+(i+.5)*step,z0+(j+.5)*step):continue
            c=(ca if (i+j)%2==0 else cb)*q.uniform(1-jit,1+jit);a,b,c0,d=x0+i*step,x0+(i+1)*step,z0+j*step,z0+(j+1)*step;ou=.5*((i*7+j*3)%2);ov=.5*((i*3+j*5)%2)
            g.add([(a,-d,h),(b,-d,h),(b,-c0,h),(a,-c0,h)],[[0,1,2,3]],[[(ou,ov),(ou+.5,ov),(ou+.5,ov+.5),(ou,ov+.5)]],c)
CIN=(WOOD,STONE)
def wall(r,x0,z0,x1,z1,h0,h1,holes=(),lower=None,upper=None,wains=3.4,th=.6,cap=True,stripe=0,solid=True):
    """interior wall; the room is on the left walking from 0 to 1.  holes: (from,to,bottom,top) along its length"""
    L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,0)@rot('z',yaw);T=r.T;hs=sorted(holes)
    def panel(a,b,c,d,col,k,us=.28,y=0,seg=2.):
        if b-a<.01 or d-c<.01:return
        nx=max(1,round((b-a)/seg));nz=max(1,round((d-c)/seg))
        T.of(k).grid(lambda s,t:((b+(a-b)*s,y,c+(d-c)*t),(b+(a-b)*s,c+(d-c)*t)),nx,nz,col,M,us=us)
    def spans(c,d):   # split so that holes stay open
        cuts=sorted({0,L,*[v for h in hs for v in h[:2]]})
        for a,b in zip(cuts,cuts[1:]):
            m=(a+b)/2;H=[h for h in hs if h[0]<m<h[1]]
            if not H:yield a,b,c,d
            else:
                h=H[0]
                if h[2]>c:yield a,b,c,min(d,h[2])
                if h[3]<d:yield a,b,max(c,h[3]),d
    lower=RED if lower is None else lower;upper=CREAM if upper is None else upper
    for a,b,c,d in spans(h0,wains):panel(a,b,c,d,lower*.75,WOOD)
    n=round(L/stripe) if stripe else 1
    for a,b,c,d in spans(wains,h1):
        if not stripe:panel(a,b,c,d,upper,STONE);continue
        k0=int(a/stripe)
        for k in range(k0,int(math.ceil(b/stripe))):panel(max(a,k*stripe),min(b,(k+1)*stripe),c,d,upper[k%len(upper)],STONE)
    # raised panels, rail and skirting
    for a,b,c,d in spans(h0,wains):
        if d<wains-.01 or c>h0+.01:continue
        T.of(WOOD).box(((a+b)/2,-.08,wains),(b-a,.24,.22),lower*.9,M,bev=.03);T.box(((a+b)/2,-.07,h0+.28),(b-a,.2,.56),lower*.7,M,bev=.03);m=max(1,round((b-a)/2.4))
        for k in range(m):w=(b-a)/m;T.box((a+(k+.5)*w,-.03,h0+.56+(wains-h0-.56)/2),(w-.5,.10,wains-h0-1.1),lower*.95,M,bev=.03)
    if cap:T.of(WOOD).box((L/2,-.16,h1-.25),(L,.36,.5),lower*.7,M,bev=.05)
    for a,b,c,d in hs:   # casing
        if b-a<1.5 or c>.5:continue
        for x in(a-.12,b+.12):T.of(WOOD).box((x,-.05,(c+d)/2),(.42,.5,d-c),DARK,M,bev=.04)
        T.box(((a+b)/2,-.06,d+.18),(b-a+.9,.56,.46),DARK,M,bev=.05)
    if solid:
        nx,nz=-sin(yaw),-cos(yaw)   # outward
        for a,b,c,d in spans(h0,h1):
            m=(a+b)/2;cx=x0+(x1-x0)*m/L;cz=z0+(z1-z0)*m/L;r.cbox(cx+nx*0-(-(z1-z0)/L)*(-th/2)*-1,cz-((x1-x0)/L)*(-th/2)*-1,(b-a)/2,th/2,c-(1 if c<=0 else 0),d,yaw)
def passage(r,axis,c,w,h,a,b,floor=0,col=DARK):
    """a short tunnel through a thick wall. axis x or z"""
    for s in(-1,1):
        if axis=='z':r.box(c+s*(w/2+.15),(a+b)/2,.3,abs(b-a),floor-.4,h+.2,col,k=WOOD)
        else:r.box((a+b)/2,c+s*(w/2+.15),abs(b-a),.3,floor-.4,h+.2,col,k=WOOD)
    if axis=='z':r.box(c,(a+b)/2,w+.6,abs(b-a),h,h+.3,col,solid=False);r.box(c,(a+b)/2,w,abs(b-a),floor-.3,floor,OAK*.8,bev=.02)
    else:r.box((a+b)/2,c,abs(b-a),w+.6,h,h+.3,col,solid=False);r.box((a+b)/2,c,abs(b-a),w,floor-.3,floor,OAK*.8,bev=.02)
TOY=[CRIM,BLUE,GOLD,GREEN,PURP,ORNG,TEAL,PINK,MINT,SKY];BK=[CRIM*.8,NAVY*1.6,TEAL,GREEN*.7,PURP,GOLD*.8,RED,INK*2.5]
# =========================================================================================== the toy shop
def shop():
    r=Region('shop',-30,30,12,56);T=r.T;q=r.q;H=15
    r.sun=dict(dir=(.20,-.50,-.84),e=7.,col=(1,.62,.34));r.sky=(.16,.20,.34)
    tiles(r.G,-30,30,12,56,2.,srgb('#e6d6b6'),srgb('#7fa58f'));r.cbox(0,34,31,23,-1,0)
    tri=[srgb('#d9c49c'),srgb('#86a79a')]
    wall(r,30,12,-30,12,0,H,[(30-2.16,30+1.36,0,4.2)],stripe=1.5,upper=tri);wall(r,-30,12,-30,56,0,H,[(16,20,0,4.6)],stripe=1.5,upper=tri);wall(r,-30,56,30,56,0,H,[(14,46,3.3,12.4),(54.1,57.9,0,4.3)],stripe=1.5,upper=tri);wall(r,30,56,30,12,0,H,[(56-27,56-22,0,6.)],stripe=1.5,upper=tri)
    passage(r,'z',.4,3.5,4.2,8.25,12);passage(r,'x',30,4,4.6,-34,-30);passage(r,'x',24.5,5,6,30,34)
    T.of(WOOD).grid(lambda a,b:((-30+60*a,-12-44*b,H),(60*a,44*b)),16,12,DARK*.8,us=.25)
    for x in range(-24,30,8):r.box(x,34,.8,44,H-.9,H,DARK*.75,solid=False,bev=.06)
    for z in(23,45):r.box(0,z,60,.9,H-1.5,H-.8,DARK*.7,solid=False,bev=.06)
    # shop window: seat, mullions, dusk outside
    r.box(0,54,34,4,0,3.0,OAK*.85,bev=.08);r.box(0,51.95,34.3,.3,2.7,3.12,RED,solid=False,bev=.05)
    for k in range(12):r.box(-15.6+k*2.84,51.98,2.3,.16,.5,2.4,RED*.9,solid=False,bev=.05)
    for x in np.linspace(-16,16,9):r.box(x,56.1,.26 if abs(x)<15.9 else .5,.3,3.0,12.6,CREAM*.8,solid=False,bev=.03)
    for y in(3.3,6.2,9.1,12.3):r.box(0,56.12,32,.24,y-.13,y+.13,CREAM*.8,solid=False,bev=.03)
    def sky(a,b):return ((-30+60*a,-66,-6+30*b),(a,b))
    E=r.E;n=24
    for j in range(n):
        t=j/n;c=(A2((1.5,.50,.16))*(1-min(1,t*2.2))+A2((.62,.30,.42))*min(1,t*2.2)) if t<.45 else A2((.62,.30,.42))*(1-(t-.45)/.55)+A2((.07,.10,.26))*((t-.45)/.55);y0=-2+26*t;y1=y0+26/n;[E.add([(a_,-70,y0),(b_,-70,y0),(b_,-70,y1),(a_,-70,y1)],[[0,1,2,3]],[[(0,0)]*4],c*.62) for a_,b_ in(((-40,40),) if y0>4.6 else ((-40,23.7),(28.3,40)))]   # the hall to the living room goes through here
    for k,(x,w,h) in enumerate(((-30,11,9),(-19,9,12),(-9,8,8.5),(3,12,10.5),(15,8,13),(25,12,9.5))):   # the street
        lo=-2 if x<20 else 4.7;E.add([(x-w/2,-69,lo),(x+w/2,-69,lo),(x+w/2,-69,h),(x,-69,h+w*.42),(x-w/2,-69,h)],[[0,1,2,3,4]],[[(0,0)]*5],A2((.045,.035,.075)))
        if lo>0:
            for a_,b_ in((x-w/2,23.7),(28.3,x+w/2)):E.add([(a_,-69,-2),(b_,-69,-2),(b_,-69,lo),(a_,-69,lo)],[[0,1,2,3]],[[(0,0)]*4],A2((.045,.035,.075)))
        for i in range(2):
            for j in range(3):
                if (k*5+i*3+j*7)%3:X=x-w*.22+i*w*.44;Y=h*.35+j*2.2;(23.3<X<28.7 and Y<4.8) or E.add([(X-.5,-68.9,Y),(X+.5,-68.9,Y),(X+.5,-68.9,Y+1.2),(X-.5,-68.9,Y+1.2)],[[0,1,2,3]],[[(0,0)]*4],A2((1.6,.85,.32))*.8)
    r.areas.append(dict(p=(0,57.2,7.8),d=(0,-.15,-1),size=(32,9),e=950,col=(1,.56,.34)))
    # window display: a little town of blocks to climb
    for x,z,h,n in((-13,54,3,'bigblock'),(-10.4,54.4,3,'block'),(8,54,3,'bigblock'),(10.3,53.6,3,'block2'),(12.4,54.3,3,'bigblock')):r.put(n,x,z,h,q.uniform(-.25,.25),tint=TOY[int(abs(x)*3)%10])
    r.put('rings',-6.5,54.2,3);r.put('top',-3.2,53.6,3,tint=CRIM);r.put('car',.4,54.2,3,.9,tint=BLUE);r.put('ball',4.2,53.8,3,tint=CRIM);r.put('drum',14.8,54,3,tint=CRIM)
    for i in range(7):r.put(('book','thinbook')[i%2],-17.6-0*i,50.4-1.02*(6-i)*-1-7.2 if False else 45.2+i*1.02,.0,0,1,BK[i%8],solid=False) if False else None
    # stairs up to the window seat
    for i in range(7):hh=.43*(i+1);r.box(18.6+i*0,46+i*0,.01,.01,0,.01,ONE,solid=False) if False else None
    def stairs(x,z,dx,dz,n,rise,w=2.6,d=1.0,h0=0):
        yaw=math.atan2(dx,dz)
        for i in range(n):
            X=x+dx*d*i;Z=z+dz*d*i;top=h0+rise*(i+1);y=h0;k=0
            while y<top-.02:
                t=min(rise,top-y);c=BK[(i*3+k*5)%8]*q.uniform(.85,1.15);a=yaw+q.uniform(-.05,.05)
                with r.T.push(r.P(X,Z,y,a)):g=r.T;g.of(CLOTH).box((.04,0,t/2),(w-.12,d*1.9-.12,t-.1),CREAM*.9,bev=.01);g.of(CLOTH).box((0,0,t-.03),(w,d*1.9,.06),c,bev=.02);g.box((0,0,.03),(w,d*1.9,.06),c,bev=.02);g.box((-w/2+.03,0,t/2),(.07,d*1.9,t),c,bev=.02)
                y+=t;k+=1
            r.cbox(X,Z,w/2,d*.95,h0,top,yaw)
    stairs(-15,44.6,0,1,7,.43)           # to the window seat
    stairs(-10,13.4+.6,0,1,8,.44)        # to the shelves
    # two long shelf units you can climb through
    def unit(x0,x1,z0,z1,lv,gap=None):
        xc=(x0+x1)/2;w=x1-x0;zs=np.linspace(z0+.3,z1-.3,6)
        for z in zs:
            for x in(x0+.3,x1-.3):r.box(x,z,.5,.5,0,10.6,DARK,bev=.05)
        for y in lv:
            if gap and abs(y-gap[4])<.1:
                gx0,gx1,gz0,gz1,_=gap;pcs=[(x0,gx0,z0,z1),(gx0,x1,z0,gz0)]+([(gx0,x1,gz1,z1)] if z1-gz1>.2 else [])
            else:pcs=[(x0,x1,z0,z1)]
            for a,b,c,d in pcs:
                n=max(1,round((b-a)/1.5))
                for k in range(n):r.box(a+(k+.5)*(b-a)/n,(c+d)/2,(b-a)/n-.02,d-c,y-.26,y,OAK*q.uniform(.86,1.08),solid=False,bev=.03)
                r.cbox((a+b)/2,(c+d)/2,(b-a)/2,(d-c)/2,y-.26,y)
        r.box(xc,(z0+z1)/2,w+.4,z1-z0+.4,10.6,10.95,DARK,bev=.06)
        for z in(z0,z1):
            for y in lv[1:]:r.box(xc,z,w,.12,y-.7,y-.26,RED,solid=False,bev=.03)
    LV=[.3,3.52,6.92];unit(-13,-7,21.4,46,LV,(-9.5,-7,32,44.6,6.92));unit(1,7,21,45,LV)
    r.ramp(-8.25,44.2,3.52,-8.25,32.2,6.92,1.9,GOLD*1.1);r.ramp(-7.2,24,6.94,1.2,24,6.94,1.5,GOLD*1.1)
    r.ramp(-12.8,44.6,6.92,-16.4,44.6,7.0,1.7,GOLD*1.1)
    # goods. leave the walking lanes clear
    def goods(x0,x1,z0,z1,y,n,seed,big=False):
        k=np.random.default_rng(seed);z=z0
        while z<z1-1:
            t=k.integers(0,8);x=k.uniform(x0+.7,max(x0+.71,x1-.7));c=TOY[k.integers(10)]
            if t==0:r.put('block',x,z+.6,y,k.uniform(-.3,.3),tint=c);z+=1.5
            elif t==1:
                for j in range(k.integers(3,6)):r.put('bookup',x,z+.3+.0,y,pi/2+k.uniform(-.03,.03),1,BK[k.integers(8)]);z+=.5
                z+=.5
            elif t==2:r.put('gift',x,z+.7,y,k.uniform(-.4,.4),tint=c);z+=1.6
            elif t==3:r.put('ball',x,z+.7,y,0,1,c);z+=1.5
            elif t==4:r.put('spool',x,z+.5,y,0,1.15,c);r.put('spool',x+.1,z+1.4,y,0,1,TOY[k.integers(10)]);z+=2.1
            elif t==5:r.put('drum',x,z+.9,y,0,.95,c);z+=1.9
            elif t==6:r.put('top',x,z+.7,y,k.uniform(0,6),1,c);z+=1.5
            else:r.put('book',x,z+1.1,y,k.uniform(-.2,.2)+pi/2,1,BK[k.integers(8)]);r.put('thinbook',x+.05,z+1.15,y+.42,k.uniform(-.3,.3)+pi/2,.9,BK[k.integers(8)]);z+=2.3
            z+=k.uniform(.1,1.0)
    goods(-13,-11.4,24,45,.3,0,1);goods(-8.8,-7.2,24,45,.3,0,2);goods(-13,-11.7,26,43,3.52,0,3);goods(-8.2,-7,22.6,31,3.52,0,4);goods(-13,-12.4,24,31,6.92,0,5)
    goods(1.2,3,22,44,.3,0,6);goods(5,6.8,22,44,.3,0,7);goods(1.2,3.,22,44,3.52,0,8);goods(5,6.8,22,44,3.52,0,9);goods(5,6.8,27,44,6.92,0,10);goods(1.2,2.4,30,44,6.92,0,11)
    # storage loft: the high shelf
    n=9
    for k in range(n):r.box(-30+(k+.5)*14/n,49,14/n-.02,14,6.7,7.0,OAK*q.uniform(.82,1.05),solid=False,bev=.03)
    r.cbox(-23,49,7,7,6.7,7.0);r.box(-16.1,49,.5,14,6.1,6.7,DARK,solid=False);r.box(-23,42.1,14,.5,6.1,6.7,DARK,solid=False)
    for x,z in((-16.3,42.3),(-16.3,51.),(-23,42.3)):r.box(x,z,.8,.8,0,6.7,DARK,bev=.07)
    def rail(x0,z0,x1,z1,y):
        L=math.hypot(x1-x0,z1-z0);n=max(2,round(L/1.1));yaw=math.atan2(x1-x0,z1-z0)
        for i in range(n+1):t=i/n;x=x0+(x1-x0)*t;z=z0+(z1-z0)*t;r.T.of(WOOD).lathe([(.07,0),(.12,.1),(.07,.25),(.11,.55),(.06,.85),(.09,1.0)],PALE,r.P(x,z,y),10)
        r.box((x0+x1)/2,(z0+z1)/2,.24,L+.2,y+1.0,y+1.14,DARK,yaw,solid=False,bev=.03);r.cbox((x0+x1)/2,(z0+z1)/2,.12,L/2,y,y+1.14,yaw)
    rail(-16.2,46.2,-16.2,55.6,7.);rail(-29.6,42.3,-19.4,42.3,7.)
    for x,z,y,s in((-28.4,54.4,7,1.25),(-26.5,54.6,7,1),(-28.5,52.4,7,1),(-28.4,54.4,8.65,.9),(-17.6,54.5,7,1.2),(-28.6,44,7,1.1)):r.put('crate',x,z,y,q.uniform(-.2,.2),s)
    r.put('bigspool',-19.6,54.4,7,tint=CRIM);r.put('yarn',-22.2,54.6,7,tint=PURP);r.put('giftflat',-24.4,43.6,7,.2,tint=TEAL);r.put('domino',-20.4,49.6,7,.4,tint=INK*2);r.put('domino',-19.7,50.3,7,1.0,tint=INK*2)
    for x,z in((-25.4,46.6),(-20.6,52.6)):r.put('basket',x,z,7,0,.9)
    # below the loft
    for x,z,y,s,a in((-28.4,54,0,1.4,.1),(-26.2,54.4,0,1.1,-.2),(-28.3,51.8,0,1.1,.3),(-28.3,54,1.85,1.,.5),(-18.4,54.2,0,1.3,.2),(-28.6,43.8,0,1.3,-.1)):r.put('crate',x,z,y,a,s)
    r.put('basket',-22.5,53,0);r.put('yarn',-25.4,45.2,0,tint=GREEN);r.put('bigspool',-20.4,45,0,tint=BLUE)
    # the till
    r.box(20,47.4,17,3,0,4.2,RED,bev=.1);r.box(20,47.4,17.6,3.5,4.2,4.5,OAK,bev=.07);r.box(28.2,42.4,2.6,7.4,0,4.2,RED,bev=.1);r.box(28.2,42.4,3.1,8,4.2,4.5,OAK,bev=.07)
    for k in range(6):r.box(12.9+k*2.84,45.88,2.3,.14,.6,3.6,RED*1.1,solid=False,bev=.05)
    with T.push(r.P(17,47.3,4.5)):   # cash register
        T.of(METAL).box((0,0,.6),(3.2,2.2,1.2),GOLD*.55,bev=.12);T.box((0,.5,1.7),(3.0,1.3,1.4),GOLD*.55,bev=.25);T.of(GLOSS).box((0,.3,2.9),(2.2,.5,1.0),INK,bev=.08);T.of(GLOSS)
        for i in range(5):
            for j in range(3):T.cyl(.16,.12,CREAM,mv(-1.0+i*.5,-.55-.3*j*-1-.35,1.28+.16*j)@rot('x',.5),12,bev=.03)
    r.cbox(17,47.3,1.6,1.1,4.5,7.4)
    r.put('drum',22.4,47.4,4.5,tint=BLUE);r.put('spool',24.6,47.2,4.5,tint=CRIM);r.put('lantern',14,47.5,7.6,tint=ONE) if False else None
    stairs(10.6,47.4,1,0,1,.45,w=2.6);
    # red camp clutter: crates and blocks make cover, with ways in from three sides
    for n,x,z,a,s in(('crate',11.4,39.6,.2,1.2),('crate',11.2,41.4,-.1,1),('bigblock',25.6,33.6,.3,1),('crate',24.2,30.4,.5,1.2),('crate',12.2,31.2,.1,1.1),('giftflat',13.6,30.2,.4,1)):r.put(n,x,z,0,a,s,CRIM*.9)
    for x,z in((10.4,35.4),(19.5,30.2),(25.8,37)):r.put('basket',x,z,0,q.uniform(0,6))
    r.put('banner',14.5,45.6,4.1,0);r.put('banner',25.4,45.6,4.1,0);r.put('brazier',12.8,43.8,0);r.put('brazier',24.8,43.6,0)
    # floor life
    for n,x,z,a,s,c in(('bigblock',-24,17,.3,1,GOLD),('block',-22,18.6,.8,1,GREEN),('block2',-24.2,17.2,.1,1,CRIM),('car',-19,23.5,2.2,1,CRIM),('ball',-3.6,18.4,0,1.2,BLUE),('rings',-3.2,30.6,0,1.2,None),('top',-2.2,38,0,1.3,PURP),('car',-3.4,46.6,.5,1,GOLD),('gift',12.6,15.6,.2,1.2,PURP),('gift',14.4,15.3,-.3,1,TEAL),('giftflat',13.4,17.6,.5,1,CRIM),('drum',21,15.2,0,1.2,CRIM),('bigblock',27.4,15,.1,1,BLUE),('block',27.2,17.6,.4,1,CRIM),('yarn',9.6,20.4,0,1.2,ORNG),('bigspool',-27.6,24.4,0,1,TEAL),('spool',-26,23.2,0,1.3,GOLD),('crate',-27.8,36.6,.1,1.4,None),('crate',-27.6,38.6,-.2,1.1,None),('bigblock',-20.6,34.6,.4,1,PINK),('ball',-24,30.4,0,1.5,MINT),('gift',-17.8,29.6,.3,1.3,CRIM),('drum',-17.6,39,0,1,GOLD),('top',10.6,27,0,1.2,CRIM),('bigspool',-1.8,49.8,0,.9,PINK),('car',7,49.4,1.9,1,GREEN),('gift',-6,49.6,.1,1.2,BLUE)):r.put(n,x,z,0,a,s,c)
    for k in range(9):r.put('domino',-24.6+.62*k,27.0-.10*k*k*.3 if False else 26.6-.05*k*k,0,pi/2-.12*k,1,CREAM*.95 if k%2 else INK*2)
    T.of(CLOTH)   # rugs
    for x,z,rr,c in((18,37.5,6.4,CRIM*.55),(-3,24,3.2,TEAL*.8)):
        T.lathe([(rr,.0),(rr,.05),(rr*.92,.055)],GOLD*.8,r.P(x,z),44);T.lathe([(rr*.92,.055),(rr*.62,.056)],c,r.P(x,z),44);T.lathe([(rr*.62,.056),(rr*.56,.056)],CREAM*.8,r.P(x,z),44);T.lathe([(rr*.56,.056),(0,.057)],c*.8,r.P(x,z),44)
    for x,z,h in((-20,20,9.4),(-3,18,9.8),(-3,33,9.2),(10,24,9.6),(19,38,8.6),(24,20,9.6),(-20,38,4.6),(-24,50,11.2),(-3,46,9.4),(14,50.5,9.4),(-26,31,8.6),(25.6,49.6,6.6)):r.put('lantern',x,z,h)
    for n,x,z,h,a,s,c,rx in(('kite',-19,27,11.4,.5,1.2,CRIM,.5),('kite',12,20,11.6,-.6,1.1,GOLD,.5),('kite',22,28,11.2,.3,1.3,SKY,.6),('plane',-3,26,11.2,.8,1.2,CRIM,.1),('plane',9.5,34,11.5,-2.2,1.2,BLUE,.12),('kite',-2,40,11.8,2.6,1.2,GREEN,.5)):r.put(n,x,z,h,a,s,c,False,rx)
    for z,x,sx in((21,-18,22),(21,10,30),(40,-20,18),(42,14,26)):r.areas.append(dict(p=(x,z,13.2),d=(0,-1,.01),size=(sx,14),e=330,col=(1,.68,.44)))
    r.mark('camp',18,38,0,id='till',name='The Till',r=9.5);r.mark('camp',-23.2,49,7,id='loft',name='The High Shelf',r=7.5)
    r.mark('spot',.4,14,0,id='shopIn')
# =========================================================================================== the flooded laundry
def laundry():
    r=Region('laundry',-78,-34,10,50);T=r.T;q=r.q;H=15;F=-.40;WL=-.14
    r.sun=dict(dir=(-.16,-.62,.76),e=6.,col=(.55,.85,1.));r.sky=(.10,.20,.24);r.water=dict(x0=-78,x1=-34,z0=10,z1=50,y=WL,col=[.10,.34,.36],kind='pool')
    tiles(r.G,-78,-34,10,50,2.,srgb('#cfe3e0'),srgb('#7fb4b8'),h=F);r.cbox(-56,30,23,21,-1.4,F)
    tl=dict(lower=srgb('#8fc1c0'),upper=srgb('#cfc9ac'),wains=6.0)
    def tw(x0,z0,x1,z1,holes=()):
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,0)@rot('z',yaw)
        def pn_(a,b,c,d,col,k,us):
            if b-a>.01 and d-c>.01:T.of(k).grid(lambda s,t:((b+(a-b)*s,0,c+(d-c)*t),(b+(a-b)*s,c+(d-c)*t)),max(1,round((b-a)/2)),max(1,round((d-c)/2)),col,M,us=us)
        cuts=sorted({0,L,*[v for h in holes for v in h[:2]]})
        for a,b in zip(cuts,cuts[1:]):
            h=[h for h in holes if h[0]<(a+b)/2<h[1]];sp=[(F,H)] if not h else [(F,h[0][2]),(h[0][3],H)]
            for c,d in sp:
                if d<=c+.01:continue
                pn_(a,b,c,min(d,6.),srgb('#a9d0cd'),TILE,.5);pn_(a,b,max(c,6.),d,srgb('#c9c6a8'),STONE,.28);m=(a+b)/2;nx,nz=(z1-z0)/L,-(x1-x0)/L;r.cbox(x0+(x1-x0)*m/L+nx*.3,z0+(z1-z0)*m/L+nz*.3,(b-a)/2,.3,c-1,d,yaw)
                if c<6<=d:T.of(GLOSS).box((m,-.05,6.),(b-a,.16,.34),TEAL,M,bev=.04)
                if c<=F:T.of(GLOSS).box((m,-.05,F+.25),(b-a,.16,.5),TEAL*.8,M,bev=.04)
            if h and h[0][2]<=0:
                for x in(a-.1,b+.1):T.of(WOOD).box((x,0,(h[0][3])/2),(.4,.5,h[0][3]),DARK,M,bev=.04)
                T.box(((a+b)/2,0,h[0][3]+.2),(b-a+.8,.5,.4),DARK,M,bev=.04)
    tw(-34,10,-78,10,[(5.8,8.2,F,2.3),(14,28,5.6,12.6),(28.6,32.6,F,4.2)]);tw(-78,10,-78,50);tw(-78,50,-34,50,[(16.8,20.2,F,3.5)]);tw(-34,50,-34,10,[(18,22,0,4.6)])
    T.of(STONE).grid(lambda a,b:((-78+44*a,-10-40*b,H),(44*a,40*b)),12,10,srgb('#8b8f80'),us=.25)
    for x in range(-74,-34,8):r.box(x,30,.7,40,H-.8,H,DARK*.7,solid=False)
    # cold window
    for x in np.linspace(-62,-48,6):r.box(x,9.9,.22,.3,5.6,12.6,CREAM*.7,solid=False,bev=.03)
    for y in(5.6,7.9,10.2,12.6):r.box(-55,9.9,14,.3,y-.12,y+.12,CREAM*.7,solid=False,bev=.03)
    for j in range(12):
        t=j/12;c=A2((.16,.42,.55))*(1-t)+A2((.03,.08,.2))*t;y=4+10*t;r.E.add([(-44,-5,y),(-66,-5,y),(-66,-5,y+10/12),(-44,-5,y+10/12)],[[0,1,2,3]],[[(0,0)]*4],c*.9)
    r.E.lathe([(0,0),(1.0,0)],A2((1.5,1.8,2.0)),mv(-58,-5.2,10.8)@rot('x',pi/2),26);r.areas.append(dict(p=(-55,9.2,9.1),d=(0,-.2,1),size=(14,7),e=430,col=(.45,.8,1)));r.box(-55,10.5,15,1.0,5.1,5.5,CREAM*.8,bev=.05)
    # doorway and landing
    r.box(-36.4,30,4.8,9,-1,0,OAK*.8,bev=.05);r.ramp(-41.0,30,F,-38.75,30,0,7,OAK*.8,ticks=False)
    # three machines
    ME=srgb('#d9dcd6')
    for k,z in enumerate((16.8,28.2,39.6)):
        r.box(-74.2,z,7.4,10.6,F,11.6,ME,k=GLOSS,bev=.35);M=r.P(-70.5,z,5.4,pi/2)@rot('x',pi/2);T.of(METAL).lathe([(3.55,-.05),(3.75,.0),(3.75,.30),(3.5,.42),(3.0,.42),(2.9,.22)],W(.55),M,44);T.of(GLOSS).box((0,-.0,0),(9.6,.16,1.5),ME*.8,r.P(-70.45,z,10.5,pi/2),bev=.06)
        for j in range(3):T.of(METAL).cyl(.42,.35,W(.5),r.P(-70.4,z,10.5,pi/2)@mv(-2.6+j*1.3,0,0)@rot('x',pi/2),20,bev=.06)
        T.of(EMIT).lathe([(0,0),(.16,.0),(.12,.08),(0,.1)],[A2((.2,1.6,.7)),A2((2,.35,.1)),A2((.2,1.6,.7))][k],r.P(-70.35,z,10.5,pi/2)@mv(3.3,0,0)@rot('x',pi/2),12)
        if k!=1:r.E.lathe([(2.95,.20),(2.4,.42),(1.4,.62),(0,.7)],A2((.10,.62,.66))*.55,M,40);r.light(-67.6,z,5.2,(.25,.95,1.),16);r.mark('porthole',-70.0,z,5.4,r=2.9)
        else:   # one door hangs open: a drum to hide in
            T.of(METAL).lathe([(2.95,.3),(2.95,-5.4),(0,-5.5)],W(.34),M,40)
            for j in range(9):a=j*2*pi/9;T.box((2.75*cos(a),2.75*sin(a),-2.6),(.3,.3,5.2),W(.42),M@mv(0,0,0),bev=.1)
            T.lathe([(3.5,0),(3.6,.1),(3.5,.45),(3.0,.5)],W(.55),r.P(-69.7,z+6.0,5.4,.55)@rot('x',pi/2),40);T.of(GLASS).lathe([(3.0,.3),(1.6,.75),(0,.9)],A2((.25,.5,.5)),r.P(-69.7,z+6.0,5.4,.55)@rot('x',pi/2),30)
    r.col=[c for c in r.col if not(c[0]==0 and abs(c[1]+74.2)<.01 and abs(c[2]-28.2)<.01)]   # carve the open drum
    r.cbox(-74.2,28.2-4.05,3.7,1.25,F,11.6);r.cbox(-74.2,28.2+4.05,3.7,1.25,F,11.6);r.cbox(-74.2,28.2,3.7,2.9,F,2.9);r.cbox(-74.2,28.2,3.7,2.9,8.2,11.6);r.cbox(-77.3,28.2,.5,2.9,2.9,8.2)
    r.ramp(-62.8,28.2,F,-70.5,28.2,2.9,2.2,PALE,ticks=False)
    for j in range(14):t=(j+.5)/14;r.T.of(METAL).box((0,0,0),(1.9,.12,.08),W(.55),r.P(-62.8-7.7*t,28.2,F+3.3*t+.03,-pi/2)@rot('x',math.atan2(3.3,7.7)),bev=.03)
    # soap works: duckboards over the water, dye vats
    for k in range(15):r.box(-57.2+k*.98,40.4,.9,13,-.18,.12,PALE*q.uniform(.62,.85),solid=False,bev=.03)
    r.cbox(-50.3,40.4,7.3,6.5,F,.12)
    for z in(35,40.4,45.8):r.box(-50.3,z,14.6,.5,F,-.18,DARK,solid=False)
    r.ramp(-50,32.0,F,-50,33.9,.12,4,PALE*.8,ticks=False);r.ramp(-41.1,41,F,-43.,41,.12,4,PALE*.8,ticks=False)
    for x,z,s in((-54.6,45,1.25),(-46.2,45.2,1.15)):
        r.put('bucket',x,z,.12,q.uniform(0,3),s,solid=False);r.ccyl(x,z,1.02*s,0,1.8*s);T.of(GLOSS).lathe([(.86*s,0),(0,.02)],A2((.35,.006,.008)),r.P(x,z,.12+1.35*s),24)
    for x,z,a,s,n,c in((-56,36,.3,1,'crate',None),(-56.2,37.8,-.1,1.2,'crate',None),(-44.4,36,.2,1.1,'crate',None),(-44.2,45.6,0,1.1,'crate',None),(-50.4,46,.1,1.1,'soap',PINK),(-50.2,45.9,.35,1,'soap',MINT),(-52,46.2,.2,1.,'towels',CRIM)):r.put(n,x,z,.12 if (x,z)!=(-50.2,45.9) else .80,a,s,c)
    for x,z in((-56,42.2),(-48.4,35.4)):r.put('basket',x,z,.12,q.uniform(0,6))
    r.put('basket',-43.6,38.4,.12,1);r.put('brazier',-56.4,46.2,.12);r.put('brazier',-44.2,34.8,.12)
    for x in(-54,-47):r.put('banner',x,47.6,6.2,pi)
    r.box(-50.5,47.7,10,.16,6.2,6.3,DARK,solid=False)
    # the drain: where the big one bathes
    T.of(STONE).lathe([(9.4,F),(9.4,F+.22),(9.0,F+.26),(8.8,F+.2),(8.8,F)],srgb('#9fc6c4'),r.P(-60,19.5),60);T.of(METAL)
    for k in range(6):T.lathe([(1.35-.2*k,F+.02),(1.27-.2*k,F+.05),(1.2-.2*k,F+.02)],W(.4),r.P(-60,19.5),30)
    # ironing-board road to the window sill
    for x,z,h,s in((-42.5,15.5,F,1.5),(-44.4,16.2,F,1.1)):r.put('crate',x,z,h,.1,s)
    r.put('crate',-42.4,15.5,F+1.95,.3,1.2);r.put('towels',-45.0,14.2,F,.2,1.05,SKY);r.ramp(-43.0,14.9,3.05,-49.2,11.5,5.5,1.7,SKY*.9,k=CLOTH,ticks=False)
    # islands
    for n,x,z,h,a,s,c in(('soap',-41.5,24.2,F,.4,1.4,PINK),('soap',-44.6,25.4,F,-.3,1.4,MINT),('towels',-47.4,24.4,F,.2,1.1,CRIM),('soap',-64.6,33.4,F,.7,1.3,GOLD),('towels',-62.2,46.4,F,.3,1.2,SKY),('towels',-39.4,46.6,F,-.2,1.2,GOLD),('basket',-38.6,21.2,F,0,1.05,None),('basket',-66.4,47,F,0,1.1,None),('basket',-46.4,18.2,F,0,1.0,None),('bottle',-36.6,12.4,F,.3,1.4,CRIM),('bottle',-38.9,12.2,F,-.3,1.2,BLUE),('bottle',-68.4,48.2,F,2.8,1.3,GREEN),('bucket',-37,48,F,0,1.2,None),('washboard',-66.8,34.3,F,pi/2+.2,1,None),('crate',-36.2,38.2,F,.2,1.3,None),('crate',-36.4,40,F,-.1,1,None),('sockball',-40.4,36.4,F,1,1.2,CRIM),('sockball',-59.4,30.6,F,2,1.3,PURP),('peg',-61.2,41.8,F,.5,1,None),('peg',-39.8,18.4,F,1.5,1,None)):r.put(n,x,z,h,a,s,c)
    # washing lines
    for (xa,za,xb,zb,h) in((-39,34.6,-68,31.6,8.4),(-40,14.6,-69,36,9.4)):
        P=[(xa+(xb-xa)*t,-(za+(zb-za)*t),h-.9*sin(pi*t)) for t in np.linspace(0,1,24)];T.of(CLOTH).tube(P,.04,CREAM*.7,5)
    for x,z,h,w,l,c,a in((-45,34.0,7.7,4.4,5.4,CREAM,-1.67),(-52.5,33.2,7.4,3.6,5.0,SKY,-1.67),(-60.4,32.4,7.7,4.2,5.2,CREAM,-1.67),(-46.4,19.3,8.6,3.4,5.6,PINK,-.93),(-54.6,25.4,8.4,4.2,6.1,CREAM,-.93)):r.mark('sheet',x,z,h,w=w,l=l,c=[float(v) for v in c],yaw=a)
    for y,rr,c in((12.8,.35,ORNG*.5),(13.6,.24,W(.4))):   # pipes
        r.T.of(METAL).tube([(-77.5,-10.6,y),(-34.6,-10.6,y)],rr,c,10);r.T.tube([(-34.7,-10.6,y),(-34.7,-49.5,y)],rr,c,10)
    for x in range(-74,-36,6):r.T.of(METAL).lathe([(.36,-.12),(.46,-.12),(.46,.12),(.36,.12)],GOLD*.5,mv(x,-10.6,12.8)@rot('y',pi/2),12)
    r.put('lantern',-38,30,7.4);r.put('lantern',-50.4,41,7.2);r.put('lantern',-60,19.5,9.5,tint=(.5,.9,1.1)) if False else None
    for x,z,c in((-43,28,GOLD),(-66,24,GOLD),(-40,44,GOLD)):r.mark('duck',x,z,WL)
    r.areas.append(dict(p=(-55,30,13.6),d=(0,-1,.01),size=(34,30),e=520,col=(.42,.85,.95)))
    r.mark('camp',-50.3,40.4,.12,id='soap',name='The Soap Works',r=8.5);r.mark('boss',-60,19.5,F,id='wringer',name='Old Wringer',r=8.6)
# =========================================================================================== the moonlit garden
NZ=[pn((128,128),f,f,s,3) for f,s in((4,71),(7,72),(11,73),(3,74))]
def nz(k,x,z,sc_=64.):
    a=NZ[k];u_=(x/sc_)%1*128;v=(z/sc_)%1*128;i,j=int(u_),int(v);f,g=u_-i,v-j;i2,j2=(i+1)%128,(j+1)%128;return (a[j%128][i%128]*(1-f)+a[j%128][i2]*f)*(1-g)+(a[j2][i%128]*(1-f)+a[j2][i2]*f)*g
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
PATHS=[[(33,24.5),(44,25),(55,25.5),(64,28)],[(64,28),(69,18),(72,6),(72,-12)],[(64,28),(60,38),(56,46)],[(64,28),(76,30),(88,36),(93,46),(96,55)],[(70,13),(80,11),(93,13)],[(88,36),(97,37.5),(110,36)]]
def pdist(x,z):
    m=99
    for P in PATHS:
        for (a,b),(c,d) in zip(P,P[1:]):t=min(1,max(0,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));m=min(m,math.hypot(x-a-(c-a)*t,z-b-(d-b)*t))
    return m
POND=(77,46,9.6);DIAL=(97,56,8.6);RINGC=(94,14,7.6);BENCH=(54,52)
def gh(x,z):
    h=.55*nz(0,x,z)+.28*nz(1,x,z);pd=pdist(x,z);h*=ss(.5,7,pd)*.85+.15
    d=math.hypot(x-DIAL[0],z-DIAL[1]);h=h*ss(9,15,d)+2.3*(1-ss(9,16.5,d))
    d=math.hypot(x-RINGC[0],z-RINGC[1]);h=h*ss(8,13,d)+1.1*(1-ss(8,14,d))
    d=math.hypot(x-BENCH[0],z-BENCH[1]);h*=ss(8,13,d)
    w=math.hypot((x-POND[0]),(z-POND[1])*1.12)+1.1*nz(1,x*1.5,z*1.5);h=h*ss(8.5,13,w)-1.5*(1-ss(4.5,10.4,w))
    h*=ss(34,38,x);h*=ss(-12,-6,z)
    return h
def garden():
    r=Region('garden',34,110,-12,66);T=r.T;q=r.q;r.h=gh;gx=np.arange(34,110.01,.5);gz=np.arange(-12,66.01,.5);HG=np.array([[gh(x,z) for x in gx] for z in gz]);r.terrain=dict(x0=34.,z0=-12.,step=.5,h=HG)
    def gh2(x,z):   # the exact surface the game walks on
        a=(x-34)/.5;b=(z+12)/.5;i=min(len(gx)-2,max(0,int(a)));j=min(len(gz)-2,max(0,int(b)));f,g=min(1,max(0,a-i)),min(1,max(0,b-j));return float((HG[j,i]*(1-f)+HG[j,i+1]*f)*(1-g)+(HG[j+1,i]*(1-f)+HG[j+1,i+1]*f)*g)
    r.h=gh2;r.sun=dict(dir=(-.46,-.70,-.54),e=5.2,col=(.62,.78,1.));r.sky=(.085,.13,.25)
    EARTH=srgb('#8a6a48');GR=srgb('#55753c');DG=srgb('#33552f')
    def gcol(x,z):
        p=1-ss(1.1,2.6,pdist(x,z)+.5*nz(2,x,z));c=GR*(1-.5*ss(-.2,.6,nz(2,x,z)))+DG*.5*ss(-.2,.6,nz(2,x,z));w=math.hypot(x-POND[0],(z-POND[1])*1.12)
        for a,b,rr in((*DIAL[:2],7.6),(*RINGC[:2],6.6),(*BENCH,8.5)):p=max(p,.72*(1-ss(rr-3,rr+1,math.hypot(x-a,z-b)+nz(1,x,z))))
        p=max(p,1-ss(9.5,11.2,w));return c*(1-p)+EARTH*(.8+.25*nz(1,x,z))*p
    V=[];F=[];U=[];nx,nzz=len(gx),len(gz)
    for j in range(nzz):
        for i in range(nx):V.append((gx[i],-gz[j],HG[j,i]))
    g=r.G;g.of(SOIL);v=np.array(V)
    from geo import Geo
    C=[gcol(gx[i],gz[j]) for j in range(nzz) for i in range(nx)];r.gcol=True
    for j in range(nzz-1):
        for i in range(nx-1):
            a=j*nx+i;f=[a,a+nx,a+nx+1,a+1];g.f.append([k+g.n for k in f]);g.uv.append([(v[k][0]*.22,v[k][1]*.22) for k in f]);g.c.append(np.r_[np.mean([C[k] for k in f],0),SOIL]);g.sm.append(True)
    g.v.append(v);g.n+=len(v)
    r.vcol=np.array(C)
    # grass density (r) and tall cover (g), one value per half unit
    D=np.zeros((nzz,nx));TL=np.zeros((nzz,nx));tall=[(47,31,3.6),(46,40,3.2),(62.5,42.5,3.0),(66,50,3.2),(45.6,60,3.0),(63,60,2.6),(83,19,3.4),(85,8,3.2),(103,20,3.0),(88,24,3.0),(80,3,3.4),(63,8,3.4),(64,-3,3.),(81,-4,3.),(86,45,2.6),(90,62,2.6),(104,46,3.0),(58,16,3.4),(50,14,3.2),(99,38,3.0),(74,20.5,2.8),(56,34.5,2.6)];r.tall=tall
    for j in range(nzz):
        for i in range(nx):
            x,z=gx[i],gz[j];p=pdist(x,z);w=math.hypot(x-POND[0],(z-POND[1])*1.12);d=ss(1.3,3.0,p+.4*nz(2,x,z))*ss(9.8,11.4,w)
            for a,b,rr in((*DIAL[:2],9),(*RINGC[:2],7.4),(*BENCH,9)):d*=ss(rr-1.5,rr+1.2,math.hypot(x-a,z-b)+.8*nz(1,x,z))
            d*=.55+.45*ss(-.5,.3,nz(3,x,z));d*=ss(34.6,36,x)*ss(-11.5,-9,z)*(1-ss(107,109,x))*(1-ss(63.5,65.5,z));t=0
            for a,b,rr in tall:t=max(t,1-ss(rr-.7,rr+.3,math.hypot(x-a,z-b)+.5*nz(2,x*2,z*2)))
            D[j,i]=max(d,t);TL[j,i]=t
    r.grass=(D,TL)
    for a,b,rr in tall:r.hide.append([a,b,rr-.35,gh2(a,b)+1.3])
    r.water=dict(x0=POND[0]-11,x1=POND[0]+11,z0=POND[1]-10.5,z1=POND[1]+10.5,y=-.42,col=[.04,.10,.13],kind='pond')
    # the house wall, seen from down here
    BR=srgb('#7b5b4a')
    def f(a,b):return ((34,-(-12+78*a),-.5+30*b),(78*a,30*b))
    for (z0,z1,y0,y1) in((-12,22,-1,30),(27,66,-1,30),(22,27,6,30)):
        n=max(1,round((z1-z0)/3));T.of(STONE).grid(lambda a,b:((34,-(z1+(z0-z1)*a),y0+(y1-y0)*b),((z1-z0)*a,(y1-y0)*b)),n,max(1,round((y1-y0)/3)),BR,us=.22)
    r.cbox(33.6,5,.4,17,-2,30);r.cbox(33.6,46.5,.4,19.5,-2,30);r.cbox(33.6,24.5,.4,2.5,6,30)
    k=np.random.default_rng(4)
    for i in range(150):z=k.uniform(-11,65);y=k.uniform(0,20);w=k.uniform(1.0,1.7);(None if 21<z<28 and y<7 else r.box(34.02,z,.16,w,y,y+.5,BR*k.uniform(.75,1.25),k=STONE,solid=False,bev=.05))
    for z in(21.7,27.3):r.box(34.2,z,.8,.7,-.2,6.4,CREAM*.7,bev=.06)
    r.box(34.2,24.5,.8,6.9,6.1,6.9,CREAM*.7,bev=.08);r.box(35.3,24.5,2.4,6.4,-.6,.02,srgb('#8f8d86'),k=STONE,bev=.08)
    for z,y in((8,11),(44,11),(58,11),(24.5,14)):
        r.box(34.15,z,.4,6.2,y-.35,y,CREAM*.7,solid=False,bev=.05);r.box(34.15,z,.4,6.2,y+7,y+7.35,CREAM*.7,solid=False,bev=.05)
        for d in(-2.9,0,2.9):r.box(34.15,z+d,.34,.3,y,y+7,CREAM*.7,solid=False,bev=.04)
        r.box(34.13,z,.3,6,y+3.4,y+3.6,CREAM*.7,solid=False,bev=.03);r.E.add([(34.06,-(z+2.9),y),(34.06,-(z-2.9),y),(34.06,-(z-2.9),y+7),(34.06,-(z+2.9),y+7)],[[0,1,2,3]],[[(0,0)]*4],A2((1.5,.74,.26))*.6);r.areas.append(dict(p=(34.6,z,y+3.5),d=(1,-.5,0),size=(5.8,7),e=130,col=(1,.62,.3)))
    # fence and hedge
    WH=srgb('#8f9a9a')
    for z in np.arange(-10,65.5,.78):
        if abs(z-36)>3.1:r.put('picket',109.2,z,-.1,pi/2+k.uniform(-.03,.03),k.uniform(.95,1.05),WH,False)
    for x in np.arange(35,109.2,.78):r.put('picket',x,65.2,-.1,k.uniform(-.03,.03),k.uniform(.95,1.05),WH,False)
    for y in(.9,2.6):r.box(109.35,27.5,.16,76,y,y+.3,WH*.8,solid=False);r.box(72,65.35,75,.16,y,y+.3,WH*.8,solid=False)
    r.cbox(109.5,10.2,.5,23.2,-3,9);r.cbox(109.5,52.8,.5,14.2,-3,9);r.cbox(72,65.6,40,.5,-3,9)
    for x in(*np.arange(36.5,68.5,2.7),*np.arange(77.2,110,2.7)):r.put('bush',x+k.uniform(-.3,.3),(-9.7 if abs(x-72)<14 else -11.4)+k.uniform(-.4,.4),None,k.uniform(0,6),k.uniform(1.05,1.4))
    r.cbox(51.2,-12.2,17.3,.9,-3,8);r.cbox(93,-12.2,17,.9,-3,8)
    # potting bench: a camp under a giant table
    for x in(44.6,63.4):
        for z in(46,58):r.box(x,z,1.2,1.2,-.5,8.6,DARK,bev=.08)
    for i in range(6):r.box(54,46.3+i*2.3,21.4,2.2,8.6,9.05,OAK*k.uniform(.6,.85),solid=False,bev=.06)
    r.cbox(54,52,10.7,6.9,8.6,9.05);r.box(54,58,18,.5,2.2,3.0,DARK*.9,bev=.05);r.box(54,46,18,.4,7.4,8.6,DARK*.9,solid=False,bev=.05)
    for x,z,s,c in((47,57,1,CLAY),(60.4,56.6,1.1,CLAY*.8),(62.4,49.4,.9,CLAY)):r.put('flowerpot',x,z,None,0,s,c)
    r.put('potside',46.6,49.2,None,2.4,1,CLAY);r.put('smallpot',50.2,57.2,None,0,1.1,CLAY*.9);r.put('smallpot',49.9,57.1,gh2(50,57)+1.2,.0,.95,CLAY)
    for x,z,a in((60.6,46.6,.3),(48.6,45.4,-.2),(57.6,58.6,.4)):r.put('crate',x,z,None,a,1.15)
    r.put('basket',58.6,46.2,None);r.put('basket',45.8,54,None);r.put('brazier',50,48.4,None);r.put('brazier',58.2,55,None)
    for x in(49,59):r.put('banner',x,45.7,7.7,pi)
    r.put('lantern',54,52,6.6);r.put('lantern',48.8,48.6,6.3,sc_=.8);r.put('lantern',59.6,49.6,6.2,sc_=.8);r.put('gardenlamp',49.2,42.8,None,0,.85);r.put('gardenlamp',58.6,42.6,None,0,.85)
    for x,z,s,c in((48,48,1,CLAY),(57,55.6,1.1,CLAY*.8),(61.6,51.4,1,CLAY)):r.put('flowerpot',x,z,9.05,0,s,c,False);r.put(('daisy','tulip','bell')[int(x)%3],x,z,9.05+2*s,0,1.5,[ONE,CRIM,PURP][int(x)%3],False)
    # watering can
    with T.push(r.P(68.6,58.4,gh2(68.6,58.4)-.05,-.7)):
        g=T.of(METAL);TC=TEAL*.9;g.lathe([(0,0),(3.0,0),(3.05,.15),(2.7,4.9),(2.75,5.05),(2.5,5.05),(2.4,4.4),(0,4.2)],TC,None,36);g.lathe([(3.06,1.0),(3.12,1.1),(3.04,1.2)],GOLD*.6,None,36);g.tube(curve([(0,-2.6,1.0),(0,-4.6,2.6),(0,-6.0,5.4)],14),np.linspace(.62,.36,14),TC,14);g.lathe([(.3,0),(.95,.5),(.95,.62),(0,.75)],GOLD*.6,mv(0,-6.0,5.3)@rot('x',.55),20);g.tube(curve([(0,2.6,1.2),(0,4.4,2.6),(0,4.0,5.4),(0,1.0,6.6),(0,-1.8,5.2)],26),.20,TC,10)
    r.ccyl(68.6,58.4,3.05,-1,5.1)
    # the gnome
    with T.push(r.P(101.5,29,gh2(101.5,29),-1.9)):
        g=T.of(GLOSS);g.lathe([(0,0),(1.5,0),(1.75,.4),(1.8,1.8),(1.45,3.4),(1.0,4.2),(0,4.4)],BLUE*.7,None,30);g.lathe([(1.82,1.75),(1.9,1.8),(1.9,2.15),(1.8,2.2)],DARK*.5,None,30);g.of(METAL).box((0,-1.86,1.97),(.6,.14,.6),GOLD,bev=.05);g.of(GLOSS);blob(g,(0,-.1,4.9),1.05,srgb('#d9a684'),1,.0,18,12);blob(g,(0,-1.1,4.85),.28,srgb('#d08a70'),1,0,10,8);g.lathe([(1.18,5.1),(1.25,5.25),(.95,6.4),(.35,8.2),(0,8.7)],CRIM*.9,rot('x',-.06),26)
        for x in(-.4,.4):blob(g,(x,-1.0,5.1),.12,W(.02),1,0,8,6)
        blob(g,(0,-.95,3.9),.95,BONE,9,.16,16,12,(1.0,.7,1.25))
        for s in(-1,1):blob(g,(s*.75,-1.3,.25),.72,DARK*.4,1,.0,12,8,(.8,1.3,.7));g.tube(curve([(s*1.25,0,3.6),(s*2.0,-.5,2.8),(s*1.3,-1.5,2.5)],10),.42,BLUE*.7,12);blob(g,(s*1.1,-1.6,2.5),.40,srgb('#d9a684'),1,0,10,8)
    r.ccyl(101.5,29,1.95,-1,8)
    # hand fork and trowel stuck in the ground
    for x,z,a,t in((44.5,16,.5,.16),(87.5,29,2.2,-.18)):
        h=gh2(x,z)
        with T.push(r.P(x,z,h,a)@rot('x',t)):
            T.of(WOOD).lathe([(.26,4.3),(.36,4.6),(.30,5.6),(.38,7.0),(.34,7.4),(.12,7.6),(0,7.6)],CRIM*.8,None,18);T.of(METAL).lathe([(.30,4.1),(.33,4.15),(.33,4.7),(.29,4.75)],GOLD*.6,None,18);T.torus((0,0,7.55),.16,.035,GOLD*.6) if hasattr(T,'torus') else None
            T.tube(curve([(0,.02,1.9),(0,.30,2.7),(0,.10,3.5),(0,0,4.3)],12),.13,W(.34),10)
            if x<60:   # a scooped blade, worn bright along its edge and rusty in the middle
                wd=lambda v:.98*(1-max(0,(.62-v)/.62)**2.2)*(1-max(0,(v-.82)/.18)**2*.75)
                for sd,o in((1,0),(-1,.06)):
                    for lo,hi,co in((0,.80,None),(.80,1,W(.72))):
                        for m in(-1,1):
                            def f(p,v,m=m,lo=lo,hi=hi,sd=sd,o=o):e=(lo+(hi-lo)*(p if sd*m>0 else 1-p))*m;X=e*wd(v);return (X,-.34*(1-e*e)*wd(v)+.30+o-.16*v,-1.6+4.0*v),(X*.8,v*3)
                            T.grid(f,5,14,co if co is not None else srgb('#7d6a5c')*.8)
            else:
                for m in(-1,0,1):T.tube(curve([(0,.02,2.0),(m*.62,.05,1.75),(m*.72,.16,.6),(m*.66,-.05,-1.0)],12),np.linspace(.12,.075,12),W(.44),8)
        r.ccyl(x,z,.55,h-1,h+7)
    # sundial hill
    X,Z,_=DIAL;H0=gh2(X,Z);T.of(STONE).lathe([(0,.0),(8.2,0),(8.25,.1),(8.1,.2),(7.7,.22),(7.6,.16),(6.2,.16),(6.1,.22),(5.7,.22),(5.6,.16),(0,.16)][::1],srgb('#a5a69f'),r.P(X,Z,H0-.02),60);r.ccyl(X,Z,8.2,H0-1,H0+.14)
    T.of(STONE).grid(lambda a,b:((5.6*(1-.999*b)*cos(a*2*pi),5.6*(1-.999*b)*sin(a*2*pi),.172),(5.6*(1-b)*cos(a*2*pi),5.6*(1-b)*sin(a*2*pi))),48,5,srgb('#b3b2a6'),r.P(X,Z,H0-.0),us=.22)
    for i in range(16):a=i*pi/8;L=(5.0,3.2)[i%2];w_=(.52,.30)[i%2];C_=(srgb('#7d8790'),srgb('#96958a'))[i%2];T.prism([(.9,-w_*.5),(L,0),(.9,w_*.5)],.012,C_,r.P(X,Z,H0)@mv(0,0,.178)@rot('z',a),bev=.002)
    NUM=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];GW={'I':.16,'V':.42,'X':.42}
    for i,n in enumerate(NUM):   # hours cut into the ring
        tw=sum(GW[c] for c in n)+.08*(len(n)-1);x_=-tw/2;M_=r.P(X,Z,H0)@rot('z',-i*pi/6)@mv(0,6.9,.17)
        for c in n:
            xc=x_+GW[c]/2;x_+=GW[c]+.08
            for sx_,an in {'I':[(0,0)],'V':[(-.09,.22),(.09,-.22)],'X':[(0,.42),(0,-.42)]}[c]:T.of(STONE).box((0,0,0),(.09,.86,.03),srgb('#4c4f52'),M_@mv(xc+sx_,0,0)@rot('z',an),bev=.004)
    for i in range(0):a=i*pi/6;T.of(STONE).box((6.9,0,.17),(1.0 if i%3==0 else .6,.22,.05),srgb('#6c6f70'),r.P(X,Z,H0)@rot('z',a),bev=.01)
    T.of(METAL).prism([(0,0),(2.6,0),(0,3.4)],.14,GOLD*.55,r.P(X+11.3,Z+1.2,gh2(X+11.3,Z)-.12,pi/2)@rot('x',pi/2-.24),bev=.03);r.cbox(X+11.5,Z,.35,1.35,H0-3,H0+2.6)   # the fin has been pulled out and propped against the fence
    for i in range(8):a=i*pi/4+.39;r.put('gardenlamp' if i%2==0 else 'lavender',X+9.6*cos(a),Z+9.6*sin(a),None,0,.8 if i%2==0 else 1.3,PURP*1.2)
    # toadstool ring
    X,Z,_=RINGC
    for i in range(9):a=i*2*pi/9+.2;(None if i in(4,) else r.put('toadstool',X+8.0*cos(a),Z+8.0*sin(a),None,a,[1.5,1.1,1.8,1.25][i%4],CRIM if i%3 else CRIM*.8))
    r.put('brazier',X-2.6,Z-5.8,None);r.put('brazier',X+5,Z+3.6,None);r.put('crate',X+4.6,Z-3.6,None,.3,1.1);r.put('basket',X-4.4,Z+4.2,None);r.put('rock',X+1.4,Z+6.2,None,1,1.2)
    # pond life
    for i in range(9):a=i*2.4;d=2.2+.62*i;r.put('lily',POND[0]+d*cos(a),POND[1]+d*sin(a)*.86,-.44,a,.8+.5*k.uniform(),solid=False);(r.put('lotus',POND[0]+d*cos(a),POND[1]+d*sin(a)*.86,-.36,a,.9,[ONE,PINK*1.3][i%2],False) if i%3==0 else None)
    for t in np.linspace(.0,1,8):r.put('step',67.2+t*19.4,43.2+3.4*sin(t*3.0),-.36+.02*sin(t*9),t*5,1.05)
    for i in range(26):a=k.uniform(0,6.28);d=k.uniform(9.4,10.8);x,z=POND[0]+d*cos(a),POND[1]+d*sin(a)/1.12;(None if abs(z-44)<2.6 else r.put('reeds',x,z,gh2(x,z),a,k.uniform(.7,1.1)))
    # drifts of flowers, ferns, stones
    clr=[(*DIAL[:2],10),(*RINGC[:2],9.6),(*BENCH,11),(POND[0],POND[1],11.5),(72,-10,5)];ok=lambda x,z:pdist(x,z)>2.6
    def drift(n,x,z,rr,m,tint,sc_=(.85,1.2)):
        for i in range(m):
            a=k.uniform(0,6.28);d=rr*math.sqrt(k.uniform());X,Z=x+d*cos(a),z+d*sin(a)
            if pdist(X,Z)<2.0 or not(36<X<108 and -9<Z<64):continue
            r.put(n,X,Z,None,k.uniform(0,6.28),k.uniform(*sc_),tint[k.integers(len(tint))],False)
    drift('daisy',50,20,3.4,9,[ONE]);drift('daisy',84,22,3.6,10,[ONE]);drift('tulip',60,20,3,10,[CRIM*1.1,GOLD,PINK]);drift('tulip',82,32,3.2,11,[CRIM*1.1,ORNG,PINK]);drift('bell',44,33,3.2,14,[PURP*1.3,BLUE*1.3]);drift('bell',101,8,3.4,13,[BLUE*1.4,PURP*1.3]);drift('lavender',72,33,3.0,12,[PURP*1.4]);drift('lavender',104,40,3.2,12,[PURP*1.4]);drift('daisy',41,46,3,9,[ONE,PINK*1.3]);drift('tulip',74,63,2.6,8,[GOLD,CRIM]);drift('daisy',62,1,3.6,10,[ONE]);drift('bell',84,-3,3,10,[PURP*1.3]);drift('daisy',92,40,2.8,8,[ONE]);drift('tulip',42,8,3.2,10,[PURP,PINK]);drift('lavender',56,8,3,10,[PURP*1.4]);drift('bell',88,64,2.4,7,[BLUE*1.4])
    r.scatter(['hosta','fern','fern'],46,ok,clear=clr,solid=False,sc_=(.9,1.5));r.scatter(['rock','rock','boulder'],20,ok,clear=clr,sc_=(.7,1.3));r.scatter(['bush'],9,lambda x,z:pdist(x,z)>5,clear=clr,sc_=(.7,1.1),avoid=2.4);r.scatter(['toadstool'],16,ok,tint=[CRIM,ORNG,BONE*.8],clear=clr,sc_=(.35,.8));r.scatter(['twig','acorn','fallenleaf','fallenleaf'],42,lambda x,z:True,tint=[ORNG*.7,CRIM*.6,GOLD*.6],clear=[(POND[0],POND[1],10)],solid=False,sc_=(.7,1.2))
    for x,z in((39,21.5),(39,28.5),(52,28.2),(61.5,30.6),(68.4,24.6),(69.4,8),(69.2,.6),(69.4,-7),(84,33.6),(94.2,44),(82,13.4),(58,41)):r.put('gardenlamp',x,z,None,0,.85)
    for i in range(9):t=i/8;x,z=70.4+.9*sin(i*2.),12-22*t;r.put('step',x+1.4,z,gh2(x+1.4,z)-.04,i,.8)
    r.mark('camp',54,51.4,None,id='bench',name='The Potting Bench',r=9);r.mark('camp',94,14,None,id='ring',name='Toadstool Ring',r=8);r.mark('boss',97,56,None,id='snow',name='Snowdrop',r=7.8);r.mark('spot',38,24.5,None,id='gardenIn')
# =========================================================================================== Big Red's dollhouse
def pane(E,P,w,h,top,col,warm=1.):
    """a lit window: bright low down where the lamp is, with a curtain drawn back on each side. P(x,y,d): d towards the viewer"""
    def q(a,b,c,d,k):E.add([P(*a),P(*b),P(*c),P(*d)],[[0,1,2,3]],[[(0,0)]*4],A2(tuple(np.array(col)*k)))
    n=10
    for i in range(n):y0,y1=h*i/n,h*(i+1)/n;v=(i+.5)/n;q((-w/2,y0,0),(w/2,y0,0),(w/2,y1,0),(-w/2,y1,0),(1.75-1.25*v**.8)*np.array([1,1+.5*(1-v),1+.6*(1-v)])*warm)
    e=lambda v:w*(.15+.27*abs((v-.30)/.70)**1.6 if v>.30 else .15+.07*((.30-v)/.30)**.8)
    for s in(-1,1):
        for j in range(5):
            for i in range(n):
                v0,v1=i/n,(i+1)/n;f=lambda v,t:s*(w/2-e(v)*t);t0,t1=j/5,(j+1)/5;k=np.array([.42,.10,.10])*(.55+.45*(j%2))*(1.15-.6*(v0+v1)/2)
                Q=[(f(v0,t0),h*v0,.03),(f(v0,t1),h*v0,.03),(f(v1,t1),h*v1,.03),(f(v1,t0),h*v1,.03)];q(*(Q if s<0 else Q[::-1]),k)
def fort():
    r=Region('fort',50,94,-62,-12);T=r.T;q=r.q;r.sun=dict(dir=(-.46,-.70,-.54),e=5.2,col=(.62,.78,1.));r.sky=(.085,.12,.23);r.cbox(72,-37,24,27,-2,0)
    tiles(r.G,50,94,-36,-12,2.,srgb('#8d8a80'),srgb('#77736c'),k=STONE);tiles(r.G,56,88,-62,-36,2.,srgb('#e6d3c4'),srgb('#8a2f34'))
    # block walls
    def bw(x0,z0,x1,z1,n=5,hole=None):
        L=math.hypot(x1-x0,z1-z0);m=round(L/1.9);yaw=math.atan2(z0-z1,x1-x0)
        for row in range(n):
            o=.95 if row%2 else 0
            for i in range(m+(1 if row%2 else 0)):
                a=max(0,i*1.9-o);b=min(L,i*1.9-o+1.9)
                if b-a<.2:continue
                t=(a+b)/2/L;c=[CRIM*.62,CREAM*.7,CRIM*.5,PALE*.7][(i*3+row*5)%4]*q.uniform(.85,1.1)
                if hole and row<hole[2]:   # leave the way into the passage open, and end the row cleanly on either side
                    lo,hi=hole[0]-z0,hole[1]-z0
                    if a>=lo and b<=hi:continue
                    if a<lo<b:b=lo
                    elif a<hi<b:a=hi
                    if b-a<.12:continue
                    t=(a+b)/2/L
                r.box(x0+(x1-x0)*t,z0+(z1-z0)*t,b-a-.02,1.1,row*.92,row*.92+.9,c,yaw,solid=False,bev=.05)
        if not hole:r.cbox((x0+x1)/2,(z0+z1)/2,L/2,.55,-1,n*.92,yaw)
        else:
            for a,b,h in((z0,hole[0],-1),(hole[1],z1,-1),(hole[0],hole[1],hole[2]*.92)):r.cbox(x0,(a+b)/2,.55,(b-a)/2,h,n*.92)
            r.box(x0,(hole[0]+hole[1])/2,1.2,hole[1]-hole[0],-.3,.02,PALE*.7,bev=.03)
        for i in range(int(L/2.6)):t=(i+.5)/int(L/2.6);r.box(x0+(x1-x0)*t,z0+(z1-z0)*t,1.3,1.1,n*.92,n*.92+1.0,CREAM*.7 if i%2 else CRIM*.6,yaw,solid=False,bev=.06)
    bw(50.6,-12.6,68.6,-12.6);bw(75.4,-12.6,93.4,-12.6);bw(50.6,-35.4,50.6,-12.6,hole=(-22.65,-20.35,3));bw(93.4,-12.6,93.4,-35.4)
    for x in(67.6,76.4):
        r.box(x,-12.6,2.4,2.4,0,7.2,CRIM*.6,bev=.08);r.box(x,-12.6,2.8,2.8,7.2,7.7,CREAM*.7,bev=.06);T.of(GLOSS).lathe([(1.75,7.7),(1.7,7.8),(.05,10.8),(0,10.8)],TEAL*.6,r.P(x,-12.6),24);r.put('banner',x,-11.2,6.6,0)
    r.box(72,-12.6,7,1.0,5.6,6.6,DARK,bev=.06);r.cbox(72,-12.6,3.5,.5,5.6,6.6)
    r.box(72,-12.35,7.2,1.5,-.12,.09,srgb('#9a958a'),bev=.05,solid=False);[r.box(72+d,-11.4+.12*sin(d*3),1.5,.9,-.12,.045,srgb('#8b877d')*q.uniform(.85,1.1),q.uniform(-.12,.12),bev=.04,solid=False) for d in(-2.7,-1.0,.7,2.4)]
    for x in(52.,92.):
        T.of(STONE).lathe([(2.3,0),(2.2,.6),(2.0,6.0),(2.4,6.6),(2.4,7.4),(2.0,7.4)],CREAM*.6,r.P(x,-34),26);T.of(GLOSS).lathe([(2.7,7.4),(2.6,7.6),(0,12.2)],CRIM*.6,r.P(x,-34),26);r.ccyl(x,-34,2.2,-1,8)
    # the dollhouse front
    PW=srgb('#d8a7a0');TR=CREAM*.85
    def front(a,b,c,d,col=PW):
        n=max(1,round((b-a)/2));T.of(WOOD).grid(lambda s,t:((a+(b-a)*s,36,c+(d-c)*t),(c+(d-c)*t,(a+(b-a)*s))),n,max(1,round((d-c)/2)),col,us=.4)
    def hole(x,y,w,h):r.box(x,-35.86,w+.8,.4,y-.35,y,TR,solid=False,bev=.05);r.box(x,-35.86,w+.8,.4,y+h,y+h+.4,TR,solid=False,bev=.05);[r.box(x+s*(w/2+.18),-35.86,.36,.4,y,y+h,TR,solid=False,bev=.05) for s in(-1,1)];r.box(x,-35.94,.16,.2,y,y+h,TR,solid=False,bev=.03);r.box(x,-35.94,w,.2,y+h*.5,y+h*.5+.16,TR,solid=False,bev=.03);pane(r.E,lambda a,b,d,x=x,y=y:(x+a,35.99-d,y+b),w,h,0,A2((1.7,.42,.16))*.55);r.areas.append(dict(p=(x,-35.3,y+h/2),d=(0,-.4,1),size=(w,h),e=40,col=(1,.35,.16)))
    front(54,69.4,0,14);front(74.6,90,0,14);front(69.4,74.6,6.2,14)
    P=[(54,14),(90,14),(72,25)];T.add([(p[0],36,p[1]) for p in P],[[0,1,2]],[[(p[1]*.4,p[0]*.4) for p in P]],PW)
    for x,y in((58.5,1.6),(64.5,1.6),(79.5,1.6),(85.5,1.6),(58.5,8),(64.5,8),(72,8.4),(79.5,8),(85.5,8)):hole(x,y,3.0,4.0)
    hole(72,16,3,3.6);r.box(72,-35.7,36.6,.7,6.7,7.1,TR,solid=False,bev=.06) if False else None
    for x0,x1 in((54,69.4),(74.6,90)):r.box((x0+x1)/2,-35.8,x1-x0,.5,6.6,7.0,TR,solid=False,bev=.05)
    for s in(-1,1):   # roof edges
        a=math.atan2(11,18);T.of(WOOD).box((0,0,0),(23.4,3.0,.6),CRIM*.45,mv(72+s*9.6,35.2,19.6+.3)@rot('y',s*a),bev=.08)
        r.box(72+s*17.9,-35.7,.8,.8,0,14.4,TR,solid=False,bev=.06);r.box(72+s*2.9,-35.6,.7,.9,0,6.5,TR,solid=False,bev=.06)
    r.box(72,-35.4,8.2,1.6,6.2,6.9,TR,solid=False,bev=.08);r.cbox(61.7,-36.3,7.7,.35,-1,25);r.cbox(82.3,-36.3,7.7,.35,-1,25);r.cbox(72,-36.3,2.6,.35,6.2,25);r.cbox(52,-36.3,2.2,.5,-1,12);r.cbox(92,-36.3,2.2,.5,-1,12)
    for x in(51.6,92.4):r.box(x,-36.2,4.4,.9,0,8.,CRIM*.5,bev=.08,solid=False)
    # the hall
    pk=[srgb('#c98a86'),srgb('#e2c4a6')]
    def side(x0,z0,x1,z1,hs=()):wall(r,x0,z0,x1,z1,0,13,hs,lower=CREAM*.9,upper=pk,stripe=1.4,wains=3)
    r.col=[c for c in r.col if not(c[0]==0 and abs(c[2]+48.325)<.5 and c[4]<.4 and c[3]>11)];side(56,-60,56,-36.65);side(88,-36.65,88,-60);side(88,-60,56,-60);side(56,-36.65,69.4,-36.65);side(74.6,-36.65,88,-36.65);side(69.4,-36.65,74.6,-36.65,[(0,5.2,0,6.2)])
    T.of(STONE).grid(lambda a,b:((56+32*a,60-23.35*b,13),(32*a,23*b)),8,6,CREAM*.7,us=.25)
    for x in(64,72,80):r.box(x,-48.3,.6,23.4,12.4,13,CREAM*.8,solid=False,bev=.05)
    for z in(-42,-48.5,-55):   # tall red windows
        for sx in(56.06,87.94):
            s=1 if sx<72 else -1;pane(r.E,lambda a,b,d,sx=sx,s=s,z=z:(sx+d*s,-(z+a*s),4.2+b),2.6,6.4,0,A2((1.6,.22,.10))*.6);r.box(sx+.1*s,z,.3,.16,4.2,10.6,TR,solid=False,bev=.02);r.box(sx+.1*s,z,.3,2.6,7.3,7.5,TR,solid=False,bev=.02)
            for d in(-1.42,1.42):r.box(sx+.1*s,z+d,.4,.28,4.,10.8,TR,solid=False,bev=.03)
            for y in(4.0,10.8):r.box(sx+.12*s,z,.5,3.2,y-.15,y+.15,TR,solid=False,bev=.03)
            r.areas.append(dict(p=(sx+.5*s,z,7.4),d=(s,-.35,0),size=(2.6,6.4),e=95,col=(1,.20,.10)))
    r.box(72,-57.6,14,4.6,0,1.0,CRIM*.5,bev=.08);r.box(72,-54.9,14.6,1.0,0,.5,CRIM*.45,bev=.06)   # dais and throne
    with T.push(r.P(72,-58.2,1.0)):T.of(WOOD).box((0,0,.9),(3.6,2.6,.5),GOLD*.6,bev=.1);T.box((0,1.1,3.0),(3.6,.5,4.6),GOLD*.6,bev=.15);T.of(CLOTH).box((0,.8,2.8),(2.9,.3,3.6),CRIM*.7,bev=.12);T.box((0,-.1,1.25),(3.0,2.2,.4),CRIM*.7,bev=.12);T.of(WOOD);[T.box((s*1.7,-.2,1.5),(.5,2.6,.9),GOLD*.6,bev=.1) for s in(-1,1)];T.of(GLOSS);letter(T,'heart',2.2,CRIM,mv(0,.82,5.7))
    r.cbox(72,-58.6,1.9,1.4,1,6)
    T.of(CLOTH).box((0,0,.03),(5.4,17,.05),CRIM*.55,r.P(72,-45.8),bev=.01);[T.box((s*2.5,0,.035),(.22,17,.055),GOLD*.7,r.P(72,-45.8),bev=.005) for s in(-1,1)]
    for x,z,a,c in((59,-39.5,.6,TEAL),(85,-39.6,-.6,PURP)):r.put('sofa',x,z,0,a,1.,c)
    r.put('roundtable',59,-57,0);r.put('chair',61.3,-56.2,0,-1.8,1,RED);r.put('roundtable',85,-57,0);r.put('chair',82.7,-56.2,0,1.8,1,RED)
    for x,z in((64.6,-55.6),(79.4,-55.6),(58,-47),(86,-47)):r.put('brazier',x,z,0)
    for x in(64,80):r.put('banner',x,-59.7,10.4,0,1.5)
    r.put('lantern',66,-46,9.6,sc_=1.4);r.put('lantern',78,-46,9.6,sc_=1.4)
    # courtyard
    for n,x,z,a,s,c in(('crate',55,-16,.2,1.3,None),('crate',56.9,-15.4,-.2,1,None),('crate',88.6,-16,.1,1.4,None),('bigblock',55.2,-20.6,.4,1,CRIM),('block',62.4,-22.8,.1,1,GOLD),('bigblock',89.0,-26.0,-.3,1,CRIM),('bigspool',57,-30.6,0,1.1,CRIM),('yarn',87.4,-31,0,1.3,CRIM),('drum',66.2,-32.4,0,1.2,CRIM),('drum',77.8,-32.4,0,1.2,CRIM),('basket',63.4,-16.4,0,1,None),('basket',81.2,-16.8,0,1,None),('basket',54.6,-24.6,0,1,None),('basket',89.4,-22,0,1,None),('brazier',67.6,-16.4,0,1,None),('brazier',76.4,-16.4,0,1,None),('brazier',66.4,-34,0,1,None),('brazier',77.6,-34,0,1,None),('towels',58.4,-27,.4,1,CRIM)):r.put(n,x,z,0,a,s,c)
    for x in(57,87):r.put('banner',x,-14.4 if False else -13.3,4.4,pi)
    r.areas.append(dict(p=(72,-48,12.2),d=(0,-1,.01),size=(26,18),e=420,col=(1,.45,.34)))
    r.mark('camp',72,-24,0,id='yard',name='The Courtyard',r=11);r.mark('boss',72,-47,0,id='red',name='Big Red',r=10.5);r.mark('gate',72,-12.6,0,id='gate')
# =========================================================================================== inside the walls
def walls():
    """Between the rooms: laundry vent, the hollow beside the workshop, the run behind its window, the old flue, the courtyard wall."""
    r=Region('walls',-46,50,-31,10);T=r.T;q=np.random.default_rng(41);r.sun=dict(dir=(.30,-.86,.41),e=16.,col=(1.,.74,.44));r.sky=(.05,.055,.07)
    LATH=srgb('#a8855c');PLA=srgb('#6e5a48');STUD=srgb('#8a6238');DUST=srgb('#8f8378');BRICK=srgb('#7a4436');BATT=srgb('#d8848c');F1=-.40;PIT=-2.6
    def boards(x0,x1,z0,z1,h,col=srgb('#8d6a48'),w=.92,al='x',g=None,h2=None):
        """floorboards. h2: height at the far end, for a slope along z"""
        g=(g or r.G).of(WOOD);A,B,C_,D=(x0,x1,z0,z1) if al=='x' else (z0,z1,x0,x1);n=max(1,round((D-C_)/w));w=(D-C_)/n
        for i in range(n):
            a=A;o=q.uniform(0,3)
            while a<B-.01:
                b=min(B,a+q.uniform(2.4,4.4));b=B if B-b<.8 else b;c0,c1=C_+i*w+.012,C_+(i+1)*w-.012;c=col*q.uniform(.72,1.12);Z=lambda z:h if h2 is None else h+(h2-h)*(z-z0)/(z1-z0)
                P=[(a+.01,-c1,Z(c1)),(b-.01,-c1,Z(c1)),(b-.01,-c0,Z(c0)),(a+.01,-c0,Z(c0))] if al=='x' else [(c0,-(b-.01),h),(c1,-(b-.01),h),(c1,-(a+.01),h),(c0,-(a+.01),h)]
                uv=[(a*.35+o,c1*.35),(b*.35+o,c1*.35),(b*.35+o,c0*.35),(a*.35+o,c0*.35)] if al=='x' else [(-b*.35+o,c0*.35),(-b*.35+o,c1*.35),(-a*.35+o,c1*.35),(-a*.35+o,c0*.35)]
                g.add(P,[[0,1,2,3]],[uv],c);a=b
    def side(x0,z0,x1,z1,h0,h1,holes=(),mat='lath',st=3.1,batt=.22):
        """bare inside of a wall; the way is on the left walking from 0 to 1. holes: (from,to,bottom,top)"""
        L=math.hypot(x1-x0,z1-z0);yaw=math.atan2(z0-z1,x1-x0);M=mv(x0,-z0,0)@rot('z',yaw);cuts=sorted({0,L,*[v for h in holes for v in h[:2]]});ix,iz=(z1-z0)/L,-(x1-x0)/L
        def quad(a,b,c,d,y,col,k,us=.3):T.of(k).grid(lambda s,t:((b+(a-b)*s,y,c+(d-c)*t),(b+(a-b)*s+x0,c+(d-c)*t)),max(1,round((b-a)/3)),max(1,round((d-c)/3)),col,M,us=us)
        for a,b in zip(cuts,cuts[1:]):
            H=[h for h in holes if h[0]<(a+b)/2<h[1]];sp=[(h0,h1)] if not H else [(h0,H[0][2]),(H[0][3],h1)]
            for c,d in sp:
                if d<=c+.02:continue
                m=(a+b)/2;r.cbox(x0+(x1-x0)*m/L-ix*.4,z0+(z1-z0)*m/L-iz*.4,(b-a)/2,.4,c-(1 if c<=h0 else 0),d,yaw)
                quad(a,b,c,d,0,(BRICK if mat=='brick' else PLA)*.8,STONE,.3)
                if mat=='brick':
                    y=c+.05;row=0
                    while y<min(d,c+9)-.3:
                        x=a-(.6 if row%2 else 0)
                        while x<b-.05:
                            u,v=max(a,x),min(b,x+1.14)
                            if v-u>.15 and q.random()<.9:quad(u,v,y,y+.44,.05+.03*q.random(),BRICK*q.uniform(.6,1.25),STONE,.5)
                            x+=1.2
                        y+=.5;row+=1
                else:
                    y=c+.12
                    while y<d-.2:
                        x=a
                        while x<b-.05:
                            e=min(b,x+q.uniform(2.2,4.2));e=b if b-e<.6 else e
                            if q.random()<.86:quad(x,e,y,min(y+.30,d),.05,LATH*q.uniform(.55,1.05),WOOD,.35)
                            x=e+.03
                        y+=.42
        n=max(1,round(L/st))
        for i in range(n+1):
            a=i*L/n
            if any(h[0]-.3<a<h[1]+.3 for h in holes):continue
            T.of(WOOD).box((a,.14,(h0+h1)/2),(.34,.40,h1-h0),STUD*q.uniform(.7,1.),M,bev=.04,us=.35)
            if mat=='lath' and i<n and q.random()<batt and not any(h[0]<a+st and h[1]>a for h in holes):   # wool stuffed between two studs
                hh=q.uniform(1.6,min(4.5,h1-h0-.5));T.of(CLOTH).box((a+L/n/2,.14,h0+hh/2),(L/n-.4,.44,hh),BATT*q.uniform(.5,.75),M,bev=.16)
        T.of(WOOD).box((L/2,.13,h1-.16),(L,.34,.32),STUD*.7,M,bev=.03)
        for a,b in zip([0,*[h[1] for h in holes if h[2]<=h0]],[*[h[0] for h in holes if h[2]<=h0],L]):
            if b>a:T.box(((a+b)/2,.12,h0+.13),(b-a,.30,.26),STUD*.75,M,bev=.03)
    def lid(x0,x1,z0,z1,h,gaps=()):
        """boards overhead. gaps: places where a board has slipped and light falls in"""
        w=.98;n=round((z1-z0)/w);w=(z1-z0)/n
        for i in range(n):
            z=z0+i*w;cut=[g for g in gaps if g[2]<z+w/2<g[3]];a=x0
            for g in sorted(cut):
                if g[0]>a:T.of(WOOD).add([(a,-z,h),(g[0],-z,h),(g[0],-(z+w),h),(a,-(z+w),h)],[[0,1,2,3]],[[(a*.3,z*.3),(g[0]*.3,z*.3),(g[0]*.3,(z+w)*.3),(a*.3,(z+w)*.3)]],DARK*q.uniform(.6,.9))
                a=g[1]
            if a<x1:T.of(WOOD).add([(a,-z,h),(x1,-z,h),(x1,-(z+w),h),(a,-(z+w),h)],[[0,1,2,3]],[[(a*.3,z*.3),(x1*.3,z*.3),(x1*.3,(z+w)*.3),(a*.3,(z+w)*.3)]],DARK*q.uniform(.6,.9))
        r.cbox((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,h,h+.6)
        for x in np.arange(x0+1.6,x1,3.2):r.box(x,(z0+z1)/2,.42,z1-z0,h-.7,h,STUD*.6,solid=False,bev=.04)
    def bulbs(P,p=3.2,every=4.6,sag=.5):
        """a string of fairy lights along a line of points: somebody has been this way before"""
        cs=[(1.,.62,.26),(1.,.42,.30),(.55,.80,1.),(1.,.80,.42),(.62,1.,.60)];L=[];k=0
        for (a,b) in zip(P,P[1:]):
            A,B=A2(a),A2(b);d=math.dist(a,b);m=max(2,int(d/.8))
            for i in range(m):t=i/m;c=A*(1-t)+B*t;L.append((c[0],-c[1],c[2]-sag*4*t*(1-t)))
        L.append((P[-1][0],-P[-1][1],P[-1][2]));T.of(GLOSS).tube(L,.022,GREEN*.25,4)
        acc=99
        for i,v in enumerate(L[:-1]):
            acc+=math.dist(v,L[i+1])
            if i%2==0:c=cs[k%5];k+=1;r.E.lathe([(0,-.30),(.07,-.24),(.09,-.14),(.05,-.03),(0,-.03)],A2(c)*2.6,mv(*v),8);T.of(GLOSS).lathe([(.05,-.05),(.055,.02),(0,.03)],GREEN*.3,mv(*v),8)
            if acc>=every:acc=0;r.light(v[0],-v[1],v[2]-.45,cs[(k-1)%5],p)
    def pipe(P,rad,col,k=METAL,solid=False,flange=0):
        T.of(k).tube(curve([(x,-z,h) for x,z,h in P],len(P)*7),rad,col,12)
        if flange:
            for (a,b) in zip(P,P[1:]):
                m=[(a[i]+b[i])/2 for i in range(3)];d=A2(b)-A2(a);yaw=math.atan2(d[0],d[1]);T.of(METAL).lathe([(rad,-.13),(rad+.11,-.13),(rad+.11,.13),(rad,.13)],col*.8,r.P(m[0],m[1],m[2],yaw)@rot('x',pi/2),14)
    def tunnel(x0,x1,z0,z1,h0,h1,al='x',col=STUD*.8):
        if al=='x':
            for z in(z0-.14,z1+.14):r.box((x0+x1)/2,z,x1-x0,.28,h0,h1,col,bev=.03)
            r.box((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0+.56,h1,h1+.24,col*.8,bev=.03)
        else:
            for x in(x0-.14,x1+.14):r.box(x,(z0+z1)/2,.28,z1-z0,h0,h1,col,bev=.03)
            r.box((x0+x1)/2,(z0+z1)/2,x1-x0+.56,z1-z0,h1,h1+.24,col*.8,bev=.03)
    fl=lambda x0,x1,z0,z1,h:r.cbox((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,h-1,h)
    # ---------------- the pipe run, behind the laundry
    boards(-44.5,-38,5.2,9.3,F1,al='z');fl(-44.5,-38,5.2,9.3,F1);boards(-44.5,-38,2.4,5.2,0,h2=F1);r.col.append([1,-41.25,3.8,3.25,1.4,0,-1.4,0,F1]);boards(-44.5,-38,-5,2.4,0);fl(-44.5,-38,-5,2.4,0)
    side(-44.5,-5,-44.5,9.3,0-.4,7);side(-44.5,9.3,-38,9.3,F1,7,[(2.2,4.6,F1,2.3)]);side(-38,9.3,-38,2,F1,7);side(-38,2,-32,2,0,7,batt=.8);side(-32,-5,-44.5,-5,0,7)
    boards(-42.3,-39.9,9.3,10.02,F1,al='z');r.cbox(-41.1,9.8,1.2,.6,F1-1,F1);tunnel(-42.3,-39.9,9.3,10.0,F1,2.3,'z');lid(-44.5,-38,-5,9.3,7);lid(-38,-32,-5,2,7)
    boards(-38,-32,-5,2,0);fl(-38,-32,-5,2,0)
    CU=srgb('#b5703f');LEAD=W(.42)
    pipe([(-43.6,9.2,4.6),(-43.6,4,4.6),(-43.6,-2,4.6),(-43.2,-4.1,4.2),(-41,-4.35,3.9),(-36,-4.35,3.9),(-32.2,-4.35,3.9)],.42,CU*.8,flange=1);pipe([(-43.7,9.2,1.1),(-43.7,3,1.1),(-43.7,-3.6,1.1),(-43.7,-4.2,-.5)],.30,LEAD,flange=1);pipe([(-38.7,9.2,5.6),(-38.7,3,5.6),(-37.6,1.3,5.6),(-32.2,1.3,5.6)],.24,LEAD,flange=1)
    T.of(METAL).lathe([(.62,-.06),(.74,0),(.62,.06),(.5,0),(.62,-.06)],CRIM*.8,r.P(-42.7,1.2,1.35)@rot('y',pi/2),22);[T.tube([(-42.7,-1.2,1.35),(-42.7,-1.2+.6*cos(a),1.35+.6*sin(a))],.05,CRIM*.7,6) for a in(0,2.09,4.19)];T.tube([(-43.6,-1.2,1.35),(-42.7,-1.2,1.35)],.07,W(.4),8);r.cbox(-43.5,2.3,.75,7,F1-.5,1.5)
    # ---------------- the hollow: everything that ever rolled under a skirting board ended up here
    X0,X1,Z0,Z1,HH=-32,-12,-17,9,13
    boards(X0,X1,Z0,Z1,0);fl(X0,X1,Z0,Z1,0)
    side(X0,Z0,X0,Z1,0,HH,[(12,19,0,7)]);side(X0,Z1,X1,Z1,0,HH);side(X1,Z1,X1,Z0,0,HH,[(7.05,8.65,0,2.15),(19.6,26-.01,0,8)]);side(X1,Z0,X0,Z0,0,HH,[(9.2,11.6,0,2.8)]);r.box(-22.4,-18.0,2.4,2.2,-.3,0,OAK*.7,bev=.02);[r.box(-22.4+s*1.32,-18.0,.26,2.2,-.4,3.0,STUD*.8,bev=.03) for s in(-1,1)];r.box(-22.4,-18.0,2.9,2.2,2.8,3.05,STUD*.7,solid=False,bev=.03)
    lid(X0,X1,Z0,Z1,HH,[(-28,-23,-9.4,-7.4),(-21,-17,-4.4,-2.4),(-25,-20,1.2,3.2)])
    tunnel(-12,-9.6,.35,1.95,0,2.1);boards(-12,-9.3,.35,1.95,.0);fl(-12,-9.3,.35,1.95,0)
    # timbers to walk on
    for x,z0,z1 in((-26.6,-17,9),(-17.6,-17,9)):r.box(x,(z0+z1)/2,.95,z1-z0,4.1,4.75,STUD*.95,bev=.06)
    r.box(-22.1,-11.2,8.1,.95,4.12,4.73,STUD*.85,bev=.06)
    for x,z in((-26.6,-3.2),(-17.6,5.6),(-17.6,-13.6)):r.box(x,z,.9,.9,0,4.1,STUD*.8,bev=.06)
    r.box(-22,-16.0,8.4,2.0,7.2,7.6,OAK*.7,bev=.06);[r.box(x,-16.4,.5,1.2,6.2,7.2,DARK,solid=False,bev=.04) for x in(-25.4,-18.6)]   # a shelf nobody can see from anywhere
    # the way up: books, blocks, a ruler
    r.put('crate',-30.2,-8.6,0,.2,1.05);r.put('bigblock',-29.6,-11.0,0,.1);r.put('crate',-29.7,-11.2,2.26,.35,.95);r.ramp(-29.2,-11.4,3.5,-26.9,-12.6,4.72,1.1,OAK)
    r.put('bigspool',-14.4,7.2,0,0,1,BLUE);r.put('crate',-13.2,5.0,0,.3,1.1);r.ramp(-14.6,6.8,2.12,-17.3,3.6,4.72,1.1,OAK)
    # the parlour
    r.put('roundtable',-22.2,-2.6,0,.4,1);r.put('chair',-24.0,-1.6,0,2.2,1);r.put('chair',-20.6,-1.4,0,-2.4,1);r.put('sofa',-22.4,-6.6,0,0,.9)
    r.put('brazier',-24.8,1.6,0);r.put('brazier',-15.2,-8.2,0);r.put('lantern',-22,-2.6,7.6);r.put('lantern',-15,-14.2,5.6,sc_=.8)
    for n,x,z,a,s,c in(('drum',-28.6,6.6,.3,1.1,CRIM),('book',-30.2,4.2,.3,1,NAVY*1.6),('book',-30.1,4.3,.5,.9,TEAL),('block',-26.6,7.4,.4,1,None),('block2',-25.2,7.9,-.2,1,None),('ball',-20.4,7.2,0,1.1,ORNG),('car',-18.6,3.4,2.3,1.1,RED),('top',-29.8,-3.9,0,1.2,PURP),('gift',-13.6,-3.6,.3,1,GREEN),('crate',-13.4,-6.0,.1,1,None),('spool',-25.4,-15.4,0,1.2,GOLD),('spool',-26.2,-14.2,0,1.,CRIM),('towels',-20.0,-14.4,.2,1,SKY),('basket',-28.4,-15.2,0,1,None),('rings',-19.6,-8.8,0,1.1,None),('acorn',-14.0,-15.6,0,1.3,None),('acorn',-13.2,-14.9,1,1.1,None),('domino',-20.9,3.2,.5,1,None),('domino',-21.5,4.0,.9,1,None),('domino',-22.2,4.6,1.2,1,None)):r.put(n,x,z,.42 if (x,z)==(-30.1,4.3) else 0,a,s,c)
    for x,z,rr,c in((-16.2,-1.4,.55,CRIM),(-27.8,-6.6,.7,GOLD),(-24.6,4.8,.5,BLUE),(-19.2,-12.0,.6,TEAL),(-30.4,1.4,.45,CREAM)):   # buttons the size of plates
        T.of(GLOSS).lathe([(0,.05),(rr*.72,.05),(rr*.8,.10),(rr*.96,.10),(rr,.05),(rr*.95,0)],c*.8,r.P(x,z,0),26);[T.cyl(rr*.10,.012,INK,r.P(x,z,.05)@rot('z',k*pi/2+.78)@mv(rr*.26,0,0),8,bev=.001) for k in range(4)]
    for x,z,a in((-28.0,2.6,.5),(-18.6,-5.4,1.9),(-15.4,1.0,-.4)):T.of(METAL).lathe([(0,.0),(.58,.0),(.62,.03),(.62,.09),(.58,.12),(0,.12)],GOLD*.55,r.P(x,z,.0,a),30)   # lost pennies
    # ---------------- behind the window
    boards(-12,14,-17,-10.6,0);fl(-12,14,-17,-10.6,0)
    side(-12,-10.6,14,-10.6,0,8,batt=.45);side(14,-17,-12,-17,0,8,batt=.35)
    lid(-12,14,-17,-10.6,8,[(-9.6,-5.5,-15.4,-13.4),(-2.8,1.8,-13.6,-11.6),(4.5,9,-15.6,-13.6),(9.5,13,-13.2,-11.2)])
    pipe([(-12,-16.3,5.9),(-6,-16.3,5.9),(0,-16.3,5.9),(6,-16.3,5.9),(14,-16.3,5.9)],.34,CU*.75,flange=1);pipe([(-12,-16.45,5.2),(0,-16.45,5.2),(14,-16.45,5.2)],.16,LEAD)
    for x,z,d in((-7.2,-15.6,2.8),(-1.6,-11.9,2.6),(4.0,-15.7,2.6),(9.6,-11.9,2.6)):r.box(x,z,.62,d,0,8,STUD*.8,bev=.05)   # studs that stand in the way
    for n,x,z,a,s,c in(('crate',-9.4,-15.8,.2,1.1,None),('book',-3.6,-16.0,.2,1,CRIM),('book',-3.5,-16.0,.5,.92,GREEN*.8),('bigspool',1.2,-15.8,0,1,RED),('crate',7.4,-15.6,-.2,1.2,None),('drum',6.4,-11.8,0,.9,TEAL),('ball',12.4,-15.8,0,1,BLUE),('gift',-.2,-11.6,.2,.9,GOLD),('car',11.8,-11.8,2.8,1,GREEN)):r.put(n,x,z,.42 if x==-3.5 else 0,a,s,c)
    # ---------------- the flue: cold on top, embers at the bottom
    FX0,FX1,FZ0,FZ1,FH=14,32,-30,-10.6,15
    boards(14,18,FZ0,FZ1,0,al='z');fl(14,18,FZ0,FZ1,0);boards(28,32,FZ0,FZ1,0,al='z');fl(28,32,FZ0,FZ1,0)
    tiles(r.G,18,28,-30,-10,2.,BRICK*.9,BRICK*.7,h=PIT,k=STONE);r.cbox(23,-20.3,5,9.7,PIT-1,PIT)
    side(FX0,FZ0,FX0,FZ1,0,FH,[(13,19.39,0,8)]);side(FX1,FZ1,FX1,FZ0,0,FH,[(7.7,14.1,0,4.4)],mat='brick',st=6)
    side(FX0,FZ1,18,FZ1,0,FH,mat='brick',st=99);side(18,FZ1,28,FZ1,PIT,FH,mat='brick',st=5);side(28,FZ1,FX1,FZ1,0,FH,mat='brick',st=99);side(FX1,FZ0,28,FZ0,0,FH,[(.2,2.6,5.0,7.55)],mat='brick',st=99);side(28,FZ0,18,FZ0,PIT,FH,mat='brick',st=5);side(18,FZ0,FX0,FZ0,0,FH,mat='brick',st=99)
    for x,s in((18,1),(28,-1)):   # the two brinks
        T.of(STONE).grid(lambda a,b,x=x,s=s:((x,-(FZ1+(FZ0-FZ1)*(a if s>0 else 1-a)),PIT+(0-PIT)*b),(a*19,b*2.6)),8,1,BRICK*.6,us=.3);r.box(x-s*.12,(FZ0+FZ1)/2,.5,FZ1-FZ0,-.22,.05,STUD*.9,bev=.04)
    lid(FX0,FX1,FZ0,FZ1,FH,[(19.6,26.4,-23,-19)])
    r.ramp(18.2,-28.6,0,24.6,-28.6,PIT,1.7,OAK);r.ramp(27.8,-12.2,0,21.4,-12.2,PIT,1.7,OAK)
    r.box(23,-16.2,10.6,.62,-.12,.12,PALE*.8,bev=.04)   # one way over: a ruler's width of board
    r.box(30.6,-28.4,2.7,3.1,4.6,5.0,OAK*.75,bev=.06);r.box(30.6,-28.4,.5,.5,0,4.6,STUD*.8,bev=.05)   # a high corner, for those with yarn
    for x,z in((23,-20.6),(19.4,-17.6),(26.4,-23.2)):r.put('brazier',x,z,PIT)
    r.light(23,-20.6,PIT+.6,(1.,.36,.12),9)
    for n,x,z,h,a,s,c in(('crate',26.8,-28.6,PIT,.2,1.1,None),('bigblock',19.4,-24.6,PIT,.2,1,None),('crate',19.4,-22.4,PIT,.1,1,None),('rock',25.8,-15.0,PIT,.5,1,None),('rock',20.4,-14.6,PIT,1.5,.8,None),('twig',22.2,-21.8,PIT,.5,1.3,None),('twig',24.0,-19.6,PIT,2.2,1.3,None),('bigspool',30.4,-12.4,0,0,1,GOLD),('crate',15.4,-28.6,0,.3,1.2,None),('towels',15.6,-19.4,0,1.5,1,CRIM),('drum',30.6,-25.4,0,0,1,CRIM)):r.put(n,x,z,h,a,s,c)
    # ---------------- the last stretch, to the back of the courtyard wall
    boards(32,50.0,-24.7,-18.3,0);fl(32,50.02,-24.7,-18.3,0);side(32,-18.3,49.2,-18.3,0,4.4,batt=.5);side(49.2,-24.7,32,-24.7,0,4.4,batt=.5);side(49.2,-18.3,49.2,-24.7,0,4.4,[(2.05,4.35,0,2.76)]);lid(32,49.2,-24.7,-18.3,4.4,[(37.6,41,-22.8,-20.8)])
    tunnel(49.2,50.06,-22.65,-20.35,0,2.76)
    for x,z,d in((36.6,-23.4,2.6),(41.6,-19.5,2.4),(46.0,-23.5,2.4)):r.box(x,z,.6,d,0,4.4,STUD*.8,bev=.05)
    for n,x,z,a,s,c in(('bigblock',43.6,-23.4,.2,1,None),('block',38.4,-19.2,.4,1,None),('block2',39.4,-19.0,-.2,1,None),('block',38.9,-19.1,.1,1,None),('crate',47.6,-19.4,.2,1,None),('plane',34.6,-23.0,1.2,1,CRIM)):r.put(n,x,z,1.12 if x==38.9 else 0,a,s,c)
    # ---------------- lights somebody hung to find the way back
    bulbs([(-41.1,9.2,2.9),(-39.2,4.4,4.0),(-39.0,-1.2,3.9),(-35.2,1.5,3.8),(-32,-1.4,4.2),(-30.8,-3.8,5.2)],3.2);bulbs([(-30.8,-3.8,5.2),(-26.6,-3.0,5.4),(-22,-4.2,6.2),(-17.6,-1.0,5.4),(-12.3,1.15,2.9)],3.6);bulbs([(-17.6,-1.0,5.4),(-17.6,-9,5.3),(-12.2,-13.4,5.0),(-7.2,-14.1,4.3),(-1.6,-13.3,4.2),(4,-14.3,4.3),(9.6,-13.3,4.2),(14.1,-14,4.6)],3.2)
    bulbs([(14.1,-14,4.6),(17.8,-19.6,4.2),(23,-20.6,4.8),(28.2,-21.4,4.2),(32.2,-21.5,3.6),(36.6,-22.0,3.6),(41.6,-20.8,3.6),(46,-22.2,3.6),(49.1,-21.5,3.2)],3.0,every=4.6)
    r.light(-22,-2.6,7.2,(1.,.66,.34),26);r.light(-15,-14.2,5.2,(1.,.62,.30),11)
    r.mark('gate',-41.1,9.9,F1,id='vent');r.mark('gate',-9.5,1.15,0,id='hole');r.mark('gate',50.6,-21.5,0,id='block')
for f in(shop,laundry,garden,fort,walls):f()
if __name__!='__main__':import regions2
if __name__=='__main__':
    for n,r in RG.items():
        t=sum(len(f)-2 for g in(r.G,r.T,r.E) for f in g.f);it=sum(sum(len(f)-2 for f in PARTS[i[0]][0].f) for i in r.inst);print(n,'static tris',t,'inst',len(r.inst),'inst tris',it,'colliders',len(r.col),'lights',len(r.lights),'hide',len(r.hide))
