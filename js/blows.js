// Blows that answer each other. The opening cut suits where the other bear is standing, the bear folds round that very cut,
// blades and paws meet when a blow is turned away, and the last cut has an ending of its own.
// Nothing here changes damage, how long a window is open, or when Bluebeary can act again.
import * as THREE from 'three';
import { HERO, FOE, GUARD, SITP, clip, mirror } from './anim.js';
import { clamp, lerp, smooth, angDiff } from './util.js';
import { STANCE, fwd, yawTo, dist } from './game.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), d = V(), M = new THREE.Matrix4(), Z = [0, 0, 0];
const OUT = { ...GUARD, sq: [0], rt: Z, sp: Z }, HOME = { hp: Z, hr: Z, ch: Z, hd: Z, sq: [0], rt: Z }, L = [0];
/** Every ordinary bear answers a blow in kind. Bosses stand their ground, and cubs are too small to do anything but bounce. */
export const suits = (P, e) => !!e && !e.boss && !e.T.small && e.T.style !== 'calm' && e.T.style !== 'tied';
/** Tables the rest of the arms are added to, in answers.js. */
export const OPEN = { needle: { first: 'l1', F: 'nF', B: 'nB', U: 'nU', C: 'nC' } }, PARRY = { needle: ['parryHit', 'parryHitR', 'parryHitT'] }, BIND = {};

