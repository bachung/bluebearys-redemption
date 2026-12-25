"""Repack assets/*.bin as base64 text (binary files are not served to public-link visitors) and slim the room mesh."""
import json,struct,base64,os
import numpy as np
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
T={'f32':np.float32,'i8n':np.int8,'u8n':np.uint8,'u16n':np.uint16,'u16':np.uint16,'u32':np.uint32}
def slim(d):
    n=struct.unpack('<I',d[:4])[0];h=json.loads(d[4:4+n]);base=4+n;blobs=[];off=0
    for p in h['parts']:
        if p['mat'] in('cloth','metal','gloss','emit','under'):p['attrs'].pop('uv',None)
        for k,(ty,it,o,c) in list(p['attrs'].items()):
            a=np.frombuffer(d,T[ty],c,base+o);ex=[]
            if k=='position':   # 16-bit positions, about 0.3 mm steps
                v=a.reshape(-1,3);lo=v.min(0);s=np.maximum(v.max(0)-lo,1e-6)/65535;a=np.round((v-lo)/s).astype(np.uint16).ravel();ty='q16';ex=[lo.tolist(),s.tolist()]
            b=a.tobytes();b+=b'\0'*(-len(b)%4);p['attrs'][k]=[ty,it,off,int(a.size),*ex];blobs.append(b);off+=len(b)
    j=json.dumps(h,separators=(',',':')).encode();j+=b' '*(-len(j)%4);return struct.pack('<I',len(j))+j+b''.join(blobs)
for f in('bear','env','room'):
    d=open(f'{A}/{f}.bin','rb').read();e=slim(d) if f=='room' else d;t=base64.b64encode(e);open(f'{A}/{f}.txt','wb').write(t);print(f,len(d),'->',len(t))
