"""Mesh, light and pack the open world.
usage: build_world.py assetsdir workdir REGION export | bake:SPP:SIZE | preview        REGION: shop laundry garden fort walls kitchen rail attic bath roof lounge meadow wood fields shore | kit"""
import bpy,sys,os,math,json,struct,base64,time,numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
A,WK,RN,MODE=sys.argv[1:5];sys.argv=sys.argv[:1]+['.']
from geo import *;import wkit,toys,toys2,dressing,outdoor,lightmap;from wkit import PARTS,T_,WOOD,STONE,CLOTH,GLOSS,METAL,EMIT,LEAF,TILE,SOIL,GLASS,SNOW
bpy.ops.wm.read_factory_settings(use_empty=True);SC=bpy.context.scene;LMAX=6.;OUT=('meadow','wood','fields','shore')
def img(n):i=bpy.data.images.load(os.path.abspath(f'{A}/{n}'));return i
IM={}
def material(sid):
    k=sid%32;m=bpy.data.materials.new(f's{sid}');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=.8;b.inputs['Specular IOR Level'].default_value=.1;c=N.new('ShaderNodeAttribute');c.attribute_name='tint';o=c.outputs['Color']
    def mul(a,q):x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(a,x.inputs[6]);L.new(q,x.inputs[7]);return x.outputs[2]
    t={WOOD:'wood.jpg',STONE:'plaster.jpg',TILE:'tile.jpg',SOIL:'dirt.webp',11:'paint.webp',12:'paint.webp'}.get(k)
    if t:
        if t not in IM:IM[t]=img(t)
        x=N.new('ShaderNodeTexImage');x.image=IM[t];v=N.new('ShaderNodeUVMap');v.uv_map='uv';L.new(v.outputs[0],x.inputs[0]);o=mul(o,x.outputs['Color'])
    if sid>=T_:q=N.new('ShaderNodeObjectInfo');o=mul(o,q.outputs['Color'])
    L.new(o,b.inputs['Base Color'])
    if k==EMIT:b.inputs['Base Color'].default_value=(.8,.8,.8,1);[L.remove(l) for l in list(b.inputs['Base Color'].links)]
    return m
MT={}
def mesh(name,g,angle=38,vcol=None):
    m=bpy.data.meshes.new(name);V=np.concatenate(g.v);m.from_pydata(V.tolist(),[],g.f);uvl=m.uv_layers.new(name='uv');uvl.data.foreach_set('uv',np.concatenate([np.asarray(q,float) for q in g.uv]).astype(np.float32).ravel())
    n=np.array([len(f) for f in g.f]);C=np.array(g.c,np.float32);sid=np.round(C[:,3]).astype(int);cc=np.repeat(C[:,:3],n,0)
    if vcol is not None:cc=np.asarray(vcol,np.float32)[np.concatenate([np.array(f) for f in g.f])]
    ca=m.color_attributes.new('tint','FLOAT_COLOR','CORNER');ca.data.foreach_set('color',np.c_[cc,np.ones(len(cc),np.float32)].astype(np.float32).ravel())
    us=sorted(set(sid));mp={}
    for i,k in enumerate(us):
        if k not in MT:MT[k]=material(k)
        m.materials.append(MT[k]);mp[k]=i
    m.polygons.foreach_set('material_index',[mp[k] for k in sid]);m.polygons.foreach_set('use_smooth',[True]*len(g.f));m.set_sharp_from_angle(angle=math.radians(angle));m.update()
    if getattr(g,'nrm',None):m.normals_split_custom_set([tuple(g.nrm[i]) if i in g.nrm else (0,0,0) for f in g.f for i in f])
    m['sid']=[int(k) for k in us]
    return m
def obj(m,M=None,col=None):
    o=bpy.data.objects.new(m.name,m);SC.collection.objects.link(o)
    if M is not None:o.matrix_world=Matrix(M.tolist())
    if col is not None:o.color=(*[float(c) for c in col],1)
    return o
