import * as THREE from 'three';
/** Raises a copied position by a height above whatever ground it stands on. */
THREE.Vector3.prototype.lift = function (h) { this.y += h; return this; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
/** Critically tunable spring, used for ears, tails, squash and camera kick. */
export class Spring {
  constructor(k = 120, d = 10, x = 0) { this.k = k; this.d = d; this.x = x; this.v = 0; this.t = x; }
  step(dt) {
    const n = Math.ceil(dt / 0.012);
    for (let i = 0; i < n; i++) { this.v += (-(this.x - this.t) * this.k - this.v * this.d) * dt / n; this.x += this.v * dt / n; }
    return this.x;
  }
}
/** Reads the mesh container written by tools/packbin.py. */
export function parseBin(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n, geo = {};
  const T = { f32: [Float32Array, 0], i8n: [Int8Array, 1], u8: [Uint8Array, 0], u8n: [Uint8Array, 1], u16n: [Uint16Array, 1], u16: [Uint16Array, 0], u32: [Uint32Array, 0], q16: [Uint16Array, 0] };
  for (const p of head.parts) {
    const g = new THREE.BufferGeometry();
    for (const [k, [ty, size, off, count, lo, st]] of Object.entries(p.attrs)) {
      const [C, norm] = T[ty]; let a = new C(buf, base + off, count);
      if (ty === 'q16') a = Float32Array.from(a, (v, i) => lo[i % size] + v * st[i % size]);
      if (k === 'index') g.setIndex(new THREE.BufferAttribute(a, 1));
      else g.setAttribute(k, new THREE.BufferAttribute(a, size, !!norm));
    }
    geo[p.name] = g; g.userData = p;
  }
  return { head, geo };
}
/** Tileable cellular noise: r = distance to the strand centre, g = strand random, b = soft value noise. */
export function strandNoise(N = 64, cells = 12) {
  const data = new Uint8Array(N * N * N * 4), pts = new Float32Array(cells ** 3 * 4), M = cells;
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < pts.length; i++) pts[i] = r();
  const vn = 8, val = new Float32Array(vn ** 3).map(r), id = (x, y, z) => ((x % vn + vn) % vn) + vn * (((y % vn + vn) % vn) + vn * ((z % vn + vn) % vn));
  for (let z = 0, o = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, o += 4) {
    const X = (x + .5) / N * M, Y = (y + .5) / N * M, Z = (z + .5) / N * M, cx = X | 0, cy = Y | 0, cz = Z | 0; let best = 9, g = 0;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const q = 4 * (((cx + i + M) % M) + M * (((cy + j + M) % M) + M * ((cz + k + M) % M))), dx = cx + i + pts[q] - X, dy = cy + j + pts[q + 1] - Y, dz = cz + k + pts[q + 2] - Z, d = dx * dx + dy * dy + dz * dz;
      if (d < best) { best = d; g = pts[q + 3]; }
    }
    const u = (x + .5) / N * vn, v = (y + .5) / N * vn, w = (z + .5) / N * vn, a = Math.floor(u), b = Math.floor(v), c = Math.floor(w), f = t => t * t * (3 - 2 * t), fu = f(u - a), fv = f(v - b), fw = f(w - c);
    const L = (k) => lerp(lerp(val[id(a, b, k)], val[id(a + 1, b, k)], fu), lerp(val[id(a, b + 1, k)], val[id(a + 1, b + 1, k)], fu), fv);
    data[o] = Math.min(1, Math.sqrt(best)) * 255; data[o + 1] = g * 255; data[o + 2] = lerp(L(c), L(c + 1), fw) * 255; data[o + 3] = 255;
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; t.unpackAlignment = 1;
  return t;
}
/** Binary assets travel as base64 text, because plain binary files are not served to public-link visitors. */
export function fromBase64(parts) {
  let n = 0; for (const p of parts) n += p.length; const all = new Uint8Array(n); n = 0; for (const p of parts) { all.set(p, n); n += p.length; }
  const T = new Uint8Array(256); 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c, i) => { T[c.charCodeAt(0)] = i; });
  while (n && (all[n - 1] === 10 || all[n - 1] === 13)) n--; const pad = all[n - 1] === 61 ? (all[n - 2] === 61 ? 2 : 1) : 0, out = new Uint8Array(n / 4 * 3 - pad);
  for (let i = 0, o = 0; i < n; i += 4) { const v = T[all[i]] << 18 | T[all[i + 1]] << 12 | T[all[i + 2]] << 6 | T[all[i + 3]]; out[o++] = v >> 16; out[o++] = v >> 8; out[o++] = v; }
  return out.buffer;
}
/** Undoes tools/squeeze.py: unzip, put the bytes back in order, then add the steps up again. Anything else passes straight through. */
export async function unpack(buf) {
  const h = new Uint8Array(buf, 0, 4); if (h[0] !== 66 || h[1] !== 66 || h[2] !== 90 || h[3] !== 49) return buf;
  const raw = await new Response(new Blob([new Uint8Array(buf, 4)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))), base = 4 + n;
  const W = { f32: 4, i8n: 1, u8: 1, u8n: 1, u16n: 2, u16: 2, u32: 4, q16: 2 };
  for (const p of head.parts) for (const k in p.attrs) {
    const [ty, size, off, count] = p.attrs[k], w = W[ty], s = k === 'index' ? 1 : Math.max(1, size | 0), m = Math.floor(count / s) * s, q = m / s, B = new Uint8Array(raw, base + off, w * count), A = w === 1 ? B.slice() : w === 2 ? new Uint16Array(count) : new Uint32Array(count);
    if (w === 2) for (let i = 0; i < count; i++) A[i] = B[i] | B[count + i] << 8; else if (w === 4) for (let i = 0; i < count; i++) A[i] = B[i] | B[count + i] << 8 | B[2 * count + i] << 16 | B[3 * count + i] << 24;
    const O = w === 1 ? B : w === 2 ? new Uint16Array(raw, base + off, count) : new Uint32Array(raw, base + off, count);
    for (let c = 0; c < s; c++) { let v = 0; for (let i = 0, a = c * q, o = c; i < q; i++, a++, o += s) { const d = A[a]; v += (d >>> 1) ^ -(d & 1); O[o] = v; } }
    for (let i = m; i < count; i++) { const d = A[i]; O[i] = (i >= s ? O[i - s] : 0) + ((d >>> 1) ^ -(d & 1)); }
  }
  return raw;
}
/** Leaves some triangles out of a baked mesh while something that moves stands in for them. Several things can lift parts out of the same mesh, so each keeps its own list. `out` holds the first corner of each triangle. */
export function lift(g, key, out, on) {
  const u = g.userData.lift ??= { full: g.index, by: new Map() }; if (on) u.by.set(key, out); else u.by.delete(key);
  if (!u.by.size) return g.setIndex(u.full); const a = u.full.array, no = new Set(); for (const L of u.by.values()) for (const i of L) no.add(i);
  const k = new Uint32Array(a.length - no.size * 3); let n = 0; for (let i = 0; i < a.length; i += 3) if (!no.has(i)) { k[n++] = a[i]; k[n++] = a[i + 1]; k[n++] = a[i + 2]; } return g.setIndex(new THREE.BufferAttribute(k, 1));
}
