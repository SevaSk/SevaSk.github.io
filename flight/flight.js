/* How far do your saved TikToks get you? The globe from the video, live, for any flight. Everything runs in the browser; nothing is sent anywhere.
   TikTok's own estimate: 200 videos = 2 hours, so 100 an hour. Flight time: great circle at 800 km/h plus half an hour. Earth radius = 1. */
'use strict';
const $ = id => document.getElementById(id), B = document.body, PI = Math.PI, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => cl((t - a) / (b - a)), sm = k => k * k * (3 - 2 * k);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), LL = p => { const a = p.la * PI / 180, o = p.lo * PI / 180; return V3(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o)); };

/* ---------- renderer: scene -> glow -> film look ---------- */
let W = 540, H = 960; const gl = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false;
const RT = o => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, o));
const rt = RT({ depthBuffer: true, samples: 4 }), mips = []; for (let i = 0; i < 5; i++) mips.push([RT(), RT()]);
function size(w, h) { W = w; H = h; gl.setSize(w, h, false); rt.setSize(w, h); mips.forEach((m, i) => m.forEach(r => r.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))); }
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const SM = (f, u) => new THREE.ShaderMaterial({ vertexShader: G.full, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
const mDown = SM(G.down, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }), mUp = SM(G.up, { t: { value: null }, t2: { value: null }, px: { value: new THREE.Vector2() } }), mFin = SM(G.final, { t: { value: rt.texture }, tB: { value: null }, expo: { value: 1 }, seed: { value: 0 } });
function pass(m, target) { quad.material = m; gl.setRenderTarget(target); gl.render(qs, qc); }
function noise3() {
  const n = 40, d = new Uint8Array(n * n * n * 4), h = (x, y, z) => { let v = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, z, f, s) => { const a = x * f, b = y * f, c = z * f, i = Math.floor(a), j = Math.floor(b), k = Math.floor(c), p = sm(a - i), q = sm(b - j), r = sm(c - k), g = (u, v, w) => h((i + u) % f + s * 57, (j + v) % f + s * 13, (k + w) % f + s * 91); return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), p), mix(g(0, 1, 0), g(1, 1, 0), p), q), mix(mix(g(0, 0, 1), g(1, 0, 1), p), mix(g(0, 1, 1), g(1, 1, 1), p), q), r); };
  let q = 0; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / n, b = y / n, c = z / n; d[q++] = 255 * (vn(a, b, c, 4, 1) * .55 + vn(a, b, c, 8, 2) * .29 + vn(a, b, c, 16, 3) * .16); d[q++] = d[q++] = 0; d[q++] = 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}

