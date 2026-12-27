import * as THREE from 'three';
import { clamp, lerp, smooth, Spring, damp, rand } from './util.js';
import { furMaterial, shellGeometry, setShells, wind } from './fur.js';
import { REST, poseCopy, poseLerp } from './anim.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), qS = Q(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), m1 = new THREE.Matrix4();
let SRC = null;
export function setBearSource(s, far) {
  SRC = s; const f = s.geo.bodyC = s.geo.bodyB.clone(); f.setIndex(new THREE.BufferAttribute(new Uint16Array(far), 1));
  s.geo.cast = shadowOnly(s.geo.bodyB); s.geo.castC = shadowOnly(f);
}
/** The same shape, sharing its vertices, that can be switched off for the picture and on for the shadow. */
function shadowOnly(g) { const o = new THREE.BufferGeometry(); o.index = g.index; for (const k in g.attributes) o.setAttribute(k, g.attributes[k]); return o; }
export const bearSource = () => SRC;
export const LOOKS = {
  blue: { body: '#8399ad', patch: '#9fb0bb', nose: '#75584a', len: .0215 },
  red: { body: '#b81015', patch: '#eccb93', nose: '#100c0b', len: .0180 },
  boss: { body: '#7d0a10', patch: '#c99a5c', nose: '#0c0908', len: .0195 },
  tan: { body: '#a97a45', patch: '#b3241f', nose: '#2a1b14', len: .0180 },
  cocoa: { body: '#b0131b', patch: '#d9a878', nose: '#100c0b', len: .0180, tan: '#6d4630', tanPad: '#d8b48a' },
  honey: { body: '#c21a14', patch: '#f0d39a', nose: '#100c0b', len: .0185, tan: '#cf9440', tanPad: '#8a4a26' },
  cream: { body: '#c0202a', patch: '#f3e2c4', nose: '#1a100e', len: .0185, tan: '#dcc7a0', tanPad: '#b98560' },
  slate: { body: '#a81018', patch: '#cfc3b0', nose: '#100c0b', len: .0180, tan: '#7d7a78', tanPad: '#d9cdbb' },
  rust: { body: '#b5160f', patch: '#e8b98a', nose: '#100c0b', len: .0180, tan: '#a4532a', tanPad: '#ecc9a0' },
  cub: { body: '#d02430', patch: '#f6dcb0', nose: '#1a100e', len: .0165, tan: '#d8b070', tanPad: '#7a4a2c' },
  soak: { body: '#7a2448', patch: '#5d8f96', nose: '#0f0c10', len: .0240, tan: '#8a6a4a', tanPad: '#4f8f95' },
  snow: { body: '#b3bcc9', patch: '#93a8c2', nose: '#39405a', len: .0200, tan: '#bcc5d2', tanPad: '#7fa6c6' },
  way: { body: '#5d4c46', patch: '#c9ab86', nose: '#120d0c', len: .0215, tan: '#a89684', tanPad: '#d6b48e' },
  sack: { body: '#a8181a', patch: '#d9a34a', nose: '#1a100e', len: .0150, tan: '#c79d5c', tanPad: '#8a5a30' },
  hunt: { body: '#54402f', patch: '#d8bb92', nose: '#120d0b', len: .0230, tan: '#9a7a56', tanPad: '#e0c49a' },
  straw: { body: '#8f5a1e', patch: '#e2b04a', nose: '#1a100a', len: .0255, tan: '#d2a452', tanPad: '#a8322a' },
  cap: { body: '#3b4452', patch: '#b8a288', nose: '#0d0b0c', len: .0225, tan: '#8f8a86', tanPad: '#d4bfa0' },
  lamp: { body: '#2c2f58', patch: '#c9a25a', nose: '#0d0b10', len: .0225, tan: '#8d7f74', tanPad: '#d9b66a' },
  nut: { body: '#5a1420', patch: '#e2b98a', nose: '#120b0a', len: .0165, tan: '#b98a5a', tanPad: '#e9cfa2' }
};
const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#060506', roughness: .16, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6 });
const feltMat = new THREE.MeshStandardMaterial({ color: '#0a0808', roughness: .85 });
const shadowMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
/** How far the last limb fell short of where it was sent, in character space. */
const short = V();
function ik(b1, b2, end, r1, r2, L1, L2, pq, pp, off, target, pole) {
  // two-bone solve in parent space; plush limbs may stretch a little
  const S = t1.copy(off), T = t2.copy(target).sub(pp).applyQuaternion(q1.copy(pq).invert()), P = t3.copy(pole).applyQuaternion(q1), D = T.sub(S); let d = D.length();
  const full = (L1 + L2) * .995, k = clamp(d / full, 1, 1.45), d0 = d; D.normalize(); d = Math.min(d, full * k); short.copy(D).multiplyScalar(d0 - d).applyQuaternion(pq); const a = L1 * k, b = L2 * k;
  const c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), s = Math.sqrt(1 - c * c); P.addScaledVector(D, -P.dot(D)).normalize();
  const u = t4.copy(D).multiplyScalar(c).addScaledVector(P, s); b1.quaternion.setFromUnitVectors(r1.dir, u);
  const f = t5.copy(D).multiplyScalar(d).addScaledVector(u, -a).normalize().applyQuaternion(q2.copy(b1.quaternion).invert());
  b2.quaternion.setFromUnitVectors(r2.dir, f); b2.position.copy(r1.off).multiplyScalar(k); end.position.copy(r2.off).multiplyScalar(k);
}
const UPV = V(0, 1, 0), XV = V(1, 0, 0);
const EYE_Y = .826, SC_POS = V(.205, -.005, .125), SC_Q = (() => { const y = V(.33, -.24, -.91).normalize(), z = V(0, 1, 0).addScaledVector(y, -y.y).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); })();
const rA = new THREE.Vector3(), rB = new THREE.Vector3(), rC = new THREE.Vector3(), rQ = new THREE.Quaternion(), rP = new THREE.Quaternion();
/** How far a thing reaches along its own axis below and above the paw, and how thick it is at the far end. Measured once. */
const hv = new THREE.Vector3(), hm = new THREE.Matrix4(), hi = new THREE.Matrix4(); function reachOf(o) {
  let e = o.userData.ext; if (e) return e; e = o.userData.ext = [0, 0, 0]; o.updateWorldMatrix(true, true); o.updateMatrix(); hi.copy(o.matrixWorld).invert().premultiply(o.matrix); const L = [];
  o.traverse(m => { const P = m.isMesh && m.geometry.attributes.position; if (!P) return; hm.multiplyMatrices(hi, m.matrixWorld); const st = Math.max(1, P.count >> 9); for (let i = 0; i < P.count; i += st) { hv.fromBufferAttribute(P, i).applyMatrix4(hm); L.push(hv.y, Math.max(Math.abs(hv.x), Math.abs(hv.z))); e[0] = Math.min(e[0], hv.y); e[1] = Math.max(e[1], hv.y); } });
  for (let i = 0; i < L.length; i += 2) if (L[i] > e[1] - .25) e[2] = Math.max(e[2], L[i + 1]); return e;
}
const BALLS = [['hips', .02, 0, .178], ['chest', .02, -.008, .158], ['head', .197, .034, .238]]; const TWICE = [...BALLS, ...BALLS.slice(1)], BRIM = [...BALLS, ['brim', .275, -.012, .30], ...BALLS.slice(1)], kA = new THREE.Vector3(), kB = new THREE.Vector3(), kC = new THREE.Vector3(), kD = new THREE.Vector3(), kN = new THREE.Vector3(), kQ = new THREE.Quaternion();
/** What a bear wears and holds, seen through: the same look with a fixed scatter of missing pixels. */
const thins = new WeakMap(); function thinMat(m) {
  let t = thins.get(m); if (t) return t; t = m.clone(); if (m.uniforms) t.uniforms = m.uniforms; const key = m.customProgramCacheKey();
  t.onBeforeCompile = (s, r) => { m.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/, 'void main(){ { ivec2 bp = ivec2(gl_FragCoord.xy) & 3; int bi = (bp.x ^ bp.y) * 4 + bp.y * 2; if ((float(bi & 15) + .5) / 16. > .22) discard; }'); }; t.customProgramCacheKey = () => key + 'thin'; thins.set(m, t); return t;
}
export class Bear {
  constructor(kind = 'red', { scale = 1, a2c = true, maxShells = 26 } = {}) {
    this.kind = kind; this.cloth = LOOKS[kind]; this.scale = scale; this.maxShells = maxShells; this.group = new THREE.Group(); this.group.alive = true; this.group.scale.setScalar(scale);
    this.pivot = new THREE.Group(); this.pivot.position.y = .4; this.inner = new THREE.Group(); this.inner.position.y = -.4; this.group.add(this.pivot); this.pivot.add(this.inner);
    const defs = SRC.head.bones, B = this.bones = {}, list = []; this.rest = {};
    for (const [n, p, pos] of defs) { const b = new THREE.Bone(); b.name = n; B[n] = b; list.push(b); this.rest[n] = V(...pos); b.position.copy(this.rest[n]); if (p) { b.position.sub(this.rest[p]); B[p].add(b); } b.userData.home = b.position.clone(); }
    this.inner.add(B.hips); this.group.updateMatrixWorld(true); this.skeleton = new THREE.Skeleton(list);
    this.mat = furMaterial(this.cloth, { a2c }); this.u = this.mat.userData.u;
    this.geoA = shellGeometry(SRC.geo.bodyA, maxShells + 1); this.geoB = shellGeometry(SRC.geo.bodyB, maxShells + 1); this.geoC = shellGeometry(SRC.geo.bodyC, 6);
    const mk = (g, m) => { const o = new THREE.SkinnedMesh(g, m); this.inner.add(o); o.updateMatrixWorld(true); o.bind(this.skeleton, o.matrixWorld); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 1.5); return o; };
    this.body = mk(this.geoA, this.mat); this.body.receiveShadow = true; this.shadow = mk(SRC.geo.cast, shadowMat); this.shadow.castShadow = true;
    this.shadow.onBeforeShadow = () => { this.shadow.geometry.drawRange.count = Infinity; }; this.shadow.onBeforeRender = () => { this.shadow.geometry.drawRange.count = this.bare ? Infinity : 0; };
    const face = this.face = new THREE.Group(); face.position.copy(this.rest.head).negate(); B.head.add(face); this.parts = {};
    for (const n of ['eyes', 'browAngry', 'browCalm', 'eyesClosed', 'mouthSmile', 'mouthFrown']) { const o = new THREE.Mesh(SRC.geo[n], n === 'eyes' ? eyeMat : feltMat); face.add(o); this.parts[n] = o; }
    this.setFace(kind === 'blue' ? 'hero' : 'angry');
    const dirOff = (a, b) => { const off = this.rest[b].clone().sub(this.rest[a]); return { off, len: off.length(), dir: off.clone().normalize() }; };
    this.seg = {}; for (const s of ['L', 'R']) { this.seg['a' + s] = [dirOff('arm' + s, 'fore' + s), dirOff('fore' + s, 'hand' + s)]; this.seg['l' + s] = [dirOff('thigh' + s, 'shin' + s), dirOff('shin' + s, 'foot' + s)]; }
    this.weapon = new THREE.Group(); this.inner.add(this.weapon); this.pose = poseCopy(REST); this.out = poseCopy(REST);
    this.spr = { earLx: new Spring(210, 9), earRx: new Spring(190, 9), earLz: new Spring(230, 9), earRz: new Spring(210, 9), hx: new Spring(150, 13), hz: new Spring(150, 13), sq: new Spring(260, 13), tail: new Spring(150, 7), lx: new Spring(90, 9), lz: new Spring(90, 9), ly: new Spring(90, 9),
      ix: new Spring(150, 8), iy: new Spring(130, 8), iz: new Spring(150, 8), nx: new Spring(110, 7), nz: new Spring(110, 7), px: new Spring(95, 7), pz: new Spring(95, 7), dt: new Spring(420, 13) };   // i: torso, n: neck, p: paws, all shoved by blows
    this.look = [0, 0]; this.blinkT = rand(1, 4); this.lid = 1; this.squint = 0; this.winceT = 0; this.vib = 0; this.cross = 0; this.brow = 0; this.scK = 0; this.scS = .1; this.cutI = 0;
    this.vel = V(); this.last = null; this.headScale = 1.12; this.tuck = 0; this.lod = 0; this.handR = V(); this.wq = Q(); this.breath = Math.random() * 9;
  }
  setFace(f) {
    const p = this.parts, on = { hero: ['eyes', 'browAngry', 'mouthSmile'], angry: ['eyes', 'browAngry', 'mouthFrown'], sad: ['eyes', 'browCalm', 'mouthFrown'], calm: ['eyes', 'browCalm', 'mouthSmile'], sleep: ['eyesClosed', 'browCalm', 'mouthSmile'], hurt: ['eyesClosed', 'browAngry', 'mouthFrown'] }[f];
    for (const k in p) p[k].visible = on.includes(k); this.faceName = f;
  }
  setLod(dist, q) {   // q: shells at close range
    if (dist > (q < 8 ? 7.5 : q < 15 ? 10 : 14) * this.scale) { if (this.body.geometry !== this.geoC) { this.body.geometry = this.geoC; this.shadow.geometry = SRC.geo.castC; } return setShells(this.geoC, q > 0 ? 4 : 0); } this.shadow.geometry = SRC.geo.cast;
    const n = Math.max(q > 0 ? 4 : 0, Math.min(this.maxShells, Math.max(q, 14), Math.round(q * clamp(1.25 - dist / 11, .28, 1) * (dist < 2.4 * this.scale ? 1.4 : 1)))), g = dist < 5.5 * this.scale ? this.geoA : this.geoB;
    if (this.body.geometry !== g) this.body.geometry = g; setShells(g, n);
  }
  /** Ears folded down and out, to sit under a brim. */
  tuckEars(a, k = 1) { this.tuck = a; this.bones.earL.scale.setScalar(k); this.bones.earR.scale.setScalar(k); }
  kick(x) { this.spr.sq.v += x; }
  /** A blow travelling along (wx, wz) in the world: the torso gives, the neck and paws whip after it. */
  impact(wx, wz, k, twist = 0) {
    const y = this.group.rotation.y, c = Math.cos(y), n = Math.sin(y), lx = wx * c - wz * n, lz = wx * n + wz * c, s = this.spr;
    s.ix.v += lz * 4.6 * k; s.iz.v -= lx * 4.6 * k; s.iy.v += twist * 4.2 * k; s.nx.v -= lz * 5.5 * k; s.nz.v += lx * 5.5 * k; s.px.v -= lx * 1.5 * k; s.pz.v -= lz * 1.5 * k; this.kick(-1.1 * k);
    const h = this.u.uHit.value, l = Math.hypot(lx, lz) || 1; h.set(-lx / l * .13, .40 + Math.random() * .16, -lz / l * .12, 0); s.dt.v += Math.min(2.2, 1.35 * k);   // the stuffing gives where it landed
  }
  /** Opens a slit in the fabric. x, y: where on the resting bear. ang: slope. len: half length. front: which side of the body. */
  slash(x, y, ang, len, front = true) { const i = this.cutI++ % 3; this.u.uCut.value[i].set(x, y, ang, len * (front ? 1 : -1)); this.u.uCutT.value.setComponent(i, .001); this.u.uCutN.value = 1; }
  mend(k) { const c = this.u.uCut.value; let any = 0; for (const v of c) { v.w *= k; if (Math.abs(v.w) < .01) v.w = 0; else any = 1; } this.u.uCutN.value = any; }
  /** Bare fabric without the fur shells, for the floor's reflection. */
  mirror(on) { this.bare = on; this.body.visible = !on; this.shadow.material = on ? (this.skinMat ??= furMaterial(this.cloth, { shells: false, a2c: false, share: this.u })) : shadowMat; }
  /** 1: solid. Lower lets you see past a bear standing between the camera and the fight. */
  fade(v) {
    this.u.uFade.value = v; const h = v > .55; if (this.face.visible !== h) this.face.visible = h; const w = v > .62 ? 0 : v > .16 ? 1 : 2; if (!w && !this.thinW) return; this.thinW = w;
    const f = o => { if (!o.isMesh || o === this.body || o === this.shadow) return; const u = o.userData; if (u.m0 && o.material === thinMat(u.m0)) { if (!w) { o.material = u.m0; u.m0 = null; } } else if (w && !Array.isArray(o.material)) { u.m0 = o.material; o.material = thinMat(o.material); } o.layers.set(w === 2 ? 31 : 0); };
    this.inner.traverse(f); for (const c of this.drape || []) f(c.mesh);
  }
  /** Writes this.pose to the skeleton and runs the plush secondary motion. */
  update(dt, time) {
    const p = this.pose, B = this.bones, R = this.rest, W = this.group; const s = this.spr;
    // -- secondary motion from world acceleration, in local axes
    if (!this.last) this.last = W.position.clone();
    if (dt > 0) {
      const v = t1.copy(W.position).sub(this.last).divideScalar(dt); this.last.copy(W.position); if (v.lengthSq() > 900) v.set(0, 0, 0);
      const c = Math.cos(-W.rotation.y), n = Math.sin(-W.rotation.y), lx = v.x * c + v.z * n, lz = -v.x * n + v.z * c, ax = lx - this.vel.x, az = lz - this.vel.z, ay = v.y - this.vel.y; this.vel.set(lx, v.y, lz);
      s.earLx.v += az * 2.6 + ay * 2; s.earRx.v += az * 2.4 + ay * 2.2; s.earLz.v += -ax * 2 - ay * 1.6; s.earRz.v += -ax * 2 + ay * 1.6; s.hx.v += -az * .75; s.hz.v += ax * .75; s.tail.v += ax * 3; s.sq.v += -ay * .16;
      s.lx.t = clamp(lx * .13, -.8, .8); s.lz.t = clamp(lz * .13, -.8, .8); s.ly.t = clamp(v.y * .13, -.8, .8);
      for (const k in s) s[k].step(dt);
      this.u.uLag.value.set(s.lx.x, s.ly.x, s.lz.x); this.u.uHit.value.w = clamp(s.dt.x, -.05, .075); this.u.uWind.value.set(wind.x * c + wind.z * n, wind.y, -wind.x * n + wind.z * c);
    }
    if (this.u.uCutN.value) { const c = this.u.uCutT.value; c.x += dt; c.y += dt; c.z += dt; }
    this.breath += dt; const br = Math.sin(this.breath * 2.3) * .5 + .5;
    const sq = clamp(p.sq[0] + s.sq.x, -.35, .35), sy = 1 + sq, sx = 1 / Math.sqrt(sy); this.inner.scale.set(sx, sy, sx);
    this.pivot.rotation.set(p.rt[0], p.rt[1], p.rt[2], 'YXZ');
    const E = (b, r, ax = 0, az = 0, ay = 0) => b.quaternion.setFromEuler(e1.set(r[0] + ax, r[1] + ay, r[2] + az, 'YXZ')), L = this.look, ix = clamp(s.ix.x, -.6, .6), iy = clamp(s.iy.x, -.6, .6), iz = clamp(s.iz.x, -.6, .6);
    this.pivot.position.x = this.vib; this.pivot.position.z = this.vib * .6;
    B.hips.position.set(R.hips.x + p.hp[0], R.hips.y + p.hp[1], R.hips.z + p.hp[2]); E(B.hips, p.hr, ix * .22, iz * .22); E(B.spine, p.sp, ix * .40, iz * .40, iy * .3); E(B.chest, p.ch, ix * .45 - .02 * br, iz * .45, iy * .6 + L[0] * .25); E(B.head, p.hd, clamp(s.hx.x, -.35, .35) + .015 * br + clamp(s.nx.x, -.6, .6) + L[1] + (this.tilt || 0) * .6, clamp(s.hz.x, -.35, .35) + clamp(s.nz.x, -.6, .6), L[0] * .75);
    B.chest.scale.setScalar(1 + .012 * br); B.head.scale.setScalar(this.headScale / (1 + .012 * br));
    B.earL.quaternion.setFromEuler(e1.set(clamp(s.earLx.x, -.7, .7) - this.cross * .38, 0, clamp(s.earLz.x, -.5, .5) - this.tuck - this.cross * .24 * (this.tuck ? 0 : 1))); B.earR.quaternion.setFromEuler(e1.set(clamp(s.earRx.x, -.7, .7) - this.cross * .38, 0, clamp(s.earRz.x, -.5, .5) + this.tuck + this.cross * .24 * (this.tuck ? 0 : 1))); B.tail.rotation.y = clamp(s.tail.x, -.6, .6);
    // -- chest and hip frames in character space
    const cq = q3.copy(B.hips.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion), hs = this._hs ??= V(), cp = this._cp ??= V(), HQ = this._hq ??= Q(), CQ = this._cq ??= Q(); CQ.copy(cq); HQ.copy(B.hips.quaternion);
    cp.copy(B.spine.userData.home).add(t1.copy(B.chest.userData.home).applyQuaternion(B.spine.quaternion)).applyQuaternion(HQ).add(B.hips.position); hs.copy(B.hips.position);
    // -- legs
    for (const [S, f, sg] of [['L', p.fl, 1], ['R', p.fr, -1]]) {
      const [l1, l2] = this.seg['l' + S], th = B['thigh' + S], sh = B['shin' + S], ft = B['foot' + S], tgt = t1.set(R['foot' + S].x + f[0], R['foot' + S].y + f[1], R['foot' + S].z + f[2]); const T = (this._t ??= V()).copy(tgt), W = this.slp, own = f[1] - (W ? W[sg > 0 ? 0 : 1] : 0), pt = clamp(f[3] - (W ? W[sg > 0 ? 2 : 3] : 0), -1.5, 1.5), up = (pt > 0 ? .074 : -.034) * Math.sin(pt) - own; if (up > 0 && own > -.03) T.y += up * clamp(1 - (Math.abs(p.rt[0]) + Math.abs(p.rt[2])) * 8);   // up on its toes, not through the floor
      ik(th, sh, ft, l1, l2, l1.len, l2.len, HQ, hs, th.userData.home, T, (this._p ??= V()).set(sg * .25, .1, 1));
      if (sg > 0 && this.scab) { (this._knee ??= V()).copy(t1.copy(l1.dir).multiplyScalar(l1.len).applyQuaternion(th.quaternion).applyQuaternion(HQ)).add(t2.copy(th.userData.home).applyQuaternion(HQ)).add(hs); (this._hipj ??= V()).copy(t2).add(hs); (this._ank ??= V()).copy(T); }
      ft.quaternion.copy(q1.copy(HQ).multiply(th.quaternion).multiply(sh.quaternion).invert()).multiply(q2.setFromEuler(e1.set(f[3], f[4] ?? 0, 0, 'YXZ')));
    }
    if (this.scab) { this.hrY = p.hr[1]; this.rides(dt, HQ, hs, s); }
    // -- weapon frame
    const d = (this._d ??= V()).set(...p.sd).normalize(), ed = (this._e ??= V()).set(...p.se); ed.addScaledVector(d, -ed.dot(d)); if (ed.lengthSq() < 1e-5) ed.set(0, 0, 1).addScaledVector(d, -d.z); ed.normalize(); const wx = clamp(s.px.x, -.22, .22), wz = clamp(s.pz.x, -.22, .22); this.handR.set(p.rh[0] + wx, p.rh[1], p.rh[2] + wz); const tl = this.tilt || 0, tilt = v => { if (tl) { v.y -= .70; v.applyAxisAngle(XV, tl); v.y += .70; } return v; }; tilt(this.handR); this.clear(this.weapon, this.handR, d, -1, dt, this.dR ??= V()); ed.addScaledVector(d, -ed.dot(d)); if (ed.lengthSq() < 1e-5) ed.set(0, 0, 1).addScaledVector(d, -d.z); ed.normalize(); m1.makeBasis((this._x ??= V()).crossVectors(d, ed), d, ed); this.wq.setFromRotationMatrix(m1);
    if (this.scab && (this.scK > .001 || this.scH > .001)) { const S = this.scab, ax = t1.copy(UPV).applyQuaternion(S.quaternion), at = t2.copy(S.position).addScaledVector(ax, -.1 - this.scS); this.handR.lerp(at, this.scH ?? this.scK); this.wq.slerp(S.quaternion, this.scK); d.copy(UPV).applyQuaternion(this.wq); }
    const [ar1, ar2] = this.seg.aR, [al1, al2] = this.seg.aL, pole = (this._p ??= V());
    const up_ = y => smooth(.70, .98, y); let ue = up_(this.handR.y); ik(B.armR, B.foreR, B.handR, ar1, ar2, ar1.len, ar2.len + .045, CQ, cp, B.armR.userData.home, this.handR, pole.set(-.65 - .5 * ue, -.75 + .7 * ue, -.35 + .5 * ue)); this.handR.sub(short);   // whatever is held stays in the paw
    if (this.scab && !this.scIn && this.scK > .001) {   // and points into the mouth of the scabbard, however short the arm
      const S = this.scab, m = t1.copy(S.position).sub(this.handR), L = this.scL = m.length(), k = this.scK * clamp((this.scS || 0) / .05); if (L > .06 && k > 0) { m.divideScalar(L); qS.setFromUnitVectors(t2.copy(UPV).applyQuaternion(S.quaternion), m).multiply(S.quaternion); this.wq.slerp(qS, k); d.copy(UPV).applyQuaternion(this.wq); }
    }
    const lh = (this._lh ??= V()).set(p.lh[0] + wx, p.lh[1], p.lh[2] + wz), g = p.lg[0]; tilt(lh); if (g > 0) lh.lerp(t1.copy(this.handR).addScaledVector(d, this.pole ? clamp(.27 - Math.max(0, this.handR.z) * .42, .09, .27) : this.gripOff ?? -.115), g);
    ik(B.armL, B.foreL, B.handL, al1, al2, al1.len, al2.len + .045, CQ, cp, B.armL.userData.home, lh, pole.set(.65 + .5 * (ue = up_(lh.y)), -.75 + .7 * ue, -.35 + .5 * ue)); lh.sub(short);
    this.weapon.position.copy(this.handR); this.weapon.quaternion.copy(this.wq);
    if (this.off) { const o = this.off, e = (this._o ??= V()).set(...p.ld).normalize(); if (tl) e.applyAxisAngle(XV, tl); if (!this.offFace) this.clear(o, lh, e, 1, dt, this.dL ??= V()); o.position.copy(lh); if (this.offFace) { const f = this._f ??= V(); f.set(-e.z, 0, e.x); m1.lookAt(t1.copy(e), t2.set(0, 0, 0), UPV); o.quaternion.setFromRotationMatrix(m1); } else o.quaternion.setFromUnitVectors(UPV, e); }
    if (this.blades) { const k = p.op[0]; this.blades[0].rotation.x = k; this.blades[1].rotation.x = -k; }
    // -- face: blinks, a squint for effort, eyes screwed shut on a blow
    if (this.parts.eyes.visible) { this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = Math.random() < .2 ? .24 : rand(1.6, 5); this.winceT -= dt; const c = this.blinkT < .13 ? Math.abs(this.blinkT / .065 - 1) : 1, o = this.winceT > 0 ? .12 : c * (1 - this.squint * .38); this.lid = dt > 0 ? damp(this.lid, o, 45, dt) : this.lid ?? 1; const e = this.parts.eyes; e.scale.y = Math.max(.08, this.lid); e.position.y = EYE_Y * (1 - e.scale.y); const w = this.winceT > 0 ? 1 : this.squint * .5; for (const n of ['browAngry', 'browCalm']) this.parts[n].position.y = -.012 * w + (n === 'browAngry' ? this.brow : 0); } if (this.brow > 0) this.brow = Math.max(0, this.brow - dt * .55);
  }
  /** The scabbard: its mouth stays on the hip, and the rest of it swings clear of the leg and the floor. */
  rides(dt, HQ, hs, s) {
    const S = this.scab, sw = Math.sin(this.breath * 2.3) * .01 + clamp(s.tail.x, -.5, .5) * .25, tk = this.tuckS = dt > 0 ? damp(this.tuckS || 0, this.tuckT || 0, 9, dt) : this.tuckT || 0;
    S.position.copy(SC_POS); const spare = this.spareK = damp(this.spareK || 0, this.spare ? 1 : 0, 8, dt); S.position.x += .03 * tk + .055 * spare; S.position.z -= .13 * tk + .10 * spare; S.position.y += .03 * spare; S.position.applyQuaternion(HQ).add(hs); S.quaternion.copy(HQ).multiply(q2.setFromEuler(e1.set(tk * -.30, sw - tk * .15, clamp(-s.lz.x, -.4, .4) * .25, 'YXZ'))).multiply(SC_Q);
    const back = Math.min(0, this.hrY || 0); if (back) S.quaternion.premultiply(q2.setFromAxisAngle(UPV, -.6 * back));   // hips wound up to the right leave it trailing
    const sheathed = this.scIn, d = kD.copy(UPV).applyQuaternion(S.quaternion), d0 = kA.copy(d), out = kN.set(.9, .25, 0).applyQuaternion(HQ);
    if (this._knee) for (let n = 0; n < 3; n++) for (const [A, C, r] of [[this._hipj, this._knee, .128], [this._knee, this._ank, .112]]) {   // the nearest the two come to each other
      kB.copy(C).sub(A); const w = kC.copy(S.position).sub(A), a = kB.dot(kB), b = kB.dot(d), c = kB.dot(w), e = d.dot(w), D = a - b * b; let u = D > 1e-6 ? clamp((c - b * e) / D) : 0, v = clamp(b * u - e, sheathed ? -.28 : .06, .80); if (v < .06 && v > -.06) v = v < 0 ? -.06 : .06; u = clamp((c + b * v) / a); const g = w.addScaledVector(d, v).addScaledVector(kB, -u), l = g.length(); if (l >= r) continue;
      g.addScaledVector(out, .12); g.addScaledVector(d, -g.dot(d)).normalize(); d.addScaledVector(g, Math.sign(v) * Math.min(.9, (r - l) / Math.max(Math.abs(v), .16))).normalize();
    }
    if (this.floor !== undefined) { const W = this.group.position, G = this.scale, I = this.inner.scale; kQ.copy(this.pivot.quaternion).invert(); const n = kC.set(0, 1, 0).applyQuaternion(kQ), h = S.position, y = W.y + G * (.4 + n.x * h.x * I.x + n.y * (h.y * I.y - .4) + n.z * h.z * I.z) - this.floor, k = clamp((.035 * G - y) / (G * .82), -.98, .8), q = n.dot(d); if (q < k) { kB.copy(d).addScaledVector(n, -q); if (kB.lengthSq() < .003) kB.copy(out).addScaledVector(n, -n.dot(out)); d.copy(n).multiplyScalar(k).addScaledVector(kB.normalize(), Math.sqrt(1 - k * k)).normalize(); } }
    const f = this.scF ??= V(); kB.copy(d).sub(d0); if (dt > 0) f.lerp(kB, 1 - Math.exp(-26 * dt)); else f.copy(kB); if (f.lengthSq() > 1e-6) { d.copy(d0).add(f).normalize(); S.quaternion.premultiply(q2.setFromUnitVectors(d0, d)); }
  }
  /** Turns whatever is held at the wrist, so that it goes round its owner and not through, and lies on the floor and not in it. h: the paw, d: which way it points (changed in place), o: the turn so far, eased. */
  clear(root, h, d, side, dt, o) {
    if (!root.visible) return; let lo = 0, up = 0, th = 0; for (const c of root.children) if (c.visible) { const e = reachOf(c); lo = Math.min(lo, e[0]); if (e[1] > up) { up = e[1]; th = e[2]; } } const small = up < .3;
    const B = this.bones, s = kD.copy(d); kC.copy(this._cp); kQ.copy(this._cq);   // the chest, already placed
    for (const [n, y, z, R0] of this.brim ? BRIM : TWICE) {
      const c = kA; if (n === 'head' || n === 'brim') c.copy(B.head.userData.home).applyQuaternion(kQ).add(kC).add(kB.set(0, y, z).applyQuaternion(B.head.quaternion).applyQuaternion(kQ)); else if (n === 'chest') c.set(0, y, z).applyQuaternion(kQ).add(kC); else c.set(0, y, z).applyQuaternion(this._hq).add(this._hs);
      c.sub(h); let D = c.length(), R = R0; c.divideScalar(D || 1); if (n === 'head' && D < R + .012) { h.addScaledVector(c, D - R - .012); D = R + .012; } else if (side < 0 && !this.paired && !small && n !== 'brim' && n !== 'head' && D < R + .028) { h.addScaledVector(c, D - R - .028); D = R + .028; } if (small) continue;
      for (const g of lo < (n === 'head' ? -.25 : -.13) && n !== 'brim' && !(this.cutting && n !== 'head') ? [1, -1] : [1]) { const L = g > 0 ? up : -lo, a = s.dot(c) * g; if (g > 0 && a * D > up - .24) R = R0 + th * .7; const m = Math.min(1, R / Math.max(D, .01)), k = Math.sqrt(1 - m * m); if (a <= k || L < D - R + .01) continue;   // k: the cosine of the angle that just clears it
        kB.copy(s).multiplyScalar(g).addScaledVector(c, -a).add(kN.set(side * .10, .06, 0)); kB.addScaledVector(c, -kB.dot(c)).normalize(); s.copy(c).multiplyScalar(k).addScaledVector(kB, m).multiplyScalar(g).normalize(); }
    }
    if (small) return; s.sub(d); const back = d.z < .15; if (this.cutting && !back) s.set(0, 0, 0); if (s.length() > .95) s.setLength(.95); if (dt > 0) o.lerp(s, 1 - Math.exp(-(back ? 60 : this.paired ? 13 : 20) * dt)); else o.copy(s); d.add(o).normalize();
    if (this.floor === undefined || this.stab) return; const W = this.group.position, S = this.scale, I = this.inner.scale; kQ.copy(this.pivot.quaternion).invert(); const n = kN.set(0, 1, 0).applyQuaternion(kQ), hh = W.y + S * (.4 + n.x * h.x * I.x + n.y * (h.y * I.y - .4) + n.z * h.z * I.z) - this.floor, dn = n.dot(d);
    const need = th * S + .012, tip = hh + S * up * dn; if (tip >= need) return; const k = clamp((need - hh) / (S * up), -.98, .55); if (dn >= k) return; kB.copy(d).addScaledVector(n, -dn); if (kB.lengthSq() < .003) kB.set(side * .3, 0, 1).addScaledVector(n, -n.z); kB.normalize(); d.copy(n).multiplyScalar(k).addScaledVector(kB, Math.sqrt(1 - k * k)).normalize();
  }
  /** World position of a point on the weapon axis. */
  tipL(out, y) { return out.set(0, y, 0).applyMatrix4(this.off.matrixWorld); }
  /** Something for the left paw: points along the pose's ld, or faces along it when flat like a shield. */
  hold(o, flat = false) { if (!this.off) { this.off = new THREE.Group(); this.inner.add(this.off); } this.offFace = flat; this.off.add(o); return o; }
  /** Turns the weapon at the wrist so its tip rests on the floor and does not go through it. */
  rest_(y, floor) {
    const W = this.weapon, g = W.getWorldPosition(rA), t = this.tip(rB, y).sub(g), L = t.length(); if (t.y + g.y >= floor || L < .01) return; let h = Math.hypot(t.x, t.z); if (h < .02) { t.x = Math.sin(this.group.rotation.y) * .02; t.z = Math.cos(this.group.rotation.y) * .02; h = .02; } const d = Math.asin(Math.max(-1, Math.min(1, (floor - g.y) / L))) - Math.atan2(t.y, h);
    rC.set(-t.z / h, 0, t.x / h); rQ.setFromAxisAngle(rC, d); W.parent.getWorldQuaternion(rP); W.quaternion.premultiply(rP).premultiply(rQ).premultiply(rP.invert()); W.updateMatrixWorld(true);
  }
  tip(out, y) { return out.set(0, y, 0).applyMatrix4(this.weapon.matrixWorld); }
  dispose() { this.skinMat?.dispose(); this.mat.dispose(); this.geoA.dispose(); this.geoB.dispose(); this.geoC.dispose(); this.skeleton.dispose(); this.group.removeFromParent(); }
}
