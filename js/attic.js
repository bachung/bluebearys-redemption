// The attic: moonlight that comes and goes with the clouds, and bears who have taught themselves to fly on folded paper.
import * as THREE from 'three';
import { clamp, damp, lerp, angDiff, rand, smooth } from './util.js';
import { TYPES, BLUE, fwd, yawTo, dist } from './game.js';
import { Dyed } from './foes2.js';
import { beamM, poolM } from './twists.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), f1 = V(), f2 = V(), f3 = V(), UP = V(0, 1, 0), DOWN = V(0, -1, 0), FL = 5;
/** Where the moon gets in: glass, floor, radius, and where in its clouds each one starts. */
const BEAMS = [[[3, 14, -55.2], [3, -52.6], 2.3, 0], [[13.5, 14, -40.8], [13.5, -44.2], 2.2, 2.3], [[20, 14, -55.2], [20, -51.8], 2.3, 4.1], [[27.5, 14, -40.8], [27.0, -44.6], 2.2, 1.2], [[37, 14, -55.2], [36.6, -51.0], 2.3, 3.2], [[45.4, 12.4, -48], [32.2, -47.4], 2.7, 5.2]];
TYPES.pilot = { ...TYPES.brawler, kind: ['red', 'honey', 'cocoa', 'rust', 'slate', 'cream'], hp: 58, gd: 36, weak: 'ribbon', moves: ['swipe', 'lunge', 'swipe'], scale: .92, eye: 12.5, frail: true };
/** A dart folded from a page of somebody's homework. */
let paperG, paperM; export function dart() {
  if (!paperG) { const P = [], C = [], a = new THREE.Color('#f4ecda'), b = new THREE.Color('#d9cfb8'), c = new THREE.Color('#5b86c4'), T = (p, q, r, k) => { P.push(...p, ...q, ...r); for (let i = 0; i < 3; i++) C.push(k.r, k.g, k.b); }; for (const s of [-1, 1]) { T([0, .10, 1.35], [s * .95, .22, -1.0], [s * .10, .12, -1.0], a); T([0, .10, 1.35], [s * .10, .12, -1.0], [0, -.42, -1.0], b); for (let i = 0; i < 4; i++) { const z = .2 - i * .32, w = (1.35 - z) / 2.35 * .95; T([s * .16, .137 + .0 * i, z], [s * w * .86, .137 + w * .09, z], [s * w * .86, .137 + w * .09, z - .03], c); } } paperG = new THREE.BufferGeometry(); paperG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); paperG.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); paperG.computeVertexNormals(); paperM = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .92, emissive: '#c9d3e6', emissiveIntensity: .10 }); }
  const o = new THREE.Mesh(paperG, paperM); o.castShadow = true; o.scale.setScalar(1.12); return o;
}
// ------------------------------------------------------------------ flying
Object.assign(Dyed.prototype, {
  /** Off the end of the runway. */
  takeOff(i) { const h = this.home, plane = dart(); this.g.scene.add(plane); this.fly = { a: i * 2.6 + rand(.4), R: 7.4 - i * 1.3, H: 3.7 + i * .5, dir: i % 2 ? -1 : 1, c: V(this.sq?.at.x ?? h.x, FL, this.sq?.at.z ?? h.z), ph: 'glide', t: 0, cd: rand(2.5, 4), bank: 0, nose: 0, plane, at: V() }; this.ride = true; this.fell = false; this.st = 'fly'; this.anim.play('sit', { fade: 0 }); const F = this.fly; (this.g.ties ??= []).push(F.tie = { mine: true, at: F.at, r: 12.5, label: 'Pull it down', pull: () => this.ditch(true), off: () => this.fly !== F || this.dead || !this.g.foes.includes(this) }); this.pose_(0); return this; },
  pose_(dt) {
    const F = this.fly, p = this.pos; if (F.ph === 'glide') { p.x = F.c.x + Math.sin(F.a) * F.R; p.z = F.c.z + Math.cos(F.a) * F.R; } const g = this.g.field.ground(p.x, p.z, FL + 2); this.gy = g === -Infinity ? FL : Math.max(FL, g); p.y = this.gy + this.y; const S = this.bear.scale; F.plane.position.set(p.x, p.y + .05 * S, p.z); F.plane.rotation.set(F.nose, this.yaw, F.bank, 'YXZ'); F.at.copy(p).y += .4;
  },
  /** Out of the sky, by whatever means. */
  ditch(yank) { const F = this.fly, G = this.g; if (!F) return; this.fly = null; G.scene.attach(F.plane); G.props.push({ o: F.plane, v: V(rand(-2, 2), 3, rand(-2, 2)), w: V(rand(-5, 5), 3, rand(-5, 5)), t: 0 }); this.ride = false; this.fell = true; this.vy = yank ? -3 : 1.5; this.paper = true; this.lx = this.pos.x; this.lz = this.pos.z; this.token = false; const cool = this.calm; this.calm = false; this.aw = 1; this.y = Math.max(this.y, .06); this.blindT = 3.4; this.mode2('dazed', 'knock', { fade: .06 }); this.bear.setFace('hurt'); G.audio.play('yelp'); G.audio.play('rip', .6); f1.copy(this.pos).y += .5; G.fx.litter(f1, UP, 16); G.fx.fluff(f1, UP, 10); if (!cool) G.camp?.(this); else G.noise(this.pos, 6, .6); if (yank) { const P = G.player, k = clamp(dist(P.pos, this.pos) - 1.6, 0, 6) * 1.6; this.kb.copy(fwd(yawTo(this.pos, P.pos), f2)).multiplyScalar(k); } },
  flight(dt) {
    const G = this.g, P = G.player, F = this.fly, p = this.pos; this.t += dt; F.t += dt; this.barT -= dt; this.blindT = 0; this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); this.bear.u.uGlow.value.multiplyScalar(Math.exp(-3.2 * dt)); const d = dist(p, P.pos), y0 = this.yaw;
    if (this.calm) { if ((this.eyeT = (this.eyeT || 0) - dt) <= 0 && !G.sf) { this.eyeT = .09; const v = this.sight(); this.vis = v; this.aw = clamp(this.aw + (v > 0 ? .09 * (v * v * 3.4 + .45) * G.D2.spot : -.03)); if (v > 0) this.last = P.pos.clone(); if (this.aw >= 1) this.alarm(); } if (this.sq?.alert && d < 16 && (this.joinT = (this.joinT || 0) + dt) > 1.2) this.alarm(true); }
    const hot = !this.calm; if (F.ph === 'glide') {
      // once it is after you it swings from side to side in front of the camera and never goes round behind it; turn away and it hurries back into view
      const rel = angDiff(G.cam.head, F.a); if (hot && Math.abs(rel) > .62) F.dir = -Math.sign(rel); const sp = hot ? 4.8 * (Math.abs(rel) > 1 ? 2 : 1) : 3.3, w = sp / F.R; F.w = damp(F.w ?? w * F.dir, w * F.dir, hot ? 3 : 8, dt); F.a += F.w * dt; const turn = clamp(F.w / w, -1, 1); this.yaw += angDiff(this.yaw, F.a + (F.w < 0 ? -PI2 : PI2)) * (1 - Math.exp(-6 * dt)); F.bank = damp(F.bank, -.38 * turn - (hot ? .5 * F.dir * (1 - Math.abs(turn)) : 0), 4, dt);
      f3.copy(p).y += .4; f3.project(G.lens); F.seen = f3.z < 1 && Math.abs(f3.x) < .8 && f3.y < .9 && f3.y > -.9 ? (F.seen || 0) + dt : 0; F.nose = damp(F.nose, Math.sin(this.t * 1.3) * .06, 3, dt); const H = hot ? 2.35 : F.H; this.y = damp(this.y, H + FL - this.gy + Math.sin(this.t * 1.3 + F.R) * .16, 1.7, dt);
      if (hot) { const q = 1 - Math.exp(-1.1 * dt); F.c.x += (clamp(P.pos.x, 2, 40) - F.c.x) * q; F.c.z += (clamp(P.pos.z, -56, -40) - F.c.z) * q; F.R = damp(F.R, 6.2, 1, dt); F.cd -= dt; this.farT = P.pos.y < FL - .5 || d > 22 ? (this.farT || 0) + dt : 0; if (this.farT > 5) { this.calm = true; this.aw = .3; this.wary = true; F.c.set(this.sq?.at.x ?? 31, FL, this.sq?.at.z ?? -48); F.R = 6.6; this.bear.setFace('calm'); this.farT = 0; } else if (F.cd <= 0 && this.farT === 0 && !P.dead && !G.sf && !G.midHeavy() && (G.swT || 0) < G.time && F.seen > .45 && (G.breath || 0) < .6 && d > 3.4 && Math.abs(P.gy - FL) < 2 && G.field.sees(p, p.y, P.pos, P.pos.y + .8) && !G.foes.some(e => e !== this && !e.dead && (e.st === 'attack' || (e.fly && e.fly.ph === 'dive')))) { F.ph = 'dive'; F.t = 0; F.told = this.hitP = false; F.a0 = p.clone(); F.aim = null; F.lost = 0; G.swT = G.time + 2.4; G.audio.play('rustle', 1.6, p); } }
      if (Math.random() < dt * .5) G.audio.play('rustle', clamp(.5 - d / 40));
    } else if (F.ph === 'dive') {
      const T0 = .86, T1 = .78, to = yawTo(p, P.pos); if (F.t < T0) { F.lost = G.onScreen(p) ? 0 : F.lost + dt; if (F.lost > .12) { F.ph = 'glide'; F.a = Math.atan2(p.x - F.c.x, p.z - F.c.z); F.R = clamp(dist(p, F.c), 4, 8); F.cd = 1.2; F.seen = 0; G.swT = G.time + .8; this.pose_(dt); return true; }   // you looked away: it thinks better of it
        this.yaw += angDiff(this.yaw, to) * (1 - Math.exp(-9 * dt)); F.bank = damp(F.bank, 0, 8, dt); F.nose = damp(F.nose, -.55, 6, dt); this.y += dt * .12; if (!F.told && F.t > .74) { F.told = true; this.glint('blue'); } }
      else {
        if (!F.aim) { F.a0 = p.clone(); const q = f1.copy(P.pos).addScaledVector(P.vel, .22), L = Math.max(.1, dist(p, q)); fwd(yawTo(p, q), f2); F.L = L; F.aim = p.clone().addScaledVector(f2, L * 2); this.yaw = Math.atan2(f2.x, f2.z); F.y0 = p.y; F.py = P.gy; G.audio.play('swing', 1.2); }
        const u = clamp((F.t - T0) / T1), k = 4 * (u - .5) ** 2; p.x = lerp(F.a0.x, F.aim.x, u); p.z = lerp(F.a0.z, F.aim.z, u); this.y = Math.max(.1, lerp(F.py + .34, F.y0, k) - this.gy); F.nose = lerp(.55, -.45, smooth(.2, .8, u)); if (Math.random() < dt * 30) G.fx.litter(f3.copy(p), UP, 1);
        if (!this.hitP && u > .22 && u < .72) { const e = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (e < .95 && Math.abs(p.y - P.pos.y) < 1.1) { this.hitP = true; this.mvN = 'lunge'; const r = P.hurt(15, this, { knock: true, cls: 'blue', foe: this }); if (r === 'parry') { this.ditch(false); this.y = .5; this.vy = 1; this.blindT = 4.4; this.kb.copy(fwd(yawTo(P.pos, p), f1)).multiplyScalar(3.5); return true; } } }
        if (G.field.solid(p.x, p.z, .3, p.y + .2, p.y + .8)) { this.ditch(false); G.audio.play('thud'); return true; }
        if (u >= 1) { F.ph = 'rise'; F.t = 0; F.a = G.cam.head + (angDiff(G.cam.head, yawTo(F.c, p)) < 0 ? -.6 : .6); }   // back up and round to where you can see it
      }
    } else { const u = clamp(F.t / 1.3), q = f1.set(F.c.x + Math.sin(F.a) * F.R, 0, F.c.z + Math.cos(F.a) * F.R), y = yawTo(p, q); this.yaw += angDiff(this.yaw, y) * (1 - Math.exp(-4 * dt)); const L = dist(p, q); p.x += (q.x - p.x) / (L || 1) * Math.min(L, 8 * dt); p.z += (q.z - p.z) / (L || 1) * Math.min(L, 8 * dt); F.nose = damp(F.nose, -.2, 4, dt); this.y = damp(this.y, 2.35 + FL - this.gy, 2.2, dt); if (L < .5 || F.t > 3) { F.a = Math.atan2(p.x - F.c.x, p.z - F.c.z); F.R = clamp(dist(p, F.c), 4, 8); F.ph = 'glide'; F.cd = rand(3.4, 5.4); } }
    this.lookP = hot ? P : null; this.lookW = hot ? .8 : 0; this.easeK = 1; this.pose_(dt); if (this.anim.name !== 'sit') this.anim.play('sit', { fade: .2 }); this.post(dt); this.pose_(dt); return true;
  }
});
const PI2 = Math.PI / 2;
{ const w = (n, f) => { const o = Dyed.prototype[n]; Dyed.prototype[n] = f(o); };
  w('mind', o => function (dt) { if (this.fly && !this.dead) return this.flight(dt); return o.call(this, dt); });
  w('hurt', o => function (d, from, x) { if (this.fly) { this.ditch(false); this.g.hud.tip('Down it comes', 1.6); } return o.call(this, d, from, x); });
  w('alarm', o => function (q) { if (!this.fly) return o.call(this, q); if (!this.calm || this.dead) return; this.calm = false; this.aw = 1; this.bear.setFace('angry'); this.fly.cd = rand(1.4, 2.6); if (!q) { this.g.audio.play('alert'); this.g.spotted?.(this); this.g.callout(this); } this.g.camp?.(this); });
  w('noise', o => function (...a) { if (this.fly) { this.aw = Math.max(this.aw, .3); return; } return o.apply(this, a); });
  w('mode2', o => function (s, ...a) { if (this.fly && s !== 'fly') { if (s === 'dazed') { this.ditch(false); } return; } return o.call(this, s, ...a); });
  w('land', o => function (v) { if (this.paper) { this.paper = false; const G = this.g; G.audio.play('flump'); G.fx.dust(this.pos, 16, 1.1); G.fx.litter(f1.copy(this.pos).lift(.3), UP, 10); if (this.st === 'dazed') this.anim.play('dazed', { fade: .2 }); return; } return o.call(this, v); });
  w('dispose', o => function () { if (this.fly) { this.fly.plane.removeFromParent(); this.fly = null; } return o.call(this); }); }
