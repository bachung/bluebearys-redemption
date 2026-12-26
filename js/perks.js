// Arena upgrades: pick one of three after every wave. They stack, they last until you start a new run, and none of them touch the story.
import * as THREE from 'three';
import { clamp, damp, rand, pick } from './util.js';
import { fwd, yawTo, dist } from './game.js';
import { Hero } from './hero.js';
import { Dyed } from './foes2.js';
import { pellet } from './arms.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V(), v2 = V(), v3 = V(), UP = V(0, 1, 0), GOLD = [2.6, 1.8, .7], BLUE = [.8, 1.7, 3], FLUFF = [1, .9, .75];
/** n: name, s: what it does (at the level it would become), m: how often it can be picked, i: icon, at: first wave it can follow. */
export const PERKS = {
  buttons: { n: 'Button parry', m: 3, s: l => `A perfect parry throws ${1 + l * 2} buttons at the nearest bears.`, i: '<circle cx="16" cy="16" r="10"/><path d="M13 13h.01M19 13h.01M13 19h.01M19 19h.01M2 9l4 2M2 23l4-2M30 9l-4 2M30 23l-4-2"/>' },
  burst: { n: 'Stuffing burst', m: 3, s: l => `Bears you comfort burst into stuffing and ${['shove', 'flatten', 'flatten'][l - 1]} everyone ${['close by', 'nearby', 'for miles'][l - 1]}.`, i: '<path d="M16 3v6M16 23v6M3 16h6M23 16h6M7 7l4 4M21 21l4 4M25 7l-4 4M11 21l-4 4"/><circle cx="16" cy="16" r="4"/>' },
  wave: { n: 'Long thread', m: 3, s: l => `Every ${['fourth', 'third', 'second'][l - 1]} light attack sends a cut across the room.`, i: '<path d="M6 25C15 25 25 17 25 5M11 28c10-1 17-8 17-18M4 20C10 20 18 14 19 5"/>' },
  zap: { n: 'Static fur', m: 2, s: l => `A perfect dodge gives ${l > 1 ? 'every bear near you' : 'the three nearest bears'} a shock.`, i: '<path d="M18 2 7 18h8l-2 12 12-17h-8z"/>' },
  echo: { n: 'Echo stitch', m: 2, s: l => `Heavy attacks land ${l > 1 ? 'two more times' : 'a second time'}, on their own.`, i: '<circle cx="11" cy="16" r="8"/><path d="M19 8.5a8 8 0 0 1 0 15M24 6a12 12 0 0 1 0 20"/>' },
  rush: { n: 'Sugar rush', m: 2, s: l => `Comfort a bear and run ${l > 1 ? 'a lot' : 'much'} faster for five seconds. Attacks speed up too.`, i: '<path d="M11 11h10v10H11zM11 11 4 6v9zM21 21l7 5v-9zM11 16l5 5M13 11l8 8"/>' },
  glass: { n: 'Glass eye', m: 2, s: () => 'You deal half as much damage again. You also take a third more.', i: '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="4"/><path d="m16 5-2 7M27 15l-7 1"/>' },
  big: { n: 'Extra stuffing', m: 2, s: () => 'Grow a size. More health, longer reach, slightly slower feet.', i: '<circle cx="9" cy="8" r="4"/><circle cx="23" cy="8" r="4"/><circle cx="16" cy="17" r="11"/><path d="M12 15h.01M20 15h.01M13 21q3 2 6 0"/>' },
  mend: { n: 'Mending counters', m: 2, s: l => `Every counter heals ${l * 14} health.`, i: '<path d="M16 27C4 18 4 7 11 7c3 0 5 3 5 5 0-2 2-5 5-5 7 0 7 11-5 20zM16 14v8M12 18h8"/>' },
  crush: { n: 'Hug addict', m: 2, s: l => `Comfort Crush charges ${l > 1 ? 'three times' : 'twice'} as fast.`, i: '<path d="M16 27C4 18 4 7 11 7c3 0 5 3 5 5 0-2 2-5 5-5 7 0 7 11-5 20zM3 28l5-5M29 28l-5-5"/>' },
  yarn: { n: 'Yarn snag', m: 2, s: l => `Attack a bear out of reach and you yank it over instead. Ready again after ${l > 1 ? 3 : 6} seconds.`, i: '<circle cx="12" cy="13" r="9"/><path d="M5 8c5 0 11 5 12 12M9 5c5 1 10 6 11 11M4 14c4 0 7 3 8 8M20 19c4 4 6 7 10 6"/>' },
  honey: { n: 'Second breakfast', m: 2, s: l => `${l > 1 ? 'Twice' : 'Once'} a wave, going down puts you back up on half health.`, i: '<path d="M8 11h16l2 5v11H6V16zM10 5h12v6H10zM11 19h10"/>' },
  fluff: { n: 'Loose stuffing', m: 2, s: () => 'Getting hit puffs out a cloud that knocks everyone back.', i: '<path d="M9 24a6 6 0 0 1-1-12 8 8 0 0 1 15-1 6 6 0 0 1 1 13z"/>' },
  pin: { n: 'Pin cushion', m: 2, s: l => `Whoever hits your guard gets pricked${l > 1 ? ', badly' : ''}.`, i: '<path d="M5 22a11 9 0 0 1 22 0zM3 26h26M10 13 7 5M16 12V3M22 13l3-8"/>' },
  long: { n: 'Long arms', m: 2, s: l => `Your weapon reaches ${l * 25}% further.`, i: '<path d="M3 16h22M20 10l6 6-6 6M7 11v10"/>' },
  breath: { n: 'Held breath', m: 2, s: l => `After a perfect parry every other bear moves in slow motion for ${l + 1} seconds.`, i: '<path d="M8 3h16M8 29h16M10 3c0 8 12 18 12 26M22 3c0 8-12 18-12 26"/>' },
  drum: { n: 'Drumroll', m: 2, s: l => `Every ${l > 1 ? 'sixth' : 'tenth'} hit in a combo shakes the whole room.`, i: '<ellipse cx="16" cy="12" rx="11" ry="5"/><path d="M5 12v10c0 3 5 5 11 5s11-2 11-5V12M8 16l5 10M24 16l-5 10M4 3l8 7M28 3l-8 7"/>' },
  rain: { n: 'Button rain', m: 3, s: l => `Every ${[7, 4.5, 3][l - 1]} seconds a very big button falls on somebody. Never on you.`, i: '<circle cx="16" cy="21" r="8"/><path d="M14 19h.01M18 19h.01M14 23h.01M18 23h.01M8 3v7M16 3v7M24 3v7"/>' },
  small: { n: 'Hot wash', m: 1, s: () => 'Every bear shrinks. They hit softer, run faster and look adorable.', i: '<circle cx="16" cy="18" r="6"/><circle cx="12" cy="12" r="2"/><circle cx="20" cy="12" r="2"/><path d="m3 3 6 6M9 4v5H4M29 3l-6 6M23 4v5h5M3 29l5-5M29 29l-5-5"/>' },
  seats: { n: 'Cheap seats', m: 3, s: l => `Bears you comforted throw buttons at the others${['', ', and often', ' without a break'][l - 1]}.`, i: '<path d="M4 28v-9h24v9M4 23h24"/><circle cx="10" cy="13" r="4"/><circle cx="22" cy="13" r="4"/><path d="m16 8 2-5"/>', at: 1 }
};
/** They count in the Arena, and on a night watch. */
const off = G => G.story && !G.trial?.nw, lv = (G, k) => off(G) ? 0 : G.pk?.[k] | 0;
const W = (C, n, f) => { const o = C.prototype[n]; C.prototype[n] = function (...a) { return off(this.g) ? o.apply(this, a) : f.call(this, (...b) => o.apply(this, b), ...a); }; };
// ------------------------------------------------------------------ what they change on Bluebeary
W(Hero, 'strike', function (go, e, A) { const n = lv(this.g, 'glass'); return go(e, n ? { ...A, dmg: A.dmg * (1 + .5 * n), gd: A.gd * (1 + .25 * n) } : A); });
W(Hero, 'swing', function (go, r, ...a) { return go(r * (1 + .25 * lv(this.g, 'long') + .14 * lv(this.g, 'big')), ...a); });
W(Hero, 'touches', function (go, e) { const G = this.g; return go(e) || !!(lv(G, 'long') + lv(G, 'big')) && this.t > (this.atk?.on[0] || 0) + .03; });
W(Hero, 'settle', function (go, e) { go(e); const n = lv(this.g, 'mend'); if (n && !this.dead) { this.heal(14 * n); this.g.fx.heal(this.pos, 12); } });
W(Hero, 'gain', function (go, n) { const G = this.g, c = lv(G, 'crush'); go(n); if (c && n > 0) { const b = this.crush; this.crush = clamp(b + n * .44 * c, 0, 100); if (b < 100 && this.crush >= 100) G.audio.play('ready'); } });
W(Hero, 'move', function (go, x, z, ...a) { const G = this.g, k = (G.rushT > 0 ? 1.12 + .16 * lv(G, 'rush') : 1) * (1 - .06 * lv(G, 'big')), q = this.st === 'free' ? k : 1; go(x * q, z * q, ...a); });
W(Hero, 'update', function (go, dt) { const G = this.g; go(dt); if (G.rushT > 0 && this.st === 'attack') { this.t += dt * .12 * (1 + lv(G, 'rush')); this.anim.t += dt * .12 * (1 + lv(G, 'rush')); } });
W(Hero, 'attack', function (go, n, power = 0) {
  const G = this.g, y = lv(G, 'yarn'); if (y && !power && !(G.ynT > 0)) { const L = G.lockT && !G.lockT.dead ? G.lockT : this.target(8.5, this.want()), d = L ? dist(L.pos, this.pos) : 0; if (L && !L.boss && !L.ride && L.y < .3 && d > 3.3 && d < 8.5 && L.st !== 'drop') { G.ynT = y > 1 ? 3 : 6; this.sheath(false); this.yank_(L); return; } }
  const r = go(n, power), A = this.atk, w = lv(G, 'wave'), e = lv(G, 'echo'); if (!A.heavy && w && (this.nL_ = (this.nL_ | 0) + 1) % (5 - w) === 0) G.pkAfter(A.on[0] + .03, () => { if (!this.dead) G.slashWave(this, 16); });
  if (A.heavy && e) for (let i = 1; i <= e; i++) G.pkAfter(A.on[0] + .42 * i, () => G.echo(this, A, power)); return r;
});
W(Hero, 'hurt', function (go, d, from, o = {}) {
  const G = this.g, pf = this.perfect, st = this.st, r = go(d * (1 + .34 * lv(G, 'glass')) * (lv(G, 'small') ? .78 : 1), from, o), foe = o.foe; if (r === 'parry') {
    const b = lv(G, 'buttons'), q = lv(G, 'breath'); if (b) { const L = G.closest(this.pos, 9, 1 + b * 2, foe), n = 1 + b * 2; for (let i = 0; i < n; i++) G.toss(v1.copy(this.pos).lift(.6), L.length ? L[i % L.length] : foe, 20, (i - (n - 1) / 2) * .5); } if (q) { G.breathT = 1 + q; G.breathE = foe; G.fx.ring(this.pos, { r: 6, life: .9, c: [.6, 1, 2.2] }); }
  } else if (r === 'block' && lv(G, 'pin') && foe && !foe.dead) { const n = lv(G, 'pin'); G.fx.sparks(v1.copy(foe.pos).lift(.5), UP, 14, BLUE, 5); foe.hurt(9 + 11 * n, this, { kb: 3, gd: 18 + 14 * n, pierce: true }); } else if (r === 'dodge' && !pf && this.perfect && (st === 'step' || st === 'roll') && lv(G, 'zap')) G.pkAfter(.10, () => G.zap(this)); else if (r === 'hit' && !this.dead && lv(G, 'fluff')) G.puff(this); return r;
});
// ------------------------------------------------------------------ and on everybody else
{ const up = Dyed.prototype.update; Dyed.prototype.update = function (dt) { const G = this.g; if (!off(G)) { if (G.breathT > 0 && this !== G.breathE && !this.dead && !G.sf) dt *= this.boss ? .55 : .28; if (this.wash && !this.dead) dt *= 1.08; } up.call(this, dt); }; }
/** Mixed into the game. */
export const Perks = {
  pk: {},
  has2(k) { return lv(this, k); },
  /** A new run: nothing stitched in yet. */
  newRun(o) { this.pk = {}; for (const k in o?.perks || {}) if (PERKS[k]) this.pk[k] = Math.min(PERKS[k].m, o.perks[k] | 0); this.loop = o?.loop | 0; this.due = !!o?.due; this.pkFit(true); },
  run() { return { perks: this.pk, loop: this.loop, due: !!this.due }; },
  pkFit(full) { const P = this.player, b = lv(this, 'big'); if (this.story) { const m = P.max; this.fit(); P.max0 = P.max; P.max = m; } const h = (this.story ? P.max0 : 100) + 35 * b, more = h - P.max; P.max = h; if (full) P.hp = h; else if (more > 0) P.hp += more; P.bear.scale = 1 + .16 * b; P.bear.group.scale.setScalar(P.bear.scale); },
  make(t, p) { const e = new Dyed(this, t, p); e.y = 0; if (lv(this, 'small') && !e.boss) { e.wash = true; e.bear.scale *= .74; e.bear.group.scale.setScalar(e.bear.scale); } return e; },
  closest(p, r, n = 1, not) { return this.foes.filter(e => !e.dead && e !== not && e.y < 2 && e.st !== 'drop' && dist(e.pos, p) < r).sort((a, b) => dist(a.pos, p) - dist(b.pos, p)).slice(0, n); },
  pkAfter(t, f) { (this.pkQ ??= []).push({ t, f }); },
  /** Throws a button that finds its own way. */
  toss(from, e, dmg = 18, off = 0) {
    if (!e) return; const o = pellet(); o.scale.setScalar(3.2); o.position.copy(from); const y = yawTo(from, e.pos) + off, d = Math.max(1, dist(from, e.pos)); this.fling(o, null, V(Math.sin(y) * 9, clamp(1.6 + d * .25, 1, 4), Math.cos(y) * 9), { fly: (b, dt) => { if (!e.dead) { v2.copy(e.pos).lift(.55 * e.bear.scale).sub(b.o.position).normalize().multiplyScalar(13); b.v.lerp(v2, 1 - Math.exp(-7 * dt)); } else if (b.t > .8) b.t = 9; b.o.rotation.x += dt * 14; if (Math.random() < dt * 40) this.fx.add.emit(b.o.position, V(), { life: .22, s0: .045, c: GOLD }); }, hitFn: (q, p) => { this.fx.star(p, .7, GOLD, .13); this.fx.sparks(p, null, 8, GOLD, 4); this.audio.play('hit', .5); q.hurt(dmg, { pos: v3.copy(p).addScaledVector(fwd(y, v2), -1).clone() }, { kb: 2.4, gd: 16, pierce: true }); }, land: p => this.fx.sparks(p, UP, 4, GOLD, 2) });
  },
  /** Everyone round a point, flat on their backs. */
  blast(p, r, dmg, kb, x = {}) { for (const e of [...this.foes]) if (!e.dead && e.y < 1.5 && e.st !== 'drop' && !(this.sf && this.sf.e === e) && dist(e.pos, p) < r + e.r) e.hurt(dmg, { pos: p.clone() }, { kb, launch: !e.boss, heavy: true, full: true, pierce: true, gd: 30, ...x }); },
  echo(P, A, power) { if (P.dead || this.state !== 'play') return; const f = fwd(P.yaw, v1), c = v2.copy(P.pos).addScaledVector(f, A.reach * .75); this.fx.cut(c, P.yaw + 1.3, .9); this.fx.star(v3.copy(c).lift(.55), 1.1, BLUE, .18); this.fx.ring(c, { r: 1.5, life: .4, c: BLUE }); this.audio.play('swing', .8); for (const e of this.foes) if (!e.dead && dist(e.pos, c) < 1.15 + e.r) { const r = e.hurt(A.dmg * .7 * (1 + power * .6), P, { kb: 2.5, gd: A.gd * .6, heavy: true, stance: P.stance }); if (r === 'block') this.clank(e, true); else if (r) this.landed(e, .8); } },
  zap(P) { const n = lv(this, 'zap'), L = this.closest(P.pos, n > 1 ? 6 : 5, n > 1 ? 9 : 3); if (!L.length) return; this.audio.play('blue'); this.audio.play('break', .5); v1.copy(P.pos).lift(.6); this.fx.star(v1, 1.4, BLUE, .2); for (const e of L) { v2.copy(e.pos).lift(.6 * e.bear.scale); let a = v1.clone(); for (let i = 1; i <= 5; i++) { const b = v1.clone().lerp(v2, i / 5); if (i < 5) b.add(v3.set(rand(-.3, .3), rand(-.25, .25), rand(-.3, .3))); this.fx.stitch(a, b, 5); a = b; } this.fx.sparks(v2, UP, 16, BLUE, 5); e.hurt(16 + 8 * n, P, { kb: 1.5, gd: 45, heavy: false, pierce: true, full: true }); } },
  puff(P) { const n = lv(this, 'fluff'); v1.copy(P.pos).lift(.5); this.fx.fluff(v1, null, 40, FLUFF, .10); this.fx.ring(P.pos, { r: 2.4 + n * .6, life: .5, c: [2, 1.8, 1.4] }); this.fx.gust(P.pos, null, 2.4, 4); this.audio.play('flump'); this.blast(P.pos, 1.7 + n * .6, 6 * n, 7); },
  // ---------------------------------------------------------------- run by the fight
  freed(e) {
    const b = lv(this, 'burst'); if (lv(this, 'rush')) this.rushT = 5; if (b && !e.boss) { const p = e.pos.clone(), r = 1.6 + b * .7; this.pkAfter(.14, () => { v1.copy(p).lift(.5); this.fx.fluff(v1, null, 34, FLUFF, .11); this.fx.star(v1, 1.6, [3, 1.8, 1], .2); this.fx.ring(p, { r, life: .45, c: [2.6, 1.4, .8] }); this.audio.play('boom', .6); this.audio.play('flump'); this.shake(.3); this.blast(p, r, 10 + 14 * b, 6); }); }
  },
  arenaTick(dt) {
    const P = this.player, n = lv(this, 'rain'), s = lv(this, 'seats'); this.rushT = Math.max(0, (this.rushT || 0) - dt); this.ynT = (this.ynT || 0) - dt; if (this.sf) { dt = 0; } this.breathT = Math.max(0, (this.breathT || 0) - dt);
    for (const q of [...this.pkQ || []]) if ((q.t -= dt) <= 0) { this.pkQ.splice(this.pkQ.indexOf(q), 1); if (this.state === 'play') q.f(); }
    if (this.rushT > 0 && Math.hypot(P.vel.x, P.vel.z) > 2 && Math.random() < dt * 30) this.fx.add.emit(v1.copy(P.pos).lift(rand(.1, .8)), v2.set(-P.vel.x * .2, .3, -P.vel.z * .2), { life: .35, s0: .05, c: [2.6, .9, 1.8] });
    if (this.breathT > 0) for (const e of this.foes) if (!e.dead && e !== this.breathE && Math.random() < dt * 8) this.fx.add.emit(v1.copy(e.pos).add(v2.set(rand(-.3, .3), rand(.2, 1), rand(-.3, .3))), v3.set(0, .15, 0), { life: .7, s0: .035, c: [.6, .9, 2] });
    if ((this.live || (this.trial?.nw && !this.trial.gap)) && !this.sf && this.state === 'play') {
      if (n && (this.rnT = (this.rnT ?? 3) - dt) < 0) { this.rnT = [7, 4.5, 3][n - 1]; const e = pick(this.foes.filter(e => !e.dead && e.st !== 'drop' && e.y < .5 && dist(e.pos, P.pos) > .4)); if (e) this.bigButton(e); }
      if (s && (this.seT = (this.seT ?? 2) - dt) < 0) { this.seT = [4, 2.2, 1.1][s - 1] * rand(.8, 1.2); const a = pick(this.pals.filter(e => e.st === 'sit')); if (a) { const e = this.closest(a.pos, 14, 3); if (e.length) { a.clapT = .5; a.bear.kick?.(1); this.audio.play('throw', .5); this.toss(v1.copy(a.pos).lift(.8), pick(e), 12, rand(-.3, .3)); } } }
    }
    if (!this.story) { this.yarnTick(dt); this.yt = null; }
  },
  bigButton(e) { const o = pellet(); o.scale.setScalar(17); o.rotation.x = Math.PI / 2; const y0 = this.story ? e.gy : 0; o.position.copy(e.pos).lift(7); this.audio.play('call', .6); this.scene.add(o); const p = o.position, st = { v: 0, t: 0 }; const f = dt => { st.t += dt; if (st.on) { st.b -= 16 * dt; p.y += st.b * dt; o.rotation.x += dt * 5; if (p.y < y0 + .1 || st.t > 3) { o.removeFromParent(); return true; } return false; } st.v += 22 * dt; p.y -= st.v * dt; if (!e.dead) { p.x = damp(p.x, e.pos.x, 5, dt); p.z = damp(p.z, e.pos.z, 5, dt); } this.world.blob(p.x, p.z, .5, .55, y0); if (p.y < y0 + .9) { st.on = true; st.b = 3.2; v1.copy(p).setY(y0); this.audio.play('thud', 1.4); this.audio.play('clank', .8); this.shake(.3); this.fx.ring(v1, { r: 1.7, life: .4, c: GOLD }); this.fx.dust(v1, 14, 1); this.blast(v1.clone(), .75, 34, 4, { gd: 60 }); } return false; }; f.o = o; (this.bigs ??= []).push(f); },
  // ---------------------------------------------------------------- choosing
  /** Three to choose from: nothing already full, and leaning towards things not seen yet. */
  deal(skip) { const L = Object.keys(PERKS).filter(k => !skip?.includes(k) && (this.pk[k] | 0) < PERKS[k].m && this.wave >= (PERKS[k].at || 0) && !(this.last3?.includes(k) && Math.random() < .7)), out = []; while (out.length < 3 && L.length) { const k = L.splice(Math.random() * L.length | 0, 1)[0]; if (this.pk[k] && Math.random() < .35 && L.length > 3) continue; out.push(k); } this.last3 = out; return out; },
  choose(k) { this.pk[k] = (this.pk[k] | 0) + 1; this.due = false; this.pkFit(); if (!this.story) { this.saveA?.(); this.between = 2.4; this.teachNext(); } this.audio.play('ready'); const P = this.player; v1.copy(P.pos).lift(.6); this.fx.star(v1, 1.5, GOLD, .3); this.fx.ring(P.pos, { r: 1.8, life: .6, c: GOLD }); P.bear.kick(1.4); this.hud.tip(`<b>${PERKS[k].n}</b> stitched in`, 2.6); },
  pkList() { return Object.keys(this.pk).filter(k => this.pk[k]).map(k => PERKS[k].n + (this.pk[k] > 1 ? ' ×' + this.pk[k] : '')).join(', '); }
};
