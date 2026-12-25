"""Paint tileable workshop textures + stained glass.  usage: build_textures.py outdir"""
import sys,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as ndi
from concurrent.futures import ProcessPoolExecutor
out=sys.argv[1] if len(sys.argv)>1 else '.'
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def pn(shape,fy,fx,seed,oct=4,g=.5):
    """periodic smooth noise, ~[-1,1]"""
    r=np.random.default_rng(seed);H,W=shape;o=np.zeros(shape);a=1;t=0
    for k in range(oct):
        cy,cx=max(1,int(fy*2**k)),max(1,int(fx*2**k));L=r.uniform(-1,1,(cy,cx))
        y=(np.arange(H)+.5)/H*cy;x=(np.arange(W)+.5)/W*cx;y0=y.astype(int);x0=x.astype(int);ty=y-y0;tx=x-x0;ty=ty**3*(ty*(6*ty-15)+10);tx=tx**3*(tx*(6*tx-15)+10)
        A=L[y0%cy][:,x0%cx];B=L[y0%cy][:,(x0+1)%cx];C=L[(y0+1)%cy][:,x0%cx];D=L[(y0+1)%cy][:,(x0+1)%cx]
        o+=a*((A*(1-tx)+B*tx)*(1-ty[:,None])+(C*(1-tx)+D*tx)*ty[:,None]);t+=a;a*=g
    return o/t*1.6
def nrm(h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s;z=np.ones_like(h);l=np.sqrt(gx*gx+gy*gy+1)
    return np.uint8(np.stack([-gx/l,gy/l,z/l],-1)*127.5+127.5)
def save(a,n,q=90):Image.fromarray(a).save(f'{out}/{n}',quality=q)
def wood(_=0):
    N=1024;u,v=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N);r=np.random.default_rng(5);S=(N,N)
    w=v+.020*pn(S,3,2,1,3)+.006*pn(S,8,3,2,2);knot=np.zeros(S);kr=np.zeros(S)
    for cx,cy,s in((.22,.3,.035),(.71,.72,.045),(.55,.12,.02),(.9,.45,.025)):
        dx=(u-cx+.5)%1-.5;dy=(v-cy+.5)%1-.5;d=np.sqrt((dx*.42)**2+dy**2);k=np.exp(-(d/s)**2*.6);w+=np.sign(dy)*k*s*.75*(1-np.exp(-np.abs(dy)/s*2));knot=np.maximum(knot,1-ss(s*.28,s*.5,d));kr=np.maximum(kr,np.exp(-(d/s)**2)*(.5+.5*np.cos(d/s*22)))
    def band(f,seed,oc=1):
        r=np.random.default_rng(seed);L=r.uniform(0,1,f);x=(w%1)*f;i=x.astype(int);t=x-i;t=t*t*(3-2*t);return L[i%f]*(1-t)+L[(i+1)%f]*t
    b1=band(26,3);b2=band(90,4);b3=band(300,6)
    fib=pn(S,260,6,7,2);fib2=pn(S,420,14,8,1);big=pn(S,3,2,9,3)
    crack=ss(.80,.97,band(60,11))*ss(-.1,.7,pn(S,5,3,12,3))
    h=.5+.30*(b1-.5)+.22*(b2-.5)+.12*(b3-.5)+.06*fib+.04*fib2-.55*crack-.25*knot-.12*kr
    c=np.clip(.62+.26*(b1-.5)+.20*(b2-.5)+.10*(b3-.5)+.06*fib+.10*big-.42*crack-.33*knot-.14*kr,.05,1)
    warm=np.clip(.5+.5*big+.5*(b1-.5),0,1)[...,None]
    col=c[...,None]**1.15*(np.array([1.0,.80,.60])*(1-warm)+np.array([1.0,.86,.70])*warm)*1.22
    save(np.uint8(np.clip(col,0,1)*255),'wood.jpg');save(nrm(ndi.gaussian_filter(h,.7,mode='wrap'),7),'wood_n.jpg',88)
def plaster(_=0):
    S=(1024,1024);b=pn(S,4,4,21,6,.55);t=pn(S,10,14,22,5,.6);f=pn(S,90,90,23,3);p=ss(.35,.75,pn(S,5,5,24,5,.6))
    cr=1-ss(0,.035,np.abs(pn(S,4,4,25,5,.5)));cr*=ss(.1,.5,pn(S,3,3,26,2))
    # trowel strokes
    st=pn(S,6,40,27,3)*ss(-.2,.5,pn(S,3,3,28,2))+pn(S,40,6,29,3)*ss(-.2,.5,-pn(S,3,3,28,2))
    h=.5+.28*b+.15*st+.06*f-.35*p-.5*cr+.1*t
    c=.78+.07*b+.06*t+.03*f+.04*st-.10*p-.28*cr
    col=np.clip(c,0,1)[...,None]*np.array([1.,.965,.92])*(1-p[...,None]*np.array([.0,.06,.12]))
    save(np.uint8(np.clip(col,0,1)*255),'plaster.jpg');save(nrm(ndi.gaussian_filter(h,1.1,mode='wrap'),9),'plaster_n.jpg',88)
