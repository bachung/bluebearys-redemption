"""Finds closed shapes that were modelled inside out (you look through their near side at their far side) and turns them the right way round.
usage: python outward.py assets/room.txt assets/w_*.txt          (add --fix to write the files; without it, it only tells)"""
import sys,json,base64,struct,gzip,numpy as np
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
from squeeze import W,items,squeeze
DT={'f32':'<f4','i8n':'<i1','u8':'<u1','u8n':'<u1','u16n':'<u2','u16':'<u2','u32':'<u4','q16':'<u2'}
def unsqueeze(b):
    if b[:4]!=b'BBZ1':return bytearray(b)
    raw=bytearray(gzip.decompress(b[4:]));n=struct.unpack_from('<I',raw)[0];head=json.loads(raw[4:4+n]);base=4+n;body=np.frombuffer(raw,np.uint8)[base:].copy()
    for k,ty,size,off,count in items(head):
        w=W[ty];U={1:'<u1',2:'<u2',4:'<u4'}[w];s=max(1,int(size)) if k!='index' else 1
        d=body[off:off+w*count].reshape(w,-1).T.copy().reshape(-1).view(U);m=len(d)//s*s;d=np.concatenate([d[:m].reshape(s,-1).T.reshape(-1),d[m:]])
        d=(d>>1)^(0-(d&1)).astype(U);o=d.copy()
        for c in range(s):o[c::s]=np.cumsum(d[c::s],dtype=U)
        body[off:off+w*count]=np.ascontiguousarray(o).view(np.uint8)
    return raw[:base]+body.tobytes()
def main():
    fix='--fix' in sys.argv
    for f in [a for a in sys.argv[1:] if a[0]!='-']:
        b=base64.b64decode(open(f,'rb').read());raw=bytearray(unsqueeze(b));assert squeeze(bytes(raw))==b or b[:4]!=b'BBZ1',f+': does not come back the same'
        n=struct.unpack_from('<I',raw)[0];head=json.loads(raw[4:4+n]);base=4+n;buf=np.frombuffer(raw,np.uint8);tot=0
        def at(p,k):
            ty,s,o,c,*_=p['attrs'][k];return buf[base+o:base+o+W[ty]*c].view(DT[ty])
        for p in head['parts']:
            if 'index' not in p['attrs'] or 'position' not in p['attrs'] or p['name']=='ground':continue   # open ground is no shape
            ty,s,o,c,*q=p['attrs']['position'];P=at(p,'position').reshape(-1,s).astype(float);P=P*q[1]+q[0] if ty=='q16' else P
            I=at(p,'index').reshape(-1,3);_,w=np.unique(np.round(P[:,:3],4),axis=0,return_inverse=True);w=w.ravel();J=w[I];nv=w.max()+1
            ok=(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2]);_,lab=connected_components(coo_matrix((np.ones(len(J)*2),(np.r_[J[:,0],J[:,1]],np.r_[J[:,1],J[:,2]])),(nv,nv)),directed=False);L=lab[J[:,0]]
            A,B,C=(P[I[:,k],:3] for k in range(3));K=L.max()+1;cnt=np.maximum(np.bincount(L,minlength=K),1);cen=np.stack([np.bincount(L,(A+B+C)[:,k]/3,K)/cnt for k in range(3)],1)[L]
            cr=np.cross(B-A,C-A);vol=np.bincount(L,np.einsum('ij,ij->i',(A+B+C)/3-cen,cr)/6,K);area=np.bincount(L,np.linalg.norm(cr,axis=1)/2,K)
            E=np.sort(np.r_[J[ok][:,[0,1]],J[ok][:,[1,2]],J[ok][:,[2,0]]],1);eu,ei,ec=np.unique(E,axis=0,return_inverse=True,return_counts=True);openE=np.bincount(lab[eu[:,0]],ec!=2,K);allE=np.maximum(np.bincount(lab[eu[:,0]],minlength=K),1)
            size=np.sqrt(area/12.57)**3*4.19;bad=(vol<-.04*size)&(openE/allE<.02)&(cnt>3);T=bad[L]
            if not T.any():continue
            print(f"{f.split('/')[-1]:14} {p['name']:16} shapes {bad.sum():4}/{K:5}  triangles {T.sum():6}  at",*[tuple(np.round(cen[L==k][0],1)) for k in np.argsort(vol/np.maximum(size,1e-9)*0-area*bad)[:4] if bad[k]]);tot+=T.sum()
            if fix:
                N=at(p,'normal').reshape(-1,p['attrs']['normal'][1]) if 'normal' in p['attrs'] else None
                if N is not None:
                    t=np.nonzero(T)[0];d=np.einsum('ij,ij->i',N[I[t]][:,:,:3].astype(float).sum(1),cr[t]);v=np.unique(I[t[d>0]]);N[v,:3]=-np.maximum(N[v,:3],-127)
                I[T]=I[T][:,[0,2,1]]
        if fix and tot:open(f,'wb').write(base64.b64encode(squeeze(bytes(raw))));print('  written')
main()
