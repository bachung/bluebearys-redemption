// Menus from a controller or the keyboard: move to what lies that way, press it, change it, go back.
// Directions: 12 up, 13 down, 14 left, 15 right (a held repeat adds 64). 0 presses, 1 goes back, 4 and 5 are the bumpers.
const root = document.documentElement, shown = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', gap = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1);
/** The area a control takes up on screen: its whole row when it sits in a label. */
const area = e => (e.type === 'radio' ? e.closest('fieldset') : e.tagName !== 'BUTTON' && e.closest('label') || e).getBoundingClientRect();
export class Menus {
  /** screens: topmost first, each { el, open(), back?(), scroll?, list?, tabs?, first?(), also?: actions that go back, quiet?: no hint } */
  constructor(input, screens, name) {
    this.input = input; this.S = screens; this.name = name; this.top = null; this.mem = new Map(); this.clickT = -1e4; this.bar = document.createElement('p'); this.bar.id = 'navHint'; this.bar.hidden = true; document.body.append(this.bar);
    const off = () => { root.classList.remove('nav'); this.hint(); }; let m = 0; addEventListener('mousemove', e => { m = m * .8 + Math.abs(e.movementX) + Math.abs(e.movementY); if (m > 24) { m = 0; off(); } }); addEventListener('pointerdown', () => { this.clickT = performance.now(); off(); }, true); addEventListener('touchstart', off, { passive: true });
  }
  forget(el) { this.mem.delete(el); }
  items(s = this.top) { return [...s.el.querySelectorAll('button,select,input')].filter(e => !e.disabled && !(e.type === 'radio' && !e.checked) && shown(e)); }
  focus(e) { if (!e) return; e.focus({ preventScroll: true }); (e.closest('label') || e).scrollIntoView({ block: 'nearest' }); if (this.top) this.mem.set(this.top.el, e); }
  /** Puts the highlight where it was, or on the first thing. */
  home() { const s = this.top, L = this.items(), m = this.mem.get(s.el); this.focus(L.includes(m) ? m : s.first && L.includes(s.first()) ? s.first() : L[0]); }
  tick(dt) {
    const I = this.input, N = I.takeNav(), s = this.S.find(s => s.open()) || null, pad = I.device === 'pad'; if (s !== this.top) { this.top = s; if (s && !s.hold?.()) { if ((pad || (I.device === 'kb' && performance.now() - this.clickT > 600)) && !s.title) root.classList.add('nav'); if (!s.title && !s.el.contains(document.activeElement) || this.mem.has(s.el)) this.home(); } this.hint(); }
    if (!s || s.hold?.()) return; const r = s.scroll && document.getElementById(s.scroll); if (r && I.scr) r.scrollTop += I.scr * Math.abs(I.scr) * dt * 1500; if (r && s.pan && I.scx) r.scrollLeft += I.scx * Math.abs(I.scx) * dt * 1500;
    for (const n of N) { const b = n & 63, was = root.classList.contains('nav'); root.classList.add('nav'); if (!was) this.hint(); this.key(b, n > 63, s); if (this.S.find(s => s.open()) !== s) return; }
  }
  key(b, rep, s) {
    const L = this.items(), f = L.includes(document.activeElement) ? document.activeElement : null, act = this.input.act('g' + b);
    if (b >= 12 && b <= 15) { if (!f) return this.home(); if (b > 13 && this.adjust(f, b === 15 ? 1 : -1, rep)) return; return this.move(f, L, b, rep, s); }
    if (rep) return; if (b === 0 || (s.title && act === 'pause')) { if (!f) return s.title ? s.first().click() : this.home(); this.mem.set(s.el, f); return this.press(f); }
    if (b === 1 || act === 'pause' || s.also?.includes(act)) return s.back?.();
    if ((b === 4 || b === 5) && s.tabs) { const T = [...document.getElementById(s.tabs).children], i = T.findIndex(t => t.getAttribute('aria-pressed') === 'true'), t = T[(i + (b === 5 ? 1 : -1) + T.length) % T.length]; t.click(); this.focus(t); }
  }
  press(e) { if (e.tagName === 'SELECT') { this.pick(e, (e.selectedIndex + 1) % e.options.length); } else if (e.type !== 'range') { if (e.type === 'radio') this.adjust(e, 0); else e.click(); } }
  pick(e, i) { if (i === e.selectedIndex) return; e.selectedIndex = i; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }
  /** Left and right change a setting instead of leaving it. */
  adjust(e, d, rep) {
    if (e.tagName === 'SELECT') { if (!rep) this.pick(e, Math.max(0, Math.min(e.options.length - 1, e.selectedIndex + d))); return true; }
    if (e.type === 'range') { const v = e.value; d > 0 ? e.stepUp() : e.stepDown(); if (e.value !== v) { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
    if (e.type === 'checkbox') { if (e.checked !== d > 0) e.click(); return true; }
    if (e.type === 'radio') { const R = [...document.getElementsByName(e.name)], i = R.indexOf(e), n = R[d ? Math.max(0, Math.min(R.length - 1, i + d)) : (i + 1) % R.length]; if (n !== e) { n.click(); this.focus(n); } return true; }
    return false;
  }
  move(f, L, b, rep, s) {
    const up = b === 12, down = b === 13, vert = up || down, sc = s.scroll && document.getElementById(s.scroll), P = s.list && document.getElementById(s.list), inP = P?.contains(f), roll = d => { if (!sc) return false; const t = sc.scrollTop; sc.scrollTop += d; return Math.abs(sc.scrollTop - t) > 1; };
    if (s.pan && sc) { sc.scrollTop += (down - up) * 70; sc.scrollLeft += ((b === 15) - (b === 14)) * 70; return; }
    let r = area(f); if (sc?.contains(f)) { const v = sc.getBoundingClientRect(); if (r.bottom < v.top + 4 || r.top > v.bottom - 4) { const e = L.find(e => { const q = area(e); return sc.contains(e) && q.top >= v.top - 4 && q.bottom <= v.bottom + 4; }); if (e) return this.focus(e); } }   // scrolled away with the stick: carry on from what is in view
    const own = inP ? L.filter(e => P.contains(e)) : null; if (own && vert) { const n = own[own.indexOf(f) + (down ? 1 : -1)]; if (n) return this.focus(n); } if (inP) r = P.getBoundingClientRect();
    let best = null, m = Infinity; for (const e of L) {   // a list of settings counts as one block, entered at its near end
      if (e === f || (inP && P.contains(e))) continue; const list = P?.contains(e); if (list && e !== (down ? L.find(x => P.contains(x)) : L.findLast(x => P.contains(x)))) continue; const q = list ? P.getBoundingClientRect() : area(e);
      const ahead = down ? q.top - r.bottom : up ? r.top - q.bottom : b === 15 ? q.left - r.right : r.left - q.right; if (ahead < -8) continue; const side = vert ? gap(r.left, r.right, q.left, q.right) : gap(r.top, r.bottom, q.top, q.bottom), mid = vert && q.left >= r.left - 2 && q.right <= r.right + 2 ? 0 : vert ? Math.abs((r.left + r.right - q.left - q.right) / 2) : Math.abs((r.top + r.bottom - q.top - q.bottom) / 2), v = Math.max(0, ahead) + mid * .2 + (side > 0 ? 4000 + side * 2 : 0); if (v < m - .5) { m = v; best = e; }
    }
    if (!vert && m >= 4000) { const row = f.closest('.row,#begin,#photo div'), R = row ? L.filter(e => row.contains(e) && e.tagName === 'BUTTON') : [], n = R[R.indexOf(f) + (b === 15 ? 1 : -1)]; if (n) best = n; else if (row) return; }   // off the end of a line: on to the next one
    if (best) return this.focus(best); if (!vert || roll(down ? 130 : -9999) || rep) return; this.focus(down ? L[0] : L[L.length - 1]);
  }
  /** What the buttons do here, along the bottom. */
  hint() {
    const s = this.top, I = this.input, S = I.glyphs, desk = S === 'desk', on = !!s && !s.quiet && root.classList.contains('nav') && (I.device === 'pad' || desk); this.bar.hidden = !on; if (!on) return; const k = i => `<kbd>${desk ? { 0: 'A', 1: 'B' }[i] : this.name('g' + i, S)}</kbd>`, H = s.hold?.() ? [] : [[k(0), 'Select'], ...(s.back ? [[k(1), 'Back']] : []), ...(s.tabs && !desk ? [[k(4) + k(5), 'Tabs']] : []), ...(s.scroll && !desk ? [['<kbd>Right stick</kbd>', 'Scroll']] : [])];
    this.bar.innerHTML = H.map(([a, b]) => `<span>${a}${b}</span>`).join(''); this.bar.hidden = !H.length;
  }
}
