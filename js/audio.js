// All sound is synthesised: plush thuds, blade whooshes, bells, and an adaptive music box + taiko score.
const R = Math.random;
export class Audio {
  constructor() { this.ctx = null; this.intensity = 0; this.mode = 'title'; this.vol = 1; this.muted = false; }
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; let c; try { c = this.ctx = new C(); } catch { return; } c.resume?.();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .85; const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; this.master.connect(lim).connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master); this.mus = c.createGain(); this.mus.gain.value = .5; this.mus.connect(this.master);
    const n = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
    const L = c.sampleRate * 2.2 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); let lp = 0; for (let i = 0; i < L; i++) { lp += ((R() * 2 - 1) - lp) * (.55 - .4 * i / L); q[i] = lp * Math.pow(1 - i / L, 2.8) * 1.6; } }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .5; this.rev.connect(rg).connect(this.master); this.next = c.currentTime + .1; this.step = 0;
  }
  mute(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .05); }
  env(g, t, a, p, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  nz(t, { f = 1000, f2, q = 1, ty = 'bandpass', a = .005, d = .15, g = .4, rev = .1, bus }) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.noise; b.type = ty; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); this.env(e, t, a, g, d); s.connect(b).connect(e); e.connect(bus || this.sfx); if (rev) { const r = c.createGain(); r.gain.value = rev; e.connect(r).connect(this.rev); } s.start(t, R()); s.stop(t + a + d + .05); }
  tn(t, { f = 220, f2, ty = 'sine', a = .003, d = .3, g = .3, rev = .15, bus, det = 0 }) { const c = this.ctx, o = c.createOscillator(), e = c.createGain(); o.type = ty; o.detune.value = det; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d * .7); this.env(e, t, a, g, d); o.connect(e); e.connect(bus || this.sfx); if (rev) { const r = c.createGain(); r.gain.value = rev; e.connect(r).connect(this.rev); } o.start(t); o.stop(t + a + d + .05); }
  play(n, k = 1) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime + .001, v = .94 + R() * .12;
    switch (n) {
      case 'swing': this.nz(t, { f: 700 * v, f2: 3200 * v, q: 1.4, a: .04, d: .11, g: .30 * k }); this.tn(t, { f: 900 * v, f2: 1700 * v, a: .03, d: .1, g: .025, rev: .3 }); break;
      case 'heavy': this.nz(t, { f: 260, f2: 1900, q: 1.1, a: .09, d: .2, g: .5 }); this.tn(t, { f: 180, f2: 420, ty: 'triangle', a: .07, d: .22, g: .12 }); break;
      case 'hit': this.nz(t, { f: 420 * v, f2: 140, q: .7, ty: 'lowpass', a: .002, d: .13, g: 1.0 * k }); this.tn(t, { f: 150 * v, f2: 52, a: .002, d: .16, g: .6 * k, rev: .05 }); this.nz(t, { f: 4200 * v, q: 1.6, a: .001, d: .06, g: .30 * k }); this.tn(t, { f: 2300 * v, f2: 1700, ty: 'triangle', a: .001, d: .12, g: .05 * k, rev: .4 }); break;
      case 'thud': this.tn(t, { f: 110 * v, f2: 36, a: .002, d: .28 * k, g: .85, rev: .12 }); this.nz(t, { f: 300, f2: 90, ty: 'lowpass', a: .002, d: .22, g: .8 }); break;
      case 'boom': this.tn(t, { f: 90, f2: 26, a: .003, d: .8, g: 1.1, rev: .3 }); this.nz(t, { f: 700, f2: 70, ty: 'lowpass', a: .003, d: .55, g: 1, rev: .35 }); for (let i = 0; i < 5; i++) this.nz(t + .05 + R() * .25, { f: 900 + R() * 1500, q: 7, a: .001, d: .05, g: .16 }); break;
      case 'hurt': this.nz(t, { f: 380, f2: 120, ty: 'lowpass', d: .2, g: 1 }); this.tn(t, { f: 460, f2: 240, ty: 'triangle', d: .2, g: .22 }); this.tn(t + .02, { f: 700, f2: 380, ty: 'sine', d: .16, g: .12 }); break;
      case 'warn': this.tn(t, { f: 1568, ty: 'sine', a: .002, d: .3, g: .13, rev: .5 }); this.tn(t + .035, { f: 2349, ty: 'sine', a: .002, d: .35, g: .10, rev: .5 }); break;
      case 'warnRed': this.tn(t, { f: 233, ty: 'sawtooth', a: .01, d: .35, g: .10, rev: .5 }); this.tn(t, { f: 247, ty: 'sawtooth', a: .01, d: .35, g: .10, rev: .5 }); break;
      case 'parry': this.nz(t, { f: 7200, f2: 3800, q: .7, a: .001, d: .10, g: .95, rev: .5 }); this.nz(t + .012, { f: 2600, q: 2.2, a: .001, d: .16, g: .5, rev: .6 }); for (const [f, g, d] of [[1174, .20, 1.3], [1761, .15, 1.6], [2637, .13, 1.1], [3951, .09, .8], [5274, .05, .5], [587, .13, 1.5]]) { this.tn(t, { f: f * v, a: .001, d, g, rev: .95 }); this.tn(t, { f: f * v, a: .001, d: d * .8, g: g * .5, rev: .9, det: 9 }); } this.tn(t, { f: 105, f2: 34, a: .001, d: .45, g: .95, rev: .3 }); this.nz(t + .02, { f: 340, f2: 60, ty: 'lowpass', a: .002, d: .4, g: .7, rev: .4 }); break;
      case 'clank': this.nz(t, { f: 3300 * v, q: 2.4, a: .001, d: .07, g: .50 * k }); this.tn(t, { f: 980 * v / k, ty: 'triangle', a: .001, d: .22, g: .16 * k, rev: .4 }); this.tn(t, { f: 1510 * v / k, a: .001, d: .30, g: .09 * k, rev: .5 }); this.tn(t, { f: 170, f2: 70, a: .001, d: .12, g: .4 * k }); break;
      case 'break': this.tn(t, { f: 130, f2: 30, a: .001, d: .5, g: 1, rev: .3 }); this.nz(t, { f: 900, f2: 120, ty: 'lowpass', a: .001, d: .35, g: 1 }); for (let i = 0; i < 9; i++) { this.nz(t + i * .018 + R() * .02, { f: 1600 + R() * 4200, q: 6, a: .001, d: .06, g: .34, rev: .4 }); } this.tn(t, { f: 740, f2: 330, ty: 'sawtooth', a: .002, d: .28, g: .10, rev: .6 }); break;
      case 'guard': this.nz(t, { f: 900 * v, f2: 2100, q: 1.6, a: .012, d: .06, g: .16 }); this.tn(t, { f: 1900 * v, a: .004, d: .10, g: .025, rev: .4 }); break;
      case 'tell': this.nz(t, { f: 260 * k * v, f2: 620 * k, q: 1.2, a: .10, d: .12, g: .22, rev: .15 }); break;
      case 'blue': this.tn(t, { f: 1318, a: .002, d: .5, g: .16, rev: .8 }); this.tn(t + .03, { f: 1976, a: .002, d: .6, g: .13, rev: .8 }); this.tn(t + .06, { f: 2637, a: .002, d: .5, g: .08, rev: .8 }); break;
      case 'red': for (const [f, d] of [[196, 0], [207, 0], [98, 0], [294, 11]]) this.tn(t, { f, ty: 'sawtooth', a: .012, d: .42, g: .10, rev: .6, det: d }); this.nz(t, { f: 480, f2: 200, q: 2, a: .02, d: .3, g: .25, rev: .3 }); break;
      case 'iai': this.nz(t, { f: 9000, f2: 1400, q: .9, a: .002, d: .28, g: .85, rev: .7 }); this.tn(t, { f: 2349, f2: 1174, ty: 'triangle', a: .001, d: .4, g: .10, rev: .9 }); this.tn(t, { f: 90, f2: 36, a: .002, d: .4, g: .8 }); break;
      case 'sheath': this.nz(t - 0, { f: 5200, f2: 1700, q: 3, a: .06, d: .14, g: .16, rev: .5 }); this.tn(t + .17, { f: 1244, ty: 'triangle', a: .001, d: .16, g: .14, rev: .6 }); this.nz(t + .17, { f: 1800, q: 3, a: .001, d: .04, g: .35 }); break;
      case 'wind': this.nz(t, { f: 260, f2: 520, q: .8, a: 1.1, d: 2.6, g: .16, rev: .6 }); this.tn(t, { f: 73.4, ty: 'triangle', a: .6, d: 3, g: .16, rev: .5 }); break;
      case 'heart': this.tn(t, { f: 62, f2: 40, a: .004, d: .16, g: .9, rev: .05 }); this.tn(t + .17, { f: 55, f2: 36, a: .004, d: .18, g: .6, rev: .05 }); break;
      case 'stance': this.tn(t, { f: 660 * k, ty: 'triangle', a: .002, d: .3, g: .12, rev: .6 }); this.tn(t + .05, { f: 990 * k, a: .002, d: .4, g: .09, rev: .7 }); this.nz(t, { f: 2400, f2: 5200, q: 3, a: .03, d: .10, g: .12, rev: .3 }); break;
      case 'block': this.nz(t, { f: 1500, q: 3, a: .001, d: .09, g: .5 }); this.tn(t, { f: 700 * v, ty: 'triangle', a: .001, d: .14, g: .18 }); break;
      case 'dodge': this.nz(t, { f: 500, f2: 1500, q: .8, a: .05, d: .2, g: .24 }); this.nz(t + .16, { f: 240, ty: 'lowpass', d: .12, g: .4 }); break;
      case 'perfect': this.tn(t, { f: 880, f2: 1760, a: .02, d: .5, g: .12, rev: .9 }); this.nz(t, { f: 3000, f2: 500, q: 1.2, a: .02, d: .5, g: .25, rev: .6 }); break;
      case 'step': this.nz(t, { f: 170 * v, ty: 'lowpass', a: .004, d: .06, g: .22 * k, rev: .04 }); if (R() < .12) this.tn(t, { f: 300 * v, f2: 220, ty: 'sawtooth', a: .02, d: .07, g: .012, rev: .3 }); break;
      case 'throw': this.nz(t, { f: 500, f2: 1700, q: 2, a: .03, d: .16, g: .3 }); this.tn(t, { f: 300, f2: 900, a: .02, d: .16, g: .08 }); break;
      case 'splat': this.nz(t, { f: 1300, f2: 240, q: 1, a: .002, d: .15, g: .6 }); this.tn(t, { f: 500 * v, f2: 120, a: .002, d: .13, g: .25 }); break;
      case 'orb': this.tn(t, { f: 784 * k, a: .003, d: .3, g: .13, rev: .5 }); this.tn(t + .05, { f: 1175 * k, a: .003, d: .35, g: .10, rev: .5 }); break;
      case 'free': [0, 4, 7, 12, 16].forEach((s, i) => this.tn(t + i * .07, { f: 523.25 * 2 ** (s / 12), a: .004, d: .9, g: .12, rev: .8 })); this.nz(t, { f: 900, f2: 3600, q: .7, a: .15, d: .5, g: .10, rev: .6 }); break;
      case 'ready': this.tn(t, { f: 988, a: .004, d: .4, g: .10, rev: .7 }); this.tn(t + .09, { f: 1480, a: .004, d: .6, g: .10, rev: .7 }); break;
      case 'charge': this.tn(t, { f: 160, f2: 640, ty: 'triangle', a: .3, d: .3, g: .10, rev: .5 }); break;
      case 'full': this.tn(t, { f: 1318, a: .002, d: .5, g: .16, rev: .8 }); break;
      case 'rip': this.nz(t, { f: 7000, f2: 900, q: 1, a: .004, d: .35, g: .6, rev: .5 }); this.tn(t, { f: 1760, f2: 440, ty: 'sawtooth', a: .003, d: .25, g: .08, rev: .7 }); break;
      case 'zip': for (let i = 0; i < 10; i++) this.nz(t + i * .014, { f: 2600 + i * 260, q: 5, a: .001, d: .02, g: .28 }); break;
      case 'draw': this.nz(t, { f: 2500, f2: 7500, q: 3, a: .12, d: .25, g: .16, rev: .5 }); this.tn(t + .05, { f: 2900, a: .05, d: .5, g: .03, rev: .8 }); break;
      case 'roar': for (const d of [-14, 0, 12]) this.tn(t, { f: 92, f2: 58, ty: 'sawtooth', a: .12, d: 1.1, g: .20, rev: .5, det: d }); this.nz(t, { f: 420, f2: 190, q: 1.2, a: .1, d: 1.1, g: .5, rev: .4 }); break;
      case 'wave': [0, 7, 12].forEach((s, i) => this.tn(t + i * .1, { f: 146.8 * 2 ** (s / 12), ty: 'triangle', a: .01, d: 1.3, g: .16, rev: .8 })); this.taiko(t, 1); this.taiko(t + .2, .8); break;
      case 'win': [0, 4, 7, 11, 12, 16, 19, 24].forEach((s, i) => this.box(t + i * .13, 293.66 * 2 ** (s / 12), .22)); break;
      case 'lose': [12, 10, 7, 3, 0].forEach((s, i) => this.box(t + i * .28, 220 * 2 ** (s / 12), .2)); break;
      case 'ui': this.box(t, 880, .12); break;
      case 'huh': this.tn(t, { f: 290 * k * v, f2: 470 * k, ty: 'triangle', a: .03, d: .22, g: .20, rev: .4 }); this.tn(t, { f: 580 * k * v, f2: 930 * k, a: .03, d: .18, g: .05, rev: .5 }); break;
      case 'alert': for (const [f, d] of [[740, 0], [784, 9]]) this.tn(t, { f, f2: f * 1.5, ty: 'sawtooth', a: .008, d: .26, g: .09, rev: .6, det: d }); this.taiko(t, .9); break;
      case 'call': for (const d of [0, 13]) this.tn(t, { f: 210 * k, f2: 330 * k, ty: 'sawtooth', a: .04, d: .34, g: .11, rev: .5, det: d }); this.nz(t, { f: 700 * k, f2: 1100 * k, q: 1.5, a: .04, d: .28, g: .22, rev: .4 }); break;
      case 'whistle': for (const [f, g] of [[1960, .10], [2076, .07], [2940, .03]]) this.tn(t, { f: f * .985, f2: f * 1.03, a: .06, d: .44, g: g * k, rev: .5 }); this.nz(t, { f: 5200, q: 1.2, a: .05, d: .42, g: .10 * k, rev: .3 }); break;
      case 'simmer': this.nz(t, { f: 1500 * v, q: 5, a: .002, d: .05, g: .22 * k }); this.tn(t, { f: 1240 * v, ty: 'triangle', a: .001, d: .05, g: .035 * k, rev: .3 }); this.nz(t, { f: 420, f2: 760, q: .9, a: .06, d: .16, g: .12 * k }); break;
      case 'steam': this.nz(t, { f: 3800, f2: 1500, q: .7, a: .03, d: .9, g: .34 * k, rev: .4 }); break;
      case 'boing': this.tn(t, { f: 130, f2: 720, ty: 'triangle', a: .01, d: .42, g: .26, rev: .4 }); this.tn(t + .06, { f: 260, f2: 940, ty: 'sine', a: .01, d: .36, g: .12, rev: .4 }); break;
      case 'pop': this.tn(t, { f: 720, f2: 160, a: .001, d: .09, g: .6 }); this.nz(t, { f: 1500, f2: 500, q: .8, a: .001, d: .08, g: .7, rev: .25 }); break;
      case 'bubble': this.tn(t, { f: 420 * k * v, f2: 1300 * k, a: .004, d: .10, g: .20, rev: .4 }); break;
      case 'stretch': this.nz(t, { f: 420, f2: 900, q: 6, a: .10, d: .14, g: .20 }); break;
      case 'sling': this.tn(t, { f: 210 * v, f2: 120, ty: 'triangle', a: .001, d: .16, g: .34 }); this.nz(t, { f: 2200, f2: 700, q: 1.4, a: .001, d: .08, g: .4 }); break;
      case 'bell': for (const [f, g, d] of [[1180, .16, 1.5], [1772, .09, 1.1], [2950, .06, .7], [590, .08, 1.8]]) this.tn(t, { f: f * v, a: .002, d, g, rev: .8 }); this.nz(t, { f: 5200, q: 2, a: .001, d: .03, g: .4 }); break;
      case 'toot': for (const f of [622, 784, 932]) this.tn(t, { f, a: .03, d: .32, g: .055, ty: 'triangle', rev: .4 }); break;
      case 'chuff': this.nz(t, { f: 900, f2: 380, q: .8, a: .01, d: .10, g: .10 * k }); break;
      case 'buzz': this.tn(t, { f: 196, f2: 224, ty: 'sawtooth', a: .08, d: .5, g: .05 * k, rev: .2 }); this.tn(t, { f: 207, f2: 188, ty: 'sawtooth', a: .08, d: .5, g: .04 * k, rev: .2 }); break;
      case 'clink': this.tn(t, { f: 2093 * v, a: .001, d: .22, g: .10, rev: .6 }); this.tn(t + .09, { f: 2637 * v, a: .001, d: .16, g: .06, rev: .6 }); this.nz(t, { f: 4200, q: 3, a: .001, d: .03, g: .3 }); break;
      case 'button': this.tn(t, { f: 1568 * v, a: .001, d: .16, g: .10, rev: .4 }); this.tn(t + .06, { f: 2093 * v, a: .001, d: .24, g: .09, rev: .5 }); break;
      case 'rustle': this.nz(t, { f: 2600 * v, f2: 4600, q: .8, a: .03, d: .14, g: .16 * k }); this.nz(t + .07, { f: 3400 * v, f2: 2200, q: .8, a: .02, d: .12, g: .10 * k }); break;
      case 'hug': this.nz(t, { f: 480, f2: 260, ty: 'lowpass', a: .03, d: .22, g: .7 }); this.tn(t + .04, { f: 330, f2: 262, ty: 'triangle', a: .03, d: .3, g: .14, rev: .4 }); break;
      case 'flump': this.nz(t, { f: 340, f2: 90, ty: 'lowpass', a: .004, d: .3, g: 1.1, rev: .15 }); this.tn(t, { f: 120, f2: 50, a: .003, d: .22, g: .5 }); break;
      case 'yelp': this.tn(t, { f: 520 * v, f2: 820, ty: 'triangle', a: .01, d: .13, g: .20, rev: .4 }); this.tn(t + .10, { f: 760 * v, f2: 420, ty: 'triangle', a: .01, d: .16, g: .14, rev: .4 }); break;
      case 'creak': for (let i = 0; i < 9; i++) this.tn(t + i * .11 + R() * .04, { f: 150 + i * 14 + R() * 30, f2: 190 + i * 10, ty: 'sawtooth', a: .02, d: .09, g: .05, rev: .5 }); this.nz(t + 1, { f: 260, ty: 'lowpass', a: .01, d: .3, g: .7, rev: .4 }); break;
      case 'talk': for (let i = 0; i < 4; i++) this.tn(t + i * .075, { f: (240 + R() * 130) * k, f2: (230 + R() * 150) * k, ty: 'triangle', a: .012, d: .07, g: .11, rev: .2 }); break;
    }
  }
  taiko(t, g) { this.tn(t, { f: 96, f2: 44, a: .002, d: .42, g: .8 * g, rev: .25, bus: this.mus }); this.nz(t, { f: 500, f2: 160, ty: 'lowpass', a: .001, d: .09, g: .7 * g, rev: .2, bus: this.mus }); }
  box(t, f, g) { this.tn(t, { f, a: .002, d: 1.1, g, rev: .6, bus: this.mus }); this.tn(t, { f: f * 3.01, a: .001, d: .35, g: g * .28, rev: .5, bus: this.mus }); this.tn(t, { f: f * 5.4, a: .001, d: .12, g: g * .12, rev: .4, bus: this.mus }); }
  koto(t, f, g) { this.tn(t, { f: f * 1.02, f2: f, ty: 'triangle', a: .001, d: .55, g, rev: .4, bus: this.mus }); this.tn(t, { f: f * 2, ty: 'sawtooth', a: .001, d: .09, g: g * .25, rev: .3, bus: this.mus }); }
  update() {   // look-ahead sequencer
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05; const I = this.intensity, bpm = this.mode === 'boss' ? 148 : this.mode === 'fight' ? 128 : 84, s16 = 60 / bpm / 4;
    if (this.hush) { this.next = Math.max(this.next, c.currentTime + .05); return; }
    while (this.next < c.currentTime + .14) {
      const t = this.next, s = this.step, b = s % 16, bar = (s >> 4) % 8, D = 146.83, N = n => D * 2 ** (n / 12); this.next += s16; this.step++;
      const roots = [0, 0, -4, -4, 3, 3, -2, -5], r = roots[bar], mel = [[12, , , 15, , , 19, , 17, , 15, , 12, , , ,], [10, , , 12, , , 15, , 12, , , , 7, , , ,], [8, , , 12, , , 15, , 14, , 12, , 8, , , ,], [7, , 8, , 12, , , , 14, , , , , , , ,], [15, , , 19, , , 22, , 20, , 19, , 15, , , ,], [15, , , 14, , , 12, , 10, , , , 12, , , ,], [10, , , 14, , , 17, , 15, , 14, , 10, , , ,], [7, , , 11, , , 14, , 11, , , , , , , ,]][bar][b];
      if (this.mode === 'title' || this.mode === 'calm' || this.mode === 'win') { if (mel !== undefined) this.box(t, N(mel + 12), .13); if (b % 8 === 0) this.tn(t, { f: N(r - 12), ty: 'triangle', a: .2, d: 1.6, g: .12, rev: .4, bus: this.mus }); if (b % 4 === 2) this.box(t, N(r + [0, 7, 12, 7][b >> 2]), .045); }
      else {
        const boss = this.mode === 'boss', pat = boss ? [1, 0, 0, .5, .9, 0, .6, 0, 1, 0, .5, .5, .9, 0, .7, .6] : [1, 0, 0, .5, 0, 0, .7, 0, .9, 0, 0, .4, .7, 0, .4, 0]; if (pat[b] && (I > .1 || b % 8 === 0)) this.taiko(t, pat[b] * (.55 + .4 * I));
        if (I > .25 && b % 2 === 0) this.nz(t, { f: 7500, ty: 'highpass', a: .001, d: .035, g: .05 + .05 * (b % 4 === 2), rev: .05, bus: this.mus });
        if (b % 2 === 0) this.tn(t, { f: N(r - 12 + (b % 8 === 6 ? 7 : 0)), ty: 'sawtooth', a: .004, d: .16, g: .085 + .03 * I, rev: .05, bus: this.mus });
        if (mel !== undefined) { this.koto(t, N(mel + (boss ? 0 : 12)), .12); if (I > .6) this.koto(t, N(mel + 12), .05); } if (I > .4 && b % 4 === 3) this.koto(t, N(r + 12 + [0, 3, 7, 10][(s >> 2) % 4]), .05);
        if (b === 0 && bar % 2 === 0) for (const k of [0, 7, 12]) this.tn(t, { f: N(r + k), ty: 'sawtooth', a: .25, d: 60 / bpm * 7, g: .022 + .018 * I, rev: .5, bus: this.mus, det: k });
      }
    }
  }
}
