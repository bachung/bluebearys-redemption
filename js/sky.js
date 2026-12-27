// What is outside: one sky, seen from the garden, from the roof, and through every window in the house.
import * as THREE from 'three';
/** A photograph of an evening sky, all round and overhead, with the sun in the middle. Half way up the picture is a quarter of the way up the sky. */
export const skyPic = { value: null };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), H4 = L => ({ value: Array.from({ length: 6 }, (_, i) => new THREE.Vector4(...(L[i] || [0, 0, 0, 0]))) });
/** Moon, drifting clouds with the light behind them, a shooting star now and then, the neighbours' houses, and trees. uDk: dusk. uSw: snow. */
const SKY = /* glsl */`precision highp sampler3D; uniform sampler3D uNoise; uniform float uTime,uH,uDk,uSw,uTs,uSn,uSea; uniform vec3 uM; uniform sampler2D tSky; uniform vec4 uHs[6]; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
    float puff(vec2 u){ return texture(uNoise,vec3(u*.10+uTime*.0012,.3)).b*.6+texture(uNoise,vec3(u*.23+uTime*.002,.7)).b*.3+texture(uNoise,vec3(u*.61+uTime*.003,.1)).b*.17; }
    const float E=.0016;
    // a house next door. H: where, half its width, eaves, ridge. x runs -1 to 1 across it
    void house(vec4 H,float id,float a,float e,vec3 haze,inout vec3 c){
      float q=a-H.x; q-=6.28318*floor(q/6.28318+.5); float x=q/H.y; if(abs(x)>1.12) return; float w=H.y, top=min(H.w,H.z+(1.10-abs(x))*w*1.15);
      float ch=step(abs(x-(id<2.5?.52:-.48)),.075)*smoothstep(H.w+.034+E,H.w+.034-E,e); float roof=smoothstep(top+E,top-E,e);
      if(max(roof,ch)<=0.) return; vec3 k=mix(vec3(.030,.032,.050),vec3(.052,.046,.056),h(vec3(id,1.,2.))); vec3 rc=mix(mix(vec3(.020,.024,.042),vec3(.10,.045,.050),uDk),vec3(.27,.33,.47),uSw); k=mix(k,k*vec3(3.4,2.0,1.9),uDk);
      float br=step(.86,fract(e*150.)); float wall=smoothstep(H.z+E,H.z-E,e)*step(abs(x),1.); vec3 o=mix(rc*(1.-.25*step(.8,fract(e*95.))),k*(1.-.18*br),wall); o+=vec3(.05,.07,.12)*smoothstep(top-.007,top-.001,e)*(1.-wall);
      vec2 g=vec2(x*2.5+2.5,(e-.035)/(H.z-.035)*2.); vec2 cell=floor(g), f=fract(g)-.5; if(wall>.5&&cell.y>=0.&&cell.y<2.&&abs(x)<.98){ vec2 b=vec2(.25,.30); float in_=step(abs(f.x),b.x)*step(abs(f.y),b.y), fr=step(abs(f.x),b.x+.05)*step(abs(f.y),b.y+.05); float r=h(vec3(cell,id+4.)); o=mix(o,vec3(.075,.078,.09),fr);
        if(in_>.5){ float lit=step(.52,r); float m=min(smoothstep(.012,.03,abs(f.x)),smoothstep(.012,.03,abs(f.y-.06))); float cur=smoothstep(.09,.19,abs(f.x)); vec3 y=mix(vec3(1.05,.66,.28),vec3(.95,.50,.30),h(vec3(cell,id+9.)))*(.75+.35*(.3-f.y)); y*=mix(1.,.55,cur); y*=.97+.03*sin(uTime*.7+r*40.); o=mix(vec3(.012,.018,.036)+vec3(.02,.03,.05)*step(.0,f.x+f.y),y*.80,lit)*mix(.22,1.,m); } }
      o=mix(o,haze,.16+.30*exp(-e*14.)); c=mix(c,o,max(roof,ch)); }
    vec3 outside(vec3 v){ float y=v.y; vec3 c=mix(vec3(.060,.085,.17),vec3(.012,.018,.055),smoothstep(-.05,.65,y)); c+=vec3(.20,.10,.10)*exp(-max(0.,y)*9.)*.5; if(uDk>0.) c=mix(c,mix(mix(vec3(1.10,.42,.17),vec3(.46,.23,.36),smoothstep(-.02,.30,y)),vec3(.10,.11,.27),smoothstep(.22,.75,y)),uDk); if(uSn>0.){ float g=max(0.,dot(normalize(v+vec3(0.,.12,0.)),uM)); c=mix(c,vec3(1.30,.66,.26),pow(g,3.)*.55*uSn); } float m=dot(v,uM), mm=max(0.,m);
      vec3 g=v*70.; vec3 id=floor(g); float r=h(id); if(r>.985&&y>.02&&uDk<.5){ vec3 f=fract(g)-.5; float s=exp(-dot(f,f)*(40.+80.*h(id+3.))); c+=mix(vec3(.8,.9,1.2),vec3(1.2,1.,.75),h(id+7.))*s*(.6+.4*sin(uTime*(1.+3.*h(id+1.))+r*900.))*1.3*smoothstep(.02,.25,y); }
      { float n=floor(uTime/17.), t=(uTime-n*17.)*1.25; if(t<1.&&y>.1&&uSn<.5){ float a0=h(vec3(n,3.,1.))*6.283, a1=a0+(h(vec3(n,5.,2.))-.5)*1.4; vec3 A=normalize(vec3(cos(a0),.85,sin(a0))), B=normalize(vec3(cos(a1),.42,sin(a1))); vec3 P=normalize(mix(A,B,t)), D=normalize(B-A), q=v-P; float l=dot(q,D), s=length(q-D*l); c+=vec3(.9,1.,1.3)*smoothstep(.0035,.0,s)*smoothstep(-.20,0.,l)*step(l,.004)*sin(t*3.1416)*2.2; } }
      float mr=acos(clamp(m,-1.,1.)); if(mr<.055&&uDk<.5){ vec3 q=v*9.; float s=texture(uNoise,q*.6).b*.35+texture(uNoise,q*2.).b*.2; c=mix(vec3(1.25,1.32,1.40)*(1.16-s*1.7),c,smoothstep(.050,.055,mr)); }
      if(y>0.&&uSn<.99){ vec2 u=v.xz/(y+.22), um=uM.xz/(uM.y+.22); float n=puff(u), k=smoothstep(.47,.74,n)*smoothstep(0.,.16,y), thin=1.-smoothstep(.50,.86,n); vec2 to=um-u; float n2=puff(u+to*min(.34,.30/(length(to)+.01))); float lit=clamp(.5+(n-n2)*3.2,0.,1.); float near=pow(mm,5.);
        vec3 cl=mix(vec3(.030,.040,.085),vec3(.105,.135,.225),lit); cl+=vec3(.42,.52,.74)*near*(.18+.95*thin*lit); cl+=vec3(.10,.055,.050)*exp(-y*7.); if(uDk>0.) cl=mix(cl,mix(vec3(.30,.13,.22),vec3(1.15,.52,.30),lit*(1.-smoothstep(.1,.7,y))+near*.4),uDk); c=mix(c,cl,k*.90); }
      c+=mix(vec3(.55,.68,1.)*(pow(mm,60.)*.10+pow(mm,900.)*.35),vec3(1.6,.92,.40)*(pow(mm,14.)*.22+pow(mm,90.)*.55+pow(mm,1400.)*1.6)+vec3(7.,5.2,3.)*smoothstep(.99885,.99925,mm),uSn);
      if(uSn>0.){ float el=max(0.,asin(clamp(y,-1.,1.))/1.5708), low=el*(.20+.80*pow(el,.85)); float az=(atan(v.z,v.x)-atan(uM.z,uM.x)+.16*sin(uTime*.0035))/6.28318+.5; vec2 u=vec2(az,sqrt(low)); vec3 t=textureGrad(tSky,u,vec2(.0004,0.),vec2(0.,.0006)).rgb; t=pow(t,vec3(2.2)); t=t/max(vec3(.03),1.-t);
        t*=mix(vec3(1.10,1.00,.96),vec3(1.62,1.34,1.14),exp(-y*5.5)); t+=vec3(1.5,.62,.20)*pow(mm,5.)*.34*exp(-y*1.6)+vec3(1.1,.44,.16)*exp(-max(0.,y)*8.)*.40+vec3(7.,5.2,3.)*smoothstep(.99885,.99925,mm)+vec3(1.6,.95,.45)*(pow(mm,90.)*.5+pow(mm,1400.)*1.4); c=mix(c,t,uSn); }
      float e=y/max(.05,length(v.xz)), a=atan(v.z,v.x); float sea=uSea*(1.-smoothstep(.98,1.30,abs(a+.02))); if(e<.46){ vec3 haze=mix(vec3(.085,.085,.135),mix(vec3(.46,.22,.20),vec3(.62,.50,.47)+vec3(.55,.30,.12)*pow(mm,4.),uSn),uDk);
        float big=texture(uNoise,vec3(a*.45,.2,.1)).b; float hill=mix(.050+.075*big,-.4,sea); if(sea>0.) c=mix(c,mix(vec3(.62,.34,.24),vec3(1.30,.70,.34),pow(mm,5.)),smoothstep(.0045,-.0010,e)*sea); c=mix(c,mix(vec3(.030,.040,.074),haze,.45),smoothstep(hill+E,hill-E,e)*(1.-uSn)); if(uSn>0.) c=mix(c,mix(haze,vec3(.40,.38,.44),.35*smoothstep(0.,hill,e)),smoothstep(hill+.004,hill-.004,e)*.75*uSn);   // far hills, blue with distance
        if(uH>.5) for(int i=0;i<6;i++) if(uHs[i].y>0.) house(uHs[i],float(i)+1.,a,e,haze,c);
        float n1=texture(uNoise,vec3(a*3.1,e*3.1,.4)).b-.5, n2=texture(uNoise,vec3(a*13.,e*13.,.8)).b-.5; if(uSn<.99) for(int i=0;i<3;i++){ float f=i==0?4.3:i==1?8.7:17.; float u=a*f/1.0+float(i)*.37; float o=-1.; for(int j=-1;j<=1;j++){ float c0=floor(u)+float(j), q=h(vec3(c0,float(i),4.)), q2=h(vec3(c0,float(i),9.)); float x0=(u-c0-.5-(q2-.5)*.5); float wd=q2>.80?.22:.62, tall=(q2>.80?1.55:1.)*(.50+.60*q); o=max(o,tall*sqrt(max(0.,1.-x0*x0/(wd*wd)))); }
            float t=(.020+(.120-.036*float(i))*o+n1*.030+n2*.022)*uTs*(1.-sea)-.5*sea; vec3 tc=mix(vec3(.010,.017,.026),haze,.26-.11*float(i)); tc+=mix(vec3(.030,.044,.070),vec3(.55,.60,.74),uSw*.55)*smoothstep(t-.022,t-.002,e)*(.4+.6*smoothstep(-.3,.9,m))*(.5+n2*1.6); c=mix(c,tc,smoothstep(t+E,t-E,e)); } }
      if(uSw>0.) for(int i=0;i<3;i++){ float f=26.+float(i)*17., s=1.5-.35*float(i); vec2 q=vec2(a*f+sin(uTime*.5+e*9.+float(i)*2.)*.35,e*f+uTime*s); vec2 id=floor(q); float r=h(vec3(id,float(i)+20.)); if(r>.72){ vec2 o=vec2(h(vec3(id,1.)),h(vec3(id,2.)))*.6-.3; c+=vec3(.42,.50,.68)*smoothstep(.10,.02,length(fract(q)-.5-o))*(.9-.2*float(i))*uSw; } }
      return c; }`;
