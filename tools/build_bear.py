"""Rebuild the plush from the reference .blend: heal + symmetrise as a volume, re-skin to a clean rig,
add face pieces, export assets/bear.bin.   usage: build_bear.py ref.blend outdir [previewdir]"""
import bpy,sys,math,json,bmesh,os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy import ndimage as ndi
from skimage import measure
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from packbin import write_bin
src_path,out=sys.argv[1:3]
prev=sys.argv[3] if len(sys.argv)>3 else None
bpy.ops.wm.open_mainfile(filepath=src_path,use_scripts=False)
src=bpy.data.objects['Bluebeary'];mw=src.matrix_world.copy()
V=[mw@v.co for v in src.data.vertices];F=[tuple(p.vertices) for p in src.data.polygons]
bvh=BVHTree.FromPolygons(V,F)
# --- voxelise by parity along Y, majority vote with X and Z rays to survive the cracks
h=1/230;lo=np.array([-.56,-.32,-.06]);hi=np.array([.56,.34,1.08]);n=np.ceil((hi-lo)/h).astype(int)
def fill(ax):
    a,b=[i for i in range(3) if i!=ax];occ=np.zeros(n,bool);d=Vector((0,0,0));d[ax]=1
    for i in range(n[a]):
        for j in range(n[b]):
            o=Vector((0,0,0));o[a]=lo[a]+(i+.5)*h+1e-5;o[b]=lo[b]+(j+.5)*h+1e-5;o[ax]=lo[ax]-.1
            hits=[];p=o.copy()
            while True:
                q,nr,_,_=bvh.ray_cast(p,d)
                if q is None:break
                hits.append((q[ax],nr[ax]));p=q+d*1e-5
            depth=0;st=None
            for x,s in hits:
                nd=depth+(1 if s<0 else -1)
                if depth<=0 and nd>0:st=x
                if depth>0 and nd<=0 and st is not None:
                    k0=int(math.ceil((st-lo[ax])/h-.5));k1=int(math.floor((x-lo[ax])/h-.5))
                    sl=[0,0,0];sl[a]=i;sl[b]=j;sl[ax]=slice(max(k0,0),k1+1);occ[tuple(sl)]=True
                depth=nd
    return occ
occ=sum(fill(a).astype(int) for a in range(3))>=2
occ=ndi.binary_fill_holes(ndi.binary_closing(occ,iterations=2))
sd=(ndi.distance_transform_edt(~occ)-ndi.distance_transform_edt(occ))*h
sd=(sd+sd[::-1])/2                                   # symmetrise
X,Y,Z=np.meshgrid(*[lo[i]+(np.arange(n[i])+.5)*h for i in range(3)],indexing='ij')
s1=ndi.gaussian_filter(sd,1.6);s2=ndi.gaussian_filter(sd,5)
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
eye=np.maximum(1-ss(.022,.05,np.sqrt((X-.054)**2+(Z-.824)**2)),1-ss(.022,.05,np.sqrt((X+.054)**2+(Z-.824)**2)))*(Y<-.05)
f=s1*(1-eye)+(s2-.0015)*eye
limb=ss(.17,.27,np.abs(X))*(Z<.68)*(Z>.42)*.011+ (1-ss(.27,.34,Z))*.009
f=f-limb-.002
# soft rounded soles: keep a flat bottom
f=np.maximum(f,-(Z-0.0)); f=ndi.gaussian_filter(f,.8)
v,t,_,_=measure.marching_cubes(f,0,spacing=(h,h,h));v=v+lo+h*.5
v[:,2]-=v[:,2].min()
def mk(name,v,t):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,q)) for q in t]);m.validate()
    o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    for p in m.polygons:p.use_smooth=True
    return o
