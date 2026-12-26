// Combat rules. Characters live on the xz plane; yaw 0 faces +z.
import { Flow, reach } from './motion.js';
import { foldOf } from './react.js';
import * as THREE from 'three';
import { clamp, lerp, damp, dampAng, angDiff, rand, pick, smooth } from './util.js';
import { Bear } from './bear.js';
import { HERO, FOE, Animator, Feet } from './anim.js';
import { katana, scabbard, mallet, orb, BLADE } from './weapons.js';
import { Trail } from './fx.js';
import { collide, BOUNDS } from './world.js';
import { STEP, CLIMB } from './field.js';
import { sash, cape } from './outfit.js';
import { Turns } from './turns.js';
import { Pair, PAIRS, choose, touch } from './pairs.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a1 = V(), a2 = V(), a3 = V(), a4 = new THREE.Color(), WHITE = new THREE.Color(1, 1, 1), UP = V(0, 1, 0);
export const fwd = (yaw, out = V()) => out.set(Math.sin(yaw), 0, Math.cos(yaw)), yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// ------------------------------------------------------------------ rules
/** foe: damage dealt to Bluebeary. me/boss: damage Bluebeary deals. win: perfect parry window. chip: damage through a block. prov: blocked hits before a bear hits back.
 *  dg: how long a dodge protects, ev: perfect dodge window, evR: the same against red, where dodging is the answer. chase: how far a bear follows a dodge made too early.
 *  gap: least time between blows of two different bears. beat: pause after a bear has had its turn. spent: how long it stands open afterwards. brace: how much a light cut does to a bear in mid-swing. */
