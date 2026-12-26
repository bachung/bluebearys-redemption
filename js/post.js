// HDR pipeline: MSAA scene -> ray-marched light shafts (half res) -> bloom -> film grade.
import * as THREE from 'three';
import { airPass, aimAir } from './air.js';
const VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (u, f, extra = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, defines: {}, ...extra });
export class Post {
  constructor(r, world, noise) {
    this.r = r; this.world = world; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad); this.q = { samples: 4, shafts: 22, bloom: true, ao: true, blur: .5, sharp: .35, grain: true, bright: 1 }; this.pv = new THREE.Matrix4(); this.hasPv = false; this.air = null; this.airQ = .011;
    this.sh = pass({ tD: { value: null }, tC: { value: null }, tS: { value: null }, uN: { value: noise }, uIP: { value: new THREE.Matrix4() }, uIV: { value: new THREE.Matrix4() }, uM: { value: null }, uCam: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uT: { value: 0 }, uF: { value: 0 }, uK: { value: .062 } }, `
      precision highp sampler2DShadow; precision highp sampler3D; varying vec2 vU; uniform sampler2D tD,tC; uniform sampler2DShadow tS; uniform sampler3D uN; uniform mat4 uIP,uIV,uM; uniform vec3 uCam,uSun; uniform float uT,uF,uK;
      void main(){ float d=texture2D(tD,vU).r; vec4 p=uIP*vec4(vec3(vU,d)*2.-1.,1.); p/=p.w; vec3 w=(uIV*vec4(p.xyz,1.)).xyz; vec3 dir=w-uCam; float L=length(dir); dir/=L; L=min(L,20.);
        float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))+uF*.618); vec3 s=vec3(0.); float dt=L/float(STEPS);
        float mu=dot(dir,uSun); float ph=.34+.9*pow(max(0.,.5+.5*mu),5.);
        for(int i=0;i<STEPS;i++){ vec3 q=uCam+dir*(float(i)+j)*dt; if(q.y<0.||q.y>8.||q.z<-8.6) continue; vec4 l=uM*vec4(q,1.); l.xyz/=l.w; if(l.x<.01||l.x>.99||l.y<.01||l.y>.99) continue;
          float v=texture(tS,vec3(l.xy,l.z-.0009)); float n=texture(uN,q*vec3(.05,.07,.05)+vec3(uT*.006,-uT*.004,uT*.003)).b; n=mix(.35,1.55,n);
          s+=textureLod(tC,l.xy,2.6).rgb*v*n*exp(-q.y*.05); }
        gl_FragColor=vec4(s*dt*ph*uK*vec3(1.,.88,.66),1.); }`, { defines: { STEPS: 22 } });
    this.down = pass({ t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }, `varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float th; vec3 s(vec2 o){ vec3 c=min(texture2D(t,vU+o*px).rgb,vec3(24.)); if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th*.6,th*2.2,l);} return c; }
      void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625; gl_FragColor=vec4(c,1.); }`);
    this.up = pass({ t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, `varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(t,vU+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(c/16.*k,1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    // ambient occlusion from depth alone, half res: grounds the bears against the floor and each other
    this.ao = pass({ tD: { value: null }, uIP: { value: new THREE.Matrix4() }, uP: { value: new THREE.Vector2(1, 1) }, px: { value: new THREE.Vector2() }, uR: { value: .30 } }, `
      varying vec2 vU; uniform sampler2D tD; uniform mat4 uIP; uniform vec2 uP,px; uniform float uR;
      // always read the middle of a depth texel: a half-res pixel sits on the corner of four, and rounding there turned whole rows into creases
      vec3 P(vec2 u){ u=(floor(u/px)+.5)*px; vec4 p=uIP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec2 U=clamp((floor(gl_FragCoord.xy)*2.+.5)*px,px*1.5,1.-px*1.5); vec3 p=P(U); if(-p.z>16.){ gl_FragColor=vec4(1.,-p.z,0.,1.); return; } vec3 r=P(U+vec2(px.x,0.))-p,l=p-P(U-vec2(px.x,0.)),u=P(U+vec2(0.,px.y))-p,d=p-P(U-vec2(0.,px.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
        float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))); vec2 R=min(vec2(.22),uP*uR/max(.4,-p.z)*.5); float o=0.;
        for(int i=0;i<12;i++){ float k=(float(i)+j)/12., a=(float(i)+j)*2.39996; vec3 v=P(U+vec2(cos(a),sin(a))*R*k)-p; float L=length(v); o+=max(0.,dot(v,n)/(L+1e-4)-.14)*smoothstep(uR*1.6,uR*.35,L); }
        gl_FragColor=vec4(1.-min(1.,o/12.*2.3),-p.z,0.,1.); }`);
    this.aob = pass({ t: { value: null }, px: { value: new THREE.Vector2() } }, `varying vec2 vU; uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,vU).rg; float s=0.,W=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 q=texture2D(t,vU+(vec2(x,y)+.5)*px).rg; float w=max(1e-3,1.-abs(q.g-c.g)*5.); s+=q.r*w; W+=w; } gl_FragColor=vec4(s/W,c.g,0.,1.); }`);
    // depth of field: half-res gather; sharp foreground never bleeds into the blur behind it
    this.dof = pass({ t: { value: null }, tD: { value: null }, uNF: { value: new THREE.Vector2(.05, 60) }, uFoc: { value: 3 }, uDof: { value: 0 }, uA: { value: 1.7 } }, `varying vec2 vU; uniform sampler2D t,tD; uniform vec2 uNF; uniform float uFoc,uDof,uA;
      float Z(vec2 u){ float z=texture2D(tD,u).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); } float C(float d){ return clamp(d>uFoc?(d-uFoc-.55)/(d*.55+.6):(uFoc-d-.8)/(uFoc*.8),0.,1.); }
      void main(){ float d0=Z(vU), c0=C(d0); float R=.022*uDof; vec3 s=min(texture2D(t,vU).rgb,vec3(14.)); float W=1.; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;
        for(int i=0;i<28;i++){ float r=sqrt((float(i)+.5)/28.), a=float(i)*2.39996+j; vec2 u=vU+vec2(cos(a)/uA,sin(a))*r*R*max(c0,.35); float d=Z(u), c=C(d); float w=d<d0-.35?c:1.; w*=smoothstep(0.,.25,max(c,.02)); vec3 q=min(texture2D(t,u).rgb,vec3(14.)); w*=1.+.35*min(dot(q,vec3(.33)),4.); s+=q*w; W+=w; } gl_FragColor=vec4(s/W,smoothstep(.04,.45,c0*min(1.,uDof*1.5))); }`);
    this.fin = pass({ tA: { value: null }, uPV: { value: new THREE.Matrix4() }, uIVP: { value: new THREE.Matrix4() }, uBlur: { value: 0 }, uFoc: { value: 3 }, uSharp: { value: 0 }, uGrain: { value: 1 }, uGain: { value: 1 }, px: { value: new THREE.Vector2() }, tDof: { value: null }, uDof: { value: 0 }, uFlash: { value: 0 }, uFd: { value: .02 }, uFm: { value: 30 }, uTint: { value: new THREE.Color(1.05, 1, .93) }, uFog: { value: new THREE.Color(.30, .19, .105) }, uHK: { value: 1 }, t: { value: null }, tB: { value: null }, tH: { value: null }, tD: { value: null }, hpx: { value: new THREE.Vector2() }, uE: { value: 1 }, uB: { value: .5 }, uT: { value: 0 }, uHurt: { value: 0 }, uSlow: { value: 0 }, uFade: { value: 0 }, uCA: { value: 0 }, uNF: { value: new THREE.Vector2(.05, 60) }, uWarm: { value: 0 }, uLk: { value: new THREE.Vector4(1, 1, 0, 0) }, uLt: { value: new THREE.Vector3(1, 1, 1) }, uLr: { value: 0 } }, `
      varying vec2 vU; uniform sampler2D t,tB,tH,tD,tDof,tA; uniform mat4 uPV,uIVP; uniform vec2 px; uniform float uBlur,uFoc,uSharp,uGrain,uGain; uniform vec3 uTint,uFog; uniform float uDof,uFlash,uHK,uFd,uFm; uniform vec2 hpx,uNF; uniform float uE,uB,uT,uHurt,uSlow,uFade,uCA,uWarm,uLr; uniform vec4 uLk; uniform vec3 uLt;
      float LD(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
      vec3 aces(vec3 v){ const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=a*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(b*v,0.,1.); }
      void main(){ vec2 c=vU-.5; float r2=dot(c,c); vec3 col; if(uCA>.0005){ vec2 o=c*r2*uCA; col=vec3(texture2D(t,vU+o).r,texture2D(t,vU).g,texture2D(t,vU-o).b);} else { col=texture2D(t,vU).rgb;
          #ifdef SHARP
          { vec3 a=texture2D(t,vU+vec2(px.x,0.)).rgb,b=texture2D(t,vU-vec2(px.x,0.)).rgb,d=texture2D(t,vU+vec2(0.,px.y)).rgb,e=texture2D(t,vU-vec2(0.,px.y)).rgb; const vec3 W=vec3(.3,.59,.11); float la=dot(a,W),lb=dot(b,W),ld=dot(d,W),le=dot(e,W),lc=dot(col,W); float mn=min(lc,min(min(la,lb),min(ld,le))),mx=max(lc,max(max(la,lb),max(ld,le))); float t2=clamp(lc+(lc-(la+lb+ld+le)*.25)*uSharp/(1.+(mx-mn)*2.),mn*.9,mx*1.06); col*=t2/max(lc,1e-4); }
          #endif
        }
        #ifdef MBLUR
        { float z0=texture2D(tD,vU).r; float d0=LD(z0), far=smoothstep(uFoc+.35,uFoc+1.6,d0); if(far>.01){ vec4 w=uIVP*vec4(vec3(vU,z0)*2.-1.,1.); w/=w.w; vec4 q=uPV*w; vec2 v=(vU-(q.xy/q.w*.5+.5))*uBlur*far; float L=length(v); if(L>.0012){ v*=min(1.,.045/L); float j=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5; vec3 s=col; float W=1.; for(int i=0;i<8;i++){ vec2 u=vU+v*((float(i)+.5+j)/8.-.5); float k=smoothstep(uFoc+.1,uFoc+.8,LD(texture2D(tD,u).r)); s+=min(texture2D(t,u).rgb,vec3(20.))*k; W+=k; } col=s/W; } } }
        #endif
        #ifdef AO
        { float o=texture2D(tA,vU).r; float lm=dot(col,vec3(.3,.59,.11)); o=mix(o,1.,smoothstep(.6,3.,lm)*.7); col*=mix(vec3(o*o*.4+o*.6),vec3(1.),vec3(.10,.03,.0)); }
        #endif
        if(uDof>.01){ vec4 q=texture2D(tDof,vU); col=mix(col,q.rgb,q.a); } float z=texture2D(tD,vU).r; float D=uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); D=min(D,uFm);
        vec3 h=vec3(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ float w=(x==0?2.:1.)*(y==0?2.:1.); h+=texture2D(tH,vU+vec2(x,y)*hpx*1.3).rgb*w; } h/=16.;
        float fog=1.-exp(-max(0.,D-2.)*uFd); if(z>.99996) fog*=.2; col=mix(col,uFog,fog*.62); col+=h*uHK; col+=texture2D(tB,vU).rgb*uB; col*=uE;
        float lum=dot(col,vec3(.2126,.7152,.0722)); col=mix(col,vec3(lum)*vec3(.80,.95,1.22),uSlow*.40);
        col=aces(col*1.02*uGain); float l2=dot(col,vec3(.2126,.7152,.0722)); col=mix(vec3(l2),col,1.10); col=mix(col,col*uTint,.6+uWarm); col+=vec3(.010,.004,.012)*(1.-l2);
        float vg=smoothstep(.95,.18,r2*1.75); col*=mix(.50,1.,vg); col=mix(col,col*vec3(1.15,.30,.24)+vec3(.12,0.,0.),uHurt*smoothstep(.06,.5,r2)); col=mix(col,vec3(1.),uFlash*.13*(1.-r2*1.2)); col*=1.-uFade;
        if(uLk.x+uLk.y+uLk.z!=2.||uLt.x!=1.){ float l3=dot(col,vec3(.2126,.7152,.0722)), k3=uLr*smoothstep(.30,.62,(col.r-max(col.g,col.b))/max(col.r,.02)); col=mix(vec3(l3),col,max(uLk.x,k3)); col=(pow(max(col,0.),vec3(uLk.y))*pow(.22,1.-uLk.y))*uLt*(1.-uLk.z)+uLk.z;
          if(uLk.w>0.){ float ft=floor(uT*18.); float fl=.95+.07*fract(sin(ft*12.98)*4375.5); col*=fl*mix(1.,smoothstep(1.05,.30,r2*2.),.55); float sx=fract(sin(floor(uT*3.)*7.13)*913.7); col+=.10*smoothstep(.0011,.0,abs(vU.x-sx-.004*sin(uT*9.)))*step(.72,fract(sin(floor(uT*3.)*3.7)*517.)); vec2 gp=floor(vU/px/2.2); col+=(fract(sin(dot(gp+ft*3.1,vec2(12.9898,78.233)))*43758.5453)-.5)*.040*(1.-l3*.6)*smoothstep(0.,.12,l3+.03); } }
        col=mix(col*12.92,1.055*pow(max(col,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,col)); float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453); col+=(n-.5)*.018*uGrain; gl_FragColor=vec4(col,1.); }`);
  }
  setSize(w, h) {
    this.w = w; this.h = h; for (const k of ['rt', 'hr']) this[k]?.dispose(); this.mips?.forEach(m => m.dispose()); this.rt?.depthTexture?.dispose();
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.q.samples, depthTexture: dt });
    this.ar?.dispose(); this.a2?.dispose(); this.ar = this.a2 = null; if (this.q.ao) { const a = { ...o, type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.LinearFilter }; this.ar = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), a); this.a2 = this.ar.clone(); } this.hasPv = false; this.dr?.dispose(); this.dr = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), o); this.hr = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), o); this.mips = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), o)); a >>= 1; b >>= 1; }
  }
  /** Compiles the passes that only turn up now and then. */
  warm() { this.vg ??= airPass(); for (const m of [this.vg, this.dof, this.down, this.up, this.sh]) { this.quad.material = m; this.r.setRenderTarget(this.hr); this.r.compile(this.sc, this.cam); } this.r.setRenderTarget(null); }
  draw(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  render(scene, cam, dt, bears = []) {
    const r = this.r, sun = this.world.sun, Mi = this.world.mirror; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; if (Mi.on && Mi.use) { r.autoClear = true; cam.updateMatrixWorld(); Mi.render(r, scene, cam, this.world.hide, bears); } r.setRenderTarget(this.rt); r.autoClear = true; r.render(scene, cam); r.autoClear = false; this.f = ((this.f || 0) + 1) % 64;
    const s = this.sh.uniforms, sm = sun.shadow.map; const shadowTex = sm && (sm.depthTexture || sm.texture);
    if (this.q.shafts && shadowTex && !this.world.pl) {
      if (this.sh.defines.STEPS !== this.q.shafts) { this.sh.defines.STEPS = this.q.shafts; this.sh.needsUpdate = true; }
      s.tD.value = this.rt.depthTexture; s.tC.value = sun.map; s.tS.value = shadowTex; s.uIP.value.copy(cam.projectionMatrixInverse); s.uIV.value.copy(cam.matrixWorld); s.uM.value = sun.shadow.matrix; s.uCam.value.setFromMatrixPosition(cam.matrixWorld); s.uSun.value.copy(this.world.sunDir); s.uT.value += dt; s.uF.value = 0; this.draw(this.sh, this.hr);
    } else if (this.q.shafts && this.world.pl && this.air?.air && this.air.airK > .02) {
      const m = this.vg, u = m.uniforms; u.uN.value = Math.max(8, Math.round(this.q.shafts * .8)); aimAir(m, this.air.air); u.tD.value = this.rt.depthTexture; u.uIP.value.copy(cam.projectionMatrixInverse); u.uIV.value.copy(cam.matrixWorld); u.uCam.value.setFromMatrixPosition(cam.matrixWorld); u.uK.value = this.airQ * (this.air.air.place.air ?? 1) * this.air.airK; this.draw(m, this.hr);
    } else { r.setRenderTarget(this.hr); r.clear(); }
    if (this.q.bloom) {
      const d = this.down.uniforms, u = this.up.uniforms; let src = this.rt; for (let i = 0; i < this.mips.length; i++) { d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.th.value = i ? 0 : 1.5; this.draw(this.down, this.mips[i]); src = this.mips[i]; }
      for (let i = this.mips.length - 1; i > 0; i--) { u.t.value = this.mips[i].texture; u.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); u.k.value = .82; this.draw(this.up, this.mips[i - 1]); }
    }
    const f = this.fin.uniforms, M = this.world.md, Q = this.q, D = this.fin.defines, want = { AO: Q.ao && !!this.ar, MBLUR: Q.blur > 0, SHARP: Q.sharp > 0 }; let ch = false; for (const k in want) if (!!D[k] !== want[k]) { if (want[k]) D[k] = 1; else delete D[k]; ch = true; } if (ch) this.fin.needsUpdate = true;
    if (want.AO) { const a = this.ao.uniforms; a.tD.value = this.rt.depthTexture; a.uIP.value.copy(cam.projectionMatrixInverse); a.uP.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]); a.px.value.set(1 / this.w, 1 / this.h); this.draw(this.ao, this.ar); this.aob.uniforms.t.value = this.ar.texture; this.aob.uniforms.px.value.set(1 / this.ar.width, 1 / this.ar.height); this.draw(this.aob, this.a2); f.tA.value = this.a2.texture; }
    f.px.value.set(1 / this.w, 1 / this.h); f.uSharp.value = Q.sharp * 2.2; f.uGrain.value = Q.grain ? 1 : 0; f.uGain.value = Q.bright; const vp = this._vp ??= new THREE.Matrix4(); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f.uIVP.value.copy(vp).invert(); f.uPV.value.copy(this.hasPv ? this.pv : vp); f.uBlur.value = Q.blur * Math.min(2, .0167 / Math.max(.004, dt)); this.pv.copy(vp); this.hasPv = true; f.uTint.value.copy(M.tint); { const h = this.world.hour; if (h) { f.uTint.value.multiply(h.c); f.uGain.value *= h.k; } } f.uFog.value.copy(M.fog); f.uFd.value = M.fd; f.uFm.value = this.world.pl ? 110 : 30; f.uHK.value = this.world.pl ? 1 : M.shaft; if (f.uDof.value > .01) { const d = this.dof.uniforms; d.t.value = this.rt.texture; d.tD.value = this.rt.depthTexture; d.uNF.value.set(cam.near, cam.far); d.uA.value = this.w / this.h; d.uDof.value = f.uDof.value; this.draw(this.dof, this.dr); f.tDof.value = this.dr.texture; } f.t.value = this.rt.texture; f.tB.value = this.mips[0].texture; f.tH.value = this.hr.texture; f.tD.value = this.rt.depthTexture; f.hpx.value.set(1 / this.hr.width, 1 / this.hr.height); f.uT.value += dt; f.uNF.value.set(cam.near, cam.far); if (!this.q.bloom) f.uB.value = 0; f.uFoc.value = this.dof.uniforms.uFoc.value; this.draw(this.fin, null);
  }
}
