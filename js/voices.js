// What the new blows sound like, and what each kind of bear has to say about them.
// The swings and the cuts themselves are as they were: these are boots, bumps, hilts and small plush grunts, all quieter than a blow.
import { Audio } from './audio.js';
import { Foe, Player } from './game.js';
const R = Math.random, was = Audio.prototype.play_, oof = Audio.prototype.oof;
const MORE = {
  whoosh: (a, t, k) => a.smp(t, 'whoosh', { g: .16 * k, r: .9 + R() * .2, rev: .06 }),
  swipe: (a, t, k) => a.smp(t, 'whoosh', { g: .15 * k, r: 1.05 + R() * .2, rev: .05 }),
  thwack: (a, t, k) => a.smp(t, 'thwack', { g: .75 * k, r: .98 + R() * .1, rev: .08 }),
  knock: (a, t, k) => a.smp(t, 'knock', { g: .55 * k, r: .95 + R() * .12, rev: .10 }),
  snip: (a, t, k) => { a.smp(t, 'snick', { g: .45 * k, r: 1.25, rev: .08 }); a.smp(t + .07, 'snick', { g: .55 * k, r: 1.5, rev: .10 }); },
  plop: (a, t, k) => { a.smp(t, 'whump', { g: .28 * k, r: 1.15, lp: 800 }); a.nz(t, { f: 420, f2: 140, ty: 'lowpass', a: .006, d: .20, g: .5 * k, rev: .08 }); },
  // a boot in the stuffing: deep, soft, and the air going out
  boot: (a, t, k) => { a.smp(t, 'whump', { g: .48 * k, r: 1.05 }); a.smp(t + .002, 'thwack', { g: .95 * k, r: 1.0 }); a.smp(t, 'snick', { g: .22 * k, r: .8 }); a.tn(t, { f: 170, f2: 62, a: .001, d: .14, g: .36 * k, rev: .05 }); a.nz(t + .03, { f: 620, f2: 180, q: .8, a: .03, d: .26, g: .34 * k, rev: .12 }); },
  shove: (a, t, k) => { a.smp(t, 'whump', { g: .42 * k, r: 1.02, lp: 1200 }); a.nz(t, { f: 380, f2: 110, ty: 'lowpass', a: .012, d: .26, g: .8 * k, rev: .10 }); a.smp(t + .05, 'whoosh', { g: .10 * k, r: .8 }); },
  bump: (a, t, k) => { a.smp(t, 'whump', { g: .46 * k, r: 1.0 }); a.smp(t, 'thwack', { g: .80 * k, r: 1.05 }); a.tn(t, { f: 155, f2: 58, a: .001, d: .13, g: .34 * k }); },
  hip: (a, t, k) => { a.smp(t, 'whump', { g: .42 * k, r: 1.08 }); a.smp(t, 'thwack', { g: .60 * k, r: 1.08 }); a.nz(t, { f: 360, f2: 100, ty: 'lowpass', a: .004, d: .16, g: .4 * k }); a.tn(t + .05, { f: 150, f2: 330, a: .02, d: .22, g: .13 * k, rev: .2 }); },
  // the end of the handle, or a forehead: wood on something with nothing in it
  hilt: (a, t, k) => { a.smp(t, 'knock', { g: .75 * k, r: .92, rev: .10 }); a.smp(t + .003, 'thwack', { g: .34 * k, r: 1.05 }); a.tn(t, { f: 210, f2: 90, a: .001, d: .09, g: .35 * k }); },
  head: (a, t, k) => { a.smp(t, 'knock', { g: .60 * k, r: .78, rev: .10 }); a.smp(t, 'whump', { g: .36 * k, r: 1.12 }); a.smp(t, 'thwack', { g: .60 * k, r: 1.1 }); a.tn(t, { f: 180, f2: 75, a: .001, d: .10, g: .28 * k }); },
  tap: (a, t, k) => { a.smp(t, 'knock', { g: .42 * k, r: 1.35, rev: .12 }); a.tn(t, { f: 520, f2: 300, a: .001, d: .07, g: .16 * k, rev: .2 }); },
  dub: (a, t, k) => { a.smp(t, 'knock', { g: .40 * k, r: 1.25, rev: .14 }); a.tn(t, { f: 1318, a: .002, d: .5, g: .06 * k, rev: .7 }); },
  trip: (a, t, k) => { a.smp(t, 'thwack', { g: .70 * k, r: 1.0 }); a.smp(t + .02, 'whoosh', { g: .12 * k, r: .85 }); a.smp(t + .20, 'whump', { g: .40 * k, r: .9 }); },
  pluck: (a, t, k) => { a.nz(t, { f: 1400, f2: 4200, q: 1.5, a: .004, d: .06, g: .22 * k }); a.smp(t + .01, 'tear', { g: .30 * k, r: 1.2 }); MORE.boot(a, t + .015, .9 * k); },
  // the third heavy, where it meets the floor
  floor: (a, t, k) => { a.smp(t, 'whump', { g: .50 * k, r: .70, rev: .22 }); a.tn(t, { f: 88, f2: 34, a: .002, d: .30, g: .60 * k, rev: .12 }); a.nz(t + .01, { f: 900, f2: 260, q: .7, a: .004, d: .18, g: .20 * k, rev: .2 }); }
};
Audio.prototype.play_ = function (n, k, at) {
  const f = MORE[n]; if (!f) return was.call(this, n, k, at); const c = this.ctx; if (!c || c.state !== 'running') return; if (n === 'floor' || n === 'boot') this.duck(.55, .10); f(this, c.currentTime + .001 + at, k);
};
/** f: how high. d: how long. s: how it slides. n: how much of it is breath. two: says everything twice. */
const VOICE = {
  fists: { f: 330, d: .13, s: .62, n: .8 }, hammer: { f: 196, d: .20, s: .72, n: 1.2 }, shield: { f: 232, d: .16, s: .66, n: 1.0 }, blade: { f: 372, d: .09, s: .74, n: .9 }, gun: { f: 455, d: .11, s: .58, n: .6 },
  jest: { f: 610, d: .08, s: 1.35, n: .4, two: true }, cub: { f: 860, d: .08, s: 1.28, n: .3 }, crow: { f: 268, d: .12, s: .80, n: 2.2 }, diver: { f: 300, d: .16, s: .70, n: 1.5, two: true }, pilot: { f: 505, d: .10, s: .66, n: .7 }, dig: { f: 224, d: .15, s: .60, n: 1.2 }, carol: { f: 520, d: .16, s: .84, n: .4 },
  boss: { f: 116, d: .30, s: .70, n: 1.6 }, wringer: { f: 142, d: .24, s: .74, n: 1.9 }, straw: { f: 132, d: .26, s: .68, n: 2.0 }, snow: { f: 300, d: .16, s: .80, n: 1.3 }, hunt: { f: 318, d: .12, s: .76, n: .9 }, way: { f: 206, d: .15, s: .82, n: 1.1 }, cap: { f: 176, d: .22, s: .70, n: 1.4 }, nut: { f: 184, d: .12, s: .92, n: .8 }, lamp: { f: 228, d: .22, s: .80, n: 1.4 }
};
const voiceOf = e => VOICE[e.type] || VOICE[e.T.style] || VOICE.fists;
/** ow: that hurt. go: here it comes. oh: guard gone. hey: over here. */
Audio.prototype.say_ = function (e, mood, g = 1) {
  const c = this.ctx; if (!c || c.state !== 'running') return; const v = voiceOf(e), keep = this.sfx; e.pit ??= .92 + R() * .16; this.sfx = this.from(e.pos); const t = c.currentTime + .001, f = v.f * e.pit;
  const one = (at, k, s, d, q) => { this.tn(t + at, { f: f * k, f2: f * k * s, ty: 'triangle', a: .012, d, g: .27 * q * g, rev: .16 }); this.tn(t + at, { f: f * k * 2.02, f2: f * k * s * 2.02, a: .012, d: d * .8, g: .09 * q * g, rev: .16 }); this.nz(t + at, { f: f * 3.2, f2: f * 2, q: 1.3, a: .014, d, g: .18 * v.n * q * g }); };
  if (mood === 'go') { one(0, .88, 1.36, v.d * 1.3, .9); if (v.two) one(.12, 1.05, 1.3, v.d, .7); } else if (mood === 'oh') { one(0, 1.18, .80, v.d * 1.2, 1); one(v.d * 1.3 + .05, .92, .62, v.d * 2.0, .8); } else if (mood === 'hey') { one(0, 1, 1.22, v.d, .7); one(v.d + .06, 1.16, .92, v.d * 1.2, .7); } else { one(0, 1.12, v.s, v.d, 1); if (v.two) one(v.d + .03, 1.0, v.s, v.d, .6); }
  this.sfx = keep;
};
Audio.prototype.oof = function (t, big, g) { if (!this.mute_) oof.call(this, t, big, g); };   // a bear with a voice of its own does its own talking
const F = Foe.prototype, hurt = F.hurt, begin = F.begin, shatter = F.shatter;
F.hurt = function (d, from, x = {}) {
  const A = this.g.audio, hp = this.hp; A.mute_ = !this.dead; let r; try { r = hurt.call(this, d, from, x); } finally { A.mute_ = false; } const T = this.g.time;
  if (!this.dead && this.hp < hp - .5 && r !== 'break' && T > (this.owT || 0) && T > (this.g.sayT || 0)) { this.owT = T + .55; this.g.sayT = T + .09; A.say_(this, 'ow', x.heavy ? 1.15 : .8); }
  return r;
};
F.shatter = function (...q) { const r = shatter.apply(this, q); if (!this.dead) { this.owT = this.g.time + .8; this.g.audio.say_(this, 'oh', 1); } return r; };
/** The blows that cannot be shrugged off are the ones with a shout in front of them. */
F.begin = function (n) { const r = begin.call(this, n), T = this.g.time; if (this.mv?.cls && T > (this.g.goT || 0)) { this.g.goT = T + .5; this.g.audio.say_(this, 'go', this.mv.cls === 'red' ? .9 : .6); } return r; };
// ------------------------------------------------------------------ the third heavy lands
const start = Player.prototype.set;
Player.prototype.set = function (s, n, o) { const r = start.call(this, s, n, o); if (s === 'attack' && /^h3[NTDPS]/.test(n || '') && this.atk) { const at = this.atk.on[0] + .015, me = n; this.g.after_?.(at, () => { if (this.st === 'attack' && this.atkName === me && this.y < .2) this.g.audio.play('floor', .7, this.pos); }); } return r; };
