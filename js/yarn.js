// A ball of yarn on a long thread. Swing from hoops, zip up to shelves, and pull things down, people included.
import * as THREE from 'three';
import { clamp, damp, lerp, angDiff, rand, smooth } from './util.js';
import { fwd, yawTo, dist, TYPES } from './game.js';
import { HERO, FOE, clip } from './anim.js';
import { Hero, OWN } from './hero.js';
import { Prize, goldButton } from './things.js';
import { once } from './arms.js';
import { STEP } from './field.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), y1 = V(), y2 = V(), y3 = V(), y4 = V(), UP = V(0, 1, 0), $ = i => document.getElementById(i), BLUE = '#5fa8e0';
const REACH = 12, YANK = 9.5, REEL = 7, HAND = 1.02, big = e => !!TYPES[e.type]?.big || e.type === 'hammer';
/** True when a bear stands by an edge that drops away towards p. Hillsides and steps do not count: there is nothing there to be pulled off. */
function brink(F, e, p) {
  if (!F) return false; const y = Math.atan2(p.x - e.pos.x, p.z - e.pos.z);
  for (const a of [0, .6, -.6]) { let h = e.gy; const s = Math.sin(y + a), c = Math.cos(y + a); for (let r = .3; r <= 2.4; r += .3) { const g = F.ground(e.pos.x + s * r, e.pos.z + c * r, e.gy + .5); if (h - g > 1.2) return true; if (g > h + .5) break; h = g; } } return false;
}
/** Embroidery hoops to swing from: [x, y, z, heading]. Indoors they hang from the ceiling, outdoors from a balloon. */
export const HOOPS = [
  [-3, 7.0, 17.5, 0], [-3, 7.6, 32, 0], [-3, 7.8, 42.5, 0], [-3, 14.0, 28.5, 1.571, 4.3], [-3, 14.0, 40, 1.571, 4.3], [16, 7.4, 21, 0], [18.5, 7.8, 32, 0], [-21.5, 7.4, 21, 0], [-21.5, 9.6, 33.5, 0], [8.6, 13.2, 48.6, 1.2],
  [-41.5, 6.8, 25, -1.571], [-51.5, 6.8, 26, -1.571], [-62.5, 7.0, 31.5, -1.2], [-53, 7.4, 38.5, 0],
  [47.5, 7.2, 24.5, 1.571], [57.5, 7.2, 28, 1.2], [67.5, 7.2, 32.5, .9], [76, 7.0, 41, .8], [85.5, 7.8, 49, 1.0], [56, 7.6, 40.5, 0], [82.5, 7.4, 17, 1.571], [94, 8.6, 14, 1.571], [70, 7.2, 12, 0],
  [72, 7.4, -18.5, 3.142], [72, 7.8, -29, 3.142],
  [-22, 9.0, -7.5, 3.142, 0, 13], [23, 5.4, -21.4, 1.571, 0, 15],
  [-57.0, 7.4, -17.0, 3.142, 0, 16.4], [-66.5, 11.4, -28.6, 3.142, 0, 16.4], [-33.6, 9.6, -49.2, 0, 0, 13], [-20.6, 9.6, -50.4, 0, 0, 13], [16, 10.4, -47.0, 1.571, 0, 18], [21.0, 14.6, -49.6, 1.571, 0, 18],
  [-52.6, 7.4, 66.2, 0, 0, 14], [-49.4, 7.4, 88.0, 0, 0, 14], [-61.8, 8.8, 76.6, 1.571, 0, 14], [-43.2, 10.2, 73.2, 1.2, 0, 14],
  [30, 12.4, -75.4, 0, 0, 17], [15.8, 12.6, -76.6, 1.2, 0, 17], [9.6, 13.6, -90.6, .8, 0, 18.4], [16.6, 12.8, -100.2, 1.571, 0, 18],
  [-1.6, 11.4, 98.0, 1.4, 0, 20], [1.8, 10.2, 81.8, .8, 0, 20], [22.4, 10.6, 86.4, 0, 0, 20], [-17.6, 10.4, 86.0, 0, 0, 20],
  [150, 7.7, -54, -0.4], [166, 8.8, -92, 2.4], [190, 8.6, -95, 0], [137, 8.9, -108, 0], [186, 11.9, -130, 1.17], [122.3, 15.5, -79.8, -0.8],
  [149.9, 5.6, 110.5, 1.6], [162, 8.9, 134, 1.57], [158.1, 6.9, 168.7, -1.6], [190, 9.8, 150, 0], [178, 10.2, 168, 2.4], [128.1, 11.2, 150.5, 0],
  [239.6, 9.8, 20.5, 0.77], [264, 8.7, -6, 1.57], [280, 7.8, 34, 2.6], [252, 8.9, 48, 1.57], [276, 7.7, 62, 0.8], [300, 6.8, 34, 0],
  [140, 8, 12, 2.37], [196, 11.7, 60, 0.4], [168, 8.3, 70, 1.2]
];
/** Places worth standing on that nobody can walk to: [x0, x1, z0, z1, y]. */
const SKY = [[-12.9, -7.1, 22.2, 46.2, 10.6], [1.1, 6.9, 22.2, 46.2, 10.6], [-26.2, -17.8, -17, -15, 7.6], [29.2, 31.95, -29.95, -26.8, 5], [21, 31, -44.9, -43.1, 11.5], [1, 11, -52.1, -50.3, 11.5], [-.2, 2.8, -61, -58, 11.2], [-41.2, -34.4, 64, 73.2, 7.64], [-36, -34, 73.9, 81.3, 8.98], [-74.4, -63.6, 93.5, 94.7, 4.1], [39.6, 42.4, -83.6, -80.8, 11.42], [14.2, 17, -71, -68.2, 6], [-6.6, 10.6, -111.6, -94.4, 9], [14.4, 43.6, -96.6, -79.4, 6.2], [20.4, 45.6, -71.6, -64.6, 5], [-22.2, -3.8, 102.4, 105.2, 8.4], [6.0, 21.6, 72.4, 74.0, 7.4], [-29.8, -28.0, 98.4, 106.0, 13.2],
  [173, 175.1, -141.1, -139, 9.78], [292, 294.3, 11, 13.1, 10.41], [243.7, 256.3, -3.3, -0.7, 4.9], [254.3, 263.4, 11.9, 19.2, 4.9], [199.3, 203.9, -127.2, -122.4, 13.7], [185.6, 189.2, -75.3, -71.7, 6.46], [197.2, 204.8, 176.5, 178.6, 6.33], [259.5, 264.6, -4.6, 0.6, 7.9], [249.7, 254.3, 1.3, 4.9, 6.6], [261.2, 267.1, 64.9, 70.7, 6.35]];
