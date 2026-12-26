// Small things to do between the fights: ribbons to cut, a ladybird who knows where things are hidden, and a camera.
import * as THREE from 'three';
import { clamp, damp, lerp, angDiff, rand, smooth } from './util.js';
import { fwd, yawTo, dist } from './game.js';
import { HERO, FOE } from './anim.js';
import { Mold, meshOf, once } from './arms.js';
import { STANDS, GOLD, FINDS } from './camps.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a1 = V(), a2 = V(), UP = V(0, 1, 0), $ = i => document.getElementById(i), bx = (x, y, z) => new THREE.BoxGeometry(x, y, z), cy = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), sp = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export const DYE = ['#c0303a', '#e08a2c', '#e8c14a', '#4f9a55', '#3f7fc0', '#7a4fa8', '#d56a9a', '#f3e2c4'], KEYS = ['light', 'heavy', 'parry', 'dodge'], W = 1.34;
/** A strip of ribbon hung over a rail, pinned at the bottom. */
export const strip = c => once('rib' + c, m => { const g = new THREE.BoxGeometry(.10, .86, .012, 1, 10, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.sin(p.getY(i) * 7) * .018); g.computeVertexNormals(); m.add(g, c, { y: -.43 }).add(cy(.034, .034, .11, 12).rotateZ(1.571), c, { y: 0 }); return m; });
export const frame = () => once('ribframe', m => { for (const s of [-1, 1]) m.add(cy(.045, .055, 1.36, 12), '#8a5831', { x: s * W / 2, y: .68 }).add(sp(.075), '#d9a13c', { x: s * W / 2, y: 1.40, shine: true }).add(bx(.14, .07, .56), '#6e4326', { x: s * W / 2, y: .035 }); m.add(cy(.030, .030, W, 12).rotateZ(1.571), '#c79a5e', { y: 1.22 }).add(cy(.022, .022, W, 10).rotateZ(1.571), '#8a5831', { y: .34 }); return m; });
export class Stand {
  constructor(G, i, [x, y, z, yaw]) {
    this.i = i; this.g = new THREE.Group(); this.g.position.set(x, y, z); this.g.rotation.y = yaw; this.yaw = yaw; this.p = V(x, y, z); this.g.add(frame()); this.L = DYE.map(c => { const o = strip(c); o.position.y = 1.225; this.g.add(o); return o; }); G.scene.add(this.g); this.c = G.field.box(x, z, W / 2 + .05, .10, y - .2, y + 1.3, yaw); this.set(4);
  }
  /** n ribbons on the rail. */
  set(n) { this.n = n; this.L.forEach((o, k) => { o.visible = k < n; o.position.x = (k - (n - 1) / 2) * Math.min(.21, (W - .16) / n); o.rotation.x = 0; }); }
  update(P, t) { const d = dist(this.p, P); this.g.visible = d < 40; if (d < 9) this.L.forEach((o, k) => { if (o.visible) o.rotation.x = Math.sin(t * 1.6 + k * .7) * .05; }); }
}
/** Six red-black legs would never show at this size: a shell, spots, a head and wings that blur. */
function ladybird() {
  const g = new THREE.Group(), b = once('lady', m => { m.add(sp(.10, 18, 12), v => { for (const [x, z] of [[.045, .02], [-.045, .02], [.05, -.045], [-.05, -.045], [0, .055]]) if (v.y > .02 && Math.hypot(v.x - x, v.z - z) < .021) return '#17100c'; return Math.abs(v.x) < .006 ? '#3a0d0d' : '#d8261f'; }, { s: [1, .72, 1.12] }).add(sp(.055, 14, 10), '#17100c', { y: -.005, z: .095 }); for (const s of [-1, 1]) m.add(sp(.013, 8, 6), '#fff6e0', { x: s * .026, y: .022, z: .135 }).add(cy(.004, .004, .06, 5), '#17100c', { x: s * .02, y: .055, z: .125, rz: -s * .4 }); return m; }); g.add(b);
  const wg = new THREE.PlaneGeometry(.17, .07).translate(.085, 0, 0).rotateX(-1.571), wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(.85, .95, 1.1), transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false }); g.userData.w = [1, -1].map(s => { const w = new THREE.Mesh(wg, wm); w.position.set(s * .03, .065, -.01); if (s < 0) w.rotation.y = Math.PI; g.add(w); return w; }); return g;
}
export const Extras = {
  // ------------------------------------------------------------------ ribbons
  stock2(n) { this.stands ??= []; const O = this.open; STANDS.forEach((s, i) => { if ((O.where(s[0], s[2]) || 'home') !== n) return; let c = this.stands.find(c => c.i === i); if (!c) { const y = this.field.ground(s[0], s[2], s[1] + .7); c = new Stand(this, i, [s[0], y === -Infinity ? s[1] : y, s[2], s[3]]); this.stands.push(c); } c.done = !!this.sv.got['c' + i]; c.set(c.done ? 0 : 4 + Math.min(4, this.cuts())); }); },
  cuts() { return STANDS.filter((_, i) => this.sv?.got['c' + i]).length; },
  cutStart(c) {
    const P = this.player; if (P.st !== 'free' && P.st !== 'noto') return; if (P.arm !== 'katana') P.wield('katana'); P.cr = false; const f = Math.cos(yawTo(c.p, P.pos) - c.yaw) >= 0 ? 0 : Math.PI; a1.copy(c.p).addScaledVector(fwd(c.yaw + f, a2), .86); P.cutP = a1.clone(); P.cutY = c.yaw + f + Math.PI; { const s = Math.sign(angDiff(P.cutY, this.cam.yaw)) || 1; P.cutC = P.cutY + s * .95; } P.set('cut', null, { fade: .1 }); P.sheath(false); this.audio.play('draw');
    const n = 4 + Math.min(4, this.cuts()), L = []; while (L.length < n) { const k = KEYS[Math.random() * 4 | 0]; if (L.length > 1 && L.at(-1) === k && L.at(-2) === k) continue; L.push(k); } const lim = n * (this.diff === 'lethal' ? .78 : 1.05) + .9; this.cut = { c, L, i: 0, t: -.7, lim, hold: 0, f }; c.set(n); this.cutShow();
  },
  cutShow() { let e = $('cuts'); if (!e) { e = document.createElement('div'); e.id = 'cuts'; document.body.append(e); } const q = this.cut; if (!q) { e.className = ''; return; } e.className = 'on'; e.innerHTML = `<p>${q.L.map((k, i) => `<span class="${i < q.i ? 'ok' : i === q.i ? 'cur' : ''}">${this.hud.key(k)}</span>`).join('')}</p><i><b></b></i>${this.input.device === 'touch' ? '<small>Walk away to leave</small>' : `<small>Leave ${this.hud.key('crouch')}</small>`}`; },
  cutKey(a) {
    const q = this.cut, P = this.player; if (a === 'usep') a = 'dodge'; if (a === 'crouch') { this.cutEnd(false); return true; } if (!KEYS.includes(a) || q.hold > 0 || q.won) return true; if (q.t < 0) q.t = 0;
    if (a !== q.L[q.i]) { this.audio.play('clank'); this.hud.tip('Snagged. From the top', 1.6); q.hold = .75; P.bear.winceT = .4; P.anim.play('blockHit', { fade: .04 }); $('cuts').classList.add('bad'); return true; }
    const k = q.f ? q.L.length - 1 - q.i : q.i, r = q.c.L[k]; r.visible = false; r.getWorldPosition(a1); a1.y -= .4; const col = new THREE.Color(DYE[k % 8]), C = [col.r * 1.6, col.g * 1.6, col.b * 1.6]; this.fx.fluff(a1, fwd(P.yaw, a2), 12, [col.r, col.g, col.b]); this.fx.sparks(a1, UP, 5, [2, 1.6, .8], 2.4); this.fx.star(a1, .55, C, .12); this.audio.play(a === 'heavy' ? 'heavy' : 'swing'); this.audio.play('rip', .5 + q.i * .06); this.shake(a === 'heavy' ? .10 : .05); P.anim.play({ light: q.i % 2 ? 'l2' : 'l1', heavy: 'l3', parry: 'riposte', dodge: 'n3' }[a], { fade: .05, speed: 1.35 }); P.trT = .22; q.i++;
    if (q.i >= q.L.length) { q.won = true; q.hold = .9; } this.cutShow(); return true;
  },
  cutEnd(won) {
    const q = this.cut, P = this.player; this.cut = null; this.cutShow(); if (P.st === 'cut') P.set('free'); if (!q) return; if (q.c.train) return this.robbed(won); if (!won) { if (!q.c.done) q.c.set(q.L.length); return; } q.c.done = true; q.c.set(0); this.sv.got['c' + q.c.i] = 1; const n = this.cuts(); this.earn(6); this.fit(); P.pips = P.pipM; this.audio.play('ready'); this.save();
    this.hud.gift('Ribbons cut', `${n} of ${STANDS.length} stands`, n % 2 ? 'Six buttons. One more stand and you can carry another shot.' : 'Six buttons, and room for one more shot in the pouch.');
  },
  cutTick(dt) {
    const q = this.cut, P = this.player; if (!q) return; if (P.st !== 'cut' || P.dead) return this.cutEnd(!!q.won && !P.dead); { const m = Math.hypot(this.input.mx || 0, this.input.my || 0); if (m < .3) q.free = true; q.walk = q.free && m > .6 ? (q.walk || 0) + dt : 0; if (q.walk > .4 && !q.won) return this.cutEnd(false); } if (q.hold > 0) { q.hold -= dt; if (q.hold <= 0) { if (q.won) return this.cutEnd(true); q.i = 0; q.t = -.35; q.c.set(q.L.length); this.cutShow(); } return; }
    { const C = this.cam; if (Math.abs(this.input.rx || 0) < .1) { C.yaw += angDiff(C.yaw, P.cutC) * (1 - Math.exp(-4 * dt)); C.pitch = damp(C.pitch, .16, 4, dt); } }
    q.t += dt; const b = $('cuts')?.querySelector('i b'); if (b) b.style.transform = `scaleX(${clamp(1 - Math.max(0, q.t) / q.lim)})`; if (q.t > q.lim) { this.hud.tip('Too slow. From the top', 1.6); this.audio.play('zip', .7); q.hold = .6; $('cuts').classList.add('bad'); }
  },
  // ------------------------------------------------------------------ the ladybird
  /** Everything still hidden: [x, y, z]. */
  secrets() { const g = this.sv.got, L = []; GOLD.forEach((p, i) => { if (!g['g' + i]) L.push(p); }); for (const f of FINDS) if (!g[f.id]) L.push(f.p); STANDS.forEach((p, i) => { if (!g['c' + i]) L.push([p[0], p[1] + .4, p[2]]); }); (this.seats || []).forEach((c, i) => { if (c && !g['q' + i]) L.push([c.p.x, c.p.y + .4, c.p.z]); }); const f = this.sv.flags, FAR = { kitchen: 1, rail: 1, attic: 1, roof: 1 }; return L.filter(p => this.open.r[this.open.where(p[0], p[2])] && (FAR[this.open.where(p[0], p[2])] ? f.inw || f.kitchen : p[0] > -30.6 && p[0] < 30.6 || (p[0] < 0 ? this.sv.flags.west : this.sv.flags.east) && (p[2] > -12.6 || this.sv.flags.gate))); },
  lady(dt) {
    const P = this.player, w = this.ldy; if (!w) {
      this.ldT = (this.ldT ?? 40) - dt * (this.peaceT > 6 ? 1 : 0); if (this.ldT > 0) return; this.ldT = 6; if (!this.sv.done.till || this.trial || this.talk || this.cut || this.muse || this.duo || this.bossId || P.st !== 'free' || P.fell || !this.nav || this.friends.dot?.follow) return; const near = this.squads.some(s => s.camp && s.left?.size && dist(s.at, P.pos) < s.c.r + 7); if (near) return;
      let b = null, m = 46; for (const s of this.secrets()) { const d = Math.hypot(s[0] - P.pos.x, s[2] - P.pos.z) + Math.abs(s[1] - P.pos.y) * 2.2; if (d > 7 && d < m) { m = d; b = s; } } if (!b) { this.ldT = 25; return; } const L = this.nav.way(P.pos, V(...b)); if (!L || L.length < 2) { this.ldT = 25; return; } let len = 0; for (let i = 1; i < L.length; i++) len += Math.hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2]); if (len > 75) { this.ldT = 20; return; }
      this.lb ??= ladybird(); this.lb.scale.setScalar(1.35); this.scene.add(this.lb); const f = fwd(this.cam.yaw, a1); this.lb.position.set(P.pos.x + f.x * 2.2, P.pos.y + 3, P.pos.z + f.z * 2.2); this.ldy = { L: [...L, b], i: 1, t: 0, idle: 0, end: b, key: b }; this.audio.play('ready', .6); if (!this.sv.flags.lady) { this.sv.flags.lady = 1; this.hud.tip('A ladybird. She knows where things are hidden. Follow her', 5); } return;
    }
    const o = this.lb, p = o.position; w.t += dt; const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z), hot = this.peaceT < 1; const last = w.i >= w.L.length - 1, q = w.L[w.i]; let T = a1.set(q[0], q[1] + (last ? .95 : 1.05), q[2]); const got = w.t > 1 && !this.secrets().some(q => q[0] === w.end[0] && q[2] === w.end[2]);
    if (hot || got || w.idle > 24 || w.t > 150) w.off = (w.off || 0) + dt; if (w.off) { T.copy(p); T.y += 4; if (w.off > 2.2) { o.removeFromParent(); this.ldy = null; this.ldT = got ? 45 : 80; return; } } else if (w.t < 1.6) { fwd(this.cam.yaw, a2); T.set(P.pos.x + a2.x * 2 + Math.cos(w.t * 5) * .5, P.pos.y + 1.15, P.pos.z + a2.z * 2 + Math.sin(w.t * 5) * .5); }
    else if (d > 5.5 && !last) { w.idle += dt; T.set(p.x + Math.cos(w.t * 3) * .4, P.pos.y > p.y - 2 ? Math.max(p.y, P.pos.y + .9) : p.y, p.z + Math.sin(w.t * 3) * .4); } else { w.idle = last && d > 4 ? w.idle + dt : Math.max(0, w.idle - dt * 2); if (!last && Math.hypot(T.x - p.x, T.z - p.z) < .7) w.i++; if (last) { T.x += Math.cos(w.t * 2.6) * .45; T.z += Math.sin(w.t * 2.6) * .45; } }
    const v = w.v ??= V(), L = a2.copy(T).sub(p), l = L.length() || 1, S = w.off ? 4 : 4.9; L.multiplyScalar(Math.min(S, l * 4) / l); v.lerp(L, 1 - Math.exp(-5 * dt)); p.addScaledVector(v, dt); p.y += Math.sin(w.t * 9) * .12 * dt * 9 * .3; if (v.x * v.x + v.z * v.z > .05) o.rotation.y += angDiff(o.rotation.y, Math.atan2(v.x, v.z)) * (1 - Math.exp(-8 * dt)); o.rotation.z = Math.sin(w.t * 3) * .12; const fl = Math.sin(w.t * 90) * .9; o.userData.w[0].rotation.z = .35 + fl; o.userData.w[1].rotation.z = .35 + fl;
    if (Math.random() < dt * 22) this.fx.add.emit(a1.copy(p), a2.set(rand(-.1, .1), rand(-.12, .02), rand(-.1, .1)), { life: 1.0, s0: .038, s1: .008, c: [2.3, .75, .35] }); if ((w.b = (w.b || 0) - dt) < 0 && d < 9) { w.b = 1.9; this.audio.play('step', 2.4); }
  },
  extras(dt) { const P = this.player.pos; for (const c of this.stands || []) { c.update(P, this.time); if (!this.sv.flags['sx' + c.i] && dist(c.p, P) < 9) this.sv.flags['sx' + c.i] = 1; } this.cutTick(dt); this.museTick(dt); this.lady(dt); }
};
// ---------------------------------------------------------------- photographs
for (const k of ['sit', 'wave', 'clap', 'stretch', 'talk', 'look']) HERO[k] ??= FOE[k];
const POSES = [['As you were', null], ['Ready', 'ready', 1], ['Guard', 'block', 1], ['Wave', 'wave'], ['Sit', 'sit'], ['Clap', 'clap'], ['Hug', 'hug'], ['Look', 'look'], ['Stretch', 'stretch'], ['Big finish', 'win', 1]], FACES = [['calm', 'gentle'], ['hero', 'brave'], ['sleep', 'dreaming']];
export class Photo {
  constructor({ camera, el, G, input, done }) {
    Object.assign(this, { camera, el, G, input, done, on: false }); const b = this.box = document.createElement('div'); b.id = 'photo'; b.hidden = true; b.innerHTML = '<p>Drag or right stick to turn, scroll to zoom, move keys to slide</p><div><button data-p="pose">Pose</button><button data-p="face">Face</button><button data-p="near">Closer</button><button data-p="far">Further</button><button data-p="up">Higher</button><button data-p="low">Lower</button><button data-p="hide">Hide this for a moment</button><button data-p="done">Done</button></div>'; document.body.append(b);
    b.onclick = e => { const k = e.target.dataset?.p; if (k) this.act(k); }; let d = null; el.addEventListener('pointerdown', e => { if (this.on) { d = [e.clientX, e.clientY]; this.show(); } }); addEventListener('pointermove', e => { if (!this.on || !d) return; this.yaw -= (e.clientX - d[0]) * .006; this.pitch = clamp(this.pitch + (e.clientY - d[1]) * .004, -.5, 1.35); d = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { d = null; }); el.addEventListener('wheel', e => { if (this.on) this.D = clamp(this.D * Math.exp(e.deltaY * .001), .9, 14); }, { passive: true });
  }
  open(cam) { const P = this.G().player; this.on = this.input.still = true; this.yaw = cam.yaw; this.pitch = .18; this.D = 2.6; this.f = V(P.pos.x, P.pos.y + P.y + .62, P.pos.z); this.f0 = this.f.clone(); this.i = 0; this.fov = this.camera.fov; this.was = [P.sh, P.bear.faceName]; this.box.hidden = false; document.body.classList.add('photo'); this.show(); }
  show() { this.box.classList.remove('off'); clearTimeout(this.h); }
  close() { const P = this.G().player; this.on = this.input.still = false; clearTimeout(this.h); this.box.hidden = true; document.body.classList.remove('photo'); if (this.i) { P.anim.play(null, { fade: .1 }); P.sheath(this.was[0]); } if (P.bear.faceName !== this.was[1]) P.bear.setFace(this.was[1]); this.box.querySelector('[data-p=face]').textContent = 'Face'; this.box.querySelector('[data-p=pose]').textContent = 'Pose'; this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); this.done(); }
  act(k) {
    if (k === 'done') return this.close(); if (k === 'hide') { this.box.classList.add('off'); clearTimeout(this.h); this.h = setTimeout(() => this.show(), 6000); return; } if (k === 'near') this.D = Math.max(.9, this.D * .82); if (k === 'far') this.D = Math.min(14, this.D * 1.22); if (k === 'up') this.f.y = Math.min(this.f0.y + 3, this.f.y + .2); if (k === 'low') this.f.y = Math.max(this.f0.y - .5, this.f.y - .2);
    if (k === 'face') { const B = this.G().player.bear, i = (FACES.findIndex(f => f[0] === B.faceName) + 1) % 3; B.setFace(FACES[i][0]); this.box.querySelector('[data-p=face]').textContent = 'Face: ' + FACES[i][1]; }
    if (k === 'pose') { const P = this.G().player; this.i = (this.i + 1) % POSES.length; const [n, c, w] = POSES[this.i]; P.anim.play(c, { fade: .18 }); P.sheath(c ? !w : this.was[0]); this.box.querySelector('[data-p=pose]').textContent = this.i ? 'Pose: ' + n.toLowerCase() : 'Pose'; }
  }
  update(dt) {
    const I = this.input, P = this.G().player, F = this.G().field, C = this.camera; this.yaw -= I.lx; this.pitch = clamp(this.pitch + I.ly, -.5, 1.35); I.lx = I.ly = 0; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.f.x += (-I.mx * c - I.my * s) * dt * 2.2; this.f.z += (I.mx * s - I.my * c) * dt * 2.2; const L = Math.hypot(this.f.x - this.f0.x, this.f.z - this.f0.z); if (L > 5) { this.f.x = this.f0.x + (this.f.x - this.f0.x) * 5 / L; this.f.z = this.f0.z + (this.f.z - this.f0.z) * 5 / L; }
    if (this.i) { const v = P.vel, z = [v.x, v.z, P.kb.x, P.kb.z]; v.x = v.z = P.kb.x = P.kb.z = 0; P.post(dt); [v.x, v.z, P.kb.x, P.kb.z] = z; } const p = Math.cos(this.pitch), d = [-s * p, Math.sin(this.pitch), -c * p]; let D = this.D; if (F) D = Math.max(.3, Math.min(D, F.ray(this.f.x, this.f.y, this.f.z, ...d, D + .2, .14) - .03)); C.position.set(this.f.x + d[0] * D, this.f.y + d[1] * D, this.f.z + d[2] * D); if (!F) { C.position.x = clamp(C.position.x, -8, 7.3); C.position.z = clamp(C.position.z, -6.9, 7.2); C.position.y = clamp(C.position.y, .16, 6.5); } C.lookAt(this.f); C.fov = 40; C.updateProjectionMatrix(); C.updateMatrixWorld();
  }
}