/* ---------- the Earth ---------- */
const U = { day: { value: null }, nig: { value: null }, tw: { value: 4096 }, N3: { value: null }, sun: { value: V3(0, 0, 1) }, eye: { value: V3(0, 0, 3) }, time: { value: 0 }, plA: { value: V3(9, 9, 9) }, plW: { value: .01 } };
const AIR = `vec3 airCol(float mu){ vec3 a = mix(vec3(.05,.10,.42), vec3(.16,.40,1.0), smoothstep(-.10,.35,mu)); return mix(a, vec3(1.5,.50,.20), exp(-pow((mu-.035)/.075,2.))*.72) * smoothstep(-.36,.06,mu); }`;
const VP = 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 320, 160), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VP, fragmentShader: `
precision highp float; precision highp sampler3D; varying vec3 p; uniform sampler2D day, nig; uniform sampler3D N3; uniform vec3 sun, eye, plA; uniform float time, plW, tw; ${AIR}
float n3(vec3 q){ return texture(N3, q).r; }
float cloud(vec3 q, float px){ vec3 w = vec3(n3(q*.9+.1), n3(q*.9+.43), n3(q*.9+.77))-.5; q += w*.55 + vec3(time*.0006,0.,0.);
  float a = n3(q*1.1)*.50 + n3(q*2.7+.3)*.26 + n3(q*7.1)*.13 + n3(q*17.)*.07*smoothstep(.02,.004,px) + n3(q*41.)*.045*smoothstep(.008,.0015,px); return smoothstep(.525,.72,a); }
void main(){ vec3 n = normalize(p), v = normalize(eye-n); float lat = asin(clamp(n.y,-1.,1.)), lon = atan(n.x,n.z), px = length(fwidth(n)); vec2 u = vec2(lon/6.2831853+.5, lat/3.14159265+.5); float lod = max(0., log2(px*tw/6.2831853) - .5);
  vec3 D = textureLod(day, u, lod).rgb, N = textureLod(nig, u, lod).rgb; vec3 al = pow(D, vec3(2.2)); float sea = smoothstep(.0,.035, al.b - al.r*1.15) * smoothstep(.16,.05, al.r); al = mix(al*1.55, al*vec3(.75,1.0,1.10)*1.25, sea);
  float mu = dot(n, sun), nl = max(mu, 0.), dk = smoothstep(-.10,.16,mu), c = cloud(n*1.35+2., px); vec3 warm = mix(vec3(1.30,.66,.38), vec3(1.0,.97,.92), smoothstep(-.02,.30,mu));
  vec3 col = al*(warm*nl*3.0*(1.-.35*c) + vec3(.030,.055,.120)*(.55+dk)); vec3 h = normalize(sun+v); col += sea*warm*pow(max(dot(n,h),0.),90.)*1.4*(1.-c)*step(0.,mu); col *= 1. - .5*smoothstep(plW, plW*.3, length(n-plA));
  vec3 li = max(pow(N, vec3(2.0)) - vec3(.010,.012,.022), 0.)*smoothstep(-.03,.05,N.r-N.b); col += li*vec3(2.6,1.75,.95)*3.4*(1.-dk)*(1.-.75*c);
  col = mix(col, warm*(nl*2.5+.02) + vec3(.012,.020,.045)*(.4+dk*2.), c*.88); float f = pow(1.-max(dot(n,v),0.), 2.6); col = mix(col, airCol(mu)*1.15, clamp(f*.92 + .055*dk, 0., 1.)*smoothstep(-.30,.05,mu)); gl_FragColor = vec4(col, 1.); }` })));
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.16, 96, 64), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: VP, fragmentShader: `varying vec3 p; uniform vec3 sun, eye; ${AIR}
void main(){ vec3 d = normalize(p-eye); vec3 q = eye - d*dot(eye,d); float h = max(0., length(q)-1.); gl_FragColor = vec4(airCol(dot(normalize(q), sun))*(exp(-h/.011)*1.5 + exp(-h/.045)*.30)*smoothstep(.16,.10,h), 1.); }` })));
scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: VP, fragmentShader: `precision highp float; varying vec3 p; float h3(vec3 q){ q = fract(q*vec3(.1031,.1030,.0973)); q += dot(q,q.yxz+33.33); return fract((q.x+q.y)*q.z); }
float st(vec3 d, float s, float th){ vec3 q = d*s; float r = h3(floor(q)); return step(th,r)*smoothstep(.16,.0,length(fract(q)-.5))*(.3+2.4*pow(fract(r*77.),5.)); } void main(){ vec3 d = normalize(p); gl_FragColor = vec4(vec3(.85,.92,1.)*(st(d,90.,.95)*1.3 + st(d,170.,.96)*.7) + vec3(.003,.003,.009), 1.); }` })));
const sunL = new THREE.DirectionalLight(0xffffff, 5), key = new THREE.DirectionalLight(0xfff0e0, 2.4), hemi = new THREE.HemisphereLight(0x9fb8ff, 0x50586a, 1.6); scene.add(sunL, key, hemi);
const plane = makePlane(); scene.add(plane); plane.traverse(o => { if (Math.abs(o.position.z) > 30) o.visible = false; if (o.isMesh) o.castShadow = o.receiveShadow = false; });

