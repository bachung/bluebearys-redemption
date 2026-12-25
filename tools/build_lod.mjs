// A light index buffer for bears far away, over the same vertices as the close-up body.
// npm i meshoptimizer somewhere, then: node tools/build_lod.mjs path/to/meshoptimizer [triangles]
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url';
const { MeshoptSimplifier: M } = await import(pathToFileURL(path.resolve(process.argv[2], 'index.js'))); await M.ready;
const raw = Buffer.from(fs.readFileSync('assets/bear.txt', 'latin1'), 'base64'), buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
const T = { f32: Float32Array, i8n: Int8Array, u8: Uint8Array, u8n: Uint8Array, u16n: Uint16Array, u16: Uint16Array, u32: Uint32Array, q16: Uint16Array }, A = head.parts.find(p => p.name === 'bodyB').attrs;
const get = k => { const [ty, size, off, count, lo, st] = A[k], a = new T[ty](buf, 4 + n + off, count); return ty === 'q16' ? Float32Array.from(a, (v, i) => lo[i % size] + v * st[i % size]) : a; };
const P = Float32Array.from(get('position')), I = Uint32Array.from(get('index')), C = +process.argv[3] || 1500, [out, err] = M.simplify(I, P, 3, C * 3, .08, ['Permissive']);
const u = Uint16Array.from(out); fs.writeFileSync('assets/bear_far.txt', Buffer.from(u.buffer).toString('base64')); console.log(I.length / 3, '->', out.length / 3, 'error', err, 'attributes', Object.keys(A).join(' '));
