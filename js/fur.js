// Shell fur for the plush bears. Everything (patches, seams, pile length, dye) is evaluated from the rest-pose position, so no UVs or textures are needed.
import * as THREE from 'three';
export const furShared = { uKey: { value: new THREE.Color(1.05, .98, .92) }, uNoise: { value: null }, uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, .5, -1) } };
const REST = /* glsl */`
float ell(vec2 p, vec2 c, vec2 r){ return length((p-c)/r); }
// x: patch (muzzle, belly, ears, pads)  y: nose  z: pile length  w: seam
vec4 regions(vec3 p, vec3 n){
  vec2 a = vec2(abs(p.x), p.y); float front = step(.02, p.z);
  float muz = (1.-smoothstep(.97,1.03, ell(a, vec2(0.,.713), vec2(.121,.098)))) * front;
  float bel = (1.-smoothstep(.97,1.03, ell(a, vec2(0.,.436), vec2(.142,.150)))) * front * step(p.y,.60);
  float ear = (1.-smoothstep(.93,1.07, ell(a, vec2(.205,.912), vec2(.052,.056)))) * smoothstep(.0,.35, n.z);
  float pad = smoothstep(.024,.018, p.y) * step(p.y,.05);
  float paw = 1.-smoothstep(.045,.050, distance(vec3(a,p.z), vec3(.535,.523,.0)));
  float nose = (1.-smoothstep(.96,1.04, ell(a, vec2(0.,.747), vec2(.066,.049)))) * step(.12, p.z);
  float eye = smoothstep(.022,.040, distance(a, vec2(.066,.826)));
  float brow = smoothstep(.010,.024, abs(a.y-mix(.842,.884,clamp((a.x-.026)/.086,0.,1.)))+max(0.,a.x-.115)*2.);
  float mouth = smoothstep(.004,.016, abs(a.y-(.662+.020*pow(a.x/.066,1.7)))+max(0.,a.x-.07)*2.);
  float face = front*step(.6,p.y); float len = mix(1., min(min(eye,brow),mouth)*.75+.12, face);
  len *= mix(1.,.34,nose); len *= mix(1.,.65,muz); len *= mix(1.,.45,pad);
  float seamOn = (1.-nose)*(1.-pad)*(1.-ear)*(1.-smoothstep(.0,.02, abs(p.x)-.02));
  float seam = (1.-smoothstep(.0012,.0055, abs(p.x)))*seamOn;
  float rim = max(1.-abs(ell(a,vec2(0.,.436),vec2(.142,.150))-1.)*26., 0.)*front*step(p.y,.60);
  seam = max(seam, rim*.75);
  return vec4(max(max(max(muz,bel),max(ear,paw)),pad), nose, len*(1.-.75*seam), seam);
}`;
export function furMaterial(look, { shells = true, a2c = true } = {}) {
  const u = {
    ...furShared, uLen: { value: look.len ?? .015 }, uBody: { value: new THREE.Color(look.body) }, uPatch: { value: new THREE.Color(look.patch) }, uNose: { value: new THREE.Color(look.nose) },
    uTan: { value: new THREE.Color(look.tan ?? '#c08a4e') }, uTanPad: { value: new THREE.Color(look.tanPad ?? '#b3241f') }, uDye: { value: 1 }, uFlash: { value: new THREE.Color(0, 0, 0) }, uLag: { value: new THREE.Vector3() },
    uRim: { value: new THREE.Color(0, 0, 0) }, uAO: { value: 1 }, uGlow: { value: new THREE.Color(0, 0, 0) }
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, alphaToCoverage: shells && a2c });
  m.userData.u = u; m.customProgramCacheKey = () => 'fur' + shells + a2c;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aShell; attribute vec4 ao; varying vec3 vRest; varying vec3 vRestN; varying float vShell; varying float vAo; uniform float uLen; uniform vec3 uLag; uniform float uTime;
      ${REST}`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vRest = position; vRestN = normal; vShell = aShell; vAo = ao.x;
      { float L = uLen * regions(position, normal).z; vec3 N = normalize(objectNormal);
        vec3 droop = vec3(0.,-.30,0.) - uLag; droop -= N*min(0.,dot(droop,N)+.0)*.9;
        transformed += (N*aShell + droop*aShell*aShell*.55) * L; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D uNoise; varying vec3 vRest; varying vec3 vRestN; varying float vShell; varying float vAo;
      uniform vec3 uBody,uPatch,uNose,uTan,uTanPad,uFlash,uRim,uSunDir,uGlow,uKey; uniform float uDye,uAO,uTime; vec4 gReg; vec3 gN2;
      ${REST}`).replace('#include <color_fragment>', `
      gReg = regions(vRest, normalize(vRestN));
      vec3 q = vRest*13.5; vec3 lo = texture(uNoise, vRest*1.7).rgb; vec3 mid = texture(uNoise, vRest*3.1+.3).rgb;
      q += (mid.brg-.5)*.34*vShell + (lo.brg-.5)*.16*vShell;                                   // loops curl as they rise
      vec4 st = texture(uNoise, q); gN2 = texture(uNoise, q+vec3(.021,.0,.013)).rgb;
      float tall = mix(.5,1.,st.g)*mix(.75,1.05,mid.b);
      float a = vShell < .001 ? 1. : smoothstep(-.06,.20,(1.-vShell/tall)*.98-st.r*.92);
      if (a < .04) discard;
      ${a2c ? '' : 'if (vShell>.001 && a<.5) discard; a=1.;'}
      vec3 body = uBody, pat = uPatch; float isPad = smoothstep(.03,.02,vRest.y)+(1.-smoothstep(.045,.050,distance(vec3(abs(vRest.x),vRest.yz),vec3(.535,.523,.0))));
      float drain = smoothstep(-.12,.12, uDye*1.4-.2 - (1.05-vRest.y) + (mid.b-.5)*.35 );   // dye runs out from the feet up
      drain = uDye>.999 ? 1. : drain;
      body = mix(uTan, body, drain); pat = mix(mix(uTan*1.25+.05, uTanPad, clamp(isPad,0.,1.)), pat, drain);
      vec3 col = mix(body, pat, gReg.x); col = mix(col, uNose, gReg.y);
      col *= mix(.93,1.08,st.g) * mix(.84,1.13,mid.b) * mix(.92,1.07,lo.b);
      col *= mix(1.,.45,gReg.w*(1.-vShell*.4));
      col += edgeWet(uDye, drain, uTanPad);
      float depthAO = mix(.48,1.16, pow(vShell,.8)); if (vShell<.001) depthAO=.44;
      diffuseColor = vec4(col*mix(1.,depthAO,mix(1.,.6,gReg.y)), a);`).replace('void main() {', `vec3 edgeWet(float d,float k,vec3 c){ return c*(k*(1.-k))*1.6*step(d,.999); }
      void main() {`).replace('#include <normal_fragment_maps>', `
      { vec3 g = vec3(texture(uNoise,vRest*3.1+vec3(.02,0.,0.)+.3).b, texture(uNoise,vRest*3.1+vec3(0.,.02,0.)+.3).b, texture(uNoise,vRest*3.1+vec3(0.,0.,.02)+.3).b)-mid.b;
        vec3 h = vec3(st.r-gN2.r, st.g-.5, gN2.r-st.r); normal = normalize(normal - g*1.7 + h*.10); }`).replace('#include <aomap_fragment>', `
      { float o = mix(1., vAo, .9)*uAO; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11)))*(col/max(.02,dot(col,vec3(.3,.59,.11)))), .55); reflectedLight.indirectDiffuse *= o*o; reflectedLight.directDiffuse *= mix(1.,o,.5); reflectedLight.indirectSpecular *= .15*o; reflectedLight.directSpecular *= .12; }`).replace('#include <opaque_fragment>', `
      { vec3 V = normalize(vViewPosition); float ndv = saturate(dot(normalize(vNormal), V)); float f = pow(1.-ndv, 2.6);
        { vec3 nv = normalize(normal), K = normalize(vec3(.42,.62,.70)); float w = saturate(dot(nv,K)*.62+.38); w *= w;   // soft key that follows the camera, so faces always read
          outgoingLight += diffuseColor.rgb*uKey*w*mix(.35,1.,vAo); }
        vec3 fuzz = reflectedLight.indirectDiffuse*f*1.9 + diffuseColor.rgb*uKey*pow(1.-ndv,1.8)*(.10+.45*vShell); vec3 Lv = normalize((viewMatrix*vec4(uSunDir,0.)).xyz);
        float back = pow(saturate(dot(-V,Lv)*.6+.4),2.); float lit = saturate(dot(normalize(vNormal),Lv)*.8+.45);
        fuzz += uRim*back*lit*pow(1.-ndv,1.7)*(.30+.95*vShell)*mix(vec3(1.),col*2.2,.65)*smoothstep(-.01,.14,vRest.y);
        outgoingLight += fuzz*(vAo) + uFlash*(.35+f*1.6) + uGlow*f; }
      #include <opaque_fragment>`);
  };
  return m;
}
/** Wrap a skinned geometry so one draw call renders the skin plus N fur shells. */
export function shellGeometry(g, max = 20) {
  const i = new THREE.InstancedBufferGeometry(); i.index = g.index;
  for (const k in g.attributes) i.setAttribute(k, g.attributes[k]);
  i.setAttribute('aShell', new THREE.InstancedBufferAttribute(new Float32Array(max), 1)); i.instanceCount = max;
  i.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 2); i.userData.n = -1;
  return i;
}
export function setShells(g, n) {
  if (g.userData.n === n) return; g.userData.n = n; const a = g.attributes.aShell;
  // drawn outermost first so early-z throws away most hidden layers
  for (let i = 0; i <= n; i++) a.array[i] = n ? (n - i) / n : 0;
  a.needsUpdate = true; g.instanceCount = n + 1;
}
