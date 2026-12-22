/* How tall is your scrolling? The same world as the video, live. All of it runs in the browser; nothing is sent anywhere. */
'use strict';
const PI = Math.PI, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => cl((t - a) / (b - a)), sm = k => k * k * (3 - 2 * k), out = k => 1 - Math.pow(1 - k, 3), io = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const VID = .1525, PER = .145, YEL = '#FFC53D';
let W = 540, H = 960;
/* where the camera stands for each view height: [view height, eye height, eye level on screen, lens] */
const CAM = [[.43, .105, .43, 1.744], [84, 14.5, .37, 1.744], [700, 108, .345, 1.744], [1700, 310, .37, 1.744], [17200, 4300, .41, 1.744], [206000, 57000, .47, .92], [1500000, 420000, .47, .82]];
function camV(V) { let i = 1; while (i < CAM.length - 1 && V > CAM[i][0]) i++; const a = CAM[i - 1], b = CAM[i], k = seg(Math.log(V), Math.log(a[0]), Math.log(b[0])); return { V, yc: Math.exp(mix(Math.log(a[1]), Math.log(b[1]), k)), ey: mix(a[2], b[2], k), dn: mix(a[3], b[3], k) }; }

const gl = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); gl.setPixelRatio(1); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.autoClear = false;
const RT = (o = {}) => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, o));
const rtA = RT({ depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }), rtC = RT(), rtB = RT(), mips = []; for (let i = 0; i < 5; i++) mips.push([RT(), RT()]);
function size(w, h) { W = w; H = h; gl.setSize(w, h, false); rtA.setSize(w, h); rtB.setSize(w, h); rtC.setSize(w >> 1, h >> 1); mips.forEach((m, i) => m.forEach(r => r.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))); U.asp.value = w / h; }
const scene = new THREE.Scene(), root = new THREE.Group(); scene.add(root); const cam = new THREE.PerspectiveCamera();
const sunDir = new THREE.Vector3(-.80, .27, .46).normalize(), sunL = new THREE.DirectionalLight(0xffffff, 1); sunL.castShadow = true; sunL.shadow.mapSize.set(1536, 1536); sunL.shadow.bias = -.0008; sunL.shadow.normalBias = .002; Object.assign(sunL.shadow.camera, { left: -1.25, right: 1.25, top: 1.25, bottom: -1.25, near: .1, far: 12 }); scene.add(sunL, sunL.target);
const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(hemi);
const U = { V: { value: 1 }, yc: { value: 1 }, ey: { value: .4 }, dn: { value: 1.7 }, R: { value: 6.371e6 }, camx: { value: 0 }, time: { value: 0 }, asp: { value: .5625 }, sun: { value: sunDir }, N3: { value: null }, near: { value: .05 }, far: { value: 400 }, seed: { value: 0 }, cover: { value: .5 }, night: { value: 0 }, hz: { value: 1 } };
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
const SM = (frag, u) => new THREE.ShaderMaterial({ vertexShader: G.full, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
const mCloud = SM(G.clouds, Object.assign({ tDepth: { value: rtA.depthTexture } }, U)), mComp = SM(G.comp, Object.assign({ tCol: { value: rtA.texture }, tDepth: { value: rtA.depthTexture }, tCloud: { value: rtC.texture } }, U));
const mDown = SM(G.down, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } }), mUp = SM(G.up, { t: { value: null }, t2: { value: null }, px: { value: new THREE.Vector2() } }), mFin = SM(G.final, { t: { value: rtB.texture }, tB: { value: null }, expo: { value: 1 }, seed: { value: 0 } });
function pass(m, target) { quad.material = m; gl.setRenderTarget(target); gl.render(qs, qc); }
function noise3() {
  const n = 40, d = new Uint8Array(n * n * n * 4), hh = (x, y, z) => { let v = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
  const tab = {}; const lat = (f, s) => tab[f + '_' + s] || (tab[f + '_' + s] = Float32Array.from({ length: f * f * f }, (_, i) => hh(i % f + s * 57, Math.floor(i / f) % f + s * 13, Math.floor(i / f / f) + s * 91)));
  const vn = (x, y, z, f, s) => { const L = lat(f, s), X0 = x * f, Y = y * f, Z = z * f, i = Math.floor(X0), j = Math.floor(Y), k = Math.floor(Z); let a = X0 - i, b = Y - j, c = Z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); const g = (p, q, r) => L[(p % f) + (q % f) * f + (r % f) * f * f], m = (u, v, w) => u + (v - u) * w; return m(m(m(g(i, j, k), g(i + 1, j, k), a), m(g(i, j + 1, k), g(i + 1, j + 1, k), a), b), m(m(g(i, j, k + 1), g(i + 1, j, k + 1), a), m(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), a), b), c); };
  const wo = (x, y, z, f) => { const X0 = x * f, Y = y * f, Z = z * f, i = Math.floor(X0), j = Math.floor(Y), k = Math.floor(Z); let m = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const p = (i + a + f) % f, q = (j + b + f) % f, r = (k + c + f) % f, dx = i + a + hh(p + 5, q + 9, r + f) - X0, dy = j + b + hh(p + 17, q + 3, r + f) - Y, dz = k + c + hh(p + 29, q + 21, r + f) - Z; m = Math.min(m, dx * dx + dy * dy + dz * dz); } return 1 - Math.min(1, Math.sqrt(m)); };
  let q = 0; for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / n, b = y / n, c = z / n; const w = wo(a, b, c, 6), f = vn(a, b, c, 5, 1) * .5 + vn(a, b, c, 10, 2) * .27 + vn(a, b, c, 20, 3) * .15 + vn(a, b, c, 40, 4) * .08; d[q++] = 255 * cl(f * .62 + w * .42 - .02); d[q++] = 255 * cl(1 - wo(a, b, c, 12) * .7 - vn(a, b, c, 32, 5) * .3); d[q++] = 0; d[q++] = 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}


