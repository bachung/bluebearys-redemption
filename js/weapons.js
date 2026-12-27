import * as THREE from 'three';
import { furShared } from './fur.js';
// props share the bears' soft camera-side key so wood, lacquer and steel read against the window
export const propMat = o => { const m = new THREE.MeshStandardMaterial(o); m.envMapIntensity = 1.5; m.customProgramCacheKey = () => 'prop'; m.onBeforeCompile = s => { s.uniforms.uKey = furShared.uKey; s.uniforms.uPropS = furShared.uPropS; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uKey; uniform float uPropS;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=uPropS;reflectedLight.directSpecular*=min(1.,uPropS*3.);').replace('#include <opaque_fragment>', 'vec3 nK=normalize(normal); float wK=saturate(dot(nK,normalize(vec3(.42,.62,.70)))*.62+.38); outgoingLight += diffuseColor.rgb*uKey*wK*wK + uKey*pow(saturate(dot(nK,normalize(vec3(.42,.62,.70)+normalize(vViewPosition)))),mix(60.,8.,roughnessFactor))*(1.-roughnessFactor)*.6;\n#include <opaque_fragment>'); }; return m; };
export const BLADE = { a: .13, b: .86 };   // glow runs between these heights on the weapon axis
export function katana() {
  const g = new THREE.Group(), curve = y => -.055 * ((y - .1) / .78) ** 2;   // sori: the tip sweeps away from the edge
  { const n = 30, p = [], ix = [], nr = []; for (let i = 0; i <= n; i++) { const t = i / n, y = .1 + .78 * t, w = .024 * (1 - .28 * t) * (t > .93 ? 1 - ((t - .93) / .07) ** 1.6 * .96 : 1), z = curve(y), e = z + w + (t > .93 ? -(t - .93) * .02 : 0); const ring = [[0, y, e], [.0052, y, z + w * .1], [.004, y, z - w * .75], [-.004, y, z - w * .75], [-.0052, y, z + w * .1]]; for (const v of ring) p.push(...v); }
    for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = i * 5 + k, b = i * 5 + (k + 1) % 5; ix.push(a, a + 5, b, b, a + 5, b + 5); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setIndex(ix); const f = b.toNonIndexed(); f.computeVertexNormals();
    g.userData.bladeMat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: { value: 1 }, uT: { value: 0 }, c: { value: new THREE.Color(.08, .62, 1.0) } }, vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; void main(){ vP=position; vN=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); vV=-m.xyz; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vV; uniform float k,uT; uniform vec3 c; void main(){ float z=vP.z+.055*pow((vP.y-.1)/.78,2.); float edge=smoothstep(-.004,.020,z); float run=.5+.5*sin(vP.y*16.-uT*7.); float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.); vec3 col=c*(1.0+edge*2.0+run*.25+f*.6)+mix(vec3(.55),c/max(c.r,max(c.g,c.b)),.65)*edge*edge*1.5; gl_FragColor=vec4(col*k,1.); }' }); g.add(new THREE.Mesh(f, g.userData.bladeMat)); }
  const navy = propMat({ color: '#16264f', roughness: .8 }), gold = propMat({ color: '#c9923a', roughness: .32, metalness: .9 }), iron = propMat({ color: '#20304f', roughness: .4, metalness: .7 }), ray = propMat({ color: '#d9d2bf', roughness: .7 });
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.CapsuleGeometry(.0165, .22, 4, 12).scale(1, 1, 1.25), ray, 0, -.03, 0);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const o = add(new THREE.TorusGeometry(.0195, .0062, 5, 14).scale(1, 1.22, 1), navy, 0, -.125 + i * .0275, 0); o.rotation.x = Math.PI / 2; o.rotation.y = s * .42; }
  add(new THREE.CylinderGeometry(.022, .024, .024, 14).scale(1, 1, 1.25), gold, 0, -.152, 0); add(new THREE.CylinderGeometry(.021, .021, .018, 14).scale(1, 1, 1.25), gold, 0, .100, 0);
  const ts = add(new THREE.CylinderGeometry(.058, .058, .011, 8), iron, 0, .088, 0); ts.rotation.y = Math.PI / 8; const rim = add(new THREE.TorusGeometry(.055, .0062, 6, 8), gold, 0, .088, 0); rim.rotation.x = Math.PI / 2; rim.rotation.z = Math.PI / 8;
  g.traverse(o => { if (o.isMesh) o.castShadow = o.material !== g.userData.bladeMat; }); return g;
}
export function scabbard() {
  const g = new THREE.Group(), n = 14, pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(0, t * .80, -.055 * t * t)); }
  const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, .024, 10); g.add(new THREE.Mesh(t, propMat({ color: '#13213f', roughness: .3 }))); const gold = propMat({ color: '#c9923a', roughness: .32, metalness: .9 });
  for (const [y, h] of [[.012, .03], [.2, .016], [.78, .05]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(.027, .027, h, 12), gold); o.position.set(0, y, -.055 * (y / .80) ** 2); g.add(o); } g.traverse(o => o.castShadow = true); return g;
}
export function mallet(tex, s = 1, iron = false) {
  const g = new THREE.Group(), w = (rx, ry, c) => { const m = propMat({ color: c, roughness: .68, map: tex.wood.clone(), normalMap: tex.wood_n.clone() }); for (const t of [m.map, m.normalMap]) { t.repeat.set(rx, ry); t.needsUpdate = true; } return m; };
  const h = new THREE.Mesh(new THREE.CylinderGeometry(.026, .032, .82, 12), w(.3, 1, '#c9955c')); h.position.y = .24; h.material.map.rotation = h.material.normalMap.rotation = Math.PI / 2; g.add(h);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(.155, .155, .40, 20).rotateX(Math.PI / 2), w(1, .35, '#e0ae72')); hd.position.y = .66; g.add(hd);
  const band = propMat({ color: iron ? '#c9923a' : '#6e4a2c', roughness: iron ? .35 : .7, metalness: iron ? .9 : 0 }); for (const z of [-.15, .15]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.163, .163, .05, 20).rotateX(Math.PI / 2), band); b.position.set(0, .66, z); g.add(b); }
  g.scale.setScalar(s); g.traverse(o => o.castShadow = true); return g;
}
const orbMat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP=position; vN=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.); vV=-m.xyz; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform float uT; void main(){ vec3 N=normalize(vN),V=normalize(vV); float f=1.-max(0.,dot(N,V)); float sw=.5+.5*sin(vP.y*60.+sin(vP.x*50.+uT*3.)*2.+uT*5.); vec3 H=normalize(V+vec3(.3,.8,.2)); float s=pow(max(0.,dot(N,H)),60.); vec3 c=mix(vec3(.85,.02,.03),vec3(2.2,.22,.14),pow(f,1.8))+vec3(.5,.03,.02)*sw+s*vec3(3.,2.6,2.4); gl_FragColor=vec4(c,1.); }' });
export { orbMat }; const orbGeo = new THREE.SphereGeometry(.075, 20, 14);
export const orb = () => new THREE.Mesh(orbGeo, orbMat);
