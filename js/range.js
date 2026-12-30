// Bears that throw or shoot. They keep well back, with one of their friends between you and them, and everybody can see and hear it coming.
import * as THREE from 'three';
import { Game, Foe, MOVES, TYPES, dist, yawTo, fwd } from './game.js';
import { Dyed } from './foes2.js';
import { angDiff, clamp, rand } from './util.js';
import './quest.js';
import './yule.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), M4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
/** rear: how far back it likes to stand. */
TYPES.thrower.rear = 8.4; TYPES.gun.rear = 8.8; TYPES.carol.rear = 7.4;
/** Slower to throw than the others are to swing: there is further to look. */
const WIND = .76;

/** Is there somewhere to stand at this distance and angle, with a clear view of you? */
function room(G, e, y, r) {
  const P = G.player, x = P.pos.x + Math.sin(y) * r, z = P.pos.z + Math.cos(y) * r, F = G.field; if (!F) return Math.abs(x) < 7.9 && Math.abs(z) < 6.9;
  const g = F.ground(x, z, e.gy + 1.2); if (Math.abs(g - e.gy) > 1.3 || F.solid(x, z, e.r + .1, g + .4, g + 1)) return false; return F.sees(a.set(x, 0, z), g + .8, P.pos, P.gy + .8);
}
Object.assign(Game.prototype, {
  /** Everyone at the back picks the friend nearest its own line and stands behind that shoulder: just far enough to one side to throw past. */
  rear(dt, hot) {
    const P = this.player, H = this.cam.head, L = hot.filter(e => e.T.rear && !e.dead), W = hot.filter(e => !e.T.rear && !e.dead && !e.boss && !e.T.small && dist(e.pos, P.pos) < 7.5 && Math.abs(e.gy - P.gy) < 2.2), used = new Map();
    for (const e of L) {
      const phi = yawTo(P.pos, e.pos); if (Math.abs(e.gy - P.gy) > 2.2 || dist(e.pos, P.pos) > 15) { e.rR = 0; e.fan = 0; e.rOn = false; continue; }
      if ((e.rT = (e.rT || 0) - dt) <= 0) {
        e.rT = rand(.5, .7); let y = phi, best = 9, w = null; for (const f of W) { const q = yawTo(P.pos, f.pos), s = Math.abs(angDiff(phi, q)) + (used.get(f) || 0) * .8 + Math.max(0, Math.abs(angDiff(H, q)) - .9) * 2; if (s < best) { best = s; w = f; } }
        if (w) { const q = yawTo(P.pos, w.pos); used.set(w, (used.get(w) || 0) + 1); e.rS = Math.abs(angDiff(q, phi)) > .1 || !e.rS ? Math.sign(angDiff(q, phi)) || 1 : e.rS; y = q + .21 * e.rS; }
        const o = angDiff(H, y); if (Math.abs(o) > 1.15) y = H + Math.sign(o) * 1.15;   // in front of you, or at the edge of it
        e.rW = w; e.rY = y; e.rR = 0; for (const k of [0, .35, -.35, .7, -.7]) { for (const r of [1, .87, .75, .64]) if (room(this, e, y + k, e.T.rear * r)) { e.rR = e.T.rear * r; e.rY = y + k; break; } if (e.rR) break; } if (!e.rR) { e.rR = Math.max(5.2, Math.min(e.T.rear, dist(e.pos, P.pos))); e.rY = phi; }
      }
      const d = angDiff(phi, e.rY); if (e.rOn ? Math.abs(d) < .06 : Math.abs(d) > .24) e.rOn = !e.rOn; const w = e.rOn ? Math.sign(d) * clamp(Math.abs(d) * 2.4, .4, 1) : 0; e.fan = (e.fan || 0) + (w - (e.fan || 0)) * (1 - Math.exp(-6 * dt));
    }
  }
});
const stand = Game.prototype.stand; Game.prototype.stand = function (e, d) { return e.T.rear && e.rR ? e.rR + (e.aweT > 0 ? .8 : 0) : stand.call(this, e, d); };

// ------------------------------------------------------------------ you can see it, and you can hear it
for (const K of [Foe, Dyed]) { const begin = K.prototype.begin; K.prototype.begin = function (n) {
  const r = begin.call(this, n), m = this.mv; if (!m || !this.T.rear || !(n === 'throw' || n === 'fire')) return r;
  if (n === 'throw') { this.S *= WIND; if (this.anim.clip) this.anim.speed = this.S; } this.pingd = false; this.g.audio.play('wind', (n === 'fire' ? m.track : m.on[0] - .06) / this.S, this.pos); return r;
}; }
MOVES.throw.run = (e, t) => {
  if (!e.T.rear || !e.hand || t > MOVES.throw.on[0]) { e.hand?.scale.setScalar(1); return; } const G = e.g, k = clamp(t / .72); e.hand.scale.setScalar(1 + k * .9); e.hand.getWorldPosition(a); G.fx.star(a, .16 + .42 * k * k, [2.4 * k, 1.5 * k, .45 * k], .06);
  if (!e.pingd && t > .60) { e.pingd = true; G.fx.star(a, 1.15, [3, 2.1, .8], .20); G.audio.play('ping', 1, e.pos); }
};
/** The line runs from the muzzle to you. It follows until it turns white, and then it stays where it is. */
const LOCK = .97, geo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, .5, 0); MOVES.fire.track = LOCK;
function line(e) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.frustumCulled = false; m.renderOrder = 5; e.g.scene.add(m); return m; }
MOVES.fire.run = (e, t) => {
  if (!e.T.rear) return; const G = e.g, P = G.player, on = MOVES.fire.on[0]; if (t < .30 || t > on) { if (e.beam) e.beam.visible = false; return; } const m = e.beam ??= line(e); e.bear.group.updateMatrixWorld(true); e.bear.tip(a, .62); if (!isFinite(a.x)) return;
  const L = Math.hypot(P.pos.x - a.x, P.pos.z - a.z), lock = t > LOCK; if (!lock || !e.beamS) e.beamS = (P.pos.y + (P.crK > .5 ? .34 : .52) - a.y) / Math.max(.5, L); fwd(e.yaw, b); b.y = e.beamS; const len = lock ? L + 2.5 : L; b.normalize();
  m.visible = true; m.position.copy(a); m.quaternion.setFromUnitVectors(UP, b); const k = clamp((t - .30) / .5), w = lock ? .020 : .008 + .006 * k; m.scale.set(w, len, w); if (lock) { m.material.color.setRGB(3, 2.7, 2); m.material.opacity = Math.sin(t * 90) > -.3 ? .95 : .45; } else { m.material.color.setRGB(2.2, .9 + .5 * k, .25); m.material.opacity = .22 + .43 * k; }
  if (lock && !e.pingd) { e.pingd = true; G.fx.star(a, .9, [3, 2.3, 1.1], .18); G.audio.play('ping', 1.25, e.pos); }
};
const update = Foe.prototype.update; Foe.prototype.update = function (dt) { const r = update.call(this, dt); if (this.beam?.visible && (this.st !== 'attack' || this.mvN !== 'fire' || this.fired || this.dead)) this.beam.visible = false; return r; };
const dispose = Foe.prototype.dispose; Foe.prototype.dispose = function () { if (this.beam) { this.beam.removeFromParent(); this.beam.material.dispose(); this.beam = null; } return dispose.call(this); };