// ------------------------------------------------------------------ opening cuts, all with the timing of the first one
Object.assign(HERO, {
  // from a long way off: low, stretched right out, the blade dragged round from behind
  nF: clip(.52, [
    { t: 0, rh: [-.34, .40, -.08], sd: [-.62, -.20, -.76], se: [-.76, 0, .62], lg: L, lh: [.22, .50, .26], hr: [.16, -.46, 0], ch: [.08, -.44, 0], hd: [-.10, .80, 0], hp: [0, -.11, -.02], sq: [-.08], fl: [.03, .04, .16, -.2, .1], fr: [-.04, 0, -.14, .3, -.5] },
    { t: .05, rh: [-.36, .40, -.14], sd: [-.55, -.15, -.82], se: [-.82, 0, .55], hr: [.24, -.62, 0], ch: [.10, -.60, 0], hd: [-.16, 1.1, 0], hp: [0, -.14, .02], sq: [-.12], fl: [.03, .06, .24, -.3, .1] },
    { t: .105, e: 'in', rh: [-.22, .44, .30], sd: [-.72, .02, .69], se: [.69, .1, .72], hr: [.30, -.10, 0], ch: [.14, -.06, 0], hd: [-.22, .14, 0], hp: [0, -.11, .11], sq: [.08], fl: [.03, .01, .30, 0, .1], fr: [-.05, .05, -.22, .7, -.5], lh: [.30, .48, .10] },
    { t: .15, e: 'lin', rh: [.08, .52, .42], sd: [.42, .20, .88], se: [.88, 0, -.42], hr: [.28, .26, 0], ch: [.14, .34, 0], hd: [-.18, -.44, 0], hp: [0, -.10, .14], sq: [.02], fl: [.03, 0, .30, 0, .1] },
    { t: .205, e: 'lin', rh: [.30, .66, .22], sd: [.86, .50, .10], se: [.1, .1, -.98], hr: [.22, .52, 0], ch: [.06, .62, 0], hd: [-.10, -.95, 0], lh: [.40, .42, -.12] },
    { t: .30, e: 'out', rh: [.33, .72, .08], sd: [.72, .62, -.32], se: [-.3, .1, -.95], hr: [.20, .58, 0], ch: [.04, .68, 0], hd: [-.10, -1.02, 0], hp: [0, -.09, .13], sq: [0], fr: [-.05, .02, -.20, .5, -.5] },
    { t: .52, ...OUT }]),
  // somebody is behind: the blade goes round first and wide, and the body comes after it
  nB: clip(.52, [
    { t: 0, rh: [-.34, .52, .02], sd: [-.92, .05, -.38], se: [-.38, 0, .92], lg: L, lh: [.36, .46, .02], hr: [.06, -.30, 0], ch: [0, -.30, 0], hd: [0, .30, 0], hp: [0, -.07, 0], sq: [-.06], fl: [.03, 0, .04, 0, .3], fr: [-.03, .05, -.04, -.1, -.2] },
    { t: .055, rh: [-.38, .55, .02], sd: [-.88, .08, -.46], se: [-.46, 0, .88], hr: [.05, -.50, .08], ch: [0, -.50, .08], hd: [0, .72, 0], sq: [.05] },
    { t: .105, e: 'in', rh: [-.24, .56, .30], sd: [-.62, .04, .78], se: [.78, 0, .62], hr: [.10, -.08, .04], ch: [.06, -.06, 0], hd: [0, .10, 0], hp: [0, -.06, .04], fr: [-.04, .04, .10, -.2, 0], sq: [.02] },
    { t: .15, e: 'lin', rh: [.06, .55, .42], sd: [.40, .02, .92], se: [.92, 0, -.40], hr: [.12, .26, 0], ch: [.10, .32, 0], hd: [0, -.40, 0], hp: [0, -.07, .07], fr: [-.04, 0, .16, 0, 0], sq: [-.05] },
    { t: .205, e: 'lin', rh: [.32, .53, .22], sd: [.97, 0, .22], se: [.22, 0, -.97], hr: [.12, .54, -.04], ch: [.10, .64, -.04], hd: [0, -1.0, 0], lh: [.42, .50, -.06] },
    { t: .30, e: 'out', rh: [.35, .52, .06], sd: [.86, .04, -.50], se: [-.50, 0, -.86], hr: [.10, .62, -.04], ch: [.08, .74, -.04], hd: [0, -1.12, 0], sq: [0], fl: [.03, .012, -.08, .25, .5] },
    { t: .52, ...OUT }]),
  // up out of a dodge: from the floor to over the shoulder
  nU: clip(.52, [
    { t: 0, rh: [-.30, .30, .10], sd: [-.50, -.72, .48], se: [.45, .3, .84], lg: L, lh: [.28, .42, .14], hr: [.20, -.36, 0], ch: [.16, -.34, 0], hd: [-.22, .62, 0], hp: [0, -.14, -.02], sq: [-.12], fl: [.04, 0, .10, 0, .2], fr: [-.05, 0, -.10, 0, -.5] },
    { t: .055, rh: [-.33, .27, -.02], sd: [-.42, -.72, -.55], se: [-.2, -.5, .84], hr: [.24, -.52, 0], ch: [.18, -.50, 0], hd: [-.24, .90, 0], hp: [0, -.16, -.03], sq: [-.16] },
    { t: .105, e: 'in', rh: [-.14, .38, .36], sd: [-.22, -.34, .91], se: [.45, .82, .35], hr: [.12, -.08, 0], ch: [.06, -.06, 0], hd: [-.10, .10, 0], hp: [0, -.07, .06], sq: [.04], fr: [-.04, .04, .10, -.2, 0] },
    { t: .15, e: 'lin', rh: [.06, .66, .42], sd: [.22, .62, .75], se: [.60, .45, -.60], hr: [-.02, .20, 0], ch: [-.08, .24, 0], hd: [.04, -.30, 0], hp: [0, .02, .09], sq: [.12], fr: [-.04, 0, .18, 0, 0] },
    { t: .205, e: 'lin', rh: [.22, .92, .20], sd: [.46, .88, -.12], se: [.50, -.3, -.80], hr: [-.08, .36, 0], ch: [-.18, .42, 0], hd: [.12, -.60, 0], hp: [0, .04, .08], sq: [.10], lh: [.40, .38, .02], fl: [.03, .03, -.10, .5, .4] },
    { t: .30, e: 'out', rh: [.24, .96, .06], sd: [.42, .72, -.55], se: [.4, -.6, -.6], hr: [-.08, .40, 0], ch: [-.20, .46, 0], hd: [.12, -.66, 0], hp: [0, .01, .07], sq: [.02] },
    { t: .52, ...OUT }]),
  // no room at all: a tight cut drawn down across the body on a step back
  nC: clip(.52, [
    { t: 0, rh: [-.20, .72, .12], sd: [-.10, .96, -.26], se: [.3, .3, .9], lg: L, lh: [.08, .60, .28], hr: [-.02, -.16, 0], ch: [-.06, -.20, 0], hd: [.02, .30, 0], hp: [0, -.02, -.05], sq: [.03], fl: [.03, .03, .02, 0, .3], fr: [-.03, 0, -.08, 0, -.3] },
    { t: .055, rh: [-.24, .82, .06], sd: [-.22, .86, -.46], se: [.4, .5, .75], hr: [-.06, -.30, 0], ch: [-.12, -.34, 0], hd: [.05, .55, 0], hp: [0, .01, -.09], sq: [.08], fl: [.03, .04, -.04, 0, .3] },
    { t: .105, e: 'in', rh: [-.14, .74, .28], sd: [-.10, .80, .59], se: [.70, -.45, .5], hr: [.04, -.04, 0], ch: [.02, -.04, 0], hd: [0, .10, 0], hp: [0, -.03, -.05], sq: [0] },
    { t: .15, e: 'lin', rh: [.02, .52, .28], sd: [.30, .28, .91], se: [.72, -.68, -.1], hr: [.12, .22, 0], ch: [.14, .22, 0], hd: [-.02, -.25, 0], hp: [0, -.08, -.03], sq: [-.06], fl: [.03, 0, -.12, .1, .4], lh: [.26, .52, .10] },
    { t: .205, e: 'lin', rh: [.16, .36, .16], sd: [.74, -.34, .58], se: [.3, -.88, -.4], hr: [.14, .40, 0], ch: [.16, .46, 0], hd: [-.04, -.62, 0], lh: [.36, .46, -.04], sq: [-.03] },
    { t: .30, e: 'out', rh: [.20, .32, .08], sd: [.86, -.42, .26], se: [.1, -.88, -.45], hr: [.14, .46, 0], ch: [.16, .52, 0], hd: [-.04, -.70, 0], hp: [0, -.08, -.02], sq: [.01] },
    { t: .52, ...OUT }])
});
/** Which opening cut suits this moment. Later cuts in a string keep their place, unless the next bear is behind. */
export function opening(P, n, t) {
  const O = OPEN[P.stance], second = STANCE[P.stance].chain[1]; if (!O || !(n === O.first || n === second)) return n; const was = P.st, near = !t || t.boss ? 9 : dist(P.pos, t.pos) - t.r, pin = P.stance === 'pin';
  if (O.B && t && Math.abs(angDiff(P.yaw, yawTo(P.pos, t.pos))) > 1.9) return O.B; if (n !== O.first) return n;
  if (O.U && (was === 'step' || was === 'roll')) return O.U; if (O.F && t && near > (pin ? 1.95 : 1.45)) return O.F; return O.C && near < (pin ? .72 : .60) ? O.C : n;
}

