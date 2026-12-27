// Air and snow: haze that is lit by the room's own lamps, and a map of where the snow has been trodden.
import * as THREE from 'three';
import { shared } from './region.js';
const VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
/** Walks from the eye to whatever is there, reading the room's baked light on the way. Only the light above the room's average counts, so corners stay dark and lamps get a halo. */
export function airPass() {
  return new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { uN: { value: 16 }, tD: { value: null }, uIP: { value: new THREE.Matrix4() }, uIV: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uK: { value: 0 }, uLo: { value: .1 }, tVa: { value: null }, uVmin: { value: null }, uVinv: { value: null }, uVdim: { value: null }, uAmp: { value: 1 }, uSunC: { value: null }, uSunD: { value: null }, tHt: { value: null }, uHt: { value: null }, uNoise: shared.uNoise, uTime: shared.uTime, uLp: shared.uLp, uLc: shared.uLc }, fragmentShader: `
    precision highp sampler3D; varying vec2 vU; uniform sampler2D tD,tHt; uniform sampler3D tVa,uNoise; uniform mat4 uIP,uIV; uniform vec3 uCam,uVmin,uVinv,uVdim,uSunC,uSunD; uniform vec4 uHt; uniform int uN; uniform float uK,uLo,uAmp,uTime; uniform vec4 uLp[4]; uniform vec3 uLc[4];
    void main(){ float d=texture2D(tD,vU).r; vec4 p=uIP*vec4(vec3(vU,d)*2.-1.,1.); vec3 w=(uIV*vec4(p.xyz/p.w,1.)).xyz, dir=w-uCam; float L=length(dir); dir/=L; L=min(L,24.);
      float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))), dt=L/float(uN), mu=max(0.,dot(dir,-uSunD)); vec3 s=vec3(0.); float ph=.45+1.6*pow(.5+.5*mu,6.);
      for(int i=0;i<32;i++){ if(i>=uN) break; vec3 q=uCam+dir*(float(i)+j)*dt; float y=q.y; if(uHt.w>0.) y-=textureLod(tHt,((q.xz-uHt.xy)*uHt.z+.5)/vec2(textureSize(tHt,0)),0.).r; vec3 g=((vec3(q.xz,y)-uVmin.xzy)*uVinv.xzy+.5)*uVdim.xzy; if(any(lessThan(g,vec3(0.)))||any(greaterThan(g,vec3(1.)))) continue;
        vec4 A=textureLod(tVa,g,0.); vec3 E=A.rgb*A.rgb*6.*uAmp; float l=dot(E,vec3(.3,.59,.11)); E*=l/(l+uLo)*smoothstep(uLo*.4,uLo*2.2,l); E+=uSunC*uAmp*A.a*ph*.42;
        for(int k=0;k<4;k++){ if(uLp[k].w<=0.) break; float r=distance(uLp[k].xyz,q), f=max(0.,1.-r/uLp[k].w); E+=uLc[k]*f*f/(.30+r*r)*.16; }
        float n=textureLod(uNoise,q*vec3(.055,.085,.055)+vec3(uTime*.007,-uTime*.005,uTime*.004),0.).b; s+=E*mix(.35,1.5,n)*exp(-max(0.,y)*.10); }
      gl_FragColor=vec4(min(s*dt*uK,vec3(3.)),1.); }` });
}
/** Points the haze at a room. */
export function aimAir(m, R) { const U = R.u, u = m.uniforms; for (const k of ['tVa', 'uVmin', 'uVinv', 'uVdim', 'uAmp', 'uSunC', 'uSunD', 'tHt', 'uHt']) u[k].value = U[k].value; u.uLo.value = R.lo ??= mean(R); }
/** The middle of the room's lit cells: what counts as ordinary light in here. */
function mean(R) { const L = [], a = R.va; for (let i = 0; i < a.length; i += 28) { const l = (.3 * a[i] ** 2 + .59 * a[i + 1] ** 2 + .11 * a[i + 2] ** 2) / 65025 * 6 * R.place.amp; if (l > .004) L.push(l); } L.sort((x, y) => x - y); return Math.max(.05, (L[L.length * .62 | 0] || .1)); }
/** Snow and foam remember who walked there. One small picture per place: brighter is deeper. It fills in again after a couple of minutes. */
const SPOT = { roof: [-9, -114, 58], bath: [-79, 61, 29], shore: [230, -28, 120, 2048, 1.5] }, N = 1024, MAXS = 48;
export class Trail {
  constructor(r) {
    this.r = r; this.rt = {}; this.q = []; this.t = 0; this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1); this.sc = new THREE.Scene();
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAXS * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(MAXS), 1); g.setAttribute('aP', this.a); g.setAttribute('aD', this.b); this.g = g;
    this.st = new THREE.Mesh(g, new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: 'attribute vec4 aP; attribute float aD; varying vec2 q; varying float vD; void main(){ q=position.xy; vD=aD; float c=cos(aP.w),s=sin(aP.w); vec2 p=vec2(position.x*aP.z*.72,position.y*aP.z); p=vec2(p.x*c+p.y*s,-p.x*s+p.y*c); gl_Position=vec4((aP.xy+p)*2.-1.,0.,1.); }', fragmentShader: 'varying vec2 q; varying float vD; void main(){ float r=length(q); gl_FragColor=vec4(smoothstep(1.,.62,r)*vD); }' })); this.st.frustumCulled = false; this.sc.add(this.st);
    this.fill = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.ReverseSubtractEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { k: { value: .004 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float k; void main(){ gl_FragColor=vec4(k); }' })); this.fill.frustumCulled = false; this.fill.visible = false; this.sc.add(this.fill);
  }
  /** Draws once with nothing to say, so the shaders are ready before the first step in the snow. */
  warm() { const o = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, depthBuffer: false }), r = this.r, t = r.getRenderTarget(); this.fill.visible = this.st.visible = true; this.g.instanceCount = 1; r.setRenderTarget(o); r.render(this.sc, this.cam); r.setRenderTarget(t); this.fill.visible = false; o.dispose(); }
  /** Presses the snow down at a point. r in metres, d from 0 to 1, yaw the way the foot points. */
  press(x, z, r, d, yaw = 0) { const s = SPOT[this.on]; if (s && this.q.length < MAXS) this.q.push([(x - s[0]) / s[2], (z - s[1]) / s[2], r * (s[4] || 1) / s[2], yaw, d]); }
  /** Call once a frame with the room the player is in and the bears that are about. */
  tick(dt, n, bears, U) {
    this.on = SPOT[n] ? n : null; if (!this.on) return; const s = SPOT[n]; let o = this.rt[n]; const fresh = !o; o ??= this.rt[n] = new THREE.WebGLRenderTarget(s[3] || N, s[3] || N, { type: THREE.UnsignedByteType, format: THREE.RedFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); U.tTr.value = o.texture; U.uTr.value.set(s[0], s[1], 1 / s[2], 1);
    for (const e of bears) { const b = e.bear; if (!b.group.visible || e.y > .25) continue; const S = b.scale, low = e.st === 'knock' || e.st === 'dazed' && e.down || e.st === 'freed' || e.on_; const m = e.pos.x, z = e.pos.z; for (const f of ['footL', 'footR']) { const B = b.bones[f]; if (!B) continue; const w = B.matrixWorld.elements, h = w[13] - (e.gy ?? e.pos.y); if (h < .13 * S && Math.hypot(w[12] - m, w[14] - z) < 1.2) this.press(w[12] + w[8] * .05, w[14] + w[10] * .05, .125 * S, .85, Math.atan2(w[8], w[10])); } if (low) this.press(m, z, .42 * S, .6, e.yaw); }
    const r = this.r, old = r.getRenderTarget(), ac = r.autoClear; this.t += dt; const fade = this.t > .55; if (!this.q.length && !fade && !fresh) return; r.autoClear = false; r.setRenderTarget(o); if (fresh) { const c = r.getClearAlpha(); r.setClearAlpha(0); r.clear(); r.setClearAlpha(c); }
    this.q.forEach((q, i) => { this.a.array.set(q.slice(0, 4), i * 4); this.b.array[i] = q[4]; }); this.a.needsUpdate = this.b.needsUpdate = true; this.g.instanceCount = this.q.length; this.st.visible = this.q.length > 0; this.fill.visible = fade; if (fade) this.t = 0; r.render(this.sc, this.cam); r.setRenderTarget(old); r.autoClear = ac; this.q.length = 0;
  }
}