hi_o=mk('hi',v,t[:,::-1])
bm=bmesh.new();bm.from_mesh(hi_o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
# keep biggest island
isl=[];seen=set()
for a in bm.verts:
    if a in seen:continue
    st=[a];seen.add(a);c=[]
    while st:
        x=st.pop();c.append(x)
        for e in x.link_edges:
            y=e.other_vert(x)
            if y not in seen:seen.add(y);st.append(y)
    isl.append(c)
isl.sort(key=len,reverse=True)
for c in isl[1:]:bmesh.ops.delete(bm,geom=c,context='VERTS')
bm.to_mesh(hi_o.data)
bpy.context.view_layer.objects.active=hi_o
def apply(o,typ,**k):
    m=o.modifiers.new('m',typ)
    for a,b in k.items():setattr(m,a,b)
    with bpy.context.temp_override(object=o,active_object=o,selected_objects=[o]):bpy.ops.object.modifier_apply(modifier='m')
apply(hi_o,'SMOOTH',factor=.5,iterations=5)
def lod(tris):
    o=hi_o.copy();o.data=hi_o.data.copy();bpy.context.scene.collection.objects.link(o)
    apply(o,'DECIMATE',ratio=tris/len(o.data.polygons),use_symmetry=True,symmetry_axis='X');apply(o,'TRIANGULATE');return o
A=lod(15000);B=lod(6500)
print('hi',len(hi_o.data.polygons),'A',len(A.data.vertices),'B',len(B.data.vertices))
# --- clean skeleton (all bones axis aligned in game; only heads matter)
BONES=[('hips',None,(0,.006,.36)),('spine','hips',(0,.006,.44)),('chest','spine',(0,.006,.54)),('head','chest',(0,.004,.645)),
 ('earL','head',(.15,.01,.86)),('earR','head',(-.15,.01,.86)),('tail','hips',(0,.13,.36)),
 ('armL','chest',(.155,.005,.578)),('foreL','armL',(.31,.005,.553)),('handL','foreL',(.43,.004,.536)),
 ('armR','chest',(-.155,.005,.578)),('foreR','armR',(-.31,.005,.553)),('handR','foreR',(-.43,.004,.536)),
 ('thighL','hips',(.113,.008,.315)),('shinL','thighL',(.128,0,.19)),('footL','shinL',(.15,-.005,.075)),
 ('thighR','hips',(-.113,.008,.315)),('shinR','thighR',(-.128,0,.19)),('footR','shinR',(-.15,-.005,.075))]
ENDS={'hips':(0,.006,.44),'spine':(0,.006,.54),'chest':(0,.006,.645),'head':(0,.004,.93),'earL':(.24,.01,.94),'earR':(-.24,.01,.94),'tail':(0,.2,.36),
 'armL':(.31,.005,.553),'foreL':(.43,.004,.536),'handL':(.55,.003,.52),'armR':(-.31,.005,.553),'foreR':(-.43,.004,.536),'handR':(-.55,.003,.52),
 'thighL':(.128,0,.19),'shinL':(.15,-.005,.075),'footL':(.165,-.1,.03),'thighR':(-.128,0,.19),'shinR':(-.15,-.005,.075),'footR':(-.165,-.1,.03)}
# geodesic-free smooth weights: inverse-power distance to bone segments with hand set reach, then region masks + graph smoothing
def seg(P,a,b):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.linalg.norm(P-(a+t[:,None]*d),axis=1)
def weights(o):
    P=np.array([v.co[:] for v in o.data.vertices]);x,y,z=P.T;N=[b[0] for b in BONES];W=np.zeros((len(P),len(N)));ix={k:i for i,k in enumerate(N)}
    s=lambda a,b,v:np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
    head=s(.605,.655,z)*(1-s(.0,1,0*z)); 
    head=np.where((np.abs(x)>.13)&(z<.67),s(.638,.672,z),head)
    rest=1-head
    for sd,sg in(('L',1),('R',-1)):
        X=x*sg
        ear=s(.185,.235,X)*s(.78,.86,z);W[:,ix['ear'+sd]]=head*ear
        arm=s(.125,.215,X+ (z-.56)*.25)*s(.40,.46,z)*rest
        f=s(.25,.36,X);h=s(.40,.47,X)
        W[:,ix['arm'+sd]]=arm*(1-f);W[:,ix['fore'+sd]]=arm*f*(1-h);W[:,ix['hand'+sd]]=arm*f*h
        leg=(1-s(.265,.36,z-np.maximum(0,X-.10)*.35))*s(-.004,.02,X)
        kn=1-s(.145,.235,z);ft=1-s(.06,.125,z)
        W[:,ix['thigh'+sd]]=leg*(1-kn);W[:,ix['shin'+sd]]=leg*kn*(1-ft);W[:,ix['foot'+sd]]=leg*kn*ft
    W[:,ix['head']]=head-W[:,ix['earL']]-W[:,ix['earR']]
    body=np.clip(1-W.sum(1),0,1)
    tail=s(.130,.160,y)*(1-s(.42,.47,z))*s(.235,.262,z)*(np.abs(x)<.09);W*=(1-tail)[:,None];W[:,ix['tail']]=tail;body=body*(1-tail)
    c=s(.47,.58,z);sp=s(.37,.48,z)
    W[:,ix['chest']]=body*c;W[:,ix['spine']]=body*(1-c)*sp;W[:,ix['hips']]=body*(1-c)*(1-sp)
    E=np.array([e.vertices[:] for e in o.data.edges]);deg=np.bincount(E.ravel(),minlength=len(P))[:,None]
    for _ in range(4):
        S=np.zeros_like(W);np.add.at(S,E[:,0],W[E[:,1]]);np.add.at(S,E[:,1],W[E[:,0]]);W=W*.4+.6*S/np.maximum(deg,1)
    I=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,I,1);w/=w.sum(1,keepdims=True);return I.astype(np.uint8),w
