"""Fitted dressing for the big furniture that is built into the rooms: labels, signs, shingles, printed paper. Each piece sits a hair in front of what it covers,
so no room has to be lit again. Writes js/dress.js, which says where the pieces go."""
import sys
from toys2 import *
PUT={}
def at(room,name,x,z,h,yaw=0.):PUT.setdefault(room,[]).append([name,round(float(x),3),round(float(h),3),round(float(z),3),round(float(yaw),4)])
def new(name):
    def f(fn):
        g=S();fn(g);PARTS[name]=(g,[],{});MADE.add(name);return fn
    return f
def out(x,z,yaw,dx,dz):c,s=cos(yaw),sin(yaw);return x+dx*c+dz*s,z-dx*s+dz*c   # a step to the piece's right and towards its front
def front(g,n,x,z,w,h,y=0.,col=ONE,sub=(0,0,1,1),M=None):pan(g,n,lambda a,b:(x+(a-.5)*w,y,z+(b-.5)*h),1,1,col,M,sub)
def cells(g,n,f,L,H,u,col):
    """a picture repeated over a flat patch L by H; f(a,b) in units"""
    a=0
    while a<L-1e-6:
        w=min(u,L-a);b=0
        while b<H-1e-6:h=min(u,H-b);pan(g,n,lambda p,q:f(a+p*w,b+q*h),1,1,col,None,(0,0,w/u,h/u));b+=u
        a+=u
def card_(g,n,x,z,w,h,y,a,sub=(0,0,1,1),t=.02,k=PAINT):rbox(g,(0,0,0),(w,t,h),t*.45,{'-y':(k,ONE,n,sub)},(CLOTH,CREAM*.8),1,mv(x,y-t/2,z)@rot('y',a))
# ---------------------------------------------------------------- the living room: every parcel in its own paper
def parcels():
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'parcels.json')
    if '--parcels' in sys.argv:
        import regions4 as R4;L=[]
        R4.present=lambda r,x,z,w,d,h,col,rib,yaw=0,y=0,lid=True,**k:L.append([float(v) for v in(x,z,w,d,h,yaw,y)]+[[float(c) for c in col],lid]);R4.lounge();json.dump(L,open(f,'w'))
    return json.load(open(f))
if '--parcels' in sys.argv:parcels();sys.exit()
for i,(x,z,w,d,h,yaw,y,col,lid) in enumerate(parcels()):
    @new('wrap%d'%i)
    def _(g):
        c=np.array(col);c=c/max(c.max(),.35)*.80 if c.max()<.35 else c;pic=['xmas','candy','wrapstar','wrapbear'][i%4];k=min(w,d)*.065+.012;U_=2.6;g.of(PAINT);e=.06;zl=h-.36
        for a,(W_,D_) in enumerate(((w,d),(d,w),(w,d),(d,w))):
            M=rot('z',a*pi/2)
            for z0,z1,o in((.03,zl-.01,.014),(zl+.045,h-.05,.092)):
                hw=W_/2-e+(.08 if o>.05 else 0)
                for s in(-1,1):
                    x0,x1=(k,hw) if s>0 else (-hw,-k);n=max(1,math.ceil((z1-z0)/U_))
                    for j in range(n):
                        b0=z0+(z1-z0)*j/n;b1=z0+(z1-z0)*(j+1)/n;pan(g,pic,lambda p,q:(x0+(x1-x0)*p,-D_/2-o,b0+(b1-b0)*q),1,1,c*(1 if o<.05 else .9),M,(.02 if s<0 else .5,0,(.02 if s<0 else .5)+min(.48,(x1-x0)/U_),min(1,(b1-b0)/U_)))
        lw,ld=w/2+.02,d/2+.02
        for sx in(-1,1):
            for sy in(-1,1):x0,x1=(k,lw) if sx>0 else (-lw,-k);y0,y1=(k,ld) if sy>0 else (-ld,-k);pan(g,pic,lambda p,q:(x0+(x1-x0)*p,y0+(y1-y0)*q,h+.008),1,1,c*.95,None,(.25*(sx+1),.25*(sy+1),.25*(sx+1)+min(.5,(x1-x0)/U_),.25*(sy+1)+min(.5,(y1-y0)/U_)))
        with g.push(mv(w*.27,-d/2-.12,h*.60)@rot('y',.12)):   # a label on a string
            g.of(CLOTH).box((0,0,0),(.42,.014,.27),CREAM,bev=.004);g.of(PAINT);pan(g,'magnet',lambda p,q:(-.17+.15*p,-.010,-.08+.16*q),sub=(0,0,.5,.5));g.of(CLOTH);[g.box((.10,-.009,.05-.05*j),(.16-.03*j,.004,.012),INK,bev=.001) for j in range(3)]
    at('lounge','wrap%d'%i,x,z,y,yaw)
