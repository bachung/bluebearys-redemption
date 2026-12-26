"""Shrinks the mesh containers for the trip over the network. Each attribute is turned into steps from
one vertex to the next, its bytes are sorted by place, and the lot is gzipped; js/util.js puts it back exactly.
usage: python squeeze.py assets/room.txt assets/w_*.txt   (already squeezed files are left alone)"""
import sys,json,base64,struct,gzip,numpy as np
W={'f32':4,'i8n':1,'u8':1,'u8n':1,'u16n':2,'u16':2,'u32':4,'q16':2}
def items(head):
    for p in head['parts']:
        for k,a in p['attrs'].items():yield k,a[0],a[1],a[2],a[3]
def squeeze(b):
    n=struct.unpack_from('<I',b)[0];head=json.loads(b[4:4+n]);base=4+n;body=np.frombuffer(b,np.uint8)[base:];out=body.copy()
    for k,ty,size,off,count in items(head):
        w=W[ty];a=body[off:off+w*count].copy().view({1:'<u1',2:'<u2',4:'<u4'}[w]);s=max(1,int(size)) if k!='index' else 1
        d=a.copy();d[s:]=a[s:]-a[:-s]                                   # wraps round, so nothing is lost
        if w>1 or True:
            bits=w*8;S=d.astype({1:'<i1',2:'<i2',4:'<i4'}[w]);d=((S<<1)^(S>>(bits-1))).view(d.dtype)
        m=len(d)//s*s;pl=d[:m].reshape(-1,s).T.reshape(-1);d=np.concatenate([pl,d[m:]])   # each component on its own
        by=d.view(np.uint8).reshape(-1,w).T.reshape(-1);out[off:off+w*count]=by
    raw=b[:base]+out.tobytes()
    return b'BBZ1'+gzip.compress(raw,9,mtime=0)
if __name__=='__main__':
    t0=t1=0
    for f in sys.argv[1:]:
        t=open(f,'rb').read();b=base64.b64decode(t)
        if b[:4]==b'BBZ1':print(f,'already');continue
        z=base64.b64encode(squeeze(b));t0+=len(t);t1+=len(z);print(f,len(t),'->',len(z))
        if '--dry' not in __import__('os').environ.get('SQ',''):open(f,'wb').write(z)
    print('total',t0,'->',t1)
