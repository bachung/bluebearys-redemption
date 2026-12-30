import * as THREE from 'three';
import { parseBin, fromBase64, unpack, strandNoise, clamp, damp, dampAng, angDiff, lerp, Spring, rand } from './util.js';
import { uDet } from './detail.js';
import { furShared } from './fur.js';
import { Bear, setBearSource } from './bear.js';
import { REST, poseCopy } from './anim.js';
import { World } from './world.js';
import { Post } from './post.js';
import { Fx } from './fx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { inputName } from './hud.js';
import { Menus } from './nav.js';
import { Hud2 } from './hud2.js';
import { Quest, Nav } from './quest.js';
import { PERKS } from './perks.js';
import { Sewing } from './tree.js';
import { WAVES } from './game.js';
import './answers.js';
import './pairs2.js';
import './loose.js';
import './ranks.js';
import './manner.js';
import './bosses.js';
import './ends3.js';
import './voices.js';
import './lessons.js';
import './acts.js';
import './horn.js';
import './range.js';
import './heavies.js';
import './jump.js';
import './stuffing.js';
import './trade.js';
import './ends.js';
import { ROCKS } from './world.js';
import { katana, scabbard, mallet, orb, orbMat } from './weapons.js';
import { sash } from './outfit.js';
import { Gfx } from './gfx.js';
import { Field, CLIMB } from './field.js';
import { Open, shared, PLACE } from './region.js';
import { Trail } from './air.js';
import { sense } from './music.js';
import { again } from './again.js';
import { CHAPTERS, chapter } from './chapters.js';
import { Photo, setLook, LOOKS } from './photo.js';
import { HouseMap } from './map.js';
const $ = i => document.getElementById(i), DBG = new URLSearchParams(location.search), body = document.body;
const store = { get() { try { return JSON.parse(localStorage.getItem('bluebeary.v1')) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem('bluebeary.v1', JSON.stringify({ ...store.get(), ...o })); } catch { } } };
const canvas = $('c'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch { $('load').innerHTML = '<p>This game needs WebGL 2. Try another browser, or turn on hardware acceleration.</p>'; throw new Error('no webgl'); }
// The scene keeps how shiny each spot is in the alpha channel, below nought. Glows and glass drawn over it must leave that alone.
{ const gl = renderer.getContext(), f = gl.blendFuncSeparate.bind(gl); gl.blendFuncSeparate = (a, b, c, d) => f(a, b, gl.ZERO, b === gl.ONE ? gl.ONE : d); }
{ const p = renderer.getContext().getExtension('WEBGL_provoking_vertex'); p?.provokingVertexWEBGL(p.FIRST_VERTEX_CONVENTION_WEBGL); }   // flat values come cheaper that way on Windows
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, .08, 60), input = new Input(canvas), audio = new Audio(), hud = new Hud2(camera);
// ---------------------------------------------------------------- load with real byte progress
const FILES = { bear: ['bear.txt', 376336], far: ['bear_far.txt', 12000], room: ['room.txt', 3933868], env: ['env.txt', 786432], glass: ['glass.jpg', 28e4], cookie: ['cookie.jpg', 1e5], wood: ['wood.jpg', 16e4], wood_n: ['wood_n.jpg', 24e4], plaster: ['plaster.jpg', 1e5], plaster_n: ['plaster_n.jpg', 2e5], banner: ['banner.jpg', 7e4], lm_floor: ['lm_floor.webp', 6e5], lm_shell: ['lm_shell.webp', 6e5], lm_furn: ['lm_furn.webp', 4e5] };
async function load() {
  const got = {}, out = {}, sum = Object.values(FILES).reduce((a, f) => a + f[1], 0), bar = $('load').querySelector('i');
  await Promise.all(Object.entries(FILES).map(async ([k, [f, size]]) => {
    const r = await fetch('assets/' + f); if (!r.ok) throw new Error(f + ' ' + r.status); const rd = r.body.getReader(), parts = []; let n = 0;
    for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got[k] = Math.min(size, n); bar.style.width = Math.min(96, Object.values(got).reduce((a, b) => a + b, 0) / sum * 96) + '%'; }
    got[k] = size; if (f.endsWith('.txt')) { out[k] = await unpack(fromBase64(parts)); return; }
    const im = new Image(), u = URL.createObjectURL(new Blob(parts, { type: f.endsWith('webp') ? 'image/webp' : 'image/jpeg' })); im.src = u; await im.decode(); const t = new THREE.Texture(im); t.needsUpdate = true; out[k] = t;
  })); return out;
}
// ---------------------------------------------------------------- quality
const coarse = matchMedia('(pointer:coarse)').matches; let trail, post, world, fx, game, cast = [], noise, open, field;
let V;   // graphics settings in force
function resize() {
  V = gfx.v; const w = innerWidth, h = innerHeight, d = gfx.scale; renderer.setPixelRatio(d); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); furShared.uHard.value = V.aa ? 0 : 1;
  if (post) { const pw = Math.max(2, Math.floor(w * d)), ph = Math.max(2, Math.floor(h * d)); Object.assign(post.q, { samples: V.aa, shafts: V.shafts, bloom: V.bloom, ao: V.ao, gi: V.gi, ssr: V.ssr, blur: V.mblur, sharp: V.sharp, grain: V.grain, bright: V.bright }); uDet.value = V.det ? 1 : 0; document.body.classList.toggle('full', V.hud === 'full'); setLook(post.fin.uniforms, V.look); post.setSize(pw, ph); world.mirror.size(pw, ph, [0, 2.6, 1.7][V.refl]); }
  if (open) open.q = V.fx >= 1 ? 1 : V.fx >= .5 ? .7 : .45; if (world) { world.dustU.uPx.value = h * d; world.shadowSize(V.shadow); } if (fx) fx.q = V.fx; gfx.sync();
}
const bears = () => cast.length ? cast.flatMap(c => c.b || []) : [game.player, ...game.foes, ...game.pals.filter(p => !game.foes.includes(p))].map(e => e.bear), fv = new THREE.Vector3();
/** Fur detail by distance, and a way to see past whoever is standing in front of the camera. */
function lods(dt) {
  const cp = camera.position, P = game.player.pos, px = P.x - cp.x, pz = P.z - cp.z, pl = Math.hypot(px, pz) || 1;
  for (const e of [game.player, ...game.foes, ...game.pals.filter(p => !game.foes.includes(p))]) {
    e.bear.drape = e.cloth; e.bear.setLod(cp.distanceTo(e.pos), e.st === 'sit' ? V.fur * .55 : V.fur); if (e === game.player) { shared.uSee.value.set(e.pos.x, e.pos.y + e.y + .55, e.pos.z, game.story ? 1 : 0); if (game.story) e.bear.fade(clamp((cp.distanceTo(fv.copy(e.pos).setY(e.pos.y + e.y + .7)) - .45) / .5, 0, 1)); continue; } const S = e.bear.scale, x = e.pos.x - cp.x, z = e.pos.z - cp.z, along = (x * px + z * pz) / pl, off = Math.abs(x * pz - z * px) / pl, d = fv.copy(e.pos).lift(.55 * S).distanceTo(cp);
    let o = d < .85 * S ? .25 : 1; if (game.gr?.e === e) o = 1; else if (game.state === 'play' && !photo.on && !(cam.cw > .3) && !(e.dead && e.st === 'freed') && e.st !== 'held' && along > 0 && along < pl - .45 * S && off < .46 * S) o = Math.min(o, .30); e.fadeK = damp(e.fadeK ?? 1, o, 9, dt); if (e.fadeK > .985) e.fadeK = 1; e.bear.fade(e.fadeK); if (game.story && !(e.st === 'box') && !e.hid) e.bear.group.visible = (d < 14 || d < 64 && (!open.vis || !!open.vis[open.where(e.pos.x, e.pos.z) ?? 'home'])) && !(e.bw && !e.dead && (e.bw.ph === 'under' || e.bw.ph === 'mark')); if (!e.hid) for (const c of e.cloth || []) if (c.visible !== e.bear.group.visible) c.visible = e.bear.group.visible;
  }
}
const oldQ = store.get().qual, gfx = new Gfx(store.get().gfx || (oldQ && oldQ !== 'auto' ? { q: oldQ } : null), { coarse, force: DBG.get('q'), save: g => store.set({ gfx: g }), apply: () => { resize(); if (paused) cam.update(0); } });
// ---------------------------------------------------------------- camera
const cv = new THREE.Vector3();
const cam = {
  yaw: Math.PI, swing: 0, sw0: 0, up0: 0, lift: 0, pitch: .24, dist: 3.1, look: new THREE.Vector3(), fov: 48, kick: new Spring(130, 14), t: 0, side: .22, cl: 0, closeT: 0, lt: null, lp: new THREE.Vector3(), lT: 0, yv: 0, off: .2, pk: 0, fl: 0, flT: 0, arm: true, dc: 3, cw: 0, cp: new THREE.Vector3(), aimK: 0, tk: 0, tkS: 1, tkOn: false, cl_: new THREE.Vector3(), foc: 3, dof: 0, punch(v) { this.kick.v += v * 9; }, px: new Spring(300, 20), pz: new Spring(300, 20),
  /** Knocked along with the blow, (x, z) in the world, and back again. */
  nudge(x, z, k) { this.px.v += x * k * 1.5; this.pz.v += z * k * 1.5; },
  close(t) { this.closeT = Math.max(this.closeT, t); }, fm: null,
  /** A fight with several bears: how far back to stand so that they fit in the picture, and which way most of it is going on. Whoever is about to swing counts for the most. */
  crowd(dt) {
    const P = game.player.pos, gy = game.player.gy, y = this.yaw, sn = Math.sin(y), cs = Math.cos(y), t = Math.tan(camera.fov * Math.PI / 360) * camera.aspect * .84, W = [], half = camera.fov * Math.PI / 360 * .80, cy = camera.position.y; let top = .42, A = 0, n = 0, X = 0, Z = 0, hot = 0;
    if (game.state === 'play' && !game.sf) for (const e of game.foes) { if (e.dead || (e.calm && game.field)) continue; const x = e.pos.x - P.x, z = e.pos.z - P.z, d = Math.hypot(x, z); if (d > (e.st === 'attack' ? 12 : 8.5) || Math.abs(e.gy - gy) > 2.5) continue; n++; if (d > 2) top = Math.min(top, half - Math.atan2(e.gy + 1.15 * e.bear.scale - cy, Math.hypot(e.pos.x - camera.position.x, e.pos.z - camera.position.z))); const u = e.st === 'attack' ? 5 : e.token ? 2.5 : 1, w = u / (1 + d * (u > 3 ? .07 : .22)); X += x / (d || 1) * w; Z += z / (d || 1) * w; if (e.boss) hot++; const side = Math.abs(-x * cs + z * sn), on = x * sn + z * cs; if (u > 1) A = Math.max(A, side / t - on + .6); else if (on > -1.5) W.push(side / t - on); }
    this.topK = damp(this.topK ?? .42, Math.max(-.05, top), 3, dt); W.sort((a, b) => b - a); const k = clamp((n - 2) / 3), want = k > 0 && !hot ? clamp(Math.max(A, W[n > 5 ? 1 : 0] || 0), 3.6 + .9 * k, 4.1 + 1.9 * k) - 3.15 : 0; this.wideK = damp(this.wideK || 0, want, want > (this.wideK || 0) ? 1.8 : .5, dt); this.mobK = damp(this.mobK || 0, k, 1.6, dt); this.mobY = n > 2 && Math.hypot(X, Z) > .25 ? Math.atan2(X, Z) : null;
  },
  /** A finishing blow, seen from the side. */
  film(a, b, t, o = {}) { const S = b.boss ? b.bear.scale : 1, far = Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) > 4 * Math.sqrt(S); if (far) t = Math.min(t, 2.2); this.fm = { S, a: far ? b : a, b, t, T: t, gy: far ? b.gy : undefined, y: Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z), side: this.sideFor(a.pos, b.pos, o.side || 0), k: o.R || 1, up: o.up || 0 }; },
  /** Keeps a chosen camera spot inside the walls. */
  keep(mx, mz, x, y, z, B) { const F = game.field; if (!F) return cv.set(clamp(x, -7.7, 7.2), y, clamp(z, -6.7, 7.0)); const o = B + .6, dx = x - mx, dy = B + y - o, dz = z - mz, L = Math.hypot(dx, dy, dz) || 1, t = Math.max(.6, F.ray(mx, o, mz, dx / L, dy / L, dz / L, L, .16)) / L; cv.set(mx + dx * t, o + dy * t, mz + dz * t); const g = F.ground(cv.x, cv.z, cv.y + .5); if (cv.y < g + .22) cv.y = g + .22; return cv; },
  /** Look over there for a moment. Touching the stick or the mouse takes it back. */
  turn(p, t) { this.tnP = p; this.tnT = t; },
  /** Which side of the line a-b has more room for the standoff camera. */
  sideFor(a, b, like = 0) { const y = Math.atan2(b.x - a.x, b.z - a.z), room = q => { const F = game.field; if (F) { const t = y + q, X = (a.x + b.x) / 2, Z = (a.z + b.z) / 2; const sx = -Math.sin(t), sz = -Math.cos(t); let r = F.ray(X, a.y + .6, Z, sx, 0, sz, 5, .15); for (const p of [a, b]) r += F.ray(p.x, a.y + .6, p.z, sx, 0, sz, 4, .1) * .5; for (let i = 1; i < 5; i++) if (game.inCover(pv.set(X + sx * i, a.y, Z + sz * i))) r -= 1.6; return r; } const x = (a.x + b.x) / 2 - Math.sin(y + q) * 4.35, z = (a.z + b.z) / 2 - Math.cos(y + q) * 4.35; return Math.min(7.6 + x, 7.2 - x, 6.7 + z, 7.0 - z, ...ROCKS.map(r => Math.hypot(x - r[0], z - r[1]) - r[2] - .3)); }; return room(1.12) + like * 1.5 > room(-1.12) - like * 1.5 ? 1 : -1; },
  /** Which way the picture faces: what "forward" on the stick means. */
  get head() { return this.yaw + this.swing; },
  /** Whatever Bluebeary is standing on has moved: come along. */
  carry(x, z, dy) { this.yaw += dy; for (const v of [this.look, this.cp, this.cl_]) { v.x += x; v.z += z; } if (this.lt) { this.lp.x += x; this.lp.z += z; } },
  eye() { return camera.position; }, dir() { return camera.getWorldDirection(cv); },
  snap() { this.cw = 0; this.wideK = this.mobK = this.mv_ = 0; this.mobY = null; this.swing = this.lift = this.sw0 = this.up0 = 0; this.fm = null; this.look.copy(game.player.pos).lift(.8); this.dist = this.dc = 2.5; this.lt = null; this.kick.v = this.kick.x = this.px.v = this.px.x = this.pz.v = this.pz.x = 0; },
  /** While locked on, a sideways flick of the stick, mouse or finger moves the lock; the camera only leans. */
  flick(dt) {
    this.flT -= dt; const pad = input.device === 'pad', x = input.lx / (input.sens || 1); this.fl = this.fl * Math.exp(-7 * dt) + x; const v = pad ? input.rx : this.fl / .30, still = pad ? .35 : .4;
    if (Math.abs(v) < still) this.arm = true; else if (this.arm && this.flT <= 0 && Math.abs(v) > (pad ? .6 : 1)) { this.arm = false; this.flT = .22; this.fl = 0; this.pk = 0; game.swap(Math.sign(v)); return; }
    this.pk = clamp(damp(this.pk, 0, 5, dt) - x * .3, -.3, .3);
  },
  /** Raising the slingshot lets go of the lock for as long as you aim: swing the crosshair onto that bear once, then leave it to the player. */
  point(e, dt) { const o = this.eye(), d = this.dir(), k = 1 - Math.exp(-20 * dt), x = e.pos.x - o.x, y = e.gy + e.y + .62 * e.bear.scale - o.y, z = e.pos.z - o.z; this.yaw += angDiff(Math.atan2(d.x, d.z), Math.atan2(x, z)) * k; this.pitch += (Math.asin(clamp(d.y, -1, 1)) - Math.atan2(y, Math.hypot(x, z))) * k; },
  update(dt) {
    const P = game.player, Lk = game.state === 'play' ? game.lockT : null, aim = P.st === 'aim', L = aim ? null : Lk, s = Math.sin, c = Math.cos; this.t += dt; if (L) this.flick(dt); else { this.yaw -= input.lx; this.lt = null; this.yv = 0; this.pk = this.fl = 0; } if (!aim) this.led = true; else if (Math.abs(input.lx) + Math.abs(input.ly) > .004) this.led = false; if (aim && Lk && this.led && P.t < .55) this.point(Lk, dt); this.pitch = clamp(this.pitch + input.ly, aim ? -.55 : Math.min(-.22, this.pitch + dt * 1.5), .95); input.lx = input.ly = 0; const ep = P.pos; const F0 = game.talk && !game.duo ? game.friends?.[game.talk.id] : null, DU = game.story ? game.duo || (F0 && P.run < .15 && input.lookT > .5 && F0.pos.distanceTo(ep) < 2.6 ? F0 : null) : null; const TK = !!DU || (game.story && (P.st === 'sneak' || P.st === 'drop' || P.st === 'tug')); if (TK && !this.tkOn) { const F = game.field, go = q => F.ray(P.pos.x, P.pos.y + .7, P.pos.z, -s(this.yaw + q), 0, -c(this.yaw + q), 3.2, .15); if (this.tk < .15) this.tkS = go(1.1) >= go(-1.1) ? 1 : -1; } this.tkOn = TK; this.tk = damp(this.tk, TK ? 1 : 0, TK ? 5 : 3, dt); this.aimK = damp(this.aimK, P.st === 'aim' ? 1 : 0, 12, dt); const cr = P.crK || 0, ak = this.aimK, DV = game.story && P.st === 'drop' ? P.vic : null; let seen = 0, nd = 3.15 - .15 * cr, th = .80 - .20 * cr; const dk = DV ? (P.hitG ? .5 : .45 * clamp(P.t / P.dT) ** 3) : 0; if (DV) { nd = 3.7; th = .62; this.pitch = damp(this.pitch, P.hitG ? .46 : .70, P.hitG ? 5 : 12, dt); }
    if (L) {   // follow a smoothed point, turn with a spring, and turn lazily up close where a small step is a big angle
      if (this.lt !== L) { if (!this.lt) this.lp.copy(L.pos); this.lt = L; this.lT = 0; } this.lT += dt; const lk = lerp(6, 13, clamp(this.lT / .5)); this.lp.x = damp(this.lp.x, L.pos.x, lk, dt); this.lp.y = damp(this.lp.y, (L.boss ? L.gy + L.y * 1.1 : L.pos.y) - P.gy, L.boss ? 8 : 5, dt); this.lp.z = damp(this.lp.z, L.pos.z, lk, dt);
      const dx = this.lp.x - ep.x, dz = this.lp.z - ep.z, d = Math.hypot(dx, dz); this.off = damp(this.off, .20 + .34 * clamp(2.1 - d), 3, dt);
      const e = d > .45 ? angDiff(this.yaw, Math.atan2(dx, dz) - this.off + this.pk) : 0, st = .15 + .20 * clamp((1.7 - d) / 1.2), o = 2 / st, n = Math.ceil(dt / .012); for (let i = 0, r = e; i < n; i++) { const h = dt / n; this.yv += (r * o * o - 2 * o * this.yv) * h; this.yv = clamp(this.yv, -6.5, 6.5); this.yaw += this.yv * h; r -= this.yv * h; }
      nd = 3.0 + clamp(d * .18, 0, .9) + (L.boss ? .8 : 0) + this.lp.y * .55; this.pitch = damp(this.pitch, L.boss ? .24 : .36, input.lookT > .8 ? 2 : 0, dt); }
    else if (this.mobY != null && ak < .1 && input.lookT > (input.device === 'kb' ? 2.5 : .55)) { const a = angDiff(this.yaw, this.mobY), o = Math.max(0, Math.abs(a) - .30); this.mv_ = damp(this.mv_ || 0, Math.sign(a) * Math.min(1.7, o * 2.2) * (input.device === 'kb' ? .45 : 1), 5, dt); this.yaw += this.mv_ * dt; seen = .5; }
    else if (input.lookT > (input.device === 'kb' ? 2.5 : .9) && game.state === 'play') { const kb = input.device === 'kb' ? .4 : 1; let b = null, m = 5.5; if (ak < .1) for (const e of game.foes) if (!e.dead && !(e.calm && game.field)) { const d = Math.hypot(e.pos.x - ep.x, e.pos.z - ep.z); if (d < m) { m = d; b = e; } } if (b) { const y = Math.atan2(b.pos.x - ep.x, b.pos.z - ep.z), a = angDiff(this.yaw, y); if (Math.abs(a) > .55) this.yaw += Math.sign(a) * Math.min(1, (Math.abs(a) - .55) * 1.6) * dt * (P.run > .3 ? .8 : 1.7) * kb; else if (m < 2.4 && a > -.5 && a < .36 && P.run < .7) this.yaw -= Math.min(1, (.36 - a) * 3.5) * dt * 1.5 * kb;   /* not straight behind: a blow has to be seen */ seen = clamp(2.8 - m); } else if (P.run > .3 && ak < .1) { const a = angDiff(this.yaw, P.yaw); if (Math.abs(a) < 2.2) this.yaw += a * dt * .6 * kb; } }
    { let n = 0; if (game.state === 'play' && ak < .1 && !game.pr) for (const e of game.foes) if (!e.dead && !(e.calm && game.field) && Math.hypot(e.pos.x - ep.x, e.pos.z - ep.z) < 8) n++; this.many = damp(this.many || 0, clamp((n - 1) / 3), 1.6, dt); this.crowd(dt); nd += Math.max(.95 * this.many, this.wideK); if (!L && this.many > .1 && input.lookT > .8) this.pitch = damp(this.pitch, Math.min(Math.max(this.pitch, .24 + .10 * this.many), this.mobK > .1 ? this.topK : 9), this.pitch > this.topK ? 2.5 : 1.2, dt); }   // a crowd is easier to read from a step further back
    if (this.tnT > 0) { this.tnT -= dt; if (!L && !DU && ak < .1 && input.lookT > .25) { this.yaw += angDiff(this.yaw, Math.atan2(this.tnP.x - ep.x, this.tnP.z - ep.z) - .16) * (1 - Math.exp(-6 * dt)); this.pitch = damp(this.pitch, .17, 4, dt); nd = Math.min(nd, 3.0); } else if (input.lookT < .25) this.tnT = 0; }
    if (DU) { this.yaw += angDiff(this.yaw, Math.atan2(DU.pos.x - ep.x, DU.pos.z - ep.z)) * (1 - Math.exp(-3.5 * dt)); this.pitch = damp(this.pitch, .16, 3, dt); nd = game.duo ? 3.8 : 2.8; if (game.talk) th -= .24; } else if (game.state === 'won' || game.state === 'over') { this.yaw += dt * .16; nd = game.state === 'won' ? 3.6 : 2.7; th = game.state === 'won' ? .8 : .62; if (input.lookT > .5) this.pitch = damp(this.pitch, .10, 1.5, dt); }
    if (game.muse) { nd = game.muse.end ? 3.9 : 3.1; th = .62; } const AK = game.story && (P.st === 'swing' || P.st === 'air' || P.st === 'zip'); if (AK && P.st !== 'zip') { nd = 3.9; const v = P.st === 'swing' ? P.sv : P.vel, m = Math.hypot(v.x, v.z); if (m > 3 && input.lookT > .7) { const a = angDiff(this.yaw, Math.atan2(v.x, v.z)); if (Math.abs(a) < 1.4) this.yaw += a * dt * .9; } } this.closeT -= dt; this.cl = damp(this.cl, this.closeT > 0 ? 1 - .85 * (this.mobK || 0) : 0, this.closeT > 0 ? 13 : 3.5, dt); if (ak > .01) { nd = lerp(nd, 1.65, ak); th = lerp(th, .86 - .22 * cr, ak); } this.dist = damp(this.dist, nd * lerp(this.back || 1, 1, ak), ak > .01 ? 10 : DV ? 7 : AK ? 4 : 3, dt); this.side = damp(this.side, L ? .42 + .26 * clamp(2.1 - Math.hypot(this.lp.x - ep.x, this.lp.z - ep.z)) : lerp(.26 + .30 * seen, .52, ak), ak > .01 ? 10 : 3, dt); const lx = ep.x + (DU || DV ? ((DU || DV).pos.x - ep.x) * (DU ? .5 : dk) : L ? clamp((this.lp.x - ep.x) * .22, -.9, .9) : 0), lz = ep.z + (DU || DV ? ((DU || DV).pos.z - ep.z) * (DU ? .5 : dk) : L ? clamp((this.lp.z - ep.z) * .22, -.9, .9) : 0); if (this.look.distanceToSquared(ep) > 60) this.look.set(lx, th + P.gy, lz); this.look.x = damp(this.look.x, lx, 11, dt); this.look.z = damp(this.look.z, lz, 11, dt); this.look.y = damp(this.look.y, th + P.gy + P.y * (DV ? .9 - .4 * dk * 2 : game.story ? lerp(.8, 1, clamp(P.y - .8)) : .45) + (L ? this.lp.y * .32 : 0), DV || P.st === 'plunge' || P.vy < -5 || AK ? 22 : 9, dt);
    const yw = this.yaw + this.tk * this.tkS * 1.05 + (game.field ? this.swing : 0), pt = this.pitch - this.tk * .08, cp0 = c(pt); let dx = -s(yw) * cp0, dy = s(pt), dz = -c(yw) * cp0; const rx = -c(yw), rz = s(yw); let D = this.dist * (1 - .27 * this.cl), sd = this.side; const lim = (o, d, lo, hi) => { if (d > 1e-4) D = Math.min(D, (hi - o) / d); if (d < -1e-4) D = Math.min(D, (lo - o) / d); }; const k = this.look;
    if (game.field) {   // over the shoulder only as far as there is room, then back; if that is too tight, look for room higher up
      const F = game.field, R = .16, q = sd > 0 ? 1 : -1, hy = Math.max(k.y, P.gy + P.y + .45); { const X = k.x - ep.x, Z = k.z - ep.z, L = Math.hypot(X, Z); if (L > .02 && !DV) { const f = Math.max(0, Math.min(L, F.ray(ep.x, hy, ep.z, X / L, 0, Z / L, L + .1, R) - .02)) / L; k.x = ep.x + X * f; k.z = ep.z + Z * f; } } if (Math.abs(sd) > .01) sd = q * Math.max(0, Math.min(Math.abs(sd), F.ray(ep.x, hy, ep.z, rx * q, 0, rz * q, Math.abs(sd) + .3, R) - .02)); const ox = k.x + rx * sd, oz = k.z + rz * sd, W = D, get = p => { const e = c(p); return Math.max(0, F.ray(ox, k.y, oz, -s(yw) * e, s(p), -c(yw) * e, W + .2, R) - .03); };
      // cramped: swing round and rise a little, whichever costs least; straight overhead only when nothing else is left
      const y0 = yw - this.swing, room = (a, b) => { const e = c(pt + b), y = y0 + a; return Math.max(0, F.ray(k.x, k.y, k.z, -s(y) * e, s(pt + b), -c(y) * e, W + .2, R) - .03); }, want = Math.min(1.9, W); let up = 0, sw = 0;
      if (Math.min(get(pt), room(0, 0)) < want) { let top = -9; for (const b of [0, .2, .4, .62, .85, 1.15]) { const h = Math.min(b, 1.42 - pt); for (const a of ak > .05 ? [0] : [0, .25, -.25, .5, -.5, .78, -.78, 1.05, -1.05]) { const r = Math.min(room(a, h), want), v = r - 2.2 * Math.max(0, 1.25 - r) - h * h * 1.1 - Math.abs(a) * .42 + (Math.abs(a - this.sw0) < .01 && Math.abs(b - this.up0) < .01 ? .14 : a * this.swing > .02 ? .3 : 0); if (v > top) { top = v; up = b; sw = a; } } } } this.sw0 = sw; this.up0 = up; up = Math.min(up, 1.42 - pt); this.swing = damp(this.swing, sw, sw ? 5 : 2.2, dt);
      this.lift = damp(this.lift || 0, up, up > (this.lift || 0) ? 7 : 2.5, dt); if (this.lift > .01) { const p = Math.min(1.42, pt + this.lift), e = c(p); dx = -s(yw) * e; dy = s(p); dz = -c(yw) * e; } let r1 = -1, s1 = sd; for (const q of [1, .5, 0]) { const v = F.ray(k.x + rx * sd * q, k.y, k.z + rz * sd * q, dx, dy, dz, D + .2, R) - .03; if (v > r1 + .35) { r1 = v; s1 = sd * q; } if (r1 > Math.min(want, D) - .1) break; } sd = s1; D = Math.min(D, Math.max(.22, r1));
    } else { this.lift = this.swing = 0; lim(k.x, dx, -8.0, 7.3); lim(k.z, dz, -6.9, 7.2); lim(k.y, dy, .16, 6.5); } D = this.dc = Math.max(game.field ? .22 : .9, Math.min(D, damp(this.dc, D, 5, dt)));   // in at once, out gently
    this.sd = sd = game.field ? Math.abs(sd) < Math.abs(this.sd ?? sd) ? sd : damp(this.sd ?? sd, sd, 6, dt) : sd; const sh = game.shakeV * game.shakeV * .30 * V.shake, T = this.t, sx = (s(T * 71) + s(T * 47.3)) * .5 * sh, sy = (s(T * 83 + 1) + s(T * 57.7)) * .5 * sh;
    const nx = this.px.step(dt) * V.shake, nz = this.pz.step(dt) * V.shake; camera.position.set(k.x + dx * D + rx * (sd + sx) + nx * .35, k.y + dy * D + sy, k.z + dz * D + rz * (sd + sx) + nz * .35); camera.lookAt(k.x + rx * sd - dx * 2 + nx, k.y + sy * .6 - dy * 2, k.z + rz * sd - dz * 2 + nz); camera.rotateZ((s(T * 61) * sh) * .10);
    const wide = camera.aspect < 1 ? 14 : 0; this.fov = V.fov + wide + clamp(this.kick.step(dt), -11, 12) + P.run * 3 + (this.air = damp(this.air || 0, AK ? clamp((P.st === 'swing' ? P.sv.length() : 9) / 14) * 7 : 0, 3, dt)) - 5 * this.cl - 9 * ak - 6 * this.tk;
    // standoff: a low side-on shot of the two bears
    const sf = game.sf, duel = sf && sf.ph !== 'drop'; if (this.fm && ((this.fm.t -= dt) <= 0 || game.state === 'over')) this.fm = null; const fm = duel ? null : this.fm, on = duel || fm; if (fm) {
      const gy = fm.gy ?? P.gy, A = fm.a.pos, B = fm.b.pos, mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, tall = camera.aspect < 1, R = (tall ? 4.4 : 3.15) * (1 + (fm.S - 1) * .55) - Math.min(.35, (fm.T - fm.t) * .3) + (fm.k - 1) * 2.2 + clamp(Math.hypot(A.x - B.x, A.z - B.z) - 1.7 * Math.sqrt(fm.S), 0, 3) * .8, up = (fm.S - 1) * .34 + fm.up, y = fm.y + fm.side * ((tall ? .5 : 1.05) + (fm.T - fm.t) * .16), x = mx - s(y) * R, z = mz - c(y) * R; if (this.cw < .02) { this.cp.copy(camera.position); this.cl_.set(mx, gy + .55 + up, mz); } const k = 1 - Math.exp(-9 * dt); this.cp.lerp(this.keep(mx, mz, x, .46 + up, z, gy), k); this.cl_.lerp(cv.set(mx, gy + .56 + up, mz), k);
    } else if (duel) {
      const A = sf.a || P.pos, B = sf.a ? sf.b : sf.from || sf.e.pos, ax = Math.atan2(B.x - A.x, B.z - A.z), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, tall = camera.aspect < 1, R = (tall ? 5.2 : 4.35) - (sf.ph === 'held' ? Math.min(.45, sf.t * .16) : 0);
      const at = q => { const y = ax + q; return [mx - s(y) * R, mz - c(y) * R]; };
      const [x, z] = at(sf.side * ((tall ? .27 : 1.12) + (sf.ph === 'cut' ? sf.t * .22 : 0))); if (this.cw < .02) { this.cp.copy(this.keep(mx, mz, x, .5, z, P.gy)); this.cl_.set(mx, P.gy + .5, mz); } const k = 1 - Math.exp(-6 * dt); this.cp.lerp(this.keep(mx, mz, x, .52, z, P.gy), k); this.cl_.lerp(cv.set(mx, P.gy + .56, mz), k);
    }
    this.cw = damp(this.cw, on ? 1 : 0, on ? 6 : 4.5, dt); if (this.cw > .003) { const w = this.cw * this.cw * (3 - 2 * this.cw), dir = camera.getWorldDirection(cv).multiplyScalar(3).add(camera.position); camera.position.lerp(this.cp, w); dir.lerp(this.cl_, w); camera.lookAt(dir); camera.rotateZ(s(T * 61) * sh * .1); this.fov = lerp(this.fov, camera.aspect < 1 ? 50 : 38, w); }
    const F = duel ? sf.e : P.ctrT > 0 && P.ctr ? P.ctr : L || P, fd = on ? camera.position.distanceTo(this.cl_) : (camera.position.distanceTo(P.pos) + camera.position.distanceTo(F.pos)) / 2; this.foc = damp(this.foc, fd, 9, dt); this.dof = damp(this.dof, on ? .9 : this.cl > .3 ? .62 * this.cl : 0, 7, dt);
    camera.fov = this.fov; camera.updateProjectionMatrix();
  }
};
// ---------------------------------------------------------------- the poster: a frozen instant of the fight
function buildPoster() {
  const P = o => Object.assign(poseCopy(REST), o), add = (kind, x, y, z, yaw, pose, face, opt = {}) => { const b = new Bear(kind, { maxShells: 18, scale: opt.scale || 1 }); b.group.position.set(x, y, z); b.group.rotation.y = yaw; b.pose = P(pose); if (face) b.setFace(face); scene.add(b.group); const it = { b, y, x, k: opt.k ?? .03, ph: Math.random() * 6, base: b.pose, ...opt }; cast.push(it); return it; };
  const hero = add('blue', -.06, .24, .95, .14, { hp: [0, 0, 0], hr: [.16, .22, -.13], sp: [.10, .05, .04], ch: [.12, .10, .04], hd: [-.12, -.22, .10], rh: [-.10, .40, .29], sd: [.93, -.27, .26], se: [0, -1, -.1], lh: [.37, .52, -.12], fl: [.15, .03, -.12, .75, .45], fr: [-.13, .10, .15, -.45, -.45] }, 'hero', { k: .035 }); hero.sword = katana(); hero.b.weapon.add(hero.sword); hero.b.scab = scabbard(); hero.b.inner.add(hero.b.scab); hero.b.group.updateMatrixWorld(true); hero.cloth = sash(hero.b, scene);
  const h = add('red', -1.62, .66, -.30, .85, { hr: [.05, -.2, .12], ch: [.10, -.2, 0], hd: [-.05, .1, -.05], rh: [-.06, .42, .30], lg: [1], sd: [.40, .52, .76], se: [-.5, -.4, .7], fl: [.08, .02, .16, -.5, .3], fr: [-.10, .10, -.16, .8, -.4] }, 'angry', { k: .05 }); h.b.weapon.add(mallet(game.tex));
  add('red', 1.42, 1.02, -.75, -.55, { hr: [-.05, .1, -.15], ch: [-.12, .1, 0], hd: [.08, .05, .1], rh: [-.46, .56, .20], lh: [.42, .86, .12], fl: [.16, .10, .14, -.6, .5], fr: [-.08, -.02, -.12, .7, -.3] }, 'angry', { k: .05, orb: 1 });
  add('red', .70, .62, -2.3, -.25, { hr: [.1, 0, .1], ch: [-.1, 0, 0], rh: [-.42, .60, .16], lh: [.44, .52, .22], fl: [.10, .08, .16, -.5, .4], fr: [-.10, .02, -.12, .6, -.3] }, 'angry', { k: .04 });
  add('red', 1.42, 0, .80, -.80, { hp: [0, -.27, -.02], hr: [-.12, 0, 0], sp: [.1, 0, 0], ch: [.14, 0, .04], hd: [.02, 0, -.05], rh: [-.40, .24, .05], lh: [.40, .26, .02], fl: [.07, -.01, .25, -1.15, .35], fr: [-.07, -.01, .25, -1.15, -.35] }, 'angry', { k: 0 });
  const t = add('tan', -1.62, .06, .45, 1.0, { hp: [0, -.27, 0], hr: [-.2, 0, 0], rt: [-1.15, 0, .35], hd: [.35, .3, .3], rh: [-.42, .62, .1], lh: [.44, .50, .15], fl: [.10, 0, .24, -1.1, .4], fr: [-.08, .02, .22, -1.0, -.4] }, 'sleep', { k: 0 }); t.b.u.uDye.value = 0;
  for (const [x, y, z, s] of [[-.12, 1.42, -.7, .75], [.20, 1.44, -1.1, .7], [.52, 1.16, -.15, 1.05]]) { const o = orb(); o.scale.setScalar(s); o.position.set(x, y, z); scene.add(o); cast.push({ o, y, x, k: .04, ph: x * 9 }); }
  const oo = orb(); oo.scale.setScalar(1.1); oo.position.y = .10; cast[2].b.weapon.add(oo); cast[2].b.weapon.visible = true; cast[2].b.pose.sd = [0, 1, 0];
}
let posterT = 0; const mouse = { x: 0, y: 0 }; addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5; });
const rimC = new THREE.Color(), pv = new THREE.Vector3(), pv2 = new THREE.Vector3(); let mx = 0, my = 0;
function poster(dt) {
  posterT += dt; const T = posterT; for (const c of cast) { const y = c.y + Math.sin(T * .8 + c.ph) * c.k; if (c.o) { c.o.position.y = y; continue; } const b = c.b; b.group.position.y = y; b.update(dt, T); if (c.cloth) { b.group.updateMatrixWorld(); for (const q of c.cloth) q.update(dt); } b.setLod(3, V.fur); world.sunAt(pv.copy(b.group.position).setY(y + .6), rimC); b.u.uRim.value.setRGB(rimC.r * 9 + 2.2, rimC.g * 8 + 1.6, rimC.b * 7 + 1.0); if (c.orb) { b.weapon.position.set(.42, .86, .12); b.weapon.quaternion.identity(); } if (c.sword) c.sword.userData.bladeMat.uniforms.uT.value = T; const p = b.group.position; world.blob(p.x, p.z, 1.2 + y * .5, .7 * clamp(1 - y * .55)); }
  if (Math.random() < dt * 16) { pv.set(.62 + rand(-.03, .03), .82, -1.0); fx.sparks(pv, pv2.set(rand(-.6, .6), 1, .4), 2, [3.4, 1.9, .6], 2.2); } if (Math.random() < dt * 3) fx.star(pv.set(.62, .82, -1.0), .3, [3, 1.8, .6], .3);
  fx.update(dt); world.update(dt); const a = camera.aspect; mx = damp(mx, mouse.x, 3, dt); my = damp(my, mouse.y, 3, dt); const z = a > 1.15 ? 4.3 : 5.0; camera.fov = a > 1.15 ? 36 : clamp(2 * Math.atan(Math.tan(.36) / a) * 57.3, 36, 68); camera.position.set(-.05 + mx * .5 + Math.sin(T * .16) * .10, 1.02 - my * .22, z); camera.lookAt(.0 + mx * .1, a > 1.15 ? .92 : 1.0, 0); camera.updateProjectionMatrix();
}
function endPoster() { for (const c of cast) { c.cloth?.forEach(q => q.dispose()); c.b ? c.b.dispose() : c.o.removeFromParent(); } cast = []; }
// ---------------------------------------------------------------- flow
let paused = false, fade = 0, fadeT = 0;
function mode(m) { body.className = m + (input.device === 'touch' ? ' touch' : ''); }
function begin(w, run) { game.newRun(run); audio.start(); audio.play('ui'); fade = 1; endPoster(); game.player.bear.group.visible = true; game.start(w); audio.mode = 'calm'; camera.far = 60; mode('play'); input.active = true; input.take(); input.lock(); $('menu').hidden = true; paused = false; }
function sheet(t, text, stats, btns, opts) { nav.forget($('menu')); $('mTitle').textContent = t; $('mText').textContent = text; $('mText').hidden = !text; $('mStats').textContent = stats; $('mStats').hidden = !stats; $('opts').hidden = $('mKeys').hidden = $('how').hidden = !opts; const r = $('mBtns'); r.replaceChildren(...btns.map(([l, f], i) => { const b = document.createElement('button'); b.textContent = l; if (i) b.className = 'alt'; b.onclick = f; return b; })); $('menu').hidden = false; $('menu').classList.toggle('end', !opts); $('banner').classList.remove('on'); input.active = false; input.unlock(); r.firstElementChild?.focus({ preventScroll: true }); }
function pause() { if (game.state !== 'play' || paused) return; paused = true; audio.ctx?.suspend?.(); sheet('Paused', (!game.story || game.trial?.nw) && game.pkList() ? 'Stitched in: ' + game.pkList() : '', '', [['Resume', resume], ['Graphics', openGfx], ['Take a photo', openPhoto], ...(game.story ? [['Map', openMap]] : []), ['Set buttons', rebind], ...(game.story ? [['Back to the last sewing kit', () => { audio.ctx?.resume?.(); wake2(); }], ['Save and leave', () => { game.sealed(); game.save(); location.reload(); }]] : [['Restart wave', () => { audio.ctx?.resume?.(); begin2(game.wave); }]])], true); padNote(); }
function padNote() {
  const p = input.padInfo, desk = input.glyphs === 'desk'; $('padNote').hidden = input.device === 'touch';
  $('padNote').textContent = desk ? 'Steam is sending your controller as a keyboard and mouse. That works here. If a button does something else, use Set buttons.' : p && !input.padBlocked ? 'Controller found: ' + p.id.replace(/\s*\(.*$/, '').slice(0, 60) : 'No controller found by the browser. Press any button on it to wake it.';
}
// ---------------------------------------------------------------- set your own buttons: takes keys, mouse buttons and pad buttons alike
const ACTS = [['jump', 'Jump'], ['use', 'Hug, talk, use'], ['yarn', 'Throw yarn'], ['crouch', 'Sneak'], ['sling', 'Aim slingshot'], ['armc', 'Change weapon'], ['map', 'Map'], ['light', 'Light attack'], ['heavy', 'Heavy attack'], ['dodge', 'Dodge, hold to run'], ['parry', 'Parry and guard'], ['stance', 'Change stance'], ['crush', 'Comfort Crush'], ['rip', 'Seam Rip'], ['lock', 'Lock on'], ['swap', 'Switch target'], ['pause', 'Pause']];
function rebind() {
  let i = 0, t = 0; const next = {}, used = new Set(), show = () => { $('bStep').textContent = `${i + 1} of ${ACTS.length}`; $('bAct').textContent = ACTS[i][1]; };
  const close = save => { input.capture = input.held = null; clearTimeout(t); $('bind').hidden = true; if (save) { input.custom = { ...input.custom }; for (const [id, a] of Object.entries(next)) for (const k in input.custom) if (input.custom[k] === a && (k[0] === 'g') === (id[0] === 'g')) delete input.custom[k]; Object.assign(input.custom, next); store.set({ binds: input.custom }); hud.device(input.device, input); padNote(); } input.down = {}; input.take(); input.takeNav(); };
  const step = () => { input.capture = null; clearTimeout(t); t = setTimeout(() => { if (++i >= ACTS.length) return close(true); $('bGot').textContent = ''; show(); input.capture = got; }, 380); };
  const got = id => { if (used.has(id)) { $('bGot').textContent = `${inputName(id, input.glyphs)} is already taken`; return; } used.add(id); next[id] = ACTS[i][0]; $('bGot').textContent = inputName(id, input.glyphs); step(); };
  $('bSkip').onclick = step; $('bStop').onclick = () => close(false); $('bDef').onclick = () => { input.custom = {}; store.set({ binds: {} }); hud.device(input.device, input); padNote(); close(false); }; $('bGot').textContent = ''; show(); $('bind').hidden = false; document.activeElement?.blur(); input.held = b => b === 1 ? close(false) : step(); $('bHold').hidden = input.device !== 'pad'; $('bHold').textContent = `Hold any button to skip, or hold ${/ps/.test(input.glyphs) ? 'Circle' : 'B'} to cancel.`; setTimeout(() => { if (!$('bind').hidden) input.capture = got; }, 250);
}
/** The graphics panel sits beside a live picture: the frozen fight, or the title scene. */
const photo = new Photo({ camera, el: canvas, G: () => game, input, done() { $('menu').hidden = false; input.take(); input.takeNav(); } }); function openPhoto() { $('menu').hidden = true; photo.post = post; photo.open(cam); }
const chart = new HouseMap({ G: () => game, close: closeMap }); let mapFrom = false;
function openMap() { mapFrom = paused; if (!paused) { paused = true; input.active = false; input.unlock(); audio.ctx?.suspend?.(); } $('menu').hidden = true; chart.show(); }
function closeMap() { chart.hide(); if (mapFrom) { $('menu').hidden = false; input.take(); input.takeNav(); } else resume(); }
let gfxBack = null;
function openGfx() { nav.forget($('gfx')); gfxBack = document.activeElement; $('menu').hidden = true; $('gfx').hidden = false; gfx.sync(); $('gRows').scrollTop = 0; $('g_q').focus({ preventScroll: true }); }
function closeGfx() { $('gfx').hidden = true; if (paused) $('menu').hidden = false; input.take(); input.takeNav(); gfxBack?.focus?.({ preventScroll: true }); }
/** Every screen a controller can be on, topmost first. */
const nav = new Menus(input, [
  { el: $('bind'), open: () => !$('bind').hidden, hold: () => true, quiet: true },
  { el: photo.box, open: () => photo.on, back: () => photo.close() },
  { el: $('map'), open: () => chart.on, back: closeMap, scroll: 'mapBox', pan: true, also: ['map', 'swap'] },
  { el: $('gfx'), open: () => !$('gfx').hidden, back: closeGfx, scroll: 'gRows', list: 'gRows' },
  { el: $('sew'), open: () => !$('sew').hidden, back: closeSew, scroll: 'sew', tabs: 'sewTabs' },
  { el: $('pick'), open: () => !$('pick').hidden, scroll: 'pick' },
  { el: $('menu'), open: () => !$('menu').hidden, get back() { return paused ? resume : null; }, scroll: 'menu', list: 'opts' },
  { el: $('chap'), open: () => !$('chap').hidden, back: closeCh, scroll: 'chap' },
  { el: $('begin'), open: () => $('chap').hidden && body.classList.contains('title') && !tale.busy, title: true, quiet: true, first: () => $('tale') }
], inputName);
function resume() { paused = false; $('menu').hidden = true; input.active = true; input.take(); input.down = {}; audio.ctx?.resume?.(); input.lock(); }
/** Story: the rooms load behind the title, so wait for the one the save is in. */
let loading = null;
function fetchWorld() { return loading ??= (async () => { const n = fetch('assets/nav.json').then(r => r.json()).then(j => { game.nav = new Nav(j); game.nav.top = () => game.has('spring') ? CLIMB + .45 : CLIMB; }).catch(() => { }); try { await open.load(); await n; await ready(); } catch (e) { console.error(e); loading = null; throw e; } })(); }
/** The same house again, with everything learned so far. */
function telling(sv) { const T = body.classList.contains('title'); store.set({ quest: again(sv) }); if (T) tale(false); else location.reload(); }
async function tale(fresh) {
  if (tale.busy) return; const b = $(fresh ? 'anew' : 'tale'), t = b.textContent, sv = fresh ? null : store.get().quest, room = sv?.done?.red && !sv.flags?.end ? 'fort' : !sv || sv.rest === 'home' ? 'shop' : open.where(...(([x, , z]) => [x, z])((await import('./camps.js')).CAMPS[sv.rest]?.at || (sv.rest === 'gate' ? [72, 0, -9] : [0, 0, 20]))); tale.busy = true; audio.start(); const w = fetchWorld(); w.catch(() => { }); let err = null; w.catch(e => { err = e; });
  const near = () => open.r[room] && (sv?.rest !== 'gate' || open.r.fort); if (!near()) { b.textContent = 'Setting out the toys…'; while (!near() && !err) await new Promise(q => setTimeout(q, 80)); b.textContent = t; } tale.busy = false; if (!body.classList.contains('title')) return; if (err) { $('diffNote').textContent = 'The house did not load. Check your connection and try again.'; return; }
  audio.play('ui'); fade = 1; endPoster(); camera.far = 480; game.player.bear.group.visible = true; game.enter(sv); mode('play'); body.classList.add('story'); input.active = true; input.take(); input.lock(); $('menu').hidden = true; paused = false; open.update(.016, camera, game.player.pos, [game.player]);
}
function wake2(again) { paused = false; $('menu').hidden = true; fade = 1; game.sealed(); game.save(); if (game.trial && again) game.again(game.trial.id); else game.wake(); mode('play'); body.classList.add('story'); input.active = true; input.take(); input.lock(); }
const sew = new Sewing({ G: () => game, close: closeSew, go(id) { closeSew(); game.sv.rest = id; fade = 1; game.wake(); }, again(id) { closeSew(); fade = 1; game.again(id); }, watch(id) { closeSew(); fade = 1; game.watch(id); } });
function openSew(id) { paused = true; input.active = false; input.unlock(); nav.forget($('sew')); sew.show(id); } function closeSew() { sew.hide(); paused = false; input.active = true; input.take(); input.takeNav(); input.down = {}; input.lock(); }
/** Between waves: three upgrades, one of them yours. */
function openPick(L) {
  if (!L.length) return game.choose2?.(); paused = true; input.active = false; input.unlock(); nav.forget($('pick')); $('pickSub').textContent = game.wave ? `Wave ${game.wave} cleared` : `Round ${game.loop + 1}`; const h = game.pkList(); $('pickHave').textContent = h ? 'Stitched in: ' + h : ''; $('picks').replaceChildren(...L.map((k, i) => { const p = PERKS[k], l = (game.pk[k] | 0) + 1, b = document.createElement('button'); b.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${p.i}</svg><b>${p.n}</b><span>${p.s(l)}</span><em>${l > 1 ? 'Level ' + l : ''}</em>`; b.onclick = () => { if (performance.now() - pickAt < 350) return; $('pick').hidden = true; resume(); fade = 0; game.choose(k); }; return b; })); $('pick').hidden = false; $('picks').firstElementChild.focus({ preventScroll: true }); pickAt = performance.now(); input.take(); input.takeNav();
}
let pickAt = 0;
function begin2(w) { paused = false; $('menu').hidden = true; fade = 1; game.start(w, true); audio.mode = 'calm'; mode('play'); input.active = true; input.take(); input.lock(); }
function ended(s) {
  const S = game.stats, n = (v, a, b) => `${v} ${v === 1 ? a : b || a + 's'}`, mm = Math.floor(S.time / 60) + ':' + String(Math.floor(S.time % 60)).padStart(2, '0'), st = `${n(S.freed, 'bear')} comforted · ${n(S.parries, 'perfect parry', 'perfect parries')} · ${n(S.counters, 'counter')} · longest combo ${S.best} · ${mm}`;
  if (game.story) { const q = game.sv; game.save(); const T = q.time || S.time, tt = T >= 3600 ? `${Math.floor(T / 3600)}h ${Math.floor(T / 60) % 60}m` : Math.floor(T / 60) + ':' + String(Math.floor(T % 60)).padStart(2, '0'), line = `${n(q.freed, 'bear')} home · ${n(q.hugs, 'hug')} nobody saw · ${n(S.parries, 'perfect parry', 'perfect parries')} · ${tt}`; if (s === 'over') return sheet('Come undone', game.trial?.nw ? `${game.trial.n} of 7 waves. The night is long, and the camp will keep.` : 'Even the softest hero needs a few new stitches.', line, [[game.trial ? 'Try again' : 'Sew me up', () => wake2(true)], ...(game.trial ? [['Leave it', () => wake2()]] : []), ...(game.diff === 'lethal' ? [['Switch to Normal', () => { setDiff('normal'); wake2(true); }]] : [])], false); return sheet('Redeemed', 'Every seat in the workshop is taken. Big Red has the one by the window.', line, [['Keep exploring', () => wake2()], ['Tell it again', () => telling(game.sv)], ['Title', () => location.reload()]], false); }
  if (s === 'over') sheet('Come undone', 'Even the softest hero needs a few new stitches. The bears still need you.', st, [['Sew me up', () => begin2(game.wave)], ...(game.wave ? [['New run', () => { store.set({ wave: 0, run: null }); game.newRun(); game.clear(); begin2(0); }]] : []), ...(game.diff === 'lethal' ? [['Switch to Normal', () => { setDiff('normal'); begin2(game.wave); }]] : [])], false);
  else { store.set({ wave: 0, won: 1, run: null }); sheet('Redeemed', 'The dye is gone. Under all that red they were only ever teddy bears who wanted a hug.', st, [['Another round', () => { game.loop++; game.due = true; game.clear(); begin2(0); }], ['Title', () => location.reload()]], false); }
}
addEventListener('keydown', e => { if (input.capture || !$('bind').hidden) return; if (!$('pick').hidden) { const n = +e.key; if (n > 0 && n < 4) $('picks').children[n - 1]?.click(); if (e.code === 'Escape' || e.code === 'KeyP') e.stopImmediatePropagation(); return; } if (!$('sew').hidden) { if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyE') { closeSew(); e.stopImmediatePropagation(); e.preventDefault(); } return; } if (chart.on) { if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyM') { closeMap(); e.stopImmediatePropagation(); e.preventDefault(); } return; } if (photo.on) { if (e.code === 'Escape' || e.code === 'KeyP') { photo.close(); e.stopImmediatePropagation(); } return; } if (!$('chap').hidden) { if (e.code === 'Escape' || e.code === 'KeyP') { closeCh(); e.stopImmediatePropagation(); } return; } if (!$('gfx').hidden) { if (e.code === 'Escape' || e.code === 'KeyP') { closeGfx(); e.stopImmediatePropagation(); } return; } if ((e.code === 'Escape' || e.code === 'KeyP') && paused) { resume(); e.stopImmediatePropagation(); } }, true);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && input.active && input.device === 'kb' && document.hasFocus() && plk) pause(); plk = !!document.pointerLockElement; }); let plk = false;
addEventListener('pagehide', () => { if (game?.story && game.state === 'play' && (game.pr?.E.boss || game.toCome)) { game.sealed(); game.save(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && game) pause(); });
const DN = { normal: 'Room to learn. Bears hit softer and take more stitches.', lethal: 'Two or three clean hits finish a fight, for you or for them. Bosses do not forgive. New here? Try Normal first.' };
/** Start further in. Whatever story was going on is replaced, so that takes a second press. */
function openCh() {
  if (tale.busy) return; const old = store.get().quest?.flags?.door; $('chNote').textContent = old ? 'Starting here replaces the story you have now.' : 'Start further in, with what you would have by then.';
  $('chaps').replaceChildren(...CHAPTERS.map((c, i) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); n.textContent = c.n; s.textContent = c.s; b.append(n, s); b.onclick = () => { if (old && !b.dataset.sure) { for (const q of $('chaps').children) if (q.dataset.sure) { delete q.dataset.sure; q.firstChild.textContent = CHAPTERS[[...$('chaps').children].indexOf(q)].n; } b.dataset.sure = 1; n.textContent = 'Replace the old story?'; return; } $('chap').hidden = true; store.set({ quest: chapter(i) }); tale(false); }; return b; }));
  audio.play?.('ui'); nav.forget($('chap')); $('chap').hidden = false; $('chaps').firstElementChild.focus({ preventScroll: true });
}
function closeCh() { $('chap').hidden = true; $('tCh').focus({ preventScroll: true }); }
function setDiff(d) { d = DN[d] ? d : 'lethal'; if (game) game.diff = d; $('diffSel').value = d; for (const r of document.querySelectorAll('#diff input')) r.checked = r.value === d; $('diffNote').textContent = DN[d]; store.set({ diff: d }); return d; }
let diff0 = setDiff(store.get().diff || 'lethal'); $('diffSel').onchange = e => setDiff(e.target.value); for (const r of document.querySelectorAll('#diff input')) r.onchange = () => { diff0 = setDiff(r.value); };
$('play').onclick = () => begin(0); $('tale').onclick = () => tale(false); $('anew').onclick = () => { const b = $('anew'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Erase the old story?'; return; } store.set({ quest: null }); tale(true); }; $('told').onclick = () => { const b = $('told'); if (tale.busy) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Start over at dawn?'; $('diffNote').textContent = 'The story from the beginning, with every skill, weapon and find kept. The bears have been practising.'; return; } telling(store.get().quest); }; $('tCh').onclick = openCh; $('chBack').onclick = closeCh; $('tGfx').onclick = openGfx; $('gBack').onclick = closeGfx; $('gReset').onclick = () => gfx.resetAll(); $('cont').onclick = () => { const s = store.get(); begin(s.wave || 0, s.run); };
{ const d = $('cDist'), t = $('tSize'), far = () => { cam.back = +d.value; }, size = () => document.documentElement.style.setProperty('--tx', t.value); d.value = store.get().cDist || 1; t.value = store.get().tSize || '1'; if (!t.value) t.value = '1'; far(); size(); d.oninput = () => { far(); store.set({ cDist: cam.back }); }; t.onchange = () => { size(); store.set({ tSize: t.value }); }; }
$('sens').value = store.get().sens || 1; input.sens = +$('sens').value; $('sens').oninput = e => { input.sens = +e.target.value; store.set({ sens: input.sens }); };
input.custom = store.get().binds || {}; input.style = $('glyph').value = store.get().glyph || 'auto'; if (!$('glyph').value) input.style = $('glyph').value = 'auto';
$('glyph').onchange = e => { input.style = e.target.value; store.set({ glyph: input.style }); hud.device(input.device, input); padNote(); };
const asleep = () => paused; for (const [id, k, f] of [['vSfx', 'vSfx', v => audio.level('sfx', v)], ['vMus', 'vMus', v => audio.level('mus', v)], ['vRum', 'vRum', v => { input.shakeK = v; }]]) { const e = $(id); e.value = store.get()[k] ?? 1; f(+e.value); e.oninput = () => { f(+e.value); store.set({ [k]: +e.value }); }; e.onchange = () => { if (k === 'vSfx') audio.sample(() => audio.blow({ w: 1 }), asleep); if (k === 'vMus') audio.sample(null, asleep, 3); if (k === 'vRum') input.rumble(.7, 160); }; }
$('snd').checked = store.get().snd !== false; audio.muted = !$('snd').checked; $('snd').onchange = e => { audio.mute(!e.target.checked); store.set({ snd: e.target.checked }); };
input.onDevice = d => { hud.device(d, input); nav.hint(); if (paused) padNote(); }; hud.device(input.device, input); addEventListener('resize', resize);
const FLOOR = { garden: 'grass', meadow: 'grass', wood: 'grass', fields: 'grass', shore: 'sand', kitchen: 'stone', laundry: 'stone' }; let last = 0, warm = 0;
function frame(now) {
  requestAnimationFrame(frame); if (gfx.skip(now)) return; const rdt = Math.min(.05, (now - last) / 1000 || .016), raw = (now - last) / 1000; last = now; if (!DBG.has('manual')) tick(rdt, raw);
}
/** Builds every shader in the scene for the target it will be drawn into, so nothing stops to compile in the middle of a fight. */
async function ready() { try { const t = renderer.getRenderTarget(); renderer.setRenderTarget(post.rt); const w = renderer.compileAsync(scene, camera); renderer.setRenderTarget(t); await w; } catch { } }
/** Whoever is close enough to bend the grass. */
const nb = [], near = () => { nb.length = 0; nb.push(game.player); const p = game.player.pos; for (const L of [game.foes, game.pals]) for (const e of L) if (nb.length < 10 && !nb.includes(e) && Math.hypot(e.pos.x - p.x, e.pos.z - p.z) < 14) nb.push(e); const d2 = e => e === game.player ? -1 : (e.pos.x - p.x) ** 2 + (e.pos.z - p.z) ** 2; return nb.sort((a, b) => d2(a) - d2(b)); };
function tick(rdt, raw) {
  input.poll(rdt); if (input.active) input.nav.length = 0; nav.tick(rdt); if (!input.active && !photo.on) input.lx = input.ly = 0; if (body.classList.contains('title')) input.take();
  if (input.hit.includes('pause')) { input.hit = input.hit.filter(x => x !== 'pause'); if (!paused) pause(); } { const m = input.hit.includes('map'), s = game?.story && input.hit.includes('swap') && !game.foes.some(e => !e.dead && !e.calm); if (m || s) { input.hit = input.hit.filter(x => x !== 'map' && x !== 'swap'); if (game?.story && !paused && game.state === 'play' && !game.duo) openMap(); } } if (paused) { input.take(); if (!$('sew').hidden) { sense(game, audio.band.s, true); audio.update(); } if (photo.on) { photo.update(rdt); if (game.story) { open.update(.0001, camera, game.player.pos, near()); game.covering(); } renderer.info.reset(); lods(1); post.render(scene, camera, rdt, bears()); photo.shot(canvas); return; } if (!$('gfx').hidden && !cast.length) { renderer.info.reset(); lods(1); post.render(scene, camera, .016, bears()); gfx.frame(raw || .016); } return; }
  furShared.uTime.value += rdt; orbMat.uniforms.uT.value += rdt; const f = post.fin.uniforms;
  if (cast.length) { poster(rdt); f.uE.value = 1.0; f.uB.value = .16; f.uDof.value = 0; } else { game.update(rdt); cam.update(rdt * lerp(1, game.scale, .5)); if (game.story) { camera.updateMatrixWorld(); { const L = near(); open.update(rdt, camera, game.player.pos, L); trail.tick(rdt, open.zone, L, shared); game.covering(); } } lods(rdt); hud.update(game, rdt); f.uLift.value = damp(f.uLift.value, (game.story && PLACE[open.zone]?.up) || 1, 2, rdt); f.uDof.value = V.dof ? cam.dof : 0; post.dof.uniforms.uFoc.value = cam.foc; f.uFlash.value = game.flash; fx.ambient(rdt * Math.max(.15, game.scale), camera.position, game.player.gy); audio.hush = !!game.sf && game.sf.ph !== 'drop' && game.sf.ph !== 'cut' || game.still > 0; f.uHurt.value = Math.max(hud.hurtV * .55, game.player.hp < 30 && game.state === 'play' ? .16 + .08 * Math.sin(now2 += rdt * 5) : 0); f.uSlow.value = damp(f.uSlow.value, game.slowT > 0 && game.slowK < .5 && game.state === 'play' ? .8 : 0, 10, rdt); f.uCA.value = game.shakeV * .035 * Math.min(1, V.shake) + f.uSlow.value * .012; f.uB.value = .125; f.uE.value = game.story && open.ready ? open.eyes(rdt, camera, game.player.pos) : 1; }
  fade = Math.max(0, fade - rdt * 1.7); f.uFade.value = fade * fade; if (!cast.length) { audio.ear = camera; audio.floor = FLOOR[game.open?.where(game.player.pos.x, game.player.pos.z)] || 'wood'; } if (!cast.length) { sense(game, audio.band.s); audio.low(!!audio.band.s.low); } audio.update(); renderer.info.reset(); post.render(scene, camera, rdt, bears()); if (raw) gfx.frame(raw);
} let now2 = 0;
/** The workshop as solid shapes, with its double door in the south wall. */
function home(F) { F.box(0, 2, 9.4, 10.3, -1, 0); F.box(-8.2, -4.325, 1.2, 4.675, 0, 9); F.box(-8.2, 5.475, 1.2, 3.525, 0, 9); F.box(-9.15, 1.15, .25, .8, 2.05, 9); F.hole = F.box(-8.2, 1.15, 1.2, .8, 0, 6); F.box(8.2, 0, 1.2, 9, 0, 9); F.box(0, -7.6, 9, 1.5, 0, 9); F.box(-4.68, 8, 3.32, 2, 0, 9); F.box(4.58, 8, 2.42, 2, 0, 9); for (const [x, z, r] of ROCKS) if (!(z > 5)) F.cyl(x, z, x < -7.3 && z > -1 && z < 3 ? r * .8 : r, 0, 6); F.gate = F.box(.4, 7.9, 1.8, .25, 0, 6); return F; }
(async () => {
  let a; try { a = await load(); } catch (e) { console.error(e); $('load').querySelector('p').textContent = 'A file did not load. Check your connection and reload the page.'; return; }
  $('load').querySelector('p').textContent = 'Fluffing the bears…'; await new Promise(r => setTimeout(r, 30));
  noise = strandNoise(); furShared.uNoise.value = noise; setBearSource(parseBin(a.bear), a.far); const room = parseBin(a.room); world = new World(scene); world.build(room, a, a.env, renderer); field = home(new Field()); open = new Open(scene, world, field, a); open.room = world.room; fx = new Fx(scene); post = new Post(renderer, world, noise); post.air = open; trail = new Trail(renderer); resize();
  game = new Quest({ scene, world, fx, input, audio, hud, cam, tex: a }); game.diff = diff0; game.onEnd = ended; game.saveA = () => store.set({ wave: game.wave, run: game.run() }); game.onPick = openPick; game.store = q => store.set({ quest: q }); game.ready = ready; game.F = field; game.O = open; game.lens = camera; game.onSew = openSew; game.player.bear.group.visible = false; buildPoster();
  const sv = store.get(); if (sv.wave > 0 && sv.wave < WAVES.length) { $('cont').hidden = false; $('cont').textContent = `Arena, wave ${sv.wave + 1}`; } if (sv.quest?.flags?.door || sv.quest?.ng) { $('tale').textContent = 'Continue story'; $('anew').hidden = false; } if (sv.quest?.flags?.end) $('told').hidden = false;
  window.claude?.hot?.snapshot?.(() => { if (game.story) { game.save(); return { wave: null, story: true }; } return { wave: game.state === 'play' ? game.wave : null, run: game.run() }; }); 
  post.warm(); trail.warm(); await ready(); poster(.016); post.render(scene, camera, .016, bears()); $('load').querySelector('i').style.width = '100%'; mode('title'); if (!DBG.has('manual')) setTimeout(() => fetchWorld().catch(() => { }), 400); window.G = { open, field, game, cam, nav, camera, scene, tale, fetchWorld, hud, post, tick, begin, input, renderer, THREE, world, fx, gfx, get tier() { return gfx.tier; }, poster };
  window.claude?.hot?.ready?.(d => { if (d?.story) tale(false).then(() => { if (game.story) pause(); }); else if (d?.wave != null) { begin(d.wave, d.run); if (!game.due) pause(); } });
  document.title = "Bluebeary's Redemption"; body.dataset.ready = 1; last = performance.now(); requestAnimationFrame(frame);
})();
