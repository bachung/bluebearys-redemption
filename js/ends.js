// The end of a fight with one bear. A light cut that frees somebody does not simply carry on as if it had missed: Bluebeary finishes the thought,
// and the other bear finishes it too. A spin and a pause, a boot in the tummy, a tap on the nose. Half a second at most, and any button ends it sooner.
import * as THREE from 'three';
import { HERO, FOE, GUARD, STANCE_POSE, clip, mirror } from './anim.js';
import { angDiff, clamp } from './util.js';
import { Player, STANCE, ATK, CUTS, fwd, yawTo, dist } from './game.js';
import { suits } from './blows.js';
import { DOWN, PLOP, touch, pin } from './pairs.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), Z = [0, 0, 0], L = [0], T = [1], PI2 = Math.PI * 2;
const OUT = { ...GUARD, sq: [0], rt: Z, sp: Z }, TO = { ...OUT, ld: STANCE_POSE.twin.ld }, SO = { ...OUT, op: [.10] }, R1 = [0, PI2, 0], H = { hold: true };
const HOME = { hp: Z, hr: Z, ch: Z, hd: Z, sq: [0], rt: Z };

// ------------------------------------------------------------------ Bluebeary's half: each starts where a cut has just landed
/** On round after the blade, once about, and still. */
const TURN = [
  { t: 0, rh: [.05, .50, .38], sd: [.40, .0, .92], se: [.72, -.70, -.1], lg: L, lh: [.34, .46, .02], hr: [.14, .24, 0], ch: [.13, .24, 0], hd: [-.03, -.2, 0], hp: [0, -.07, .06], sq: [-.04], rt: Z, fl: [.03, .01, -.04, .1, .3], fr: [-.02, 0, .16, 0, 0] },
  { t: .07, e: 'lin', rh: [.22, .42, .24], sd: [.90, -.10, .42], hr: [.12, .50, 0], ch: [.10, .50, 0], hd: [-.05, -.5, 0], rt: [0, .7, 0], hp: [0, -.09, .03], fl: [.05, .05, .04, .1, .4] },
  { t: .17, e: 'lin', rh: [.02, .46, .36], sd: [.86, -.05, .50], hr: [.10, .30, .06], ch: [.08, .30, 0], hd: [-.05, .30, 0], rt: [0, 2.9, 0], sq: [.04], fl: [.06, .04, .06, .1, .2], fr: [-.05, 0, -.04, 0, -.2] },
  { t: .28, e: 'lin', rh: [-.32, .42, .20], sd: [-.70, -.20, .68], se: [-.4, -.7, -.5], hr: [.12, 0, 0], ch: [.08, 0, 0], hd: [-.05, .45, 0], rt: [0, 5.2, 0], hp: [0, -.12, .01], fl: [.06, .01, .12, 0, .2], fr: [-.07, .04, -.06, .1, -.4] },
  { t: .38, e: 'out', rh: [-.43, .33, -.02], sd: [-.80, -.42, -.42], se: [-.4, -.4, .8], lh: [.24, .44, .24], hr: [.18, -.22, .05], ch: [.11, -.20, 0], hd: [-.12, .34, 0], rt: R1, hp: [0, -.15, .02], sq: [-.09], fl: [.07, 0, .17, 0, .2], fr: [-.09, 0, -.15, .15, -.6] },
  { t: .60, rh: [-.43, .33, -.03], sd: [-.78, -.46, -.42], hr: [.16, -.22, .05], ch: [.09, -.20, 0], hd: [-.10, .34, 0], rt: R1, hp: [0, -.14, .01], sq: [0], fl: [.07, 0, .17, 0, .2], fr: [-.09, 0, -.15, .15, -.6] }];
