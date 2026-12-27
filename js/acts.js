// The last word. In one camp of every land, when the last bear has gone down, somebody comes out to see about it: a small, hand-picked fight, each a different question.
import * as THREE from 'three';
import { TYPES, Foe, yawTo, dist } from './game.js';
import { Quest } from './quest.js';
import { CAMPS } from './camps.js';
import { Dyed } from './foes2.js';
import { cape } from './outfit.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V();
/** n: who it is, l: what is said under the name, f: the bears, front one first. x, z: where they stand beside and behind the first. hp, gd: how much sturdier the first is. duel: the others stand back for this many seconds and let the first one try. */
export const ACTS = {
  till: { n: 'The Doorman', l: 'He says you are not on the list.', duel: 14, f: [{ t: 'hammer', scale: 1.24, hp: 1.35, gd: 1.1, cape: ['#24366b', '#d9b25a'] }, { t: 'brawler', x: -1.5, z: -1.0 }, { t: 'brawler', x: 1.5, z: -1.0 }] },
  soap: { n: 'The Rinse Cycle', l: 'Lids up, side by side. Go round, not through.', f: [{ t: 'shield', cape: ['#3f8f86', '#235a54'] }, { t: 'shield', x: -1.3 }, { t: 'thrower', x: .4, z: -2.4 }] },
  ring: { n: 'Musical Stools', l: 'Two swords and one seat left.', f: [{ t: 'blade', hp: 1.25, gd: 1.15, cape: ['#8c3b4a', '#4c1a26'] }, { t: 'blade', x: 1.7, hp: 1.1, cape: ['#4a6f3b', '#26401c'] }, { t: 'jest', x: -1.7, z: -.6 }] },
  counter: { n: 'Seconds', l: 'The cook, and everybody who heard there was more.', f: [{ t: 'shield', hp: 1.3, gd: 1.1, scale: 1.16, cape: ['#e2ddd0', '#a2412f'] }, ...[-1.6, -.8, .8, 1.6].map(x => ({ t: 'cub', x, z: -.6 - Math.abs(x) * .4 }))] },
  field: { n: 'Ground Crew', l: 'If nobody flies, nobody leaves.', f: [{ t: 'gun', z: -3.4, hp: 1.3, cape: ['#6d6a45', '#3a3820'] }, { t: 'blade', x: -1.2, z: 1 }, { t: 'brawler', x: 1.2, z: 1 }] },
  mat: { n: 'No Running', l: 'The lifeguard has seen everything you did.', duel: 12, f: [{ t: 'hammer', scale: 1.2, hp: 1.3, gd: 1.1, cape: ['#d8b040', '#b03a2c'] }, { t: 'cub', x: -1.4, z: -.8 }, { t: 'cub', x: 1.4, z: -.8 }, { t: 'cub', z: -1.6 }] },
  tree: { n: 'The Encore', l: 'Nobody asked for one.', f: [{ t: 'carol', hp: 1.25, cape: ['#2f5d3a', '#b8342c'] }, { t: 'carol', x: -1.6, z: .2 }, { t: 'hammer', x: 1.7, z: .4 }] },
  pots: { n: 'Last Run of the Night', l: 'Three trays, one slope, no brakes.', f: [{ t: 'sledger', hp: 1.2, cape: ['#3c5d8c', '#1f3354'] }, { t: 'sledger', x: -2.2, z: -.6 }, { t: 'sledger', x: 2.2, z: -.6 }] },
  stock: { n: 'All in a Line', l: 'Points forward. They have been practising the forward part.', f: [{ t: 'lance', hp: 1.25, gd: 1.1, cape: ['#b8342c', '#5b1712'] }, { t: 'lance', x: -1.6 }, { t: 'lance', x: 1.6 }] },
  lookout: { n: 'The Tangle', l: 'Two ropes and one sharp thing at the end of them.', f: [{ t: 'blade', hp: 1.3, gd: 1.1, cape: ['#3a5a2f', '#1d3017'] }, { t: 'snare', x: -2.2, z: -.8 }, { t: 'snare', x: 2.2, z: -.8 }] },
  barn: { n: 'Harvest Home', l: 'They were standing there the whole time.', f: [{ t: 'lance', hp: 1.25, gd: 1.1, scale: 1.12, cape: ['#a8752c', '#5e3d12'] }, { t: 'crow', x: -1.9, z: -.4 }, { t: 'crow', x: 1.9, z: -.4 }] },
  castle: { n: 'The King’s Bucket', l: 'It is on his head. Do not mention it.', duel: 14, f: [{ t: 'hammer', scale: 1.28, hp: 1.5, gd: 1.2, cape: ['#6b3fa0', '#d9b25a'] }, { t: 'shield', x: -1.6, z: -1.0 }, { t: 'blade', x: 1.6, z: -1.0 }] }
};
for (const k in ACTS) if (CAMPS[k].help) CAMPS[k].help = CAMPS[k].help.slice(0, k === 'castle' ? 2 : 1);
const o = {}; for (const k of ['done_', 'relief']) o[k] = Quest.prototype[k];
Object.assign(Quest.prototype, {
  done_(s) { const A = ACTS[s.id]; if (!A || s.trial || !s.camp || s.act) return o.done_.call(this, s); s.act = 1; s.wave = 1; s.more = []; s.actQ = !s.heard; this.after_(1.5, () => { if (this.state === 'play' && s.up && this.squads.includes(s)) this.curtainUp(s, A); }); },
  /** They are still there if you come back later. */
  relief(s) { const A = s.act && ACTS[s.id]; if (!A) return s.c.next && !s.act ? o.relief.call(this, s) : undefined; this.curtainUp(s, A, true); },
  /** Room for one more, near q: on the level of the camp, and not in the furniture. */
  footing(q, y, L) { const F = this.field; for (let r = 0; r < 4; r += .5) for (let i = 0; i < (r ? 8 : 1); i++) { const x = q.x + Math.sin(i * .785) * r, z = q.z + Math.cos(i * .785) * r, g = F.ground(x, z, y + .9); if (Math.abs(g - y) > .8 || F.solid(x, z, .5, g + .42, g + 1.1) || L.some(p => Math.hypot(p.x - x, p.z - z) < 1)) continue; return V(x, g, z); } return null; },
  curtainUp(s, A, back) {
    const P = this.player, quiet = back || (!s.heard && !this.foes.some(e => !e.dead && !e.calm)); let from = null, best = -1; const y = s.at.y, here = this.open.where(s.at.x, s.at.z); for (let i = 0; i < 16; i++) for (const r of [5.5, 8, 10.5]) { const p = this.footing({ x: s.at.x + Math.sin(i * .393) * r, z: s.at.z + Math.cos(i * .393) * r }, y, []); if (!p) continue; const d = dist(p, P.pos), way = this.nav?.way(p, s.at), walk = way && way.length ? way.reduce((n, q, i) => i ? n + Math.hypot(q[0] - way[i - 1][0], q[2] - way[i - 1][2]) : 0, 0) : 99, k = (d < 6 ? d - 9 : 8 - Math.abs(d - 9)) + (this.onScreen(p) ? (quiet ? -4 : 3) : 0) - (walk > r * 1.7 + 3 ? 12 : 0) - (this.open.where(p.x, p.z) !== here ? 30 : 0); if (k > best || !from) { best = k; from = p; } }
    if (!from) { s.act = 2; return o.done_.call(this, s); } const to = quiet ? yawTo(from, s.at) : yawTo(from, P.pos), c = Math.cos(to), n = Math.sin(to), L = [], E = [];
    A.f.forEach((q, i) => {
      const x = q.x || 0, z = q.z || 0, p = this.footing({ x: from.x + x * c + z * n, z: from.z - x * n + z * c }, from.y, L) || from.clone().add(v1.set(i * .3, 0, 0)); L.push(p); const K = TYPES[q.t], T = { ...K, hp: Math.round(K.hp * (q.hp || 1)), gd: Math.round(K.gd * (q.gd || 1)), scale: q.scale || K.scale }; let e; TYPES[q.t] = T;
      try { if (quiet) { e = new Dyed(this, q.t, p); const m = this.footing({ x: s.at.x + x * c + z * n, z: s.at.z - x * n + z * c }, y, []) || s.at, L_ = this.nav?.way(p, m); e.live({ t: q.t, p: [p.x, p.z], y: p.y, yaw: to, way: L_ && L_.length ? [[p.x, p.z], ...L_.slice(1).map(k => [k[0] + x * c * .6, k[2] - x * n * .6]), [m.x, m.z, to]] : undefined, turn: .8 }); this.foes.push(e); s.foes.push(e); } else { e = this.drop(q.t, p, s); this.lodge(e, s); } } finally { TYPES[q.t] = K; }
      e.sq = s; e.pid = s.id + ':a' + i; e.act = A; e.lead = !i; if (!i) { e.nm = A.n; } if (q.cape) { e.bear.group.updateMatrixWorld(true); e.cloth?.forEach(c => c.dispose()); e.cloth = cape(e.bear, this.scene, ...q.cape); }
      if (!quiet) { e.st = 'stalk'; e.t = 0; e.y = 0; e.yaw = to; e.anim.play(null, { fade: 0 }); e.cool = 1.9 + i * .5; } E.push(e);
    });
    s.actE = E; s.actT = 0; if (back) return; if (quiet) { this.hud.say('Somebody is coming', A.n, 'They have noticed how quiet it is.', 3); this.audio.play('call', .8, from); return; }
    const e = E[0]; this.hud.say('', A.n, A.l, 3.2); this.audio.play('wave'); this.rest(2.2); for (const f of E) this.fx.dust(f.pos, 8, 1); if (!P.dead) { this.cam.turn?.(e.pos, 1.9); P.inv = Math.max(P.inv, .8); }
    this.after_(.25, () => { if (e.dead || e.st !== 'stalk') return; e.set('roar', e.anim.set.roarH && e.T.style === 'hammer' ? 'roarH' : 'roarB', { fade: .12, speed: 1.15 }); this.after_(.4, () => { if (!e.dead) this.audio.say_?.(e, 'hey', 1.2); }); });
  }
});
/** While the first one is having a try, the others keep their paws to themselves. */
{ const t = Quest.prototype.turns; Quest.prototype.turns = function (dt, live, hot) {
  for (const s of this.squads || []) if (s.actE) { const A = ACTS[s.id], e = s.actE[0]; if (!A.duel || e.calm) continue; s.actT += dt; if (e.dead || s.actT > A.duel || e.hp < e.max * .4) { if (!s.actG && !e.dead) { s.actG = 1; this.audio.play('call', 1, e.pos); } continue; } for (const f of s.actE) if (f !== e && !f.dead && f.st === 'stalk') { f.cool = Math.max(f.cool, .5); f.token = false; f.row = 1; } }
  return t.call(this, dt, live, hot);
}; }
void Foe;
