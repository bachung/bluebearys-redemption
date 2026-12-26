// Which way a bear folds when it is hit: the body is thrown where the blow was going, and a foot catches it.
import { angDiff } from './util.js';
import { clip, HERO, FOE, GUARD } from './anim.js';
// ---------------------------------------------------------------- which way a blow folds you
const Z3 = [0, 0, 0];
/** px, pz: which way the body is knocked, seen from inside it (+x its left, +z forward). */
const fold = (px, pz, k, dur, more, end) => {
  const y = px * (pz <= 0 ? .36 : -.36) * k, st = px === 0 ? (pz < 0 ? 'fr' : 'fl') : px > 0 ? 'fl' : 'fr', ot = st === 'fl' ? 'fr' : 'fl', S = st === 'fl' ? 1 : -1, sx = S * .03 + px * .11 * k, sz = pz * .15 * k;
  return clip(dur, [
    { t: 0, hp: [px * .05 * k, -.025, pz * .05 * k], hr: [pz * .20 * k, y * .7, -px * .16 * k], ch: [pz * .33 * k, y, -px * .20 * k], hd: [-pz * .48 * k, y * .5, px * .26 * k], rh: [-.40 - px * .05, .52, .11 - pz * .05], lh: [.40 - px * .05, .52, .11 - pz * .05], lg: [0], sq: [-.10], rt: Z3, ...more },
    { t: .09, e: 'out', hp: [px * .085 * k, -.03, pz * .08 * k], hr: [pz * .27 * k, y * .9, -px * .22 * k], ch: [pz * .40 * k, y * 1.15, -px * .26 * k], hd: [-pz * .52 * k, y * .6, px * .32 * k], rh: [-.42 - px * .10, .58, .10 - pz * .10], lh: [.42 - px * .10, .58, .10 - pz * .10], sq: [.045], [st]: [sx * .6, .05, sz * .6, .2, S * .2], [ot]: [-S * .03, 0, -sz * .3, pz > 0 ? .5 : -.15, -S * .2] },
    { t: .19, e: 'out', hp: [px * .07 * k, -.055, pz * .065 * k], hr: [pz * .16 * k, y * .6, -px * .10 * k], ch: [pz * .20 * k, y * .7, -px * .10 * k], hd: [-pz * .30 * k, y * .3, px * .12 * k], sq: [-.05], [st]: [sx, 0, sz, 0, S * .25], [ot]: [-S * .03, 0, -sz * .3, pz > 0 ? .4 : 0, -S * .2] },
    { t: dur, ...end }]);
};
const HOME = { hp: Z3, hr: Z3, ch: Z3, hd: Z3, sq: [0], rt: Z3 }, OUT = { ...GUARD, sq: [0], rt: Z3, sp: Z3 }, SW = { sd: [-.6, .5, .6], se: [0, -.7, .6] };
for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.sin(a), z = Math.cos(a), px = Math.abs(x) < .01 ? 0 : x, pz = Math.abs(z) < .01 ? 0 : z; FOE['fold' + i] = fold(px, pz, 1.3, .40, {}, HOME); FOE['bend' + i] = fold(px, pz, 1.7, .46, {}, HOME); HERO['fold' + i] = fold(px, pz, 1.3, .42, SW, OUT); }
/** Struck from above: driven down into the floor, then popping back up. */
FOE.foldD = clip(.46, [
  { t: 0, hp: [0, -.12, -.02], hr: [.22, 0, 0], sp: [.14, 0, 0], ch: [.34, 0, 0], hd: [.42, 0, 0], rh: [-.38, .34, .14], lh: [.38, .34, .14], lg: [0], sq: [-.24], rt: Z3, fl: [.06, 0, .03, 0, .4], fr: [-.06, 0, .03, 0, -.4] },
  { t: .11, e: 'out', hp: [0, -.15, -.03], hr: [.28, 0, 0], sp: [.16, 0, 0], ch: [.30, 0, 0], hd: [.30, 0, 0], rh: [-.42, .28, .16], lh: [.42, .28, .16], sq: [-.16] },
  { t: .27, hp: [0, .02, -.03], hr: [-.12, 0, 0], sp: Z3, ch: [-.18, 0, 0], hd: [.10, 0, 0], sq: [.09], rh: [-.40, .52, .10], lh: [.40, .52, .10] }, { t: .46, ...HOME, sp: Z3 }]);
/** Names the clip for a blow travelling along world angle `dir`, cutting to the side `s`. */
export const foldOf = (yaw, dir, s, hard = '') => { const x = Math.sin(dir) + Math.sin(dir + Math.PI / 2) * s * .85, z = Math.cos(dir) + Math.cos(dir + Math.PI / 2) * s * .85, a = angDiff(yaw, Math.atan2(x, z)); return (hard ? 'bend' : 'fold') + ((Math.round(a / (Math.PI / 4)) + 8) % 8); };
