// How a bear carries its weight between one thing and the next: pushing off, skidding to a halt, throwing itself round,
// and which way it folds when it is hit. Nothing here changes where anybody is or when they can act.
import { clamp, lerp, smooth, angDiff } from './util.js';
const PI2 = Math.PI * 2;
/** Watches what a bear is doing against what it wants to do, and names the moment. */
export class Flow {
  constructor() { this.k = ''; this.t = 0; this.T = 1; this.s = 1; this.a = 0; this.w = 0; this.still = 1; this.go = 0; this.quiet = 0; }
  start(k, T, s, a) { this.k = k; this.t = 0; this.T = T; this.s = s; this.a = a; this.w = 0; }
  /** Paws down after a fall or a jump. v: how fast it was falling. */
  land(v, run) { this.start('land', run ? .30 : .44, Math.random() < .5 ? 1 : -1, clamp(v / 9, .35, 1.1) * (run ? .8 : 1)); this.quiet = .12; }
  /** Returns the name of a moment as it begins. wx, wz: the speed asked for. */
  update(dt, A, sp, wx, wz) {
    const top = A.top || 4.4, ws = Math.hypot(wx, wz), an = A.anim, ok = !an.clip && A.y < .04 && !A.ride && !A.dead; this.quiet -= dt; let ev = '';
    if (this.k) { this.t += dt; const u = this.t / this.T; if (!ok || u >= 1) { this.k = ''; this.w = 0; } else this.w = this.k === 'go' ? Math.sin(Math.PI * Math.pow(u, .65)) : this.k === 'land' ? this.a * Math.min(1, u / .14) * (1 - smooth(.22, 1, u)) : this.k === 'halt' ? smooth(0, .16, u) * (1 - smooth(.42, 1, u)) : smooth(0, .20, u) * (1 - smooth(.45, 1, u)); }
    if (ok && this.quiet <= 0) {
      const mv = Math.atan2(A.vel.x, A.vel.z), wa = Math.atan2(wx, wz), d = ws > .1 ? angDiff(A.yaw, wa) : 0;
      if (this.still > .10 && ws > top * .55) { ev = 'go'; const s = d > 0 ? 1 : -1; this.start('go', .30, s, Math.abs(d)); an.phase = ((s > 0 ? .70 : .20) + Math.floor(an.phase / PI2)) * PI2; this.quiet = .25; }
      else if (this.go > .28 && ws < top * .12 && sp > top * .5) { ev = 'halt'; this.start('halt', .46, Math.cos(an.phase) > 0 ? 1 : -1, 0); this.quiet = .2; }
      else if (this.go > .15 && ws > top * .5 && sp > top * .45 && Math.abs(angDiff(mv, wa)) > 1.95) { ev = 'cut'; const q = angDiff(mv, wa); this.start('cut', .36, q > 0 ? 1 : -1, Math.abs(q)); this.quiet = .3; }
    }
    if (sp < top * .16) { this.still += dt; this.go = 0; } else { this.still = 0; if (sp > top * .5) this.go += dt; } return ev;
  }
}
/** Lays the moment over a walking or standing pose. */
export function flow(p, m, run) {
  const w = m.w, s = m.s; if (!(w > 0)) return; const add = (k, a, b = 0, c = 0) => { p[k][0] += a * w; p[k][1] += b * w; if (p[k].length > 2) p[k][2] += c * w; }, foot = (f, x, z, pi, ya) => { const F = p[f], q = w * .85; F[0] = lerp(F[0], x, q); F[1] = lerp(F[1], 0, q); F[2] = lerp(F[2], z, q); F[3] = lerp(F[3], pi, q); F[4] = lerp(F[4], ya, q); };
  if (m.k === 'go') {   // dips, looks where it is going, and shoves off the back foot
    const a = Math.min(m.a, 2) * s; add('hp', 0, -.055, .02); add('hr', .20, a * .10, 0); add('ch', .10, a * .16, 0); add('hd', -.14, a * .24, 0); p.sq[0] -= .05 * w; const b = s > 0 ? 'fr' : 'fl', F = p[b]; F[2] -= .075 * w; F[3] += .55 * w; p.lh[2] += .07 * s * w;
  } else if (m.k === 'land') {   // knees, then belly, then ears; the arms are the last to hear about it
    add('hp', 0, -.13, .02); add('hr', .24, s * .06, 0); add('ch', .16, s * .05, 0); add('hd', -.24, 0, 0); p.sq[0] -= .17 * w; p.rh[0] -= .07 * w; p.lh[0] += .08 * w; p.lh[1] += .05 * w; p.rh[1] += .03 * w; if (run < .3) { foot('fl', .06, .05, 0, .28); foot('fr', -.06, -.05, 0, -.28); }
  } else if (m.k === 'halt') {   // heel down in front, weight thrown back, arms going on without the rest
    add('hp', 0, -.065, -.055); add('hr', -.24, s * .14, 0); add('ch', -.10, s * .10, 0); add('hd', .20, -s * .10, 0); p.sq[0] -= .06 * w; const f = s > 0 ? 'fl' : 'fr', b = s > 0 ? 'fr' : 'fl'; foot(f, s * .03, .17, -.34, s * .10); foot(b, -s * .05, -.11, .30, -s * .35); p.lh[1] += .06 * w; p.lh[2] += .10 * w; p.lh[0] += .04 * w;
  } else {   // low and wide, one paw nearly brushing the floor
    add('hp', -s * .05, -.115, 0); add('hr', .10, s * .22, -s * .16); add('ch', .10, s * .24, -s * .06); add('hd', -.12, s * .42, s * .10); p.sq[0] -= .07 * w; foot(s > 0 ? 'fr' : 'fl', -s * .13, .03, 0, -s * .5); foot(s > 0 ? 'fl' : 'fr', s * .08, -.05, .25, s * .3); if (s < 0) { p.lh[1] -= .13 * w; p.lh[0] += .06 * w; } else { p.lh[1] += .07 * w; p.lh[2] += .06 * w; }
  }
}
/** A lunge: the front foot reaches, the back leg is left behind with its toe still pushing. */
export function reach(pose, k) { const L = pose.fl[2] > pose.fr[2], f = L ? pose.fl : pose.fr, b = L ? pose.fr : pose.fl; f[1] += .055 * k; f[3] -= .30 * k; f[2] += .05 * k; b[2] -= .09 * k; b[3] += .45 * k; pose.hp[1] -= .02 * k; }
