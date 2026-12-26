// The rooms beyond the workshop. Big surfaces carry baked lightmaps, props read a small 3D grid of baked light, bears read the same grid on the CPU.
import * as THREE from 'three';
import { clamp, parseBin, rand } from './util.js';
import { furShared } from './fur.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), LM = 6;
import { uDoor } from './world.js';
import { furnish } from './level.js';
export const shared = { uDoor, uShM: { value: new THREE.Matrix4() }, tSh: { value: null }, uShK: { value: 0 }, uTime: furShared.uTime, tWd: { value: null }, tWn: { value: null }, tPl: { value: null }, tPn: { value: null }, tTi: { value: null }, tTn: { value: null }, tSo: { value: null }, tSn: { value: null }, uNoise: furShared.uNoise, uSee: { value: new THREE.Vector4(0, -99, 0, 0) }, uLp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uLc: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) } };
/** Where each place gets its colour, haze and moonlight from. */
export const PLACE = {
  shop: { fog: [.20, .105, .10], fd: .013, tint: [1.06, .99, .93], key: [.80, .70, .66], amp: 1.5, env: .62, fs: .8, rim: [1.0, .62, .42] },
  laundry: { fog: [.045, .13, .145], fd: .022, tint: [.95, 1.02, 1.03], key: [.58, .74, .78], amp: 1.6, env: .55, fs: .32, rim: [.45, .85, 1.0] },
  garden: { fog: [.050, .085, .155], fd: .014, tint: [.96, 1.0, 1.06], key: [.50, .60, .78], amp: 1.7, env: .5, fs: .42, ps: .29, rim: [.62, .85, 1.25] },
  fort: { fog: [.15, .055, .075], fd: .014, tint: [1.05, .97, .97], key: [.66, .60, .68], amp: 1.6, env: .55, fs: .42, ps: .36, sk: .72, rim: [.95, .62, .72] },
  walls: { fog: [.085, .055, .045], fd: .020, tint: [1.05, .99, .92], key: [.80, .69, .60], amp: 1.9, env: .5, fs: .55, ps: .4, rim: [1.0, .70, .46] },
  kitchen: { fog: [.075, .085, .115], fd: .013, tint: [1.02, 1.0, .98], key: [.70, .70, .74], amp: 1.6, env: .55, fs: .42, rim: [.80, .80, 1.0] },
  rail: { fog: [.11, .075, .13], fd: .013, tint: [1.04, .99, .98], key: [.76, .68, .72], amp: 1.6, env: .55, fs: .5, rim: [1.0, .74, .70] },
  attic: { fog: [.055, .065, .105], fd: .016, tint: [.98, 1.0, 1.05], key: [.58, .63, .78], amp: 1.8, env: .5, fs: .4, ps: .32, rim: [.70, .85, 1.2] },
  bath: { fog: [.085, .080, .100], fd: .019, tint: [1.03, .99, 1.0], key: [.80, .73, .78], amp: 2.15, env: .6, fs: .46, rim: [1.0, .74, .72], deep: [.035, .16, .18, .62] },
  roof: { fog: [.052, .072, .135], fd: .0125, tint: [.84, .93, 1.12], key: [.50, .58, .84], amp: .92, env: .42, fs: .5, ps: .32, rim: [.75, .92, 1.35], snow: 1 }
};
/** Order in which the rooms come in. */
export const ROOMS = ['shop', 'garden', 'laundry', 'fort', 'walls', 'kitchen', 'rail', 'attic', 'bath', 'roof'];
/** Where the passage inside the walls meets the rooms: x, z, room (null is the workshop). */
export const GAPS = [[-41.1, 9.8, 'laundry'], [-9.5, 1.15, null], [50.4, -21.5, 'fort']];
/** Doorways of the outer loop: x, z, the two rooms, and how far off each can be seen through it. */
export const LINKS = [[-64.6, 6.5, 'laundry', 'kitchen', 34], [-46, -25.4, 'kitchen', 'rail', 30], [-22.4, -18, 'rail', 'walls', 24], [-7.5, -42, 'rail', 'attic', 26], [30.6, -31.4, 'attic', 'walls', 22], [-59.5, 50.6, 'laundry', 'bath', 30], [30, -63.2, 'attic', 'roof', 22]];
const S0 = { r: 0, g: 0, b: 0, s: 0 };
const COMMON = /* glsl */`
precision highp sampler3D; precision highp sampler2DShadow;
#define saturate(a) clamp(a,0.,1.)
uniform sampler3D tVa,tVb,uNoise; uniform vec3 uVmin,uVinv,uVdim; uniform sampler2DShadow tSh; uniform float uShK,uAmp,uTime,uShade; uniform vec3 uSunC,uSunD;
uniform vec4 uLp[4]; uniform vec3 uLc[4];
// a few lights that move: lanterns, embers, sparks
vec3 lamps(vec3 p, vec3 n, float w){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ vec4 l=uLp[i]; if(l.w<=0.) break; vec3 d=l.xyz-p; float r=length(d), f=max(0.,1.-r/l.w); if(f>0.) s+=uLc[i]*f*f*max(0.,(dot(n,d/max(r,.05))+w)/(1.+w))/(.35+r*r*.22); } return s; }
vec3 vuv(vec3 p, float y){ return ((vec3(p.xz,y)-uVmin.xzy)*uVinv.xzy+.5)*uVdim.xzy; }
float dyn(vec4 s){ if(uShK<.01) return 1.; vec3 q=s.xyz/s.w; if(q.x<.02||q.x>.98||q.y<.02||q.y>.98) return 1.; float t=1.35/float(textureSize(tSh,0).x); float k=0.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)*t; k+=texture(tSh,vec3(q.xy+o,q.z-.0011)); } vec2 e=abs(q.xy-.5)*2.; return mix(1.,k*.25,uShK*smoothstep(.98,.8,max(e.x,e.y))); }`;
const HT = /* glsl */`uniform sampler2D tHt; uniform vec4 uHt; float hAt(vec2 p){ return uHt.w>0. ? textureLod(tHt,((p-uHt.xy)*uHt.z+.5)/vec2(textureSize(tHt,0)),0.).r : 0.; }`;
function uber({ lm = false, inst = false } = {}) {
  return {
    vertexShader: `attribute vec4 color; ${lm ? 'attribute vec2 uv1; varying vec2 vLm;' : ''} ${inst ? 'attribute vec3 iTint;' : ''} varying vec3 vN,vP,vT; varying vec2 vU; varying float vVy; flat varying int vK; varying vec4 vS; uniform mat4 uShM; uniform float uTime; ${HT}
    void main(){ vU=uv; int k=int(color.a*255.+.5); vT=color.rgb*color.rgb; vec3 p=position,n=normal; ${lm ? 'vLm=uv1;' : ''}
      ${inst ? 'vec4 w=instanceMatrix*vec4(p,1.); n=normalize(mat3(instanceMatrix)*n); vec3 org=instanceMatrix[3].xyz; if(k>=32) vT*=iTint*iTint*2.;' : 'vec4 w=vec4(p,1.); vec3 org=p;'}
      k=k%32; if(k==6){ float h=max(0.,w.y-org.y); float t=uTime*1.1+org.x*.35+org.z*.27; w.xz+=(vec2(sin(t)+.5*sin(t*2.3+1.),cos(t*.83)*.6)*.030*h + vec2(sin(uTime*2.7+p.x*5.+p.z*4.),cos(uTime*3.1+p.y*5.))*.010*min(1.,h)); }
      vK=k; vN=n; vP=w.xyz; vVy=w.y-(uHt.w>0.?hAt(${inst ? 'org.xz' : 'w.xz'}):0.); vS=uShM*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${COMMON} varying vec3 vN,vP,vT; varying vec2 vU; varying float vVy; flat varying int vK; varying vec4 vS; ${lm ? 'varying vec2 vLm; uniform sampler2D tLm,tLs;' : ''}
    uniform sampler2D tWd,tWn,tPl,tPn,tTi,tTn,tSo,tSn; uniform float uWet,uSnow; uniform vec4 uSee,uDeep;
    void main(){ ${inst ? 'if(vK==6&&uSee.w>0.){ vec3 a=uSee.xyz-cameraPosition, b=vP-cameraPosition; float L=length(a); a/=L; float t=dot(b,a), e=length(b-a*t); float f=max(smoothstep(1.3,.5,length(b)),smoothstep(L*.92,L*.75,t)*step(0.,t)*smoothstep(.85,.35,e))*uSee.w; if(f>0.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<f*.92) discard; }' : ''}
      vec3 N=normalize(vN), V=normalize(cameraPosition-vP); if(vK==6&&dot(N,V)<0.) N=-N; vec3 Ng=N; vec2 dx=dFdx(vU),dy=dFdy(vU); vec3 a=vT, nm=vec3(0.,0.,1.); float rough=.85,spec=.04,sheen=0.,ns=.8;
      if(vK==0){ a*=textureGrad(tWd,vU,dx,dy).rgb; nm=textureGrad(tWn,vU,dx,dy).xyz*2.-1.; rough=.62; spec=.05; }
      else if(vK==1){ a*=textureGrad(tPl,vU,dx,dy).rgb; nm=textureGrad(tPn,vU,dx,dy).xyz*2.-1.; rough=.9; spec=.02; }
      else if(vK==7){ a*=textureGrad(tTi,vU,dx,dy).rgb; nm=textureGrad(tTn,vU,dx,dy).xyz*2.-1.; rough=.22; spec=.07; ns=.6; }
      else if(vK==8){ a*=textureGrad(tSo,vU,dx,dy).rgb; nm=textureGrad(tSn,vU,dx,dy).xyz*2.-1.; rough=.95; spec=.015; ns=1.3; }
      else if(vK==2){ sheen=.55; spec=0.; vec3 g=texture(uNoise,vP*2.6).rgb; a*=.82+.32*g.b+.10*g.g; }
      else if(vK==3){ rough=.26; spec=.055; } else if(vK==4){ rough=.32; spec=.6; } else if(vK==6){ sheen=.25; spec=.03; rough=.55; } else if(vK==9){ rough=.06; spec=.10; }
      if(vK==5){ gl_FragColor=vec4(vT*8.,1.); return; }
      if(vK==0||vK==1||vK>=7&&vK<9){ vec3 q0=dFdx(vP),q1=dFdy(vP); vec3 r1=cross(q1,N),r2=cross(N,q0); float det=dot(q0,r1); vec3 T=(r1*dx.x+r2*dy.x)*sign(det), B=(r1*dx.y+r2*dy.y)*sign(det); float m=max(dot(T,T),dot(B,B)); if(m>0.){ float iv=inversesqrt(m); N=normalize(N+(T*iv*nm.x+B*iv*nm.y)*ns); } }
      float sn=0.; if(uSnow>0.||vK==10){ vec3 q=texture(uNoise,vP*vec3(.17,.17,.17)).rgb; sn=vK==10?1.:vK==6?0.:smoothstep(.50,.72,Ng.y+(q.b-.5)*.7)*uSnow; if(sn>0.){ a=mix(a,vec3(.76,.83,.95)*(.90+.16*q.g),sn); rough=mix(rough,.92,sn); spec=mix(spec,.02,sn); sheen=mix(sheen,.35,sn); float e=.012; vec3 k=vP*.42; float m0=texture(uNoise,k).b; vec3 g=vec3(texture(uNoise,k+vec3(e,0.,0.)).b-m0,0.,texture(uNoise,k+vec3(0.,0.,e)).b-m0); N=normalize(mix(N,normalize(Ng-g*3.2),sn)); } }
      vec3 uvw=vuv(vP+Ng*.35,vVy+Ng.y*.35); vec4 A=texture(tVa,uvw); vec3 D=texture(tVb,uvw).xyz*2.-1.; float sh=dyn(vS); vec3 E; float sv;
      ${lm ? `vec3 L=texture2D(tLm,vLm).rgb; E=L*L*${LM.toFixed(1)}; float ms=texture2D(tLs,vLm).r; float nl=max(.05,dot(Ng,-uSunD)); sv=ms*sh; E*=clamp(1.+dot(N-Ng,D*1.4+vec3(0.,.35,0.)),.35,1.8); E+=uSunC*sv*clamp(dot(N,-uSunD)/nl,.0,1.8);`
        : `E=A.rgb*A.rgb*${LM.toFixed(1)}; E*=max(.22,1.+dot(D,N)*1.15); sv=A.a*sh; float nl=dot(N,-uSunD); E+=uSunC*sv*(vK==6?max(0.,nl)*.65+max(0.,-nl)*.45+.12:max(0.,nl)); sv*=step(0.,nl); E*=.72+.28*smoothstep(-.3,.5,N.y); if(uHasH>.5) E*=mix(.55,1.,smoothstep(-.05,.45,vVy));`}
      E*=uAmp; E+=lamps(vP,N,.25); vec3 col=a*E*.3183; float nv=saturate(dot(N,V)); vec3 R=reflect(-V,N);
      if(spec>0.){ float F=spec+(1.-spec)*pow(1.-nv,5.)*(1.-rough*.85); vec3 ru=vuv(vP+R*2.6,max(.1,vVy+R.y*2.6)); vec4 Ar=texture(tVa,ru); vec3 env=Ar.rgb*Ar.rgb*${LM.toFixed(1)}*uAmp; vec3 Dr=texture(tVb,ru).xyz*2.-1.; float dl=length(Dr)+1e-4; float pw=mix(90.,6.,rough); float hi=pow(max(0.,dot(R,Dr/dl)),pw)*dl; vec3 sc=vK==4?a*1.3:vec3(1.); vec3 s=env*(.55+hi*mix(9.,1.5,rough))*(1.-rough*.55); s+=uSunC*uAmp*sv*pow(max(0.,dot(R,-uSunD)),pw*1.6)*mix(5.,.5,rough); if(vK==4) col*=.35; col+=s*sc*F*.55; }
      col+=a*sheen*E*pow(1.-nv,2.4)*.32;
      if(sn>.2){ float ds=length(cameraPosition-vP); if(ds<16.){ vec3 g=floor(vP*42.); float h=fract(sin(dot(g,vec3(12.9898,78.233,37.719)))*43758.5453); float w=fract(h*13.+dot(V,vec3(2.1,3.3,1.7))*1.7); col+=E*smoothstep(.985,1.,h)*smoothstep(.72,.95,w)*sn*2.2*smoothstep(16.,5.,ds); } }
      if(uWet>-90.){ float w=smoothstep(uWet+.02,uWet-.05,vP.y); if(w>0.){ vec2 c=vP.xz*.9; float t=uTime*.45; float k=texture(uNoise,vec3(c*.30+t*.03,t*.05)).b+texture(uNoise,vec3(c.yx*.33-t*.02,t*.04+.5)).b; float cs=pow(1.-abs(k-1.),9.); col*=mix(vec3(1.),vec3(.50,.80,.82),w); col+=a*E*cs*w*.35; if(uDeep.w>0.){ float d=uWet-vP.y; col=mix(uDeep.rgb*(E*.5+.06),col,exp(-d*uDeep.w)); } } }
      gl_FragColor=vec4(col*uShade,1.); }`.replace('void main(){', 'uniform float uHasH; void main(){')
  };
}
const WATER = {
  vertexShader: 'varying vec3 vP; varying float vVy; void main(){ vP=position; vVy=.3; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
  fragmentShader: `${COMMON} varying vec3 vP; varying float vVy; uniform vec3 uCol; uniform sampler2D tRf,tHt; uniform mat4 uRM; uniform float uRk,uPond; uniform vec4 uHt; uniform vec4 uRip[8];
  float N1(vec3 p){ return texture(uNoise,p).b; }
  void main(){ float t=uTime; vec2 q=vP.xz; vec2 g=vec2(0.); for(int i=0;i<2;i++){ float f=i==0?.12:.31; float e=.02; vec3 p=vec3(q*f+(i==0?vec2(t*.010,-t*.013):vec2(-t*.02,t*.017)),t*.05+float(i)*.4); float a=N1(p); g+=vec2(N1(p+vec3(e,0.,0.))-a,N1(p+vec3(0.,e,0.))-a)*(i==0?1.6:.9); }
    for(int i=0;i<8;i++){ vec4 r=uRip[i]; float age=t-r.z; if(age<0.||age>1.6||r.w<=0.) continue; vec2 d=q-r.xy; float L=length(d)+1e-3; float x=L-age*1.5; g+=d/L*sin(x*18.)*exp(-x*x*26.)*(1.-age/1.6)*r.w*.55; }
    float depth=.4, dk=1.; if(uPond>.5){ depth=vP.y-textureLod(tHt,((q-uHt.xy)*uHt.z+.5)/vec2(textureSize(tHt,0)),0.).r; if(depth<-.02) discard; dk=smoothstep(0.,.22,depth); }
    vec3 N=normalize(vec3(-g.x*1.5,1.,-g.y*1.5)), V=normalize(cameraPosition-vP); float nv=max(0.,dot(N,V)); float F=.03+.80*pow(1.-nv,4.2); vec3 R=reflect(-V,N);
    vec3 uvw=vuv(vP,vVy); vec4 A=texture(tVa,uvw); vec3 E=A.rgb*A.rgb*6.*uAmp; vec3 rf; vec3 ru=vuv(vP+R*4.,max(.3,R.y*4.)); vec4 Ar=texture(tVa,ru); rf=Ar.rgb*Ar.rgb*6.*uAmp*.35; if(uPond>.5) rf+=vec3(.05,.08,.16)*(.4+R.y);
    if(uRk>.5){ vec4 rp=uRM*vec4(vP,1.); vec2 u=rp.xy/rp.w+N.xz*.055; rf=min(textureLod(tRf,u,1.).rgb,vec3(9.)); }
    vec3 Dv=texture(tVb,uvw).xyz*2.-1.; float hi=pow(max(0.,dot(R,normalize(Dv+vec3(0.,.01,0.)))),160.)*length(Dv); vec3 body=uCol*(E*.30+.02); float al=mix(uPond>.5?smoothstep(0.,1.1,depth)*.85+.10:.42,1.,F); vec3 c=mix(body,rf,F)+E*hi*(uPond>.5?4.*dk:1.1); float sh=dyn(uShMx*vec4(vP,1.)); c+=uSunC*uAmp*A.a*sh*pow(max(0.,dot(R,-uSunD)),220.)*7.*dk; c=min(c,vec3(uPond>.5?2.4:1.5));
    float foam=uPond>.5?smoothstep(.10,.0,depth)*N1(vec3(q*.5,t*.1)):0.; c+=E*foam*.12; gl_FragColor=vec4(c*uShade,min(1.,al)); }`.replace('void main(){ float t', 'uniform mat4 uShMx; void main(){ float t')
};
const GRASS = {
  vertexShader: `attribute vec4 aO; attribute vec4 aR; varying vec3 vC,vN,vP; varying vec2 vLm; varying float vH,vW; varying vec4 vS; uniform mat4 uShM; uniform float uTime,uGrow; uniform vec4 uLu; uniform vec4 uBend[10]; uniform float uFar;
  void main(){ float s=aR.x*uGrow, tall=aR.z; float c=cos(aO.w),n=sin(aO.w); vec3 p=position; float d=distance(cameraPosition.xz,aO.xz); float fade=smoothstep(uFar,uFar*.72,d+aR.w*uFar*.12); s*=fade*mix(1.,mix(.30,1.,smoothstep(.9,2.5,d)),tall); p*=vec3(s*mix(1.,.62,tall),s,s*mix(1.,.62,tall)); vec3 q=vec3(p.x*c+p.z*n,p.y,-p.x*n+p.z*c); vec3 w=q+aO.xyz; float h=q.y;
    float g=sin(uTime*1.3+aO.x*.42+aO.z*.31)*.5+sin(uTime*2.1+aO.x*.9-aO.z*.7)*.25+.35; w.x+=g*h*h*.22; w.z+=g*h*h*.13; w.xz+=vec2(sin(uTime*5.+aR.w*40.),cos(uTime*4.3+aR.w*70.))*.018*h;
    for(int i=0;i<10;i++){ vec4 b=uBend[i]; if(b.w<=0.) continue; vec2 e=w.xz-b.xz; float L=length(e)+1e-3; float k=smoothstep(b.w,b.w*.15,L)*step(abs(aO.y-b.y),1.2); w.xz+=e/L*k*h*.75; w.y-=k*h*.50; }
    vH=clamp(position.y,0.,1.); vW=tall; vN=normalize(vec3(normal.x*c+normal.z*n,normal.y+.5,-normal.x*n+normal.z*c)); vP=w; vLm=(aO.xz-uLu.xy)*uLu.zw; vC=mix(vec3(.060,.125,.045),vec3(.115,.175,.065),aR.y)*mix(vec3(1.),vec3(1.10,1.02,.72),tall); vS=uShM*vec4(w,1.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  fragmentShader: `precision highp sampler2DShadow; varying vec3 vC,vN,vP; varying vec2 vLm; varying float vH,vW; varying vec4 vS; uniform sampler2D tLm,tLs; uniform sampler2DShadow tSh; uniform float uShK,uAmp,uShade,uTime; uniform vec3 uSunC,uSunD;
  void main(){ vec3 L=texture2D(tLm,vLm).rgb; vec3 E=L*L*6.; float ms=texture2D(tLs,vLm).r; float sh=1.; vec3 q=vS.xyz/vS.w; if(uShK>.01&&q.x>.02&&q.x<.98&&q.y>.02&&q.y<.98) sh=mix(1.,texture(tSh,vec3(q.xy,q.z-.001)),uShK); vec3 V=normalize(cameraPosition-vP); float back=pow(max(0.,dot(-V,-uSunD)),3.); E+=uSunC*ms*sh*(.75+.35*vH+back*1.4*vH);
    float ao=mix(.30,1.15,pow(vH,.8)); vec3 c=vC*mix(vec3(.75,.85,.7),vec3(1.25,1.2,.95),vH)*E*uAmp*.3183*ao*1.25; gl_FragColor=vec4(c*uShade,1.); }`
};
const FIRE = (() => { const P = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) * .52, s = Math.sin(a) * .52, o = P.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(c * x, y * 1.25 - .10, s * x); U.push(x, y + k * 3); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; })();
const FLAME = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uNoise: shared.uNoise },
  vertexShader: 'attribute vec4 aF; varying vec2 vU; varying float vK,vS; void main(){ vK=floor(uv.y/3.+.01); vU=vec2(uv.x,uv.y-vK*3.); vS=aF.x*1.7+aF.z*2.3; vec3 w=aF.xyz+position*aF.w; vec3 n=normalize(vec3(-position.z,0.,position.x)*sign(uv.x)); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
  fragmentShader: `precision highp sampler3D; uniform sampler3D uNoise; uniform float uTime; varying vec2 vU; varying float vK,vS;
  void main(){ float t=uTime, y=clamp(vU.y,0.,1.); float s=vS+vK*3.7; float n=texture(uNoise,vec3(vU.x*.22+s,y*.30-t*.55,s*.31)).b, m=texture(uNoise,vec3(vU.x*.55+s*2.,y*.62-t*.95,s*.7+.3)).b; float x=vU.x+(n-.5)*1.25*y+sin(t*3.1+s)*.10*y;
    float w=.74*pow(1.-y,.62)*smoothstep(-.12,.16,y)*(.72+.55*m); float d=1.-abs(x)/max(.02,w); float a=smoothstep(0.,.42,d)*smoothstep(1.,.60,y+(.5-m)*.5); float h=clamp(d*1.15-y*.62+.12,0.,1.);
    vec3 c=mix(vec3(1.05,.16,.03),mix(vec3(1.9,.70,.13),vec3(2.5,1.75,.75),smoothstep(.55,1.,h)),smoothstep(.08,.6,h)); gl_FragColor=vec4(c*a*.62,1.); }` });
const rgbTex = async (f, srgb) => { const im = new Image(); im.src = f; await im.decode(); const t = new THREE.Texture(im); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
/** Tuft of blades: five curved strips sharing one small mesh. */
function tuft(n = 6) { const P = [], N = [], I = []; for (let b = 0; b < n; b++) { const a = b * 2.4, r = .05 + .14 * (b / n), c = Math.cos(a), s = Math.sin(a), h = .72 + .28 * ((b * 7) % 5) / 4, w = .040, x0 = c * r, z0 = s * r, o = P.length / 3, ln = .16 + .2 * ((b * 3) % 4) / 3; for (let i = 0; i < 3; i++) { const t = i / 2, y = h * t, u = ln * t * t, W = w * (1 - t * .92); const x = x0 + c * u, z = z0 + s * u; if (i < 2) { P.push(x - s * W, y, z + c * W, x + s * W, y, z - c * W); N.push(c * .6 - s * .5, .5, s * .6 + c * .5, c * .6 + s * .5, .5, s * .6 - c * .5); } else { P.push(x, y, z); N.push(c * .6, .7, s * .6); } } I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g; }
const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sp = new THREE.Sphere(), m4 = new THREE.Matrix4();
export class Region {
  constructor(open, bin, lm) {
    const { head, geo } = this.bin = bin; this.o = open; this.name = head.name; this.head = head; this.group = new THREE.Group(); this.group.visible = false; const S = head.sun, P = this.place = PLACE[this.name], v = head.vol; this.sunD = V3(...S.dir).normalize(); this.sunC = new THREE.Color(...S.col).multiplyScalar(S.e * (P.sk || 1));
    const tx = (a, f = THREE.RGBAFormat) => { const t = new THREE.Data3DTexture(new Uint8Array(a), v.dim[0], v.dim[2], v.dim[1]); t.format = f; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, n = v.dim[0] * v.dim[1] * v.dim[2]; this.va = geo.vol ? geo.vol.attributes.a.array : new Uint8Array(n * 4).fill(110); this.vb = geo.vol ? geo.vol.attributes.b.array : new Uint8Array(n * 4).fill(128);
    let ht = null, hu = new THREE.Vector4(0, 0, 0, 0); if (head.terrain) { const t = head.terrain, h = geo.terrain.attributes.h.array, d = new Uint16Array(h.length); for (let i = 0; i < d.length; i++) d[i] = THREE.DataUtils.toHalfFloat(h[i]); ht = new THREE.DataTexture(d, t.nx, t.nz, THREE.RedFormat, THREE.HalfFloatType); ht.minFilter = ht.magFilter = THREE.LinearFilter; ht.needsUpdate = true; hu.set(t.x0, t.z0, 1 / t.step, 1); this.hill = { ...t, h }; }
    const D = v.dim, U = this.u = { ...shared, tVa: { value: tx(this.va) }, tVb: { value: tx(this.vb) }, uVmin: { value: V3(...v.min) }, uVinv: { value: V3(1 / v.step[0], 1 / v.step[1], 1 / v.step[2]) }, uVdim: { value: V3(1 / D[0], 1 / D[1], 1 / D[2]) }, uAmp: { value: P.amp }, uSunC: { value: this.sunC }, uSunD: { value: this.sunD }, uShade: { value: 1 }, tHt: { value: ht }, uHt: { value: hu }, uHasH: { value: ht ? 1 : 0 }, uWet: { value: head.water ? head.water.y : -99 }, uDeep: { value: new THREE.Vector4(...(P.deep || [0, 0, 0, 0])) }, uSnow: { value: P.snow || 0 } };
    const mk = (g, o, x) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...uber(o), uniforms: { ...U, ...x } })); m.matrixAutoUpdate = false; this.group.add(m); return m; };
    const gl = { tLm: { value: lm.g }, tLs: { value: lm.gs } }, tl = { tLm: { value: lm.t }, tLs: { value: lm.ts } }; this.ground = mk(geo.ground, { lm: true }, gl); this.struct = mk(geo.struct, { lm: true }, tl); if (geo.emit) mk(geo.emit, {}, {}).material.side = THREE.DoubleSide;
    const im = new THREE.ShaderMaterial({ ...uber({ inst: true }), uniforms: U, side: THREE.FrontSide }); this.kit = [];
    for (const k in geo) if (k.startsWith('i:')) {
      const base = open.kit.geo[k.slice(2)]; if (!base) continue; if (k === 'i:brazier' && !base.coals) { base.coals = 1; const p = base.attributes.position, c = base.attributes.color; for (let i = 0; i < p.count; i++) if (Math.round(c.getW(i) * 255) % 32 === 5) p.setY(i, 1.74 + (p.getY(i) - 1.86) * .22); } base.boundingSphere || base.computeBoundingSphere(); const M = geo[k].attributes.m.array, T = geo[k].attributes.tint.array, N = M.length / 12, g = new THREE.BufferGeometry(); g.index = base.index; for (const a in base.attributes) g.setAttribute(a, base.attributes[a]); const it = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); it.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iTint', it);
      const o = new THREE.InstancedMesh(g, im, N); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; this.group.add(o); const L = []; for (let i = 0; i < N; i++) { const q = M.subarray(i * 12, i * 12 + 12), m = new THREE.Matrix4().set(...q, 0, 0, 0, 1), s = base.boundingSphere.clone().applyMatrix4(m); L.push({ m, s, t: [T[i * 4] / 255, T[i * 4 + 1] / 255, T[i * 4 + 2] / 255] }); } this.kit.push({ name: k.slice(2), o, L, it });
    }
    this.flames(); if (head.water) this.pool(head.water, U); if (geo.grass) this.lawn(geo, gl); open.scene.add(this.group); this.group.traverse(o => { o.matrixAutoUpdate = false; });
  }
  /** Fire in every brazier: three crossed sheets of licking flame over a bed of coals. */
  flames() {
    const k = this.kit.find(k => k.name === 'brazier'); if (!k) return; const B = FIRE, g = new THREE.InstancedBufferGeometry(); g.index = B.index; g.setAttribute('position', B.attributes.position); g.setAttribute('uv', B.attributes.uv); const A = new Float32Array(k.L.length * 4); this.fires = k.L.map((e, i) => { const p = V3(0, 1.74, 0).applyMatrix4(e.m), s = V3().setFromMatrixColumn(e.m, 1).length(); A.set([p.x, p.y, p.z, s], i * 4); return p; });
    g.setAttribute('aF', new THREE.InstancedBufferAttribute(A, 4)); const m = new THREE.Mesh(g, FLAME); m.frustumCulled = false; m.renderOrder = 3; this.group.add(m); this.o.world.hide.push(m);
  }
  pool(w, U) { const nx = 1, g = new THREE.PlaneGeometry(w.x1 - w.x0, w.z1 - w.z0, nx, nx).rotateX(-Math.PI / 2).translate((w.x0 + w.x1) / 2, w.y, (w.z0 + w.z1) / 2); this.wu = { ...U, uCol: { value: new THREE.Color(...w.col) }, uPond: { value: w.kind === 'pond' ? 1 : 0 }, uRk: { value: 0 }, tRf: { value: null }, uRM: { value: this.o.world.mirror.M }, uShMx: shared.uShM, uRip: this.o.rip }; this.water = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...WATER, uniforms: this.wu, transparent: true, depthWrite: true })); this.water.renderOrder = 2; this.group.add(this.water); this.o.world.hide.push(this.water); }
  lawn(geo, gl) {
    const t = this.head.terrain, d = geo.grass.attributes.d.array, L = geo.grass.attributes.t.array, C = 9, base = tuft(), b = this.head.b, lu = new THREE.Vector4(b[0] - .5, 0, 1 / (b[1] - b[0] + 1), 0); lu.y = b[3] + .5; lu.w = -1 / (b[3] - b[2] + 1); this.tall = { d, t: L }; this.gu = { ...this.u, ...gl, uLu: { value: lu }, uBend: this.o.bend, uFar: { value: 40 }, uGrow: { value: 1 } }; this.gmat = new THREE.ShaderMaterial({ ...GRASS, uniforms: this.gu, side: THREE.DoubleSide }); this.lawnC = []; let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let cx = b[0]; cx < b[1]; cx += C) for (let cz = b[2]; cz < b[3]; cz += C) {
      const O = [], Q = []; const N = C * C * 13; for (let i = 0; i < N; i++) { const x = cx + R() * C, z = cz + R() * C, r = R(), a = Math.round((x - t.x0) / t.step), c = Math.round((z - t.z0) / t.step); if (a < 0 || c < 0 || a >= t.nx || c >= t.nz) continue; const k = c * t.nx + a, den = d[k] / 255, tl = L[k] / 255; if (r > den * (tl > .4 ? 1 : .62)) continue; const y = this.o.field.hill(x, z); O.push(x, y - .02, z, R() * 6.28); Q.push(tl > .4 ? 1.05 + R() * .55 : .22 + R() * .26, R(), tl > .4 ? 1 : 0, R()); }
      const n = O.length / 4; if (!n) continue; const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.setAttribute('aO', new THREE.InstancedBufferAttribute(new Float32Array(O), 4)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(Q), 4)); g.instanceCount = n; const y = this.o.field.hill(cx + C / 2, cz + C / 2); const o = new THREE.Mesh(g, this.gmat); o.frustumCulled = false; this.group.add(o); this.lawnC.push({ o, n, s: new THREE.Sphere(V3(cx + C / 2, (y === -Infinity ? 0 : y) + .7, cz + C / 2), C * .78) });
    }
  }
  /** Draw only what the camera can see and what is big enough to matter. */
  cull(cam, q) {
    const cp = cam.position; for (const { o, L, it } of this.kit) { let n = 0; for (const e of L) { const d = cp.distanceTo(e.s.center); if (e.s.radius / d < .010 / q || !fr.intersectsSphere(e.s)) continue; e.m.toArray(o.instanceMatrix.array, n * 16); it.array.set(e.t, n * 3); n++; } o.count = n; o.visible = n > 0; if (n) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, n * 16); o.instanceMatrix.needsUpdate = true; it.clearUpdateRanges(); it.addUpdateRange(0, n * 3); it.needsUpdate = true; } }
    if (this.lawnC) { const far = this.gu.uFar.value = 22 + 26 * q; for (const c of this.lawnC) { const d = Math.max(0, cp.distanceTo(c.s.center) - 5); c.o.visible = d < far && fr.intersectsSphere(c.s); c.o.geometry.instanceCount = Math.max(1, c.n * Math.min(1, q) * clamp(1.35 - d / far * 1.1, .18, 1) | 0); } this.gu.uGrow.value = 1; }
  }
  inside(x, z, m = 0) { const b = this.head.b; return x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m; }
  /** Baked light around a point: colour, how much direct sun or moon reaches it, and which way it comes from. */
  sample(x, y, z, out) {
    const v = this.head.vol, D = v.dim, h = this.hill ? this.o.field.hill(x, z) : 0, f = clamp((x - v.min[0]) / v.step[0], 0, D[0] - 1.001), g = clamp((z - v.min[2]) / v.step[2], 0, D[2] - 1.001), e = clamp((y - (h === -Infinity ? 0 : h) - v.min[1]) / v.step[1], 0, D[1] - 1.001), i = f | 0, j = g | 0, k = e | 0, a = f - i, b = g - j, c = e - k; let r = 0, q = 0, w = 0, s = 0;
    for (let n = 0; n < 8; n++) { const W = (n & 1 ? a : 1 - a) * (n & 2 ? b : 1 - b) * (n & 4 ? c : 1 - c), o = (((k + (n >> 2)) * D[2] + j + ((n >> 1) & 1)) * D[0] + i + (n & 1)) * 4, A = this.va; r += W * (A[o] / 255) ** 2; q += W * (A[o + 1] / 255) ** 2; w += W * (A[o + 2] / 255) ** 2; s += W * A[o + 3] / 255; } const K = LM * this.place.amp; out.r = r * K; out.g = q * K; out.b = w * K; out.s = s; return out;
  }
}
/** The garden's night. */
function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: shared.uTime, uNoise: shared.uNoise, uM: { value: V3(.46, .70, .54).normalize() } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; gl_Position.z*=.99999; }', fragmentShader: `precision highp sampler3D; varying vec3 d; uniform sampler3D uNoise; uniform float uTime; uniform vec3 uM; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
    void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(vec3(.060,.085,.17),vec3(.012,.018,.055),smoothstep(-.05,.65,y)); c+=vec3(.20,.10,.10)*exp(-max(0.,y)*9.)*.5; float m=dot(v,uM); c+=vec3(.55,.68,1.)*(pow(max(0.,m),60.)*.10+pow(max(0.,m),900.)*.35); float mr=acos(clamp(m,-1.,1.)); if(mr<.055){ vec3 q=v*9.; float s=texture(uNoise,q*.6).b*.35+texture(uNoise,q*2.).b*.2; c=mix(vec3(2.4,2.5,2.6)*(1.05-s),c,smoothstep(.050,.055,mr)); }
      vec3 g=v*70.; vec3 id=floor(g); float r=h(id); if(r>.985&&y>.02){ vec3 f=fract(g)-.5; float s=exp(-dot(f,f)*(40.+80.*h(id+3.))); c+=mix(vec3(.8,.9,1.2),vec3(1.2,1.,.75),h(id+7.))*s*(.6+.4*sin(uTime*(1.+3.*h(id+1.))+r*900.))*1.3*smoothstep(.02,.25,y); }
      vec2 u=v.xz/(abs(y)+.22); float k=texture(uNoise,vec3(u*.10+uTime*.0012,.3)).b*.6+texture(uNoise,vec3(u*.23+uTime*.002,.7)).b*.3+texture(uNoise,vec3(u*.5,.1)).b*.15; k=smoothstep(.50,.78,k)*smoothstep(0.,.25,y); c=mix(c,vec3(.10,.13,.21)*(1.+3.*pow(max(0.,m),6.)),k*.75);
      float a=atan(v.z,v.x); float t=.03+.05*texture(uNoise,vec3(a*.7,.2,.1)).b; for(int i=0;i<3;i++){ float f=i==0?7.:i==1?13.:29.; float c0=floor(a*f+float(i)*.37),x0=fract(a*f+float(i)*.37)-.5; float q=h(vec3(c0,float(i),4.)); t=max(t,.045+(.10-.028*float(i))*(.45+.55*q)*sqrt(max(0.,1.-x0*x0*3.6))+.010*texture(uNoise,vec3(a*24.,y*18.,.1)).b); } c=mix(c,vec3(.010,.016,.026),smoothstep(t+.004,t-.004,y)); gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); o.frustumCulled = false; o.renderOrder = -5; return o;
}
/** Everything outside the workshop, streamed in behind the first screen. */
export class Open {
  constructor(scene, world, field, tex) {
    Object.assign(this, { scene, world, field, tex }); this.r = {}; this.zone = null; this.sunS = 0; this.k = 1; this.bend = { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }; this.rip = { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -9, 0)) }; this.ri = 0; this.q = 1; this.sm = { r: 0, g: 0, b: 0, s: 0 }; this.sky = skyDome(); this.sky.visible = false; scene.add(this.sky); this.room = []; this.wide = [false, false, false];
  }
  async load(onStep) {
    const { fromBase64 } = await import('./util.js'), get = async f => { const r = await fetch('assets/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); return fromBase64([new Uint8Array(await r.arrayBuffer())]); }, tl = async (f, c) => { const t = await rgbTex('assets/' + f); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (c) t.colorSpace = THREE.SRGBColorSpace; return t; };
    const again = async f => { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i > 3) throw e; await new Promise(q => setTimeout(q, 700 * 2 ** i)); } };
    if (!this.kit) { const [k, ti, tn, so, sn] = await again(() => Promise.all([get('w_kit.txt'), tl('tile.jpg', 1), tl('tile_n.jpg'), tl('soil.jpg', 1), tl('soil_n.jpg')])); this.kit = parseBin(k); shared.tWd.value = this.tex.wood; shared.tWn.value = this.tex.wood_n; shared.tPl.value = this.tex.plaster; shared.tPn.value = this.tex.plaster_n; shared.tTi.value = ti; shared.tTn.value = tn; shared.tSo.value = so; shared.tSn.value = sn; }
    const one = async n => { const [b, g, gs, t, ts] = await Promise.all([get(`w_${n}.txt`), ...['g', 'gs', 't', 'ts'].map(s => rgbTex(`assets/w_${n}_${s}.webp`))]); return [n, parseBin(b), { g, gs, t, ts }]; }, add = ([n, b, l]) => { if (b.head.terrain) this.field.hills.push({ ...b.head.terrain, h: b.geo.terrain.attributes.h.array }); this.field.load(b.head.col); furnish(b, this.field); if (b.head.water) this.field.water.push(b.head.water); this.r[n] = new Region(this, b, l); onStep?.(n); };
    for (const n of ROOMS) { if (!this.r[n]) add(await again(() => one(n))); this.ready = true; } this.all = true;
  }
  /** Name of the place a point is in. Null is the workshop. */
  where(x, z) { if (z > 50.6 && x < -33) return 'bath'; if (z < -63.2 && x > -9 && x < 50) return 'roof'; if (z < 9.7 && x < -46) return 'kitchen'; if (z < -18 && x < -7.5) return 'rail'; if (z < -31.4 && x >= -7.5 && x < 47.5) return 'attic'; if (z < 9.7 && x > -46 && x < 50.3 && (x < -9.45 || z < -9.4) && !(x > 32 && z > -12.8)) return 'walls'; if (z > 9.4 && x > -32 && x < 32 && z < 58) return 'shop'; if (x <= -32) return 'laundry'; if (x >= 32) return z < -12.6 && x > 50 && x < 94 ? 'fort' : 'garden'; return null; }
  sample(p, y = .6) { const n = this.where(p.x, p.z), r = this.r[n]; if (!r) return null; const L = r.sample(p.x, p.y + y, p.z, this.sm); if (n === 'attic' && this.beam && L) { const m = this.beam(p); L.r += .20 * m; L.g += .30 * m; L.b += .52 * m; } this.lampAt(p, y, L); return L; }
  /** A light that is there for as long as somebody keeps saying so. */
  glow(id, p, r, c) { const o = (this.lampL ??= new Map()).get(id) || this.lampL.set(id, { p: V3(), c: [0, 0, 0] }).get(id); o.p.copy(p); o.r = r; o.c[0] = c[0]; o.c[1] = c[1]; o.c[2] = c[2]; o.life = .12; o.max = 0; }
  /** A flash that dies away by itself. */
  lamp(p, r, c, life) { this.lmN = ((this.lmN || 0) + 1) % 6; const id = 'f' + this.lmN; this.glow(id, p, r, c); const o = this.lampL.get(id); o.life = o.max = life; }
  lampAt(p, y, L) { if (!this.lampL?.size) return; for (const o of this.lampL.values()) { const d = Math.hypot(o.p.x - p.x, o.p.y - p.y - y, o.p.z - p.z), f = 1 - d / o.r; if (f <= 0) continue; const k = f * f * (o.max ? (o.life / o.max) ** 2 : 1) * .62 / (.35 + d * d * .22); L.r += o.c[0] * k; L.g += o.c[1] * k; L.b += o.c[2] * k; } }
  lampTick(dt, c) { const A = shared.uLp.value, B = shared.uLc.value; let L = []; if (this.lampL) for (const [id, o] of this.lampL) { if ((o.life -= dt) <= 0) this.lampL.delete(id); else { o.d = o.p.distanceTo(c) - o.r; L.push(o); } } L.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const o = L[i]; if (!o) { A[i].w = 0; continue; } A[i].set(o.p.x, o.p.y, o.p.z, o.r); const k = o.max ? (o.life / o.max) ** 2 : 1; B[i].set(o.c[0] * k * 3.14, o.c[1] * k * 3.14, o.c[2] * k * 3.14); } }
  ripple(x, z, k = 1) { this.rip.value[this.ri = (this.ri + 1) % 8].set(x, z, shared.uTime.value, k); }
  hall(x, z) { return z < -36.4 && x > 55 && x < 89; }
  /** Moves the one shadow-casting light, picks the haze and decides which rooms are drawn. */
  update(dt, cam, P, bears) {
    this.lampTick(dt, P);
    const w = this.world, sun = w.sun, n = this.where(P.x, P.z), gap = Math.min(...GAPS.map(g => n === 'walls' || n === g[2] ? Math.hypot(P.x - g[0], P.z - g[1]) : 9), ...LINKS.map(g => n === g[2] || n === g[3] ? Math.hypot(P.x - g[0], P.z - g[1]) : 9)), dz = n === 'shop' && P.z < 12 ? clamp((P.z - 9.4) / 2) : !n && P.z > 6.4 ? clamp((9.4 - P.z) / 2) : gap < 2.4 ? clamp((gap - .15) / 1.8) : P.z > 12 && Math.abs(Math.abs(P.x) - 32) < 2.4 ? clamp((Math.abs(Math.abs(P.x) - 32) - .1) / 1.6) : 1; this.k = dz;
    if (n !== this.zone) { this.zone = n; w.place(n ? PLACE[n] : null); this.furK = n ? PLACE[n].fs : 1; furShared.uPropS.value = n ? Math.min(1, PLACE[n].fs * 1.15) : 1; }
    const R = this.r[n]; if (R) {
      const D = R.sunD, L = 40; if (!this.lp || Math.abs(P.x - this.lp.x) + Math.abs(P.z - this.lp.z) + Math.abs(P.y - this.lp.y) > .01) this.lp = V3(P.x, P.y, P.z); const s = 2 * 15 / 2048 * 8, rx = Math.round(P.x / s) * s, rz = Math.round(P.z / s) * s, ry = Math.round(P.y / s) * s; sun.position.set(rx - D.x * L, ry - D.y * L, rz - D.z * L); sun.target.position.set(rx, ry, rz); sun.angle = Math.atan(13.5 / L); sun.shadow.camera.near = L - 18; sun.shadow.camera.far = L + 18; sun.map = w.white; this.sunS += (clamp(R.sample(P.x, P.y + .6, P.z, S0).s) - this.sunS) * (1 - Math.exp(-7 * dt)); sun.color.copy(R.sunC).multiplyScalar(R.place.amp * (R.place.ps || .46) * this.k * (.05 + .95 * this.sunS)); shared.uShK.value = this.k * (n === 'garden' || n === 'fort' || n === 'roof' ? .9 : 1); w.sunDir.copy(D).negate(); furShared.uSunDir.value.copy(w.sunDir);
    } else { w.homeSun(); sun.color.multiplyScalar(this.k); shared.uShK.value = 0; }
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); shared.uShM.value.copy(sun.shadow.matrix); shared.tSh.value = sun.shadow.map?.depthTexture || null; if (!shared.tSh.value) shared.uShK.value = 0;
    pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const c = cam.position, near = (x, z, d) => Math.hypot(c.x - x, c.z - z) < d;
    const way = (i, d) => this.wide[i] && near(GAPS[i][0], GAPS[i][1], d), vis = { shop: n === 'shop' || (!n && c.z > -9) || (n === 'garden' && near(33, 24.5, 26)) || (n === 'laundry' && near(-33, 30, 24)), laundry: n === 'laundry' || (n === 'shop' && near(-31, 30, 46)), garden: n === 'garden' || (n === 'fort' && !this.hall(P.x, P.z)) || (n === 'fort' && c.z > -52) || (n === 'shop' && near(31, 24.5, 48)), fort: n === 'fort' || (n === 'garden' && c.z < 60) || (n === 'walls' && way(2, 20)), walls: n === 'walls' || (n === 'laundry' && way(0, 30)) || (!n && way(1, 14)) || (n === 'fort' && way(2, 26)) }; if (n === 'walls') { vis.laundry = way(0, 24); vis.garden = way(2, 10); } for (const [x, z, a, b, d] of LINKS) if ((n === a || n === b) && near(x, z, d)) vis[n === a ? b : a] = true; if (n) vis[n] = true;
    for (const k in this.r) { const g = this.r[k]; g.group.visible = !!vis[k]; if (vis[k]) g.cull(cam, this.q); } this.sky.visible = !!(vis.garden && this.r.garden || vis.roof && this.r.roof); const home = !n || (n === 'shop' && near(.4, 10, 30)) || (n === 'walls' && way(1, 16)); for (const o of this.room) o.visible = home;
    const wa = (n === 'laundry' || n === 'bath') && R ? R : n === 'garden' && R && near(77, 46, 34) ? R : null, Mi = w.mirror; Mi.use = !n || (n === 'shop' && c.z < 9 && home) || !!wa; Mi.h = wa ? wa.head.water.y : 0; const live = Mi.on && !!Mi.rt; Mi.u.uRk.value = live && !wa ? 1 : 0; for (const k of ['laundry', 'garden', 'bath']) { const u = this.r[k]?.wu; if (u) { u.tRf.value = Mi.rt?.texture || null; u.uRk.value = live && wa === this.r[k] ? 1 : 0; } }
    const B = this.bend.value; for (let i = 0; i < 10; i++) { const b = bears[i]; if (b) B[i].set(b.pos.x, b.pos.y, b.pos.z, .62 * b.bear.scale); else B[i].w = 0; }
  }
}
