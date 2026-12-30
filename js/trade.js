// Give and take. For a third of a second at a time the two bears share a blow: a thrust carries one back and the other walks it there,
// a blow turned aside takes its owner past, blades lock before they part, and walls, crates and other bears get in the way.
// It never holds Bluebeary: the moment another button counts, the exchange lets go.
import * as THREE from 'three';
import { HERO, FOE, GUARD, clip } from './anim.js';
import { clamp, lerp, smooth, angDiff } from './util.js';
import { Game, Player, Foe, fwd, yawTo, dist, CUTS } from './game.js';
import { Hero } from './hero.js';
import { Dyed } from './foes2.js';
import { TURN, REEL, PARRY, BIND, suits, turned, guardOf, where, meet, reel, jolt } from './blows.js';
import { touch, apart } from './pairs.js';
import { collide } from './world.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), UP = new THREE.Vector3(0, 1, 0), Z = [0, 0, 0], L = [0];
const OUT = { ...GUARD, sq: [0], rt: Z, sp: Z }, HOME = { hp: Z, hr: Z, ch: Z, hd: Z, sq: [0], rt: Z };
/** The needle, against the bears that stand up to it: brawlers and duelists. */
const mine = (P, e) => P.arm === 'katana' && P.stance === 'needle' && (e.type === 'brawler' || e.type === 'blade') && suits(P, e);
const front = (P, e, k = 1.1) => Math.abs(angDiff(e.yaw, yawTo(e.pos, P.pos))) < k;
const late = (keys, at, by) => keys.map(k => k.t >= at ? { ...k, t: +(k.t + by).toFixed(3) } : k);

