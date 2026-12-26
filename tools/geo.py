"""Small procedural mesh kit used by build_room.py (Blender axes: x right, y back, z up)."""
import math,numpy as np
R=np.random.default_rng(11)
def rot(ax,a):
    c,s=math.cos(a),math.sin(a);m=np.eye(4);i,j={'x':(1,2),'y':(2,0),'z':(0,1)}[ax];m[i,i]=c;m[i,j]=-s;m[j,i]=s;m[j,j]=c;return m
def mv(x=0,y=0,z=0):m=np.eye(4);m[:3,3]=(x,y,z);return m
def sc(x,y=None,z=None):y=x if y is None else y;z=x if z is None else z;return np.diag([x,y,z,1.])
def srgb(h):
    v=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255;return np.where(v<.04045,v/12.92,((v+.055)/1.055)**2.4)
def soft(P,n=2):
    """round the corners off a profile"""
    P=[np.array(p,float) for p in P]
    for _ in range(n):P=[P[0]]+[q for a,b in zip(P,P[1:]) for q in(a*.75+b*.25,a*.25+b*.75)]+[P[-1]]
    return [tuple(p) for p in P]
class Geo:
    def __init__(s):s.v=[];s.f=[];s.uv=[];s.c=[];s.sm=[];s.n=0;s.M=[np.eye(4)]
    def push(s,m):s.M.append(s.M[-1]@m);return s
    def pop(s):s.M.pop()
    def __enter__(s):return s
    def __exit__(s,*a):s.pop()
    def add(s,v,faces,uvs,col,smooth=False,M=None):
        v=np.asarray(v,float);m=s.M[-1] if M is None else s.M[-1]@M;v=v@m[:3,:3].T+m[:3,3];flip=np.linalg.det(m[:3,:3])<0
        for f,u in zip(faces,uvs):
            f=[i+s.n for i in f]
            if flip:f=f[::-1];u=list(u)[::-1]
            s.f.append(f);s.uv.append(u);s.c.append(col);s.sm.append(smooth)
        s.v.append(v);s.n+=len(v)
    def box(s,c,size,col,M=None,bev=.02,us=.5,tint=.08,off=None):
        hx,hy,hz=[a/2 for a in size];b=min(bev,hx*.45,hy*.45,hz*.45);H=np.array([hx,hy,hz]);V=[];ix={}
        for sx in(-1,1):
            for sy in(-1,1):
                for sz in(-1,1):
                    for a in range(3):
                        p=np.array([sx,sy,sz])*(H-b);p[a]=[sx,sy,sz][a]*H[a];ix[(sx,sy,sz,a)]=len(V);V.append(p)
        V=np.array(V);F=[]
        for a in range(3):
            i,j=(a+1)%3,(a+2)%3
            for sg in(-1,1):
                q=[]
                for (p,r) in((-1,-1),(1,-1),(1,1),(-1,1)):
                    k=[0,0,0];k[a]=sg;k[i]=p;k[j]=r;q.append(ix[(*k,a)])
                F.append(q if sg>0 else q[::-1])
        for a in range(3):
            i,j=(a+1)%3,(a+2)%3
            for p in(-1,1):
                for r in(-1,1):
                    q=[]
                    for (t,w) in((-1,i),(1,i),(1,j),(-1,j)):
                        k=[0,0,0];k[a]=t;k[i]=p;k[j]=r;q.append(ix[(*k,w)])
                    F.append(q if p*r<0 else q[::-1])
        for sx in(-1,1):
            for sy in(-1,1):
                for sz in(-1,1):
                    q=[ix[(sx,sy,sz,a)] for a in range(3)];F.append(q if sx*sy*sz>0 else q[::-1])
        L=int(np.argmax(H));o=R.uniform(0,1,2) if off is None else off;oth=[k for k in range(3) if k!=L];U=[]
        for f in F:
            p=V[f];nn=np.abs(np.cross(p[1]-p[0],p[2]-p[0]));a=int(np.argmax(nn))
            if a==L:uu=np.stack([p[:,oth[0]],p[:,oth[1]]],1)
            else:k=[x for x in oth if x!=a][0];uu=np.stack([p[:,L],p[:,k]+a*.37],1)
            U.append(uu*us+o)
        col=np.array(col)*(1+R.uniform(-tint,tint));s.add(V+np.array(c),F,U,col,False,M)
    def lathe(s,prof,col,M=None,seg=24,us=.5,smooth=True,cap=True,a0=0,a1=2*math.pi):
        prof=np.array(prof,float);full=abs(a1-a0-2*math.pi)<1e-6;V=[];F=[];U=[];n=len(prof)
        L=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(prof,axis=0).T))]);rm=prof[:,0].max()
        for k in range(seg if full else seg+1):   # a full turn meets itself, so light runs round without a seam
            a=a0+(a1-a0)*k/seg
            for r,z in prof:V.append((r*math.cos(a),r*math.sin(a),z))
        for k in range(seg):
            for i in range(n-1):
                e=(k+1)%seg if full else k+1;ix=lambda k,i:i if prof[i,0]<1e-6 else k*n+i;q=[ix(k,i),ix(e,i),ix(e,i+1),ix(k,i+1)];u=[(L[i],k),(L[i],k+1),(L[i+1],k+1),(L[i+1],k)]
                if prof[i,0]<1e-6:q=[q[0],q[2],q[3]];u=[u[0],u[2],u[3]]
                elif prof[i+1,0]<1e-6:q=q[:3];u=u[:3]
                F.append(q);U.append([(a*us,b/seg*max(1,round(6.28*rm*us))) for a,b in u])
        s.add(V,F,U,col,smooth,M)
    def cyl(s,r,h,col,M=None,seg=20,bev=.02,r2=None,**k):
        r2=r if r2 is None else r2;b=min(bev,h*.3,r*.4);s.lathe([(0,0),(r-b,0),(r,b),(r2,h-b),(r2-b,h),(0,h)],col,M,seg,**k)
    def tube(s,P,r,col,seg=6,M=None,us=.5,closed=False):
        P=np.asarray(P,float);n=len(P);T=np.roll(P,-1,0)-np.roll(P,1,0) if closed else np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
        up=np.array([0,0,1.]) if abs(T[0,2])<.9 else np.array([1.,0,0]);V=[];rr=np.broadcast_to(r,(n,))
        for i in range(n):
            S=np.cross(T[i],up);S/=np.linalg.norm(S)+1e-9;up=np.cross(S,T[i])
            for k in range(seg):
                a=2*math.pi*k/seg;V.append(P[i]+rr[i]*(S*math.cos(a)+up*math.sin(a)))
        F=[];U=[];m=n if closed else n-1
        for i in range(m):
            j=(i+1)%n
            for k in range(seg):
                l=(k+1)%seg;F.append([i*seg+k,j*seg+k,j*seg+l,i*seg+l]);U.append([(i*.1*us,k/seg),((i+1)*.1*us,k/seg),((i+1)*.1*us,(k+1)/seg),(i*.1*us,(k+1)/seg)])   # facing out
        if not closed:F+= [list(range(seg)),[(n-1)*seg+k for k in range(seg)][::-1]];U+=[[(0,0)]*seg]*2
        s.add(V,F,U,col,True,M)
    def prism(s,poly,h,col,M=None,us=.5,bev=.015,off=None):
        """extruded simple polygon (ccw, in xy), chamfered top and bottom"""
        P=np.array(poly,float);n=len(P);d1=np.roll(P,-1,0)-P;d0=P-np.roll(P,1,0);nn=np.stack([d1[:,1]+d0[:,1],-d1[:,0]-d0[:,0]],1);nn/=np.linalg.norm(nn,axis=1)[:,None]+1e-9
        I=P-nn*bev;V=np.concatenate([np.c_[I,np.zeros(n)],np.c_[P,np.full(n,bev)],np.c_[P,np.full(n,h-bev)],np.c_[I,np.full(n,h)]]);o=R.uniform(0,1,2) if off is None else off
        F=[list(range(n))[::-1],[3*n+i for i in range(n)]];U=[[(V[i][0]*us+o[0],V[i][1]*us+o[1]) for i in f] for f in F]
        L=np.concatenate([[0],np.cumsum(np.hypot(*d1.T))])
        for k in range(3):
            for i in range(n):
                j=(i+1)%n;F.append([k*n+i,k*n+j,(k+1)*n+j,(k+1)*n+i]);z0,z1=V[k*n][2],V[(k+1)*n][2];U.append([(L[i]*us,z0*us+o[1]),(L[i+1]*us,z0*us+o[1]),(L[i+1]*us,z1*us+o[1]),(L[i]*us,z1*us+o[1])])
        s.add(V,F,U,np.array(col)*(1+R.uniform(-.05,.05)),False,M)
    def grid(s,fn,nu,nv,col,M=None,us=.5,smooth=True):
        V=[];uv=[]
        for i in range(nu+1):
            for j in range(nv+1):p,u=fn(i/nu,j/nv);V.append(p);uv.append(np.array(u)*us)
        F=[];U=[];w=nv+1
        for i in range(nu):
            for j in range(nv):q=[i*w+j,(i+1)*w+j,(i+1)*w+j+1,i*w+j+1];F.append(q);U.append([uv[k] for k in q])
        s.add(V,F,U,col,smooth,M)