hb=BVHTree.FromPolygons([v.co for v in hi_o.data.vertices],[tuple(p.vertices) for p in hi_o.data.polygons])
rng=np.random.default_rng(1);D=rng.normal(size=(48,3));D/=np.linalg.norm(D,axis=1)[:,None]
def ao(P,N):
    r=np.zeros(len(P))
    for i,(p,nn) in enumerate(zip(P,N)):
        c=w=0;o=Vector(p+nn*.004)
        for d in D:
            k=d@nn
            if k<=0.05:continue
            w+=k;q=hb.ray_cast(o,Vector(d),.35)
            if q[0] is not None:c+=k*(1-q[3]/.35)
        r[i]=1-c/w
    return r
conv=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
parts=[]
def body(o,name):
    m=o.data;P=np.array([v.co[:] for v in m.vertices],np.float32);N=np.array([v.normal[:] for v in m.vertices],np.float32);T=np.array([p.vertices[:] for p in m.polygons],np.uint32)
    I,w=weights(o);a=ao(P,N);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
    parts.append((name,dict(position=conv(P),normal=conv(N),skinIndex=I,skinWeight=w8.astype(np.uint8),ao=np.round(np.clip(a,0,1)*255).astype(np.uint8)[:,None],index=T),{}))
    return P,I,w
body(A,'bodyA');body(B,'bodyB')
# --- face pieces, projected on the head
def front(x,z,lift=0):
    q,nn,_,_=hb.ray_cast(Vector((x,-1,z)),Vector((0,1,0)));return np.array(q)+np.array(nn)*lift,np.array(nn)
def tube(pts,rad,seg=8,flat=1.0,name='t'):
    pts=np.array([p for p,_ in pts]);nr=np.array([n for _,n in pts_n]) if 0 else None
def strip(xy,rad,lift,flat=.55,seg=10):
    """rounded felt/thread strip following the surface through (x,z) points with radius list"""
    P=[front(x,z,lift) for x,z in xy];C=np.array([p for p,_ in P]);Nn=np.array([n for _,n in P])
    for _ in range(3):Nn[1:-1]=(Nn[:-2]+Nn[1:-1]*2+Nn[2:])/4;C[1:-1]=(C[:-2]+C[1:-1]*2+C[2:])/4
    Nn/=np.linalg.norm(Nn,axis=1)[:,None];T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];S=np.cross(T,Nn);S/=np.linalg.norm(S,axis=1)[:,None]
    vs=[];ns=[];ts=[];n=len(C)
    for i in range(n):
        for k in range(seg):
            a=2*math.pi*k/seg;d=S[i]*math.cos(a)+Nn[i]*math.sin(a)*flat;vs.append(C[i]+d*rad[i]);e=S[i]*math.cos(a)*flat+Nn[i]*math.sin(a);ns.append(e/np.linalg.norm(e))
    for i in range(n-1):
        for k in range(seg):
            a=i*seg+k;b=i*seg+(k+1)%seg;ts+=[(a,b,a+seg),(b,b+seg,a+seg)]
    v=np.array(vs);t=np.array(ts);nn=np.array(ns)
    a,b,c=v[t[0]];
    # orient outward
    fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);
    if np.sum(fn*nn[t[:,0]])<0:t=t[:,::-1]
    return v,nn,t
def ell(c,r,R=None,seg=28,ring=18):
    vs=[];ts=[]
    for i in range(ring+1):
        for k in range(seg):
            a=math.pi*i/ring;b=2*math.pi*k/seg;vs.append((math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)))
    for i in range(ring):
        for k in range(seg):
            a=i*seg+k;b=i*seg+(k+1)%seg;ts+=[(a,a+seg,b),(b,a+seg,b+seg)]
    u=np.array(vs);v=u*r;nn=u/np.array(r);nn/=np.linalg.norm(nn,axis=1)[:,None]
    if R is not None:v=v@R.T;nn=nn@R.T
    return v+c,nn,np.array(ts)