const flat = K => K.map(k => { const o = { ...k }; if (k.rh) o.rh = [-k.rh[0] * .9 - .04, ...k.rh.slice(1)]; if (k.sd) o.sd = [-k.sd[0], ...k.sd.slice(1)]; for (const n of ['hr', 'ch', 'hd', 'rt']) if (k[n]) o[n] = [k[n][0], -k[n][1], -k[n][2]]; return o; });   // the same turn the other way about, blade still in the same paw
Object.assign(HERO, {
  // beaten away: both arms go up with it, a step back, and the guard comes home
  bncO: clip(.58, [
    { t: 0, rh: [-.10, .66, .26], sd: [-.10, .92, .38], se: [0, -.4, .9], lg: T, lh: [0, .5, .2], hr: [-.06, .05, 0], ch: [-.12, .05, 0], hd: [.10, 0, 0], hp: [0, -.03, -.05], sq: [-.08], fl: [.04, .02, .06, -.2, .2], fr: [-.03, 0, -.06, 0, -.2] },
    { t: .07, e: 'out', rh: [-.16, .92, .04], sd: [-.22, .62, -.75], se: [.1, .75, .6], hr: [-.20, -.12, .05], ch: [-.32, -.10, .04], hd: [.30, .12, 0], hp: [0, .0, -.12], sq: [.09], fl: [.05, .07, .10, -.5, .2], fr: [-.05, 0, -.18, .1, -.4] },
    { t: .22, rh: [-.18, .84, .06], sd: [-.24, .72, -.65], hr: [-.08, -.12, .03], ch: [-.16, -.10, .03], hd: [.16, .10, 0], hp: [0, -.09, -.10], sq: [-.06], fl: [.05, 0, .02, 0, .3], fr: [-.05, 0, -.20, 0, -.5] },
    { t: .58, ...OUT }]),
  bncW: clip(.54, [
    { t: 0, rh: [-.26, .58, .28], lh: [.26, .60, .28], sd: [-.40, .70, .60], ld: [.40, .70, .60], se: [0, -.6, .7], lg: L, hr: [-.06, 0, 0], ch: [-.12, 0, 0], hd: [.10, 0, 0], hp: [0, -.03, -.05], sq: [-.08], fl: [.04, .02, .06, -.2, .2], fr: [-.03, 0, -.06, 0, -.2] },
    { t: .07, e: 'out', rh: [-.46, .74, -.04], lh: [.46, .76, -.04], sd: [-.72, .62, -.30], ld: [.72, .62, -.30], hr: [-.20, 0, .04], ch: [-.32, 0, .04], hd: [.30, 0, 0], hp: [0, 0, -.12], sq: [.09], fl: [.05, .07, .10, -.5, .2], fr: [-.05, 0, -.18, .1, -.4] },
    { t: .22, rh: [-.42, .64, .02], lh: [.42, .66, .02], hr: [-.06, 0, .03], ch: [-.14, 0, .03], hd: [.16, 0, 0], hp: [0, -.09, -.10], sq: [-.06], fl: [.05, 0, .02, 0, .3], fr: [-.05, 0, -.20, 0, -.5] },
    { t: .54, ...TO }]),
  enT: clip(.92, [...TURN, { t: .92, ...OUT, rt: R1 }], { wrapYaw: true }),
  enR: clip(.92, [...flat(TURN), { t: .92, ...OUT, rt: [0, -PI2, 0] }], { wrapYaw: true }),
  // a boot in the tummy
  enK: clip(.86, [
    { t: 0, rh: [-.04, .46, .36], sd: [.10, .20, .97], se: [.5, -.8, 0], lg: L, lh: [.30, .50, .10], hr: [.12, .10, 0], ch: [.12, .10, 0], hd: [-.03, -.1, 0], hp: [0, -.06, .03], sq: [-.04], rt: Z, fl: [.02, 0, .04, 0, .2], fr: [-.02, 0, .02, 0, 0] },
    { t: .08, rh: [-.36, .54, .02], sd: [-.62, .66, -.42], se: [.4, .5, .75], lh: [.36, .56, .12], hr: [-.12, .16, 0], ch: [-.06, -.10, 0], hd: [.08, 0, 0], hp: [.02, -.05, -.04], sq: [-.08], fr: [.10, .22, .12, -.2, 0], fl: [.02, 0, .0, 0, .4] },
    { t: .15, e: 'exp', rh: [-.40, .52, -.12], sd: [-.70, .56, -.45], lh: [.34, .48, -.02], hr: [-.34, .10, 0], ch: [-.10, .10, 0], hd: [.20, -.1, 0], hp: [.02, -.01, .07], sq: [.08], fr: [.12, .30, .44, -1.0, 0] },
    { t: .22, e: 'out', hr: [-.28, .10, 0], hp: [.02, -.02, .08], fr: [.12, .28, .42, -.9, 0], sq: [.03] },
    { t: .36, rh: [-.42, .36, .06], sd: [-.72, -.42, .54], se: [-.3, -.8, -.4], lh: [.24, .46, .22], hr: [.18, -.14, 0], ch: [.12, -.14, 0], hd: [-.10, .24, 0], hp: [0, -.12, .10], sq: [-.08], fr: [-.02, 0, .24, 0, 0], fl: [.05, 0, -.10, .1, .5] },
    { t: .54, rh: [-.42, .36, .05], hp: [0, -.10, .08], sq: [0], hr: [.16, -.14, 0], fr: [-.02, 0, .23, 0, 0] }, { t: .86, ...OUT }]),
  // out it comes, a look, and one tap on the nose
  enB: clip(.98, [
    { t: 0, rh: [.04, .48, .34], sd: [.40, .0, .92], se: [.7, -.7, -.1], lg: L, lh: [.34, .46, .04], hr: [.12, .10, 0], ch: [.12, .16, 0], hd: [-.03, -.1, 0], hp: [0, -.07, .06], sq: [-.03], rt: Z, fl: [.03, 0, -.06, .1, .3], fr: [-.02, 0, .16, 0, 0] },
    { t: .13, e: 'out', rh: [-.40, .38, -.08], sd: [-.60, -.50, -.62], se: [-.4, -.5, .7], lh: [.30, .60, .10], hr: [.04, -.18, 0], ch: [.0, -.14, 0], hd: [-.02, .30, .10], hp: [0, -.03, -.01], sq: [.04] },
    { t: .25, e: 'in', lh: [.10, .74, .44], hr: [.12, -.24, 0], ch: [.10, -.28, 0], hd: [-.06, .46, .12], hp: [0, -.03, .07], sq: [.05] },
    { t: .29, e: 'lin', lh: [.08, .75, .48] }, { t: .42, e: 'out', lh: [.18, .72, .36], hr: [.06, -.20, 0], ch: [.04, -.22, 0], hd: [-.05, .40, .16], hp: [0, -.04, .03], sq: [0] },
    { t: .60, lh: [.22, .58, .28], rh: [-.41, .36, -.06], hd: [-.04, .32, .14], fl: [.04, 0, -.04, 0, .3], fr: [-.03, 0, .12, 0, -.1] }, { t: .98, ...OUT }]),
  // a shoulder behind it
  enS: clip(.80, [
    { t: 0, rh: [.04, .48, .34], sd: [.40, .0, .92], se: [.7, -.7, -.1], lg: L, lh: [.30, .46, .10], hr: [.12, .20, 0], ch: [.12, .20, 0], hd: [-.03, -.2, 0], hp: [0, -.07, .06], sq: [-.03], rt: Z, fl: [.03, 0, -.06, .1, .3], fr: [-.02, 0, .16, 0, 0] },
    { t: .09, rh: [-.34, .42, -.10], sd: [-.50, -.34, -.80], se: [-.3, -.8, .5], lh: [.16, .52, .24], hr: [.16, -.70, 0], ch: [.10, -.34, 0], hd: [.02, .74, 0], hp: [-.02, -.13, .0], sq: [-.12], fl: [.03, .04, .10, -.1, 0], fr: [-.05, 0, .02, 0, -.6] },
    { t: .16, e: 'exp', hp: [0, -.07, .20], hr: [.24, -.84, -.10], ch: [.10, -.30, 0], hd: [.06, .84, 0], sq: [.07], fl: [.02, 0, .28, 0, -.1], fr: [-.06, .01, -.06, .3, -.7] },
    { t: .30, e: 'out', hp: [0, -.10, .14], hr: [.18, -.60, -.04], hd: [0, .72, 0], sq: [-.03], rh: [-.40, .36, -.08], fr: [-.06, 0, -.02, 0, -.6] },
    { t: .46, hp: [0, -.08, .10], hr: [.14, -.44, 0], hd: [-.04, .60, 0], sq: [0] }, { t: .80, ...OUT }]),
  // back the way it came, upwards, and left hanging there
  enU: clip(.88, [
    { t: 0, rh: [.10, .40, .34], sd: [.60, -.40, .68], se: [.6, -.7, -.3], lg: L, lh: [.32, .44, .06], hr: [.18, .30, 0], ch: [.18, .26, 0], hd: [-.05, -.3, 0], hp: [0, -.11, .06], sq: [-.08], rt: Z, fl: [.03, 0, -.06, .1, .3], fr: [-.02, 0, .16, 0, 0] },
    { t: .07, rh: [.16, .32, .28], sd: [.62, -.66, .42], se: [-.5, .3, .8], hp: [0, -.15, .04], sq: [-.13], hr: [.20, .34, 0] },
    { t: .13, e: 'in', rh: [.0, .52, .42], sd: [.10, .10, .99], se: [-.6, .8, 0], hp: [0, -.05, .08], hr: [.04, .05, 0], ch: [.02, 0, 0], hd: [-.05, .05, 0], sq: [.06] },
    { t: .18, e: 'lin', rh: [-.24, .84, .26], sd: [-.40, .88, .25], se: [-.6, .1, .8], hp: [0, .03, .06], hr: [-.12, -.24, 0], ch: [-.22, -.26, 0], hd: [.10, .42, 0], sq: [.12], fl: [.03, .03, -.08, .4, .4] },
    { t: .28, e: 'out', rh: [-.30, .92, .06], sd: [-.42, .84, -.34], hr: [-.14, -.30, 0], ch: [-.24, -.30, 0], hd: [.12, .52, 0], hp: [0, -.01, .05], sq: [.03], lh: [.34, .40, -.02], fl: [.03, 0, -.10, .2, .4] },
    { t: .52, rh: [-.30, .90, .06], sd: [-.40, .86, -.32], hr: [-.10, -.28, 0], ch: [-.20, -.28, 0], hd: [.10, .48, 0], hp: [0, -.03, .04], sq: [0] }, { t: .88, ...OUT }]),
  // straight down with it, onto one knee, and quite still
  enN: clip(.94, [
    { t: 0, rh: [-.02, .48, .42], sd: [0, -.10, .99], se: [0, -1, -.1], lg: T, lh: [0, .5, .2], hr: [.22, .04, 0], ch: [.18, .04, 0], hd: [-.28, 0, 0], hp: [0, -.09, .08], sq: [-.10], rt: Z, fl: [.04, 0, -.10, .2, .4], fr: [-.03, 0, .18, 0, 0] },
    { t: .12, e: 'in', rh: [-.06, .20, .40], sd: [-.06, -.18, .98], se: [0, -.98, -.18], hp: [0, -.215, .06], hr: [.30, 0, 0], ch: [.22, 0, 0], hd: [-.10, 0, 0], sq: [-.15], fl: [.05, .03, -.20, .9, .3], fr: [-.04, 0, .22, 0, 0] },
    { t: .22, e: 'out', hp: [0, -.20, .06], sq: [.02], hd: [.12, 0, 0], ch: [.26, 0, 0] },
    { t: .56, hp: [0, -.20, .06], hd: [.16, 0, 0], sq: [0], rh: [-.06, .20, .40], fl: [.05, .03, -.20, .9, .3], fr: [-.04, 0, .22, 0, 0] }, { t: .94, ...OUT }]),
  // away with the blade, and a flick to clean it
  enD: clip(.90, [
    { t: 0, rh: [-.10, .48, .36], sd: [-.50, .0, .86], se: [-.7, -.6, -.3], lg: L, lh: [.30, .48, .10], hr: [.12, -.16, 0], ch: [.10, -.20, 0], hd: [-.03, .2, 0], hp: [0, -.07, .06], sq: [-.03], rt: Z, fl: [.03, 0, -.06, .1, .3], fr: [-.02, 0, .14, 0, 0] },
    { t: .13, e: 'out', rh: [-.40, .52, -.02], sd: [-.92, .10, -.38], se: [-.3, -.5, .8], hr: [.06, -.50, 0], ch: [.04, -.50, 0], hd: [0, .80, 0], hp: [0, -.09, -.02], sq: [.02], fr: [-.05, .03, -.04, .1, -.3] },
    { t: .27, rh: [-.24, .80, .16], sd: [-.30, .94, -.10], se: [.2, .1, .95], lh: [.30, .44, .12], hr: [0, -.34, 0], ch: [-.06, -.30, 0], hd: [.03, .54, 0], hp: [0, -.04, -.04], sq: [.05], fr: [-.05, 0, -.14, 0, -.5], fl: [.05, 0, .06, 0, .2] },
    { t: .35, e: 'in', rh: [-.44, .38, .16], sd: [-.56, -.66, .50], se: [-.2, -.6, -.7], hr: [.12, -.40, 0], ch: [.10, -.34, 0], hd: [-.04, .62, 0], hp: [0, -.10, -.02], sq: [-.09] },
    { t: .56, rh: [-.43, .38, .14], hp: [0, -.09, -.02], sq: [0], hd: [-.02, .56, 0] }, { t: .90, ...OUT }]),
  // twin needles: both in, both out, arms wide
  enX: clip(.84, [
    { t: 0, rh: [-.16, .54, .36], lh: [.16, .54, .36], sd: [.10, 0, .99], ld: [-.10, 0, .99], se: [0, -1, 0], lg: L, hr: [.16, 0, 0], ch: [.10, 0, 0], hd: [-.05, 0, 0], hp: [0, -.07, .06], sq: [0], rt: Z, fl: [.04, 0, -.06, .1, .3], fr: [-.04, 0, .16, 0, 0] },
    { t: .08, rh: [.06, .58, .32], lh: [-.06, .50, .34], sd: [.62, .20, .76], ld: [-.62, .20, .76], hr: [.20, 0, 0], ch: [.18, 0, 0], hp: [0, -.12, .04], sq: [-.12] },
    { t: .15, e: 'in', rh: [-.24, .54, .38], lh: [.24, .52, .38], sd: [-.30, .04, .95], ld: [.30, .04, .95], hr: [.06, 0, 0], ch: [0, 0, 0], sq: [.06], hp: [0, -.07, .08] },
    { t: .20, e: 'lin', rh: [-.48, .50, .06], lh: [.48, .50, .06], sd: [-.96, -.06, .24], ld: [.96, -.06, .24], hr: [-.02, 0, 0], ch: [-.14, 0, 0], hd: [.02, 0, 0], sq: [.09] },
    { t: .34, e: 'out', rh: [-.50, .44, -.12], lh: [.50, .44, -.12], sd: [-.86, -.24, -.44], ld: [.86, -.24, -.44], hr: [.10, 0, 0], ch: [-.04, 0, 0], hd: [-.04, 0, 0], hp: [0, -.12, .04], sq: [-.04] },
    { t: .54, rh: [-.49, .43, -.11], lh: [.49, .43, -.11], hp: [0, -.11, .04], sq: [0] }, { t: .84, ...TO }]),
  // scissors: one loose thread, one snip
  enC: clip(.92, [
    { t: 0, rh: [.04, .48, .36], sd: [.40, 0, .92], se: [.92, 0, -.4], lg: T, lh: [-.1, .46, .1], hr: [.12, .24, 0], ch: [.10, .24, 0], hd: [0, -.3, 0], hp: [0, -.08, .07], op: [.10], sq: [0], rt: Z, fl: [.04, 0, -.08, .1, .3], fr: [-.04, 0, .16, 0, 0] },
    { t: .13, rh: [-.20, .52, .18], sd: [.06, .10, .99], se: [.99, 0, -.06], hr: [.08, -.10, 0], ch: [.04, -.10, 0], hd: [-.04, .2, .08], hp: [0, -.10, -.02], op: [.62], sq: [-.08] },
    { t: .22, e: 'in', rh: [-.12, .54, .40], sd: [.10, .02, .99], hr: [.16, .04, 0], ch: [.10, .04, 0], hd: [-.08, -.04, .10], hp: [0, -.07, .08], op: [.60], sq: [.03] },
    { t: .255, e: 'lin', op: [0], sq: [.10], rh: [-.12, .55, .42] },
    { t: .42, e: 'out', rh: [-.26, .56, .20], sd: [-.14, .72, .68], se: [.9, 0, .2], op: [.02], hr: [.06, -.14, 0], ch: [.02, -.14, 0], hd: [-.02, .26, .06], hp: [0, -.06, 0], sq: [0] }, { t: .60, op: [.02], rh: [-.26, .56, .19] }, { t: .92, ...SO }]),
  // hatpin: about face with it, and the pearl to finish
  enP: clip(.92, [
    { t: 0, rh: [-.10, .51, .41], sd: [.04, -.01, 1], se: [0, -1, .1], lg: T, lh: [-.1, .42, .22], hr: [.17, .20, 0], ch: [.10, .20, 0], hd: [-.05, -.36, 0], hp: [0, -.09, .10], sq: [.04], rt: Z, fl: [.04, 0, .24, 0, .1], fr: [-.05, .01, -.16, .4, -.6] },
    { t: .10, rh: [-.22, .60, .14], sd: [-.10, .98, .10], se: [0, -.1, 1], hr: [.04, -.20, 0], ch: [0, -.20, 0], hd: [0, .30, 0], hp: [0, -.06, -.02], sq: [-.06] },
    { t: .18, e: 'in', rh: [-.02, .56, .30], sd: [-.10, .40, -.91], se: [0, .9, .4], hr: [.14, .22, 0], ch: [.10, .24, 0], hd: [-.05, -.34, 0], hp: [0, -.07, .09], sq: [.08] },
    { t: .32, e: 'out', rh: [-.12, .54, .22], sd: [-.24, .90, -.36], hr: [.08, .04, 0], ch: [.04, .06, 0], hd: [-.02, .06, 0], hp: [0, -.06, .04], sq: [0] },
    { t: .50, rh: [-.30, .46, .10], sd: [-.06, .99, .10], se: [0, -.1, 1], hd: [0, .1, 0] }, { t: .92, ...OUT }])
});