def gear(g,Rr,teeth,th,col,M,spokes=6,hubcol=None):
    """wooden gear lying in xy, centred, thickness th"""
    n=teeth*8;out=[];pat=[0,0,.35,1,1,1,.35,0];dep=Rr*.16
    for i in range(n):
        a=2*math.pi*i/n;r=Rr-dep+dep*pat[i%8];out.append((r*math.cos(a),r*math.sin(a)))
    out=np.array(out);ri=Rr*.60;ang=np.arctan2(out[:,1],out[:,0]);inn=np.stack([ri*np.cos(ang),ri*np.sin(ang)],1);b=.02*Rr
    def ring(p,z,s=0):return np.c_[p*(1-s/np.linalg.norm(p,axis=1)[:,None]),np.full(len(p),z)]
    V=np.concatenate([ring(inn,-th/2,-b),ring(out,-th/2,b),ring(out,-th/2+b),ring(out,th/2-b),ring(out,th/2,b),ring(inn,th/2,-b),ring(inn,th/2-b),ring(inn,-th/2+b)]);F=[];U=[]
    for k in range(8):
        for i in range(n):
            j=(i+1)%n;q=[k*n+i,k*n+j,((k+1)%8)*n+j,((k+1)%8)*n+i];q=q[::-1] if False else q;F.append(q)
            if k in(0,4):
                seg=int((ang[i]+math.pi)/(2*math.pi)*8+1e-6);m=(seg+.5)*2*math.pi/8-math.pi;c,s_=math.cos(m),math.sin(m)
                U.append([((-V[a][0]*s_+V[a][1]*c)*.55+seg*.37,(V[a][0]*c+V[a][1]*s_)*.55+seg*.21) for a in q])
            else:U.append([(i*.05,V[q[0]][2]),(i*.05+.05,V[q[1]][2]),(i*.05+.05,V[q[2]][2]+.02),(i*.05,V[q[3]][2]+.02)])
    # orient
    p=V[F[4*n]];nz=np.cross(p[1]-p[0],p[2]-p[0])[2]
    if nz<0:F=[f[::-1] for f in F];U=[u[::-1] for u in U]
    g.add(V,F,U,col,False,M)
    for k in range(spokes):g.box((Rr*.36,0,0),(Rr*.62,Rr*.15,th*.62),col,M@rot('z',2*math.pi*k/spokes),bev=.02)
    hc=col if hubcol is None else hubcol
    g.lathe([(0,-th*.8),(Rr*.21,-th*.8),(Rr*.24,-th*.7),(Rr*.24,th*.7),(Rr*.21,th*.8),(Rr*.11,th*.8),(Rr*.10,th*.95),(0,th*.95)],hc,M,28,smooth=False)
