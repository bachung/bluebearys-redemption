// The solid world: boxes, ramps, cylinders and hills. Answers "what am I standing on", "what am I bumping into" and "can I see that".
import { clamp } from './util.js';
const CELL = 4, key = (i, j) => i * 4096 + j;
export const STEP = .5;            // walked up without a thought
export const CLIMB = 1.88;         // scrambled up with both paws
export class Field {
  constructor() { this.c = []; this.g = new Map(); this.hills = []; this.stamp = 0; this.water = []; this.deep = []; }
  put(o) {
    o.id = this.c.length; o.s = 0; o.off = false; this.c.push(o); const r = o.k === 2 ? o.r : Math.hypot(o.hx, o.hz), ex = o.k === 2 ? r : Math.abs(o.co * o.hx) + Math.abs(o.si * o.hz), ez = o.k === 2 ? r : Math.abs(o.si * o.hx) + Math.abs(o.co * o.hz);
    for (let i = Math.floor((o.x - ex - .6) / CELL); i <= Math.floor((o.x + ex + .6) / CELL); i++) for (let j = Math.floor((o.z - ez - .6) / CELL); j <= Math.floor((o.z + ez + .6) / CELL); j++) { const k = key(i + 2048, j + 2048); let a = this.g.get(k); if (!a) this.g.set(k, a = []); a.push(o); } return o;
  }
  /** Moves something that has already been put down. Only things that move often are worth this. */
  shift(o, x, z, yaw) {
    o.x = x; o.z = z; o.si = Math.sin(yaw); o.co = Math.cos(yaw); const ex = Math.abs(o.co * o.hx) + Math.abs(o.si * o.hz) + .6, ez = Math.abs(o.si * o.hx) + Math.abs(o.co * o.hz) + .6, a = Math.floor((x - ex) / CELL), b = Math.floor((x + ex) / CELL), c = Math.floor((z - ez) / CELL), d = Math.floor((z + ez) / CELL); if (o.cl && o.cl[0] === a && o.cl[1] === b && o.cl[2] === c && o.cl[3] === d) return;
    if (o.cl) { const [p, q, r, s] = o.cl; for (let i = p; i <= q; i++) for (let j = r; j <= s; j++) { const L = this.g.get(key(i + 2048, j + 2048)), k = L ? L.indexOf(o) : -1; if (k >= 0) L.splice(k, 1); } } else for (const L of this.g.values()) { const k = L.indexOf(o); if (k >= 0) L.splice(k, 1); }
    o.cl = [a, b, c, d]; for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const k = key(i + 2048, j + 2048); let L = this.g.get(k); if (!L) this.g.set(k, L = []); L.push(o); }
  }
  box(x, z, hx, hz, y0, y1, yaw = 0) { return this.put({ k: 0, x, z, hx, hz, si: Math.sin(yaw), co: Math.cos(yaw), y0, y1 }); }
  ramp(x, z, hx, hz, yaw, y0, ya, yb) { return this.put({ k: 1, x, z, hx, hz, si: Math.sin(yaw), co: Math.cos(yaw), y0, ya, yb, y1: Math.max(ya, yb) }); }
  /** bare: a wall all round, but nothing to stand on (the inside of a tree). */
  cyl(x, z, r, y0, y1, bare = 0) { return this.put({ k: 2, x, z, r, y0, y1, bare }); }
  /** Takes the packed list written by tools/build_world.py. */
  load(list) { for (const a of list) a[0] === 0 ? this.box(a[1], a[2], a[3], a[4], a[6], a[7], a[5]) : a[0] === 1 ? this.ramp(...a.slice(1)) : this.cyl(...a.slice(1)); }
  near(x, z) { return this.g.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL) + 2048)) || NONE; }
  /** Height of the hills at a point, or -Infinity where there are none. */
  hill(x, z) {
    for (const t of this.hills) { const a = (x - t.x0) / t.step, b = (z - t.z0) / t.step; if (a < 0 || b < 0 || a > t.nx - 1 || b > t.nz - 1) continue; const i = Math.min(t.nx - 2, a | 0), j = Math.min(t.nz - 2, b | 0), f = a - i, g = b - j, h = t.h, n = t.nx, q = j * n + i; return (h[q] * (1 - f) + h[q + 1] * f) * (1 - g) + (h[q + n] * (1 - f) + h[q + n + 1] * f) * g; }
    return -Infinity;
  }
  /** The top of a collider at a point, or null when the point is outside it. */
  top(o, x, z, grow = 0) {
    const dx = x - o.x, dz = z - o.z; if (o.k === 2) return dx * dx + dz * dz <= (o.r + grow) ** 2 ? o.y1 : null; const lx = dx * o.co - dz * o.si, lz = dx * o.si + dz * o.co; if (Math.abs(lx) > o.hx + grow || Math.abs(lz) > o.hz + grow) return null;
    return o.k ? o.ya + (o.yb - o.ya) * clamp((lz + o.hz) / (2 * o.hz)) : o.y1;
  }
  /** Highest surface under (x, z) that is no higher than y. */
  ground(x, z, y, grow = 0) { let b = this.hill(x, z); if (b > y + 1.2) b = -Infinity; for (const o of this.near(x, z)) { if (o.off || o.bare || o.y0 > y) continue; const t = this.top(o, x, z, grow); if (t !== null && t <= y && t > b) b = t; } return b; }
  /** Underside of whatever hangs over a point. */
  roof(x, z, y) { let b = Infinity; for (const o of this.near(x, z)) if (!o.off && o.y0 >= y && o.y0 < b && this.top(o, x, z) !== null) b = o.y0; return b; }
  /** Pushes a circle out of everything between feet and head. Returns the last thing it touched. */
  push(p, r, feet, head) {
    let hit = null; for (let n = 0; n < 3; n++) {
      let any = false; for (const o of this.near(p.x, p.z)) {
        if (o.off || o.y0 >= head || o.y1 <= feet) continue; const dx = p.x - o.x, dz = p.z - o.z;
        if (o.k === 2) { const d = Math.hypot(dx, dz), m = o.r + r; if (d < m) { if (d < 1e-4) p.x += m; else { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } hit = o; any = true; } continue; }
        const lx = dx * o.co - dz * o.si, lz = dx * o.si + dz * o.co, cx = clamp(lx, -o.hx, o.hx), cz = clamp(lz, -o.hz, o.hz); if (o.k === 1 && this.top(o, o.x + cx * o.co + cz * o.si, o.z - cx * o.si + cz * o.co, .02) <= feet) continue; let ex = lx - cx, ez = lz - cz; const d = Math.hypot(ex, ez); if (d >= r) continue; let nx, nz;
        if (d > 1e-5) { nx = cx + ex / d * r; nz = cz + ez / d * r; } else { const px = o.hx - Math.abs(lx), pz = o.hz - Math.abs(lz); if (px < pz) { nx = Math.sign(lx || 1) * (o.hx + r); nz = lz; } else { nx = lx; nz = Math.sign(lz || 1) * (o.hz + r); } }
        p.x = o.x + nx * o.co + nz * o.si; p.z = o.z - nx * o.si + nz * o.co; hit = o; any = true;
      } if (!any) break;
    } return hit;
  }
  /** Distance along a ray before it meets something solid, up to L. */
  ray(ox, oy, oz, dx, dy, dz, L, pad = 0) {
    if (!(L < 900)) return 0;   // somebody is nowhere at all: do not go looking for them
    let best = L; const st = ++this.stamp, x1 = ox + dx * L, z1 = oz + dz * L, i0 = Math.floor((Math.min(ox, x1) - pad) / CELL), i1 = Math.floor((Math.max(ox, x1) + pad) / CELL), j0 = Math.floor((Math.min(oz, z1) - pad) / CELL), j1 = Math.floor((Math.max(oz, z1) + pad) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const a = this.g.get(key(i + 2048, j + 2048)); if (a) for (const o of a) {
      if (o.s === st || o.off) continue; o.s = st; const X = ox - o.x, Z = oz - o.z; let t0 = 0, t1 = best;
      if (o.k === 2) { const R = o.r + pad, A = dx * dx + dz * dz, B = X * dx + Z * dz, C = X * X + Z * Z - R * R; if (A < 1e-9) { if (C > 0) continue; } else { const q = B * B - A * C; if (q < 0) continue; const s = Math.sqrt(q); t0 = Math.max(t0, (-B - s) / A); t1 = Math.min(t1, (-B + s) / A); } }
      else { const lx = X * o.co - Z * o.si, lz = X * o.si + Z * o.co, ex = dx * o.co - dz * o.si, ez = dx * o.si + dz * o.co; let bad = false; for (const [q, e, h] of [[lx, ex, o.hx + pad], [lz, ez, o.hz + pad]]) { if (Math.abs(e) < 1e-7) { if (Math.abs(q) > h) bad = true; } else { let a = (-h - q) / e, b = (h - q) / e; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); } } if (bad) continue; }
      if (t0 > t1) continue; const lo = o.y0 - pad, hi = o.y1 + pad; if (o.k === 1) { for (let t = t0; t <= t1; t += .2) { const y = oy + dy * t, T = this.top(o, ox + dx * t, oz + dz * t, pad + .01); if (T !== null && y < T + pad && y > T - .3 - pad) { t0 = t; best = Math.min(best, t0); break; } } continue; }
      if (Math.abs(dy) < 1e-7) { if (oy < lo || oy > hi) continue; } else { let a = (lo - oy) / dy, b = (hi - oy) / dy; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) continue; }
      if (t0 < best) best = Math.max(0, t0);
    } }
    if (this.hills.length) for (let t = .3; t < best; t += .35) if (oy + dy * t < this.hill(ox + dx * t, oz + dz * t) + pad) { best = t; break; }
    return best;
  }
  sees(a, ay, b, by) { const dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 1; return this.ray(a.x, ay, a.z, dx / L, dy / L, dz / L, L) >= L - .02; }
  /** The place somebody has just sunk into, or null. deep: { x0, x1, z0, z1, y, kind } */
  sunk(x, z, y) { for (const w of this.deep) if (y < w.y && x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) return w; return null; }
  map() { const n = 72 * 72; return { d: new Uint16Array(n), y: new Float32Array(n), q: new Int32Array(n) }; }
  /** Fills a small map around a point with the way to get there, climbing only what a bear can walk up. */
  flow(p, y, own) {
    const N = 72, s = .5, F = own || (this.f ??= this.map()), x0 = p.x - N * s / 2, z0 = p.z - N * s / 2; F.x0 = x0; F.z0 = z0; F.d.fill(65535); const c = (N / 2) * N + N / 2; F.d[c] = 0; F.y[c] = y; let h = 0, t = 0; F.q[t++] = c;
    while (h < t) { const k = F.q[h++], i = k % N, j = k / N | 0, d = F.d[k]; for (let m = 0; m < 8; m++) { const a = i + DX[m], b = j + DZ[m]; if (a < 0 || b < 0 || a >= N || b >= N) continue; const n = b * N + a; if (F.d[n] !== 65535) continue; const X = x0 + a * s, Z = z0 + b * s, g = this.ground(X, Z, F.y[k] + STEP); if (g < F.y[k] - STEP || g === -Infinity || this.solid(X, Z, .3, g + STEP + .02, g + 1)) continue; if (m > 3) { const e = F.d[j * N + a], f = F.d[b * N + i]; if (e === 65535 && f === 65535) continue; } F.d[n] = d + (m > 3 ? 3 : 2); F.y[n] = g; F.q[t++] = n; } }
    F.N = N; F.s = s; return F;
  }
  solid(x, z, r, y0, y1) { for (const o of this.near(x, z)) if (!o.off && o.y0 < y1 && o.y1 > y0) { const t = this.top(o, x, z, r); if (t !== null && t > y0) return true; } return false; }
  /** Direction to walk from p along the last flow map, or null. */
  way(p, out, F = this.f) { if (!F || F.N === undefined) return null; const i = Math.round((p.x - F.x0) / F.s), j = Math.round((p.z - F.z0) / F.s); if (i < 1 || j < 1 || i >= F.N - 1 || j >= F.N - 1) return null; let b = F.d[j * F.N + i], q = -1; for (let m = 0; m < 8; m++) { const n = (j + DZ[m]) * F.N + i + DX[m]; if (F.d[n] < b) { b = F.d[n]; q = m; } } if (q < 0) return null; const x = F.x0 + (i + DX[q]) * F.s - p.x, z = F.z0 + (j + DZ[q]) * F.s - p.z, l = Math.hypot(x, z) || 1; out.x = x / l; out.z = z / l; return out; }
  wet(x, z, y) { for (const w of this.water) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1 && y < w.y + .02) return w.y - y; return 0; }
}
const NONE = [], DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