# ---------------------------------------------------------------- packing
T={'q16':np.uint16,'i8n':np.int8,'u8n':np.uint8,'u8':np.uint8,'u16n':np.uint16,'u16':np.uint16,'u32':np.uint32,'f32':np.float32}
def pack(path,parts,head):
    H={**head,'parts':[]};B=[];off=0
    for name,at,meta in parts:
        d={'name':name,**meta,'attrs':{}}
        for k,(ty,a) in at.items():
            a=np.asarray(a);n=a.shape[1] if a.ndim>1 else 1;ex=[]
            if ty=='q16':v=a.reshape(-1,n);lo=v.min(0);s=np.maximum(v.max(0)-lo,1e-6)/65535;a=np.round((v-lo)/s);ex=[[round(float(x),5) for x in lo],[float(x) for x in s]]
            if ty=='u16n':a=np.round(np.clip(a,0,1)*65535)
            if ty=='i8n':a=np.pad(np.round(np.clip(a,-1,1)*127),((0,0),(0,1)));n=4
            a=a.astype(T[ty]).ravel();b=a.tobytes();b+=b'\0'*(-len(b)%4);d['attrs'][k]=[ty,n,off,int(a.size),*ex];B.append(b);off+=len(b)
        H['parts'].append(d)
    j=json.dumps(H,separators=(',',':')).encode();j+=b' '*(-len(j)%4);r=struct.pack('<I',len(j))+j+b''.join(B);t=base64.b64encode(r);open(path,'wb').write(t);print(os.path.basename(path),round(len(t)/1e6,2),'MB')
conv=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1)
def extract(m,uv1=None):
    m.calc_loop_triangles();nt=len(m.loop_triangles);T3=np.zeros(nt*3,int);m.loop_triangles.foreach_get('loops',T3);T3=T3.reshape(-1,3);mt=np.zeros(nt,int);m.loop_triangles.foreach_get('material_index',mt);n=len(m.loops)
    vi=np.zeros(n,int);m.loops.foreach_get('vertex_index',vi);P=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',P);P=P.reshape(-1,3)[vi];Nn=np.zeros(n*3,np.float32);m.corner_normals.foreach_get('vector',Nn);Nn=Nn.reshape(-1,3);UV=np.zeros(n*2,np.float32);m.uv_layers['uv'].data.foreach_get('uv',UV);UV=UV.reshape(-1,2);c=np.zeros(n*4,np.float32);m.color_attributes['tint'].data.foreach_get('color',c);c=c.reshape(-1,4)[:,:3]
    bad=np.linalg.norm(Nn,axis=1)<.5;Nn[bad]=P[bad]/(np.linalg.norm(P[bad],axis=1)[:,None]+1e-6)+[0,0,.01]
    sid=np.zeros(n,int);S_=np.array(list(m['sid']));sid[T3.ravel()]=np.repeat(S_[mt],3);emi=(sid%32)==EMIT;c=np.where(emi[:,None],np.clip(c/8.,0,1),np.clip(c,0,1))   # light sources are stored at an eighth
    key=[np.round(P*2e4),np.round(Nn*60),np.round(UV*4096),np.round(np.sqrt(c)*255),sid[:,None]]
    if uv1 is not None:key.append(np.round(uv1*16384))
    K=np.concatenate(key,1).astype(np.int64);_,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();idx=inv[T3]
    # order vertices by first use, for the vertex cache
    first=np.full(len(ix),-1);seq=[];k=0
    for t in idx.ravel():
        if first[t]<0:first[t]=k;seq.append(t);k+=1
    src=ix[np.array(seq)];idx=first[idx];at=dict(position=('q16',conv(P[src])),normal=('i8n',conv(Nn[src])),uv=('q16',UV[src]),color=('u8n',np.c_[np.round(np.sqrt(c[src])*255),sid[src]]),index=('u16' if len(src)<65535 else 'u32',idx.ravel()))
    if uv1 is not None:at['uv1']=('u16n',uv1[src])
    return at,len(src),nt
