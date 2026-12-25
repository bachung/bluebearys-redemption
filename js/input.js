// Keyboard + mouse, gamepad (PlayStation layout like the concept art) and touch, merged into one action state.
// Enter doubles as parry in play: Steam's desktop layout turns a controller into keyboard and mouse, and its A button sends Enter.
const KEYS = { KeyJ: 'light', KeyK: 'heavy', Space: 'dodge', ShiftLeft: 'dodge', KeyF: 'parry', KeyL: 'parry', Enter: 'parry', KeyQ: 'crush', KeyE: 'use', KeyG: 'sling', KeyB: 'armc', Digit4: 'twin', Digit5: 'snip', ControlLeft: 'crouch', KeyR: 'stance', KeyV: 'stance', KeyT: 'swap', Digit1: 'needle', Digit2: 'thimble', Digit3: 'ribbon', Tab: 'lock', KeyC: 'crouch', Escape: 'pause', KeyP: 'pause', KeyM: 'map' };
const MOUSE = { 0: 'light', 2: 'heavy', 1: 'lock' };
const PAD = { 2: 'light', 3: 'heavy', 1: 'dodge', 0: 'usep', 10: 'crouch', 4: 'parry', 5: 'rip', 7: 'crush', 11: 'lock', 9: 'pause', 6: 'stance', 8: 'swap', 14: 'needle', 12: 'thimble', 15: 'ribbon', 13: 'armc' };
const PAD_RAW = { 2: 'light', 3: 'heavy', 1: 'dodge', 0: 'usep', 9: 'crouch', 4: 'parry', 5: 'rip', 100: 'crush', 101: 'stance', 10: 'lock', 6: 'swap', 7: 'pause' };   // a pad the browser has not remapped (100 and 101 = right and left trigger axes)
export class Input {
  constructor(el) {
    this.el = el; this.down = {}; this.hit = []; this.mx = this.my = 0; this.lx = this.ly = this.rx = 0; this.device = matchMedia('(pointer:coarse)').matches ? 'touch' : 'kb'; this.pad = {}; this.keys = {}; this.touch = { x: 0, y: 0 }; this.lookT = 0; this.onDevice = () => { }; this.active = false; this.sens = 1; this.custom = {}; this.style = 'auto'; this.capture = null; this.padInfo = null; this.nav = []; this.arrows = this.wasd = this.mouse = false;
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); if (!e.repeat && !/^(Arrow|Meta|OS)/.test(e.code)) this.capture('k' + e.code); return; }
      const a = this.act('k' + e.code), arrow = e.code.startsWith('Arrow'), move = arrow || /^Key[WASD]$/.test(e.code); if (this.active && (a || move)) e.preventDefault(); if (e.repeat) return; this.keys[e.code] = 1;
      if (e.code === 'Enter' && !this.active) this.hit.push('start'); else if (a) { this.set('kb'); this.press(a); }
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
    this.lookT += dt; const k = this.keys; let x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), y = (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0); x += (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0); y += (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0); const turn = (k.KeyX ? 1 : 0) - (k.KeyZ ? 1 : 0); if (turn) { this.lx += turn * dt * 2.6; this.lookT = 0; }
    x += this.touch.x; y += this.touch.y; const gp = this.pick(); this.rx = 0;
    if (gp) {
      const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, gx = dz(gp.axes[0]), gy = dz(gp.axes[1]), six = this.padInfo.raw && gp.axes.length > 4, rx = dz(gp.axes[six ? 3 : 2] || 0), ry = dz(gp.axes[six ? 4 : 3] || 0); if (gx || gy || rx || ry) this.set('pad'); x += gx; y += gy; this.rx = rx; this.lx += rx * Math.abs(rx) * dt * 3.6 * this.sens; this.ly += ry * Math.abs(ry) * dt * 2.2 * this.sens; if (rx || ry) this.lookT = 0;
      const st = gp.buttons.map(b => b.pressed || b.value > .5); if (six) { st[100] = gp.axes[5] > .3; st[101] = gp.axes[2] > .3; }
      for (const i in st) { const d = st[i], a = this.act('g' + i); if (d && !this.pad[i]) { this.set('pad'); if (this.capture) this.capture('g' + i); else { if (a) this.press(a); this.nav.push(+i); if (+i === 0 || a === 'pause') this.hit.push('start'); } } else if (!d && this.pad[i] && a) this.release(a); this.pad[i] = d; }
      const sy = Math.abs(gx) > .6 || Math.abs(gy) > .6 ? (Math.abs(gx) > Math.abs(gy) ? (gx > 0 ? 15 : 14) : gy > 0 ? 13 : 12) : 0; if (sy && sy !== this.navS && !this.still) this.nav.push(sy); this.navS = sy;
    }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mx = x; this.my = y;
  }
  rumble(s, ms) { if (this.device !== 'pad') return; try { this.pick()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: s * .7 }); } catch { } }
  take() { const h = this.hit; this.hit = []; return h; }
  takeNav() { const h = this.nav; this.nav = []; return h; }
}
