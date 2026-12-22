/* Everything that stands on the ground, built from code at real size in metres. */
'use strict';
const rnd = s => { const x = Math.sin(s * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const M = (col, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .75, metalness: 0 }, o));
function mesh(g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; return o; }
const BOX = new THREE.BoxGeometry(1, 1, 1), SPH = new THREE.SphereGeometry(1, 40, 28), CYL = new THREE.CylinderGeometry(1, 1, 1, 28), CONE = new THREE.ConeGeometry(1, 1, 28);
/* a thin bar from a to b, as a matrix for an instanced box */
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function bar(a, b, w) { const d = _v.copy(b).sub(a), l = d.length(); _q.setFromUnitVectors(_up, d.clone().normalize()); return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), _q.clone(), new THREE.Vector3(w, l, w)); }
function inst(geo, mat, mats, cols) { const m = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((x, i) => { m.setMatrixAt(i, x); if (cols) m.setColorAt(i, cols[i]); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
const TRS = (x, y, z, sx, sy, sz, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(_up, ry), new THREE.Vector3(sx, sy, sz));

/* ---------- the phone, stood on its end, its top open to the tower ---------- */
const PW = .0705, PHH = .1525;
function makePhone(screenTex) {
  const g = new THREE.Group(), s = new THREE.Shape(), w = PW / 2 + .0018, h = PHH + .0036, r = .0095;
  s.moveTo(-w + r, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, r); s.quadraticCurveTo(-w, 0, -w + r, 0);
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .0068, bevelEnabled: true, bevelSize: .0007, bevelThickness: .0007, bevelSegments: 4, curveSegments: 16 }), M(0x23232c, { metalness: .85, roughness: .3 }));
  body.position.z = -.0072; body.castShadow = true; g.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(PW, PHH), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); scr.material.color.setScalar(1.15);
  scr.position.set(0, .0018 + PHH / 2, .00045); g.add(scr); g.scr = scr; return g;
}
/* ---------- a cat, looking up ---------- */
function makeCat() {
  const g = new THREE.Group(), fur = M(0x1b1a22, { roughness: .62 }), wh = M(0xe9e2d8, { roughness: .8 }), pink = M(0xd98a8a);
  g.add(mesh(SPH, fur, 0, .068, -.012, .060, .070, .066)); g.add(mesh(SPH, fur, 0, .118, .004, .043, .058, .044)); g.add(mesh(SPH, wh, 0, .112, .026, .026, .040, .024));
  [-1, 1].forEach(s => { g.add(mesh(SPH, fur, s * .043, .034, .010, .027, .034, .044)); g.add(mesh(SPH, wh, s * .021, .010, .052, .013, .010, .019)); g.add(mesh(CYL, fur, s * .021, .055, .040, .0115, .085, .0115)); });
  const head = new THREE.Group(); head.position.set(0, .186, .010); g.add(head); g.head = head;
  head.add(mesh(SPH, fur, 0, 0, 0, .047, .041, .042)); head.add(mesh(SPH, wh, 0, -.013, .034, .019, .013, .014)); head.add(mesh(SPH, pink, 0, -.004, .047, .0045, .0032, .003));
  [-1, 1].forEach(s => { const e = mesh(CONE, fur, s * .029, .043, -.002, .0175, .036, .011); e.rotation.z = -s * .26; head.add(e); const i = mesh(CONE, pink, s * .029, .041, .004, .010, .024, .0065); i.rotation.z = -s * .26; head.add(i);
    const eye = mesh(SPH, M(0xffc93c, { emissive: 0xffb020, emissiveIntensity: .55, roughness: .2 }), s * .0185, .007, .034, .0118, .0128, .0085); head.add(eye); head.add(mesh(SPH, M(0x050505, { roughness: .1 }), s * .0178, .0085, .0405, .0052, .0098, .0035)); head.add(mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .0178 + .003, .0135, .0432, .0019));
    [-1, 0, 1].forEach(k => { const w = mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xcfcfd6 }), s * .038, -.012 + k * .005, .036, .040, .0004, .0004); w.rotation.z = s * k * .16; w.castShadow = false; head.add(w); }); });
  const pts = []; for (let i = 0; i <= 14; i++) { const a = i / 14; pts.push(new THREE.Vector3(-.040 - .062 * Math.sin(a * 2.2), .014 + .070 * a * a, -.050 + .02 * a)); }
  const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .0115, 14), fur); tail.castShadow = true; g.add(tail); g.add(mesh(SPH, fur, pts[14].x, pts[14].y, pts[14].z, .0115)); return g;
}
function makeBanana() {
  const g = new THREE.Group(), c = new THREE.CatmullRomCurve3([...Array(13)].map((_, i) => { const a = -1.05 + 2.1 * i / 12; return new THREE.Vector3(Math.sin(a) * .092, -Math.cos(a) * .092 + .092, 0); })), t = new THREE.TubeGeometry(c, 60, .0175, 6), p = t.attributes.position, n = 61, m = 7;
  for (let i = 0; i < n; i++) { const k = i / 60, r = Math.min(1, Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, k * .96 + .02))), .42)) * (k > .94 ? .8 : 1), o = c.getPointAt(k); for (let j = 0; j < m; j++) { const q = i * m + j; p.setXYZ(q, o.x + (p.getX(q) - o.x) * r, o.y + (p.getY(q) - o.y) * r, o.z + (p.getZ(q) - o.z) * r); } }
  t.computeVertexNormals(); const b = new THREE.Mesh(t, M(0xffd21f, { roughness: .45 })); b.castShadow = b.receiveShadow = true; g.add(b);
  g.add(mesh(SPH, M(0x4a3413), .0805, .0475, 0, .006, .006, .006)); const st = mesh(CYL, M(0xb59a2a), -.084, .052, 0, .0055, .018, .0055); st.rotation.z = .85; g.add(st); return g;
}
/* ---------- a town ---------- */
function winTex(seed, warm) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const r = rnd(seed + x * 7 + y * 31); g.fillStyle = r < .16 ? '#ffd48a' : `rgb(${70 + r * 50},${86 + r * 50},${110 + r * 60})`; g.fillRect(x * 16 + 4, y * 16 + 4, 8, 9); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* boxes whose windows keep their size: uv from the real size of the box */
function facade(tex) { const m = M(0xffffff, { map: tex, roughness: .6 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
  vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vMapUv = abs(normal.y) > .5 ? vec2(.01) : vec2((abs(normal.x) > .5 ? position.z*sz.z : position.x*sz.x)/26. , position.y*sz.y/52.);`); }; return m; }
function makeTown() {
  const g = new THREE.Group(), pal = ['#d9b98c', '#c98d5f', '#b5573f', '#8fa6b8', '#e3cfae', '#7f9a86', '#c9a58c', '#6f8399'].map(c => new THREE.Color(c));
  const near = [], nc = [], roof = [], rc = [], mid = [], mc = [];
  const rp = ['#8c3b2a', '#6b3a34', '#a5533a', '#47505c'].map(c => new THREE.Color(c));
  for (let gx = -16; gx <= 16; gx++) for (let gz = -16; gz <= 13; gz++) for (let k = 0; k < 5; k++) {
    const s = gx * 991 + gz * 37 + k * 7.7, a = k < 4 ? [[-22, -22], [22, -22], [-22, 22], [22, 22]][k] : [0, 0]; if (k === 4 && rnd(s + 9) < .4) continue;
    const x = gx * 90 + 45 + a[0] + (rnd(s) - .5) * 10, z = gz * 90 + 45 + a[1] + (rnd(s + 1) - .5) * 10, d = Math.hypot(x, z);
    const front = z > 8 && Math.abs(x) < 26 + z * .42; if (d < 26 || d > 1450 || (front && z < 200)) continue;
    if (Math.hypot(x - 118, z + 45) < 105 || Math.hypot(x + 300, z + 120) < 95) continue;
    const c = pal[Math.floor(rnd(s + 2) * 8)];
    if ((d < 170 && rnd(s + 3) < .9) || front) { const w = 9 + 5 * rnd(s + 4), l = 9 + 7 * rnd(s + 5), h = 5.5 + 3.5 * rnd(s + 6); near.push(TRS(x, h / 2, z, w, h, l)); nc.push(c); roof.push(TRS(x, h + 1.7, z, w * .76, 3.4, l * .76, Math.PI / 4)); rc.push(rp[Math.floor(rnd(s + 8) * 4)]); }
    else { const tall = rnd(s + 7), h = (12 + 34 * rnd(s + 4) + (tall > .9 ? 70 * rnd(s + 5) : 0)) * (1 - .45 * d / 1500), w = 18 + 14 * rnd(s + 5), l = 18 + 14 * rnd(s + 6); mid.push(TRS(x, h / 2, z, w, h, l)); mc.push(c); }
  }
  const f = facade(winTex(3)); g.add(inst(BOX, f, near, nc)); g.add(inst(new THREE.ConeGeometry(1, 1, 4), M(0xffffff), roof, rc)); g.add(inst(BOX, f, mid, mc));
  // trees
  const tr = [], tc = [], tk = []; for (let i = 0; i < 1500; i++) { const a = rnd(i) * 6.283, d = 15.5 + 1500 * Math.pow(rnd(i + 5000), 2.1), x = Math.cos(a) * d, z = Math.sin(a) * d; const gx = Math.abs(((x / 90 + .5) % 1 + 1) % 1 - .5) * 90, gz = Math.abs(((z / 90 + .5) % 1 + 1) % 1 - .5) * 90; if (Math.min(gx, gz) < 7.5 || (z > 5 && z < 190 && Math.abs(x) < 5 + z * .33)) continue;
    const s = 1.6 + 1.5 * rnd(i + 800), y = s * 1.75; for (let k = 0; k < 3; k++) { const q = s * (1 - k * .2); tr.push(TRS(x + (rnd(i + k * 91) - .5) * s, y + k * s * .55, z + (rnd(i + k * 17) - .5) * s, q, q * .92, q)); tc.push(new THREE.Color().setHSL(.25 + .06 * rnd(i + 33), .50, .13 + .075 * rnd(i + k * 3))); } tk.push(TRS(x, y * .4, z, .22, y * .9, .22)); }
  const ico = new THREE.IcosahedronGeometry(1, 1), p = ico.attributes.position; for (let i = 0; i < p.count; i++) { const k = .86 + .28 * rnd(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 50) * 3 + Math.round(p.getZ(i) * 50) * 7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } ico.computeVertexNormals();
  g.add(inst(ico, M(0xffffff, { roughness: .95 }), tr, tc)); g.add(inst(CYL, M(0x4b3526), tk));
  // street lamps, benches, a bus
  const lamp = [], glow = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .26, x = Math.cos(a) * 12.4, z = Math.sin(a) * 12.4; lamp.push(TRS(x, 2.2, z, .06, 4.4, .06)); glow.push(TRS(x, 4.5, z, .24, .24, .24)); }
  g.add(inst(CYL, M(0x22252b, { metalness: .6, roughness: .4 }), lamp)); g.add(inst(SPH, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.5) }), glow));
  const bus = new THREE.Group(); bus.add(mesh(BOX, M(0xd6262d, { roughness: .35 }), 0, 1.75, 0, 11, 2.7, 2.5)); bus.add(mesh(BOX, M(0x1c2733, { roughness: .15, metalness: .4 }), 0, 2.25, 0, 10.5, .95, 2.54)); bus.add(mesh(BOX, M(0xf4f0e8), 0, 3.14, 0, 10.8, .1, 2.4));[-3.6, 3.4].forEach(x => [-1.1, 1.1].forEach(z => { const w = mesh(CYL, M(0x111111), x, .5, z, .5, .34, .5); w.rotation.x = Math.PI / 2; bus.add(w); })); bus.position.set(-14, 0, -42.5); g.add(bus); g.bus = bus; return g;
}
/* ---------- Eiffel Tower, 330 m: lattice from its own outline ---------- */
function makeEiffel() {
  const prof = [[0, 62.5], [28, 47], [57.6, 34], [85, 24.5], [115.7, 17.6], [150, 11.6], [190, 7.8], [230, 5.2], [276, 3.2], [300, 1.6]];
  const wid = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][0]) { const a = prof[i - 1], b = prof[i], k = (y - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return 1.2; };
  const leg = y => y < 57.6 ? 25 - 12 * y / 57.6 : y < 115.7 ? 13 - 5.5 * (y - 57.6) / 58 : 0, mats = [], P = (x, y, z) => new THREE.Vector3(x, y, z);
  const ys = []; for (let y = 0; y < 115.7; y += 8.3) ys.push(y); for (let y = 115.7; y < 300; y += 7.6) ys.push(y); ys.push(300);
  const tw = y => 1.5 - .9 * y / 300;
  for (let i = 0; i + 1 < ys.length; i++) { const y0 = ys[i], y1 = ys[i + 1], a = wid(y0), b = wid(y1), l0 = leg(y0), l1 = leg(y1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      if (l0 > 0) { const c0 = [[a, a], [a - l0, a], [a - l0, a - l0], [a, a - l0]], c1 = [[b, b], [b - l1, b], [b - l1, b - l1], [b, b - l1]]; if (l1 <= 0) { mats.push(bar(P(sx * a, y0, sz * a), P(sx * b, y1, sz * b), tw(y0) * 1.3)); continue; }
        for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, p0 = P(sx * c0[k][0], y0, sz * c0[k][1]), p1 = P(sx * c1[k][0], y1, sz * c1[k][1]), q0 = P(sx * c0[n][0], y0, sz * c0[n][1]), q1 = P(sx * c1[n][0], y1, sz * c1[n][1]); mats.push(bar(p0, p1, tw(y0) * 1.25), bar(p0, q1, tw(y0) * .62), bar(q0, p1, tw(y0) * .62), bar(p1, q1, tw(y0) * .55)); } }
      else mats.push(bar(P(sx * a, y0, sz * a), P(sx * b, y1, sz * b), tw(y0) * 1.35)); }
    if (l0 <= 0) for (let k = 0; k < 4; k++) { const C = (w, y, j) => { const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]][j % 4]; return P(c[0] * w, y, c[1] * w); }; mats.push(bar(C(a, y0, k), C(b, y1, k + 1), tw(y0) * .7), bar(C(a, y0, k + 1), C(b, y1, k), tw(y0) * .7), bar(C(b, y1, k), C(b, y1, k + 1), tw(y0) * .6)); } }
  for (let f = 0; f < 4; f++) { let pv = null; for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18, x = Math.cos(a) * 37, y = 11 + Math.sin(a) * 36, w = wid(y) + .4, p = f % 2 ? P((f - 2) * w, y, x) : P(x, y, (f - 1) * w); if (pv) mats.push(bar(pv, p, 2.1)); pv = p; } }
  const m = M(0x8a5f3d, { roughness: .6, metalness: .25 }), g = new THREE.Group(); g.add(inst(BOX, m, mats));
  [[57.6, 36.5, 5], [115.7, 19.6, 4], [276, 5.4, 4.5]].forEach(([y, w, h]) => g.add(mesh(BOX, M(0x9a6c47, { roughness: .6 }), 0, y, 0, w * 2, h, w * 2)));
  g.add(mesh(CYL, m, 0, 293, 0, 2.4, 26, 2.4)); g.add(mesh(CYL, m, 0, 317, 0, .7, 26, .7)); [-1, 1].forEach(x => [-1, 1].forEach(z => g.add(mesh(BOX, M(0xb9aa98), x * 50, 2, z * 50, 27, 4, 27)))); return g;
}
/* ---------- Burj Khalifa, 828 m: three wings that step back in a spiral ---------- */
function makeBurj() {
  const g = new THREE.Group(), body = [], ban = [], glass = M(0xa9bccb, { roughness: .22, metalness: .75 }), steel = M(0xd9e2e8, { roughness: .3, metalness: .7 });
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#dfe9ef'; c.fillRect(0, 0, 64, 256); for (let y = 0; y < 64; y++) { c.fillStyle = y % 2 ? '#6e8798' : '#93abb9'; c.fillRect(0, y * 4, 64, 3); } for (let x = 0; x < 8; x++) { c.fillStyle = 'rgba(240,247,250,.75)'; c.fillRect(x * 8, 0, 2, 256); }
  const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(6, 5); tx.colorSpace = THREE.SRGBColorSpace; glass.map = tx;
  for (let w = 0; w < 3; w++) for (let s = 0; s < 8; s++) { const a = w * 2.0944 + .5, top = 585 - (s * 3 + w) * 21.5, r = 13 + s * 5.6, x = Math.cos(a) * r, z = Math.sin(a) * r; if (top < 40) continue; body.push(TRS(x, top / 2, z, 9.6 - s * .35, top, 9.6 - s * .35)); ban.push(TRS(x, top, z, 10 - s * .35, 3, 10 - s * .35)); }
  g.add(inst(CYL, glass, body)); g.add(inst(CYL, steel, ban)); [[0, 600, 13], [600, 660, 9.5], [660, 712, 6.6], [712, 752, 4.2]].forEach(([a, b, r]) => { g.add(mesh(CYL, glass, 0, (a + b) / 2, 0, r, b - a, r)); g.add(mesh(CYL, steel, 0, b, 0, r * 1.05, 4, r * 1.05)); }); g.add(mesh(CYL, steel, 0, 770, 0, 1.9, 40, 1.9)); g.add(mesh(CONE, steel, 0, 809, 0, 1.4, 38, 1.4)); return g;
}
/* ---------- Everest: ridged noise, 8,849 m at the top ---------- */
function makeEverest(px, pz) {
  const n = 190, S = 34000, geo = new THREE.PlaneGeometry(S, S, n, n); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; };
  const ridge = (x, y) => { let s = 0, a = .55, w = 1; for (let i = 0; i < 7; i++) { let r = 1 - Math.abs(vn(x, y) * 2 - 1); r *= r; r *= w; w = Math.min(1, r * 1.7); s += r * a; [x, y] = [x * 1.62 + y * 1.18 + 3.1, y * 1.62 - x * 1.18 + 1.7]; a *= .5; } return s; };
  const DIR = [.35, 2.45, 4.5].map(a => [Math.cos(a), Math.sin(a)]);
  const H = (x, z) => { const wx = (vn(x / 1900 + 7, z / 1900) - .5) * 1500 + (vn(x / 520, z / 520 + 4) - .5) * 420, wz = (vn(x / 1900, z / 1900 + 11) - .5) * 1500 + (vn(x / 520 + 9, z / 520) - .5) * 420, d0 = Math.hypot(x - px, z - pz), k0 = Math.min(1, d0 / 1400), dx = x - px + wx * k0, dz = z - pz + wz * k0;
    let f = 0; for (const [c, s] of DIR) f = Math.max(f, dx * c + dz * s); f /= 5200; const r = ridge(x / 2500 + 5, z / 2500 + 2);
    let h = 8849 * Math.pow(Math.max(0, 1 - f * .80), 1.12) + (r - .60) * 3300 * Math.min(1, d0 / 2200) * Math.max(.15, 1 - f * .6);
    h = Math.max(h, 5200 * r * Math.max(0, 1 - Math.hypot(x, z + 7000) / 17000) * Math.min(1, Math.max(0, (d0 - 1500) / 5000)));
    const q = Math.hypot(x, z * (z > 0 ? .5 : 1)), v = Math.min(1, Math.max(0, (q - 500) / 2600)); return Math.max(h, 0) * v * v * (3 - 2 * v) - 30; };
  let mx = 0; const hs = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { hs[i] = H(p.getX(i), p.getZ(i)); mx = Math.max(mx, hs[i]); }
  for (let i = 0; i < p.count; i++) p.setY(i, hs[i] > 0 ? hs[i] * 8849 / mx : hs[i]); geo.computeVertexNormals(); const nn = geo.attributes.normal, A = new THREE.Color('#54473f'), B = new THREE.Color('#dfe6f4'), C = new THREE.Color('#3d4a2c'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), ny = nn.getY(i), s = Math.min(1, Math.max(0, (y - 2900 + 1500 * vn(p.getX(i) / 700, p.getZ(i) / 700)) / 1500)) * Math.min(1, Math.max(0, (ny - .40) / .09)); c.copy(C).lerp(A, Math.min(1, Math.max(0, (y - 700) / 1500))).multiplyScalar((.62 + .5 * vn(p.getX(i) / 230, p.getZ(i) / 230)) * (.72 + .56 * vn(y / 210 + 3, p.getX(i) / 2600))).lerp(B, s); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(geo, M(0xffffff, { vertexColors: true, roughness: .85 })); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.peak = [px, pz]; return m;
}
/* ---------- an airliner, 64 m long, nose to +x ---------- */
function makePlane() {
  const g = new THREE.Group(), w = M(0xf6f7fa, { roughness: .28, metalness: .15 }), y = M(0xffc53d, { roughness: .35 }), dk = M(0x16181d, { roughness: .3 }), gr = M(0xb8c0ca, { roughness: .35, metalness: .4 }), R = 2.95;
  const pr = []; for (let i = 0; i <= 60; i++) { const k = i / 60; let r = R; if (k < .11) r = R * Math.sqrt(1 - Math.pow(1 - k / .11, 2.1)); if (k > .66) r = R * (1 - Math.pow((k - .66) / .34, 1.7) * .90); pr.push(new THREE.Vector2(Math.max(.02, r), 32 - k * 64)); }
  const f = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), w); f.rotation.z = -Math.PI / 2; f.castShadow = f.receiveShadow = true; g.add(f);
  const wing = (pts, t, mat) => { const s = new THREE.Shape(); pts.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); const e = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: .16, bevelSize: .16, bevelSegments: 3 }); const m = new THREE.Mesh(e, mat); m.castShadow = m.receiveShadow = true; return m; };
  [-1, 1].forEach(s => { const a = wing([[7, 0], [-6.5, 0], [-13.5, 30], [-10.6, 30]], .55, gr); a.rotation.x = Math.PI / 2 * -s + s * .10 * -1; a.position.set(1, -1.3, s * 1.8); g.add(a);
    const tl = wing([[0, 0], [-5, 0], [-8.6, 10.5], [-6.6, 10.5]], .32, w); tl.rotation.x = Math.PI / 2 * -s; tl.position.set(-22.5, 1.1, s * 1); g.add(tl);
    const en = mesh(CYL, w, 3.2, -3.5, s * 10.2, 1.75, 5.4, 1.75); en.rotation.z = Math.PI / 2; g.add(en); const fa = mesh(CYL, dk, 5.95, -3.5, s * 10.2, 1.5, .1, 1.5); fa.rotation.z = Math.PI / 2; g.add(fa); const wl = wing([[0, 0], [-2.6, 0], [-3.6, 3.4], [-2.5, 3.4]], .2, y); wl.position.set(-9.9, 1.3, s * 31.3); g.add(wl); });
  const fin = wing([[0, 0], [-8.5, 0], [-12.2, 11.5], [-8.4, 11.5]], .4, y); fin.position.set(-19.5, 2.1, -.2); g.add(fin);
  const wm = []; for (let i = 0; i < 44; i++) [-1, 1].forEach(s => wm.push(TRS(23 - i * .98, .62, s * 2.93, .34, .52, .12))); g.add(inst(BOX, dk, wm)); const ck = mesh(BOX, dk, 29.0, 1.05, 0, 1.3, .7, 2.6); ck.rotation.z = -.5; g.add(ck);
  const st = []; [-1, 1].forEach(s => st.push(TRS(-2, -.55, s * 2.9, 48, .32, .14))); g.add(inst(BOX, y, st)); return g;
}