/* ---------- the flight ---------- */
const NT = 700, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NT * 6 + 6), 3)); tg.setAttribute('side', new THREE.BufferAttribute(new Float32Array(NT * 6 + 6), 3)); tg.setAttribute('hq', new THREE.BufferAttribute(new Float32Array(NT * 4 + 4), 2));
{ const ti = []; for (let i = 0; i < NT; i++) ti.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(ti); }
const TU = { w: { value: .01 }, lift: { value: .01 }, now: { value: 0 }, ends: { value: 2 }, time: { value: 0 }, dash: { value: 4 }, all: { value: 0 } };
const trail = z => { const m = new THREE.Mesh(tg, new THREE.ShaderMaterial({ uniforms: Object.assign({ z: { value: z } }, TU), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: z ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'attribute vec3 side; attribute vec2 hq; varying vec2 k; uniform float w, lift, z; void main(){ k = hq; gl_Position = projectionMatrix*modelViewMatrix*vec4(position*(1.+lift) + side*hq.y*w*(z>.5?5.:1.),1.); }',
  fragmentShader: 'varying vec2 k; uniform float now, ends, time, dash, z, all; void main(){ float a = abs(k.y); bool dead = k.x > ends || k.x > now; if(k.x > now && all < .5) discard; if(z>.5){ if(dead) discard; gl_FragColor = vec4(vec3(1.,.42,.08)*.55*pow(max(1.-a,0.),2.5), 1.); return; } float e = 1.-smoothstep(.70,1.,a); if(dead){ if(fract(k.x*dash) > .55) discard; gl_FragColor = vec4(vec3(.78,.82,.95), e*.9); return; } float p = pow(.5+.5*sin(k.x*22.-time*13.), 6.); gl_FragColor = vec4(mix(vec3(2.6,1.15,.16), vec3(4.4,3.0,1.2), smoothstep(.55,.0,a)*.7+p*.4), e); }' })); m.frustumCulled = false; m.renderOrder = 3 - z; scene.add(m); };
trail(1); trail(0);
const F = { a: null, b: null, w: 1, T: 5, L: 1 };
const at = k => F.a.clone().multiplyScalar(Math.sin((1 - k) * F.w)).addScaledVector(F.b, Math.sin(k * F.w)).normalize();
const dir = k => { const n = at(k), d = at(k + .002).sub(at(k - .002)); return d.addScaledVector(n, -d.dot(n)).normalize(); };
function route(A, Z) {
  F.A = A; F.Z = Z; F.a = LL(A); F.b = LL(Z); F.w = Math.max(.01, F.a.angleTo(F.b)); if (F.w > 3.12) F.b.x += .02; F.km = F.w * 6371; F.T = F.km / 800 + .5;
  const p = tg.attributes.position.array, s = tg.attributes.side.array, h = tg.attributes.hq.array; for (let i = 0; i <= NT; i++) { const k = i / NT, n = at(k), d = dir(k).cross(n); for (let j = 0; j < 2; j++) { const o = (i * 2 + j) * 3; p[o] = n.x; p[o + 1] = n.y; p[o + 2] = n.z; s[o] = d.x; s[o + 1] = d.y; s[o + 2] = d.z; h[(i * 2 + j) * 2] = k * F.T; h[(i * 2 + j) * 2 + 1] = j * 2 - 1; } }
  ['position', 'side', 'hq'].forEach(n => tg.attributes[n].needsUpdate = true); TU.dash.value = Math.max(1.5, 24 / F.T);
}

