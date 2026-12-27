// Jump, sprint, and which button does what out here: one to jump, one to throw yarn, one to use things.
import * as THREE from 'three';
import { clamp, damp, smooth, rand } from './util.js';
import { Player, STANCE, ACT, MOVES, fwd, yawTo, dist } from './game.js';
import { HERO, clip } from './anim.js';
import { Hero, OWN } from './hero.js';
import { Quest } from './quest.js';
import { CLIMB } from './field.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), j1 = V(), j2 = V(), UPV = 7.3, G0 = 24;
const NEU = { hp: [0, 0, 0], hr: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], sq: [0], rt: [0, 0, 0] };
Object.assign(HERO, {
  // ---- off the ground: a stretch, knees up, legs reaching for the floor
  jumpA: clip(.62, [
    { t: 0, lg: [0], rt: [0, 0, 0], hp: [0, -.10, 0], sq: [-.16], hr: [.16, 0, 0], ch: [.08, 0, 0], hd: [-.18, 0, 0], rh: [-.36, .34, -.12], lh: [.36, .34, -.12], fl: [.03, 0, .04, 0, .1], fr: [-.03, 0, -.06, .3, -.1] },
    { t: .07, e: 'out', hp: [0, .05, .02], sq: [.17], hr: [-.04, 0, 0], ch: [-.10, 0, 0], hd: [-.14, 0, 0], rh: [-.38, .74, .20], lh: [.38, .78, .16], fl: [.04, .10, .12, -.2, .1], fr: [-.04, .02, -.16, 1.0, -.1] },
    { t: .28, e: 'out', hp: [0, .04, .02], sq: [-.03], hr: [.14, 0, 0], ch: [.06, 0, 0], hd: [-.12, 0, 0], rh: [-.46, .66, .10], lh: [.46, .70, .06], fl: [.05, .24, .14, -.3, .1], fr: [-.05, .20, -.02, .5, -.1] },
    { t: .52, hp: [0, .02, 0], sq: [.09], hr: [.03, 0, 0], ch: [-.04, 0, 0], hd: [.08, 0, 0], rh: [-.48, .72, .04], lh: [.48, .74, .02], fl: [.05, .05, .12, -.3, .1], fr: [-.05, .08, .02, .1, -.1] },
    { t: .62, sq: [.08] }], { hold: true }),
  // ---- the blade goes up while there is air below, and comes down with everything behind it
  jcutA: clip(.16, [
    { t: 0, lg: [1], lh: [0, .5, .2], rt: [0, 0, 0] },
    { t: .16, e: 'out', hp: [0, .05, 0], sq: [.10], rh: [-.10, 1.14, .20], sd: [-.05, .35, -.94], se: [0, .94, .35], hr: [-.16, 0, 0], sp: [-.1, 0, 0], ch: [-.30, 0, 0], hd: [.18, 0, 0], fl: [.05, .20, .10, 0, .1], fr: [-.05, .24, -.12, .9, -.1] }], { hold: true }),
  jcutL: clip(.62, [
    { t: 0, lg: [1], rh: [-.10, 1.14, .20], sd: [-.05, .35, -.94], se: [0, .94, .35], hr: [-.16, 0, 0], sp: [-.1, 0, 0], ch: [-.30, 0, 0], hd: [.18, 0, 0], hp: [0, .05, 0], sq: [.10], fl: [.05, .20, .10, 0, .1], fr: [-.05, .24, -.12, .9, -.1] },
    { t: .06, e: 'in', rh: [-.03, .92, .44], sd: [0, .55, .83], se: [0, -.83, .55], hr: [.18, 0, 0], sp: [.12, 0, 0], ch: [.18, 0, 0], hd: [-.2, 0, 0], hp: [0, .02, .04], fl: [.06, .06, .14, -.1, .1], fr: [-.04, .10, -.06, .5, -.1] },
    { t: .10, e: 'lin', rh: [0, .42, .42], sd: [0, -.26, .96], se: [0, -.96, -.26], hr: [.34, 0, 0], sp: [.18, 0, 0], ch: [.24, 0, 0], hd: [-.48, 0, 0], hp: [0, -.15, .08], sq: [-.24], fl: [.06, 0, .16, 0, .2], fr: [-.06, 0, -.12, .3, -.3] },
    { t: .28, e: 'out', rh: [0, .38, .40], sd: [0, -.30, .95], se: [0, -.95, -.30], hr: [.30, 0, 0], sp: [.15, 0, 0], ch: [.2, 0, 0], hd: [-.42, 0, 0], hp: [0, -.11, .07], sq: [0] },
    { t: .62, ...NEU, hp: [0, -.03, 0], rh: [-.16, .55, .25], sd: [-.2, .9, .2], se: [0, -.2, .98], fl: [.03, 0, .06, 0, .2], fr: [-.03, 0, -.06, 0, -.2] }])
});
for (const m of ['sweep', 'sled']) if (MOVES[m]) MOVES[m].low = true;   // these go by under a jump. Everything else catches you in the air
Object.assign(Hero.prototype, {
  /** Can Bluebeary leave the ground at this moment? The same moments a dodge would do, except that nothing under way is cut short. */
  springy() {
    const s = this.st, t = this.t; if (this.g.sf || this.ride && s !== 'free' || this.dead) return false; const down = !this.fell || (this.g.time - (this.offT ?? -9) < .11 && !this.jmp); if (!down) return false;
    return s === 'free' || s === 'noto' || (s === 'attack' && t > this.atk.cut) || ((s === 'parry' || s === 'parryHit') && t > .10) || (s === 'step' && t > .20) || (s === 'roll' && t > .36) || (s === 'crush' && t > 1.05) || (s === 'riposte' && t > this.R.free) || (s === 'pair' && this.ready) || (s === 'jcut' && this.jlT > .16);
  },
  jump() {
    if (!this.springy()) return false; const G = this.g, w = this.want(); if (this.st === 'pair') G.pr?.leave(); if (this.st === 'aim') this.unaim();
    this.cr = false; this.jmp = true; this.jcN = 0; this.hop1 = false; this.jup = this.gy + (this.fell ? this.y : 0); this.vy = UPV; this.y = Math.max(this.y, .03); this.fell = !!G.field; this.set('air', 'jumpA', { fade: .04 });
    if (w) { const sp = Math.hypot(this.vel.x, this.vel.z), m = Math.max(sp, 3.6 * w.l * (this.pace || 1)); this.vel.set(w.x / w.l * m, 0, w.z / w.l * m); this.yaw = Math.atan2(w.x, w.z); }
    G.audio.play('dodge', .8); G.audio.play('step', 1.1); G.fx.dust(this.pos, 5, .6); this.bear.kick(1.4); return true;
  },
  /** A cut from the air, landing with the feet. */
  jcut() {
    const G = this.g; if (this.jcN || this.y < .28) return false; this.jcN = 1; if (this.sh) this.sheath(false); const e = this.target(4.2, this.want()), up = Math.max(this.vy, 1.6), T = (up + Math.sqrt(up * up + 2 * G0 * this.y)) / G0; this.vy = up; this.jlT = -1; this.set('jcut', 'jcutA', { fade: .05 }); this.hitSet = new Set();
    if (e) { this.yaw = yawTo(this.pos, e.pos); const d = Math.min(3.4, Math.max(0, dist(this.pos, e.pos) - e.r - .72)); fwd(this.yaw, j1); this.vel.set(j1.x * d / T, 0, j1.z * d / T); } G.audio.play('draw', .6); return true;
  }
});
OWN.jcut = function (dt, I, G) {
  const K = STANCE[this.stance]; if (this.jlT === -1) {
    const ttg = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * G0 * this.y))) / G0; if (this.anim.name === 'jcutA' && ttg < .10 && this.vy < 0) { this.anim.play('jcutL', { fade: .02 }); this.trT = .16; G.audio.play('heavy', .8); }
    if (this.y > .02 && (this.fell || !G.field)) return; this.jlT = 0; if (this.anim.name !== 'jcutL') this.anim.play('jcutL', { fade: .02, at: .08 }); this.jmp = false; this.vel.multiplyScalar(.15); fwd(this.yaw, j1); j2.copy(this.pos).addScaledVector(j1, .9); G.audio.play('thud', .9); G.fx.dust(j2, 9, .8); G.fx.cut(j2, this.yaw, .8); G.shake(.16); G.noise?.(this.pos, 7, 1);
    const again = G.time - (this.jlA ?? -9) < 3.6; this.jlA = G.time;   // once is a surprise. The second time they have their guard up, and it leaves you standing there
    this.swing(1.5, 1.05, e => { if (again && !e.boss && !e.calm && ['free', 'flinch', 'hop', 'stalk', 'recover', 'blk'].includes(e.st)) { e.st = 'stalk'; e.yaw = yawTo(e.pos, this.pos); } const r = e.hurt(again ? 11 : 17, this, { kb: 2.6, gd: again ? 9 : 26, stance: this.stance, clip: 'l4' }); if (r === 'block') { G.clank(e, false); this.vel.set(-j1.x * 2.4, 0, -j1.z * 2.4); this.jlT = -.14; this.bncT = .30; if (e.repT === G.time) { this.bncT = .42; G.audio.play('repel', 1, e.pos); G.shake(.2); } } else if (r) { if (r !== 'break') G.landed(e, 1.2); this.gain(6); if (e.dead) this.ending_(e, 'l4'); } }); if (this.end_) return this.flourish(); if (this.hitSet.size) this.trT = .08; else G.fx.star(j2, .4, K.tr, .12);
  }
  this.jlT += dt; this.move(0, 0, dt, 14); if (this.jlT > .50 || (this.jlT > .20 && this.want())) { this.set('free'); this.comboT = .3; if (this.want()) this.anim.play(null, { fade: .16 }); }
};
{ const air = OWN.air; OWN.air = function (dt, I, G, F) {
  if (!this.jmp) return air.call(this, dt, I, G, F); const w = this.want(), v = this.vel, sp = Math.hypot(v.x, v.z), M = Math.max(sp, 4.2);
  if (w) { v.x += w.x * 15 * dt; v.z += w.z * 15 * dt; const m = Math.hypot(v.x, v.z); if (m > M) { v.x *= M / m; v.z *= M / m; } this.face(Math.atan2(w.x, w.z), 9, dt); } else { const k = Math.exp(-1.6 * dt); v.x *= k; v.z *= k; }
  if (!I.down[this.jkey || 'jump'] && this.vy > 3.4 && this.t > .07) this.vy = 3.4;   // let go early for a small hop
  if (this.anim.done && this.anim.name === 'jumpA') this.anim.play('fallA', { fade: .2 }); if ((!G.field || !this.fell) && this.y <= .001 && this.t > .05) return this.touch_();
  if (this.vy < 0) this.vj = -this.vy;
  if (this.vy < 0 && this.y > .3 && !this.hop1) for (const e of G.foes) if (!e.dead && !e.calm && !e.ride && !e.boss && e.st !== 'box' && Math.abs(e.gy - this.gy) < .8 && dist(e.pos, this.pos) < e.r + .16 && this.y < .98 * e.bear.scale && this.y > .55 * e.bear.scale) {   // off somebody's head
    this.hop1 = true; this.vy = 6.2; this.anim.play('jumpA', { fade: .05 }); this.jcN = 0; e.bear.kick(-2.6); e.bear.winceT = .3; G.audio.play('boing', .8); G.fx.dust(this.pos, 4, .5); if (e.gd !== undefined && e.st !== 'broken') e.gd = Math.max(1, e.gd - 10); break; }
  if (F && this.hit && this.t > .10 && this.vy < 4.4) { const h = this.gy + this.y, g = this.gy, y = this.y; this.gy = h; this.y = 0; const top = this.jup + CLIMB + .35 + (G.has('spring') ? .45 : 0), n = this.scale(w ? Math.atan2(w.x, w.z) : this.yaw); if (n && n.y <= top) { this.fell = false; this.jmp = false; this.vy = 0; v.set(0, 0, 0); this.climb(n); } else { this.gy = g; this.y = y; } }
}; }
{ const P = Hero.prototype, touch = P.touch_; P.touch_ = function () {
  if (!this.jmp) return touch.call(this); this.jmp = false; const w = this.want(), sp = Math.hypot(this.vel.x, this.vel.z); this.st = 'free'; this.t = .2; if (this.buf === 'jump') { this.anim.play(null, { fade: .05 }); return; } this.anim.play(null, { fade: .07 }); this.anim.clip = null; this.mo.land(this.vj || 5, w && sp > 2); this.bear.kick(w && sp > 2 ? -1.8 : -2.6); this.g.fx.dust(this.pos, 4, .6); this.g.audio.play('step', 1.2);
};
  const land = P.land; P.land = function (v) { if (this.jmp && v < 9.5) { this.g.noise?.(this.pos, this.soft ? 1.6 : 3, .7); return; } return land.call(this, v); };
  const act_ = P.act_ || Player.prototype.act_; P.act_ = function (a) { if (a === 'jump') return this.jump(); if (this.st === 'jcut' && this.jlT > .16 && a !== 'jump') { this.st = 'free'; this.comboT = .3; const r = act_.call(this, a); if (!r) this.st = 'jcut'; return r; } if (this.st === 'air' && this.jmp && (a === 'light' || a === 'heavy')) return this.jcut(); return act_.call(this, a); };
  const set = P.set; P.set = function (st, ...r) { if (st !== 'air' && st !== 'jcut' && this.jmp && st !== 'plunge') this.jmp = this.st === 'air' && (st === 'hit' || st === 'knock') ? this.jmp : false; return set.call(this, st, ...r); };
  const up = P.update; P.update = function (dt) {
    const G = this.g, F = G.field; if (!this.fell) this.offT = G.time; if (!F && (this.y > 0 || this.jmp) && (this.st === 'air' || this.st === 'jcut' || this.jy)) {   // in the Arena there is only the one floor
      this.jy = true; this.vy -= G0 * dt; this.y = Math.max(0, this.y + this.vy * dt); if (this.y === 0) { this.vy = 0; this.jy = false; } if (this.st === 'air') OWN.air.call(this, dt, G.input, G, null); if (!['air', 'jcut', 'hit', 'free'].includes(this.st)) this.jy = false;
    }
    if (!G.story && this.st === 'jcut') OWN.jcut.call(this, dt, G.input, G); return up.call(this, dt);
  };
}
/** Hold the dodge button to run, when nobody is after you. */
{ const move = Player.prototype.move, P = Hero.prototype, m0 = P.move || move; P.move = function (x, z, dt, k) {
  const G = this.g; if (G.story && this.st === 'free') { const on = G.input.down.dodge && !this.cr && (x || z) && !G.lockT && !(this.wet > .05) && !this.wait && !G.foes.some(e => !e.dead && !e.calm && dist(e.pos, this.pos) < 13); this.spr = damp(this.spr || 0, on ? 1 : 0, on ? 5 : 9, dt); if (this.spr > .01) { const q = 1 + .42 * this.spr; x *= q; z *= q; if (Math.random() < dt * 9 * this.spr) G.fx.dust(this.pos, 1, .5); } } else if (this.st !== 'air' && this.spr) this.spr = damp(this.spr, 0, 6, dt); return m0.call(this, x, z, dt, k); }; }
