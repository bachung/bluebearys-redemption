// What Bluebeary is filled with. One at a time, changed at any sewing kit, and it decides how a fight goes. Each gives something and takes something.
import * as THREE from 'three';
import { clamp, rand, angDiff } from './util.js';
import { fwd, yawTo, dist } from './game.js';
import { Hero } from './hero.js';
import { Dyed } from './foes2.js';
import { Quest } from './quest.js';
import { pellet } from './arms.js';
import { sachet } from './outfit2.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V(), v2 = V(), v3 = V(), UP = V(0, 1, 0);
/** n: name, c: colour, w: what it does, x: what it costs, m: what the three marks count, f: two seams, each one thing or the other. */
export const FILL = {
  husk: { n: 'Buckwheat', c: '#c08a4a', g: [2.4, 1.5, .6], t: 'Stand and answer', w: 'A perfect parry packs in a weight, up to three. Your next heavy attack spends them all, and each one makes it hit harder.', x: 'You are heavy. Dodges are short and protect you less.', i: '<path d="M12 2.500L20 18H4z"/><path d="M12 2.500V18M7 21h10" fill="none" stroke="currentColor" stroke-width="2"/>',
    f: [[['Millstone', 'With three weights, a heavy attack also bowls over everybody near you.'], ['Ballast', 'Every weight you hold softens blows by a seventh. A blow that lands knocks one out.']], [['Thresher', 'Counters shake the guard of every bear around the one you hit.'], ['Sifting', 'Every second ordinary block packs in a weight too.']]] },
  down: { n: 'Goose down', c: '#dfe8f4', g: [1.5, 1.9, 2.6], t: 'Never where they aim', w: 'A perfect dodge makes you weightless. Your next two light attacks drift round behind the bear, where there is no guard.', x: 'You are soft. Blocking costs half as much thread again, and a perfect dodge no longer opens a counter.', i: '<path d="M4 20C6 10 12 4 20 3c0 9-5 14-13 14" /><path d="M4 21C8 15 12 11 16 8" fill="none" stroke="currentColor" stroke-width="2"/>',
    f: [[['Slipstream', 'A perfect dodge slows every bear close by for a moment and a half.'], ['Pillow fight', 'The second drifting attack sends the bear flying into its friends.']], [['Long fall', 'Landing a jump attack leaves you weightless for one light attack.'], ['Feather bed', 'Once every twenty seconds, a blow that lands does a third of the harm and throws you clear.']]] },
  btn: { n: 'Loose buttons', c: '#e9b542', g: [2.6, 1.8, .7], t: 'Trouble at a distance', w: 'Every third hit throws a button at another bear, as long as nobody hits you in between. A perfect parry throws two.', x: 'Your weapons do a fifth less damage.', i: '<circle cx="12" cy="12" r="9.500"/><g fill="#2b1c13"><circle cx="9" cy="9" r="1.700"/><circle cx="15" cy="9" r="1.700"/><circle cx="9" cy="15" r="1.700"/><circle cx="15" cy="15" r="1.700"/></g>',
    f: [[['Buttonhole', 'A thrown button leaves a mark. Your next hit there tears at the guard.'], ['Ricochet', 'The buttons from a perfect parry bounce on to one more bear each.']], [['Stoppers', 'The buttons from a perfect parry stop an ordinary swing half way.'], ['Handful', 'A slingshot hit in a fight scatters three more.']]] },
  lav: { n: 'Lavender', c: '#a98be0', g: [1.4, .9, 2.6], t: 'Everybody goes to bed', w: 'Every third hit makes a bear drowsy, and slow. A sneaking hug lets out a cloud that sends unaware bears nearby to sleep.', x: 'You are lightly filled. An eighth less health.', i: '<path d="M12 22V9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="4" r="2.600"/><circle cx="8.500" cy="8" r="2.600"/><circle cx="15.500" cy="8" r="2.600"/><circle cx="9.500" cy="12.500" r="2.300"/><circle cx="14.500" cy="12.500" r="2.300"/>',
    f: [[['Pillow talk', 'A drowsy bear can be hugged from behind in the middle of a fight. Not the big ones.'], ['Heavy eyelids', 'Drowsiness lasts longer and spreads to whoever is standing close.']], [['Incense', 'The cloud from a hug makes bears that have seen you drowsy too.'], ['Sachet', 'A blow that lands on you lets out a puff that makes everybody close drowsy.']]] },
  cin: { n: 'Cinnamon', c: '#e0592a', g: [3, 1.1, .4], t: 'Faster and faster', w: 'Every hit warms you up, and the warmer you are, the faster you attack. Stop hitting and it cools.', x: 'Healing in a fight does half as much. An ordinary block puts the heat right out.', i: '<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 1 2 2 2 2 4 2-3 2-6 2-10z"/>',
    f: [[['Hot cross', 'A perfect parry or a perfect dodge warms you by a third.'], ['Burnt edges', 'When you are hottest, every hit leaves an ember that keeps burning.']], [['Boil over', 'A heavy attack at your hottest spends all the heat in one long wave.'], ['Second helping', 'Comforting a bear while you are warm mends you, and keeps you warm longer.']]] }
};
export const SEAM = [10, 16];
/** These come by themselves as places are freed: nobody has to choose between a number and something to do. */
const GROW = { quick: [3, 'Quicker paws. Perfect parries are a little easier'], thread: [5, 'Stronger thread. Blocking costs a quarter less'], heart: [7, 'A fuller heart. Comfort Crush and Seam Rip fill a third faster'], follow: [9, 'Breaking a guard now gives back thread and a little health'] };
const WAS = { thread: 6, quick: 8, heart: 10, follow: 12, hp1: 6, hp2: 12, hp3: 18 };
const id = G => G.fill?.k || '', seam = (G, i, n) => G.fill?.f?.[i] === n;   // n: 0 or 1
const later = (G, t, f) => G.story ? G.after_(t, f) : G.pkAfter(t, f), hits = (e, G) => !e.dead && !e.calm && e.y < 2 && e.st !== 'drop' && e.st !== 'hugged' && Math.abs((e.gy || 0) - (G.player.gy || 0)) < 1.3;
const near = (G, p, r, not) => G.foes.filter(e => e !== not && hits(e, G) && dist(e.pos, p) < r).sort((a, b) => dist(a.pos, p) - dist(b.pos, p));
const W = (C, n, f) => { const o = C.prototype[n]; C.prototype[n] = function (...a) { return this.g.fill ? f.call(this, (...b) => o.apply(this, b), ...a) : o.apply(this, a); }; };
/** Marks are 0 to 3 for most, 0 to 100 for heat. */
const mark = (P, n) => { const m = P.fk || 0; P.fk = clamp(n, 0, 3); if (P.fk > m) { P.fkT = P.g.time; if (P.fk === 3) P.g.audio.play('full', .8); } };
const warm = (P, n) => { const h = P.heat || 0; P.heat = clamp(h + n, 0, 100); P.coolT = seam(P.g, 1, 1) ? 4.5 : 2.6; if (h < 100 && P.heat >= 100) { P.g.audio.play('ready', .8); P.g.fx.ring(P.pos, { r: 1.3, life: .4, c: FILL.cin.g }); } };
const plume = (G, p, n = 10, s = .08) => { const c = new THREE.Color(FILL[id(G)].c); G.fx.fluff(v1.copy(p).lift(.5), null, n, [c.r * .95, c.g * .95, c.b * .95], s); };
/** Heavy-lidded: slow to move, slow to get up, slow to start anything. A swing under way keeps its own time, or nobody could parry it. */
function drowse(G, e, t = 2.6, spread = true) { if (e.dead || e.calm) return; const long = seam(G, 0, 1); e.drowT = Math.max(e.drowT || 0, (e.boss ? .5 : 1) * t * (long ? 1.5 : 1)); G.fx.fluff(v1.copy(e.pos).lift(.8 * e.bear.scale), UP, 8, [.66, .54, .92], .07); if (long && spread) for (const f of near(G, e.pos, 1.9, e)) drowse(G, f, t * .7, false); }
function throwAt(G, from, e, off = 0, again = true, par = false) {
  if (!e) return; const o = pellet(), S = e.bear.scale; o.scale.setScalar(3); o.position.copy(from); const y = yawTo(from, e.pos) + off, d = Math.max(1, dist(from, e.pos));
  G.fling(o, null, V(Math.sin(y) * 9, clamp(1.4 + d * .22, 1, 3.4), Math.cos(y) * 9), { tos: true, fly: (b, dt) => { if (!e.dead) { v2.copy(e.pos).lift(.55 * S).sub(b.o.position).normalize().multiplyScalar(13); b.v.lerp(v2, 1 - Math.exp(-7 * dt)); } else if (b.t > .7) b.t = 9; b.o.rotation.x += dt * 14; if (Math.random() < dt * 40) G.fx.add.emit(b.o.position, V(), { life: .22, s0: .045, c: FILL.btn.g }); },
    hitFn: (q, p) => { G.fx.star(p, .6, FILL.btn.g, .12); G.fx.sparks(p, null, 7, FILL.btn.g, 4); G.audio.play('hit', .5); const at = p.clone(), busy = par && seam(G, 1, 0) && q.st === 'attack' && !q.boss && !q.T.poise && !q.mv?.cls && q.t < (q.mv?.on[0] ?? 0);
      q.hurt(7, { pos: v3.copy(p).addScaledVector(fwd(y, v2), -1).clone() }, { kb: 1.8, gd: 12, pierce: true }); if (busy && !q.dead && q.st === 'attack') { q.token = false; q.set('flinch', 'flinch', { fade: .04 }); q.cool = Math.max(q.cool, .7); }
      if (seam(G, 0, 0) && !q.dead) q.holeT = 6; if (again && par && seam(G, 0, 1)) { const n = near(G, q.pos, 6, q)[0]; if (n) later(G, .02, () => throwAt(G, at, n, rand(-.5, .5), false)); } }, land: p => G.fx.sparks(p, UP, 4, FILL.btn.g, 2) });
}
const scatter = (G, from, n, not, par) => { const L = near(G, from, 9, not); if (!L.length && not && !not.dead) L.push(not); for (let i = 0; i < n && L.length; i++) throwAt(G, v1.copy(from).lift(.6).clone(), L[i % L.length], (i - (n - 1) / 2) * .5, true, par); };
/** A blow of this weapon met a bear. */
function landed(P, e, A) {
  const G = P.g, k = id(G); if (k === 'btn') { if (A.heavy) return; mark(P, (P.fk || 0) + 1); if (P.fk >= 3) { P.fk = 0; scatter(G, P.pos, 1, e); } }
  else if (k === 'lav') { if (A.heavy) return; mark(P, (P.fk || 0) + 1); if (P.fk >= 3) { P.fk = 0; drowse(G, e); } }
  else if (k === 'cin') { const hot = P.heat >= 100; warm(P, A.heavy ? 18 : 12); if (hot && seam(G, 0, 1) && !e.dead) { e.embN = 3; e.embT = .5; } }
}
// ------------------------------------------------------------------ Bluebeary
W(Hero, 'strike', function (go, e, A) {
  const G = this.g, k = id(G), n = A.heavy ? this.spent | 0 : 0; let B = A; if (k === 'husk' && n) B = { ...A, dmg: A.dmg * (1 + .22 * n), gd: A.gd * (1 + .3 * n) }; else if (k === 'btn') B = { ...A, dmg: A.dmg * .8 };
  if (e.holeT > 0 && k === 'btn') { e.holeT = 0; B = { ...B, gd: B.gd + 34, dmg: B.dmg + 3 }; G.fx.star(v1.copy(e.pos).lift(.6 * e.bear.scale), .9, FILL.btn.g, .16); G.audio.play('clank', .6); if (!e.dead && e.gd !== undefined && !A.heavy && e.st !== 'stalk' && e.st !== 'blk' && e.st !== 'broken') { e.gd -= 34; if (e.gd <= 0 && !e.boss) e.shatter(yawTo(this.pos, e.pos)); } }
  const hp = e.hp, r = go(e, B); if (e.dead || e.hp < hp) landed(this, e, A); if (this.drf && !A.heavy) { if (this.drf === 2 && seam(G, 0, 1) && !e.boss) { this.drf = 0; const p = e.pos.clone(); plume(G, p, 26, .1); if (!e.dead && !e.T.poise) { e.hurt(1, this, { kb: 7, launch: true, full: true, pierce: true }); } later(G, .12, () => { for (const f of near(G, e.pos, 1.7, e).slice(0, 3)) f.hurt(9, { pos: this.pos.clone() }, { kb: 4, launch: !f.boss, full: true, pierce: true, gd: 20 }); }); } } return r;
});
W(Hero, 'attack', function (go, n, power = 0) {
  const G = this.g, k = id(G); this.spent = 0; this.orb_ = null; this.drf = 0; const hv = this.st === 'charge';
  if (k === 'husk' && hv && this.fk) { this.spent = this.fk; this.fk = 0; const s = this.spent, c = FILL.husk.g; this.bear.tip(v1, .6); G.fx.star(v1, .8 + s * .3, c, .22); G.fx.ring(this.pos, { r: .8 + s * .4, life: .35, c }); }
  const r = go(n, power), A = this.atk;
  if (k === 'husk' && this.spent === 3 && seam(G, 0, 0)) later(G, A.on[0] + .03, () => { if (this.dead) return; const p = this.pos.clone(); G.audio.play('thud', 1.5); G.shake(.4); G.fx.ring(p, { r: 2.7, life: .5, c: FILL.husk.g }); G.fx.dust(p, 18, 1.3); for (const e of near(G, p, 2.5)) e.hurt(8, { pos: p }, { kb: 5, launch: !e.boss && !e.T.poise, heavy: true, full: true, pierce: true, gd: 30 }); });
  if (k === 'cin' && A.heavy && hv && this.heat >= 100 && seam(G, 1, 0)) { this.heat = 0; later(G, A.on[0] + .03, () => { if (!this.dead) { G.slashWave(this, 26); G.audio.play('boom', .5); G.shake(.25); } }); }
  if (k === 'down' && !A.heavy && this.drN > 0) { const e = this.target(4.4, this.want()); if (e && !e.ride && behind(this, e, A)) { this.drN--; this.fk = this.drN; this.drf = this.drN ? 1 : 2; } } return r;
});
/** Round the side of a bear and in behind it, in the time the weapon takes to come round. */
function behind(P, e, A) {
  const G = P.g, r = e.r + (A.gap ?? .55) + .12, a = e.yaw + Math.PI, to = V(e.pos.x + Math.sin(a) * r, P.pos.y, e.pos.z + Math.cos(a) * r); if (Math.abs((e.gy || 0) - (P.gy || 0)) > .25) return false; const F = G.field; if (F) { const g = F.ground(to.x, to.z, P.gy + .4); if (Math.abs(g - P.gy) > .3 || F.solid(to.x, to.z, P.r, P.gy + .35, P.gy + .9)) return false; }
  const q = V().copy(e.pos), a0 = yawTo(e.pos, P.pos), d = angDiff(a0, a); P.orb_ = { e, a0, d: Math.abs(d) < .1 ? 0 : d, r0: dist(P.pos, e.pos), r, T: Math.max(.06, A.on[0] - .02), q }; P.lunge = 0; P.inv = Math.max(P.inv, A.on[0] + .05); plume(G, P.pos, 14); G.audio.play('dodge', 1.3); return true;
}
W(Hero, 'act_', function (go, a) {
  const k = id(this.g), r = go(a); if (r && a === 'dodge' && k === 'husk' && (this.st === 'step' || this.st === 'roll') && this.t === 0) { this.rollDir.multiplyScalar(.74); this.inv *= .8; } return r;
});
W(Hero, 'settle', function (go, e) { go(e); const G = this.g; if (id(G) === 'husk' && seam(G, 1, 0)) { const c = e.pos.clone(); G.fx.ring(c, { r: 2.4, life: .4, c: FILL.husk.g }); for (const f of near(G, c, 2.6, e)) f.boss ? f.gd = Math.max(1, f.gd - 24) : ((f.gd -= 45) <= 0 && f.st !== 'broken' ? f.shatter(yawTo(this.pos, f.pos)) : f.bear.impact(0, 0, .6)); } if (id(G) === 'cin') warm(this, 20); });
W(Hero, 'heal', function (go, n) { const G = this.g; if (id(G) === 'cin' && n < 100 && G.foes.some(e => !e.dead && !e.calm && dist(e.pos, this.pos) < 14)) n *= .5; go(n); });
W(Hero, 'hurt', function (go, d, from, o = {}) {
  const G = this.g, k = id(G), pf = this.perfect, st = this.st, hp = this.hp, foe = o.foe, sv = this.saveK; let bed = false; if (k === 'husk' && this.fk && seam(G, 0, 1)) d *= 1 - .14 * this.fk; if (k === 'down') { this.saveK = (sv || 1) * 1.5; if (seam(G, 1, 1) && G.time - (this.bedT ?? -99) > 20) { bed = true; d *= .34; } }
  const r = go(d, from, o); this.saveK = sv; const src = from.pos || from;
  if (r === 'parry') { if (k === 'husk') { mark(this, (this.fk || 0) + 1); plume(G, this.pos, 6); } else if (k === 'btn') scatter(G, this.pos, 2, foe, true); else if (k === 'cin' && seam(G, 0, 0)) warm(this, 34); }
  else if (r === 'block') { if (k === 'cin' && this.heat > 0) { if (this.heat > 30) { G.fx.fluff(v1.copy(this.pos).lift(.7), UP, 10, [.6, .58, .56], .07); } this.heat = 0; } if (k === 'husk' && seam(G, 1, 1) && (this.sif = (this.sif | 0) + 1) % 2 === 0) mark(this, (this.fk || 0) + 1); }
  else if (r === 'dodge' && !pf && this.perfect && (st === 'step' || st === 'roll')) {
    if (k === 'down') { this.drN = 2; this.fk = 2; this.drT = 3.2; if (!this.ctrRed) { this.ctrT = 0; G.hud.counter?.(0); } plume(G, this.pos, 18); if (seam(G, 0, 0)) for (const e of near(G, this.pos, 4)) e.slowT = e.boss ? .8 : 1.5; } else if (k === 'cin' && seam(G, 0, 0)) warm(this, 34);
  } else if (r === 'hit' && !this.dead) {
    plume(G, this.pos, 10); if (k === 'btn') this.fk = 0; if (k === 'husk' && this.fk && seam(G, 0, 1)) this.fk--; if (bed) { this.bedT = G.time; plume(G, this.pos, 46, .11); G.audio.play('flump'); this.inv = Math.max(this.inv, 1); this.kb.copy(fwd(yawTo(src, this.pos), v1)).multiplyScalar(10); }
    if (k === 'lav' && seam(G, 1, 1)) for (const e of near(G, this.pos, 2.4)) drowse(G, e, 2.2, false);
  } return r;
});
W(Hero, 'update', function (go, dt) {
  const G = this.g, k = id(G); go(dt); if (this.drT > 0 && (this.drT -= dt) <= 0) { this.drN = 0; if (k === 'down') this.fk = 0; }
  if (k === 'cin') { const h = this.heat || 0; if (h > 0) { if (this.st === 'attack' && !this.atk.heavy) { const x = dt * .0022 * h; this.t += x; this.anim.t += x; } if ((this.coolT -= dt) < 0) this.heat = Math.max(0, h - 26 * dt); if (Math.random() < dt * h * .16) { this.bear.tip(v1, rand(.2, .9)); G.fx.add.emit(v1, v2.set(rand(-.2, .2), rand(.4, 1), rand(-.2, .2)), { life: .4, s0: .035, c: FILL.cin.g }); } } this.fk = h / 100 * 3; }
  const o = this.orb_; if (o) { if (this.st !== 'attack' || o.e.dead && this.t > o.T) this.orb_ = null; else { const u = clamp(this.t / o.T), s = u * u * (3 - 2 * u), a = o.a0 + o.d * s, r = o.r0 + (o.r - o.r0) * s; this.pos.x = o.e.pos.x + Math.sin(a) * r; this.pos.z = o.e.pos.z + Math.cos(a) * r; this.vel.set(0, 0, 0); this.yaw = this.aim = a + Math.PI; if (Math.random() < .8) G.fx.fluff(v1.copy(this.pos).lift(rand(.2, .9)), null, 2, [.93, .95, 1], .06); if (u >= 1) this.orb_ = null; } }
});
{ const P = Hero.prototype, reset = P.reset; P.reset = function () { reset.call(this); this.fk = this.heat = this.drN = this.spent = 0; this.orb_ = null; }; }
{ const set = Hero.prototype.set; Hero.prototype.set = function (st, ...r) { const G = this.g, j = this.st === 'jcut' && st !== 'jcut' && this.hitSet?.size; const o = set.call(this, st, ...r); if (j && G.fill?.k === 'down' && seam(G, 1, 0)) { this.drN = Math.max(this.drN || 0, 1); this.fk = this.drN; this.drT = 1.6; } return o; }; }
// ------------------------------------------------------------------ everybody else
{ const D = Dyed.prototype, up = D.update; D.update = function (dt) {
  if (this.drowT > 0) { this.drowT -= dt; if (this.dead) this.drowT = 0; else { if (Math.random() < dt * 3) this.g.fx.fluff(v1.copy(this.pos).lift(1.02 * this.bear.scale), UP, 1, [.66, .54, .92], .06); if (this.st !== 'attack') dt *= this.boss ? .75 : .5; } } if (this.slowT > 0) { this.slowT -= dt; if (!this.dead) dt *= this.boss ? .7 : .45; } if (this.holeT > 0) { this.holeT -= dt; if (!this.dead && Math.random() < dt * 9) this.g.fx.add.emit(v1.copy(this.pos).lift(.62 * this.bear.scale), v2.set(rand(-.4, .4), .5, rand(-.4, .4)), { life: .4, s0: .04, c: FILL.btn.g }); }
  if (this.embN > 0 && (this.embT -= dt) <= 0) { this.embN--; this.embT = .5; if (!this.dead) { this.g.fx.sparks(v1.copy(this.pos).lift(.5), UP, 6, FILL.cin.g, 3); const h = 3 * (this.boss ? this.g.D.boss : this.g.D.me); if (this.hp > h) this.hp -= h; } } return up.call(this, dt); }; }
