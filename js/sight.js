// What can be seen from here. The world is a set of places joined by openings. Starting where the camera is, we look through every opening on screen, and through the openings beyond that.
import * as THREE from 'three';
/** Openings: [place, place, x, floor, z, half width along x, height, half width along z, how near you have to be]. A little larger than the real ones, so nothing is ever missing at the edge. Null is the workshop. */
export const HOLES = [
  [null, 'shop', 0, -1, 9.4, 9.5, 10, 1.4], ['shop', 'laundry', -32, -1.5, 30, 2.4, 9, 4], ['shop', 'garden', 32, -1, 24.5, 2.4, 9, 4], ['shop', 'lounge', 26, -1, 56.8, 3.4, 7, 2],
  ['laundry', 'kitchen', -64.6, -1, 6.5, 3.2, 7, 3.4], ['laundry', 'bath', -59.5, -1, 50.6, 3.2, 6, 2], ['laundry', 'walls', -41.1, -1.2, 9.8, 2, 5, 1.6, 30], ['kitchen', 'rail', -46, -1, -25.4, 2, 12, 3.4], ['rail', 'walls', -22.4, -1, -18, 3.2, 12, 2], ['rail', 'attic', -7.5, 0, -42, 2, 12, 3.2],
  ['attic', 'walls', 30.6, -1, -31.4, 3.4, 12, 2.4], ['attic', 'roof', 30, 0, -63.2, 3.6, 14, 2.4], ['bath', 'lounge', -33.6, -1, 92, 2, 7, 3], [null, 'walls', -9.5, -.5, 1.15, 1.4, 4, 1.8, 16], ['walls', 'fort', 50.4, -.5, -21.5, 1.4, 5, 2.2, 26]
];
/** Out of doors there is nothing overhead: these see each other over every fence, as far as the haze (which is thicker in the garden at dusk). [x0, x1, z0, z1, how far off it is still worth drawing] */
const YARDS = { garden: [32, 112.4, -12.6, 68, 90], fort: [50, 94, -63, -12.6, 90], meadow: [110, 224, -28, 92, 150], wood: [110, 224, -148, -28, 120], fields: [110, 224, 92, 212, 120], shore: [224, 350, -28, 92, 150] };
const M = new THREE.Matrix4(), K = new THREE.Matrix4(), C = Array.from({ length: 8 }, () => new THREE.Vector4()), v = new THREE.Vector4(), out = [0, 0, 0, 0], NEAR = .06, EDGE = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) EDGE.push([i, i | b]);
/** Where a box lands on the screen, cut down to the part of it that `r` leaves open. False if none of it does. */
function through(c, x0, x1, y0, y1, z0, z1, r) {
  if (c.x > x0 - .3 && c.x < x1 + .3 && c.y > y0 - .3 && c.y < y1 + .3 && c.z > z0 - .3 && c.z < z1 + .3) { for (let i = 0; i < 4; i++) out[i] = r[i]; return true; }
  let a = 9, b = 9, d = -9, e = -9; const add = q => { const X = q.x / q.w, Y = q.y / q.w; if (X < a) a = X; if (X > d) d = X; if (Y < b) b = Y; if (Y > e) e = Y; };
  for (let i = 0; i < 8; i++) { C[i].set(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0, 1).applyMatrix4(M); if (C[i].w > NEAR) add(C[i]); }
  for (const [i, j] of EDGE) if ((C[i].w > NEAR) !== (C[j].w > NEAR)) add(v.lerpVectors(C[i], C[j], (NEAR - C[i].w) / (C[j].w - C[i].w)));
  out[0] = Math.max(a, r[0]); out[1] = Math.max(b, r[1]); out[2] = Math.min(d, r[2]); out[3] = Math.min(e, r[3]); return out[0] < out[2] && out[1] < out[3];
}
/** Walls stand in the way too. Every frame one line is drawn from the camera to a different spot in each opening; if any got there in the last two seconds, the opening counts. */
const seen = new Float32Array(HOLES.length), old = new THREE.Vector3(1e9, 0, 0), p = new THREE.Vector3(); let turn = 0;
function peer(c, F, dt) {
  const jump = old.distanceTo(c) > 4; old.copy(c); turn = (turn + 1) % 5040; HOLES.forEach((h, i) => {
    const far = Math.hypot(h[2] - c.x, h[4] - c.z); seen[i] = jump || far < 9 ? 1 : seen[i] - dt / 2; if (far > 130 || seen[i] > .8) return;
    const a = ((turn * 5 + i) % 7 + .5) / 7 * 2 - 1, b = ((turn * 3 + i) % 8 + .5) / 8, side = h[5] > h[7]; p.set(h[2] + (side ? a * h[5] : 0), h[3] + 1.1 + b * (h[6] - 1.4), h[4] + (side ? 0 : a * h[7]));
    const x = p.x - c.x, y = p.y - c.y, z = p.z - c.z, L = Math.hypot(x, y, z) || 1, d = F.ray(c.x, c.y, c.z, x / L, y / L, z / L, L); if (d >= L - 1.2 || d < .3) seen[i] = 1;
  });
}
/** The part of the camera's view that lies inside a piece of the screen, for leaving out whatever is behind the wall beside an opening. */
export function narrow(cam, r, fr) { const w = r[2] - r[0], h = r[3] - r[1]; K.set(2 / w, 0, 0, -(r[0] + r[2]) / w, 0, 2 / h, 0, -(r[1] + r[3]) / h, 0, 0, 1, 0, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); return fr.setFromProjectionMatrix(K); }
/** Fills `vis` with every place on screen, and with the piece of the screen it shows in, as [left, bottom, right, top]. from: the places to start in. shut(a, b): is this opening closed for good? */
export function sight(cam, from, vis, shut, F, dt) {
  M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const c = cam.position, path = [], dusk = from.includes('garden') || from.includes('fort'); peer(c, F, dt);
  const look = (n, r, deep) => {
    const k = n ?? 'home', o = vis[k]; if (o) { for (const i of [0, 1]) { o[i] = Math.min(o[i], r[i]); o[i + 2] = Math.max(o[i + 2], r[i + 2]); } } else vis[k] = r.slice(); if (deep > 5) return; path.push(n);
    for (let i = 0; i < HOLES.length; i++) { const h = HOLES[i], t = h[0] === n ? h[1] : h[1] === n ? h[0] : undefined; if (t === undefined || path.includes(t) || seen[i] <= 0 || (h[8] && Math.hypot(h[2] - c.x, h[4] - c.z) > h[8]) || (n === 'walls' && dusk) || shut?.(h)) continue; if (through(c, h[2] - h[5], h[2] + h[5], h[3], h[3] + h[6], h[4] - h[7], h[4] + h[7], r)) look(t, out.slice(), deep + 1); }
    if (YARDS[n]) for (const k in YARDS) { if (path.includes(k)) continue; const y = YARDS[k]; if (Math.hypot(Math.max(y[0] - c.x, c.x - y[1], 0), Math.max(y[2] - c.z, c.z - y[3], 0)) < (dusk ? Math.min(y[4], 70) : y[4]) && through(c, y[0], y[1], -4, 26, y[2], y[3], r)) look(k, out.slice(), deep + 1); }
    path.pop();
  };
  for (const n of from) look(n, [-1.02, -1.02, 1.02, 1.02], 0); return vis;
}