/* one frame: k = how far along, z = 0 close to the plane .. 1 the whole route from space */
let P = {}; const LOW = .19;
function draw(t, k, z, look, el, showAll, ends) {
  const asp = W / H, done = B.className === 'done', far1 = cl(F.w * 1.22 + .5, .75, 3) * (done && asp < 1 ? 1.42 : 1.06), V = Math.exp(mix(Math.log(Math.min(LOW, far1)), Math.log(far1), z)), Fp = at(look), up = dir(cl(look, .003, .997)), n = Fp.clone();
  const tl = mix(58, 12, z) * PI / 180, mid = .82 * seg(V, 1.1, 2.6), ey = mix(.40, done && asp < 1 ? .50 : .47, z), fov = 1.866, D = V * fov, tgt = Fp.clone().multiplyScalar(1 - mid), eye = tgt.clone().addScaledVector(n, Math.cos(tl) * D).addScaledVector(up, -Math.sin(tl) * D);
  cam.position.copy(eye); cam.up.copy(up); cam.lookAt(tgt); cam.updateMatrixWorld(); const near = Math.max(.004, V * .25), q = near / fov, sx = asp < 1.2 ? 0 : phase === 'ask' ? .17 : phase === 'done' ? .17 * z : 0; cam.projectionMatrix.makePerspective((-.5 - sx) * asp * q, (.5 - sx) * asp * q, (1 - ey) * q, -ey * q, near, 60); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const e = el * PI / 180, side = up.clone().cross(n), flat = up.clone().multiplyScalar(Math.cos(-.9)).addScaledVector(side, Math.sin(-.9)); U.sun.value.copy(n).multiplyScalar(Math.sin(e)).addScaledVector(flat, Math.cos(e)).normalize(); U.eye.value.copy(eye); U.time.value = TU.time.value = t;
  const sz = V * mix(.0042, .0023, seg(V, .2, 2.5)) * (asp < .8 ? 1 : 1.1), lift = V * .03, pn = at(k), pd = dir(cl(k, .003, .997)), ps = pd.clone().cross(pn), r = .10 * Math.sin(t * 2.2), y = pn.clone().multiplyScalar(Math.cos(r)).addScaledVector(ps, Math.sin(r));
  plane.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(pd, y, pd.clone().cross(y))); plane.scale.setScalar(sz); plane.position.copy(pn).multiplyScalar(1 + lift); U.plA.value.copy(pn).addScaledVector(U.sun.value, -lift * .6).normalize(); U.plW.value = sz * 24;
  const br = cl(e * 2.5 + .35, .15, 1); sunL.position.copy(U.sun.value).multiplyScalar(5); sunL.intensity = 5.2 * br; sunL.color.setRGB(1, mix(.62, .97, br), mix(.35, .92, br)); key.position.copy(eye).multiplyScalar(3).addScaledVector(side, 2).addScaledVector(n, 3); hemi.position.copy(pn);
  TU.w.value = V * .0062; TU.lift.value = lift * .92; TU.now.value = Math.max(0, k * F.T - sz * 30 / F.w * F.T); TU.ends.value = ends; TU.all.value = showAll ? 1 : 0; P = { lift, V };
  gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); let src = rt.texture, sw = W, sh = H; mips.forEach(([a], i) => { mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(1 / sw, 1 / sh); mDown.uniforms.th.value = i ? 0 : 1.05; pass(mDown, a); src = a.texture; sw = a.width; sh = a.height; });
  let pv = mips[4][0]; for (let i = 3; i >= 0; i--) { mUp.uniforms.t.value = pv.texture; mUp.uniforms.t2.value = mips[i][0].texture; mUp.uniforms.px.value.set(1 / pv.width, 1 / pv.height); pass(mUp, mips[i][1]); pv = mips[i][1]; } mFin.uniforms.tB.value = pv.texture; mFin.uniforms.seed.value = (t * 60) % 97; pass(mFin, null);
}
const spot = v => { const q = v.clone().project(cam), vis = v.clone().sub(cam.position).normalize().dot(v.clone().normalize()) < 0; return [(q.x * .5 + .5), (.5 - q.y * .5), vis]; };