if RN=='kit':
    parts=[]
    for n,(g,cs,me) in PARTS.items():
        m=mesh(n,g);at,nv,nt=extract(m);parts.append((n,at,{}))
        if nt>700:   # and a plainer one for far away
            o=obj(m);d=o.modifiers.new('d','DECIMATE');d.ratio=max(340/nt,min(.30,1500/nt) if n in toys.MADE else .30);d.use_collapse_triangulate=True;bpy.context.view_layer.update();f=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));f['sid']=list(m['sid']);f.validate(clean_customdata=False);bpy.data.objects.remove(o);at,_,n2=extract(f);parts.append((n+'~',at,{}));print(n,nt,'->',n2)
    pack(f'{A}/w_kit.txt',parts,{});sys.exit()
os.environ['LAND']=RN if RN in OUT[1:] else ''
import regions,regions2,regions3,regions4,regions5,regions6,dress;r=regions.RG[RN];dress.run(r)
Gm=mesh('ground',r.G,vcol=getattr(r,'vcol',None));Tm=mesh('struct',r.T);Em=mesh('emit',r.E) if r.E.n else None
G=obj(Gm);St=obj(Tm);Eo=obj(Em) if Em else None
if Eo:
    for a in('visible_diffuse','visible_shadow','visible_glossy','visible_transmission'):setattr(Eo,a,False)
x0,x1,z0,z1=r.b;GU=(x0-.5,x1+.5,z0-.5,z1+.5)
KM={};IO=[]
for n,M,tint in r.inst:
    if n not in KM:KM[n]=mesh('k_'+n,PARTS[n][0])
    IO.append(obj(KM[n],M,tint))
def light(ty,loc,**k):
    l=bpy.data.lights.new('l',ty);o=bpy.data.objects.new('l',l);o.location=loc;SC.collection.objects.link(o)
    for a,b in k.items():setattr(l,a,b)
    return o
sd=r.sun['dir'];SD=Vector((sd[0],-sd[2],sd[1])).normalized();sun=light('SUN',(0,0,0),energy=r.sun['e'],angle=.02 if RN not in("garden","fort","roof",*OUT) else .035,color=r.sun['col']);sun.rotation_euler=SD.to_track_quat('-Z','Y').to_euler()
OTH=[]
for x,z,h,c,p in r.lights:OTH.append(light('POINT',(x,-z,h),energy=p*(70 if RN not in("garden",*OUT) else 30),shadow_soft_size=.25,color=tuple(c)))
for a in r.areas:
    o=light('AREA',(a['p'][0],-a['p'][1],a['p'][2]),shape='RECTANGLE',size=a['size'][0],size_y=a['size'][1],energy=a['e']*(3 if RN!='garden' else 1.5),color=tuple(a['col']));d=a['d'];o.rotation_euler=Vector((d[0],-d[2],d[1])).to_track_quat('-Z','Y').to_euler();OTH.append(o)
