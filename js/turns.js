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
    const D = this.D, k = 1 / (1 + (this.loop || 0) * .08), d = near(e.pos, this.player.pos), [a, b] = span(M[n], D.tempo, M, d); const fl = this.time - (e.flk ?? -9) < 2.4; if (!fl && a < (this.breath || 0) + .3) return true;
    for (const f of this.foes) { if (f === e || f.dead || f.st !== 'attack' || !f.mv) continue; let [x, y] = span(f.mv, f.S, M, near(f.pos, this.player.pos)); if (f.mv.str) y += .75 * f.left(f.mv); x -= f.t; y -= f.t; if (y < -.1) continue; const gap = D.gap * k * (e.T.small && f.T.small ? .7 : 1) * (fl ? .75 : 1); if (a < y + gap && x < b + gap) return true; }
    return !fl && a + (this.time - (this.blowAt ?? -9)) < D.gap * k;
  },
  /** Nobody lands anything new for a moment. They still close in. */
  rest(t) { this.breath = Math.max(this.breath || 0, t); },
  /** Each bear keeps an angle between itself and the next, so a crowd stands round you and not in a heap. Nobody waits between you and the camera. e.fan: which way to drift, + is anticlockwise seen from above. */
  spread(dt, hot) {
    const P = this.player.pos, L = hot.filter(e => !e.dead && Math.abs(e.gy - this.player.gy) < 1.2 && near(e.pos, P) < 9), n = L.length, sep = n < 3 ? 1.75 : n < 4 ? 1.4 : n < 5 ? 1.15 : n < 7 ? .95 : .75, H = this.cam.head, back = this.two || n > 5 ? 1.95 : 1.3;
    for (const e of L) e.phi_ = yaw(P, e.pos);
    for (const e of L) {
      let f = 0; for (const o of L) if (o !== e) { const d = angDiff(o.phi_, e.phi_), a = Math.abs(d); if (a < sep) f += (d > 0 || (d === 0 && n && e.side > 0) ? 1 : -1) * (1 - a / sep) * ((o.row || 0) === (e.row || 0) ? 1 : .35) * (o.token || o.boss ? 1.5 : 1) * (e.T.small && o.T.small ? .6 : 1); }
      const v = angDiff(H, e.phi_), a = Math.abs(v); if (a > back) f -= Math.sign(v) * (a - back) * 2.4;   // round the sides, not at your back
      e.fan = (e.fan || 0) + (Math.max(-1, Math.min(1, f * 1.7)) - (e.fan || 0)) * (1 - Math.exp(-5 * dt));
    }
  },
  // ------------------------------------------------------------------ the circle
  /** Bears stand round you in a ring and one steps in at a time. press: 0 a wide, wary ring, 1 so tight that two come together. Time and running away tighten it; good swordplay pushes it back. */
  ebb(n) { this.press = Math.max(0, Math.min(1, (this.press || 0) - n)); if (n > .2) this.two = false; },
  /** Has this bear got your attention, or do you have its? Then it stands its ground. */
  facing(e, d) { return e.token || e === this.bout?.e || e === this.lockT || (this.chosenT > 0 && e === this.chosen) || d < 2.6; },
  /** How far from you this bear wants to be. */
  stand(e, d) {
    const r = e.T.ring; if (e.boss) return r + (e.token ? 0 : .55); if (e.token) return r; if (this.facing(e, d) && r < 4) return r + .4 + (e.aweT > 0 ? .7 : 0);
    const far = this.field ? 4.9 : 4.2, w = far - (far - 3.2) * (this.press || 0) - (e.T.small ? .7 : 0) + (e.row ? (this.field ? 2.1 : 1.5) : 0); return Math.max(r + 1.15, w) + (e.aweT > 0 ? .9 : 0);
  },
  /** One of them has just been undone in front of the others. */
  awe(e, k) {
    this.rest(this.D.awe * k); for (const o of this.foes) { if (o === e || o.dead || o.boss || o.calm || (o.st !== 'stalk' && o.st !== 'spent') || near(o.pos, e.pos) > 7) continue; o.aweT = 1.1 * k + Math.random() * .4; o.cool = Math.max(o.cool, this.D.awe * k + Math.random() * .5); if (o.token) { o.token = false; o.next = null; } if (o.st === 'stalk' && !o.anim.clip && k > .8) { o.anim.play('flinch', { fade: .14, speed: .75 }); o.bear.winceT = .5; } }
  },
  turns(dt, live, hot) {
    this.rows(dt, hot); this.spread(dt, hot); this.breath = Math.max(0, (this.breath || 0) - dt); this.chosenT = (this.chosenT || 0) - dt; if (this.chosen?.dead) this.chosen = null;
    const P = this.player, D = this.D, busy = P.st === 'riposte' || P.st === 'pair' || P.st === 'knock' || P.st === 'gbreak', far = e => e.T.ring >= 4; let used = 0, shots = 0, close = 99, n = 0;
    for (const e of live) { e.aweT = Math.max(0, (e.aweT || 0) - dt); if (e.st !== 'stalk' && e.st !== 'attack') e.token = false; e.seen_ = e.boss || this.inView(e); if (e.token) { if (far(e)) { shots++; this.shotT = this.time; } else used++; e.idle_ = 0; } else e.idle_ = (e.idle_ || 0) + dt; }
    if (this.state !== 'play') return; for (const e of hot) if (!e.dead) { n++; close = Math.min(close, near(e.pos, P.pos)); }
    if (n < 2 || this.sf) this.press = Math.max(0, (this.press || 0) - dt * .25); else if (!busy && close < 14) this.press = Math.min(1, (this.press || 0) + dt * D.press * (close > 4.2 ? 2 : 1));
    if (this.sf) return; const was = this.two; this.two = n > 2 && (this.press > D.pair || (!!was && this.press > D.pair - .25)); if (this.two && !was) { this.audio.play('call', .8); this.hud.teach('press'); }
    // whoever has stepped in stays for a few exchanges, unless you turn to somebody else
    let B = this.bout; if (B) { B.t += dt; const e = B.e; if (e.token) B.t = 0; if (e.dead || e.calm || B.t > 2.6 || near(e.pos, P.pos) > 6.5 || (B.n <= 0 && !e.token && e.st !== 'spent')) B = this.bout = null; else if (!e.token && this.chosenT > 2.9 && this.chosen !== e && !this.chosen?.boss) B = this.bout = null; }
    const max = (this.two ? 2 : 1) + (this.loop > 1 ? 1 : 0), clear = hot.some(e => e.seen_ && !e.dead), wait = B && !this.two && B.n > 0;
    // the one you have picked, then whoever is in view, then whoever is near and has waited longest
    const rank = e => (e.seen_ ? 3 : 0) + (e === this.lockT ? 2.6 : 0) + (this.chosenT > 0 && e === this.chosen ? 2.4 : 0) + (e === B?.e ? 3 : 0) - near(e.pos, P.pos) * .3 + Math.min(5, e.idle_) * .7 - (e.aweT > 0 ? 2 : 0) - (e.row ? 1.2 : 0);
    for (const e of [...hot].sort((a, b) => rank(b) - rank(a))) {
      if (e.token || e.st !== 'stalk') continue; if (e.boss) { if (e.cool <= 0) { e.token = true; e.next = null; } continue; }
      if (busy || e.cool > 0 || (!e.seen_ && clear && e.idle_ < 4)) continue;
      if (far(e)) { if (shots || this.time - (this.shotT ?? -9) < (n > 1 ? D.shots * (1.3 - .6 * (this.press || 0)) : 0)) continue; shots++; e.token = true; e.next = null; continue; }
      if (used >= max || (wait && e !== B.e)) continue; e.token = true; e.next = null; used++; if (B?.e === e) { B.n--; B.t = 0; } else if (!B) B = this.bout = { e, n: D.bout, t: 0 };
    }
  }
};