# ---------------------------------------------------------------- the laundry
@new('washpanel')
def _(g):
    rbox(g,(0,.05,0),(9.62,.12,1.96),.05,{'-y':(PAINT,ONE,'washer')},(METAL,W(.5)),2)
    for j in range(3):x=-2.6+1.3*j;g.of(GLOSS).lathe(soft([(0,.0),(.44,0),(.47,.05),(.43,.26),(.36,.30),(0,.30)],1),CREAM,mv(x,-.01,.06)@rot('x',pi/2),28);g.box((x,-.33,.06),(.075,.05,.66),CRIM,mv(x,0,.06)@rot('y',[.6,-.9,1.8][j])@mv(-x,0,-.06),bev=.015);g.of(METAL).lathe([(.47,0),(.50,.02),(.47,.04)],GOLD*.8,mv(x,-.01,.06)@rot('x',pi/2),28)
for z in(16.8,28.2,39.6):at('laundry','washpanel',-70.19,z,10.42,pi/2)
@new('powderbox')
def _(g):
    f=(PAINT,ONE,'powder');rbox(g,(0,0,1.6),(2.4,1.05,3.2),.05,{'-y':f,'+y':f,'+x':(PAINT,ONE,'powder',(.0,.0,.30,.95)),'-x':(PAINT,ONE,'powder',(.0,.0,.30,.95))},(CLOTH,srgb('#2b6f9a')),2);g.of(METAL).prism([(-.42,0),(.42,0),(.30,.34),(-.30,.34)],.02,W(.5),mv(.0,0,3.19)@rot('x',pi/2)@mv(0,0,-.01),bev=.004)
at('laundry','powderbox',-74.4,18.6,11.6,pi/2-.18);at('laundry','powderbox',-73.6,37.4,11.6,pi/2+.22)
# ---------------------------------------------------------------- the kitchen
@new('fridgeart')
def _(g):
    card_(g,'drawing',-1.35,.55,1.75,1.75,-.012,.05);card_(g,'shopping',.75,.95,1.35,1.35,-.012,-.06);card_(g,'t_meadow',.35,-1.15,1.2,1.6,-.012,.03);card_(g,'letter',-1.55,-1.35,.95,1.42,-.012,-.09)
    for x,z,i,j,s in((-1.32,1.36,0,1,.42),(.78,1.55,1,1,.40),(.33,-.42,0,0,.40),(-1.58,-.74,1,0,.42),(2.05,.35,1,0,.44),(1.95,-.9,0,1,.44),(-2.55,1.2,1,1,.44)):
        M=mv(x,-.03,z)@rot('x',pi/2);g.of(GLOSS).lathe(soft([(0,0),(s*.50,0),(s*.52,.03),(s*.50,.075)],1),CREAM,M,24);disc(g.of(PAINT),'magnet',s*.47,.080,M=M,seg=24,dome=.02,sub=(i*.5,j*.5,i*.5+.5,j*.5+.5))
at('kitchen','fridgeart',-78.6,-6.33,5.4,0)
@new('fridgedoor')
def _(g):
    card_(g,'t_train',-1.2,-.4,1.35,1.8,-.012,-.05);card_(g,'drawing',.9,.2,1.5,1.5,-.012,.07);g.of(METAL)
    for x,z,i,j in((-1.2,.42,0,0),(.88,.86,1,0),(-2.6,1.2,0,1)):
        M=mv(x,-.03,z)@rot('x',pi/2);g.of(GLOSS).lathe(soft([(0,0),(.21,0),(.22,.03),(.21,.075)],1),CREAM,M,24);disc(g.of(PAINT),'magnet',.20,.080,M=M,seg=24,dome=.02,sub=(i*.5,j*.5,i*.5+.5,j*.5+.5))
    g.of(METAL).tube(curve([(-3.6,-.02,-1.7),(-3.6,-.42,-1.6),(-3.6,-.48,0),(-3.6,-.42,1.6),(-3.6,-.02,1.7)],22),.11,W(.6),10)
