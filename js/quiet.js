// Quiet spots: a cushion with a view, a few lines to choose between, and a hat to remember it by.
import * as THREE from 'three';
import { damp, lerp, angDiff } from './util.js';
import { dist } from './game.js';
import { Mold, meshOf, once } from './arms.js';
import { hat } from './outfit2.js';
const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), a1 = V(), UP = V(0, 1, 0), P2 = Math.PI * 2;
/** p: x, y, z and the way it faces. Every verse has three lines, each with something to look at (a turn of the head). */
export const SPOTS = [
  { id: 'home', name: 'Home', hat: 'thimble', p: [-2.5, 0, 3.5, 2.95], L: [['Dust in the lamplight', 'One chair, still empty', 'The old gears still turn'], ['somebody swept a small path', 'a needle left in its thread', 'I know each creak of this floor'], ['Nobody is late.', 'Come in, all of you.', 'I was made right here.']] },
  { id: 'shop', name: 'Waiting', hat: 'bow', p: [12, 5.2, 54, 4.45], L: [['Rows of patient eyes', 'Moon on the window', 'A price tag, turned down'], ['nobody asks the shelf’s name', 'we all practiced being picked', 'the bell above the door sleeps'], ['Dawn is a long walk.', 'Still, I keep my bow.', 'Someone is coming.']] },
  { id: 'garden', name: 'Small things', hat: 'daisy', p: [81.5, 0, 54.2, 2.95], L: [['Lily pads drifting', 'Frogless, the pond waits', 'Night wind in the reeds'], ['the moon tries on the water', 'even the gnome holds his breath', 'a snail has right of way here'], ['My paws are dewy.', 'I, too, am quite small.', 'Let the sword stay sheathed.']] },
  { id: 'laundry', name: 'Stains', hat: 'towel', p: [-45, 1, 14, 5.5], L: [['Blue tile, colder blue', 'One sock without two', 'Slow drip from the pipe'], ['red runs and runs and then stops', 'the water forgives in rings', 'what was I before the wash'], ['Nothing stays in long.', 'Hang me in the sun.', 'Softer than I was.']] },
  { id: 'fort', name: 'The other bear', hat: 'straw', p: [55, 1.7, -16, 2.09], L: [['Walls made out of play', 'A crown cut from tin', 'One light, still upstairs'], ['he built it tall to be seen', 'loud toys are the lonely ones', 'someone should bring him a chair'], ['I brought my two arms.', 'Knock first. Then go in.', 'Room for one more, Red.']] }
];
export const HATS = { thimble: { n: 'Thimble', c: '#aab4c0' }, bow: { n: 'Gift bow', c: '#d9a83a' }, daisy: { n: 'Daisy chain', c: '#f4efe2' }, towel: { n: 'Folded towel', c: '#7fc4c8' }, straw: { n: 'Straw hat', c: '#d9b46a' }, paper: { n: 'Paper boat', c: '#ece4cf', buy: 10 }, acorn: { n: 'Acorn cap', c: '#8a5831', buy: 14 }, driver: { n: 'Driver’s cap', c: '#23314f', buy: 18 }, bobble: { n: 'Bobble hat', c: '#c4473f', gift: 'From the night post, up on the roof.' }, knit: { n: 'Nana’s woolly hat', c: '#a81a24', gift: 'Nana knits these. She is in the living room.' }, crown: { n: 'Paper crown', c: '#e2b23c', gift: 'Everybody signed the inside of it.', name: 'A paper hat', hint: 'Say hello to somebody in every camp you have freed.' }, deputy: { n: 'Deputy’s hat', c: '#8a5a30', gift: 'For taking down every poster on the board.', name: 'A hat with a badge', hint: 'Bring home all six bears from the notice board.' } };
const cushion = () => once('cushion', m => { const g = new THREE.SphereGeometry(.46, 32, 14); m.add(g, v => { const a = Math.atan2(v.x, v.z); return Math.abs(v.y - .115) < .014 ? '#e9d7ac' : Math.floor((a + 9) / P2 * 8) % 2 ? '#35558f' : '#46699f'; }, { y: .115, s: [1, .27, 1] }).add(new THREE.SphereGeometry(.035, 12, 8), '#e9d7ac', { y: .236, s: [1, .5, 1] }); for (let i = 0; i < 4; i++) { const a = i / 4 * P2 + .785; m.add(new THREE.CylinderGeometry(.010, .028, .11, 8), '#e9b542', { x: Math.sin(a) * .47, y: .07, z: Math.cos(a) * .47, rx: Math.cos(a) * .9, rz: -Math.sin(a) * .9 }); }   // and a little paper lamp beside it
  return m.add(new THREE.CylinderGeometry(.075, .075, .20, 14), '#fff0c8', { x: .62, y: .13, z: -.12 }).add(new THREE.CylinderGeometry(.084, .084, .018, 14), '#6e4326', { x: .62, y: .24, z: -.12 }).add(new THREE.CylinderGeometry(.084, .090, .026, 14), '#6e4326', { x: .62, y: .013, z: -.12 }); });