// ------------------------------------------------------------------ the other bear's half
const D0 = { lg: L, sd: [-.5, -.3, .8], se: [0, -.8, -.4], sp: Z, rt: Z };
const FOLD = { hp: [0, -.03, -.10], hr: [.22, 0, 0], ch: [.34, .04, 0], hd: [.10, 0, .06], rh: [-.20, .44, .34], lh: [.20, .42, .34], sq: [-.10], fl: [.04, 0, .04, 0, .2], fr: [-.05, 0, -.10, 0, -.3] };
/** Flat on its back, or as near as a bear with that much tummy can manage, and up to a sit. */
const TUMBLE = (t, hop = .10) => [
  { t: t + .07, e: 'exp', hp: [0, hop * .5, -.10], hr: [-.20, 0, 0], ch: [.10, 0, 0], hd: [.10, 0, 0], rh: [-.30, .54, .40], lh: [.30, .54, .40], sq: [.06], fl: [.05, .12, .22, -.7, .2], fr: [-.05, .12, .22, -.7, -.2] },
  { t: t + .24, e: 'lin', hp: [0, hop, -.10], rt: [-.55, 0, 0], hr: [-.10, 0, 0], ch: [0, 0, 0], hd: [-.20, 0, .06], rh: [-.44, .62, .22], lh: [.44, .62, .22], sq: [.08], fl: [.06, .20, .24, -1.0, .2], fr: [-.06, .20, .24, -1.0, -.2] }];
