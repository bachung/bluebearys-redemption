// Light things give way. When a fight reaches a parcel, a drum or a chair it goes tumbling, so nothing small ever stops anybody in the middle of a blow.
// While nobody is fighting they stand still: they are there to hide behind and to climb on.
import * as THREE from 'three';
import { clamp, damp, rand } from './util.js';
import { Actor, dist } from './game.js';
import { Quest } from './quest.js';
import { GOLD, FINDS } from './camps.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a1 = V(), a2 = V(), a3 = V(), q1 = new THREE.Quaternion(), UP = V(0, 1, 0), AX = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
/** How heavy each kind is: 1 flies, less only rolls. */
const LIGHT = { gift: 1, giftflat: .7, drum: .7, smallpot: .8, sockball: 1, soap: .9, spool: 1, top: 1, ball: 1.2, domino: 1, chair: .9, block: .8, rings: .9, car: .8, duck: 1, book: .8, thinbook: .9, die: 1.1 };
/** Steps on the way up to somewhere, and crates that only stand about: [x, z]. */
const STAY = [[26.2, 42.3], [13.9, 45.2], [-28.3, 50.7]], ALSO = [[69.2, -27.8], [75.4, -20.2]];
const at = (L, x, z) => L.some(p => Math.hypot(p[0] - x, p[1] - z) < .25);
/** Finds the light pieces of a room and ties each to its solid shape. */
function mark(open, n) {
  const R = open.r[n], F = open.field; if (!R?.kit || R.ls) return; R.ls = [];
  for (const K of R.kit) for (const e of K.L) {
    const m = e.m.elements, x = m[12], y = m[13], z = m[14]; if (at(STAY, x, z) || !(LIGHT[K.name] || K.name === 'crate' && at(ALSO, x, z))) continue;
    const c = F.near(x, z).find(o => o.k !== 1 && !o.loose && Math.hypot(o.x - x, o.z - z) < .3 && Math.abs(o.y0 - y) < .4 && (o.k === 2 ? o.r : Math.max(o.hx, o.hz)) < 1.7); if (!c) continue;
    const r = c.k === 2 ? c.r : Math.max(c.hx, c.hz), on = F.near(x, z).some(o => o !== c && !o.off && (o.k === 1 ? o.y1 > c.y1 - .3 && Math.min(o.ya, o.yb) < c.y1 + .5 : o.y0 > c.y1 - .25 && o.y0 < c.y1 + .3) && F.top(o, x, z, r) !== null) && K.name !== 'chair' || GOLD.some(g => Math.hypot(g[0] - x, g[2] - z) < r + .1 && g[1] > c.y1 - .3 && g[1] < c.y1 + 1) || FINDS.some(({ p: g }) => Math.hypot(g[0] - x, g[2] - z) < r + .1 && g[1] > c.y1 - .3 && g[1] < c.y1 + 1); if (on) continue;
    const back = K.name === 'chair' ? F.near(x, z).filter(o => o !== c && !o.k && Math.hypot(o.x - x, o.z - z) < .8 && Math.abs(o.y0 - c.y1) < .1 && o.hx < .7) : [], h = c.y1 - c.y0, hx = c.k === 2 ? c.r : c.hx, hz = c.k === 2 ? c.r : c.hz; c.loose = { c, e, w: LIGHT[K.name] || .6, r, hx, hy: h / 2, hz, home: e.m.clone(), was: { k: c.k, x: c.x, z: c.z, r: c.r, hx: c.hx, hz: c.hz, si: c.si, co: c.co, y0: c.y0, y1: c.y1 }, p: V(x, y + h / 2, z), v: V(), q: new THREE.Quaternion(), s: V(), spin: V(), st: 0, t: 0, back }; e.m.decompose(a1, c.loose.q, c.loose.s); R.ls.push(c.loose);
  }
}
export const Loose = {
  /** Sends a light thing off in a direction. k: how hard. */
  shove(l, dx, dz, k = 1) {
    const d = Math.hypot(dx, dz) || 1, w = l.w * k; if (l.st === 1 && l.t < .22) return; const first = !l.st; if (!l.st) { l.c.off = true; for (const b of l.back) b.off = true; (this.looseL ??= []).push(l); } l.st = 1; l.t = 0; l.still = 0;
    const a = rand(-.35, .35), x = dx / d, z = dz / d, X = x * Math.cos(a) + z * Math.sin(a), Z = -x * Math.sin(a) + z * Math.cos(a), f = (3.2 + rand(1.4)) * (.55 + .55 * w); l.v.set(X * f, (2.2 + rand(1.3)) * (.5 + .6 * w), Z * f); l.spin.set(Z, rand(-.35, .35), -X).multiplyScalar((3 + rand(3)) / Math.max(.6, l.hy * 1.6));
    a1.copy(l.p); a1.y -= l.hy; if (first || k > .8) { this.audio.play(l.w > .85 ? 'thud' : 'pot', .5 + .3 * w, l.p); this.fx.dust(a1, 5, .7); }
  },
  looseTick(dt) {
    const L = this.looseL; if (!L?.length) return; const F = this.field, hot = this.quietT < .5, who = hot ? [this.player, ...this.foes] : null;
    for (const l of L) {
      if (l.st === 1) {
        l.t += dt; l.v.y -= 20 * dt; const px = l.p.x, pz = l.p.z; l.p.addScaledVector(l.v, dt); const w = l.spin.length(); if (w > .01) l.q.premultiply(q1.setFromAxisAngle(a1.copy(l.spin).divideScalar(w), w * dt)).normalize();
        const R = Math.min(l.hx, l.hz, .7), gx = l.p.x, gz = l.p.z; if (F.push(l.p, R, l.p.y - l.hy * .4, l.p.y + .3)) { const nx = l.p.x - gx, nz = l.p.z - gz, n = Math.hypot(nx, nz) || 1, d = (l.v.x * nx + l.v.z * nz) / n; if (d < 0) { l.v.x -= 1.5 * d * nx / n; l.v.z -= 1.5 * d * nz / n; } }
        let g = F.ground(l.p.x, l.p.z, l.p.y + .15); if (g === -Infinity || g < l.g0 - 3) { l.p.x = px; l.p.z = pz; l.v.x *= -.4; l.v.z *= -.4; g = F.ground(px, pz, l.p.y + .15); if (g === -Infinity) g = l.g0; } l.g0 = Math.max(g, -90);
        const s = this.stood(l), y = g + s; if (l.p.y < y) { l.p.y = y; if (l.v.y < -2.2) { this.audio.play('thud', clamp(-l.v.y / 14, .12, .4), l.p); a1.copy(l.p); a1.y = g; this.fx.dust(a1, 3, .5); } l.v.y = l.v.y < -1.2 ? -l.v.y * .32 : 0; const k = l.v.y ? .74 : Math.exp(-5.5 * dt); l.v.x *= k; l.v.z *= k; l.spin.multiplyScalar(l.v.y ? .7 : k); }
        if (Math.hypot(l.v.x, l.v.z) < .5 && l.p.y < y + .02) { this.flat(l, dt); if ((l.still += dt) > .7) l.st = 2; } else l.still = 0; if (l.t > 4) l.st = 2; this.shown(l);
      }
      if (who) for (const e of who) if (!e.dead && Math.abs(e.pos.y - (l.p.y - l.hy)) < 1) { const x = l.p.x - e.pos.x, z = l.p.z - e.pos.z, d = Math.hypot(x, z); if (d < l.r * .8 + e.r) { this.shove(l, x, z, .5); break; } }
    }
    if (!hot) for (let i = L.length - 1; i >= 0; i--) { const l = L[i]; if (l.st !== 2 || [this.player, ...this.foes, ...this.pals].some(e => dist(e.pos, l.p) < l.r + e.r + .1)) continue; L.splice(i, 1); this.settle(l); }
  },
  /** The long tufts lie flat round a fight, so that feet and blades can be seen, and stand up again when it is quiet. */
  lieDown(dt) { const hot = this.quietT < .5, p = this.player.pos, k = this.lieK = damp(this.lieK || 0, hot ? 1 : 0, hot ? 3.5 : 1.1, dt); if (hot) (this.lieP ??= V()).copy(p); for (const c of this.covers || []) if (c.mat && this.lieP) c.mat.uniforms.uL.value.set(this.lieP.x, this.lieP.y, this.lieP.z, k < .003 ? 0 : k); },
  /** How far the middle of a thing sits above the floor the way it is lying. */
  stood(l) { let s = 0; [l.hx, l.hy, l.hz].forEach((h, i) => { s += Math.abs(a3.copy(AX[i]).applyQuaternion(l.q).y) * h; }); return s; },
  /** Rolls the last bit of the way onto its nearest side. */
  flat(l, dt) { let b = 0, k = 1; AX.forEach((a, i) => { const y = a3.copy(a).applyQuaternion(l.q).y; if (Math.abs(y) > Math.abs(b)) { b = y; k = i; } }); a3.copy(AX[k]).applyQuaternion(l.q); a2.copy(UP).multiplyScalar(Math.sign(b) || 1); const an = a3.angleTo(a2); if (an > .002) l.q.premultiply(q1.setFromAxisAngle(a1.crossVectors(a3, a2).normalize(), an * (1 - Math.exp(-14 * dt)))).normalize(); l.spin.multiplyScalar(Math.exp(-12 * dt)); },
  shown(l) { a1.set(0, -l.hy, 0).applyQuaternion(l.q).add(l.p); l.e.m.compose(a1, l.q, l.s); l.e.s.center.copy(l.p); },
  /** The fight is over: it is solid again, wherever it ended up. */
  settle(l) { const c = l.c, r = Math.min(l.hx, l.hz, l.hy * 1.4), s = this.stood(l); c.k = 2; c.r = c.hx = c.hz = r; this.field.shift(c, l.p.x, l.p.z, 0); c.y0 = l.p.y - s; c.y1 = l.p.y + s; c.off = false; l.st = 0; l.moved = true; },
  /** Puts everything near a place back where it belongs, or everything there is. */
  tidy(p, r) {
    for (const n in this.open?.r || {}) for (const l of this.open.r[n].ls || []) { if (!l.st && !l.moved || p && Math.hypot(l.was.x - p.x, l.was.z - p.z) > r) continue; const c = l.c, w = l.was; c.hx = w.hx ?? w.r; c.hz = w.hz ?? w.r; this.field.shift(c, w.x, w.z, 0); Object.assign(c, w); c.off = false; for (const b of l.back) b.off = false; l.e.m.copy(l.home); l.home.decompose(a1, l.q, l.s); l.p.copy(a1); l.p.y += l.hy; l.e.s.center.copy(l.p); l.v.set(0, 0, 0); l.st = 0; l.moved = false; const i = (this.looseL || []).indexOf(l); if (i >= 0) this.looseL.splice(i, 1); }
  }
};
Object.assign(Quest.prototype, Loose);
{ const w = (n, f) => { const o = Quest.prototype[n]; Quest.prototype[n] = f(o); };
  w('after', o => function (dt) { const r = o.call(this, dt); if (this.story) { const n = this.open?.where?.(this.player.pos.x, this.player.pos.z); if (n) mark(this.open, n); this.looseTick(dt); this.lieDown(dt); } return r; });
  w('wake', o => function (f) { this.tidy(); return o.call(this, f); });
  w('unpack', o => function (s) { if (dist(this.player.pos, s.at) > 16) this.tidy(s.at, (s.c.r || 8) + 4); return o.call(this, s); });
  const tread = Actor.prototype.tread; Actor.prototype.tread = function (F, dt) {
    tread.call(this, F, dt); const G = this.g; if (!G.story || G.quietT > .5) return; const l = this.hit?.loose; if (l) { const v = Math.hypot(this.vel.x + this.kb.x, this.vel.z + this.kb.z); if (v > .6) { G.shove(l, l.p.x - this.pos.x + (this.vel.x + this.kb.x) * .3, l.p.z - this.pos.z + (this.vel.z + this.kb.z) * .3, clamp(v / 6, .35, 1.2)); this.hit = null; } }
    if (this === G.player && this.st === 'attack' && !G.sf) for (const o of F.near(this.pos.x, this.pos.z)) { const k = o.loose; if (!k || o.off || o.y0 > this.pos.y + 1 || o.y1 < this.pos.y + .1) continue; const x = o.x - this.pos.x, z = o.z - this.pos.z, d = Math.hypot(x, z); if (d < k.r + 1.05 && (x * Math.sin(this.yaw) + z * Math.cos(this.yaw)) / d > .5 && (this.sT ?? this.t) > .1) G.shove(k, x, z, 1); }
  }; }
