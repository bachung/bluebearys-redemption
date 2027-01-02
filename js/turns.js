// Who attacks, when, and from where. A fight reads as turns: one bear says its piece, gives you a moment, then another steps up.
import { angDiff } from './util.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), yaw = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/** First and last blow of a move, in seconds from its start at speed S. */
const span = (m, S, M, d, w = 0) => { const a = (m.hits ? m.hits[0][0] : m.on[0]) + w * S; let b = m.hits ? m.hits[m.hits.length - 1][0] + w * S : m.charge ? m.on[1] + w * S : a; if (m.chain) b = w * S + m.on[1] + .06 + M[m.chain].on[0]; const fly = m.shoot ? d / 15 : m === M.throw ? d / 7.2 : 0; return [a / S + fly, b / S + fly]; };
/** A red or blue wind-up is never shorter than this. A short one is held at its highest point to make up the time; the blow itself is as fast as ever. Quicker bears cut into it only a little.
 *  Returns how long to hold, in seconds, and AT the point in the move where it stops. */
export const pause = (m, S, D) => { const f = m.cls && D.warn[m.cls]; return f ? Math.max(0, f / Math.sqrt(Math.max(1, S / D.tempo)) - (m.hits ? m.hits[0][0] : m.on[0]) / S) : 0; };
export const stopAt = m => m.stop ?? Math.min((m.hits ? m.hits[0][0] : m.on[0]) - .16, m.lun ? m.lun[0] - .02 : 9, m.leap ? m.leap[0] - .12 : 9, m.charge ? m.charge[0] - .10 : 9);
export const Turns = {
  /** Can the player see this bear, and has the camera had it in view? */
  inView(e) { const c = this.cam.eye(), a = Math.abs(angDiff(this.cam.head, yaw(c, e.pos))); return a < .62 && near(c, e.pos) > .7; },
  /** Would this move land on top of somebody else's? Blows from different bears stay far enough apart to answer each one. */
  clash(e, n, M) {
    const D = this.D, k = 1 / (1 + (this.loop || 0) * .08), d = near(e.pos, this.player.pos), [a, b] = span(M[n], D.tempo, M, d, pause(M[n], D.tempo, D)); const fl = this.time - (e.flk ?? -9) < 2.4; if (!fl && a < (this.breath || 0) + .3) return true;
    for (const f of this.foes) { if (f !== e && !f.dead && f.fly?.ph === 'dive') { const y = 1.36 - f.fly.t, gap = D.gap * k; if (y > -.1 && a < y + gap && b > y - gap) return true; continue; } if (f === e || f.dead || f.st !== 'attack' || !f.mv) continue; let [x, y] = span(f.mv, f.S, M, near(f.pos, this.player.pos), f.pz || 0); if (f.mv.str) y += .75 * f.left(f.mv); x -= f.t; y -= f.t; if (y < -.1) continue; const gap = D.gap * k * (e.T.small && f.T.small ? .7 : 1); if (a < y + gap && x < b + gap) return true; }
    return !fl && a + (this.time - (this.blowAt ?? -9)) < D.gap * k;
  },
  /** Fair play with heavies: no red blow is begun while you wind one up. A charge held long past full is waiting, not winding up, and covers nobody. */
  charging() { const P = this.player; return P.st === 'charge' && P.t < .9; },
  midHeavy() { const P = this.player; return this.charging() || (P.st === 'attack' && !!P.atk.heavy && P.t < P.atk.on[1]); },
  /** One that begins as you let go, or had only just begun when you pressed, keeps its star back until your blow has gone by: there is always time to answer it. Press heavy again at a bear that is already glowing, and that is your own doing. */
  heldStar(e) { return !e.warned && (this.player.hvS ?? 9e9) < e.at0 + .25 && this.midHeavy(); },
  /** Nobody lands anything new for a moment. They still close in. */
  rest(t) { this.breath = Math.max(this.breath || 0, t); },
  /** Each bear has a spot round you and holds it: walk there once, then stand. It moves on only when somebody is on its toes or you could not see it. A crowd stands in front and to both sides, never behind the camera. e.fan: which way to go, + is anticlockwise seen from above. */
  spread(dt, hot) {
    const P = this.player.pos, L = hot.filter(e => { if (e.T.rear) return false; if (!e.dead && Math.abs(e.gy - this.player.gy) < 2.2 && near(e.pos, P) < 9 && (e.st === 'stalk' || e.st === 'attack' || e.boss)) return true; e.fanOn = false; e.fan = 0; return false; }), n = L.length, H = this.cam.head;
    const off = angDiff(this.frY ?? H, H); this.frY = Math.abs(off) > 1.6 ? H : (this.frY ?? H) + (Math.abs(off) > .4 ? off * (1 - Math.exp(-1.5 * dt)) : 0);   // small turns of the camera move nobody. Front row and back row share one set of places, so changing rows is a step forward or back
    {
      const R = [...L], m = n, back = n < 4 ? 1.35 : 1.4, gap = Math.min(n < 4 ? 1.35 : 1.0, 2 * back / Math.max(1, m - 1)) * .92; for (const e of R) { e.phi_ = angDiff(this.frY, yaw(P, e.pos)); e.want_ = e.token || e.boss ? e.phi_ : Math.max(-back, Math.min(back, e.phi_)); } R.sort((a, b) => a.phi_ - b.phi_);
      for (let k = 0; k < 8; k++) for (let i = 1; i < m; i++) { const a = R[i - 1], b = R[i], g = gap * (a.T.small && b.T.small ? .6 : 1) - (b.want_ - a.want_); if (g <= 0) continue; const fa = a.token || a.boss || a.want_ <= -back + .01, fb = b.token || b.boss || b.want_ >= back - .01; if (fa && fb) continue; a.want_ = Math.max(-back, a.want_ - (fa ? 0 : fb ? g : g / 2)); b.want_ = Math.min(back, b.want_ + (fb ? 0 : fa ? g : g / 2)); }
      for (const e of R) {
        const d = e.fanOn ? angDiff(yaw(P, e.pos), e.goal_) : e.want_ - e.phi_; e.holdT = (e.holdT || 0) - dt; if (!e.fanOn && e.holdT <= 0 && !e.token && Math.abs(d) > (Math.abs(e.phi_) > back ? .30 : gap * .55)) { e.fanOn = true; e.goal_ = this.frY + e.want_; e.fanT = 0; this.fanN = (this.fanN || 0) + 1; } else if (e.fanOn && (Math.abs(d) < .07 || e.token || (e.fanT += dt) > 2.6)) { e.fanOn = false; e.holdT = 1.6; }
        const w = e.fanOn ? Math.sign(d) * Math.max(.4, Math.min(1, Math.abs(d) * 1.8)) : 0; e.fan = (e.fan || 0) + (w - (e.fan || 0)) * (1 - Math.exp(-7 * dt));
      }
    }
    // one of them at a time paces while it waits
    if ((this.prwT = (this.prwT || 0) - dt) <= 0) { const C = L.filter(e => !e.token && !e.boss && !e.fanOn && e.st === 'stalk'); this.prw = C.length ? C[Math.random() * C.length | 0] : null; this.prwT = 1.6 + Math.random() * 1.8; if (this.prw) this.prw.side = Math.random() < .5 ? -1 : 1; }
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
    this.rows(dt, hot); this.spread(dt, hot); this.rear?.(dt, hot); this.breath = Math.max(0, (this.breath || 0) - dt); this.chosenT = (this.chosenT || 0) - dt; if (this.chosen?.dead) this.chosen = null;
    const P = this.player, D = this.D, busy = P.st === 'riposte' || P.st === 'pair' || P.st === 'knock' || P.st === 'gbreak', far = e => e.T.ring >= 4; let used = 0, shots = 0, close = 99, n = 0;
    for (const e of live) { e.aweT = Math.max(0, (e.aweT || 0) - dt); if (e.st !== 'stalk' && e.st !== 'attack') e.token = false; e.seen_ = e.boss || (this.inView(e) && (!e.T.rear || (this.onScreen?.(e.pos) ?? true))); if (e.token) { if (far(e)) { shots++; this.shotT = this.time; } else used++; e.idle_ = 0; } else e.idle_ = (e.idle_ || 0) + dt; }
    if (this.state !== 'play') return; for (const e of hot) if (!e.dead) { n++; close = Math.min(close, near(e.pos, P.pos)); }
    if (n < 2 || this.sf) this.press = Math.max(0, (this.press || 0) - dt * .25); else if (!busy && close < 14) this.press = Math.min(1, (this.press || 0) + dt * D.press * (close > 4.2 ? 2 : close < 2.8 ? .5 : 1));
    if (this.sf) return; const was = this.two; this.two = n > 2 && (this.press > D.pair || (!!was && this.press > D.pair - .25)); if (this.two && !was) { this.audio.play('call', .8); this.hud.teach('press'); }
    // whoever has stepped in stays for a few exchanges, unless you turn to somebody else
    let B = this.bout; if (B) { B.t += dt; const e = B.e; if (e.token) B.t = 0; if (e.dead || e.calm || B.t > 2.6 || near(e.pos, P.pos) > 6.5 || (B.n <= 0 && !e.token && e.st !== 'spent')) { B = this.bout = null; if (n > 2) this.rest(D.lull); } else if (!e.token && this.chosenT > 2.9 && this.chosen !== e && !this.chosen?.boss) B = this.bout = null; }
    const max = (this.two ? 2 : 1) + (this.loop > 1 ? 1 : 0), clear = hot.some(e => e.seen_ && !e.dead), wait = B && !this.two && B.n > 0;
    // the one you have picked, then whoever is in view, then whoever is near and has waited longest
    const rank = e => (e.seen_ ? 3 : 0) + (e === this.lockT ? 2.6 : 0) + (this.chosenT > 0 && e === this.chosen ? 2.4 : 0) + (e === B?.e ? 3 : 0) - near(e.pos, P.pos) * .3 + Math.min(5, e.idle_) * .7 - (e.aweT > 0 ? 2 : 0) - (e.row ? 1.2 : 0);
    for (const e of [...hot].sort((a, b) => rank(b) - rank(a))) {
      if (e.token || e.st !== 'stalk') continue; if (e.boss) { if (e.cool <= 0) { e.token = true; e.next = null; } continue; }
      if (busy || e.cool > 0 || (!e.seen_ && (clear || (e.T.rear && e.idle_ < 14)))) continue;   // nobody is shot at from off screen: those bears come round first
      if (far(e)) { const slow = (P.hvN || 0) > 1 && this.time - (P.hvT ?? -9) < 3; if (shots || this.time - (this.shotT ?? -9) < (n > 1 ? D.shots * (1.3 - .6 * (this.press || 0)) * (slow ? .5 : 1) : 0)) continue; shots++; if (slow) e.flk = this.time;   // heavies one after another are an easy target: they shoot sooner, and do not wait for a gap
        e.token = true; e.next = null; continue; }
      if (used >= max || (wait && e !== B.e)) continue; e.token = true; e.next = null; used++; if (B?.e === e) { B.n--; B.t = 0; } else if (!B) B = this.bout = { e, n: D.bout, t: 0 };
    }
  }
};
