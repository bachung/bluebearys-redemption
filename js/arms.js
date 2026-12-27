// Everything the bears of the open world carry. Built once as merged, vertex-coloured shapes, then shared.
import * as THREE from 'three';
import { propMat } from './weapons.js';
import { wearAt } from './wear.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = new THREE.Color();
/** Collects coloured shapes into one matte and one polished mesh. */
export class Mold {
  constructor(fab = 0) { this.p = { matte: [], shine: [] }; this.fab = fab; }
  add(g, col, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, shine = false, order = 'XYZ', tex, fab, uv: at } = {}) {
    fab ??= g.userData.fab ?? this.fab; g = g.index ? g.toNonIndexed() : g; const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, order)), typeof s === 'number' ? V(s, s, s) : V(...s)); g.applyMatrix4(m); if (m.determinant() < 0) { const p = g.attributes; for (const k in p) { const a = p[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let c = 0; c < n; c++) { const t = a.array[(i + 1) * n + c]; a.array[(i + 1) * n + c] = a.array[(i + 2) * n + c]; a.array[(i + 2) * n + c] = t; } } }
    const n = g.attributes.position.count, c = new Float32Array(n * 3); if (typeof col === 'function') { const P = g.attributes.position, v = V(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); C.set(col(v)); c.set([C.r, C.g, C.b], i * 3); } } else { C.set(col); for (let i = 0; i < n; i++) c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const U = g.attributes.uv, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) if (tex && (U || at)) { const [u, v] = at ? at(V().fromBufferAttribute(g.attributes.position, i)) : [U.getX(i), U.getY(i)], q = wearAt(tex, u, v); a.set([q[0], q[1], 16 + fab], i * 3); } else a[i * 3 + 2] = fab; g.setAttribute('art', new THREE.BufferAttribute(a, 3)); this.p[shine ? 'shine' : 'matte'].push(g); return this;
  }
  /** Geometry pairs, ready to be turned into any number of meshes. */
  cast() { const o = {}; for (const k in this.p) { const L = this.p[k]; if (!L.length) continue; const n = L.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3), A = new Float32Array(n * 3); let i = 0; for (const g of L) { P.set(g.attributes.position.array, i * 3); N.set(g.attributes.normal.array, i * 3); K.set(g.attributes.color.array, i * 3); A.set(g.attributes.art.array, i * 3); i += g.attributes.position.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.setAttribute('art', new THREE.BufferAttribute(A, 3)); o[k] = g; } return o; }
}
const art = { on: { value: 0 }, a: { value: null }, m: { value: null } };
/** The painted clothes. Until they arrive everyone wears plain cloth. */
function wardrobe() { const L = new THREE.TextureLoader(); let n = 0; for (const [k, f, s] of [['a', 'wear.webp', 1], ['m', 'wear_m.webp', 0]]) art[k].value = L.load('assets/' + f, t => { t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; if (++n === 2) art.on.value = 1; }); }
/** What things are made of, seen close: 1 woven, 2 knitted, 3 leather, 4 felt, 5 straw, 6 paper. The grain runs round the body, as cloth does. */
function fabric(m) {
  const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => {
    f(s, r); s.uniforms.uArt = art.on; s.uniforms.tArt = art.a; s.uniforms.tArtM = art.m;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 art; varying vec3 vArt, vRest; varying vec3 vRN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvArt=art; vRest=position; vRN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vArt, vRest, vRN; uniform float uArt; uniform sampler2D tArt, tArtM; float fH=0., fR=1., fS=0.;
float fh(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float fn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+vec2(1,1)),f.x),f.y); }
`).replace('#include <color_fragment>', `#include <color_fragment>
{ float K=floor(vArt.z+.5); vec2 ax=dFdx(vArt.xy), ay=dFdy(vArt.xy); if(K>15.5){ K-=16.; if(uArt>.5){ vec3 m=textureGrad(tArtM,vArt.xy,ax,ay).rgb; diffuseColor.rgb=textureGrad(tArt,vArt.xy,ax,ay).rgb*mix(vec3(1.),vColor.rgb,m.r); fR=m.g/.82; fH=(m.b-.25)*.0075; } }
  if(K>.5){ vec3 an=abs(vRN); vec2 c=an.y>.72?vRest.xz:vec2(atan(vRest.x,vRest.z)*.19,vRest.y); vec2 q=c; float s=max(length(dFdx(vRest)),length(dFdy(vRest))), w, a=1.;
    float big=fn(c*22.+7.)*.6+fn(c*51.)*.4; diffuseColor.rgb*=.90+.20*big;
    if(K<1.5){ q=c*620.; w=clamp(1.5-s*900.,0.,1.); float o=mod(floor(q.x)+floor(q.y),2.); vec2 f=fract(q)-.5; float h=o>.5?1.-f.y*f.y*3.4:1.-f.x*f.x*3.4; a=mix(1.,.74+.30*h,w); fH+=h*.00055*w; fS=.35; }
    else if(K<2.5){ q=c*vec2(120.,95.); w=clamp(1.5-s*150.,0.,1.); float x=fract(q.x)-.5; float y=fract(q.y+abs(x)*1.1); float h=(1.-pow(abs(abs(x)-.25)*4.,2.))*(1.-pow(abs(y-.5)*1.7,2.)); h=max(h,0.); a=mix(1.,.60+.50*h,w); fH+=h*.0032*w; fS=.6; }
    else if(K<3.5){ w=clamp(1.5-s*260.,0.,1.); float h=fn(c*210.)*.6+fn(c*95.+3.)*.4; a=mix(1.,.80+.36*h,w)*(.88+.24*fn(c*9.)); fH+=h*.0016*w; fR*=.62+.3*h; }
    else if(K<4.5){ w=clamp(1.5-s*320.,0.,1.); float h=fn(c*vec2(300.,130.))*.5+fn(c*vec2(140.,330.)+9.)*.5; a=mix(1.,.80+.38*h,w); fH+=h*.0010*w; fS=.8; fR=1.15; }
    else if(K<5.5){ float r=length(vRest.xz), t=atan(vRest.x,vRest.z); q=vec2(t*36.,r*165.); w=clamp(1.5-s*190.,0.,1.); float o=mod(floor(q.x/3.14159*2.)+floor(q.y),2.); vec2 f=vec2(fract(q.x/3.14159*2.),fract(q.y))-.5; float h=o>.5?1.-f.y*f.y*3.6:1.-f.x*f.x*3.; a=mix(1.,.62+.46*h,w)*(.86+.28*fh(floor(vec2(q.x*.6,q.y)))); fH+=h*.0022*w; fR=.86; }
    else { w=clamp(1.5-s*200.,0.,1.); float h=fn(c*60.); a=.92+.12*fn(c*240.); fH+=h*.0015*w; }
    diffuseColor.rgb*=a; } }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*fR,.12,1.);').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition), r1=cross(py,normal), r2=cross(normal,px); float det=dot(px,r1); vec2 dh=clamp(vec2(dFdx(fH),dFdy(fH)),-.004,.004); float lim=length(px)+length(py); dh=clamp(dh,-lim*.45,lim*.45); vec3 gr=sign(det)*(dh.x*r1+dh.y*r2); normal=normalize(abs(det)*normal-gr); }`).replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*uKey*fS*.55*pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),2.5);\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'mold'; return m;
}
let MT = null; export const moldMats = () => { if (!MT) wardrobe(); return MT ??= { matte: fabric(propMat({ vertexColors: true, roughness: .82, side: THREE.DoubleSide })), shine: propMat({ vertexColors: true, roughness: .30, metalness: .55, side: THREE.DoubleSide }) }; };
export function meshOf(geos) { const g = new THREE.Group(), M = moldMats(); for (const k in geos) { const o = new THREE.Mesh(geos[k], M[k]); o.castShadow = true; g.add(o); } return g; }
const cache = {}; export const once = (k, f, fab) => meshOf(cache[k] ??= f(new Mold(fab)).cast());
const cyl = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tor = (r, t, a = 8, b = 20, arc = 6.2832) => new THREE.TorusGeometry(r, t, a, b, arc);
/** A flat plate from an outline, with thickness, lying in the plane x = 0: outline points are [z, y]. */
const plate = (pts, t) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: t * .35, bevelSize: t * .35, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -t / 2).rotateY(-Math.PI / 2); };
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0] * k, c[1] * k, c[2] * k) });
/** One knitting needle: grip at the origin, point up the axis. */
export function needle() {
  const g = once('needle', m => m.add(cyl(.0125, .0135, .62, 10), '#8fb6c9', { y: .17, shine: true }).add(cyl(.0012, .0125, .16, 10), '#cfeaf5', { y: .56, shine: true }).add(ball(.030, 14, 10), '#8d3fae', { y: -.16 }).add(cyl(.0155, .0155, .13, 10), '#5d2b78', { y: -.03 }).add(tor(.0165, .0045, 6, 12), '#d9b25a', { y: .04, rx: 1.571, shine: true }).add(tor(.0165, .0045, 6, 12), '#d9b25a', { y: -.10, rx: 1.571, shine: true }));
  const e = new THREE.Mesh(cyl(.0035, .0060, .56, 6).translate(.0115, .32, 0), glow([.75, .22, 1.5], 1.5)); const f = e.clone(); f.rotation.y = Math.PI; g.add(e, f); g.userData.glow = e.material; return g;
}
/** Dressmaker's scissors, taller than a bear. Returns the group and its two blades, which turn about the screw. */
export function scissors() {
  const g = new THREE.Group(), half = s => {
    const o = once('snip' + s, m => { const L = [[-.030, .02], [-.040, .20], [-.036, .46], [-.004, .86], [.012, .84], [.020, .46], [.020, .20], [.012, .02]]; m.add(plate(L.map(p => [p[0] * s, p[1]]), .014), v => Math.abs(v.z + .004 * s) < .012 ? '#f2fbff' : '#a9bcc8', { x: .009 * s, shine: true });
      m.add(plate([[-.012, .04], [.014, .04], [.034 * 1, -.10], [.012, -.12]].map(p => [-p[0] * s, p[1]]), .020), '#c9923a', { x: .009 * s, shine: true }).add(tor(.062, .017, 10, 22), '#13808a', { y: -.185, z: -.050 * s, ry: 1.571, s: [1, 1.22, 1] }); return m; }); return o; };
  const a = half(1), b = half(-1), pa = new THREE.Group(), pb = new THREE.Group(); for (const [p, o] of [[pa, a], [pb, b]]) { p.position.y = .19; o.position.y = -.19; p.add(o); g.add(p); }
  g.add(once('screw', m => m.add(cyl(.024, .024, .046, 14).rotateZ(1.571), '#e8c06a', { y: .19, shine: true }))); const e = new THREE.Mesh(new THREE.BoxGeometry(.004, .58, .006).translate(0, .56, 0), glow([.10, 1.1, 1.05], 1.7)); e.position.z = .0; g.add(e); g.userData.glow = e.material; g.userData.blades = [pa, pb]; return g;
}
/** Nana's longest hatpin: a spear with a pearl on the end of it. The paw is at the origin, the point up the axis. */
export function hatpin() {
  const g = once('hatpin', m => m.add(cyl(.0145, .0165, 1.12, 12), '#b9c4cc', { y: .34, shine: true }).add(cyl(.0012, .0145, .40, 12), '#eef6fa', { y: 1.10, shine: true }).add(ball(.072, 22, 16), '#f1e6da', { y: -.285, shine: true }).add(cyl(.030, .020, .05, 14), '#d9b25a', { y: -.205, shine: true }).add(tor(.022, .007, 8, 16), '#d9b25a', { y: .80, rx: 1.571, shine: true })
    .add(cyl(.0205, .0205, .44, 12), '#8f2638', { y: .10 }).add(tor(.0225, .005, 6, 14), '#f0dfc0', { y: -.10, rx: 1.571 }).add(tor(.0225, .005, 6, 14), '#f0dfc0', { y: .30, rx: 1.571 }).add(ball(.030, 12, 9), '#8f2638', { y: .76, x: .03, s: [1.5, .8, .5], rz: .5 }).add(ball(.030, 12, 9), '#8f2638', { y: .76, x: -.03, s: [1.5, .8, .5], rz: -.5 }));
  const e = new THREE.Mesh(cyl(.0030, .0058, .46, 6).translate(.0125, 1.03, 0), glow([1.0, .62, .80], 1.5)), f = e.clone(); f.rotation.y = Math.PI; g.add(e, f); g.userData.glow = e.material; return g;
}
export function slingshot() {
  const g = once('sling', m => { m.add(cyl(.017, .021, .17, 10), '#7a4b2a', { y: -.03 }); for (const s of [-1, 1]) m.add(cyl(.011, .016, .15, 10), '#8a5831', { x: .042 * s, y: .105, rz: -.55 * s }).add(cyl(.0125, .0125, .02, 10), '#c33a2c', { x: .082 * s, y: .165, rz: -.55 * s }); return m.add(cyl(.0225, .0225, .05, 10), '#d8c08e', { y: -.05 }); });
  const mk = () => { const o = new THREE.Mesh(cyl(.0045, .0045, 1, 6).translate(0, .5, 0), moldBand ??= new THREE.MeshStandardMaterial({ color: '#b5533a', roughness: .7 })); g.add(o); return o; }; g.userData.band = [mk(), mk()]; const s = new THREE.Mesh(cyl(.030, .030, .012, 14).rotateX(1.571), moldGold ??= new THREE.MeshStandardMaterial({ color: '#e9b24a', roughness: .35, metalness: .7 })); g.add(s); g.userData.shot = s; return g;
}
let moldBand = null, moldGold = null;
const up = V(0, 1, 0), bv = V(), bq = new THREE.Quaternion();
/** Stretches the rubber from both fork tips to a point given in the slingshot's own space. */
export function pull(g, p) { g.userData.band.forEach((o, i) => { const s = i ? 1 : -1; o.position.set(.082 * s, .165, 0); bv.copy(p).sub(o.position); const l = bv.length(); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(up, bv.divideScalar(l || 1)); }); g.userData.shot.position.copy(p); }
export function potlid() { return once('lid', m => { m.add(new THREE.LatheGeometry([[0, .055], [.10, .050], [.19, .030], [.245, .004], [.262, .0], [.266, -.010], [.255, -.016], [.18, .012], [0, .03]].map(p => new THREE.Vector2(...p)), 30), v => { const r = Math.hypot(v.x, v.z); return r > .238 ? '#f0d9a8' : r > .15 && r < .165 ? '#7a2a20' : '#b9c4c9'; }, { rx: 1.571, shine: true }).add(cyl(.016, .022, .04, 12).rotateX(1.571), '#2c2320', { z: .068 }).add(ball(.034, 14, 10), '#2c2320', { z: .098, s: [1, 1, .72] }); for (let i = 0; i < 3; i++) m.add(box(.006, .11, .004), '#5b666b', { x: -.12 + i * .09, y: .05 - i * .05, z: .032 - Math.abs(i - 1) * .004, rz: .5 + i * .5 }); return m; }); }
export function ladle() { return once('ladle', m => { m.add(cyl(.013, .016, .60, 10), '#8a5831', { y: .17 }).add(cyl(.017, .017, .05, 10), '#b9c4c9', { y: .45, shine: true }); const s = new THREE.SphereGeometry(.095, 18, 10, 0, 6.2832, 1.35, 1.8); m.add(s, '#aebac0', { y: .58, z: .035, rx: 1.35, shine: true }); return m.add(tor(.094, .009, 8, 20), '#dfe8ec', { y: .575, z: .055, rx: -.22, shine: true }); }); }
export function bokken() { return once('bokken', m => { const n = 16; for (let i = 0; i < n; i++) { const t = i / n, y = .1 + t * .74; m.add(box(.014, .74 / n + .004, .034 * (1 - .25 * t)), t < .06 ? '#4b2d1a' : '#c79a5e', { y: y + .023, z: -.05 * t * t, rx: -.13 * t }); } return m.add(cyl(.018, .020, .24, 10), '#2a2320', { y: -.03 }).add(cyl(.050, .050, .012, 18), '#5a3a22', { y: .092 }).add(box(.03, .02, .03), '#c33a2c', { y: -.12 }); }); }
/** Snowdrop's blade: a long clear thorn. */
export function thorn() {
  const g = once('thorn', m => m.add(cyl(.016, .018, .22, 10), '#e9eef2', { y: -.03 }).add(ball(.026, 12, 8), '#6fae72', { y: -.15 }).add(new THREE.LatheGeometry([[0, 0], [.03, .006], [.055, .030], [.050, .034], [.022, .016], [0, .012]].map(p => new THREE.Vector2(...p)), 6), '#f7fbff', { y: .085 }));
  const b = new THREE.BufferGeometry(), p = [], ix = [], n = 18; for (let i = 0; i <= n; i++) { const t = i / n, w = .022 * (1 - t * .9), y = .10 + .86 * t, z = -.06 * t * t; p.push(0, y, z + w, w * .32, y, z, 0, y, z - w * .7, -w * .32, y, z); if (i < n) for (let k = 0; k < 4; k++) { const a = i * 4 + k, c = i * 4 + (k + 1) % 4; ix.push(a, a + 4, c, c, a + 4, c + 4); } } b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals();
  const M = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec3 n,v; varying float y; void main(){ y=position.y; n=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); v=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 n,v; varying float y; uniform float k; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.6); vec3 c=mix(vec3(.30,.55,.85),vec3(1.5,1.9,2.4),f)+vec3(.5,.7,1.)*smoothstep(.6,.96,y)*.6; gl_FragColor=vec4(c*k,1.); }' }); const o = new THREE.Mesh(b, M); o.castShadow = true; g.add(o); g.userData.glow = M; return g;
}
/** A toy bugle on a red cord. Whoever carries it can call the rest of the camp. */
export function bugle() { return once('bugle', m => { m.add(cyl(.020, .020, .40, 14), '#d9a93f', { y: .20, shine: true }).add(cyl(.125, .022, .17, 22), '#e2b54a', { y: .46, shine: true }).add(tor(.123, .010, 8, 24), '#b98428', { y: .545, rx: 1.571, shine: true }).add(cyl(.034, .014, .05, 14), '#c9a24b', { y: -.015, shine: true }).add(tor(.075, .015, 8, 20), '#d9a93f', { y: .20, z: -.07, ry: 1.571, shine: true }).add(cyl(.027, .027, .10, 12), '#b3262b', { y: .20 }).add(cyl(.012, .030, .14, 10), '#b3262b', { y: .08, z: -.13 }).add(ball(.026, 10, 8), '#8c1c21', { y: .16, z: -.13 }); return m; }); }
export function popgun() { return once('gun', m => { m.add(box(.044, .30, .062), '#7a4022', { y: -.10, z: -.012 }).add(box(.046, .10, .10), '#6a351b', { y: -.24, z: -.028 }).add(box(.036, .34, .04), '#7a4022', { y: .18, z: -.004 }).add(cyl(.020, .020, .56, 14), '#c9a24b', { y: .30, z: .026, shine: true }).add(cyl(.026, .026, .03, 14), '#8f6d2c', { y: .57, z: .026, shine: true }).add(ball(.026, 12, 8), '#d8a86a', { y: .592, z: .026 }).add(cyl(.004, .010, .20, 8), '#cfd9de', { y: .68, z: -.004, shine: true }).add(tor(.022, .005, 6, 12), '#8f6d2c', { y: -.02, z: .036, ry: 1.571 }); for (const y of [.12, .38]) m.add(cyl(.028, .028, .018, 12), '#e9d6a4', { y, z: .012, shine: true }); return m; }); }
/** A washing dolly: a stool on a stick, for pounding laundry and other people. */
export function dolly() { return once('dolly', m => { m.add(cyl(.026, .030, .98, 12), '#a87c4d', { y: .28 }).add(cyl(.018, .018, .30, 10).rotateX(1.571), '#8a5f37', { y: -.10 }).add(cyl(.15, .16, .05, 22), '#c08d55', { y: .72 }).add(cyl(.156, .156, .016, 22), '#4f8f95', { y: .72 }); for (let i = 0; i < 5; i++) { const a = i * 1.2566; m.add(cyl(.024, .018, .17, 10), '#b28350', { x: Math.cos(a) * .105, z: Math.sin(a) * .105, y: .82 }); } return m; }); }
export const cork = () => once('cork', m => m.add(cyl(.036, .030, .075, 12).rotateX(1.571), '#c8925a').add(cyl(.0365, .0365, .014, 12).rotateX(1.571), '#c33a2c', { z: .01 }));
export const pellet = () => { const g = once('pellet', m => m.add(cyl(.036, .036, .014, 16).rotateX(1.571), '#f0b542', { shine: true }).add(tor(.032, .006, 6, 16), '#ffdf8c', { shine: true })); return g; };
export const giftbox = () => once('gift', m => { m.add(box(1.0, .74, 1.0), '#5a3a86', { y: .37 }).add(box(.17, .75, 1.01), '#e9b542', { y: .37 }).add(box(1.01, .75, .17), '#e9b542', { y: .37 }); return m; });
export const giftlid = () => once('giftlid', m => { m.add(box(1.08, .16, 1.08), '#6b469c', {}).add(box(.18, .17, 1.09), '#f3c65a', {}).add(box(1.09, .17, .18), '#f3c65a', {}); for (const s of [-1, 1]) m.add(tor(.13, .035, 8, 16), '#f3c65a', { x: .13 * s, y: .17, rz: .5 * s, ry: .5, s: [1, .75, 1] }); return m; });