Object.assign(FOE, {
  // beats a cut away: across and up with a paw, or whatever is in it
  repR: clip(.40, [{ t: 0, rh: [.06, .52, .36], sd: [.70, .50, .50], se: [0, 0, 1], hr: [.04, .30, 0], ch: [.02, .30, 0], hd: [0, -.34, 0], hp: [0, -.06, .02], sq: [-.08], fr: [-.04, 0, .08, 0, 0] }, { t: .05, e: 'exp', rh: [-.42, .72, .20], sd: [-.66, .74, .10], hr: [-.02, -.34, 0], ch: [-.10, -.42, 0], hd: [.04, .50, 0], hp: [0, -.02, .06], sq: [.10], fr: [-.05, 0, .16, 0, -.1], lh: [.34, .38, .12] }, { t: .20, rh: [-.42, .68, .16], hr: [.02, -.30, 0], ch: [-.04, -.36, 0], hd: [0, .46, 0], sq: [0] }, { t: .40, ...HOME }]),
  repL: clip(.40, [{ t: 0, lh: [.06, .46, .34], hr: [.04, -.24, 0], ch: [.02, -.26, 0], hd: [0, .28, 0], hp: [0, -.07, 0], sq: [-.09] }, { t: .05, e: 'exp', lh: [.30, .66, .46], hr: [.02, .34, 0], ch: [-.04, .36, 0], hd: [0, -.42, 0], hp: [0, -.02, .10], sq: [.10], fl: [.04, 0, .18, 0, .1] }, { t: .20, lh: [.30, .62, .40], sq: [0] }, { t: .40, ...HOME }]),
  repH: clip(.42, [{ t: 0, rh: [-.10, .44, .30], sd: [.60, .60, .50], se: [0, 0, 1], hr: [.06, .28, 0], ch: [.04, .28, 0], hd: [0, -.32, 0], hp: [0, -.07, 0], sq: [-.09] }, { t: .06, e: 'exp', rh: [-.20, .58, .26], sd: [-.70, .70, .10], hr: [-.02, -.34, 0], ch: [-.08, -.38, 0], hd: [.03, .46, 0], hp: [0, -.02, .06], sq: [.10] }, { t: .21, rh: [-.20, .56, .24], sq: [0] }, { t: .42, ...HOME }]),
  // caught folded, booted off its feet, and down with a bounce
  fkK: clip(1.9, [{ t: 0, ...D0, ...FOLD }, { t: .14, hp: [0, -.06, -.12], ch: [.38, .04, 0], hd: [.24, 0, .08], sq: [-.04] }, ...TUMBLE(.14), ...PLOP(.50).map((k, i) => i ? k : { ...k, rt: Z })], H),
  // sways there with its arms out, not sure whether it is over. A tap settles it
  fkB: clip(2.1, [{ t: 0, ...D0, ...FOLD }, { t: .13, e: 'out', hp: [.02, -.02, -.05], hr: [-.04, 0, .05], ch: [.02, 0, .05], hd: [.10, 0, .12], rh: [-.40, .46, .16], lh: [.40, .48, .16], sq: [.02] }, { t: .27, hp: [-.02, -.03, -.03], hr: [.02, 0, -.05], ch: [.06, 0, -.05], hd: [.02, 0, -.08], sq: [0], fl: [.04, 0, .04, 0, .2], fr: [-.05, 0, -.10, 0, -.3] },
    { t: .33, e: 'exp', hd: [-.46, 0, 0], ch: [-.12, 0, 0], hr: [-.10, 0, 0], hp: [0, -.02, -.07] }, { t: .56, e: 'io', hp: [0, .01, -.10], hr: [-.24, 0, 0], ch: [-.22, 0, 0], hd: [-.44, 0, 0], rh: [-.46, .64, .10], lh: [.46, .66, .10], rt: [-.16, 0, 0], fl: [.05, .05, .08, -.6, .2], fr: [-.05, .05, .02, -.6, -.2] }, ...PLOP(.76).map((k, i) => i ? k : { ...k, rt: Z })], H),
  // cut from behind: a jolt, a look at its own tummy, and down where it stands
  fkZ: clip(2.0, [{ t: 0, ...D0, hp: [0, .0, .09], hr: [-.18, 0, 0], ch: [-.30, .06, 0], hd: [.24, 0, .05], rh: [-.44, .56, -.08], lh: [.44, .58, -.08], sq: [.06], fl: [.04, .02, -.06, .3, .2], fr: [-.05, 0, .10, 0, -.2] }, { t: .16, e: 'out', hp: [0, -.03, .07], hr: [.10, 0, 0], ch: [.16, .04, .03], hd: [.34, .04, .05], rh: [-.24, .40, .30], lh: [.24, .38, .30], sq: [-.03], fl: [.04, 0, .12, 0, .2] }, ...DOWN(.24, .9)], H)
});
for (const k of ['fkK', 'fkB', 'fkZ', 'repR', 'repL', 'repH']) pin(FOE[k]); pin(HERO.enK); pin(HERO.enS);
/** The same ending, held off for t seconds: the bear stands folded round the blow until the second beat arrives. */
const wait = (n, t) => { const k = n + '_' + Math.round(t * 100); if (!FOE[k]) { const K = FOE[n].keys; FOE[k] = clip(FOE[n].dur + t, [{ t: 0, ...D0, ...FOLD }, { t: t * .85, hp: [0, -.06, -.11], ch: [.36, .05, .03], hd: [.22, 0, .08], sq: [-.05] }, ...K.map(q => ({ ...q, t: q.t + t, e: q.t ? q.e : 'exp' })).map((q, i) => i ? q : { ...q, t: t + .05 })], H); pin(FOE[k]); } return k; };

