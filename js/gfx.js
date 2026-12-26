// Graphics settings: presets, the settings panel, and the governor that keeps Auto smooth.
import { clamp } from './util.js';
const $ = i => document.getElementById(i);
/** px: pixel budget. refl: 0 off, 1 half detail, 2 full. aa: samples. */
const PRE = {
  low: { px: .62e6, fur: 5, shadow: 1024, refl: 0, shafts: 9, ao: 0, gi: false, ssr: 0, det: false, aa: 2, fx: .6, dof: false, mblur: 0, bloom: true, grain: true, sharp: .5 },
  medium: { px: 1.25e6, fur: 10, shadow: 2048, refl: 0, shafts: 16, ao: 6, gi: false, ssr: 0, det: true, aa: 4, fx: 1, dof: true, mblur: .3, bloom: true, grain: true, sharp: .4 },
  high: { px: 2.3e6, fur: 18, shadow: 2048, refl: 1, shafts: 24, ao: 8, gi: true, ssr: 20, det: true, aa: 4, fx: 1, dof: true, mblur: .5, bloom: true, grain: true, sharp: .35 },
  ultra: { px: 5e6, fur: 26, shadow: 4096, refl: 2, shafts: 32, ao: 14, gi: true, ssr: 32, det: true, aa: 4, fx: 1.5, dof: true, mblur: .5, bloom: true, grain: true, sharp: .3 }
};
const BASE = { q: 'auto', cap: 0, fps: false, dyn: false, bright: 1, fov: 48, shake: 1, look: 'none', hud: 'auto' };
const pct = v => Math.round(v * 100) + '%', on = v => v === 'true' ? true : v === 'false' ? false : isNaN(+v) ? v : +v;
const ROWS = [
  ['Display'],
  ['q', 'Preset', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra'], ['custom', 'Custom']]],
  ['res', 'Resolution', { min: .4, max: 1, step: .05 }], ['dyn', 'Lower resolution when slow'], ['cap', 'Frame rate limit', [[0, 'None'], [30, '30'], [60, '60'], [120, '120']]], ['fps', 'Show frame rate'], ['hud', 'Health and skills', [['auto', 'When they matter'], ['full', 'Always shown']]], ['look', 'Look', [['none', 'As it is'], ['film', 'Samurai film, black and white'], ['red', 'Only the red'], ['gold', 'Golden hour'], ['moon', 'Moonlit'], ['faded', 'Old postcard']]], ['bright', 'Brightness', { min: .7, max: 1.4, step: .05, f: pct }],
  ['Detail'],
  ['fur', 'Fur', [[5, 'Low'], [10, 'Medium'], [18, 'High'], [26, 'Ultra']]], ['shadow', 'Shadows', [[1024, 'Low'], [2048, 'High'], [4096, 'Ultra']]], ['refl', 'Floor reflections', [[0, 'Off'], [1, 'High'], [2, 'Ultra']]], ['shafts', 'Light shafts', [[0, 'Off'], [9, 'Low'], [16, 'Medium'], [24, 'High'], [32, 'Ultra']]], ['aa', 'Edge smoothing', [[0, 'Off'], [2, '2x'], [4, '4x'], [8, '8x']]], ['ao', 'Contact shading', [[0, 'Off'], [6, 'Medium'], [8, 'High'], [14, 'Ultra']]], ['gi', 'Bounced light'], ['ssr', 'Reflections on shiny things', [[0, 'Off'], [20, 'High'], [32, 'Ultra']]], ['det', 'Fine surface detail'], ['fx', 'Stuffing and sparks', [[.6, 'Fewer'], [1, 'Normal'], [1.5, 'More']]],
  ['Camera'],
  ['fov', 'Field of view', { min: 40, max: 64, step: 1, f: v => v + '°' }], ['shake', 'Camera shake', { min: 0, max: 1.5, step: .1, f: pct }], ['mblur', 'Motion blur', { min: 0, max: 1, step: .1, f: pct }], ['sharp', 'Sharpening', { min: 0, max: 1, step: .05, f: pct }], ['dof', 'Depth of field'], ['bloom', 'Bloom'], ['grain', 'Film grain']
];
export class Gfx {
  /** apply(settings) is called whenever anything changes. */
  constructor(saved, { coarse, force, save, apply }) {
    if (typeof saved?.own?.ao === 'boolean') saved = { ...saved, own: { ...saved.own, ao: saved.own.ao ? 8 : 0 } };   // it used to be on or off
    this.start = coarse ? 'medium' : 'high'; this.forced = !!PRE[force]; this.save = save; this.apply = apply; this.k = 1; this.set = { ...BASE, ...(saved && typeof saved === 'object' ? saved : {}) }; if (this.forced) this.set = { ...this.set, q: force }; if (!PRE[this.set.q] && this.set.q !== 'custom') this.set.q = 'auto'; this.tier = PRE[this.set.q] ? this.set.q : this.start; this.reset(); this.nextT = 0; this.fN = 0; this.fT = 0; this.build();
  }
  reset() { this.k = 1; this.t = 0; this.acc = 0; this.n = 0; this.good = 0; this.rise = -99; this.hold = 0; }
  /** What is in force right now. */
  get v() { const s = this.set, c = s.q === 'custom'; return { ...PRE[c ? 'high' : this.tier], ...BASE, ...(c ? s.own : {}), ...Object.fromEntries(Object.keys(BASE).map(k => [k, s[k]])), dyn: s.q === 'auto' || s.dyn }; }
  /** Device pixels per CSS pixel, before and after the governor. */
  ratio(w = innerWidth, h = innerHeight) { const v = this.v, full = Math.min(devicePixelRatio || 1, 2); return full * (v.res || Math.min(1, Math.sqrt(v.px / (w * h)) / full)); }
  get scale() { return this.ratio() * this.k; }
  change(k, x) {
    const s = this.set; if (k === 'q') { if (x === 'custom') s.own = { ...this.bare(), ...s.own }; s.q = x; this.tier = PRE[x] ? x : this.start; } else if (k in BASE) s[k] = x; else { if (s.q !== 'custom') s.own = this.bare(); s.q = 'custom'; s.own = { ...s.own, [k]: x }; }
    this.reset(); this.forced = false; this.save(s); this.apply(this.v); this.sync();
  }
  bare() { const v = this.v, o = {}; for (const k in PRE.high) if (k !== 'px') o[k] = v[k]; o.res = clamp(Math.round(this.ratio() / Math.min(devicePixelRatio || 1, 2) * 20) / 20, .4, 1); return o; }
  /** True when this animation frame should be skipped to honour the frame rate limit. */
  skip(now) { const c = this.set.cap; if (!c) return false; if (now < this.nextT - 1) return true; const i = 1000 / c; this.nextT = now - this.nextT > i ? now + i : this.nextT + i; return false; }
  frame(dt) {
    this.fN++; this.fT += dt; if (this.fT > .5) { if (this.set.fps) $('fps').textContent = Math.round(this.fN / this.fT) + ' fps'; this.fN = this.fT = 0; }
    if (this.forced || document.hidden || !this.v.dyn) return; this.t += dt; if (this.t < 2.5) return; this.acc += dt; if (++this.n < 45) return; const ms = this.acc / this.n * 1000, want = Math.max(16.7, this.set.cap ? 1000 / this.set.cap : 0), auto = this.set.q === 'auto'; this.acc = this.n = 0; this.hold -= ms * .045; const T = performance.now() / 1000;
    if (ms > want * 1.42) {   // too slow: resolution first, then detail. If we had only just gone up, stay down for a while.
      if (T - this.rise < 5) this.hold = 60; this.good = 0; if (this.k > .72) this.k -= .14; else if (auto && this.tier !== 'low') { this.tier = this.tier === 'high' ? 'medium' : 'low'; this.k = 1; } else if (this.k > .5) this.k -= .1; else return; this.t = 1; this.apply(this.v); this.sync();
    } else if (ms < want * 1.1) { if (this.k < 1 && ++this.good > 5 && this.hold <= 0) { this.k = Math.min(1, this.k + .07); this.good = 0; this.rise = T; this.t = 1; this.apply(this.v); this.sync(); } } else this.good = 0;
  }
  // ------------------------------------------------------------ the panel
  build() {
    const box = $('gRows'); this.el = {}; let set;
    for (const [k, name, o] of ROWS) {
      if (!name) { set = document.createElement('fieldset'); const l = document.createElement('legend'); l.textContent = k; set.append(l); box.append(set); continue; }
      const L = document.createElement('label'), s = document.createElement('span'); s.textContent = name; let e; const out = document.createElement('output');
      if (Array.isArray(o)) { e = document.createElement('select'); for (const [v, t] of o) { const x = document.createElement('option'); x.value = v; x.textContent = t; e.append(x); } e.onchange = () => this.change(k, on(e.value)); }
      else { e = document.createElement('input'); if (o) { e.type = 'range'; e.min = o.min; e.max = o.max; e.step = o.step; e.oninput = () => this.change(k, +e.value); } else { e.type = 'checkbox'; e.onchange = () => this.change(k, e.checked); } }
      e.id = 'g_' + k; L.append(s, ...(o && !Array.isArray(o) ? [out, e] : [e])); set.append(L); this.el[k] = [e, out, o];
    }
    this.sync();
  }
  sync() {
    const v = this.v, w = innerWidth, h = innerHeight, full = Math.min(devicePixelRatio || 1, 2), d = this.scale; v.res = clamp(this.ratio() / full, .4, 1);
    for (const k in this.el) { const [e, out, o] = this.el[k]; if (e.type === 'checkbox') e.checked = !!v[k]; else if (e !== document.activeElement || e.type !== 'range') e.value = v[k]; if (o && !Array.isArray(o)) out.textContent = k === 'res' ? `${Math.round(w * d)} × ${Math.round(h * d)}` : o.f(v[k]); }
    this.el.dyn[0].disabled = this.set.q === 'auto'; $('gNow').textContent = this.set.q === 'auto' ? `Auto is using ${this.tier} settings.` : this.set.q === 'custom' ? 'Your own mix.' : ''; $('fps').hidden = !this.set.fps;
  }
  resetAll() { this.set = { ...BASE }; this.tier = this.start; this.forced = false; this.reset(); this.save(this.set); this.apply(this.v); this.sync(); }
}