// ------------------------------------------------------------------ how a bear answers each cut
const hit = (k, o = {}) => clip(.40, [...k, { t: .40, ...HOME }], o);
const FLAT = [
  { t: 0, hp: [.05, -.03, -.03], hr: [.02, .26, -.05], ch: [.04, .40, -.10], hd: [.06, .62, -.18], rh: [-.30, .60, .24], lh: [.44, .48, -.02], lg: L, sq: [-.10], rt: Z },
  { t: .07, e: 'out', hp: [.10, -.05, -.04], hr: [.08, .52, -.10], ch: [.16, .60, -.16], hd: [.14, .80, -.24], rh: [-.20, .56, .32], lh: [.48, .52, -.10], sq: [.03], fl: [.10, .03, -.02, .2, .4] },
  { t: .18, hp: [.09, -.08, -.03], hr: [.10, .34, -.05], ch: [.20, .34, -.07], hd: [.18, .36, -.08], rh: [-.30, .44, .22], lh: [.42, .42, .04], sq: [-.04], fl: [.13, 0, -.04, 0, .6] }];
Object.assign(FOE, {
  // cut from shoulder to hip: the head goes first, the shoulder is driven down, a foot catches it
  rcA: hit([
    { t: 0, hp: [-.04, -.03, -.04], hr: [.02, -.20, .07], ch: [.10, -.35, .14], hd: [.10, -.55, .20], rh: [-.42, .40, .06], lh: [.34, .66, .14], lg: L, sq: [-.12], rt: Z },
    { t: .07, e: 'out', hp: [-.09, -.06, -.05], hr: [.10, -.42, .12], ch: [.26, -.52, .20], hd: [.30, -.70, .26], rh: [-.46, .34, -.04], lh: [.26, .62, .26], sq: [.03], fr: [-.10, .03, -.04, .2, -.3] },
    { t: .18, hp: [-.08, -.09, -.04], hr: [.10, -.30, .07], ch: [.24, -.30, .09], hd: [.22, -.30, .10], rh: [-.42, .32, .06], lh: [.32, .42, .16], sq: [-.04], fr: [-.13, 0, -.06, 0, -.5] }]),
  rcB: hit(FLAT), rcW: hit(mirror(FLAT)),
  // run through: folds round the point, hangs there, and rocks back as it leaves
  rcC: hit([
    { t: 0, hp: [0, -.02, -.09], hr: [.24, 0, 0], ch: [.36, .06, 0], hd: [-.30, 0, .05], rh: [-.28, .50, .34], lh: [.28, .50, .34], lg: L, sq: [-.10], rt: Z },
    { t: .08, e: 'out', hp: [0, -.05, -.14], hr: [.30, .03, 0], ch: [.46, .08, .03], hd: [.02, .04, .08], rh: [-.24, .48, .42], lh: [.24, .48, .42], sq: [-.03], fl: [.04, 0, .06, -.2, .2] },
    { t: .18, e: 'out', hp: [0, -.05, -.12], hr: [-.12, -.05, 0], ch: [-.14, -.06, 0], hd: [.34, .02, .06], rh: [-.42, .48, .08], lh: [.42, .48, .08], sq: [.05], fr: [-.05, .03, -.14, .3, -.3] }]),
  // cut from below: chin up, on tiptoe, and down on its heels
  rcU: hit([
    { t: 0, hp: [.01, .03, -.03], hr: [-.14, -.14, .05], ch: [-.30, -.18, .08], hd: [-.30, -.20, .10], rh: [-.40, .62, .10], lh: [.42, .68, .06], lg: L, sq: [.14], rt: Z, fl: [.05, .04, .02, .5, .2], fr: [-.05, .03, -.04, .5, -.2] },
    { t: .09, e: 'out', hp: [.02, .07, -.07], hr: [-.20, -.18, .06], ch: [-.38, -.22, .08], hd: [-.42, -.24, .12], rh: [-.46, .76, -.02], lh: [.48, .80, -.04], sq: [.10], fl: [.05, .07, .02, .6, .2], fr: [-.05, .06, -.06, .6, -.2] },
    { t: .21, e: 'in', hp: [0, -.08, -.08], hr: [.08, -.08, 0], ch: [.16, -.06, 0], hd: [.24, -.06, 0], rh: [-.40, .40, .12], lh: [.40, .40, .12], sq: [-.13], fl: [.05, 0, 0, 0, .2], fr: [-.05, 0, -.10, 0, -.3] }])
});
export const REACT = { l1: 'rcA', nC: 'rcA', l2: 'rcB', nF: 'rcW', nB: 'rcW', nU: 'rcU', n3: 'rcC', thrust: 'rcC', n4: 'rcC' };
/** The fold that belongs to this cut, or nothing if it came from the side or from behind. */
export const react = (e, cut, from) => from.stance && suits(from, e) && REACT[cut] && Math.abs(angDiff(e.yaw, yawTo(e.pos, from.pos))) < 1.1 ? REACT[cut] : null;

