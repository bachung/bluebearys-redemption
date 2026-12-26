// Who attacks, when, and from where. A fight reads as turns: one bear says its piece, gives you a moment, then another steps up.
import { angDiff } from './util.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yaw = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/** First and last blow of a move, in seconds from its start at speed S. */
const span = (m, S, M, d) => { const a = m.hits ? m.hits[0][0] : m.on[0]; let b = m.hits ? m.hits[m.hits.length - 1][0] : m.charge ? m.on[1] : a; if (m.chain) b = m.on[1] + .06 + M[m.chain].on[0]; const fly = m.shoot ? d / 15 : m === M.throw ? d / 7.2 : 0; return [a / S + fly, b / S + fly]; };
export const Turns = {
  /** Can the player see this bear, and has the camera had it in view? */
  inView(e) { const c = this.cam.eye(), a = Math.abs(angDiff(this.cam.head, yaw(c, e.pos))); return a < .62 && near(c, e.pos) > .7; },
  /** Would this move land on top of somebody else's? Blows from different bears stay far enough apart to answer each one. */
  clash(e, n, M) {
    const D = this.D, k = 1 / (1 + (this.loop || 0) * .08), d = near(e.pos, this.player.pos), [a, b] = span(M[n], D.tempo, M, d); if (a < (this.breath || 0) + .3) return true;
    for (const f of this.foes) { if (f === e || f.dead || f.st !== 'attack' || !f.mv) continue; let [x, y] = span(f.mv, f.S, M, near(f.pos, this.player.pos)); if (f.mv.str) y += .75 * f.left(f.mv); x -= f.t; y -= f.t; if (y < -.1) continue; const gap = D.gap * k * (e.T.small && f.T.small ? .7 : 1); if (a < y + gap && x < b + gap) return true; }
    return a + (this.time - (this.blowAt ?? -9)) < D.gap * k;
  },
  /** Nobody lands anything new for a moment. They still close in. */
  rest(t) { this.breath = Math.max(this.breath || 0, t); },
  /** Each bear keeps an angle between itself and the next, so a crowd stands round you and not in a heap. Nobody waits between you and the camera. e.fan: which way to drift, + is anticlockwise seen from above. */
  spread(dt, hot) {
    const P = this.player.pos, L = hot.filter(e => !e.dead && Math.abs(e.gy - this.player.gy) < 1.2 && near(e.pos, P) < 9), n = L.length, sep = n < 3 ? 1.75 : n < 4 ? 1.4 : n < 5 ? 1.15 : n < 7 ? .95 : .75, H = this.cam.head;
    for (const e of L) e.phi_ = yaw(P, e.pos);
    for (const e of L) {
      let f = 0; for (const o of L) if (o !== e) { const d = angDiff(o.phi_, e.phi_), a = Math.abs(d); if (a < sep) f += (d > 0 || (d === 0 && n && e.side > 0) ? 1 : -1) * (1 - a / sep) * (o.token || o.boss ? 1.5 : 1) * (e.T.small && o.T.small ? .6 : 1); }
      const v = angDiff(H, e.phi_), a = Math.abs(v); if (a > 1.95) f -= Math.sign(v) * (a - 1.95) * 2.4;   // round the sides, not at your back
      e.fan = (e.fan || 0) + (Math.max(-1, Math.min(1, f * 1.7)) - (e.fan || 0)) * (1 - Math.exp(-5 * dt));
    }
  },
  turns(dt, live, hot) {
    this.spread(dt, hot);
    this.breath = Math.max(0, (this.breath || 0) - dt); let used = 0; const P = this.player, D = this.D, busy = P.st === 'riposte' || P.st === 'pair' || P.st === 'knock' || P.st === 'gbreak';
    for (const e of live) { if (e.st !== 'stalk' && e.st !== 'attack') e.token = false; e.seen_ = e.boss || this.inView(e); if (e.token) { used++; e.idle_ = 0; } else e.idle_ = (e.idle_ || 0) + dt; }
    if (this.state !== 'play' || this.sf) return; const max = Math.min(hot.length > 1 ? 2 : 1, D.crowd) + (hot.length > 3 && this.diff === 'lethal' ? 1 : 0) + (this.loop > 1 ? 1 : 0), clear = hot.some(e => e.seen_ && !e.dead);
    // in view first, then whoever you are looking at, then whoever is near and has waited longest
    const rank = e => (e.seen_ ? 3 : 0) + (e === this.lockT ? 1.2 : 0) - near(e.pos, P.pos) * .3 + Math.min(5, e.idle_) * .7;
    for (const e of [...hot].sort((a, b) => rank(b) - rank(a))) { if (e.token || e.st !== 'stalk') continue; if (e.boss) { if (e.cool <= 0) { e.token = true; e.next = null; } continue; }
      if (used >= max || busy || e.cool > 0 || (!e.seen_ && clear && e.idle_ < 4)) continue; e.token = true; e.next = null; used++; }
  }
};