w=bpy.data.worlds.new('w');SC.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(*r.sky,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
SC.render.engine='CYCLES';C=SC.cycles;C.use_denoising=False;C.max_bounces=6;C.diffuse_bounces=5;C.sample_clamp_indirect=6;SC.render.threads_mode='AUTO'
if RN in('shop','laundry') or hasattr(r,'slabs'):   # closed boxes: keep the sun and sky out except through the windows
    if RN=='shop':slabs=[((0,-34,16),(64,48,.4)),((0,-11.3,7.5),(64,.3,17)),((-31.2,-34,7.5),(.3,48,17)),((31.2,-34,7.5),(.3,48,17)),((-24.2,-56.9,7.5),(16,.3,17)),((20,-56.9,7.5),(7.8,.3,17)),((30.2,-56.9,7.5),(4,.3,17)),((26,-56.9,10.3),(4.6,.3,11.6)),((0,-56.9,14.4),(34,.3,3.9)),((0,-56.9,1.2),(34,.3,3.8))]
    elif hasattr(r,'slabs'):slabs=r.slabs
    else:slabs=[((-56,-30,16),(48,44,.4)),((-56,-50.9,7.5),(48,.3,17)),((-79,-30,7.5),(.3,44,17)),((-33.0,-30,7.5),(.3,44,17)),((-70.6,-9.2,7.5),(17,.3,17)),((-40.6,-9.2,7.5),(14.6,.3,17)),((-55,-9.2,14.4),(15,.3,3.4)),((-55,-9.2,2.2),(15,.3,6.4))]
    sg=wkit.S(CLOTH)
    for c,s in slabs:sg.box(c,s,np.array([.2,.2,.2]),bev=.001)
    obj(mesh('blk',sg))
def lm_uv():
    me=Tm;bpy.ops.object.select_all(action='DESELECT');St.select_set(True);bpy.context.view_layer.objects.active=St;me.uv_layers.active=me.uv_layers.new(name='lm')
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0012,area_weight=0);bpy.ops.object.mode_set(mode='OBJECT');q=np.zeros(len(me.loops)*2,np.float32);me.uv_layers['lm'].data.foreach_get('uv',q);return q.reshape(-1,2)
def ground_uv(me):
    n=len(me.loops);vi=np.zeros(n,int);me.loops.foreach_get('vertex_index',vi);P=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',P);P=P.reshape(-1,3)[vi];return np.stack([(P[:,0]-GU[0])/(GU[1]-GU[0]),(P[:,1]+GU[3])/(GU[3]-GU[2])],1)
