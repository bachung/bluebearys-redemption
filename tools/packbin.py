"""Tiny mesh container: u32 header length, JSON header, then 4-byte aligned arrays."""
import json,struct
import numpy as np
def write_bin(path,parts,extra=None):
    head={'parts':[],**(extra or {})};blobs=[];off=0
    for name,attrs,meta in parts:
        d={'name':name,**meta,'attrs':{}}
        for k,a in attrs.items():
            if k=='normal':
                a=np.pad(np.round(np.clip(a,-1,1)*127).astype(np.int8),((0,0),(0,1)));ty,it='i8n',4
            elif k=='index':
                a=a.reshape(-1);ty,it=('u16',1) if a.max()<65535 else ('u32',1);a=a.astype(np.uint16 if ty=='u16' else np.uint32)
            elif k=='uv':ty,it='f32',2;a=a.astype(np.float32)
            elif k=='skinIndex':ty,it='u8',4;a=a.astype(np.uint8)
            elif k in('skinWeight','color','light'):ty,it='u8n',4;a=a.astype(np.uint8)
            elif k=='ao':
                a=np.repeat(a,4,1).astype(np.uint8);ty,it='u8n',4
            elif k=='uv1':ty,it='u16n',2;a=np.round(np.clip(a,0,1)*65535).astype(np.uint16)
            else:ty,it='f32',a.shape[1];a=a.astype(np.float32)
            b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);d['attrs'][k]=[ty,it,off,int(a.size)];blobs.append(b);off+=len(b)
        head['parts'].append(d)
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    with open(path,'wb') as f:f.write(struct.pack('<I',len(j)));f.write(j);[f.write(b) for b in blobs]
    print(path,round((4+len(j)+off)/1e6,2),'MB')
