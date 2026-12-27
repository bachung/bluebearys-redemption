// What the game says, and when it keeps quiet. One lesson at a time, basics first, and a first bear who is patient about it.
import { Hud } from './hud.js';
import { Quest } from './quest.js';
import { Foe, dist } from './game.js';
/** Lessons that are only true right now, so they may push in front of anything less pressing. */
const NOW = { blue: 1, red: 1, low: 1 }, BASIC = { ...NOW, guard: 1, early: 1 };
const $ = i => document.getElementById(i);
{ const teach = Hud.prototype.teach, duel = Hud.prototype.duel, update = Hud.prototype.update;
  /** clk: seconds of play. tipT: when the line on screen goes. lesT: until when a lesson may finish its sentence. lesN: when the next one may start. */
  Hud.prototype.show_ = function (html, t) { const e = $('tip'); e.innerHTML = html; e.classList.add('on'); this.tipT = (this.clk || 0) + t; this.tipO = true; };
  Hud.prototype.tip = function (html, t = 4) { if ((this.clk || 0) < (this.lesT || 0)) this.wait_ = [html, t]; else { this.wait_ = null; this.show_(html, t); } };
  Hud.prototype.update = function (G, dt) {
    const T = this.clk = (this.clk || 0) + Math.min(dt, .1); if (this.wait_ && T >= (this.lesT || 0)) { const w = this.wait_; this.wait_ = null; if (T < (this.lesT || 0) + 1.5) this.show_(...w); } if (this.tipO && T > this.tipT) { this.tipO = false; $('tip').classList.remove('on'); }
    return update.call(this, G, dt);
  };
  Hud.prototype.teach = function (k) {
    const T = this.clk || 0, s = this.seen, on = T < (this.lesE || 0); if ((s[k] || 0) >= (this.old ? 1 : k === 'guard' ? 2 : 3)) return;
    const at = this.lesAt ??= {}; if (T < (at[k] ?? -99) + 25) return;   // nobody likes being told twice in a row
    if (on && !(NOW[k] && !NOW[this.lesL])) return; if (!NOW[k] && T < (this.tipT || 0)) return; if (!BASIC[k] && ((!this.old && !(s.blue && s.guard)) || T < (this.lesN || 0))) return; if (k === 'guard' && T < (this.lesN || 0) - 4) return;
    const say = NOW[k] ? 2.8 : BASIC[k] ? 3 : 3.8; this.tip = html => this.show_(html, say); try { teach.call(this, k); } finally { delete this.tip; } this.wait_ = null; at[k] = T; this.lesL = k; this.lesT = T + (NOW[k] ? 1.2 : 2); this.lesE = T + say; this.lesN = T + say + 6;
  };
  /** Is there a quiet moment to say something in? */
  Hud.prototype.free = function () { return (this.clk || 0) > (this.tipT || 0) + 1.2; };
  Hud.prototype.duel = function (s) { if (s) { this.wait_ = null; this.tipO = false; this.lesT = this.lesE = this.tipT = 0; } return duel.call(this, s); };
}
// ------------------------------------------------------------------ the first bear
/** He stands by the workshop door and he is in no hurry: a slow plain swing, then a blue one, and time thickens a little just before each lands until you have turned one aside. */
{ const put = Quest.prototype.put, begin = Foe.prototype.begin, mind = Foe.prototype.update;
  Quest.prototype.put = function (s, i) { const e = put.call(this, s, i); if (s.id === 'first' && !s.trial && !this.sv.flags.camp) { e.hp = e.max = Math.round(e.max * 1.3); e.gd = e.gdM = Math.round(e.gdM * 1.25); e.les = 1; e.T = { ...e.T, moves: ['swipe', 'lunge'], punish: ['swipe'], chase: null, close: null }; } return e; };
  Foe.prototype.begin = function (n) { const r = begin.call(this, n); if (this.les && this.mv) { const G = this.g; this.S *= .86; if (this.anim.clip) this.anim.speed = this.S; this.les++; this.lesS = 0; if (!G.sv.flags.par && this.les < 5) G.hud.tip(`${this.mv.cls === 'blue' ? '<em class="bl">Blue star</em>, a big one' : 'Here it comes'}. Parry ${G.hud.key('parry')} just as it lands`, 2.6); } return r; };
  Foe.prototype.update = function (dt) {
    const r = mind.call(this, dt); if (this.les && !this.dead) { const G = this.g, m = this.mv, f = G.sv.flags; if (!f.par && G.stats.parries > 0) { f.par = 1; G.after_(.35, () => { if (!this.dead) G.hud.tip(`That is it. Now cut ${G.hud.key('light')}`, 3); }); } if (!f.par && this.st === 'attack' && m && !this.lesS && this.les < 5 && this.t * this.S > m.on[0] - .20 && dist(this.pos, G.player.pos) < 2.4) { this.lesS = 1; G.slow(.34, .42); } }
    return r;
  };
  const hurt = Foe.prototype.hurt;
  /** Caught from behind or not, he gets one swing in before he goes. A hug is another matter. */
  Foe.prototype.hurt = function (d, from, o = {}) { if (this.les === 1 && !o.exec && !o.pair && !this.dead) { const hp = this.hp; if (hp < this.max * .5) d *= .15; else d = Math.min(d, this.max * .3); this.gd = Math.max(this.gd, this.gdM * .5); } return hurt.call(this, d, from, o); };
}