const LEAN = { hp: [0, 0, 0], hr: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], sq: [0], rt: [0, 0, 0] };
Object.assign(HERO, {
  // ---- an underarm throw that goes straight into holding on
  yarnT: clip(.34, [
    { t: 0, lg: [0], rh: [-.34, .34, -.10], lh: [.22, .62, .30], hr: [.10, -.30, 0], ch: [.06, -.30, 0], hd: [-.20, .5, 0], hp: [0, -.07, -.02], sq: [-.08], fl: [.03, 0, .12, 0, .1], fr: [-.03, 0, -.10, 0, -.2] },
    { t: .09, e: 'in', rh: [-.12, .92, .42], lh: [.34, .44, .04], hr: [-.04, .22, 0], ch: [-.10, .26, 0], hd: [-.28, -.4, 0], hp: [0, .03, .06], sq: [.12] },
    { t: .34, rh: [-.12, .98, .30], lh: [.10, .88, .30], hr: [-.06, 0, 0], ch: [-.12, 0, 0], hd: [-.30, 0, 0], sq: [.10] }], { hold: true }),
  // ---- both paws on the thread, legs loose
  swing: clip(.9, [
    { t: 0, ...LEAN, lg: [0], rh: [-.10, .99, .40], lh: [.07, .87, .40], ch: [-.12, 0, 0], hd: [-.34, 0, 0], sq: [.10], fl: [.05, .05, .06, -.1, .1], fr: [-.05, .10, -.04, .4, -.1] },
    { t: .45, fl: [.05, .09, -.02, .3, .1], fr: [-.05, .05, .06, 0, -.1], sq: [.08] },
    { t: .9, fl: [.05, .05, .06, -.1, .1], fr: [-.05, .10, -.04, .4, -.1], sq: [.10] }], { loop: true }),
  // ---- letting go at the top of it: a tuck, a turn, and arms out
  flyoff: clip(.72, [
    { t: 0, lg: [0], rt: [0, 0, 0], rh: [-.12, .98, .38], lh: [.12, .88, .38], sq: [.14], hd: [-.3, 0, 0], fl: [.05, .06, -.08, .4, .1], fr: [-.05, .10, -.10, .6, -.1] },
    { t: .14, e: 'in', rt: [.9, 0, 0], rh: [-.26, .40, .26], lh: [.26, .40, .26], sp: [.35, 0, 0], ch: [.35, 0, 0], hd: [.4, 0, 0], sq: [-.08], hp: [0, -.03, 0], fl: [.03, .20, .16, .1, .1], fr: [-.03, .20, .16, .1, -.1] },
    { t: .40, e: 'lin', rt: [5.2, 0, 0], sp: [.35, 0, 0], ch: [.35, 0, 0], hd: [.3, 0, 0] },
    { t: .56, e: 'out', rt: [6.283, 0, 0], rh: [-.48, .72, .06], lh: [.48, .72, .06], sp: [0, 0, 0], ch: [-.10, 0, 0], hd: [-.05, 0, 0], sq: [.10], fl: [.07, .08, .10, -.3, .1], fr: [-.07, .14, -.06, .5, -.1] },
    { t: .72, rt: [6.283, 0, 0], rh: [-.48, .74, .04], lh: [.48, .74, .04], sq: [.07] }], { wrapPitch: true, hold: true }),
  glide: clip(.5, [
    { t: 0, lg: [0], rt: [0, 0, 0], rh: [-.46, .74, .06], lh: [.46, .74, .06], ch: [-.08, 0, 0], sq: [.09], fl: [.07, .08, .10, -.3, .1], fr: [-.07, .14, -.06, .5, -.1] },
    { t: .5, rh: [-.48, .70, .04], lh: [.48, .78, .04], sq: [.06], fl: [.07, .12, .04, -.1, .1], fr: [-.07, .09, .02, .2, -.1] }], { hold: true }),
  // ---- flying up a thread that is being wound in
  zipF: clip(.6, [
    { t: 0, lg: [0], rt: [0, 0, 0], hp: [0, -.10, 0], sq: [-.20], rh: [-.10, .96, .40], lh: [.08, .84, .40], hd: [-.35, 0, 0], ch: [-.05, 0, 0], fl: [.05, 0, .06, 0, .1], fr: [-.05, 0, -.06, 0, -.1] },
    { t: .12, e: 'out', hp: [0, .04, 0], sq: [.18], rt: [.35, 0, 0], rh: [-.10, 1.04, .38], lh: [.26, .52, .10], hd: [-.45, 0, 0], fl: [.05, .04, -.16, .9, .1], fr: [-.05, .10, -.10, .7, -.1] },
    { t: .6, rt: [.45, 0, 0], sq: [.12], fl: [.05, .08, -.14, .8, .1], fr: [-.05, .05, -.18, 1.0, -.1] }], { hold: true }),
  // ---- throw, dig the heels in, and heave
  yank: clip(.95, [
    { t: 0, lg: [0], rh: [-.34, .34, -.10], lh: [.22, .62, .30], hr: [.10, -.30, 0], ch: [.06, -.30, 0], hd: [-.20, .5, 0], hp: [0, -.07, -.02], sq: [-.08], fl: [.03, 0, .12, 0, .1], fr: [-.03, 0, -.10, 0, -.2] },
    { t: .10, e: 'in', rh: [-.12, .90, .44], lh: [.30, .50, .10], hr: [-.02, .22, 0], ch: [-.08, .26, 0], hd: [-.28, -.4, 0], hp: [0, .03, .06], sq: [.12] },
    { t: .22, rh: [-.14, .78, .42], lh: [.06, .66, .40], hr: [.04, 0, 0], ch: [0, 0, 0], hd: [-.25, 0, 0], hp: [0, -.06, .04], sq: [-.02], fl: [.05, 0, .20, 0, .2], fr: [-.05, 0, -.14, 0, -.4] },
    { t: .36, e: 'in', rh: [-.30, .42, .02], lh: [-.06, .44, .10], hr: [-.22, -.55, 0], ch: [-.10, -.45, 0], hd: [0, .8, 0], hp: [0, -.14, -.10], sq: [-.12], fl: [.06, 0, .22, -.2, .2], fr: [-.06, 0, -.20, 0, -.6] },
    { t: .62, rh: [-.32, .40, 0], sq: [.02] }, { t: .95, ...LEAN, rh: [-.35, .36, .08], lh: [.35, .36, .08], fl: [.03, 0, .05, 0, .2], fr: [-.03, 0, -.05, 0, -.2] }])
});
/** One thread between two points: three plies twisted together, with a little slack and a wave that runs along it. */
export class Strand {
  constructor(scene) {
    const N = this.N = 30, R = 5, P = this.P = new THREE.BufferAttribute(new Float32Array(N * R * 3), 3), U = new Float32Array(N * R * 2), ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { U.set([i / (N - 1), j / R], (i * R + j) * 2); if (i < N - 1) { const a = i * R + j, b = i * R + (j + 1) % R; ix.push(a, b, a + R, b, b + R, a + R); } }
    const g = new THREE.BufferGeometry(); P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); this.m = new THREE.ShaderMaterial({ uniforms: { uL: { value: 1 }, uC: { value: new THREE.Color(BLUE) }, uK: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform float uL,uK; uniform vec3 uC; void main(){ float s=fract(vU.x*uL*9.+vU.y*2.); float k=.55+.55*sin(s*3.1416); gl_FragColor=vec4(uC*k*uK,1.); }' });
    this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.visible = false; scene.add(this.o); this.end = once('yarnball', m => { const c = new THREE.SphereGeometry(.085, 14, 10); m.add(c, BLUE); for (let i = 0; i < 7; i++) m.add(new THREE.TorusGeometry(.082, .012, 5, 18), i % 2 ? '#8cc6f0' : '#3f86c2', { rx: i * 1.3, ry: i * .9, rz: i * .5 }); return m; }); this.end.visible = false; scene.add(this.end);
  }
  hide() { this.o.visible = this.end.visible = false; }
  /** a: paw, b: far end. sag: metres of slack. wave: how far the thread still wriggles. */
  draw(a, b, sag, wave, t, lit = 1, ball = true) {
    const N = this.N, P = this.P, d = y3.subVectors(b, a), L = d.length() || .01; d.divideScalar(L); const s = y4.crossVectors(d, UP); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); const ux = s.y * d.z - s.z * d.y, uy = s.z * d.x - s.x * d.z, uz = s.x * d.y - s.y * d.x, r = .017;
    for (let i = 0; i < N; i++) { const u = i / (N - 1), h = 4 * u * (1 - u), w = Math.sin(u * L * 2.1 - t * 34) * wave * h, q = Math.cos(u * L * 1.7 - t * 29) * wave * h * .6, x = a.x + d.x * L * u + s.x * w, y = a.y + d.y * L * u - sag * h + s.y * w + q, z = a.z + d.z * L * u + s.z * w; for (let j = 0; j < 5; j++) { const g = j * 1.2566, c = Math.cos(g) * r, e = Math.sin(g) * r; P.setXYZ(i * 5 + j, x + s.x * c + ux * e, y + s.y * c + uy * e, z + s.z * c + uz * e); } }
    P.needsUpdate = true; this.m.uniforms.uL.value = L; this.m.uniforms.uK.value = lit; this.o.visible = true; this.end.visible = ball; this.end.position.copy(b); this.end.rotation.set(t * 9, t * 7, 0);
  }
}
const cy = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), DYES = ['#d8503f', '#e8b23c', '#4f9a6a', '#7a63b8', '#d9729c'];
/** A wooden embroidery hoop with a screw on top and a bit of cloth stretched across the back half. */
const hoop = () => once('hoop', m => { m.add(new THREE.TorusGeometry(.50, .045, 10, 40), '#c79a5e').add(new THREE.TorusGeometry(.43, .030, 8, 40), '#a8743c').add(cy(.05, .05, .16, 10), '#d9b25a', { y: .56, shine: true }).add(cy(.022, .022, .26, 8).rotateZ(1.571), '#d9b25a', { y: .56, shine: true }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; m.add(new THREE.TorusGeometry(.066, .015, 6, 12), i % 2 ? BLUE : '#f3e2c4', { x: Math.sin(a) * .47, y: Math.cos(a) * .47, rx: 1.571, ry: -a, rz: 0, order: 'ZYX' }); } return m; });
const balloon = i => once('ball' + i % 5, m => { const g = new THREE.SphereGeometry(.72, 26, 20), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y < 0) { const s = 1 - .30 * (y / .72) ** 2; p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); p.setY(k, y * 1.18); } } g.computeVertexNormals(); m.add(g, DYES[i % 5], { shine: false }).add(new THREE.ConeGeometry(.07, .10, 10), DYES[i % 5], { y: -.88 }).add(new THREE.SphereGeometry(.13, 10, 8), '#fff', { x: -.30, y: .30, z: .50, s: [.6, 1, .3] }); return m; });
const cord = h => { const o = once('cord1', m => m.add(cy(.014, .014, 1, 6).translate(0, .5, 0), '#d9c6a0')); o.scale.y = h; return o; };
export const ballOfYarn = () => once('bigyarn', m => { m.add(new THREE.SphereGeometry(.17, 22, 16), '#3f86c2'); for (let i = 0; i < 11; i++) m.add(new THREE.TorusGeometry(.166, .016, 6, 26), ['#8cc6f0', BLUE, '#2f6fa8'][i % 3], { rx: i * 1.3, ry: i * .9, rz: i * .5 }); return m.add(cy(.012, .012, .5, 8), '#d9b25a', { x: .05, y: .10, rz: .8, shine: true }).add(cy(.012, .012, .5, 8), '#d9b25a', { x: -.05, y: .10, rz: -.7, rx: .3, shine: true }); });
// ------------------------------------------------------------------ what Bluebeary does with it
Object.assign(OWN, {
  swing(dt, I, G, F) {
    const h = this.hk, v = this.sv, p = this.pos, w = this.want(), c = h.at; this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); let y = this.gy + this.y; const n = 2, s = dt / n, y0 = y;
    for (let i = 0; i < n; i++) {
      v.y -= 17 * s; if (w) { v.x += w.x * 9.5 * s; v.z += w.z * 9.5 * s; } const k = Math.exp(-(w ? .10 : .55) * s); v.multiplyScalar(k); const m = v.length(); if (m > 12.5) v.multiplyScalar(12.5 / m); p.x += v.x * s; y += v.y * s; p.z += v.z * s; this.hL = Math.max(this.hT, this.hL - (this.t < .1 ? 3 : 8.5) * s);
      let dx = p.x - c.x, dy = y + HAND - c.y, dz = p.z - c.z; const L = Math.hypot(dx, dy, dz) || 1; if (L > this.hL) { dx /= L; dy /= L; dz /= L; p.x = c.x + dx * this.hL; y = c.y + dy * this.hL - HAND; p.z = c.z + dz * this.hL; const o = v.x * dx + v.y * dy + v.z * dz; if (o > 0) { v.x -= dx * o; v.y -= dy * o; v.z -= dz * o; } }
      const ox = p.x, oz = p.z; if (F.push(p, this.r, y + STEP, y + .95)) { const nx = p.x - ox, nz = p.z - oz, l = Math.hypot(nx, nz); if (l > 1e-4) { const o = (v.x * nx + v.z * nz) / l; if (o < 0) { v.x -= nx / l * o * 1.5; v.z -= nz / l * o * 1.5; if (o < -4 && G.time - (this.bmT || 0) > .3) { this.bmT = G.time; G.audio.play('thud', .5); this.bear.kick(1.4); } } } }
      const g = F.ground(p.x, p.z, y + STEP); if (g > -Infinity && y < g + .10) { y = g + .10; if (v.y < 0) v.y = 0; }
    }
    const g = F.ground(p.x, p.z, y + STEP); this.gy = g === -Infinity ? this.gy : g; this.y = Math.max(0, y - this.gy); this.vy = v.y; const sp = Math.hypot(v.x, v.z); if (w) this.face(Math.atan2(w.x, w.z), 6, dt); else if (sp > 3 && Math.abs(angDiff(this.yaw, Math.atan2(v.x, v.z))) < 1.4) this.face(Math.atan2(v.x, v.z), 4, dt);
    const spd = v.length(); if (spd > 9 && (this.whT = (this.whT || 0) - dt) < 0) { this.whT = .5; G.audio.play('dodge'); } if (spd > 8 && Math.random() < dt * 30) G.fx.add.emit(y1.set(p.x + rand(-.3, .3), y + rand(.2, .9), p.z + rand(-.3, .3)), y2.copy(v).multiplyScalar(-.12), { life: .35, s0: .03, c: [.6, 1.3, 2.2], st: .07 });
    if (this.t > .16 && this.anim.name === 'yarnT') this.anim.play('swing', { fade: .16 }); if (this.t > .4 && y - g < .3 && sp < .7 && !w && this.y < .4) this.loose(true); if (this.t > 25) this.loose();
  },
  air(dt, I, G, F) {
    const w = this.want(), sp = Math.hypot(this.vel.x, this.vel.z); if (w) { this.vel.x += w.x * 13 * dt; this.vel.z += w.z * 13 * dt; const m = Math.hypot(this.vel.x, this.vel.z), M = Math.max(6, sp); if (m > M) { this.vel.x *= M / m; this.vel.z *= M / m; } this.face(Math.atan2(w.x, w.z), 7, dt); } else { const k = Math.exp(-.7 * dt); this.vel.x *= k; this.vel.z *= k; }
    if (this.anim.done || (this.anim.name === 'flyoff' && this.anim.t > .70)) if (this.anim.name !== 'glide') this.anim.play('glide', { fade: .2 }); if (!this.fell && this.t > .05) return this.touch_();
    if (this.hit && this.t > .12 && this.vy < 5) { const h = this.gy + this.y, g = this.gy, y = this.y; this.gy = h; this.y = 0; let n = null; for (const d of [w ? Math.atan2(w.x, w.z) : this.yaw, Math.atan2(this.vel.x, this.vel.z)]) if (n ||= this.scale(d)) break; if (n) { this.fell = false; this.vy = 0; this.vel.set(0, 0, 0); this.climb(n); } else { this.gy = g; this.y = y; } }
  },
  zip(dt, I, G) {
    const a = this.za, b = this.zb, t = this.t - .11, u = clamp(t / this.zT); this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); this.face(this.zy, 18, dt); if (t < 0) return; if (this.anim.name === 'yarnT') { this.anim.play('zipF', { fade: .05 }); G.audio.play('zip', 1); G.fx.dust(this.pos, 8, .8); this.bear.kick(1.6); }
    const e = u * u * (3 - 2 * u) * .55 + u * .45, i = 1 - e, x = i * i * a.x + 2 * i * e * this.zc.x + e * e * b.x, z = i * i * a.z + 2 * i * e * this.zc.z + e * e * b.z, y = i * i * a.y + 2 * i * e * this.zc.y + e * e * b.y; this.pos.x = x; this.pos.z = z; this.y = y - this.gy; if (Math.random() < dt * 40) G.fx.add.emit(y1.set(x, y + .5, z), y2.set(rand(-.4, .4), -1.5, rand(-.4, .4)), { life: .3, s0: .03, c: [.6, 1.3, 2.2], st: .08 });
    if (u >= 1) { this.gy = b.y; this.y = 0; this.vy = 0; this.fell = false; this.ride = false; this.safe.set(b.x, b.y, b.z); this.lx = b.x; this.lz = b.z; G.yarnOff(); this.set('free'); const w = this.want(); if (w) { this.vel.set(w.x * 3, 0, w.z * 3); } this.anim.play('land', { fade: .06, speed: w ? 1.6 : 1.2 }); G.audio.play('step', 1); G.fx.dust(this.pos, 5, .6); G.noise(this.pos, this.soft ? 1.4 : 2.6, .6); }
  },
  yank(dt, I, G) {
    const e = this.vic, k = this.yk, t = this.t; this.move(0, 0, dt, 18); this.face(this.zy, 16, dt); if (t > .24 && !this.done) {
      this.done = true; this.bear.kick(1.5); G.audio.play('stretch'); G.audio.play('heavy'); if (k?.pull) { k.pull(); k.pull = null; } if (e && !e.dead) { this.was = e.calm; e.token = false; e.ride = true; this.ea = e.pos.clone(); this.eT = clamp(dist(e.pos, this.pos) / 13, .30, .62); e.blindT = 9; e.mode2('dazed', 'tugged', { fade: .05 }); e.yaw = this.yaw + Math.PI; e.bear.setFace('hurt'); G.audio.play('yelp', e.T.small ? 1.4 : 1); if (e.box) e.popOut(); }
    }
    if (e && this.done && e.ride) {
      const u = clamp((t - .24) / this.eT), a = this.ea, b = this.eb; e.pos.x = lerp(a.x, b.x, u); e.pos.z = lerp(a.z, b.z, u); const y = lerp(a.y, b.y, u * u) + Math.sin(u * 3.14) * Math.max(.5, .25 * dist(a, b) * (a.y - b.y > 1 ? .4 : 1)); e.gy = b.y; e.y = Math.max(0, y - b.y); e.vel.set(0, 0, 0);
      if (u >= 1) { e.ride = false; e.y = 0; e.gy = b.y; e.fell = false; e.safe.copy(b); e.lx = b.x; e.lz = b.z; G.yarnOff(); G.audio.play('flump'); G.audio.play('thud', .9); G.fx.dust(e.pos, 14, 1); G.fx.fluff(y1.copy(e.pos).lift(.3), UP, 12); G.shake(.25); G.input.rumble(.6, 110); this.landed_ = t; e.home?.copy(b); if (this.was) { G.noise?.(this.pos, 2.5, .7); this.st = 'free'; this.t = 0; this.grab({ k: 'hug', e, snatch: true }); return; } e.blindT = 1.7; e.hurt(this.yDmg || 15, this, { kb: 0, gd: 45, exec: false }); if (!e.dead) { if (G.story) e.mode2('dazed', 'dazed', { fade: .08 }); else e.shatter(this.yaw + Math.PI, true); } this.g.noise?.(this.pos, 6, .9); this.set('free'); this.anim.play(null, { fade: .2 }); return; }
    }
    if (!e && t > .55) { G.yarnOff(); if (t > .8 || this.want()) { this.set('free'); this.anim.play(null, { fade: .16 }); } } else if (t > 1.6) { if (e) e.ride = false; G.yarnOff(); this.set('free'); }
  }
});
Object.assign(Hero.prototype, {
  /** Down again after a swing. */
  touch_() { const sp = Math.hypot(this.vel.x, this.vel.z); this.st = 'free'; this.t = 0; this.anim.play(sp > 5 ? 'roll' : 'land', { fade: .06, at: sp > 5 ? .10 : 0, speed: 1.1 }); this.g.fx.dust(this.pos, 8, .7); },
  /** Lets go of the hoop with whatever speed there is. */
  loose(soft) { const G = this.g, v = this.sv; G.yarnOff(); this.ride = false; this.fell = true; this.hkL = this.hk; this.hkT = G.time; this.hk = null; if (soft) { this.vy = 0; this.vel.set(v.x, 0, v.z); this.set('air', 'glide', { fade: .12 }); return; } const sp = Math.hypot(v.x, v.z), k = clamp(sp / 5), w = this.want(); this.vel.set(v.x * 1.06, 0, v.z * 1.06); if (w && sp < 4) { this.vel.x += w.x * 2.5; this.vel.z += w.z * 2.5; } this.vy = Math.max(1.5, v.y * .85 + 4.4 * (.4 + .6 * k)); this.set('air', sp > 4.5 ? 'flyoff' : 'glide', { fade: .08 }); G.audio.play('dodge'); G.fx.star(y1.copy(this.pos).lift(.6), .7, [.7, 1.5, 2.6], .14); this.bear.kick(1.2); },
  hook(h) { const G = this.g, F = G.field, p = this.pos; if (this.st === 'aim') this.unaim(); this.cr = false; if (!this.sh) this.sheath(true); const c = h.at, w = this.want(), y = this.gy + this.y, dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz) || 1; this.hk = h; let g = -1; for (let i = 0; i < 25; i++) { const a = i * .785, r = i ? 1.2 * Math.ceil(i / 8) : 0; g = Math.max(g, F.ground(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r, c.y - 3)); } if (!isFinite(g)) g = this.gy; this.hL = Math.hypot(dx, c.y - y - HAND, dz); this.hT = Math.min(this.hL, clamp(c.y - g - HAND - .55, 2.0, h.L || 7.2));
    const f = w ? y1.set(w.x / w.l, 0, w.z / w.l) : l > 1.2 ? y1.set(dx / l, 0, dz / l) : fwd(G.cam.head, y1), s0 = Math.hypot(this.vel.x, this.vel.z); this.sv = V(this.vel.x, this.fell ? this.vy : 0, this.vel.z); const add = Math.max(0, 6.4 - s0 * .5); this.sv.x += f.x * add; this.sv.z += f.z * add; if (!this.fell || this.vy < 0) this.sv.y = Math.max(this.sv.y, this.fell ? -5 : 4.5); this.ride = true; this.fell = false; this.vel.set(0, 0, 0); this.set('swing', 'yarnT', { fade: .05 }); G.yarnTo(c, 'hold'); G.audio.play('throw'); h.sway = 1; h.used = true; },
  zipTo(q) { const b = q.at, G = this.g, p = this.pos, y = this.gy + this.y; if (this.st === 'aim') this.unaim(); this.cr = false; if (!this.sh) this.sheath(true); this.za = V(p.x, y, p.z); this.zb = b; const l = Math.hypot(b.x - p.x, b.z - p.z), k = clamp((l - 1.1) / (l || 1), 0, .7); this.zc = V(lerp(p.x, b.x, k * .75), b.y + q.h, lerp(p.z, b.z, k * .75)); this.zT = clamp(Math.hypot(l, b.y - y) / 13, .30, .80); this.zy = l > .1 ? yawTo(p, b) : this.yaw; this.ride = true; this.fell = false; this.vy = 0; this.vel.set(0, 0, 0); this.set('zip', 'yarnT', { fade: .05 }); G.yarnTo(q.edge, 'hold'); G.audio.play('throw'); },
  /** Pulls a bear, or a thing, this way. */
  yank_(e, tie) { const G = this.g, F = G.field; if (this.st === 'aim') this.unaim(); if (e && !this.sh && G.story) this.sheath(true); this.vic = e; this.yk = tie ? { pull: tie.pull } : null; this.done = false; const at = e ? e.pos : tie.at; this.zy = yawTo(this.pos, at); if (e) { let b = null; for (const a of [0, .5, -.5, 1, -1, 1.7, -1.7]) for (const r of [1.05, .8]) { const x = this.pos.x + Math.sin(this.zy + a) * r, z = this.pos.z + Math.cos(this.zy + a) * r; if (!F) { b ??= V(x, 0, z); continue; } const g = F.ground(x, z, this.gy + STEP); if (!b && Math.abs(g - this.gy) < STEP && !F.solid(x, z, .24, g + STEP, g + .9)) b = V(x, g, z); } this.eb = b || this.pos.clone().setY(this.gy); } this.ykT = 0; this.set('yank', 'yank', { fade: .05 }); G.yarnTo(e || tie.at, e ? 'bear' : 'hold'); G.audio.play('throw'); this.inv = Math.max(this.inv, .35); }
});
{ const pin = Hero.prototype.pin; Hero.prototype.pin = function (p) {   // hang along the thread, and trail behind the swing
  pin?.call(this, p); if (this.st !== 'swing' || !this.hk || !this.sv) return; const c = this.hk.at, dx = c.x - this.pos.x, dy = c.y - (this.gy + this.y + HAND), dz = c.z - this.pos.z, s = Math.sin(this.yaw), k = Math.cos(this.yaw), f = dx * s + dz * k, r = dx * k - dz * s, w = smooth(.05, .3, this.t), vf = (this.sv.x * s + this.sv.z * k) / 14; const a = clamp(Math.atan2(f, dy), -1.15, 1.15) * .85, b = clamp(Math.atan2(r, dy), -.9, .9) * .8;
  p.rt[0] += a * w; p.rt[2] -= b * w; p.hr[0] += clamp(vf * .5, -.35, .35) * w; for (const q of ['fl', 'fr']) { p[q][2] -= clamp(vf, -1, 1) * .16 * w; p[q][3] += clamp(vf, -1, 1) * .5 * w; } }; }
{ const hurt = Hero.prototype.hurt; Hero.prototype.hurt = function (d, from, o) { if (this.g.story && (this.st === 'zip' || this.st === 'yank' && this.done)) return null; const s = this.st === 'swing', r = hurt.call(this, d, from, o); if (s && this.st !== 'swing') { const v = this.sv; this.g.yarnOff(); this.ride = false; this.fell = true; this.vy = Math.max(0, v.y * .4); this.hk = null; } return r; }; }
// ------------------------------------------------------------------ what the world offers it
export const Yarn = {
  yarnOff() { this.yr && (this.yr.to = null); this.yr?.s.hide(); },
  yarnTo(at, how) { const y = this.yr ??= { s: new Strand(this.scene) }; y.to = at; y.how = how; y.t = 0; },
  /** Hoops, and one button each for whoever swings through. */
  stockY(n) {
    const O = this.open, S = this.scene, F = this.field, in_ = (x, z) => (O.where(x, z) || 'home') === n; this.hoops ??= [];
    HOOPS.forEach((q, i) => { if (!in_(q[0], q[2])) return; if (!this.hoops.some(h => h.i === i)) { const out = n === 'garden' || n === 'fort' || n === 'meadow' || n === 'wood' || n === 'fields' || n === 'shore', g = new THREE.Group(), o = hoop(), at = V(q[0], q[1], q[2]), top = out ? 2.4 : (q[5] || 15) - q[1]; o.position.y = -.12; g.position.set(q[0], q[1] + .5, q[2]); const c = cord(top - .4); c.position.y = .5; g.add(o, c); if (out) { const b = balloon(i); b.position.y = top + .82; b.rotation.y = i; g.add(b); } g.rotation.y = q[3]; S.add(g); this.hoops.push({ i, g, o, at, out, yaw: q[3], L: q[4], sway: 0, ph: i * 1.7 }); }
      const s = Math.sin(q[3]), c = Math.cos(q[3]); if (this.sv.got['h' + i]) return; let y = q[1] - 4.4; const x = q[0] + s * 4.3, z = q[2] + c * 4.3, g = F.ground(x, z, y); if (g > y - .8) y = g + .8; const b = goldButton(); b.scale.setScalar(.72); this.prizes.push(new Prize(S, b, { x, y: y - .55, z }, { tag: 'h' + i, r: 1.15, h: .8, get: z => { this.sv.got['h' + i] = 1; this.audio.play('button'); this.fx.star(z.o.position, .9, [2, 1.5, .6], .25); this.earn(1); this.save(); } })); });
    if (n === 'shop' && !this.sv.flags.yarn) this.prizes.push(new Prize(S, ballOfYarn(), { x: .4, y: 0, z: 13.2 }, { tag: 'yarn', r: 1.1, h: .5, glow: [.5, 1.1, 2], get: () => { this.sv.flags.yarn = this.sv.flags.yarnC = 1; this.audio.play('ready'); this.goal = null; this.save(); this.yarnCard(); } }));
  },
  yarnCard() { this.hud.gift('Found', 'A ball of yarn', 'Swing from the wooden hoops, zip up to high shelves, and pull bears off them. Look at something high to see what it will catch.', 'yarn'); },
  /** Is there somewhere to stand there that belongs to the map? */
  known(v) { for (const s of SKY) if (v.x > s[0] && v.x < s[1] && v.z > s[2] && v.z < s[3] && Math.abs(v.y - s[4]) < .8) return true; if (!this.nav) return false; const i = this.nav.near(v, 3), q = this.nav.p[i]; return !!q && Math.hypot(q[0] - v.x, q[2] - v.z) < 1.3 && Math.abs(q[1] - v.y) < .6; },
  /** The best thing to throw at from here. */
  yarnAim() {
    if (!this.field) return null;
    const P = this.player, p = P.pos, F = this.field, st = P.st; if (!this.sv?.flags.yarn || !(st === 'free' || st === 'noto' || st === 'air') || this.sf || this.talk?.id === 'red' || this.state !== 'play' || P.dead) return null; const air = P.fell || P.y > .3, y = p.y, hd = this.cam.head, eye = y + 1.1; let b = null, no = null, bs = 1e9; if (F.roof(p.x, p.z, y + .9) < y + 1.7) return null;
    const see = v => { y1.copy(v).project(this.lens); return y1.z < 1 && Math.abs(y1.x) < .96 && y1.y < 1.25 && y1.y > -.9 ? Math.abs(y1.x) : -1; }, clear = v => { y2.set(p.x, y, p.z); return F.sees(y2, eye, v, v.y); }, over = v => { y2.set(p.x, y, p.z); return F.roof(p.x, p.z, y + .9) > v.y + 1.6 && F.sees(y2, v.y + 1.5, v, v.y); }, hot = this.foes.some(e => !e.dead && !e.calm && dist(e.pos, p) < 11);
    for (const e of this.foes) { if (e.dead || e.boss || e.ride || e.st === 'hugged' || e.st === 'box') continue; const h = e.gy - P.gy, d = dist(e.pos, p); if (h < 1.6 || h > 7.5 || d > YANK || air || !brink(F, e, p)) continue; y3.copy(e.pos).lift(.8 * e.bear.scale); const s = d > 1 ? Math.abs(angDiff(hd, yawTo(p, e.pos))) : 0; if (s > .7 || (!clear(y3) && !(d < 7 && over(y3)))) continue; const k = s + d * .03 - .5; const why = big(e) && !this.has('strong') ? 'Too heavy to pull' : (P.ykT || 0) < 0 ? 'Winding the yarn back in' : ''; if (why) no ??= { t: 'no', e, label: why, mute: true }; else if (k < bs) { bs = k; b = { t: 'yank', e, label: 'Yank down' }; } }
    for (const o of this.ties || []) { if (o.off?.()) continue; const d = Math.hypot(o.at.x - p.x, o.at.z - p.z, o.at.y - eye); if (d > (o.r || 10) || d < .8 || air) continue; const s = Math.abs(angDiff(hd, yawTo(p, o.at))); if (s > .8) continue; y3.set(p.x, eye, p.z).sub(o.at).setLength(.6).add(o.at); if (!clear(y3)) continue; const k = s + d * .03 - .5; if (k < bs) { bs = k; b = { t: 'pull', at: o.at, tie: o, label: o.label }; } }
    if (!this.bossId) for (const h of this.hoops || []) { const c = h.at, d = Math.hypot(c.x - p.x, c.y - eye, c.z - p.z); if (d > REACH || c.y < y + 1.9 || (h === P.hkL && this.time - P.hkT < .9)) continue; const l = Math.hypot(c.x - p.x, c.z - p.z), a = l > 2.4 ? Math.abs(angDiff(hd, yawTo(p, c))) : .3; if (a > (air ? 1.35 : .8) || !clear(c)) continue; const k = a * .8 + d * .03 - (air ? .8 : .10); if (k < bs) { bs = k; b = { t: 'swing', at: c, h, label: 'Swing' }; } }
    if (!b || air) { const z = this.ledge(clear, air); if (z && z.s < bs) b = { t: 'zip', at: z.edge, z, label: 'Zip up' }; } b ??= no; if (b) b.hot = hot; return b;
  },
  /** The nearest edge up there with room behind it, along the way the camera looks. Looking up reaches for higher ones. */
  ledge(clear, air) {
    const P = this.player, p = P.pos, F = this.field, y = p.y, el = clamp(.55 + (.24 - this.cam.pitch) * 1.8, .1, 1.4); let b = null, bs = 1e9; for (const a of [0, .17, -.17, .36, -.36, .58, -.58]) { const s = Math.sin(this.cam.head + a), c = Math.cos(this.cam.head + a), X = r => p.x + s * r, Z = r => p.z + c * r; for (let r = .9; r < 9.4; r += .6) {
      let top = y + 7.7; for (let k = 0; k < 4; k++) { const g = F.ground(X(r), Z(r), top); if (g < y + (air ? .7 : 1.95)) break; top = g - .4; if (F.ground(X(r - .6), Z(r - .6), g + .3) > g - .5) continue; const v = Math.abs(a) * 1.1 + Math.abs(Math.atan2(g - y - .8, r) - el) * .45 + r * .035 + .30; if (v >= bs) continue;
        let lo = r - .6, hi = r; for (let i = 0; i < 4; i++) { const m = (lo + hi) / 2; if (F.ground(X(m), Z(m), g + .1) > g - .4) hi = m; else lo = m; } y4.set(X(lo - .08), g + .12, Z(lo - .08)); if (!clear(y4)) continue;
        for (const o of [.42, .8, 1.2]) { const q = hi + o, x = X(q), z = Z(q), g2 = F.ground(x, z, g + .35); if (Math.abs(g2 - g) > .35 || F.solid(x, z, .26, g2 + .05, g2 + 1) || F.roof(x, z, g2 + .1) < g2 + 1.15) continue; y3.set(x, g2, z); if (!this.known(y3)) continue; const h = this.fly(p, y, y3, .75) ? .75 : this.fly(p, y, y3, 1.9) ? 1.9 : 0; if (!h) continue; bs = v; b = { at: y3.clone(), s: v, h, edge: V(X(hi), g + .04, Z(hi)) }; break; } } } } return b;
  },
  /** Would a bear fit all the way along? */
  fly(p, y, b, up) { const F = this.field, l = Math.hypot(b.x - p.x, b.z - p.z), k = clamp((l - 1.1) / (l || 1), 0, .7) * .75, cx = lerp(p.x, b.x, k), cz = lerp(p.z, b.z, k), cyy = b.y + up; for (let i = 1; i < 8; i++) { const e = i / 8, q = 1 - e, x = q * q * p.x + 2 * q * e * cx + e * e * b.x, z = q * q * p.z + 2 * q * e * cz + e * e * b.z, h = q * q * y + 2 * q * e * cyy + e * e * b.y; if (F.solid(x, z, .16, h + .30, h + .85)) return false; } return true; },
  /** Throws at whatever is being offered. */
  yarn_(k) {
    const P = this.player; if (P.st === 'swing') { if (P.t > .18) P.loose(); return true; } k ??= this.yt; if (!k || k.mute) return false; if (!(P.st === 'free' || P.st === 'noto' || P.st === 'air')) return false; this.ask = null; if (!this.sv.flags['y_' + k.t]) this.sv.flags['y_' + k.t] = 1;
    if (k.t === 'swing') P.hook(k.h); else if (k.t === 'zip') P.zipTo(k.z); else if (k.t === 'yank') { P.yank_(k.e); P.ykT = -REEL; } else if (k.t === 'pull') P.yank_(null, k.tie); return true;
  },
  /** After everyone has moved: the thread, the hoops, and what it could catch next. */
  yarnTick(dt) {
    const P = this.player, y = this.yr, t = this.time; if ((P.ykT || 0) < 0) P.ykT = Math.min(0, P.ykT + dt); for (const h of this.hoops || []) { const d = Math.hypot(h.at.x - P.pos.x, h.at.z - P.pos.z); h.g.visible = d < (h.out ? 62 : 40); if (!h.g.visible) continue; h.sway = damp(h.sway, P.hk === h ? 1 : 0, 2, dt); const s = Math.sin(t * .8 + h.ph) * .03; if (P.hk === h) { h.g.rotation.x = damp(h.g.rotation.x, clamp((P.pos.z - h.at.z) * .05, -.3, .3) * -1, 6, dt); h.g.rotation.z = damp(h.g.rotation.z, clamp((P.pos.x - h.at.x) * .05, -.3, .3), 6, dt); } else { h.g.rotation.x = damp(h.g.rotation.x, s, 2, dt); h.g.rotation.z = damp(h.g.rotation.z, s * .7, 2, dt); } if (h.out) h.g.position.y = h.at.y + .5 + Math.sin(t * .7 + h.ph) * .06 - h.sway * .12; const on = this.yt?.h === h; h.o.scale.setScalar(damp(h.o.scale.x, on ? 1.22 : 1, 10, dt)); if (d < 24 && Math.random() < dt * (on ? 9 : 1.2)) { const a = rand(6.28); y1.set(h.at.x + Math.sin(a) * .5 * Math.cos(h.yaw), h.at.y + .38 + Math.cos(a) * .5, h.at.z - Math.sin(a) * .5 * Math.sin(h.yaw)); this.fx.star(y1, on ? .3 : .18, [.8, 1.5, 2.6], .35); } }
    if (y?.to) { y.t += dt; if (!['swing', 'zip', 'yank'].includes(P.st)) { this.yarnOff(); } else { P.bear.bones.handR.getWorldPosition(y1); if (y.how === 'bear') y2.copy(y.to.pos).lift(.55 * y.to.bear.scale); else y2.copy(y.to); const k = clamp(y.t / (P.st === 'yank' ? .20 : .12)); y2.lerpVectors(y1, y2.clone(), k); const pulled = P.st === 'yank' && P.t > .24; y.s.draw(y1, y2, (1 - k) * .3 + (P.st === 'swing' ? 0 : pulled ? .05 : .15), (1 - k) * .16 + Math.exp(-y.t * 7) * .10, t, clamp((P.lit ?? 1) * .55 + .45, .4, 1.3)); if (k >= 1 && !y.hit) { y.hit = true; this.audio.play('step', 1.5); this.fx.star(y2, .5, [.8, 1.5, 2.6], .12); } if (k < 1) y.hit = false; } }
    this.yaT = (this.yaT || 0) - dt; if (this.yaT <= 0 || P.st === 'air' !== this.yaA || this.yt?.e?.dead) { this.yaT = P.st === 'air' ? .03 : .10; this.yaA = P.st === 'air'; this.yt = this.yarnAim(); }
    if (P.st === 'air' && P.fell && this.yt?.t === 'swing' && !this.sv.flags.yarnA) { this.sv.flags.yarnA = 1; }
  }
};