export const DIFF = {
  normal: { foe: 1, me: 1, boss: 1, win: .22, dg: .24, ev: .15, evR: .23, chase: 1.2, chip: .12, tempo: .94, cool: [.7, 1.7], chain: .40, prov: 3, duel: .52, orb: 4, rest: 25, crowd: 2, gap: .85, beat: .5, spent: .9, brace: .6 },
  lethal: { foe: 2.7, me: 2.3, boss: 1.55, win: .16, dg: .20, ev: .11, evR: .20, chase: 1.7, chip: .10, tempo: 1.07, cool: [.25, .9], chain: .70, prov: 2, duel: .38, orb: 2.5, rest: 30, crowd: 2, gap: .62, beat: .1, spent: .6, brace: .35 }
};
/** Each stance opens one kind of bear quickly and has its own light combo, heavy and perk. at: the wave that teaches it. */
export const STANCE = {
  needle: { name: 'Needle', vs: 'brawlers', at: 0, say: 'Fast, straight cuts and the easiest perfect parry.', chain: ['l1', 'l2', 'n3', 'n4'], heavy: 'thrust', col: [.08, .62, 1.0], tr: [.10, .75, 1.5] },
  thimble: { name: 'Thimble', vs: 'mallets', at: 2, say: 'Slow, crushing blows. Blocking costs half as much thread.', chain: ['t1', 't2', 't3'], heavy: 'heavy', col: [1.0, .46, .07], tr: [1.5, .72, .14] },
  ribbon: { name: 'Ribbon', vs: 'throwers', at: 1, say: 'Wide cuts that catch everyone around you, on quicker feet.', chain: ['r1', 'r2', 'r3'], heavy: 'whirl', col: [.10, .92, .40], tr: [.16, 1.3, .55] }
};
export const STANCES = Object.keys(STANCE);
/** The other weapons fight as stances of their own. as: which guard they open best. */
Object.assign(STANCE, {
  twin: { name: 'Twin needles', as: 'needle', arm: true, vs: 'brawlers', at: 99, say: 'Quick, light and quiet. Counters come easily, guards do not.', chain: ['d1', 'd2', 'd3', 'd1', 'd2', 'd4'], heavy: 'twinH', col: [.62, .20, 1.0], tr: [.80, .26, 1.6] },
  snip: { name: 'Scissors', as: 'thimble', arm: true, vs: 'shields and mallets', at: 99, say: 'Slow and enormous. Every blow eats guards, and nothing small can stop a swing.', chain: ['s1', 's2', 's3'], heavy: 'snipH', col: [.06, .86, .80], tr: [.10, 1.25, 1.15] }
});
/** Lights cut health, heavies cut posture: until a guard is broken a heavy only deals this share of its damage. */
const HEAVY_CHIP = .15;
/** One heavy spends itself on the bears it passes through: full force on the first, much less on each one after. */
const CLEAVE = [1, .6, .35, .25], cleave = n => CLEAVE[Math.min(n, CLEAVE.length - 1)];
export const ATK = {   // active window, damage, guard damage, half-arc, reach, cancel time, knock-back, lunge window, longest lunge
  l1: { on: [.10, .20], dmg: 12, gd: 6, arc: 1.25, reach: 1.32, cut: .29, kb: 1.6, lun: [.05, .16], max: 2.0, charge: 5 },
  l2: { on: [.105, .21], dmg: 12, gd: 6, arc: 1.35, reach: 1.32, cut: .29, kb: 1.6, lun: [.05, .16], max: 2.0, charge: 5 },
  n3: { on: [.095, .17], dmg: 11, gd: 6, arc: .6, reach: 1.58, cut: .26, kb: 1.4, lun: [.04, .13], max: 2.2, charge: 5 },
  n4: { clip: 'thrust', on: [.205, .29], dmg: 24, gd: 16, arc: .62, reach: 1.72, cut: .46, kb: 4, lun: [.13, .25], max: 2.4, charge: 8 },
  t1: { on: [.20, .275], dmg: 17, gd: 11, arc: .85, reach: 1.40, cut: .44, kb: 2.4, lun: [.08, .23], max: 1.6, charge: 6 },
  t2: { on: [.195, .275], dmg: 17, gd: 11, arc: 1.0, reach: 1.40, cut: .44, kb: 2.4, lun: [.08, .23], max: 1.6, charge: 6 },
  r1: { on: [.095, .22], dmg: 9, gd: 6, arc: 2.0, reach: 1.52, cut: .29, kb: 1.4, lun: [.05, .16], max: 1.9, charge: 4 },
  r2: { clip: 'l2', on: [.10, .22], dmg: 9, gd: 6, arc: 2.0, reach: 1.52, cut: .29, kb: 1.4, lun: [.05, .16], max: 1.9, charge: 4 },
  r3: { clip: 'l3', on: [.16, .40], dmg: 14, gd: 12, arc: 3.2, reach: 1.62, cut: .44, kb: 2.4, lun: [.10, .32], max: 1.9, charge: 6 },
  t3: { clip: 'l4', on: [.33, .42], dmg: 28, gd: 22, arc: 1.1, reach: 1.45, cut: .58, kb: 5, lun: [.12, .36], max: 1.7, launch: true, slam: true, charge: 9 },
  thrust: { on: [.205, .29], dmg: 22, gd: 36, arc: .62, reach: 1.72, cut: .58, kb: 4.5, lun: [.13, .25], max: 2.5, heavy: true, charge: 5 },
  heavy: { on: [.37, .46], dmg: 30, gd: 52, arc: 1.2, reach: 1.6, cut: .76, kb: 6, lun: [.10, .40], max: 2.2, heavy: true, launch: true, slam: true, charge: 6 },
  whirl: { on: [.21, .50], dmg: 18, gd: 26, arc: 3.2, reach: 1.62, cut: .74, kb: 4, lun: [.13, .48], max: 3.3, heavy: true, charge: 5 },
  d1: { on: [.075, .15], dmg: 8, gd: 4, arc: .85, reach: 1.22, cut: .20, kb: 1.0, lun: [.03, .11], max: 2.2, charge: 3 },
  d2: { on: [.075, .15], dmg: 8, gd: 4, arc: .85, reach: 1.22, cut: .20, kb: 1.0, lun: [.03, .11], max: 2.0, charge: 3 },
  d3: { on: [.115, .20], dmg: 13, gd: 7, arc: 1.7, reach: 1.26, cut: .29, kb: 1.8, lun: [.05, .14], max: 1.9, charge: 4 },
  d4: { on: [.17, .42], dmg: 18, gd: 11, arc: 3.2, reach: 1.34, cut: .45, kb: 3, lun: [.10, .36], max: 2.2, charge: 6 },
  twinH: { on: [.22, .52], dmg: 24, gd: 24, arc: 1.5, reach: 1.30, cut: .62, kb: 3.5, lun: [.20, .48], max: 3.9, heavy: true, charge: 5 },
  s1: { on: [.255, .37], dmg: 21, gd: 20, arc: 1.5, reach: 1.62, cut: .52, kb: 2.8, lun: [.10, .28], max: 1.5, charge: 6 },
  s2: { on: [.245, .37], dmg: 21, gd: 20, arc: 1.5, reach: 1.62, cut: .52, kb: 2.8, lun: [.10, .28], max: 1.5, charge: 6 },
  s3: { on: [.40, .48], dmg: 32, gd: 34, arc: 1.1, reach: 1.62, cut: .68, kb: 5, lun: [.14, .42], max: 1.9, launch: true, slam: true, charge: 9 },
  snipH: { on: [.345, .43], dmg: 40, gd: 78, arc: .75, reach: 1.70, cut: .82, kb: 5, lun: [.18, .38], max: 1.9, heavy: true, snip: true, charge: 6 }
};
/** How each cut travels: side (1: the attacker's right to left), and the slope of the slit it leaves. */
export const CUTS = { l1: [1, .62], l2: [-1, 0], l3: [1, .05], n3: [0, 1.5], thrust: [0, 1.5], t1: [0, 1.45], t2: [-1, -.95], l4: [0, 1.5], heavy: [0, 1.5], r1: [1, .08], whirl: [1, 0], riposte: [1, .55], ripN: [0, 1.5], ripT: [0, 1.5], rip: [-1, .1], d1: [0, 1.5], d2: [0, 1.5], d3: [1, .2], d4: [1, 0], twinH: [0, 1.5], s1: [1, .05], s2: [-1, -.7], s3: [0, 1.5], snipH: [0, .1] };
/** Counters, one per stance. hit: first contact. rel: when the bear gives way. free: when you can act again. */
export const RIP = {
  needle: { clip: 'ripN', hit: .20, rel: .555, slide: .205, free: .74, end: 1.08 },
  thimble: { clip: 'ripT', hit: .125, rel: .505, slide: .13, free: .90, end: 1.18 },
  ribbon: { clip: 'riposte', hit: .165, rel: .50, slide: .19, past: .36, free: .58, end: .84 }
};
RIP.twin = RIP.needle; RIP.snip = RIP.thimble;
export class Actor {
  constructor(game, kind, set, style, opt) { this.g = game; this.bear = new Bear(kind, opt); this.anim = new Animator(set, style); this.feet = new Feet(); this.mo = new Flow(); this.wv = [0, 0]; this.lean = [0, 0]; this.pos = this.bear.group.position; this.yaw = 0; this.vel = V(); this.y = 0; this.vy = 0; this.run = 0; this.fx = 0; this.fz = 1; this.kb = V(); this.r = .30 * this.bear.scale; this.flash = 0; this.stepP = 0; this.rimC = new THREE.Color(); this.dead = false; this.guard = 1; this.acc = [0, 0]; this.pv = [0, 0]; this.py = 0; this.turn = 0; this.tired = 0; this.shV = 0; this.vibK = 0; this.lookP = null; this.lookW = 0; this.effort = 0; this.mend = false; this.gy = 0; this.fell = false; this.safe = V(); game.scene.add(this.bear.group); }
  face(y, k, dt) { this.yaw = dampAng(this.yaw, y, k, dt); }
  move(vx, vz, dt, accel = 12) { this.wv[0] = vx; this.wv[1] = vz; this.vel.x = damp(this.vel.x, vx, accel, dt); this.vel.z = damp(this.vel.z, vz, accel, dt); }
  post(dt) {
    const p = this.pos, S = this.bear.scale; p.x += (this.vel.x + this.kb.x) * dt; p.z += (this.vel.z + this.kb.z) * dt; this.kb.multiplyScalar(Math.exp(-(this.slip ? 1.5 : 6) * dt)); if (this.g.field) this.tread(this.g.field, dt); else { collide(p, this.r); p.y = this.y; }
    const sp = Math.hypot(this.vel.x, this.vel.z), c = Math.cos(this.yaw), s = Math.sin(this.yaw), lx = (this.vel.x * c - this.vel.z * s), lz = (this.vel.x * s + this.vel.z * c), top = this.top || 4.4;
    this.run = damp(this.run, clamp(sp / top), 14, dt); if (sp > .15) { this.fx = damp(this.fx, lx / sp, 10, dt); this.fz = damp(this.fz, lz / sp, 10, dt); }
    if (dt > 1e-4) { const ax = (this.vel.x - this.pv[0]) / dt / 34, az = (this.vel.z - this.pv[1]) / dt / 34; this.acc[0] = damp(this.acc[0], clamp(ax * c - az * s, -1, 1), 11, dt); this.acc[1] = damp(this.acc[1], clamp(ax * s + az * c, -1, 1), 11, dt); this.turn = damp(this.turn, clamp(angDiff(this.py, this.yaw) / dt, -9, 9), 9, dt); this.pv[0] = this.vel.x; this.pv[1] = this.vel.z; this.py = this.yaw; }
    if (dt > 1e-4) { const ev = this.mo.update(dt, this, sp, this.wv[0], this.wv[1]); if (ev && this.loud && !(this.crK > .4)) { if (ev !== 'go') { this.g.audio.play('step', 1); this.g.fx.dust(p, ev === 'cut' ? 5 : 4, .55); } else this.g.fx.dust(p, 2, .45); } }
    this.bear.group.rotation.y = this.yaw; const pose = this.bear.pose = this.anim.update(dt, { run: this.run, fx: this.fx, fz: this.fz, guard: this.guard, speed: sp / S, stance: this.stance, lean: this.lean, acc: this.acc, turn: this.turn, tired: this.tired, sheathed: this.shV, crouch: this.crK || 0, ease: this.easeK || 0, glee: this.glee || 0, mo: this.mo });
    {   // eyes on the opponent: whatever twist the pose leaves the head short of, the neck makes up
      const L = this.bear.look, T = this.lookP; let y = 0, q = 0; if (T && this.lookW > 0) { const a = angDiff(this.yaw, yawTo(p, T.pos)), spun = Math.abs(angDiff(0, pose.rt[1])) + Math.abs(pose.rt[0]) > .5; if (Math.abs(a) < 2.3 && !spun) { y = clamp(a - pose.hr[1] - pose.sp[1] - pose.ch[1] - pose.hd[1], -.85, .85) * this.lookW; q = clamp(-Math.atan2(((T.bear ? T.bear.scale : 1) - S) * .8 + (T.y || 0), Math.max(.8, dist(p, T.pos))), -.5, .35) * this.lookW; } } L[0] = damp(L[0], y, 11, dt); L[1] = damp(L[1], q, 9, dt); this.bear.squint = damp(this.bear.squint, this.effort, 14, dt);
    }
    if (this.g.stopT > 0 && this.vibK > 0) this.bear.vib = (this.g.frame & 1 ? 1 : -1) * this.vibK; else { this.bear.vib = 0; if (this.g.stopT <= 0) this.vibK = 0; } if (this.mend) this.bear.mend(Math.exp(-1.1 * dt));
    const ry = angDiff(0, pose.rt[1]), still = Math.abs(ry) < .05 && Math.abs(pose.rt[1] - (this.pry || 0)) < .06; this.pry = pose.rt[1]; if (this.st === 'attack' && sp > 3 && this.y < .04) { reach(pose, clamp((sp - 3) / 2.5)); }   // a lunge glides on a lifted foot, not on a planted one
    this.pin?.(pose);
    this.feet.apply(pose, p, this.yaw, S, this.y < .04 && !this.ride && Math.abs(pose.rt[0]) < .25 && still && sp < 7, dt); this.level(pose, dt);
    if (!this.anim.clip && this.run > .12) { const q = Math.floor(this.anim.phase / Math.PI); if (q !== this.stepP) { this.stepP = q; if (this.loud) { this.g.audio.play('step', .6 + this.run); if (this.run > .6) this.g.fx.dust(p, 2, .45); } } }
    this.flash = Math.max(0, this.flash - dt * 6); const u = this.bear.u; if (this.flash > 0 || u.uFlash.value.r > 0) u.uFlash.value.setRGB(this.flash * .62, this.flash * .52, this.flash * .40);
    const lit = this.g.open?.sample(p, .6 * S), R = u.uRim.value, k = 1 - Math.exp(-8 * dt), M = this.g.world.rimK; if (lit) { const L = lit, q = .92 / Math.max(1, Math.max(L.r, L.g, L.b) / 1.25) ** .85; u.uEnvT.value.r = lerp(u.uEnvT.value.r, .16 + L.r * q, k); u.uEnvT.value.g = lerp(u.uEnvT.value.g, .16 + L.g * q, k); u.uEnvT.value.b = lerp(u.uEnvT.value.b, .17 + L.b * q, k); u.uSunK.value = lerp(u.uSunK.value, Math.min(3, L.s * (this.g.open.furK || 1) / (.05 + .95 * this.g.open.sunS)), k); this.lit = (L.r + L.g + L.b) / 3 + L.s * .8; const o = clamp(L.s * .16 + .02); this.rimC.setRGB(o, o, o); } else { if (this.g.open) { u.uEnvT.value.lerp(WHITE, k); u.uSunK.value = lerp(u.uSunK.value, 1, k); this.lit = 1; } this.g.world.sunAt(a1.set(p.x, .6 * S + this.y, p.z), this.rimC); } R.r = lerp(R.r, (this.rimC.r * 15 + .85) * M.r, k); R.g = lerp(R.g, (this.rimC.g * 12.5 + .60) * M.g, k); R.b = lerp(R.b, (this.rimC.b * 10 + .38) * M.b, k);
    this.bear.update(dt, this.g.time); if (this.cloth) { this.bear.group.updateMatrixWorld(); for (const c of this.cloth) c.update(dt); } const air = clamp(1 - this.y / 1.6); this.g.world.blob(p.x, p.z, 1.15 * S * (1 + this.y * .4), .72 * air, this.gy, this.sx, this.sz);
    for (const f of ['fl', 'fr']) { const o = pose[f], ro = pose.rt; if (Math.abs(ro[0]) > .3) continue; const sx = (f === 'fl' ? .155 : -.155) + o[0], ya = this.yaw + ro[1], fx = (sx * Math.cos(ya) + (o[2] + .02) * Math.sin(ya)) * S, fz = (-sx * Math.sin(ya) + (o[2] + .02) * Math.cos(ya)) * S; this.g.world.blob(p.x + fx, p.z + fz, .36 * S, .8 * clamp(1 - (o[1] + Math.max(0, pose.hp[1] > .1 ? .3 : 0)) * 5) * air, this.gy + (this.sx || 0) * fx + (this.sz || 0) * fz, this.sx, this.sz); }
  }
  /** Each foot finds the ground under it, the hips sink to let the lower one reach, and soles lie along the slope. */
  level(pose, dt) {
    const F = this.g.field, L = this.lv ??= [0, 0, 0], p = this.pos, S = this.bear.scale, P = this.g.player, on = F && this.g.story && this.y < .04 && !this.ride && !this.fell && !this.dead && Math.abs(pose.rt[0]) < .3 && (this === P || Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 13); if (!on && Math.abs(L[0]) + Math.abs(L[1]) < .002) return;
    const ya = this.yaw + pose.rt[1], s = Math.sin(ya), c = Math.cos(ya), k = 1 - Math.exp(-20 * dt), d = [0, 0]; if (on) for (const i of [0, 1]) { const o = i ? pose.fr : pose.fl, x = (i ? -.155 : .155) + o[0], z = o[2] + .03, h = F.ground(p.x + (x * c + z * s) * S, p.z + (-x * s + z * c) * S, this.gy + .42) - this.gy; d[i] = Math.abs(h) > .42 ? 0 : clamp(h / S, -.15, .15); }
    const hip = Math.max(-.12, Math.min(0, d[0], d[1]) * .9); L[0] += (d[0] - L[0]) * k; L[1] += (d[1] - L[1]) * k; L[2] += (hip - L[2]) * k; pose.fl[1] += L[0]; pose.fr[1] += L[1]; for (const n of ['hp', 'rh', 'lh']) pose[n][1] += L[2];
    if (on && (this.sx || this.sz)) { const a = -Math.atan(clamp(this.sx * s + this.sz * c, -.7, .7)) * .9; if (pose.fl[1] - L[0] < .06) pose.fl[3] += a; if (pose.fr[1] - L[1] < .06) pose.fr[3] += a; }
  }
  /** Feet on the open world: walls stop you, low things are stepped onto, and edges either drop you (Bluebeary) or hold you back (everyone else). */
  tread(F, dt) {
    const p = this.pos, r = this.r, S = this.bear.scale; if (this.ride) { p.y = this.gy + this.y; return; } this.hit = F.push(p, r, this.gy + this.y + STEP, this.gy + this.y + .9 * S); const g = F.ground(p.x, p.z, this.gy + this.y + STEP, .04);
    if (g === -Infinity) { p.x = this.safe.x; p.z = this.safe.z; this.gy = this.safe.y; this.vel.set(0, 0, 0); }
    else if (g < this.gy - STEP) { if (this.timid && !(this.st === 'knock' && !this.boss && this.g.story && Math.hypot(this.kb.x, this.kb.z) > 1.4)) { p.x = this.lx; p.z = this.lz; this.edge = .4; if (F.ground(p.x, p.z, this.gy + STEP, .04) < this.gy - STEP) { this.y += this.gy - g; this.gy = g; this.fell = true; } } else { this.y += this.gy - g; this.gy = g; if (!this.fell) { this.fell = true; this.vy = 0; this.top0 = this.gy + this.y; } } }
    else if (this.fell) { const h = this.gy + this.y; this.gy = Math.min(g, h); this.y = h - this.gy; }   // the floor comes up to meet you, you do not go up with it
    else { this.gy = damp(this.gy, g, 17, dt); if (Math.abs(this.gy - g) < .01) { this.gy = g; if (this.y < .02 && !this.edge) this.safe.set(p.x, g, p.z); } }
    this.edge = Math.max(0, (this.edge || 0) - dt); this.lx = p.x; this.lz = p.z; if (this.fell) { this.vy -= 24 * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.fell = false; this.land?.(-this.vy); this.vy = 0; } } p.y = this.gy + this.y;
    const w = this.wet = F.wet(p.x, p.z, p.y); if (w > 0) { const sp = Math.hypot(this.vel.x, this.vel.z); this.wk = (this.wk || 0) + dt * (1 + sp * 2.2); if (this.wk > 1) { this.wk = 0; this.g.open.ripple(p.x, p.z, .35 + sp * .22); } }
    const e = .35, h = (x, z) => { const q = F.ground(x, z, this.gy + STEP * .6); return Math.abs(q - this.gy) > .4 ? this.gy : q; }; this.sx = F.hills.length && F.hill(p.x, p.z) > -99 ? (h(p.x + e, p.z) - h(p.x - e, p.z)) / (2 * e) : 0; this.sz = this.sx || F.hills.length ? (h(p.x, p.z + e) - h(p.x, p.z - e)) / (2 * e) : 0;
  }
  dispose() { this.bear.dispose(); if (this.trail) { this.trail.o.removeFromParent(); this.trail.g.dispose(); this.trail.mat.dispose(); } this.cloth?.forEach(c => c.dispose()); }
}
// =============================================================== Bluebeary
export class Player extends Actor {
  constructor(g) {
    super(g, 'blue', HERO, 'hero', { maxShells: 26 }); this.sword = katana(); this.bear.weapon.add(this.sword); this.scab = scabbard(); this.bear.inner.add(this.scab); this.bear.scab = this.scab; this.blade = this.sword.children.find(o => o.material === this.sword.userData.bladeMat); this.bear.group.updateMatrixWorld(true); this.cloth = sash(this.bear, g.scene); this.trail = new Trail(g.scene, STANCE.needle.tr); this.loud = true; this.top = 4.6; this.max = 100; this.stance = 'needle'; this.col = new THREE.Color(...STANCE.needle.col); this.reset();
  }
  reset() { this.hp = this.max; this.thread = 75; this.rip = 50; this.crush = 40; this.st = 'free'; this.t = 0; this.buf = null; this.bufT = 0; this.ci = 0; this.comboT = 0; this.inv = 0; this.y = 0; this.kb.set(0, 0, 0); this.vel.set(0, 0, 0); this.anim.play(null, { fade: 0 }); this.bear.setFace('hero'); this.dead = false; this.healed = 0; this.idleT = 0; this.hug = false; this.sword.visible = true; this.ctr = null; this.ctrT = 0; this.guardT = this.dgT = 9; this.dgN = 0; (this.dgP ??= V()).copy(this.pos); this.blk = 0; this.dash = this.cut = this.rel = false; this.lean = [0, 0]; this.held = null; this.sheath(true); this.bear.u.uCutN.value = 0; for (const c of this.bear.u.uCut.value) c.w = 0; for (const c of this.cloth) c.fresh = true; }
  set(s, clip, o) { this.st = s; this.t = 0; this.hitSet = new Set(); if (clip) this.anim.play(clip, o); }
  gain(n) { this.thread = clamp(this.thread + n * 1.3, 0, 100); n *= .55 * (this.zeal || 1); const r = this.rip, c = this.crush; this.rip = clamp(r + n, 0, 100); this.crush = clamp(c + n * .8, 0, 100); if ((r < 100 && this.rip >= 100) || (c < 100 && this.crush >= 100)) this.g.audio.play('ready'); }
  setStance(s) { if (STANCE[s]?.arm) return; const K = STANCES.filter(k => this.g.knows(k)); if (!STANCE[s]) s = K[(K.indexOf(this.stance) + 1) % K.length]; if (s === this.stance || !this.g.knows(s)) return; this.stance = s; this.trail.mat.uniforms.c.value.setRGB(...STANCE[s].tr); this.g.audio.play('stance', { needle: 1, thimble: .75, ribbon: 1.26 }[s]); this.bear.tip(a1, .5); this.g.fx.star(a1, .8, STANCE[s].tr.map(x => x * 1.8), .22); this.g.fx.ring(this.pos, { r: 1.0, life: .32, c: STANCE[s].tr.map(x => x * 1.3) }); this.bear.kick(1.2); this.g.hud.stance(s); }
  /** In or out of the scabbard, at once. The drawing and sheathing clips call this at the right frame. */
  sheath(v) { this.sh = v; if (v) { this.scab.add(this.sword); this.sword.position.set(0, -.1, 0); this.shV = 1; } else { this.bear.weapon.add(this.sword); this.sword.position.set(0, 0, 0); } this.sword.rotation.set(0, 0, 0); this.blade.visible = !v; }
  /** Slides the scabbard and blade together along one axis, whichever clip is playing. */
  scabbard(dt) {
    const n = this.anim.clip ? this.anim.name : '', t = this.anim.t, B = this.bear, go = (a, b, c) => { B.scK = smooth(a, b, t); B.scS = lerp(.92, .1, smooth(b - .03, c, t)); this.blade.visible = t < c; if (t >= c && !this.sh && n[0] === 'n') { this.g.audio.play('sheath'); this.sheath(true); } }, out = (a, b, c) => { B.scS = lerp(.1, .92, smooth(a, b, t)); B.scK = 1 - smooth(b, c, t); this.blade.visible = t > a; };
    if (n === 'noto') go(1.0, 1.2, 1.6); else if (n === 'notoM') go(.52, .72, 1.06); else if (n === 'draw') out(.15, .27, .42); else if (n === 'iai') out(.012, .05, .18); else if (n === 'rip') { if (t < .39) { B.scK = smooth(.04, .16, t); B.scS = lerp(.92, .1, smooth(.14, .30, t)); this.blade.visible = t < .30; } else out(.39, .44, .62); }
    else if (n === 'ready') { if (this.wasSh) { B.scK = smooth(0, .25, t); B.scS = .1; this.blade.visible = false; } else { B.scK = smooth(.08, .24, t); B.scS = lerp(.92, .1, smooth(.22, .42, t)); this.blade.visible = t < .42; } }
    else { B.scK = damp(B.scK, 0, 13, dt); if (B.scK < .01) B.scK = 0; this.blade.visible = !this.sh; }
    this.shV = damp(this.shV, this.sh ? 1 : 0, 9, dt);
  }
  /** World-space direction the stick is asking for, or null. */
  want() { const i = this.g.input, l = Math.hypot(i.mx, i.my); if (l < .15) return null; const y = this.g.cam.head, s = Math.sin(y), c = Math.cos(y); return { x: (-i.mx * c - i.my * s), z: (i.mx * s - i.my * c), l }; }
  target(range, w) {
    const L = this.g.lockT; if (L && !L.dead && dist(L.pos, this.pos) < range && (!w || Math.abs(angDiff(Math.atan2(w.x, w.z), yawTo(this.pos, L.pos))) < 1.25)) return L; let b = null, bs = 1e9; const f = w ? Math.atan2(w.x, w.z) : this.yaw;
    for (const e of this.g.foes) { if (e.dead || (e.calm && this.g.field) || e.st === 'swim' || e.hid) continue; const d = dist(e.pos, this.pos); if (d > range || Math.abs(e.gy - this.gy) > 1.6) continue; const s = d + Math.abs(angDiff(f, yawTo(this.pos, e.pos))) * (w ? 1.6 : .9) - (e === L ? 1 : 0); if (s < bs) { bs = s; b = e; } } return b;
  }
  attack(n, power = 0) {
    const w = this.want(), A = ATK[n], t = this.target(A.max + 1.9, w); this.atk = A; this.power = power; if (t) { this.aim = yawTo(this.pos, t.pos); this.lunge = clamp(dist(this.pos, t.pos) - .55 - t.r, 0, A.max); } else { this.aim = w ? Math.atan2(w.x, w.z) : this.yaw; this.lunge = w ? .75 : .35; }
    this.atkName = A.clip || n; this.broke = false; this.set('attack', this.atkName, { fade: .055 }); this.g.audio.swing(this.stance, A.heavy || A.slam, Math.max(0, A.on[0] - .10));   // the whoosh peaks as the blade gets there
    this.waved = false;
  }
  /** Would this very cut finish a bear whose guard is broken? Then it is worth doing properly. */
  ending(w) { const G = this.g, e = this.target(2.3, w); if (!e || e.st !== 'broken' || e.boss || e.dead || G.sf || G.time < (this.finT || 0)) return null; const A = ATK[STANCE[this.stance].chain[0]]; if (e.hp > A.dmg * G.D.me * 2) return null; const q = choose(G, e); if (!q) return null; this.finT = G.time + (q.alone ? 0 : 7); q.e = e; return q; }
  /** One clean cut through an opening made by a perfect parry or dodge. */
  riposte() {
    const e = this.ctr, R = this.R = RIP[this.stance], G = this.g, q = this.ctrBig && !e.boss && choose(G, e); this.ctrT = 0; if (q) return G.duet(q, e); this.set('riposte', R.clip, { fade: .04 }); this.cut = this.rel = false; this.held = null; this.yaw = yawTo(this.pos, e.pos); this.inv = R.end; G.audio.play('heavy');
    if (this.ctrBig && !e.boss && !G.queue?.length && !G.foes.some(f => f !== e && !f.dead)) G.cam.film(this, e, R.rel + .75); else G.cam.close(R.rel + .25); return true;
  }
  /** The moment a counter lands, and the moment the bear gives way: usually not the same moment. */
  counter(e, first) {
    const G = this.g, R = this.R, A = this.stance, big = this.ctrBig, c = e.pos.clone().lift(.58 * e.bear.scale), s = fwd(this.yaw + Math.PI / 2, V()), f = fwd(this.yaw, V()), col = STANCE[A].tr.map(x => x * 1.5);
    if (first) {
      this.cut = true; if (A === 'thimble') { a1.copy(c).setY(.78 * e.bear.scale).addScaledVector(f, -e.r); G.audio.play('block'); G.fx.star(a1, .8, [2.4, 1.7, .8], .14); G.fx.fluff(a1, f, 6); e.bear.impact(f.x, f.z, -1.5); e.bear.winceT = .5; e.vibK = this.vibK = .02; G.stop(.07); G.shake(.2); } else { if (A === 'ribbon') G.fx.stitch(c.clone().addScaledVector(s, .5).setY(c.y + .22), c.clone().addScaledVector(s, -.5).setY(c.y - .2), 12); else { G.fx.star(c, 1.0, col, .14); G.fx.sparks(c, f, 16, col.map(x => x * 1.6), 7); G.fx.fluff(c.clone().addScaledVector(f, e.r), f, 10); } G.audio.play('iai'); e.wound(R.clip, STANCE[A].tr); e.bear.impact(f.x, f.z, 1.2, .4); e.bear.winceT = 9; e.vibK = .03; G.stop(.11); G.slow(.24, .42); G.shake(.3); }
      if (big && !e.boss && !e.dead) { e.hold(); this.held = e; } else if (A !== 'thimble' && !e.dead) this.settle(e); return;
    }
    this.rel = true; if (A === 'thimble') { const p = a2.copy(this.pos).addScaledVector(f, .95); G.audio.play('thud', 1.5); G.fx.dust(p, 12, .9); G.fx.cut(p, this.yaw, 1.0); G.fx.gust(p, null, 1.8, 3); G.shake(.36); G.stop(.11); G.slow(.3, .3); e.wound(R.clip, STANCE[A].tr); if (!e.dead) this.settle(e); } else if (this.held && !e.dead) { if (A === 'needle') { G.audio.play('zip'); G.fx.litter(c, f.clone().multiplyScalar(-1), 12); G.fx.fluff(c, f.clone().multiplyScalar(-1), 10); this.trailK = 1; } this.settle(e); }
    this.held = null;
  }
  settle(e) { const G = this.g, r = e.hurt(this.ctrBig ? (e.boss ? 105 : 9999) : this.ctrRed ? 46 : 22, this, { exec: true, kb: 5, heavy: true, gd: this.ctrBig || this.ctrRed ? 50 : 28, stance: this.stance, clip: this.R.clip }); if (r) G.landed(e, 1.7); this.gain(12); G.stats.counters++; }
  act(a) { const ok = this.act_(a); if (ok && this.sh && this.st !== 'step' && this.st !== 'roll' && this.st !== 'free' && this.st !== 'crush') this.sheath(false); return ok; }
  act_(a) {   // returns true when the input was consumed
    const free = this.st === 'free' || this.st === 'noto', at = this.st === 'attack', t = this.t, late = at && t > (this.broke ? Math.min(this.atk.cut, this.atk.on[1] + .07) : this.atk.cut), w = this.want();
    const soft = free || late || (this.st === 'parry' && t > .10) || (this.st === 'parryHit' && t > .10) || (this.st === 'step' && t > .20) || (this.st === 'roll' && t > .36) || (this.st === 'rip' && t > .82) || (this.st === 'crush' && t > 1.05) || (this.st === 'riposte' && t > this.R.free) || (this.st === 'pair' && this.ready);
    const canRoll = soft || (at && (this.atk.heavy ? t > this.atk.cut - .10 : t < this.atk.on[0] * .8 || t > this.atk.on[1])) || this.st === 'charge' || (this.st === 'step' && t > .10) || (this.st === 'hit' && t > .22);
    switch (a) {
      case 'light': if (this.st === 'charge' && this.rip >= 100) return this.special('rip'); if (soft) { if (this.ctrT > 0 && this.ctr && !this.ctr.dead && dist(this.ctr.pos, this.pos) < 3.4) return this.riposte(); if (this.bncT > 0) break; if (this.st === 'pair') this.g.pr?.leave(); const fin = this.ending(w); if (fin) return this.g.duet(fin, fin.e, true); const C = STANCE[this.stance].chain, i = (late && !this.atk.heavy) || this.comboT > 0 ? this.ci % C.length : 0; this.attack(C[i]); this.ci = i + 1; return true; } break;
      case 'heavy': if (soft) { this.set('charge', { twin: 'chargeT', snip: 'chargeS' }[this.stance] || 'charge', { fade: .08 }); this.full = false; this.g.audio.play('charge'); return true; } break;
      case 'dodge': if (canRoll) {
        const d = w ? Math.atan2(w.x, w.z) : this.yaw + Math.PI, near = this.st !== 'step' && this.target(4.5); this.perfect = false; this.g.audio.play('dodge');
        this.dgN = this.dgT < .7 ? this.dgN + 1 : 0; this.dgT = 0; this.dgP.copy(this.pos); const tire = [1, .75, .5][Math.min(2, this.dgN)];   // dodge after dodge protects less and less
        if (near) { this.yaw = yawTo(this.pos, near.pos); this.rollDir = fwd(d, V()); const q = angDiff(this.yaw, d), aq = Math.abs(q); this.set('step', aq < .8 ? 'stepF' : aq > 2.35 ? 'stepB' : q > 0 ? 'stepL' : 'stepR', { fade: .035 }); this.inv = this.g.D.dg * tire; this.lnd = false; this.g.fx.gust(this.pos, this.rollDir, 1.1, 1.6); this.lean = [Math.sin(q), Math.cos(q)]; this.g.fx.dust(this.pos, 4, .5); }
        else { this.yaw = w ? d : this.yaw; this.rollDir = fwd(this.yaw, V()); this.set('roll', 'roll', { fade: .04 }); this.inv = (this.g.D.dg + .07) * tire; this.g.fx.dust(this.pos, 6, .6); } return true; } break;
      case 'parry': if (this.st === 'charge' && this.crush >= 100) return this.special('crush'); if (soft || (at && (this.atk.heavy ? t > this.atk.cut - .10 : t > this.atk.on[1] || t < this.atk.on[0] * .7)) || this.st === 'charge') { const e = this.target(4.5); if (e) this.yaw = yawTo(this.pos, e.pos); this.win = this.g.D.win * (this.stance === 'needle' ? 1.25 : this.stance === 'twin' ? 1.12 : 1) * (this.winK || 1) * (this.guardT < .38 ? .5 : 1); this.set('parry', 'parry', { fade: .02 }); this.blk = 0; this.g.audio.play('guard'); return true; } break;   // mashing parry halves the perfect window
      case 'rip': if (soft && this.rip >= 100) { const e = this.target(6.5, w); if (e) this.yaw = yawTo(this.pos, e.pos); else if (w) this.yaw = Math.atan2(w.x, w.z); this.rip = 0; this.dash = this.cut = false; this.set('rip', 'rip', { fade: .06 }); this.inv = .8; this.g.audio.play('draw'); this.g.slow(.35, .42); this.g.cam.punch(-6); this.g.fx.star(a1.copy(this.pos).lift(.5), .9, [.4, 1.8, 3.4], .3); return true; } else if (this.rip < 100) this.g.hud.deny('rip'); return this.rip < 100;
      case 'crush': if (soft && this.crush >= 100) { const e = this.target(5, w); this.jumpTo = e ? e.pos.clone() : this.pos.clone().addScaledVector(w ? V(w.x, 0, w.z).normalize() : fwd(this.yaw), 1.6); this.from = this.pos.clone(); this.g.reach(this.from, this.jumpTo, this.r); this.yaw = yawTo(this.pos, this.jumpTo); this.crush = 0; this.set('crush', 'crush', { fade: .06 }); this.inv = 1.0; this.landed = false; this.g.audio.play('heavy'); return true; } else if (this.crush < 100) this.g.hud.deny('crush'); return this.crush < 100;
    } return false;
  }
  special(a) { this.st = 'free'; return this.act(a); }   // heavy held + light = Seam Rip, heavy held + parry = Comfort Crush
  /** Has the blade actually come round to them yet? */
  touches(e) { const B = this.bear, S = this.arm === 'twin' ? .66 : this.arm === 'snip' ? .85 : .95, R = e.r + .24; for (let k = 0; k < (this.arm === 'twin' ? 2 : 1); k++) { const f = k ? 'tipL' : 'tip'; B[f](a1, 0); B[f](a2, S); const dx = a2.x - a1.x, dz = a2.z - a1.z, u = clamp(((e.pos.x - a1.x) * dx + (e.pos.z - a1.z) * dz) / (dx * dx + dz * dz + 1e-6)); if (Math.hypot(a1.x + dx * u - e.pos.x, a1.z + dz * u - e.pos.z) < R) return true; } return false; }
  swing(reach, arc, fn, wait) { const L = this.g.lockT, near = e => (e === L ? -9 : 0) + dist(e.pos, this.pos); for (const e of [...this.g.foes].sort((a, b) => near(a) - near(b))) { if (e.dead || this.hitSet.has(e)) continue; const d = dist(e.pos, this.pos); if (d > reach + e.r) continue; if (d > .5 && Math.abs(angDiff(this.yaw, yawTo(this.pos, e.pos))) > arc) continue; if (e.y > 1.1 || Math.abs(e.gy - this.gy) > 1.3) continue; if (wait && !this.touches(e)) continue; this.hitSet.add(e); fn(e); }
    for (const o of this.g.orbs) if (o.foe && dist(o.o.position, this.pos) < reach + .15 && Math.abs(angDiff(this.yaw, yawTo(this.pos, o.o.position))) < arc + .3) this.g.reflect(o, this); }
  strike(e, A) {
    const G = this.g, nth = this.hitSet.size - 1, k = A.heavy ? cleave(nth) : 1, m = (1 + this.power * .9) * k, r = e.hurt(A.dmg * m, this, { kb: A.kb * (1 + this.power * .4), launch: A.launch, heavy: A.heavy, gd: A.gd * (1 + this.power * .8) * k, stance: this.stance, full: this.power >= 1 && nth < 2, clip: this.atkName }); if (!r) return;
    if (r === 'break') this.broke = true;   // a break may be followed up at once
    if (r === 'block') { G.clank(e, A.heavy); if ((STANCE[this.stance].as || this.stance) !== e.weak && G.knows(e.weak)) G.hud.coach(e.weak); this.gain(1); if (!A.heavy) { this.kb.copy(fwd(this.yaw, a1)).multiplyScalar(-2.2); this.bncT = .30; this.ci = 0; this.comboT = 0; this.vibK = .012; } }   // a light cut rings off a raised guard and leaves you a beat behind
    else { if (r !== 'break') G.landed(e, A.heavy || A.slam ? 1.6 : 1); this.gain(A.charge); }
  }
  update(dt) {
    const G = this.g, I = G.input, w = this.want(); this.t += dt; this.inv = Math.max(0, this.inv - dt); this.trT = Math.max(0, (this.trT || 0) - dt); this.comboT = Math.max(0, this.comboT - dt); this.ctrT -= dt; this.guardT += dt; this.dgT += dt; this.bncT = Math.max(0, (this.bncT || 0) - dt); if (this.st !== 'step') for (let i = 0; i < 2; i++) this.lean[i] = damp(this.lean[i], 0, 14, dt);
    if (this.buf) { this.bufT -= dt; if (this.act(this.buf) || this.bufT <= 0) this.buf = null; }
    const fight = G.foes.some(e => !e.dead && !e.calm && dist(e.pos, this.pos) < 5), near = G.lockT && !G.lockT.dead ? G.lockT : fight ? G.nearest() : null; this.lookP = near || (this.st === 'win' ? G.bossE : null); this.lookW = { free: .9, noto: .5, step: .9, roll: 0, attack: .3, charge: .7, parry: .6, parryHit: .7, riposte: .25, win: 1, duel: .6 }[this.st] ?? 0; this.effort = this.st === 'attack' || this.st === 'riposte' ? 1 : this.st === 'charge' ? .9 : 0; this.tired = damp(this.tired, clamp((38 - this.hp) / 26) * (this.dead ? 0 : 1), 2, dt); this.mend = this.hp > 70 && !fight; this.guard = damp(this.guard, fight || (this.st !== 'free' && this.st !== 'noto') ? 1 : 0, 6, dt); let trail = 0; const lock = G.lockT;
    switch (this.st) {
      case 'free': {
        if (I.down.parry && !this.buf && !G.sf && this.thread > 20 && this.t > .05) { this.win = 0; this.set('parry', 'block', { fade: .12, at: .12 }); this.blk = 0; break; }   // still holding guard from before
        if (w) { const strafe = lock && dist(lock.pos, this.pos) < 4.5 && w.l < 1.01, sp = (strafe ? 3.5 : 4.7) * (this.stance === 'ribbon' ? 1.12 : 1) * w.l * (this.pace || 1); this.move(w.x / w.l * sp, w.z / w.l * sp, dt, 13); this.face(strafe ? yawTo(this.pos, lock.pos) : Math.atan2(w.x, w.z), 14, dt); this.idleT = 0; }
        else { this.move(0, 0, dt, 15); this.idleT += dt; if (lock) this.face(yawTo(this.pos, lock.pos), 8, dt); }
        if (G.sheathe && !fight && !this.sh && STANCES.includes(this.stance)) { this.calmT = (this.calmT || 0) + dt; if (this.idleT > .35) { G.sheathe = false; this.set('noto', 'noto', { fade: .2 }); } else if (this.calmT > 1.1 && w) { G.sheathe = false; this.anim.play('notoM', { fade: .16 }); } } else this.calmT = 0;
        if (this.sh && fight && !G.sf && !this.anim.clip && STANCES.includes(this.stance)) { G.sheathe = false; this.sheath(false); this.anim.play('draw', { fade: .09 }); G.audio.play('draw'); } break;
      }
      case 'noto': this.move(0, 0, dt, 14); if (this.t > 1.88) this.set('free'); else if (w) { this.set('free'); if (!this.sh) this.anim.play('notoM', { fade: .16, at: this.t > 1.2 ? .70 : this.t > .4 ? .42 : .1 }); else this.anim.play(null, { fade: .2 }); } break;
      case 'duel': this.move(0, 0, dt, 14); if (G.sf) this.face(yawTo(this.pos, G.sf.e.pos), 10, dt); break;
      case 'iai': { const s = G.sf; if (s && this.t < .12) { const u = smooth(.02, .11, this.t); this.pos.lerpVectors(s.a, s.b, u); this.vel.set(0, 0, 0); trail = 1.8; } else this.move(0, 0, dt, 16); if (this.t > .93) this.set('free'); break; }
      case 'attack': {
        const A = this.atk, t = this.t, n = this.atkName; this.swingFx?.(n, t, dt); if (t < A.lun[1]) this.face(this.aim, 24, dt); const lu = clamp((t - A.lun[0]) / (A.lun[1] - A.lun[0])), L = this.lunge / (A.lun[1] - A.lun[0]) * (1.62 - 1.24 * lu); if (t > A.lun[0] && t < A.lun[1]) { const f = fwd(this.yaw, a1); this.vel.set(f.x * L, 0, f.z * L); } else this.move(0, 0, dt, 18);
        trail = t > A.on[0] - .05 && t < A.on[1] + .05 ? (A.heavy ? 1.3 : 1) : 0; if (n === 'heavy' && t > .08) trail = t < .5 ? 1.3 : 0;
        if (t > A.on[0] && t - dt <= A.on[0]) { const q = CUTS[n] || [0, 0], f = fwd(this.yaw, a1).clone().addScaledVector(fwd(this.yaw + Math.PI / 2, a2), q[0] * 1.1); G.fx.gust(a2.copy(this.pos).addScaledVector(fwd(this.yaw, a3), .6), f, A.reach + .5, A.heavy || A.slam ? 3.2 : 1.9); }
        if (t > A.on[0] && t < A.on[1]) this.swing(A.reach, A.arc, e => this.strike(e, A), t < A.on[0] + .07 && t + dt < A.on[1]);
        if (n === 'thrust' && !this.waved && t > A.on[0]) { this.waved = true; this.bear.tip(a1, .9); const f = fwd(this.yaw, a2).clone(); for (let i = 0; i < 12; i++) G.fx.add.emit(a1, a3.copy(f).multiplyScalar(rand(2, 8)).add(a2.set(rand(-.6, .6), rand(-.5, .5), rand(-.6, .6))), { life: .25, s0: .025, c: STANCE.needle.tr.map(x => x * 2.4), st: .06, drag: 5 }); if (this.power >= 1) this.wave(); }
        if (n === 'whirl' && !this.waved && t > .34) { this.waved = true; G.fx.ring(this.pos, { r: 1.9, life: .4, y: .5, c: [.3, 1.8, .8] }); G.fx.cut(this.pos, this.yaw + 1, 1.0, true); if (this.power >= 1) this.wave(); }
        if (A.slam && !this.waved && t > A.on[1] - .035) { this.waved = true; const f = fwd(this.yaw, a1), p = a2.copy(this.pos).addScaledVector(f, .95); G.audio.play('thud', A.heavy ? 1.6 : 1); G.fx.dust(p, 10, .8); G.fx.cut(p, this.yaw, A.heavy ? 1.15 : .75); G.shake(A.heavy ? .34 : .2); if (A.heavy) { if (this.power >= 1) this.wave(); else G.fx.ring(p, { r: 1.1, life: .35 }); } }
        if (t > HERO[n].dur - .02) { this.set('free'); this.comboT = .28; } else if (w && t > A.cut + .10 && !this.buf) { this.set('free'); this.comboT = .3; this.anim.play(null, { fade: .16 }); } break;
      }
      case 'pair': { const p = G.pr; if (!p) { this.y = 0; this.set('free'); break; } trail = p.hero(dt); if (this.ready && w && this.st === 'pair') { p.leave(); this.anim.play(null, { fade: .16 }); } break; }
      case 'riposte': {
        const t = this.t, e = this.ctr, R = this.R; if (t < R.slide) { const y = yawTo(this.pos, e.pos); this.face(y, 30, dt); if (t > .05) { const d = dist(this.pos, e.pos) - (R.past ? .52 : .60) - e.r; const k = clamp(d / Math.max(.03, R.slide - t), 0, 20); this.vel.set(Math.sin(y) * k, 0, Math.cos(y) * k); } } else if (R.past && t < R.past) { const f = fwd(this.yaw + .5, a1); this.vel.set(f.x * 4.2, 0, f.z * 4.2); } else this.move(0, 0, dt, 16);
        trail = R.past ? (t > .08 && t < .26 ? 1.7 : 0) : R.clip === 'ripN' ? (t > .10 && t < .24 ? 1.3 : t > .54 && t < .72 ? 1.4 : 0) : t > .40 && t < .56 ? 1.8 : 0;
        if (t > R.hit && !this.cut) this.counter(e, true); if (t > R.rel && !this.rel) this.counter(e, false);
        if (t > R.end) this.set('free'); else if (w && t > R.free + .06) { this.set('free'); this.anim.play(null, { fade: .16 }); } break;
      }
      case 'charge': {
        this.move(0, 0, dt, 14); if (w) this.face(Math.atan2(w.x, w.z), 7, dt); else { const e = this.target(4); if (e) this.face(yawTo(this.pos, e.pos), 6, dt); } const p = clamp((this.t - .12) / .65), c = STANCE[this.stance].tr; if (p >= 1 && !this.full) { this.full = true; G.audio.play('full'); this.bear.tip(a1, .5); G.fx.star(a1, 1.1, c.map(x => x * 2.6), .25); }
        if (Math.random() < dt * 40 * p) { this.bear.tip(a1, rand(.2, .85)); G.fx.add.emit(a1, a2.set(rand(-.3, .3), rand(.3, 1), rand(-.3, .3)), { life: .4, s0: .05, c: c.map(x => x * 2.3) }); } this.bear.group.position.x += p * rand(-.004, .004);
        if ((!I.down.heavy && this.t > .16) || this.t > 2.2) this.attack(STANCE[this.stance].heavy, p); break;
      }
      case 'step': { const k = this.t < .23 ? 6.6 * (1 - this.t * 1.7) : 1; this.vel.set(this.rollDir.x * k, 0, this.rollDir.z * k); const e = this.target(5); if (e) this.face(yawTo(this.pos, e.pos), 12, dt); if (this.t > .22) for (let i = 0; i < 2; i++) this.lean[i] = damp(this.lean[i], 0, 14, dt); if (this.t > .25 && !this.lnd) { this.lnd = true; G.fx.dust(this.pos, 3, .5); G.audio.play('step', 1); } if (this.t > .33) this.set('free'); break; }
      case 'roll': { const k = this.t < .34 ? 7.4 * (1 - this.t * .9) : 2.2; this.vel.set(this.rollDir.x * k, 0, this.rollDir.z * k); if (this.t > .49) this.set('free'); break; }
      case 'parry': {   // tap to parry, keep holding to guard
        this.blk = Math.max(0, this.blk - dt); const g = this.t > .20 || this.blk > 0; if (w && g && this.blk <= 0) this.move(w.x * 1.5, w.z * 1.5, dt, 12); else this.move(0, 0, dt, 14); const e = this.target(5); if (e) this.face(yawTo(this.pos, e.pos), 10, dt);
        if (g && this.blk <= 0 && this.anim.name !== 'block' && I.down.parry) this.anim.play('block', { fade: .1, at: .12 }); if (!I.down.parry && this.t > .27 && this.blk <= 0) { this.guardT = 0; this.set('free'); if (this.anim.name !== 'parry') this.anim.play(null, { fade: .1 }); } break;
      }
      case 'parryHit': this.move(0, 0, dt, 10); if (this.t > .30) this.set('free'); break;
      case 'gbreak': this.move(0, 0, dt, 8); if (this.t > .82) this.set('free'); break;
      case 'rip': {
        const t = this.t; if (t < .38) { this.move(0, 0, dt, 20); const e = this.target(6.5, w); if (e) this.face(yawTo(this.pos, e.pos), 12, dt); } else if (!this.dash) { this.dash = true; this.a = this.pos.clone(); const e = this.target(6.5), D = clamp(e ? dist(e.pos, this.pos) + 1.5 : 3.6, 2.4, 6.2); this.b = this.pos.clone().addScaledVector(fwd(this.yaw), D); G.reach(this.a, this.b, this.r); G.audio.play('rip'); G.shake(.2); G.cam.punch(9); }
        if (this.dash && t < .50) { const u = smooth(.38, .48, t); this.pos.lerpVectors(this.a, this.b, u); trail = 1.6; this.vel.set(0, 0, 0); for (let i = 0; i < 3; i++) G.fx.add.emit(a1.copy(this.pos).lift(rand(.1, .9)), a2.copy(fwd(this.yaw, a3)).multiplyScalar(-rand(1, 5)), { life: .3, s0: .03, c: [.4, 1.8, 3.4], st: .06 }); } else if (t > .5) this.move(0, 0, dt, 16);
        if (t > .74 && !this.cut) { this.cut = true; const d = V().subVectors(this.b, this.a), L2 = d.lengthSq() || 1; G.fx.cut(a1.copy(this.a).lerp(this.b, .5), this.yaw, Math.sqrt(L2) * .42); let n = 0; for (const e of [...G.foes]) { if (e.dead) continue; const u = clamp(a1.subVectors(e.pos, this.a).dot(d) / L2), q = a2.copy(this.a).addScaledVector(d, u); if (dist(q, e.pos) < .95 + e.r) { n++; const s = V(-d.z, 0, d.x).normalize(), c = e.pos.clone().lift(.55 * e.bear.scale); G.fx.stitch(c.clone().addScaledVector(s, -.55).setY(c.y - .25), c.clone().addScaledVector(s, .55).setY(c.y + .25), 11); if (e.hurt(42, this, { kb: 3, launch: true, heavy: true, pierce: true, gd: 45 })) G.landed(e, 1.4); } } G.audio.play('zip'); if (n) { G.stop(.12); G.shake(.4); } }
        if (t > .98) { this.dash = this.cut = false; this.set('free'); } break;
      }
      case 'crush': {
        const t = this.t; if (t > .10 && t < .62) { const u = (t - .10) / .52; this.pos.x = lerp(this.from.x, this.jumpTo.x, smooth(0, 1, u)); this.pos.z = lerp(this.from.z, this.jumpTo.z, smooth(0, 1, u)); this.y = 4 * 1.55 * u * (1 - u * u * .98) * .72; this.vel.set(0, 0, 0); } else this.y = damp(this.y, 0, 30, dt);
        if (t >= .62 && !this.landed) { this.landed = true; this.y = 0; G.audio.play('boom'); G.audio.play('free'); G.shake(.65); G.stop(.10); G.cam.punch(8); G.fx.ring(this.pos, { r: 3.1, life: .7, c: [3.0, 1.5, .5] }); G.fx.ring(this.pos, { r: 2.0, life: .5, c: [2.6, .5, .4] }); G.fx.dust(this.pos, 26, 1.5); G.fx.hearts(a1.copy(this.pos).lift(.5), 14); G.fx.heal(this.pos, 26); this.heal(30); for (const e of [...G.foes]) if (!e.dead && dist(e.pos, this.pos) < 2.6 + e.r) { if (e.hurt(16, this, { kb: 6, heavy: true, gd: 175 })) G.landed(e, .6); } }
        if (t > 1.2) this.set('free'); break;
      }
      case 'hit': this.move(0, 0, dt, 10); if (this.t > .36) this.set('free'); break;
      case 'knock': this.move(0, 0, dt, 5); if (this.t > 1.0) { this.set('free'); this.inv = .5; } break;
      case 'dead': this.move(0, 0, dt, 10); break;
      case 'win': { const b = G.bossE; if (G.duo || this.t < 1.5 || !b || !b.dead) { this.move(0, 0, dt, 10); break; } const d = dist(b.pos, this.pos), y = yawTo(this.pos, b.pos); this.face(y, 8, dt); b.face(y + Math.PI, 3, dt); if (!this.sh && this.anim.name !== 'notoM') this.anim.play('notoM', { fade: .2 });
        if (d > 1.02 && !this.hug) { this.move(Math.sin(y) * 2.4, Math.cos(y) * 2.4, dt, 8); } else { this.move(0, 0, dt, 14); if (!this.hug && this.sh) { this.hug = true; this.anim.play('hug', { fade: .3 }); this.bear.setFace('sleep'); G.audio.play('ready'); } if (Math.random() < dt * 5) G.fx.hearts(a1.set((this.pos.x + b.pos.x) / 2, this.pos.y + 1.1, (this.pos.z + b.pos.z) / 2), 1); } break; }
    }
    const bm = this.sword.userData.bladeMat.uniforms, col = STANCE[this.stance].col; this.col.lerp(a4.setRGB(...col), 1 - Math.exp(-9 * dt)); bm.c.value.copy(this.col); bm.k.value = damp(bm.k.value, .85 + this.thread * .005 + (trail ? 1.0 : 0) + (this.ctrT > 0 ? 1.4 : 0) + (this.st === 'charge' ? clamp(this.t) * 1.6 : 0), 14, dt); bm.uT.value += dt;
    if (this.trT > 0) trail = 1; this.trailK = trail; this.scabbard(dt); this.post(dt); this.bear.group.updateMatrixWorld(); this.bear.tip(a1, .24); this.bear.tip(a2, BLADE.b); this.trail.update(G.time, a1, a2, trail);
  }
  wave() { if (this.thread >= 25) { this.thread -= 25; this.g.slashWave(this, 30); } }
  heal(n) { this.hp = Math.min(this.max, this.hp + n); this.healed = 1; }
  /** cls: n = block or parry, blue = parry only, red = dodge only. Returns 'parry' | 'dodge' | 'block' | 'hit' | null */
  hurt(d, from, { knock = false, cls = 'n', kb = 3, foe = null, sure = false } = {}) {
    const G = this.g; if (this.st === 'dead' || this.st === 'win' || (this.st === 'duel' && !sure) || G.state !== 'play') return null; const src = from.pos || from, ang = Math.abs(angDiff(this.yaw, yawTo(this.pos, src))), away = fwd(yawTo(src, this.pos), V()); d *= G.D.foe * (this.tough || 1); let broke = false;
    if (this.st === 'parry' && ang < 2.0 && cls !== 'red' && !sure) {
      if (this.t < this.win && this.blk <= 0) {
        const mvN = foe?.mvN; this.set('parryHit', mvN === 'lunge' || mvN === 'poke' ? 'parryHitT' : mvN === 'swipe2' || (!foe && Math.random() < .5) ? 'parryHitR' : 'parryHit', { fade: .015 }); this.bear.impact(away.x, away.z, .5); this.vibK = .012; if (foe) { foe.vibK = .03; foe.bear.impact(-away.x, -away.z, 1.3, mvN === 'swipe2' ? -1 : 1); } this.inv = .55; this.gain(20); this.guardT = 9; if (foe) { this.ctr = foe; this.ctrT = 1.15; this.ctrBig = true; } this.thread = Math.min(100, this.thread + 12); G.rest(.6); this.kb.copy(away).multiplyScalar(1.2); this.bear.tip(a1, .35); const p = a1.clone().lerp(a2.copy(src).setY(a1.y), foe ? .22 : .1);
        G.audio.play('parry'); G.fx.star(p, 1.05, [2.2, 1.7, 1.0], .20); G.fx.star(p, .7, [1.2, 1.8, 2.8], .24); G.fx.sparks(p, away.clone().multiplyScalar(-.6).setY(.6), 46, [3.6, 2.4, 1.0], 8.5); G.fx.sparks(p, V(0, 1, 0), 14, [1.2, 2.2, 3.4], 5); G.fx.ring(this.pos, { r: 2.0, life: .45, c: [2.6, 1.9, .9] }); G.stop(.13); G.slow(.18, .55); G.shake(.34); G.cam.close(.8); G.cam.punch(-11); G.flash = 1; G.input.rumble(1, 160); G.stats.parries++; G.cheer(); G.hud.counter(1.1); return 'parry'; }
      const cost = (knock ? 34 : 18) * (this.stance === 'thimble' ? .5 : 1) * (this.saveK || 1); if (cls === 'n' && this.thread >= cost) { this.thread -= cost; this.hp = Math.max(1, this.hp - d * G.D.chip); this.kb.copy(away).multiplyScalar(knock ? 6 : 3.4); this.blk = .26; this.anim.play('blockHit', { fade: .02 }); this.bear.impact(away.x, away.z, knock ? 1 : .6, rand(-.6, .6)); this.vibK = .012; G.audio.play('block'); this.bear.tip(a1, .3); G.fx.sparks(a1, away.clone().multiplyScalar(-1).setY(.4), 12); G.fx.dust(this.pos, 3, .5); G.shake(.14); G.stop(.03); G.input.rumble(.35, 80); return 'block'; }
      broke = true; if (cls === 'n') this.thread = 0; d *= .6;   // out of thread, or a blow only a parry can stop
    }
    const evade = this.st === 'step' || this.st === 'roll'; const red = cls === 'red'; if ((this.inv > 0 || (evade && red && this.t < .27)) && !sure && !(evade && cls === 'blue')) { if (evade && !this.perfect && this.t < (red ? G.D.evR : G.D.ev) * (this.dgN ? .6 : 1)) { this.perfect = true; if (this.st === 'step') { this.anim.play('evade', { fade: .05 }); this.lean = [0, 0]; for (const c of this.cloth) c.gust.set(rand(-6, 6), 4, rand(-6, 6)); } if (foe) { this.ctr = foe; this.ctrT = red ? 1.0 : .8; this.ctrBig = false; this.ctrRed = red; G.hud.counter(red ? .95 : .75); G.rest(.45); } if (red) G.slow(.30, .7); else G.slow(.45, .4); G.audio.play('perfect'); this.gain(red ? 12 : 6); G.fx.ring(this.pos, { r: 1.5, life: .5, c: [.4, 1.5, 2.6] }); G.stats.perfect++; } return 'dodge'; }
    this.bear.impact(away.x, away.z, knock ? 1.7 : 1.2, rand(-1, 1)); this.bear.winceT = .3; this.vibK = .03; this.bear.u.uCutC.value.setRGB(1.2, .3, .15); this.bear.slash(rand(-.09, .09), rand(.36, .60), rand(-.8, .8), rand(.09, .15), ang < 1.6); G.fx.litter(a1.copy(this.pos).lift(.5), away, 4, [.90, .92, .95]); this.hp -= d; this.flash = .7; this.kb.copy(away).multiplyScalar(knock ? kb * 1.4 : kb); this.dash = this.cut = false; this.y = 0; this.ctrT = 0; G.hud.hurt(); G.shake(knock ? .5 : .32); G.stop(.08); G.audio.play(broke ? 'break' : 'hurt'); G.input.rumble(.7, 180); G.fx.fluff(a1.copy(this.pos).lift(.55), null, 9, [.86, .90, .95], .08); G.combo = 0; G.rest(.4); G.hud.taught(cls); if (foe && this.dgT > .1 && this.dgT < .6 && cls !== 'red') G.hud.teach(cls === 'blue' ? 'blue' : 'early');
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.set('dead', 'fall', { fade: .08 }); this.bear.setFace('sleep'); G.lose(); return 'hit'; }
    const back = !broke && !knock && Math.abs(angDiff(this.yaw, yawTo(this.pos, src))) > 1.9, sideK = foe?.mvN === 'swipe' || foe?.mvN === 'sweep' || foe?.mvN === 'cutB' ? 1 : foe?.mvN === 'cutA' ? -1 : rand(-.6, .6); if (!back) this.yaw = yawTo(this.pos, src); if (broke) { this.set('gbreak', 'gbreak', { fade: .03 }); this.inv = .75; this.bear.tip(a1, .3); G.fx.star(a1, 1.1, [3, .8, .4], .2); G.fx.sparks(a1, null, 20, [3, 1, .4], 6); } else if (knock) { this.set('knock', 'knock', { fade: .04 }); this.inv = 1.15; } else { this.set('hit', foldOf(this.yaw, Math.atan2(away.x, away.z), sideK), { fade: .03 }); this.inv = .55; } return 'hit';
  }
}
// =============================================================== dyed bears
export const TYPES = {   // gd: guard. weak: the stance that opens it
  brawler: { kind: 'red', style: 'fists', hp: 82, gd: 62, weak: 'needle', sp: 2.7, moves: ['swipe', 'swipe', 'lunge', 'swipe', 'pounce'], ring: 1.9, scale: 1 },
  hammer: { kind: 'red', style: 'hammer', hp: 155, gd: 125, weak: 'thimble', sp: 2.15, moves: ['slam', 'sweep', 'poke'], ring: 2.3, scale: 1.10, poise: true },
  thrower: { kind: 'red', style: 'fists', hp: 56, gd: 32, frail: true, weak: 'ribbon', sp: 2.6, moves: ['throw'], ring: 4.8, scale: .92 },
  boss: { kind: 'boss', style: 'hammer', hp: 1780, gd: 330, weak: 'thimble', sp: 2.2, moves: ['slam', 'sweep', 'leap', 'poke', 'throw'], ring: 2.9, scale: 1.95, poise: true }
};
export const MOVES = {   // start range, active window, tracking ends, step-in
  swipe: { rng: 1.4, on: [.585, .69], dmg: 13, track: .54, lun: [.48, .63, .85], reach: .84, arc: .9, chain: 'swipe2' },
  swipe2: { rng: 1.6, on: [.355, .46], dmg: 13, track: .31, lun: [.24, .40, .85], reach: .84, arc: .9 },
  lunge: { rng: 3.0, min: 1.0, on: [.715, .80], dmg: 17, track: .68, lun: [.61, .77, 2.4], reach: .92, arc: .8, cls: 'blue' },
  pounce: { rng: 3.6, min: 1.5, on: [.82, 1.06], dmg: 17, track: .60, leap: [.62, 1.02], off: .45, reach: .62, arc: 3.2, knock: true, cls: 'red' },
  slam: { rng: 1.9, on: [.785, .86], dmg: 25, track: .66, lun: [.62, .80, .8], front: .98, reach: .74, arc: 3.2, knock: true, slam: true, cls: 'red' },
  sweep: { rng: 1.75, on: [.80, 1.14], dmg: 18, track: .6, lun: [.74, 1.1, .9], reach: 1.25, arc: 3.2, knock: true },
  poke: { rng: 2.5, on: [.735, .84], dmg: 20, track: .69, lun: [.67, .79, 1.5], front: .55, reach: .92, arc: .9, knock: true, cls: 'blue' },
  throw: { rng: 9, min: 0, on: [.785, .80], dmg: 9, track: .78 },
  leap: { rng: 8, min: 2.2, on: [1.22, 1.30], dmg: 25, track: .70, leap: [.72, 1.23], reach: 1.35, arc: 3.2, knock: true, slam: true, cls: 'red' }
};
export const BLUE = [.35, 1.5, 4.6], RED = [4.6, .30, .16];
export class Foe extends Actor {
  constructor(g, type, pos) {
    const T = TYPES[type]; super(g, T.kind.length ? (Array.isArray(T.kind) ? pick(T.kind) : T.kind) : 'red', FOE, T.style, { scale: T.scale * (T.boss || type === 'boss' ? 1 : rand(.96, 1.04)), maxShells: T.boss || type === 'boss' ? 20 : 14 }); this.T = T; this.weak = T.weak; this.type = type; this.boss = type === 'boss' || !!T.boss; this.max = this.hp = T.hp * (1 + (g.loop || 0) * .35); this.gdM = this.gd = T.gd * (1 + (g.loop || 0) * .2); this.gdT = 0; this.prov = 0; this.pos.copy(pos); this.yaw = yawTo(pos, g.player.pos); this.top = 3.4; this.side = Math.random() < .5 ? -1 : 1; this.cool = rand(.4, 1.1); this.streak = 0; this.barT = 0; this.phase = 0; this.guard = 0;
    if (this.equip) this.equip(); if (T.style === 'hammer' && !this.mal) { this.mal = mallet(g.tex, 1, this.boss); this.bear.weapon.add(this.mal); this.trail = new Trail(g.scene, this.boss ? [1.6, .22, .08] : [.8, .38, .14]); } if (type === 'thrower') { this.hand = orb(); this.hand.visible = false; this.bear.weapon.add(this.hand); this.hand.position.y = .06; }
    if (type === 'boss') { this.hand = orb(); this.hand.visible = false; this.bear.weapon.add(this.hand); this.hand.position.y = -.05; } this.st = 'drop'; this.t = 0; this.y = 6 + rand(1.5); this.vy = 0; if (this.boss) { this.bear.group.updateMatrixWorld(true); if (type === 'boss') this.cloth = cape(this.bear, g.scene); } this.anim.play(T.style === 'hammer' ? 'leap' : 'pounce', { at: T.style === 'hammer' ? .9 : .8, speed: 0, fade: 0 });
  }
  set(s, clip, o) { this.st = s; this.t = 0; this.mv = null; if (this.hand) this.hand.visible = false; if (clip !== undefined) this.anim.play(clip, o); }
  soon(n) { return !this.boss && this.g.clash(this, n, MOVES); }   // two bears never talk over each other
  begin(name) { this.past = false; this.chs = null; this.gls = null; this.streak = 0; this.prov = 0; const D = this.g.D, S = (this.boss ? (this.phase > 1 ? 1.16 : 1.0) : 1 + Math.min(.25, (this.g.loop || 0) * .08)) * D.tempo; this.set('attack', name, { fade: name === 'swipe2' ? .08 : .13, speed: S }); this.mvN = name; this.mv = MOVES[name]; this.S = S; this.hitP = false; this.warned = false; this.fired = false; if (name === 'throw' && this.hand) this.hand.visible = true; if (this.type === 'boss' && name === 'throw' && this.mal) this.mal.visible = false; }
  /** Returns 'block' (stopped by the guard), 'break' (guard shattered), 'hit', or null when nothing happened. */
  hurt(d, from, { kb = 2, launch = false, heavy = false, gd = 8, stance = null, pierce = false, exec = false, full = false, clip = '', pair = false } = {}) {
    if (this.pr && !pair) return null;
    const bit = CUTS[clip];   // the body answers every blow, whatever the rules make of it
    if (this.dead || this.st === 'drop' || this.st === 'duel') return null; if (this.calm) { d *= 2.4; this.startle?.(from); } const G = this.g, D = G.D, dir = yawTo(from.pos, this.pos), open = this.st === 'broken'; this.barT = 4; this.gdT = 2.4;
    const facing = Math.abs(angDiff(this.yaw, yawTo(this.pos, from.pos))) < 1.7, up = this.st === 'stalk' || this.st === 'blk', push = k => { const s = bit ? bit[0] : 0, L = fwd(dir + Math.PI / 2, a2); a1.set(Math.sin(dir), 0, Math.cos(dir)).addScaledVector(L, s * .8); this.bear.impact(a1.x, a1.z, k * (this.boss ? .55 : 1), s || rand(-.5, .5)); this.vibK = (heavy ? .030 : .020) * this.bear.scale; }, g = gd * (stance ? ((STANCE[stance].as || stance) === this.weak ? 1.6 : .5) : 1), posture = heavy && !open && !pierce && !exec; if (posture) { d *= HEAVY_CHIP; this.gdP = .2; }
    if (up && facing && !pierce && !exec) {
      push(heavy ? .8 : .4);
      this.gd -= g; if (heavy) { this.hp -= d * (this.boss ? D.boss : D.me); if (this.hp <= 0) { if (!G.curtain(this)) this.free(dir); return 'hit'; } } if (this.gd <= 0) { this.shatter(dir); return 'break'; }
      this.kb.copy(fwd(dir, a1)).multiplyScalar((heavy ? 3.4 : 1.6) * (this.boss ? .3 : 1)); if (++this.prov >= D.prov + (this.boss ? 1 : 0) && !heavy) { this.prov = 0; this.punish = true; this.cool = 0; } this.set('blk', 'blk', { fade: .02 }); this.guard = 1; return 'block';
    }
    const wind = this.st === 'attack' && !this.boss && !heavy && !exec && !pierce && this.mv && !this.T.small && !this.T.frail && this.t * this.S < (this.mv.hits ? this.mv.hits[this.mv.hits.length - 1][1] : this.mv.on[1]); if (this.st === 'spent' && !exec) { d *= 2; this.streak = -1; } if (wind) { d *= D.brace; G.hud.teach('brace'); }   // braced behind its own swing: trading cuts with it is a poor deal
    d *= this.boss ? D.boss * (this.st === 'roar' ? .3 : 1) : D.me; if (open) d *= exec ? 1.6 : heavy ? 1.15 : 2; this.hp -= d; this.flash = .55; push(heavy ? 1.3 : .95); this.bear.winceT = .22; if (bit && !posture && !exec) this.wound(clip, stance ? STANCE[stance].tr : BLUE); if (this.boss) kb *= .12; this.kb.copy(fwd(dir, a1)).multiplyScalar(kb); this.bear.kick(-1.6); if (this.hp <= 0) { if (pair || !G.curtain(this)) this.free(dir, exec, launch || heavy ? 0 : bit ? bit[0] || .5 : 0); return 'hit'; }
    if (this.type === 'boss') { const f = this.hp / this.max; if ((f < .66 && this.phase === 0) || (f < .33 && this.phase === 1)) { this.phase++; this.weak = ['thimble', 'needle', 'ribbon'][this.phase]; this.gd = this.gdM; this.set('roar', 'roar', { speed: 1.35 }); G.bossPhase(this); return 'hit'; } } if (this.boss) { if (this.newPhase?.(dir)) return 'hit'; if (!open) { this.gd -= g * .6; if (this.gd <= 0) this.shatter(dir); } return 'hit'; }
    const foldc = bit && !bit[0] && bit[1] > 1 ? 'foldD' : foldOf(this.yaw, dir, bit ? bit[0] : rand(-1, 1), heavy); if (this.st === 'knock' && this.t < .9) return 'hit'; const m = this.mv; if (posture) { this.gd -= g; if (this.gd <= 0) { this.shatter(dir); return 'break'; } }
    if (m && !exec && !full && (this.T.poise || wind || (m.cls && !heavy))) return 'hit';   // light cuts do not stop a swing, heavies do, and only a full charge or a break stops a mallet
    if (launch && !posture) { this.streak = 0; this.gd = Math.min(this.gdM, this.gd + this.gdM * .5); this.yaw = dir + Math.PI; this.set('knock', 'knock', { fade: .04 }); }
    else if (open && this.t < 1.75) { const n = foldc; const t = this.t; this.set('broken', n, { fade: .03 }); this.t = t; this.bent = true; }
    else { if (++this.streak > 1) { this.streak = 0; this.gd = Math.min(this.gdM, this.gd + this.gdM * .5); this.set('hop', 'hop', { fade: .05 }); this.hopD = dir + rand(-.7, .7); G.audio.play('dodge'); return 'hit'; } this.set('flinch', foldc, { fade: .03 }); }
    return 'hit';
  }
  /** A slit in the fabric where the blade went, on whichever side faces it. */
  wound(clip, col) { const P = this.g.player, b = CUTS[clip] || [0, .4], front = Math.abs(angDiff(this.yaw, yawTo(this.pos, P.pos))) < 1.6, pt = Math.abs(b[1]) > 1.2 && (clip === 'n3' || clip === 'thrust' || clip === 'ripN'); this.bear.u.uCutC.value.setRGB(col[0] * 1.6, col[1] * 1.6, col[2] * 1.6); this.bear.slash(rand(-.07, .07), rand(.40, .59), (front ? 1 : -1) * b[1] + rand(-.2, .2), pt ? rand(.05, .07) : rand(.12, .18), front); a1.copy(this.pos).lift(rand(.4, .6) * this.bear.scale).addScaledVector(fwd(yawTo(this.pos, P.pos), a2), this.r); this.g.fx.litter(a1, fwd(yawTo(P.pos, this.pos), a3), 3); }
  /** Cut, but not down yet. */
  hold() { this.y = 0; this.air = false; this.token = false; if (this.mal) this.mal.visible = true; this.set('held', 'stuck', { fade: .03 }); this.kb.set(0, 0, 0); this.vel.set(0, 0, 0); }
  /** Guard torn open. */
  shatter(dir, soft) { const G = this.g, S = this.bear.scale; G.rest(.35); this.y = 0; this.air = false; this.token = false; this.set('broken', 'broken', { fade: .04, speed: this.boss ? .72 : 1 }); this.gd = 0; this.kb.copy(fwd(dir, a1)).multiplyScalar(this.boss ? .8 : 3.2); if (this.mal) this.mal.visible = true; this.flash = .4; a1.copy(this.pos).lift(.66 * S).addScaledVector(fwd(this.yaw, a2), .3 * S); if (!soft) { G.audio.play('break', 1, this.pos); G.fx.star(a1, 1.0 * Math.sqrt(S), [2.2, 1.3, .5], .16); G.fx.shards(a1, fwd(dir, a2).setY(.5), 16); G.fx.sparks(a1, null, 18, [3.4, 2, .7], 6); G.stop(.13); G.shake(.38); G.cam.punch(-6); G.input.rumble(.9, 150, 1); G.stats.breaks++; } }
  /** clean: a counter or a duel, so the bear folds where it stands. side: spun round by a wide cut. */
  free(dir, clean, side = 0) {
    const G = this.g; this.dead = true; const fall = clean || this.boss || (side && Math.random() < .35) ? 'freedK' : side > 0 ? 'freedS' : side < 0 ? 'freedSR' : 'freed'; if (this.pr) { this.st = 'freed'; this.t = 0; this.mv = null; } else this.set('freed', fall, { fade: fall === 'freedK' ? .12 : .05, speed: this.boss ? .75 : 1 }); G.fx.litter(a1.copy(this.pos).lift(.5 * this.bear.scale), fwd(dir, a2), this.boss ? 40 : 12); G.fx.gust(this.pos, null, 1.6, 2); if (!this.pr) this.yaw = dir + Math.PI; this.kb.copy(fwd(dir, a1)).multiplyScalar(this.pr ? 0 : this.boss ? 1.5 : fall === 'freedK' ? .8 : side ? 3 : 4.5); this.bear.setFace('hurt'); G.audio.play('free', 1, null, .13); a1.copy(this.pos).lift(.6 * this.bear.scale); G.fx.dye(a1, UP, this.boss ? 60 : 24); G.fx.star(a1, 1.2 * this.bear.scale, [1.6, .5, .3], .28); G.fx.ring(this.pos, { r: 1.7 * this.bear.scale, life: .6, c: [2.4, .5, .35] });
    G.freed(this); this.drops?.(); if (this.mal) { G.dropProp(this.mal, this.boss); this.mal = null; } if (this.boss && !this.pr) G.cam.film?.(G.player, this, 3.4); this.trail?.update(G.time + 9, a1, a1, 0);
  }
  strike() {   // resolve the attack against the player
    const G = this.g, P = G.player, m = this.mv; if (this.flowT > 0) return; const S = this.bear.scale; a3.copy(this.pos); if (m.front) a3.addScaledVector(fwd(this.yaw, a1), m.front * S); const d = dist(a3, P.pos), late = !m.shoot && m.cls !== 'blue' && (P.st === 'step' || P.st === 'roll') && P.inv > 0 && P.t < (m.cls === 'red' ? G.D.evR : G.D.ev) && dist(a3, P.dgP) < m.reach * S + P.r * .7 && Math.abs(angDiff(this.yaw, yawTo(this.pos, P.dgP))) < m.arc && Math.abs(P.gy - this.gy) < 1;   // late: they left the spot at the last moment, which is a perfect dodge whichever way they went
    if (late) { this.hitP = true; P.hurt(m.dmg, this, { cls: m.cls, foe: this }); return; } if (d > m.reach * S + P.r * .7) return; if (P.y > .8 || Math.abs(P.gy - this.gy) > 1.3 + Math.max(0, S - 1) * .8) return; if (Math.abs(angDiff(this.yaw, yawTo(this.pos, P.pos))) > m.arc && dist(this.pos, P.pos) > .4) return;
    if (this.boss && this.mal && (this.mvN === 'sweep' || this.mvN === 'wring')) { const w = this.bear; w.tip(a1, 0); w.tip(a2, (this.T.edge || [.3, .74])[1] + .08); const dx = a2.x - a1.x, dz = a2.z - a1.z, u = clamp(((P.pos.x - a1.x) * dx + (P.pos.z - a1.z) * dz) / (dx * dx + dz * dz + 1e-6)); if (Math.hypot(a1.x + dx * u - P.pos.x, a1.z + dz * u - P.pos.z) > P.r + .30 * S && d > .75 * S) return; }   // the head of the mallet has to come round to you
    this.hitP = true; G.blowAt = G.time; const r = P.hurt(m.dmg * (this.type === 'boss' && G.story && G.diff === 'lethal' ? .80 : 1), this, { knock: m.knock, cls: m.cls, foe: this }); if (r === 'parry') { const dir = yawTo(P.pos, this.pos); if (this.boss) { this.gd -= 95; this.flash = .6; if (this.gd <= 0) this.shatter(dir); else { if (m.flow) { this.hitP = false; this.flowT = m.flow; } else { this.set('blk', 'flinch', { fade: .03, speed: .8 }); this.cool = .7; } } } else this.shatter(dir, true); }
  }
  glint(c) { const G = this.g, S = this.bear.scale; this.bear.bones.head.getWorldPosition(a1); a1.y += .34 * S; a1.addScaledVector(fwd(this.yaw, a2), .16 * S); this.gls = G.fx.glint(a1, (c === 'red' ? .95 : .85) * Math.sqrt(S), c === 'red' ? RED : BLUE, c === 'red'); G.audio.play(c, 1, this.pos); G.hud.teach(c); this.bear.u.uGlow.value.setRGB(...(c === 'red' ? [.9, .04, .02] : [.05, .28, 1.0])); }
  update(dt) {
    if (this.mind?.(dt)) return; const G = this.g, D = G.D, P = G.player, p = this.pos, S = this.bear.scale; this.t += dt; this.barT -= dt; this.gdT -= dt; this.gdP -= dt; if (this.gdT <= 0 && this.st !== 'broken') this.gd = Math.min(this.gdM, this.gd + this.gdM * .22 * dt); const gl = this.bear.u.uGlow.value; if (gl.r + gl.b > .001) gl.multiplyScalar(Math.exp(-3.2 * dt)); const d = dist(p, P.pos), to = yawTo(p, P.pos); let trail = 0;
    this.lookP = P; this.lookW = { stalk: .9, spent: .3, attack: .45, blk: .6, duel: 1, roar: .4, flinch: .2, sit: .8, leave: .4 }[this.st] ?? 0; this.effort = this.st === 'attack' ? 1 : 0; this.mend = this.st === 'leave' || this.st === 'sit'; this.tired = damp(this.tired || 0, 0, 6, dt);
    switch (this.st) {
      case 'drop': this.vy -= 26 * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.anim.speed = 1; this.anim.play('hop', { at: .43, fade: .05 }); this.set('stalk', undefined); this.cool = rand(.5, 1.5) + (this.boss ? 1.6 : 0); G.audio.play(this.boss ? 'boom' : 'thud', 1.2); G.fx.dust(p, this.boss ? 30 : 12, S * 1.1); G.shake(this.boss ? .8 : .16); if (this.boss) { G.fx.ring(p, { r: 4, life: .8, c: [2.5, .5, .2] }); this.set('roar', 'roar', { fade: .2 }); G.audio.play('roar'); } } break;
      case 'duel': this.move(0, 0, dt, 12); this.face(to, 8, dt); break;   // the standoff drives it
      case 'blk': this.move(0, 0, dt, 9); this.face(to, 9, dt); if (this.t > (this.punish ? .16 : .32)) this.set('stalk', undefined); break;
      case 'stalk': {
        const sf = !!G.sf; this.cool -= sf ? 0 : dt * (P.st === 'dead' ? 0 : 1); this.face(to, 7, dt); const ring = sf ? 4.4 : this.T.ring + (this.token ? 0 : this.boss ? .55 : 1.15), err = d - ring; let f = clamp(err * 1.4, -1, 1), s = (Math.abs(err) < 1.1 ? .55 : .15) * this.side; if (Math.random() < dt * (this.boss ? .35 : .15)) this.side *= -1; if (!sf && !this.boss && !this.seen_) s = -Math.sign(angDiff(to + Math.PI, G.cam.head)) * .95; if (sf) { s = 0; f = d < 2 ? -1 : G.field && G.sf.e === this && d > 3.4 ? .8 : 0; }
        if (this.punish && this.st === 'stalk') { if (this.punishN) this.next = this.punishN; else this.punishN = this.next = this.T.punish ? pick(this.T.punish) : this.T.style === 'hammer' ? (d > 1.5 ? 'poke' : pick(['poke', 'sweep'])) : pick(['swipe2', 'swipe2', 'lunge']); if (this.soon(this.next) && this.t < 1.2) { this.move(0, 0, dt, 9); break; } this.punish = false; this.punishN = null; this.token = true; if (this.next !== 'lunge' || d > .9) { const n = this.next; this.next = null; this.begin(n); break; } }
        if (!this.token && !sf && !this.anim.clip && d > 1.7 && this.cool > .5 && Math.random() < dt * .30) this.anim.play(this.T.taunt ? pick(this.T.taunt) : this.T.style === 'hammer' ? 'tHeft' : pick(['tBeat', 'tCome', 'tBeat']), { fade: .16, speed: rand(.9, 1.15) * (this.boss ? .75 : 1) });   // waiting, not idling
        const mv = this.token && this.next ? MOVES[this.next] : null;
        if (mv) { f = d > mv.rng * (this.next === 'throw' ? 1 : S * .92) ? 1 : mv.min && d < mv.min ? -.8 : 0; s = 0; } const sp = this.T.sp * (mv ? 1.35 : 1) * (this.hurry || 1), c = Math.cos(to), n = Math.sin(to); let gx = n * f, gz = c * f; const W = f > 0 && this.path?.(d); if (W) { gx = W.x * f; gz = W.z * f; s = 0; this.face(Math.atan2(W.x, W.z), 9, dt); } this.move((gx + c * s) * sp, (gz - n * s) * sp, dt, 7);
        if (this.token && !this.next) { let L = this.T.moves; if (this.type === 'thrower' && d < 1.7) L = ['swipe']; if (this.T.close && d < 1.9) L = this.T.close; if (this.T.chase && d > 2.8 && Math.random() < .75) L = this.T.chase; if (this.type === 'brawler' && !G.wave && !G.loop) L = ['swipe', 'swipe', 'lunge']; L = L.filter(m => m !== 'leap' || d > 2.6 || this.phase > 0).filter(m => m !== 'throw' || !this.boss || d > 2.5); if (this.boss) { do this.next = pick(L); while (this.next === this.was && L.some(m => m !== this.was)); this.was = this.next; } else { this.next = L[(this.turnI = (this.turnI ?? -1) + 1) % L.length]; } }   // ordinary bears go round their moves in the same order every time, so they can be learnt
        if (mv && (!mv.min || d >= mv.min * .9 || this.stuck > .8) && d <= mv.rng * (mv.leap || this.next === 'throw' ? 1.3 : S) && Math.abs(angDiff(this.yaw, to)) < .5 && !this.soon(this.next)) { const n_ = this.next; this.next = null; this.stuck = 0; this.begin(n_); } else if (mv && !(!this.boss && this.soon(this.next))) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 2.4) { this.next = null; this.stuck = 0; } } break;
      }
      case 'attack': {
        const m = this.mv, t = this.t * this.S, lead = m.cls === 'red' ? (m.leap ? .52 : .43) : m.cls ? .44 : .28; if (this.gls && this.y > .02) { this.bear.bones.head.getWorldPosition(a1); a1.y += .34 * S; for (const q of this.gls) q.pos.copy(a1); } if (t < m.track) this.face(this.T.lead && m.lun && m.rng > 4 ? yawTo(p, a1.copy(P.pos).addScaledVector(P.vel, this.T.lead)) : to, this.boss ? 4.5 : 8, dt); if (!this.warned && t > m.on[0] - lead) { this.warned = true; if (m.cls) this.glint(m.cls); else if (this.mvN !== 'throw') G.audio.play('tell', this.boss ? .7 : 1, this.pos); } this.flowT -= dt; m.run?.(this, t, dt);
        let vx = 0, vz = 0; if (m.charge && t > m.charge[0] && t < m.charge[1]) { const f = fwd(this.yaw, a1); vx = f.x * m.charge[2]; vz = f.z * m.charge[2]; } if (m.hits) { for (const h of m.hits) { if (t > h[0] && t - dt * this.S <= h[0]) { this.hitP = false; this.flowT = 0; this.chk = false; G.audio.play('swing', .7, this.pos); } if (t > h[0] - .16 && t < h[1]) trail = 1; if (h[2] && t > h[0] - .12 && t < h[0] + .02) { if (t - dt * this.S <= h[0] - .12) this.gap = Math.min(h[2] * S, Math.max(0, d - .62 * S)); const f = fwd(this.yaw, a1), k = d > .55 * S ? this.gap / .14 : 0; vx = f.x * k; vz = f.z * k; } } if (t < m.hits[m.hits.length - 1][0] - .05) this.face(to, 7, dt); } if (m.lun && t > m.lun[0] && t < m.lun[1]) { if (t - dt * this.S <= m.lun[0]) this.gap = Math.min(m.lun[2] * S, Math.max(0, d - .62 * S)); const f = fwd(this.yaw, a1), k = d > .55 * S ? this.gap / (m.lun[1] - m.lun[0]) * this.S : 0; vx = f.x * k; vz = f.z * k; }
        if (m.lun && !m.leap && !m.charge && !m.hits && m.cls !== 'red' && t < m.on[0] && P.dgT < .7) {   // a dodge made too early is followed. Blue follows any dodge
          const left = (m.on[0] - t) / this.S; if (left < .32 && (m.cls || P.dgT + left > D.dg)) { this.face(to, 16, dt); if (t > Math.min(m.lun[0], m.on[0] - .16)) { this.chs ??= Math.max(D.chase, m.lun[2] * S) + (m.cls ? .5 : 0); const want = d - .66 * S, k = this.chs > 0 && want > 0 ? Math.min(m.cls ? 13 : 9, want / Math.max(.03, left)) : 0; this.chs -= k * dt; const f = fwd(this.yaw, a1); vx = f.x * k; vz = f.z * k; } } }
        if (m.leap) { const [q, r] = m.leap; if (t > q && t < r) { if (!this.air) { this.air = true; this.la = p.clone(); this.lb = P.pos.clone().addScaledVector(fwd(to, a1), -(m.off || .25) * S).addScaledVector(P.vel, this.T.lead || 0); const L = dist(this.la, this.lb), M = m.far || (this.boss ? 6.5 : 3.8); if (L > M) this.lb.lerpVectors(this.la, this.lb, M / L); G.audio.play('swing'); G.fx.dust(p, 8, .8 * S); } const u = (t - q) / (r - q); p.x = lerp(this.la.x, this.lb.x, u); p.z = lerp(this.la.z, this.lb.z, u); this.y = 4 * u * (1 - u) * (m.hop || (this.boss ? 1.9 : .75)); this.vel.set(0, 0, 0); } else if (this.air) { this.air = false; this.y = 0; G.audio.play('thud', this.boss ? 2 : 1); G.fx.dust(p, 14, S); G.shake(this.boss ? .5 : .14); } }
        if (this.mal && this.mvN !== 'throw' && !m.hits) trail = t > m.on[0] - .16 && t < m.on[1] + .02 ? 1 : 0; const wh = t > m.on[0] - .07 && !m.hits && !m.shoot; if (wh && !this.whoosh) { this.whoosh = true; if (this.mvN !== 'throw') G.audio.play(this.mal ? 'heavy' : 'swing', .8); } if (!wh) this.whoosh = false; this.move(vx, vz, dt, vx || vz ? 40 : 12);
        if (m.hits ? m.hits.some(h => t > h[0] && t < h[1]) : t > m.on[0] && t < m.on[1] + .02) { if (m.shoot) { if (!this.fired) { this.fired = true; m.shoot(this); } } else if (this.mvN === 'throw') { if (!this.fired) { this.fired = true; this.hand.visible = false; if (this.mal) this.mal.visible = true; const n = this.boss ? 3 + this.phase : 1; for (let i = 0; i < n; i++) G.throwOrb(this, (i - (n - 1) / 2) * .30); G.audio.play('throw'); } } else if (!this.hitP) { this.strike(); if (this.st !== 'attack') break; } }
        if (m.slam && !this.fired && t > m.on[1] - .04) { this.fired = true; const q = a1.copy(p).addScaledVector(fwd(this.yaw, a2), m.front ? m.front * S : .5).clone(); G.audio.play(this.boss ? 'boom' : 'thud', 1.5); G.shake(this.boss ? .7 : .28); G.fx.dust(q, this.boss ? 26 : 14, S); G.fx.ring(q, { r: 1.3 * S, life: .45, c: [1.8, .7, .25] }); G.fx.crater(q, .42 * S); if (this.boss && (this.mvN === 'leap' || this.phase > 0)) G.shock(q, this); }
        if (m.chain && t > m.on[1] + .06 && !this.chk) { this.chk = true; if (d < 1.8 + (this.boss ? 0 : .2) && (this.boss ? Math.random() < D.chain : D.chain > .5 || this.turnI % 2 === 0)) { this.begin(m.chain); this.chk = true; break; } } if (t < m.on[0]) this.chk = false;
        if (this.anim.done || this.anim.name !== this.mvN) { this.y = 0; this.air = false; this.token = false; this.chk = false; const far = this.mvN === 'throw' || m.shoot; if (this.boss || far) this.set('stalk', undefined); else { this.set('spent', 'spent', { fade: .12 }); G.rest(D.beat); } this.cool = (this.boss ? rand(.35, .9) - this.phase * .12 : rand(...D.cool)) * (this.T.rest || 1); } break;
      }
      case 'spent': if (this.t < .02 + dt) { G.fx.fluff(a1.copy(p).lift(.95 * S), null, 3, [.95, .93, .9], .05); if (d < 2.6) G.hud.teach('spent'); }  this.move(0, 0, dt, 9); this.face(to, 2.5, dt); if (this.t > D.spent * (this.T.poise ? 1.2 : 1)) { this.set('stalk', undefined); if (this.anim.name === 'spent') this.anim.play(null, { fade: .18 }); } break;   // it has had its turn: guard down, out of puff, yours for the taking
      case 'paired': if (!this.pr) this.set('stalk', undefined); break;
      case 'held': this.move(0, 0, dt, 20); if (this.t > 1.5) this.set('stalk', undefined); break;
      case 'flinch': this.y = damp(this.y, 0, 20, dt); this.move(0, 0, dt, 9); this.air = false; if (this.t > .40) { this.set('stalk', undefined); this.cool = Math.max(this.cool, .3); } break;
      case 'hop': { this.air = false; const u = clamp(this.t / .46); this.y = 4 * u * (1 - u) * .28; const k = this.t < .46 ? 5.2 : 0; this.move(Math.sin(this.hopD) * k, Math.cos(this.hopD) * k, dt, 30); this.face(to, 10, dt); if (this.t > .54) { this.y = 0; this.set('stalk', undefined); this.cool = rand(0, .3); } break; }
      case 'knock': { this.air = false; const u = clamp(this.t / .5); if (!this.fell) this.y = 4 * u * (1 - u) * .45; this.move(0, 0, dt, 9); if (this.t > .5 && !this.lnd) { this.lnd = true; G.audio.play('thud', .8); G.fx.dust(p, 10, .8); } if (this.t > 1.42) { this.lnd = false; this.set('stalk', undefined); this.cool = rand(.4, 1.1); } break; }
      case 'broken': { this.y = damp(this.y, 0, 20, dt); this.air = false; this.move(0, 0, dt, 8); if (this.bent && this.anim.done) { this.bent = false; this.anim.play('broken', { fade: .12, at: .5, speed: this.boss ? .72 : 1 }); } if (Math.random() < dt * 7) { this.bear.bones.head.getWorldPosition(a1); a1.y += .42 * S; a1.x += rand(-.2, .2); a1.z += rand(-.2, .2); G.fx.star(a1, .25, [3, 2.2, .7], .4); } if (this.t > (this.boss ? 2.7 : 1.95)) { this.gd = this.gdM; this.bent = false; if (this.anim.clip) this.anim.play(null, { fade: .15 }); this.set('stalk', undefined); this.cool = .5; } break; }
      case 'roar': this.move(0, 0, dt, 9); this.y = 0; this.face(to, 4, dt); if (this.t > (this.phase ? 1.35 : 1.8)) { this.set('stalk', undefined); this.cool = .3; } break;
      case 'freed': {
        this.move(0, 0, dt, 6); this.y = damp(this.y, 0, 16, dt); const u = this.bear.u; u.uDye.value = clamp(1 - (this.t - .15) / 1.5); if (this.t < 1.5 && Math.random() < dt * 26) { a1.copy(p); a1.y += rand(.1, .8) * S * (1 - this.t * .4); a1.x += rand(-.25, .25) * S; a1.z += rand(-.25, .25) * S; G.fx.dye(a1, null, 1); } if (this.t > 1.0 && this.bear.faceName === 'hurt') { this.bear.setFace('sleep'); G.fx.hearts(a1.copy(p).lift(1.0 * S), 3); }
        if (this.t > (this.boss ? 1e9 : 3.4)) { this.seat = G.seat(this); this.bear.setFace('calm'); this.anim.style = 'calm'; this.set('leave', null, { fade: .5 }); } break;
      }
      case 'leave': { const q = this.seat, e = dist(p, q), y = yawTo(p, q); if (e > .15 && this.t < 9) { this.face(y, 6, dt); this.move(Math.sin(this.yaw) * 2.3, Math.cos(this.yaw) * 2.3, dt, 6); } else { this.move(0, 0, dt, 10); this.face(yawTo(p, V()), 5, dt); if (Math.abs(angDiff(this.yaw, yawTo(p, V()))) < .15) this.set('sit', 'sit', { fade: .45 }); } break; }
      case 'sit': this.move(0, 0, dt, 9); if (this.clapT > 0) { this.clapT -= dt; if (this.anim.name !== 'clap') this.anim.play('clap', { fade: .2, speed: rand(.9, 1.15) }); } else if (this.anim.name === 'clap') this.anim.play('sit', { fade: .4 }); break;
    }
    const cover = this.st === 'blk' || (this.st === 'stalk' && !this.token && d < 3.2 && !G.sf); this.guard = damp(this.guard, cover ? 1 : 0, cover ? 12 : 7, dt); if (this.st === 'freed' || this.st === 'sit') this.bear.spr.sq.t = 0; this.pr?.foe(dt); this.post(dt);
    if (this.trail && this.mal) { const q = this.T.edge || [.30, .74]; this.bear.group.updateMatrixWorld(); if (!this.dead && this.y < .02) this.bear.rest_(q[1], this.pos.y + (this.T.style === 'blade' ? .03 : .17 * S)); this.bear.tip(a1, q[0]); this.bear.tip(a2, q[1]); this.trail.update(G.time, a1, a2, trail, .13); } if (this.dead && this.trail) { this.trail.o.visible = false; }
  }
}
// =============================================================== director
export const WAVES = [
  { name: 'Loose threads', sub: 'Heavies break the guard. Lights do the cutting.', foes: ['brawler', 'brawler', 'brawler'] },
  { name: 'Button storm', sub: 'Ribbon for the throwers, Needle for the brawlers.', foes: ['brawler', 'thrower', 'brawler', 'thrower', 'brawler'] },
  { name: 'The mallet', sub: 'Mallets shrug off light cuts. Break them with Thimble.', foes: ['brawler', 'hammer', 'thrower', 'brawler', 'hammer'] },
  { name: 'Jokers', sub: 'Small ones first, or the jester gets behind you.', foes: ['jest', 'cub', 'cub', 'brawler', 'jest', 'cub'] },
  { name: 'Kitchen duty', sub: 'Pot lids stop light cuts. Break them with Thimble.', foes: ['shield', 'thrower', 'brawler', 'shield', 'thrower', 'brawler'] },
  { name: 'Straw and cork', sub: 'Swords up close, corks from the back.', foes: ['blade', 'gun', 'brawler', 'blade', 'gun', 'brawler'] },
  { name: 'Dyed in the wool', sub: 'Bring every one of them back.', foes: ['brawler', 'hammer', 'thrower', 'blade', 'shield', 'jest', 'cub', 'cub'] },
  { name: 'Big Red', sub: 'His weak point changes. So should your stance.', foes: ['boss'], boss: true }
];
const SEATS = [[-5.9, -5.2], [-4.2, -5.7], [-1.0, -5.8], [5.4, -5.4], [6.4, -4.2], [6.5, -1.4], [6.5, .4], [-6.4, -3.6], [-6.4, 1.2], [-2.6, 5.7], [2.4, 5.7], [4.4, 5.5]];
export class Game {
  constructor(o) { Object.assign(this, o); this.foes = []; this.pals = []; this.orbs = []; this.waves = []; this.shocks = []; this.props = []; this.time = 0; this.state = 'title'; this.scale = 1; this.slowT = 0; this.slowK = 1; this.stopT = 0; this.shakeV = 0; this.combo = 0; this.comboT = 0; this.wave = 0; this.loop = 0; this.stats = this.fresh(); this.diff = 'lethal'; this.sf = null; this.flash = 0; this.lockT = null; this.player = this.hero(); }
  hero() { return new Player(this); }
  /** The furthest point towards b that can be reached from a on foot, written into b. */
  reach(a, b, r) { const F = this.field; if (!F) { collide(b, r); return b; } const L = dist(a, b), n = Math.max(1, Math.ceil(L / .25)); let x = a.x, z = a.z, y = F.ground(a.x, a.z, a.y + STEP); for (let i = 1; i <= n; i++) { const X = lerp(a.x, b.x, i / n), Z = lerp(a.z, b.z, i / n), g = F.ground(X, Z, y + STEP); if (g < y - STEP || F.solid(X, Z, r * .8, g + STEP + .01, g + .9)) break; x = X; z = Z; y = g; } b.x = x; b.z = z; b.y = y; return b; }
  /** Height of the floor under something. */
  floor(p) { if (!this.field) return 0; const g = this.field.ground(p.x, p.z, p.y + .35); return g === -Infinity ? p.y - 9 : g; }
  get D() { return DIFF[this.diff]; }
  fresh() { return { parries: 0, perfect: 0, freed: 0, time: 0, best: 0, counters: 0, breaks: 0, duels: 0 }; }
  slow(k, t) { this.slowK = k; this.slowT = t; } stop(t) { this.stopT = Math.max(this.stopT, t); } shake(s) { this.shakeV = Math.min(1, Math.max(this.shakeV, s)); }
  cheer() { for (const e of this.pals) if (e.st === 'sit') e.clapT = rand(1.1, 2.2); }
  seat(e) { const used = this.pals.map(p => p.seat), f = SEATS.filter(s => !used.some(u => u && u.k === s)), s = f.length ? f.reduce((a, b) => Math.hypot(a[0] - e.pos.x, a[1] - e.pos.z) < Math.hypot(b[0] - e.pos.x, b[1] - e.pos.z) ? a : b) : [rand(-6, 6), 5.8]; const v = V(s[0], 0, s[1]); v.k = s; return v; }
  clear() { for (const e of [...this.foes, ...this.pals]) e.dispose(); this.foes = []; this.pals = []; for (const o of this.orbs) o.o.removeFromParent(); this.orbs = []; for (const s of this.waves) s.o.removeFromParent(); this.waves = []; this.shocks = []; for (const p of this.props) p.o.removeFromParent(); this.props = []; this.lockT = null; }
  /** Drops a paired move on the spot, with nothing coming of it. */
  unpair() { if (this.pr) { this.pr.out = this.pr.done = true; this.pr = null; } this.toCome = null; }
  start(wave = 0, keepPals = false) { this.unpair(); if (!keepPals) this.clear(); else { for (const e of this.foes) if (!this.pals.includes(e)) e.dispose(); this.foes = []; for (const o of this.orbs) o.o.removeFromParent(); this.orbs = []; } this.lockT = null; this.sf = null; this.player.reset(); this.player.pos.set(0, 0, 3.4); this.player.yaw = Math.PI; this.cam.yaw = Math.PI; this.cam.pitch = .24; this.wave = wave; this.state = 'play'; this.between = 1.4; this.live = false; this.sf = null; this.sheathe = false; this.hud.duel(null); this.hud.card(null); if (!this.knows(this.player.stance)) this.player.setStance('needle'); this.hud.knows(STANCES.filter(k => this.knows(k) && STANCE[k].at < Math.max(wave, 1))); this.hud.stance(this.player.stance); this.teachNext(); if (!wave && !this.loop) this.stats = this.fresh(); this.dusk(wave, true); this.saves = 0; if (this.due) this.pickT = .9; }
  knows(s) { return !!this.loop || STANCE[s].at <= this.wave; }
  /** A wave that brings a new kind of bear hands over the stance for it first. */
  teachNext() { const s = !this.loop && this.wave ? STANCES.find(k => STANCE[k].at === this.wave) : null; this.grant = s ? { s, at: this.between } : null; if (s) this.between += 4.2; else this.hud.knows(STANCES.filter(k => this.knows(k))); }
  make(t, p) { return new Foe(this, t, p); }
  /** Each wave a little further into the evening, whatever the number of waves. */
  dusk(w, now) { this.world.mood(Math.round(w / (WAVES.length - 1) * 4), now); }
  spawn() {
    this.hud.card(null);
    const w = WAVES[this.wave]; this.live = true; let list = w.foes.slice(); if (this.loop) for (let i = 0; i < Math.min(2, this.loop); i++) if (!w.boss) list.push(pick(['brawler', 'thrower', 'hammer'])); const P = this.player.pos; this.queue = list.splice(w.boss ? 1 : 4);   // the rest drop in as places open up
    list.forEach((t, i) => { let x, z, k = 0; do { const a = (i / list.length) * 6.283 + rand(.8) + 2.4; const r = t === 'boss' ? 2 : rand(3, 4.6); x = clamp(Math.cos(a + k) * r, -5.6, 5.6); z = clamp(Math.sin(a + k) * r - .5, -4.6, 4.6); k += .5; } while (Math.hypot(x - P.x, z - P.z) < 2.4 && k < 6); if (t === 'boss') { x = 0; z = P.z > 0 ? -2.6 : 2.4; } const e = this.make(t, V(x, 0, z)); e.y += i * 1.6; this.foes.push(e); if (t === 'boss') this.bossE = e; });
    if (!w.boss) this.standoff(this.foes.find(e => e.type === 'brawler' && !e.dead));
    this.hud.wave(w, this.wave, this.loop); this.audio.play('wave'); this.audio.mode = w.boss ? 'boss' : 'fight';
  }
  // ---------------------------------------------------------------- standoff: hold, wait for the lunge, release
  standoff(e) {
    if (!e) return; const P = this.player, p = P.pos; let y = Math.hypot(p.x, p.z) > 1.2 ? yawTo(p, a1.set(0, 0, 0)) : this.cam.yaw; e.pos.set(p.x + Math.sin(y) * 3.3, 0, p.z + Math.cos(y) * 3.3); this.reach(p, e.pos, e.r); e.y = 5; e.yaw = yawTo(e.pos, p);
    const side = this.cam.sideFor(p, e.pos);   // the rest watch from the far side of the shot
    for (const f of this.foes) if (f !== e && !f.dead) { const a = yawTo(p, e.pos) + side * rand(.75, 1.25), r = rand(4.4, 5.6); f.pos.set(p.x + Math.sin(a) * r, 0, p.z + Math.cos(a) * r); this.reach(p, f.pos, f.r); }
    this.sf = { e, side, ph: 'drop', t: 0, lock: this.lockT }; this.lockT = null;
  }
  endDuel() { const s = this.sf; if (!s) return; this.sf = null; this.hud.duel(null); const P = this.player; if (P.st === 'duel') { P.set('free'); P.anim.play(null, { fade: .15 }); } if (s.e.st === 'duel' || s.e.st === 'approach') { s.e.set('stalk', undefined); s.e.cool = .5; } this.lockT = s.lock && !s.lock.dead ? s.lock : null; P.buf = null; const n = this.nearest(); this.cam.yaw = n ? yawTo(P.pos, n.pos) : P.yaw; this.cam.pitch = .26; if (s.ph === 'cut') this.cam.snap(); }
  duel(dt) {
    const s = this.sf, P = this.player, e = s.e, I = this.input; s.t += dt; if (P.dead || (e.dead && s.ph !== 'cut')) return this.endDuel(); const T = this.D.duel;
    if (P.st !== 'duel' && s.ph !== 'cut' && s.ph !== 'drop') return this.endDuel();
    switch (s.ph) {
      case 'drop': if (e.st === 'stalk' && P.st === 'free' && s.t > 2.1) { e.set('duel', undefined); P.wasSh = P.sh; if (P.sh) P.sheath(false); P.set('duel', 'ready', { fade: .22 }); s.ph = 'stare'; s.t = 0; this.hud.duel('hold'); this.audio.play('wind'); } else if (s.t > 4.5) this.endDuel(); break;
      case 'stare': if (I.down.light && s.t > .15) { s.ph = 'held'; s.t = 0; s.wait = rand(.9, 2.3); s.f = Math.random() < .35 ? 0 : Math.random() < .7 ? 1 : 2; if (!this.stats.duels && !this.wave) s.f = 0; this.audio.play('draw'); this.hud.duel('wait'); } else if (s.t > 5.5) this.endDuel(); break;
      case 'held': s.beat = (s.beat || 0) - dt; if (s.beat <= 0) { s.beat = .62; this.audio.play('heart'); }
        if (!I.down.light) { if (s.t < .30) { s.ph = 'stare'; s.t = .16; this.hud.duel('hold'); break; } s.miss = true; this.rush(); break; }
        if (s.t > s.wait) { if (s.f-- > 0) { e.anim.play('feint', { fade: .05 }); this.audio.play('step', 1.4); s.wait = s.t + rand(.8, 1.7); } else this.rush(); } break;
      case 'go': { const u = s.t / T, k = Math.min(1, u * u * (1.7 - .7 * u)); e.pos.lerpVectors(s.from, s.to, k); e.vel.set(0, 0, 0); if (!s.miss && !I.down.light && u > .06) { this.cutDown(); break; } if (!I.down.light) s.miss = true; if (u >= 1) { this.audio.play('swing'); e.set('stalk', undefined); e.anim.play('lunge', { at: .73, fade: .02 }); e.cool = 1.4; P.hurt(this.diff === 'lethal' ? 17 : 24, e, { sure: true, knock: true }); this.hud.flub(); this.endDuel(); } break; }
      case 'cut': if (s.t > .34 && !s.done) { s.done = true; e.st = 'stalk'; const c = e.pos.clone().lift(.56), r = fwd(P.yaw + Math.PI / 2, V()); this.fx.stitch(c.clone().addScaledVector(r, .55).setY(c.y - .2), c.clone().addScaledVector(r, -.55).setY(c.y + .24), 14); this.audio.play('zip'); e.hurt(9999, { pos: s.a }, { exec: true, kb: 1 }); this.stats.duels++; P.gain(30); P.thread = 100; this.shake(.3); this.flash = .5; for (const f of this.foes) if (!f.dead && !(f.calm && this.field) && !f.ride) { f.set('flinch', 'flinch', { fade: .1, speed: .7 }); f.cool = rand(1.2, 2.2); } this.won?.(); } if (s.t > .95) { this.endDuel(); } break;
    }
  }
  rush() { const s = this.sf, e = s.e, P = this.player; s.ph = 'go'; s.t = 0; s.from = e.pos.clone(); s.to = P.pos.clone().addScaledVector(fwd(yawTo(P.pos, e.pos), a1), .80); e.anim.play('lunge', { at: .45, fade: .03, speed: .285 / this.D.duel }); e.bear.bones.head.getWorldPosition(a1); a1.y += .1; this.fx.glint(a1, .8, [2.2, 2.2, 2.6], false); this.audio.play('blue'); this.fx.dust(e.pos, 8, .8); this.hud.duel('now'); }
  cutDown() { const s = this.sf, e = s.e, P = this.player; s.ph = 'cut'; s.t = 0; s.a = P.pos.clone(); s.b = e.pos.clone().addScaledVector(fwd(yawTo(P.pos, e.pos), a1), 1.25); this.reach(s.a, s.b, P.r); P.yaw = yawTo(P.pos, e.pos); P.set('iai', 'iai', { fade: .01 }); P.inv = 2; e.anim.speed = .06; this.audio.play('iai'); this.stop(.06); this.slow(.30, .6); this.flash = .9; this.fx.star(a1.copy(e.pos).lift(.55), 1.1, [1.3, 1.8, 2.6], .14); this.fx.cut(a1.copy(e.pos), P.yaw + 1.2, .8); this.input.rumble(1, 200); this.hud.duel('cut'); }
  bossPhase(b) { this.hud.coach(b.weak, `His guard shifts. ${STANCE[b.weak].name} opens him now`); this.audio.play('roar'); this.fx.ring(b.pos, { r: 5, life: .9, c: [2.6, .4, .2] }); this.shake(.7); if (dist(b.pos, this.player.pos) < 2.6 && this.player.st !== 'dead') this.player.kb.copy(fwd(yawTo(b.pos, this.player.pos), a1)).multiplyScalar(9); const t = b.phase === 1 ? ['brawler', 'brawler'] : ['thrower', 'brawler']; t.forEach((k, i) => this.foes.push(this.make(k, V(i ? 4.4 : -4.4, 0, rand(-3, 3))))); }
  /** A blow has gone in. k: 1 for a light cut, 1.6 for a finisher or a heavy. Sound, freeze, recoil, sparks, camera and rumble all scale together. */
  landed(e, k) {
    const P = this.player, S = e.bear.scale, down = e.dead, H = clamp((k - 1) / .6), arm = P.stance, slow = arm === 'thimble' || arm === 'snip', dir = yawTo(P.pos, e.pos), bit = CUTS[P.atkName] || [0, 0];
    a1.copy(e.pos).lift(.58 * S).addScaledVector(fwd(dir + Math.PI, a2), e.r * .9); const d = fwd(dir, a3).setY(.35);
    this.fx.star(a1, .62 * Math.sqrt(k) + (down ? .35 : 0), [1.1, 1.35, 1.6], .11); this.fx.sparks(a1, d, 10 * k | 0); this.fx.fluff(a1, d, (6 + 8 * H + (down ? 14 : 0)) | 0); this.fx.dye(a1, d, 5 * k | 0); this.fx.gust(e.pos, d, 1.0, 1.2 * k);
    this.audio.blow({ arm, w: k, n: this.combo, down, big: Math.sqrt(S), pos: a1, round: P.st === 'attack' && !!P.atk?.heavy });
    this.hold((arm === 'twin' ? .042 : slow ? .075 : .055) + .05 * H + (down ? .03 : 0)); this.shake(.13 + .12 * H + (slow ? .05 : 0) + (down ? .1 : 0)); this.cam.nudge?.(Math.sin(dir) + Math.cos(dir) * bit[0] * .8, Math.cos(dir) - Math.sin(dir) * bit[0] * .8, (.5 + .6 * H + (down ? .5 : 0)) * (slow ? 1.25 : 1)); if (H > .5 || down) this.cam.punch(-3 - (down ? 2 : 0));
    this.input.rumble(clamp(.28 + .5 * H + (slow ? .2 : 0) + (down ? .3 : 0)), 55 + 60 * H + (down ? 70 : 0), clamp(.65 + .35 * H));
    this.combo++; this.comboT = 2.4; this.stats.best = Math.max(this.stats.best, this.combo); this.hud.combo(this.combo);
  }
  /** Freeze a frame or two after contact, so the picture that is held is the bear already folding round the blow. A sweep through several bears catches on each, but only truly stops on the first. */
  /** Bluebeary and one other bear, together, until it is done. */
  duet(q, e, fin = false) {
    const d = PAIRS[q.id], P = this.player; this.pr?.leave(); const sp = q.alone || d.big ? 1 : 1.12; this.pr = new Pair(this, q.id, e, { fin, speed: sp }); this.audio.play('heavy', .8); this.rest(.3);
    if (q.alone || d.big) this.cam.film?.(P, e, d.free / sp + (d.big ? 1.6 : .55), d.cam || { R: 1 }); else this.cam.close(d.free / sp); return true;
  }
  /** A boss is beaten. If there is room for it, the last word is a scene of its own. */
  curtain(e) {
    if (!e.boss || e.pr) return false; if (e.ending) return true; const P = this.player; if (P.dead || this.sf) return false; const q = choose(this, e, { boss: true }); if (!q) return false; e.ending = true; e.hp = .01; e.y = 0; e.hold(); e.gls = null;
    this.toCome = () => { if (P.dead || e.dead || e.pr) { if (!e.dead && !e.pr) e.free(yawTo(P.pos, e.pos), true); return; } P.y = 0; this.duet(q, e, true); }; return true;
  }
  hold(t) { if (this.stopT > -.16) t *= .4; this.holdT = Math.max(this.holdT || 0, t); this.holdD = this.holdD > 0 ? this.holdD : .024; }
  /** Steel stopped by a raised guard. */
  clank(e, heavy) { a1.copy(e.pos).lift(.60 * e.bear.scale).addScaledVector(fwd(yawTo(e.pos, this.player.pos), a2), e.r * 1.15); const d = fwd(yawTo(e.pos, this.player.pos), a3).setY(.5); this.fx.star(a1, heavy ? .8 : .5, [2.2, 1.6, .8], .12); this.fx.sparks(a1, d, heavy ? 22 : 11, [3.2, 2.0, .8], 5.5); this.audio.play(e.type === 'shield' ? 'pot' : 'clank', heavy ? 1.3 : 1, a1); this.stop(heavy ? .07 : .045); this.shake(heavy ? .24 : .13); this.cam.nudge?.(-d.x, -d.z, heavy ? .3 : -.5); this.input.rumble(heavy ? .5 : .15, heavy ? 90 : 45, heavy ? .8 : .9); this.hud.teach('guard'); }
  freed(e) { this.stats.freed++; this.rest(.25); const last = !this.queue?.length && !this.foes.some(f => f !== e && !f.dead); if (last) { this.sheathe = true; this.cam.close(e.boss ? 2 : 1.1); } this.stop(.12); this.slow(e.boss ? .16 : last ? .22 : .35, e.boss ? 1.8 : last ? .8 : .32); this.shake(.35); this.cheer(); if (this.lockT === e) this.relock = .35; for (let i = 0; i < (e.boss ? 9 : 3); i++) { const o = orb(); o.scale.setScalar(.6); o.position.copy(e.pos).lift(.7 * e.bear.scale); this.scene.add(o); this.orbs.push({ o, foe: null, gift: true, v: V(rand(-2, 2), rand(2.5, 4.5), rand(-2, 2)), t: 0 }); } if (e.boss) this.queue = []; if (e.boss) for (const f of this.foes) if (f !== e && !f.dead) f.free(rand(6)); }
  nearest() { let b = null, m = 1e9; for (const e of this.foes) if (!e.dead && !(e.calm && this.field)) { const d = dist(e.pos, this.player.pos) + Math.abs(e.gy - this.player.gy) + Math.abs(angDiff(this.cam.head, yawTo(this.player.pos, e.pos))) * 1.5; if (d < m) { m = d; b = e; } } return b; }
  dropProp(o, big) { o.updateMatrixWorld(true); this.scene.attach(o); const y = big ? yawTo(this.player.pos, o.position) : 0; this.props.push({ o, v: big ? V(Math.sin(y + .5) * 6.5, 4.2, Math.cos(y + .5) * 6.5) : V(rand(-1.5, 1.5), 3, rand(-1.5, 1.5)), w: V(rand(-6, 6), rand(-3, 3), rand(-6, 6)), t: 0 }); }
  throwOrb(e, off) { const o = orb(); o.scale.setScalar(e.boss ? 1.5 : 1.15); e.bear.group.updateMatrixWorld(); o.position.copy(e.pos).addScaledVector(fwd(e.yaw, a1), .45 * e.bear.scale).lift(.72 * e.bear.scale); this.scene.add(o); const P = this.player, T = dist(o.position, P.pos) / 7.2, tgt = a2.copy(P.pos).addScaledVector(P.vel, T * .55), y = yawTo(o.position, tgt) + off; this.orbs.push({ o, foe: e, v: fwd(y, V()).multiplyScalar(7.2).setY((P.pos.y + .5 - o.position.y) / Math.max(.25, T) * .8), t: 0, dmg: e.boss ? 12 : 9 }); }
  reflect(o) { const e = o.foe && !o.foe.dead ? o.foe : this.nearest(); o.foe = null; o.back = true; o.t = 0; if (e) { const d = a1.copy(e.pos).lift(.55 * e.bear.scale).sub(o.o.position).normalize(); o.v.copy(d).multiplyScalar(13); } else o.v.multiplyScalar(-1.6); this.fx.star(o.o.position, .8, [.6, 2, 3.4], .16); this.audio.play('block'); this.player.gain(6); }
  shock(p, e) { this.shocks.push({ p: p.clone(), r: .6, e, hit: false }); this.fx.ring(p, { r: 5.6, life: 1.0, c: [3.2, .55, .2], w: .09, y: .08 }); }
  slashWave(P, dmg) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, t: { value: 0 }, uC: { value: new THREE.Color(...STANCE[P.stance].tr).multiplyScalar(2) } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 p; uniform vec3 uC; uniform float k,t; void main(){ float r=length(p.xz); float e=smoothstep(.62,1.12,r); float a=atan(p.x,p.z); float s=smoothstep(1.0,.35,abs(a)); float st=.7+.3*sin(a*50.+t*30.); gl_FragColor=vec4(uC*(e*e*1.6+.1)*s*st*k+vec3(1.,1.5,2.)*pow(e,8.)*s*k,1.); }' }); const g = this.arcG ??= (() => { const v = [], ix = [], n = 36; for (let i = 0; i <= n; i++) { const a = -1 + 2 * i / n; v.push(Math.sin(a) * .62, 0, Math.cos(a) * .62, Math.sin(a) * 1.15, 0, Math.cos(a) * 1.15); if (i < n) { const q = i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setIndex(ix); return b; })();
    const f = fwd(P.yaw, V()); for (const tilt of [0, 1.15]) { const o = new THREE.Mesh(g, m); o.position.copy(P.pos).addScaledVector(f, .3).lift(tilt ? .55 : .25); o.rotation.set(0, P.yaw, tilt, 'YXZ'); o.renderOrder = 5; o.frustumCulled = false; this.scene.add(o); this.waves.push({ o, m, f, t: 0, dmg: tilt ? 0 : dmg, hit: new Set() }); } this.audio.play('surge'); }
  /** Move the lock to the next bear on that side of the screen (1 right, -1 left), wrapping round at the end. */
  swap(dir = 1) {
    const L = this.lockT; if (this.sf || this.state !== 'play') return; if (!L || L.dead) { this.lockT = this.nearest(); return; }
    const c = this.cam.eye(), base = yawTo(c, L.pos); let b = null, bs = 1e9, w = null, ws = 1e9;
    for (const e of this.foes) { if (e.dead || e === L || e.st === 'drop') continue; const a = -angDiff(base, yawTo(c, e.pos)) * dir, s = a + dist(e.pos, this.player.pos) * .03; if (a > 0) { if (s < bs) { bs = s; b = e; } } else if (s < ws) { ws = s; w = e; } }
    if (b || w) { this.lockT = b || w; this.audio.play('ui'); this.hud.locked(); }
  }
  lose() { if (this.spare?.()) return; this.lockT = null; this.state = 'over'; this.slow(.25, 1.4); this.audio.play('lose'); this.audio.mode = 'calm'; this.endT = 2.6; }
  win() { this.state = 'won'; this.world.mood(5); this.player.set('win', 'win', { fade: .15 }); this.audio.play('win'); this.audio.mode = 'win'; this.endT = 6; for (const e of this.pals) e.clapT = 99; }
  update(rdt) {
    this.frame = (this.frame || 0) + 1; const I = this.input, P = this.player; for (let a of I.take()) { if (this.state !== 'play') continue; const q = this.command?.(a); if (q === true) continue; if (q) a = q; if (a === 'lock') { if (P.st === 'charge') { P.setStance(); continue; } if (this.sf) continue; this.lockT = this.lockT ? null : this.nearest(); this.audio.play('ui'); if (this.lockT) { this.hud.locked(); if (this.foes.filter(e => !e.dead).length > 1) this.hud.teach('swap'); } } else if (a === 'swap') { this.swap(1); } else if (a === 'stance' || STANCE[a]) { if (P.st !== 'dead') P.setStance(a); } else if (this.sf && this.sf.ph !== 'drop') { if (this.sf.ph === 'stare' && ACT.has(a) && a !== 'light') { this.endDuel(); P.buf = a; P.bufT = .25; } } else if (ACT.has(a)) { P.buf = a; P.bufT = a === 'dodge' || a === 'parry' ? .22 : .32; } }
    this.flash = Math.max(0, this.flash - rdt * 5); this.stopT -= rdt; if (this.holdD > 0 && (this.holdD -= rdt) <= 0) { this.stop(this.holdT); this.holdT = 0; } this.slowT -= rdt; const tgt = this.slowT > 0 ? this.slowK : 1; this.scale = damp(this.scale, tgt, this.slowT > 0 ? 26 : 9, rdt); let dt = rdt * (this.stopT > 0 ? .03 : this.scale);
    this.shakeV = Math.max(0, this.shakeV - rdt * 1.9); this.comboT -= rdt; if (this.comboT <= 0 && this.combo) { this.combo = 0; this.hud.combo(0); }
    const n = Math.max(1, Math.ceil(dt / .017)); dt /= n; for (let i = 0; i < n; i++) this.step(dt);
    if (this.state === 'over' || this.state === 'won') { this.endT -= rdt; if (this.endT <= 0 && this.endT > -9) { this.endT = -99; this.onEnd(this.state); } }
  }
  /** Waves: hand over a stance, drop the bears in, refill as they fall. */
  director(dt) {
    const P = this.player, live = this.foes.filter(e => !e.dead);
    if (!this.live && this.due) { if ((this.pickT -= dt) <= 0 && P.st !== 'dead' && this.onPick) { this.pickT = 1e9; this.onPick(this.deal()); } return; } if (!this.live) { this.between -= dt; const g = this.grant; if (g && this.between < 5.2 && P.st !== 'dead') { this.grant = null; this.hud.knows(STANCES.filter(k => this.knows(k))); P.setStance(g.s); this.hud.card(g.s); this.audio.play('ready'); } if (this.between <= 0) this.spawn(); }
    if (this.state === 'play' && this.live && !this.sf && this.queue?.length && live.length < 4 && (this.qT = (this.qT || 0) + dt) > 1.1) { this.qT = 0; const a = this.cam.yaw + rand(-1.1, 1.1), q = V(clamp(P.pos.x + Math.sin(a) * 4, -5.6, 5.6), 0, clamp(P.pos.z + Math.cos(a) * 4, -4.8, 4.8)); this.foes.push(this.make(this.queue.shift(), q)); }
  }
  after() {
    const P = this.player;
    if (this.state === 'play' && this.live && !this.queue?.length && !this.foes.some(e => !e.dead)) { this.live = false; if (WAVES[this.wave].boss) this.win(); else { this.wave++; this.between = 9; this.pickT = 2.1; this.due = true; this.dusk(this.wave); this.audio.mode = 'calm'; this.hud.cleared(); P.heal(this.D.rest); this.save?.(); for (const e of this.pals) e.clapT = 2.6; } }
  }
  step(dt) {
    this.time += dt; const P = this.player; if (this.state === 'play') { this.stats.time += dt; this.director(dt); }
    const live = this.foes.filter(e => !e.dead), hot = this.field ? live.filter(e => !e.calm) : live;
    if (this.pals.length > 10) { const o = this.pals[0]; if (o.st === 'sit' && a1.copy(o.pos).lift(.5).sub(this.cam.eye()).normalize().dot(this.cam.dir()) < .3) { this.pals.shift(); o.dispose(); } }
    this.turns(dt, live, hot);
    if (this.sf) this.duel(dt); P.update(dt); for (const e of this.foes) e.update(dt); for (const e of this.pals) if (!this.foes.includes(e)) e.update(dt);
    if (this.pr) { if (P.st !== 'pair') this.pr.leave(); else this.pr.late(); } else if (P.st === 'sneak' && P.hg?.on && P.anim.name !== 'hugQ' && P.vic) touch(P.hg.on, P.t, P, P.vic, this.time); if (this.toCome) { const f = this.toCome; this.toCome = null; f(); }
    const all = [P, ...live]; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], b = all[j]; if (a.y > .5 || b.y > .5 || a.ride || b.ride || Math.abs(a.gy - b.gy) > 1 || a.st === 'pair' || a.pr || b.pr || a.st === 'rip' || a.st === 'iai' || a.st === 'drop' || b.st === 'drop') continue; const m = (a.r + b.r) * (i ? 1.15 : .95), d = dist(a.pos, b.pos); if (d < m && d > .001) { const k = (m - d) / d * .5, x = (b.pos.x - a.pos.x) * k, z = (b.pos.z - a.pos.z) * k, wa = b.boss ? 2 : a.boss ? 0 : 1, wb = 2 - wa; a.pos.x -= x * wa; a.pos.z -= z * wa; b.pos.x += x * wb; b.pos.z += z * wb; } }
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i], p = o.o.position; o.t += dt; let kill = o.t > 5;
      if (o.gift) { if (o.t < .55) { o.v.y -= 9 * dt; p.addScaledVector(o.v, dt); const fl = this.floor(p) + .1; if (p.y < fl) { p.y = fl; o.v.y *= -.5; } } else { const d = a1.copy(P.pos).lift(.55).sub(p), L = d.length(); o.v.lerp(d.multiplyScalar((6 + o.t * 7) / (L || 1)), 1 - Math.exp(-9 * dt)); p.addScaledVector(o.v, dt); if (L < .32) { kill = true; if (!P.dead) { P.heal(this.D.orb); P.gain(4); this.audio.play('orb', rand(.95, 1.2)); this.fx.star(p, .5, [2.6, .9, .6], .2); } } } }
      else { if (o.fly) o.fly(o, dt); p.addScaledVector(o.v, dt); if (!o.clean && Math.random() < dt * 34) this.fx.dye(p, null, 1); if (o.foe) { if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < .36 && p.y < 1.1 + P.pos.y && p.y > P.pos.y - .2 && P.y < .8) { const r = P.hurt(o.dmg, { pos: a1.copy(p).addScaledVector(o.v, -.1).clone() }, { kb: 3, foe: null }); if (r === 'parry') { this.reflect(o); } else if (r !== 'dodge' && r) kill = true; } } else for (const e of live) if (!e.dead && dist(p, e.pos) < e.r + .25 && Math.abs(p.y - e.pos.y - .55 * e.bear.scale) < (o.hitFn ? .62 : 1) * e.bear.scale) { if (o.hitFn) o.hitFn(e, p); else { e.hurt(30, { pos: p }, { kb: 4, launch: true, heavy: true, pierce: true }); this.landed(e, 1); } kill = true; o.hitE = e; break; } if (this.field ? p.y < this.floor(p) + .05 || this.field.solid(p.x, p.z, .05, p.y, p.y + .1) : Math.abs(p.x) > 8.6 || Math.abs(p.z) > 7.6 || p.y < .05) kill = true; if (kill) { if (o.clean) o.land?.(p, o); else { this.fx.dye(p, UP, 14); this.audio.play('splat'); } } }
      const s = 1 + Math.sin(this.time * 18 + i) * .05; if (o.clean) { if (!o.gift) o.o.rotation.set(0, Math.atan2(o.v.x, o.v.z), 0); } else o.o.children.length || o.o.rotation.set(0, this.time * 3, 0); const fy = this.floor(p); this.world.blob(p.x, p.z, .3, .4 * clamp(1 - p.y + fy), fy); if (kill) { o.o.removeFromParent(); this.orbs.splice(i, 1); }
    }
    for (let i = this.waves.length - 1; i >= 0; i--) { const w = this.waves[i]; w.t += dt; w.o.position.addScaledVector(w.f, 11 * dt); w.o.scale.setScalar(1 + w.t * .7); w.m.uniforms.k.value = clamp(1.3 - w.t * 2.4); w.m.uniforms.t.value = w.t; if (w.dmg) for (const e of live) if (!e.dead && !w.hit.has(e)) { a1.copy(w.o.position).addScaledVector(w.f, .7); if (dist(a1, e.pos) < .85 + e.r) { w.hit.add(e); if (!P.hitSet.has(e)) { const k = cleave(w.n = (w.n ?? -1) + 1), r = e.hurt(w.dmg * k, { pos: a2.copy(e.pos).addScaledVector(w.f, -1).clone() }, { kb: 5, launch: true, heavy: true, gd: 30 * k, stance: P.stance }); P.gain(4); if (r === 'block') this.clank(e, true); else if (r === 'hit') this.landed(e, 1.2); } } } if (w.t > .55) { w.o.removeFromParent(); this.waves.splice(i, 1); } }
    for (let i = this.shocks.length - 1; i >= 0; i--) { const s = this.shocks[i]; const t0 = (s.t = (s.t || 0) + dt), e = 1 - Math.pow(1 - Math.min(1, t0), 2.6); s.r = 5.6 * e * .92; const d = dist(s.p, P.pos); if (!s.hit && Math.abs(d - s.r) < .38 && P.y < .3 && t0 < .62 && Math.abs(P.gy - s.p.y) < 1.2) { const r = P.hurt(12, { pos: s.p }, { knock: true, cls: 'red' }); if (r) s.hit = true; } if (t0 >= 1) this.shocks.splice(i, 1); }
    for (const p of this.props) { if (p.t > 3) continue; p.t += dt; p.v.y -= 12 * dt; p.o.position.addScaledVector(p.v, dt); p.o.rotation.x += p.w.x * dt; p.o.rotation.z += p.w.z * dt; const fl = this.floor(p.o.position) + .2; if (p.o.position.y < fl) { p.o.position.y = fl; if (p.v.y < -1) this.audio.play('step', 2); p.v.y *= -.35; p.v.x *= .6; p.v.z *= .6; p.w.multiplyScalar(.45); if (Math.abs(p.v.y) < .4) { const q = p.o.rotation; q.x = lerp(q.x, Math.round(q.x / Math.PI - .5) * Math.PI + Math.PI / 2, .2); p.w.set(0, 0, 0); } } }
    this.fx.update(dt); this.world.update(dt);
    for (let i = this.foes.length - 1; i >= 0; i--) { const e = this.foes[i]; if (e.dead && !this.pals.includes(e)) this.pals.push(e); if (e.dead && e.st !== 'freed') this.foes.splice(i, 1); }
    if (this.state === 'play') this.after(dt); this.late?.(dt);
    if (this.lockT && !this.foes.includes(this.lockT)) this.lockT = null; if (this.lockT?.dead && (this.relock = (this.relock || 0) - dt) <= 0) this.lockT = this.nearest();   // a beat on the bear you freed, then on to the next
    let I = 0; for (const e of hot) I += e.boss ? 1 : .28; this.audio.intensity = damp(this.audio.intensity, clamp(I + (P.hp < 30 ? .2 : 0)), 1, dt);
  }
}
export const ACT = new Set(['light', 'heavy', 'dodge', 'parry', 'rip', 'crush']);
Object.assign(Game.prototype, Turns);
