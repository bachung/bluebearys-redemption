// Paints the artwork on Nana's toys: one sheet for colour, one for what the paint does (red: takes the toy's own colour, green: how rough, blue: how high it stands).
// Runs in a browser page. Every picture is a stack of layers, and each layer chips, fades and stands proud in its own way.
export const W = 4096, H = 2048, TILES = {}, LIST = [];
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
let wood = null; export const setWood = d => { wood = d; };
/** Soft noise that never repeats inside a tile. */
export function noise(w, h, f, seed, oct = 4) {
  const o = new Float32Array(w * h); let amp = 1, sum = 0; for (let k = 0; k < oct; k++, f *= 2.03, amp *= .5) {
    sum += amp; const nx = Math.ceil(f) + 2, ny = Math.ceil(f * h / w) + 2, g = new Float32Array(nx * ny); let s = (seed * 7919 + k * 104729) >>> 0; for (let i = 0; i < g.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 374761393 >>> 0; g[i] = (s >>> 8) / 16777216; }
    for (let y = 0; y < h; y++) { const v = y / w * f, j = v | 0, b = v - j, B = b * b * (3 - 2 * b); for (let x = 0; x < w; x++) { const u = x / w * f, i = u | 0, a = u - i, A = a * a * (3 - 2 * a), q = j * nx + i; o[y * w + x] += amp * ((g[q] * (1 - A) + g[q + 1] * A) * (1 - B) + (g[q + nx] * (1 - A) + g[q + nx + 1] * A) * B); } }
  }
  for (let i = 0; i < o.length; i++) o[i] /= sum; return o;
}
/** Books a place on the sheet. d(c): the layers, painted in a square of w by h where the short side is 1. */
export const tile = (name, x, y, w, h, o) => { TILES[name] = [x, y, w, h]; LIST.push({ name, x, y, w, h, ...o }); };
const blur = (a, w, h, r) => { const t = new Float32Array(a.length), o = new Float32Array(a.length), n = r * 2 + 1; for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { t[y * w + x] = s / n; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / n; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } } return o; };
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
/** Paints one tile and hands back its two pictures. */
export function render(t, idx) {
  const { w, h } = t, n = w * h, R = new Float32Array(n * 3), T = new Float32Array(n).fill(t.tint || 0), G = new Float32Array(n).fill(t.rough ?? .6), Z = new Float32Array(n), sd = idx * 13 + 5, S = Math.min(w, h);
  const fine = noise(w, h, 90 * w / S, sd, 2), mid = noise(w, h, 9 * w / S, sd + 1, 5), big = noise(w, h, 2.2 * w / S, sd + 2, 3), base = hex(t.base || '#dcb27c');
  if (t.wood) { const [ww, wh, wd] = wood, off = (idx * 211) % 500, k = t.wood; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let u = (t.turn ? y : x) * k + off | 0, v = (t.turn ? x : y) * k + off * 2 | 0; u %= ww; v %= wh; const q = (v * ww + u) * 4, i = y * w + x, l = (wd[q] * .4 + wd[q + 1] * .45 + wd[q + 2] * .15) / 128; for (let c = 0; c < 3; c++) R[i * 3 + c] = base[c] * (.50 + .42 * l) * (.93 + .14 * big[i]); Z[i] = (l - 1) * .10; } }
  else for (let i = 0; i < n; i++) { const k = 1 + (big[i] - .5) * (t.vary ?? .16) + (fine[i] - .5) * (t.grain ?? .06); for (let c = 0; c < 3; c++) R[i * 3 + c] = base[c] * k; Z[i] = (fine[i] - .5) * .04; }
  const rim = i => { const x = i % w, y = i / w | 0; return Math.min(x, y, w - 1 - x, h - 1 - y) / S; };
  t.layers.forEach((L, li) => {
    const cv = new OffscreenCanvas(w, h), c = cv.getContext('2d', { willReadFrequently: true }); c.scale(S, S); c.lineJoin = c.lineCap = 'round'; L.d(c, w / S, h / S); const D = c.getImageData(0, 0, w, h).data, A = new Float32Array(n), st = noise(w, h, 15 * w / S, sd + 31 + li, 4), brush = L.brush === 0 ? null : noise(w, h, 3 * w / S, sd + 50 + li, 2), chip = L.chip ?? .25;
    for (let i = 0; i < n; i++) { let a = D[i * 4 + 3] / 255; if (!a) continue; if (chip) { const e = 1 - step(0, .10, rim(i)), th = .15 + chip * .15 + e * chip * .34; a *= step(th - .012, th + .012, st[i] + (fine[i] - .5) * .05); } A[i] = a; }
    const s1 = blur(A, w, h, Math.max(1, S / 200 | 0)), s2 = blur(A, w, h, Math.max(2, S / 40 | 0)); const ra = L.raise ?? .35;
    for (let i = 0; i < n; i++) {
      const sh = clamp(s2[i] - A[i]) * (L.shade ?? .22); for (let k = 0; k < 3; k++) R[i * 3 + k] *= 1 - sh; const a = A[i]; Z[i] += s1[i] * ra; if (!a) continue;
      const al = D[i * 4 + 3] || 1, m = (1 + (mid[i] - .5) * .16 + (brush ? (brush[i] - .5) * .18 : 0)) * (1 - (1 - s2[i]) * (L.dark ?? .10)); void al;
      for (let k = 0; k < 3; k++) R[i * 3 + k] = R[i * 3 + k] * (1 - a) + D[i * 4 + k] * m * a; T[i] = T[i] * (1 - a) + (L.tint || 0) * a; G[i] = G[i] * (1 - a) + (L.rough ?? .32) * a;
    }
  });
  if (t.worn !== 0) for (let i = 0; i < n; i++) { const e = 1 - step(0, .05, rim(i)), k = 1 - (e * .22 + step(.50, .80, mid[i] * .6 + big[i] * .4) * .13) * (t.worn ?? 1); for (let c = 0; c < 3; c++) R[i * 3 + c] *= c === 2 ? k * .985 : k; G[i] = clamp(G[i] + (mid[i] - .5) * .22); }
  const a = new ImageData(w, h), b = new ImageData(w, h); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) a.data[i * 4 + c] = clamp(R[i * 3 + c], 0, 255); a.data[i * 4 + 3] = b.data[i * 4 + 3] = 255; b.data[i * 4] = T[i] * 255; b.data[i * 4 + 1] = G[i] * 255; b.data[i * 4 + 2] = clamp(.25 + Z[i] * .75) * 255; } return [a, b];
}
// ------------------------------------------------------------------------------------------------ the hand
export const P = {
  star(c, x, y, r, k = .46, a0 = -Math.PI / 2, n = 5) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, q = i & 1 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); },
  heart(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.5, y - r * .05, x - r * .95, y - r * 1.15, x, y - r * .38); c.bezierCurveTo(x + r * .95, y - r * 1.15, x + r * 1.5, y - r * .05, x, y + r); c.closePath(); },
  dot(c, x, y, r, ry = r, a = 0) { c.beginPath(); c.ellipse(x, y, r, ry, a, 0, TAU); }, rect(c, x, y, w, h, r = 0) { c.beginPath(); c.roundRect(x, y, w, h, r); },
  fill(c, col) { c.fillStyle = col; c.fill(); }, line(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(); },
  text(c, s, x, y, size, col, font = '900 1px Alegreya', o = {}) { c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); c.scale(size * (o.sx || 1), size); c.font = font; c.textAlign = o.al || 'center'; c.textBaseline = 'alphabetic'; if (o.sp) c.letterSpacing = o.sp; if (o.out) { c.lineWidth = o.w || .1; c.strokeStyle = o.out; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); },
  arc(c, s, x, y, r, size, col, a0, font = '700 1px Alegreya', gap = 1) { c.save(); c.translate(x, y); c.font = font; const ws = [...s].map(k => c.measureText(k).width * size * gap / r), tot = ws.reduce((a, b) => a + b, 0); let a = a0 - tot / 2; [...s].forEach((k, i) => { a += ws[i] / 2; c.save(); c.rotate(a); c.translate(0, -r); c.scale(size, size); c.textAlign = 'center'; c.fillStyle = col; c.fillText(k, 0, 0); c.restore(); a += ws[i] / 2; }); c.restore(); },
  /** A bear's head, the way a sign painter would do it. */
  bear(c, x, y, r, fur, muz, ink, o = {}) { for (const s of [-1, 1]) { P.dot(c, x + s * r * .72, y - r * .70, r * .36); P.fill(c, fur); P.dot(c, x + s * r * .72, y - r * .68, r * .20); P.fill(c, muz); } P.dot(c, x, y, r, r * .90); P.fill(c, fur); P.dot(c, x, y + r * .30, r * .46, r * .36); P.fill(c, muz); P.dot(c, x, y + r * .14, r * .17, r * .12); P.fill(c, ink); c.beginPath(); c.moveTo(x, y + r * .24); c.lineTo(x, y + r * .40); if (o.mad) { c.moveTo(x - r * .18, y + r * .50); c.quadraticCurveTo(x, y + r * .36, x + r * .18, y + r * .50); } else { c.moveTo(x - r * .20, y + r * .38); c.quadraticCurveTo(x - r * .08, y + r * .52, x, y + r * .40); c.quadraticCurveTo(x + r * .08, y + r * .52, x + r * .20, y + r * .38); } P.line(c, ink, r * .055); for (const s of [-1, 1]) { P.dot(c, x + s * r * .36, y - r * .14, r * .085, r * .11); P.fill(c, ink); P.dot(c, x + s * r * .36 + r * .03, y - r * .18, r * .028); P.fill(c, '#ffffff'); if (o.mad) { c.beginPath(); c.moveTo(x + s * r * .56, y - r * .42); c.lineTo(x + s * r * .20, y - r * .26); P.line(c, ink, r * .09); } } },
  sprig(c, x, y, r, a, col, n = 5) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .5, -r * .12, r, 0); P.line(c, col, r * .04); for (let i = 1; i <= n; i++) { const u = i / (n + .4), px = r * u, py = -r * .24 * u * (1 - u); for (const s of [-1, 1]) { P.dot(c, px + r * .06, py + s * r * .10, r * .11, r * .045, s * .7); P.fill(c, col); } } P.dot(c, r * 1.02, 0, r * .05); P.fill(c, col); c.restore(); },
  scroll(c, x, y, r, sx, sy, col, w) { c.save(); c.translate(x, y); c.scale(sx, sy); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * .5, 0, r, r * .1, r, r * .45); c.bezierCurveTo(r, r * .8, r * .5, r * .8, r * .5, r * .5); c.bezierCurveTo(r * .5, r * .32, r * .75, r * .32, r * .74, r * .48); c.moveTo(0, 0); c.bezierCurveTo(0, r * .5, r * .1, r, r * .45, r); c.bezierCurveTo(r * .8, r, r * .8, r * .5, r * .5, r * .5); P.line(c, col, w); P.dot(c, 0, 0, w * 1.5); P.fill(c, col); c.restore(); }
};