export const Quiet = {
  stock3(n) {
    this.seats ??= []; SPOTS.forEach((s, i) => { if ((this.open.where(s.p[0], s.p[2]) || 'home') !== n || this.seats[i]) return; const y0 = this.field.ground(s.p[0], s.p[2], s.p[1] + .9), y = y0 === -Infinity ? s.p[1] : y0, g = new THREE.Group(); g.add(cushion()); const l = new THREE.Mesh(new THREE.CylinderGeometry(.077, .077, .19, 14, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.55, .62), transparent: true, opacity: .75 })); l.position.set(.62, .13, -.12); g.add(l); g.position.set(s.p[0], y, s.p[2]); g.rotation.y = s.p[3]; this.scene.add(g); this.seats[i] = { i, s, g, l, p: V(s.p[0], y, s.p[2]) }; });
  },
  poems() { return SPOTS.filter((_, i) => this.sv?.got['q' + i]).length; },
  museStart(c) {
    const P = this.player; if (P.st !== 'free' && P.st !== 'noto') return; P.cr = false; P.sheath(true); P.cutP = c.p.clone(); P.cutY = c.s.p[3]; P.set('muse', 'sit', { fade: .45 }); this.lockT = null; this.muse = { c, i: 0, pick: [], sel: 1, t: 0, arm: false }; document.body.classList.add('cine'); this.audio.play('ready', .5); this.museShow();
  },
  museShow() {
    let e = $('muse'); if (!e) { e = document.createElement('div'); e.id = 'muse'; document.body.append(e); e.addEventListener('click', q => { const b = q.target.closest('button'); if (b && this.muse && !this.muse.end) { this.muse.sel = +b.dataset.n; this.muse.t = 1; this.museKey('use'); } }); } const q = this.muse; if (!q) { e.className = ''; return; }
    const L = q.c.s.L; e.className = 'on' + (q.end ? ' end' : ''); e.innerHTML = `<h2>${q.c.s.name}</h2>` + q.pick.map((k, i) => `<p>${L[i][k]}</p>`).join('') + (q.end ? '' : `<div>${L[q.i].map((s, k) => `<button data-n="${k}" class="${k === q.sel ? 'cur' : ''}">${s}</button>`).join('')}</div>${q.i ? '' : `<small>${this.input.device === 'touch' ? 'Tap a line' : `Left or right, then ${this.hud.key('use')}. Stand up ${this.hud.key('crouch')}`}</small>`}`);
  },
  museKey(a) {
    const q = this.muse; if (a === 'crouch' || (a === 'dodge' && this.input.device === 'pad')) { this.museEnd(false); return true; } if (q.end) { if (q.end > .8 && ['use', 'usep', 'light', 'dodge', 'parry'].includes(a)) this.museEnd(true); return true; } if (!['use', 'usep', 'light', 'dodge', 'parry'].includes(a) || q.t < .35) return true;
    q.pick.push(q.sel); q.i++; q.t = 0; q.sel = 1; this.audio.play('ui'); this.audio.play('step', 1.8); if (q.i > 2) { q.end = .01; this.audio.play('ready', .7); } this.museShow(); return true;
  },
  museEnd(ok) {
    const q = this.muse, P = this.player; this.muse = null; if (!q) return; this.museShow(); document.body.classList.remove('cine'); if (P.st === 'muse') { P.ride = false; P.y = 0; P.set('free'); P.anim.play(null, { fade: .3 }); } if (!ok) return; const i = q.c.i, h = q.c.s.hat, first = !this.sv.got['q' + i]; this.sv.poem[i] = q.pick; this.sv.got['q' + i] = 1; if (first) { this.sv.hat = h; hat(P.bear, h); this.earn(4); this.hud.gift('Something to wear', HATS[h].n, `${this.poems()} of ${SPOTS.length} quiet spots. Change hats at any sewing kit, under Patches.`); } this.save();
  },
  museTick(dt) {
    const q = this.muse, P = this.player; for (const c of this.seats || []) if (c) { const d = dist(c.p, P.pos); c.g.visible = d < 40; if (d < 9 && !this.sv.flags['qx' + c.i]) this.sv.flags['qx' + c.i] = 1; c.l.material.color.setRGB(2.6, 1.55, .62).multiplyScalar(1 + Math.sin(this.time * 2.3 + c.i) * .06 + Math.sin(this.time * 7.1) * .03); } if (!q) return; if (P.st !== 'muse' || P.dead || this.peaceT < 1) return this.museEnd(false); q.t += dt; P.ride = true; P.y = damp(P.y, .19, 5, dt);
    const D = this.input.pad, x = this.input.mx || (D[15] || D[115] ? 1 : D[14] || D[114] ? -1 : 0); if (Math.abs(x) < .3) q.arm = true; else if (q.arm && Math.abs(x) > .55 && !q.end) { q.arm = false; q.sel = (q.sel + (x > 0 ? 1 : 2)) % 3; this.audio.play('ui'); [...$('muse').querySelectorAll('button')].forEach((b, k) => b.classList.toggle('cur', k === q.sel)); }
    const C = this.cam, y = q.c.s.p[3] - (q.end ? 0 : (q.sel - 1) * .42); if (Math.abs(this.input.rx || 0) < .1) { C.yaw += angDiff(C.yaw, y) * (1 - Math.exp(-1.8 * dt)); C.pitch = damp(C.pitch, q.end ? .20 : .11, 1.8, dt); } if (Math.random() < dt * 3) { a1.copy(P.pos); a1.x += (Math.random() - .5) * 5; a1.z += (Math.random() - .5) * 5; a1.y += .3 + Math.random() * 1.3; this.fx.add.emit(a1, UP.clone().multiplyScalar(.08), { life: 2.4, s0: .02, s1: .01, c: [1.3, 1.0, .5] }); }
    if (q.end) { q.end += dt; if (q.end > 6.5) this.museEnd(true); }
  },
  /** Puts a hat on, or takes it off. */
  don(k) { this.sv.hat = this.sv.hat === k ? '' : k; hat(this.player.bear, this.sv.hat); this.save(); }
};
