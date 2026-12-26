// The kitchen at night: a kettle on a low flame that nobody is watching, until it whistles.
import * as THREE from 'three';
import { clamp, damp, rand, smooth } from './util.js';
import { yawTo, dist } from './game.js';
import { once } from './arms.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), k1 = V(), k2 = V(), k3 = V(), UP = V(0, 1, 0);
const RING = [-62.6, 7, -42.6], KNOB = [-62.6, 7, -40.9], BOIL = 24, SONG = 6;
const lat = (L, n = 40) => new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), n), tube = (P, r, n = 22, m = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => V(...p))), n, r, m);
const kettle = () => once('kettle', m => {
  const fleck = v => (Math.sin(v.x * 23 + v.y * 31) * Math.sin(v.z * 27 - v.y * 19) > .82 ? '#e8f1ee' : v.y < .16 ? '#1d4d55' : '#2f7f86');
  m.add(lat([[0, .06], [.86, .06], [1.0, .16], [1.04, .42], [.98, .82], [.80, 1.12], [.56, 1.28], [.52, 1.34]]), fleck, { shine: true }).add(lat([[.56, 1.30], [.58, 1.36], [.36, 1.46], [.10, 1.50], [0, 1.50]]), '#e8f1ee', { shine: true }).add(new THREE.SphereGeometry(.10, 16, 12), '#1a1c20', { y: 1.58 });
  m.add(tube([[-.62, 1.10, 0], [-.70, 1.62, 0], [-.38, 2.02, 0], [0, 2.12, 0], [.38, 2.02, 0], [.70, 1.62, 0], [.62, 1.10, 0]], .055), '#1a1c20').add(new THREE.CylinderGeometry(.10, .10, .62, 16).rotateZ(1.571), '#8a5831', { y: 2.11 });
  return m.add(tube([[0, .56, .92], [0, .72, 1.20], [0, 1.02, 1.36], [0, 1.24, 1.56]], .125, 18, 14), fleck, { shine: true }).add(new THREE.CylinderGeometry(.14, .16, .16, 16).rotateX(.75), '#d9b25a', { y: 1.27, z: 1.59, shine: true });
});
const lidC = () => once('kettlecap', m => m.add(new THREE.CylinderGeometry(.10, .13, .10, 16).rotateX(.75), '#c33a2c', { y: .02, z: .02 }).add(new THREE.SphereGeometry(.05, 12, 8), '#d9b25a', { y: .09, z: .08, shine: true }));
const pointer = () => once('hobknob', m => m.add(new THREE.CylinderGeometry(.20, .23, .12, 24), '#1a1c20', { y: .06 }).add(new THREE.BoxGeometry(.07, .07, .36), '#e8dcc0', { y: .14 }));
export const Kitchen = {
  kettleUp() {
    const g = new THREE.Group(), pv = new THREE.Group(), body = kettle(), cap = lidC(), kn = pointer(), base = V(...KNOB); g.position.set(...RING); cap.position.set(0, 1.35, 1.66); pv.add(body, cap); g.add(pv); kn.position.set(KNOB[0] - RING[0], .01, KNOB[2] - RING[2] - .32); g.add(kn); this.scene.add(g);
    const fl = new THREE.MeshBasicMaterial({ color: new THREE.Color(.25, .75, 2.4), transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false }), F = [], cg = new THREE.ConeGeometry(.055, .22, 6).translate(0, .11, 0); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, c = new THREE.Mesh(cg, fl); c.position.set(Math.sin(a) * .94, .0, Math.cos(a) * .94); c.rotation.set(Math.cos(a) * .5, 0, -Math.sin(a) * .5); g.add(c); F.push(c); }
    const c = this.field.cyl(RING[0], RING[2], 1.02, RING[1], RING[1] + 2.1), spout = V(RING[0], RING[1] + 1.4, RING[2] + 1.75);
    const o = this.gad({ id: 'counter', at: V(RING[0], RING[1] + 1.1, RING[2]), base: V(...RING), r: 1.0, reach: 12, tug: 'Tip the kettle', g, heat: true, T: .45, song: 0, fall: 0,
      asks: [{ p: base, r: 1.5, label: 'Turn it down', if: () => !o.gone && !!this.held('counter') && o.heat && !o.song, use: () => { o.heat = false; this.knob(o); this.hud.tip('The kettle settles down', 2); } }, { p: base, r: 1.5, label: 'Turn it right up', if: () => !o.gone && !!this.held('counter') && !o.heat, use: () => { o.heat = true; o.T = Math.max(o.T, .90); this.knob(o); this.hud.tip('It will whistle in a moment. Be somewhere else', 2.6); } },
        { p: base, r: 1.5, label: 'Have some tea', if: () => !this.held('counter') && !!this.sv.done.counter && !(o.sipT > 0), use: () => { o.sipT = 45; this.knob(o); this.player.heal(60); this.player.thread = 100; this.fx.heal(this.player.pos, 16); this.hud.tip('Tea. Exactly right', 2.4); } }],
      reset() { o.gone = false; o.fall = 0; o.heat = true; o.T = .45; o.song = 0; pv.rotation.set(0, 0, 0); pv.position.set(0, 0, 0); c.off = false; this.mist = null; this.din = 0; },
      hit() { o.gone = true; o.fall = .001; o.song = 0; this.din = 0; this.audio.play('clank', .6); this.audio.play('boom', .6); this.shake(.22); const p = V(RING[0], RING[1], RING[2] + 2.6); this.after_(.38, () => { this.mist = { p, r: 3.5, t: 11 }; this.audio.play('steam', 1.2); this.fx.dust(p, 26, 2); this.noise(p, 11, .95, true); for (const e of [...this.foes]) if (!e.dead && !e.boss && !e.ride && e.st !== 'box' && e.st !== 'hugged' && dist(e.pos, p) < 3.4 && Math.abs(e.pos.y - p.y) < 1.2) { e.token = false; e.blindT = 5; e.mode2('dazed', 'dazed', { fade: .1 }); this.audio.play('yelp'); } if (!this.sv.flags.mist) { this.sv.flags.mist = 1; this.hud.tip('Steam. Crouch in it and nobody can see you', 4); } }); },
      tick(dt) {
        const P = this.player, near = dist(P.pos, o.base) < 46, held = !!this.held('counter'); o.sipT = Math.max(0, (o.sipT || 0) - dt); this.din = Math.max(0, (this.din || 0) - dt); if (!near) return;
        if (o.fall > 0 && o.fall < 1) { o.fall = Math.min(1, o.fall + dt * 2.6); const k = o.fall * o.fall; pv.rotation.x = 1.42 * k; pv.position.set(0, .92 * Math.sin(k * 1.5) * .9, .5 * k); if (o.fall >= 1) c.off = true; }
        const hot = !o.gone && o.heat; kn.rotation.y = damp(kn.rotation.y, hot ? 0 : 1.6, 9, dt); F.forEach((q, i) => { q.visible = hot; q.scale.y = (.8 + .35 * Math.sin(this.time * 17 + i * 2.1)) * (o.T > .86 ? 1.5 : 1); });
        this.mistTick(dt); if (o.gone) return; const vol = clamp(1.15 - dist(P.pos, o.base) / 40) * (Math.abs(P.pos.y - RING[1]) < 5 ? 1 : .7);
        if (!held) { o.song = 0; o.T = .6; cap.rotation.x = 0; if (Math.random() < dt * 5) this.vapour(spout, .5, .5); return; }
        if (o.song > 0) {
          o.song -= dt; this.din = .5; pv.rotation.z = Math.sin(this.time * 61) * .012; if ((o.sT = (o.sT || 0) - dt) <= 0) { o.sT = .40; this.audio.play('whistle', vol); } if (Math.random() < dt * 40) this.vapour(spout, 1.5, 1.3);
          if (o.song <= 0) { o.T = .06; pv.rotation.z = 0; cap.rotation.x = 0; } return;
        }
        o.T = clamp(o.T + (o.heat ? dt / BOIL : -dt / 12)); pv.rotation.z = 0; if (o.T > .86 && o.heat) { pv.rotation.z = Math.sin(this.time * 47) * .010 * smooth(.86, 1, o.T); cap.rotation.x = -.3 * Math.abs(Math.sin(this.time * 21)); if ((o.rT = (o.rT || 0) - dt) <= 0) { o.rT = .22; this.audio.play('simmer', vol); } if (Math.random() < dt * 14) this.vapour(spout, .8, .7); } else if (o.heat && Math.random() < dt * 4) this.vapour(spout, .4, .4);
        if (o.T >= 1 && !this.sf) { o.song = SONG; o.sT = 0; cap.rotation.x = -1.3; this.whistled(); }
      } }); o.reset.call(this);
  },
  knob(o) { const P = this.player; P.yaw = yawTo(P.pos, o.base); P.set('pick', 'pick', { fade: .1 }); this.audio.play('step', 1.6); this.audio.play('clink', .5); },
  vapour(p, k, up) { this.fx.fl.emit(k1.set(p.x + rand(-.05, .05), p.y, p.z), k2.set(rand(-.25, .25), rand(.6, 1.4) * up + .3, rand(.2, .9) * up), { life: rand(.9, 1.8), s0: .14 * k, s1: .62 * k, c: [.62, .68, .76], a: .26, drag: 1.3, grav: -.5, kind: 2, spin: .15 }); },
  /** Everybody looks round, and the sleepers wake. Nobody can hear anything else while it goes on. */
  whistled() {
    const P = this.player; let n = 0; for (const e of this.foes) { if (e.dead || !e.calm || e.st === 'hugged' || e.st === 'box' || dist(e.pos, V(...RING)) > 22 || Math.abs(e.pos.y - RING[1]) > 3) continue; if (e.st === 'doze') { e.wary = true; } k3.set(RING[0] + rand(-1.6, 1.6), RING[1], RING[2] + 2.7 + (n++ % 3) * .5); e.noise(k3, 1, true); }
    if (n && !this.sv.flags.tea) { this.sv.flags.tea = 1; this.hud.tip('Everyone looks at the kettle. Nobody hears you while it whistles', 4.5); }
  },
  mistTick(dt) { const m = this.mist; if (!m) return; if ((m.t -= dt) <= 0) { this.mist = null; return; } const k = Math.min(1, m.t / 2.5); for (let i = 0, n = dt * 60 * k + Math.random(); i < n - 1; i++) { const a = rand(6.283), r = Math.sqrt(Math.random()) * m.r; this.fx.fl.emit(k1.set(m.p.x + Math.sin(a) * r, m.p.y + rand(.1, .9), m.p.z + Math.cos(a) * r), k2.set(rand(-.2, .2), rand(.05, .3), rand(-.2, .2)), { life: rand(1.2, 2.2), s0: .5, s1: 1.25, c: [.60, .66, .74], a: .24 * k, drag: 1, grav: -.06, kind: 2, spin: .08 }); } },
  inMist(p) { const m = this.mist; return !!m && m.t > 1 && dist(m.p, p) < m.r && Math.abs(m.p.y - p.y) < 1.4; }
};
