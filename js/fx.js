import * as THREE from 'three';
import { rand, lerp, clamp } from './util.js';
const V = () => new THREE.Vector3();
class Pool {   // instanced camera-facing quads, simulated on the CPU
  constructor(scene, n, add, over) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0, max: 1, pos: V(), vel: V(), s0: 0, s1: 0, r: 0, g: 0, b: 0, a: 1, drag: 0, grav: 0, st: 0, kind: 0, rot: 0, spin: 0, floor: false }));
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const mk = (s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; }; this.A = mk(4); this.B = mk(4); this.C = mk(4); g.setAttribute('aA', this.A); g.setAttribute('aB', this.B); g.setAttribute('aC', this.C); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !over, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: `attribute vec4 aA,aB,aC; varying vec2 vU; varying vec4 vC; varying float vK; void main(){ vU=position.xy*2.; vC=aC; vK=floor(aB.w); float rot=fract(aB.w)*6.2832; vec4 m=viewMatrix*vec4(aA.xyz,1.); vec3 v=(viewMatrix*vec4(aB.xyz,0.)).xyz; float L=length(v.xy); vec2 q=position.xy;
      if(L>.0001){ vec2 d=v.xy/L; vec2 n=vec2(-d.y,d.x); m.xy+=d*q.x*(aA.w+L)+n*q.y*aA.w; } else { float c=cos(rot),s=sin(rot); m.xy+=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*aA.w; } gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vK; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y); }
      void main(){ float d=length(vU); float a; vec3 c=vC.rgb; if(vK<.5){ a=pow(max(0.,1.-d),1.6); c*=1.+2.5*smoothstep(.5,0.,d);} else if(vK<1.5){ vec2 p=abs(vU); a=max(0.,1.-d)*.5+pow(max(0.,1.-p.x),3.)*exp(-p.y*22.)+pow(max(0.,1.-p.y),3.)*exp(-p.x*22.); c*=1.+2.*exp(-d*6.);}
        else if(vK<2.5){ vec2 o=vec2(fract(vC.b*37.),fract(vC.r*53.))*9.; float n1=vn(vU*1.7+o),n2=vn(vU*4.3+o*1.7),n3=vn(vU*11.+o); float e=d+(n1-.5)*.75+(n2-.5)*.38+(n3-.5)*.22; a=smoothstep(1.02,.22,e)*smoothstep(1.,.70,d); float sh=.70+.30*vU.y+.42*n2+.22*n3-.18*d; c*=sh; }
        else if(vK<4.5&&vK>3.5){ vec2 p=abs(vU); a=pow(max(0.,1.-p.x),2.2)*exp(-p.y*30.)+pow(max(0.,1.-p.y),2.2)*exp(-p.x*30.)+exp(-d*d*26.)*.9; c=mix(c,vec3(dot(c,vec3(.34))*1.6),exp(-d*14.)*.8); }
        else if(vK>4.5&&vK<5.5){ float w=.42*sin(vU.x*3.1+vC.r*7.)*(1.-vU.x*vU.x*.4); a=smoothstep(.11,.03,abs(vU.y-w))*smoothstep(1.,.85,abs(vU.x)); c*=.8+.35*sin(vU.x*34.); }
        else if(vK>6.5){ vec2 q=vU+vec2(.18,.52); a=max(smoothstep(.36,.28,length(vec2(q.x*.92+q.y*.25,q.y*1.35-q.x*.15))),max(step(abs(vU.x-.11),.045)*step(-.5,vU.y)*step(vU.y,.82),step(.08,vU.x)*step(vU.x,.52)*smoothstep(.13,.07,abs(vU.y-(.74-(vU.x-.1)*1.05))))); }
        else if(vK>5.5){ a=step(abs(vU.x)*.9+abs(vU.y)*1.6,.8); c*=.7+.7*step(0.,vU.x+vU.y); }
        else { vec2 q=vU*1.25; q.y=q.y-.15; float k=pow(q.x*q.x+q.y*q.y-.42,3.)-q.x*q.x*q.y*q.y*q.y*1.4; a=smoothstep(.01,-.02,k); c*=1.+.5*vU.y; }
        gl_FragColor=vec4(c${add ? '*a*vC.a,1.' : ',a*vC.a'}); }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = add ? 6 : 5; scene.add(o);
  }
  emit(pos, vel, o) { const p = this.p[this.i = (this.i + 1) % this.n]; p.pos.copy(pos); p.vel.copy(vel); p.life = p.max = o.life; p.s0 = o.s0; p.s1 = o.s1 ?? 0; [p.r, p.g, p.b] = o.c; p.a = o.a ?? 1; p.drag = o.drag ?? 1; p.grav = o.grav ?? 0; p.st = o.st ?? 0; p.kind = o.kind ?? 0; p.rot = Math.random(); p.spin = o.spin ?? 0; p.floor = !!o.floor; if (p.floor) p.fy = this.base ? this.base(pos) : 0; p.delay = o.delay || 0; return p; }
  update(dt) {
    let k = 0; for (const p of this.p) {
      if (p.life <= 0) continue; if (p.delay > 0) { p.delay -= dt; continue; } p.life -= dt; if (p.life <= 0) continue;
      p.vel.y -= p.grav * dt; const d = Math.exp(-p.drag * dt); p.vel.multiplyScalar(d); p.pos.addScaledVector(p.vel, dt); if (p.floor && p.pos.y < p.fy + .03) { p.pos.y = p.fy + .03; p.vel.y *= -.35; p.vel.x *= .6; p.vel.z *= .6; } p.rot += p.spin * dt;
      const t = 1 - p.life / p.max, s = lerp(p.s0, p.s1, t), a = p.a * Math.min(1, p.life / p.max * 2.5);
      this.A.setXYZW(k, p.pos.x, p.pos.y, p.pos.z, s); this.B.setXYZW(k, p.vel.x * p.st, p.vel.y * p.st, p.vel.z * p.st, p.kind + ((p.rot % 1) + 1) % 1 * .999); this.C.setXYZW(k, p.r, p.g, p.b, a); k++;
    }
    this.g.instanceCount = k; this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true;
  }
}
export class Trail {
  constructor(scene, color, N = 72) {
    this.N = N; this.pts = []; const g = this.g = new THREE.BufferGeometry(); this.P = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.U = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.P.setUsage(THREE.DynamicDrawUsage); this.U.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('u', this.U);
    const ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(...color) } }, vertexShader: 'attribute vec3 u; varying vec3 vU; void main(){ vU=u; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vU; uniform vec3 c; float h(float x){ return fract(sin(x*127.1)*43758.5); } float n(float x){ float i=floor(x),f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); }
      void main(){ float t=vU.x,s=vU.y,m=1.-t; vec3 hue=c/max(c.r,max(c.g,c.b)); float comb=mix(.42,1.,smoothstep(.15,.85,n(s*19.+t*.8)*.6+n(s*57.)*.4));   // streaks
        float sheet=pow(m,2.1)*s*s*comb*smoothstep(1.,.97,s), glow=exp(-(1.-s)*11.)*pow(m,2.6)*.55, w=.010+.030*m, edge=exp(-pow((1.-s-.02)/w,2.))*pow(m,2.4), lead=pow(m,14.)*smoothstep(.1,.9,s);
        gl_FragColor=vec4((c*(sheet*.55+glow)+mix(hue,vec3(1.),.6)*(edge*1.9+lead*.8)*(.3+.7*max(c.r,max(c.g,c.b))))*vU.z,1.); }` });
    this.o = new THREE.Mesh(g, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 5; scene.add(this.o); this.pool = [];
  }
  push(a, b, k, now) { const p = this.pool.pop() || { a: V(), b: V() }; p.a.copy(a); p.b.copy(b); p.k = k; p.t = now; this.pts.unshift(p); }
  update(now, base, tip, k, dur = .17) {
    const L = this.pts[0]; if (k > 0) {   // follow the blade as an arc: the hand moves along a line, the blade's direction turns
      if (L && now - L.t < .08) { const d0 = V().subVectors(L.b, L.a), d1 = V().subVectors(tip, base), l0 = d0.length(), l1 = d1.length(); d0.normalize(); d1.normalize(); const w = Math.acos(clamp(d0.dot(d1), -1, 1)), n = Math.max(2, Math.min(9, Math.ceil(w / .11))), sn = Math.sin(w), La = L.a.clone(), a = V(), b = V(), Lk = L.k, Lt = L.t;
        for (let i = 1; i <= n; i++) { const u = i / n; if (sn > .02) b.copy(d0).multiplyScalar(Math.sin((1 - u) * w) / sn).addScaledVector(d1, Math.sin(u * w) / sn); else b.lerpVectors(d0, d1, u); a.lerpVectors(La, base, u); b.multiplyScalar(lerp(l0, l1, u)).add(a); this.push(a, b, lerp(Lk, k, u), lerp(Lt, now, u)); } } else this.push(base, tip, k, now);
    }
    while (this.pts.length && (now - this.pts[this.pts.length - 1].t > dur || this.pts.length > this.N)) this.pool.push(this.pts.pop());
    const n = this.pts.length; for (let i = 0; i < n; i++) { const p = this.pts[i], t = clamp((now - p.t) / dur); this.P.setXYZ(i * 2, p.a.x, p.a.y, p.a.z); { const q = this.pts[Math.max(0, i - 1)].b, r = this.pts[Math.min(n - 1, i + 1)].b, e = i && i < n - 1 ? .25 : 0; this.P.setXYZ(i * 2 + 1, p.b.x + (q.x + r.x - 2 * p.b.x) * e, p.b.y + (q.y + r.y - 2 * p.b.y) * e, p.b.z + (q.z + r.z - 2 * p.b.z) * e); } this.U.setXYZ(i * 2, t, 0, p.k); this.U.setXYZ(i * 2 + 1, t, 1, p.k); }
    this.g.setDrawRange(0, Math.max(0, n - 1) * 6); this.P.needsUpdate = this.U.needsUpdate = true;
  }
}
/** Marks left in the floorboards: blade cuts, spinning scores and mallet dents. Oldest ones are reused. */
class Cuts {
  constructor(scene, n = 40) {
    this.n = n; this.i = 0; this.t = 0; const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(-99), 3); g.setAttribute('aA', this.A); g.setAttribute('aB', this.B); this.H = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('aH', this.H); g.instanceCount = n;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uT: { value: 0 } }, vertexShader: `attribute vec4 aA; attribute vec3 aB; attribute float aH; uniform float uT; varying vec2 vU; varying vec3 vK; void main(){ vU=uv*2.-1.; float age=uT-aB.x; vK=vec3(aB.y,aB.z,age); float on=step(0.,age)*step(age,45.)*step(-50.,aB.x); vec2 s=aB.y<.5?vec2(.16,aA.w):vec2(aA.w); vec3 p=position; p.xz*=s*2.*on; float c=cos(aA.z),n=sin(aA.z); vec3 w=vec3(aA.x+p.x*c+p.z*n,aH+.014,aA.y-p.x*n+p.z*c); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); gl_Position.z-=.0005*gl_Position.w; }`,
      fragmentShader: `varying vec2 vU; varying vec3 vK; float h(float x){ return fract(sin(x*91.7+vK.y*17.)*43758.5); } float n1(float x){ float i=floor(x),f=fract(x); return mix(h(i),h(i+1.),f*f*(3.-2.*f)); }
      void main(){ float k,l; float a; if(vK.x<.5){ float x=vU.x*.16+.012*(n1(vU.y*5.)-.5)-.02*vU.y*vU.y, w=.014*pow(max(0.,1.-vU.y*vU.y),.6)*(.6+.8*n1(vU.y*14.)); k=smoothstep(w,w*.35,abs(x)); l=smoothstep(w*2.6,w,abs(x-w*.5))*(1.-k)*n1(vU.y*30.); }
        else if(vK.x<1.5){ float r=length(vU), an=atan(vU.y,vU.x), w=.018*smoothstep(-3.1,-1.5,an)*smoothstep(3.1,1.,an)*(.5+n1(an*7.)); float x=r-.86-.02*n1(an*3.); k=smoothstep(w,w*.3,abs(x)); l=smoothstep(w*2.5,w,abs(x+w*.6))*(1.-k)*n1(an*22.); }
        else { float r=length(vU), an=atan(vU.y,vU.x); float cr=0.; for(int i=0;i<7;i++){ float q=float(i)*.8976+h(float(i))*.7; float dA=abs(atan(sin(an-q+.25*(n1(r*7.+float(i)*3.)-.5)),cos(an-q+.25*(n1(r*7.+float(i)*3.)-.5)))); float L=.5+.5*h(float(i)+5.); cr=max(cr,smoothstep(.035,.008,dA*r)*step(r,L)*smoothstep(L,L*.5,r)*step(.1,r)); } k=max(cr,.45*smoothstep(.42,.1,r)); l=.6*smoothstep(.06,0.,abs(r-.42))*n1(an*9.); }
        a=max(k*.82,l*.42)*smoothstep(45.,34.,vK.z); float hot=exp(-vK.z*3.5)*k*step(vK.x,1.5); vec3 c=mix(vec3(.70,.50,.30),vec3(.035,.018,.010),step(.01,k)*k)+vec3(1.6,.8,.3)*hot; gl_FragColor=vec4(c,a); }` });
    const o = new THREE.Mesh(g, this.m); o.frustumCulled = false; o.renderOrder = 0; scene.add(o);
  }
  add(x, z, yaw, len, kind, y = 0) { const i = this.i = (this.i + 1) % this.n; this.A.setXYZW(i, x, z, yaw, len); this.H.setX(i, y); this.H.needsUpdate = true; this.B.setXYZ(i, this.t, kind, Math.random() * 9); this.A.needsUpdate = this.B.needsUpdate = true; }
  update(dt) { this.t += dt; this.m.uniforms.uT.value = this.t; }
}
const tv = V(), tp = V();
export class Fx {
  constructor(scene) {
    this.scene = scene; this.gnd = null; this.add = new Pool(scene, 700, true); this.fl = new Pool(scene, 560, false); this.top = new Pool(scene, 24, true, true); this.lit = new Pool(scene, 260, false); this.q = 1; this.rings = []; this.amb = 0; this.cuts = new Cuts(scene);
    for (const P of [this.add, this.fl, this.top, this.lit]) P.base = p => this.at(p); this.ringGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  }
  /** Floor height under a point; 0 in the arena. */
  at(p) { return this.gnd ? this.gnd(p) : 0; }
  burst(pos, n, dir, spread, sp, o) { n = Math.max(1, Math.round(n * this.q)); for (let i = 0; i < n; i++) { tv.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(spread); if (dir) tv.add(dir); tv.normalize().multiplyScalar(rand(.25, 1) * sp); this[o.pool || 'add'].emit(pos, tv, { ...o, life: o.life * rand(.5, 1.2), s0: o.s0 * rand(.6, 1.3) }); } }
  sparks(pos, dir, n = 14, c = [3.2, 1.9, .7], sp = 5) { this.burst(pos, n, dir, .9, sp, { life: .42, s0: .022, s1: .004, c, drag: 3, grav: 7, st: .035, floor: true }); }
  star(pos, size = .7, c = [3, 2.3, 1.2], life = .16) { this.add.emit(pos, tv.set(0, 0, 0), { life, s0: size, s1: size * .3, c, kind: 1 }); this.add.emit(pos, tv, { life: life * 1.5, s0: size * .8, s1: size * 1.1, c: c.map(x => x * .25), kind: 0 }); }
  fluff(pos, dir, n = 8, c = [.95, .92, .86], s = .09) { this.burst(pos, n, dir, 1.1, 2.6, { pool: 'fl', life: 1.1, s0: s, s1: s * 1.35, c, drag: 3.4, grav: 1.1, kind: 2, spin: .4, a: .95, floor: true }); }
  /** Stuffing that stays on the boards, until something blows it along. */
  litter(pos, dir, n = 5, c = [.95, .92, .86]) { n = Math.round(n * this.q); for (let i = 0; i < n; i++) { tv.set(rand(-1, 1), rand(.1, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(.6, 2.4)); if (dir) tv.addScaledVector(dir, rand(.3, 1.6)); const s = rand(.022, .062), k = rand(.86, 1.06); this.lit.emit(pos, tv, { life: rand(14, 26), s0: s, s1: s * .92, c: c.map(x => x * k), drag: 2.6, grav: 2.6, kind: 2, spin: rand(-.3, .3), a: .96, floor: true }); } }
  /** Air pushed by a blade, a landing or a dash: lifts litter, dust and drifting fluff. */
  gust(pos, dir, r = 1.4, k = 2) { for (const P of [this.lit, this.fl]) for (const p of P.p) { if (p.life <= 0) continue; const x = p.pos.x - pos.x, z = p.pos.z - pos.z, d = Math.hypot(x, z); if (d > r) continue; const f = (1 - d / r) * k / (1 + p.s0 * 6); if (dir) { p.vel.x += dir.x * f; p.vel.z += dir.z * f; } p.vel.x += x / (d + .1) * f * .6; p.vel.z += z / (d + .1) * f * .6; p.vel.y += f * rand(.25, .75); } }
  dye(pos, dir, n = 8) { this.burst(pos, n, dir, .9, 3.6, { pool: 'fl', life: .7, s0: .045, s1: .015, c: [.75, .02, .03], drag: 1.6, grav: 8, kind: 2, st: .02, floor: true }); }
  dust(pos, n = 10, r = 1) { const B = this.at(pos); for (let i = 0; i < n; i++) { const a = rand(6.28), q = rand(.5, 1); tp.set(pos.x + Math.cos(a) * .15 * r, B + .06, pos.z + Math.sin(a) * .15 * r); tv.set(Math.cos(a) * 2.2 * r * q, rand(.1, .6), Math.sin(a) * 2.2 * r * q); this.fl.emit(tp, tv, { life: rand(.4, .9), s0: .16 * r, s1: .62 * r, c: this.dustC || [.62, .48, .34], a: .20, drag: 4, kind: 2, spin: .15 }); } }
  /** A drop or two of water; with force, a spray. */
  drip(pos, k = 0) { this.burst(pos, 1, tv.set(0, k * .4, 0).clone(), .8, k || .15, { pool: 'fl', life: .7, s0: .018, s1: .010, c: [.62, .80, .86], drag: .4, grav: 9, kind: 2, st: .02, floor: true }); }
  snowOff(pos, k = 1) { this.burst(pos, 14 * k, tv.set(0, .5, 0).clone(), 1, 1.8, { pool: 'fl', life: .8, s0: .07, s1: .13, c: [.86, .92, 1.0], drag: 3, grav: 2.4, kind: 1 }); }
  hearts(pos, n = 6) { this.burst(pos, n, tv.set(0, 1.4, 0).clone(), .9, 1.5, { pool: 'fl', life: 1.5, s0: .11, s1: .15, c: [1.5, .22, .24], drag: 1.2, grav: -.5, kind: 3.0 }); for (const p of this.fl.p) if (p.kind === 3) { p.rot = 0; p.spin = 0; } }
  heal(pos, n = 16) { for (let i = 0; i < n; i++) { const a = rand(6.28); tp.set(pos.x + Math.cos(a) * .4, this.at(pos) + rand(.05, .4), pos.z + Math.sin(a) * .4); this.add.emit(tp, tv.set(0, rand(.7, 1.8), 0), { life: rand(.5, 1.1), s0: .05, s1: .01, c: [2.4, 1.3, .5], drag: .6 }); } }
  /** Lay something flat along the ground, whichever way it slopes. */
  lie(o, pos, e) { const h = (x, z) => { tp.set(pos.x + x, pos.y, pos.z + z); const q = this.at(tp) - this.at(pos); return Math.abs(q) > e * .7 ? 0 : q; }, sx = (h(e, 0) - h(-e, 0)) / (2 * e), sz = (h(0, e) - h(0, -e)) / (2 * e); if (sx || sz) o.quaternion.setFromUnitVectors(tv.set(0, 1, 0), tp.set(-sx, 1, -sz).normalize()); }
  ring(pos, { r = 2, life = .5, c = [.4, 1.4, 2.4], y = .05, w = .16 } = {}) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(...c) }, w: { value: w } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z-=.001*gl_Position.w; }', fragmentShader: 'varying vec2 vU; uniform float t,w; uniform vec3 c; void main(){ float d=length(vU); float e=1.-pow(1.-t,2.6); float k=smoothstep(w,0.,abs(d-e*(1.-w)))+.22*smoothstep(e,0.,d)*step(d,e); float an=atan(vU.y,vU.x); k*=.8+.2*sin(an*24.+t*9.); gl_FragColor=vec4(c*k*pow(1.-t,1.4),1.); }' });
    const o = new THREE.Mesh(this.ringGeo, m); o.position.set(pos.x, y + this.at(pos), pos.z); this.lie(o, pos, Math.min(r * .5, 1)); o.scale.setScalar(r); o.renderOrder = 3; this.scene.add(o); this.rings.push({ o, m, t: 0, life });
  }
  /** Attack tell: a blue four-point star (parry) or a red diagonal one (dodge), so shape and colour both say it. */
  /** One quaver, floating up. */
  note(pos, k = 1) { const g = Math.random() < .5; tp.copy(pos); tp.x += rand(-.12, .12); tp.z += rand(-.12, .12); tv.set(rand(-.35, .35), rand(.5, .8), rand(-.35, .35)); const p = this.fl.emit(tp, tv, { life: rand(1.3, 1.9), s0: .20 + .08 * k, s1: .13, c: g ? [1.7, 1.25, .45] : [.75, 1.45, .6], a: .55 + .4 * Math.min(1, k), drag: .7, grav: -.12, kind: 7 }); p.rot = .012; return p; }
  glint(pos, size, c, diag) { tv.set(0, 0, 0); const p = this.top.emit(pos, tv, { life: .42, s0: size * 1.5, s1: size * .7, c, kind: 4 }); p.rot = diag ? .125 : 0; const q = this.top.emit(pos, tv, { life: .30, s0: size * .3, s1: size * 1.5, c: c.map(x => x * .22), kind: 0 }); q.rot = 0; return [p, q]; }
  /** The star that stays over a bear until its blow lands, smaller and smaller: call it every frame. Left alone it is gone in a tenth of a second. */
  star_(p, pos, size, c, diag) { if (!p || p.max !== .21 || p.life <= 0) { tv.set(0, 0, 0); p = this.top.emit(pos, tv, { life: .21, s0: size, s1: size, c, kind: 4 }); p.rot = diag ? .125 : 0; } p.pos.copy(pos); p.s0 = p.s1 = size; p.life = .105; return p; }
  shards(pos, dir, n = 14) { this.burst(pos, n, dir, .9, 5.2, { pool: 'fl', life: .9, s0: .07, s1: .03, c: [1.5, .95, .42], drag: 1.6, grav: 9, kind: 6, spin: 2.4, floor: true }); this.burst(pos, 7, dir, 1.2, 2.2, { pool: 'fl', life: 1.4, s0: .13, s1: .13, c: [.9, .16, .12], drag: 2.6, grav: 2, kind: 5, spin: .5, floor: true }); }
  cut(pos, yaw, len, ring) { if (!this.soft) this.cuts.add(pos.x, pos.z, yaw, len, ring ? 1 : 0, this.at(pos)); }
  crater(pos, r) { if (!this.soft) this.cuts.add(pos.x, pos.z, rand(6.28), r, 2, this.at(pos)); }
  /** Stuffing and loose thread riding the warm air around the fight. */
  ambient(dt, eye, B = 0) { this.amb += dt * 3.2; while (this.amb > 1) { this.amb--; const a = rand(6.28), r = rand(1.2, 5), th = Math.random() < .3; tp.set(eye.x + Math.cos(a) * r, B + rand(.3, 3.2), eye.z + Math.sin(a) * r); tv.set(rand(-.12, .12), rand(-.05, .06), rand(-.12, .12)); this.fl.emit(tp, tv, { life: rand(5, 9), s0: th ? rand(.05, .09) : rand(.018, .042), s1: th ? .07 : .035, c: th ? (Math.random() < .5 ? [.75, .12, .10] : [.25, .42, .62]) : [.95, .86, .72], a: th ? .8 : .62, drag: .02, grav: .006, kind: th ? 5 : 2, spin: rand(-.10, .10) }); } }
  /** Cyan stitches that zip along a cut. */
  stitch(a, b, n = 9) { const d = V().subVectors(b, a), L = d.length(); d.normalize(); for (let i = 0; i < n; i++) { tp.lerpVectors(a, b, (i + .5) / n); tp.y += (i % 2 ? .03 : -.03); this.add.emit(tp, tv.copy(d).multiplyScalar(L / n * 1.6), { life: .5, s0: .02, s1: .008, c: [.5, 2.2, 4], drag: 6, st: .25, delay: i * .012 }); } }
  update(dt) { this.cuts.update(dt); this.add.update(dt); this.top.update(dt); this.fl.update(dt); this.lit.update(dt); for (let i = this.rings.length - 1; i >= 0; i--) { const r = this.rings[i]; r.t += dt / r.life; r.m.uniforms.t.value = Math.min(1, r.t); if (r.t >= 1) { r.o.removeFromParent(); r.m.dispose(); this.rings.splice(i, 1); } } }
}
