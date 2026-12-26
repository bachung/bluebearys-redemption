// Photographs. The moment holds still, the air does not: petals, leaves or snow drift through it, the camera goes where it likes,
// and there are poses, faces, lenses, looks and frames to play with.
import * as THREE from 'three';
import { HERO, FOE } from './anim.js';
import { clamp } from './util.js';
import { shared } from './region.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
for (const k of ['sit', 'wave', 'clap', 'stretch', 'talk', 'look', 'jig', 'doze']) HERO[k] ??= FOE[k];
const POSES = [['as you were', null], ['ready', 'ready', 1], ['on guard', 'block', 1], ['about to strike', 'iai', 1], ['wave', 'wave'], ['sit', 'sit'], ['clap', 'clap'], ['hug', 'hug'], ['look about', 'look'], ['stretch', 'stretch'], ['dance', 'jig'], ['big finish', 'win', 1]], FACES = [['calm', 'gentle'], ['hero', 'brave'], ['angry', 'angry'], ['sad', 'sad'], ['sleep', 'dreaming']];
/** sat, contrast, lifted shadows, old film; tint; keep reds */
export const LOOKS = { none: ['as it is'], gold: ['golden hour', 1.06, 1.06, 0, 0, [1.13, 1.0, .78]], moon: ['moonlit', .72, 1.08, 0, 0, [.80, .95, 1.22]], faded: ['old postcard', .62, .94, .028, 0, [1.07, 1.0, .88]], film: ['samurai film', 0, 1.16, .012, 1, [1.02, 1, .96]], red: ['only the red', 0, 1.18, 0, 0, [1, 1, 1], 1] };
export function setLook(u, k) { const L = LOOKS[k] || LOOKS.none, on = L.length > 1; u.uLk.value.set(on ? L[1] : 1, on ? L[2] : 1, on ? L[3] : 0, on ? L[4] : 0); u.uLt.value.set(...(on ? L[5] : [1, 1, 1])); u.uLr.value = on && L[6] ? 1 : 0; }
// what is in the air: colour a, colour b, size, how fast it falls, how far the wind carries it, how much it tumbles, shape, how many
const AIR = { none: null, petals: [[1.0, .56, .66], [1.0, .82, .86], .050, -.34, 1.0, 1, 0, 620], leaves: [[.95, .36, .07], [.80, .60, .12], .072, -.42, .85, 1, 1, 380], snow: [[.90, .95, 1.05], [.80, .88, 1.0], .026, -.45, .35, 0, 2, 900], stuffing: [[.95, .92, .86], [.88, .85, .80], .060, -.16, .40, 0, 3, 320], fireflies: [[1.9, 1.7, .5], [1.2, 1.9, .5], .030, .02, .12, 0, 4, 130], buttons: [[.95, .20, .16], [.25, .50, .95], .052, -.55, .5, 1, 5, 170] };
const LENS = [['normal', 40], ['portrait', 24], ['wide', 62]], BLUR = [['none', 0], ['soft', .55], ['strong', 1.25]], FRAMES = [['none', ''], ['cinema', 'bars'], ['felt', 'felt'], ['white', 'white']];
const next = (L, i) => (i + 1) % L.length;
class Air {
  constructor(scene) {
    const N = 900, q = new THREE.PlaneGeometry(1, 1, 2, 2), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(N * 4); for (let i = 0; i < A.length; i++) A[i] = Math.random(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aS', new THREE.InstancedBufferAttribute(A, 4)); this.g = g;
    this.u = { uO: { value: V() }, uC: { value: V() }, uA: { value: V() }, uB: { value: V() }, uP: { value: new THREE.Vector4() }, uT: { value: 0 }, uL: { value: 1 } };
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: `attribute vec4 aS; varying vec2 vU; varying float vA,vS,vN; uniform vec3 uO,uC; uniform vec4 uP; uniform float uT;
      mat3 rot(vec3 a,float t){ a=normalize(a); float c=cos(t),s=sin(t),k=1.-c; return mat3(k*a.x*a.x+c,k*a.x*a.y+s*a.z,k*a.x*a.z-s*a.y,k*a.x*a.y-s*a.z,k*a.y*a.y+c,k*a.y*a.z+s*a.x,k*a.x*a.z+s*a.y,k*a.y*a.z-s*a.x,k*a.z*a.z+c); }
      void main(){ vec3 B=vec3(7.,4.2,7.); float r=aS.w; vec3 q=aS.xyz*B+uO*(.7+.6*r); float w=uT*(.7+.7*r)+r*40.; q+=vec3(sin(w*1.1),sin(w*1.7)*.35,cos(w*.9))*.22; q=mod(q-uC,B)-B*.5+uC; float s=uP.x*(.65+.7*fract(r*7.3)); vN=1.; vec4 m;
        if(uP.y>.5){ mat3 R=rot(vec3(sin(r*91.),.35+cos(r*57.),sin(r*33.)),w*1.6); vec3 p=vec3(position.xy,position.x*position.x*.9)*s; m=viewMatrix*vec4(q+R*p,1.); vN=.62+.38*abs((R*vec3(0.,0.,1.)).y); } else { m=viewMatrix*vec4(q,1.); m.xy+=position.xy*s; }
        float d=-m.z; vU=uv*2.-1.; vS=fract(r*13.7); vA=smoothstep(.30,.9,d)*smoothstep(3.5,2.7,length((q-uC)*vec3(1.,.5,1.))); if(uP.z>3.5&&uP.z<4.5) vA*=pow(.5+.5*sin(uT*1.6+r*60.),2.); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `varying vec2 vU; varying float vA,vS,vN; uniform vec3 uA,uB; uniform vec4 uP; uniform float uL; void main(){ vec2 u=vU; float r=length(u), a=0., k=uP.z; vec3 c=mix(uA,uB,vS)*vN;
        if(k<.5){ float e=length(vec2(u.x*1.25,u.y*.92+.08))+.55*smoothstep(.16,0.,abs(u.x))*smoothstep(.45,1.,u.y); a=smoothstep(.92,.78,e); c*=.82+.25*(u.y*.5+.5); } else if(k<1.5){ float w=.62*(1.-u.y*u.y)*(1.+.12*sin(u.y*22.)); a=smoothstep(w+.05,w-.05,abs(u.x)); c*=.75+.45*smoothstep(.10,.02,abs(u.x))+.12*sin((u.y+abs(u.x))*26.)*.5; }
        else if(k<2.5) a=smoothstep(1.,.2,r)*.9; else if(k<3.5){ a=smoothstep(1.,.35,r+.16*sin(atan(u.y,u.x)*5.+vS*9.))*.85; c*=.8+.3*(u.y*.5+.5); } else if(k<4.5){ a=exp(-r*r*5.); } else { a=smoothstep(.96,.86,r); float h=min(min(length(u-vec2(.24,.24)),length(u-vec2(-.24,.24))),min(length(u-vec2(.24,-.24)),length(u+vec2(.24,.24)))); a*=smoothstep(.10,.16,h); c*=.78+.4*smoothstep(.62,.72,r)*smoothstep(.96,.80,r); }
        a*=vA; if(a<.02) discard; gl_FragColor=vec4(c*(k>3.5&&k<4.5?2.2:uL),a); }` })); this.o.frustumCulled = false; this.o.renderOrder = 6; this.o.visible = false; scene.add(this.o);
  }
  set(k) { const L = AIR[k]; this.k = L; this.o.visible = !!L; if (!L) return; const u = this.u; u.uA.value.set(...L[0]); u.uB.value.set(...L[1]); u.uP.value.set(L[2], L[5], L[6], 0); this.o.material.blending = L[6] === 4 ? THREE.AdditiveBlending : THREE.NormalBlending; this.g.instanceCount = L[7]; }
  tick(dt, c, yaw, light) { if (!this.k) return; const u = this.u, g = .55 + .45 * Math.sin(u.uT.value * .37) * Math.sin(u.uT.value * .83 + 1); u.uT.value += dt; u.uC.value.copy(c); u.uL.value = light; const w = this.k[4] * g * dt; u.uO.value.x += Math.sin(yaw) * w; u.uO.value.z += Math.cos(yaw) * w; u.uO.value.y += this.k[3] * dt * (.7 + .3 * g); }
}
export class Photo {
  constructor({ camera, el, G, input, done, post }) {
    Object.assign(this, { camera, el, G, input, done, post, on: false, ch: { air: 0, look: 0, lens: 0, blur: 0, frame: 0, face: -1 } }); const b = this.box = document.createElement('div'); b.id = 'photo'; b.hidden = true; let own = false; try { own = window.self === window.top; } catch { }
    const B = (k, t) => `<button data-p="${k}">${t}</button>`; b.innerHTML = `<p>Drag or right stick to turn, scroll to zoom, move keys to slide</p><div>${B('pose', 'Pose')}${B('face', 'Face')}${B('others', 'Other bears: here')}${B('air', 'In the air: nothing')}${B('look', 'Look: as it is')}${B('lens', 'Lens: normal')}${B('blur', 'Blur: none')}${B('frame', 'Frame: none')}</div><div>${B('near', 'Closer')}${B('far', 'Further')}${B('up', 'Higher')}${B('low', 'Lower')}${B('tl', 'Tilt left')}${B('tr', 'Tilt right')}</div><div>${B('save', own ? 'Save picture' : 'Take picture')}${B('hide', 'Hide this for a moment')}${B('done', 'Done')}</div>`; document.body.append(b); this.own = own;
    const f = this.fr = document.createElement('div'); f.id = 'pframe'; f.hidden = true; document.body.append(f);
    b.onclick = e => { const k = e.target.dataset?.p; if (k) this.act(k); }; let d = null; el.addEventListener('pointerdown', e => { if (this.on) { d = [e.clientX, e.clientY]; this.show(); } }); addEventListener('pointermove', e => { if (!this.on || !d) return; this.yaw -= (e.clientX - d[0]) * .006; this.pitch = clamp(this.pitch + (e.clientY - d[1]) * .004, -.5, 1.35); d = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { d = null; }); addEventListener('pointercancel', () => { d = null; }); el.addEventListener('wheel', e => { if (this.on) this.D = clamp(this.D * Math.exp(e.deltaY * .001), .9, 14); }, { passive: true });
  }
  say(k, t) { this.box.querySelector(`[data-p=${k}]`).textContent = t; }
  open(cam) {
    const G = this.G(), P = G.player; this.on = this.input.still = true; this.yaw = G.foes?.some(e => !e.dead && !e.calm && e.pos.distanceTo(P.pos) < 7) ? cam.yaw : P.yaw + Math.PI + .5; this.pitch = .12; this.D = 2.6; this.roll = 0; this.f = V(P.pos.x, P.pos.y + P.y + .62, P.pos.z); this.f0 = this.f.clone(); this.i = 0; this.fov = this.camera.fov; this.was = [P.sh, P.bear.faceName, P.anim.name, P.anim.t]; this.wind = cam.yaw + 1.9; this.gone = null; const u = this.post.fin.uniforms; this.u0 = [u.uDof.value, this.post.dof.uniforms.uFoc.value, u.uLk.value.clone(), u.uLt.value.clone(), u.uLr.value];
    this.air ??= new Air(G.scene || G.S); this.box.hidden = false; document.body.classList.add('photo'); for (const k of ['air', 'look', 'lens', 'blur', 'frame']) this.put(k); this.show();
  }
  show() { this.box.classList.remove('off'); clearTimeout(this.h); }
  /** Hides the other bears, or brings them back. */
  alone(v) { const G = this.G(); if (v) { this.gone = [...G.foes, ...(G.pals || []), G.duo].filter(e => e?.bear && e !== G.player && e.bear.group.visible); for (const e of this.gone) e.hid0 = e.hid, e.hid = true, e.bear.group.visible = false; } else { for (const e of this.gone || []) { e.hid = e.hid0; e.bear.group.visible = true; } this.gone = null; } this.say('others', 'Other bears: ' + (v ? 'hidden' : 'here')); }
  put(k) {
    const i = this.ch[k]; if (k === 'air') { const n = Object.keys(AIR)[i]; this.air.set(n); this.say(k, 'In the air: ' + (i ? n : 'nothing')); } if (k === 'look') { const n = Object.keys(LOOKS)[i]; if (i) setLook(this.post.fin.uniforms, n); else { const u = this.post.fin.uniforms; u.uLk.value.copy(this.u0[2]); u.uLt.value.copy(this.u0[3]); u.uLr.value = this.u0[4]; } this.say(k, 'Look: ' + LOOKS[n][0]); }
    if (k === 'lens') this.say(k, 'Lens: ' + LENS[i][0]); if (k === 'blur') this.say(k, 'Blur: ' + BLUR[i][0]); if (k === 'frame') { this.fr.className = FRAMES[i][1]; this.fr.hidden = !i; this.say(k, 'Frame: ' + FRAMES[i][0]); }
  }
  close() {
    if (this.pr && !this.pr.hidden) { this.pr.hidden = true; return; }
    const P = this.G().player, u = this.post.fin.uniforms; this.on = this.input.still = false; clearTimeout(this.h); this.box.hidden = this.fr.hidden = true; document.body.classList.remove('photo'); if (this.gone) this.alone(false); if (this.i) { const w = this.was; P.anim.play(w[2] || null, { fade: .1, at: w[3] }); if (w[2]) P.anim.t = w[3]; P.sheath(w[0]); } if (P.bear.faceName !== this.was[1]) P.bear.setFace(this.was[1]); this.say('face', 'Face'); this.say('pose', 'Pose'); this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); this.air.o.visible = false;
    u.uDof.value = this.u0[0]; this.post.dof.uniforms.uFoc.value = this.u0[1]; u.uLk.value.copy(this.u0[2]); u.uLt.value.copy(this.u0[3]); u.uLr.value = this.u0[4]; this.done();
  }
  act(k) {
    if (this.pr && !this.pr.hidden) { this.pr.hidden = true; if (k !== 'save') return; }
    if (k === 'done') return this.close(); if (k === 'save') { this.want = true; return; } if (k === 'hide') { this.box.classList.add('off'); clearTimeout(this.h); this.h = setTimeout(() => this.show(), 6000); return; } if (k === 'near') this.D = Math.max(.9, this.D * .82); if (k === 'far') this.D = Math.min(14, this.D * 1.22); if (k === 'up') this.f.y = Math.min(this.f0.y + 3, this.f.y + .2); if (k === 'low') this.f.y = Math.max(this.f0.y - .5, this.f.y - .2);
    if (k === 'tl' || k === 'tr') this.roll = clamp(this.roll + (k === 'tl' ? .07 : -.07), -.8, .8); if (k === 'others') this.alone(!this.gone); const L = { air: Object.keys(AIR), look: Object.keys(LOOKS), lens: LENS, blur: BLUR, frame: FRAMES }[k]; if (L) { this.ch[k] = next(L, this.ch[k]); this.put(k); }
    if (k === 'face') { const B = this.G().player.bear, i = next(FACES, FACES.findIndex(f => f[0] === B.faceName)); B.setFace(FACES[i][0]); this.say(k, 'Face: ' + FACES[i][1]); }
    if (k === 'pose') { const P = this.G().player; this.i = next(POSES, this.i); const [n, c, w] = POSES[this.i]; P.anim.play(c || this.was[2] || null, { fade: .18 }); if (!c && this.was[2]) P.anim.t = this.was[3]; P.sheath(c ? !w : this.was[0]); this.say(k, 'Pose: ' + n); }
  }
  update(dt) {
    const I = this.input, P = this.G().player, F = this.G().field, C = this.camera; shared.uTime.value += dt; this.post.hasPv = false; this.yaw -= I.lx; this.pitch = clamp(this.pitch + I.ly, -.5, 1.35); I.lx = I.ly = 0; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.f.x += (-I.mx * c - I.my * s) * dt * 2.2; this.f.z += (I.mx * s - I.my * c) * dt * 2.2; const L = Math.hypot(this.f.x - this.f0.x, this.f.z - this.f0.z); if (L > 5) { this.f.x = this.f0.x + (this.f.x - this.f0.x) * 5 / L; this.f.z = this.f0.z + (this.f.z - this.f0.z) * 5 / L; }
    if (this.i) { const v = P.vel, z = [v.x, v.z, P.kb.x, P.kb.z]; v.x = v.z = P.kb.x = P.kb.z = 0; P.post(dt); [v.x, v.z, P.kb.x, P.kb.z] = z; } const p = Math.cos(this.pitch), d = [-s * p, Math.sin(this.pitch), -c * p], fv = LENS[this.ch.lens][1], z = Math.tan(20 * Math.PI / 180) / Math.tan(fv * Math.PI / 360); let D = this.D * (z > 1 ? z * .92 : z * 1.1); if (F) D = Math.max(.3, Math.min(D, F.ray(this.f.x, this.f.y, this.f.z, ...d, D + .2, .14) - .03)); C.position.set(this.f.x + d[0] * D, this.f.y + d[1] * D, this.f.z + d[2] * D); if (!F) { C.position.x = clamp(C.position.x, -8, 7.3); C.position.z = clamp(C.position.z, -6.9, 7.2); C.position.y = clamp(C.position.y, .16, 6.5); } C.lookAt(this.f); if (this.roll) C.rotateZ(this.roll); C.fov = fv; C.updateProjectionMatrix(); C.updateMatrixWorld();
    const u = this.post.fin.uniforms, b = BLUR[this.ch.blur][1]; u.uDof.value = b * (fv < 30 ? 1.2 : 1); this.post.dof.uniforms.uFoc.value = C.position.distanceTo(P.bear.group.position); const G = this.G(), R = G.open?.r?.[G.open.where(this.f.x, this.f.z)], A = R?.u.uAmb.value; this.air.tick(dt, this.f, this.wind, clamp(.34 + (A ? (A.x + A.y + A.z) * .9 : .3), .3, .8));
  }
  /** Where a page may not hand over files, the finished picture is held up instead, to be copied or saved from there. */
  print(b) {
    let q = this.pr; if (!q) { q = this.pr = document.createElement('figure'); q.id = 'print'; q.innerHTML = '<img alt="The picture you just took"><figcaption>Right-click the picture to copy or save it. Click anywhere else to carry on</figcaption>'; q.onclick = e => { if (e.target.tagName !== 'IMG') q.hidden = true; }; document.body.append(q); }
    const i = q.firstChild; if (this.url) URL.revokeObjectURL(this.url); i.src = this.url = URL.createObjectURL(b); q.hidden = false;
  }
  /** Straight after a picture has been drawn, while it is still there to be copied. */
  shot(cv) {
    if (!this.want) return; this.want = false; const w = cv.width, h = cv.height, o = document.createElement('canvas'), x = o.getContext('2d'), k = FRAMES[this.ch.frame][1]; o.width = w; o.height = h; x.drawImage(cv, 0, 0);
    if (k === 'bars') { const q = Math.max(0, (h - w / 2.39) / 2); x.fillStyle = '#000'; x.fillRect(0, 0, w, q); x.fillRect(0, h - q, w, q); } if (k === 'white' || k === 'felt') { const e = Math.min(w, h) * .05; x.strokeStyle = k === 'white' ? '#f6f1e6' : '#7d2320'; x.lineWidth = e * 2; x.strokeRect(0, 0, w, h); if (k === 'felt') { x.strokeStyle = '#f0dfc0'; x.lineWidth = Math.max(2, e * .09); x.setLineDash([e * .42, e * .26]); x.strokeRect(e / 2, e / 2, w - e, h - e); } }
    o.toBlob(b => { if (!b) return; if (!this.own) return this.print(b); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'bluebeary.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }, 'image/png');
  }
}
