// Ambient occlusion and one bounce of coloured light, traced on screen against little discs built from the depth buffer.
//
// A port to WebGL 2 fragment passes of CORTAO (Circular Occluder Ray-Traced Ambient Occlusion) v1.0.3 by Daniel Isheden,
// https://github.com/theagentd/CORTAO. The bounced light, the 4x4 dither and the filter are ours. The original is under this licence:
//
// MIT License. Copyright (c) 2026 Daniel Isheden
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
// "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to
// the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of
// the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
// WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
// LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
// CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import * as THREE from 'three';
const GA = Math.PI * (3 - Math.sqrt(5)), RAYS = 16, S = 24, R = 16;
/** Which of the 16 rays a disc in a given direction and of a given size gets in the way of. */
export function occluders() {
  const d = new Uint16Array(S * S * R), ray = Array.from({ length: RAYS }, (_, i) => { const a = i * GA, r = Math.sqrt((i + .5) / RAYS), x = Math.cos(a) * r, y = Math.sin(a) * r; return [x, y, Math.sqrt(1 - x * x - y * y)]; });
  for (let z = 0; z < R; z++) {
    const o = Math.SQRT2 * (z + .5) / R, c = 1 - o * o * .5, best = ray.map(() => [0, -1]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const ex = (x + .5) / S * 2 - 1, ey = (y + .5) / S * 2 - 1, w = Math.max(1 - ex * ex - ey * ey, 0), m = 2 * Math.sqrt(w), dz = w * 2 - 1, i = (z * S + y) * S + x; if (dz === -1) continue;
      ray.forEach((v, k) => { const q = ex * m * v[0] + ey * m * v[1] + dz * v[2]; if (q > best[k][1]) best[k] = [i, q]; if (q > c) d[i] |= 1 << k; });
    }
    best.forEach(([i], k) => { d[i] |= 1 << k; });
  }
  const t = new THREE.Data3DTexture(d, S, S, R); t.format = THREE.RedIntegerFormat; t.type = THREE.UnsignedShortType; t.internalFormat = 'R16UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** Where the samples of one pixel go: a spiral, bunched towards the middle. xy: direction, z and w: nearest and furthest. */
const spiral = n => Array.from({ length: n }, (_, i) => new THREE.Vector4(Math.cos(i * GA), Math.sin(i * GA), (i / n) ** 1.75, ((i + 1) / n) ** 1.75));
/** Every other pixel, unpacked once for everybody: the way it faces, how far off it is, how much it shines. */
export const GBUF = `
  uniform sampler2D tD,t; uniform vec2 px,uNF; uniform vec4 uP;
  float Z(ivec2 q){ float z=texelFetch(tD,clamp(q,ivec2(0),textureSize(tD,0)-1),0).r; return z>.99999?0.:uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
  vec3 P(ivec2 q){ float z=Z(q); return vec3((((vec2(q)+.5)*px*2.-1.)-uP.zw)/uP.xy*z,-z); }
  void main(){ ivec2 q=ivec2(gl_FragCoord.xy)*2; vec3 p=P(q); if(p.z>-.001){ gl_FragColor=vec4(0.); return; } vec3 r=P(q+ivec2(1,0))-p,l=p-P(q-ivec2(1,0)),u=P(q+ivec2(0,1))-p,d=p-P(q-ivec2(0,1)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
    float g=texelFetch(t,q,0).a; gl_FragColor=vec4(n.xy,-p.z,g<0.?min(1.,-g):0.); }`;
const HEAD = `
  precision highp usampler3D; uniform sampler2D tG,tC; uniform vec2 px; uniform vec4 uP;
  vec3 nrm(vec4 g){ return vec3(g.xy,sqrt(max(0.,1.-dot(g.xy,g.xy)))); }
  vec2 at(ivec2 q){ return (vec2(q*2)+.5)*px; }
  vec3 pos(vec2 u,float z){ return vec3((u*2.-1.-uP.zw)/uP.xy*z,-z); }
  void basis(vec3 n,out vec3 t,out vec3 b){ float a=1./(1.+n.z),k=n.x*n.y*a; t=vec3(n.x*n.x*a-1.,k,n.x); b=vec3(k,n.y*n.y*a-1.,n.y); }
  // sixteen settings, one for each pixel of a 4x4 block; the filter takes the mean of exactly one block
  float ord(ivec2 p){ p&=3; int a=p.x^p.y; return float(((a&1)<<3)|((p.y&1)<<2)|(a&2)|((p.y&2)>>1)); }`;
export const TRACE = `${HEAD}
  uniform highp usampler3D tO; uniform vec4 uS[N]; uniform float uR,uMax;
  int bits(uint v){ v=v-((v>>1)&0x5555u); v=(v&0x3333u)+((v>>2)&0x3333u); v=(v+(v>>4))&0x0f0fu; return int((v+(v>>8))&31u); }
  void main(){ ivec2 ip=ivec2(gl_FragCoord.xy); vec4 C=texelFetch(tG,ip,0); float z=C.z; if(z<=0.||z>60.){ gl_FragColor=vec4(0.,0.,0.,1.); return; }
    vec3 n=nrm(C), p=pos(at(ip),z), v=-normalize(p); float o=ord(ip), dith=(o+.5)/16., rot=(mod(o*7.,16.)+.5)*.392699, spin=(mod(o*11.+5.,16.)+.5)*.392699;
    float r=min(uR,z*uMax), near=r*inversesqrt(max(1e-4,z*z-r*r)); p+=n*z*px.x/uP.x*2.83; vec3 T,B; basis(v,T,B); if((ip.x&1)==0) T=-T; float cr=near*z; T*=cr; B*=cr; float sr=sin(rot),cc=cos(rot);
    vec3 t,b; basis(n,t,b); float s1=sin(spin),c1=cos(spin); mat3 M=mat3(c1*t+s1*b,c1*b-s1*t,n); uint seen=0u; vec3 gi=vec3(0.); ivec2 lim=textureSize(tG,0);
    for(int i=0;i<N;i++){ vec4 S=uS[i]; vec2 q=S.xy*mix(S.z,S.w,dith); q=vec2(q.x*cc-q.y*sr,q.x*sr+q.y*cc); vec3 w=p+T*q.x+B*q.y; if(w.z>-.02) continue; vec2 u=(w.xy*uP.xy/-w.z+uP.zw)*.5+.5; ivec2 k=ivec2(u/px*.5); if(k.x<0||k.y<0||k.x>=lim.x||k.y>=lim.y) continue;
      vec4 g=texelFetch(tG,k,0); if(g.z<=0.) continue; vec2 ku=at(k); vec3 d=pos(ku,g.z)-p; float L2=dot(d,d); if(L2>=r*r||dot(d,n)<=0.) continue;
      float iL=inversesqrt(L2); vec3 dir=d*iL, sn=nrm(g); float slope=inversesqrt(max(dot(sn,v),.25)), rad=r*sqrt(S.w*S.w-S.z*S.z)*slope*iL, face=dot(sn,dir); if(face<.5) dir=normalize(dir-sn*rad/max(1.-rad*rad*.5,1e-5));   // front of something: the disc sits just inside it
      vec3 h=dir*M; if(h.z<-.99) continue; float m=inversesqrt(h.z*8.+8.); uint hit=textureLod(tO,vec3(h.xy*m+.5,rad*.70711),0.).r, fresh=hit&~seen; seen|=hit;
      #ifdef GI
      if(fresh!=0u&&face<.15) gi+=min(textureLod(tC,ku,0.).rgb,vec3(3.))*float(bits(fresh))*smoothstep(.15,-.25,face);   // the rays that found this disc carry its colour back
      #endif
    }
    gl_FragColor=vec4(gi/16.,1.-float(bits(seen))/16.); }`;
/** Mean of one 4x4 block, leaving out whatever is on another surface. */
export const CALM = `${HEAD} uniform sampler2D tI;
  void main(){ ivec2 ip=ivec2(gl_FragCoord.xy),lim=textureSize(tG,0)-1; vec4 C=texelFetch(tG,ip,0); if(C.z<=0.){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec3 n=nrm(C),p=pos(at(ip),C.z); vec4 s=vec4(0.); float W=0.;
    for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ ivec2 k=clamp(ip+ivec2(x,y),ivec2(0),lim); vec4 g=texelFetch(tG,k,0); if(g.z<=0.) continue; vec3 d=pos(at(k),g.z)-p; float w=exp(-abs(dot(d,n))/(.004+C.z*.006))*max(.02,dot(nrm(g),n)); s+=texelFetch(tI,k,0)*w; W+=w; } gl_FragColor=W>0.?s/W:texelFetch(tI,ip,0); }`;
/** Reflections in anything that faces up and shines: walk along the mirrored ray until it goes behind something on screen. */
export const SHINE = `${HEAD} uniform vec3 uUp;
  void main(){ ivec2 ip=ivec2(gl_FragCoord.xy); vec4 C=texelFetch(tG,ip,0); gl_FragColor=vec4(0.); if(C.w<.02||C.z<=0.||C.z>26.) return; vec3 n=nrm(C); float up=smoothstep(.80,.96,dot(n,uUp)); if(up<=0.) return;
    vec3 p=pos(at(ip),C.z),v=normalize(p); float o=ord(ip),a=o*2.39996,rough=(1.-C.w)*.16,q=sqrt((o+.5)/16.)*rough; vec3 t,b; basis(n,t,b); vec3 r=reflect(v,normalize(n+t*cos(a)*q+b*sin(a)*q)); if(r.z>.75) return; float F=pow(1.-max(0.,dot(n,-v)),4.); F=(.055+.80*F)*C.w*up;
    ivec2 lim=textureSize(tG,0); p+=n*(.006+C.z*.003); float st=(.05+C.z*.022),l=st*(.35+.65*fract(o*.618)),prev=0.; bool hit=false; vec2 hu; for(int i=0;i<STEPS;i++){ vec3 w=p+r*l; if(w.z>-.05) break; vec2 u=(w.xy*uP.xy/-w.z+uP.zw)*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float g=texelFetch(tG,min(ivec2(u/px*.5),lim-1),0).z,dz=-w.z-g; if(g>0.&&dz>0.&&dz<st*1.8+.10){ float lo=prev,hi=l; for(int k=0;k<4;k++){ float m=(lo+hi)*.5; vec3 e=p+r*m; vec2 f=(e.xy*uP.xy/-e.z+uP.zw)*.5+.5; float ge=texelFetch(tG,min(ivec2(f/px*.5),lim-1),0).z; if(ge>0.&&-e.z>ge){ hi=m; hu=f; } else lo=m; } if(hi==l) hu=u; hit=true; break; } prev=l; l+=st; st*=1.16; }
    if(!hit) return; vec2 e=smoothstep(vec2(0.),vec2(.10),hu)*smoothstep(vec2(1.),vec2(.90),hu); float k=e.x*e.y*smoothstep(9.,4.,l)*smoothstep(.75,.35,r.z); gl_FragColor=vec4(min(textureLod(tC,hu,0.).rgb,vec3(6.))*F*k,F*k); }`;
/** The passes and the half-size pictures they work on. */
export class Screen {
  constructor(pass) {
    const u = () => ({ tG: { value: null }, tC: { value: null }, px: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector4() } });
    this.g = pass({ ...u(), tD: { value: null }, t: { value: null }, uNF: { value: new THREE.Vector2() } }, GBUF); this.table = occluders();
    this.tr = pass({ ...u(), tO: { value: this.table }, uS: { value: spiral(8) }, uR: { value: 1.1 }, uMax: { value: .1 } }, TRACE, { defines: { N: 8 } }); this.calm = pass({ ...u(), tI: { value: null } }, CALM); this.sh = pass({ ...u(), uUp: { value: new THREE.Vector3() } }, SHINE, { defines: { STEPS: 22 } });
  }
  get all() { return [this.g, this.tr, this.calm, this.sh]; }
  size(w, h, { ao, ssr }) {
    this.free(); this.w = w; this.h = h; const a = Math.max(1, w >> 1), b = Math.max(1, h >> 1), o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rg = new THREE.WebGLRenderTarget(a, b, { ...o, type: this.fine ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.r1 = new THREE.WebGLRenderTarget(a, b, o); this.r2 = ao ? this.r1.clone() : null; this.r3 = ssr ? this.r1.clone() : null;
  }
  free() { for (const k of ['rg', 'r1', 'r2', 'r3']) { this[k]?.dispose(); this[k] = null; } }
  run(draw, rt, cam, { ao, gi, ssr }) {
    const e = cam.projectionMatrix.elements, all = this.all; for (const m of all) { const u = m.uniforms; u.px.value.set(1 / this.w, 1 / this.h); u.uP.value.set(e[0], e[5], -e[8], -e[9]); u.tG.value = this.rg.texture; u.tC.value = rt.texture; }
    const g = this.g.uniforms; g.tD.value = rt.depthTexture; g.t.value = rt.texture; g.uNF.value.set(cam.near, cam.far); draw(this.g, this.rg);
    if (ao) {
      const u = this.tr.uniforms, D = this.tr.defines; if (D.N !== ao || !!D.GI !== !!gi) { D.N = ao; if (gi) D.GI = 1; else delete D.GI; u.uS.value = spiral(ao); this.tr.needsUpdate = true; } const m = .20 * 2 / e[5]; u.uMax.value = m / Math.sqrt(m * m + 1); draw(this.tr, this.r1);
      this.calm.uniforms.tI.value = this.r1.texture; draw(this.calm, this.r2);
    }
    if (ssr) { const D = this.sh.defines; if (D.STEPS !== ssr) { D.STEPS = ssr; this.sh.needsUpdate = true; } this.sh.uniforms.uUp.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); draw(this.sh, this.r1); this.calm.uniforms.tI.value = this.r1.texture; draw(this.calm, this.r3); }
  }
}
