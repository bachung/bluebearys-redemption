// Camps and bosses you have already freed, taken on again for ribbons.
import * as THREE from 'three';
import { CAMPS, BOSSES } from './camps.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** Seconds that earn the quick ribbon. */
export const PAR = { till: 40, loft: 50, soap: 60, bench: 58, ring: 45, yard: 68, counter: 68, express: 75, field: 65, mat: 72, pots: 75, lamp: 65, tree: 70, nut: 70, wringer: 50, snow: 50, red: 80, picnic: 65, wheels: 65, stock: 75, way: 70, mill: 70, cradle: 75, lookout: 85, crow: 70, barn: 80, sails: 85, castle: 85, chairs: 65, ship: 80, hunt: 75, straw: 80, cap: 75 };
export const RIBBON = [['Unseen', 1], ['Untouched', 2], ['Quick', 4]];
export const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
export const spotOf = id => CAMPS[id] || BOSSES[id];
export const ribbonsFor = id => RIBBON.filter(r => CAMPS[id] || r[1] !== 1);
export const ribbonsWon = (sv, id) => ribbonsFor(id).filter(r => (sv.rib?.[id] | 0) & r[1]).length;
/** Mixed into the story game. */
export const Trials = {
  /** Puts the bears back and Bluebeary on the path that leads to them. */
  again(id) {
    if (this.trial?.nw) return this.watch(id);
    const c = spotOf(id), camp = !!CAMPS[id], at = V(...c.at); this.wake(); if (camp) this.squads.push({ id, c: { ...c, next: undefined, help: undefined }, camp: true, trial: true, at, foes: [], left: new Set(c.squad.keys()), up: false, wave: 0 });
    const posts = camp ? c.squad.flatMap(s => [s.p, ...(s.way || [])]) : [], L = this.nav?.way(V(.4, 0, 14), at) || [], ok = (q, m) => !(this.field.wet?.(q[0], q[2], q[1]) > .6) && Math.hypot(q[0] - at.x, q[2] - at.z) > c.r + (camp ? 3 : 1.5) && posts.every(p => Math.hypot(p[0] - q[0], p[1] - q[2]) > m) && !(camp && c.squad.some(s => Math.hypot(s.p[0] - q[0], s.p[1] - q[2]) < 14 && this.field.sees(V(s.p[0], 0, s.p[1]), (s.y ?? this.field.ground(s.p[0], s.p[1], at.y + 1.6)) + .8, V(q[0], 0, q[2]), q[1] + .6))); let i = 0; for (const m of [11, 8]) { i = L.length - 1; while (i > 0 && !ok(L[i], m)) i--; if (i > 0) break; } if (!i) { i = L.length - 1; while (i > 0 && Math.hypot(L[i][0] - at.x, L[i][2] - at.z) < c.r + 5) i--; }
    if (L[i]) { const P = this.player, q = L[i], n = L[i + 1] || c.at; P.pos.set(...q); P.gy = this.field.ground(q[0], q[2], q[1] + .7); if (P.gy === -Infinity) P.gy = q[1]; P.pos.y = P.gy; P.safe.copy(P.pos); P.yaw = this.cam.yaw = Math.atan2(n[0] - q[0], n[2] - q[2]); this.cam.snap(); }
    this.trial = { id, t: 0, seen: false, hurt: false, go: false, camp }; this.cwT = 0; this.crowd(0); this.obT = 0; this.hud.say('Again', c.name, ribbonsFor(id).map(r => r[1] === 4 ? `under ${clock(PAR[id])}` : r[0].toLowerCase()).join(', ').replace(/^./, m => m.toUpperCase()), 3);
  },
  /** Watches the clock and who has noticed. */
  tryTick(dt) {
    const T = this.trial, P = this.player; if (!T || T.done) return; if (!T.go && Math.hypot(P.vel.x, P.vel.z) > .3) T.go = true; if (T.go) T.t += dt;
    if (!T.seen && this.foes.some(e => e.sq?.trial && !e.dead && !e.calm && e.type !== 'jest' && e.st !== 'hugged')) T.seen = true;
    if (dist(P.pos, V(...spotOf(T.id).at)) > spotOf(T.id).r + 30) this.quitTry();
  },
  quitTry() { const T = this.trial; if (T?.nw) this.nwOff(); this.trial = null; for (const s of this.squads.filter(s => s.trial)) { this.pack(s); this.squads.splice(this.squads.indexOf(s), 1); } if (!T) return; if (this.bossId === T.id) this.bossOff(); this.goal = null; },
  /** The last bear is free. */
  tried() {
    const T = this.trial, v = this.sv, id = T?.id; if (!T || T.done) return; T.done = true; const got = ribbonsFor(id).filter(r => r[1] === 1 ? !T.seen : r[1] === 2 ? !T.hurt : T.t <= PAR[id]), old = v.rib[id] | 0, fresh = got.filter(r => !(old & r[1])); for (const r of got) v.rib[id] = (v.rib[id] | 0) | r[1]; if (fresh.length) this.earn(4 * fresh.length); this.save();
    this.after_(1.6, () => { this.trial = null; this.goal = null; this.audio.play('win'); this.player.heal(60); this.sheathe = true; this.hud.gift(fresh.length ? `${fresh.length} new rosette${fresh.length > 1 ? 's' : ''}` : 'Free again', spotOf(id).name, `${[...got.filter(r => r[1] !== 4).map(r => r[0].toLowerCase()), clock(T.t)].join(', ').replace(/^./, m => m.toUpperCase())}. ${ribbonsWon(v, id)} of ${ribbonsFor(id).length} rosettes.`); });
  }
};