// ------------------------------------------------------------------ blows turned away
export const REEL = { hp: [.02, -.08, -.08], hr: [.10, .1, .10], ch: [.26, .05, .08], hd: [.36, .15, .22], rh: [-.36, .28, .14], lh: [.36, .30, .16], lg: L, sd: [-.42, -.45, .78], se: [0, -.8, -.45], sq: [-.06], rt: Z, fl: [.05, 0, -.02, 0, .3], fr: [-.05, 0, -.10, 0, -.4] };   // where the plain stagger is half a second in
/** Its own swing carries it on round: s is what the paw or the sword is doing. */
export const swept = (s0, s1, s2) => [
  { t: 0, hp: [0, -.04, .10], hr: [.22, .28, 0], ch: [.22, .38, 0], hd: [-.05, -.4, 0], lh: [.36, .46, -.04], lg: L, sq: [-.06], rt: Z, fr: [-.02, 0, .16, 0, 0], fl: [.03, 0, -.04, 0, .3], ...s0 },
  { t: .09, e: 'exp', hp: [.05, 0, .04], hr: [.02, .62, -.10], ch: [-.10, .60, -.12], hd: [.18, -.5, .10], lh: [.44, .42, -.16], sq: [.10], fl: [.08, .04, .02, -.2, .3], ...s1 },
  { t: .26, e: 'out', hp: [.09, -.08, .03], hr: [.16, .92, -.14], ch: [.16, .66, -.10], hd: [.10, -.70, .12], lh: [.42, .34, -.20], sq: [-.07], fl: [.14, 0, -.04, 0, .9], fr: [-.04, .03, .14, -.2, .3], ...s2 },
  { t: .62, ...REEL }];
const PAW = swept({ rh: [.04, .52, .41] }, { rh: [.24, .86, .24] }, { rh: [.32, .54, .06] });
Object.assign(FOE, {
  prP: clip(.62, PAW), prQ: clip(.62, mirror(PAW.slice(0, -1)).concat({ t: .62, ...REEL })),
  prS: clip(.62, swept({ rh: [.08, .54, .40], sd: [.55, .16, .82], se: [.8, .1, -.55] }, { rh: [.24, .88, .16], sd: [.72, .66, -.22], se: [-.2, .1, -.97] }, { rh: [.34, .60, -.02], sd: [.80, -.10, -.59], se: [-.59, 0, -.80] })),
  // the downward cut is thrown back up the way it came
  prD: clip(.62, [
    { t: 0, rh: [-.16, .42, .36], sd: [-.46, -.25, .85], se: [-.6, -.7, -.4], lh: [.24, .46, .16], lg: L, hr: [.24, -.24, 0], ch: [.18, -.26, 0], hd: [-.10, .44, 0], hp: [0, -.09, .10], sq: [-.08], rt: Z, fl: [.04, 0, .20, 0, .1], fr: [-.04, 0, -.08, 0, -.4] },
    { t: .09, e: 'exp', rh: [-.42, .84, .06], sd: [-.62, .74, -.26], se: [.3, .5, .8], lh: [.42, .56, .06], hr: [-.12, -.46, .10], ch: [-.30, -.44, .12], hd: [.34, .40, .06], hp: [-.05, .02, -.05], sq: [.12], fl: [.05, .05, .08, -.4, .2] },
    { t: .26, e: 'out', rh: [-.47, .72, -.10], sd: [-.70, .30, -.65], lh: [.44, .42, .10], hr: [-.14, -.60, .12], ch: [-.16, -.46, .10], hd: [.22, .50, .12], hp: [-.09, -.07, -.09], sq: [-.06], fl: [.05, 0, .02, 0, .2], fr: [-.13, 0, -.16, 0, -.7] },
    { t: .62, ...REEL }]),
  // the straight punch is beaten down, and the bear goes after it
  prL: clip(.66, [
    { t: 0, hp: [0, -.07, .12], hr: [.30, .10, 0], ch: [.16, .22, 0], hd: [-.16, -.25, 0], rh: [-.04, .55, .50], lh: [.30, .48, 0], lg: L, sq: [.12], rt: Z, fl: [.03, 0, .26, 0, .1], fr: [-.05, .02, -.18, .5, -.6] },
    { t: .09, e: 'exp', hp: [-.02, -.13, .02], hr: [.42, -.10, -.08], ch: [.26, -.10, -.05], hd: [.08, .20, 0], rh: [-.06, .20, .44], lh: [.42, .62, -.14], sq: [-.08] },
    { t: .27, e: 'out', hp: [-.04, -.10, -.02], hr: [.34, -.42, -.10], ch: [.32, -.24, -.05], hd: [-.26, .42, .10], rh: [-.24, .22, .34], lh: [.46, .56, -.02], sq: [.03], fr: [-.08, 0, .24, 0, -.1], fl: [.04, .03, -.12, .5, .3] },
    { t: .46, hp: [.03, -.05, -.02], hr: [.14, -.10, .10], ch: [.22, 0, .08], hd: [.20, .10, .16], rh: [-.40, .40, .16], lh: [.42, .44, .12], sq: [.02], fl: [.07, 0, .06, 0, .4], fr: [-.06, .02, .02, .1, -.3] },
    { t: .66, ...REEL }])
});
/** Each blow: where it comes from (the bear's right, its left, or straight on), the other bear's half, and which way it is thrown (to Bluebeary's left or right, and back). */
export const TURN = { swipe: ['R', 'prP', -1.5, 2.1], swipe2: ['L', 'prQ', 1.5, 2.1], lunge: ['T', 'prL', 3.2, 4.0], cutA: ['R', 'prS', -1.4, 2.6], dash: ['R', 'prS', -1.6, 2.2], cutB: ['L', 'prD', .9, 2.6] };
export const turned = (P, e) => TURN[e.mvN] || null;
/** Bluebeary's half of it, for the weapon in paw. */
export const guardOf = (P, e) => { const q = TURN[e.mvN]; return q && BIND.on?.(P, e) ? BIND[q[0]] : q && (PARRY[P.stance] || PARRY.needle)['RLT'.indexOf(q[0])]; };
/** A boss only gives a little, but it gives in the right direction. */
export function jolt(P, e, name) { const q = TURN[name]; if (!q) return false; e.anim.play(q[1], { fade: .03, speed: 1.25 }); return true; }
/** After the guard has gone: the stagger is the one this parry earned, and it runs on into the ordinary one. */
export function reel(P, e, name) { const q = TURN[name]; if (!q || e.st !== 'broken') return; e.anim.play(q[1], { fade: .03 }); e.bent = true; const y = yawTo(P.pos, e.pos); e.kb.copy(fwd(y, a)).multiplyScalar(q[3]).addScaledVector(fwd(y + Math.PI / 2, b), q[2]); }

