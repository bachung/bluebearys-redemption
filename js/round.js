// Takes the corners off round things. The kit's balls, drums, cups and wheels were modelled with few sides, and it shows against the light.
import * as THREE from 'three';
const V3 = THREE.Vector3;
/** Splits every edge that ought to be a curve, going by the normals at its two ends, and pushes the middle out to where the curve runs. Flat sides and hard corners stay as they are, and neighbours always agree, so nothing opens up. */
function once(g) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index?.array; if (!P || !N || !I) return false; g.computeBoundingSphere(); const S = g.boundingSphere.radius, eps = Math.max(.0022, S * .0035), weld = new Map(), id = new Int32Array(P.count), k = 1 / Math.max(1e-4, S * 2e-4);
  for (let i = 0; i < P.count; i++) { const s = Math.round(P.getX(i) * k) + ',' + Math.round(P.getY(i) * k) + ',' + Math.round(P.getZ(i) * k); let w = weld.get(s); if (w === undefined) weld.set(s, w = weld.size); id[i] = w; }
  const M = weld.size, key = (i, j) => { const a = id[i], b = id[j]; return a < b ? a * M + b : b * M + a; }, E = new Map(), a = new V3(), b = new V3(), na = new V3(), nb = new V3(), m = new V3(), d = new V3(), F = new V3(), e1 = new V3(), e2 = new V3();
  const T = I.length; for (let t = 0; t < T; t += 3) { a.fromBufferAttribute(P, I[t]); F.crossVectors(e1.fromBufferAttribute(P, I[t + 1]).sub(a), e2.fromBufferAttribute(P, I[t + 2]).sub(a)).normalize(); for (let e = 0; e < 3; e++) {
    const i = I[t + e], j = I[t + (e + 1) % 3]; na.fromBufferAttribute(N, i).normalize(); nb.fromBufferAttribute(N, j).normalize(); const c = na.dot(nb); if (c < .69 || c > .9985 || Math.min(na.dot(F), nb.dot(F)) < .915) continue;   // a box with soft shading is still a box
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, j); m.addVectors(a, b).multiplyScalar(.5);
    const x = -e1.subVectors(m, a).dot(na) * .5, y = -e2.subVectors(m, b).dot(nb) * .5; if (x * y <= 0 || Math.min(Math.abs(x), Math.abs(y)) < Math.max(Math.abs(x), Math.abs(y)) * .6) continue;   // an arc bends the same at both ends
    d.copy(na).multiplyScalar(x).addScaledVector(nb, y); const L = d.length(); if (L < eps || L > a.distanceTo(b) * .24) continue; const q = key(i, j), o = E.get(q); if (!o || o.length() < L) E.set(q, d.clone());
  } }
  if (!E.size) return false; const names = Object.keys(g.attributes), src = names.map(n => g.attributes[n]), add = src.map(() => []), made = new Map(); let n = P.count;
  const mid = (i, j) => {   // a corner halfway, everything it carries halfway too, except what it is made of
    const q = i < j ? i + '_' + j : j + '_' + i; let v = made.get(q); if (v !== undefined) return v; const D = E.get(key(i, j));
    names.forEach((nm, s) => { const A = src[s], z = A.itemSize, o = [0, 1, 2, 3].slice(0, z).map(c => (A.array[i * z + c] + A.array[j * z + c]) / 2); if (nm === 'position') { o[0] += D.x; o[1] += D.y; o[2] += D.z; } else if (nm === 'normal') { const l = Math.hypot(o[0], o[1], o[2]) || 1, u = A.normalized ? 127 : 1; for (let c = 0; c < 3; c++) o[c] = A.normalized ? Math.round(o[c] / l * u) : o[c] / l; } else if (nm === 'color' && z > 3) o[3] = A.array[i * z + 3]; if (!(A.array instanceof Float32Array)) for (let c = 0; c < z; c++) o[c] = Math.round(o[c]); add[s].push(...o); });
    made.set(q, v = n++); return v;
  };
  const out = []; for (let t = 0; t < T; t += 3) {
    let x = I[t], y = I[t + 1], z = I[t + 2]; const f = (i, j) => E.has(key(i, j)); let A = f(x, y), B = f(y, z), C = f(z, x); const c = A + B + C; if (!c) { out.push(x, y, z); continue; }
    if (c === 3) { const p = mid(x, y), q = mid(y, z), r = mid(z, x); out.push(x, p, r, p, y, q, r, q, z, p, q, r); continue; }
    while (c === 1 ? !A : C) { [x, y, z] = [y, z, x];[A, B, C] = [B, C, A]; }   // one split: it is x-y. two: they are x-y and y-z
    const p = mid(x, y); if (c === 1) { out.push(x, p, z, p, y, z); continue; } const q = mid(y, z); out.push(p, y, q, x, p, q, x, q, z);
  }
  names.forEach((nm, s) => { const A = src[s], w = new A.array.constructor(A.array.length + add[s].length); w.set(A.array); w.set(add[s], A.array.length); g.setAttribute(nm, new THREE.BufferAttribute(w, A.itemSize, A.normalized)); }); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); g.boundingSphere = null; return true;
}
/** Rounds every shape in the kit that is seen close up. The far versions stay plain. */
export function round(kit) { for (const k in kit.geo) if (!k.endsWith('~')) { const g = kit.geo[k]; for (let i = 0; i < 2 && (g.index?.count || 1e9) < 24000; i++) if (!once(g)) break; } return kit; }
