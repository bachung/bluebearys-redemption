// Small verlet cloths: Bluebeary's sash and Big Red's torn cape. They live in world space, so every step, spin and stop shows up in them.
import * as THREE from 'three';
import { clamp, rand } from './util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), a = V(), b = V(), c = V(), n = V();
export class Cloth {
  /** pins(i, u) gives the world position of the i-th point along the pinned edge. balls: [bone, radius, offset?] the cloth cannot enter. */
  constructor(scene, { cols, rows, width, length, flare = 0, ragged = 0, mat, pins, balls, scale = 1, stiff = 5, drag = 1.6, wind = 1 }) {
    Object.assign(this, { cols, rows, pins, balls, S: scale, stiff, drag, wind }); const N = this.N = cols * rows; this.p = Array.from({ length: N }, () => V(0, 0, 0)); this.o = this.p.map(v => v.clone()); this.fresh = true; this.acc = 0; this.t = rand(9); this.gust = V(0, 0, 0); this.links = [];
    const dx = i => width * scale / Math.max(1, cols - 1) * (1 + flare * i / (rows - 1)), cut = Array.from({ length: cols }, () => 1 - ragged * Math.random()), dy = j => length * scale / (rows - 1) * cut[j], L = (i, j, d, k) => this.links.push([i, j, d, k]);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const i = r * cols + q; if (r) L(i - cols, i, dy(q), 1); if (q) L(i - 1, i, dx(r), .8); if (r && q) L(i - cols - 1, i, Math.hypot(dx(r), dy(q)), .35); if (r && q < cols - 1) L(i - cols + 1, i, Math.hypot(dx(r), dy(q)), .35); if (r > 1) L(i - 2 * cols, i, dy(q) * 2, .12); }
    const g = this.g = new THREE.BufferGeometry(), uv = [], ix = []; this.P = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); this.M = new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage); for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { uv.push(cols > 1 ? q / (cols - 1) : 0, r / (rows - 1)); if (r && q) { const i = r * cols + q; ix.push(i - cols - 1, i - 1, i - cols, i - cols, i - 1, i); } }
    g.setAttribute('position', this.P); g.setAttribute('normal', this.M); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = this.mesh = new THREE.Mesh(g, mat); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  get visible() { return this.mesh.visible; } set visible(v) { if (v && !this.mesh.visible) this.fresh = true; this.mesh.visible = v; }
  update(dt) {
    if (!this.mesh.visible) return; const { cols, rows, p, o, N, S } = this; for (let q = 0; q < cols; q++) { this.pins(a, cols > 1 ? q / (cols - 1) : .5); if (!this.fresh && q === 0 && a.distanceToSquared(p[0]) > S * S * 1.2) this.fresh = true; if (this.fresh) for (let r = 0; r < rows; r++) { const i = r * cols + q; p[i].copy(a); p[i].y -= r * .06 * S; o[i].copy(p[i]); } else { o[q].copy(p[q]); p[q].copy(a); } }
    this.fresh = false; const B = this.balls.map(([bone, r, off]) => { b.setFromMatrixPosition(bone.matrixWorld); return { x: b.x, y: b.y + (off || 0) * S, z: b.z, r: r * S }; });
    this.acc = Math.min(.05, this.acc + dt); const h = 1 / 90; while (this.acc >= h) {
      this.acc -= h; this.t += h; const T = this.t, k = Math.exp(-this.drag * h), wx = (Math.sin(T * 1.3) * .6 + Math.sin(T * 3.1 + 1) * .35) * this.wind + this.gust.x, wz = (Math.cos(T * 1.1) * .5 + Math.sin(T * 2.7) * .35) * this.wind + this.gust.z, wy = this.gust.y; this.gust.multiplyScalar(Math.exp(-4 * h));
      for (let i = cols; i < N; i++) { const q = p[i], w = o[i], vx = (q.x - w.x) * k, vy = (q.y - w.y) * k, vz = (q.z - w.z) * k; w.copy(q); const f = .7 + .5 * Math.sin(T * 5 + i * 1.7); q.x += vx + wx * f * h * h; q.y += vy + (wy * f - 9.5) * h * h; q.z += vz + wz * f * h * h; }
      for (let it = 0; it < this.stiff; it++) for (const [i, j, d, s] of this.links) { const A = p[i], C = p[j]; const x = C.x - A.x, y = C.y - A.y, z = C.z - A.z, l = Math.sqrt(x * x + y * y + z * z) || 1e-5; if (s < .2 && l > d * .7) continue; const e = (l - d) / l * s, wa = i < cols ? 0 : j < cols ? 1 : .5, wb = i < cols ? 1 : j < cols ? 0 : .5; A.x += x * e * wa; A.y += y * e * wa; A.z += z * e * wa; C.x -= x * e * wb; C.y -= y * e * wb; C.z -= z * e * wb; }
      for (let i = cols; i < N; i++) { const q = p[i]; for (const s of B) { const x = q.x - s.x, y = q.y - s.y, z = q.z - s.z, l = x * x + y * y + z * z; if (l < s.r * s.r) { const m = s.r / (Math.sqrt(l) || 1e-4); q.x = s.x + x * m; q.y = s.y + y * m; q.z = s.z + z * m; } } if (q.y < .012) { q.y = .012; o[i].x += (q.x - o[i].x) * .4; o[i].z += (q.z - o[i].z) * .4; } }
    }
    const P = this.P.array, M = this.M.array; for (let i = 0; i < N; i++) { const r = i / cols | 0, q = i % cols; a.copy(p[r < rows - 1 ? i + cols : i]).sub(p[r ? i - cols : i]); if (cols > 1) b.copy(p[q < cols - 1 ? i + 1 : i]).sub(p[q ? i - 1 : i]); else b.set(1, 0, 0); n.crossVectors(a, b).normalize(); P[i * 3] = p[i].x; P[i * 3 + 1] = p[i].y; P[i * 3 + 2] = p[i].z; M[i * 3] = n.x; M[i * 3 + 1] = n.y; M[i * 3 + 2] = n.z; }
    this.P.needsUpdate = this.M.needsUpdate = true;
  }
  dispose() { this.g.dispose(); this.mesh.removeFromParent(); }
}
/** A band that follows the bear's own waistline: radius measured from the body mesh. */
export function waistband(geo, y, h, mat, lift = .014, max = .30) {
  const p = geo.attributes.position, n = 48, R = new Float32Array(n).fill(0), H = [y - h, y, y + h].map(Y => { const r = new Float32Array(n); for (let i = 0; i < p.count; i++) { if (Math.abs(p.getY(i) - Y) > .014) continue; const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); if (d > max) continue; const k = Math.round((Math.atan2(x, z) / 6.28318 + 1) * n) % n; r[k] = Math.max(r[k], d); } for (let it = 0; it < n; it++) if (!r[it]) r[it] = Math.max(r[(it + 1) % n], r[(it + n - 1) % n]); return r.map((v, i) => (r[(i + n - 1) % n] + v * 2 + r[(i + 1) % n]) / 4); });
  const v = [], uv = [], ix = [], rows = [[0, -h * 1.05, -.012], [0, -h, lift * .7], [1, 0, lift * 1.25], [2, h, lift * .7], [2, h * 1.05, -.012]]; rows.forEach(([r, dy, l], j) => { for (let i = 0; i <= n; i++) { const an = i / n * 6.28318, d = H[r][i % n] + l; v.push(Math.sin(an) * d, y + dy, Math.cos(an) * d); uv.push(j / 4, i / n * 5 + .1); if (j && i) { const q = j * (n + 1) + i, w = q - n - 1; ix.push(w - 1, w, q - 1, w, q, q - 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.userData.r = (an) => { const i = ((Math.round(an / 6.28318 * n) % n) + n) % n; return H[1][i] + lift * 1.3; }; return m;
}
