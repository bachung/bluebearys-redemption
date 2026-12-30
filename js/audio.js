// Blows are stacks of recorded pieces (assets/sfx.mp3) over synthesised weight. Everything else is synthesised, and so is the music (music.js).
import { SFX } from './sfxmap.js';
import { Band } from './music.js';
const R = Math.random, LEVEL = .85;
/** What each weapon sounds like when it lands: [piece, loudness, pitch, delay]. */
const BLOW = {
  needle: [['snick', .95, 1.05, 0], ['thwack', .95, 1.06, .002], ['whump', .42, 1.12, .004], ['tear', .30, 1.05, .016]],
  ribbon: [['snick', .75, .92, 0], ['thwack', .85, 1.14, .002], ['whump', .40, 1.18, .004], ['tear', .55, .92, .010]],
  twin: [['snick', .85, 1.22, 0], ['thwack', .85, 1.28, .001], ['whump', .30, 1.30, .003], ['tear', .28, 1.25, .012]],
  thimble: [['knock', .80, 1.0, 0], ['thwack', 1.0, .88, .001], ['whump', .72, .90, .002]],
  pin: [['snick', .95, 1.12, 0], ['thwack', .90, 1.12, .002], ['whump', .40, 1.16, .004], ['tear', .42, 1.14, .012]],
  snip: [['chop', .95, .95, 0], ['thwack', .95, .88, .012], ['whump', .62, .92, .014], ['tear', .60, .84, .030]],
};
/** A tune the carolers know, one entry a beat: [eighths late, steps from the first note]. */
const CAROL = [[[0, 7]], [[1, 5]], [[0, 4]], [[0, 2]], [[0, 0]], [[0, 2]], [[0, 4]], [[0, 0]], [[0, 2], [1, 4]], [[0, 5], [1, 2]], [[0, 4]], [[1, 2]], [[0, 0]], [[0, -1]], [[0, 0]], [], [[0, 2]], [[1, 4]], [[0, 5]], [[0, 2]], [[0, 4]], [[1, 5]], [[0, 7]], [[0, 2]], [[0, 4], [1, 6]], [[0, 7]], [[0, 9], [1, 11]], [[0, 12]], [[0, 11]], [[0, 9]], [[0, 7]], []];
export class Audio {
  constructor() { this.ctx = null; this.intensity = 0; this.mode = 'title'; this.muted = false; this.vol = { sfx: 1, mus: 1 }; this.last = {}; this.ear = null; this.hitT = -1; this.hitN = 0; this.floor = 'wood'; this.band = new Band(this); }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = this.ctx = new C(); } catch { return; } c.resume?.();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : LEVEL; const lim = this.lim = c.createDynamicsCompressor(); lim.threshold.value = -7; lim.knee.value = 5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .11; const cl = c.createWaveShaper(), cv = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1, m = Math.abs(x) * 1.5; cv[i] = Math.sign(x) * (m < .75 ? m : .75 + .22 * Math.tanh((m - .75) / .22)); } cl.curve = cv; const pre = c.createGain(); pre.gain.value = 1 / 1.5; this.master.connect(lim).connect(pre).connect(cl).connect(c.destination);   // a pile-up of blows rounds off instead of crackling
    this.sfx = c.createGain(); this.sfx.gain.value = this.vol.sfx; this.sfx.connect(this.master); this.mus = c.createGain(); this.mus.gain.value = .38 * this.vol.mus; this.dk = c.createGain(); this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000; this.lp.Q.value = .4; this.mus.connect(this.dk).connect(this.lp).connect(this.master); this.fetch();
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const L = c.sampleRate * 2.2 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let lp = 0; for (let i = 0; i < L; i++) { lp += ((R() * 2 - 1) - lp) * (.55 - .4 * i / L); q[i] = lp * Math.pow(1 - i / L, 2.8) * 1.6; } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = this.rg = c.createGain(); rg.gain.value = .5; this.rev.connect(rg).connect(this.master); this.revS = c.createGain(); this.revS.gain.value = this.vol.sfx; this.revS.connect(this.rev); this.revM = c.createGain(); this.revM.gain.value = this.vol.mus; this.revM.connect(this.rev); 
  }
  mute(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : LEVEL, this.ctx.currentTime, .05); }
  /** Lets a setting be heard from the pause menu, where the sound is asleep: wake it, play, and go back to sleep if the menu is still open. */
  async sample(fn, asleep, s = 1.3) { const c = this.ctx; if (!c) return; this.quiet = !!fn; try { await c.resume(); fn?.(); } catch { } clearTimeout(this.nap); this.nap = setTimeout(() => { this.quiet = false; if (asleep()) c.suspend?.(); }, s * 1000); }
  /** Loudness of the effects or of the music, 0 to 1. */
  level(k, v) { this.vol[k] = v; const c = this.ctx; if (!c) return; const S = (g, x) => g.gain.setTargetAtTime(x, c.currentTime, .03); if (k === 'sfx') { S(this.sfx, v); S(this.revS, v); } else { S(this.mus, .38 * v); S(this.revM, v); } }
  /** The recorded pieces. Until they arrive, or if they never do, blows fall back on synthesis. */
  async fetch() { try { const r = await fetch('assets/sfx.mp3'); if (!r.ok) return; const b = await this.ctx.decodeAudioData(await r.arrayBuffer()), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .25) i++; if (i < d.length) { this.t0 = i / b.sampleRate; this.bank = b; } } catch { } }   // the click at the start marks where the map counts from: decoders disagree about mp3 padding
  /** One recorded piece, never the same take twice running. */
  smp(t, k, { g = 1, r = 1, rev = .06, lp = 0, bus } = {}) {
    const c = this.ctx, L = SFX[k]; if (!this.bank) return; let i = R() * L.length | 0; if (i === this.last[k]) i = (i + 1) % L.length; this.last[k] = i; const [a, d] = L[i], s = c.createBufferSource(), e = c.createGain(); s.buffer = this.bank; s.playbackRate.value = r * (.97 + R() * .06); e.gain.value = g; let o = s; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; s.connect(f); o = f; } o.connect(e).connect(bus || this.sfx); if (rev) { const q = c.createGain(); q.gain.value = rev; e.connect(q).connect(this.revS); } s.start(t, this.t0 + a, d);
  }
  /** Nearly undone: the music goes behind a wall until things look up. */
  low(on) { if (!this.ctx || on === this.lowOn) return; this.lowOn = on; this.lp.frequency.setTargetAtTime(on ? 1100 : 20000, this.ctx.currentTime, on ? .25 : .5); }
  /** The music steps back for a moment, so the blow has the room to itself. */
  duck(to, hold, back = .25) { const c = this.ctx, g = this.dk.gain, t = c.currentTime; if (t < (this.dkT || 0) && to > this.dkV) return; this.dkT = t + hold; this.dkV = to; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .008); g.setTargetAtTime(1, t + hold, back / 3); }
  /** Where something is, from where the camera stands: left or right, near or far. */
  from(p) {
    const E = this.ear, c = this.ctx; if (!E || !c.createStereoPanner) return this.sfx; const m = E.matrixWorld.elements, x = p.x - m[12], y = p.y - m[13], z = p.z - m[14], d = Math.hypot(x, y, z) || 1; if (!(x * x + y * y + z * z < 1e10)) return this.sfx; const n = c.createStereoPanner(), g = c.createGain(); n.pan.value = Math.max(-.8, Math.min(.8, (x * m[0] + y * m[1] + z * m[2]) / d * .9)); g.gain.value = d < 5 ? 1 : Math.max(.12, 5 / d); g.connect(n).connect(this.sfx); return g;
  }
  /**
   * A blow going into a bear. arm: weapon. w: 1 for a light cut, 1.6 for a finisher or a heavy. n: how far into the combo. down: this is the one that frees it. round: a charged heavy, all weight and no crack.
   * Three things land at once (the bite, the smack, the weight) and the threads give way just after.
   */
  blow({ arm = 'needle', w = 1, n = 0, down = false, big = 1, pos, round = false } = {}) {
    const c = this.ctx; if (!c || c.state !== 'running') return; let t = c.currentTime + .001; if (t - this.hitT < .05) this.hitN++; else { this.hitN = 0; this.hitT = t; } const many = this.hitN; if (many > 4) return; t += many * .024;   // several at once: a quick roll rather than one lump
    const H = Math.max(0, w - 1) / .6, up = 2 ** (Math.min(n, 7) * .55 / 12), k = many ? .55 : 1, keep = this.sfx; if (pos) this.sfx = this.from(pos);
    if (this.bank) for (const [q, g, r, d] of BLOW[arm] || BLOW.needle) { const low = q === 'whump' || q === 'knock'; this.smp(t + d, q, { g: k * g * (round && q === 'snick' ? .7 : 1) * (low ? .62 + (arm === 'thimble' || arm === 'snip' ? .30 : .55) * H + (down ? .25 : 0) : .74 + .18 * H + (down ? .12 : 0)), r: r * (low ? 1 - .16 * Math.min(1, H) - (down ? .08 : 0) : up * (1 - .06 * H)), rev: .05 + .06 * H + (down ? .12 : 0), ...(round && !low ? { lp: 4200 } : {}) }); }
    else { this.nz(t, { f: 2600, q: .8, a: .001, d: .05, g: .9 * k }); this.nz(t, { f: 900, f2: 200, ty: 'lowpass', a: .001, d: .12, g: 1.1 * k }); }
    this.tn(t, { f: 165 - 35 * H, f2: 50 - 8 * H, a: .001, d: .10 + .12 * H, g: k * (.34 + .42 * H), rev: .03 });
    if (H > .5 && !many) this.nz(t, round ? { f: 1100, f2: 240, ty: 'lowpass', a: .005, d: .24, g: .6, rev: .2 } : { f: 1500, f2: 260, q: .6, a: .001, d: .16, g: .5, rev: .2 });
    if (down && !many) { this.smp(t + .004, 'whump', { g: .55 * big, r: .66, rev: .3 }); this.tn(t, { f: 98, f2: 31, a: .002, d: .5, g: .75, rev: .2 }); this.smp(t + .05, 'tear', { g: .6, r: .7, rev: .35 }); }
    else if (!many && (H > .5 || R() < .38)) this.oof(t + .035, big, .5 + .5 * Math.min(1, H));
    this.sfx = keep; this.duck(down ? .30 : round ? .6 : H > .5 ? .42 : .60, down ? .34 : H > .5 ? .2 : .1, round ? .5 : .25);
  }
  /** Bluebeary's own swing. Quiet on purpose: it plays on every press, and the blow is what should be heard. big: a heavy or a finisher. */
  swing(arm, big, at = 0) { const c = this.ctx; if (!c || c.state !== 'running') return; const r = { needle: 1, ribbon: .95, twin: 1.18, thimble: .88, snip: .84, pin: 1.08 }[arm] || 1; this.smp(c.currentTime + .001 + at, big ? 'gale' : 'whoosh', { g: big ? .24 : arm === 'twin' ? .15 : .20, r: r * (.9 + R() * .2), rev: .04 }); }
  /** The air going out of a stuffed bear: a small squeak, lower for a bigger bear. */
  oof(t, big = 1, g = 1) { const f = (430 + R() * 130) / big; this.tn(t, { f: f * 1.25, f2: f * .72, ty: 'triangle', a: .008, d: .13, g: .20 * g, rev: .2 }); this.tn(t, { f: f * 2.5, f2: f * 1.5, a: .008, d: .10, g: .07 * g, rev: .2 }); this.nz(t, { f: 1100 / big, f2: 600 / big, q: 1.4, a: .012, d: .12, g: .20 * g }); }
  env(g, t, a, p, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  nz(t, { f = 1000, f2, q = 1, ty = 'bandpass', a = .005, d = .15, g = .4, rev = .1, bus }) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; b.type = ty; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); this.env(e, t, a, g, d); s.connect(b).connect(e); e.connect(bus || this.sfx); if (rev) { const r = c.createGain(); r.gain.value = rev; e.connect(r).connect(bus === this.mus ? this.revM : this.revS); } s.start(t, R()); s.stop(t + a + d + .05); }
  tn(t, { f = 220, f2, ty = 'sine', a = .003, d = .3, g = .3, rev = .15, bus, det = 0 }) { const c = this.ctx, o = c.createOscillator(), e = c.createGain(); o.type = ty; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d * .7); this.env(e, t, a, g, d); o.connect(e); e.connect(bus || this.sfx); if (rev) { const r = c.createGain(); r.gain.value = rev; e.connect(r).connect(bus === this.mus ? this.revM : this.revS); } o.start(t); o.stop(t + a + d + .05); }
  /** pos: where it comes from, if that matters. at: seconds from now. */
  play(n, k = 1, pos, at = 0) { if (!pos || !this.ctx) return this.play_(n, k, at); const s = this.sfx; this.sfx = this.from(pos); try { this.play_(n, k, at); } finally { this.sfx = s; } }
  play_(n, k, at) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime + .001 + at, v = .94 + R() * .12, B = this.bank;
    switch (n) {
      case 'swing': this.smp(t, 'whoosh', { g: .17 * k, r: .85 + R() * .3, rev: .04 }); break;
      case 'heavy': this.smp(t, 'gale', { g: .24 * k, r: .88 + R() * .24, rev: .06 }); break;
      case 'hit': this.blow({ w: .7 + .5 * k }); break;
      case 'thud': this.smp(t, 'whump', { g: .55, r: .8 }); this.smp(t, 'knock', { g: .3, r: .8, lp: 1800 }); this.duck(.5, .12); this.tn(t, { f: 110 * v, f2: 36, a: .002, d: .28 * k, g: .85, rev: .12 }); this.nz(t, { f: 300, f2: 90, ty: 'lowpass', a: .002, d: .22, g: .8 }); break;
      case 'boom': this.smp(t, 'smash', { g: .4 * k, r: .8, rev: .3 }); this.smp(t, 'thwack', { g: .9 * k, r: .7, rev: .2 }); this.duck(.25, .4); this.tn(t, { f: 90, f2: 26, a: .003, d: .7, g: .75, rev: .25 }); this.nz(t, { f: 700, f2: 70, ty: 'lowpass', a: .003, d: .55, g: 1, rev: .35 }); for (let i = 0; i < 5; i++) this.nz(t + .05 + R() * .25, { f: 900 + R() * 1500, q: 7, a: .001, d: .05, g: .16 }); break;
      case 'hurt': this.smp(t, 'thwack', { g: 1.0, r: .8 }); this.smp(t, 'whump', { g: .5, r: .9 }); this.tn(t, { f: 130, f2: 44, a: .001, d: .24, g: .4 }); this.nz(t, { f: 380, f2: 120, ty: 'lowpass', d: .2, g: .8 }); this.tn(t + .02, { f: 640, f2: 300, ty: 'triangle', d: .2, g: .26, rev: .2 }); this.tn(t + .03, { f: 980, f2: 480, ty: 'sine', d: .16, g: .12 }); this.duck(.4, .22); break;
      case 'warn': this.tn(t, { f: 1568, ty: 'sine', a: .002, d: .3, g: .13, rev: .5 }); this.tn(t + .035, { f: 2349, ty: 'sine', a: .002, d: .35, g: .10, rev: .5 }); break;
      case 'warnRed': this.tn(t, { f: 233, ty: 'sawtooth', a: .01, d: .35, g: .10, rev: .5 }); this.tn(t, { f: 247, ty: 'sawtooth', a: .01, d: .35, g: .10, rev: .5 }); break;
      case 'parry': this.duck(.22, .5, .5); this.smp(t, 'clang', { g: .5, r: 1.2, rev: .5 }); this.nz(t, { f: 7200, f2: 3800, q: .7, a: .001, d: .10, g: .95, rev: .5 }); this.nz(t + .012, { f: 2600, q: 2.2, a: .001, d: .16, g: .5, rev: .6 }); for (const [f, g, d] of [[1174, .20, 1.3], [1761, .15, 1.6], [2637, .13, 1.1], [3951, .09, .8], [5274, .05, .5], [587, .13, 1.5]]) { this.tn(t, { f: f * v, a: .001, d, g, rev: .95 }); this.tn(t, { f: f * v, a: .001, d: d * .8, g: g * .5, rev: .9, det: 9 }); } this.tn(t, { f: 105, f2: 34, a: .001, d: .45, g: .95, rev: .3 }); this.nz(t + .02, { f: 340, f2: 60, ty: 'lowpass', a: .002, d: .4, g: .7, rev: .4 }); break;
      case 'clank': this.smp(t, 'clang', { g: .85 * k, r: v / Math.sqrt(k), rev: .25 }); this.smp(t, 'knock', { g: .38 * k, r: .95 }); this.nz(t, { f: 3300 * v, q: 2.4, a: .001, d: .07, g: .50 * k }); this.tn(t, { f: 980 * v / k, ty: 'triangle', a: .001, d: .22, g: .18 * k, rev: .4 }); this.tn(t, { f: 1510 * v / k, a: .001, d: .30, g: .10 * k, rev: .5 }); this.tn(t, { f: 170, f2: 70, a: .001, d: .12, g: .4 * k }); this.duck(.65, .08); break;
      case 'pot': this.smp(t, 'pot', { g: .95 * k, r: .92 * v, rev: .35 }); this.tn(t, { f: 612 * v, a: .001, d: .5, g: .12 * k, rev: .6 }); this.tn(t, { f: 1447 * v, a: .001, d: .34, g: .07 * k, rev: .6 }); this.tn(t, { f: 150, f2: 66, a: .001, d: .13, g: .5 * k }); this.duck(.65, .1); break;
      case 'repel': this.duck(.3, .3); this.smp(t, 'clang', { g: 1.15, r: 1.02 * v, rev: .45 }); this.smp(t + .004, 'knock', { g: .7, r: .8 }); this.nz(t, { f: 5200, f2: 2600, q: .8, a: .001, d: .12, g: .8, rev: .4 }); for (const [f, g, d] of [[740, .20, .9], [1108, .15, .7], [1865, .10, .5]]) this.tn(t, { f: f * v, a: .001, d, g, rev: .7 }); this.tn(t, { f: 170, f2: 60, a: .001, d: .16, g: .5 }); break;
      case 'tough': this.smp(t, 'whump', { g: .75, r: 1.15 * v, rev: .08 }); this.nz(t, { f: 620 * v, f2: 260, q: .8, a: .001, d: .09, g: .7 }); this.tn(t, { f: 210 * v, f2: 120, ty: 'triangle', a: .001, d: .10, g: .30 }); break;
      case 'break': this.smp(t, 'smash', { g: .6, r: v, rev: .2 }); this.smp(t, 'thwack', { g: 1.1, r: .95 }); this.smp(t, 'chop', { g: 1, r: .8, rev: .2 }); this.smp(t + .01, 'clang', { g: .6, r: .8, rev: .3 }); this.duck(.3, .3); this.tn(t, { f: 130, f2: 30, a: .001, d: .4, g: .6, rev: .2 }); this.nz(t, { f: 900, f2: 120, ty: 'lowpass', a: .001, d: .35, g: 1 }); for (let i = 0; i < 9; i++) { this.nz(t + i * .018 + R() * .02, { f: 1600 + R() * 4200, q: 6, a: .001, d: .06, g: .34, rev: .4 }); } this.tn(t, { f: 740, f2: 330, ty: 'sawtooth', a: .002, d: .28, g: .10, rev: .6 }); break;
      case 'crack': this.smp(t, 'chop', { g: .8, r: 1.35 * v, rev: .15 }); this.smp(t + .012, 'snick', { g: .5, r: 1.1 * v }); for (let i = 0; i < 6; i++) this.nz(t + .01 + i * .022 + R() * .015, { f: 2400 + R() * 3600, q: 5, a: .001, d: .05, g: .30, rev: .25 }); this.tn(t, { f: 1180 * v, f2: 620, ty: 'triangle', a: .001, d: .16, g: .14, rev: .3 }); break;
      case 'wind': this.tn(t, { f: 392, f2: 1175, ty: 'triangle', a: k * .92, d: .10, g: .11, rev: .35 }); this.tn(t, { f: 396, f2: 1187, a: k * .92, d: .10, g: .10, rev: .35 }); this.nz(t, { f: 900, f2: 4200, q: 1.4, a: k * .9, d: .08, g: .16, rev: .2 }); break;
      case 'ping': this.tn(t, { f: 2093 * k, a: .001, d: .22, g: .17, rev: .5 }); this.tn(t + .012, { f: 3136 * k, a: .001, d: .16, g: .09, rev: .5 }); break;
      case 'guard': this.nz(t, { f: 900 * v, f2: 2100, q: 1.6, a: .012, d: .06, g: .16 }); this.tn(t, { f: 1900 * v, a: .004, d: .10, g: .025, rev: .4 }); break;
      case 'tell': this.nz(t, { f: 260 * k * v, f2: 620 * k, q: 1.2, a: .10, d: .12, g: .22, rev: .15 }); break;
      case 'blue': this.duck(.5, .3); this.tn(t, { f: 1318, a: .002, d: .5, g: .16, rev: .8 }); this.tn(t + .03, { f: 1976, a: .002, d: .6, g: .13, rev: .8 }); this.tn(t + .06, { f: 2637, a: .002, d: .5, g: .08, rev: .8 }); break;
      case 'red': this.duck(.5, .3); for (const [f, d] of [[196, 0], [207, 0], [98, 0], [294, 11]]) this.tn(t, { f, ty: 'sawtooth', a: .012, d: .42, g: .10, rev: .6, det: d }); this.nz(t, { f: 480, f2: 200, q: 2, a: .02, d: .3, g: .25, rev: .3 }); break;
      case 'iai': this.smp(t, 'snick', { g: 1, r: .85, rev: .4 }); this.smp(t + .008, 'tear', { g: .7, r: .8, rev: .3 }); this.duck(.25, .4); this.nz(t, { f: 9000, f2: 1400, q: .9, a: .002, d: .28, g: .85, rev: .7 }); this.tn(t, { f: 2349, f2: 1174, ty: 'triangle', a: .001, d: .4, g: .10, rev: .9 }); this.tn(t, { f: 90, f2: 36, a: .002, d: .4, g: .8 }); break;
      case 'sheath': this.nz(t - 0, { f: 5200, f2: 1700, q: 3, a: .06, d: .14, g: .16, rev: .5 }); this.tn(t + .17, { f: 1244, ty: 'triangle', a: .001, d: .16, g: .14, rev: .6 }); this.nz(t + .17, { f: 1800, q: 3, a: .001, d: .04, g: .35 }); break;
      case 'wind': this.nz(t, { f: 260, f2: 520, q: .8, a: 1.1, d: 2.6, g: .16, rev: .6 }); this.tn(t, { f: 73.4, ty: 'triangle', a: .6, d: 3, g: .16, rev: .5 }); break;
      case 'heart': this.tn(t, { f: 62, f2: 40, a: .004, d: .16, g: .9, rev: .05 }); this.tn(t + .17, { f: 55, f2: 36, a: .004, d: .18, g: .6, rev: .05 }); break;
      case 'stance': this.tn(t, { f: 660 * k, ty: 'triangle', a: .002, d: .3, g: .12, rev: .6 }); this.tn(t + .05, { f: 990 * k, a: .002, d: .4, g: .09, rev: .7 }); this.nz(t, { f: 2400, f2: 5200, q: 3, a: .03, d: .10, g: .12, rev: .3 }); break;
      case 'block': this.smp(t, 'clang', { g: .55 * k, r: .82 * v, rev: .15 }); this.smp(t, 'thwack', { g: .55 * k, r: .85 }); this.nz(t, { f: 1500, q: 3, a: .001, d: .09, g: .5 * k }); this.tn(t, { f: 700 * v, ty: 'triangle', a: .001, d: .14, g: .18 * k }); this.tn(t, { f: 150, f2: 60, a: .001, d: .12, g: .4 * k }); this.duck(.65, .08); break;
      case 'dodge': this.nz(t, { f: 500, f2: 1500, q: .8, a: .05, d: .2, g: .24 }); this.nz(t + .16, { f: 240, ty: 'lowpass', d: .12, g: .4 }); break;
      case 'perfect': this.tn(t, { f: 880, f2: 1760, a: .02, d: .5, g: .12, rev: .9 }); this.nz(t, { f: 3000, f2: 500, q: 1.2, a: .02, d: .5, g: .25, rev: .6 }); break;
      case 'step': if (B && SFX['st_' + this.floor]) { this.smp(t, 'st_' + this.floor, { g: .30 * k, r: .95 + .1 * R(), rev: .05 }); break; } this.nz(t, { f: 170 * v, ty: 'lowpass', a: .004, d: .06, g: .22 * k, rev: .04 }); break;
      case 'throw': this.nz(t, { f: 500, f2: 1700, q: 2, a: .03, d: .16, g: .3 }); this.tn(t, { f: 300, f2: 900, a: .02, d: .16, g: .08 }); break;
      case 'splat': this.smp(t, 'thwack', { g: .6, r: 1.3 }); this.nz(t, { f: 1300, f2: 240, q: 1, a: .002, d: .15, g: .6 }); this.tn(t, { f: 500 * v, f2: 120, a: .002, d: .13, g: .25 }); break;
      case 'orb': this.tn(t, { f: 784 * k, a: .003, d: .3, g: .13, rev: .5 }); this.tn(t + .05, { f: 1175 * k, a: .003, d: .35, g: .10, rev: .5 }); break;
      case 'free': [0, 4, 7, 12, 16].forEach((s, i) => this.tn(t + i * .07, { f: 523.25 * 2 ** (s / 12), a: .004, d: .9, g: .12, rev: .8 })); this.nz(t, { f: 900, f2: 3600, q: .7, a: .15, d: .5, g: .10, rev: .6 }); break;
      case 'ready': this.tn(t, { f: 988, a: .004, d: .4, g: .10, rev: .7 }); this.tn(t + .09, { f: 1480, a: .004, d: .6, g: .10, rev: .7 }); break;
      case 'charge': this.tn(t, { f: 160, f2: 640, ty: 'triangle', a: .3, d: .3, g: .10, rev: .5 }); break;
      case 'full': this.tn(t, { f: 1318, a: .002, d: .5, g: .16, rev: .8 }); break;
      case 'rip': this.smp(t, 'tear', { g: .5 * k, r: .8, rev: .3 }); this.nz(t, { f: 7000, f2: 900, q: 1, a: .004, d: .35, g: .6, rev: .5 }); this.tn(t, { f: 1760, f2: 440, ty: 'sawtooth', a: .003, d: .25, g: .08, rev: .7 }); break;
      case 'surge': this.smp(t, 'gale', { g: .30, r: .85, rev: .3 }); this.nz(t, { f: 900, f2: 2400, q: .6, a: .07, d: .32, g: .16, rev: .4 }); this.tn(t, { f: 128, f2: 58, a: .03, d: .30, g: .22, rev: .2 }); this.tn(t + .02, { f: 392, f2: 523, a: .06, d: .5, g: .035, rev: .8 }); break;
      case 'zip': for (let i = 0; i < 10; i++) this.nz(t + i * .014, { f: 2600 + i * 260, q: 5, a: .001, d: .02, g: .28 }); break;
      case 'draw': this.nz(t, { f: 2500, f2: 7500, q: 3, a: .12, d: .25, g: .16, rev: .5 }); this.tn(t + .05, { f: 2900, a: .05, d: .5, g: .03, rev: .8 }); break;
      case 'roar': for (const d of [-14, 0, 12]) this.tn(t, { f: 92, f2: 58, ty: 'sawtooth', a: .12, d: 1.1, g: .20, rev: .5, det: d }); this.nz(t, { f: 420, f2: 190, q: 1.2, a: .1, d: 1.1, g: .5, rev: .4 }); break;
      case 'wave': [0, 7, 12].forEach((s, i) => this.tn(t + i * .1, { f: 146.8 * 2 ** (s / 12), ty: 'triangle', a: .01, d: 1.3, g: .16, rev: .8 })); this.taiko(t, 1); this.taiko(t + .2, .8); break;
      case 'win': [0, 4, 7, 11, 12, 16, 19, 24].forEach((s, i) => this.box(t + i * .13, 293.66 * 2 ** (s / 12), .22)); break;
      case 'lose': [12, 10, 7, 3, 0].forEach((s, i) => this.box(t + i * .28, 220 * 2 ** (s / 12), .2)); break;
      case 'ui': this.box(t, 880, .12); break;
      case 'huh': this.tn(t, { f: 290 * k * v, f2: 470 * k, ty: 'triangle', a: .03, d: .22, g: .20, rev: .4 }); this.tn(t, { f: 580 * k * v, f2: 930 * k, a: .03, d: .18, g: .05, rev: .5 }); break;
      case 'alert': for (const [f, d] of [[740, 0], [784, 9]]) this.tn(t, { f, f2: f * 1.5, ty: 'sawtooth', a: .008, d: .26, g: .09, rev: .6, det: d }); this.taiko(t, .9); break;
      case 'toot': for (const [q, at, d] of [[1, 0, .34], [1.5, .54, .40], [2, 1.08, .85]]) for (const [m, g, ty, det] of [[1, .13, 'triangle', 0], [1, .035, 'sawtooth', 6], [2, .045, 'triangle', -4], [3, .016, 'sine', 0]]) this.tn(t + at, { f: 261.6 * q * m * .985, f2: 261.6 * q * m, ty, a: .035, d, g, rev: .7, det }); this.nz(t, { f: 900, f2: 1500, q: 1.2, a: .03, d: .2, g: .08, rev: .4 }); break;
      case 'call': for (const d of [0, 13]) this.tn(t, { f: 210 * k, f2: 330 * k, ty: 'sawtooth', a: .04, d: .34, g: .11, rev: .5, det: d }); this.nz(t, { f: 700 * k, f2: 1100 * k, q: 1.5, a: .04, d: .28, g: .22, rev: .4 }); break;
      case 'whistle': for (const [f, g] of [[1960, .10], [2076, .07], [2940, .03]]) this.tn(t, { f: f * .985, f2: f * 1.03, a: .06, d: .44, g: g * k, rev: .5 }); this.nz(t, { f: 5200, q: 1.2, a: .05, d: .42, g: .10 * k, rev: .3 }); break;
      case 'simmer': this.nz(t, { f: 1500 * v, q: 5, a: .002, d: .05, g: .22 * k }); this.tn(t, { f: 1240 * v, ty: 'triangle', a: .001, d: .05, g: .035 * k, rev: .3 }); this.nz(t, { f: 420, f2: 760, q: .9, a: .06, d: .16, g: .12 * k }); break;
      case 'gust': this.nz(t, { f: 260, f2: 900, q: 1.1, a: 1.0, d: 2.6, g: .34 * k, rev: .5 }); this.nz(t + .2, { f: 1500, f2: 700, q: 5, a: .9, d: 2.2, g: .05 * k, rev: .6 }); break;
      case 'steam': this.nz(t, { f: 3800, f2: 1500, q: .7, a: .03, d: .9, g: .34 * k, rev: .4 }); break;
      case 'boing': this.tn(t, { f: 130, f2: 720, ty: 'triangle', a: .01, d: .42, g: .26, rev: .4 }); this.tn(t + .06, { f: 260, f2: 940, ty: 'sine', a: .01, d: .36, g: .12, rev: .4 }); break;
      case 'pop': this.tn(t, { f: 720, f2: 160, a: .001, d: .09, g: .6 }); this.nz(t, { f: 1500, f2: 500, q: .8, a: .001, d: .08, g: .7, rev: .25 }); break;
      case 'bubble': this.tn(t, { f: 420 * k * v, f2: 1300 * k, a: .004, d: .10, g: .20, rev: .4 }); break;
      case 'stretch': this.nz(t, { f: 420, f2: 900, q: 6, a: .10, d: .14, g: .20 }); break;
      case 'sling': this.tn(t, { f: 210 * v, f2: 120, ty: 'triangle', a: .001, d: .16, g: .34 }); this.nz(t, { f: 2200, f2: 700, q: 1.4, a: .001, d: .08, g: .4 }); break;
      case 'bell': for (const [f, g, d] of [[1180, .16, 1.5], [1772, .09, 1.1], [2950, .06, .7], [590, .08, 1.8]]) this.tn(t, { f: f * v, a: .002, d, g, rev: .8 }); this.nz(t, { f: 5200, q: 2, a: .001, d: .03, g: .4 }); break;
      case 'toot': for (const f of [622, 784, 932]) this.tn(t, { f, a: .03, d: .32, g: .055, ty: 'triangle', rev: .4 }); break;
      case 'carol': { this.carT = t; const i = Math.floor(k / 10), g = (k % 10) * .075; for (const [o, s] of CAROL[i % 32]) for (const [oct, gg, d] of [[523.25, 1, 5], [523.25, .7, -7], [261.63, .8, 0], [1046.5, .10, 3]]) this.tn(t + o * .25, { f: oct * 2 ** (s / 12), ty: oct > 1000 ? 'sine' : 'triangle', a: .05, d: CAROL[i % 32].length > 1 ? .26 : .50, g: g * gg, rev: .7, det: d }); break; }
      case 'key': { const f = 261.63 * 2 ** (k / 12); for (const [m, g, d] of [[1, .30, 1.5], [2.002, .12, 1.0], [3.01, .06, .6], [5.02, .025, .25]]) this.tn(t, { f: f * m, ty: m === 1 ? 'triangle' : 'sine', a: .002, d, g, rev: .5 }); this.nz(t, { f: 1800, q: 1, a: .001, d: .02, g: .12 }); break; }
      case 'smashglass': this.smp(t, 'knock', { g: .5, r: 1.2 }); this.nz(t, { f: 6200, f2: 3000, q: .7, a: .001, d: .30, g: .8 * k, rev: .4 }); for (let i = 0; i < 12; i++) this.tn(t + .02 + R() * .42, { f: 2300 + R() * 3600, a: .001, d: .10 + R() * .22, g: .07 * k, rev: .6 }); break;
      case 'drum': this.nz(t, { f: 1900 * v, f2: 1100, q: .7, a: .001, d: .10, g: .42 * k, rev: .15 }); this.tn(t, { f: 196 * v, f2: 120, ty: 'triangle', a: .001, d: .10, g: .30 * k, rev: .1 }); this.nz(t + .055, { f: 2300, q: .8, a: .001, d: .05, g: .16 * k }); break;
      case 'windup': for (let i = 0; i < 9; i++) { this.nz(t + i * .075, { f: 2600 + i * 90, q: 4, a: .001, d: .022, g: .42 * k }); this.tn(t + i * .075, { f: 420 + i * 34, ty: 'triangle', a: .001, d: .035, g: .13 * k }); } break;
      case 'winddown': for (let i = 0; i < 8; i++) { const q = t + .05 * i + .024 * i * i; this.nz(q, { f: 2600 - i * 190, q: 4, a: .001, d: .026, g: .42 * k }); this.tn(q, { f: 660 * .86 ** i, f2: 560 * .86 ** i, ty: 'triangle', a: .002, d: .09, g: .15 * k, rev: .3 }); } break;
      case 'chuff': this.nz(t, { f: 900, f2: 380, q: .8, a: .01, d: .10, g: .10 * k }); break;
      case 'buzz': this.tn(t, { f: 196, f2: 224, ty: 'sawtooth', a: .08, d: .5, g: .05 * k, rev: .2 }); this.tn(t, { f: 207, f2: 188, ty: 'sawtooth', a: .08, d: .5, g: .04 * k, rev: .2 }); break;
      case 'clink': this.tn(t, { f: 2093 * v, a: .001, d: .22, g: .10, rev: .6 }); this.tn(t + .09, { f: 2637 * v, a: .001, d: .16, g: .06, rev: .6 }); this.nz(t, { f: 4200, q: 3, a: .001, d: .03, g: .3 }); break;
      case 'button': this.tn(t, { f: 1568 * v, a: .001, d: .16, g: .10, rev: .4 }); this.tn(t + .06, { f: 2093 * v, a: .001, d: .24, g: .09, rev: .5 }); break;
      case 'rustle': this.nz(t, { f: 2600 * v, f2: 4600, q: .8, a: .03, d: .14, g: .16 * k }); this.nz(t + .07, { f: 3400 * v, f2: 2200, q: .8, a: .02, d: .12, g: .10 * k }); break;
      case 'hug': this.nz(t, { f: 480, f2: 260, ty: 'lowpass', a: .03, d: .22, g: .7 }); this.tn(t + .04, { f: 330, f2: 262, ty: 'triangle', a: .03, d: .3, g: .14, rev: .4 }); break;
      case 'flump': this.smp(t, 'whump', { g: .35, r: .95, lp: 900 }); this.nz(t, { f: 340, f2: 90, ty: 'lowpass', a: .004, d: .3, g: 1.1, rev: .15 }); this.tn(t, { f: 120, f2: 50, a: .003, d: .22, g: .5 }); break;
      case 'yelp': this.tn(t, { f: 520 * v, f2: 820, ty: 'triangle', a: .01, d: .13, g: .20, rev: .4 }); this.tn(t + .10, { f: 760 * v, f2: 420, ty: 'triangle', a: .01, d: .16, g: .14, rev: .4 }); break;
      case 'creak': for (let i = 0; i < 9; i++) this.tn(t + i * .11 + R() * .04, { f: 150 + i * 14 + R() * 30, f2: 190 + i * 10, ty: 'sawtooth', a: .02, d: .09, g: .05, rev: .5 }); this.nz(t + 1, { f: 260, ty: 'lowpass', a: .01, d: .3, g: .7, rev: .4 }); break;
      case 'talk': for (let i = 0; i < 4; i++) this.tn(t + i * .075, { f: (240 + R() * 130) * k, f2: (230 + R() * 150) * k, ty: 'triangle', a: .012, d: .07, g: .11, rev: .2 }); break;
    }
  }
  taiko(t, g) { this.tn(t, { f: 96, f2: 44, a: .002, d: .42, g: .8 * g, rev: .25, bus: this.mus }); this.nz(t, { f: 500, f2: 160, ty: 'lowpass', a: .001, d: .09, g: .7 * g, rev: .2, bus: this.mus }); }
  box(t, f, g) { this.tn(t, { f, a: .002, d: 1.1, g, rev: .6, bus: this.mus }); this.tn(t, { f: f * 3.01, a: .001, d: .35, g: g * .28, rev: .5, bus: this.mus }); this.tn(t, { f: f * 5.4, a: .001, d: .12, g: g * .12, rev: .4, bus: this.mus }); }
  koto(t, f, g) { this.tn(t, { f: f * 1.02, f2: f, ty: 'triangle', a: .001, d: .55, g, rev: .4, bus: this.mus }); this.tn(t, { f: f * 2, ty: 'sawtooth', a: .001, d: .09, g: g * .25, rev: .3, bus: this.mus }); }
  /** The music: see music.js. */
  update() { const c = this.ctx; if (!c || c.state !== 'running' || this.quiet) return; this.band.update(); }
}
