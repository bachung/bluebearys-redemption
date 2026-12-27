// The workshop: baked global illumination + one real-time sun through the stained glass.
import * as THREE from 'three';
import { clamp } from './util.js';
import { furShared } from './fur.js';
import { DETAIL, uDet } from './detail.js';
export const BOUNDS = { x: 7.0, z0: -6.1, z1: 6.0 };            // walkable floor
export const ROCKS = [[-7.4, 2.6, .8], [-6.75, 3.75, .6], [7.0, 3.6, .7], [7.1, -5.9, .7], [-7.2, -6.9, .7], [-6.0, 5.4, 1.25], [6.3, -6.8, .8], [-7.9, -.1, .7]];
export function collide(p, r) {
  p.x = clamp(p.x, -BOUNDS.x + r, BOUNDS.x - r); p.z = clamp(p.z, BOUNDS.z0 + r, BOUNDS.z1 - r);
  for (const [x, z, R] of ROCKS) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; } }
  p.x = clamp(p.x, -BOUNDS.x + r, BOUNDS.x - r); p.z = clamp(p.z, BOUNDS.z0 + r, BOUNDS.z1 - r);
}
function baked(opt, { lm, lmax, env = 1, sat = 1, lift = 0, mirror = null, hole = false, kind = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, ...opt });
  m.customProgramCacheKey = () => 'baked' + (lm ? 'L' : 'V') + (mirror ? 'M' : '') + (hole ? 'H' : '') + kind;
  m.onBeforeCompile = s => {
    s.uniforms.tLM = { value: lm }; s.uniforms.uLmax = { value: lmax }; s.uniforms.uEnvK = { value: env }; s.uniforms.uSat = { value: sat }; s.uniforms.uLift = { value: lift }; s.uniforms.uAmb = uAmb; s.uniforms.uDet = uDet; s.uniforms.uNoise = furShared.uNoise;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 color; varying vec3 vTint, vO, vON; ${lm ? 'attribute vec2 uv1; varying vec2 vLM;' : 'attribute vec4 light; varying vec3 vL;'}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvO = position; vON = normal; vTint = color.rgb*color.rgb; ${lm ? 'vLM = uv1;' : 'vL = light.rgb;'}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp sampler3D; uniform sampler3D uNoise; ${DETAIL} uniform float uLmax,uEnvK,uSat,uLift; uniform vec3 uAmb; varying vec3 vTint, vO, vON; ${lm ? 'uniform sampler2D tLM; varying vec2 vLM;' : 'varying vec3 vL;'}`)
      .replace('#include <color_fragment>', (kind === 0 ? '#ifdef USE_MAP\nif(uDet>.5) diffuseColor.rgb = mix(textureLod(map,vMapUv,6.).rgb, diffuseColor.rgb, .74);\n#endif\n' : '') + 'diffuseColor.rgb *= vTint; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))), diffuseColor.rgb, uSat) + uLift;')
      .replace('#include <lights_physical_fragment>', `{ vec3 wN = normalize(vON), n2 = wN, al = diffuseColor.rgb; float sp = .04; detail(${kind}, vO, wN, vO.y, al, n2, roughnessFactor, sp); diffuseColor.rgb = al; normal = normalize(normal + (viewMatrix*vec4(n2-wN,0.)).xyz); }\n#include <lights_physical_fragment>`)
      .replace('#include <lights_fragment_maps>', `
        vec3 bl = ${lm ? 'texture2D(tLM, vLM).rgb' : 'vL'}; bl = bl*bl*uLmax*1.45*uAmb;
        { vec3 gN = normalize(vNormal); float up = dot(geometryNormal-gN, normalize(viewMatrix[1].xyz*.6+vec3(0.,0.,.4))); bl *= clamp(1.+up*.9,.35,1.7); }   // keep the normal map alive under baked light
        irradiance += bl;
        radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness)*uEnvK*clamp(dot(bl,vec3(.33))*1.6,0.,1.);`);
    if (hole) { s.uniforms.uDoor = uDoor; s.uniforms.uHole = uHole; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uDoor,uHole;').replace('#include <map_fragment>', 'if(uHole>0.&&vWP.x<-8.7&&abs(vWP.z-1.15)<.8&&(vWP.y<1.25||length(vec2(vWP.z-1.15,vWP.y-1.25))<.8)) discard;\nif(uDoor>0.&&vWP.z>7.&&vWP.x>-1.42&&vWP.x<2.22&&vWP.y<4.27&&vWP.y>-.1) discard;\n#include <map_fragment>'); }
    if (mirror) {
      Object.assign(s.uniforms, mirror.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; uniform sampler2D tRf,tRd; uniform mat4 uRM,uRI; uniform float uRk; uniform vec2 uRn;`).replace('#include <opaque_fragment>', `
        if (uRk > 0.) {
          vec3 nW = normalize((vec4(normal,0.)*viewMatrix).xyz); vec4 rp = uRM*vec4(vWP,1.); vec2 ru = rp.xy/rp.w; float vd = rp.w; vec2 bump = (nW.xz-vec2(0.))*.030/(1.+vd*.10);
          float d0 = min(texture2D(tRd, ru).r, texture2D(tRd, ru+bump*2.).r); vec4 hp = uRI*vec4(ru*2.-1., d0*2.-1., 1.); float hd = max(0., -hp.z/hp.w - vd);
          float wear = dot(diffuseColor.rgb, vec3(.33)); float lod = clamp(log2(1.+hd*3.2)*1.05+.2, 0., 3.4);
          vec3 rf = textureLod(tRf, ru+bump*clamp(hd*2.,.15,1.), lod).rgb; rf = min(rf, vec3(7.));
          float nv = saturate(dot(normalize(vNormal), normalize(vViewPosition))); float F = (.10 + .62*pow(1.-nv, 2.4)) * mix(.55, 1.10, smoothstep(.02,.30,wear)) * smoothstep(1.2,.2,abs(nW.x)+abs(nW.z));
          outgoingLight = outgoingLight*(1.-F*.5) + rf*F*1.25*uRk;
        }
        #include <opaque_fragment>`);
    }
  };
  return m;
}
// The light over the day. sun: colour of the beam, amb: baked light, key: camera-side fill, glass: window, tint/fog/glow: grade
const MOODS = [
  { sun: [1, 1, 1], amb: [1, 1, 1], key: [1.05, .98, .92], glass: [1, 1, 1], tint: [1.05, 1.0, .93], fog: [.30, .19, .105], rim: [1, 1, 1], shaft: 1 },
  { sun: [1.05, 1.10, 1.16], amb: [1.04, 1.07, 1.10], key: [1.05, 1.02, 1.0], glass: [1.05, 1.08, 1.10], tint: [1.02, 1.01, .98], fog: [.27, .21, .15], rim: [1.0, 1.05, 1.12], shaft: .85 },
  { sun: [1.24, .98, .62], amb: [1.05, .90, .70], key: [1.10, .94, .78], glass: [1.05, .80, .50], tint: [1.08, .99, .85], fog: [.38, .22, .09], rim: [1.2, .98, .62], shaft: 1.35 },
  { sun: [1.22, .66, .52], amb: [.82, .62, .66], key: [.95, .82, .88], glass: [.86, .42, .40], tint: [1.06, .93, .96], fog: [.33, .14, .15], rim: [1.25, .72, .62], shaft: 1.3 },
  { sun: [1.75, .26, .13], amb: [.62, .25, .21], key: [.86, .60, .58], glass: [.95, .105, .05], tint: [1.10, .88, .84], fog: [.42, .055, .030], rim: [1.9, .42, .22], shaft: 1.8 },
  { sun: [1.10, 1.02, .88], amb: [1.10, 1.02, .92], key: [1.12, 1.02, .92], glass: [1.1, 1.02, .9], tint: [1.07, 1.0, .91], fog: [.36, .24, .13], rim: [1.1, 1, .85], shaft: 1.2 }
];
export const uDoor = { value: 0 }, uHole = { value: 0 }; const uAmb = { value: new THREE.Color(1, 1, 1) };
/** Planar reflection for the boards. The blur grows with the distance between the floor and what it reflects, like worn varnish. */
class Mirror {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.on = false; this.h = 0; this.use = true; this.M = new THREE.Matrix4(); this.pl = new THREE.Plane(); this.cp = new THREE.Vector4(); this.q = new THREE.Vector4(); this.div = 2; this.u = { tRf: { value: null }, tRd: { value: null }, uRM: { value: this.M }, uRk: { value: 0 }, uRn: { value: new THREE.Vector2(.08, 60) } }; }
  size(w, h, div) {
    this.on = div > 0; this.u.uRk.value = this.on ? 1 : 0; this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.rt = null; if (!this.on) return; w = Math.max(16, w / div | 0); h = Math.max(16, h / div | 0);
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.u.tRf.value = this.rt.texture; this.u.tRd.value = this.rt.depthTexture;
  }
  render(r, scene, cam, hide, bears) {
    const H = this.h, c = this.cam, e = cam.matrixWorld.elements, p = c.position.setFromMatrixPosition(cam.matrixWorld); p.y = 2 * H - p.y; const f = new THREE.Vector3(-e[8], e[9], -e[10]), up = new THREE.Vector3(e[4], -e[5], e[6]); c.up.copy(up); c.lookAt(f.add(p)); c.near = cam.near; c.far = cam.far; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix);
    this.M.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.u.uRn.value.set(cam.near, cam.far);
    // near plane laid along the floor, so nothing below it shows
    this.pl.setComponents(0, 1, 0, .004 - H).applyMatrix4(c.matrixWorldInverse); const P = c.projectionMatrix.elements, C = this.cp.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), q = this.q; this.P0 = c.projectionMatrix.clone(); q.x = (Math.sign(C.x) + P[8]) / P[0]; q.y = (Math.sign(C.y) + P[9]) / P[5]; q.z = -1; q.w = (1 + P[10]) / P[14]; C.multiplyScalar(2 / C.dot(q)); P[2] = C.x; P[6] = C.y; P[10] = C.z + 1; P[14] = C.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.u.uRI.value.copy(c.projectionMatrixInverse);
    const vis = hide.map(o => o.visible); for (const o of hide) o.visible = false; for (const b of bears) b.mirror(true); const t = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.render(scene, c); r.setRenderTarget(t); hide.forEach((o, i) => o.visible = vis[i]); for (const b of bears) b.mirror(false);
  }
}
export class World {
  shadowSize(n) { const s = this.sun.shadow; if (s.mapSize.x === n) return; s.mapSize.set(n, n); s.radius = 3.4 * n / 2048; s.map?.depthTexture?.dispose(); s.map?.dispose(); s.map = null; }
  constructor(scene) { this.scene = scene; this.mirror = new Mirror(); this.mirror.u.uRI = { value: new THREE.Matrix4() }; this.hide = []; this.gears = []; this.t = 0; this.md = Object.fromEntries(Object.entries(MOODS[0]).map(([k, v]) => [k, Array.isArray(v) ? new THREE.Color(...v) : v])); this.md.fd = .020; this.pl = null; this.mt = MOODS[0]; this.rimK = this.md.rim; }
  mood(i, now) { this.mt = MOODS[Math.min(i, MOODS.length - 1)]; if (now) this.light(1); }
  light(k) { const m = this.md, T = this.pl ? { ...this.mt, ...this.pl } : this.mt; m.fd += ((T.fd ?? .020) - m.fd) * k; for (const n in T) { const v = T[n]; if (!(n in m)) continue; if (Array.isArray(v)) { m[n].r += (v[0] - m[n].r) * k; m[n].g += (v[1] - m[n].g) * k; m[n].b += (v[2] - m[n].b) * k; } else m[n] += (v - m[n]) * k; } if (!this.sun) return; this.sun.color.copy(this.sun0).multiply(m.sun); uAmb.value.copy(m.amb); furShared.uKey.value.copy(m.key); this.glassMat.uniforms.uG.value.copy(m.glass); this.scene.environmentIntensity = this.pl ? this.pl.env : .35 + .65 * (m.amb.r + m.amb.g + m.amb.b) / 3; }
  /** Look of another part of the house, or null at home. */
  place(p) { const first = this.pl === undefined; this.pl = p; this.light(first ? 1 : .5); }
  /** Puts the window light back where it belongs. */
  homeSun() { const s = this.sun, j = this.head.sun; if (s.map === this.cookie) return; s.position.set(...j.pos); s.target.position.set(...j.target); s.angle = j.angle / 2; s.shadow.camera.near = 34; s.shadow.camera.far = 62; s.map = this.cookie; this.sunDir.set(...j.pos).sub(this._v.set(...j.target)).normalize(); furShared.uSunDir.value.copy(this.sunDir); }
  build(room, tex, envData, renderer) {
    const S = this.scene, { head, geo } = room, L = head.lmax; this.head = head;
    const tile = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, srgb = t => { t.colorSpace = THREE.SRGBColorSpace; return t; };
    for (const k of ['wood', 'plaster']) { tile(srgb(tex[k])); tile(tex[k + '_n']); } srgb(tex.glass).anisotropy = 8; srgb(tex.banner); srgb(tex.cookie);
    for (const k of ['floor', 'shell', 'furn']) { tex['lm_' + k].channel = 0; tex['lm_' + k].generateMipmaps = false; tex['lm_' + k].minFilter = THREE.LinearFilter; }
    // environment for the bears
    { const W = 384, H = 192, d = new Uint16Array(envData), o = new Uint16Array(d.length), sh = W / 4; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (y * W + x) * 4, b = (y * W + (x + sh) % W) * 4; for (let c = 0; c < 4; c++) o[a + c] = d[b + c]; }
      const t = new THREE.DataTexture(o, W, H, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
      const pm = new THREE.PMREMGenerator(renderer); S.environment = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); }
    const nm = (k, s) => ({ map: tex[k], normalMap: tex[k + '_n'], normalScale: new THREE.Vector2(s, s) });
    const mats = {
      floor: baked({ ...nm('wood', .6), roughness: .58 }, { lm: tex.lm_floor, lmax: L.floor, env: 1.1, sat: .74, lift: .012, mirror: this.mirror }),
      shellW: baked({ ...nm('wood', .8), roughness: .72 }, { lm: tex.lm_shell, lmax: L.shell, env: .7, hole: true }), shellP: baked({ ...nm('plaster', .9), roughness: .93 }, { lm: tex.lm_shell, lmax: L.shell, env: .4, hole: true, kind: 1 }),
      furn: baked({ ...nm('wood', .8), roughness: .62 }, { lm: tex.lm_furn, lmax: L.furn, env: .9, hole: true }),
      door: baked({ ...nm('wood', .8), roughness: .62 }, { lm: tex.lm_furn, lmax: L.furn, env: .9 }),   // the same wood without the doorway cut out of it, for the leaves that swing in it
      wood: baked({ ...nm('wood', .8), roughness: .62 }, { lmax: L.small, env: .9 }), cloth: baked({ roughness: .95 }, { lmax: L.small, env: .3, kind: 2 }), gloss: baked({ roughness: .28 }, { lmax: L.small, env: 1, kind: 3 }), metal: baked({ roughness: .36, metalness: .75 }, { lmax: L.small, env: 1.6, kind: 4 }),
      banner: baked({ map: tex.banner, roughness: .95, side: THREE.DoubleSide }, { lmax: L.small, env: .3, kind: 2 }), under: new THREE.MeshBasicMaterial({ color: '#050302' }),
      emit: new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.4, 1.5) })
    };
    this.doorMat = mats.door; const pickMat = p => p.name === 'floor' ? mats.floor : p.lm === 'shell' ? (p.mat === 'wood' ? mats.shellW : mats.shellP) : p.lm === 'furn' ? mats.furn : mats[p.mat];
    for (const n in geo) {
      const g = geo[n], p = g.userData; if (n === 'glass') continue; const o = new THREE.Mesh(g, pickMat(p)); o.name = n; o.receiveShadow = p.mat !== 'emit' && p.mat !== 'under'; S.add(o);
      if (p.name === 'floor' || p.mat === 'under') this.hide.push(o); if (p.pos) { o.position.set(...p.pos); o.rotation.order = 'YZX'; this.gears.push(o); }
      o.matrixAutoUpdate = !!p.pos; o.updateMatrix();
    }
    this.glassMat = new THREE.ShaderMaterial({ uniforms: { t: { value: tex.glass }, k: { value: 1 }, uG: { value: new THREE.Color(1, 1, 1) }, uTime: furShared.uTime }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D t; uniform float k,uTime; uniform vec3 uG; varying vec2 vU; void main(){ vec3 c=texture2D(t,vU).rgb; vec2 q=vU-vec2(.50,.62); float sun=exp(-dot(q*vec2(1.,1.35),q*vec2(1.,1.35))*5.); c*=c*.35+.75; gl_FragColor=vec4(c*(1.15+1.9*sun)*vec3(1.08,.98,.80)*uG*k,1.); }` });
    S.add(new THREE.Mesh(geo.glass, this.glassMat));
    // the sun: a far spot so three can project the glass and cast shadows
    const sj = head.sun, sun = this.sun = new THREE.SpotLight(new THREE.Color(...sj.color), sj.intensity, 0, sj.angle / 2, 0, 0); sun.position.set(...sj.pos); sun.target.position.set(...sj.target); sun.map = tex.cookie; sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 34; sun.shadow.camera.far = 62; sun.shadow.bias = -.0012; sun.shadow.normalBias = .012; sun.shadow.radius = 3.4; S.add(sun, sun.target); this.sun0 = sun.color.clone(); this.cookie = tex.cookie; this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.sunDir = new THREE.Vector3(...sj.pos).sub(new THREE.Vector3(...sj.target)).normalize(); furShared.uSunDir.value.copy(this.sunDir);
    // CPU copy of the cookie: tells each bear how much coloured sun it stands in
    const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(tex.cookie.image, 0, 0, 48, 48); this.ck = x.getImageData(0, 0, 48, 48).data; this._v = new THREE.Vector3();
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun);
    // soft contact shadows
    const gm = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, vertexShader: 'attribute vec4 aB; attribute vec3 aH; varying vec2 vU; varying float vK; void main(){ vU=uv*2.-1.; vK=aB.w; vec3 p=position*aB.z; p.y+=.022+aH.x+p.x*aH.y+p.z*aH.z+(abs(aH.y)+abs(aH.z))*.05; p.x+=aB.x; p.z+=aB.y; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_Position.z-=.0008*gl_Position.w; }', fragmentShader: 'varying vec2 vU; varying float vK; void main(){ float d=length(vU); float a=pow(smoothstep(1.,.08,d),1.35)*vK; gl_FragColor=vec4(vec3(1.-a)*vec3(1.,.98,.96),1.); }' });
    const ig = new THREE.InstancedBufferGeometry(); ig.index = gm.index; ig.setAttribute('position', gm.attributes.position); ig.setAttribute('uv', gm.attributes.uv); this.blobA = new THREE.InstancedBufferAttribute(new Float32Array(64 * 4), 4); this.blobA.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('aB', this.blobA); this.blobH = new THREE.InstancedBufferAttribute(new Float32Array(64 * 3), 3); this.blobH.setUsage(THREE.DynamicDrawUsage); ig.setAttribute('aH', this.blobH); ig.instanceCount = 0; this.blobs = new THREE.Mesh(ig, this.blobMat); this.blobs.frustumCulled = false; this.blobs.renderOrder = 1; S.add(this.blobs); this.hide.push(this.blobs); this.nb = 0;
    // dust
    const N = 900, dp = new Float32Array(N * 3), dr = new Float32Array(N); for (let i = 0; i < N; i++) { dp[i * 3] = (Math.random() - .5) * 15; dp[i * 3 + 1] = Math.random() * 6.5; dp[i * 3 + 2] = (Math.random() - .5) * 15; dr[i] = Math.random(); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('r', new THREE.BufferAttribute(dr, 1)); this.dustU = { uTime: furShared.uTime, uM: { value: sun.shadow.matrix }, tC: { value: tex.cookie }, uPx: { value: 900 } };
    const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: this.dustU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute float r; uniform float uTime,uPx; uniform mat4 uM; uniform sampler2D tC; varying vec3 vC; void main(){ vec3 p=position; float t=uTime*(.12+.2*r); p+=vec3(sin(t+r*40.),sin(t*.7+r*90.)*.7,cos(t*.8+r*60.))*.5; p.y=mod(p.y-uTime*.03*(r+.3),6.5);
      vec4 s=uM*vec4(p,1.); s.xyz/=s.w; vec3 c=(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)?textureLod(tC,s.xy,3.).rgb:vec3(0.); float tw=.5+.5*sin(uTime*(1.+r*3.)+r*70.); vC=(c*3.2+vec3(.035,.024,.013))*vec3(1.,.86,.62)*tw; vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPx*(.006+.012*r*r)/-m.z,1.,9.); vC*=smoothstep(.5,1.5,-m.z); }`, fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*smoothstep(1.,.1,d),1.); }' })); dust.frustumCulled = false; dust.renderOrder = 4; S.add(dust); this.hide.push(dust); this.room = [dust, ...S.children.filter(o => o.isMesh && o !== this.blobs)];
  }
  sunAt(p, out) {
    const v = this._v.copy(p).applyMatrix4(this.sun.shadow.matrix); if (v.x < 0 || v.x > 1 || v.y < 0 || v.y > 1) return out.setRGB(0, 0, 0);
    const X = v.x * 47, Y = (1 - v.y) * 47, x = X | 0, y = Y | 0; let r = 0, g = 0, b = 0; for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const q = (clamp(y + j, 0, 47) * 48 + clamp(x + i, 0, 47)) * 4; r += this.ck[q]; g += this.ck[q + 1]; b += this.ck[q + 2]; }
    const k = 1 / (16 * 255); return out.setRGB((r * k) ** 1.6, (g * k) ** 1.6 * .88, (b * k) ** 1.6 * .7);
  }
  blob(x, z, size, a, y = 0, sx = 0, sz = 0) { if (this.nb < 64) { this.blobH.setXYZ(this.nb, y, sx, sz); this.blobA.setXYZW(this.nb++, x, z, size, a); } }
  update(dt) { this.t += dt; this.light(1 - Math.exp(-.8 * dt)); if (this.gears[0]) { this.gears[0].rotation.z += dt * .16; this.gears[1].rotation.z -= dt * .224; } this.blobs.geometry.instanceCount = this.nb; this.blobA.needsUpdate = this.blobH.needsUpdate = true; this.nb = 0; }
}
