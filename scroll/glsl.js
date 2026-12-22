/* Shaders. Positions are in metres; the tower stands at x = z = 0, the ground is y = -(x*x+z*z)/2R. */
'use strict';
const G = {};
G.common = `
precision highp float; precision highp sampler3D; precision highp sampler2D;
uniform float V, yc, ey, dn, R, camx, time, asp;      // view height, eye height, where eye level sits on screen, distance to the tower / V
uniform vec3 sun; uniform sampler3D N3;
const float PI = 3.14159265;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*vn(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 7.3; a *= .5; } return s; }
float ss(float a, float b, float x){ return smoothstep(a, b, x); }
`;
/* the ground, at every size from paving stones to continents; px = size of a pixel there, in metres */
G.ground = `
vec3 groundCol(vec2 p, float px){
  float d = length(p);
  // colour noise in octaves, each fading out when it gets smaller than a pixel
  float n = 0., w = 0.; float L = .03;
  for(int i=0;i<9;i++){ float k = ss(px*1.5, px*5., L) * (1. - .6*ss(px*4000., px*9000., L)); n += k*vn(p/L + float(i)*17.1); w += k; L *= 4.6; }
  n = w > 0. ? n/w : .5;
  vec3 grass = mix(vec3(.10,.19,.045), vec3(.27,.36,.09), n);
  // fields
  float big = ss(900., 5000., d);
  vec2 q = p/420.; q += .35*vec2(vn(p/900.), vn(p/900.+9.)); vec2 id = floor(q); float r = h21(id);
  vec3 f = r < .3 ? vec3(.45,.36,.14) : r < .55 ? vec3(.20,.31,.08) : r < .75 ? vec3(.33,.35,.12) : vec3(.12,.21,.07);
  vec2 e = abs(fract(q)-.5); float edge = ss(.485, .5, max(e.x,e.y)) * ss(60., 12., px);
  f = mix(f, vec3(.07,.12,.04), edge*.8); f *= .75 + .5*n;
  float wood = ss(.52,.6, fb(p/2600.+3.)); f = mix(f, vec3(.045,.095,.035)*(.7+.6*n), wood);
  vec3 c = mix(grass, f, big);
  // town: streets on a 90 m grid
  float town = (1.-ss(1300., 2600., d + 900.*(vn(p/500.)-.5)));
  vec2 g = abs(fract(p/90. + .5) - .5)*90.; float road = 1.-ss(5., 6.5, min(g.x,g.y)); road *= ss(20., 34., d)*ss(14., 5., px);
  vec3 asphalt = vec3(.115,.115,.125)*(.85+.3*n);
  c = mix(c, vec3(.23,.23,.215)*(.7+.6*n), town*ss(60.,140.,d)*.55);
  c = mix(c, asphalt, road*town);
  float line = (1.-ss(.10,.22, min(g.x,g.y))) * step(.5, fract((g.x<g.y?p.y:p.x)/4.)) * road * ss(.6,.12,px); c = mix(c, vec3(.75), line*town);
  // paving round the tower
  float pl = 1.-ss(13., 13.5, d);
  vec2 t = fract(p/.42)-.5; float seam = ss(.478,.495, max(abs(t.x),abs(t.y))) * ss(.05,.006,px);
  vec3 stone = vec3(.44,.41,.38)*(.78+.44*n) * (.92+.16*h21(floor(p/.42)));
  stone = mix(stone, vec3(.13,.12,.11), seam*.8); c = mix(c, stone, pl);
  // water and coast far out
  float land = fb(p/62000. + vec2(4.35,1.72)) + .06*fb(p/6000.) + .30*exp(-d*d/(2.*21000.*21000.));
  float sea = ss(.50,.485, land) * ss(9000., 16000., d);
  float beach = ss(.52,.50, land) * (1.-sea) * ss(9000., 16000., d);
  float dry = ss(.45,.62, fb(p/90000.+20.)); c = mix(c, vec3(.42,.33,.19)*(.7+.6*n), dry*ss(15000.,60000.,d)*.75);
  c = mix(c, vec3(.55,.48,.33), beach*.7);
  c = mix(c, mix(vec3(.010,.05,.10), vec3(.02,.13,.17), ss(.44,.5,land)), sea);
  return c;
}
float seaAt(vec2 p){ float d = length(p); float land = fb(p/62000. + vec2(4.35,1.72)) + .06*fb(p/6000.) + .30*exp(-d*d/(2.*21000.*21000.)); return ss(.50,.485, land)*ss(9000.,16000.,d); }
`;
G.atmos = `
const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6); const float BM = 5.5e-6, HR = 8000., HM = 1300.;
float altAt(vec3 o, vec3 d, float s){ vec2 x = o.xz + d.xz*s; return o.y + d.y*s + dot(x,x)/(2.*R); }
vec3 sunT(float a){ a = max(a, 0.); float am = 1./(sun.y + .075); return exp(-(BR*HR*exp(-a/HR) + vec3(BM*1.1*HM*exp(-a/HM))) * am * .80); }
/* light scattered into the ray over length L, and what gets through */
void air(vec3 o, vec3 d, float L, out vec3 I, out vec3 T){
  float mu = dot(d, sun), pr = .0597*(1.+mu*mu), g = .77, pm = .1193*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu, 1.5));
  vec3 od = vec3(0.); I = vec3(0.); float s0 = 0.;
  const int NS = 10;
  for(int i=1;i<=NS;i++){ float k = float(i)/float(NS); float s1 = L*k*k, ds = s1-s0, a = altAt(o, d, .5*(s0+s1)); s0 = s1;
    float r = exp(-max(a,0.)/HR), m = exp(-max(a,0.)/HM);
    vec3 e = BR*r + vec3(BM*1.1*m); vec3 od1 = od + e*ds*.5; vec3 t = exp(-od1);
    vec3 amb = vec3(.020,.034,.060)*(r+m);
    I += t*ds*((BR*r*pr + vec3(BM*m*pm))*sunT(a)*22. + amb*(BR*r+vec3(BM*m))*4.); od += e*ds; }
  T = exp(-od);
}
/* the ray through a pixel; p01 is 0..1 from the bottom left */
void ray(vec2 p01, out vec3 o, out vec3 d){ o = vec3(camx, yc, dn*V); d = normalize(vec3((p01.x-.5)*asp, p01.y-ey, -dn)); }
/* distance to a shell at height a; -1 when missed */
vec2 shell(vec3 o, vec3 d, float a){ float A = dot(d.xz,d.xz)/(2.*R), B = d.y + dot(o.xz,d.xz)/R, C = o.y - a + dot(o.xz,o.xz)/(2.*R); float D = B*B-4.*A*C; if(D<0.) return vec2(-1.); D = sqrt(D); float q = -.5*(B + (B<0.?-D:D)); float x = q/A, y = C/q; return vec2(min(x,y), max(x,y)); }
float hitGround(vec3 o, vec3 d){ vec2 s = shell(o,d,0.); return s.x > 0. ? s.x : (s.y > 0. && o.y < 0. ? s.y : -1.); }
`;
G.full = `varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
G.clouds = G.common + G.atmos + `
varying vec2 uv0; uniform sampler2D tDepth; uniform float near, far, seed, cover;
const float C0 = 2100., C1 = 3900.;
float dens(vec3 p, bool fine){
  float a = p.y + dot(p.xz,p.xz)/(2.*R), h = (a-C0)/(C1-C0); if(h<0.||h>1.) return 0.;
  vec3 q = vec3(p.x, a, p.z) + vec3(time*30., 0., 0.);
  float big = texture(N3, q/vec3(34000., 16000., 34000.) + .37).r;
  float b = texture(N3, q/vec3(9000., 6200., 9000.)).r*.62 + big*.6 - .11;
  float prof = ss(0.,.10,h)*ss(1.,.35,h);
  float clear = ss(500., 1900., length(p.xz));                       // a gap in the clouds round the tower
  float c = b*prof*(.35+.65*clear) - (1.-cover);
  if(c <= 0.) return 0.;
  if(fine){ float e = texture(N3, q/1900.).g*.65 + texture(N3, q/620.).g*.35; c -= e*.20*(1.-ss(.0,.5,c)); }
  return clamp(c*3.2, 0., 1.);
}
void main(){
  vec3 o, d; ray(uv0, o, d);
  float z = texture2D(tDepth, uv0).r, lim = 1e9;
  if(z < 1.) lim = near*far/(far - z*(far-near)) * V / (dn/length(vec3((uv0.x-.5)*asp, uv0.y-ey, dn)));
  float g = hitGround(o,d); if(g > 0.) lim = min(lim, g);
  vec2 a = shell(o,d,C0), b = shell(o,d,C1); float al = o.y, s0, s1;
  if(al < C0){ s0 = a.y; s1 = b.y; } else if(al > C1){ s0 = b.x; s1 = a.x > 0. ? a.x : b.y; if(b.x < 0.) s0 = -1.; } else { s0 = 0.; s1 = a.x > 0. ? a.x : b.y; }
  s1 = min(min(s1, lim), max(s0,0.)+70000.);
  if(s0 < 0. || s1 <= s0){ gl_FragColor = vec4(0.); return; }
  const int NC = 30; float ds = (s1-s0)/float(NC), j = fract(h21(gl_FragCoord.xy*.71) + seed*.618);
  float T = 1., dist = 0., wd = 0.; vec3 col = vec3(0.); float mu = dot(d,sun);
  float ph = mix(.0796*(1.-.56)/pow(1.56-1.5*mu,1.5), .16, .45);
  for(int i=0;i<NC;i++){ float s = s0 + (float(i)+j)*ds; vec3 p = o + d*s; float den = dens(p, true); if(den < .003) continue;
    float od = 0.; for(int k=1;k<=3;k++) od += dens(p + sun*(90.*float(k*k)), k<2)*90.*float(2*k-1);
    float hh = clamp((p.y + dot(p.xz,p.xz)/(2.*R)-C0)/(C1-C0),0.,1.);
    vec3 L = sunT(C1)*(exp(-od*.0105) + .28*exp(-od*.0026))*ph*17. * (1.-.55*exp(-den*7.)) + mix(vec3(.17,.20,.32), vec3(.38,.50,.78), hh)*.62;
    float t = exp(-den*ds*.0105); col += T*(1.-t)*L; dist += T*(1.-t)*s; wd += T*(1.-t); T *= t; if(T < .01) break; }
  if(wd > 0.){ vec3 I, TT; air(o,d,dist/wd,I,TT); col = col*TT + I*wd; }
  gl_FragColor = vec4(col, 1.-T);
}`;
G.comp = G.common + G.ground + G.atmos + `
varying vec2 uv0; uniform sampler2D tCol, tDepth, tCloud; uniform float near, far, night, hz;
float star(vec2 p){ vec2 i = floor(p), f = fract(p)-.5; float r = h21(i); vec2 o = (vec2(h21(i+3.1), h21(i+7.7))-.5)*.7; return step(.90, r) * ss(.10, 0., length(f-o)) * (.3+3.*pow(fract(r*91.),4.)); }
void main(){
  vec3 o, d; ray(uv0, o, d);
  vec4 ob = texture2D(tCol, uv0); float z = texture2D(tDepth, uv0).r; vec3 c; float L, hq = 1.;
  float g = hitGround(o,d);
  if(z < 1.){ L = near*far/(far - z*(far-near)) * V * length(vec3((uv0.x-.5)*asp, uv0.y-ey, dn))/dn; c = ob.rgb; hq = ob.a < .5 ? hz*.22 : hz; }
  else if(g > 0.){ L = g; vec3 p = o + d*g; float px = g/(dn*1920.)*.9; vec3 n = normalize(vec3(p.x/R, 1., p.z/R));
    vec3 al = groundCol(p.xz, max(px, px*.35/max(.05,abs(d.y)))); float nl = max(dot(n,sun),0.); c = al*(sunT(0.)*nl*7.2 + vec3(.20,.27,.42)*1.0);
    float se = seaAt(p.xz); if(se > 0.){ vec3 h = normalize(sun-d); float w = .06; float sp = pow(max(dot(normalize(n + w*vec3(vn(p.xz/900.)-.5,0.,vn(p.xz/900.+5.)-.5)), h),0.), 260.); c += se*sp*sunT(0.)*14.; } }
  else { L = 1e6; vec2 top = shell(o,d,70000.); L = min(top.y > 0. ? top.y : 1e6, 1.5e6); if(o.y > 70000. && top.x < 0.) L = 0.; c = vec3(0.);
    vec2 sp = d.xy/(-d.z)*vec2(58.); c += (star(sp) + star(sp*2.3+9.)*.5 + star(sp*.6+4.)*1.4)*vec3(.9,.95,1.)*2.2*night;
    float mw = fb(vec2(d.x*2.+d.y*1.7, d.y-d.x*.9)*3.)*exp(-pow((d.x*.75-d.y+.33)*3.6,2.)); c += night*mw*vec3(.10,.09,.17)*.9;
    float mu = dot(d,sun); c += sunT(o.y)*(ss(.99984,.99992,mu)*400. + pow(max(mu,0.),1800.)*3.); }
  vec3 I, T; if(L > 0.) air(o,d,L*hq,I,T); else { I = vec3(0.); T = vec3(1.); }
  c = c*T + I; vec4 cl = texture2D(tCloud, uv0); c = c*(1.-cl.a) + cl.rgb;
  gl_FragColor = vec4(max(c, 0.), 1.);
}`;
G.copy = `precision highp float; varying vec2 uv0; uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(t, uv0).rgb, vec3(60.))*k, 1.); }`;
G.down = `precision highp float; varying vec2 uv0; uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 s = vec3(0.); for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++) s += min(texture2D(t, uv0 + (vec2(x,y)-.5)*px).rgb, vec3(24.)); s /= 16.; float l = max(s.r,max(s.g,s.b)); s *= max(0., l-th)/max(l,1e-4); gl_FragColor = vec4(s,1.); }`;
G.up = `precision highp float; varying vec2 uv0; uniform sampler2D t, t2; uniform vec2 px; void main(){ vec3 s = vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ float w = (x==0?2.:1.)*(y==0?2.:1.); s += w*texture2D(t, uv0 + vec2(x,y)*px).rgb; } gl_FragColor = vec4(s/16. + texture2D(t2, uv0).rgb, 1.); }`;
G.final = `precision highp float; varying vec2 uv0; uniform sampler2D t, tB; uniform float expo, seed;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec3 c = texture2D(t,uv0).rgb + texture2D(tB,uv0).rgb*.085; c *= expo; vec2 q = uv0-.5; c *= 1.-.55*dot(q,q)*vec2(.9).x; c = aces(c*.92); c = pow(c, vec3(1./2.2)); float l = dot(c,vec3(.3,.59,.11)); c = mix(vec3(l), c, 1.10); c += (h(gl_FragCoord.xy+seed)-.5)*.012; gl_FragColor = vec4(c,1.); }`;