const CW = 150, CH = 324, atlas = document.createElement('canvas'); atlas.width = CW * 6; atlas.height = CH * 4; const ag = atlas.getContext('2d'), IM = {};
const SPEC = [['#FF6B6B', '#FFD93D'], ['#6A4CFF', '#FF7AC6'], ['#00C2A8', '#0B3D91'], ['#FF9F1C', '#FF3D68'], ['#1B1464', '#38E8FF'], ['#8AE234', '#1E8E5A'], ['#FFB3C7', '#C2185B'], ['#2EC4FF', '#FFF07C'], ['#3D2C8D', '#FF8C42'], ['#F72585', '#4CC9F0']];
function drawCell(i, clipFrame) {
  const x = (i % 6) * CW, y = Math.floor(i / 6) * CH, g = ag; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.translate(x, y);
  if (clipFrame) { g.drawImage(clipFrame, 0, 0, CW, CH); g.restore(); return; }
  const p = SPEC[i % 10], gr = g.createLinearGradient(0, 0, i % 3 ? 0 : CW, CH); gr.addColorStop(0, p[0]); gr.addColorStop(1, p[1]); g.fillStyle = gr; g.fillRect(0, 0, CW, CH); g.fillStyle = g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.save(); g.translate(CW / 2, CH * .43); g.scale(1.45, 1.45);
  [() => { g.beginPath(); g.moveTo(-26, 12); g.lineTo(-24, -26); g.lineTo(-10, -14); g.lineTo(10, -14); g.lineTo(24, -26); g.lineTo(26, 12); g.arc(0, 12, 26, 0, PI); g.fill(); g.fillStyle = p[1]; g.beginPath(); g.arc(-10, 8, 4, 0, 7); g.arc(10, 8, 4, 0, 7); g.fill(); }, () => { g.beginPath(); g.arc(0, -4, 28, PI, 0); g.closePath(); g.fill(); g.fillRect(-28, 2, 56, 7); g.beginPath(); g.roundRect(-28, 14, 56, 16, 8); g.fill(); },
   () => { for (let k = 0; k < 3; k++) { g.beginPath(); for (let u = -34; u <= 34; u += 4) g.lineTo(u, k * 20 - 18 + Math.sin(u * .18 + k) * 7); g.stroke(); } }, () => { g.beginPath(); g.moveTo(-40, 34); g.lineTo(-10, -22); g.lineTo(6, 6); g.lineTo(18, -10); g.lineTo(42, 34); g.closePath(); g.fill(); g.beginPath(); g.arc(24, -34, 10, 0, 7); g.fill(); },
   () => { g.beginPath(); g.ellipse(-4, 0, 28, 17, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(18, 0); g.lineTo(38, -15); g.lineTo(38, 15); g.closePath(); g.fill(); g.fillStyle = p[0]; g.beginPath(); g.arc(-18, -4, 4, 0, 7); g.fill(); }, () => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, r = k % 2 ? 14 : 34; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
   () => { g.beginPath(); g.arc(-16, 22, 12, 0, 7); g.arc(20, 14, 12, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, 22); g.lineTo(-6, -28); g.lineTo(30, -36); g.lineTo(30, 14); g.stroke(); }, () => { g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(0, 14, 34, -6); g.stroke(); g.beginPath(); g.arc(-18, 14, 7, 0, 7); g.arc(18, 14, 7, 0, 7); g.fill(); },
   () => { g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-52, -4, -26, -46, 0, -18); g.bezierCurveTo(26, -46, 52, -4, 0, 30); g.fill(); }, () => { g.beginPath(); g.moveTo(-16, -28); g.lineTo(32, 0); g.lineTo(-16, 28); g.closePath(); g.fill(); }][(i * 7 + (i > 9 ? 3 : 0)) % 10]();
  g.restore(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(17, CH - 46, 9, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.roundRect(32, CH - 52, 55, 6, 3); g.roundRect(32, CH - 42, 38, 5, 2); g.roundRect(9, CH - 27, 95, 5, 2); g.fill(); for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(CW - 16, CH - 125 + k * 31, 7.5, 0, 7); g.fill(); }
  g.restore();
}

let aTex; const strip = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({
  uniforms: { t: { value: null }, h: { value: 1 }, tile: { value: 1 }, w: { value: 1 }, gain: { value: 1 }, soft: { value: 0 }, cols: { value: 1 }, flow: { value: 0 } },
  vertexShader: `varying vec3 p; varying vec3 n; void main(){ p = position; n = normal; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `precision highp float; varying vec3 p; varying vec3 n; uniform sampler2D t; uniform float h, tile, w, gain, soft, cols, flow;
  float hs(float x){ return fract(sin(x*12.9898+4.1)*43758.5453); }
  vec3 at(float q, float u, float bias){ float cx = floor(u*cols); u = fract(u*cols); if(cols > 1.) q += hs(cx+3.)*.8; float i = floor(q) + cx*37., f = fract(q); float c = cols > 1. ? floor(hs(i)*23.99) : i < .5 ? 0. : i < 1.5 ? 1. : i < 2.5 ? 2. : i < 3.5 ? 3. : 4. + floor(hs(i)*19.99); vec2 cell = vec2(mod(c,6.), floor(c/6.)); vec2 uv = (cell + vec2(clamp(u,.012,.988), clamp(f,.006,.994)))/vec2(6.,4.); vec3 k = texture2D(t, vec2(uv.x, 1.-uv.y), bias).rgb; return pow(k, vec3(2.2)); }
  void main(){ if(abs(n.y) > .5){ gl_FragColor = vec4(vec3(1.,.72,.25)*2.2*gain, 1.); return; }
    float u = abs(n.x) > .5 ? p.z*sign(-n.x)+.5 : p.x*sign(n.z)+.5, q = (.5-p.y)*h/tile + flow; vec3 c = vec3(0.);
    if(soft < .05) c = at(q, u, 0.); else { for(int i=0;i<5;i++) c += at(q + (float(i)-2.)*.22*soft, u, soft*1.5); c /= 5.; }
    float e = min(u, 1.-u), fu = fract(u*cols), fr = cols > 1. ? min(fu,1.-fu)*.8 + .0 : fract(q), gap = smoothstep(.0,cols > 1. ? .035 : .008,min(fr,1.-fr)); c *= mix(.12, 1., max(gap, soft)); c += vec3(1.,.66,.18)*smoothstep(.022,.0,e)*1.1*step(1.5,cols);
    gl_FragColor = vec4(c*gain*(abs(n.x)>.5 ? .72 : 1.), .3); }` })); strip.frustumCulled = false;


let phone, cat, banana, town, eiffel, burj, peak, plane, trails = [], ground;
function build() {
  phone = makePhone(null); phone.scr.visible = false; root.add(phone); cat = makeCat(); cat.position.set(-.088, 0, .006); cat.scale.setScalar(.86); cat.rotation.y = .5; root.add(cat); banana = makeBanana(); banana.position.set(.086, .016, .042); banana.rotation.set(-1.38, 0, .25); banana.scale.setScalar(.72); root.add(banana);
  town = makeTown(); root.add(town); eiffel = makeEiffel(); eiffel.position.set(100, 0, -45); eiffel.rotation.y = .42; root.add(eiffel); burj = makeBurj(); burj.position.set(-262, 0, -120); root.add(burj);
  peak = makeEverest(2500, -3300); root.add(peak); plane = makePlane(); root.add(plane); root.add(strip);
  const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float a = smoothstep(0.,.5,u.y)*smoothstep(1.,.5,u.y)*smoothstep(1.,.93,u.x)*(.25+.75*u.x); gl_FragColor = vec4(vec3(3.1,2.7,2.5), a*.62); }' });
  [-1, 1].forEach(s => { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 5.4), tm); m.position.set(-216, -3.4, s * 10.2); plane.add(m); trails.push(m); });
  const g = new THREE.RingGeometry(.0001, 1, 96, 90); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)), k = Math.pow(r, 2.4) * 42 / Math.max(r, 1e-6); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 gp; uniform float V, R;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y -= dot(position.xz, position.xz)*V/(2.*R); gp = position*V;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gp;\n' + G.common.replace('precision highp float; precision highp sampler3D; precision highp sampler2D;', 'precision highp sampler3D;').replace('const float PI = 3.14159265;', '') + G.ground).replace('#include <map_fragment>', 'vec2 fw = vec2(length(dFdx(gp.xz)), length(dFdy(gp.xz))); diffuseColor.rgb = groundCol(gp.xz, max(min(fw.x,fw.y), max(fw.x,fw.y)*.35));'); };
  ground = new THREE.Mesh(g, m); ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);
}
function sunT(a) { const am = 1 / (sunDir.y + .075), r = Math.exp(-Math.max(a, 0) / 8000), m = Math.exp(-Math.max(a, 0) / 1300); return [5.8e-6, 13.5e-6, 33.1e-6].map(b => Math.exp(-(b * 8000 * r + 5.5e-6 * 1.1 * 1300 * m) * am * .80)); }
const near = (V, a, b) => V > a && V < b;
/* one frame: t = seconds since the page opened, h = height of the strip, V = view height */
function render(t, h, V, up) {
  const c = camV(V); U.V.value = V; U.yc.value = c.yc; U.ey.value = c.ey; U.dn.value = c.dn; U.time.value = t; U.seed.value = Math.floor(t * 30) % 8; const sp = seg(Math.log10(V), 4.5, 5.2); U.R.value = mix(6.371e6, 2.3e6, sp); U.night.value = sm(seg(c.yc, 14000, 48000)); U.cover.value = mix(.55, .50, sp); U.hz.value = 1 - .55 * sm(seg(V, 1500, 9000)) * (1 - sp);
  cat.visible = phone.visible = banana.visible = V < 40; town.visible = near(V, .3, 9000); eiffel.visible = near(V, 3, 30000); burj.visible = near(V, 30, 60000); peak.visible = near(V, 3600, 400000); plane.visible = false;
  cat.head.rotation.set(-.12 - .62 * up + .05 * Math.sin(t * 2), -.30 + .22 * up + .06 * Math.sin(t * .9), 0); if (peak.visible) { const k = sm(seg(V, 3600, 9500)); peak.scale.set(1, Math.max(.001, k), 1); peak.position.y = -40 * (1 - k); }
  const w = Math.max(VID * .4623, .047 * V * sm(seg(V, .5, 6))), full = h + VID, cols = V > 9 ? 3 : 1, tile = cols > 1 ? w / 3 / .4623 : Math.max(VID, w / .4623); strip.scale.set(w, full, mix(.0022, w, sm(seg(V, 1, 12)))); strip.position.set(0, .0018 + full / 2, V < 1 ? .0021 : 0); strip.rotation.y = sm(seg(V, 2, 30)) * (t * .3 + .35);
  const u = strip.material.uniforms; u.h.value = full; u.tile.value = tile; u.w.value = w; u.cols.value = cols; u.flow.value = cols > 1 ? t * 1.6 : 0; u.gain.value = mix(1.75, 2.0, seg(Math.log10(V), 0, 1.6)); u.soft.value = 0;
  root.scale.setScalar(1 / V); ground.position.y = -.00002; ground.visible = c.yc / V < 12;
  const n = U.near.value, f = U.far.value, q = n / c.dn, A = U.asp.value; cam.position.set(0, c.yc / V, c.dn); cam.projectionMatrix.makePerspective(-.5 * A * q, .5 * A * q, (1 - c.ey) * q, -c.ey * q, n, f); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  const s = sunT(0); sunL.color.setRGB(s[0], s[1], s[2]); sunL.intensity = 7.2 * PI; hemi.color.setRGB(.20, .27, .42); hemi.groundColor.setRGB(.17, .15, .11); hemi.intensity = PI * 1.15;
  sunL.target.position.set(0, c.yc / V + (.42 - c.ey), 0); sunL.position.copy(sunDir).multiplyScalar(6).add(sunL.target.position); sunL.target.updateMatrixWorld();
  gl.setRenderTarget(rtA); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); pass(mCloud, rtC); pass(mComp, rtB);
  let src = rtB.texture, sw = W, sh = H; mips.forEach(([a], i) => { mDown.uniforms.t.value = src; mDown.uniforms.px.value.set(1 / sw, 1 / sh); mDown.uniforms.th.value = i ? 0 : 1.15; pass(mDown, a); src = a.texture; sw = a.width; sh = a.height; });
  let prev = mips[4][0]; for (let i = 3; i >= 0; i--) { mUp.uniforms.t.value = prev.texture; mUp.uniforms.t2.value = mips[i][0].texture; mUp.uniforms.px.value.set(1 / prev.width, 1 / prev.height); pass(mUp, mips[i][1]); prev = mips[i][1]; }
  mFin.uniforms.tB.value = prev.texture; mFin.uniforms.seed.value = t % 97; mFin.uniforms.expo.value = mix(mix(.86, .74, sm(seg(c.yc, 300, 3500))), 1.05, sm(seg(c.yc, 12000, 50000))); pass(mFin, null); return c;
}