// ------------------------------------------------------------------ Bluebeary's halves
const T4 = HERO.thrust.keys.slice(0, 4), HIT = HERO.parryHit.keys, HITR = HERO.parryHitR.keys, HITT = HERO.parryHitT.keys;
/** Lean on it for a breath, then throw it off with the free paw behind the blade. */
const press = (K, fling) => { const k0 = K[0], n = late(K.slice(1), 0, .055); return [k0, { t: .055, e: 'out', hp: [k0.hp[0], k0.hp[1] - .035, k0.hp[2] + .10], hr: [k0.hr[0] + .16, k0.hr[1], k0.hr[2]], ch: [k0.ch[0] + .18, k0.ch[1], k0.ch[2]], hd: [k0.hd[0] - .10, k0.hd[1], k0.hd[2]], sq: [-.10] }, { ...n[0], ...fling }, ...n.slice(1)]; };
Object.assign(HERO, {
  // run it home, walk it back, then a paw on the chest and the needle out again
  drive: clip(.74, [...T4,
    { t: .315, e: 'out', hp: [0, -.11, .17], hr: [.32, .06, 0], ch: [.16, .08, 0], hd: [-.14, -.10, 0], rh: [-.12, .52, .46], lh: [.14, .56, .42], sd: [0, 0, 1], sq: [.02], fl: [.02, 0, .22, 0, .1], fr: [-.05, .05, .02, -.1, -.2] },
    { t: .365, e: 'in', hp: [0, -.08, .15], hr: [.22, -.30, 0], ch: [.08, -.34, 0], hd: [-.10, .55, 0], rh: [-.35, .47, .04], lh: [.08, .59, .54], sd: [.02, -.02, 1], sq: [.08], fl: [.03, 0, .04, .1, .3], fr: [-.05, 0, .22, 0, 0] },
    { t: .46, e: 'out', hp: [0, -.08, .10], hr: [.17, -.46, 0], ch: [.05, -.46, 0], hd: [-.08, .82, 0], rh: [-.39, .40, -.12], lh: [.13, .57, .44], sd: [-.34, -.30, .89], sq: [0], fr: [-.05, 0, .20, 0, 0], fl: [.04, 0, -.04, .1, .4] },
    { t: .74, ...OUT }]),
  // into a raised guard: shoulder behind it, and off it goes
  grind: clip(.74, [...T4,
    { t: .33, e: 'out', hp: [0, -.12, .16], hr: [.34, .16, 0], ch: [.20, .20, 0], hd: [-.20, -.28, 0], rh: [-.06, .52, .43], lh: [.08, .56, .34], sd: [0, .04, 1], sq: [-.05] },
    { t: .39, e: 'exp', hp: [0, -.03, .08], hr: [.08, .34, 0], ch: [-.04, .40, 0], hd: [-.04, -.60, 0], rh: [.02, .72, .34], lh: [.36, .50, -.02], sd: [.42, .62, .66], se: [.6, -.7, .3], sq: [.09] },
    { t: .52, e: 'out', hp: [0, -.05, .04], hr: [.08, .28, 0], ch: [0, .32, 0], hd: [-.03, -.48, 0], rh: [.02, .66, .28], sd: [.46, .62, .60], sq: [0] },
    { t: .74, ...OUT }]),
  biR: clip(.62, press(HIT, { lh: [.10, .62, .47], ch: [.02, -.52, 0], hp: [0, -.03, .10] })),
  biL: clip(.64, press(HITR, { lh: [.20, .60, .42], ch: [.02, .40, 0], hp: [0, -.02, .10] })),
  biT: clip(.64, press(HITT, { lh: [.22, .66, .36] })),
  // turned aside: the needle gives, rides the blow across, and Bluebeary is no longer where it was going
  tuR: clip(.50, [
    { t: 0, rh: [-.14, .56, .26], lh: [.22, .60, .22], lg: L, sd: [.78, .58, .10], se: [-.1, 0, .99], hp: [0, -.07, -.05], hr: [-.04, .20, 0], ch: [-.12, .14, 0], hd: [.08, -.14, 0], sq: [-.09], fl: [.05, 0, -.06, 0, .4], fr: [-.03, 0, .10, 0, -.1] },
    { t: .055, e: 'out', rh: [-.20, .60, .20], sd: [.62, .72, .30], hp: [.05, -.11, -.05], hr: [-.02, .02, -.05], ch: [-.10, -.04, -.04], hd: [.06, .04, 0], fl: [.11, .05, .02, -.1, .4], sq: [-.05] },
    { t: .15, e: 'lin', rh: [-.38, .58, .20], sd: [-.52, .50, .70], se: [.7, -.2, .6], lh: [.34, .56, .14], hp: [.10, -.07, .02], hr: [.10, -.46, -.05], ch: [.06, -.46, -.05], hd: [-.04, .78, 0], fl: [.16, 0, .08, 0, .2], fr: [-.02, .02, -.02, .1, -.4], sq: [.05] },
    { t: .25, e: 'out', rh: [-.42, .48, .10], sd: [-.80, .22, .56], hp: [.08, -.07, .03], hr: [.10, -.56, -.04], ch: [.08, -.52, -.04], hd: [-.04, .92, 0], fr: [.0, 0, -.08, 0, -.6], sq: [0] },
    { t: .50, ...OUT }]),
  tuL: clip(.50, [
    { t: 0, rh: [-.10, .56, .26], lh: [.28, .52, .16], lg: L, sd: [-.62, .76, .16], se: [.1, 0, .99], hp: [0, -.07, -.05], hr: [-.04, -.20, 0], ch: [-.12, -.14, 0], hd: [.08, .20, 0], sq: [-.09], fl: [.05, 0, .10, 0, .3], fr: [-.03, 0, -.08, 0, -.4] },
    { t: .055, e: 'out', rh: [-.02, .62, .26], sd: [-.30, .88, .36], hp: [-.05, -.11, -.05], hr: [-.02, 0, .05], ch: [-.10, .04, .04], hd: [.06, 0, 0], fr: [-.11, .05, 0, -.1, -.4], sq: [-.05] },
    { t: .15, e: 'lin', rh: [.16, .58, .30], sd: [.62, .48, .62], se: [-.6, .1, .8], lh: [.40, .46, -.02], hp: [-.10, -.07, .02], hr: [.10, .44, .05], ch: [.06, .46, .05], hd: [-.04, -.74, 0], fr: [-.16, 0, .08, 0, -.2], fl: [.02, .02, -.04, .1, .4], sq: [.05] },
    { t: .25, e: 'out', rh: [.20, .46, .20], sd: [.84, .16, .52], hp: [-.08, -.07, .03], hr: [.10, .54, .04], ch: [.08, .54, .04], hd: [-.04, -.90, 0], sq: [0] },
    { t: .50, ...OUT }]),
  tuT: clip(.50, [
    { t: 0, rh: [-.10, .60, .28], lh: [.10, .64, .24], lg: L, sd: [.30, .60, .74], se: [0, -.8, .6], hp: [0, -.06, -.05], hr: [-.02, .1, 0], ch: [-.10, .1, 0], hd: [.05, -.15, 0], sq: [-.09], fl: [.04, 0, .08, 0, .2], fr: [-.04, 0, -.10, 0, -.4] },
    { t: .07, e: 'out', rh: [-.24, .54, .30], sd: [-.16, .20, .97], hp: [.07, -.08, -.02], hr: [.04, -.34, .05], ch: [.02, -.22, .04], hd: [0, .52, 0], lh: [.26, .66, .16], fl: [.14, .04, .04, 0, .1], sq: [-.02] },
    { t: .16, e: 'lin', rh: [-.38, .48, .12], sd: [-.58, -.10, .80], se: [-.3, -.9, -.3], hp: [.12, -.08, .03], hr: [.10, -.82, .06], ch: [.10, -.50, .05], hd: [-.06, 1.12, -.05], lh: [.32, .70, .06], fl: [.17, 0, .06, 0, 0], fr: [-.02, .02, -.14, .3, -.9], sq: [.04] },
    { t: .27, e: 'out', rh: [-.40, .44, .08], sd: [-.66, -.16, .73], hr: [.10, -.86, .05], hd: [-.06, 1.18, 0], sq: [0] },
    { t: .50, ...OUT }])
});
Object.assign(BIND, { R: 'biR', L: 'biL', T: 'biT', on: mine });

