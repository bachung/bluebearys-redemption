"""Tidies a baked lightmap: noise is taken out inside each island only, and islands that meet on a smooth surface are made to agree along the seam."""
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
LU=np.array([.3,.55,.15],np.float32)
def islands(me,uv,w,h):
    """which island every texel belongs to, and the smooth edges where two islands meet (as pairs of uv segments)"""
    nl=len(me.loops);vi=np.zeros(nl,int);me.loops.foreach_get('vertex_index',vi);ei=np.zeros(nl,int);me.loops.foreach_get('edge_index',ei);nf=len(me.polygons);st=np.zeros(nf,int);me.polygons.foreach_get('loop_start',st);ct=np.zeros(nf,int);me.polygons.foreach_get('loop_total',ct)
    fa=np.repeat(np.arange(nf),ct);nx=np.arange(nl)+1;e=st+ct-1;nx[e]=st;sharp=np.zeros(len(me.edges),bool);me.edges.foreach_get('use_edge_sharp',sharp)
    o=np.argsort(ei,kind='stable');s=ei[o];k=np.flatnonzero((s[1:]==s[:-1])&(np.r_[True,s[:-2]!=s[1:-1]]));A,B=o[k],o[k+1]
    def ends(l,flip):a,b=uv[l],uv[nx[l]];f=flip[:,None];return np.where(f,b,a),np.where(f,a,b)
    a0,a1=ends(A,np.zeros(len(A),bool));b0,b1=ends(B,vi[A]!=vi[B]);same=(np.abs(a0-b0).max(1)<1e-5)&(np.abs(a1-b1).max(1)<1e-5)
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
    n,lab=connected_components(coo_matrix((np.ones(same.sum()),(fa[A][same],fa[B][same])),(nf,nf)),False)
    im=Image.new('I',(w,h),0);d=ImageDraw.Draw(im);q=uv*np.array([w,h])-.5
    for f in range(nf):d.polygon([tuple(p) for p in q[st[f]:st[f]+ct[f]].tolist()],fill=int(lab[f])+1)
    m=(~same)&~sharp[ei[A]];return np.array(im),(a0[m],a1[m],b0[m],b1[m])
def flatmap(w,h):return np.ones((h,w),int),None
def shifts(r):return [(i,j) for i in range(-r,r+1) for j in range(-r,r+1)]
def median(lu,I,r):
    """the middle of the neighbours on the same island"""
    out=ndi.median_filter(lu,2*r+1);mixed=ndi.minimum_filter(I,2*r+1)!=ndi.maximum_filter(I,2*r+1);y,x=np.nonzero(mixed);h,w=lu.shape;S=shifts(r)
    for c in range(0,len(y),200000):
        Y,X=y[c:c+200000],x[c:c+200000];q=np.full((len(Y),len(S)),np.inf,np.float32);n=np.zeros(len(Y),int)
        for k,(i,j) in enumerate(S):a,b=np.clip(Y+i,0,h-1),np.clip(X+j,0,w-1);m=I[a,b]==I[Y,X];q[m,k]=lu[a,b][m];n+=m
        q.sort(1);out[Y,X]=q[np.arange(len(Y)),(n-1)//2]
    return out
def blur(c,I,sig,W=None):
    acc=np.zeros_like(c);tot=np.zeros(c.shape[:2]+(1,),np.float32)
    for i,j in shifts(2):
        s=(slice(max(0,-i),c.shape[0]-max(0,i)),slice(max(0,-j),c.shape[1]-max(0,j)));t=(slice(max(0,i),c.shape[0]+min(0,i)),slice(max(0,j),c.shape[1]+min(0,j)));m=(I[s]==I[t])[...,None]*np.float32(np.exp(-(i*i+j*j)/(2*sig*sig)));m=m if W is None else m*W[t][...,None]
        acc[s]+=c[t]*m;tot[s]+=m
    return np.where(tot>1e-4,acc/np.maximum(tot,1e-4),c)
def weld(c,I,seams,rounds=4,reach=14):
    a0,a1,b0,b1=seams;h,w=I.shape;sz=np.array([w,h]);L=np.maximum(np.linalg.norm((a1-a0)*sz,axis=1),np.linalg.norm((b1-b0)*sz,axis=1));n=np.clip(np.ceil(L*1.5),2,400).astype(int);k=np.repeat(np.arange(len(n)),n);t=((np.arange(len(k))-np.repeat(np.cumsum(n)-n,n)+.5)/n[k])[:,None]
    def tex(p):
        q=p*sz-.5;f=np.floor(q).astype(int);r=q-f;ix=[];wt=[]
        for i in(0,1):
            for j in(0,1):x=np.clip(f[:,0]+i,0,w-1);y=np.clip(f[:,1]+j,0,h-1);ix.append(y*w+x);wt.append((r[:,0] if i else 1-r[:,0])*(r[:,1] if j else 1-r[:,1]))
        return np.stack(ix,1),np.stack(wt,1).astype(np.float32)
    IA,WA=tex(a0[k]*(1-t)+a1[k]*t);IB,WB=tex(b0[k]*(1-t)+b1[k]*t);F=c.reshape(-1,c.shape[2]).copy();gap=None
    for _ in range(rounds):
        cA=(F[IA]*WA[...,None]).sum(1);cB=(F[IB]*WB[...,None]).sum(1);m=(cA+cB)/2
        if gap is None:gap=np.abs(cA-cB)[:,:3].mean()
        D=np.zeros_like(F);Z=np.zeros(len(F),np.float32)
        for ix,wt,d in((IA,WA,m-cA),(IB,WB,m-cB)):
            for q in range(4):
                Z+=np.bincount(ix[:,q],wt[:,q],len(F)).astype(np.float32)
                for ch in range(F.shape[1]):D[:,ch]+=np.bincount(ix[:,q],wt[:,q]*d[:,ch],len(F)).astype(np.float32)
        fix=Z>.15;D=np.where(fix[:,None],D/np.maximum(Z,.15)[:,None],0).reshape(h,w,-1);fx=fix.reshape(h,w,1);E=D
        for _ in range(reach):   # let the correction fade out across the island
            E=np.where(fx,D,blur(E,I,.9)*.93)
        F=np.maximum(F+E.reshape(F.shape),0)
    cA=(F[IA]*WA[...,None]).sum(1);cB=(F[IB]*WB[...,None]).sum(1);print('seams',len(n),'gap',gap,'->',np.abs(cA-cB)[:,:3].mean());return F.reshape(c.shape)
def tidy(L,s,me=None,uv=None,sig=.8):
    """L: h,w,4 light with coverage; s: h,w sun. returns light and sun"""
    h,w=s.shape;I,seams=islands(me,uv,w,h) if me is not None else flatmap(w,h);on=(I>0)&(L[...,3]>.01);ix=ndi.distance_transform_edt(~on,return_distances=False,return_indices=True);I=I[ix[0],ix[1]];c=np.dstack([L[...,:3],s])[ix[0],ix[1]].astype(np.float32)
    for r in(2,3,2):lu=c[...,:3]@LU;md=median(lu,I,r);c[...,:3]*=np.minimum(1,(md*1.12+.0008)/np.maximum(lu,1e-6))[...,None]
    W=on.astype(np.float32);c=np.dstack([blur(c[...,:3],I,sig,W),blur(c[...,3:],I,.6,W)])
    if seams is not None and len(seams[0]):c=weld(c,I,seams);c=c[ix[0],ix[1]]
    return c[...,:3],c[...,3]