a=.42;at('kitchen','fridgedoor',-75.6+4.3*cos(a)-.375*sin(a),-15.5-4.3*sin(a)-.375*cos(a),6.6,a+pi)
@new('jarlabels')   # placed at the middle jar's foot
def _(g):
    for x,r,h,k in((-2.8,1.25,3.0,0),(0,1.1,2.4,1),(2.4,.95,1.9,3)):
        H=h*.24;A=min(2.2,H*3.6/(r+.03));y0=1-(k+1)/4
        g.of(PAINT);pan(g,'jars',lambda a,b:(x+(r+.032)*sin((a-.5)*A),-(r+.032)*cos((a-.5)*A),h*.52+(b-.5)*H),14,1,sub=(0,y0,1,y0+.25))
at('kitchen','jarlabels',-77.4,-44.5,7,0)
@new('shelflabels')
def _(g):
    for x,r,h,k in((-3.8,.8,1.6,2),(-1.8,.7,1.3,1),(0,.85,1.8,2),(8.0,.8,1.5,0)):
        H=h*.30;A=min(2.3,H*3.6/(r+.02));y0=1-(k+1)/4;g.of(PAINT);pan(g,'jars',lambda a,b:(x+(r+.016)*sin((a-.5)*A),-(r+.016)*cos((a-.5)*A),h*.50+(b-.5)*H),14,1,sub=(0,y0,1,y0+.25))
at('kitchen','shelflabels',-75.2,-45.0,12.4,0)
@new('cerealbox')
def _(g):
    f=(PAINT,ONE,'cereal');s=(PAINT,ONE,'cereal',(0,0,.34,.98));rbox(g,(0,0,1.35),(2.0,.74,2.7),.035,{'-y':f,'+y':f,'+x':s,'-x':s},(CLOTH,srgb('#c98a22')),2)
    for q in(-1,1):rbox(g,(0,0,0),(1.98,.42,.03),.012,{},(CLOTH,CREAM*.8),1,mv(0,q*.36,2.70)@rot('x',q*.8)@mv(0,q*.2,0))
at('kitchen','cerealbox',-72.3,-44.9,7,.12)
# ---------------------------------------------------------------- the attic
F=5.
@new('trunkart')
def _(g):
    rbox(g,(0,0,0),(.94,.03,.47),.012,{'-y':(FOIL,ONE,'plaque')},(METAL,GOLD*.6),1,mv(0,-.045,.44));g.of(METAL);[g.lathe(soft([(0,0),(.03,0),(.025,.02),(0,.024)]),GOLD*1.1,mv(x*.42,-.055,.44+y*.18)@rot('x',pi/2),8) for x in(-1,1) for y in(-1,1)]
    for x,z,a,n,s in((.72,.86,.12,(.64,.70,.094,.090),.40),(-.70,.52,-.10,(.345,.335,.085,.10),.40),(-.66,1.03,.08,'l_ink',.34)):
        if isinstance(n,str):card_(g,n,x,z,s*1.1,s*1.1,-.006,a,t=.012)
        else:u,v,p,q=n;card_(g,'suit',x,z,s*1.25,s*.90,-.006,a,(u-p,v-q*.92,u+p,v+q*.92),t=.012)
for x,z,h,yaw,w,d,ht in((5.6,-59.8,F,.05,3.2,2.2,1.4),(5.2,-60.0,F+1.75,.12,2.6,1.9,1.2),(-1.6,-37.2,F,.3,3.6,2.3,1.5),(8.0,-47.6,F,.8,3.4,2.2,1.4),(12.4,-52.2,F,-.35,3.0,2.0,1.4),(35.8,-54.4,F,.2,3.6,2.4,1.45),(24.0,-41.0,F,-.2,3.4,2.2,1.4)):
    for b in(0,pi):q=out(x,z,yaw+b,0,d/2+.004);at('attic','trunkart',q[0],q[1],h,yaw+b)
# ---------------------------------------------------------------- the model railway
@new('stationsign')
def _(g):
    rbox(g,(0,0,0),(3.9,.12,.975),.03,{'-y':(PAINT,ONE,'station'),'+y':(PAINT,ONE,'station')},(WOOD,OAK*.7),2);g.of(METAL)
    for x in(-1.7,1.7):g.tube([(x,0,.48),(x,0,.62),(x,.10,.72)],.03,W(.15),6)
at('rail','stationsign',-42.46,-41.0,4.02,pi/2)
@new('travelposters')
def _(g):
    for x,n in((-2.42,'t_meadow'),(2.42,'t_train')):rbox(g,(x,0,0),(1.14,.05,1.52),.015,{'-y':(PAINT,ONE,n)},(WOOD,DARK),1)