// ------------------------------------------------------------------ moonlight
export const Attic = {
  beamsUp() {
    this.beams = BEAMS.map(([g, f, r, ph]) => { const b = beamM(.35), q = poolM(), at = V(...g), to = V(f[0], FL, f[1]), cone = new THREE.Mesh(new THREE.CylinderGeometry(.62, 1, 1, 36, 6, true).translate(0, -.5, 0), b), pool = new THREE.Mesh(new THREE.CircleGeometry(1, 44).rotateX(-1.571), q); b.uniforms.uC.value.setRGB(.34, .50, .88); q.uniforms.uC.value.setRGB(.42, .60, 1.0); for (const m of [cone, pool]) { m.frustumCulled = false; m.renderOrder = 4; this.scene.add(m); } const w = f1.copy(to).sub(at), L = w.length(); cone.position.copy(at); cone.quaternion.setFromUnitVectors(DOWN, w.divideScalar(L)); cone.scale.set(r, L, r); pool.position.set(to.x, FL + .045, to.z); pool.scale.set(r, 1, r); return { at, to, r, ph, b, q, cone, pool, k: 1 }; });
    this.open.beam = p => this.moonAt(p);
  },
  /** How much moon falls on a place, 0 to 1. */
  moonAt(p) { let m = 0; if (p.y > FL + 4 || p.y < FL - 1) return 0; for (const o of this.beams || []) { const d = Math.hypot(p.x - o.to.x, p.z - o.to.z); if (d < o.r) m = Math.max(m, o.k * smooth(0, .5, o.r - d)); } return m; },
  moonTick(dt) {
    const P = this.player; P.moon = 0; if (!this.beams) return; const n = this.open.where(P.pos.x, P.pos.z), on = n === 'attic' || dist(P.pos, { x: 30.6, z: -31 }) < 8 || dist(P.pos, { x: -7, z: -42 }) < 14; this.skyT = (this.skyT || 0) + dt; for (const o of this.beams) { o.cone.visible = o.pool.visible = on && o.k > .02; const c = Math.sin(this.skyT * .30 + o.ph) + .35 * Math.sin(this.skyT * .71 + o.ph * 2); o.k = smooth(-.45, .35, c); o.b.uniforms.uK.value = o.k * 1.25; o.q.uniforms.uK.value = o.k * 1.1; }
    if (n !== 'attic') return; P.moon = P.cover ? 0 : this.moonAt(P.pos); if (P.moon > .5 && !this.sv.flags.moon && this.foes.some(e => e.calm && !e.dead && dist(e.pos, P.pos) < 24)) { this.sv.flags.moon = 1; this.hud.tip('Moonlight shows you up. Wait for a cloud, or go round', 4.5); }
    if (!this.sv.flags.fly && this.peaceT > 2) for (const e of this.foes) if (e.fly && !e.dead && dist(e.pos, P.pos) < 15 && this.onScreen(e.pos)) { this.sv.flags.fly = 1; this.hud.tip('Paper planes. Shoot them, pull them down with yarn, or parry when they swoop', 6); break; }
  }
};
