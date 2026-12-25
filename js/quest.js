// The open world: camps, bosses, friends, what bears notice, and what you can do about them.
import * as THREE from 'three';
import { clamp, damp, lerp, angDiff, rand, pick, smooth } from './util.js';
import { Game, STANCE, STANCES, TYPES, DIFF, fwd, yawTo, dist } from './game.js';
import { Dyed } from './foes2.js';
import { Hero, ARMS } from './hero.js';
import { CAMPS, STRAYS, BOSSES, TANGLES, GOLD, FINDS, PALS, HOME } from './camps.js';
import { Trials, clock } from './trials.js';
import { Extras } from './extras.js';
import { SKILLS, PATCHES } from './skills.js';
import { COVER } from './level.js';
import { Cover, Door, Tangle, Prize, goldButton, spool, patchTile, eyeButton, boxKey, sewing, flag, musicBox } from './things.js';
import { orb } from './weapons.js';
import { cork, pellet } from './arms.js';
import { STEP } from './field.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), q1 = V(), q2 = V(), q3 = V(), UP = V(0, 1, 0), YELLOW = [2.4, 1.7, .6];
export const FRESH = () => ({ rest: 'home', done: {}, got: {}, up: {}, arms: ['katana'], st: ['needle'], wear: [], btn: 0, time: 0, freed: 0, hugs: 0, spools: [], flags: {}, paid: {}, rib: {} });
const WORTH = { brawler: 1, thrower: 1, cub: 1, gun: 2, blade: 2, jest: 2, shield: 3, hammer: 3 }, BIG = t => !!TYPES[t]?.big || t === 'hammer';
Object.assign(TYPES, { patches: { kind: ['tan'], style: 'calm', hp: 1, gd: 1, weak: 'needle', sp: 1, moves: [], ring: 2, scale: 1.02 }, pip: { kind: ['cub'], style: 'calm', hp: 1, gd: 1, weak: 'needle', sp: 1, moves: [], ring: 2, scale: .66 }, dot: { kind: ['cub'], style: 'calm', hp: 1, gd: 1, weak: 'needle', sp: 1, moves: [], ring: 2, scale: .56 } });
const ORDER = ['loft', 'soap', 'wringer', 'bench', 'ring', 'snow'];
/** A bear who is on your side: sits, sews, talks, and follows if asked. */
class Friend extends Dyed {
  constructor(g, id) { const d = PALS[id]; super(g, id, V(...d.p)); this.id = id; this.live({ p: [d.p[0], d.p[2]], y: d.p[1], yaw: d.yaw }); this.dead = true; this.calm = true; this.st = 'npc'; this.bear.u.uDye.value = 0; this.bear.setFace('calm'); this.mood = id === 'patches' ? 'sew' : 'sit'; this.friend = true; this.lookK = 0; }
  mind(dt) {
    const G = this.g, P = G.player, p = this.pos, d = dist(p, P.pos), chat = G.talk?.id === this.id; this.t += dt; this.easeK = 1; this.lookK = damp(this.lookK, d < 4 || chat ? .9 : 0, 4, dt); this.lookP = P; this.lookW = this.lookK; let c = this.mood;
    if (this.follow) { c = null; if (d > 1.5) { const f = G.flow() && G.field.way(p, FW), sp = d > 4 ? 4.2 : 2.6; if (f && Math.abs(P.gy - this.gy) < 6) { this.face(Math.atan2(FW.x, FW.z), 9, dt); this.move(FW.x * sp, FW.z * sp, dt, 8); } else this.move(0, 0, dt, 8); if (d > 13 || (this.stuckT = Math.hypot(this.vel.x, this.vel.z) < .3 ? (this.stuckT || 0) + dt : 0) > 3) if (!G.onScreen(p) || d > 13) { p.copy(P.safe); this.gy = P.safe.y; this.y = 0; this.stuckT = 0; } } else { this.move(0, 0, dt, 10); this.face(yawTo(p, P.pos), 4, dt); if (this.t > 5 && !this.anim.clip) { this.t = 0; this.anim.play('look', { fade: .3 }); } } }
    else { this.move(0, 0, dt, 12); if (chat) { c = this.mood === 'sit' ? 'sit' : 'talk'; this.face(yawTo(p, P.pos), 4, dt); } else this.face(this.homeYaw, 2, dt); if (this.cheerT > 0) { this.cheerT -= dt; c = 'clap'; } }
    if (c ? this.anim.name !== c : this.anim.clip && this.anim.name !== 'look') this.anim.play(c, { fade: .35 }); if (c && this.anim.done && c !== 'sit') this.anim.play(c, { fade: .2 }); this.mend = true; this.post(dt); return true;
  }
}
const FW = { x: 0, z: 0 }, P_ = g => g.player;
const use_ = a => a === 'use' || a === 'usep' || a === 'light';
/** Shortest way over the places in assets/nav.json. */
class Nav {
  constructor(j) { this.p = j.p; this.l = j.l; this.d = new Float64Array(j.p.length); this.from = new Int16Array(j.p.length); }
  near(v, up = 2) { let b = -1, m = 1e9; for (let i = 0; i < this.p.length; i++) { const q = this.p[i], d = Math.hypot(q[0] - v.x, q[2] - v.z) + Math.abs(q[1] - v.y) * up; if (d < m) { m = d; b = i; } } return b; }
  /** Places from a to b. */
  way(a, b) {
    const s = this.near(a), g = this.near(b), D = this.d.fill(1e9), F = this.from.fill(-1), P = this.p, H = [[0, s]]; D[s] = 0; const push = x => { let i = H.length; H.push(x); while (i) { const j = (i - 1) >> 1; if (H[j][0] <= x[0]) break; H[i] = H[j]; i = j; } H[i] = x; }, pop = () => { const r = H[0], x = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= x[0]) break; H[i] = H[c]; i = c; } H[i] = x; } return r; };
    while (H.length) { const [d, i] = pop(); if (d > D[i]) continue; if (i === g) break; const L = this.l[i]; for (let k = 0; k < L.length; k += 2) { const j = L[k], n = d + Math.hypot(P[j][0] - P[i][0], P[j][2] - P[i][2]) + L[k + 1]; if (n < D[j]) { D[j] = n; F[j] = i; push([n, j]); } } }
    if (g !== s && F[g] < 0) return null; const o = []; for (let i = g; i >= 0; i = F[i]) o.push(P[i]); return o.reverse();
  }
}
export class Quest extends Game {
  hero() { return new Hero(this); }
  get D() { const D = DIFF[this.diff]; if (!this.story) return D; if (this._d !== D || this._l !== this.wears('loose')) { this._d = D; this._l = this.wears('loose'); this._D = { ...D, me: D.me * (this._l ? 1.2 : 1), boss: D.boss * (this._l ? 1.2 : 1), crowd: Math.min(2, D.crowd) }; } return this._D; }
  get D2() { const L = this.diff === 'lethal', n = this.wears('night') ? .82 : 1; return L ? { eye: 1, spot: 1.05 * n } : { eye: .86, spot: .74 * n }; }
  has(k) { return !!this.sv?.up[k]; } wears(k) { return !!this.sv && this.sv.wear.includes(k); } owns(a) { return !this.story ? a === 'katana' : this.sv.arms.includes(a); }
  knows(s) { return this.story ? this.sv.st.includes(s) : super.knows(s); }
  /** Everything an upgrade changes on Bluebeary. */
  fit() { const P = this.player, U = this.sv.up; P.max = 100 + 15 * ((U.hp1 | 0) + (U.hp2 | 0) + (U.hp3 | 0)); P.winK = U.quick ? 1.22 : 1; P.saveK = U.thread ? .75 : 1; P.zeal = U.heart ? 1.33 : 1; P.tough = this.wears('loose') ? 1.2 : 1; P.pipM = 5 + (this.wears('magpie') ? 3 : 0) + (this.cuts() >> 1); P.pips = Math.min(P.pips, P.pipM); this.slots = 2 + (U.pocket ? 1 : 0); if (this.sv.wear.length > this.slots) this.sv.wear.length = this.slots; P.rack(); }
  start(...a) { this.story = false; this.field = this.open = null; this.fx.gnd = null; super.start(...a); this.hud.story?.(false); }
  // ------------------------------------------------------------------ going in
  /** F: the solid world, O: the rooms, nav: the graph. sv: a save, or nothing for a new story. */
  enter(sv) {
    this.clear(); this.story = true; this.field = this.F; this.open = this.O; const f = FRESH(); this.sv = { ...f, ...sv }; for (const k in f) if (typeof f[k] === 'object' && !this.sv[k]) this.sv[k] = f[k]; this.mend(); this.stats = this.fresh(); this.stats.hugs = this.stats.spotted = 0; this.boxes = []; this.timers = []; this.ask = null; this.talk = null; this.bossE = null; this.wave = 0; this.loop = 0; this.sf = null; this.lockT = null;
    this.fx.gnd = p => { const g = this.field.ground(p.x, p.z, p.y + .4); return g === -Infinity ? p.y : g; }; if (!this.built) { this.built = {}; this.door = new Door(this.world, this.field, this.scene); this.rests = {}; this.prizes = []; this.covers = []; this.knots = {}; this.flags = {}; this.friends = {}; this.build('home'); } else this.restock(); this.door.shut(); this.door.on(true); if (this.sv.flags.door) this.door.open(true);
    this.squads = []; for (const [id, c] of Object.entries({ ...CAMPS, ...STRAYS })) if (!this.sv.done[id]) this.squads.push({ id, c, camp: !!CAMPS[id], at: V(...c.at), foes: [], left: new Set(c.squad.keys()), up: false, wave: 0 });
    this.fit(); this.hud.story(true); this.world.mood(0, true); this.wake(true);
  }
  /** Back at the last sewing kit, whole again. */
  wake(first) {
    this.quitTry();    const P = this.player, r = this.sv.rest, s = r === 'home' ? HOME.rest : CAMPS[r]?.rest || HOME.rest; for (const q of this.squads) { this.pack(q); q.left = new Set(q.c.squad.keys()); q.wave = 0; q.alert = false; } for (const e of [...this.foes]) e.dispose(); this.foes = []; for (const e of [...this.pals]) if (!e.friend && !e.home) { e.dispose(); this.pals.splice(this.pals.indexOf(e), 1); } for (const o of this.orbs) o.o.removeFromParent(); this.orbs = []; for (const o of this.props) o.o.removeFromParent(); this.props = []; for (const b of this.boxes) b.removeFromParent(); this.boxes = []; this.shocks = []; this.bossE = null; this.bossId = null; this.sf = null; this.hud.duel(null); this.lockT = null; this.talk = null; this.hud.talk?.(null); this.freshFreed = 0; this.winded = false; this.timers = []; this.duo = null; this.fin = 0; document.body.classList.remove('cine'); const dot = this.friends.dot;
    P.reset(); const f = this.sv.flags.door || r !== 'home'; if (f) { const y = s[3]; for (const a of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.1]) { P.pos.set(s[0] + Math.sin(y + a) * 1.25, s[1] + .1, s[2] + Math.cos(y + a) * 1.25); const g = this.field.ground(P.pos.x, P.pos.z, s[1] + .6); if (Math.abs(g - s[1]) < .4 && !this.field.solid(P.pos.x, P.pos.z, .32, g + STEP, g + .9)) { P.pos.y = g; break; } } P.yaw = y; } else { P.pos.set(0, 0, 2.2); P.yaw = 0; } P.gy = P.pos.y; P.safe.copy(P.pos); this.cam.yaw = P.yaw; this.cam.pitch = .24; this.cam.snap(); this.state = 'play'; this.between = 9; this.live = false; this.sheathe = false; this.quietT = 9; this.peaceT = 9; if (!this.knows(P.stance) && P.arm === 'katana') { P.stance = 'needle'; } this.hud.knows(this.sv.st); this.hud.stance(P.stance); this.hud.arms?.(this); this.audio.mode = 'calm';
    if (this.sv.done.red && !this.sv.flags.end && this.open.r.fort) { const a = BOSSES.red.at, e = this.drop('boss', V(a[0], .5, a[2])); P.pos.set(a[0], 0, a[2] + 3.2); P.gy = 0; P.pos.y = this.field.ground(a[0], a[2] + 3.2, 1); P.gy = P.pos.y; P.safe.copy(P.pos); P.yaw = this.cam.yaw = Math.PI; this.cam.snap(); e.y = 0; e.fell = false; e.counted = true; e.free(Math.PI, true); P.inv = 9; this.after_(2, () => this.finale(e)); return; }
    if (dot?.follow) { dot.pos.copy(P.pos); dot.gy = P.gy; dot.y = 0; } if (first && !this.sv.flags.door) { this.say2('patches', [['Patches', 'You are up. Good. The dye got out in the night, and it went everywhere.'], ['Patches', 'They are still our friends under all that red. Go and bring them home.'], ['Patches', 'The door sticks. Give it a proper push.']]); }
  }
  /** Sets down everything a room needs once that room has loaded. */
  build(n) {
    if (this.built[n]) return; this.built[n] = true; const O = this.open, F = this.field, S = this.scene, in_ = (x, z) => (O.where(x, z) || 'home') === n, fy = (x, y, z) => { const g = F.ground(x, z, y + .7); return g === -Infinity ? y : g; };
    const cov = COVER.filter(c => in_(c[0], c[2])).map(([x, y, z, r, pal]) => ({ x, y: y === null ? F.ground(x, z, 3) : y, z, r, pal, h: 1.02 })); if (cov.length) this.covers.push(new Cover(O, cov));
    if (n === 'garden') { const g = O.r.garden, t = g.head.terrain, src = g.tall; this.tall = src && ((x, z) => { const a = Math.round((x - t.x0) / t.step), c = Math.round((z - t.z0) / t.step); return a >= 0 && c >= 0 && a < t.nx && c < t.nz && src.d[c * t.nx + a] > 105 && src.t[c * t.nx + a] > 104; }); }
    for (const T of TANGLES) if (in_(T.x + (T.x > 30 ? -2 : T.x < -30 ? 2 : 0), T.z + (T.id === 'gate' ? 2 : 0))) { const o = this.knots[T.id] = new Tangle(S, F, { ...T, y: fy(T.x, 0, T.z) }); o.def = T; if (this.sv.flags[T.id]) o.undo(true); }
    const kit = (id, s) => { const o = sewing(), y = fy(s[0], s[1], s[2]); o.position.set(s[0], y, s[2]); o.rotation.y = s[3]; S.add(o); const c = F.cyl(s[0], s[2], .52, y, y + .5), f = flag(); f.position.set(s[0] - Math.cos(s[3]) * .95, y, s[2] + Math.sin(s[3]) * .95); S.add(f); const r = this.rests[id] = { id, o, f, c, p: V(s[0], y, s[2]) }; r.show = v => { o.visible = v; f.visible = v && id !== 'home'; c.off = !v; r.on = v; }; r.show(id === 'home' || !!this.sv.done[id]); }; if (n === 'home') kit('home', HOME.rest); for (const id in CAMPS) if (in_(CAMPS[id].at[0], CAMPS[id].at[2])) kit(id, CAMPS[id].rest);
    if (n === 'shop') { this.mbox = musicBox(); const b = HOME.box; this.mbox.position.set(b[0], 0, b[2]); this.mbox.rotation.y = 1.2; S.add(this.mbox); F.cyl(b[0], b[2], .5, 0, .6); } this.stock(n);
  }
  /** What can be found or met in a room, according to the save. Runs again whenever a story is opened. */
  stock(n) {
    this.stock2(n);
    const O = this.open, F = this.field, S = this.scene, in_ = (x, z) => (O.where(x, z) || 'home') === n, fy = (x, y, z) => { const g = F.ground(x, z, y + .7); return g === -Infinity ? y : g; };
    const prize = (id, o, p, opt, get) => { if (this.sv.got[id]) return; const g = fy(p[0], p[1], p[2]); this.prizes.push(new Prize(S, o, { x: p[0], y: g, z: p[2] }, { tag: id, ...opt, get: z => { this.sv.got[id] = 1; this.audio.play('ready'); this.fx.star(z.o.position, 1.1, YELLOW, .3); get(); this.save(); } })); };
    GOLD.forEach((p, i) => { if (in_(p[0], p[2])) prize('g' + i, goldButton(), p, {}, () => { this.earn(3); const k = Object.keys(this.sv.got).filter(q => /^g\d/.test(q)).length; this.hud.tip(`Golden button. ${k} of ${GOLD.length}`, 3); }); });
    for (const f of FINDS) if (in_(f.p[0], f.p[2])) { const k = f.id; if (k[0] === 'p') prize(k, patchTile(PATCHES[k.slice(2)].c), f.p, { glow: [1, 1, 1.6] }, () => this.patch(k.slice(2))); else if (k === 'eye') prize(k, eyeButton(), f.p, { glow: [1.4, 1.4, 1.4] }, () => this.hud.gift('Found', 'A black button eye', 'Someone small is missing this.')); else prize(k, boxKey(), f.p, {}, () => { const c = ['key1', 'key2', 'key3'].filter(q => this.sv.got[q]).length; this.hud.gift('Found', 'A tiny brass key', c < 3 ? `${c} of 3 for the music box in the toy shop.` : 'All three. The music box in the toy shop is waiting.'); }); }
    for (const [k, q] of [['patches', 'home'], ['pip', 'shop'], ['dot', 'laundry']]) if (q === n && !this.friends[k]) this.friend(k);
  }
  /** Puts every built room back to what the save says. */
  restock() { for (const z of this.prizes) z.o.removeFromParent(); this.prizes = []; for (const k in this.knots) { const o = this.knots[k]; if (this.sv.flags[k]) o.undo(true); else o.redo(); } for (const id in this.rests) this.rests[id].show(id === 'home' || !!this.sv.done[id]); for (const n in this.built) this.stock(n); }
  friend(id) { const e = new Friend(this, id); this.friends[id] = e; if (id === 'dot' && this.sv.flags.dot) { e.home.set(2.6, 0, 4.4); e.pos.copy(e.home); e.gy = 0; e.homeYaw = 3.4; } this.pals.push(e); return e; }
  clear() { super.clear(); this.friends = {}; }
  save() { if (this.story) { this.sv.time = Math.round((this.sv.t0 || 0) + this.stats.time); this.store?.({ ...this.sv, t0: this.sv.time }); } else this.saveA?.(); }
  earn(n) { this.sv.btn += n; this.hud.purse?.(this.sv.btn, n); this.audio.play('button'); }
  patch(k) { const p = PATCHES[k]; this.sv.got['p:' + k] = 1; if (this.sv.wear.length < this.slots) this.sv.wear.push(k); this.fit(); this.hud.gift('New patch', p.n, p.s); }
  buy(k) { const s = SKILLS[k], v = this.sv; if (!s || v.up[k] || v.btn < s.c || (s.need && !v.up[s.need])) return false; v.btn -= s.c; v.up[k] = 1; const m = this.player.max; this.fit(); this.player.hp += this.player.max - m; this.audio.play('full'); this.save(); return true; }
  wear(k) { const w = this.sv.wear, i = w.indexOf(k); if (i >= 0) w.splice(i, 1); else if (w.length < this.slots) w.push(k); else return false; this.fit(); this.save(); return true; }
  /** Puts a reward into the save straight away. Returns what there is to show for it. */
  give(g) {
    const v = this.sv, N = []; if (g.buttons) this.earn(g.buttons); if (g.spool && !v.spools.includes(g.spool)) v.spools.push(g.spool);
    if (g.arms && !v.arms.includes(g.arms)) { v.arms.push(g.arms); this.player.rack(); N.push(['arms', g.arms]); } if (g.stance && !v.st.includes(g.stance)) { v.st.push(g.stance); N.push(['stance', g.stance]); } return N;
  }
  /** The cards for a reward, one after another. */
  present(N) {
    const H = this.hud; H.arms?.(this); H.knows(this.sv.st); N.forEach(([k, id], i) => this.after_(i ? 6 : .3, () => { if (!this.story) return; if (k === 'stance') { H.card(id); this.audio.play('ready'); this.after_(5, () => H.card(null)); return; }
      const K = { sling: ['Button slingshot', 'Lure bears away, or knock a hat off. Hold to aim, light attack to shoot.', 'sling'], twin: ['Twin needles', STANCE.twin.say, 'arm'], snip: ['Giant scissors', STANCE.snip.say, 'arm'] }[id]; H.gift('New weapon', K[0], K[1], K[2]); }));
  }
  /** Everything the freed places should have handed over, for a save that missed some of it. */
  mend() { const v = this.sv, B = { ...CAMPS, ...BOSSES }; let n = 0; for (const k in B) if (v.done[k]) { const g = B[k].gain; if (CAMPS[k]) { n++; v.flags.camp = 1; } if (g.arms && !v.arms.includes(g.arms)) v.arms.push(g.arms); if (g.stance && !v.st.includes(g.stance)) v.st.push(g.stance); if (g.spool && !v.spools.includes(g.spool)) v.spools.push(g.spool); } if (n >= 2 && !v.st.includes('thimble')) v.st.push('thimble'); }
  after_(t, f) { this.timers.push({ t, f }); }
  // ------------------------------------------------------------------ bears come and go with distance
  /** Puts one bear down where the plan says. */
  put(s, i) { const d = s.c.squad[i], y = d.y ?? Math.max(-.45, this.field.ground(d.p[0], d.p[1], s.at.y + 1.6)), e = new Dyed(this, d.t, V(d.p[0], y, d.p[1])); e.live({ ...d, y }); e.sq = s; e.idx = i; this.foes.push(e); s.foes.push(e); return e; }
  unpack(s) { s.up = true; s.alert = false; for (const i of s.left) this.put(s, i); if (s.wave && !s.left.size) this.reinforce(s); }
  /** The second half of a camp comes over the wall. */
  reinforce(s) { const p = this.player.pos; s.c.next.forEach((t, k) => { const a = k * 2.1 + 1, e = this.drop(t, V(clamp(p.x + Math.sin(a) * 4.5, 58, 86), .6, clamp(p.z + Math.cos(a) * 4.5, -34, -15)), s); e.pid = s.id + ':n' + k; }); }
  pack(s) { for (const e of s.foes) if (!e.dead) { e.dispose(); const i = this.foes.indexOf(e); if (i >= 0) this.foes.splice(i, 1); } s.foes = []; s.up = false; s.alert = false; }
  /** Somebody who joins a fight from above. */
  drop(t, p, s) { const g = this.field.ground(p.x, p.z, p.y + 1), e = new Dyed(this, t, V(p.x, g === -Infinity ? p.y : g, p.z)); e.gy = e.pos.y; e.safe.copy(e.pos); e.home = e.pos.clone(); e.job = { p: [p.x, p.z], y: e.gy }; e.homeYaw = 0; e.calm = false; e.timid = true; e.easeK = 0; e.lx = p.x; e.lz = p.z; e.aw = 1; e.spotP = V(); e.sq = s || null; this.foes.push(e); s?.foes.push(e); return e; }
  crowd(dt) {
    const p = this.player.pos; for (const s of this.squads) { if (this.trial && !s.trial) { if (s.up) this.pack(s); continue; } const d = Math.hypot(p.x - s.at.x, p.z - s.at.z), lim = s.camp ? 34 : 27; if (!s.up) { if (d < lim && this.open.r[this.open.where(s.at.x, s.at.z)]) this.unpack(s); } else if (d > lim + 16 && !s.foes.some(e => !e.dead && !e.calm && dist(e.pos, p) < 26)) this.pack(s); }
    for (const id in BOSSES) { const b = BOSSES[id]; if ((this.sv.done[id] && !(this.trial?.id === id && !this.trial.done)) || !this.sv.done[b.need] || !this.open.r[this.open.where(b.at[0], b.at[2])]) continue; const d = Math.hypot(p.x - b.at[0], p.z - b.at[2]); if (this.bossId === id) { if (d > b.r + 13 || (this.bossE && !this.foes.includes(this.bossE) && !this.bossE.dead)) this.bossOff(); } else if (!this.bossId && d < b.r - .5 && Math.abs(p.y - b.at[1]) < 2 && !this.player.dead) this.bossOn(id, b); }
  }
  bossOn(id, b) { const P = this.player.pos, a = yawTo(P, V(...b.at)), k = dist(P, V(...b.at)) < 2 ? 3.2 : 1.6, e = this.drop(b.t, V(b.at[0] + Math.sin(a) * k, b.at[1] + .6, b.at[2] + Math.cos(a) * k)); e.bossId = id; this.bossId = id; this.bossE = e; this.hud.bossName?.(b.name); this.hud.say(id === 'red' ? 'The first toy' : 'Still dyed', b.name, id === 'red' ? 'His weak point changes. So should your stance.' : b.intro[1], 3.6); this.audio.play('wave'); this.audio.mode = 'boss'; }
  bossOff() { for (const e of [...this.foes]) if (e.bossId || e.minion) { e.dispose(); this.foes.splice(this.foes.indexOf(e), 1); } this.bossE = null; this.bossId = null; this.lockT = null; this.audio.mode = 'calm'; }
  bossPhase(b) { if (!this.story) return super.bossPhase(b); this.miniPhase(b); const t = b.phase === 1 ? ['brawler', 'brawler'] : ['thrower', 'brawler'], c = BOSSES.red.at; t.forEach((k, i) => { this.drop(k, V(c[0] + (i ? 6 : -6), c[1] + .5, c[2] + rand(-4, 4))).minion = true; }); }
  miniPhase(b) { this.hud.coach(b.weak, `The guard shifts. ${STANCE[b.weak].name} breaks it now`); this.audio.play('roar'); this.fx.ring(b.pos, { r: 5, life: .9, c: [2.6, .4, .2] }); this.shake(.7); const P = this.player; if (dist(b.pos, P.pos) < 2.6 && P.st !== 'dead') P.kb.copy(fwd(yawTo(b.pos, P.pos), q1)).multiplyScalar(9); if (b.type === 'wringer' && b.phase === 2) for (const s of [-1, 1]) this.drop('cub', V(b.home.x + s * 4.5, b.home.y + .5, b.home.z + 3)).minion = true; }
  // ------------------------------------------------------------------ freed
  freed(e) {
    if (!this.story) return super.freed(e); const hot = this.foes.some(f => f !== e && !f.dead && !f.calm); this.stats.freed++; this.stop(.12); if (!hot) { this.sheathe = true; this.cam.close(e.boss ? 2 : 1.1); } this.slow(e.boss ? .16 : hot ? .35 : .22, e.boss ? 1.8 : hot ? .32 : .8); this.shake(.35); if (this.lockT === e) this.relock = .35; for (let i = 0; i < (e.boss ? 8 : e.T.small ? 1 : 2); i++) { const o = orb(); o.scale.setScalar(.6); o.position.copy(e.pos).lift(.7 * e.bear.scale); this.scene.add(o); this.orbs.push({ o, foe: null, gift: true, v: V(rand(-2, 2), rand(2.5, 4.5), rand(-2, 2)), t: 0 }); } this.count(e);
  }
  /** A bear hugged free without a fight. */
  softly(e, kind) { if (e.counted) return; const P = this.player; this.stats.freed++; this.stats.hugs++; this.sv.hugs++; this.audio.play('free'); P.gain(7); P.thread = Math.min(100, P.thread + 20); q1.copy(e.pos).lift(.7); this.fx.hearts(q1, 4); this.fx.star(q1, .9, [1.6, .8, .8], .3); if (this.wears('warm')) { P.heal(9); this.fx.heal(P.pos, 8); } this.freshFreed = 9; this.input.rumble(.4, 120); this.count(e, true); if (!this.sv.flags.hug) { this.sv.flags.hug = 1; this.hud.tip('Hugged free. Nobody else noticed.', 3); } }
  count(e, soft) {
    if (e.counted) return; e.counted = true; const v = this.sv, s = e.sq, T = this.trial && !this.trial.done && (s?.trial || e.bossId || e.minion); if (!T) v.freed++; const id = e.pid || (s && e.idx !== undefined ? s.id + e.idx : null); let n = id && v.paid[id] ? 0 : (WORTH[e.type] || 1) + (soft && Math.random() < .5 ? 1 : 0); if (this.wears('lucky') && v.freed % 2 && n) n++; if (id) v.paid[id] = 1; if (n && !e.boss && !e.minion) this.earn(n);
    if (e.bossId && T) { this.bossId = null; this.audio.mode = 'calm'; for (const f of [...this.foes]) if (f !== e && !f.dead && f.minion) f.free(rand(6)); return this.tried(); }
    if (e.bossId) {
      const id = e.bossId, b = BOSSES[id], N = this.give(b.gain); v.done[id] = 1; v.flags[id] = 1; this.bossId = null; P_(this).inv = Math.max(P_(this).inv, id === 'red' ? 9 : 3); for (const o of this.orbs) if (o.foe) o.o.removeFromParent(); this.orbs = this.orbs.filter(o => !o.foe); this.shocks = []; for (const f of [...this.foes]) if (f !== e && !f.dead && f.minion) f.free(rand(6)); this.save();
      this.after_(2.4, () => { if (id === 'red') return this.finale(e); this.hud.say('Comforted', b.name, { wringer: 'The teal spool is yours.', snow: 'The white spool is yours.' }[id], 3.4); this.present(N); this.player.heal(60); this.audio.mode = 'calm'; this.save(); }); return;
    }
    if (!s) return; if (e.idx !== undefined) s.left.delete(e.idx); const i = s.foes.indexOf(e); if (i >= 0) s.foes.splice(i, 1); if (s.left.size || s.foes.some(f => !f.dead)) return;
    if (s.c.next && !s.wave) { s.wave = 1; this.after_(1.6, () => { if (this.state !== 'play' || !s.up) return; this.hud.say('', 'They heard', 'More are coming over the wall.', 2.4); this.audio.play('wave'); this.reinforce(s); }); return; }
    const at = this.squads.indexOf(s); if (at < 0) return; this.squads.splice(at, 1); if (s.trial) return this.tried(); v.done[s.id] = 1; if (!s.camp) return this.save();
    const first = !v.flags.camp, N = this.give({ ...s.c.gain, ...(Object.keys(CAMPS).filter(k => v.done[k]).length === 2 ? { stance: 'thimble' } : {}) }); v.flags.camp = 1; v.rest = s.id; this.goal = null; this.save(); this.after_(1.3, () => this.taken(s.id, N, first));
  }
  /** A camp comes back. */
  taken(id, N, first) {
    const c = CAMPS[id], r = this.rests[id], v = this.sv, n = Object.keys(CAMPS).filter(k => v.done[k]).length; if (r) { r.show(true); this.fx.ring(r.p, { r: 3, life: .9, c: [.6, 1.4, 2.6] }); q1.copy(r.p).lift(1); this.fx.fluff(q1, UP, 26); }
    this.hud.say(`Camp ${n} of 6`, c.name, 'Quiet again.', 3.2); this.audio.play('win'); this.player.heal(45); this.sheathe = true; for (const e of this.pals) if (e.friend) e.cheerT = 3; this.blue(c); this.after_(3.4, () => { this.present(N); if (first) this.after_(12, () => this.hud.tip(`Sewing kit ${this.hud.key('use')} spend buttons, change patches, travel`, 6)); });
  }
  /** Turns the hangings of a camp back to blue. */
  blue(c) { for (const k in this.open.r) for (const K of this.open.r[k].kit) if (K.name === 'banner') for (const e of K.L) if (Math.hypot(e.s.center.x - c.at[0], e.s.center.z - c.at[2]) < c.r + 9) e.t = [.16, 3.4, 7.5]; }
  finale(e) {
    this.audio.mode = 'win'; this.player.sheath(true); this.duo = e; this.fin = 0; this.finK = 0; this.world.mood(5); document.body.classList.add('cine');
    this.say2('red', [['Big Red', 'It was only a scarf. She was knitting me a scarf.'], ['Big Red', 'The jar tipped. And then nobody would sit next to me.'], ['Bluebeary', '...'], ['Big Red', 'Is there room at yours?']], () => { this.fin = .001; });
  }
  /** The last hug: he stays sitting, Bluebeary walks over, nobody says anything. */
  ending(dt) {
    const e = this.duo, P = this.player; if (!e) return; if (e.st === 'sit') { e.t = 0; e.yaw += angDiff(e.yaw, yawTo(e.pos, P.pos)) * (1 - Math.exp(-3 * dt)); } P.inv = 9; if (P.st !== 'win' && !P.fell) { P.set('win', undefined); P.anim.play(null, { fade: .25 }); }
    const d = dist(P.pos, e.pos) || 1, t = this.fin, want = t ? .74 : Math.max(1.5, Math.min(d, 2.1)), k = Math.min(Math.abs(d - want), dt * (t ? .9 : 1.6)) * Math.sign(d - want) / d; P.pos.x += (e.pos.x - P.pos.x) * k; P.pos.z += (e.pos.z - P.pos.z) * k; P.yaw += angDiff(P.yaw, yawTo(P.pos, e.pos)) * (1 - Math.exp(-6 * dt)); P.vel.set(0, 0, 0);
    if (!t) return; this.fin += dt; if (t > .55 && !this.finK) { this.finK = 1; P.anim.play('hugE', { fade: .3 }); e.anim.play('sitHug', { fade: .5 }); this.audio.play('hug'); e.bear.setFace('calm'); } if (this.finK && t > 1.2 && t < 4 && Math.random() < dt * 5) { q1.copy(P.pos).lerp(e.pos, .5).lift(1.15); this.fx.hearts(q1, 1); }
    if (t > 4.9 && this.finK === 1) { this.finK = 2; this.sv.flags.end = 1; this.sv.rest = 'home'; this.save(); P.anim.play('win', { fade: .3 }); this.audio.play('win'); this.state = 'won'; this.endT = 4.2; for (const f of this.pals) f.cheerT = 9; }
  }
  win() { if (!this.story) super.win(); }
  lose() { if (!this.story) return super.lose(); const P = this.player; if (this.has('wind') && !this.winded) { this.winded = true; P.dead = false; P.hp = Math.round(P.max * .35); P.inv = 2.4; this.after_(.05, () => { P.set('knock', 'knock', { fade: .1 }); P.inv = 2.2; P.bear.setFace('hero'); this.fx.heal(P.pos, 20); this.hud.tip('Second wind', 2.4); }); return; } super.lose(); this.talk = null; this.hud.talk(null); }
  hurtBy(d, foe) { this.peaceT = 0; if (this.trial) this.trial.hurt = true; if (this.wears('thorny') && foe && !foe.dead && foe.pos && dist(foe.pos, this.player.pos) < 2.6) foe.hurt(9, this.player, { kb: 1, pierce: true, gd: 6 }); }
  // ------------------------------------------------------------------ senses the bears share
  /** Bears within r hear it, less through walls. */
  noise(q, r, k = 1, lure) { if (!this.story) return; if (this.wears('quiet') && !lure) r *= .66; for (const e of this.foes) { if (!e.calm || e.dead || e.st === 'hugged') continue; const d = dist(e.pos, q); if (d > r || Math.abs(e.pos.y - q.y) > 4.5) continue; if (d > 1.6 && d > r * .62 && !this.field.sees(e.pos, e.pos.y + .7, q, q.y + .35)) continue; e.noise(q, k, lure); } }
  callout(e) { for (const f of this.foes) if (f !== e && f.calm && !f.dead && f.st !== 'box') { const d = dist(e.pos, f.pos); if (d < 8.5 && Math.abs(f.pos.y - e.pos.y) < 5 && (d < 4.5 || this.field.sees(e.pos, e.pos.y + .8, f.pos, f.pos.y + .7))) this.after_(rand(.15, .6), () => { if (f.calm && !f.dead && f.st !== 'hugged') f.alarm(true); }); } }
  spotted(e) { this.stats.spotted++; this.hud.spotted?.(); this.peaceT = 0; } camp(e) { if (e.sq) e.sq.alert = true; this.peaceT = 0; }
  flow() { const P = this.player; if (P.fell || P.ride) return !!this.field.f?.N; if (this.time - (this.flT ?? -9) > .4 || this.time < this.flT) { this.flT = this.time; this.field.flow(P.pos, P.gy); } return true; }
  flowFrom(q, F) { F = F || this.field.map(); return this.field.flow(q, q.y ?? this.field.ground(q.x, q.z, 9), F); }
  onScreen(p) { q3.copy(p); q3.y += .5; q3.project(this.lens); return q3.z < 1 && Math.abs(q3.x) < 1.05 && Math.abs(q3.y) < 1.1 && dist(p, this.cam.eye()) < 26; }
  inCover(p) { for (const c of this.covers) if (c.has(p)) return true; return !!this.tall && p.x > 33 && this.tall(p.x, p.z) && Math.abs(p.y - this.field.hill(p.x, p.z)) < .5; }
  // ------------------------------------------------------------------ things that fly
  fling(o, foe, v, x) { this.scene.add(o); this.orbs.push({ o, foe, v, t: 0, clean: true, ...x }); }
  shoot(e) { const P = this.player, S = e.bear.scale, o = cork(); e.bear.group.updateMatrixWorld(true); e.bear.tip(q1, .62); if (!isFinite(q1.x)) q1.copy(e.pos).lift(.7); o.position.copy(q1); q2.set(P.pos.x, P.pos.y + (P.crK > .5 ? .34 : .52), P.pos.z).sub(q1); const f = fwd(e.yaw, q3), L = Math.hypot(q2.x, q2.z) || 1; this.fling(o, e, V(f.x * 15, q2.y / L * 15, f.z * 15), { dmg: 13, land: p => { this.fx.dust(p, 3, .4); this.audio.play('step', 1.6); } }); this.audio.play('pop'); this.fx.fluff(q1, f, 6); this.fx.dust(e.pos, 4, .5); e.aimT = 0; }
  bubble(e, n) { const G = bubbleG ??= new THREE.SphereGeometry(.30, 20, 14), M = bubbleM ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 n,v; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.2); vec3 c=.5+.5*cos(vec3(0.,2.1,4.2)+f*7.+n.y*2.5); float h=pow(max(0.,dot(normalize(n),normalize(vec3(.4,.8,.5)))),40.); gl_FragColor=vec4(c*f*1.6+vec3(.10,.25,.28)+h*3.,.18+f*.75+h); }' }); for (let i = 0; i < n; i++) { const a = e.yaw + (i - (n - 1) / 2) * .5, o = new THREE.Mesh(G, M); o.position.copy(e.pos).addScaledVector(fwd(a, q1), .7 * e.bear.scale).lift(.8 * e.bear.scale); this.fling(o, e, fwd(a, V()).multiplyScalar(4.2), { dmg: 11, fly: (b, dt) => { const P = this.player.pos, w = q2.set(P.x, P.y + .5, P.z).sub(b.o.position).normalize().multiplyScalar(4.4); if (b.foe) b.v.lerp(w, 1 - Math.exp(-(b.t < 2.6 ? 1.5 : .2) * dt)); b.o.scale.setScalar(1 + Math.sin(b.t * 7) * .05); }, land: p => { this.fx.star(p, .8, [.8, 1.6, 1.8], .15); this.audio.play('bubble'); } }); } this.audio.play('bubble', .7); }
  lob(e) { this.after_(.4, () => { if (!e.dead && this.foes.includes(e)) this.throwOrb(e, 0); }); }
  /** Bluebeary's slingshot. */
  fire(lav) {
    const P = this.player, F = this.field; if (P.st !== 'aim' || (P.draw ?? 0) < .55) return; if (P.pips < 1) { this.audio.play('step', 2); this.hud.deny2?.(); return; } P.pips--; P.pipT = 0; P.draw = 0; P.anim.play('loose', { fade: .03 }); const c = this.cam.eye(), d = this.cam.dir().clone(); let L = F.ray(c.x, c.y, c.z, d.x, d.y, d.z, 40), to = q1.copy(c).addScaledVector(d, L).clone(), best = .055;
    for (const e of this.foes) { if (e.dead) continue; q2.copy(e.pos).lift((e.st === 'box' ? .4 : .62) * e.bear.scale).sub(c); const l = q2.length(), a = q2.angleTo(d); if (l > L + 1 || l < 1.5) continue; const w = Math.max(.035, .34 * e.bear.scale / l); if (a < w && a < Math.max(best, w)) { best = a; to = e.pos.clone().lift((e.st === 'box' ? .4 : d.y * l + c.y > e.pos.y + .70 * e.bear.scale ? .86 : .52) * e.bear.scale); } }
    P.sl.updateWorldMatrix(true, false); const s = V().setFromMatrixPosition(P.sl.matrixWorld); if (!(dist(s, P.pos) < 1.5)) s.copy(P.pos).lift(.8); const v = to.sub(s).normalize().multiplyScalar(25), o = pellet(); if (lav) o.traverse(m => { if (m.isMesh) { m.material = lavM ??= new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, .7, 2.6) }); } }); o.position.copy(s); this.audio.play('sling'); this.noise(P.pos, 1.8, .5);
    this.fling(o, null, v, { hitFn: (e, p) => this.pelted(e, p, lav), land: (p, b) => { if (!b.hitE) { this.noise(p, this.has('bells') ? 12 : 8, .95, true); this.audio.play('clink'); this.fx.sparks(p, UP, 6, [2, 1.6, .8], 2.5); this.fx.ring(q2.copy(p).setY(this.floor(p)), { r: this.has('bells') ? 2.4 : 1.6, life: .7, c: [1.6, 1.1, .4], w: .07 }); } } });
  }
  pelted(e, p, lav) {
    const S = e.bear.scale, head = p.y > e.pos.y + .64 * S; this.audio.play('hit', .7); this.fx.star(p, .5, lav ? [1.4, .8, 2.6] : [2, 1.6, .8], .12); if (e.st === 'box') return e.popOut(); if (lav) this.fx.fluff(p, UP, 14, [.75, .6, 1.0]);
    if (e.calm) { if (lav) { e.job = { ...e.job, doze: true, way: null }; e.home.copy(e.pos); e.home.y = e.gy; e.wary = false; e.aw = 0; e.bear.setFace('sleep'); e.mode2('doze', 'doze', { fade: .5 }); } else if (head && !e.T.big) { e.blindT = 3.4; e.mode2('dazed', 'dazed', { fade: .06 }); this.audio.play('yelp'); } else { e.hear = this.player.pos.clone(); e.aw = Math.max(e.aw, .6); e.wary = true; e.wonder(); } return; }
    if (lav && !e.boss && !e.T.poise) { e.token = false; e.blindT = 2.6; e.mode2('dazed', 'dazed', { fade: .1 }); return; } const busy = e.st === 'attack' && !e.boss && !e.T.poise && e.t < (e.mv?.on[0] ?? 0); e.hurt(head ? 14 : 9, this.player, { kb: 1.2, gd: head ? 20 : 12 }); if (busy && !e.dead && e.st !== 'broken') { e.token = false; e.set('flinch', 'flinch', { fade: .04 }); e.cool = Math.max(e.cool, .8); }
  }
  fluffBomb(p) { this.audio.play('flump'); this.audio.play('boom'); this.shake(.25); q1.copy(p).lift(.4); for (let i = 0; i < 4; i++) this.fx.fluff(q1, V(rand(-1, 1), .6, rand(-1, 1)), 30); this.fx.dust(p, 26, 2.2); this.fx.ring(p, { r: 5, life: .6, c: [.28, .30, .36] }); for (const e of this.foes) if (!e.dead && !e.boss && !e.ride && e.st !== 'box' && dist(e.pos, p) < 5 && Math.abs(e.gy - this.player.gy) < 1.5) { e.token = false; e.y = 0; e.blindT = 4; e.mode2('dazed', 'dazed', { fade: .1 }); } }
  // ------------------------------------------------------------------ calling them out
  standoff(e) { if (!this.story) return super.standoff(e); }
  challenge(s) {
    const P = this.player, live = s.foes.filter(e => !e.dead), L = live.filter(e => e.type === 'brawler' || e.type === 'blade').sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos))[0] || live.find(e => !BIG(e.type) && e.st !== 'box'); if (!L) return; if (P.arm !== 'katana') P.wield('katana'); P.cr = false; s.alert = true; this.peaceT = 0; this.audio.play('draw'); this.audio.play('call', .8); for (const e of live) { if (e.st === 'box') continue; e.calm = false; e.aw = 1; e.lostT = 0; e.bear.setFace('angry'); e.mode2('stalk', null, { fade: .2 }); e.cool = rand(1, 2); } L.mode2('approach', null, { fade: .2 }); this.sf = { e: L, side: this.cam.sideFor(P.pos, L.pos), ph: 'drop', t: 0, lock: null, called: true }; this.lockT = null; this.hud.say('', 'Standoff', 'Stand your ground.', 1.8);
  }
  duel(dt) { const s = this.sf; if (this.story && s.ph === 'drop') { const P = this.player, e = s.e; s.t += dt; if (P.dead || e.dead || e.st !== 'approach' || s.t > 12) return this.endDuel(); if (s.left < .6 && s.t > 1 && (P.st === 'free' || P.st === 'noto') && dist(e.pos, P.pos) < 4.4) { s.side = this.cam.sideFor(P.pos, e.pos); e.st = 'stalk'; P.st = 'free'; s.t = 3; super.duel(0); } return; } super.duel(dt); }
  won() { if (this.story && this.has('stare')) for (const f of this.foes) if (!f.dead && !f.calm && !f.boss && !f.ride && dist(f.pos, this.player.pos) < 9) { f.token = false; f.blindT = 3; f.mode2('dazed', 'dazed', { fade: .2 }); } }
  // ------------------------------------------------------------------ what can be done right here
  offer() {
    const P = this.player, p = P.pos; let b = null, bs = 1e9; if (P.dead || this.sf || this.state !== 'play') return null; const T = P.st === 'sneak' || P.st === 'drop' || P.st === 'tug', free = P.st === 'free' || P.st === 'noto';
    if (T) { const lim = this.has('double') ? 2 : 1; if (!P.done || !this.has('chain') || (P.chainN || 0) >= lim) return null; for (const e of this.foes) if (this.ripe(e) && !(BIG(e.type) && !this.has('strong'))) { const d = dist(e.pos, p); if (d < 5.5 && Math.abs(e.gy - P.gy) < 1.3 && d < bs && this.field.sees(p, p.y + .6, e.pos, e.pos.y + .6)) { bs = d; b = { k: 'hug', e, label: 'Hug', chain: true, snatch: true, hot: true }; } } return b; }
    if (!free && !(P.st === 'plunge')) return null; const air = P.fell || P.y > .3;
    for (const e of this.foes) {
      if (!this.ripe(e)) { continue; } const h = p.y - e.pos.y, d = dist(e.pos, p), to = yawTo(p, e.pos);
      if (h > 1.1 && h < 9) { const r = 2.0 + h * .30; if (d < r && d - .4 < bs && (d < .8 || air || Math.abs(angDiff(this.cam.yaw, to)) < 1.5) && this.field.roof(e.pos.x, e.pos.z, e.pos.y + 1) > p.y + .4 && this.field.sees(p, p.y + 1, e.pos, p.y + 1)) { bs = d - .4; b = { k: 'drop', e, label: 'Falling hug', hot: true }; } continue; } if (air) continue;
      if (h < -.9 && h > -3.3) { if (this.has('tug') && d < 1.75 && d < bs && !BIG(e.type)) { bs = d; b = { k: 'tug', e, label: 'Pull down', hot: true }; } continue; } if (Math.abs(h) > .75) continue; if (d > 1.9 || d > bs) continue; const beh = Math.abs(angDiff(e.yaw, yawTo(e.pos, p))) > 1.25 || e.st === 'doze' || e.st === 'dazed', front = Math.abs(angDiff(P.yaw, to)) < 1.5;
      if (d < 1.42 && beh && front) { bs = d; b = BIG(e.type) && !this.has('strong') ? { k: 'no', e, label: 'Too big to hug from here', mute: true } : { k: 'hug', e, label: 'Hug', hot: true }; } else if (P.cover && this.has('tug') && !BIG(e.type)) { bs = d; b = { k: 'hug', e, label: 'Pull in', snatch: true, hot: true }; }
    } if (b || air) return b;
    const see = (o, r, lab, use) => { const d = Math.hypot(p.x - o.x, p.z - o.z); const w = d + Math.abs(angDiff(P.yaw, yawTo(p, o))) * .22; if (d < r && w < bs && Math.abs(p.y - o.y) < 1.1) { bs = w; b = { k: 'use', at: o, label: lab, use }; } }; const calm = this.peaceT > 2.5 || !this.foes.some(e => !e.dead && !e.calm && dist(e.pos, p) < 10);
    if (calm) for (const id in this.rests) { const r = this.rests[id]; if (r.on) see(r.p, 1.6, 'Sew', () => { this.sv.rest = id; this.player.heal(999); this.player.thread = 100; this.winded = false; P.pips = P.pipM; this.save(); this.onSew?.(id); }); }
    if (!this.sv.flags.door) see(DOOR, 1.9, 'Push', () => { this.sv.flags.door = 1; this.door.open(); this.audio.play('creak'); this.goal = null; this.save(); this.hud.tip(`Sneak ${this.hud.key('crouch')} and stay behind them`, 6); });
    for (const k in this.knots) { const o = this.knots[k], D = o.def; if (o.gone || this.sv.flags[k]) continue; const ok = D.need.every(n => this.sv.done[n]); see(o.pos, D.w / 2 + 1.2, ok ? 'Undo the knot' : D.why, ok ? () => { this.sv.flags[k] = 1; o.undo(); this.audio.play('zip'); this.audio.play('rip'); this.goal = null; this.save(); q1.copy(o.pos).lift(1.6); this.fx.shards(q1, null, 20); this.fx.fluff(q1, UP, 24, [.8, .1, .12]); } : null); }
    for (const id in this.friends) { const e = this.friends[id]; if (!this.talk && !e.follow) see(e.pos, 1.7, 'Talk', () => this.chat(id)); } if (this.mbox) see(q2.set(HOME.box[0], 0, HOME.box[2]).clone(), 1.7, this.sv.flags.box ? 'Listen' : 'Wind it up', () => this.wind());
    for (const c of this.stands || []) if (!c.done) see(c.p, 1.6, 'Cut the ribbons', () => this.cutStart(c));
    if (!b && calm && P.crK < .3) for (const s of this.squads) if (s.camp && s.up && !s.alert && s.foes.length > 1) { const d = Math.hypot(p.x - s.at.x, p.z - s.at.z); if (d < s.c.r + 6 && Math.abs(p.y - s.at.y) < 1.2 && Math.abs(angDiff(this.cam.yaw, yawTo(p, s.at))) < 1 && s.foes.some(e => (e.type === 'brawler' || e.type === 'blade') && dist(e.pos, p) < 15 && this.field.sees(p, p.y + .8, e.pos, e.pos.y + .8))) b = { k: 'call', s, label: 'Call them out', use: () => this.challenge(s) }; } return b;
  }
  ripe(e) { return !e.dead && !e.boss && !e.ride && (e.calm || e.st === 'dazed') && e.st !== 'box' && e.st !== 'hugged' && e.st !== 'spot' && e.st !== 'pop'; }
  /** Turns a button press into what it means out here. True: used up. A string: do that instead. */
  command(a) {
    const P = this.player, I = this.input; if (!this.story) return a === 'use' ? 'rip' : a === 'usep' ? 'dodge' : a === 'crouch' ? (I.device === 'pad' ? true : 'lock') : a === 'armc' ? (I.device === 'pad' ? 'stance' : true) : a === 'sling' || a === 'twin' || a === 'snip' ? true : false;
    if (this.duo) { if (this.talk && this.talk.t > .25 && (use_(a))) this.nextLine(); return true; }
    if (this.cut) return this.cutKey(a);
    const k = this.ask, T = P.st === 'sneak' || P.st === 'drop' || P.st === 'tug', use = a === 'use' || a === 'usep';
    if (T) { if (use || a === 'light') { P.buf = 'grab'; P.bufT = .5; } return true; } if (P.st === 'climb') return a !== 'dodge' && a !== 'usep';
    if (this.talk && use && !k?.hot && !(k?.use && k.label !== 'Talk')) { if (this.talk.t > .25) this.nextLine(); return true; }
    if (k && (use || (a === 'light' && k.hot))) { if (k.hot) { if (P.grab(k)) { this.ask = null; return true; } return true; } if (use) { if (k.use) { this.audio.play('ui'); k.use(); } else this.audio.play('step', 1.5); return true; } }
    if (P.st === 'aim') { if (a === 'light') { this.fire(false); return true; } if (a === 'heavy') { if (this.has('lav')) this.fire(true); return true; } if (a === 'dodge' || a === 'parry' || a === 'usep') { P.unaim(); return a === 'usep' ? 'dodge' : false; } if (a === 'crouch') { P.cr = !P.cr; } return true; }
    if (a === 'light' && P.fell && P.y > .7 && this.has('plunge')) { P.fall_ = P.y; P.set('plunge', 'plunge', { fade: .05 }); P.hitG = false; P.inv = 1.2; this.audio.play('heavy'); if (P.sh) P.sheath(false); return true; } if (P.fell && P.y > .4 && ['light', 'heavy', 'dodge', 'usep', 'parry', 'rip', 'crush', 'use'].includes(a)) return true;
    if (a === 'crush' && P.crK > .5 && this.has('bomb') && (P.st === 'free' || P.st === 'noto')) { if (P.crush >= 50) { P.crush -= 50; P.set('bomb', 'toss', { fade: .06 }); P.hitG = false; } else this.hud.deny('crush'); return true; }
    switch (a) {
      case 'crouch': if (P.st === 'free' || P.st === 'noto') { P.cr = !P.cr; if (P.st === 'noto') P.set('free'); this.audio.play('step', .8); if (P.cr && !P.sh && !this.foes.some(e => !e.dead && !e.calm && dist(e.pos, P.pos) < 9)) { P.sheath(true); } } return true;
      case 'use': return 'rip'; case 'usep': return 'dodge'; case 'sling': P.startAim(); return true; case 'armc': { const L = ARMS.filter(x => this.owns(x)); if (L.length > 1) P.wield(L[(L.indexOf(P.arm) + 1) % L.length]); return true; }
      case 'stance': if (I.device === 'pad' && this.owns('sling')) { this.tapT = this.time; return true; } return false;
    } return false;
  }
  // ------------------------------------------------------------------ friends
  say2(id, lines, done) { this.talk = { id, L: lines, i: -1, t: 0, done }; this.nextLine(); }
  nextLine() { const T = this.talk; if (!T) return; if (++T.i >= T.L.length) { this.talk = null; this.hud.talk(null); T.done?.(); return; } T.t = 0; const [n, s] = T.L[T.i]; T.T = 1.9 + s.length * .062; this.hud.talk(n, s, n === 'Bluebeary' ? 'blue' : ''); this.audio.play('talk', { Patches: .8, Pip: 1.5, Dot: 1.8, 'Big Red': .5 }[n] || 1); }
  chat(id) {
    const v = this.sv, e = this.friends[id], say = (L, d) => this.say2(id, L.map(s => [PALS[id].name, s]), d);
    if (id === 'patches') { const n = Object.keys(CAMPS).filter(k => v.done[k]).length; return say(!v.done.till ? ['Bears in red are not wicked. They are itchy.', 'Come up behind one and hold on. It works on everybody.'] : v.flags.end ? ['Look at this place. Not one spare cushion left.', 'You did that.'] : n < 3 ? [pick(['Planks and shelves are for dropping from. You are very soft.', 'Bears in a yarn heap cannot be seen. That goes for you as well.', 'If they do see you, run. They forget. We all do.'])] : [`${v.freed} bears home so far. I am running out of blue thread.`]); }
    if (id === 'pip') { if (v.flags.pip) return say(['Two eyes! I can see how tall you are now. Not very.']); if (v.got.eye) return say(['Is that... it is! It is my eye!', 'Hold still. No, me. I will hold still.', 'Here. I sewed this for whoever found it.'], () => { v.flags.pip = 1; e.mood = 'sit'; e.cheerT = 4; this.earn(8); this.patch('warm'); this.save(); }); return say(['Hello? Who is that? I only have the one eye and it is the worse one.', 'My good button popped off by the pond, in the garden. It went plip.', 'If you are going that way. Only if.']); }
    if (id === 'dot') { if (v.flags.dot) return say(['Can I hold your sword? Can I hold your OTHER sword?']); return say(['I hid up here when the water went red.', 'Are you going home? Can I walk behind you? I will be so quiet.'], () => { e.follow = true; e.mood = null; this.hud.tip('Dot is following you. Take her back to the workshop', 5); }); }
  }
  wind() { const v = this.sv, n = ['key1', 'key2', 'key3'].filter(k => v.got[k]).length; if (v.flags.box) { this.lullaby(); return; } if (n < 3) { this.hud.tip(n ? `It wants three little keys. You have ${n}` : 'Three tiny keyholes, and no keys', 3.4); return; } v.flags.box = 1; this.lullaby(); this.earn(10); this.patch('night'); this.save(); }
  lullaby() { this.audio.play('win'); for (let i = 0; i < 6; i++) this.after_(i * .5, () => { q1.set(HOME.box[0], .9, HOME.box[2]); this.fx.hearts(q1, 2); }); for (const e of this.foes) if (e.calm && !e.dead && e.st !== 'box' && dist(e.pos, this.player.pos) < 30) this.pelted(e, q1.copy(e.pos).lift(.3), true); }
  // ------------------------------------------------------------------ where to next
  objective() {
    const v = this.sv, P = this.player.pos, at = (id, s) => ({ id, s, p: V(...(CAMPS[id] || BOSSES[id]).at) }), spot = (id, s, x, y, z) => ({ id, s, p: V(x, y, z) }); const T = this.trial; if (T) { const q = T.camp ? this.squads.find(s => s.trial) : null, n = q ? q.left.size : 1, near = q?.foes.filter(e => !e.dead).sort((a, b) => dist(a.pos, P) - dist(b.pos, P))[0]; return { id: T.id, s: `${T.done ? 'Free again' : T.camp ? `${n} bear${n === 1 ? '' : 's'} left` : BOSSES[T.id].name} · ${clock(T.t)}`, p: near ? near.pos : V(...(CAMPS[T.id] || BOSSES[T.id]).at) }; }
    if (this.bossId && this.bossE && !this.bossE.dead) return at(this.bossId, 'Free ' + BOSSES[this.bossId].name); const Q = this.squads.find(s => s.camp && s.up && s.left.size && (s.left.size < s.c.squad.length || s.wave) && dist(P, s.at) < s.c.r + 9); if (Q) { const L = Q.foes.filter(e => !e.dead && e.st !== 'hugged').sort((a, b) => dist(a.pos, P) + Math.abs(a.gy - P.y) - dist(b.pos, P) - Math.abs(b.gy - P.y)); if (L.length) return { id: Q.id, s: L.length === 1 ? 'One bear left' : `${L.length} bears left`, p: L[0].pos }; } if (this.friends.dot?.follow) return spot('dot', 'Walk Dot home', 0, 0, 2); if (!v.flags.door) return spot('door', 'Push the workshop door open', ...HOME.door); if (!v.done.till) return at('till', CAMPS.till.say); const L = ORDER.filter(k => !v.done[k] && (!BOSSES[k] || v.done[BOSSES[k].need]));
    if (v.done.wringer && v.done.snow && !v.done.yard && !L.some(k => dist(P, V(...(CAMPS[k] || BOSSES[k]).at)) < 30)) return v.flags.gate ? at('yard', CAMPS.yard.say) : spot('gate', 'Take both spools to the dollhouse gate', 72, 0, -10.4); if (v.done.yard && !v.done.red) return at('red', BOSSES.red.say); if (L.length) { const k = L.includes(this.goal) ? this.goal : (this.goal = L[0]); return at(k, (CAMPS[k] || BOSSES[k]).say); }
    if (!v.done.yard) return v.flags.gate ? at('yard', CAMPS.yard.say) : spot('gate', 'Take both spools to the dollhouse gate', 72, 0, -10.4); const gn = GOLD.filter((_, i) => v.got['g' + i]).length; return { id: 'end', s: gn < GOLD.length ? `Golden buttons ${gn} of ${GOLD.length}` : 'Every last button. The house is yours', p: null };
  }
  /** Something bright on the end of a thread, that knows the way. */
  wisp(dt) {
    const o = this.obj, P = this.player, w = this.ws; if (w) { w.s += dt * 7.5; let s = w.s; if (s > 20) { this.ws = null; this.wsT = 7; return; } for (let i = 1; i < w.L.length; i++) { const a = w.L[i - 1], b = w.L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (s < l) { const k = s / l; q1.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) + .72 + Math.sin(w.s * 1.3) * .16, lerp(a[2], b[2], k)); (w.at ??= q1.clone()).lerp(q1, 1 - Math.exp(-9 * dt)); const f = clamp((20 - w.s) / 4) * clamp(w.s / 2); if (Math.random() < dt * 60) { q2.set(rand(-.15, .15), rand(-.1, .15), rand(-.15, .15)); this.fx.add.emit(w.at, q2, { life: 1.3, s0: .055 * f, s1: .01, c: [2.6, 1.7, .5] }); } this.fx.add.emit(w.at, q2.set(0, 0, 0), { life: .09, s0: .15 * f, c: [2.2, 1.5, .5] }); return; } s -= l; } this.ws = null; this.wsT = 7; return; }
    this.wsT = (this.wsT ?? 2) - dt; if (this.wsT > 0 || !o?.p || !this.nav || this.peaceT < 4 || P.st !== 'free' || P.fell || dist(P.pos, o.p) + Math.abs(P.pos.y - o.p.y) * 3 < 9 || this.talk) return; const L = this.nav.way(P.pos, o.p); this.wsT = 5; if (!L || L.length < 3) return; let k = 0, m = 1e9; for (let i = 0; i < Math.min(5, L.length); i++) { const d = Math.hypot(L[i][0] - P.pos.x, L[i][2] - P.pos.z); if (d < m) { m = d; k = i; } } this.ws = { L: [[P.pos.x, P.pos.y, P.pos.z], ...L.slice(Math.min(k + 1, L.length - 2))], s: .4 };
  }
  // ------------------------------------------------------------------ every step
  director(dt) { if (!this.story) return super.director(dt); if ((this.cwT = (this.cwT || 0) - dt) <= 0) { this.cwT = .3; for (const n in this.open.r) if (!this.built[n]) this.build(n); this.crowd(dt); } }
  after(dt) {
    if (!this.story) return super.after(dt); const P = this.player, I = this.input; this.peaceT += dt; this.freshFreed = Math.max(0, this.freshFreed - dt); const hot = this.foes.some(e => !e.dead && !e.calm && (e.boss || dist(e.pos, P.pos) < 18)); if (hot) this.peaceT = Math.min(this.peaceT, 1);
    if (!hot) { this.quietT += dt; if (this.quietT > 1.6 && !P.sh) { if (P.arm === 'katana') this.sheathe = true; else if (P.st === 'free' && this.quietT > 2.6) { P.sheath(true); P.anim.play('stowW', { fade: .1 }); } } } else { this.quietT = 0; if (P.sh && P.arm !== 'katana' && P.st === 'free' && this.foes.some(e => !e.dead && !e.calm && dist(e.pos, P.pos) < 5)) { P.sheath(false); P.anim.play('pullW', { fade: .08 }); } }
    const full = this.has('picnic'); if (this.peaceT > 5 && P.hp > 0 && P.hp < P.max * (full ? 1 : .6)) P.hp = Math.min(P.max * (full ? 1 : .6), P.hp + dt * (full ? 6 : 3)); if (this.audio.mode !== 'win' || this.state === 'play') this.audio.mode = this.bossId && this.bossE && !this.bossE.dead ? 'boss' : hot ? 'fight' : 'calm';
    if (this.tapT !== undefined) { const d = this.time - this.tapT; if (I.down.stance && d > .17) { this.tapT = undefined; P.startAim(); } else if (!I.down.stance) { this.tapT = undefined; P.setStance('stance'); } } if (P.st === 'aim' && this.wears('steady')) this.slow(.55, .1);
    for (const z of [...this.prizes]) if (z.update(dt, this)) this.prizes.splice(this.prizes.indexOf(z), 1); if (this.mbox) this.mbox.visible = dist(P.pos, this.mbox.position) < 45; for (const k in this.rests) { const r = this.rests[k]; if (r.on) r.o.visible = dist(r.p, P.pos) < 50; r.f.visible = r.o.visible && r.on && k !== 'home'; }
    const D = this.friends.dot; if (D?.follow && P.pos.z < 5.5 && Math.abs(P.pos.x) < 7 && dist(D.pos, P.pos) < 5) { D.follow = false; D.mood = 'sit'; D.home.set(D.pos.x, 0, D.pos.z); this.sv.flags.dot = 1; this.earn(10); this.save(); this.say2('dot', [['Dot', 'We did it! I was so quiet!'], ['Dot', 'I found these in the drain. You can have them.']], () => { D.cheerT = 4; }); }
    if (this.talk) { this.talk.t += dt; if (this.talk.t > this.talk.T || (hot && this.talk.id !== 'red')) hot && this.talk.id !== 'red' ? (this.talk = null, this.hud.talk(null)) : this.nextLine(); } this.wisp(dt);
  }
  late(dt) {
    if (!this.story) return; if (this.duo) this.ending(dt); if (this.trial && this.state === 'play') this.tryTick(dt); for (let i = this.timers.length - 1; i >= 0; i--) { const T = this.timers[i]; if ((T.t -= dt) <= 0) { this.timers.splice(i, 1); T.f(); } } this.ask = this.offer(); if ((this.obT = (this.obT || 0) - dt) <= 0) { this.obT = .5; this.obj = this.objective(); }
    this.door.update(dt); for (const k in this.knots) this.knots[k].update(dt); for (const c of this.covers) c.update(); const P = this.player;
    for (let i = this.pals.length - 1; i >= 0; i--) { const e = this.pals[i]; if (e.friend || e.home_) continue; if (e.st === 'hugged' || (e.st === 'freed' && e.t < (e.boss ? 9 : 3.4))) continue; if (e.bossId === 'red') continue; e.offT = (e.offT || 0) + dt; if (e.offT > 5.5 || (e.offT > 1.5 && !this.onScreen(e.pos))) { q1.copy(e.pos).lift(.5); this.fx.hearts(q1, 6); this.fx.fluff(q1, UP, 14); const j = this.foes.indexOf(e); if (j >= 0) this.foes.splice(j, 1); this.pals.splice(i, 1); e.dispose(); } }
    this.homely(); this.extras(dt);
  }
  /** Freed bears turn up at home, a few more after every camp. */
  homely() { const P = this.player.pos, near = P.z < 15 && P.z > -9 && Math.abs(P.x) < 10, n = Math.min(8, Math.floor(this.sv.freed / 4) + (this.sv.done.till ? 1 : 0)), W = [...SEAT.slice(0, n).map((s, i) => [HK[i % HK.length], s]), ...['boss', 'wringer', 'snow'].filter((_, i) => this.sv.done[['red', 'wringer', 'snow'][i]]).map(k => [k, SEAT2[k]])], L = this.pals.filter(e => e.home_); if (!near) { if (L.length && P.z > 20) for (const e of L) { e.dispose(); this.pals.splice(this.pals.indexOf(e), 1); } return; } if (L.length < W.length && P.z > (this.sv.flags.end ? -99 : 6.5)) { const i = L.length, [kd, s] = W[i], e = new Dyed(this, kd, V(s[0], 0, s[1])); e.live({ p: s, yaw: yawTo({ x: s[0], z: s[1] }, { x: 0, z: 0 }) }); e.dead = true; e.home_ = true; e.st = 'homely'; e.bear.u.uDye.value = 0; e.bear.setFace('calm'); e.anim.style = 'calm'; if (e.mal) { e.mal.removeFromParent(); e.mal = null; } if (e.hand) e.hand.visible = false; e.lid?.removeFromParent(); e.anim.play('sit', { fade: 0 }); e.mind = function (dt) { this.t += dt; this.move(0, 0, dt, 9); this.lookP = P2(this.g); this.lookW = .6; if (this.t > 4 + i && Math.random() < dt * .2) { this.t = 0; this.anim.play(i % 2 ? 'wave' : 'clap', { fade: .3 }); } else if (this.t > 1.8 && this.anim.name !== 'sit') this.anim.play('sit', { fade: .4 }); this.post(dt); return true; }; this.pals.push(e); } }
  seat(e) { if (!this.story) return super.seat(e); const a = yawTo(this.player.pos, e.pos) + rand(-.5, .5); return V(e.pos.x + Math.sin(a) * 9, e.pos.y, e.pos.z + Math.cos(a) * 9); }
}
const P2 = g => g.player, DOOR = V(...HOME.door), SEAT = [[-5.9, -5.2], [6.4, -4.2], [-4.2, -5.7], [6.5, -1.4], [-6.4, 1.2], [5.4, -5.4], [-6.4, -3.6], [-1, -5.8]], SEAT2 = { boss: [1.5, -5.5], wringer: [-6.3, 3.6], snow: [3.6, -5.6] }, HK = ['brawler', 'thrower', 'cub', 'blade', 'gun', 'jest']; let bubbleG, bubbleM, lavM;
export { Nav };
Object.assign(Quest.prototype, Trials, Extras);
