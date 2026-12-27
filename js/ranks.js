// Big fights that can still be read: an inner ring that takes turns, a back row that only watches, help that comes when it is called, and an answer to anybody who does nothing but wind up heavies.
import { Game, DIFF, MOVES, yawTo, dist } from './game.js';
import { angDiff, rand } from './util.js';
import './crew.js';
/** flank: how likely a second bear is to use the time you spend winding up. ring: how many stand in the inner ring. */
Object.assign(DIFF.normal, { flank: .65, ring: 4 }); Object.assign(DIFF.lethal, { flank: 1, ring: 4 });
const QUICK = { brawler: ['swipe', 'lunge'], blade: ['cutA', 'dash'], shield: ['ladle', 'bash'], hammer: ['poke'], jest: ['twirl'], cub: ['nip'], lance: ['jab', 'thrust'], snare: ['swipe', 'lunge'], crow: ['jab', 'thrust'], dig: ['poke'], sledger: ['swat'] };
export const Ranks = {
  /** Who stands in front. Bears change places, but not every moment. */
  rows(dt, hot) {
    this.rowT = (this.rowT || 0) - dt; if (this.rowT > 0) return; this.rowT = .4; const P = this.player.pos, L = hot.filter(e => !e.dead && !e.boss && e.T.ring < 4 && Math.abs(e.gy - this.player.gy) < 1.6), n = this.D.ring;
    const near = e => dist(e.pos, P) + (e.token || e === this.bout?.e || e === this.lockT ? -5 : 0) + (e.row ? 2 : 0) - Math.min(3, (e.idle_ || 0) * .22); L.sort((a, b) => near(a) - near(b)); L.forEach((e, i) => e.row = i < n ? 0 : 1);
  },
  /** You have started to wind up a heavy. Somebody beside you, not the one you are looking at, takes the chance. The second heavy running brings one that light cuts will not stop: turn and meet it. */
  flank() {
    const P = this.player, D = this.D, T = this.time, n = P.hvN || 0; if (this.state !== 'play' || this.sf || T < (this.flT || 0)) return; const L = this.foes.filter(e => !e.dead && !e.calm && !e.boss && Math.abs(e.gy - P.gy) < 1.2 && dist(e.pos, P.pos) < 7); if (L.length < 3) return;
    if (Math.random() > D.flank * Math.min(1.5, .35 + .4 * n)) return; const to = P.yaw, C = L.filter(e => QUICK[e.type] && e.st === 'stalk' && !e.token && !(e.aweT > .2) && dist(e.pos, P.pos) < 6.2 && e.seen_ && Math.abs(angDiff(to, yawTo(P.pos, e.pos))) > .55).sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos)); const e = C[0]; if (!e) return;
    this.flT = T + (n > 1 ? 1.9 : 2.6) + Math.random() * 1.6; e.token = true; e.cool = 0; e.flk = T; e.row = 0; e.hard = n > 1; const q = QUICK[e.type]; e.next = q[Math.random() * q.length | 0]; if (!MOVES[e.next]) e.next = null; this.audio.play('call', 1.15, e.pos); this.hud.teach('flank');
  },
  /** The more of them there are, the more hastily each was sewn: a crowd is dangerous together, not one by one. */
  many(e, s, n = (s.c?.squad?.length || 0) + (s.c?.help?.length || 0)) { if (n < 5 || e.boss || e.named || e.type === 'cub') return; const k = n > 11 ? .74 : n > 8 ? .78 : n > 6 ? .84 : .90; e.hp = e.max = Math.round(e.max * k); e.gd = e.gdM = Math.round(e.gdM * (k + .04)); },
  /** Caught between two stones on the way over: once nobody is looking, back on ground that leads somewhere. */
  unwedge(e) {
    if (e.dead || e.calm || e.boss || e.st !== 'stalk' || dist(e.pos, this.player.pos) < 8) { e.wdT = 0; return; } const w = e.wdP ??= e.pos.clone(); if (!e.wdT || dist(w, e.pos) > .7) { w.copy(e.pos); e.wdT = .01; return; } if ((e.wdT += .5) < 5 || this.onScreen(e.pos)) return;
    const n = this.nav.p.filter(q => { const d = Math.hypot(q[0] - e.pos.x, q[2] - e.pos.z); return d > 1 && d < 9 && Math.abs(q[1] - e.gy) < 2.2 && !this.field.solid(q[0], q[2], .75, q[1] + .5, q[1] + 1); }).sort((a, b) => Math.hypot(a[0] - e.pos.x, a[2] - e.pos.z) - Math.hypot(b[0] - e.pos.x, b[2] - e.pos.z)); for (const q of n.slice(0, 6)) if (!this.onScreen({ x: q[0], y: q[1], z: q[2] }) && this.nav.way({ x: q[0], y: q[1], z: q[2] }, this.player.pos)) { e.pos.set(...q); e.gy = q[1]; e.y = 0; e.safe?.copy(e.pos); break; } e.wdT = 0;
  },
  /** If they lose sight of you, this is where they go to wait: in the camp, not out where they came from. */
  lodge(e, s) { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 2.5, p = this.footing({ x: s.at.x + Math.sin(a) * r, z: s.at.z + Math.cos(a) * r }, s.at.y, []); if (p) { e.home.copy(p); if (e.job) { e.job = { ...e.job, p: [p.x, p.z], y: p.y }; } e.homeYaw = a; } },
  /** Help is on its way: two at a time, when there is room for them, from somewhere you are not looking. */
  helpers(dt) {
    this.hpT = (this.hpT || 0) - dt; if (this.hpT > 0) return; this.hpT = .5; const P = this.player; if (this.state !== 'play' || P.dead || this.sf || this.cut || this.talk) return;
    for (const s of [...this.squads]) if (s.up && !s.trial) { if (s.foes.some(e => !e.dead) || s.c.next && !s.wave) s.none = 0; else if ((s.none = (s.none || 0) + .5) > 16) { s.none = 0; s.left.clear(); s.more = []; this.done_(s); } }   // nobody left, whatever became of them
    for (const e of this.foes) this.unwedge(e);
    for (const s of this.squads) {
      if (!s.camp || !s.up || !s.c.help) continue; s.more ??= [...s.c.help]; if (!s.more.length) continue; const hot = s.foes.filter(e => !e.dead && !e.calm); if (s.alert && hot.length) s.loud = (s.loud || 0) + .5; else if (!(s.heard && !s.left.size)) continue;
      if (dist(P.pos, s.at) > s.c.r + 12 || (s.hornI === undefined ? s.left.size && s.loud < 9 : !s.hornOn || this.time < s.hornOn + 3) || hot.length > (s.hornOn ? 6 : 4) || this.time < (s.next_ || 0)) continue;
      const add = []; for (let i = 0; i < 2 && s.more.length; i++) { const p = this.spot(11, 21, .55, true); if (!p || Math.abs(p.y - P.gy) > 1.6 || Math.abs(p.y - s.at.y) > 2.2) break; const e = this.drop(s.more.shift(), p, s); e.st = 'stalk'; e.y = 0; e.t = 0; e.anim.play(null, { fade: 0 }); e.cool = rand(1.2, 2.4); e.yaw = yawTo(p, P.pos); e.pid = s.id + ':h' + s.more.length; e.hlp = true; this.lodge(e, s); add.push(e); }
      if (!add.length) { if ((s.dry = (s.dry || 0) + 1) > 24) { s.more = []; if (!s.left.size && !s.foes.some(e => !e.dead)) this.done_(s); } continue; } s.dry = 0; s.next_ = this.time + (s.hornOn ? 4 : 7); if (!s.cried && !s.hornOn) { s.cried = true; this.hud.say('', 'They heard', 'More bears are coming to help.', 2.2); this.audio.play('wave'); }
    }
  }
};
Object.assign(Game.prototype, Ranks);