at('rail','travelposters',-43.71,-41.0,2.55,pi/2)
q_=np.random.default_rng(51)
for i,(x,z,yaw,w,d,h,col,roof,sg) in enumerate(((-31.2,-34.0,.5,2.6,3.4,2.5,'#e8b9a4',TEAL*.75,0),(-20.6,-29.6,-.35,2.4,3.0,2.3,'#efdca6',CRIM*.62,1),(-28.8,-28.6,pi+.15,2.5,2.8,2.2,'#bcd6d2',srgb('#8a5a3e'),2),(-12.0,-23.6,.3,3.0,4.2,3.0,'#efe6d0',srgb('#6d4d64'),3),(-42.0,-60.6,2.2,2.8,3.4,2.6,'#dcbccb',NAVY*1.7,None),(-11.4,-58.8,-.5,2.6,3.2,2.6,'#c9dcb6',CLAY*.9,None))):
    @new('cottage%d'%i)
    def _(g):
        c=srgb(col);g.of(PAINT)
        for s in(-1,1):   # half-timbered walls, tiled roof
            M=np.eye(4) if s<0 else rot('z',pi);front(g,'timber',0,h/2,w-.06,h-.04,-(d/2+.028),c,M=M);yg=-(d/2+.262);t=[(-w/2-.22,yg,h+.02),(w/2+.22,yg,h+.02),(0,yg,h+w*.52-.06)];m=M[:3,:3];g.add([m@np.array(p) for p in t],[[0,1,2]],[[uv('timber',.5+p[0]/(w+.6),(p[2]-h)/(w*.75)+.02) for p in t]],c,False)
            front(g,'timber',0,h/2,d-.06,h-.04,-(w/2+.012),c,M=rot('z',s*pi/2));Ls=math.hypot(w/2+.3,w*.52);ux,uz=(w/2+.3)/Ls,w*.52/Ls;D=d+.56
            cells(g,'shingle',lambda p,q,s=s:(s*(w/2+.34-ux*q)+s*uz*.045,s*(-D/2+p),h-.03+uz*q+ux*.045),D,Ls+.02,1.35,roof)
        g.of(WOOD)
        for s in(-1,1):
            for q in(-1,1):g.box((0,0,0),(Ls+.10,.07,.12),CREAM*.75,mv(q*(w/4+.17),s*(d/2+.29),h+w*.26+.01)@rot('y',q*math.atan2(uz,ux)),bev=.02)
        g.lathe([(.06,-d/2-.32),(.06,d/2+.32)],roof*.6,mv(0,0,h+w*.52+.05)@rot('x',pi/2),8)
        if sg is not None:rbox(g,(0,-d/2-.12,1.78),(1.24,.06,.31),.015,{'-y':(PAINT,ONE,'signs',(0,1-(sg+1)/4,1,1-sg/4))},(WOOD,DARK*.7),1)
        for y,s in((-(d/2+.30),1),(d/2+.30,-1)):   # a round window under each gable, a shuttered one at the back
            M=mv(0,y,h+w*.20)@rot('x',s*pi/2);g.of(WOOD).lathe(soft([(.15,-.04),(.235,-.04),(.24,.03),(.16,.04)],1),CREAM*.85,M,20);g.of(EMIT).lathe([(.17,.0),(0,.005)],np.array([1.7,1.0,.40])*.55,M,16);g.of(WOOD);g.box((0,y-s*.03,h+w*.20),(.03,.03,.34),CREAM*.85,bev=.005);g.box((0,y-s*.03,h+w*.20),(.34,.03,.03),CREAM*.85,bev=.005)
        yb=d/2+.05;z=h*.60;g.of(EMIT).box((0,yb,z),(.62,.02,.78),np.array([1.7,1.0,.40])*.55,bev=.001);g.of(WOOD)
        for x in(-.33,0,.33):g.box((x,yb+.03,z),(.05,.05,.86),CREAM*.85,bev=.01)
        for q in(-.42,0,.42):g.box((0,yb+.03,z+q),(.72,.05,.05),CREAM*.85,bev=.01)
        for q in(-1,1):rbox(g,(q*.56,yb+.03,z),(.34,.045,.90),.015,{'+y':(PAINT,[CRIM,BLUE,GREEN,PURP,TEAL,ORNG][i]*1.3,'b_heart',(.14,.0,.86,1.))},(WOOD,[CRIM,BLUE,GREEN,PURP,TEAL,ORNG][i]*.7),1)
        rbox(g,(0,yb+.12,z-.56),(1.0,.20,.17),.02,{},(WOOD,OAK*.7),1)
        for k in range(9):p=(-.42+.105*k,yb+.13+.03*(k%2),z-.46+.02*(k%3));g.of(LEAF);broad(g,p,k*1.7,.16,.07,.6,LEAFG,2);g.of(CLOTH);blob(g,(p[0],p[1],p[2]+.08),.045,[CRIM,GOLD,PINK][k%3],k,0,6,4)
        for s in(-1,1):   # a flower box either side of the door
            rbox(g,(s*w*.33,-d/2-.12,.62),(.50,.18,.16),.02,{},(WOOD,OAK*.7),1);
            for k in range(5):p=(s*w*.33-.18+.09*k,-d/2-.14+.03*(k%2),.72+.02*(k%3));g.of(LEAF);broad(g,p,k*1.7,.14,.07,.6,LEAFG,2);g.of(CLOTH);blob(g,(p[0],p[1],p[2]+.07),.042,[CRIM,GOLD,PINK][k%3],k,0,6,4)
    at('rail','cottage%d'%i,x,z,0,yaw)
