// Keyboard + mouse, gamepad (PlayStation layout like the concept art) and touch, merged into one action state.
// Enter doubles as parry in play: Steam's desktop layout turns a controller into keyboard and mouse, and its A button sends Enter.
const KEYS = { KeyJ: 'light', KeyK: 'heavy', Space: 'jump', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyF: 'parry', KeyL: 'parry', Enter: 'parry', KeyQ: 'crush', KeyE: 'use', KeyG: 'sling', KeyH: 'yarn', KeyB: 'armc', Digit4: 'twin', Digit5: 'snip', Digit6: 'pin', ControlLeft: 'crouch', KeyR: 'stance', KeyV: 'yarn', KeyT: 'swap', Digit1: 'needle', Digit2: 'thimble', Digit3: 'ribbon', Tab: 'lock', KeyC: 'crouch', Escape: 'pause', KeyP: 'pause', KeyM: 'map' };
const DIR = { ArrowUp: 12, KeyW: 12, ArrowDown: 13, KeyS: 13, ArrowLeft: 14, KeyA: 14, ArrowRight: 15, KeyD: 15 };   // in menus
const MOUSE = { 0: 'light', 2: 'heavy', 1: 'lock', 3: 'yarn', 4: 'yarn' };
const PAD = { 2: 'light', 3: 'heavy', 1: 'dodge', 0: 'jump', 10: 'crouch', 4: 'parry', 5: 'yarn', 7: 'act', 11: 'lock', 9: 'pause', 6: 'stance', 8: 'swap', 14: 'needle', 12: 'thimble', 15: 'ribbon', 13: 'armc' };
const PAD_RAW = { 2: 'light', 3: 'heavy', 1: 'dodge', 0: 'jump', 9: 'crouch', 4: 'parry', 5: 'yarn', 100: 'act', 101: 'stance', 10: 'lock', 6: 'swap', 7: 'pause', 112: 'thimble', 113: 'armc', 114: 'needle', 115: 'ribbon' };   // a pad the browser has not remapped (100 and 101 = right and left trigger axes, 112 to 115 = D-pad axes)
export class Input {
  constructor(el) {
    this.el = el; this.down = {}; this.hit = []; this.mx = this.my = 0; this.lx = this.ly = this.rx = 0; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'kb'; this.pad = {}; this.keys = {}; this.touch = { x: 0, y: 0 }; this.lookT = 0; this.onDevice = () => { }; this.active = false; this.sens = 1; this.custom = {}; this.style = 'auto'; this.capture = this.held = null; this.scr = 0; this.padInfo = null; this.nav = []; this.arrows = this.wasd = this.mouse = false;
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); if (!e.repeat && !/^(Arrow|Meta|OS)/.test(e.code)) this.capture('k' + e.code); return; }
      const a = this.act('k' + e.code), arrow = e.code.startsWith('Arrow'), move = arrow || /^Key[WASD]$/.test(e.code); const dir = !this.active && !e.altKey && !e.ctrlKey && !e.metaKey && (arrow || !this.still) && DIR[e.code]; if (dir || (e.code === 'Enter' && !this.active) || (this.active && (a || move))) e.preventDefault(); if (dir) this.nav.push(dir + (e.repeat ? 64 : 0)); if (e.repeat) return; this.keys[e.code] = 1;
      if (e.code === 'Enter' && !this.active) this.nav.push(0); else if (a) { this.set('kb'); this.press(a); }
      if (move) { this.set('kb'); if (arrow) this.arrows = true; else this.wasd = true; this.guess(); } });
    addEventListener('keyup', e => { this.keys[e.code] = 0; const a = this.act('k' + e.code); if (a) this.release(a); });
    addEventListener('blur', () => { this.keys = {}; this.down = {}; this.touch.x = this.touch.y = 0; });
    el.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousedown', e => { if (this.capture && !e.target.closest?.('button')) { e.preventDefault(); this.capture('m' + e.button); } }); addEventListener('contextmenu', e => { if (this.capture) e.preventDefault(); });
    el.addEventListener('mousedown', e => { if (!this.active) return; this.set('kb'); this.mouse = true; this.guess(); this.lock(); const a = this.act('m' + e.button); if (a) { this.press(a); e.preventDefault(); } });
    el.addEventListener('wheel', e => { if (!this.active) return; const n = performance.now(); if (Math.abs(e.deltaY) < 4 || n - (this.whl || 0) < 260) return; this.whl = n; this.hit.push('stance'); }, { passive: true });
    addEventListener('mouseup', e => { const a = this.act('m' + e.button); if (a) this.release(a); });
    addEventListener('mousemove', e => { if (!this.active || this.device === 'touch') return; const m = v => Math.max(-90, Math.min(90, v)); this.lx += m(e.movementX) * .0024 * this.sens; this.ly += m(e.movementY) * .0018 * this.sens; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) this.lookT = 0; });
    // touch: left half is a floating stick, right half looks around
    let stick = null, look = null; const nub = this.nub = document.getElementById('stick');
    el.addEventListener('touchstart', e => { this.set('touch'); if (!this.active) return; for (const t of e.changedTouches) { if (t.clientX < innerWidth * .45 && !stick) { stick = { id: t.identifier, x: t.clientX, y: t.clientY }; nub.style.cssText = `display:block;left:${t.clientX}px;top:${t.clientY}px`; } else if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY }; } e.preventDefault(); }, { passive: false });
    el.addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (stick?.id === t.identifier) { let x = (t.clientX - stick.x) / 52, y = (t.clientY - stick.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.touch.x = x; this.touch.y = y; nub.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (look?.id === t.identifier) { this.lx += (t.clientX - look.x) * .0062 * this.sens; this.ly += (t.clientY - look.y) * .004 * this.sens; look.x = t.clientX; look.y = t.clientY; this.lookT = 0; } } e.preventDefault(); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (stick?.id === t.identifier) { stick = null; this.touch.x = this.touch.y = 0; nub.style.display = 'none'; nub.firstElementChild.style.transform = ''; } if (look?.id === t.identifier) look = null; } }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    for (const b of document.querySelectorAll('[data-act]')) { const a = b.dataset.act, on = e => { e.preventDefault(); this.press(a); b.classList.add('on'); }, off = () => { this.release(a); b.classList.remove('on'); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); }
  }
  lock() { if (this.device === 'touch' || document.pointerLockElement) return; try { const p = this.el.requestPointerLock?.(); p?.catch?.(() => { }); } catch { } }
  unlock() { try { document.exitPointerLock?.(); } catch { } }
  /** What a physical input does: 'kKeyF', 'm0' and 'g2' are key, mouse button and pad button. The player's own choices win. */
  act(id) { const c = this.custom[id]; if (c) return c; const n = id.slice(1); return id[0] === 'k' ? KEYS[n] : id[0] === 'm' ? MOUSE[n] : (this.padInfo?.raw ? PAD_RAW : PAD)[n]; }
  /** Which set of button names to show. */
  get glyphs() { if (this.device === 'touch') return 'touch'; if (this.style !== 'auto') return this.style; if (this.device === 'pad') return this.padInfo?.style || 'xbox'; return this.steamy ? 'desk' : 'kb'; }
  guess() { const s = this.arrows && this.mouse && !this.wasd; if (s !== !!this.steamy) { this.steamy = s; this.onDevice(this.device); } }   // arrows plus mouse and never WASD: almost surely Steam's desktop layout
  /** The pad that moved last, so an idle or duplicate device cannot shadow the one in your hands. */
  pick() {
    let list = []; try { list = [...(navigator.getGamepads?.() || [])].filter(g => g && g.connected && g.buttons.length > 3); this.padBlocked = false; } catch { this.padBlocked = true; }
    let best = null; for (const g of list) { const o = (this.seen ??= {})[g.index] ??= { t: 0, rest: [...g.axes] }; if (g.buttons.some(b => b.pressed) || g.axes.slice(0, 2).some((v, i) => Math.abs(v - o.rest[i]) > .3)) o.t = performance.now(); if (!best || o.t > this.seen[best.index].t) best = g; }
    if (best && best.id !== this.padInfo?.id) { const id = best.id; this.padInfo = { id, raw: best.mapping !== 'standard', style: /054c|dualshock|dualsense|playstation|wireless controller/i.test(id) ? 'ps' : /28de|valve|steam/i.test(id) ? 'steam' : 'xbox' }; this.onDevice(this.device); }
    return best;
  }
  set(d) { if (d !== this.device) { this.device = d; this.onDevice(d); } }
  press(a) { this.down[a] = 1; this.hit.push(a); }
  release(a) { this.down[a] = 0; }
  poll(dt) {
    this.lookT += dt; const k = this.keys; const calm = this.still; let x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), y = (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0); if (!calm) { x += (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0); y += (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); } const turn = (k.KeyX ? 1 : 0) - (k.KeyZ ? 1 : 0); if (turn) { this.lx += turn * dt * 2.6; this.lookT = 0; }
    x += this.touch.x; y += this.touch.y; const gp = this.pick(); this.rx = this.scr = this.scx = 0;
    if (gp) {
      const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, gx = dz(gp.axes[0]), gy = dz(gp.axes[1]), six = this.padInfo.raw && gp.axes.length > 4, rx = dz(gp.axes[six ? 3 : 2] || 0), ry = dz(gp.axes[six ? 4 : 3] || 0); if (gx || gy || rx || ry) this.set('pad'); x += gx; y += gy; this.rx = rx; this.scr = ry; this.scx = rx; this.lx += rx * Math.abs(rx) * dt * 3.6 * this.sens; this.ly += ry * Math.abs(ry) * dt * 2.2 * this.sens; if (rx || ry) this.lookT = 0;
      const st = gp.buttons.map(b => b.pressed || b.value > .5); if (six) { st[100] = gp.axes[5] > .3; st[101] = gp.axes[2] > .3; }
      if (this.padInfo.raw && gp.axes.length > 7) { const h = gp.axes[9], q = h === undefined ? -1 : Math.round((h + 1) * 3.5), o = q >= 0 && q < 8 && Math.abs(q / 3.5 - 1 - h) < .06 ? q : -1; st[112] = gp.axes[7] < -.5 || [7, 0, 1].includes(o); st[113] = gp.axes[7] > .5 || [3, 4, 5].includes(o); st[114] = gp.axes[6] < -.5 || [5, 6, 7].includes(o); st[115] = gp.axes[6] > .5 || [1, 2, 3].includes(o); }
      const now = performance.now(); for (const i in st) {
        const d = st[i], a = this.act('g' + i), n = +i > 111 ? +i - 100 : +i; if (d && !this.pad[i]) { this.set('pad'); if (this.capture) this.capT = { i, t: now }; else { if (a) this.press(a); if (n < 12 || n > 15) this.nav.push(n); } } else if (!d && this.pad[i]) { if (a) this.release(a); if (this.capT?.i === i) { const c = this.capture; this.capT = null; c?.('g' + i); } }
        else if (d && this.capT?.i === i && now - this.capT.t > 650) { this.capT = null; if (this.capture) this.held?.(n); } this.pad[i] = d;
      }
      // one step per push, then a steady repeat while it is held; whatever was held when the menu opened has to be let go first
      const D = i => st[i] || (this.padInfo.raw && st[i + 100]), ax = Math.abs(gx), ay = Math.abs(gy), th = this.navS ? .4 : .6; let w = D(12) ? 12 : D(13) ? 13 : D(14) ? 14 : D(15) ? 15 : this.still || Math.max(ax, ay) < th ? 0 : ax > ay ? (gx > 0 ? 15 : 14) : gy > 0 ? 13 : 12;
      if (this.active || this.capture) this.navW = !!w; else if (!w) this.navW = false; if (this.navW) w = 0; if (w && w !== this.navS) { this.nav.push(w); this.navT = .4; } else if (w && (this.navT -= dt) <= 0) { this.nav.push(w + 64); this.navT = .1; } this.navS = w;
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mx = x; this.my = y;
  }
  /** s: the heavy motor, w: the sharp one. */
  rumble(s, ms, w = s * .7) { const k = this.shakeK ?? 1; if (this.device !== 'pad' || k <= 0) return; const q = v => Math.max(0, Math.min(1, v * k)); try { this.pick()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: q(s), weakMagnitude: q(w) })?.catch?.(() => { }); } catch { } }
  take() { const h = this.hit; this.hit = []; return h; }
  takeNav() { const h = this.nav; this.nav = []; return h; }
}