// ------------------------------------------------------------------ the other bear's halves
const SAD = { rh: [-.30, .38, .22], lh: [.30, .40, .22] };
/** A cut on an open bear: the same fold, but it does not spring straight back. It staggers on, still turned the way it was thrown, until the next one finds it there. */
const long = (n, sway, back) => [...FOE[n].keys.slice(0, 3), { t: .33, e: 'out', ...sway }, { t: .50, ...back }, { t: .70, ...REEL }];
Object.assign(FOE, {
  rxA: clip(.70, long('rcA', { hp: [-.12, -.09, -.08], hr: [.10, -.36, .12], ch: [.24, -.26, .12], hd: [.30, -.12, .16], rh: [-.42, .28, .08], lh: [.30, .32, .20], sq: [.01], fr: [-.16, 0, -.10, 0, -.6], fl: [-.02, .03, .02, .1, .1] }, { hp: [-.07, -.08, -.08], hr: [.10, -.20, .10], ch: [.26, -.12, .10], hd: [.34, 0, .18], fl: [.02, 0, .06, 0, .2] })),
  rxB: clip(.70, long('rcB', { hp: [.13, -.09, -.06], hr: [.10, .40, -.12], ch: [.24, .30, -.12], hd: [.28, .16, -.14], rh: [-.28, .32, .22], lh: [.44, .32, .04], sq: [.01], fl: [.17, 0, -.06, 0, .7], fr: [.02, .03, .0, .1, -.1] }, { hp: [.08, -.08, -.07], hr: [.10, .24, -.08], ch: [.26, .14, -.08], hd: [.34, .04, -.10], fr: [-.02, 0, .06, 0, -.2] })),
  rxW: clip(.70, long('rcW', { hp: [-.13, -.09, -.06], hr: [.10, -.40, .12], ch: [.24, -.30, .12], hd: [.28, -.16, .14], rh: [-.44, .32, .04], lh: [.28, .32, .22], sq: [.01], fr: [-.17, 0, -.06, 0, -.7], fl: [-.02, .03, .0, .1, .1] }, { hp: [-.08, -.08, -.07], hr: [.10, -.24, .08], ch: [.26, -.14, .08], hd: [.34, -.04, .10], fl: [.02, 0, .06, 0, .2] })),
  rxC: clip(.70, long('rcC', { hp: [0, -.07, -.13], hr: [.14, .06, .02], ch: [.32, .05, .03], hd: [.36, .04, .05], rh: [-.12, .40, .32], lh: [.12, .38, .32], sq: [-.03], fr: [-.05, 0, -.20, 0, -.4], fl: [.05, .03, -.06, .2, .2] }, { hp: [.02, -.08, -.10], hr: [.12, .08, .06], ch: [.30, .05, .06], hd: [.36, .10, .14], ...SAD, fl: [.05, 0, -.10, 0, .3] })),
  rxU: clip(.70, long('rcU', { hp: [0, -.06, -.12], hr: [-.02, -.12, .04], ch: [.02, -.10, .05], hd: [.10, -.06, .08], rh: [-.44, .44, .06], lh: [.44, .46, .06], sq: [-.02], fr: [-.05, 0, -.20, 0, -.4], fl: [.05, .04, -.04, .2, .2] }, { hp: [.01, -.08, -.10], hr: [.10, 0, .06], ch: [.24, 0, .06], hd: [.34, .06, .14], ...SAD, fl: [.05, 0, -.10, 0, .3] })),
  // run through and walked backwards on its heels, both paws round the blade; shoved off it; a long stagger
  driE: clip(.86, [
    { t: 0, hp: [0, .01, -.10], hr: [.12, 0, 0], ch: [.22, .06, 0], hd: [-.24, 0, .05], rh: [-.24, .50, .30], lh: [.24, .50, .30], lg: L, sq: [-.10], rt: Z, fl: [.05, 0, .06, -.1, .2], fr: [-.05, 0, -.02, 0, -.2] },
    { t: .07, e: 'out', hp: [0, .01, -.17], hr: [.16, .03, 0], ch: [.27, .06, .03], hd: [-.10, .02, .06], rh: [-.13, .43, .33], lh: [.12, .41, .31], sq: [0], fl: [.06, .02, .13, -.42, .2], fr: [-.06, .01, .07, -.36, -.2] },
    { t: .145, hp: [0, 0, -.18], hr: [.15, .02, 0], ch: [.27, .04, .02], hd: [.04, .02, .06], fl: [.06, .02, .12, -.40, .2], fr: [-.06, .02, .10, -.38, -.2] },
    { t: .20, e: 'exp', hp: [0, .02, -.14], hr: [-.24, .10, 0], ch: [-.34, .10, 0], hd: [.40, .04, .06], rh: [-.36, .62, .30], lh: [.34, .66, .30], sq: [.09], fl: [.06, .06, .10, -.4, .2], fr: [-.06, 0, -.14, .1, -.3] },
    { t: .34, e: 'out', hp: [.02, -.07, -.12], hr: [-.06, .06, .05], ch: [-.04, .05, .05], hd: [.28, .06, .10], rh: [-.44, .48, .08], lh: [.44, .50, .08], sq: [-.05], fl: [.05, 0, -.18, 0, .3], fr: [-.06, .04, -.10, .2, -.4] },
    { t: .50, hp: [-.02, -.10, -.10], hr: [.18, -.05, -.05], ch: [.34, -.04, -.05], hd: [.30, -.05, -.10], rh: [-.10, .38, .30], lh: [.12, .36, .30], sq: [-.03], fl: [.05, .01, -.10, 0, .3], fr: [-.06, 0, -.22, 0, -.5] },
    { t: .86, ...REEL }]),
  // the guard holds, just: elbows in, heels ploughing, and a push to get it off
  griE: clip(.50, [
    { t: 0, hp: [0, -.07, -.09], hr: [-.10, .04, 0], ch: [-.12, .05, 0], hd: [.18, 0, .03], sq: [-.13], fl: [.06, 0, .10, 0, .2], fr: [-.05, 0, -.10, 0, -.4] },
    { t: .10, e: 'out', hp: [0, -.12, -.10], hr: [.20, .04, 0], ch: [.22, .05, 0], hd: [-.12, 0, .03], sq: [-.09], fl: [.07, .01, .20, -.35, .2], fr: [-.06, 0, -.08, .15, -.4] },
    { t: .18, e: 'exp', hp: [0, .0, -.09], hr: [-.16, .02, 0], ch: [-.20, .04, 0], hd: [.24, 0, 0], sq: [.07], fl: [.06, .03, .08, -.2, .2], fr: [-.05, 0, -.16, 0, -.4] },
    { t: .50, ...HOME, fl: [.03, 0, .06, 0, .2], fr: [-.03, 0, -.06, 0, -.3] }]),
  // light cuts on a raised guard, each from its own side; arms and feet carry on
  blA: clip(.32, [{ t: 0, hp: [-.05, -.06, -.05], hr: [-.04, -.16, .08], ch: [-.06, -.24, .10], hd: [.14, .12, -.08], sq: [-.12] }, { t: .09, e: 'out', hp: [-.07, -.07, -.06], hr: [-.04, -.20, .09], ch: [-.04, -.26, .11], hd: [.12, .16, -.08], sq: [-.03] }, { t: .32, ...HOME }]),
  blB: clip(.32, [{ t: 0, hp: [.06, -.05, -.05], hr: [-.04, .20, -.06], ch: [-.06, .30, -.08], hd: [.12, -.18, .08], sq: [-.10] }, { t: .09, e: 'out', hp: [.08, -.06, -.06], hr: [-.04, .24, -.07], ch: [-.04, .32, -.09], hd: [.10, -.22, .08], sq: [-.03] }, { t: .32, ...HOME }]),
  blC: clip(.32, [{ t: 0, hp: [0, -.06, -.11], hr: [-.18, .04, 0], ch: [-.24, .05, 0], hd: [.30, 0, .03], sq: [-.10] }, { t: .09, e: 'out', hp: [0, -.06, -.13], hr: [-.16, .04, 0], ch: [-.20, .05, 0], hd: [.24, 0, .03], sq: [0] }, { t: .32, ...HOME }]),
  // enough of that: struck, and straight out of there on the same breath
  hopH: clip(.55, [
    { t: 0, hp: [0, -.05, -.08], hr: [.10, .16, 0], ch: [.26, .22, -.04], hd: [.10, .18, -.08], rh: [-.26, .50, .30], lh: [.32, .48, .24], lg: L, sq: [-.13] }, { t: .12, e: 'out', hp: [0, .06, -.05], sq: [.12], hr: [-.16, .06, 0], ch: [-.10, .10, 0], hd: [.10, .06, 0], fl: [.04, .10, .10, -.4, .1], fr: [-.04, .13, .06, -.3, -.1] },
    { t: .40, hp: [0, .04, 0], sq: [.02], fl: [.04, .06, .05, -.2, .1], fr: [-.04, .06, .02, -.2, -.1] }, { t: .45, e: 'lin', hp: [0, -.09, 0], sq: [-.13], fl: [.04, 0, .05, 0, .1], fr: [-.04, 0, .02, 0, -.1] }, { t: .55, hp: [0, -.02, 0], sq: [0], hr: Z, ch: Z, hd: Z }]),
  // backwards into something that does not move
  wall: clip(.62, [
    { t: 0, hp: [0, 0, -.10], hr: [-.14, 0, 0], ch: [-.20, 0, 0], hd: [-.34, 0, .06], rh: [-.48, .54, -.12], lh: [.48, .54, -.12], lg: L, sq: [-.16], rt: Z, fl: [.06, .02, .12, -.3, .3], fr: [-.06, .02, .08, -.3, -.3] },
    { t: .08, e: 'out', hp: [0, -.03, -.08], hr: [-.06, 0, 0], ch: [-.06, 0, 0], hd: [.10, 0, .08], rh: [-.46, .60, .02], lh: [.46, .60, .02], sq: [.07] },
    { t: .22, hp: [0, -.08, .04], hr: [.24, .04, .05], ch: [.34, .04, .05], hd: [.36, .05, .10], rh: [-.30, .34, .28], lh: [.30, .36, .28], sq: [-.05], fl: [.05, 0, .18, 0, .1], fr: [-.06, .02, -.04, .2, -.4] },
    { t: .62, ...REEL }]),
  // somebody just backed into you
  jog: clip(.40, [{ t: 0, hp: [0, -.03, -.05], hr: [-.12, .10, .05], ch: [-.16, .12, .05], hd: [.20, .10, .08], rh: [-.42, .56, .10], lh: [.42, .58, .10], lg: L, sq: [-.10] }, { t: .12, e: 'out', hp: [0, -.04, -.08], hr: [-.14, .12, .06], ch: [-.12, .10, .05], hd: [.14, .16, .06], rh: [-.44, .50, .12], lh: [.44, .52, .12], sq: [.03] }, { t: .40, ...HOME }])
});
/** What a light cut does to a bear that is wide open, and to one with its guard up. */
const LONG = { rcA: 'rxA', rcB: 'rxB', rcW: 'rxW', rcC: 'rxC', rcU: 'rxU' }, RING = { l1: 'blA', nC: 'blA', nF: 'blB', nB: 'blB', l2: 'blB', n3: 'blC', thrust: 'blC', n4: 'blC', nU: 'blC' };
/** Its blow held for a breath, then thrown: made from the stagger that parry has always earned. */
const held = n => { const k = 'bi_' + n; if (!FOE[k]) { const K = FOE[n].keys, k0 = K[0], hp = k0.hp || Z, ch = k0.ch || Z; FOE[k] = clip(FOE[n].dur + .055, [k0, { t: .055, e: 'out', hp: [hp[0], hp[1] - .03, hp[2] - .07], ch: [ch[0] - .16, ch[1], ch[2]], sq: [-.13] }, ...late(K.slice(1), 0, .055)]); } return k; };
/** Its blow led past: the same swing, but nothing is broken. It teeters on one foot, ends up doubled over with a paw on its knee and its weapon trailing, and looks round for you before it finds its feet. */
const past = n => { const k = 'tu_' + n; if (!FOE[k]) { const K = FOE[n].keys, q = .50 / FOE[n].dur; FOE[k] = clip(1.35, [...K.slice(0, -1).map(x => ({ ...x, t: x.t * q })).filter(x => x.t < .40),
  { t: .50, hp: [.05, -.05, .06], hr: [.18, .30, -.22], ch: [.26, .24, -.18], hd: [.02, -.10, .24], rh: [-.46, .66, -.08], lh: [.44, .62, .12], sd: [-.62, .42, -.66], se: [0, .4, .9], sq: [.02], rt: Z, fl: [.05, 0, .10, 0, .2], fr: [-.10, .12, -.08, .5, -.5] },
  { t: .74, hp: [-.04, -.13, .04], hr: [.30, .44, .08], ch: [.44, .30, .08], hd: [.20, -.16, -.12], rh: [-.46, .28, -.10], lh: [.24, .24, .22], sd: [-.62, -.22, -.75], se: [0, -.9, .3], sq: [-.10], fl: [.09, 0, .10, 0, .3], fr: [-.08, 0, -.12, 0, -.5] },
  { t: 1.04, hp: [.02, -.11, .03], hr: [.26, .36, -.03], ch: [.38, .26, -.03], hd: [.02, -.34, .06], rh: [-.45, .29, -.08], lh: [.25, .26, .21], sd: [-.64, -.18, -.74], sq: [-.06] },
  { t: 1.35, ...HOME, rh: [-.30, .40, .22], lh: [.30, .42, .22] }]); } return k; };

