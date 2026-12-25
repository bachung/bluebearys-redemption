// What the open world adds to the screen: prompts, what bears have noticed, the errand, the purse, and people talking.
import * as THREE from 'three';
import { clamp } from './util.js';
import { Hud, ICON } from './hud.js';
import { STANCE } from './game.js';
const $ = i => document.getElementById(i), v = new THREE.Vector3(), kb = k => `<kbd>${k}</kbd>`;
export const ARM = {
  katana: '<svg viewBox="0 0 24 24"><path d="M20.500 2.500L9 15l-1.500-1.500L19 2z"/><path d="M5.500 13.500l5 5M8 16l-4.500 4.500" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>',
  twin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M4 20L19 5M20 20L5 5"/><circle cx="20" cy="4" r="1.800" fill="currentColor"/><circle cx="4" cy="4" r="1.800" fill="currentColor"/></svg>',
  snip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8 15.500L17 3M16 15.500L7 3"/></svg>',
  sling: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M12 22v-8M12 14c-5 0-6-4-6-9M12 14c5 0 6-4 6-9M6 5c4 4 8 4 12 0"/></svg>'
};
export class Hud2 extends Hud {
  constructor(cam) { super(cam); this.eyes = []; const m = $('marks'); for (let i = 0; i < 10; i++) { const d = document.createElement('p'); d.className = 'eye'; d.innerHTML = '<svg viewBox="0 0 40 24"><path class="o" d="M2 12C9 2 31 2 38 12 31 22 9 22 2 12z"/><path class="f" d="M2 12C9 2 31 2 38 12 31 22 9 22 2 12z"/><circle cx="20" cy="12" r="4"/></svg><b></b>'; m.append(d); this.eyes.push(d); } }
  story(on) { document.body.classList.toggle('story', on); for (const i of ['ask', 'goal', 'purse', 'talk']) $(i).hidden = !on; if (!on) return; this.c = {}; }
  key(a) { if (document.body.classList.contains('touch')) { const b = document.querySelector(`#pad [data-act="${a}"] svg`); return b ? kb(b.outerHTML) : ''; } const L = this.L[a]; return L ? kb(L[0]) : ''; }
  arms(G) { this.G = G; const L = ['katana', 'twin', 'snip'].filter(a => G.owns(a)), e = $('arms'); e.innerHTML = L.length > 1 ? L.map(a => `<li data-a="${a}">${ARM[a]}</li>`).join('') + this.key('armc') : ''; this.arm(G.player.arm, G); this.purse(G.sv.btn, 0); }
  arm(a) { for (const e of $('arms').querySelectorAll('li')) e.classList.toggle('on', e.dataset.a === a); document.body.dataset.arm = a; }
  stance(s) { super.stance(s); if (this.G?.story) $('stance').classList.toggle('armed', !!STANCE[s].arm); }
  purse(n, add) { const e = $('purse').querySelector('b'); e.textContent = n; if (add) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
  gift(p, h, s, use) { const e = $('card'), n = this.cardN = (this.cardN || 0) + 1; $('banner').classList.remove('on'); clearTimeout(this.bt); e.dataset.s = 'gift'; const k = use === 'sling' ? (document.body.classList.contains('touch') ? `Hold ${this.key('sling')} to aim, let go to shoot` : `${/^Hold/.test(this.L.sling[0]) ? '' : 'Hold '}${this.key('sling')} to aim, ${this.key('light')} to shoot`) : use === 'arm' ? `${this.key('armc')} changes weapon` : ''; e.innerHTML = `<div><p>${p}</p><h2>${h}</h2><span>${s}</span>${k ? `<span class="k">${k}</span>` : ''}</div>`; e.classList.add('on'); clearTimeout(this.gt); this.gt = setTimeout(() => { if (this.cardN === n) e.classList.remove('on'); }, 5600); }
  card(s) { this.cardN = (this.cardN || 0) + 1; super.card(s); }
  bossName(n) { $('boss').querySelector('h2').textContent = n; }
  talk(n, s, c) { const e = $('talk'); e.classList.toggle('on', !!n); if (!n) return; e.dataset.c = c || ''; e.innerHTML = `<b>${n}</b><p>${s}</p><span>${this.key('use')}</span>`; }
  aim() { }
  hide() { }
  spotted() { const e = $('spot'); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  deny2() { const e = $('pips'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); }
  update(G, dt) {
    super.update(G, dt); if (!G.story) return; const P = G.player, W = innerWidth, H = innerHeight, proj = (p, y) => { v.set(p.x, p.y + y, p.z).project(this.cam); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.2 ? [(v.x * .5 + .5) * W, (-v.y * .5 + .5) * H] : null; };
    const k = G.state === 'play' ? G.ask : null, a = $('ask'), id = k ? (k.label + (k.e ? G.foes.indexOf(k.e) : '')) : ''; this.put('ask', () => { a.classList.toggle('on', !!k); if (k) { a.classList.toggle('mute', !!k.mute || (k.k === 'use' && !k.use)); a.innerHTML = (k.mute || (k.k === 'use' && !k.use) ? '' : this.key('use')) + `<span>${k.label}</span>`; } }, id); if (k) { const q = k.e ? proj(k.e.pos, .3) : k.at ? proj(k.at, 1.2) : [W / 2, H * .72], x = q ? clamp(q[0], 90, W - 90) : W / 2, y = q ? clamp(q[1], 90, H - 90) : H * .7; a.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-50%)`; }
    this.put('nov', x => document.body.classList.toggle('novice', x), !G.sv.flags.camp && G.foes.some(e => !e.dead && !e.calm)); this.put('aim2', x => document.body.classList.toggle('aim', x), P.st === 'aim'); this.put('hid2', x => document.body.classList.toggle('hid', x), !!P.cover && P.crK > .3); this.put('goal', s => { $('goal').querySelector('span').textContent = s; }, G.obj?.s || ''); const far = G.obj?.p ? Math.round(G.far || 0) : 0; this.put('far', s => { $('goal').querySelector('em').textContent = s ? s + ' paces' : ''; }, far > 12 ? Math.round(far / 5) * 5 : 0);
    this.put('pips', () => { $('pips').innerHTML = G.owns('sling') ? ARM.sling + Array.from({ length: P.pipM }, (_, i) => `<i class="${i < P.pips ? 'on' : ''}"></i>`).join('') : ''; }, G.owns('sling') ? P.pips + '/' + P.pipM : 'x'); this.put('low2', x => document.body.classList.toggle('sneak', x), P.crK > .5);
    let i = 0; for (const e of G.foes) { if (i >= 10) break; if (e.dead || !e.calm || e.st === 'box' || e.st === 'hugged') { if (!(e.st === 'spot' && !e.dead)) continue; } const w = e.st === 'spot' || e.aw >= 1, c = w ? 'hot' : e.st === 'curious' || e.st === 'search' ? 'cur' : e.st === 'doze' ? 'zz' : 'see'; const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z); if ((c === 'see' && e.aw < .03 && !(P.crK > .5 && d < 13)) || (c === 'zz' && d > 13)) continue; const q = d < 26 ? proj(e.pos, 1.28 * e.bear.scale) : null; if (!q) continue; const o = this.eyes[i++]; o.style.display = 'block'; o.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; if (o._c !== c) { o._c = c; o.className = 'eye ' + c; o.lastElementChild.textContent = { hot: '!', cur: '?', zz: 'z' }[c] || ''; } const f = Math.round(clamp(e.aw) * 20); if (o._f !== f) { o._f = f; o.style.setProperty('--f', (100 - f * 5) + '%'); } } for (; i < 10; i++) this.eyes[i].style.display = 'none';
  }
}