VS=(1.5,1.5,1.9) if RN in('shop','laundry','fort') else (1.5,1.5,1.9)
ny=int(math.ceil((14 if RN=='shop' else getattr(r,'top',11))/VS[2]))+1;nx=int(math.ceil((x1-x0)/VS[0]))+1;nz=int(math.ceil((z1-z0)/VS[1]))+1;Y0=(.35 if RN!='laundry' else .1)+getattr(r,'base',0)
hh=lambda x,z:r.h(min(x1,max(x0,x)),min(z1,max(z0,z)))
if MODE.startswith('bake'):
    _,spp,size=MODE.split(':');spp=int(spp);size=int(size);out={};SC.render.bake.use_clear=True;SC.render.bake.margin=4
    # ---- probes: tiny cubes that see light but cast none
    PX=np.array([(x0+i*VS[0],z0+k*VS[1],j) for j in range(ny) for k in range(nz) for i in range(nx)]);PP=np.array([(x,-z,(hh(x,z) if RN in("garden",*OUT) else 0)+Y0+j*VS[2]) for x,z,j in PX]);dg=bpy.context.evaluated_depsgraph_get();dg.update()
    e=.04;cv=np.array([(sx,sy,sz) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)])*e;cf=[[4,6,7,5],[0,1,3,2],[2,3,7,6],[0,4,5,1],[1,5,7,3],[0,2,6,4]]   # +x -x +y -y +z -z
    vis=np.zeros(len(PP));bad=np.zeros(len(PP),bool);q=np.random.default_rng(1);Js=[(-SD+Vector(q.normal(size=3)*.03)).normalized() for _ in range(5)];six=[Vector(d) for d in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))]
    if Eo:Eo.hide_viewport=True
    dg=bpy.context.evaluated_depsgraph_get()
    for i,p in enumerate(PP):
        o=Vector(p);nb=0
        for d in six:
            ok,loc,nrm,fi,ob,_=SC.ray_cast(dg,o,d,distance=40)
            if ok and nrm.dot(d)>0 and (ob.data.name.startswith('struct') or ob.data.name.startswith('ground') or ob.data.name.startswith('blk')):nb+=1
        bad[i]=nb>=3;vis[i]=0 if bad[i] else sum(not SC.ray_cast(dg,o,d,distance=120)[0] for d in Js)/5
    if Eo:Eo.hide_viewport=False
    print('probes',len(PP),'inside solids',bad.sum(),flush=True)
    V=(PP[:,None]+cv[None]).reshape(-1,3);F=(np.array(cf)[None]+np.arange(len(PP))[:,None,None]*8).reshape(-1,4);pm=bpy.data.meshes.new('probe');pm.from_pydata(V.tolist(),[],F.tolist());pm.color_attributes.new('light','FLOAT_COLOR','CORNER');wm=bpy.data.materials.new('w');wm.use_nodes=True;pm.materials.append(wm);PO=obj(pm)
    for a in('visible_diffuse','visible_shadow','visible_glossy','visible_transmission'):setattr(PO,a,False)
    uvT=lm_uv();out['uvT']=uvT
    def bake(ob,vert,sz,s):
        me=ob.data;bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
        if vert:SC.render.bake.target='VERTEX_COLORS';a=me.color_attributes['light'];me.color_attributes.active_color=a
        else:
            SC.render.bake.target='IMAGE_TEXTURES';im=bpy.data.images.new('lm',*sz,float_buffer=True)
            for m in me.materials:
                n=m.node_tree.nodes.get('BK') or m.node_tree.nodes.new('ShaderNodeTexImage');n.name='BK';n.image=im;x=m.node_tree.nodes.get('BU') or m.node_tree.nodes.new('ShaderNodeUVMap');x.name='BU';x.uv_map='lm';m.node_tree.links.new(x.outputs[0],n.inputs[0]);m.node_tree.nodes.active=n
        res={}
        for ps,filt in(('sun',{'DIRECT'}),('bounce',{'INDIRECT'}),('rest',{'DIRECT','INDIRECT'})):
            if vert and ps=='sun':continue
            sun.hide_render=ps=='rest';w.node_tree.nodes['Background'].inputs[1].default_value=1 if ps=='rest' else 0
            for l in OTH:l.hide_render=ps!='rest'
            C.samples=max(4,s//(4 if ps=='sun' else 1));t=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt)
            if vert:b=np.zeros(len(me.loops)*4,np.float32);a.data.foreach_get('color',b);b=b.reshape(-1,4)
            else:b=np.zeros(sz[0]*sz[1]*4,np.float32);im.pixels.foreach_get(b);b=b.reshape(sz[1],sz[0],4).copy()
            res[ps]=b*np.array([math.pi]*3+[1]);print(ob.name,ps,round(time.time()-t),'s mean',b[...,:3].mean(),flush=True)
        return res
    p=bake(PO,True,None,max(32,spp));l=(p['bounce']+p['rest'])[:,:3].reshape(-1,6,4,3).mean(2);out.update(vol=l,vis=vis,bad=bad,dim=np.array([nx,ny,nz]));bpy.data.objects.remove(PO)
    gl=Gm.uv_layers.new(name='lm');gl.data.foreach_set('uv',ground_uv(Gm).astype(np.float32).ravel());Gm.uv_layers.active=gl;asp=(GU[3]-GU[2])/(GU[1]-GU[0]);gs=(size,int(round(size*asp/8))*8)
    for n,ob,sz in(('g',G,gs),('t',St,(size,size))):
        b=bake(ob,False,sz,spp);out[n]=np.c_[(b['bounce']+b['rest'])[...,:3].reshape(-1,3),b['rest'][...,3].reshape(-1)].reshape(sz[1],sz[0],4).astype(np.float32);out[n+'s']=(b['sun'][...,:3].mean(-1)/(r.sun['e']*np.mean(r.sun['col']))).astype(np.float32)
    np.savez(f'{WK}/w_{RN}.npz',**out);print('done bake',RN)
elif MODE=='export':
    from PIL import Image
    from scipy import ndimage as ndi
    f=f'{WK}/w_{RN}.npz';Z=dict(np.load(f)) if os.path.exists(f) else None;ok=Z is not None and len(Z['uvT'])==len(Tm.loops);print('baked light:',ok)
    uvT=Z['uvT'] if ok else np.zeros((len(Tm.loops),2),np.float32);parts=[]
    # the lands are baked one at a time, so the shade of one land's trees stops dead at the border. Fade it in over the first steps instead: the light at the meadow's edge carries on for a while.
    side=dict(wood='n',fields='s',shore='e').get(RN);near=f'{WK}/w_meadow.npz'
    if ok and side and os.path.exists(near):
        from scipy import ndimage as ndi
        W_=14.;M_=np.load(near);mg=[110-.5,224+.5,-28-.5,92+.5];h_,w_=Z['gs'].shape;v_=(np.arange(h_)+.5)/h_;u_=(np.arange(w_)+.5)/w_;zz=-(-GU[3]+v_*(GU[3]-GU[2]));xx=GU[0]+u_*(GU[1]-GU[0])
        mh,mw=M_['gs'].shape;mz=-(-mg[3]+(np.arange(mh)+.5)/mh*(mg[3]-mg[2]));mx=mg[0]+(np.arange(mw)+.5)/mw*(mg[1]-mg[0]);R_e=(mz>-26.5)&(mz<-22) if side=='n' else (mz>86)&(mz<90.5);C_e=(mx>218)&(mx<222.5)
        ease=lambda d:(lambda t:1-t*t*(3-2*t))(np.clip(d/W_,0,1))
        for q in('gs','g'):
            E_=M_[q][R_e].mean(0) if side!='e' else M_[q][:,C_e].mean(1);E_=ndi.gaussian_filter1d(E_,10,axis=0)
            if side!='e':
                o_=np.argsort(mx);e_=np.stack([np.interp(xx,mx[o_],E_.reshape(len(mx),-1)[o_,c]) for c in range(E_.reshape(len(mx),-1).shape[1])],-1).reshape(w_,*E_.shape[1:]);k_=ease(-28-zz if side=='n' else zz-92)[:,None];e_=e_[None]
            else:
                o_=np.argsort(mz);e_=np.stack([np.interp(zz,mz[o_],E_.reshape(len(mz),-1)[o_,c]) for c in range(E_.reshape(len(mz),-1).shape[1])],-1).reshape(h_,*E_.shape[1:]);k_=ease(xx-224)[None,:];e_=e_[:,None]
            k_=k_*(1. if q=='gs' else .6);k_=k_[...,None] if q=='g' else k_;Z[q]=(Z[q]*(1-k_)+e_*k_).astype(np.float32)
        nx,ny,nz=Z['dim'];g_=np.linspace(0,1,nz if side!='e' else nx);d_=(-28-(r.b[2]+g_*(r.b[3]-r.b[2]))) if side=='n' else (r.b[2]+g_*(r.b[3]-r.b[2])-92) if side=='s' else r.b[0]+g_*(r.b[1]-r.b[0])-224;k_=ease(d_);k_=k_[None,:,None] if side!='e' else k_[None,None,:]
        vs=Z['vis'].reshape(ny,nz,nx);lit=float(np.clip(E_.mean() if E_.ndim==1 else .8,.6,1));Z['vis']=(vs*(1-k_)+np.maximum(vs,lit)*k_).reshape(-1);print('border light joined',side)
    shade=(lambda c:np.sqrt(np.asarray(c)**2+(np.array((.27,.275,.29))**2))) if RN=='wood' else lambda c:c   # under the firs the deepest shade is lifted a little, so a fight there can be read
    a,nv,nt=extract(Gm,ground_uv(Gm));parts.append(('ground',a,{'lm':'g'}));print('ground',nv,nt);a,nv,nt=extract(Tm,uvT);parts.append(('struct',a,{'lm':'t'}));print('struct',nv,nt)
    if Em:a,nv,nt=extract(Em);parts.append(('emit',a,{}))
    by={}
    for n,M,t in r.inst:by.setdefault(n,[]).append((M,t))
    Q=np.eye(4)[[0,2,1,3]];Q[2]*=-1;Qi=np.linalg.inv(Q)
    for n,L in by.items():
        R_=np.array([(Q@M@Qi)[:3].ravel() for M,_ in L]);parts.append(('i:'+n,dict(m=('f32',R_),tint=('u8n',np.c_[np.round(np.sqrt(np.clip([t for _,t in L],0,2)/2)*255),np.full(len(L),255)])),{}))
    if ok:
        nx,ny,nz=Z['dim'];l=Z['vol'];avg=l.mean(1);lu=l@np.array([.3,.55,.15]);la=np.maximum(lu.mean(1),1e-5);d=np.stack([(lu[:,0]-lu[:,1]),(lu[:,4]-lu[:,5]),-(lu[:,2]-lu[:,3])],1)/2/la[:,None];vis=Z['vis'];sh=(ny,nz,nx);good=~Z['bad'].reshape(sh);A_=np.c_[avg,d,vis].reshape(*sh,7)
        for _ in range(24):   # spread light into the cells that sit inside walls
            if good.all():break
            g=good.astype(float);acc=np.zeros_like(A_);cn=np.zeros(sh)
            for ax in range(3):
                for s in(-1,1):
                    m=np.roll(g,s,ax);sl=[slice(None)]*3;sl[ax]=0 if s==1 else -1;m[tuple(sl)]=0;acc+=np.roll(A_*g[...,None],s,ax)*(m>0)[...,None];cn+=m
            nw=(~good)&(cn>0);A_[nw]=acc[nw]/cn[nw][:,None];good|=nw
        v=A_.reshape(-1,7);c=np.sqrt(np.clip(shade(v[:,:3])/LMAX,0,1))*255;parts.append(('vol',dict(a=('u8',np.round(np.c_[c,v[:,6]*255])),b=('u8',np.round(np.c_[np.clip(v[:,3:6]*.5+.5,0,1)*255,np.full(len(v),255)]))),{}));print('volume mean',avg.mean(0),'max',avg.max())
        for k,n in(('g','ground'),('t','struct')):
            L=Z[k];h,w_=L.shape[:2];rgb,sm=lightmap.tidy(L,Z[k+'s'],*((None,None,1.0) if k=='g' else (Tm,uvT,.8)));rgb=shade(rgb);print(k,'p50',np.percentile(rgb,50),'p99.9',np.percentile(rgb,99.9),'sun>.1',(sm>.1).mean())
            Image.fromarray(np.uint8(np.sqrt(np.clip(rgb/LMAX,0,1))[::-1]*255+.5)).save(f'{A}/w_{RN}_{k}.webp',quality=90,method=6);Image.fromarray(np.uint8(np.clip(sm,0,1)[::-1]*255+.5)).resize((w_,h)).save(f'{A}/w_{RN}_{k}s.webp',quality=82,method=6)
    head=dict(name=RN,b=r.b,lmax=LMAX,sun=r.sun,sky=r.sky,col=[[c[0],*[round(float(v),3) for v in c[1:]]] for c in r.col],marks=r.marks,hide=[[round(float(v),2) for v in h] for h in r.hide],glows=[[round(float(v),2) for v in(x,h,z)]+[round(float(v),2) for v in c]+[round(float(p),2)] for x,z,h,c,p in r.lights],vol=dict(min=[x0,Y0,z0],step=[VS[0],VS[2],VS[1]],dim=[nx,ny,nz] if not ok else [int(v) for v in Z['dim']],baked=bool(ok)),water=getattr(r,'water',None))
    if hasattr(r,'terrain'):t=r.terrain;h=t['h'];head['terrain']=dict(x0=t['x0'],z0=t['z0'],step=t['step'],nx=h.shape[1],nz=h.shape[0]);parts.append(('terrain',dict(h=('q16',h.reshape(-1,1))),{}));parts.append(('grass',dict(d=('u8',np.round(r.grass[0]*255).reshape(-1,1)),t=('u8',np.round(r.grass[1]*255).reshape(-1,1)),**({'f':('u8',np.round(r.flowers*255).reshape(-1,1))} if hasattr(r,'flowers') else {})),{}))
    pack(f'{A}/w_{RN}.txt',parts,head)