@new('bottletree')   # bottle-brush firs: ragged tiers with a dusting of white, over the plain cones
def _(g):
    q=np.random.default_rng(7)
    for i in range(4):
        r0,z0,r1,z1=1.10-.21*i,.50+i*.62,.46-.08*i,1.04+i*.62;n=26;o=.4*i
        for k_,(dr,dz,c) in enumerate(((0,0,.62),(-.07,.10,.92))):
            V=[]
            for k in range(n):
                a=o+k*2*pi/n+k_*pi/n;j=1.+(.10 if k%2 else -.07)+q.uniform(-.03,.03);V+=[((r0+dr)*j*cos(a),(r0+dr)*j*sin(a),z0+dz-(.07 if k%2 else -.03)),((r0*.45+r1*.55+dr*.6)*cos(a),(r0*.45+r1*.55+dr*.6)*sin(a),(z0*.42+z1*.58)+dz*.8),(.10*cos(a),.10*sin(a),z1+.34)]
            F=[];U=[];C=[]
            for k in range(n):
                e=(k+1)%n
                for t in range(2):F.append([k*3+t,e*3+t,e*3+t+1,k*3+t+1]);U.append([(0,0),(.2,0),(.2,.2),(0,.2)]);C.append((CLOTH,FIR*c*(1.25 if t==0 else 1.)*(1.+.14*(k%2))))
            multi(g,V,F,U,C)
        g.of(SNOW)
        for k in range(1,n,4):a=o+k*2*pi/n;blob(g,(r0*1.03*cos(a),r0*1.03*sin(a),z0+.0),.055,W(.9),k,.1,6,4,(1.3,1.3,.6))
    g.of(METAL);M=mv(0,0,3.10)@rot('x',pi/2);P=[((.17 if k%2==0 else .075)*sin(k*pi/5),(.17 if k%2==0 else .075)*cos(k*pi/5)) for k in range(10)];g.prism(P[::-1],.05,GOLD*1.1,M@mv(0,0,-.025),bev=.01)
for x,z,h,s_ in((-43.4,-30.6,0,1.2),(-41.6,-31.6,0,.9),(-43.0,-21.2,0,1.3),(-40.2,-20.8,0,1.0),(-30.0,-20.6,0,1.1),(-27.4,-20.4,0,.9),(-16.4,-20.8,0,1.2),(-10.6,-28.4,0,1.2),(-11.2,-31.0,0,.9),(-10.6,-37.4,0,1.2),(-10.8,-47.4,0,1.1),(-10.4,-50.4,0,1.3),(-11.6,-52.8,0,.9),(-13.6,-62.4,0,1.2),(-16.4,-63.6,0,1.),(-37.4,-63.4,0,1.2),(-40.0,-63.8,0,1.0),(-31.6,-62.6,5.0,1.0),(-29.4,-63.4,5.0,1.2),(-21.4,-63.6,5.0,1.0),(-20.8,-57.0,5.0,.9),(-24.4,-60.6,7.0,1.0),(-28.4,-42.2,5.0,1.0),(-19.0,-36.4,0,1.),(-33.8,-50.8,0,1.),(-34.6,-36.0,0,.8)):
    at('rail','bottletree',x,z,h,x*7%6);PUT['rail'][-1].append(s_)
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','dress.js'),'w').write('/** Where the fitted dressing goes (written by tools/dressing.py): piece, x, y, z, turn. */\nexport const DRESS = {\n'+',\n'.join('  %s: %s'%(k,json.dumps(v).replace('"',"'")) for k,v in PUT.items())+'\n};\n')
