// Night watch: a camp that has been taken back, held until morning. Bears keep turning up, the camp's own tricks are laid out again,
// and between waves something odd gets stitched in, as in the Arena.
import * as THREE from 'three';
import { clamp, rand, pick } from './util.js';
import { CAMPS, BOSSES } from './camps.js';
import { dist } from './game.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), q1 = V(), UP = V(0, 1, 0), tint = new THREE.Color();
export const WAVES = 7;
/** Places with room for it. The train will not stand still, and the shelf is all edge. */
export const POSTS = Object.keys(CAMPS).filter(k => k !== 'express' && k !== 'loft');
/** What a bear counts for, and the first wave it can turn up in. */
const COST = { cub: [1, 1], brawler: [2, 1], thrower: [2, 2], shield: [3, 3], blade: [3, 3], jest: [3, 3], gun: [3, 4], hammer: [4, 4], carol: [3, 3], sledger: [3, 3] };
const ROOM = [6, 11, 15, 19, 24, 30, 10], LINE = ['Somebody is at the door.', 'More footsteps.', 'They have brought friends.', 'Halfway through the night.', 'The small hours.', 'Nearly light.', 'One last visitor.'];
/** Where to stand, when the middle of the camp is no place for it. */
const HOLD = { tree: [17.5, 0, 80.5] };
/** Not every upgrade makes sense away from the ring. */
export const SKIP = ['seats', 'yarn'];
/** Mixed into the story game. */
export const Watch = {
  watch(id) {
    const c = CAMPS[id], at = V(...(HOLD[id] || c.at)), P = this.player; this.wake(); this.squads.push(this.nwS = { id, c: { ...c, next: undefined, help: undefined, squad: [] }, camp: true, trial: true, at, foes: [], left: new Set(['w']), up: true, alert: true, wave: 0 }); this.gadReset(id);
    let q = null; for (let i = 0; i < 40 && !(q && this.nwOpen(q)); i++) q = this.nwSpot(at, 0, 2 + i * .12) || q; q ||= at; P.pos.copy(q); P.gy = this.field.ground(q.x, q.z, q.y + .7); if (P.gy === -Infinity) P.gy = q.y; P.pos.y = P.gy; P.safe.copy(P.pos); P.yaw = this.cam.yaw = Math.atan2(c.rest[0] - q.x, c.rest[2] - q.z) + Math.PI; this.cam.snap();
    this.pk = {}; this.loop = 0; this.due = false; this.pkFit(true); this.saves = 0; this.wave = 0; this.trial = { id, t: 0, nw: true, camp: true, seen: true, hurt: false, go: true, n: 0, q: [], gap: 4.2, old: this.sv.nw[id] | 0 }; this.cwT = 0; this.obT = 0;
    this.hud.say('Night watch', c.name, `Keep it until morning. ${WAVES} waves, and the last one is somebody you know.`, 3.6); this.audio.play('bell');
  },
  /** Somewhere to stand between r0 and r1 from a point, with a way there on foot. */
  nwSpot(at, r0, r1, far) {
    const F = this.field, P = this.player.pos; for (let i = 0; i < 40; i++) { const a = rand(6.283), r = rand(r0, r1), q = q1.set(at.x + Math.sin(a) * r, at.y, at.z + Math.cos(a) * r), g = F.ground(q.x, q.z, at.y + 1.2); if (g === -Infinity || Math.abs(g - at.y) > .75 || F.solid(q.x, q.z, .45, g + .3, g + 1.1)) continue; if (F.ground(q.x + .5, q.z, g + .4) < g - .5 || F.ground(q.x - .5, q.z, g + .4) < g - .5 || F.ground(q.x, q.z + .5, g + .4) < g - .5 || F.ground(q.x, q.z - .5, g + .4) < g - .5) continue; q.y = g; if (far && dist(q, P) < far) continue; if (this.nav && r > 1) { const L = this.nav.way(at, q); if (!L) continue; let s = 0; for (let k = 1; k < L.length; k++) s += Math.hypot(L[k][0] - L[k - 1][0], L[k][2] - L[k - 1][2]); if (s > r1 * 2.2) continue; } return q.clone(); }
    return null;
  },
  /** Who comes in wave n (from 0). The camp's own kind come first and most often. */
  nwList(id, n) {
    const own = new Set(CAMPS[id].squad.map(s => s.t).filter(t => COST[t])), L = [], lethal = this.diff === 'lethal', all = Object.keys(COST).filter(t => (n + 1 >= COST[t][1] - (own.has(t) ? 1 : 0)) && (own.has(t) || (t !== 'carol' && t !== 'sledger'))), W = all.flatMap(t => own.has(t) ? [t, t, t] : [t]); let b = Math.round(ROOM[n] * (lethal ? 1 : .85));
    if (n === WAVES - 1) { const B = Object.keys(BOSSES).filter(k => k !== 'red' && this.sv.done[k]); if (B.length) L.push(BOSSES[pick(B)].t); else b = 26; }
    let big = 0; for (let i = 0; b > 0 && i < 60; i++) { const t = pick(W), k = COST[t][0]; if (k > b || (k > 3 && big >= 1 + (n > 3)) || (L.filter(x => x === t).length >= (t === 'brawler' || t === 'cub' ? 4 : 2))) continue; if (k > 3) big++; L.push(t); b -= k; }
    return L;
  },
  nwTick(dt) {
    const T = this.trial, S = this.nwS, P = this.player, c = CAMPS[T.id]; if (T.done || P.dead || this.sf) return; T.t += dt; const d = dist(P.pos, S.at); if (d > c.r + 7 && !T.off) { T.off = true; this.hud.tip('Any further and you leave your post', 2.6); } else if (d < c.r + 4) T.off = false; if (d > c.r + 16) { this.hud.say('', 'Off your post', `${T.n} of ${WAVES} waves.`, 2.4); this.quitTry(); return; }
    if (T.gap > 0) { if (T.pick && (T.pick -= dt) <= 0) { T.pick = 0; T.gap = 2.6; const L = this.deal(SKIP); if (L.length && this.onPick) this.onPick(L); return; } if (T.pick || (T.gap -= dt) > 0) return; T.gap = 0; T.q = this.nwList(T.id, T.n); T.all = T.q.length; T.sp = 0; T.first = true; this.saves = 0; this.hud.say(`Wave ${T.n + 1} of ${WAVES}`, c.name, LINE[T.n], 2.4); this.audio.play('wave'); S.alert = true; }
    if (this.bossE?.nw && this.bossE.dead) for (const f of this.nwLive()) f.free(rand(6)); const live = this.nwLive().length, cap = T.n < 2 ? 3 : T.n > 3 && T.n < WAVES - 1 && this.diff === 'lethal' ? 5 : T.n === WAVES - 1 && this.bossE && !this.bossE.dead ? 2 : 4; if ((T.sp -= dt) < 0 && T.q.length && live < cap) { T.sp = T.first && live < cap - 1 ? .35 : 1.5; if (live === cap - 1) T.first = false; this.nwDrop(T.q.shift()); }
    else if (!T.q.length && !live) this.nwClear();
  },
  /** Nothing overhead to land on by mistake. */
  nwOpen(q) { const F = this.field, g = q.y; return !(F.solid(q.x, q.z, .7, g + .5, g + 8) || F.ground(q.x, q.z, g + 9) > g + .8 || [0, 1, 2, 3, 4, 5, 6, 7].some(k => [.45, .95].some(r => F.ground(q.x + Math.sin(k * .785) * r, q.z + Math.cos(k * .785) * r, g + 9) > g + 1.2))); },
  /** Everybody still up, including whoever the last visitor called in. */
  nwLive() { return this.foes.filter(e => !e.dead && (e.nw || e.minion)); },
  nwDrop(t) {
    const S = this.nwS, c = CAMPS[S.id], B = Object.values(BOSSES).some(b => b.t === t); let q = null; for (let i = 0; i < (B ? 24 : 1) && !(q && this.nwOpen(q)); i++) q = this.nwSpot(S.at, B ? 0 : 2, c.r - 1.5, 3) || q; q ||= this.nwSpot(S.at, 0, c.r - 1) || S.at.clone(); const e = this.drop(t, q, S); e.minion = true; e.nw = true; if (!this.nwOpen(q)) { e.y = .9; e.vy = 2.5; this.fx.dust(e.pos, 10, 1); } if (this.has2('small') && !e.boss) { e.wash = true; e.bear.scale *= .74; e.bear.group.scale.setScalar(e.bear.scale); }
    if (e.boss) { const k = Object.keys(BOSSES).find(k => BOSSES[k].t === t); this.bossE = e; e.hp = e.max = Math.round(e.max * .7); this.hud.bossName?.(BOSSES[k].name); this.hud.say('One last visitor', BOSSES[k].name, 'Back for old times’ sake.', 2.8); } return e;
  },
  nwClear() {
    const T = this.trial, v = this.sv, P = this.player; T.n++; this.wave = T.n; this.shocks = []; if (T.n > (v.nw[T.id] | 0)) { v.nw[T.id] = T.n; this.earn(3); } this.save();
    if (T.n >= WAVES) return this.nwDone(); P.heal(this.diff === 'lethal' ? 25 : 45); this.fx.heal(P.pos, 14); this.gadReset(T.id); T.gap = 9; T.pick = 2.2; this.sheathe = true; this.audio.play('bell', .7); this.hud.say('', T.n === WAVES - 1 ? 'One more' : `${WAVES - T.n} to go`, 'The camp has been set up again.', 1.9);
  },
  nwDone() {
    const T = this.trial, v = this.sv, id = T.id, n = Object.keys(v.nw).filter(k => v.nw[k] >= WAVES).length, fresh = T.old < WAVES; T.done = true; if (fresh) this.earn(10); this.save(); this.after_(1.8, () => { this.quitTry(); this.audio.play('win'); this.player.heal(100); this.sheathe = true; this.hud.gift('Morning', spotName(id), fresh ? `Everyone is still here. 10 buttons${n === 3 ? ', and the dawn sash' : n < 3 ? `. ${n} of 3 nights for the dawn sash` : ''}.` : 'Everyone is still here.'); q1.copy(this.player.pos).lift(1); this.fx.fluff(q1, UP, 26); this.fx.ring(this.player.pos, { r: 5, life: 1.2, c: [2.8, 1.8, .7] }); });
  },
  /** The light over a watch: blue by the middle of the night, and warm once it is seen through. */
  nwLight(dt) {
    this.skyLight(); const T = this.trial?.nw ? this.trial : null, W = this.world; const B = this.baseLight(), ng = B[0] !== 1; if (!T && !W.hour && !ng) return; const h = W.hour ??= { c: new THREE.Color(1, 1, 1), k: 1, d: 0 }, n = T ? Math.sin(Math.PI * Math.min(1, .16 + T.n / WAVES * .72)) : 0; if (T?.done) h.d = 9; h.d = Math.max(0, h.d - dt);
    const a = 1 - Math.exp(-(h.d ? 1.1 : .5) * dt); tint.setRGB((1 - .24 * n) * (T ? 1 : B[0]), (1 - .09 * n) * (T ? 1 : B[1]), (1 + .20 * n) * (T ? 1 : B[2])); let k = (1 - .09 * n) * (ng && !T ? 1.05 : 1); if (h.d) { tint.setRGB(1.18, 1.01, .80); k = 1.12; } h.c.lerp(tint, a); h.k += (k - h.k) * a; if (!T && !h.d && !ng && Math.abs(h.k - 1) + Math.abs(h.c.r - 1) < .004) W.hour = null;
  },
  /** Whatever was stitched in comes out again. */
  nwOff() { this.nwS = null; this.pk = {}; this.due = false; this.wave = 0; this.breathT = this.rushT = 0; if (this.bossE?.nw) this.bossE = null; for (const f of this.nwLive()) { f.dispose(); this.foes.splice(this.foes.indexOf(f), 1); } this.lockT = null; for (const f of this.bigs || []) f.o?.removeFromParent(); this.bigs = []; const P = this.player, h = P.hp; P.bear.scale = 1; P.bear.group.scale.setScalar(1); this.fit(); P.hp = clamp(h, P.dead ? 0 : 1, P.max); }
};
const spotName = id => CAMPS[id].name;
