// Bosses who think in sentences instead of words: one blow leads into the next, and somebody who has said all that needs a moment to breathe.
// Also what happens when two heavy blows meet, and how you can tell that a fight has turned.
import { Game, Foe, MOVES, DIFF, dist, yawTo, fwd } from './game.js';
import { FOE, HERO, clip } from './anim.js';
import { Hero } from './hero.js';
import { Quest } from './quest.js';
import { angDiff, rand } from './util.js';
import * as THREE from 'three';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V();
/** What each of them likes to do next. */
export const NEXT = {
  boss: { slam: ['sweep', 'poke'], sweep: ['poke', 'slam'], poke: ['slam', 'sweep'], leap: ['sweep'], throw: ['leap'] },
  wringer: { poke: ['sweep', 'slam'], sweep: ['slam'], slam: ['poke', 'sweep'], blow: ['sweep', 'poke'], leap: ['sweep'] },
  snow: { cutA: ['dash'], cutB: ['flurry', 'dash'], dash: ['flurry', 'cutA'], flurry: ['dive', 'dash'], dive: ['cutA'] },
  lamp: { poke: ['sweep', 'slam'], sweep: ['poke'], embers: ['poke', 'sweep'], slam: ['sweep'] },
  nut: { chomp: ['cutA'], cutA: ['chomp'], cutB: ['drill', 'chomp'], march: ['chomp', 'cutA'], drill: ['chomp'] },
  way: { cutB: ['dash', 'flurry'], iai: ['cutA', 'flurry'], flurry: ['dash'], dash: ['cutA'], dive: ['cutA'] },
  hunt: { cutB: ['flurry', 'dash'], dash: ['cutA', 'flurry'], pins: ['dash'], flurry: ['dash'], mist: ['cutA'], dive: ['cutA'] },
  straw: { poke: ['slam', 'thresh'], slam: ['thresh', 'poke'], thresh: ['poke'], toss: ['leap', 'poke'], leap: ['thresh'] },
  cap: { cutB: ['flurry', 'dash'], dash: ['cutA'], bombs: ['dash'], flurry: ['dash'], dive: ['cutA'] }
};
const MORE = [1, 2, 3], ODDS = { normal: [.40, .62, .80], lethal: [.55, .75, .90] };
/** The blow is over. Is there another right behind it? */
Foe.prototype.onward = function (d) {
  const G = this.g, P = G.player, ph = Math.min(2, this.phase | 0), n = this.chn | 0, L = NEXT[this.type]?.[this.mvN]; this.onk = this.t; if (!L || n >= MORE[ph] || this.res === 'parry' || P.dead || P.st === 'pair' || G.state !== 'play' || Math.random() > (ODDS[G.diff] || ODDS.normal)[ph]) return false;
  const S = this.bear.scale, C = L.filter(k => MOVES[k] && FOE[k] && !(MOVES[k].cls === 'red' && G.charging()) && d >= (MOVES[k].min || 0) * .9 && d <= MOVES[k].rng * S * (MOVES[k].leap ? 1.3 : 1) + .4); if (!C.length || Math.abs(P.gy - this.gy) > .95) return false;
  this.y = 0; this.air = false; this.begin(C[Math.random() * C.length | 0]); this.chn = n + 1; this.onk = 0; return true;
};
/** After a long string there is nothing left for a moment: shoulders down, guard down. This is what was worth waiting for. */
Foe.prototype.puffed = function () { const n = this.chn | 0; this.chn = 0; if (n < 2 || this.res === 'hit') return false; const G = this.g; this.y = 0; this.air = false; this.token = false; this.set('spent', 'spent', { fade: .14, speed: 1.1 }); this.cool = .8; G.rest(.4); G.hud.teach('spent'); return true; };
{ const s = Foe.prototype.set; Foe.prototype.set = function (st, ...r) { if (this.boss && st !== 'attack' && st !== 'spent') this.chn = 0; return s.call(this, st, ...r); }; }
// ------------------------------------------------------------------ two heavy blows, one place
Object.assign(FOE, {
  crosH: clip(.95, [{ t: 0, rh: [-.10, .50, .34], sd: [.45, .72, .52], se: [0, 0, 1], hr: [.14, .16, 0], ch: [.10, .14, 0], hd: [-.12, -.2, 0], hp: [0, -.08, .05], sq: [-.08], fl: [.05, 0, .14, 0, .2], fr: [-.05, 0, -.14, .2, -.3] }, { t: .20, hp: [.015, -.09, .06], hr: [.18, .10, .03], sq: [-.11] }, { t: .34, hp: [-.01, -.08, .05], sq: [-.07] }, { t: .44, e: 'exp', rh: [-.30, .74, .08], sd: [-.30, .88, -.36], hr: [-.12, .10, 0], ch: [-.22, 0, 0], hd: [.02, 0, 0], hp: [0, -.01, -.10], sq: [.09], fl: [.05, .05, .14, -.4, .2] }, { t: .60, hp: [0, -.10, -.10], sq: [-.10], fl: [.04, 0, .05, 0, .2], fr: [-.05, 0, -.18, .2, -.3] }, { t: .95, rh: [-.20, .44, .24], sd: [.10, .90, .30], hr: [.05, 0, 0], ch: [.05, 0, 0], hd: [0, 0, 0], hp: [0, -.02, 0], sq: [0], fr: [-.03, 0, -.06, 0, -.3] }]),
  // the turn of a fight: a hammer bear knocks the floor, a blade bear salutes with the point down and means it
  roarH: clip(1.9, [{ t: 0, rh: [-.25, .38, .22], sd: [-.50, .85, .16], se: [0, 0, 1], lg: [1] }, { t: .30, e: 'out', rh: [-.10, .84, .16], sd: [-.05, .80, -.60], hp: [0, .02, -.05], ch: [-.26, 0, 0], hd: [.05, 0, 0], sq: [.10], fr: [-.05, .12, .06, -.2, -.2] }, { t: .46, e: 'in', rh: [0, .36, .40], sd: [0, -.30, .95], se: [0, -.95, -.30], hp: [0, -.13, .08], hr: [.30, 0, 0], ch: [.22, 0, 0], hd: [-.40, 0, 0], sq: [-.18], fr: [-.06, 0, .04, 0, -.3] }, { t: .74, lg: [1], sq: [.02] }, { t: .92, e: 'exp', lg: [0], rh: [-.42, .60, .10], sd: [-.70, .60, .30], lh: [.46, .74, .06], hr: [0, 0, 0], ch: [-.32, 0, 0], hd: [-.40, 0, 0], hp: [0, .04, 0], sq: [.14] }, { t: 1.40, hd: [-.42, 0, .08], sq: [.09], hp: [0, .02, 0] }, { t: 1.9, rh: [-.25, .38, .22], lg: [1], sd: [-.50, .85, .16], se: [0, 0, 1], ch: [.05, 0, 0], hd: [0, 0, 0], hp: [0, 0, 0], sq: [0] }]),
  roarB: clip(1.9, [{ t: 0, rh: [-.28, .36, .10], sd: [-.34, -.22, -.90], se: [0, -.95, .25], lh: [.13, .40, .27], ch: [.03, -.18, 0], hd: [0, .2, 0] }, { t: .34, e: 'out', rh: [-.08, .62, .30], sd: [.02, .99, .08], se: [0, -.1, 1], lh: [.26, .34, .14], ch: [-.06, 0, 0], hd: [.14, 0, 0], hp: [0, .01, 0], sq: [.03] }, { t: .70, rh: [-.08, .64, .28], hd: [.22, 0, 0] }, { t: .86, e: 'exp', rh: [-.46, .46, .20], sd: [-.80, -.42, .42], se: [-.4, -.8, -.4], lh: [.46, .52, .10], ch: [-.18, .14, 0], hd: [-.30, -.05, 0], hp: [0, -.07, .04], hr: [.06, .20, 0], sq: [-.05], fl: [.06, 0, .16, 0, .2], fr: [-.06, 0, -.14, 0, -.4] }, { t: 1.36, hd: [-.32, -.05, .06], sq: [.02] }, { t: 1.9, rh: [-.28, .36, .10], sd: [-.34, -.22, -.90], se: [0, -.95, .25], lh: [.13, .40, .27], ch: [.03, -.18, 0], hd: [0, .2, 0], hr: [0, 0, 0], hp: [0, 0, 0], sq: [0] }])
});
HERO.cros = clip(.80, [{ t: 0, lg: [1], rh: [-.06, .54, .36], sd: [.40, .72, .56], se: [.5, -.5, .4], hp: [0, -.11, .05], hr: [.20, .12, 0], ch: [.10, .12, 0], hd: [-.12, -.2, 0], sq: [-.09], fl: [.04, 0, .15, 0, .1], fr: [-.04, 0, -.16, .2, -.4], rt: [0, 0, 0] }, { t: .20, hp: [-.015, -.12, .06], hr: [.24, .08, -.03], sq: [-.12] }, { t: .34, hp: [.01, -.11, .05], sq: [-.08] }, { t: .44, e: 'exp', lg: [0], rh: [-.36, .66, .02], sd: [-.50, .80, -.30], lh: [.36, .52, .14], hr: [-.10, 0, 0], ch: [-.14, 0, 0], hd: [.02, 0, 0], hp: [0, -.02, -.10], sq: [.08], fl: [.04, .06, .12, -.4, .1] }, { t: .56, hp: [0, -.13, -.08], sq: [-.12], fl: [.04, 0, .06, 0, .2], fr: [-.05, 0, -.18, .3, -.4] }, { t: .80, lg: [1], rh: [-.12, .50, .27], lh: [0, .5, .2], sd: [.08, .80, .58], hp: [0, -.03, 0], ch: [0, 0, 0], hr: [0, 0, 0], sq: [0], fr: [-.03, 0, -.06, 0, -.3] }]);
/** Your heavy and a boss's blow, arriving together: neither gives. Both lean, both are thrown back, and the boss's guard has paid for it. */
Hero.prototype.crossed = function (e, A) {
  const G = this.g, m = e.mv; if (!A.heavy || !e.boss || e.st !== 'attack' || !m || m.shoot || m.leap || m.slam || m.arc > 2 || e.hitP || e.pr || (this.hvN | 0) > 4 || G.time - (this.crT ?? -9) < 3 || Math.abs(angDiff(e.yaw, yawTo(e.pos, this.pos))) > .9) return false;
  const t = e.t * e.S, W = (m.hits || [m.on]).find(w => t > w[0] - .17 && t < w[1] + .02); if (!W) return false; this.crT = G.time; const dir = yawTo(this.pos, e.pos), S = e.bear.scale;
  this.set('bounce', 'cros', { fade: .03 }); this.inv = Math.max(this.inv, .62); this.comboT = 0; this.ci = 0; this.gain(10); e.hitP = true; e.y = 0; e.air = false; e.token = false; e.gd -= 34 + 40 * (this.power || 0); e.gdT = 3; e.barT = 4; e.set('crossed', 'crosH', { fade: .04 }); e.effort = 1;
  this.bear.tip(a, .55); a.lerp(c.copy(e.pos).lift(.62 * S), .35); G.fx.star(a, 1.3, [3.0, 2.4, 1.5], .20); G.fx.sparks(a, null, 34, [3.4, 2.4, 1.1], 7); G.fx.ring(b.copy(a), { r: 1.5, life: .35, c: [2.6, 2.0, 1.1] }); G.audio.play('repel', 1.1, a); G.audio.play('parry', .8); G.stop(.12); G.slow(.35, .30); G.shake(.42); G.cam.punch(-6); G.input.rumble(.9, 200, 1); G.rest(.6); G.stats.crossed = (G.stats.crossed || 0) + 1;
  G.after_(.44, () => { if (this.anim.name === 'cros' && this.st === 'bounce') { this.kb.copy(fwd(dir, b)).multiplyScalar(-4.6); G.fx.dust(this.pos, 7, .8); } if (e.st === 'crossed') { e.kb.copy(fwd(dir, b)).multiplyScalar(2.2); G.fx.dust(e.pos, 9, S); if (e.gd <= 0) e.shatter(dir); } G.audio.play('clank', 1.3, e.pos); G.fx.sparks(a, null, 16, [3.2, 2.2, 1.0], 6); G.shake(.3); });
  G.hud.teach('cross'); return true;
};
{ const s = Hero.prototype.strike; Hero.prototype.strike = function (e, A) { if (this.crossed(e, A)) return; return s.call(this, e, A); }; }
// ------------------------------------------------------------------ the fight has turned
const HUE = { boss: [.75, .16, .10], wringer: [.30, .62, .80], snow: [.60, .74, .95], lamp: [.95, .60, .20], nut: [.90, .68, .22], way: [.72, .36, .18], hunt: [.40, .72, .46], straw: [.92, .74, .30], cap: [.30, .56, .82] };
const SAY = ['', 'Second wind', 'Last stand'], VOW = {
  boss: ['He swings again before the first swing is over', 'Nothing held back now'], wringer: ['He starts to wring', 'Round and round, and never still'], snow: ['Three cuts where there was one', 'The cold comes with her'], lamp: ['Every wick is lit', 'He would burn the roof down first'], nut: ['The key turns twice as fast', 'He has forgotten how to stop'],
  way: ['He waits for the wind to drop', 'He has stopped waiting'], hunt: ['She steps into the mist', 'Never where she was'], straw: ['Which of them is he?', 'All of the hay at once'], cap: ['Hit a walnut and it goes back to him', 'The tide is in']
};
const turned = function (B) {
  const G = this, k = Math.min(2, B.phase | 0); G.hud.say(SAY[k], B.T.name || 'Big Red', VOW[B.type]?.[k - 1] || '', 2.6); G.slow(.30, .55); G.rest(1.2); B.chn = 0; const C = HUE[B.type] || HUE.boss, n = B.T.style === 'hammer' ? 'roarH' : 'roarB'; if (B.anim.name === 'roar') B.anim.play(n, { fade: .08, speed: B.anim.speed });
  if (n === 'roarH') G.after_(.36, () => { if (B.dead || B.st !== 'roar') return; const p = b.copy(B.pos).addScaledVector(fwd(B.yaw, c), .5 * B.bear.scale); G.audio.play('boom', .8); G.shake(.5); G.fx.dust(p, 22, B.bear.scale); G.fx.ring(p, { r: 2.4 * B.bear.scale, life: .5, c: C.map(x => x * 2.6) }); });
  G.after_(.66, () => { if (B.dead) return; G.audio.play('roar', .8); for (let i = 0; i < 22; i++) steam(G, B, C, 2.4); });
};
const steam = (G, B, C, k = 1) => { const S = B.bear.scale, q = rand(6.28); a.copy(B.pos); a.x += Math.sin(q) * .24 * S; a.z += Math.cos(q) * .24 * S; a.y += rand(.45, .95) * S; b.set(Math.sin(q) * .4 * k, rand(.5, 1.1), Math.cos(q) * .4 * k); G.fx.fl.emit(a, b, { life: rand(.5, 1.0), s0: .07 * S, s1: rand(.22, .40) * S, c: C, a: .26, drag: 1.4, kind: 2 }); };
for (const [K, n] of [[Game, 'bossPhase'], [Quest, 'miniPhase']]) { const o = K.prototype[n]; K.prototype[n] = function (B) { const r = o.call(this, B); turned.call(this, B); return r; }; }
{ const m = Game.prototype.step; Game.prototype.step = function (dt) {
  const r = m.call(this, dt); if (this.state === 'play' && dt > 0) for (const B of this.foes) if (B.boss && B.phase > 0 && !B.dead && !B.calm && !B.pr && B.bear.group.visible && Math.random() < dt * (B.phase > 1 ? 15 : 6)) steam(this, B, HUE[B.type] || HUE.boss); return r; }; }
