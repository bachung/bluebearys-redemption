// What the bears wear: Bluebeary's sash, Big Red's collar and torn cape.
import * as THREE from 'three';
import { Cloth, waistband } from './cloth.js';
import { bearSource } from './bear.js';
import { propMat } from './weapons.js';
function weave(base, edge, thread, worn = 0) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 2600; i++) { const h = Math.random(); x.fillStyle = h < .5 ? '#0002' : '#fff2'; const a = Math.random() * 64 | 0, b = Math.random() * 256 | 0; Math.random() < .5 ? x.fillRect(a, b, 5, 1) : x.fillRect(a, b, 1, 6); }
  if (worn) for (let i = 0; i < worn; i++) { x.fillStyle = `rgba(20,6,5,${.05 + Math.random() * .12})`; x.beginPath(); x.ellipse(Math.random() * 64, Math.random() * 256, 4 + Math.random() * 12, 6 + Math.random() * 26, Math.random() * 3, 0, 7); x.fill(); }
  if (edge) { x.fillStyle = edge; x.fillRect(0, 0, 8, 256); x.fillRect(56, 0, 8, 256); x.fillRect(0, 236, 64, 8); } if (thread) { x.fillStyle = thread; for (let y = 2; y < 256; y += 9) { x.fillRect(10, y, 2, 5); x.fillRect(52, y, 2, 5); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let M = null; const mats = () => M ??= { sash: propMat({ map: weave('#e6dcc6', '#1d3566', '#8fa9d6'), roughness: .9, side: THREE.DoubleSide }), band: propMat({ color: '#1d3566', roughness: .85, side: THREE.DoubleSide }), cape: propMat({ map: weave('#4a1210', '#2a0a0a', '#a8743c', 26), roughness: .95, side: THREE.DoubleSide }), rope: propMat({ color: '#8a5a2c', roughness: .9, side: THREE.DoubleSide }) };
/** Colours for Bluebeary's sash: cloth, edge, stitching. */
const SASH = { plain: ['#e6dcc6', '#1d3566', '#8fa9d6'], sky: ['#3f7fc0', '#f3e2c4', '#f3e2c4'], leaf: ['#4d8f52', '#f0d36a', '#f3e2c4'], berry: ['#b02a3a', '#3a0d12', '#f0c25f'], gold: ['#e2a733', '#7a4b14', '#fff0c0'], ink: ['#1c1a24', '#c9a24a', '#c9a24a'], plum: ['#7a3f8f', '#f0d36a', '#f3e2c4'], rose: ['#d56a9a', '#fbeee0', '#8c2f4a'], dawn: ['#e8935a', '#4a3a78', '#fbe3b0'] }, bolts = {};
export function dyeSash(k) { const m = mats(); k = SASH[k] ? k : 'plain'; if ((m.sk || 'plain') === k) return; m.sk = k; bolts.plain ??= m.sash.map; m.sash.map = bolts[k] ??= weave(...SASH[k]); m.sash.needsUpdate = true; m.band.color.set(k === 'plain' ? '#1d3566' : SASH[k][1]); }
const v = new THREE.Vector3();
/** point on the resting body, carried by a bone */
const on = (bear, bone, x, y, z, out) => { const r = bear.rest[bone]; return out.set(x - r.x, y - r.y, z - r.z).applyMatrix4(bear.bones[bone].matrixWorld); };
export function sash(bear, scene) {
  const m = mats(), Y = .345, band = waistband(bearSource().geo.bodyA, Y, .024, m.sash); band.position.copy(bear.rest.hips).negate(); bear.bones.hips.add(band);
  const an = -2.62, r = band.userData.r(an) + .012, kx = Math.sin(an) * r, kz = Math.cos(an) * r, knot = new THREE.Mesh(new THREE.SphereGeometry(.030, 14, 10).scale(1.15, .9, .75), m.band); knot.castShadow = true; knot.position.set(kx, Y, kz).sub(bear.rest.hips); knot.rotation.y = an; bear.bones.hips.add(knot);
  const B = bear.bones, balls = [[B.hips, .195], [B.thighL, .125, -.05], [B.thighR, .125, -.05], [B.shinL, .095], [B.shinR, .095]], tx = Math.cos(an), tz = -Math.sin(an);
  return [[-.012, .27, .056], [.014, .345, .062]].map(([o, len, w]) => new Cloth(scene, { cols: 3, rows: 10, width: w, length: len, flare: .35, mat: m.sash, balls, scale: bear.scale, drag: 1.9, wind: .8, pins: (out, u) => { const k = o + (u - .5) * .034; return on(bear, 'hips', kx + tx * k + Math.sin(an) * .016, Y - .008, kz + tz * k + Math.cos(an) * .016, out); } }));
}
export function cape(bear, scene, c1, c2) {
  let m = mats(); if (c1) { const T = (k, c) => { const n = m[k].clone(); n.onBeforeCompile = m[k].onBeforeCompile; n.customProgramCacheKey = m[k].customProgramCacheKey; if (n.color) n.color.set(c); if (n.uniforms) n.uniforms = m[k].uniforms; return n; }; m = { ...m, cape: T('cape', c1), rope: T('rope', c2 || c1) }; for (const k of ['cape', 'rope']) m[k].map = null; } const Y = .612, col = waistband(bearSource().geo.bodyA, Y, .022, m.rope, .022, .185); col.position.copy(bear.rest.chest).negate(); bear.bones.chest.add(col); const B = bear.bones;
  return [new Cloth(scene, { cols: 8, rows: 9, width: .40, length: .50, flare: .45, ragged: .30, mat: m.cape, scale: bear.scale, drag: 2.2, wind: 1.3, stiff: 5, behind: B.chest, balls: [[B.head, .245, .19], [B.chest, .215], [B.spine, .22], [B.hips, .225], [B.thighL, .13], [B.thighR, .13], [B.armL, .12], [B.armR, .12]], pins: (out, u) => { const an = 1.30 + u * (6.28318 - 2.60), r = col.userData.r(an) + .012; return on(bear, 'chest', Math.sin(an) * r, Y - .004, Math.cos(an) * r, out); } })];
}