// ------------------------------------------------------------------ the exchange itself
/** d.go: when the two come apart, by Bluebeary's clock. d.on: what stays on what until then. */
const EX = {
  drive: { go: .345, on: [{ t: [.27, .32, .37, .42], w: 'h', k: 'lh', to: ['e', 'chest', .03, -.06, .20] }], wait: .45 },
  grind: { go: .37, wait: .35 }, bind: { go: .055, wait: 0 }
};
const start = (P, e, k) => { if (P.tr) part(P); P.palm = null; const d = EX[k], v = e.kb.clone(); e.kb.multiplyScalar(d.wait); P.tr = { e, k, d, st: P.st, clip: P.anim.name, v, est: e.st, n: P.hitSet }; };
/** Whatever happens next, the other bear gets the rest of the push it was owed. */
function part(P) {
  const q = P.tr; if (!q) return; P.tr = null; const e = q.e, G = P.g; if (e.dead || e.pr || e.st !== q.est) return; e.kb.copy(q.v).multiplyScalar(q.k === 'drive' ? .72 : q.k === 'bind' ? 1 : .75); e.thr = .5;
  if (q.k !== 'bind') { G.fx.dust(e.pos, 4, .6); if (q.k === 'drive') { a.copy(e.pos).lift(.55 * e.bear.scale); G.fx.fluff(a, fwd(yawTo(e.pos, P.pos), b).setY(.3), 7); } } else { G.fx.dust(P.pos, 4, .6); G.fx.dust(e.pos, 5, .7); }
}
/** Room to take a step forward without walking off anything. */
const floor = (P, f, l) => { const F = P.g.field; return !F || !P.g.story || Math.abs(F.ground(P.pos.x + f.x * l, P.pos.z + f.z * l, P.gy + .4) - P.gy) < .2; };

