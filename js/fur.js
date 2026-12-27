// Shell fur for the plush bears. Everything (patches, seams, pile length, dye) is evaluated from the rest-pose position, so no UVs or textures are needed.
import * as THREE from 'three';
export const furShared = { uPropS: { value: 1 }, uHard: { value: 0 }, uKey: { value: new THREE.Color(1.05, .98, .92) }, uNoise: { value: null }, uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, .5, -1) } };
/** Wind over everybody, in the world. The roof turns it up. */
export const wind = new THREE.Vector3();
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
export function furMaterial(look, { shells = true, a2c = true, share = null } = {}) {
  const u = share || {
    ...furShared, uLen: { value: look.len ?? .020 }, uBody: { value: new THREE.Color(look.body) }, uPatch: { value: new THREE.Color(look.patch) }, uNose: { value: new THREE.Color(look.nose) },
    uTan: { value: new THREE.Color(look.tan ?? '#c08a4e') }, uTanPad: { value: new THREE.Color(look.tanPad ?? '#b3241f') }, uDye: { value: 1 }, uFlash: { value: new THREE.Color(0, 0, 0) }, uLag: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3() }, uHit: { value: new THREE.Vector4(0, 0, 0, 0) }, uSoak: { value: new THREE.Vector4(0, 0, 0, 0) },
    uRim: { value: new THREE.Color(0, 0, 0) }, uAO: { value: 1 }, uEnvT: { value: new THREE.Color(1, 1, 1) }, uSunK: { value: 1 }, uGlow: { value: new THREE.Color(0, 0, 0) },
    uFade: { value: 1 }, uCut: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, uCutT: { value: new THREE.Vector3() }, uCutN: { value: 0 }, uCutC: { value: new THREE.Color(.4, 1.6, 3) }
  };
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, alphaToCoverage: shells && a2c });
  m.userData.u = u; m.customProgramCacheKey = () => 'fur' + shells + a2c;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aShell; attribute vec4 ao; varying vec3 vRest; varying vec3 vRestN; varying float vShell; varying float vAo; uniform float uLen; uniform vec3 uLag,uWind; uniform vec4 uHit,uSoak; uniform float uTime;
      ${REST}`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
      vRest = position; vRestN = normal; vShell = aShell; vAo = ao.x;
      { float wt = uSoak.y*(1.-smoothstep(uSoak.x-.05,uSoak.x+.05,position.y)); float L = uLen * regions(position, normal).z * (1.-.38*wt); vec3 N = normalize(objectNormal);
        vec3 droop = vec3(0.,-.30,0.) - uLag + uWind*(.55+.45*sin(uTime*13.+position.y*19.+position.x*11.)); { float hd=distance(position,uHit.xyz); float hk=exp(-hd*hd*46.)*uHit.w; transformed -= N*hk; droop += normalize(position-uHit.xyz+vec3(1e-4))*clamp(hk*26.,-1.,1.)*exp(-hd*3.); } droop.y -= .9*wt; droop -= N*min(0.,dot(droop,N)+.0)*.9;
        transformed += (N*aShell + droop*aShell*aShell*.55) * L; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D; uniform sampler3D uNoise; varying vec3 vRest; varying vec3 vRestN; varying float vShell; varying float vAo;
      uniform vec3 uBody,uPatch,uNose,uTan,uTanPad,uFlash,uRim,uSunDir,uGlow,uKey; uniform vec3 uEnvT; uniform float uSunK; uniform float uDye,uAO,uTime,uFade,uCutN,uHard; uniform vec4 uSoak; float gWet, gSnow; uniform vec4 uCut[3]; uniform vec3 uCutT,uCutC; vec4 gReg; vec3 gN2; float gSlit, gHot;
      // sword cuts live on the resting bear: x = open slit, y = still glowing
      vec2 cuts(vec3 p, float n){ vec2 o = vec2(0.); for(int i=0;i<3;i++){ vec4 c = uCut[i]; float L = abs(c.w); if (L < .01 || p.z*c.w < 0.) continue; vec2 d = p.xy-c.xy; float cs = cos(c.z), sn = sin(c.z); vec2 q = vec2(d.x*cs+d.y*sn, -d.x*sn+d.y*cs); float u = q.x/L; if (abs(u) > 1.) continue; float w = .0135*(1.-u*u); float k = smoothstep(w, w*.45, abs(q.y+(n-.5)*.012)); o = max(o, vec2(k, k*exp(-uCutT[i]*3.2))); } return o; }
      ${REST}`).replace('#include <color_fragment>', `
      gReg = regions(vRest, normalize(vRestN));
      vec3 q = vRest*13.5; vec3 lo = texture(uNoise, vRest*1.7).rgb; vec3 mid = texture(uNoise, vRest*3.1+.3).rgb;
      q += (mid.brg-.5)*.34*vShell + (lo.brg-.5)*.16*vShell;                                   // loops curl as they rise
      vec4 st = texture(uNoise, q); gN2 = texture(uNoise, q+vec3(.021,.0,.013)).rgb;
      float tall = mix(.5,1.,st.g)*mix(.75,1.05,mid.b);
      float a = vShell < .001 ? 1. : smoothstep(-.06,.20,(1.-vShell/tall)*.98-st.r*.92);
      if (a < .04) discard;
      ${a2c ? 'if (uHard > .5) { if (vShell > .001 && a < .5) discard; a = 1.; }' : 'if (vShell>.001 && a<.5) discard; a=1.;'}
      vec3 body = uBody, pat = uPatch; float isPad = smoothstep(.03,.02,vRest.y)+(1.-smoothstep(.045,.050,distance(vec3(abs(vRest.x),vRest.yz),vec3(.535,.523,.0))));
      float drain = smoothstep(-.12,.12, uDye*1.4-.2 - (1.05-vRest.y) + (mid.b-.5)*.35 );   // dye runs out from the feet up
      drain = uDye>.999 ? 1. : uDye<.001 ? 0. : drain;
      body = mix(uTan, body, drain); pat = mix(mix(uTan*1.25+.05, uTanPad, clamp(isPad,0.,1.)), pat, drain);
      vec3 col = mix(body, pat, gReg.x); col = mix(col, uNose, gReg.y);
      col *= mix(.80,1.17,st.g) * mix(.94,1.06,mid.b) * mix(.95,1.05,lo.b);
      col *= mix(1.,.45,gReg.w*(1.-vShell*.4));
      gWet = uSoak.y <= 0. ? 0. : uSoak.y*(1.-smoothstep(uSoak.x-.05,uSoak.x+.04, vRest.y+(mid.b-.5)*.14+(lo.r-.5)*.10)); col *= mix(vec3(1.), vec3(.50,.55,.62), gWet);
      gSnow = 0.; if (uSoak.z > 0.) { float up = dot(normalize(vNormal), viewMatrix[1].xyz); gSnow = smoothstep(.98-uSoak.z*.72, 1.24-uSoak.z*.72, up+(mid.b-.5)*.55+(st.g-.5)*.22)*smoothstep(0.,.12,uSoak.z); col = mix(col, vec3(.84,.89,.97), gSnow); }
      col += edgeWet(uDye, drain, uTanPad);
      float depthAO = mix(.40,1.20, pow(vShell,.75)); if (vShell<.001) depthAO=.44;
      ${shells ? '' : 'depthAO = .98;'}
      gSlit = 0.; gHot = 0.; if (uCutN > .5) { vec2 k = cuts(vRest, mid.b); gSlit = k.x; gHot = k.y; if (gSlit > .5 && vShell > .62) discard; col = mix(col, vec3(.90,.86,.78)*mix(.62,1.12,st.g), gSlit*.94); }   // stuffing shows through
      if (uFade < 1.) { if (uHard > .5) { ivec2 bp = ivec2(gl_FragCoord.xy) & 3; int bi = (bp.x ^ bp.y) * 4 + bp.y * 2; float bt = (float((bi & 15)) + .5) / 16.; if (uFade < bt) discard; } else { a *= uFade; if (a < .04) discard; } }
      diffuseColor = vec4(col*mix(1.,depthAO,mix(1.,.6,gReg.y)*(1.-gSlit*.5)), a);`).replace('void main() {', `vec3 edgeWet(float d,float k,vec3 c){ return c*(k*(1.-k))*1.6*step(d,.999); }
      void main() {`).replace('#include <normal_fragment_maps>', `
      { vec3 g = vec3(texture(uNoise,vRest*3.1+vec3(.02,0.,0.)+.3).b, texture(uNoise,vRest*3.1+vec3(0.,.02,0.)+.3).b, texture(uNoise,vRest*3.1+vec3(0.,0.,.02)+.3).b)-mid.b;
        vec3 h = vec3(st.r-gN2.r, st.g-.5, gN2.r-st.r); normal = normalize(normal - g*.75 + h*.24); }`).replace('#include <aomap_fragment>', `
      { float o = mix(1., vAo, .9)*uAO; reflectedLight.indirectDiffuse *= uEnvT; reflectedLight.indirectSpecular *= uEnvT; reflectedLight.directDiffuse *= uSunK; reflectedLight.directSpecular *= uSunK; reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.59,.11)))*(col/max(.02,dot(col,vec3(.3,.59,.11)))), .55); reflectedLight.indirectDiffuse *= o*o; reflectedLight.directDiffuse *= mix(1.,o,.5); reflectedLight.indirectSpecular *= .15*o; reflectedLight.directSpecular *= .12; }`).replace('#include <opaque_fragment>', `
      { vec3 V = normalize(vViewPosition); float ndv = saturate(dot(normalize(vNormal), V)); float f = pow(1.-ndv, 2.6);
        { vec3 nv = normalize(normal), K = normalize(vec3(.42,.62,.70)); float w = saturate(dot(nv,K)*.62+.38); w *= w;   // soft key that follows the camera, so faces always read
          outgoingLight += diffuseColor.rgb*uKey*w*mix(.35,1.,vAo); }
        if (gWet > .01) { vec3 H = normalize(normalize(vec3(.42,.62,.70))+V); float sp = pow(saturate(dot(normalize(mix(normalize(vNormal),normalize(normal),.6)),H)),26.); outgoingLight += uKey*sp*gWet*(.10+.35*st.g)*(.3+.7*vAo); }
        vec3 fuzz = reflectedLight.indirectDiffuse*f*1.9*(1.-.5*gWet) + diffuseColor.rgb*uKey*pow(1.-ndv,1.6)*(.12+.80*vShell)*(.6+.8*st.g); vec3 Lv = normalize((viewMatrix*vec4(uSunDir,0.)).xyz);
        float back = pow(saturate(dot(-V,Lv)*.6+.4),2.); float lit = saturate(dot(normalize(vNormal),Lv)*.8+.45);
        fuzz += uRim*back*lit*pow(1.-ndv,1.7)*(.30+.95*vShell)*mix(vec3(1.),col*2.2,.65)*smoothstep(-.01,.14,vRest.y);
        outgoingLight += fuzz*(vAo) + uFlash*(.35+f*1.6) + uGlow*f + uCutC*gHot*1.4; }
      { float mx = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (mx > .55 && gHot < .01) { vec3 o = outgoingLight*(.55 + .48*(1.-exp(-(mx-.55)/.48)))/mx; float l = dot(o, vec3(.3,.59,.11)); outgoingLight = max(vec3(0.), mix(vec3(l), o, 1. + min(1., (mx-.55)*1.4)*(o.b > o.r ? .55 : -.10))); } }   // full sun must not bleach the dye out of them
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