/* ---------- words and controls ---------- */
const nf = (x, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d }), HM = h => { const nb = '\u00a0', m = Math.max(1, Math.round(h * 60)); return m < 60 ? m + nb + 'min' : Math.floor(m / 60) + nb + 'h' + (m % 60 ? nb + m % 60 + nb + 'min' : ''); }, clock = h => { const m = Math.round(h * 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' h'; };
const say = h => { const r = Math.round(h * 2) / 2, w = Math.floor(r); return h < .9 ? Math.round(h * 60) + ' minutes' : r === 1 ? '1 hour' : (w ? w : '') + (r % 1 ? '½' : '') + ' hours'; };
const q = new URLSearchParams(location.search), find = c => PLACES.find(p => p.c === (c || '').toUpperCase()); let N = 200, phase = 'ask', run = null, ready = false;
for (const id of ['from', 'to']) for (const p of PLACES) { const o = document.createElement('option'); o.value = p.c; o.textContent = `${p.n} (${p.c})`; $(id).append(o); }
$('from').value = (find(q.get('from')) || find('JFK')).c; $('to').value = (find(q.get('to')) || find('HND')).c;
const setN = n => { N = n; document.querySelectorAll('#n button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); hint(); };
function hint() { const A = find($('from').value), Z = find($('to').value); if (A === Z) { $('hint').textContent = 'Pick two different cities.'; $('go').disabled = true; return; } $('go').disabled = false; route(A, Z); $('hint').textContent = `About ${say(F.T)} in the air.` + (N === 200 ? " 200 is the most TikTok's own offline mode saves on most phones." : ''); }
document.querySelectorAll('#n button').forEach(b => b.onclick = () => setN(+b.dataset.n)); $('from').onchange = $('to').onchange = hint;
$('swap').onclick = () => { const a = $('from').value; $('from').value = $('to').value; $('to').value = a; hint(); };
setN([50, 100, 200, 500, 1000].includes(+q.get('v')) ? +q.get('v') : 200);
if (q.get('from') && find(q.get('from')) && find(q.get('to')) && $('from').value !== $('to').value) $('dare').textContent = `${F.A.n} to ${F.Z.n}. Fly it, or pick your own.`;

$('f').onsubmit = e => { e.preventDefault(); if (!ready || $('go').disabled) return; const end = N / 100, short = end < F.T; phase = 'fly'; B.className = 'fly'; $('res').hidden = true; $('big').textContent = nf(N) + ' videos'; $('small').textContent = `${F.A.n} to ${F.Z.n}`; const fly = reduce ? 2.5 : cl(5 + F.T * .35, 6, 10); run = { a: performance.now(), end, short, fly, k0: short ? end / F.T : 2, stop: short ? 1.9 : 0, hit: false }; };
$('again').onclick = () => { phase = 'ask'; B.className = ''; $('res').hidden = true; $('pill').hidden = $('pin').hidden = true; };
function finish() {
  phase = 'done'; B.className = 'done'; const { end, short } = run, left = F.T - end; $('ht').textContent = HM(Math.min(end, F.T)); $('you').textContent = `${nf(N)} saved TikToks last`;
  $('line').textContent = short ? `and you're in the air for ${HM(F.T)}. ${HM(left)} to go with nothing to watch.` : `which is the whole flight to ${F.Z.n}, with ${HM(-left)} of videos left over.`; if (!short) $('ht').textContent = HM(end);
  const need = Math.ceil(F.T * 10) * 10; $('line2').textContent = short ? `To cover all of it you'd need about ${nf(need)}.` : ''; $('appt').textContent = 'Save 1,000 before you board'; $('res').hidden = false; $('share').focus({ preventScroll: true }); run.t1 = performance.now(); $('pill').hidden = true;
}
function place(el, v, dy = 0) { const s = spot(v); el.hidden = !s[2]; el.style.transform = `translate(${cl(s[0], .16, .84) * innerWidth}px,${s[1] * innerHeight + dy}px) translate(-50%,-100%)`; }

/* ---------- running ---------- */
let scale = 1, slow = 0, last = 0, t0 = performance.now(), zz = 1, kk = 0;
function fitSize() { const r = innerWidth / innerHeight, hh = Math.min(innerHeight * Math.min(2, devicePixelRatio), 1250) * scale, ww = Math.min(hh * r, 1700 * scale); size(Math.max(160, Math.round(ww)) & ~1, Math.max(240, Math.round(ww / r)) & ~1); }
addEventListener('resize', () => ready && fitSize());
function tick(now) {
  requestAnimationFrame(tick); const dt = now - last, t = (now - t0) / 1000; if (document.hidden) { last = now; return; } if (phase !== 'fly' && dt < 30) return; last = now;
  if (dt > 55 && dt < 500) { if (++slow > 5 && scale > .4) { scale *= .8; slow = 0; fitSize(); } } else slow = Math.max(0, slow - .3);
  if (phase === 'ask') { const s = .5 + .02 * Math.sin(t * .3); kk = 0; draw(t, .004, 1, s, 30, true, 99); $('pill').hidden = $('pin').hidden = true; return; }
  if (phase === 'done') { const u = seg(now - run.t1, 0, 1600), s = sm(u); draw(t, 1, s, mix(.997, .5, s), mix(-6, 30, s), false, run.end); if (run.short) { place($('pin'), at(run.k0).multiplyScalar(1 + P.lift), -10); if (W < H && spot(at(run.k0))[1] < .4) $('pin').hidden = true; } else $('pin').hidden = true; return; }
  // in the air: take off, run out, fly on, land
  let u = (now - run.a) / 1000 - .5; const f1 = run.short ? Math.max(1.6, run.fly * run.k0) : run.fly, f2 = run.short ? Math.max(1.8, run.fly - f1) : 0; let k;
  if (!run.short) k = sm(cl(u / f1)) * .5 + cl(u / f1) * .5; else if (u < f1) k = run.k0 * (.4 * sm(cl(u / f1)) + .6 * cl(u / f1)); else if (u < f1 + run.stop) k = run.k0 + .004 * (u - f1); else { const v = cl((u - f1 - run.stop) / f2); k = mix(run.k0 + .004 * run.stop, 1, .6 * v + .4 * sm(v)); }
  k = cl(k, .002, 1); const hgt = Math.pow(Math.sin(PI * cl(k, .0, 1)), .62), z = cl(hgt * (F.w > .25 ? .86 : .5)), hold = run.short && u > f1 && u < f1 + run.stop; draw(t, k, z, cl(k - .10 * z, .003, .997), mix(-5, 34, sm(cl(hgt * 1.15))), false, run.end);
  $('pill').hidden = false; $('pill').className = hold ? 'out' : ''; $('pill').textContent = hold ? 'no videos left' : clock(k * F.T); place($('pill'), plane.position.clone(), -Math.max(34, innerHeight * .036));
  if (hold && !run.hit) { run.hit = true; $('big').textContent = say(run.end); $('small').textContent = `${HM(F.T - run.end)} to go`; if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { } }
  if (run.hit) place($('pin'), at(run.k0).multiplyScalar(1 + P.lift), hold ? 9999 : -10); else $('pin').hidden = true;
  if (u > f1 + run.stop + f2 + .7) finish();
}

/* ---------- a picture to share ---------- */
async function card() {
  const ow = W, oh = H; size(1080, 1920); draw((performance.now() - t0) / 1000, 1, 1, .5, 30, false, run.end); const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'); x.drawImage(gl.domElement, 0, 0); const s = spot(at(cl(run.k0)).multiplyScalar(1 + P.lift)); size(ow, oh);
  let g = x.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(6,6,22,.6)'); g.addColorStop(1, 'rgba(6,6,22,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 720);
  const T = (s, y, z, col, wt = 900, max = 960) => { x.font = `${wt} ${z}px IT`; const w = x.measureText(s).width; if (w > max) x.font = `${wt} ${z * max / w}px IT`; x.textAlign = 'center'; x.fillStyle = col; x.shadowColor = 'rgba(6,6,20,.6)'; x.shadowBlur = 30; x.fillText(s, 540, y); x.shadowBlur = 0; };
  T(`${F.A.n} to ${F.Z.n}`, 170, 72, '#fff'); T(run.short ? `my ${nf(N)} saved tiktoks` : `${nf(N)} saved tiktoks`, 280, 72, '#FFC53D'); T(run.short ? `ran out after ${say(run.end)}` : 'cover the whole flight', 366, 72, '#FFC53D');
  if (run.short) { x.fillStyle = '#fff'; x.beginPath(); x.arc(s[0] * 1080, s[1] * 1920, 15, 0, 7); x.fill(); x.fillStyle = '#ff4b4b'; x.beginPath(); x.arc(s[0] * 1080, s[1] * 1920, 9, 0, 7); x.fill(); x.font = '900 44px IT'; const w = x.measureText('here').width + 44; x.beginPath(); x.roundRect(s[0] * 1080 + 28, s[1] * 1920 - 36, w, 72, 36); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText('here', s[0] * 1080 + 50, s[1] * 1920 + 15); }
  T('how far do yours get you?', 1800, 56, '#fff'); T('sevask.github.io/flight', 1866, 44, '#FFC53D', 700); return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
$('share').onclick = async () => {
  const b = $('share'), was = 'Share my flight'; b.disabled = true; b.textContent = 'Drawing…'; await new Promise(r => setTimeout(r, 30)); const url = `https://sevask.github.io/flight/?from=${F.A.c}&to=${F.Z.c}&v=${N}`, text = run.short ? `${F.A.n} to ${F.Z.n} and my ${nf(N)} saved TikToks ran out after ${say(run.end)}. How far do yours get you?` : `${nf(N)} saved TikToks cover ${F.A.n} to ${F.Z.n}. How far do yours get you?`; let done = was;
  try { const f = new File([await card()], 'my-flight.jpg', { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: text + ' ' + url }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); try { await navigator.clipboard.writeText(text + ' ' + url); done = 'Picture saved, link copied'; } catch (e) { done = 'Picture saved'; } } } catch (e) { done = "Couldn't make the picture"; }
  b.disabled = false; b.textContent = done; if (done !== was) setTimeout(() => { b.textContent = was; }, 2600);
};

/* ---------- start with the small maps, then swap in sharper ones ---------- */
const tex = src => new Promise((ok, no) => new THREE.TextureLoader().load(src, t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; t.minFilter = THREE.LinearMipmapLinearFilter; ok(t); }, null, no));
(async () => {
  try {
    if (!gl.capabilities.isWebGL2) throw 0; await Promise.all(['900 40px IT', '700 40px IT'].map(f => document.fonts.load(f))); [U.day.value, U.nig.value] = await Promise.all(['day.jpg', 'night.jpg'].map(tex)); U.N3.value = noise3(); fitSize(); draw(0, .004, 1, .5, 30, true, 99); ready = true; $('load').remove(); requestAnimationFrame(tick);
    const n = navigator, save = n.connection && (n.connection.saveData || /2g|3g/.test(n.connection.effectiveType || '')); if (!save && gl.capabilities.maxTextureSize >= 8192 && (n.deviceMemory || 4) >= 4) setTimeout(async () => { try { const [a, b] = await Promise.all(['day8.jpg', 'night8.jpg'].map(tex)); const put = () => { if (phase === 'fly') return setTimeout(put, 1500); const o = [U.day.value, U.nig.value]; U.day.value = a; U.nig.value = b; U.tw.value = 8192; setTimeout(() => o.forEach(x => x.dispose()), 500); }; put(); } catch (e) { } }, 1200);
  } catch (e) { console.error(e); $('load').textContent = "This page needs 3D graphics, and this browser doesn't have them turned on."; }
})();
