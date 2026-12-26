// What the world does to fur: water soaks up from the feet and drips off, snow settles on the shoulders until something shakes it loose.
import * as THREE from 'three';
import { clamp, damp, rand } from './util.js';
const v = new THREE.Vector3(), f = new THREE.Vector3();
const MOVE = { dodge: 1, roll: 1, attack: .5, hurt: .8, fall: .6, launch: 1 };
/** Each bear's u.uSoak: x how high the water came (0 feet, 1 ears), y how wet it still is, z how much snow it carries. */
export function soak(G, dt) {
  const P = G.player, roof = G.open.zone === 'roof' && P.pos.y > 4;
  for (const e of [P, ...G.foes]) {
    const s = e.bear.u.uSoak.value, S = e.bear.scale, up = !e.dead;
    const d = e.dv && e.dv.ph !== 'deck' && up ? 1.2 : e.wet > .03 ? e.wet / S + .10 : 0;
    if (d > 0) { if (d >= s.x * s.y) s.x = damp(s.x, Math.min(d, 1.3), 6, dt); s.y = damp(s.y, 1, 5, dt); s.z = damp(s.z, 0, 4, dt); e.dripT = 0; }
    else if (s.y > .004) {
      s.y = Math.max(0, s.y - dt / (roof ? 60 : 26)); e.dripT = (e.dripT || 0) - dt; const far = e.pos.distanceTo(P.pos) > 16;
      if (e.dripT <= 0 && !far && s.y > .25) { e.dripT = rand(.05, .16) / s.y; v.copy(e.pos).add(f.set(rand(-.24, .24) * S, rand(.05, Math.min(.8, s.x)) * S, rand(-.24, .24) * S)); G.fx.drip(v); }
    }
    const snow = roof, sp = Math.hypot(e.vel?.x || 0, e.vel?.z || 0), k = MOVE[e.st] || 0;
    if (snow && !k) s.z = Math.min(.95, s.z + dt / 34 * (sp > 3 ? .35 : 1)); else if (s.z > 0) s.z = Math.max(0, s.z - dt * (k ? 1.6 * k : snow ? 0 : .07));
    if (k && s.z > .25 && !e.shed) { e.shed = true; v.copy(e.pos).setY(e.pos.y + .7 * S); G.fx.snowOff(v, s.z); } else if (!k) e.shed = false;
    // out of the water and nobody watching: a proper shake
    if (e === P) { const calm = P.st === 'free' && sp < .2 && d <= 0 && s.y > .45 && !G.foes.some(q => !q.calm && !q.dead); e.shT = calm ? (e.shT || 0) + dt : 0; if (e.shT > .9) { e.shake = .75; e.shT = -4; s.y *= .55; G.audio.play('rustle', .8); } }
    if (e.shake > 0) { e.shake -= dt; const q = Math.sin(e.shake * 46), p = e.bear.spr, n = dt * 60; p.hz.v += q * 1.9 * n; p.earLz.v += q * 5 * n; p.earRz.v += q * 5 * n; p.lx.v += q * 9 * n; if (Math.random() < dt * 60) { v.copy(e.pos).setY(e.pos.y + rand(.4, 1) * S); G.fx.drip(v, 2.6); } }
  }
}
