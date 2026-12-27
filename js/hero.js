// Bluebeary in the open world: sneaking, climbing, falling on people, and two more things to hold.
import * as THREE from 'three';
import { HUGS, hugOf } from './pairs.js';
import { clamp, damp, lerp, angDiff, rand, smooth } from './util.js';
import { Player, STANCE, STANCES, RIP, fwd, yawTo, dist } from './game.js';
import './moves2.js';
import { HERO } from './anim.js';
import { STEP, CLIMB } from './field.js';
import { Trail } from './fx.js';
import { BLADE } from './weapons.js';
import { needle, hatpin, scissors, slingshot, pull } from './arms.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), c1 = V(), c2 = V(), c3 = V(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export const ARMS = ['katana', 'twin', 'snip', 'pin'];
/** Landing on somebody sends a hat flying: otherwise it ends up through Bluebeary's face. */
const HATS = /^o_(straw|kasa|toque|shako|topper|cap|cone)$/;
function hatOff(e, G) { const h = e.bear.bones.head?.children.find(o => HATS.test(o.name)); if (!h) return; e.bear.group.updateMatrixWorld(true); const o = new THREE.Group(); new THREE.Box3().setFromObject(h).getCenter(o.position); G.scene.add(o); o.attach(h); G.props.push({ o, v: V(rand(1.2, 2) * (rand() < .5 ? -1 : 1), 3.6, rand(-1, 1)), w: V(rand(-4, 4), rand(-3, 3), rand(3, 6)), t: 0 }); }
const LOUD = { run: 5.2, walk: 2.4, swing: 6, clash: 9 };
export class Hero extends Player {
  constructor(g) {
    super(g); this.arm = 'katana'; this.lastSt = 'needle'; this.nR = needle(); this.nL = needle(); this.sci = scissors(); this.hatp = hatpin(); this.sl = slingshot(); this.sl.scale.setScalar(1.2); this.sl.userData.ext = [-.13, .20, .03]; this.sl.visible = false; this.bear.hold(this.nL); this.bear.weapon.add(this.nR, this.sci, this.hatp, this.sl); this.back = new THREE.Group(); this.back.position.set(0, .01, -.20); this.bear.bones.chest.add(this.back); this.trailL = new Trail(g.scene, STANCE.twin.tr); this.cr = false; this.crK = 0; this.pips = 5; this.pipM = 5; this.pipT = 0; this.sach = 0; this.wait = 0; this.rack(); this.ready_ = true;
  }
  reset() { super.reset(); if (!this.ready_) return; this.ride = false; this.cr = false; this.cover = false; this.vic = null; this.hitG = false; this.two = null; this.pips = this.pipM; if (this.g.story) { this.gy = this.pos.y; this.fell = false; } this.rack(); }
  get soft() { return this.g.has?.('soft'); }
  // ------------------------------------------------------------------ what is in the paws and what is on the back
  /** Puts every weapon where it belongs right now. */
  rack() {
    this.rackT = 0; this.sh0 = this.sh;
    const a = this.arm, st = this.g.story , out = !this.sh; this.scab.visible = true; this.sword.visible = true;
    const put = (o, on, home, x, y, z, rx, ry, rz) => { const p = on ? home : this.back; if (o.parent !== p) p.add(o); if (on) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); } else { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); } };
    this.nR.visible = this.nL.visible = !!st && a === 'twin'; this.sci.visible = !!st && a === 'snip'; const n = a === 'twin' && out, s = a === 'snip' && out; put(this.nR, n, this.bear.weapon, -.12, .02, -.015, .06, 0, 2.55); put(this.nL, n, this.bear.off, .12, .02, -.03, .06, 0, -2.55); put(this.sci, s, this.bear.weapon, .0, .17, -.075, .10, 1.571, 3.02); this.hatp.visible = !!st && a === 'pin'; this.bear.pole = a === 'pin' && out; put(this.hatp, a === 'pin' && out, this.bear.weapon, .28, -.12, -.06, -.17, 0, .82);
    this.bear.blades = a === 'snip' ? this.sci.userData.blades : null; if (!this.bear.blades) for (const [i, b] of this.sci.userData.blades.entries()) b.rotation.x = i ? -.05 : .05; this.sl.visible = false;
  }
  sheath(v) {
    if (!this.ready_ || this.arm === 'katana') { super.sheath(v); if (this.ready_) this.rack(); return; } this.sh = v; this.shV = v ? 1 : 0; this.scab.add(this.sword); this.sword.position.set(0, -.1, 0); this.sword.rotation.set(0, 0, 0); this.blade.visible = false; if (this.sh0 === v) return this.rack(); this.sh = !v; this.rack(); this.sh = v; this.rackT = v ? .22 : .11;
  }
  scabbard(dt) { if (this.arm === 'katana') return super.scabbard(dt); const B = this.bear; B.scK = damp(B.scK, 0, 13, dt); if (B.scK < .01) B.scK = 0; this.blade.visible = false; this.shV = damp(this.shV, this.sh ? 1 : 0, 9, dt); }
  /** Change weapon. Quick enough to do in a fight, but not in the middle of a swing. */
  wield(a) {
    const G = this.g; if (a === this.arm || !G.owns(a) || this.ride || !(this.st === 'free' || this.st === 'noto' || (this.st === 'attack' && this.t > this.atk.cut))) return false; if (this.sh !== true) super.sheath(true); this.arm = a; const s = a === 'katana' ? (G.knows(this.lastSt) ? this.lastSt : 'needle') : a; if (STANCES.includes(this.stance)) this.lastSt = this.stance; this.stance = s; const K = STANCE[s]; this.trail.mat.uniforms.c.value.setRGB(...K.tr); this.sh = false; this.sh0 = true; this.sheath(false); this.wasSh = false; this.st = 'free'; this.t = 0; this.anim.play(a === 'katana' ? 'draw' : 'pullW', { fade: .07 }); G.audio.play('draw'); this.bear.kick(1.0); G.hud.arm?.(a, G); G.hud.stance(s); G.fx.ring(this.pos, { r: .9, life: .3, c: K.tr.map(x => x * 1.3) }); this.calmT = 0; G.quietT = 0; G.sheathe = false; return true;
  }
  setStance(s) { if (!this.g.story) return super.setStance(s); if (STANCE[s]?.arm) { this.wield(s); return; } if (this.arm !== 'katana') { if (this.g.knows(s || this.lastSt)) this.lastSt = s || this.lastSt; this.wield('katana'); return; } super.setStance(s); this.lastSt = this.stance; }
  // ------------------------------------------------------------------ every frame
  update(dt) {
    const G = this.g; if (!G.story) { this.crK = 0; this.bear.tilt = 0; if (this.st === 'yank') OWN.yank.call(this, dt, G.input, G); this.temper(dt); return super.update(dt); } const I = G.input, F = G.field, st = this.st; const own = OWN[st]; if (!own) this.ride = false;
    if (this.cr && (st === 'attack' || st === 'charge' || st === 'parry' || st === 'riposte' || st === 'duel' || st === 'knock' || st === 'rip')) this.cr = false; if (this.cr && st === 'free' && this.run > .3 && I.down.dodge && this.t > .6) this.cr = false;
    this.crK = damp(this.crK, this.cr && (st === 'free' || st === 'noto' || st === 'aim') ? 1 : 0, 12, dt); this.top = lerp(4.6, 2.5, this.crK); this.pace = lerp(1, this.soft ? .62 : .50, this.crK) * (this.wet > .05 ? .90 : 1) * (G.has('spring') ? 1.07 : 1) * (this.wait > 0 ? .4 : 1);
    const cv = G.inCover(this.pos), low = this.crK > .5 || st === 'sneak'; this.cover = cv && low && this.st !== 'attack' && !G.foes.some(e => !e.dead && !e.calm && dist(e.pos, this.pos) < 2); if (this.cover !== this.wasCover) { this.wasCover = this.cover; G.audio.play('rustle', .8); G.hud.hide?.(this.cover); }
    this.bear.tilt = damp(this.bear.tilt || 0, st === 'aim' ? clamp(G.cam.pitch, -.35, .6) : 0, 14, dt); if (Math.abs(this.bear.tilt) < .002) this.bear.tilt = 0;
    if (this.rackT && (this.anim.t >= this.rackT || this.anim.name !== (this.sh ? 'stowW' : 'pullW'))) this.rack(); this.bear.tuckT = st === 'muse' || st === 'ridet' || st === 'sneak' || st === 'hug' ? 1 : 0;
    if (own) own.call(this, dt, I, G, F); this.temper(dt); super.update(dt); flourish(this, G, dt); if (st === this.st || !own) this.after(dt, I, G, F);
  }
  /** Happy while there is nobody to fight. The brows come down the moment there is. */
  temper(dt) {
    const G = this.g, B = this.bear, f = B.faceName, st = this.st, cross = !this.dead && st !== 'hug' && (st === 'duel' || G.foes.some(e => !e.dead && !e.calm && e.st !== 'leave' && (e.boss || !G.story || dist(e.pos, this.pos) < 18)));
    this.mildT = cross ? 0 : (this.mildT ?? 9) + dt; const mad = cross || this.mildT < 1.6; B.cross = damp(B.cross, mad ? 1 : 0, mad ? 18 : 5, dt); this.glee = damp(this.glee || 0, mad || this.crK > .3 || this.hp < this.max * .3 ? 0 : 1, 4, dt);
    if (mad === this.mad && f !== 'hero') return; if (!['hero', 'calm', 'angry'].includes(f)) return; const was = this.mad; this.mad = mad; B.setFace(mad ? 'angry' : 'calm'); if (was === undefined || was === mad) return;
    if (mad) { B.brow = .05; B.blinkT = .1; B.kick(-1.6); for (const s of [-1, 1]) { c1.set(this.pos.x + Math.cos(this.yaw) * .2 * s, this.pos.y + this.y + 1.02, this.pos.z - Math.sin(this.yaw) * .2 * s); G.fx.fluff(c1, c2.set(Math.cos(this.yaw) * s, .9, -Math.sin(this.yaw) * s), 4, [.92, .92, .95], .055); } G.audio.play('chuff', .7); } else { B.blinkT = .13; B.kick(1.5); }
  }
  after(dt, I, G, F) {
    this.pipT += dt; if (this.pips < this.pipM && this.pipT > 2.4) { this.pipT = 0; this.pips++; }
    const sp = Math.hypot(this.vel.x, this.vel.z), hush = (this.soft ? .5 : 1) * (this.cover ? .8 : 1);
    if (this.st === 'free' && !this.fell) { this.nT = (this.nT || 0) - dt * sp; if (sp > .4 && this.nT < 0) { this.nT = 1.15; if (this.crK < .5) G.noise(this.pos, (sp > 3 ? LOUD.run : LOUD.walk) * hush, .6); else if (this.wet > .05) G.noise(this.pos, 2.4 * hush, .6); if (this.cover) G.audio.play('rustle', .35); } }
    if (this.st === 'attack' && this.t - dt <= this.atk.on[0] && this.t > this.atk.on[0]) G.noise(this.pos, LOUD.swing, .9);
    // in the air
    if (this.fell && this.y > .45 && this.st === 'free' && this.anim.name !== 'fallA') this.anim.play('fallA', { fade: .12 }); if (this.st === 'free' && !this.fell && this.anim.name === 'fallA') this.anim.play(null, { fade: .1 });
    // over the edge of things: push against a wall you could reach the top of
    const w = this.want(); if (this.st === 'free' && !this.fell && w && !G.sf && (this.hit || F.ground(this.pos.x + w.x / w.l * .4, this.pos.z + w.z / w.l * .4, this.gy + STEP) < this.gy - .9)) { const d = Math.atan2(w.x, w.z), n = this.scale(d); if (n && (this.clT = (this.clT || 0) + dt) > (!this.hit ? .03 : this.cr ? .22 : .13)) this.climb(n); } else this.clT = 0;
  }
  /** Is there somewhere to stand just above whatever is in front? */
  scale(yaw) {
    const F = this.g.field, p = this.pos, R = this.g.has('spring') ? CLIMB + .45 : CLIMB; for (const a of [0, .45, -.45]) { const s = Math.sin(yaw + a), c = Math.cos(yaw + a); for (const r of [.42, .62, .8, .05]) { const x = p.x + s * (this.r + r), z = p.z + c * (this.r + r), g = F.ground(x, z, this.gy + R + .02); if (g > this.gy + STEP && !F.solid(x, z, .2, g + .04, g + .92) && F.roof(p.x, p.z, this.gy + .9) > g + .7 && F.ray(p.x, g + .5, p.z, s, 0, c, this.r + r, .1) >= this.r + r - .02) return { x, y: g, z, yaw: yaw + a }; } } return null;
  }
  climb(n) { if (!this.sh) this.sheath(true); this.clT = 0; this.ride = true; this.ca = this.pos.clone(); this.cb = n; const h = n.y - this.gy; this.ck = clamp(.72 + (h - .9) * .22, .55, 1); this.yaw = n.yaw; this.set('climb', 'climb', { fade: .08, speed: 1 / this.ck }); this.g.audio.play('dodge'); }
  land(v) {
    const G = this.g; if (!G.story) return; if (this.st === 'plunge') return; const air = this.st === 'air'; if (air) v *= .72; if (v > 3.2) { G.audio.play('thud', clamp(v / 12, .4, 1)); G.fx.dust(this.pos, Math.min(12, v), .7); G.noise(this.pos, clamp(v * .6, 2, 8) * (this.soft ? .5 : 1), .8); if (this.st === 'free') this.anim.play('land', { fade: .04, speed: v > 9 ? 1 : 1.35 }); if (v > 15) { this.hp = Math.max(1, this.hp - (v - 15) * 3); G.shake(.3); this.bear.winceT = .4; } }
  }
  // ------------------------------------------------------------------ takedowns
  /** Starts whatever the prompt is offering. */
  grab(k) {
    this.hop2 = false;
    const G = this.g, e = k.e; if (e.dead || (this.ride && this.st !== 'sneak') || this.fell && k.k !== 'drop') return false; if (this.st === 'aim') this.unaim(); this.vic = e; this.kind = k.k; this.done = false; this.hitG = false; this.two = null; this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); if (!this.sh && this.arm !== 'katana') { this.shB = false; } this.inv = 9; e.y = 0;
    if (k.k === 'drop') { this.ride = true; this.fell = false; this.vy = 0; this.da = V(this.pos.x, this.pos.y, this.pos.z); this.dh = this.pos.y - e.pos.y; const L = dist(this.pos, e.pos); this.dT = clamp(.34 + Math.sqrt(Math.max(0, this.dh)) * .16 + L * .03, .4, .95); this.yaw = L > .1 ? yawTo(this.pos, e.pos) : this.yaw; this.set('drop', 'dropA', { fade: .07 }); G.audio.play('dodge'); G.slow(.55, .5); this.two = G.has('double') ? G.foes.find(f => f !== e && !f.dead && f.calm && !f.boss && dist(f.pos, e.pos) < 2.1 && Math.abs(f.gy - e.gy) < .8) : null; }
    else if (k.k === 'tug') { const y = yawTo(this.pos, e.pos); this.yaw = y; this.ta = this.pos.clone(); this.tb = this.pos.clone().addScaledVector(fwd(y, c1), clamp(dist(this.pos, e.pos) - .62, 0, .7)); G.reach(this.ta, this.tb, .24); this.tc = this.tb.clone().addScaledVector(fwd(y, c1), -.62); G.reach(this.tb, this.tc, .24); this.hop = clamp(e.gy - this.gy - .98, 0, 2.2); this.ride = true; this.set('tug', 'tug', { fade: .08 }); G.audio.play('dodge'); }
    else { const from = this.st === 'sneak'; this.quick = !!k.chain; this.ga = this.pos.clone(); this.gy0 = this.yaw; e.vel.set(0, 0, 0); const side = k.snatch ? yawTo(this.pos, e.pos) : e.yaw; this.gyw = side; const r = .40 * e.bear.scale + .12; this.gb = V(e.pos.x - Math.sin(side) * r, e.gy, e.pos.z - Math.cos(side) * r); if (this.quick) { this.chainN = (this.chainN || 0) + 1; this.gT = clamp(dist(this.pos, e.pos) / 13, .12, .42); G.slow(.6, .3); } else { this.chainN = 0; this.gT = .13; } this.ride = this.quick; const hg = this.quick ? 'hugQ' : hugOf(G, e, k.snatch); this.hg = HUGS[hg] || HUGS.hugS; this.set('sneak', hg, { fade: from ? .06 : .09, at: 0, speed: 1 }); e.caught(this.hg.e); if (k.snatch) e.yaw = side; e.anim.speed = this.quick ? 1.3 : 1; G.audio.play('hug'); G.cam.close(1); }
    this.sheathed0 = this.sh; if (!this.sh) this.sheath(true); return true;
  }
  /** Done with a takedown: put everything back. */
  release() { this.ride = false; this.inv = .3; this.vic = null; this.chainN = 0; this.set('free'); this.g.input.down.light = 0; }
  unaim() { this.sl.visible = false; this.st = 'free'; this.t = 0; this.anim.play(null, { fade: .12 }); if (!this.shA && this.sh) this.sheath(false); this.g.hud.aim?.(false); }
  startAim() { if (!(this.st === 'free' || this.st === 'noto') || this.fell || !this.g.owns('sling')) return false; this.shA = this.sh; if (!this.sh) this.sheath(true); this.sl.visible = true; this.set('aim', 'aim', { fade: .1 }); this.g.audio.play('stretch'); this.g.hud.aim?.(true); this.draw = 0; return true; }
  hurt(d, from, o = {}) { const G = this.g; if (G.story && (this.st === 'drop' || this.st === 'sneak' || this.st === 'tug' || this.st === 'climb')) { if (this.st === 'climb') { this.ride = false; this.y = 0; this.st = 'free'; } else return null; } if (this.st === 'aim') { this.sl.visible = false; G.hud.aim?.(false); if (!this.shA) this.sheath(false); this.st = 'free'; } const h0 = this.hp, sh = G.story && !this.shell && G.wears?.('walnut'); if (sh) d *= .5; if (G.story && o.knock && G.wears?.('anchor')) o = { ...o, knock: false }; const r = super.hurt(d, from, o); if (r === 'parry' && G.wears?.('husk')) G.huskOff(o.foe); if (sh && r === 'hit') { this.shell = true; G.audio.play('knock', 1); G.fx.litter(this.pos.clone().setY(this.pos.y + .6), null, 8, [.55, .36, .18]); } if (G.story && r === 'hit') { this.cr = false; if (this.dead) return r; G.hurtBy?.(h0 - this.hp, o.foe); } if (r === 'parry') G.noise(this.pos, LOUD.clash, .9); return r; }
}
/** Paws that hold on to the ledge while the body comes up past them. */
Hero.prototype.pin = function (p) { if (this.st !== 'climb') return; const t = this.t / this.ck, w = smooth(.08, .15, t) * (1 - smooth(.42, .54, t)); if (w <= 0) return; const y = clamp(this.cb.y - this.gy - this.y + .03, .20, 1.12); for (const k of ['rh', 'lh']) p[k][1] = lerp(p[k][1], y, w); };
/** States that only exist out here. Each one moves the bear; the base class then poses it. */
export const OWN = {
  climb(dt) {
    const t = this.t / this.ck, a = this.ca, b = this.cb, u = smooth(.13, .48, t), v = smooth(.30, .58, t); this.vel.set(0, 0, 0); this.y = (b.y - this.gy) * u; const g = this.gy; this.pos.x = lerp(a.x, b.x, v); this.pos.z = lerp(a.z, b.z, v); { const o = -.12 * smooth(0, .14, t) * (1 - smooth(.30, .70, t)); this.pos.x += Math.sin(this.yaw) * o; this.pos.z += Math.cos(this.yaw) * o; }
    if (t > .30 && !this.cd) { this.cd = true; this.g.fx.dust(c1.set(b.x, b.y, b.z), 3, .4); this.g.audio.play('step', .8); } if (t > .66) { this.cd = false; this.gy = b.y; this.y = 0; this.ride = false; this.safe.set(b.x, b.y, b.z); this.st = 'free'; this.t = 0; }
  },
  sneak(dt, I, G) {
    const e = this.vic, t = this.t, k = smooth(0, this.gT, t), q = this.quick; this.vel.set(0, 0, 0); if (t < this.gT + .05) { this.pos.x = lerp(this.ga.x, this.gb.x, k); this.pos.z = lerp(this.ga.z, this.gb.z, k); if (q) { this.gy = lerp(this.ga.y, this.gb.y, k); this.y = Math.sin(k * 3.14) * .25; } } else if (q && this.ride) { this.ride = false; this.y = 0; this.gy = this.gb.y; } this.yaw = this.gy0 + angDiff(this.gy0, this.gyw) * k;
    if (this.hg?.spin && !q) { const a = smooth(.34, 1.06, t) * Math.PI * 2, r = .40 * e.bear.scale + .12, u = smooth(.26, .42, t) * (1 - smooth(.96, 1.10, t)); if (t > this.gT + .05 && t < 1.12) { this.yaw = this.gyw + a; e.yaw = this.yaw; e.pos.x = this.pos.x + Math.sin(this.yaw) * r; e.pos.z = this.pos.z + Math.cos(this.yaw) * r; e.y = u * .24; if (t > .30 && !this.hop2) { this.hop2 = true; G.audio.play('dodge', .7); } } else if (t >= 1.12 && this.hop2) { this.hop2 = false; e.y = 0; this.yaw = e.yaw = this.gyw; G.audio.play('flump', .7); } }
    const T = q ? .62 : 1.02; if (t > T && !this.done) { this.done = true; G.softly(e, this.kind); } if (this.done && G.ask?.chain && this.buf === 'grab') { this.buf = null; return this.grab(G.ask); } if (t > (q ? .95 : 1.5)) this.release(); else if (this.done && this.want() && t > T + .22) { this.release(); this.anim.play(null, { fade: .16 }); }
  },
  drop(dt, I, G) {
    const e = this.vic, u = clamp(this.t / this.dT), a = this.da; this.vel.set(0, 0, 0); if (!this.hitG) { const x = lerp(a.x, e.pos.x, u), z = lerp(a.z, e.pos.z, u), up = 4 * u * (1 - u) * .55 * (1 - u); this.pos.x = x; this.pos.z = z; this.gy = e.gy; this.y = lerp(a.y - e.gy, .42 * e.bear.scale, u * u) + up; e.move(0, 0, dt, 20); }
    if (u >= 1 && !this.hitG) { this.hitG = true; this.t1 = this.t; e.yaw = this.yaw; e.caught('squash'); hatOff(e, G); this.anim.play('dropL', { fade: .04 }); this.bear.kick(2.2); G.stop(.09); G.slow(.35, .35); G.shake(.42); G.audio.play('thud', 1.4); G.audio.play('flump'); G.fx.dust(e.pos, 22, 1.3); G.fx.fluff(c1.copy(e.pos).lift(.3), null, 24); G.fx.ring(e.pos, { r: 1.6, life: .4, c: [1.6, 1.3, 1.0] }); G.cam.punch(7); G.input.rumble(.8, 140); G.noise(this.pos, G.has('soft') ? 2 : 4, .8); if (this.two && !this.two.dead) { const f = this.two; f.yaw = yawTo(e.pos, f.pos) + Math.PI; f.caught('squash'); f.kb.copy(fwd(yawTo(e.pos, f.pos), c1)).multiplyScalar(2.5); G.after_(.7, () => G.softly(f, 'drop')); } }
    if (this.hitG) { const q = this.t - this.t1; this.y = lerp(.42 * e.bear.scale, .30 * e.bear.scale, smooth(0, .1, q)) * (1 - smooth(.92, 1.15, q)); if (q > .85) { const k = smooth(.88, 1.2, q), f = fwd(this.yaw, c1); this.pos.x = e.pos.x + f.x * .62 * k; this.pos.z = e.pos.z + f.z * .62 * k; } if (q > .7 && !this.done) { this.done = true; G.softly(e, 'drop'); } if (this.done && G.ask?.chain && this.buf === 'grab') { this.buf = null; this.hitG = false; this.ride = false; this.y = 0; return this.grab(G.ask); } if (q > 1.32) { this.hitG = false; this.y = 0; G.reach(e.pos, this.pos, this.r); this.release(); } }
  },
  tug(dt, I, G) {
    const e = this.vic, t = this.t; this.vel.set(0, 0, 0); { const k = smooth(.03, .20, t), q = clamp((t - .24) / .36); const o = smooth(.26, .58, t); this.pos.x = lerp(lerp(this.ta.x, this.tb.x, k), this.tc.x, o); this.pos.z = lerp(lerp(this.ta.z, this.tb.z, k), this.tc.z, o); this.y = this.hop * k * (1 - q * q); if (q >= 1 && this.ride) { this.ride = false; this.y = 0; } } if (t > .22 && !this.hitG) { this.hitG = true; this.ea = e.pos.clone(); e.caught('tugged'); e.ride = true; e.yaw = this.yaw + Math.PI; e.anim.t = .0; this.eb = V(this.tb.x, this.gy, this.tb.z); G.audio.play('yelp'); }
    if (this.hitG && e.ride) { const u = clamp((t - .22) / .40), v = u * u; e.gy = this.gy; e.pos.x = lerp(this.ea.x, this.eb.x, smooth(0, .6, u)); e.pos.z = lerp(this.ea.z, this.eb.z, smooth(0, .6, u)); e.y = (this.ea.y - this.gy) * (1 - v); if (u >= 1) { e.ride = false; e.y = 0; e.safe.copy(e.pos); G.audio.play('flump'); G.fx.dust(e.pos, 10, .8); G.shake(.16); G.noise(this.pos, 2.5, .7); } }
    if (t > 1.05 && !this.done) { this.done = true; G.softly(e, 'tug'); } if (this.done && G.ask?.chain && this.buf === 'grab') { this.buf = null; this.hitG = false; return this.grab(G.ask); } if (t > 1.45) { this.hitG = false; this.release(); }
  },
  aim(dt, I, G) {
    const w = this.want(), y = G.cam.yaw; this.face(y, 16, dt); if (w) this.move(w.x * 1.9, w.z * 1.9, dt, 10); else this.move(0, 0, dt, 12); this.draw = damp(this.draw, this.anim.name === 'loose' && this.anim.t < .18 ? 0 : 1, 12, dt); if (this.anim.name !== 'loose' && this.anim.name !== 'aim') this.anim.play('aim', { fade: .1, at: .2 }); this.idleT = 0; if (!I.down.sling && !(I.down.stance && I.device === 'pad') && this.t > .12) { if (I.device === 'touch' && this.draw > .55 && this.t > .3) G.fire(false); this.unaim(); } if (this.fell) this.unaim();
  },
  plunge(dt, I, G) {
    this.move(0, 0, dt, 3); if (this.t < .12) { this.vy = Math.max(this.vy, .6); } else this.vy = Math.min(this.vy, -13); if (!this.fell && !this.hitG) { this.hitG = true; this.t = 1; this.anim.play('plungeL', { fade: .03 }); const f = Math.min(1.6, .7 + this.fall_ * .16); G.audio.play('boom'); G.shake(.5); G.stop(.08); G.cam.punch(8); G.fx.dust(this.pos, 24, 1.4); G.fx.ring(this.pos, { r: 2.5, life: .5, c: STANCE[this.stance].tr.map(x => x * 2) }); G.fx.gust(this.pos, null, 2.6, 4); G.noise(this.pos, 10, 1); this.hitSet = new Set(); for (const e of [...G.foes]) if (!e.dead && dist(e.pos, this.pos) < 2.3 + e.r && Math.abs(e.gy - this.gy) < 1.2) { this.hitSet.add(e); const r = e.hurt(24 * f, this, { kb: 5, heavy: true, gd: 95 * f, stance: this.stance, launch: true }); if (r === 'block') G.clank(e, true); else if (r && r !== 'break') G.landed(e, 1.4); } }
    if (this.hitG && this.t > 1.5) { this.hitG = false; this.inv = 0; this.set('free'); }
  },
  muse(dt) { this.vel.set(0, 0, 0); const q = this.cutP, k = 1 - Math.exp(-6 * dt); this.pos.x += (q.x - this.pos.x) * k; this.pos.z += (q.z - this.pos.z) * k; this.face(this.cutY, 7, dt); },
  cut(dt, I, G) { this.vel.set(0, 0, 0); const q = this.cutP, k = 1 - Math.exp(-12 * dt); if (q) { this.pos.x += (q.x - this.pos.x) * k; this.pos.z += (q.z - this.pos.z) * k; this.face(this.cutY, 14, dt); } },
  pick(dt) { this.move(0, 0, dt, 14); if (this.t > .55) this.set('free'); },
  bomb(dt, I, G) { this.move(0, 0, dt, 12); if (this.t > .22 && !this.hitG) { this.hitG = true; G.fluffBomb(this.pos); } if (this.t > .5) { this.hitG = false; this.set('free'); } }
};
/** Drives the parts that are not in the skeleton: rubber bands, the second trail, glows. Called once the pose is final. */
export function flourish(P, G, dt) {
  const B = P.bear; if (!G.story) return; const act = P.st === 'attack' || P.st === 'riposte', tw = P.arm === 'twin' && !P.sh, sn = P.arm === 'snip' && !P.sh; const k = 1 + P.thread * .006 + (P.trailK ? 1.3 : 0) + (P.st === 'charge' ? clamp(P.t) * 1.6 : 0) + (P.ctrT > 0 ? 1.2 : 0); const w = (m, c) => { if (m) m.color.setRGB(c[0] * k * .9, c[1] * k * .9, c[2] * k * .9); }; w(P.nR.userData.glow, STANCE.twin.tr); w(P.nL.userData.glow, STANCE.twin.tr); w(P.sci.userData.glow, STANCE.snip.tr); w(P.hatp.userData.glow, STANCE.pin.tr);
  if (tw) { B.tipL(c1, .12); B.tipL(c2, .64); P.trailL.update(G.time, c1, c2, act ? P.trailK : 0); } else P.trailL.update(G.time + 9, c1, c1, 0);
  if (P.sl.visible) { P.sl.updateWorldMatrix(true, false); B.off.getWorldPosition(c1); P.sl.worldToLocal(c1); c2.set(0, .165, -.02); pull(P.sl, c2.lerp(c1, clamp(P.draw ?? 1))); P.sl.userData.shot.visible = P.pips > 0 && P.draw > .4; }
}
