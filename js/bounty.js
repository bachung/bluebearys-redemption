// The notice board in the workshop: nine red bears with a name and a trick each. Take a poster down, go and find them.
import * as THREE from 'three';
import { clamp, damp, lerp, rand } from './util.js';
import { TYPES, MOVES, fwd, yawTo, dist } from './game.js';
import { Dyed } from './foes2.js';
import { FOE } from './anim.js';
import { cape } from './outfit.js';
import { propMat } from './weapons.js';
import { once } from './arms.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V(), UP = V(0, 1, 0), BOARD = [-6.32, .30], STEP = .37, MID = 4, AT = (i, out = 0) => V(BOARD[0] + out, 0, BOARD[1] - (i - MID) * STEP);
/** Three corks for the price of one. */
FOE.volley = FOE.fire; MOVES.volley = { ...MOVES.fire, dmg: 10, shoot(e) { e.g.shoot(e); for (const k of [1, 2]) e.g.after_(k * .30, () => { if (e.st === 'attack' && !e.dead && e.g.foes.includes(e)) e.g.shoot(e); }); } };
/** Off at a run, and no idea how to stop. */
FOE.romp = FOE.charge; MOVES.romp = { ...MOVES.charge, rng: 6.5, min: 1.6, charge: [.72, 1.34, 8.6], on: [.76, 1.34], dmg: 22 };
/** Two loops, one after the other. */
FOE.loops = FOE.lasso; MOVES.loops = { ...MOVES.lasso, shoot(e) { e.g.noose(e); e.g.after_(.42, () => { if (e.st === 'attack' && !e.dead && e.g.foes.includes(e)) e.g.noose(e); }); } };
export const BOUNTIES = [
  { id: 'quick', n: 'Quickstitch', at: 'by the music box in the toy shop', room: 'shop', p: [-16.5, 0, 17.5], yaw: 1.2, pay: 8, say: 'Never been cut. Not once.', tip: 'Quickstitch steps back from every quick cut. Wait for the swing, or parry it', end: 'I have never stood still for so long. It is rather nice.', bears: [{ t: 'blade', o: { hp: 290, gd: 140, scale: 1.05, sp: 3.6, moves: ['cutA', 'dash', 'cutA', 'dive'] }, cape: ['#d8b040', '#8c6a1c'] }] },
  { id: 'twins', n: 'Pim and Pom', at: 'under the washing in the laundry', room: 'laundry', need: 'west', p: [-39.5, -.4, 16.4], yaw: 2.4, pay: 10, say: 'One swings, then the other. Always.', tip: 'When one swings, the other follows. Two blows, two answers', end: 'We had a fight about who should be Pim. We are both Pom now.', bears: [{ t: 'blade', n: 'Pim', o: { hp: 185, gd: 95, scale: .93, moves: ['cutA', 'dash'] }, cape: ['#3f8f86', '#235a54'], x: -.8 }, { t: 'blade', n: 'Pom', o: { hp: 185, gd: 95, scale: .93, moves: ['dash', 'cutA'] }, cape: ['#c9692f', '#7d3b14'], x: .8 }] },
  { id: 'cork', n: 'Captain Cork', at: 'on top of the flower pots in the garden', room: 'garden', need: 'east', p: [61, 1.5, 20.5], yaw: -.6, pay: 10, see: 15, say: 'Three corks at a time, and a whistle for more cubs.', tip: 'Three corks, then a pause. Send one back, or climb up after them', end: 'At ease, everybody. I mean me. I am at ease.', bears: [{ t: 'gun', o: { hp: 190, gd: 90, scale: 1.08, moves: ['volley', 'volley', 'fire'], eye: 17, frail: false }, cape: ['#24366b', '#d9b25a'] }], crew: [[57.6, 0, 26], [59.2, 0, 27]] },
  { id: 'thud', n: 'Old Thud', at: 'in the middle of the kitchen floor', room: 'kitchen', need: 'in_kitchen', p: [-63, 0, -4.5], yaw: 3, pay: 12, say: 'Hits the floor, and the floor hits you.', tip: 'Every slam sends a ring across the floor. Roll through it', end: 'I only wanted somebody to come downstairs.', bears: [{ t: 'hammer', o: { hp: 540, gd: 250, scale: 1.46, sp: 2.3, moves: ['slam', 'leap', 'sweep', 'slam', 'poke'], quake: true, ring: 2.8, big: true }, cape: ['#6b4a8c', '#3c2654'] }] },
  { id: 'windup', n: 'Big Little', at: 'splashing about in the bathroom', room: 'bath', need: 'in_bath', p: [-58.5, 0, 56], yaw: .4, pay: 12, say: 'Somebody wound this cub far too tight.', tip: 'Big Little cannot stop once running. Step aside and wait for the tumble', end: 'Tick. Tick. Oh. I have run down. Good.', bears: [{ t: 'cub', o: { hp: 440, gd: 260, scale: 1.32, small: false, big: true, poise: true, sp: 3.2, moves: ['romp', 'nip', 'romp', 'pounce'], punish: ['nip'], ring: 2.8, rest: 1, eye: 10.5 } }] },
  { id: 'under', n: 'The Understudy', at: 'behind the sofa in the living room', room: 'lounge', need: 'in_lounge', p: [24.6, 0, 100.4], yaw: -2.2, pay: 14, say: 'Cries on cue. Do not believe a word.', tip: '', end: 'And curtain. A real one, this time. Thank you for coming.', bears: [{ t: 'jest', o: { hp: 250, gd: 110, scale: 1.1, moves: ['twirl', 'boing', 'twirl', 'boing'] }, cape: ['#e2a733', '#7a4fa8'] }] },
  { id: 'briar', n: 'Briar', at: 'by the brook in the Needlewood', room: 'wood', need: 'in_wood', p: [156.4, 1.2, -80.6], yaw: -.6, pay: 12, say: 'Two ropes. She never misses twice.', tip: 'Two loops, one straight after the other. Jump the first and mind the second', end: 'I only wanted somebody to come closer.', bears: [{ t: 'snare', o: { hp: 330, gd: 170, scale: 1.12, sp: 3.2, moves: ['loops', 'spin', 'loops', 'dash'], close: ['spin', 'cutA', 'swipe'], frail: false }, cape: ['#6b2f3a', '#3a161e'] }] },
  { id: 'tom', n: 'Tom Tatters', at: 'among the pumpkins in the Patchwork Fields', room: 'fields', need: 'in_fields', p: [160.4, 1.2, 143.6], yaw: 2.2, pay: 12, say: 'Six of him. At least one is real.', tip: 'Tom goes round and round: a stab, a spin, a sweep. Keep to his side for the stab', end: 'I have been five other people all week. It is lovely to be one.', bears: [{ t: 'crow', o: { hp: 400, gd: 190, scale: 1.16, sp: 2.9, moves: ['thrust', 'spin', 'reap', 'jab', 'spin'] }, cape: ['#8a6a2f', '#4d3a18'] }] },
  { id: 'sandy', n: 'Sandy Pockets', at: 'under the beach, between the dunes and the sea', room: 'shore', need: 'in_shore', p: [276, .8, 34], yaw: 1.2, pay: 14, say: 'Comes up where you are, not where you were.', tip: 'Sandy digs down again whenever it stings. Fish them out with yarn', end: 'It is so BRIGHT up here. Can we stay?', bears: [{ t: 'dig', o: { hp: 400, gd: 170, scale: 1.14, sp: 3.1, moves: ['poke', 'sweep', 'leap', 'slam'] }, cape: ['#e07b2c', '#8a4210'] }] }
];
// ------------------------------------------------------------------ the board itself
const bx = (x, y, z) => new THREE.BoxGeometry(x, y, z), W = STEP * 9;
const stand = () => once('bo_stand', m => {
  for (let i = 0; i < 4; i++) m.add(bx(W + .10, .185, .035), i % 2 ? '#a87848' : '#9a6b3c', { y: .70 + i * .19, rz: (i - 1.5) * .004 }); for (const s of [-1, 1]) m.add(bx(.075, 1.62, .075), '#7a4d2a', { x: s * (W / 2 + .06), y: .81, z: .01 }).add(bx(.10, .05, .46), '#7a4d2a', { x: s * (W / 2 + .06), y: .025 }).add(new THREE.SphereGeometry(.058, 14, 10), '#d9a83a', { x: s * (W / 2 + .06), y: 1.66, z: .01, shine: true });
  m.add(bx(W + .34, .055, .17), '#7a4d2a', { y: 1.505, z: .02 }).add(bx(W + .02, .05, .05), '#7a4d2a', { y: .585, z: .02 }); return m;
});
const pins = () => once('bo_pins', m => { const C = ['#c8323a', '#3f7fc8', '#e2a733', '#4f9a6a', '#a05ab8', '#e07b2c']; for (let i = 0; i < 9; i++) m.add(new THREE.SphereGeometry(.021, 12, 9), C[i % 6], { x: (i - MID) * STEP, y: 1.30, z: .052, shine: true }); return m; });
const CW = 256, CH = 368, INK = '#3a2413';
/** A face for each poster, in brown ink. */
const HEADS = {
  quick(x) { x.beginPath(); x.moveTo(-78, -20); x.lineTo(0, -82); x.lineTo(78, -20); x.closePath(); x.fill(); },
  twins(x) { }, cork(x) { x.fillRect(-32, -96, 64, 62); x.fillRect(-42, -40, 84, 9); x.clearRect(0, 0, 0, 0); x.fillStyle = '#e9d6ab'; x.beginPath(); x.arc(0, -66, 9, 0, 7); x.fill(); },
  thud(x) { x.beginPath(); x.moveTo(-62, -30); x.lineTo(-20, -40); x.lineTo(0, -86); x.lineTo(20, -40); x.lineTo(62, -30); x.closePath(); x.fill(); },
  windup(x) { x.fillRect(-4, -88, 8, 44); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 19, -92, 17, 12, 0, 0, 7); x.lineWidth = 8; x.stroke(); } },
  under(x) { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -56); x.quadraticCurveTo(s * 44, -104, s * 84, -50); x.quadraticCurveTo(s * 50, -58, s * 46, -22); x.lineTo(0, -34); x.fill(); x.beginPath(); x.arc(s * 85, -44, 9, 0, 7); x.fill(); } },
  briar(x) { x.beginPath(); x.moveTo(-76, 14); x.quadraticCurveTo(-84, -58, 0, -98); x.quadraticCurveTo(84, -58, 76, 14); x.quadraticCurveTo(62, -40, 0, -46); x.quadraticCurveTo(-62, -40, -76, 14); x.fill(); },
  tom(x) { x.beginPath(); x.moveTo(-92, -28); x.lineTo(-40, -40); x.lineTo(-12, -98); x.lineTo(22, -84); x.lineTo(40, -40); x.lineTo(92, -22); x.closePath(); x.fill(); x.lineWidth = 5; for (const s of [-1, 1]) for (const k of [0, 1, 2]) { x.beginPath(); x.moveTo(s * (48 + k * 7), -26); x.lineTo(s * (58 + k * 13), 4 - k * 5); x.stroke(); } },
  sandy(x) { x.beginPath(); x.moveTo(-54, -34); x.lineTo(-36, -96); x.lineTo(36, -96); x.lineTo(54, -34); x.closePath(); x.fill(); x.lineWidth = 7; x.beginPath(); x.arc(0, -36, 56, .25, Math.PI - .25); x.stroke(); }
};
function face(x, id, k = 1) {
  x.save(); x.scale(k, k); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 5; x.lineJoin = x.lineCap = 'round'; const fur = '#c9905a'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 46, -38, 21, 0, 7); x.fillStyle = fur; x.fill(); x.stroke(); } x.beginPath(); x.ellipse(0, 6, 62, 54, 0, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.ellipse(0, 25, 27, 21, 0, 0, 7); x.fillStyle = '#ecd9b0'; x.fill(); x.lineWidth = 4; x.stroke(); x.fillStyle = INK; x.beginPath(); x.ellipse(0, 15, 11, 8, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-12, 35); x.quadraticCurveTo(0, 26, 12, 35); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.arc(s * 25, 0, 6.5, 0, 7); x.fill(); x.lineWidth = 6; x.beginPath(); x.moveTo(s * 38, -17); x.lineTo(s * 14, -10); x.stroke(); } HEADS[id]?.(x); x.restore();
}
function poster(x, B, i, on, home) {
  x.save(); x.translate(i * CW, 0); x.beginPath(); x.rect(0, 0, CW, CH); x.clip(); x.fillStyle = home ? '#d9c9a2' : on ? '#fff0c4' : '#ecdcb2'; x.fillRect(0, 0, CW, CH); let s = i * 97 + 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 70; k++) { x.fillStyle = `rgba(120,80,30,${.03 + R() * .05})`; x.beginPath(); x.arc(R() * CW, R() * CH, 3 + R() * 26, 0, 7); x.fill(); } x.strokeStyle = 'rgba(90,55,20,.5)'; x.lineWidth = 3; x.strokeRect(13, 13, CW - 26, CH - 26); x.fillStyle = INK; x.textAlign = 'center';
  const f = "Almendra,'Palatino Linotype',Palatino,serif"; x.font = `700 47px ${f}`; x.fillText('WANTED', CW / 2, 68); x.font = `700 21px ${f}`; x.fillText('for a good hug', CW / 2, 95); x.save(); x.translate(CW / 2, 200); if (B.id === 'twins') { x.save(); x.translate(-47, 0); face(x, '', .70); x.restore(); x.translate(47, 6); face(x, '', .70); } else face(x, B.id, B.id === 'thud' ? 1.06 : .98); x.restore();
  let z = 35; do x.font = `700 ${z--}px ${f}`; while (x.measureText(B.n).width > CW - 44); x.fillStyle = INK; x.fillText(B.n, CW / 2, 303); x.font = `700 24px ${f}`; x.fillText(`${home ? 3 : B.pay} buttons`, CW / 2, 337);
  if (home) { x.translate(CW / 2, 196); x.rotate(-.24); x.strokeStyle = x.fillStyle = 'rgba(186,28,40,.92)'; x.lineWidth = 8; x.strokeRect(-98, -38, 196, 76); x.font = `700 56px ${f}`; x.fillText('HUGGED', 0, 20, 176); } x.restore();
}
/** Mixed into the story game. */
export const Bounty = {
  board() {
    const g = this.bo = new THREE.Group(), c = document.createElement('canvas'); c.width = CW * 9; c.height = CH; const t = this.boT = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.boX = c.getContext('2d'); const m = propMat({ map: t, roughness: .92, side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) { const q = new THREE.PlaneGeometry(.335, .482, 6, 8), P = q.attributes.position, u = q.attributes.uv; for (let k = 0; k < P.count; k++) { const y = P.getY(k), a = clamp((-y - .05) / .19); P.setZ(k, .026 + a * a * (.020 + (i % 3) * .009) + Math.abs(P.getX(k)) * a * .05); u.setX(k, (i + u.getX(k)) / 9); } q.computeVertexNormals(); const o = new THREE.Mesh(q, m); o.position.set((i - MID) * STEP, 1.075 + (i % 2) * .012, 0); o.rotation.z = [.03, -.022, .012, -.035, .025, -.014][i % 6]; o.castShadow = o.receiveShadow = true; g.add(o); }
    g.add(stand(), pins()); g.position.set(BOARD[0], 0, BOARD[1]); g.rotation.y = Math.PI / 2; this.scene.add(g); this.boC = [-1, -.67, -.33, 0, .33, .67, 1].map(k => this.field.cyl(BOARD[0], BOARD[1] + k * W * .5, .12, 0, 1.6)); this.boK = '';
  },
  boardTick() {
    const v = this.sv, P = this.player.pos, show = !!v.done.till, near = P.z < 16 && P.z > -10 && Math.abs(P.x) < 11; if (!this.bo) { if (!near || !this.built.home) return; this.board(); } if (this.bo.visible !== (show && near)) this.bo.visible = show && near; for (const c of this.boC) c.off = !show; if (!near || !show) return;
    const k = BOUNTIES.map((b, i) => (v.got['bo' + i] ? 2 : 0) + ((v.flags.bo | 0) === i + 1 ? 1 : 0)).join(''); if (k !== this.boK) { this.boK = k; const draw = () => { BOUNTIES.forEach((b, i) => poster(this.boX, b, i, (this.sv.flags.bo | 0) === i + 1, this.sv.got['bo' + i])); this.boT.needsUpdate = true; }; draw(); if (!this.boF) { this.boF = true; document.fonts?.load?.('700 40px Almendra').then(draw, () => { }); } }
    if (!v.flags.board && dist(P, this.bo.position) < 5 && this.peaceT > 3 && !this.talk) { v.flags.board = 1; this.hud.tip('Somebody has put up a notice board. Nine red bears, by name', 5); this.save(); }
  },
  bountyAsk(see) {
    const v = this.sv; if (!this.bo?.visible || !v.done.till || this.trial) return; BOUNTIES.forEach((b, i) => { const on = (v.flags.bo | 0) === i + 1, ok = !b.need || v.flags[b.need]; see(AT(i, .35), 1.2, on ? `Put ${b.n} back` : !ok ? `${b.n}. Somewhere you have not been yet` : v.got['bo' + i] ? `Ask ${b.n} for another go` : `Go and find ${b.n}`, ok ? () => this.takeDown(i, on) : null); });
  },
  takeDown(i, back) {
    const P = this.player, v = this.sv, b = BOUNTIES[i]; this.bountyOff(); P.yaw = yawTo(P.pos, AT(i)); P.set('pick', 'pick', { fade: .1 }); this.audio.play('rustle'); v.flags.bo = back ? 0 : i + 1; this.save(); if (!back) this.after_(.35, () => this.hud.say(`${v.got['bo' + i] ? 3 : b.pay} buttons`, b.n, `Last seen ${b.at}.`, 3.6));
  },
  /** One of the named: an ordinary kind of bear with its own numbers. */
  named(B, q, p, yaw) {
    const K = TYPES[q.t]; let e; TYPES[q.t] = { ...K, ...q.o }; try { e = this.stray(q.t, p, { yaw }); } finally { TYPES[q.t] = K; } e.named = B.id; e.nm = q.n || B.n; e.solo = B.id === 'under'; if (this.sv.ng) e.hp = e.max = Math.round(e.max * 1.15); if (q.cape) { e.bear.group.updateMatrixWorld(true); e.cloth?.forEach(c => c.dispose()); e.cloth = cape(e.bear, this.scene, ...q.cape); } return e;
  },
  bountySpawn(i) {
    const D = BOUNTIES[i], at = V(...D.p), s = { id: 'bo' + i, c: { squad: [], name: D.n, r: 8, at: D.p }, at, foes: [], left: new Set(), up: true, wave: 0 }, B = this.bn = { i, D, at, s, L: [], crew: [], t: 0, on: false }; const c = Math.cos(D.yaw), n = Math.sin(D.yaw);
    for (const q of D.bears) { const p = V(at.x + (q.x || 0) * c, at.y, at.z - (q.x || 0) * n), e = this.named(D, q, p, D.yaw); e.sq = s; s.foes.push(e); B.L.push(e); } for (const q of D.crew || []) { const e = this.stray('cub', V(...q), { yaw: rand(6.28) }); e.crew = true; B.crew.push(e); }
  },
  bountyOff() { const B = this.bn; if (!B) return; this.bn = null; for (const e of [...B.L, ...B.crew]) if (!e.dead && this.foes.includes(e)) this.poof(e); if (B.L.includes(this.bossE)) this.bossE = null; },
  bountyTick(dt) {
    this.boardTick(); const v = this.sv, i = (v.flags.bo | 0) - 1, D = BOUNTIES[i], B = this.bn, P = this.player; if (B && (!D || B.i !== i || this.trial) && !B.paid) return this.bountyOff(); if (!D || this.trial || !v.done.till) return;
    if (!B) { v1.set(...D.p); const d = dist(P.pos, v1); if (d < 32 && !P.dead && this.built[D.room] && (D.room !== 'shop' || P.pos.z > 9.6) && (this.boW = (this.boW || 0) - dt) < 0) this.bountySpawn(i); return; } if (B.paid) return;
    B.t += dt; const L = B.L.filter(e => !e.dead && this.foes.includes(e)); if (B.L.length > 1 && L.length === 1) B.solo ??= B.t; if (!L.length) { if (B.L.every(e => e.dead)) { B.both = B.L.length > 1 && !v.got['bo' + i] && B.t - (B.solo ?? B.t) < 2.5; return this.bountyPay(B); } this.boW = 4; return this.bountyOff(); } const near = Math.min(...L.map(e => dist(e.pos, P.pos))); if (near > 44) return this.bountyOff();
    if (!B.on) { if (!P.dead && (L.some(e => !e.calm) || (near < (D.see || 7.5) && L.some(e => Math.abs(e.gy - P.gy) < 3 && this.field.sees(e.pos, e.pos.y + .8, P.pos, P.pos.y + .6))))) this.bountyOn(B, L); return; }
    if (!this.bossId) this.bossE = L.find(e => !e.shm) || null; else B.shown = null; if (this.bossE?.nm && B.shown !== this.bossE.nm) { B.shown = this.bossE.nm; this.hud.bossName?.(B.shown); } if (L.every(e => e.calm && !e.shm)) { B.on = false; B.shown = null; if (!this.bossId) this.bossE = null; return; } TRICK[D.id]?.(this, B, L, dt);
  },
  bountyOn(B, L) {
    const D = B.D; B.on = true; for (const e of L) { if (e.calm) { e.calm = false; e.aw = 1; e.lostT = 0; e.mode2('stalk', null, { fade: .2 }); e.cool = rand(1, 1.8); } e.bear.setFace('angry'); } for (const e of B.crew) if (!e.dead && e.calm && this.foes.includes(e)) e.alarm(true); this.peaceT = 0; if (B.met) return; B.met = true; this.audio.play('wave'); this.hud.say('Wanted for a good hug', D.n, D.say, 3.2); if (D.tip) this.after_(5, () => { if (this.bn === B && !B.paid) this.hud.tip(D.tip, 5.5); });
  },
  bountyPay(B) {
    const { i, D } = B, v = this.sv, first = !v.got['bo' + i], pay = first ? D.pay : 3; B.paid = true; if (B.L.includes(this.bossE)) this.bossE = null; v.got['bo' + i] = 1; v.flags.bo = 0; for (const e of B.crew) if (!e.dead && this.foes.includes(e)) e.free(rand(6)); const n = BOUNTIES.filter((_, k) => v.got['bo' + k]).length, all = first && n === BOUNTIES.length; this.earn(pay + (B.both ? 4 : 0) + (all ? 20 : 0)); if (all) v.got['h:deputy'] = 1; this.player.heal(40); this.save();
    this.after_(2.4, () => { this.say2('duel', [[D.n, D.end]]); this.after_(2.6, () => { this.hud.gift('Off the board', D.n, first ? `${n} of ${BOUNTIES.length} posters. ${pay} buttons${B.both ? ', and 4 more for freeing them together' : ''}.` : 'Three buttons, for old times.'); if (all) this.after_(6, () => { if (this.sv.hat !== 'deputy') this.don('deputy'); this.hud.gift('Something to wear', 'Deputy’s hat', 'The board is empty. Twenty buttons, and a badge.'); this.save(); }); }); }); this.after_(1, () => { if (this.bn === B) this.bn = null; });
  }
};
// ------------------------------------------------------------------ what makes each of them different
const TRICK = {
  /** Whenever one swings, the other is already on the way. Alone, the last one gets angry. */
  twins(G, B, L) {
    if (L.length === 2) for (const [a, b] of [[L[0], L[1]], [L[1], L[0]]]) { if (a.st !== 'attack') { a.echo = false; continue; } if (a.echo || a.lone || a.t < .25) continue; if (b.st !== 'stalk' || dist(b.pos, G.player.pos) > 5.5) continue; a.echo = b.echo = true; b.token = true; b.cool = 0; b.next = dist(b.pos, G.player.pos) > 2.3 ? 'dash' : 'cutA'; }
    else if (!B.one) { const e = L[0]; B.one = B.t; e.hurry = 1.35; e.T = { ...e.T, moves: ['dash', 'cutA', 'dive'], rest: .6 }; G.hud.tip(`${e.nm} is on their own now, and faster for it`, 3.5); G.audio.play('roar', .5); e.bear.kick?.(1.2); }
  },
  cork(G, B, L) { const e = L[0], f = e.hp / e.max, n = f < .33 ? 2 : f < .68 ? 1 : 0; if ((B.wh || 0) >= n || e.st === 'broken') return; B.wh = n; G.audio.play('call', 1.7); G.hud.tip('A whistle. More cubs', 2.2); B.crew = B.crew.filter(c => !c.dead); for (const q of B.D.crew) if (B.crew.length < 4) { const c = G.drop('cub', V(q[0] + rand(-.6, .6), q[1] + .2, q[2]), null); c.y = 5; c.crew = true; (G.wild ??= []).push(c); B.crew.push(c); } },
  /** Straw everywhere, and five more of him. */
  tom(G, B, L) { const e = L[0], n = e.hp < e.max * .34 ? 2 : e.hp < e.max * .68 ? 1 : 0; if ((B.sc || 0) >= n || G.dolls || e.st === 'attack' || e.pr || G.sf || e.st === 'broken' || e.st === 'scare') return; B.sc = n; e.home.copy(e.pos); G.scatterKing(e, 'crow', 6, 4.2); },
  sandy(G, B, L) { const e = L[0], n = Math.floor((1 - e.hp / e.max) * 4.4); if (!e.bw) { e.home.copy(e.pos); e.burrow(0); e.bw.stay = 7; return; } if (e.bw.ph === 'deck' && (B.dn || 0) < n && e.st === 'stalk' && !e.token) { B.dn = n; e.bw.t = 99; } },
  /** Runs until there is nothing left to run into. */
  windup(G, B, L) { const e = L[0]; if (e.st === 'attack' && e.mvN === 'romp') { e.rmp = e.hitP && !e.missP ? 2 : 1; if (e.rmp === 1 && e.t * e.S > 1.33) { e.rmp = 0; G.audio.play('winddown'); G.fx.dust(e.pos, 16, 1.3); e.shatter(e.yaw, true); e.gd = 0; } } }
};
const w = (k, f) => { const o = Dyed.prototype[k]; Dyed.prototype[k] = f(o); };
w('hurt', o => function (d, from, q = {}) {
  if (!this.named) return o.call(this, d, from, q); const G = this.g;
  if (this.shm) { if (this.shm.t < .7) return null; this.unsham(); const r = o.call(this, d, from, { ...q, exec: true }); if (!this.dead) this.shatter(yawTo(from.pos, this.pos)); G.hud.say('', 'Caught out', 'Nobody sleeps with one eye open.', 2.4); return r || 'break'; }
  if (this.named === 'quick' && !this.calm && !q.heavy && !q.exec && !q.pierce && !q.pair && (this.st === 'stalk' || this.st === 'blk' || (this.st === 'hop' && this.slipT > G.time - .6))) { if (this.st !== 'hop') { this.slipT = G.time; this.y = 0; this.set('hop', 'hop', { fade: .04 }); this.hopD = yawTo(from.pos, this.pos) + rand(-.5, .5); G.audio.play('dodge'); G.fx.dust(this.pos, 7, .7); this.token = false; this.slips = (this.slips || 0) + 1; if (this.slips % 2 === 0) { this.next = 'dash'; this.token = true; } } return null; }
  if (q.exec && d > 999 && this.hp > this.max * .30) d = Math.min(120, this.max * .34) / (this.g.D.me * 1.6);   // a name is worth more than one good counter
  return o.call(this, d, from, q);
});
w('free', o => function (dir, ...a) {
  if (this.named !== 'under' || this.faked || this.pr) return o.call(this, dir, ...a); const G = this.g; this.faked = true; this.solo = false; this.hp = this.max * .55; this.gd = this.gdM; this.token = false; this.y = 0; this.air = false; this.set('sham', 'freedK', { fade: .1 }); this.shm = { t: 0 }; this.calm = true; this.aw = 0; this.kb.copy(fwd(dir, v1)).multiplyScalar(1.5); this.bear.setFace('hurt'); if (G.lockT === this) G.lockT = null; G.audio.play('free'); G.fx.dye(v1.copy(this.pos).lift(.6), UP, 10); G.slow(.3, .5); G.cam.close?.(1); G.sheathe = true; G.hud.tip('The Understudy goes quiet', 2);
});
for (const k of ['noise', 'alarm', 'startle', 'wonder']) w(k, o => function (...a) { return this.shm ? undefined : o.apply(this, a); });   // very committed to the part
w('mind', o => function (dt) {
  const s = this.shm; if (!s) return o.call(this, dt); const G = this.g, P = G.player; s.t += dt; this.t += dt; this.barT = 0; this.move(0, 0, dt, 10); this.guard = 0; this.lookP = null; this.lookW = 0; this.easeK = 0; const u = this.bear.u; u.uDye.value = damp(u.uDye.value, .42, 2, dt); if (s.t > 1.0 && this.anim.name !== 'sit') { this.anim.play('sit', { fade: .3 }); this.bear.setFace('sleep'); G.fx.hearts(v1.copy(this.pos).lift(1), 2); } if (s.t > 2 && !s.pk) { s.pk = true; this.bear.setFace('angry'); G.after_(.35, () => { if (this.shm) this.bear.setFace('sleep'); }); }   // a peek, for anybody watching closely
  this.post(dt); if (s.t > 4.2 || (s.t > 2.6 && dist(P.pos, this.pos) < 1.3)) { this.unsham(); this.token = true; this.next = 'boing'; this.cool = 0; G.audio.play('boing'); G.fx.fluff(v1.copy(this.pos).lift(.5), UP, 16, [1, .8, .3]); G.hud.say('', 'Act two', 'And they were only pretending.', 2.4); } return true;
});
Dyed.prototype.unsham = function () { this.shm = null; this.calm = false; this.aw = 1; this.lostT = 0; this.bear.u.uDye.value = 1; this.bear.setFace('angry'); this.set('stalk', undefined); this.anim.play(null, { fade: .12 }); };