/** Where Bluebeary's weapon and whatever the blow is struck with come nearest to each other. Writes one point on each; N keeps which paws hold them, and how thick the bear's end of it is. */
const p1 = V(), p2 = V(), N = { p: 'rh', e: 'rh', r: 0 };
function nearest(P, e, u, v, mv = e.mvN) {
  const E = e.bear, ham = e.T.style === 'hammer', two = P.arm === 'twin', L1 = (LONG[P.arm] || .95) * .86; let w = WITH[mv] || 'R', m = 1e9; if ((w === 'far' || w === 'end') && !e.mal) w = 'LR';
  const try_ = (k, r) => { for (let h = 0; h < (two ? 2 : 1); h++) for (let i = 0; i < 10; i++) { P.bear[h ? 'tipL' : 'tip'](p1, lerp(.20, L1, i / 9)); const q = p1.distanceTo(p2) - r; if (q < m) { m = q; u.copy(p1); v.copy(p2); N.p = h ? 'lh' : 'rh'; N.e = k; N.r = r; } } };
  if (w === 'far' || w === 'end') { const K = w === 'end' ? [-.45, .05] : e.T.edge || (ham ? [.3, .74] : [.2, .84]); for (let j = 0; j < 9; j++) { E.tip(p2, lerp(K[0], K[1], j / 8)); try_('rh', ham && j > 5 ? .13 * E.scale : .02); } }
  else if (w === 'lid') { E.bones.handL.getWorldPosition(p2); try_('lh', .12 * E.scale); } else for (const h of w) { E.bones['hand' + h].getWorldPosition(p2); try_(h === 'L' ? 'lh' : 'rh', .05 * E.scale); }
  return Math.max(0, m);
}
/** The place where a blow is stopped, for the sparks. */
export function where(P, e, o) { P.bear.group.updateMatrixWorld(true); e.bear.group.updateMatrixWorld(true); const l = nearest(P, e, a, b); return o.copy(a).lerp(b, Math.min(.5, .08 / Math.max(l + N.r, .001))); }
const shift = (B, k, w, x) => { M.copy(B.inner.matrixWorld).invert(); const m = M.elements, v = B.pose[k], s = Math.min(1, .26 / Math.max(1e-6, w.length())) * x; v[0] += (m[0] * w.x + m[4] * w.y + m[8] * w.z) * s; v[1] += (m[1] * w.x + m[5] * w.y + m[9] * w.z) * s; v[2] += (m[2] * w.x + m[6] * w.y + m[10] * w.z) * s; };
/** After both bears are posed: for the instant of contact, steel is on steel and a cut is on the body. */
export function late(G) {
  const P = G.player, q = P.met; if (!q) return; const e = q.e, t = P.t; if (P.st !== q.st || (e.dead && q.st !== 'attack') || t < q.t || t > q.t + q.d) { P.met = null; return; }
  const w = 1 - smooth(q.hold || .25, 1, (t - q.t) / q.d); P.bear.group.updateMatrixWorld(true); e.bear.group.updateMatrixWorld(true);
  if (q.st === 'parryHit') { for (let i = 0; i < 3; i++) { if (nearest(P, e, a, b, q.mv) < .02) break; c.subVectors(b, a); const l = c.length(); c.multiplyScalar((l - N.r - .01) / l); const k = e.boss ? .7 : .5; shift(P.bear, N.p, d.copy(c).multiplyScalar(k), w); shift(e.bear, N.e, d.copy(c).multiplyScalar(k - 1), w); P.bear.update(0, G.time); e.bear.update(0, G.time); P.bear.group.updateMatrixWorld(true); e.bear.group.updateMatrixWorld(true); } return; }
  const g = P.bear.pose, y = yawTo(P.pos, e.pos); if (q.g) { if (e.type === 'blade') e.bear.tip(b, .30); else { e.bear.bones.handR.getWorldPosition(b); e.bear.bones.handL.getWorldPosition(a); b.lerp(a, .5); } } else { e.bear.bones[q.low ? 'spine' : 'chest'].getWorldPosition(b); b.addScaledVector(fwd(y, c), -.10 * e.bear.scale); } M.copy(P.bear.inner.matrixWorld).invert(); b.applyMatrix4(M); b.set(b.x - g.rh[0], b.y - g.rh[1], b.z - g.rh[2]); if (b.lengthSq() < .01) return; b.normalize(); const v = g.sd; if (v[0] * b.x + v[1] * b.y + v[2] * b.z < .2) return; for (let i = 0; i < 3; i++) v[i] = lerp(v[i], b.getComponent(i), w * .7); P.bear.update(0, G.time);
}
/** Holds the moment of contact for d seconds of game time, which the freeze on a hit stretches out. */
export const meet = (P, e, st, dur) => { P.met = { e, st, mv: e.mvN, t: P.t - 1e-4, d: dur }; };

