// The dyed bears of the open world: what they carry, how they fight, and what they notice.
import * as THREE from 'three';
import { clamp, damp, lerp, angDiff, rand, pick, smooth } from './util.js';
import { Foe, TYPES, MOVES, BLUE, RED, fwd, yawTo, dist } from './game.js';
import { Trail } from './fx.js';
import { orb } from './weapons.js';
import { dress } from './outfit2.js';
import { potlid, ladle, bokken, popgun, dolly, thorn, cork, giftbox, giftlid } from './arms.js';
import { cape } from './outfit.js';
import { STEP } from './field.js';
import { FOE } from './anim.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), b1 = V(), b2 = V(), b3 = V();
const MANY = ['red', 'honey', 'cocoa', 'rust', 'slate', 'cream'];
Object.assign(TYPES, {   // big: too strong to hug from behind without practice. eye: how far it sees
  shield: { kind: MANY, style: 'shield', hp: 112, gd: 145, weak: 'thimble', sp: 2.3, moves: ['ladle', 'ladle', 'bash', 'charge'], punish: ['bash', 'ladle'], ring: 2.1, scale: 1.07, poise: true, big: true, taunt: ['tHeft'] },
  blade: { kind: MANY, style: 'blade', hp: 92, gd: 72, weak: 'needle', sp: 3.1, moves: ['cutA', 'cutA', 'dash', 'dive'], punish: ['cutB', 'cutA'], ring: 2.7, scale: 1, taunt: ['feintB'], edge: [.20, .84], tr: [1.3, .30, .16] },
  gun: { kind: MANY, style: 'gun', hp: 60, gd: 36, frail: true, weak: 'ribbon', sp: 2.5, moves: ['fire'], close: ['stab', 'butt'], punish: ['butt'], ring: 7.6, scale: .98, eye: 14, rest: 1.3 },
  jest: { kind: MANY, style: 'jest', hp: 74, gd: 46, weak: 'ribbon', sp: 3.4, moves: ['twirl', 'boing', 'twirl'], punish: ['twirl'], ring: 3.1, scale: .95, taunt: ['jig'] },
  cub: { kind: ['cub'], style: 'cub', hp: 24, gd: 12, weak: 'ribbon', sp: 3.6, moves: ['nip'], punish: ['nip'], ring: 1.9, scale: .58, eye: 8, rest: 1.25, small: true },
  wringer: { kind: ['soak'], style: 'hammer', boss: true, name: 'Old Wringer', hp: 1050, gd: 270, weak: 'thimble', sp: 2.3, moves: ['slam', 'sweep', 'poke', 'blow', 'leap'], punish: ['sweep', 'poke'], ring: 2.8, scale: 1.72, poise: true, big: true },
  snow: { kind: ['snow'], style: 'blade', boss: true, name: 'Snowdrop', hp: 1020, gd: 220, weak: 'needle', sp: 3.3, chase: ['dash', 'dive'], lead: .24, moves: ['cutA', 'flurry', 'dash', 'flurry', 'dive'], punish: ['cutB', 'flurry'], ring: 2.8, scale: 1.16, poise: true, big: true, edge: [.16, .94], tr: [.6, .9, 1.5] }
});
Object.assign(MOVES, {
  ladle: { rng: 1.5, on: [.60, .68], dmg: 14, track: .54, lun: [.50, .64, .8], front: .5, reach: .72, arc: .9 },
  bash: { rng: 2.0, on: [.69, .80], dmg: 17, track: .64, lun: [.62, .77, 1.5], reach: 1.0, arc: .9, knock: true, cls: 'blue', str: 'bash', more: 1 },
  charge: { rng: 4.6, min: 1.9, on: [.78, 1.30], dmg: 20, track: .72, charge: [.72, 1.30, 7.6], reach: .66, arc: 3.2, knock: true, cls: 'red', run(e, t, dt) { if (t > .72 && t < 1.3 && Math.random() < dt * 26) e.g.fx.dust(e.pos, 2, .7); } },
  cutA: { rng: 1.8, on: [.58, .68], dmg: 13, track: .54, lun: [.48, .62, 1.1], reach: 1.05, arc: 1.0, chain: 'cutB' },
  cutB: { rng: 1.9, on: [.285, .36], dmg: 13, track: .24, lun: [.20, .32, .9], reach: 1.05, arc: 1.0 },
  dash: { rng: 4.8, min: 1.3, on: [.705, .79], dmg: 19, track: .66, lun: [.60, .765, 4.2], reach: 1.02, arc: .9, cls: 'blue', str: 'dash', more: 2 },
  dive: { rng: 4.0, min: 1.2, on: [.97, 1.05], dmg: 20, track: .54, leap: [.56, .98], off: .72, hop: .95, far: 4.6, reach: .92, arc: 3.2, knock: true, cls: 'red', slam: true },
  fire: { rng: 17, min: 2.0, on: [1.245, 1.30], dmg: 13, track: 1.13, shoot: e => e.g.shoot(e), run(e, t) { e.aimT = t < 1.25 ? clamp((t - .3) / .9) : 0; } },
  stab: { rng: 2.3, on: [.665, .75], dmg: 15, track: .60, lun: [.60, .72, 1.4], front: .5, reach: .85, arc: .8, cls: 'blue' },
  butt: { rng: 1.5, on: [.60, .70], dmg: 11, track: .52, lun: [.54, .64, .5], front: .25, reach: .95, arc: 1.5, knock: true },
  twirl: { rng: 1.9, on: [.66, 1.06], hits: [[.66, .78, 1.0], [.90, 1.04, .9]], dmg: 9, track: .56, reach: .98, arc: 3.2 },
  boing: { stop: .40, rng: 5.2, min: 1.5, on: [1.03, 1.12], dmg: 17, track: .60, leap: [.65, 1.05], off: .55, hop: 1.45, far: 5.8, reach: .80, arc: 3.2, knock: true, cls: 'red', slam: true },
  nip: { rng: 2.6, on: [.58, .72], dmg: 6, track: .46, lun: [.46, .70, 2.6], reach: 1.05, arc: 1.0 },
  quake: { rng: 14, on: [.785, .86], dmg: 15, track: .66, reach: .01, arc: 0, knock: true, slam: true, cls: 'red', run(e, t) { const G = e.g, P = G.player; if (t < .2) e.qk = false; if (t > .785 && !e.qk) { e.qk = true; if (P.gy - e.gy > .7 && P.y < .6 && !P.dead) { G.fx.ring(P.pos, { r: 1.6, life: .4, c: [2.2, .8, .3] }); G.fx.dust(P.pos, 14, 1); if (P.hurt(15, e, { knock: true, cls: 'red', foe: e }) !== 'dodge') P.kb.copy(fwd(yawTo(P.pos, e.pos), b1)).multiplyScalar(9); } } } },   // for somebody who thinks a shelf is safe
  wring: { rng: 3.4, on: [1.05, 2.40], dmg: 15, track: .9, charge: [1.05, 2.40, 2.7], reach: 1.22, arc: 3.2, knock: true, cls: 'red', run(e, t, dt) { const G = e.g; if (t > 1.0 && t < 2.45) { e.steer(e.past ? .3 : 1.5, dt); if (e.past) e.hitP = true; else if ((P_(e).inv > 0 || P_(e).dgT < Math.min(1.1, e.rl - (e.wa || 0))) && dist(e.pos, P_(e).pos) < 1.5 * e.bear.scale + .35) e.past = true; if (!e.past && e.hitP && (e.reT = (e.reT || 0) + dt) > .7) { e.hitP = false; e.reT = 0; } if ((e.sprT = (e.sprT || 0) - dt) < 0) { e.sprT = .06; b1.copy(e.pos).lift(.5); const a = rand(6.28); G.fx.sparks(b1.add(b2.set(Math.sin(a) * 1.4, 0, Math.cos(a) * 1.4)), b3.set(Math.cos(a), .4, -Math.sin(a)), 4, [.5, 1.1, 1.4], 5); G.open?.ripple(e.pos.x + Math.sin(a), e.pos.z + Math.cos(a), .8); } if ((e.whT = (e.whT || 0) - dt) < 0) { e.whT = .24; G.audio.play('swing', 1.1); } } } },
  blow: { rng: 11, min: 2.4, on: [.80, .86], dmg: 11, track: .76, shoot: e => e.g.bubble(e, 1 + e.phase) },
  flurry: { rng: 2.0, on: [.46, 1.47], hits: [[.455, .55, 1.0], [.925, 1.02, .9], [1.365, 1.46, 1.5]], flow: .30, dmg: 13, track: .40, reach: 1.10, arc: 1.0 },
  bloom: { rng: 2.7, on: [1.19, 1.33], dmg: 20, track: .4, reach: 2.7, arc: 3.2, knock: true, cls: 'red', run(e, t, dt) { const G = e.g; if (t > .3 && t < 1.08 && Math.random() < dt * 60) { const a = rand(6.28), r = 3.0 * (1.12 - t); b1.copy(e.pos).add(b2.set(Math.sin(a) * r, rand(.1, .8), Math.cos(a) * r)); G.fx.add.emit(b1, b2.set(-Math.sin(a) * 3, .4, -Math.cos(a) * 3), { life: .35, s0: .05, c: [1.0, 1.6, 2.6], st: .05 }); } if (t > 1.1 && !e.fired) { e.fired = true; G.audio.play('iai'); G.shake(.4); G.fx.ring(e.pos, { r: 3.2, life: .32, c: [1.4, 2.2, 3.4], w: .3 }); b1.copy(e.pos).lift(.5); G.fx.shards(b1, null, 34); G.fx.star(b1, 2.4, [1.0, 1.6, 2.6], .25); } } }
});
/** Height, reach and hurry of each way of getting about while nothing is wrong. */
const EASYGOING = ['look', 'scratch', 'look', 'stretch'];
export class Dyed extends Foe {
  equip() {
    const T = this.T, B = this.bear, g = this.g, t = this.type; if (g.story || t !== 'boss') dress(B, { boss: 'king' }[t] || t); if (this.boss) B.setFace?.('angry');
    if (t === 'shield') { this.mal = ladle(); B.weapon.add(this.mal); this.lid = potlid(); this.lid.position.z += .05; B.hold(this.lid, true); } else if (t === 'blade') { this.mal = bokken(); B.weapon.add(this.mal); } else if (t === 'snow') { this.mal = thorn(); B.weapon.add(this.mal); } else if (t === 'gun') { this.mal = popgun(); B.weapon.add(this.mal); } else if (t === 'wringer') { this.mal = dolly(); B.weapon.add(this.mal); this.trail = new Trail(g.scene, [.35, .9, 1.1]); }
    if (T.tr) this.trail = new Trail(g.scene, T.tr); if (t === 'snow') { B.group.updateMatrixWorld(true); this.cloth = cape(B, g.scene, '#8fa9c6', '#2f5a86'); }
  }
  /** Set down in the world going about its business. job: { p:[x,z], yaw, way:[[x,z],...], doze, box } */
  live(job) {
    this.job = job; this.calm = true; this.timid = true; this.easeK = 1; this.wayI = 0; this.aw = 0; this.seen = 0; this.hear = null; this.hurry = 1; this.y = 0; this.fell = false; this.home = V(job.p[0], job.y ?? 0, job.p[1]); const F = this.g.field; this.gy = F.ground(job.p[0], job.p[1], (job.y ?? 0) + 1.2); if (this.gy === -Infinity) this.gy = job.y ?? 0; this.home.y = this.gy; this.pos.copy(this.home); this.safe.copy(this.home); this.lx = this.pos.x; this.lz = this.pos.z; this.yaw = this.homeYaw = job.yaw ?? rand(6.28); this.anim.speed = 1; this.anim.play(null, { fade: 0 }); this.waitT = rand(1, 4); this.lookT = rand(2, 8);
    if (job.box) { this.st = 'box'; this.box = giftbox(); this.lidO = giftlid(); this.box.position.copy(this.pos); this.box.rotation.y = this.yaw; this.lidO.position.set(0, .76, 0); this.box.add(this.lidO); this.g.scene.add(this.box); this.bear.group.visible = false; } else this.st = job.doze ? 'doze' : job.way ? 'patrol' : 'idle'; if (job.doze) { this.anim.play('doze', { fade: 0 }); this.bear.setFace('sleep'); } return this;
  }
  steer(k, dt) { this.yaw += clamp(angDiff(this.yaw, yawTo(this.pos, this.g.player.pos)), -k * dt, k * dt); }
  // ------------------------------------------------------------------ senses
  /** How much of Bluebeary this bear can make out right now, 0 to 1. */
  sight() {
    const G = this.g, P = G.player, p = this.pos, S = this.bear.scale, up = P.pos.y - p.y, d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z); if (P.dead || this.st === 'doze' || this.blindT > 0 || P.st === 'sneak') return 0; const a = Math.abs(angDiff(this.yaw + this.bear.look[0] * .8 + (this.bear.pose?.hd[1] || 0), yawTo(p, P.pos)));
    let R = (this.T.eye || 10.5) * (this.wary ? 1.2 : 1) * G.D2.eye; R *= lerp(1, .60, P.crK || 0) * lerp(.62, 1, clamp((P.lit ?? 1) * 1.3)) * (1 + .45 * (P.moon || 0)); if (up > 1.3) R *= .55; if (P.cover) R = Math.min(R, this.wary ? 2.2 : 1.5); if (a > .95) R *= a < 1.75 ? .34 : d < .9 && !P.cover ? .1 : 0; if (d > R || Math.abs(up) > 7) return 0;
    const e = p.y + .82 * S, t = P.pos.y + (P.crK > .5 ? .42 : .72); if (!G.field.sees(p, e, P.pos, t)) return 0; return .35 + .65 * (1 - d / R);
  }
  noise(q, k = 1, lure) { if (!this.calm || this.dead || this.st === 'hugged' || this.st === 'box' || this.st === 'spot') return; if (this.st === 'doze' && k < .9) return; this.hear = q.clone(); this.aw = Math.max(this.aw, lure ? .5 : .42); if (this.st !== 'curious' && this.st !== 'search') this.wonder(lure); else { this.spotP.copy(q); this.F = null; if (this.st === 'search') this.mode2('curious'); } }
  mode2(s, clip, o) { this.st = s; this.t = 0; this.mv = null; if (clip !== undefined) this.anim.play(clip, o); }
  wonder(lure) { this.spotP = (this.hear || this.g.player.pos).clone(); this.F = null; this.lured = !!lure; if (this.st === 'doze') this.bear.setFace('angry'); this.mode2('curious', 'wonder', { fade: .1 }); this.g.audio.play('huh', this.T.small ? 1.5 : this.T.big ? .75 : 1); this.stT = 0; }
  /** Sees you, jumps, and a beat later tells everybody. */
  alarm(quiet) { if (!this.calm || this.dead) return; this.calm = false; this.aw = 1; this.shout = !quiet; this.lostT = 0; this.bear.setFace('angry'); if (this.st === 'box') return this.popOut(); this.cool = rand(.5, 1.2); this.mode2('spot', 'spot', { fade: .06, speed: quiet ? 1.25 : 1 }); if (!quiet) { this.g.audio.play('alert'); this.g.spotted?.(this); } this.g.camp?.(this); }
  startle(from) { this.alarm(); }
  popOut() { const G = this.g, b = this.box; this.box = null; this.calm = false; this.bear.group.visible = true; G.scene.attach(this.lidO); G.props.push({ o: this.lidO, v: V(rand(-1, 1), 6.5, rand(-1, 1)), w: V(rand(-6, 6), 2, rand(-6, 6)), t: 0 }); G.boxes?.push(b); this.mode2('pop', 'popout', { fade: 0 }); this.g.audio.play('boing'); b1.copy(this.pos).lift(.8); G.fx.fluff(b1, V(0, 1, 0), 16, [1, .8, .3]); G.fx.star(b1, 1.3, [2, 1.4, .5], .25); G.shake(.2); G.spotted?.(this); }
  // ------------------------------------------------------------------ finding a way
  /** Called by the fight code when it wants to close in. Null means straight ahead is fine. */
  path(d) {
    const G = this.g, F = G.field, P = G.player, p = this.pos; if (!F) return null; if (d < 1.0 && Math.abs(P.gy - this.gy) < .8) return null;
    if ((this.pT = (this.pT || 0) - .017) <= 0) { this.pT = rand(.18, .3); const dx = P.pos.x - p.x, dz = P.pos.z - p.z, L = Math.hypot(dx, dz) || 1; this.open = Math.abs(P.gy - this.gy) < .5 + L * .3 && F.ray(p.x, this.gy + STEP + .12, p.z, dx / L, (P.gy - this.gy) / L, dz / L, L, .24) >= L - .3 && this.even(P.pos, L); }
    if (this.open) { this.noWay = 0; return null; } const w = G.flow() && F.way(p, W2); if (w) { this.noWay = 0; return W2; } this.noWay = (this.noWay || 0) + .017; return ZERO;
  }
  /** No drops between here and there. */
  even(q, L) { const F = this.g.field, n = Math.ceil(L / .5); let y = this.gy; for (let i = 1; i <= n; i++) { const g = F.ground(lerp(this.pos.x, q.x, i / n), lerp(this.pos.z, q.z, i / n), y + STEP); if (g < y - STEP) return false; y = g; } return true; }
  /** One big hop to somewhere the floor does not lead. */
  /** Hit in the middle of a hop: fall from there. Hit while somebody else is being called out: no more manners. */
  hurt(d, from, o) { const G = this.g; if (this.st === 'vault' && this.ride) { const h = this.gy + this.y, f = G.field.ground(this.pos.x, this.pos.z, h + .3); this.gy = f === -Infinity ? Math.min(this.va.y, this.vb.y) : f; this.y = Math.max(0, h - this.gy); this.vy = 0; this.fell = this.y > .05; this.ride = false; } if (G.sf?.called && G.sf.ph === 'drop' && G.sf.e !== this) G.endDuel(); return super.hurt(d, from, o); }
  shatter(dir, soft) { const G = this.g; if (!soft && G.story && G.has('follow')) { const P = G.player; P.thread = Math.min(100, P.thread + 35); P.heal(8); } super.shatter(dir, soft); }
  vault(to) { this.ride = true; this.token = false; this.va = this.pos.clone(); this.vb = to; this.vh = Math.max(.5, to.y - this.va.y + .55, .6); this.vD = .42 + .07 * Math.abs(to.y - this.va.y); this.yaw = yawTo(this.va, to); this.mode2('vault', this.T.style === 'hammer' ? 'leap' : 'pounce', { at: this.T.style === 'hammer' ? .45 : .30, fade: .08, speed: 1 }); this.g.audio.play('dodge'); }
  landing() { const G = this.g, F = G.field, P = G.player, y = yawTo(P.pos, this.pos); for (const a of [0, .6, -.6, 1.3, -1.3, 2.2, -2.2, 3.1]) { const r = .95 + this.r, x = P.pos.x + Math.sin(y + a) * r, z = P.pos.z + Math.cos(y + a) * r, g = F.ground(x, z, P.gy + .5); if (g > P.gy - .5 && !F.solid(x, z, this.r * .8, g + STEP + .02, g + .9)) return V(x, g, z); } return null; }
  /** Walks towards a point, round corners if need be. Returns the distance left. */
  walk(q, sp, dt) {
    const G = this.g, F = G.field, p = this.pos, d = Math.hypot(q.x - p.x, q.z - p.z); let dx = (q.x - p.x) / (d || 1), dz = (q.z - p.z) / (d || 1); if (d > .3) { if ((this.wT = (this.wT || 0) - dt) <= 0) { this.wT = .3; this.wOpen = Math.abs((q.y ?? this.gy) - this.gy) < .4 + d * .3 && F.ray(p.x, this.gy + STEP + .12, p.z, dx, 0, dz, d, .26) >= d - .3 && this.even(q, d); if (!this.wOpen && (!this.F || this.Fq !== q)) { this.Fq = q; this.F = G.flowFrom(q, this.F); } } if (!this.wOpen && this.F && F.way(p, W2, this.F)) { dx = W2.x; dz = W2.z; } }
    if (d > .12) { this.face(Math.atan2(dx, dz), 5, dt); const k = Math.max(.15, Math.cos(angDiff(this.yaw, Math.atan2(dx, dz)))) * sp; this.move(Math.sin(this.yaw) * k, Math.cos(this.yaw) * k, dt, 6); } else this.move(0, 0, dt, 8); const m = Math.hypot(p.x - (this.ox ?? p.x), p.z - (this.oz ?? p.z)); this.ox = p.x; this.oz = p.z; this.jam = m < .25 * sp * dt ? (this.jam || 0) + dt : 0; return d;
  }
  // ------------------------------------------------------------------ the mind of a bear that is not fighting. True: this frame is taken care of
  mind(dt) {
    const G = this.g; if (!G.field || !G.story) return false; const P = G.player, p = this.pos, S = this.bear.scale; if (this.dead) { this.easeK = damp(this.easeK || 0, 0, 6, dt); if (this.st === 'hugged') return this.quiet(dt); return false; }
    if (!this.calm && this.st !== 'spot' && this.st !== 'pop' && this.st !== 'vault' && this.st !== 'dazed' && this.st !== 'approach' && this.st !== 'hugged') { this.easeK = damp(this.easeK, 0, 9, dt); return this.watch(dt); }
    this.t += dt; this.barT -= dt; const gl = this.bear.u.uGlow.value; gl.multiplyScalar(Math.exp(-3.2 * dt)); this.blindT = Math.max(0, (this.blindT || 0) - dt); this.guard = damp(this.guard, 0, 7, dt); let look = null, lk = 0, ease = 1; const T = this.T, pace = T.small ? 1.5 : T.big ? 1.0 : 1.15;
    if (this.calm && this.st !== 'hugged' && !G.sf) {   // eyes, a few times a second
      this.eyeT = (this.eyeT || rand(.12)) - dt; if (this.eyeT <= 0) { this.eyeT = .09; const v = this.sight(); this.vis = v; if (v > 0) { this.aw += .09 * (v * v * 4.2 + .55) * G.D2.spot * (this.wary ? 1.5 : 1) * (this.st === 'curious' || this.st === 'search' ? 1.35 : 1); this.last = P.pos.clone(); } else this.aw -= .09 * (this.st === 'curious' || this.st === 'search' ? .05 : .30); this.aw = clamp(this.aw); if (this.st === 'box') { if (dist(p, P.pos) < 2.7 && Math.abs(P.gy - this.gy) < 1 && G.field.sees(p, p.y + .6, P.pos, P.pos.y + .5) && !(P.crK > .6 && (P.soft || (this.lull = (this.lull || 0) + .09) < 2.6))) { G.camp?.(this); this.popOut(); } } else if (this.aw >= 1) this.alarm(); else if (this.aw > .36 && v > 0 && this.st !== 'curious' && this.st !== 'search') { this.hear = P.pos.clone(); this.wonder(); } else if (v > 0 && this.st === 'curious') this.spotP.copy(P.pos); if (G.freshFreed) for (const o of G.pals) if (o.st === 'freed' && !o.noticed && o !== this && dist(o.pos, p) < 7.5 && !G.inCover(o.pos) && Math.abs(angDiff(this.yaw, yawTo(p, o.pos))) < 1 && G.field.sees(p, p.y + .8 * S, o.pos, o.pos.y + .4)) { o.noticed = true; this.hear = o.pos.clone(); this.aw = Math.max(this.aw, .6); this.wary = true; if (this.st !== 'curious') this.wonder(); } }
      if (this.st === 'spot' || this.st === 'pop') return this.mind(0);
    }
    switch (this.st) {
      case 'box': this.vel.set(0, 0, 0); this.lidO.position.y = .76 + Math.max(0, Math.sin(G.time * 2.1 + p.x)) ** 12 * .05; this.lidO.rotation.z = Math.max(0, Math.sin(G.time * 2.1 + p.x)) ** 12 * .05; return true;
      case 'idle': this.walkHome = false; this.move(0, 0, dt, 8); this.face(this.homeYaw, 3, dt); this.lookT -= dt; if (this.lookT <= 0 && !this.anim.clip) { this.lookT = rand(5, 11); this.anim.play(pick(EASYGOING), { fade: .25 }); } if (this.job.turn && (this.waitT -= dt) <= 0 && !this.anim.clip) { this.waitT = rand(4, 7); this.homeYaw = (this.job.yaw ?? 0) + rand(-this.job.turn, this.job.turn); } break;
      case 'doze': this.move(0, 0, dt, 8); if (this.anim.name !== 'doze') this.anim.play('doze', { fade: .5 }); if (Math.random() < dt * .9) { this.bear.bones.head.getWorldPosition(b1); G.fx.zed?.(b1); } break;
      case 'patrol': { const w = this.job.way, q = w[this.wayI]; if (this.waitT > 0) { this.waitT -= dt; this.move(0, 0, dt, 8); if (q[2] !== undefined) this.face(q[2], 4, dt); if (this.waitT <= 0) this.wayI = (this.wayI + 1) % w.length; break; } this.q ??= V(); if (this.qi !== this.wayI) { this.qi = this.wayI; this.q = V(q[0], q[3] ?? this.gy, q[1]); this.F = null; } const d = this.walk(this.q, this.job.sp?.(this) ?? pace, dt), M = this.job.march; if (d < (M ? .55 : .35) || this.jam > 1.2) { this.jam = 0; this.waitT = M ? .001 : rand(1.3, 3.0); if (!M && Math.random() < .7) this.anim.play('look', { fade: .25 }); } break; }
      case 'curious': { ease = .45; look = this.spotP; lk = .9; this.stT += dt; if (this.t < (this.lured ? .7 : 1.05)) { this.move(0, 0, dt, 9); this.face(yawTo(p, this.spotP), 4.5, dt); break; } const d = this.walk(this.spotP, pace * (this.lured ? 1.5 : 1.25), dt); if (d < (this.lured ? .8 : 1.1) || this.jam > .9 || this.t > 13) { this.jam = 0; this.mode2('search', 'look', { fade: .25, speed: 1.25 }); this.srch = this.lured && G.has('bells') ? 6.5 : 3.6; } break; }
      case 'search': ease = .6; this.move(0, 0, dt, 9); if (this.t > 2.4 && this.anim.name !== 'look' && this.t < this.srch) this.anim.play('look', { fade: .25, speed: 1.2 }); if (this.t > this.srch) { this.aw = Math.min(this.aw, .2); this.lured = false; this.back(); } break;
      case 'return': { ease = .9; const d = this.walk(this.home, pace, dt); if (d < .4) this.settleDown(); else if (this.jam > 2 || this.t > 30) { if (dist(p, P.pos) > 16 || !G.onScreen(p)) { this.pos.copy(this.home); this.gy = this.home.y; this.y = 0; this.settleDown(); } else this.jam = 0; } break; }
      case 'spot': ease = 0; look = P; lk = 1; this.move(0, 0, dt, 10); this.face(yawTo(p, P.pos), 11, dt); if (this.shout && this.t > .42) { this.shout = false; G.audio.play('call', T.small ? 1.5 : T.big ? .7 : 1); G.callout(this); } if (this.t > .62) { this.mode2('stalk'); this.aw = 1; } break;
      case 'pop': ease = 0; this.move(0, 0, dt, 9); if (this.t > .95) { this.mode2('stalk'); G.callout(this); this.token = true; this.next = 'boing'; } break;
      case 'vault': { ease = 0; const u = clamp(this.t / this.vD), a = this.va, b = this.vb; p.x = lerp(a.x, b.x, u); p.z = lerp(a.z, b.z, u); this.vel.set(0, 0, 0); this.gy = lerp(a.y, b.y, u); this.y = 4 * u * (1 - u) * this.vh * .62; if (u >= 1) { this.ride = false; this.gy = b.y; this.y = 0; this.safe.copy(b); this.anim.play('hop', { at: .43, fade: .06 }); this.mode2('stalk'); this.cool = Math.max(this.cool, .35); G.audio.play('thud', .7); G.fx.dust(p, 8, .7); } break; }
      case 'approach': { ease = .35; look = P; lk = 1; const s = G.sf; if (!s) { this.mode2('stalk'); break; } s.spot ??= V(); const y = yawTo(P.pos, p); s.spot.set(P.pos.x + Math.sin(y) * 3.3, P.gy, P.pos.z + Math.cos(y) * 3.3); s.left = this.walk(s.spot, 2.0, dt); if (s.left < .35) this.face(yawTo(p, P.pos), 9, dt); break; }
      case 'dazed': ease = 0; this.move(0, 0, dt, 8); if (this.anim.name !== 'dazed') this.anim.play('dazed', { fade: .2 }); if (this.blindT <= 0) { this.anim.play(null, { fade: .25 }); if (this.sight() > 0) this.mode2('stalk'); else { this.calm = true; this.aw = .5; this.wary = true; this.hear = P.pos.clone(); this.wonder(); } } break;
      case 'hugged': this.t -= dt; return this.quiet(dt);
    }
    this.easeK = damp(this.easeK, ease, ease ? 3 : 12, dt); this.lookP = look ? (look.pos ? look : LP(look)) : null; this.lookW = lk; this.mend = false; this.post(dt); return true;
  }
  back() { this.job?.march && this.esc && this.g.escBack(this); this.F = null; this.mode2('return', null, { fade: .2 }); }
  settleDown() { this.wary = this.wary || false; if (this.job.doze && !this.wary) { this.mode2('doze', 'doze', { fade: .5 }); this.bear.setFace('sleep'); } else this.mode2(this.job.way ? 'patrol' : 'idle'); this.waitT = rand(1, 3); this.lookT = 2; }
  /** While fighting: gives up when you have been gone long enough, finds a way up to you, or throws things. */
  watch(dt) {
    const G = this.g, P = G.player, p = this.pos; if (this.boss && !P.dead) { this.upT = P.gy - this.gy > .95 && !P.fell && dist(p, P.pos) < 13 ? (this.upT || 0) + dt : 0; if (this.upT > 1.3 && this.st === 'stalk' && !G.midHeavy()) { this.upT = 0; this.next = null; this.token = true; this.begin('quake'); if (!G.qkd) { G.qkd = true; G.hud.tip('No hiding up there. The floor is where this gets settled', 3); } } } if (this.boss || G.sf || P.dead) return false; const d = dist(p, P.pos); this.loT = (this.loT || rand(.2)) - dt; if (this.loT <= 0) { this.loT = .2; const s = (!P.cover || d < 2.2 || this.st === 'attack') && d < 20 && G.field.sees(p, p.y + .8, P.pos, P.pos.y + (P.crK > .5 ? .4 : .7)); if (s) { this.lostT = 0; (this.last ??= V()).copy(P.pos); } else this.lostT = (this.lostT || 0) + .2; }
    if (this.st === 'stalk') {
      if (this.lostT > (d > 12 ? 3.5 : 6.5) || (d > 24 && dist(p, this.home) > 26)) { this.calm = true; this.token = false; this.next = null; this.aw = .5; this.wary = true; this.lostT = 0; this.hear = (this.last || P.pos).clone(); this.wonder(); return this.mind(0); }
      if (this.noWay > .7 && this.y < .05) { const up = P.gy - this.gy; this.vtT = (this.vtT || 0) + dt; if (Math.abs(up) < 2.9 && d < 3.4 && this.vtT > 1.1 && P.st !== 'climb' && !P.fell) { const q = this.landing(); this.vtT = 0; if (q) { this.noWay = 0; this.vault(q); return this.mind(0); } } else if (this.vtT > 2.3 && this.lostT < .5) { this.vtT = 0; if (this.type !== 'gun') { this.throwing = true; G.lob(this); this.anim.play('throw', { fade: .1, at: .25 }); } } }
    } return false;
  }
  /** Held: goes soft, loses its colour, and sits down without a sound. */
  quiet(dt) {
    const G = this.g, u = this.bear.u; this.t += dt; if (!this.ride) this.move(0, 0, dt, 20); const k = clamp((this.t - .5) / 1.1); u.uDye.value = 1 - k; if (this.t > .4 && this.t < 1.6 && Math.random() < dt * 18) { b1.copy(this.pos); b1.y += rand(.1, .7); b1.x += rand(-.2, .2); b1.z += rand(-.2, .2); G.fx.dye(b1, null, 1); }
    this.easeK = damp(this.easeK, 0, 9, dt); this.lookP = null; this.lookW = 0; if (this.t > .75 && this.bear.faceName !== 'sleep') { this.bear.setFace('sleep'); G.fx.hearts(b1.copy(this.pos).lift(1.0 * this.bear.scale), 3); } this.post(dt); if (this.t > 1.85) { this.st = 'freed'; this.t = 1.9; this.anim.play('sit', { fade: .2 }); } return true;
  }
  /** Taken from behind, above or below. */
  caught(clip) { this.calm = false; this.dead = true; this.token = false; this.mode2('hugged', clip, { fade: .05 }); this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); this.aw = 0; this.bear.setFace('hurt'); if (this.box) { b1.copy(this.pos).lift(.7); this.g.fx.fluff(b1, V(0, 1, 0), 18, [1, .8, .3]); this.box.removeFromParent(); this.box = null; this.bear.group.visible = true; } }
  drops() { if (this.lid) { this.g.dropProp(this.lid); this.lid = null; } }
  dispose() { this.box?.removeFromParent(); super.dispose(); }
  // ------------------------------------------------------------------ bosses change as they tire
  newPhase(dir) {
    if (this.type === 'boss') return false; const f = this.hp / this.max; if (!((f < .62 && this.phase === 0) || (f < .30 && this.phase === 1))) return false; this.phase++; const G = this.g; this.y = 0; this.air = false; this.token = false; this.gd = this.gdM;
    if (this.type === 'wringer') { this.weak = this.phase === 1 ? 'ribbon' : 'thimble'; this.T = { ...TYPES.wringer, moves: this.phase === 1 ? ['wring', 'slam', 'blow', 'sweep', 'leap'] : ['wring', 'leap', 'blow', 'wring', 'poke'] }; } else { this.weak = this.phase === 1 ? 'thimble' : 'needle'; this.T = { ...TYPES.snow, moves: this.phase === 1 ? ['flurry', 'bloom', 'dash', 'cutA', 'dive'] : ['flurry', 'dash', 'bloom', 'flurry', 'dive', 'dash'] }; }
    this.set('roar', 'roar', { speed: 1.35 }); G.miniPhase(this); return true;
  }
}
FOE.quake = FOE.slam; const P_ = e => e.g.player;
const W2 = { x: 0, z: 0 }, ZERO = { x: 0, z: 0 }, LQ = { pos: null, y: 0 }, LP = v => { LQ.pos = v; return LQ; };
