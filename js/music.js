// The band. Every place has a tune of its own, and what is going on decides who plays it: strolling, sneaking, a fight, a boss, a rest by the sewing kit.
// A tune is a few bars of notes and chords. A cue says which tune, how fast, in which key and on what. Cues change on the beat, one fading under the other,
// and each one remembers how far it got, so walking back into a room carries on with the next verse and does not start the first one again.
const D3 = 146.83, R = Math.random, SC = { min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], maj: [0, 2, 4, 5, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], phr: [0, 1, 3, 5, 7, 8, 10] };
/** A step of the scale, counted from 1, as semitones: 8 is an octave up, 7# is sharpened, 5- is an octave down. */
const deg = (q, sc) => { const m = /^(\d+)([#b]?)(-*)/.exec(q), n = m[1] - 1; return SC[sc][n % 7] + 12 * (n / 7 | 0) + (m[2] === '#' ? 1 : m[2] ? -1 : 0) - 12 * m[3].length; };
/** Bars of 'step:length' in sixteenths. A dot is a rest. */
const tune = (s, sc) => s.trim().split('|').map(b => { let t = 0; const o = {}; for (const w of b.trim().split(/\s+/)) { const [n, l] = w.split(':'); if (n !== '.') o[t] = [deg(n, sc), +l, n]; t += +l; } return o; });
/** Chords, one a bar. M makes the third a major one. */
const chords = (s, sc) => s.trim().split(/\s+/).map(q => { const r = deg(q, sc), n = parseInt(q) - 1, u = k => SC[sc][(n + k) % 7] + 12 * ((n + k) / 7 | 0) - SC[sc][n % 7] - 12 * (n / 7 | 0), t = q.includes('M') ? 4 : u(2), f = Math.max(7, u(4)); return [r, r + t, r + f, r + 12, r + 12 + t, r + 12 + f]; });
const T = (sc, a, ca, b, cb, n = 16) => ({ sc, n, A: tune(a, sc), a: chords(ca, sc), B: b ? tune(b, sc) : null, b: cb ? chords(cb, sc) : null });
const TUNE = {
  // the one from the title screen, and a second verse for it
  home: T('min', '8:3 10:3 12:2 11:2 10:2 8:4|7:3 8:3 10:2 8:4 5:4|6:3 8:3 10:2 9:2 8:2 6:4|5:2 6:2 8:4 9:8|10:3 12:3 14:2 13:2 12:2 10:4|10:3 9:3 8:2 7:4 8:4|7:3 9:3 11:2 10:2 9:2 7:4|5:3 7#:3 9:2 7#:8', '1 1 6- 6- 3 3 7- 5-M',
    '10:6 9:2 8:8|9:6 8:2 7:8|8:4 5:4 8:4 10:4|12:12 .:4|13:6 12:2 10:8|11:6 10:2 9:8|9:4 8:4 7#:4 5:4|7#:12 .:4', '6- 7- 1 1 6- 7- 5-M 5-M'),
  garden: T('maj', '5:2 6:2 8:4 5:2 3:2 5:4|9:3 8:3 7:2 5:8|8:2 9:2 10:4 8:2 6:2 8:4|6:3 8:3 6:2 4:8|5:2 6:2 8:4 10:2 9:2 8:4|9:3 10:3 9:2 7:8|8:3 6:3 4:2 6:4 8:4|7:4 9:4 5:8', '1 5- 6- 4- 1 5- 4- 5-',
    '8:6 10:2 8:8|9:6 11:2 9:8|10:4 9:2 7:2 5:8|8:4 10:4 8:8|11:4 10:2 8:2 6:8|9:4 11:4 9:4 7:4|8:12 .:4|.:16', '4- 5- 3 6- 4- 5- 1 1'),
  wash: T('dor', '5:2 8:2 10:2 8:2 5:4|6:4 8:4 4:4|5:2 8:2 10:2 12:2 10:4|11:6 8:6|10:4 9:2 7:2 5:4|9:4 7:2 4:2 7:4|8:4 5:4 3:4|5:12', '1 4- 1 4- 3 7- 1 5-',
    '8:6 6:6|10:6 8:6|9:4 11:4 9:4|8:12|11:6 13:6|12:6 10:6|9:2 8:2 7:2 4:2 7:4|5:6 .:6', '4- 1 7- 1 4- 1 7- 5-', 12),
  cook: T('min', '.:2 5:2 4#:2 5:2 8:4 5:4|3:2 2:2 1:2 3:2 1:8|8:2 7:2 8:2 11:2 8:4 .:4|6:2 5:2 4:2 6:2 4:8|9:2 8:2 7#:2 9:2 5:4 .:4|7#:2 5:2 4:2 2:2 5:8|8:3 5:3 3:2 5:3 3:3 1:2|1:8 .:8', '1 1 4- 4- 5-M 5-M 1 1',
    '11:4 10:2 9:2 8:8|6:3 8:3 11:2 8:8|10:4 9:2 8:2 5:8|3:3 5:3 8:2 5:8|9:4 7#:4 5:4 7#:4|8:2 7#:2 5:2 5:2 4:2 2:2 .:4|1:4 3:4 5:4 8:4|8:6 .:10', '4- 4- 1 1 5-M 5-M 1 1'),
  rail: T('mix', '5:2 5:1 5:1 8:4 9:2 10:2 8:4|10:3 9:3 8:2 5:8|9:2 9:1 9:1 11:4 9:2 7:2 4:4|7:3 9:3 7:2 4:8|8:3 10:3 11:2 10:2 8:2 6:4|6:3 8:3 6:2 4:8|5:2 6:2 8:4 10:4 9:4|8:12 .:4', '1 1 7- 7- 4- 4- 1 1',
    '11:8 13:4 11:4|10:8 12:4 10:4|9:8 11:4 9:4|8:12 .:4|11:8 10:4 8:4|10:8 8:4 5:4|9:4 7:4 9:8|8:16', '4- 1 7- 4- 4- 1 7- 1'),
  attic: T('lyd', '5:8 7:4 9:4|6:8 4:8|5:8 10:4 9:4|9:12 .:4|10:8 8:4 6:4|7:8 5:8|4:4 6:4 9:8|5:16', '1 2 1 2 6- 3 2 1'),
  yule: T('maj', '5:4 8:4 9:4|10:8 8:4|11:4 10:4 8:4|9:12|12:4 10:4 8:4|13:4 12:2 10:2 8:4|9:4 7:4 9:4|8:12', '1 6- 4- 5- 1 6- 5- 1',
    '11:8 13:4|12:8 9:4|10:8 12:4|8:8 10:4|11:4 10:4 11:4|9:4 11:4 9:4|8:12|.:12', '4- 5- 3 6- 4- 5- 1 1', 12),
  snow: T('min', '8:8 12:8|10:12 .:4|12:8 10:8|9:12 .:4|8:4 10:4 12:8|13:8 10:8|11:8 8:4 13:4|12:16', '1 6- 3 7- 1 6- 4- 5-'),
  fair: T('min', '5:4 8:4 10:4|10:4 9:2 8:2 5:4|7#:4 9:4 11:4|11:4 10:2 9:2 7#:4|9:4 11:4 12:4|12:4 11:2 10:2 9:4|8:4 10:4 5:4|8:8 .:4', '1 1 5-M 5-M 5-M 5-M 1 1',
    '11:4 13:4 11:4|8:12|10:4 12:4 10:4|8:12|9:4 7#:4 9:4|12:4 11:4 9:4|8:4 5:4 3:4|1:12', '4- 4- 1 1 5-M 5-M 1 1', 12),
  yard: T('phr', '5:6 6:2 5:8|6:8 4:8|5:6 6:2 8:8|6:12 .:4|8:6 9:2 8:8|9:6 8:2 6:8|7:8 4:8|5:16', '1 2 1 2 1 2 7- 1'),
  field: T('min', '5:12 7:4|8:16|8:4 10:4 12:8|10:12 .:4|12:8 10:4 8:4|7:12 .:4|8:4 7:4 4:8|5:16', '1 1 6- 6- 3 7- 4- 1',
    '12:10 14:2 15:4|14:16|11:4 12:4 14:8|11:16|12:4 10:4 8:8|10:6 8:6 .:4|7:4 8:4 9:8|8:16', '1 3 7- 4- 1 6- 7- 1'),
  wood: T('dor', '5:6 8:6|9:8 8:4|10:6 9:2 8:4|5:12|4:6 6:6|8:8 6:4|5:4 3:4 4:4|5:12', '1 4- 1 5- 4- 7- 3 1',
    '12:8 10:4|11:6 9:6|10:8 8:4|9:12|8:6 10:6|11:4 10:4 8:4|9:4 7:4 4:4|5:12', '3 7- 1 5- 3 4- 7- 1', 12),
  fields: T('mix', '8:3 9:1 10:2 8:2 5:4 .:4|6:3 8:1 8:2 6:2 5:8|8:3 9:1 10:2 12:2 11:4 10:4|9:12 .:4|12:3 12:1 10:2 12:2 11:4 9:4|10:3 10:1 8:2 10:2 9:4 5:4|6:2 8:2 9:2 10:2 9:4 7:4|8:12 .:4', '1 4- 1 7- 4- 1 7- 1',
    '11:4 13:4 11:4 10:4|12:8 8:8|11:4 13:4 12:4 10:4|9:16|11:4 13:4 14:4 13:4|12:4 10:4 8:8|9:4 8:4 7:4 4:4|8:12 .:4', '4- 1 4- 7- 4- 1 7- 1'),
  shore: T('maj', '5:4 8:4 10:4|12:8 10:4|11:4 10:4 8:4|9:8 5:4|6:4 8:4 10:4|11:6 10:2 8:4|7:4 8:4 9:4|8:12', '1 1 4- 5- 6- 4- 5- 1',
    '10:6 12:6|15:8 12:4|13:4 12:4 10:4|9:12|10:6 12:6|13:4 11:4 8:4|9:4 11:4 7:4|8:8 .:4', '6- 1 4- 5- 6- 4- 5- 1', 12),
  // fights
  chase: T('min', '8:2 .:1 8:1 9:2 10:2 12:4 10:4|9:2 .:1 9:1 10:2 11:2 9:4 7:4|8:2 .:1 8:1 10:2 8:2 13:4 12:4|11:2 9:2 7#:4 5:8|12:3 14:3 15:2 14:4 12:4|11:3 12:3 14:2 11:4 9:4|10:2 9:2 8:2 10:2 13:4 11:4|9:4 7#:4 5:8', '1 7- 6- 5-M 1 7- 6- 5-M',
    '15:8 14:4 12:4|13:6 12:2 10:8|11:4 13:4 12:4 10:4|9:12 .:4|15:8 14:4 12:4|13:4 15:4 17:8|16:4 14#:4 12:4 14#:4|12:12 .:4', '1 6- 4- 5-M 1 6- 5-M 5-M'),
  reel: T('dor', '5:2 8:1 8:1 8:2 9:2 10:2 8:2 5:4|6:2 8:1 8:1 8:2 6:2 4:4 6:4|5:2 8:1 8:1 10:2 12:2 11:2 10:2 8:4|9:2 7:2 4:4 7:8|12:2 12:1 12:1 10:2 8:2 10:4 12:4|13:2 13:1 13:1 11:2 8:2 11:4 13:4|11:2 11:2 9:2 9:2 7:2 7:2 4:4|8:4 5:4 8:8', '1 4- 1 7- 1 4- 7- 1',
    '12:6 10:2 12:8|13:6 11:2 8:8|12:4 14:4 15:4 12:4|11:12 9:4|12:6 10:2 12:8|13:6 15:2 13:8|14:4 11:4 9:4 7:4|8:12 .:4', '1 4- 1 7- 1 4- 7- 1'),
  shanty: T('min', '5:3 8:1 8:3 9:1 10:4 8:4|7:3 9:1 9:3 10:1 11:4 9:4|10:3 12:1 12:3 10:1 13:4 12:4|11:4 9:4 7:8|8:3 10:1 12:3 10:1 15:4 12:4|13:3 12:1 10:3 8:1 13:4 10:4|12:3 11:1 9:3 11:1 7#:4 9:4|8:8 5:4 8:4', '1 7- 6- 7- 1 6- 5-M 1',
    '12:4 15:4 14:4 12:4|13:8 10:8|11:4 14:4 13:4 11:4|12:8 9:8|10:4 12:4 14:4 12:4|11:4 13:4 15:8|14#:4 12:4 9:4 11:4|8:12 .:4', '1 6- 7- 5-M 3 4- 5-M 1'),
  drive: T('min', '8:3 10:3 12:2 11:2 10:2 8:4|7:3 8:3 10:2 8:4 5:4|6:3 8:3 10:2 9:2 8:2 6:4|5:2 6:2 8:4 9:8|10:3 12:3 14:2 13:2 12:2 10:4|10:3 9:3 8:2 7:4 8:4|7:3 9:3 11:2 10:2 9:2 7:4|5:3 7#:3 9:2 7#:8', '1 1 6- 6- 3 3 7- 5-M',
    '8:2 8:2 10:2 8:2 12:4 10:4|9:2 9:2 11:2 9:2 7:8|10:2 10:2 12:2 10:2 8:4 6:4|7#:4 9:4 12:4 11:4|15:6 14:2 12:4 10:4|14:6 12:2 11:4 9:4|13:6 12:2 10:4 8:4|9:4 7#:4 5:8', '1 7- 6- 5-M 1 7- 6- 5-M'),
  gallop: T('min', '8:2 7:1 8:1 10:4 8:2 7:1 8:1 5:4|8:2 7:1 8:1 10:4 12:8|12:2 11:1 12:1 14:4 12:2 11:1 10:1 10:4|11:3 9:3 7:2 9:8|10:2 9:1 10:1 13:4 10:2 9:1 8:1 8:4|8:3 6:3 4:2 6:4 8:4|9:2 8:1 9:1 12:4 9:2 8:1 7#:1 7#:4|5:4 7#:4 9:8', '1 1 3 7- 6- 4- 5-M 5-M',
    '12:10 14:2 15:4|14:12 12:4|11:4 12:4 14:8|11:12 8:4|12:4 10:4 8:8|10:6 8:6 6:4|7:4 8:4 9:8|8:12 .:4', '1 3 7- 4- 1 6- 7- 1'),
  romp: T('min', '5:1 5:1 8:2 8:1 9:1 10:2 8:2 5:2 3:4|4:1 4:1 6:2 8:1 6:1 8:2 11:2 8:2 6:4|5:1 5:1 7#:2 9:1 7#:1 9:2 11:2 9:2 7#:4|8:2 10:2 9:2 7#:2 8:8|12:2 10:1 8:1 10:2 8:2 5:8|13:2 11:1 8:1 11:2 8:2 6:8|12:2 11:1 9:1 11:2 9:2 7#:8|8:4 5:4 1:8', '1 4- 5-M 1 1 4- 5-M 1',
    '13:4 11:2 13:2 11:4 8:4|12:4 10:2 12:2 10:4 8:4|11:4 9:2 11:2 9:4 7#:4|10:2 9:2 8:2 7#:2 8:8|13:4 11:2 13:2 15:8|12:4 10:2 12:2 15:8|14#:2 12:2 11:2 9:2 7#:2 9:2 5:4|8:4 .:2 8:2 8:8', '4- 1 5-M 1 4- 1 5-M 1'),
  cold: T('min', '12:3 10:3 8:2 12:3 10:3 8:2|13:3 10:3 8:2 13:3 10:3 8:2|11:3 8:3 6:2 11:3 13:3 11:2|12:3 9:3 7#:2 12:8|15:6 14:2 12:8|15:6 13:2 10:8|13:4 11:4 8:4 11:4|9:4 12:4 14#:8', '1 6- 4- 5-M 1 6- 4- 5-M',
    '8:8 12:8|10:12 8:4|12:8 10:8|9:12 7:4|8:4 10:4 12:8|13:8 10:8|11:8 13:8|12:8 7#:8', '1 6- 3 7- 1 6- 4- 5-M'),
  // bosses
  mill: T('phr', '1:2 1:2 5:2 1:2 6:2 5:2 1:4|1:2 1:2 5:2 1:2 8:2 6:2 5:4|2:2 2:2 6:2 2:2 9:2 8:2 6:4|5:4 8:4 5:8|8:2 8:2 12:2 8:2 13:2 12:2 8:4|9:2 9:2 13:2 9:2 11:2 9:2 6:4|7:3 9:3 11:2 9:4 7:4|8:4 5:4 1:8', '1 1 2 1 1 2 7- 1',
    '8:8 9:4 8:4|6:12 .:4|8:8 10:4 8:4|9:12 .:4|12:6 13:2 12:8|13:6 11:2 9:8|11:4 9:4 7:4 9:4|8:16', '1 2 1 2 1 2 7- 1'),
  lamp: T('min', '12:6 11#:2 12:8|13:6 12:2 11:8|10:6 9:2 8:8|9:4 8:4 7#:8|12:2 12:2 .:4 12:2 12:2 .:4|13:2 13:2 .:4 10:4 8:4|11:4 13:4 15:8|14#:12 .:4', '1 4- 1 5-M 1 6- 4- 5-M',
    '8:2 12:2 10:2 12:2 8:2 12:2 10:2 12:2|8:2 13:2 10:2 13:2 8:2 13:2 10:2 13:2|8:2 13:2 11:2 13:2 8:2 13:2 11:2 13:2|7#:2 12:2 9:2 12:2 7#:2 12:2 9:2 12:2|15:8 12:8|13:8 10:8|11:6 10:2 8:8|7#:8 9:8', '1 6- 4- 5-M 1 6- 4- 5-M'),
  parade: T('min', '5:3 5:1 8:4 8:3 9:1 10:4|9:3 8:1 7#:4 5:8|10:3 10:1 12:4 10:3 9:1 8:4|9:12 5:4|11:3 11:1 13:4 11:3 10:1 8:4|10:3 10:1 12:4 8:8|9:3 10:1 11:4 9:3 8:1 7#:4|8:4 .:2 8:2 8:8', '1 5-M 1 5-M 4- 1 5-M 1',
    '10:4 10:3 9:1 10:4 12:4|14:4 11:4 9:8|13:4 13:3 12:1 10:4 8:4|11:4 9:4 7:8|10:4 10:3 9:1 10:4 12:4|13:4 11:4 8:8|9:3 9:1 12:4 11:3 9:1 7#:4|5:12 5:4', '3 7- 6- 7- 3 4- 5-M 5-M'),
};
/** How each thing sounds: [times the note, wave, loudness, attack, how long it rings, cents off]. on: it sounds for as long as it is held. */
const VOX = {
  box: { p: [[1, 'sine', 1, .002, 1.1], [3.01, 'sine', .28, .001, .35], [5.4, 'sine', .12, .001, .12]], rev: .6 },
  toy: { p: [[1, 'triangle', .9, .001, .5], [2.76, 'sine', .30, .001, .14], [6.1, 'sine', .10, .001, .05]], rev: .4 },
  koto: { p: [[1, 'triangle', 1, .001, .55], [2, 'sawtooth', .25, .001, .09]], bend: 1.02, rev: .4 },
  sham: { p: [[1, 'sawtooth', .50, .001, .20], [1, 'triangle', .9, .001, .34], [3, 'square', .10, .001, .04]], bend: 1.03, lp: 3200, rev: .25 },
  kal: { p: [[1, 'sine', 1, .002, .8], [2, 'sine', .16, .002, .4], [5.4, 'sine', .14, .001, .07]], rev: .45 },
  mar: { p: [[1, 'sine', 1.1, .001, .42], [3.93, 'sine', .28, .001, .10], [9.2, 'sine', .08, .001, .03]], rev: .35 },
  vib: { p: [[1, 'sine', .9, .002, 1.7], [4, 'sine', .18, .001, .5]], rev: .5 },
  cel: { p: [[1, 'sine', .9, .001, 1.0], [2, 'sine', .22, .001, .5], [4, 'sine', .14, .001, .22]], rev: .6 },
  glass: { p: [[1, 'sine', .8, .02, 2.4], [2.01, 'sine', .3, .01, 1.6], [3.02, 'sine', .12, .004, .7]], rev: .9 },
  pizz: { p: [[1, 'triangle', 1.1, .002, .22], [2, 'sine', .3, .001, .08]], rev: .3 },
  bass: { p: [[1, 'triangle', 1, .008, .34], [2, 'sine', .25, .004, .16]], rev: .06 },
  low: { p: [[1, 'triangle', 1, .20, 1.6]], rev: .4 },
  saw: { p: [[1, 'sawtooth', 1, .004, .16]], rev: .05 },
  flute: { on: 1, p: [[1, 'sine', 1, .06, .16], [2, 'triangle', .12, .07, .10]], vib: 9, air: .16, rev: .7 },
  clar: { on: 1, p: [[1, 'square', .34, .025, .08]], lp: 5, vib: 4, rev: .4 },
  acc: { on: 1, p: [[1, 'sawtooth', .22, .04, .10, -8], [1, 'sawtooth', .22, .04, .10, 8], [2, 'sawtooth', .08, .05, .08]], lp: 6, rev: .3 },
  harp: { on: 1, p: [[1, 'square', .16, .03, .09, -5], [1, 'sawtooth', .18, .03, .09, 6]], lp: 5, vib: 7, rev: .45 },
  str: { on: 1, p: [[1, 'sawtooth', .20, .10, .30, -7], [1, 'sawtooth', .20, .12, .30, 7]], lp: 5, rev: .55 },
  pad: { on: 1, p: [[1, 'triangle', .5, .5, 1.0, -5], [1, 'triangle', .5, .6, 1.2, 6]], rev: .7 },
  aah: { on: 1, p: [[1, 'sawtooth', .16, .45, .9, -9], [1, 'triangle', .4, .5, 1.0, 8]], lp: 3, vib: 6, rev: .9 },
  horn: { on: 1, p: [[1, 'sawtooth', .30, .05, .16, -4], [1, 'square', .10, .05, .14, 5]], lp: 4, rev: .5 },
  org: { on: 1, p: [[1, 'sine', .6, .02, .10], [2, 'sine', .35, .02, .10], [3, 'sine', .2, .02, .08]], rev: .6 },
};
/** Things that are hit, shaken or tapped. S.n is noise, S.t is a tone. */
const HIT = {
  taiko: (S, t, g) => { S.t(t, 96, 44, .42, .8 * g, 'sine', .25); S.n(t, 500, 160, .09, .7 * g, 1, 'lowpass', .2); },
  hat: (S, t, g) => S.n(t, 7500, 0, .035, .10 * g, .7, 'highpass', .05),
  shake: (S, t, g) => S.n(t, 5200, 0, .05, .14 * g, 1.2, 'bandpass', .1),
  brush: (S, t, g) => S.n(t, 2600, 4200, .09, .16 * g, .7, 'bandpass', .1),
  wood: (S, t, g) => { S.t(t, 820, 760, .06, .24 * g, 'sine', .3); S.n(t, 1700, 0, .02, .2 * g, 3); },
  low: (S, t, g) => { S.t(t, 430, 390, .08, .30 * g, 'sine', .3); S.n(t, 900, 0, .02, .2 * g, 3); },
  spoon: (S, t, g) => { S.n(t, 3600, 0, .025, .34 * g, 5, 'bandpass', .15); S.t(t, 2100, 2050, .04, .05 * g, 'sine', .3); },
  pot: (S, t, g) => { S.t(t, 612, 604, .30, .10 * g, 'sine', .5); S.t(t, 1447, 1440, .16, .06 * g, 'sine', .5); S.n(t, 1300, 0, .02, .2 * g, 2); },
  sleigh: (S, t, g) => { S.n(t, 7600, 0, .11, .10 * g, 5, 'bandpass', .3); S.t(t, 4186, 4180, .10, .018 * g, 'sine', .5); S.t(t, 4720, 4710, .08, .014 * g, 'sine', .5); },
  drip: (S, t, g) => S.t(t, 900 + R() * 500, 1900, .07, .10 * g, 'sine', .7),
  snare: (S, t, g) => { S.n(t, 1900, 1300, .10, .40 * g, .7, 'bandpass', .15); S.t(t, 196, 130, .08, .28 * g, 'triangle', .1); },
  clang: (S, t, g) => { S.t(t, 311, 306, .5, .08 * g, 'square', .5); S.t(t, 747, 740, .35, .06 * g, 'triangle', .5); S.n(t, 2400, 0, .04, .22 * g, 3); },
  gong: (S, t, g) => { for (const [f, d] of [[73, 3.6], [110, 3.0], [164, 2.2], [233, 1.4]]) S.t(t, f, f * .985, d, .16 * g, 'sine', .8); },
  tick: (S, t, g) => S.n(t, 2900, 0, .015, .22 * g, 6, 'bandpass', .35),
};
const P = (k, p, g = 1, o = {}) => ({ k: 'hit', v: k, p, g, ...o }), A = (v, p, g, o = {}) => ({ k: 'arp', v, p, g, ...o }), H = (v, g, o = {}) => ({ k: 'pad', v, g, ...o });
/**
 * Cues. key: semitones from D. lead: who has the tune, by verse. form: the running order. A0 is verse A on the first instrument, + adds a second voice under it, ^ and _ move it an octave, and ~ is a breather with nobody on the tune.
 * Layers: hit is percussion, arp picks notes of the chord (0 to 5), pad holds them. i: only once a fight is this lively. up: louder as it gets livelier. air: goes on through the breathers. n: only from this pass on.
 */
const CUE = {
  home: { t: 'home', bpm: 84, lead: [['box', .13, 12], ['flute', .055, 12], ['vib', .10, 0]], form: 'A0 B1 A2+ ~ A0 B0 ~ A1 ~', L: [A('low', '0.......0.......', .12, { o: -12, air: 1 }), A('box', '..0...2...3...2.', .045, { air: 1 }), H('pad', .012, { n: 1 })] },
  garden: { t: 'garden', bpm: 92, key: 3, lead: [['kal', .13, 12], ['flute', .055, 12], ['clar', .055, 0]], form: 'A0 B1 A0+ ~ A2 B0 ~', L: [A('low', '0...............', .11, { o: -12, air: 1 }), A('kal', '0..2..3.4..3..2.', .045, { air: 1 }), P('shake', '..3...4...3...5.', .5, { n: 1 }), P('wood', '..............3.', .5)] },
  wash: { t: 'wash', bpm: 104, key: 5, lead: [['mar', .13, 12], ['vib', .085, 12], ['clar', .05, 0]], form: 'A0 B1 A0+ ~ A2 B0 ~', L: [A('pizz', '0...........', .13, { o: -12, air: 1 }), A('mar', '....2...3...', .06, { air: 1 }), P('drip', '.......5....', .8, { air: 1 }), H('pad', .011, { n: 1 })] },
  cook: { t: 'cook', bpm: 104, key: -5, sw: .30, lead: [['clar', .062, 12], ['pizz', .12, 12], ['vib', .09, 0]], form: 'A0 B0 A1 ~ A2 B1 A0+ ~', L: [A('pizz', '0...2...3...2...', .15, { o: -12, air: 1 }), P('spoon', '....6..3....7.4.', .6, { air: 1 }), A('pizz', '......1...1.....', .05), P('brush', '4...4...4...4...', .5, { n: 1 })] },
  rail: { t: 'rail', bpm: 112, key: 5, lead: [['harp', .068, 0], ['acc', .062, 0], ['kal', .12, 12]], form: 'A0 B1 A2 ~ A0+ B0 ~', L: [P('brush', '6.354.356.354.35', .55, { air: 1 }), A('pizz', '0.......2.......', .15, { o: -12, air: 1 }), A('acc', '....1.......1...', .022, { l: 1.4 }), A('acc', '....2.......2...', .022, { l: 1.4 })] },
  attic: { t: 'attic', bpm: 66, lead: [['cel', .11, 12], ['glass', .08, 12]], form: 'A0 ~ A1 ~', L: [H('pad', .020, { air: 1 }), P('tick', '4...2...3...2...', .5, { air: 1 }), A('cel', '......2.....4...', .035, { air: 1 })] },
  yule: { t: 'yule', bpm: 100, key: -2, lead: [['cel', .12, 12], ['str', .055, 0], ['box', .11, 12]], form: 'A0 B1 A2+ ~ A1 B0 ~', L: [A('low', '0...........', .10, { o: -12, air: 1 }), A('cel', '....2...3...', .05, { air: 1 }), P('sleigh', '5...3...3...', .7, { air: 1 }), H('pad', .012, { n: 1 })] },
  snow: { t: 'snow', bpm: 60, key: -3, lead: [['glass', .085, 12], ['aah', .045, 0]], form: 'A0 ~ A1 ~ A0+ ~', L: [H('aah', .013, { air: 1 }), A('glass', '0.....3.....4...', .032, { air: 1 }), A('low', '0...............', .10, { o: -12 })] },
  fair: { t: 'fair', bpm: 132, key: 5, lead: [['acc', .066, 0], ['clar', .055, 12], ['toy', .10, 12]], form: 'A0 B1 A2 ~ A1 B0+ A0+ ~', L: [A('pizz', '0...........', .16, { o: -12, air: 1 }), A('acc', '....1...1...', .024, { l: 1.6, air: 1 }), A('acc', '....2...2...', .024, { l: 1.6, air: 1 }), P('shake', '....4...5...', .5)] },
  yard: { t: 'yard', bpm: 66, lead: [['koto', .11, 0], ['horn', .045, -12]], form: 'A0 ~ A1 ~', L: [H('str', .011, { o: -12, air: 1 }), P('taiko', '5.............3.', .45, { air: 1 }), A('koto', '......0.2.......', .04, { air: 1 }), P('low', '..........3.....', .6)] },
  field: { t: 'field', bpm: 72, lead: [['flute', .062, 12], ['koto', .11, 12], ['str', .045, 0]], form: 'A0 ~ B0 ~ A1 B2 ~ A0 ~', L: [A('koto', '0...2...3.......', .05, { air: 1 }), H('pad', .012, { n: 1 }), A('low', '0...............', .10, { o: -12 }), P('taiko', '..............2.', .4, { n: 1 })] },
  wood: { t: 'wood', bpm: 96, key: -2, lead: [['clar', .055, 12], ['harp', .062, 12], ['kal', .12, 12]], form: 'A0 ~ B1 A2 ~ B0 ~', L: [A('harp', '0...2...3...', .040, { air: 1 }), H('pad', .012, { air: 1 }), P('wood', '....3.....4.', .5, { air: 1 }), A('low', '0...........', .10, { o: -12, air: 1 }), P('shake', '..2...2...3.', .4, { n: 1 })] },
  fields: { t: 'fields', bpm: 100, key: 2, sw: .18, lead: [['harp', .068, 0], ['acc', .055, 12], ['flute', .055, 12]], form: 'A0 B1 A2 ~ B0 A1+ ~', L: [A('pizz', '0.......2.......', .15, { o: -12, air: 1 }), A('acc', '....1.......1...', .020, { l: 1.4, air: 1 }), P('brush', '4...6...4...6..3', .45, { air: 1 }), A('kal', '..2...3...4...3.', .035, { n: 1 })] },
  shore: { t: 'shore', bpm: 88, key: -4, lead: [['flute', .060, 12], ['acc', .055, 0], ['vib', .10, 12]], form: 'A0 B1 ~ A2+ B0 ~', L: [A('vib', '0...2...3...', .045, { air: 1 }), H('pad', .014, { air: 1 }), A('low', '0.....0.....', .10, { o: -12, air: 1 }), P('brush', '5..3..4..3..', .4, { air: 1 })] },
  nook: { t: 'home', bpm: 72, lead: [['toy', .09, 12], ['pizz', .11, 0]], form: '~ A0 ~ B1 ~', L: [A('pizz', '0.......2.......', .10, { o: -12, air: 1 }), P('tick', '3...3...3...3...', .5, { air: 1 }), A('toy', '......3.....2...', .03, { air: 1 })] },
  rest: { t: 'home', bpm: 62, key: 0, lead: [['cel', .09, 12], ['flute', .042, 12], ['box', .09, 12]], form: 'B0 A1 ~ A2 B1 ~', L: [H('pad', .017, { air: 1 }), A('box', '0...2...3...4...', .034, { air: 1 }), A('low', '0...............', .09, { o: -12, air: 1 })] },
  win: { t: 'home', bpm: 88, lead: [['box', .13, 12], ['flute', .055, 12]], form: 'A0+ B1 A1+ B0', L: [A('low', '0.......0.......', .12, { o: -12, air: 1 }), A('box', '..0...2...3...2.', .045, { air: 1 }), H('str', .010)] },
};
const HATS = { p: '4.4.8.4.4.4.8.4.', i: .25 }, SAWB = '0.0.0.2.0.0.0.2.';
/** Fights: which tune, on what, in what key. The bones are the same everywhere (drums, a running bass, somebody holding the chord) so a fight always sounds like one. */
const fight = (t, bpm, key, lead, kit, form = 'A0 B1 A0^ D') => ({ t, bpm, key, lead, form, hot: 1, L: [P('taiko', '9..5..7.8..46.4.', 1, { up: .4, base: .55 }), A('saw', SAWB, .085, { o: -12, up: .35, air: 1 }), P('hat', HATS.p, 1, HATS), A('koto', '...0...1...2...3', .05, { i: .4, o: 12 }), H('str', .022, { up: .8 }), ...kit] });
const KO = [['koto', .12, 12], ['sham', .075, 12]];
Object.assign(CUE, {
  f_home: fight('drive', 128, 0, KO, []),
  f_shop: fight('romp', 124, 0, [['toy', .13, 12], ['koto', .12, 12]], [P('snare', '....6.......7..4', .6, { i: .3 })]),
  f_garden: fight('drive', 128, 3, [['koto', .12, 12], ['flute', .07, 12]], [P('wood', '..5..5....5..5..', .8, { i: .3 })]),
  f_wash: fight('cold', 124, 5, [['mar', .15, 12], ['koto', .11, 12]], [P('drip', '..6...6..6...6..', 1, { i: .2 }), P('low', '....6.......6...', .8)]),
  f_cook: fight('romp', 132, -5, [['clar', .075, 12], ['koto', .12, 12]], [P('pot', '....7.....5.7...', 1, { i: .1 }), P('spoon', '..5...5...5...55', .7, { i: .3 })]),
  f_rail: fight('gallop', 132, 5, [['harp', .075, 0], ['koto', .12, 12]], [P('brush', '8.468.468.468.46', .8), P('clang', '7...............', .5, { i: .4 })]),
  f_attic: fight('cold', 120, 0, [['cel', .13, 12], ['koto', .11, 12]], [P('tick', '6...6...6...6...', 1), P('wood', '...5...5...5....', .7, { i: .3 })]),
  f_yule: fight('romp', 136, -2, [['cel', .13, 12], ['str', .07, 0]], [P('sleigh', '6.4.6.4.6.4.6.4.', 1), P('snare', '....6.......6.44', .6, { i: .3 })]),
  f_snow: fight('cold', 126, -3, [['glass', .11, 12], ['sham', .075, 12]], [P('taiko', '......5.......5.', .7, { i: .4 }), H('aah', .012, { i: .3 })]),
  f_fair: fight('romp', 134, 5, [['acc', .072, 0], ['toy', .12, 12]], [P('snare', '....7.......7...', .7, { i: .2 })]),
  f_yard: fight('gallop', 132, 0, [['sham', .085, 12], ['horn', .06, 0]], [P('low', '..6..6..6..6..66', .8, { i: .2 }), P('gong', '4...............', .5, { i: .5, e: 4 })]),
  f_field: fight('gallop', 128, 0, [['sham', .085, 12], ['flute', .075, 12]], [P('low', '..6...6...6...66', .8, { i: .2 })], 'A0 B1 D A0^ B1'),
  f_wood: fight('chase', 130, -2, [['koto', .12, 12], ['harp', .075, 0]], [P('wood', '..5..5....5..5.4', .8, { i: .3 }), P('low', '....6.......6...', .7)]),
  f_fields: fight('reel', 134, 2, [['harp', .078, 0], ['koto', .12, 12]], [P('brush', '8.468.468.468.46', .7), P('snare', '....6.......6..4', .6, { i: .3 })]),
  f_shore: fight('shanty', 126, -4, [['acc', .070, 0], ['sham', .08, 12]], [P('low', '..6...6...6...66', .8, { i: .2 }), P('clang', '....5.......5...', .4, { i: .5 })]),
  b_hunt: { t: 'chase', bpm: 138, key: -2, lead: [['sham', .092, 12], ['flute', .085, 12]], form: 'A0 B1 A1 B0 D', hot: 1, L: [P('taiko', '9..5.5..8..5.55.', 1, { up: .6, base: .5 }), P('wood', '..6..6....6..6.4', .8), A('koto', '0.2.3.2.0.2.3.4.', .045), A('saw', SAWB, .085, { o: -12, up: .35, air: 1 }), H('str', .024, { up: .8, i: .4 }), P('hat', HATS.p, 1, { i: .5 }), P('gong', '5...............', .5, { e: 8 })] },
  b_straw: { t: 'reel', bpm: 128, key: -3, lead: [['horn', .070, 0], ['harp', .085, 0]], form: 'A0 A1+ B0 A1 D', hot: 1, L: [P('taiko', '9...7...9...7.66', 1, { up: .5, base: .6 }), A('bass', '0...2...0...2...', .24, { o: -12, air: 1 }), P('brush', '8.468.468.468.46', .8), P('snare', '....7.......7..5', .7, { i: .4 }), A('saw', SAWB, .07, { o: -12, i: .6 }), H('str', .024, { up: .8, i: .5 }), P('hat', HATS.p, 1, { i: .8 })] },
  b_cap: { t: 'shanty', bpm: 132, key: -4, lead: [['acc', .078, 0], ['horn', .066, 0]], form: 'A0 B1 A1 B0^ D', hot: 1, L: [P('taiko', '9.....7.8.....55', 1, { up: .7, base: .55 }), P('clang', '....6.......6...', .6), A('saw', '0.....0.0.....2.', .085, { o: -12, up: .4, air: 1 }), A('koto', '...0...1...2...3', .05, { i: .4, o: 12 }), P('snare', '..4...4...4.4.44', .5, { i: .4 }), H('str', .026, { up: .8 }), P('gong', '6...............', .6, { e: 4 })] },
  b_red: { t: 'drive', bpm: 148, lead: [['koto', .12, 0], ['horn', .062, 0]], form: 'A0 B1 A1 B0^ D', hot: 1, L: [P('taiko', '9..58.6.9.558.76', 1, { up: .4, base: .55 }), A('saw', SAWB, .085, { o: -12, up: .35, air: 1 }), P('hat', HATS.p, 1, HATS), A('koto', '...0...1...2...3', .05, { i: .4, o: 12 }), H('str', .028, { up: .8 }), P('gong', '6...............', .6, { e: 4 })] },
  b_wringer: { t: 'mill', bpm: 126, key: -2, lead: [['horn', .072, 0], ['mar', .14, 12]], form: 'A0 A1 B0 A0+ D', hot: 1, L: [P('taiko', '9...5...9...5.5.', 1, { up: .7, base: .6 }), P('clang', '....7.......7...', .8), P('brush', '6.3.6.3.6.3.6.3.', .8), A('saw', '0.0.0.0.0.0.0.0.', .08, { o: -12, up: .4, air: 1 }), P('drip', '..5.....5..5....', .9), H('str', .024, { up: .8, i: .5 }), P('hat', '..8...8...8...8.', 1, { i: .8 })] },
  b_snow: { t: 'cold', bpm: 132, key: -3, lead: [['glass', .12, 12], ['sham', .08, 12]], form: 'A0 B0 A1 B1 D', hot: 1, L: [P('taiko', '9.....6.8....5..', 1, { up: .8, base: .5 }), H('aah', .022, { up: .6 }), A('koto', '0.2.3.2.4.3.2.0.', .042, { o: 0 }), A('saw', '0.....0.0.....2.', .085, { o: -12, up: .4, air: 1 }), P('sleigh', '..5...5...5...5.', .6, { i: .6 }), P('taiko', '..5.5.....5.5.55', .7, { i: .8 }), P('hat', HATS.p, 1, { i: .6 })] },
  b_lamp: { t: 'lamp', bpm: 122, key: -1, lead: [['org', .062, 0], ['cel', .13, 12]], form: 'A0 B1 A1 B0 D', hot: 1, L: [P('taiko', '9.......7..5....', 1, { up: .8, base: .55 }), P('tick', '7.4.7.4.7.4.7.4.', 1, { air: 1 }), A('saw', '0...0...0...2...', .085, { o: -12, up: .4, air: 1 }), H('org', .014, { up: .6 }), P('taiko', '...5..5.....5.5.', .8, { i: .6 }), P('hat', HATS.p, 1, { i: .6 })] },
  b_nut: { t: 'parade', bpm: 126, key: -2, lead: [['horn', .072, 0], ['flute', .075, 12]], form: 'A0 A1+ B0 B1 D', hot: 1, L: [P('snare', '8..58.557.4.8555', .75, { up: .4, base: .7 }), P('taiko', '9.......9.......', 1), A('bass', '0...2...0...2...', .24, { o: -12, air: 1 }), P('sleigh', '..5...5...5...5.', .8), A('saw', SAWB, .07, { o: -12, i: .6 }), H('str', .024, { up: .8, i: .5 }), P('hat', HATS.p, 1, { i: .8 })] },
  b_way: { t: 'gallop', bpm: 120, lead: [['flute', .085, 12], ['sham', .092, 12]], form: 'B0 A1 B0 A1^ D', hot: 1, L: [P('taiko', '8.........5.....', 1, { up: .9, base: .45 }), A('koto', '0...2...3...2...', .055), P('low', '......5.......5.', .7), A('saw', SAWB, .085, { o: -12, i: .55, up: .3 }), P('taiko', '...5..6....5.65.', .9, { i: .65 }), H('str', .024, { up: .8, i: .4 }), P('hat', HATS.p, 1, { i: .8 }), P('gong', '5...............', .6, { e: 8 })] },
});
/** Sneaking takes the tune of the place down to almost nothing: a plucked bass, a tick, and now and then a scrap of the tune on something low. */
const hushed = {}; const sneak = id => hushed[id] ??= (() => { const c = CUE[id], n = TUNE[c.t].n; return { ...c, bpm: Math.max(76, c.bpm * .84), form: '~ S0 ~ ~ S1', lead: [['pizz', .10, 0], ['clar', .036, 0]], sly: 1, L: [A('pizz', n === 12 ? '0.....2.....' : '0.....2...0.....', .15, { o: -12, air: 1 }), P('tick', n === 12 ? '...4..4..4..' : '....4.......4...', .8, { air: 1 }), H('str', .015, { i: .25, up: 1.6, air: 1, trem: 1 }), P('low', n === 12 ? '6...6.......' : '6..6....6..6....', .6, { i: .6, air: 1 })] }; })();
const ROOM = { null: 'home', shop: 'shop', garden: 'garden', laundry: 'wash', bath: 'wash', kitchen: 'cook', rail: 'rail', attic: 'attic', lounge: 'yule', roof: 'snow', fort: 'yard', meadow: 'field', wood: 'wood', fields: 'fields', shore: 'shore', walls: 'nook' };
/** How loud each cue is, set by measuring them all, so that nothing jumps out. */
const LEVEL = { garden: 1.08, wash: 1.35, cook: 1.6, rail: 2.2, attic: 1.3, yule: 1.35, snow: 1.35, fair: 1.8, yard: 1.7, field: .9, nook: 1.7, rest: 1.35, b_red: .95, b_nut: 1.15, b_lamp: 1.1, b_way: 1.1, wood: 1.75, fields: 1.65, shore: 1.0 };
export class Band {
  constructor(audio) { this.a = audio; this.at = {}; this.id = null; this.dk = null; this.next = 0; this.s = { mode: 'title' }; this.wantT = 0; this.k = 0; }
  /** Which cue suits what is going on. s: { mode, room, fair, sly, seen, rest, boss, phase, low }. */
  pick(s) {
    const m = s.mode, r = s.fair ? 'fair' : ROOM[s.room] || 'home'; if (m === 'boss') return CUE['b_' + s.boss] ? 'b_' + s.boss : 'b_red'; if (m === 'fight') return CUE['f_' + r] ? 'f_' + r : 'f_home'; if (m === 'title') return 'home'; if (m === 'win') return 'win'; if (s.rest) return 'rest'; const c = r === 'shop' ? 'home' : r; return s.sly ? 'sly_' + c : c;
  }
  cue(id) { return id.startsWith('sly_') ? sneak(id.slice(4)) : CUE[id]; }
  deck(id, t, wait = 0) {
    const c = this.a.ctx, q = this.cue(id), g = c.createGain(), r = c.createGain(), v = LEVEL[id] ?? (q.sly ? 1.7 : 1); g.gain.value = 0; r.gain.value = 0; g.connect(this.a.mus); r.connect(this.a.revM); const T = t + wait, k = q.hot ? .02 : .5; for (const x of [g, r]) x.gain.setTargetAtTime(v, T, k);
    const w = this.at[id] ??= { f: -1, pass: 0 }, F = q.form.split(' '); w.f = (w.f + 1) % F.length; if (!w.f && w.seen) w.pass++; w.seen = 1; return { id, c: q, T: TUNE[q.t], g, r, F, w, s: 0, bar: 0, len: this.bars(q, F[w.f]) };
  }
  bars(c, f) { return f === '~' ? (c.sly ? 4 : 4 + (R() * 2 | 0) * 2) : f === 'D' ? 4 : 8; }
  drop(d, t, k) { for (const x of [d.g, d.r]) x.gain.setTargetAtTime(0, t, k); setTimeout(() => { d.g.disconnect(); d.r.disconnect(); }, (k * 6 + 3) * 1000); }
  /** Called every frame: plan the next tenth of a second or so. */
  update(until) {
    const a = this.a, c = a.ctx, now = c.currentTime; until ??= now + .14; if (this.next < now - .5) this.next = now + .05; if (a.hush) { this.next = Math.max(this.next, now + .05); return; }
    const s = this.s, want = this.pick(s); if (want !== this.want) { this.want = want; this.since = now; }
    while (this.next < until) {
      const d = this.dk, t = this.next, n = d ? d.T.n : 16, b = d ? d.s % n : 0;
      if (this.want !== d?.id) {   // change over: a fight or a boss on the next beat, everything else at the end of the bar and only once it has settled
        const q = this.cue(this.want), hot = q.hot, held = this.next - this.since, was = d?.c.hot;
        if (!d || (hot ? b % 4 === 0 && (!was || s.mode === 'boss' || held > 2.4) : was ? b % 4 === 0 && held > .5 : b === 0 && held > (q.sly || d.c.sly ? .8 : 2.4))) {
          let wait = 0; if (d) { this.drop(d, t, hot ? .10 : was ? .35 : .9); if (was && !hot) { this.close(d, t); wait = 2.6; } else if (hot && !was) HIT.taiko(this.on(a.mus, a.revM), t, .9); }
          this.dk = this.deck(this.want, t, wait); this.next = t + wait + (wait ? 0 : .001); if (wait) return; continue;
        }
      }
      const q = d.c, I = Math.min(1, Math.max(a.intensity, s.mode === 'boss' ? .35 + .3 * (s.phase | 0) : 0, q.sly ? s.seen || 0 : 0)), bpm = q.bpm * (s.mode === 'boss' ? 1 + .045 * (s.phase | 0) : 1) * (q.hot && I > .8 ? 1.02 : 1), s16 = 15 / bpm; this.next += s16;
      this.beat(d, b, t + (q.sw && b % 4 === 2 ? q.sw * 2 * s16 : 0), I, s16); d.s++;
      if (d.s % n === 0 && ++d.bar >= d.len) { d.bar = 0; const w = d.w; w.f = (w.f + 1) % d.F.length; if (!w.f) w.pass++; d.len = this.bars(q, d.F[w.f]); }
    }
  }
  /** Where the sounds of one deck go. */
  on(g, r) { this.g = g; this.r = r; return this; }
  beat(d, b, t, I, s16) {
    const { c: q, T } = d, f = d.F[d.w.f], key = q.key || 0, air = f === '~' || f === 'D', B = f[0] === 'B' && T.B, bar = d.bar % 8, ch = (B ? T.b : T.a)[bar % (B ? T.b : T.a).length], M = B ? T.B : T.A; this.on(d.g, d.r); const hz = n => D3 * 2 ** ((n + key) / 12), hu = q.hot ? 0 : R() * .008, ve = q.hot ? .94 + R() * .12 : .84 + R() * .3;
    for (const l of q.L) {
      if ((l.i && I < l.i) || (l.n && d.w.pass < l.n) || (f === '~' && !l.air) || (f === 'D' && l.k !== 'hit' && !l.air) || (l.e && l.k === 'hit' && bar % l.e)) continue; const up = (l.base ?? 1) + (l.up || 0) * I;
      if (l.k === 'pad') { const Z = B ? T.b : T.a, same = i => Z[i % Z.length][0] === ch[0] && Z[i % Z.length][1] === ch[1]; if (b || (d.bar % 2 && bar && same(bar - 1))) continue; const L = T.n * s16 * (bar % 2 === 0 && bar < 7 && same(bar + 1) ? 2 : 1) * .96;   // held over the bar line for as long as the chord is the same
        for (const k of [0, 1, 2]) this.note(l.v, t, hz(ch[k] + (l.o || 0)), L, l.g * up, l.trem ? 7 : 0); continue; }
      const p = l.p[b % l.p.length]; if (p === '.') continue; if (l.k === 'hit') HIT[l.v](this, t, l.g * up * p / 9 * ve); else this.note(l.v, t + hu, hz(ch[+p] + (l.o || 0)), s16 * (l.l || 1.8), l.g * up * ve);
    }
    if (air) return; if (this.a.carT && t - this.a.carT < 1.6) return;   // somebody in the room is already singing
    if (f[0] === 'S' && bar % 4 > 1) return; const m = M[bar % M.length][b]; if (!m) return; const [n, len, name] = m, ld = q.lead[Math.min(+f[1] || 0, q.lead.length - 1)], o = ld[2] + (f.includes('^') ? 12 : 0) - (f.includes('_') ? 12 : 0), D = len * s16;
    this.note(ld[0], t + hu, hz(n + o), D, ld[1] * ve); if (q.hot && I > .6 && !VOX[ld[0]].on) this.note(ld[0], t, hz(n + 12 + (o > 6 ? 0 : 12)), D, ld[1] * .4);
    if (f.includes('+') && len > 1) { let h = null; for (const x of [ch[0], ch[1], ch[2], ch[3], ch[4], ch[5]]) for (const y of [x - 12, x, x + 12]) if (y <= n - 3 && y >= n - 9 && (h === null || y > h)) h = y; if (h !== null) this.note(q.lead[Math.min(1, q.lead.length - 1)][0], t + hu, hz(h + o), D, q.lead[Math.min(1, q.lead.length - 1)][1] * .5); }   // the second voice keeps to the chord
  }
  /** The fight is over: one last chord, and let it ring. */
  close(d, t) { const key = d.c.key || 0, a = this.a; this.on(a.mus, a.revM); HIT.taiko(this, t, .8); [0, 7, 12, 15, 19, 24].forEach((n, i) => this.note('koto', t + .02 + i * .045, D3 * 2 ** ((n + key) / 12), .5, .075)); for (const n of [0, 7, 15]) this.note('str', t, D3 * 2 ** ((n + key) / 12), 1.6, .02); }
  note(v, t, f, dur, g, trem = 0) {
    const X = VOX[v], c = this.a.ctx, out = c.createGain(); let to = out; const end = X.on ? Math.max(dur, .12) : 0; if (X.lp) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = X.lp > 50 ? X.lp : Math.min(6000, f * X.lp); lp.connect(out); to = lp; } let last = 0, lfo = null;
    if (trem || (X.vib && dur > .32)) { lfo = c.createOscillator(); lfo.frequency.value = trem || 5.1 + R() * .6; }
    for (const [m, ty, k, at, rel, det = 0] of X.p) {
      const o = c.createOscillator(), e = c.createGain(), F = f * m, G = g * k; if (F > 9000) continue; o.type = ty; o.detune.value = det; if (X.bend) { o.frequency.setValueAtTime(F * X.bend, t); o.frequency.exponentialRampToValueAtTime(F, t + .05); } else o.frequency.setValueAtTime(F, t); e.gain.setValueAtTime(.0001, t);
      if (X.on) { const h = Math.max(at, end - rel * .3); e.gain.linearRampToValueAtTime(G, t + at); e.gain.setValueAtTime(G, t + h); e.gain.exponentialRampToValueAtTime(.0001, t + h + rel); last = Math.max(last, h + rel); } else { e.gain.linearRampToValueAtTime(G, t + at); e.gain.exponentialRampToValueAtTime(.0001, t + at + rel); last = Math.max(last, at + rel); }
      if (lfo && X.vib) { const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(X.vib, t + Math.min(.5, dur)); lfo.connect(vg).connect(o.detune); } o.connect(e).connect(to); o.start(t); o.stop(t + (X.on ? Math.max(at, end - rel * .3) : at) + rel + .03);
    }
    if (lfo) { if (trem) { const tg = c.createGain(); tg.gain.value = .4; lfo.connect(tg).connect(out.gain); } lfo.start(t); lfo.stop(t + last + .03); }
    if (X.air) this.n(t, f * 2, 0, Math.min(.5, dur), g * X.air * 2, 1.5, 'bandpass', .4, .04); out.connect(this.g); if (X.rev) { const r = c.createGain(); r.gain.value = X.rev; out.connect(r).connect(this.r); }
  }
  t(t, f, f2, d, g, ty = 'sine', rev = .2) { const c = this.a.ctx, o = c.createOscillator(), e = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + .002); e.gain.exponentialRampToValueAtTime(.0001, t + .002 + d); this.send(o.connect(e), rev); o.start(t); o.stop(t + d + .04); }
  n(t, f, f2, d, g, q = 1, ty = 'bandpass', rev = .1, at = .001) { const c = this.a.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.a.noise; b.type = ty; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + at); e.gain.exponentialRampToValueAtTime(.0001, t + at + d); s.connect(b); this.send(b.connect(e), rev); s.start(t, R()); s.stop(t + at + d + .04); }
  send(e, rev) { e.connect(this.g); if (rev) { const r = this.a.ctx.createGain(); r.gain.value = rev; e.connect(r).connect(this.r); } }
}
/** What the band should know about the game right now. */
export function sense(g, s, sewing) {
  const P = g.player; s.low = P.hp > 0 && P.hp < P.max * .3 && s.mode !== 'calm'; s.mode = g.audio.mode; s.boss = null; s.phase = 0; const B = g.bossE; if (B && !B.dead) { s.boss = { boss: 'red', wringer: 'wringer', snow: 'snow', lamp: 'lamp', nut: 'nut', way: 'way', hunt: 'hunt', straw: 'straw', cap: 'cap' }[B.type] || 'red'; s.phase = B.phase | 0; }
  if (!g.story) { const w = g.wave | 0; s.room = [null, 'garden', 'kitchen', 'fort', 'rail', 'meadow', 'wood', 'fields', 'shore'][w % 9]; s.fair = s.sly = s.rest = false; s.seen = 0; return s; }
  const p = P.pos; s.room = g.open?.where(p.x, p.z) ?? null; s.fair = s.room === 'walls' && !!g.mk?.up.length && Math.hypot(p.x + 22, p.z + 3) < 12; s.rest = !!sewing || !!g.muse; let near = 99, aw = 0, at = false;
  if (s.mode === 'calm' && !s.rest) { for (const q of g.squads) if (q.up && q.camp && q.foes.length) near = Math.min(near, Math.hypot(p.x - q.at.x, p.z - q.at.z)); for (const e of g.foes) if (!e.dead && e.calm) { const d = Math.hypot(p.x - e.pos.x, p.z - e.pos.z); if (d < 16) aw = Math.max(aw, e.st === 'search' || e.st === 'curious' ? .7 : 0, e.aw || 0); } if (near > 6) { for (const k in g.rests) { const r = g.rests[k]; if (r.on && Math.hypot(p.x - r.p.x, p.z - r.p.z) < 4 && Math.abs(p.y - r.p.y) < 2) at = true; } if (at) s.rest = (s.restT = Math.min(3, (s.restT || 0) + (P.vel.lengthSq() < .3 ? 1 / 60 : 0))) > 2; else s.restT = 0; } }
  s.seen = aw; s.sly = s.mode === 'calm' && (aw > .15 || (near < 20 && (P.crK || 0) > .5) || near < 11); return s;
}
export { CUE, TUNE, VOX, LEVEL };