const hurt = Dyed.prototype.hurt;
Dyed.prototype.hurt = function (d, from, o = {}) {
  const P = this.g.player, st = this.st, n = this.anim.name, r = hurt.call(this, d, from, o); if (!r || this.dead || from !== P || P.st !== 'attack' || !o.clip || o.pair) return r; if (Math.hypot(this.kb.x, this.kb.z) > 1.4) this.thr = .5;
  if (!mine(P, this)) return r; const fr = front(P, this);
  if (this.st === 'blk') { if (this.repT !== this.g.time) this.anim.play(o.heavy ? 'griE' : fr && RING[o.clip] || 'blk', { fade: .02 }); return r; }
  if (r !== 'hit' || !fr) return r; const cut = o.clip === 'thrust';
  if (this.st === 'hop') { this.anim.play('hopH', { fade: .03 }); return r; }
  if (this.st === 'broken' || this.st === 'flinch') { const w = cut ? 'driE' : (this.st === 'broken' || (this.offT || 0) > this.g.time) && LONG[this.anim.name]; if (w) { this.anim.play(w, { fade: n && st === 'broken' ? .045 : .03 }); if (!cut) { const s = CUTS[o.clip]?.[0] || 0; this.kb.addScaledVector(fwd(yawTo(P.pos, this.pos) + Math.PI / 2, a), s * .7); } } }
  return r;
};
const strike = Hero.prototype.strike;
Hero.prototype.strike = function (e, A) {
  strike.call(this, e, A); if (this.st !== 'attack' || e.dead || !mine(this, e) || this.hitSet.size > 1) return; const at = this.anim.t;
  if (e.st === 'blk') { if (A.heavy) { this.anim.play('grind', { at, fade: .04 }); start(this, e, 'grind'); meet(this, e, 'attack', .15); this.met.g = true; this.met.hold = .8; } else { meet(this, e, 'attack', .06); this.met.g = true; } return; }
  if (e.anim.name !== 'driE') return; this.anim.play('drive', { at, fade: .04 }); start(this, e, 'drive'); meet(this, e, 'attack', .13); this.met.hold = .7; this.met.low = true;
  const f = fwd(this.yaw, a); if (floor(this, f, .45)) this.kb.addScaledVector(f, 1.3);
};