W0,H0=880,1280   # window aspect: 4.4 x 5.8 -> texture covers bbox
def glass(_=0):
    S=2;W,H=W0*S,H0*S;ax=4.4;ay=5.8
    x,y=np.meshgrid(((np.arange(W)+.5)/W-.5)*ax,(1-(np.arange(H)+.5)/H)*ay)   # y from sill
    cy=3.6
    lat=(np.floor((x+y)/.62)*7+np.floor((x-y)/.62)*13).astype(int)
    ids=lat*1;reg=np.zeros(x.shape,int)
    # flowing ribbons
    def rib(f,w):return np.abs(f)<w
    r1=rib(x-1.05*np.sin(y*1.05+.4)*(.35+y*.13),.30);r2=rib(x+1.0*np.sin(y*1.05+.2)*(.35+y*.13),.26)
    k=np.floor(y/.55).astype(int)
    ids=np.where(r2,9000+k*3+1,ids);reg=np.where(r2,2,reg);ids=np.where(r1,8000+k*3,ids);reg=np.where(r1,1,reg)
    # petals in the arch
    dx,dy=x,y-cy;rr=np.hypot(dx,dy);th=np.arctan2(dy,dx)
    ray=np.floor((th+np.pi)/(np.pi/8)).astype(int);ring=(rr>1.72)&(y>cy-.2)
    ids=np.where(ring,7000+ray,ids);reg=np.where(ring,3+ray%2,reg)
    # heart
    hx,hy=dx/.92,(dy+.10)/.92;ht=(hx**2+hy**2-.62)**3-hx**2*hy**3*1.25;heart=ht<0;halo=(rr<1.28)&~heart
    ids=np.where(halo,6000+ray,ids);reg=np.where(halo,5,reg)
    ids=np.where(heart,5000+(hx>0)*1+(hy>.12)*2,ids);reg=np.where(heart,6,reg)
    bd=np.minimum(np.minimum(x+2.2,2.2-x),y)<.16;ids=np.where(bd,4000+np.floor(y/.5).astype(int)+(x>0)*50,ids);reg=np.where(bd,7,reg)
    rng=np.random.default_rng(3);tab=rng.uniform(0,1,(20011,3));t=tab[np.abs(ids*31)%20011]
    P=np.array([[1.,.93,.66],[1.,.72,.16],[.30,.68,.95],[1.,.83,.36],[.62,.88,1.],[1.,.95,.78],[.95,.20,.16],[.35,.78,.72]])
    col=P[reg];alt=np.array([[.80,.93,1.],[1.,.56,.12],[.36,.82,.88],[1.,.90,.55],[.45,.76,.98],[1.,.88,.62],[1.,.32,.22],[1.,.80,.30]])[reg]
    m=(t[...,0:1]>.6);col=np.where(m,alt,col);col=col*(.80+.28*t[...,1:2])
    n=pn((H//4,W//4),30,20,31,4);n=ndi.zoom(n,4,order=1);col=col*(1+.10*n[...,None])
    e=(ids!=np.roll(ids,1,0))|(ids!=np.roll(ids,1,1));d=ndi.distance_transform_edt(~e)*(ax/W);lead=1-ss(.022,.034,d)
    glow=1-.35*np.exp(-d/.05);col=col*glow[...,None]*(1-lead[...,None])+lead[...,None]*np.array([.03,.028,.03])
    im=Image.fromarray(np.uint8(np.clip(col,0,1)*255)).resize((W0,H0),Image.LANCZOS);im.save(out+'/glass.jpg',quality=92)
def banner(_=0):
    H,W=640,420;x,y=np.meshgrid((np.arange(W)+.5)/W*2-1,(np.arange(H)+.5)/H*3.05-1.35);n=pn((H,W),20,14,41,4)
    c=np.ones((H,W,3))*np.array([.13,.25,.31]);gold=np.array([.80,.60,.27])
    r=np.hypot(x,y);ring=(np.abs(r-.72)<.035)|(np.abs(r-.62)<.012);head=np.hypot(x,y-.05)<.34;ears=(np.hypot(np.abs(x)-.27,y+.24)<.14)
    hx,hy=x/.17,-(y-.1)/.17;heart=((hx**2+hy**2-1)**3-hx**2*hy**3)<0
    c[ring|((head|ears)&~heart)]=gold;edge=(np.abs(np.abs(x)-.88)<.02);c[edge]=gold
    wv=1+.05*np.sin(np.arange(W)*2.1)[None]+.05*np.sin(np.arange(H)*2.1)[:,None]
    c=c*(wv+.16*n)[...,None];save(np.uint8(np.clip(c,0,1)*255),'banner.jpg')
if __name__=='__main__':
    with ProcessPoolExecutor(4) as p:
        for f in [p.submit(g) for g in(wood,plaster,glass,banner)]:f.result()
