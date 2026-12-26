// The passage inside the walls: three ways in, each of which first opens from one side only.
import * as THREE from 'three';
import { clamp, damp, smooth } from './util.js';
import { Mold, meshOf } from './arms.js';
import { propMat } from './weapons.js';
import { uHole } from './world.js';
import { GAPS } from './region.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), v1 = V(), bx = (x, y, z) => new THREE.BoxGeometry(x, y, z), cy = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
/** gap: index in GAPS. side: which way you have to stand to open it, as [x, z], or null for either. */
export const WAYS = [
  { id: 'vent', gap: 0, room: 'laundry', y: -.4, side: null, label: 'Push the grille', tip: 'Lights, behind the grille. Somebody uses this way.' },
  { id: 'hole', gap: 1, room: 'home', y: 0, side: [-1, 0], label: 'Push through', no: 'Barred from the other side', tip: 'That is the workshop, behind these boards.' },
  { id: 'block', gap: 2, room: 'fort', y: 0, side: [1, 0], label: 'Push the loose blocks', no: 'Wedged from the other side', tip: 'These blocks were never nailed down.' }
];
/** A slotted cover, held by one good screw. */
function grille() { const M = new Mold(), c = '#8d9aa0', d = '#5d6a70'; for (const s of [-1, 1]) M.add(bx(.16, 2.7, .12), c, { x: s * 1.12, y: 1.35, shine: true }); for (const y of [.08, 2.62]) M.add(bx(2.4, .16, .12), c, { y, shine: true }); for (let i = 0; i < 9; i++) M.add(bx(2.12, .20, .04), i % 2 ? c : d, { y: .32 + i * .26, rx: .7, shine: true }); for (const x of [-1.08, 1.08]) for (const y of [.12, 2.58]) M.add(cy(.05, .05, .05, 12).rotateX(1.571), '#d9b25a', { x, y, z: .07, shine: true }); return meshOf(M.cast()); }
/** Boards nailed over the back of the mouse hole. */
function planks() { const M = new Mold(); [[.32, .05], [.86, -.06], [1.42, .09], [1.92, -.03]].forEach(([y, r], i) => { M.add(bx(.10, .44, 2.1), i % 2 ? '#6b4224' : '#7a4d2b', { y, rx: r }); for (const z of [-.86, .86]) M.add(cy(.035, .035, .05, 10).rotateZ(1.571), '#3a3f45', { x: -.06, y: y + z * r * -1, z, shine: true }); }); return meshOf(M.cast()); }
/** Three rows of painted bricks that come out in one piece. */
function bricks(wood) {
  const g = new THREE.Group(), C = ['#4d070b', '#574a34', '#3f0508', '#4e3719'], M = C.map(color => propMat({ map: wood, color, roughness: .7 }));
  for (let r = 0; r < 3; r++) (r % 2 ? [[-.71, .86], [.45, 1.38]] : [[-.45, 1.38], [.71, .86]]).forEach(([z, w], i) => { const b = new THREE.BoxGeometry(1.06, .89, w), n = b.attributes.normal, u = b.attributes.uv, p = b.attributes.position; for (let k = 0; k < u.count; k++) { const x = Math.abs(n.getX(k)) > .5 ? p.getZ(k) : Math.abs(n.getZ(k)) > .5 ? p.getX(k) : p.getZ(k), y = Math.abs(n.getY(k)) > .5 ? p.getX(k) : p.getY(k); u.setXY(k, x * .35 + r * .3 + i * .17, y * .35 + r * .37); } const o = new THREE.Mesh(b, M[(r * 2 + i) % 4]); o.position.set(0, .46 + r * .92, z); o.castShadow = o.receiveShadow = true; g.add(o); });
  return g;
}
/** The rounded edge of the hole in the workshop wall. */
function arch() { const M = new Mold(), c = '#5a3820'; for (const s of [-1, 1]) M.add(bx(.34, 1.26, .16), c, { y: .63, z: s * .87 }); M.add(new THREE.TorusGeometry(.87, .11, 8, 22, Math.PI).rotateY(Math.PI / 2), c, { y: 1.25 }); return meshOf(M.cast()); }
/** The big scissors that lean in front of the hole, cut out of the baked room so that they can be moved. */
function scissors(scene) {
  const G = new THREE.Group(), hid = []; for (const o of scene.children) {
    if (!o.isMesh || !o.name.startsWith('small')) continue; const g = o.geometry, p = g.attributes.position, ix = g.index; if (!ix) continue; const keep = [], L = [], a = ix.array; const in_ = q => { const x = p.getX(q), y = p.getY(q), z = p.getZ(q); return x < -8.25 && z > .2 && z < 2.7 && y < 8; };
    for (let i = 0; i < a.length; i += 3) (in_(a[i]) && in_(a[i + 1]) && in_(a[i + 2]) ? L : keep).push(a[i], a[i + 1], a[i + 2]); if (!L.length) continue;
    const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(L), 1)); const m = new THREE.Mesh(q, o.material); m.receiveShadow = m.castShadow = true; m.frustumCulled = false; G.add(m); hid.push({ g, full: ix, cut: new THREE.BufferAttribute(new Uint32Array(keep), 1) });
  } scene.add(G); return { G, hid, on(v) { G.visible = v; for (const h of hid) h.g.setIndex(v ? h.cut : h.full); } };
}
export const Walls = {
  /** Puts the covers up when the room they belong to is built. */
  waysFor(n) {
    this.ways ??= []; const F = this.field, S = this.scene; for (const w of WAYS) {
      if (w.room !== n || this.ways.some(o => o.w === w)) continue; const [x, z] = GAPS[w.gap], g = new THREE.Group(), o = { w, g, k: 0, p: V(x, w.y, z), open: false }; g.position.set(x, w.y, z);
      if (w.id === 'vent') { g.add(grille()); g.position.set(x - 1.2, w.y, z + .1); g.children[0].position.x = 1.2; o.c = [F.box(x, z, 1.2, .3, w.y - .5, 2.4)]; }
      else if (w.id === 'hole') { const b = planks(); b.position.x = -.42; g.add(b); const r = arch(); r.position.set(x + .02, 0, z); S.add(r); o.rim = r; o.sc = scissors(S); o.c = [F.hole, F.box(x - .3, z, .3, .8, -.5, 2.2)]; }
      else { g.add(bricks(this.open.tex.wood)); o.c = [F.box(x + .2, z, .6, 1.15, -.5, 2.8)]; g.position.x = x + .2; o.after = F.box(48.5, -23.55, .55, 1.12, -.5, 2.8); o.after.off = true; }
      S.add(g); this.ways.push(o);
    } this.waysBack();
  },
  /** Every cover as the save has it. */
  waysBack() { if (!this.story) return; for (const o of this.ways || []) { o.open = false; o.k = 0; this.wayPose(o); } this.waysSee(true); },
  /** Everything about the hole that should not be there when the workshop is an arena. */
  waysSee(v) { const o = (this.ways || []).find(o => o.w.id === 'hole'); uHole.value = v && o ? 1 : 0; if (o) { o.g.visible = o.rim.visible = v; o.sc.on(v); } },
  wayPose(o) {
    const k = smooth(0, 1, o.k); for (const c of o.c) c.off = o.open; if (o.after) o.after.off = !o.open; const O = this.open; if (O) O.wide[o.w.gap] = o.w.id === 'vent' || o.k > 0; const [x, z] = GAPS[o.w.gap], g = o.g;
    if (o.w.id === 'vent') g.rotation.y = 1.9 * k; else if (o.w.id === 'hole') { const f = clamp(o.k * 1.6); g.children[0].rotation.z = -1.5 * f * f; g.children[0].position.set(-.42 + .35 * f, .06 * f, 0); o.sc.G.position.z = 2.5 * smooth(.1, .9, o.k); g.visible = f < 1; } else { g.position.x = x + .2 - 2.1 * smooth(0, .55, o.k); g.position.z = z - 2.05 * smooth(.5, 1, o.k); }
  },
  waysTick(dt) {
    const P = this.player, f = this.sv.flags; if (this.nav && (this.shT = (this.shT || 0) - dt) <= 0) { this.shT = .3; this.nav.shut = WAYS.filter(w => !f['w_' + w.id]).map(w => GAPS[w.gap]); }   // the golden thread keeps to ways that are open
    for (const o of this.ways || []) {
      const want = !!f['w_' + o.w.id] && !!this.open.r.walls; if (want && !o.open) { o.open = true; if (dist2(P.pos, o.p) > 9) o.k = 1; this.wayPose(o); } if (o.open && o.k < 1) { o.k = Math.min(1, o.k + dt / (o.w.id === 'block' ? 1.5 : 1.0)); this.wayPose(o); }
      if (!o.open && !f['wt_' + o.w.id] && this.peaceT > 3 && !this.talk && this.open.r.walls && dist2(P.pos, o.p) < 7 && this.waySide(o) && (o.w.id !== 'vent' || this.sv.done.soap)) { f['wt_' + o.w.id] = 1; this.hud.tip(o.w.tip, 4.5); }
    }
    if (!f.inw && this.open.where(P.pos.x, P.pos.z) === 'walls' && P.pos.y > -.2) { f.inw = 1; this.hud.say('', 'Inside the walls', 'Somebody has hung lights in here.', 3.2); this.save(); }
  },
  /** Where to point for something inside the walls: at the grille, until there is a way in. */
  inWall(q) { const f = this.sv.flags, O = this.open; return O.where(q[0], q[2]) !== 'walls' || WAYS.some(w => f['w_' + w.id]) || O.where(this.player.pos.x, this.player.pos.z) === 'walls' ? V(...q) : V(GAPS[0][0], -.4, GAPS[0][1] + 1.6); },
  waySide(o) { const s = o.w.side; if (!s) return true; const p = this.player.pos; return (p.x - o.p.x) * s[0] + (p.z - o.p.z) * s[1] > 0; },
  waysAsk(see) {
    for (const o of this.ways || []) { if (o.open || !this.open.r.walls) continue; const ok = this.waySide(o); if (o.w.id === 'hole' && !ok) { see(v1.set(-8.4, 0, o.p.z).clone(), 2.1, o.w.no, null); continue; } see(o.p, 2.2, ok ? o.w.label : o.w.no, ok ? () => this.wayOpen(o) : null); }
  },
  wayOpen(o) { this.sv.flags['w_' + o.w.id] = 1; o.open = true; this.wayPose(o); this.audio.play(o.w.id === 'vent' ? 'creak' : 'boom', .7); this.shake(.25); v1.copy(o.p).y += 1; this.fx.fluff(v1, UP, 16, [.6, .5, .42]); this.fx.dust(o.p, 14, 1.4); if (o.w.side) this.hud.tip(o.w.id === 'hole' ? 'A short way home, from now on' : 'A short way through the walls, from now on', 4); this.save(); }
};
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