ACT.add('jump');
// ------------------------------------------------------------------ which button means what
/** On a controller one button is both Seam Rip and yarn. With a bear close enough to fight it is Seam Rip. Yarn is a jump away, or a lock on a bear up on a ledge. */
Quest.prototype.ripBtn = function (y) {
  const P = this.player, I = this.input; if (!this.story || I.device !== 'pad' || Object.entries(I.custom).some(([id, a]) => id[0] === 'g' && a === 'rip')) return false;
  if (P.fell || P.y > .3 || ['air', 'jcut', 'swing', 'zip', 'yank'].includes(P.st) || (y?.t === 'yank' && this.lockT === y.e)) return false;
  if (!this.foes.some(e => !e.dead && !e.calm && e.st !== 'burrow' && Math.abs(e.gy - P.gy) < 1.6 && dist(e.pos, P.pos) < 8)) return false; return P.rip >= 100 || !y || !!y.mute || y.t === 'zip' || y.t === 'swing';
};
{ const Q = Quest.prototype, cmd = Q.command; Q.command = function (a) {
  const P = this.player, I = this.input, st = this.story, k = this.ask, T = P.st === 'sneak' || P.st === 'drop' || P.st === 'tug', hot = st && this.foes.some(e => !e.dead && !e.calm && dist(e.pos, P.pos) < 11), pass = b => { const r = cmd.call(this, b); return r === false ? b : r; };
  if (a === 'act') return pass(st && (this.duo || this.cut || this.muse || this.talk || T || P.st === 'ridet' || k && k.k !== 'yarn' && (k.use || k.hot)) ? 'use' : 'crush');
  if (a === 'jump') P.jkey = 'jump'; if (I.glyphs === 'desk') { const was = a; if (a === 'jump') a = 'dodge'; else if (a === 'parry' && st && !hot && !this.cut && !this.sf && !this.talk && !(k && (k.use || k.hot) && k.k !== 'yarn')) a = k?.k === 'yarn' && k.use && !k.mute ? 'yarn' : 'jump'; if (a === 'jump') P.jkey = was; }
  if (a === 'jump') { if (this.duo || this.muse || this.talk && !hot && !P.want()) return pass('use'); if (this.cut) return pass('dodge'); if (T || this.sf) return true; if (P.st === 'ridet') return pass('dodge'); if (P.st === 'swing') { this.yarn_(); return true; } if (P.st === 'aim') { P.unaim(); P.st = 'free'; } P.buf = 'jump'; P.bufT = .20; return true; }
  if (a === 'yarn') { if (!st) return 'rip'; if (this.duo || this.muse || this.cut || T || P.st === 'swing') return pass(a); if (this.ripBtn(this.yt)) return 'rip'; if (this.yt && !this.yt.mute) { this.yarn_(); return true; } if (hot && P.rip >= 100) return 'rip'; if (this.sv.flags.yarn && !hot && P.st === 'free') this.audio.play('step', 1.5); return true; }
  if (st && a === 'use' && k?.k === 'yarn' && P.st !== 'swing' && I.device !== 'touch' && I.glyphs !== 'desk') return !hot || P.crK > .5 || P.fell ? true : 'rip';
  if (st && P.jmp && (P.st === 'air' || P.st === 'jcut') && !(k && k.hot)) { if (a === 'light' && P.y > 1.35 && this.has('plunge')) return pass(a); if (a === 'light' || a === 'heavy') { P.buf = a; P.bufT = .25; return true; } if (a === 'dodge' || a === 'parry') { P.buf = a; P.bufT = .16; return true; } if (a === 'rip' || a === 'crush') return true; }
  return pass(a);
}; }
