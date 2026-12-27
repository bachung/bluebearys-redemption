// The fire bowl that stands in the middle of every camp: a beaten iron dish on three curled legs, with brass bands, rivets and a heap of coals.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), IRON = [.105, .092, .082], DARK = [.060, .054, .050], BRASS = [.52, .32, .10], M4 = new THREE.Matrix4();
/** Puts the parts together the way the rest of the kit is stored: colours as square roots, and the kind of material in the fourth number. */
export function weld(L) {
  const P = [], N = [], U = [], C = [], I = []; let n = 0;
  for (const [g, c, k] of L) { const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, ix = g.index; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(q.getX(i), q.getY(i), q.getZ(i)); U.push(u.getX(i), u.getY(i)); C.push(...c.map(v => Math.sqrt(Math.min(1, v)) * 255), k); } if (ix) for (let i = 0; i < ix.count; i++) I.push(ix.getX(i) + n); else for (let i = 0; i < p.count; i++) I.push(i + n); n += p.count; }
  return { position: new THREE.Float32BufferAttribute(P, 3), normal: new THREE.Float32BufferAttribute(N, 3), uv: new THREE.Float32BufferAttribute(U, 2), color: new THREE.BufferAttribute(new Uint8Array(C.map(Math.round)), 4, true), index: new THREE.BufferAttribute(new Uint16Array(I), 1) };
}
/** Rebuilds the kit's plain bowl on the spot, so that everything already placed shows the better one. */
export function hearth(base) {
  const L = [], put = (g, c, k, x = 0, y = 0, z = 0) => { g.translate(x, y, z); L.push([g, c, k]); return g; };
  const bowl = new THREE.LatheGeometry([[.001, 1.42], [.15, 1.425], [.27, 1.465], [.37, 1.54], [.435, 1.64], [.465, 1.76], [.50, 1.80], [.505, 1.835], [.48, 1.85], [.445, 1.82], [.41, 1.70], [.31, 1.62], [.001, 1.60]].map(p => new THREE.Vector2(...p)), 30), p = bowl.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + .013 * Math.sin(a * 9 + y * 31) * Math.sin(y * 47 + a * 5); if (y < 1.79) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } bowl.computeVertexNormals(); put(bowl, IRON, 4);
  const band = (r, y, t, c = BRASS, s = 30) => { const g = new THREE.TorusGeometry(r, t, 6, s); g.rotateX(Math.PI / 2); put(g, c, 4, 0, y, 0); }; band(.500, 1.835, .024); band(.412, 1.585, .016); band(.165, 1.02, .022, BRASS, 18); band(.262, .42, .014, IRON, 22);
  for (let i = 0; i < 12; i++) { const a = (i + .5) * Math.PI / 6; put(new THREE.SphereGeometry(.022, 6, 4), BRASS, 4, Math.cos(a) * .463, 1.715, Math.sin(a) * .463); }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, c = Math.cos(a), s = Math.sin(a), T = L => new THREE.CatmullRomCurve3(L.map(([r, y]) => V(c * r, y, s * r)));
    put(new THREE.TubeGeometry(T([[.52, .13], [.565, .075], [.53, .025], [.465, .035], [.375, .20], [.245, .50], [.160, .86], [.150, 1.10], [.225, 1.36], [.365, 1.515]]), 22, .034, 6), DARK, 4);
    put(new THREE.TubeGeometry(T([[.160, 1.16], [.27, 1.20], [.325, 1.29], [.285, 1.355], [.235, 1.31]]), 10, .015, 5), BRASS, 4); put(new THREE.SphereGeometry(.036, 8, 6), BRASS, 4, c * .52, .15, s * .52); }
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .40 * Math.sqrt((i + .3) / 26), hot = i % 3 !== 1, g = new THREE.IcosahedronGeometry(.066 + .03 * ((i * 7) % 5) / 5, 0); g.rotateX(i); g.rotateY(i * 1.7); put(g, hot ? [.62 - .022 * (i % 7), .10 + .012 * (i % 5), .016] : [.028, .024, .022], hot ? 5 : 1, Math.cos(a) * r, 1.755 - r * .12, Math.sin(a) * r); }
  const w = weld(L); base.index = null; for (const k of Object.keys(base.attributes)) base.deleteAttribute(k); for (const k in w) k === 'index' ? base.setIndex(w[k]) : base.setAttribute(k, w[k]); base.computeBoundingSphere(); base.boundingBox = null;
}