// ------------------------------------------------------------------ last cuts
export const SEAT = (t, k = 1) => [   // knees, a wobble, down on the seat
  { t: t + .18 * k, e: 'in', hp: [0, -.21, .03], hr: [.12, 0, 0], ch: [.14, 0, 0], hd: [.18, 0, .05], rh: [-.40, .40, .10], lh: [.40, .40, .10], sq: [-.17], fl: [.05, 0, -.13, .9, .2], fr: [-.05, 0, -.14, .9, -.2], rt: Z },
  { t: t + .40 * k, e: 'out', hp: [0, -.19, .04], hr: [.10, .02, .04], ch: [.24, 0, .03], hd: [.34, .04, .10], rh: [-.33, .24, .16], lh: [.33, .24, .16], sq: [.03] },
  { t: t + .70 * k, e: 'in', ...SITP, rh: [-.42, .38, .06], lh: [.42, .38, .06], hd: [-.12, -.05, -.08], sq: [-.18] }, { t: t + .90 * k, e: 'out', ...SITP, hd: [.32, .08, .08], sq: [.04] }, { t: t + 1.4 * k, ...SITP, hd: [.28, .12, .14], sq: [0] }];
const DROPT = { lg: L, sd: [-.5, -.3, .8], se: [0, -.8, -.4], sp: Z, rt: Z };
Object.assign(FOE, {
  // shoulder to hip: turned half round on its heel, looks at the cut, and down
  feA: clip(1.95, [{ t: 0, ...DROPT, hp: [-.05, -.03, -.04], hr: [.04, -.26, .08], ch: [.14, -.42, .16], hd: [.14, -.6, .22], rh: [-.42, .40, .06], lh: [.34, .66, .14], sq: [-.13], fl: [.04, 0, .02, 0, .2], fr: [-.05, 0, -.08, 0, -.3] },
    { t: .10, e: 'out', hp: [-.11, -.05, -.05], hr: [.12, -.66, .16], ch: [.26, -.64, .22], hd: [.30, -.78, .28], rh: [-.47, .40, -.10], lh: [.20, .62, .30], sq: [.05], fr: [-.14, .03, -.08, .2, -.6] },
    { t: .36, hp: [-.08, -.10, -.04], hr: [.10, -.50, .10], ch: [.34, -.30, .10], hd: [.44, -.20, .14], rh: [-.30, .34, .20], lh: [.10, .46, .30], sq: [-.04], fr: [-.15, 0, -.08, 0, -.7] }, ...SEAT(.50)], { hold: true }),
  // flat: thrown round the other way, arms after it
  feB: clip(1.85, [{ t: 0, ...DROPT, hp: [.05, -.03, -.03], hr: [.02, .30, -.05], ch: [.04, .46, -.10], hd: [.06, .66, -.18], rh: [-.30, .60, .24], lh: [.44, .48, -.02], sq: [-.11], fl: [.04, 0, .02, 0, .2], fr: [-.05, 0, -.08, 0, -.3] },
    { t: .11, e: 'out', hp: [.11, -.02, -.04], hr: [.06, .74, -.14], ch: [.10, .70, -.18], hd: [.06, .60, -.26], rh: [-.10, .66, .40], lh: [.50, .60, -.14], sq: [.07], fl: [.14, .04, -.04, .2, .7] },
    { t: .32, hp: [.09, -.10, -.03], hr: [.16, .50, -.08], ch: [.30, .30, -.08], hd: [.36, .20, -.16], rh: [-.26, .32, .24], lh: [.44, .34, .02], sq: [-.05], fl: [.15, 0, -.04, 0, .8] }, ...SEAT(.42)], { hold: true }),
  // the point: a hiccup, a look down, a long sit
  feC: clip(2.05, [{ t: 0, ...DROPT, hp: [0, -.02, -.10], hr: [.26, 0, 0], ch: [.40, .06, 0], hd: [-.30, 0, .05], rh: [-.26, .50, .36], lh: [.26, .50, .36], sq: [-.12], fl: [.04, 0, .04, 0, .2], fr: [-.05, 0, -.10, 0, -.3] },
    { t: .12, e: 'out', hp: [0, .03, -.12], hr: [-.04, 0, 0], ch: [-.10, 0, 0], hd: [-.12, .02, .05], rh: [-.38, .56, .22], lh: [.38, .56, .22], sq: [.12], fl: [.04, .02, .02, .4, .2], fr: [-.05, .02, -.12, .4, -.3] },
    { t: .34, hp: [0, -.03, -.08], hr: [.06, 0, .02], ch: [.20, 0, .02], hd: [.52, 0, .04], rh: [-.12, .44, .30], lh: [.12, .44, .30], sq: [0], fl: [.04, 0, .02, 0, .2], fr: [-.05, 0, -.10, 0, -.3] },
    { t: .52, hp: [.01, -.04, -.08], hd: [.50, .05, .12] }, ...SEAT(.62)], { hold: true }),
  // from below: right off its feet and flat on its seat, with a bounce
  feU: clip(1.75, [{ t: 0, ...DROPT, hp: [0, .06, -.04], hr: [-.16, -.12, .04], ch: [-.32, -.16, .06], hd: [-.34, -.2, .1], rh: [-.42, .66, .08], lh: [.44, .72, .04], sq: [.14], fl: [.05, .08, .06, .4, .2], fr: [-.05, .07, .02, .4, -.2] },
    { t: .16, e: 'out', hp: [0, .26, -.06], hr: [-.20, -.1, 0], ch: [-.30, -.1, 0], hd: [-.30, -.1, .1], rt: [-.34, 0, 0], rh: [-.50, .82, .02], lh: [.50, .86, .02], sq: [.08], fl: [.06, .30, .18, -.5, .2], fr: [-.06, .28, .20, -.5, -.2] },
    { t: .36, e: 'in', ...SITP, rt: Z, rh: [-.46, .54, .10], lh: [.46, .54, .10], hd: [.24, 0, 0], sq: [-.27] }, { t: .52, e: 'out', ...SITP, hp: [0, -.19, -.02], rh: [-.47, .62, .06], lh: [.47, .62, .06], hd: [-.14, 0, 0], sq: [.12] }, { t: .68, e: 'in', ...SITP, hd: [.30, .1, .1], sq: [-.10] }, { t: .86, e: 'out', ...SITP, hd: [.32, .1, .12], sq: [.03] }, { t: 1.75, ...SITP, hd: [.28, .12, .14], sq: [0] }], { hold: true }),
  // passed at a run: nothing at all, for just long enough, and then everything
  feF: clip(2.25, [{ t: 0, ...DROPT, hp: [-.03, -.02, -.03], hr: [.02, -.10, .02], ch: [.06, -.16, .03], hd: [.04, -.24, .04], rh: [-.36, .44, .18], lh: [.36, .46, .18], sq: [-.05], fl: [.04, 0, .04, 0, .2], fr: [-.05, 0, -.08, 0, -.3] },
    { t: .10, hp: [-.02, -.02, -.03], hr: [.02, -.10, .02], ch: [.06, -.14, .02], hd: [.02, -.18, .03], sq: [0] }, { t: .46, hp: [-.02, -.02, -.03], hr: [.02, -.09, .02], ch: [.06, -.12, .02], hd: [.02, -.14, .03], sq: [0] },
    { t: .56, e: 'exp', hp: [0, .03, -.03], hr: [-.04, 0, 0], ch: [-.14, 0, 0], hd: [-.20, 0, 0], rh: [-.42, .56, .10], lh: [.42, .56, .10], sq: [.11] }, ...SEAT(.68)], { hold: true })
});
export const LAST = { l1: ['feA', 1.0, 1.2], nC: ['feA', 1.6, .9], l2: ['feB', 1.0, -1.4], n3: ['feC', 1.0, 0], thrust: ['feC', 2.0, 0], n4: ['feC', 2.0, 0], nU: ['feU', 3.4, .4], nF: ['feF', 0, 0] };
/** The ending this cut has coming, or nothing: some are sent spinning, as before. */
export function last(e, cut) { const P = e.g.player, q = LAST[cut]; if (!q || e.pr || !suits(P, e) || Math.abs(angDiff(e.yaw, yawTo(e.pos, P.pos))) > 1.1) return null; const y = yawTo(P.pos, e.pos); return { clip: q[0], kb: fwd(y, V()).multiplyScalar(q[1]).addScaledVector(fwd(y + Math.PI / 2, a), q[2]) }; }
/** A long cut that finishes somebody carries on past them, if there is floor to land on. */
export function through(P, e) {
  const G = P.g, y = yawTo(P.pos, e.pos), f = fwd(y, a), s = fwd(y - Math.PI / 2, b), to = e.pos.clone().addScaledVector(f, .78).addScaledVector(s, .48), from = P.pos.clone(), L0 = dist(from, to); if (Math.abs(P.gy - e.gy) > .2) return; G.reach(from, to, P.r); if (dist(from, to) < L0 * .8) return; if (G.foes.some(o => o !== e && !o.dead && dist(o.pos, to) < o.r + P.r + .15)) return;
  P.thru = { from, to, t: P.t, d: .21 };
}
export function pass(P) { const q = P.thru; if (!q) return false; const u = clamp((P.t - q.t) / q.d); const v = (smooth(-.25, 1, u) - .104) / .896; P.pos.x = lerp(q.from.x, q.to.x, v); P.pos.z = lerp(q.from.z, q.to.z, v); P.vel.set(0, 0, 0); if (u >= 1) P.thru = null; return true; }

