// The horn. One bear in each camp carries a bugle. Once the alarm is up it backs out of the fight and calls the rest, and more besides. Stop it and nobody else hears.
import * as THREE from 'three';
import { yawTo, dist, fwd } from './game.js';
import { Quest } from './quest.js';
import { bugle } from './arms.js';
import { damp, rand } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), h1 = V(), h2 = V();
/** EARLY: the first camps anybody meets, where word gets round more slowly. The Till has a bell of its own, and the Courtyard already hears everything. */
const DEAF = { till: 1, yard: 1 }, EARLY = { soap: 1, loft: 1, bench: 1 }, FIT = ['brawler', 'thrower', 'blade', 'cub', 'jest', 'hammer'], PACE = .72, BLAST = 1.10 / PACE, SHOUT = 11;
/** Who has it: always the same bear, so a camp can be learnt, and one well inside rather than the first you meet. */
const carrier = c => { let b, k = 99; c.squad.forEach((q, i) => { const n = FIT.indexOf(q.t); if (n < 0 || q.box || q.fly !== undefined || q.dive !== undefined || q.dig !== undefined || q.named) return; const v = n + (q.doze ? 6 : 0) + (Math.abs((q.y ?? c.at[1]) - c.at[1]) > 1.2 ? 8 : 0) - (c.rest ? Math.hypot(q.p[0] - c.rest[0], q.p[1] - c.rest[2]) * .35 : 0); if (v < k) { k = v; b = i; } }); return b; };
const o = {}; for (const k of ['unpack', 'count', 'callout', 'helpers', 'errand']) o[k] = Quest.prototype[k];
Object.assign(Quest.prototype, {
  unpack(s) {
    o.unpack.call(this, s); s.hornE = null; if (!s.camp || s.trial || DEAF[s.id]) return; const i = s.hornI ??= carrier(s.c); if (i === undefined || s.hornOn) return; if (!s.left.has(i)) { s.more = []; return; }
    const e = s.foes.find(f => f.idx === i); if (!e) return; s.hornE = e; s.hornT = 0; const B = e.bear, r = B.rest.chest, h = e.horn = bugle(); h.scale.setScalar(1.15); h.position.set(.13 - r.x, .36 - r.y, -.27 - r.z); h.rotation.set(-.12, 0, .62); B.bones.chest.add(h);
  },
  /** Gone before it could blow: nobody else is coming. */
  count(e, soft) {
    const s = e.sq; if (s && s.hornE === e && !e.counted) { if (e.horn) { this.dropProp(e.horn); e.horn = null; } e.tooting = false; s.hornE = null; if (!s.hornOn) { s.more = []; if (s.alert && !soft && s.left.size > 1 && (this.sv.flags.horn2 | 0) < 3) { this.sv.flags.horn2 = (this.sv.flags.horn2 | 0) + 1; this.after_(.7, () => this.hud.tip('No horn. The others have not heard', 2.6)); } } } return o.count.call(this, e, soft);
  },
  /** A shout carries a little way, and whoever hears it shouts once more. Out on the road they all come. */
  callout(e, hop = 0) {
    const s = e.sq, road = s && !s.camp, new_ = s && EARLY[s.id]; for (const f of this.foes) {
      if (f === e || !f.calm || f.dead || f.st === 'box') continue; const d = dist(e.pos, f.pos), mate = road && f.sq === s; if (d > (mate ? 18 : new_ ? 7 : SHOUT) || Math.abs(f.pos.y - e.pos.y) > 5 || !(mate || d < 4.5 || this.field.sees(e.pos, e.pos.y + .8, f.pos, f.pos.y + .7))) continue;
      this.after_(rand(.15, .6) + (mate ? d * .06 : 0), () => { if (!f.calm || f.dead || f.st === 'hugged') return; f.alarm(true); if (hop < 1 && !new_ && s && f.sq === s) this.after_(rand(.9, 1.6), () => { if (!f.dead && !f.calm) { this.audio.play('call', f.T.small ? 1.5 : 1.1, f.pos); this.callout(f, hop + 1); } }); });
    }
  },
  helpers(dt) {
    o.helpers.call(this, dt); if (this.state !== 'play' || this.player.dead || this.sf || this.cut || this.talk) return; for (const s of this.squads) { const e = s.hornE; if (!e || s.hornOn || !s.up || !s.alert || s.hush || e.dead) continue; if (e.calm) { if (e.st !== 'hugged' && e.st !== 'spot' && (s.hornT += dt) > 2.5) { s.hornT = 0; e.alarm(true); } continue; } if (e.st === 'errand') continue; e.tooting = false; this.stow(e); if (e.st !== 'stalk' || e.token || (s.hornT += dt) < 2.4) continue; this.toHorn(s, e); }
  },
  /** Somewhere to stand and blow: out of reach, but where you can see it. */
  toHorn(s, e) {
    const P = this.player; let q = null, best = -99; for (let i = 0; i < 14; i++) for (const r of [2.5, 5, 7.5]) { const a = i * .449, p = this.footing({ x: e.pos.x + Math.sin(a) * r, z: e.pos.z + Math.cos(a) * r }, e.gy, []); if (!p) continue; const d = dist(p, P.pos), k = -Math.abs(d - 8.5) * 1.2 - Math.abs(r - 6) * .5 + (this.onScreen(p) ? 3 : 0) - (dist(p, s.at) > s.c.r + 2 ? 8 : 0) - (this.field.sees(p, p.y + .8, e.pos, e.pos.y + .8) ? 0 : 6); if (k > best) { best = k; q = p; } }
    s.hornT = -4.5; e.token = false; e.mode2('errand', null, { fade: .15 }); e.err = { horn: s, q: q || e.pos.clone(), sp: 3.5 }; e.tooting = true; e.barT = 4; this.audio.play('call', 1.25, e.pos); this.fx.glint?.(h1.copy(e.pos).lift(1.25), .7, [2.6, 1.8, .5], false); const n = this.sv.flags.horn | 0; if (n < 3) { this.sv.flags.horn = n + 1; this.hud.tip('That one has the horn. Stop it before it calls the rest', 3.4); }
  },
  /** Back over its shoulder. */
  stow(e) { const h = e.horn, B = e.bear; if (!h || h.parent === B.bones.chest) return; const r = B.rest.chest; h.position.set(.13 - r.x, .36 - r.y, -.27 - r.z); h.rotation.set(-.12, 0, .62); B.bones.chest.add(h); if (e.mal) e.mal.visible = true; },
  errand(e, dt) {
    const q = e.err; if (!q?.horn) return o.errand.call(this, e, dt); const s = q.horn, P = this.player; e.t += dt; e.barT = 4; e.token = false; e.easeK = damp(e.easeK || 0, 0, 8, dt); e.lookP = null; e.lookW = 0; e.bear.u.uGlow.value.multiplyScalar(Math.exp(-3.2 * dt)); const end = () => { e.tooting = false; this.stow(e); e.mode2('stalk', null, { fade: .2 }); };
    if (this.sf || s.hornOn && !q.did || e.t > 10) { end(); return e.post(dt); }
    if (!q.at) { const d = e.walk(q.q, q.sp, dt); if (Math.random() < dt * 8) this.fx.dust(e.pos, 1, .5); if (d < .4 || e.jam > .6 || e.t > 4) { q.at = .001; e.t = Math.min(e.t, 4); if (e.mal) e.mal.visible = false; const h = e.horn; if (h) { h.position.set(0, -.15, 0); h.rotation.set(0, 0, 0); e.bear.weapon.add(h); } e.anim.play('toot', { fade: .10, speed: PACE }); this.audio.play('charge', .8, e.pos); } }
    else {
      const t = q.at += dt; e.move(0, 0, dt, 12); e.face(yawTo(e.pos, P.pos), 6, dt); if (t < BLAST && (q.rg = (q.rg || 0) - dt) < 0) { q.rg = .3; this.fx.ring(e.pos, { r: 1.6 - t * .7, life: .3, c: [2.4, 1.7, .5], w: .10 }); }
      if (t > BLAST && !q.did) { q.did = 1; this.blown(s, e); } if (q.did && q.did < 4 && t > BLAST + (q.did - 1) * .39 / PACE) { q.did++; h1.copy(e.pos).lift(.85 * e.bear.scale).addScaledVector(fwd(e.yaw, h2), .6); this.fx.ring(e.pos, { r: 3 + q.did * 1.6, life: .7, c: [2.4, 1.6, .5], w: .08 }); this.fx.star(h1, .5, [2.6, 1.9, .7], .18); }
      if (t > 2.25 / PACE) end();
    } e.post(dt);
  },
  blown(s, e) {
    s.hornOn = this.time || .01; s.loud = 99; this.audio.play('toot', 1, e.pos); this.shake(.12); this.hud.say('', 'The horn', s.more?.length || s.c.help?.length ? 'The whole camp is coming, and more besides.' : 'The whole camp is coming.', 2.3);
    let n = 0; for (const f of [...s.foes].sort((a, b) => dist(a.pos, e.pos) - dist(b.pos, e.pos))) if (!f.dead && f.calm && f.st !== 'box') this.after_(.4 + (EARLY[s.id] ? n++ * 3 : dist(f.pos, e.pos) * .10) + rand(.5), () => { if (f.calm && !f.dead && f.st !== 'hugged') f.alarm(true); });
  }
});
