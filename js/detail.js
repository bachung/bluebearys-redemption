// What makes a painted block look like a painted block: weave, brush marks, scratches, worn edges, dust and grubby feet.
// All of it is worked out from where a point sits on the object, so nothing needs a texture and nothing repeats from one toy to the next.
export const uDet = { value: 1 };
/** Needs uNoise (r: cells, g: a value per cell, b: soft) and precision highp sampler3D. p: place on the object, in bear heights. */
export const DETAIL = /* glsl */`
uniform float uDet;
vec3 slope3(vec3 p, float e){ float m=texture(uNoise,p).b; return vec3(texture(uNoise,p+vec3(e,0.,0.)).b-m,texture(uNoise,p+vec3(0.,e,0.)).b-m,texture(uNoise,p+vec3(0.,0.,e)).b-m)/e; }
// how sharply the surface turns: over 0 on an outside edge, under 0 in a groove
float bend(vec3 p, vec3 n){ vec3 px=dFdx(p),py=dFdy(p),nx=dFdx(n),ny=dFdy(n); return clamp((dot(px,nx)+dot(py,ny))/max(dot(px,px)+dot(py,py),1e-9),-60.,60.); }
// k as in the shader that calls it: 0 wood, 1 plaster, 2 cloth, 3 paint and glaze, 4 metal, 7 tile, 8 soil
void detail(int k, vec3 p, vec3 Ng, float high, inout vec3 a, inout vec3 N, inout float rough, inout float spec){
  if(uDet<.5||k==5||k==6||k>8) return; float fw=length(fwidth(p)), close=smoothstep(.035,.006,fw); vec3 big=texture(uNoise,p*.31).rgb, mid=texture(uNoise,p*1.27+.37).rgb;
  float up=smoothstep(.45,.95,Ng.y);
  if(k==2){ vec3 n=abs(Ng); vec2 c=n.y>max(n.x,n.z)?p.xz:n.x>n.z?p.zy:p.xy; c+=(vec2(texture(uNoise,p*2.3).b,texture(uNoise,p*2.3+.5).b)-.5)*.010; float f=84.; vec2 g=c*f, u=fract(g)-.5; float on=mod(floor(g.x)+floor(g.y),2.), see=smoothstep(.55,.16,fw*f); float across=on>.5?u.x:u.y, along=on>.5?u.y:u.x; float hump=1.-across*across*3.2;
      a*=mix(1.,.62+.50*hump*(1.-along*along*.9),see*.8)*(.95+.10*mid.b)*(.95+.10*big.b); vec2 t=(on>.5?vec2(u.x,0.):vec2(0.,u.y))*see*.42; vec3 tn=n.y>max(n.x,n.z)?vec3(t.x,0.,t.y):n.x>n.z?vec3(0.,t.y,t.x):vec3(t.x,t.y,0.); N=normalize(N+tn-slope3(p*.9,.05)*.018); a=mix(a,vec3(dot(a,vec3(.34)))+.05,.10*up*mid.b); return; }
  float b=bend(p,Ng);
  if(k==3){ float edge=smoothstep(7.,24.,b)*smoothstep(.42,.60,mid.b*.65+texture(uNoise,p*4.1).b*.45); float line=1.-smoothstep(.0,.030,abs(texture(uNoise,p.yzx*vec3(.55,3.7,.7)+big.g*.2).b-.5)); line*=smoothstep(.55,.72,mid.r+mid.b*.35)*close;
      a*=.90+.20*big.b; a*=1.+(texture(uNoise,p*vec3(6.,.8,6.)).b-.5)*.12*close; a=mix(a,a*1.35+vec3(.16,.13,.095)*.55,edge*.62); a=mix(a,a*.72+vec3(.05,.045,.04),line*.42); rough=clamp(rough+(mid.b-.52)*.24+edge*.30+line*.2,.12,.9); N=normalize(N-slope3(p*.55,.04)*.030-slope3(p*3.1,.02)*.0035*close); }
  else if(k==4){ float s=texture(uNoise,p*vec3(1.4,9.,1.4)).b; float edge=smoothstep(8.,26.,b); rough=clamp(rough+(s-.5)*.20+(mid.b-.5)*.30,.14,.8); a*=mix(.70,1.12,smoothstep(.25,.65,mid.b*.7+big.b*.3)); a=mix(a,a*1.45+.05,edge*.55); N=normalize(N-slope3(p*vec3(1.4,9.,1.4),.015)*.004*close); }
  else if(k==0){ float edge=smoothstep(8.,26.,b)*smoothstep(.35,.60,mid.b); float l=dot(a,vec3(.3,.59,.11)); a=mix(a,a*vec3(1.55,1.45,1.30)+.018,edge*.55); a*=.92+.16*big.b; rough=clamp(rough+(mid.b-.5)*.30-smoothstep(.02,.16,l)*.10+edge*.12,.25,.95); }
  else if(k==1){ float edge=smoothstep(5.,18.,b)*smoothstep(.40,.62,mid.b); a=mix(a,a*1.28+.02,edge*.5); a*=.84+.32*big.b*mix(1.,1.2,mid.b); N=normalize(N-slope3(p*1.9,.03)*.018*close); }
  else if(k==7){ a*=.90+.20*big.b; rough=clamp(rough+(mid.b-.42)*.45,.10,.8); }
  float groove=smoothstep(-4.,-26.,b); a*=1.-groove*.38;
  float dust=up*smoothstep(.30,.85,big.b*.92+mid.b*.12)*(k==7||k==8||k==3?.07:.15); a=mix(a,vec3(.36,.32,.27)*(.45+dot(a,vec3(.6))),dust); rough=mix(rough,.92,dust*1.6); spec*=1.-dust;
  float foot=smoothstep(.34,.02,high+(big.b-.5)*.16)*(1.-up); a*=mix(vec3(1.),vec3(.62,.56,.49),foot*.50); rough=mix(rough,.95,foot*.5);
}`;
