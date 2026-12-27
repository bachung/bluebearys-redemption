// On the road: red bears walking somebody home who does not want to go. Let them pass, or do something about it.
import * as THREE from 'three';
import { clamp, damp, rand } from './util.js';
import { TYPES, fwd, yawTo, dist } from './game.js';
import { Dyed } from './foes2.js';
import { Strand } from './yarn.js';
import { GOLD } from './camps.js';
import { once } from './arms.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v1 = V(), v2 = V(), v3 = V(), UP = V(0, 1, 0);
TYPES.captive = { kind: ['honey', 'cocoa', 'rust', 'honey'], style: 'tied', hp: 1, gd: 1, weak: 'needle', sp: 1, moves: [], ring: 2, scale: .92 };
/** Who they have got, what they say, and what they say afterwards. */
export const TAKEN = [['Button', 'I only went out for a biscuit.', 'They tied my paws and I still had the biscuit. I ate it like a horse.'], ['Marzipan', 'They asked whose side I was on. I said, there are sides?', 'I am on yours, it turns out.'], ['Old Tom', 'I told them I am too old to be dyed. I am mostly darning.', 'Mind how you go, young bear.'], ['Clementine', 'I was counting stars. I had got to four.', 'Five. Six. Seven. Thank you.'], ['Figgy', 'I bit one. It was all wool.', 'If you see the tall one, tell him sorry. No. Do not.'], ['Tuppence', 'I left a trail of buttons, like in the story. Somebody picked them up.', 'Oh. It was you. That is all right then.'], ['Hazel', 'I was picking blackberries. They thought I had been dyed already.', 'It is only jam. Look. It comes off.'], ['Captain Tim', 'I am not a captain. It is just my name. I did tell them.', 'You can call me Tim. I mean it. Please.'], ['Wren', 'I only came out to see where the birds go.', 'They go home. That is where they go.']];
const loops = () => once('ties', m => { for (let i = 0; i < 4; i++) m.add(new THREE.TorusGeometry(.232 - i * .008, .019, 7, 30).rotateX(1.571), i % 2 ? '#a01522' : '#c81e2c', { y: .455 + i * .030, z: .015, rx: (i % 2 ? .10 : -.08), rz: (i - 1.5) * .07 }); return m.add(new THREE.SphereGeometry(.045, 12, 9), '#c81e2c', { y: .50, z: .245 }); });
/** Mixed into the story game. */
export const Escort = {
  /** A road worth meeting somebody on: long enough, flat enough for red bears, clear of camps, and it comes close by. */
  escRoad() {
    const P = this.player.pos, N = this.nav.p; for (let k = 0; k < 8; k++) {
      const a = this.spot(17, 32, .6, true); if (!a) continue; for (let j = 0; j < 22; j++) { const n = N[Math.random() * N.length | 0], d = Math.hypot(n[0] - P.x, n[2] - P.z), e = Math.hypot(n[0] - a.x, n[2] - a.z); if (d > 34 || e < 16 || e > 46 || Math.abs(n[1] - a.y) > 1.5 || this.open.where(n[0], n[2]) !== this.open.where(a.x, a.z)) continue; const L = this.nav.way(a, v1.set(n[0], n[1], n[2])); if (!L || L.length < 4) continue; let s = 0, near = 1e9, ok = true; for (let i = 0; i < L.length && ok; i++) { const q = L[i]; near = Math.min(near, Math.hypot(q[0] - P.x, q[2] - P.z) + Math.abs(q[1] - P.y) * 2); if (i) { s += Math.hypot(q[0] - L[i - 1][0], q[2] - L[i - 1][2]); if (Math.abs(q[1] - L[i - 1][1]) > .42) ok = false; } if (this.squads.some(c => c.left.size && Math.hypot(c.at.x - q[0], c.at.z - q[2]) < c.c.r + 5)) ok = false; } if (ok && s > 18 && s < 75 && near > 3 && near < 14) return L.map(q => [q[0], q[2], undefined, q[1]]); }
    } return null;
  },
  escStart(way) {
    const v = this.sv, left = TAKEN.map((_, i) => i).filter(i => !v.got['x' + i]), i = left.length ? left[0] : Math.random() * TAKEN.length | 0, n = Object.keys(v.done).length, T = n > 7 ? ['brawler', 'blade', 'shield'] : n > 3 ? ['brawler', 'thrower', 'blade'] : ['brawler', 'thrower'], a = way[0], b = way[1], y = Math.atan2(b[0] - a[0], b[1] - a[1]), loop = [...way, ...way.slice(1, -1).reverse()], G = this;
    const E = this.esc = { i, way, t: 0, st: 'led', trail: [], guards: [], T: TAKEN[i] }, s = E.s = { id: 'esc', c: { squad: [], name: TAKEN[i][0], r: 8, at: [a[0], a[3], a[1]] }, at: V(a[0], a[3], a[1]), foes: [], left: new Set(), up: true, wave: 0 };
    T.forEach((t, k) => { const back = k * 1.5 + (k ? 1.3 : 0), p = V(a[0] - Math.sin(y) * back * .3, a[3], a[1] - Math.cos(y) * back * .3), e = this.stray(t, k ? this.reach(V(a[0], a[3], a[1]), p, .4) : p, { way: loop.map(q => [...q]), march: true, sp: e => G.escPace(e, k) }); e.pid = 'esc' + i + k; e.sq = s; e.esc = E; e.yaw = y; e.waitT = k * 1.35 + (k ? 1.6 : .2); e.wayI = 1; E.guards.push(e); s.foes.push(e); });
    const c = E.c = new Dyed(this, 'captive', V(a[0], a[3], a[1])); c.live({ p: [a[0], a[1]], y: a[3], yaw: y }); c.dead = true; c.mk = true; c.st = 'homely'; c.bear.u.uDye.value = 0; c.bear.setFace('sad'); c.timid = true; c.E = E; c.ties = loops(); c.ties.position.sub(c.bear.rest.chest); c.bear.bones.chest.add(c.ties); c.mind = function (dt) { return G.escMind(this, dt); }; this.pals.push(c); E.rope = new Strand(this.scene); E.rope.m.uniforms.uC.value.set('#c81e2c'); return E;
  },
  /** The one in front waits for whoever is on the string. The others keep their distance. */
  escPace(e, k) { const E = e.esc, A = k ? E.guards.slice(0, k).reverse().find(g => !g.dead) || E.c : E.c, d = dist(A.pos, e.pos); return e === E.guards.find(g => !g.dead) ? (d > 2.6 ? .35 : 1.05) : clamp(1.05 + (d - (k === 1 ? 2.9 : 1.7)) * .7, .15, 1.7); },
  /** After a false alarm: back to the road where the captive is, not to where the walk began. */
  escBack(e) { const w = e.job.way, c = e.esc.c.pos, L = e.esc.guards.find(g => !g.dead && g !== e && g.st === 'patrol'); let b = 0, m = 1e9; w.forEach((q, i) => { const d = Math.hypot(q[0] - c.x, q[1] - c.z) + (L ? Math.abs(i - L.wayI) * .4 : 0); if (d < m) { m = d; b = i; } }); e.wayI = b; e.home.set(w[b][0], w[b][3] ?? c.y, w[b][1]); },
  escMind(c, dt) {
    const E = c.E, P = this.player, L = E.guards.find(g => !g.dead), hot = E.guards.some(g => !g.dead && !g.calm); c.t += dt; c.easeK = 1; let clipN = null, look = null, lk = 0;
    if (E.st === 'led' && !L) { E.st = 'wait'; E.t = 0; c.bear.setFace('calm'); } if (E.st === 'led') {
      if (hot || !L || (L.st !== 'patrol' && dist(c.pos, L.pos) > 3.2)) { c.move(0, 0, dt, 9); clipN = 'huddle'; E.trail.length = 0; } else {
        const T = E.trail, q = T.at(-1); if (!q || Math.hypot(q[0] - L.pos.x, q[1] - L.pos.z) > .25) T.push([L.pos.x, L.pos.z]); while (T.length > 1 && Math.hypot(T[0][0] - c.pos.x, T[0][1] - c.pos.z) < .4) T.shift(); const d = dist(c.pos, L.pos), t = T.length > 1 ? T[0] : [L.pos.x, L.pos.z]; v1.set(t[0], 0, t[1]); if (d > 1.15) { c.face(yawTo(c.pos, v1), 6, dt); const s = clamp((d - 1.05) * 1.8, 0, 1.9); c.move(Math.sin(c.yaw) * s, Math.cos(c.yaw) * s, dt, 6); } else c.move(0, 0, dt, 8); if (d > 5 && !this.onScreen(c.pos)) { c.pos.set(L.pos.x, L.pos.y, L.pos.z); c.gy = L.gy; T.length = 0; }
        const near = dist(P.pos, c.pos); if (near < 5 && P.crK > .4) { look = P; lk = .9; } if ((c.moan = (c.moan ?? 2) - dt) < 0 && near < 16) { c.moan = rand(5, 8); this.audio.play('talk', 1.5, c.pos); }
      }
    } else if (E.st === 'wait') { c.move(0, 0, dt, 9); look = P; lk = .9; clipN = 'sit'; }
    else { c.move(0, 0, dt, 9); look = P; lk = 1; c.face(yawTo(c.pos, P.pos), 5, dt); if (E.t < 1.6) clipN = 'clap'; else if (!c.anim.clip) clipN = 'wave'; }
    c.lookP = look; c.lookW = damp(c.lookW || 0, lk, 4, dt); if (clipN ? c.anim.name !== clipN : c.anim.clip && c.anim.name !== 'wave') c.anim.play(clipN, { fade: .3 }); c.mend = true; c.post(dt); return true;
  },
  escTick(dt) {
    const E = this.esc, P = this.player; if (!E) { this.esT = (this.esT ?? 75) - dt * (this.idleNow(4) && Object.keys(this.sv.done).length > 1 ? 1 : 0); if (this.esT > 0) return; this.esT = 9; if (this.wdr || !this.idleNow(6)) return; const w = this.escRoad(); if (w) this.escStart(w); return; }
    E.t += dt; const c = E.c, L = E.guards.find(g => !g.dead), d = dist(c.pos, P.pos); if (!this.pals.includes(c)) return this.escOff();
    if (E.st === 'led' && L) { if (L.calm && dist(c.pos, L.pos) < 4) { c.bear.bones.chest.getWorldPosition(v1); v1.y -= .02; v1.addScaledVector(fwd(c.yaw, v3), .26 * c.bear.scale); L.bear.bones.handL.getWorldPosition(v2); E.rope.draw(v2, v1, Math.max(.02, .34 - dist(c.pos, L.pos) * .16), .01, E.t, .9, false); } else E.rope.hide(); } else E.rope.hide();
    if (E.st === 'led' && !E.seen && d < 17 && this.peaceT > 1 && !this.talk && this.onScreen(v1.copy(c.pos).lift(.6)) && this.field.sees(P.pos, P.pos.y + .8, c.pos, c.pos.y + .7)) { E.seen = true; if (!this.sv.flags.esc) { this.sv.flags.esc = 1; this.hud.say('', 'Somebody on a string', `${E.guards.length === 2 ? 'Two' : 'Three'} red bears, and one who is not.`, 3.2); } else this.hud.tip(`They have got ${E.T[0]} on a string`, 3); }
    if (E.st !== 'free' && (d > 50 || (E.st === 'led' && E.t > 240 && d > 22 && !this.onScreen(c.pos)))) { this.escOff(); this.esT = 70; } if (E.st === 'free' && E.t > 7 && (!this.onScreen(c.pos) || E.t > 12) && !this.talk) { v1.copy(c.pos).lift(.5); this.fx.hearts(v1, 6); this.fx.fluff(v1, UP, 14); this.escOff(); this.esT = rand(170, 260); }
  },
  escAsk(see) { const E = this.esc; if (E?.st === 'wait') see(E.c.pos, 1.7, 'Untie ' + E.T[0], () => this.escFree()); },
  escFree() {
    const E = this.esc, c = E.c, P = this.player, v = this.sv, first = !v.got['x' + E.i]; E.st = 'free'; E.t = 0; P.yaw = yawTo(P.pos, c.pos); P.set('pick', 'pick', { fade: .1 }); this.after_(.3, () => {
      const o = c.ties; if (!o.parent) return; this.dropProp(o); this.audio.play('zip', 1.1); this.audio.play('free'); v1.copy(c.pos).lift(.6); this.fx.fluff(v1, UP, 18, [.95, .16, .2]); this.fx.hearts(v1, 5); c.bear.kick?.(1); c.anim.style = 'calm'; v.got['x' + E.i] = 1; const n = TAKEN.filter((_, i) => v.got['x' + i]).length; this.earn((first ? 6 : 3) + (first && n === TAKEN.length ? 20 : 0));
      const p = P.pos, G = GOLD.map((_, i) => i).filter(i => !v.got['g' + i] && !v.flags['r' + i]).sort((a, b) => Math.hypot(GOLD[a][0] - p.x, GOLD[a][2] - p.z) - Math.hypot(GOLD[b][0] - p.x, GOLD[b][2] - p.z)); if (first && G.length) v.flags['r' + G[0]] = 1; this.save();
      this.say2('bear', [[E.T[0], E.T[1]], [E.T[0], E.T[2]], ...(first && G.length ? [[E.T[0], 'I saw something gold from the string. I will put it on your map.']] : [])], () => { if (first) { if (n === TAKEN.length) { this.hud.gift('Nobody left on a string', 'All six home', 'Twenty buttons, and they have started a club.'); } else this.hud.gift('Untied', E.T[0], `${n} of ${TAKEN.length} taken bears. 6 buttons${G.length ? ', and a golden button marked on the map' : ''}.`); this.save(); } });
    });
  },
  escOff() { const E = this.esc; if (!E) return; this.esc = null; E.rope.hide(); E.rope.o.removeFromParent(); E.rope.end.removeFromParent(); E.rope.o.geometry.dispose(); E.rope.m.dispose(); for (const e of E.guards) if (!e.dead && this.foes.includes(e)) this.poof(e); const i = this.pals.indexOf(E.c); if (i >= 0) { this.pals.splice(i, 1); E.c.dispose(); } }
};