def merge(L):
    o=0;v=[];n_=[];t=[]
    for a,b,c in L:v.append(a);n_.append(b);t.append(c+o);o+=len(a)
    return np.concatenate(v),np.concatenate(n_),np.concatenate(t)
def add(name,g,**k):
    v,nn,t=g;parts.append((name,dict(position=conv(np.float32(v)),normal=conv(np.float32(nn)),index=np.uint32(t)),k))
def mir(g):
    v,nn,t=g;m=np.array([-1,1,1]);return v*m,nn*m,t[:,::-1]
def frame(nv):
    y=-nv/np.linalg.norm(nv);x=np.cross(y,[0,0,1]);x/=np.linalg.norm(x);z=np.cross(x,y);return np.stack([x,y,z],1)
EX,EZ=.066,.826
p,nn=front(EX,EZ);e=ell(p-nn*.004,(.0195,.0135,.0225),frame(nn));add('eyes',merge([e,mir(e)]))
q=np.linspace(0,1,14)
def brow(x0,z0,x1,z1,b,r):   # inner -> outer
    xs=x0+(x1-x0)*q;zs=z0+(z1-z0)*q+b*np.sin(q*math.pi);return strip(list(zip(xs,zs)),r*(.35+.75*np.sin(np.clip(q*1.05+.12,0,1)*math.pi)**.7),.004,.5)
g=brow(.026,.842,.112,.884,-.004,.0105);add('browAngry',merge([g,mir(g)]))
g=brow(.036,.882,.104,.876,.010,.0075);add('browCalm',merge([g,mir(g)]))
g=strip([(EX-.026+.052*k,EZ-.010*math.sin(k*math.pi)) for k in q],.0045*np.ones(14),.003,.7);add('eyesClosed',merge([g,mir(g)]))
th=.0036
def mouth(w,z0,c,stem=True):
    xs=np.linspace(-w,w,31);L=[strip([(x,z0+c*(abs(x/w))**1.7) for x in xs],th*np.ones(31),.0015,.8)]
    if stem:
        zs=np.linspace(z0,z0+.030,8);L.append(strip([(0,z) for z in zs],th*np.ones(8),.0015,.8))
    for s in(-1,1):L.append(strip([(s*(w+.006*k-.003),z0+c+.007*(k-.5)*(1 if c>0 else -1)*-1) for k in np.linspace(0,1,5)],th*np.ones(5),.0015,.8))
    return merge(L)
add('mouthSmile',mouth(.066,.660,.024));add('mouthFrown',mouth(.055,.672,-.017))
write_bin(out+'/bear.bin',parts,{'bones':[[a,b,[c[0],c[2],-c[1]]] for a,b,c in BONES]})
if prev:
    for x in list(bpy.data.objects):
        if x.type in('MESH','LIGHT'):x.hide_render=True
    A.hide_render=False;C=lambda n,c,r=.8:(lambda m:(m.use_nodes or 1) and [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'],'default_value',(*c,1)),setattr(m.node_tree.nodes['Principled BSDF'].inputs['Roughness'],'default_value',r)] and m)(bpy.data.materials.new(n))
    def cm(n,c,r=.8):
        m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;return m
    A.data.materials.clear();A.data.materials.append(cm('b',(.45,.52,.56)))
    dk=cm('k',(.01,.01,.012),.25)
    for nme,g in parts_prev.items() if 0 else []:pass
    for nm,at,_ in parts:
        if nm in('eyes','browAngry','mouthSmile'):
            P=at['position'];o=mk(nm,np.stack([P[:,0],-P[:,2],P[:,1]],1),at['index']);o.data.materials.append(dk)
    S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=16;S.cycles.use_denoising=False;S.render.resolution_x=S.render.resolution_y=700;S.render.resolution_percentage=100
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.3,.3,.35,1)
    s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));s.data.energy=3;s.rotation_euler=(.9,.6,0);S.collection.objects.link(s)
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));S.collection.objects.link(c);S.camera=c;c.data.type='ORTHO';S.render.image_settings.media_type='IMAGE';S.render.image_settings.file_format='PNG'
    for i,(sc,z,a) in enumerate(((1.2,.5,-30),(.6,.8,0),(.6,.8,-35),(1.2,.5,150))):
        a=math.radians(a);c.data.ortho_scale=sc;c.location=(math.sin(a)*4,-math.cos(a)*4,z);c.rotation_euler=(math.pi/2,0,a);S.render.filepath=f'{prev}/new{i}.png';bpy.ops.render.render(write_still=True)
