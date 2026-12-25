// The map of the house: a picture of every room from above, with what you have found so far marked on it.
import { CAMPS, BOSSES, GOLD, STANDS, PALS, HOME } from './camps.js';
import { SPOTS } from './quiet.js';
const $ = i => document.getElementById(i), X0 = -83, Z0 = -67, W = 198, H = 138, X = x => ((x - X0) / W * 100).toFixed(2) + '%', Y = z => ((z - Z0) / H * 100).toFixed(2) + '%';
const ROOMS = [['The workshop', -9.4, -8.6, 9.4, 8.8], ['The toy shop', -29.9, 12.1, 29.9, 55.9], ['The laundry', -77.8, 10.1, -34.1, 49.9, 'west'], ['The garden', 34.2, -11.6, 109.8, 65.8, 'east'], ['The dollhouse', 50.2, -61.5, 93.8, -12.2, 'gate']];
const I = {
  you: '<svg viewBox="0 0 30 30"><circle cx="15" cy="17" r="9" fill="#3f8fe0" stroke="#fff" stroke-width="2.500"/><path d="M15 1l5 8H10z" fill="#fff"/></svg>', red: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500" fill="#c3242c" stroke="#fff3d6" stroke-width="2.500"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7" stroke="#fff3d6" stroke-width="2.500"/></svg>',
  kit: '<svg viewBox="0 0 24 24"><path d="M5 2v21" stroke="#fff3d6" stroke-width="3"/><path d="M6 3h15l-4 5 4 5H6z" fill="#2f7fd0" stroke="#fff3d6" stroke-width="1.500"/></svg>', goal: '<svg viewBox="0 0 24 24"><path d="M12 1l11 11-11 11L1 12z" fill="#f0b542" stroke="#3a2210" stroke-width="2"/></svg>',
  pal: '<svg viewBox="0 0 24 24"><path d="M12 21C3 14 1 9 2 6c1-5 8-6 10 0 2-6 9-5 10 0 1 3-1 8-10 15z" fill="#e8636f" stroke="#fff3d6" stroke-width="1.800"/></svg>', rib: '<svg viewBox="0 0 24 24"><path d="M3 20V4M21 20V4M3 6h18" stroke="#fff3d6" stroke-width="2.500"/><path d="M8 7v11M12 7v11M16 7v11" stroke="#e8a03c" stroke-width="2.800"/></svg>',
  sit: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="14" rx="10" ry="6" fill="#46699f" stroke="#fff3d6" stroke-width="2"/><path d="M4 13c5 3 11 3 16 0" stroke="#fff3d6" stroke-width="1.500" fill="none"/></svg>',
  box: '<svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="13" rx="2" fill="#7a4fa8" stroke="#fff3d6" stroke-width="2"/><path d="M9 16V10l6-1v6" fill="none" stroke="#fff3d6" stroke-width="1.800"/></svg>'
};
export class HouseMap {
  constructor({ G, close }) { this.G = G; $('mapBack').onclick = close; this.on = false; }
  show() {
    const g = this.G(), v = g.sv, P = g.player, b = $('mapPins'), side = (x, z) => { const r = ROOMS.find(r => x > r[1] && x < r[3] && z > r[2] && z < r[4]); return r && r[3] - x < 18 ? 'l' : ''; }, pin = (k, x, z, name, o = '') => `<i class="p ${k} ${o} ${name ? side(x, z) : ''}" style="left:${X(x)};top:${Y(z)}"${k === 'you' ? ` data-r="${(180 - P.yaw * 57.2958).toFixed(0)}"` : ''}>${I[k]}${name ? `<b>${name}</b>` : ''}</i>`; this.on = true; $('mapImg').src ||= 'assets/map.webp'; let h = '';
    for (const [n, x0, z0, x1, z1, f] of ROOMS) { const open = !f || v.flags[f], L = GOLD.map((q, i) => [q, i]).filter(([q]) => q[0] > x0 - 1 && q[0] < x1 + 1 && q[2] > z0 - 1 && q[2] < z1 + 1), got = L.filter(([, i]) => v.got['g' + i]).length; h += `<div class="r ${f || (n[4] === 't' ? 'shop' : '')} ${open ? '' : 'shut'}" style="left:${X(x0)};top:${Y(z0)};width:${((x1 - x0) / W * 100).toFixed(2)}%;height:${((z1 - z0) / H * 100).toFixed(2)}%"><span>${n}${open && L.length ? `<em>${got} of ${L.length} golden buttons</em>` : open ? '' : '<em>Tied shut</em>'}</span></div>`; }
    const open = (x, z) => x < -31 ? v.flags.west : z < -12.4 ? v.flags.gate : x > 31 ? v.flags.east : true;
    SPOTS.forEach((s, i) => { if (v.flags['qx' + i] || v.got['q' + i]) h += pin('sit', s.p[0], s.p[2], '', v.got['q' + i] ? 'done' : ''); }); STANDS.forEach((s, i) => { if (v.got['c' + i] || v.flags['sx' + i]) h += pin('rib', s[0], s[2], '', v.got['c' + i] ? 'done' : ''); }); if (v.flags.metbox || v.flags.box) h += pin('box', HOME.box[0], HOME.box[2], 'Music box'); for (const k of ['pip', 'dot']) if (v.flags['met' + k] || v.flags[k]) h += v.flags.dot && k === 'dot' ? '' : pin('pal', PALS[k].p[0], PALS[k].p[2], PALS[k].name);
    for (const k in CAMPS) { const c = CAMPS[k]; if (v.done[k]) h += pin('kit', c.rest[0], c.rest[2], c.name); else if (open(c.at[0], c.at[2])) h += pin('red', c.at[0], c.at[2], c.name); } for (const k in BOSSES) { const c = BOSSES[k]; if (!v.done[k] && v.done[c.need] && open(c.at[0], c.at[2])) h += pin('red', c.at[0], c.at[2], c.name, 'boss'); }
    if (g.obj?.p) h += pin('goal', g.obj.p.x, g.obj.p.z, ''); h += pin('you', P.pos.x, P.pos.z, ''); b.innerHTML = h; b.querySelector('.you svg').style.transform = `rotate(${b.querySelector('.you').dataset.r}deg)`;
    $('mapGoal').textContent = g.obj?.s || ''; $('map').hidden = false; const s = $('mapBox'); s.scrollLeft = (P.pos.x - X0) / W * s.scrollWidth - s.clientWidth / 2; s.scrollTop = (P.pos.z - Z0) / H * s.scrollHeight - s.clientHeight / 2; $('mapBack').focus({ preventScroll: true });
  }
  hide() { this.on = false; $('map').hidden = true; }
}