// ------------------------------------------------------------------ the story: choosing, growing, and saves from before
const Q = Quest.prototype, w = (n, f) => { const o = Q[n]; Q[n] = f(o); };
/** How many places have been freed. A second telling starts fully grown. */
Q.grown = function () { return this.sv?.ng ? 99 : Object.keys(this.sv?.done || {}).filter(k => this.isPlace(k)).length; };
w('has', has => function (k) { const g = GROW[k]; return g ? !!this.story && this.grown() >= g[0] : has.call(this, k); });
w('fit', fit => function () {
  const v = this.sv, P = this.player; this.fill = FILL[v.fill] ? { k: v.fill, f: v.seam?.[v.fill] || [] } : null; fit.call(this); const h = 100 + Math.min(45, 5 * this.grown()); P.max = Math.round(h * (v.fill === 'lav' ? .87 : 1)); P.hp = Math.min(P.hp, P.max); P.winK = this.has('quick') ? 1.22 : 1; P.saveK = this.has('thread') ? .75 : 1; P.zeal = this.has('heart') ? 1.33 : 1; sachet(P.bear, this.fill?.k, FILL[v.fill]?.c);
});
w('start', go => function (...a) { const P = this.player; this.fill = null; sachet(P.bear); P.winK = P.saveK = P.zeal = P.tough = 1; return go.apply(this, a); });
/** Skills that were only numbers grow by themselves now. Whoever paid for them gets the buttons back. */
w('mend', go => function () { go.call(this); const u = this.sv.up; let n = 0; for (const k in WAS) if (u[k]) { n += WAS[k]; delete u[k]; } if (n) { this.sv.btn += n; this.sv.back = (this.sv.back | 0) + n; } });
/** Changes the filling. Nothing carries over. */
Q.stuff = function (k) { const v = this.sv, P = this.player; if (!FILL[k] || v.fill === k) return false; const f = P.hp / P.max; v.fill = k; P.fk = P.heat = P.drN = 0; this.fit(); P.hp = P.max * f; plume(this, P.pos, 40, .1); this.audio.play('flump'); this.audio.play('ready'); this.save(); return true; };
/** Buys a seam (both sides of it), or changes which side is sewn in. */
Q.sew = function (k, i, n) { const v = this.sv, S = ((v.seam ??= {})[k] ??= []); if (S[i] === n || (i && S[0] === undefined)) return false; if (S[i] === undefined) { if (v.btn < SEAM[i]) return false; v.btn -= SEAM[i]; } S[i] = n; this.fit(); this.audio.play('full'); this.save(); return true; };
Q.canStuff = function () { return this.grown() > 0; };
{ const count = Q.count; Q.count = function (e, soft) {
  const n = this.story ? this.grown() : 0, m = this.player.max; count.call(this, e, soft); if (!this.story) return; const g = this.grown(); if (g > n && !this.trial) { this.fit(); this.player.hp += Math.max(0, this.player.max - m); const s = Object.values(GROW).find(q => q[0] === g), t = [g <= 9 ? 'A little sturdier: 5 more health' : '', s ? s[1] : ''].filter(Boolean).join('. '); if (t) this.after_(e.bossId ? 7 : 6.2, () => this.hud.tip(t, 4)); this.save(); }
  if (this.fill?.k === 'cin' && dist(e.pos, this.player.pos) < 5) { const P = this.player; if (P.heat > 40 && seam(this, 1, 1)) { P.hp = Math.min(P.max, P.hp + 6); P.healed = 1; this.fx.heal(P.pos, 8); } }
}; }
w('softly', go => function (e, kind) {
  go.call(this, e, kind); if (id(this) !== 'lav') return; const c = e.pos.clone(); this.fx.ring(c, { r: 3.4, life: .8, c: FILL.lav.g }); this.fx.fluff(v1.copy(c).lift(.5), null, 26, [.66, .54, .92], .1); for (const f of this.foes) { if (f === e || f.dead || f.boss || f.named || f.ride || f.st === 'box' || f.st === 'hugged' || Math.abs(f.gy - e.gy) > 1.2 || dist(f.pos, c) > 3.4) continue; if (f.calm) { if (f.T.big || f.st === 'doze' || f.st === 'spot') continue; f.job = { ...f.job, doze: true, way: null }; f.home.copy(f.pos); f.home.y = f.gy; f.wary = false; f.aw = 0; f.bear.setFace('sleep'); f.mode2('doze', 'doze', { fade: .5 }); } else if (seam(this, 1, 0)) drowse(this, f, 3.2, false); }
});
w('ripe', go => function (e) { return go.call(this, e) || !!(e.drowT > 0 && !e.calm && !e.dead && !e.boss && !e.named && !e.ride && !e.T.big && !e.T.poise && id(this) === 'lav' && seam(this, 0, 0) && !['hugged', 'box', 'spot', 'pop', 'drop'].includes(e.st) && e.y < .05); });
w('pelted', go => function (e, p, lav) { const hot = !e.calm; go.call(this, e, p, lav); if (hot && id(this) === 'btn' && seam(this, 1, 1)) { const L = near(this, e.pos, 8, e); for (let i = 0; i < 3 && L.length; i++) throwAt(this, p.clone(), L[i % L.length], (i - 1) * .7, false); } });
w('school', go => function (dt, hot) {
  const f = this.sv.flags; if (!f.fil && !hot && !this.trial && !this.talk && this.canStuff() && this.peaceT > 5 && this.time > 14 && !this.sv.fill) { f.fil = 1; const b = this.sv.back; delete this.sv.back; this.hud.gift('New at the sewing kit', 'Something to be stuffed with', `Five fillings, and each one makes a different fighter of you. Choose one at any sewing kit, for nothing, and change your mind whenever you like.${b ? ` The skills that were only numbers come by themselves now, so here are ${b} buttons back.` : ''}`); this.save(); return; } return go.call(this, dt, hot);
});