// ------------------------------------------------------------------ a blow lands when it gets there
const q0 = V(), q1 = V(), o0 = V(), o1 = V();
/** Distance from the stretch a-b to an upright body at p, from its ankles to its brow. */
function reachOf(A, B, p, S) { let m = 1e9; const y0 = p.y + .16 * S, y1 = p.y + .92 * S; for (let i = 0; i <= 10; i++) { const u = i / 10, x = lerp(A.x, B.x, u) - p.x, y = lerp(A.y, B.y, u), z = lerp(A.z, B.z, u) - p.z, h = y < y0 ? y0 - y : y > y1 ? y - y1 : 0; m = Math.min(m, Math.hypot(x, h, z)); } return m; }
/** Has it come within r of the body, now or on the way here from the frame before? */
function swept_(K, i, p, S, r, t) { const k = K[i] ||= { t: -1, a: V(), b: V() }; let hit = false; const n = t - k.t < .05 && t > k.t ? 4 : 1; for (let j = 1; j <= n && !hit; j++) { const u = j / n; o0.copy(q0); o1.copy(q1); if (n > 1) { o0.lerpVectors(k.a, q0, u); o1.lerpVectors(k.b, q1, u); } hit = reachOf(o0, o1, p, S) < r; if (hit) K.back = 1 - (n > 1 ? u : 1); } return hit; }
/** Shows the very instant of contact: the picture stands a frame or so behind the clock, once for each blow. */
export const touchOf = (o, dt) => { const K = o.swK; if (!K || K.back === undefined || o.anim.t < .05) return; o.anim.t = Math.max(0, o.anim.t - (1 + K.back) * dt * (o.anim.speed || 1)); K.back = undefined; };
const keep = (K, i, t) => { const k = K[i]; k.t = t; k.a.copy(q0); k.b.copy(q1); };
/** Struck with the wrong end on purpose: the pearl, the handles, the hilt. */
const NEAR = { pC: -.45, sC: -.25, tC: -.16, nC: -.12 };
const LONG = { twin: .66, snip: .85, pin: 1.28 };
/** Bluebeary's weapon, against one bear. Call note() once a frame after asking about everybody. */
export function arrived(P, e) { const K = P.swK ||= [], S = e.bear.scale; for (let i = 0; i < (P.arm === 'twin' ? 2 : 1); i++) { const f = i ? 'tipL' : 'tip'; P.bear[f](q0, NEAR[P.atkName] || .06); P.bear[f](q1, LONG[P.arm] || .95); if (swept_(K, i, e.pos, S, .27 * S + .07, P.t)) return true; } return false; }
export function note(P) { const K = P.swK ||= []; for (let i = 0; i < (P.arm === 'twin' ? 2 : 1); i++) { const f = i ? 'tipL' : 'tip'; P.bear[f](q0, NEAR[P.atkName] || .06); P.bear[f](q1, LONG[P.arm] || .95); K[i] ||= { t: -1, a: V(), b: V() }; keep(K, i, P.t); } }
/** What each blow is struck with: a paw, both, the far end, the near end. The rest are whole bodies, and land as they always did. */
export const WITH = { swipe: 'R', swipe2: 'L', lunge: 'R', nip: 'LR', slap: 'LR', twirl: 'LR', bash: 'lid', butt: 'end', ladle: 'far', swat: 'far', sweep: 'far', poke: 'far', cutA: 'far', cutB: 'far', dash: 'far', stab: 'far', flurry: 'far', drill: 'far' };
/** A bear's weapon, against Bluebeary. */
export function lands(e, P) {
  let w = WITH[e.mvN]; if (!w) return true; const B = e.bear, S = B.scale, K = e.swK ||= [], ham = e.T.style === 'hammer', p = P.pos, t = e.t; if (w === 'far' && !e.mal) w = 'LR'; let hit = false; const test = (i, r) => { if (swept_(K, i, p, 1, .27 + r, t)) hit = true; keep(K, i, t); };
  if (w === 'far') { const E = e.T.edge || (ham ? [.3, .74] : [.2, .84]); B.tip(q0, E[0]); B.tip(q1, E[1]); test(0, ham ? .20 * S : .07); } else if (w === 'end') { B.tip(q0, -.45); B.tip(q1, .3); test(0, .10); }
  else if (w === 'lid') { B.bones.handL.getWorldPosition(q0); q1.copy(q0); test(0, .34 * S); } else { let i = 0; for (const h of w) { B.bones['hand' + h].getWorldPosition(q0); q1.copy(q0); test(i++, .13 * S); } }
  return hit;
}