// ------------------------------------------------------------------ which goes with which
/** e: how the bear goes. at: the second beat, if there is one. d: how near for it, kb: the push it gives, side: and sideways. snd, fx: what is heard and seen. on: what touches what. */
const WAYS = {
  turn: { h: 'enT', e: 'feF', kb: 0, trail: [0, .36] }, turnR: { h: 'enR', e: 'feF', kb: 0, trail: [0, .36] },
  kick: { h: 'enK', e: 'fkK', at: .15, d: .72, kb: 5.2, snd: 'flump', on: [{ t: [.10, .145, .19, .25], w: 'h', k: 'fr', to: ['e', 'spine', 0, .02, .13] }], lone: true },
  tap: { h: 'enB', e: 'fkB', at: .275, d: .66, kb: .7, snd: 'pop', on: [{ t: [.20, .26, .30, .36], w: 'h', k: 'lh', to: ['e', 'head', 0, .10, .20] }], lone: true },
  bump: { h: 'enS', e: wait('feB', .10), at: .15, d: .50, kb: 3.4, snd: 'thud' },
  up: { h: 'enU', e: wait('feU', .10), at: .145, d: .74, kb: 2.6, snd: 'cut', cut: 1, trail: [.06, .24] },
  knee: { h: 'enN', e: 'feD', kb: 1.7, trail: [0, .14] },
  flick: { h: 'enD', e: 'feA', kb: .9, side: 1.0, trail: [0, .14] },
  cross: { h: 'enX', e: wait('feJ', .11), at: .175, d: .70, kb: 1.4, snd: 'cut', cut: 1, trail: [.10, .26] },
  snip: { h: 'enC', e: wait('feC', .20), at: .25, d: .82, kb: .8, snd: 'snip', cut: 1 },
  pearl: { h: 'enP', e: wait('feP', .12), at: .175, d: .86, kb: 2.4, snd: 'thud' }
};
/** For each weapon: after a cut to one side, to the other, and straight down or in. */
const SETS = {
  needle: [['turn', 'kick', 'up', 'tap'], ['turnR', 'flick', 'bump', 'kick'], ['knee', 'tap', 'kick', 'flick']],
  thimble: [['turn', 'kick', 'bump'], ['turnR', 'bump', 'kick'], ['knee', 'kick', 'bump']],
  ribbon: [['turn', 'up', 'kick'], ['turnR', 'flick', 'kick'], ['knee', 'turn', 'up']],
  twin: [['cross', 'kick', 'turn'], ['cross', 'kick', 'turnR'], ['cross', 'kick', 'turn']],
  snip: [['snip', 'kick', 'turn'], ['snip', 'kick', 'turnR'], ['snip', 'knee', 'kick']],
  pin: [['pearl', 'kick', 'turn'], ['pearl', 'kick', 'turnR'], ['pearl', 'kick', 'turn']]
};
const S = Player.prototype, was = [];
/** Called as a light cut frees a bear. */
S.ending_ = function (e) {
  const G = this.g; if (e.boss || e.pr || this.thru || this.end_ || G.sf || this.atk.heavy) return; const s = CUTS[this.atkName]?.[0] || 0, behind = Math.abs(angDiff(e.yaw0 ?? e.yaw, yawTo(e.pos, this.pos))) > 1.75, fit = suits(this, e) && !e.T.small && Math.abs(e.gy - this.gy) < .15;
  const near = G.foes.some(f => f !== e && !f.dead && !f.calm && dist(f.pos, this.pos) < 3.2), L_ = (SETS[this.arm === 'katana' ? this.stance : this.arm] || SETS.needle)[s > 0 ? 0 : s < 0 ? 1 : 2].filter(k => { const w = WAYS[k]; return !(near && w.at > .2) && (fit || !w.d) && !(behind && w.d); });
  const list = L_.length ? L_ : [s < 0 ? 'turnR' : 'turn'], fresh = list.filter(k => !was.includes(k)), k = (fresh.length ? fresh : list)[Math.random() * (fresh.length || list.length) | 0]; was.push(k); if (was.length > 2) was.shift(); this.end_ = { k, e, behind, s };
};
/** The next frame: anyone else in the way of the same cut has been hit, and Bluebeary carries on into the finish. */
S.flourish = function () {
  const G = this.g, q = this.end_, w = WAYS[q.k], e = q.e, A = this.atk; this.swing(A.reach, A.arc, f => this.strike(f, A), false); this.end_ = null; if (this.st !== 'attack' || e.pr) return;
  const y = yawTo(this.pos, e.pos), n = q.behind ? 'fkZ' : w.e; q.w = w; q.y = y; q.hit = !w.at; this.fin_ = q; this.comboT = .55; this.met = null; this.set('fin', w.h, { fade: .05 }); this.inv = Math.max(this.inv, .12); this.shown = true;
  e.anim.play(n, { fade: .04 }); if (q.behind) e.yaw = y; e.kb.copy(fwd(y, a)).multiplyScalar(q.behind ? 1.2 : w.at ? .15 : w.kb); if (w.side) e.kb.addScaledVector(fwd(y + Math.PI / 2, b), (q.s || 1) * w.side);
};
/** Every frame of it. Returns how bright the blade's trail is. */
S.finish = function (dt, want) {
  const G = this.g, q = this.fin_, w = q.w, e = q.e, t = this.t, c_ = HERO[w.h]; const d = dist(this.pos, e.pos);
  if (w.d && t < w.at + .02 && !q.hit) { const k = clamp((d - w.d * (.5 + .5 * e.bear.scale)) / Math.max(.03, w.at - t), -2, 5), f = fwd(yawTo(this.pos, e.pos), a); this.vel.set(f.x * k, 0, f.z * k); this.face(yawTo(this.pos, e.pos), 24, dt); } else this.move(0, 0, dt, 14);
  if (!q.hit && t >= w.at) {
    q.hit = true; e.kb.copy(fwd(q.y, a)).multiplyScalar(w.kb); c.copy(e.pos).lift((q.k === 'tap' ? .80 : .52) * e.bear.scale).addScaledVector(fwd(q.y, b), -e.r * .9); const D = fwd(q.y, b).setY(.3);
    G.fx.star(c, q.k === 'tap' ? .45 : .75, w.cut ? STANCE[this.stance].tr.map(x => x * 1.6) : [2.4, 2.0, 1.5], .11); G.fx.fluff(c, D, 9); if (w.cut) { G.fx.sparks(c, D, 12, STANCE[this.stance].tr.map(x => x * 1.8), 6); e.wound?.(q.k === 'up' ? 't2' : 'l2', STANCE[this.stance].tr); G.audio.blow({ arm: this.stance, w: 1, n: 0, down: false, big: 1, pos: c }); } else if (w.snd !== 'cut') G.audio.play(w.snd, w.snd === 'pop' ? .8 : 1, c);
    e.bear.impact(Math.sin(q.y), Math.cos(q.y), 1.0); this.vibK = e.vibK = .014; G.hold(.05); G.shake(q.k === 'tap' ? .05 : .16); G.input.rumble(.4, 70, .6);
  }
  if (t >= c_.dur - .02) this.set('free'); else if (want && t > Math.max(.24, (w.at || 0) + .10)) { this.set('free'); this.anim.play(null, { fade: .16 }); }
  return w.trail && t > w.trail[0] && t < w.trail[1] ? 1.2 : 0;
};
/** After both are posed: the boot is on the tummy, the paw is on the nose. */
S.ended = function () { const q = this.fin_; if (this.st !== 'fin') { this.fin_ = null; return; } if (q.w.on && this.t < q.w.on[0].t[3]) touch(q.w.on, this.t, this, q.e, this.g.time); };
