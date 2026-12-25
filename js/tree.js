// The sewing kit: spend buttons, choose patches, or go somewhere you have already been.
import { SKILLS, BRANCH, PATCHES } from './skills.js';
import { CAMPS, BOSSES } from './camps.js';
import { PAR, clock, ribbonsFor, ribbonsWon, spotOf } from './trials.js';
const $ = i => document.getElementById(i);
export class Sewing {
  /** api: { G(), close(), go(id) } */
  constructor(api) { this.a = api; this.tab = 0; const t = $('sewTabs'); ['Skills', 'Patches', 'Travel'].forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { this.tab = i; this.draw(); b.focus({ preventScroll: true }); }; t.append(b); }); $('sewBack').onclick = () => api.close(); }
  show(at) { this.at = at; this.tab = 0; $('sew').hidden = false; this.draw(); $('sewTabs').firstElementChild.focus({ preventScroll: true }); }
  hide() { $('sew').hidden = true; }
  draw(keep) {
    const G = this.a.G(), v = G.sv, box = $('sewBody'); $('sewBtn').textContent = v.btn; [...$('sewTabs').children].forEach((b, i) => b.setAttribute('aria-pressed', i === this.tab)); box.className = ['skl', 'pat', 'trv'][this.tab]; box.replaceChildren(); const note = $('sewNote'); note.textContent = ['Buttons come from freed bears and from golden buttons hidden around the house.', `Wear ${G.slots} at a time. Patches are hidden around the house.`, 'Sewing kits appear at every camp you take back. Each new ribbon is worth 4 buttons.'][this.tab];
    const add = (par, name, text, side, cls, dis, f, id) => { const b = document.createElement('button'); b.className = cls; b.dataset.id = id; b.setAttribute('aria-disabled', dis); b.innerHTML = `<strong></strong><em></em><span></span>`; b.children[0].textContent = name; b.children[1].textContent = side; b.children[2].textContent = text; b.onclick = () => { if (dis) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } f(); this.draw(id); }; par.append(b); };
    if (this.tab === 0) BRANCH.forEach((n, i) => { const c = document.createElement('section'), h = document.createElement('h3'); h.textContent = n; c.append(h); for (const k in SKILLS) { const s = SKILLS[k]; if (s.b !== i) continue; const own = v.up[k], lock = s.need && !v.up[s.need]; add(c, s.n, lock ? `Needs ${SKILLS[s.need].n}. ${s.s}` : s.s, own ? 'Sewn on' : s.c + ' buttons', own ? 'own' : lock ? 'lock' : v.btn >= s.c ? 'can' : '', own || lock || v.btn < s.c, () => G.buy(k), k); } box.append(c); });
    else if (this.tab === 1) for (const k in PATCHES) { const p = PATCHES[k], got = v.got['p:' + k], on = v.wear.includes(k); add(box, got ? p.n : 'Not found yet', got ? p.s : 'Somewhere out there.', got ? (on ? 'Wearing' : v.wear.length >= G.slots ? 'No room' : 'Wear') : '', on ? 'own' : got ? 'can' : 'lock', !got || (!on && v.wear.length >= G.slots), () => G.wear(k), k); const b = box.lastElementChild; b.style.setProperty('--c', got ? p.c : '#2b1c13'); }
    else for (const k of ['home', ...Object.keys(CAMPS)]) { const ok = k === 'home' || v.done[k], here = k === this.at; add(box, k === 'home' ? 'The workshop' : ok ? CAMPS[k].name : 'Still dyed', here ? 'You are here.' : ok ? 'Walk there in a blink.' : CAMPS[k].say + ' first.', here ? '' : ok ? 'Go' : '', here ? 'own' : ok ? 'can' : 'lock', !ok || here, () => this.a.go(k), k); }
    if (this.tab === 2) { const L = [...Object.keys(CAMPS), ...Object.keys(BOSSES)].filter(k => v.done[k]); if (L.length) { const h = document.createElement('h3'); h.textContent = 'Take it on again'; h.className = 'wide'; box.append(h); for (const k of L) { const R = ribbonsFor(k), n = ribbonsWon(v, k), has = v.rib[k] | 0; add(box, spotOf(k).name, R.map(r => (r[1] === 4 ? `under ${clock(PAR[k])}` : r[0].toLowerCase()) + (has & r[1] ? ' (won)' : '')).join(', ').replace(/^./, m => m.toUpperCase()), `${n} of ${R.length} ribbons`, n === R.length ? 'own' : 'can', false, () => this.a.again(k), 'r' + k); } } }
    if (keep) box.querySelector(`[data-id="${keep}"]`)?.focus({ preventScroll: true });
  }
}