const mat = (shared, o, x) => new THREE.ShaderMaterial({ ...o, uniforms: { uTime: shared.uTime, uNoise: shared.uNoise, uM: { value: V3(...(x.moon || [.46, .70, .54])).normalize() }, uH: { value: 1 }, uDk: { value: x.dusk || 0 }, uSw: { value: x.snow || 0 }, uTs: { value: x.trees ?? 1 }, uSn: { value: 0 }, uSea: { value: 0 }, tSky: skyPic, uHs: H4(x.homes || []), uA: { value: V3(...(x.eye || [0, 0, 0])) }, uK: { value: x.k || 1 }, uFr: { value: x.frost || 0 } } });
export function skyDome(shared) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat(shared, { side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; gl_Position.z*=.99999; }', fragmentShader: `varying vec3 d; ${SKY} void main(){ gl_FragColor=vec4(outside(normalize(d)),1.); }` }, { homes: [[.42, .250, .170, .300], [1.18, .190, .135, .225], [1.90, .230, .185, .300], [-.34, .170, .120, .205], [2.62, .210, .160, .262], [-1.02, .210, .150, .250]] })); o.frustumCulled = false; o.renderOrder = 6; return o;   // last of the solid things, so that only the sky that shows is painted
}
/** Windows. at, size: the pane. face: which way it looks in (0 +z, 1 +x, 2 -z, 3 -x). eye: where the view was composed from. homes: [bearing, half width, eaves, ridge] */
/** Skylights in the attic: where along it, and which slope. */
const LIGHTS = [[3.0, -1], [13.5, 1], [20.0, -1], [27.5, 1], [37.0, -1]];
const PI2 = Math.PI / 2, PANES = {
  shop: [{ at: [0, 7.75, 56.42], size: [32.6, 9.7], face: 2, eye: [0, 4.6, 34], dusk: 1, trees: .55, k: .92, homes: [[PI2 - .62, .19, .20, .34], [PI2 - .25, .165, .245, .37], [PI2 + .12, .185, .19, .33], [PI2 + .50, .175, .235, .36], [PI2 + .86, .17, .20, .32], [PI2 - .98, .16, .22, .33]] }],
  laundry: [{ at: [-55, 9.1, 9.7], size: [14.4, 7.4], face: 0, eye: [-53, 6.2, 34], moon: [-.17, .185, -1], trees: .8, k: 1.25, homes: [[-PI2 - .10, .15, .075, .135], [-PI2 + .33, .13, .085, .15]] }],
  kitchen: [{ at: [-55, 12, -46.36], size: [8.8, 5.6], face: 0, eye: [-58, 8.4, -24], moon: [.17, .235, -1], trees: .85, k: 1.25, homes: [[-PI2 - .02, .12, .075, .14]] }],
  bath: [{ at: [-55.5, 8.5, 95.3], size: [17.4, 7], face: 2, eye: [-55, 5.4, 70], moon: [.13, .19, 1], trees: .8, k: 1.2, homes: [[PI2 + .20, .15, .070, .135], [PI2 - .36, .12, .085, .15]] }],
  attic: [{ at: [46.4, 12.6, -48], size: [2.32], face: 3, eye: [24, 8.2, -47], moon: [1, .215, .02], trees: .7, k: 1.6, snow: 1, homes: [] }, ...LIGHTS.map(([x, s]) => ({ at: [x, 13.36, -48 + s * 7.5], size: [3.4, 6.08], slope: -(PI2 - s * .6197), both: true, eye: [x, 5.6, -48], moon: [.10, .80, .42 * s], trees: 0, k: 1.5, snow: .8, frost: 1, homes: [] }))],
  lounge: [78, 94].map((z, i) => ({ at: [30.33, 9.25, z], size: [7.2, 10.9], face: 3, eye: [4, 4.6, 86], snow: 1, frost: 1, trees: .9, k: 1.15, moon: [1, .30, .30], homes: [[-.42, .14, .10, .20], [-.10, .13, .125, .215], [.20, .14, .09, .19], [.48, .13, .12, .21]] }))
};
export function panes(name, shared) {
  return (PANES[name] || []).map(w => {
    const g = w.size.length > 1 ? new THREE.PlaneGeometry(...w.size) : new THREE.CircleGeometry(w.size[0], 40); if (w.slope) g.rotateX(w.slope); else g.rotateY(w.face * PI2); g.translate(...w.at);
    return new THREE.Mesh(g, mat(shared, { side: w.both ? THREE.DoubleSide : THREE.FrontSide, vertexShader: 'varying vec3 vP; varying vec2 vU; void main(){ vP=position; vU=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 vP; varying vec2 vU; uniform vec3 uA; uniform float uK,uFr; ${SKY} void main(){ vec3 e=mix(cameraPosition,uA,.62); vec3 c=outside(normalize(vP-e))*uK; c*=.94+.10*texture(uNoise,vP*.21).b;
      if(uFr>0.){ vec2 b=min(vU,1.-vU)*vec2(1.,1.5); float n=texture(uNoise,vP*.33).b*.6+texture(uNoise,vP*1.7).b*.4, f=smoothstep(.16,.0,min(b.x,b.y)+n*.11-.035); c=mix(c,vec3(.36,.45,.62)*(.55+.7*n),f*.75*uFr); }
      gl_FragColor=vec4(c,1.); }` }, w));
  });
}