// ------------------------------------------------------------------ the ordinary parry
/** A little late, but not too late: the blow goes by. No harm done, the bear overswings, and there is time for one cut. Its guard is only cracked, not broken. */
Player.prototype.deflect = function (foe, away, src, knock) {
  const G = this.g, met = foe && turned(this, foe), q = met && TURN[foe.mvN][0]; this.set('parryHit', met && this.stance === 'needle' && this.arm === 'katana' ? 'tu' + q : met ? guardOf(this, foe) : 'parryHit', { fade: .02 });
  this.inv = Math.max(this.inv, .30); this.gain(7); this.guardT = 9; this.thread = Math.min(100, this.thread + 4); this.vibK = .008; this.bear.impact(away.x, away.z, knock ? .7 : .4); if (foe) { foe.vibK = .012; foe.bear.impact(-away.x, -away.z, .7); }
  const s = q === 'L' ? -1 : 1, y = yawTo(this.pos, src); this.kb.copy(away).multiplyScalar(knock ? 2.6 : .7); fwd(y + Math.PI / 2, c); if (met && floor(this, a.copy(c).multiplyScalar(s), .3)) this.kb.addScaledVector(c, s * 1.5);
  this.bear.tip(a, .4); const p = met ? where(this, foe, V()).clone() : a.clone(); if (met) { meet(this, foe, 'parryHit', .10); this.met.hold = .45; }
  G.audio.play('block', .95); G.fx.star(p, .34, [1.2, 1.15, 1.1], .10); G.fx.sparks(p, fwd(y - s * Math.PI / 2, b).setY(.35), 9, [1.7, 1.5, 1.2], 5); G.fx.dust(this.pos, 3, .5); G.stop(.05); G.shake(.14); G.cam.punch?.(-2.5); G.input.rumble(.5, 80, .7); G.stats.turns = (G.stats.turns || 0) + 1; G.hud.teach('turn'); return 'turn';
};
const hit = Dyed.prototype.strike;
Dyed.prototype.strike = function (dt) {
  const was = this.res, n = this.mvN; hit.call(this, dt); const P = this.g.player; if (this.dead || this.pr) return;
  if (this.res === 'parry' && this.res !== was && this.st === 'broken' && P.st === 'parryHit' && mine(P, this) && TURN[n]) { const at = this.anim.t; this.anim.play(held(TURN[n][1]), { at, fade: .02 }); this.bent = true; start(P, this, 'bind'); meet(P, this, 'parryHit', .085); P.met.mv = n; P.met.hold = .62; }
  if (this.res === 'turn' && was !== 'turn') this.led(P, n);
};
/** Its blow has been led aside. */
Foe.prototype.led = function (P, n) {
  const G = this.g, m = this.mv, dir = yawTo(P.pos, this.pos), q = TURN[n]; G.actT = G.time; this.gd = this.boss ? this.gd - 40 : this.crack ? 0 : this.gd - this.gdM * G.D.crk; this.gdT = 2.4; this.barT = 4; this.gdP = .35; if (!this.boss && this.gd > 0) { this.crack = true; G.audio.play('crack', 1, this.pos); G.fx.shards(a.copy(this.pos).lift(.62 * this.bear.scale), fwd(dir, b).setY(.6), 6); }
  if (this.gd <= 0) { this.shatter(dir); if (q && !this.boss) reel(P, this, n); return; }
  if (this.boss) { if (m?.flow) { this.hitP = false; this.res = null; this.flowT = m.flow; } else { this.set('blk', 'flinch', { fade: .03, speed: 1.1 }); this.opnT = G.time + .7; jolt(P, this, n); this.cool = Math.max(this.cool, .35); } return; }
  this.y = 0; this.air = false; this.set('flinch', past(q ? q[1] : 'flinch'), { fade: .03 }); this.streak = this.offN = 0; this.opnT = this.offT = G.time + G.D.led; this.ledT = G.time + 1.6; this.cool = Math.max(this.cool, .5); G.rest(1.25);
  const s = q ? (q[0] === 'L' ? 1 : -1) : 0; this.kb.copy(fwd(dir, a)).multiplyScalar(q?.[0] === 'T' ? -1.4 : .5).addScaledVector(fwd(dir + Math.PI / 2, b), s * (q?.[0] === 'T' ? 1.8 : 1.7));
};

// ------------------------------------------------------------------ the room joins in
/** Is there something just behind, the way it is being thrown? Returns it, or true for the edge of the arena. Knee-high things count: nobody floats up onto a pincushion backwards. */
function stopped(e, x, z) {
  const F = e.g.field, r = e.r + .10, p = e.pos, X = p.x + x * r, Y = p.z + z * r;
  if (F && e.g.story) { for (const o of F.near(X, Y)) { if (o.off || o.bare || o.y0 > p.y + .8 || o.y1 < p.y + .15) continue; const t = F.top(o, X, Y, .03); if (t !== null && t > p.y + .15) return o; } return null; }
  a.set(p.x + x * .10, p.y, p.z + z * .10); const u = a.x, v = a.z; collide(a, e.r); return (u - a.x) * x + (v - a.z) * z > .05;
}
function thrown(e, dt) {
  const G = e.g, v = Math.hypot(e.kb.x, e.kb.z); if (G.player.tr?.e !== e) e.thr -= dt; if (e.dead || e.pr || v < 1.1 || e.y > .5) return; const x = e.kb.x / v, z = e.kb.z / v, S = e.bear.scale;
  const o = stopped(e, x, z), q = G.player.tr; if (o && q?.e === e && q.k !== 'bind') { e.kb.multiplyScalar(.2); G.player.kb.multiplyScalar(.3); if (o.loose) G.shove(o.loose, x, z, .6); return; }   // held against it until the shove
  if (o) {   // a wall, a crate, the leg of a table
    if (o.loose) G.shove(o.loose, x, z, 1.1);
    e.thr = 0; const back = Math.cos(angDiff(e.yaw, Math.atan2(x, z))) < -.45; a.set(e.pos.x + x * e.r, e.pos.y + .5 * S, e.pos.z + z * e.r); if (o.loose) e.kb.multiplyScalar(.35); else e.kb.set(-x * .45, 0, -z * .45); e.bear.impact(-x, -z, 1.1); e.vibK = .012; G.fx.dust(b.copy(e.pos).setX(a.x).setZ(a.z), 9, .9); G.fx.fluff(a, c.set(-x, .5, -z), 5); G.audio.play('thud', .9, e.pos); G.shake(.12); G.input.rumble(.3, 60, .3); G.stats.walls = (G.stats.walls || 0) + 1;
    if (back && !e.boss && !e.T.small && (e.st === 'broken' || e.st === 'flinch')) { e.anim.play('wall', { fade: .03 }); if (e.st === 'broken') e.bent = true; } return;
  }
  if (v > 1.5) for (const o of G.foes) {   // or somebody who was only standing there
    if (o === e || o.dead || o.boss || o.pr || o.calm || o.y > .3 || Math.abs(o.gy - e.gy) > .5 || dist(o.pos, e.pos) > (o.r + e.r) * 1.15 + .07 || Math.abs(angDiff(Math.atan2(x, z), yawTo(e.pos, o.pos))) > 1.15) continue;
    e.thr = 0; const busy = o.st !== 'stalk'; o.kb.x += x * (busy ? .5 : 1.7); o.kb.z += z * (busy ? .5 : 1.7); o.bear.impact(x, z, .8); if (!busy && !o.anim.clip && !o.T.small) o.anim.play('jog', { fade: .04 }); e.kb.multiplyScalar(.45); G.audio.play('thud', .5, o.pos); G.fx.dust(o.pos, 4, .6); G.fx.fluff(a.copy(e.pos).lerp(o.pos, .5).lift(.5), UP, 4); G.stats.bumps = (G.stats.bumps || 0) + 1; return;
  }
}
/** Once a step, after both bears have been posed. */
Game.prototype.trade = function (dt) {
  const P = this.player, q = P.tr || P.palm; for (const e of this.foes) if (e.thr > 0) thrown(e, dt); if (!q) return;
  const e = q.e, same = P.st === q.st && P.anim.name === q.clip && P.hitSet === q.n && !e.dead && !e.pr && e.st === q.est; if (!same) { P.palm = null; return part(P); }
  if (!e.boss) apart(P, e);
  if (P.tr && P.t >= q.d.go) { part(P); P.palm = q.d.on ? q : null; } if (q.d.on) { touch(q.d.on, P.t, P, e, this.time); if (P.t > q.d.on[0].t[3]) P.palm = null; }
};
