'use strict';
const $ = id => document.getElementById(id), B = document.body, SPACE = 100000, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- the numbers ---------- */
const MARKS = [[2, 'you, roughly'], [5.5, 'a giraffe'], [93, 'the Statue of Liberty'], [330, 'the Eiffel Tower'], [828, 'the Burj Khalifa'], [8849, 'Mount Everest'], [11000, 'where planes fly'], [41419, 'the highest skydive ever'], [SPACE, 'space'], [408000, 'the space station']];
const per = v => Math.round((10 + 1.2 * v + .00107 * v * v * v) / 5) * 5;   // 10 to 1,200, finer at the low end
const nf = (x, d = 0) => x.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
const fmtH = h => h < 10 ? nf(h, 1) + ' m' : h < 10000 ? nf(h) + ' m' : nf(h / 1000, h < 1e5 ? 1 : 0) + ' km';
const now = new Date(), MON = [...Array(12)].map((_, i) => new Date(2020, i, 1).toLocaleString('en-US', { month: 'short' }));
for (let y = now.getFullYear(), m = now.getMonth(); y > 2016 || (y === 2016 && m >= 8); m ? m-- : (m = 11, y--)) { const o = document.createElement('option'); o.value = `${y}-${String(m + 1).padStart(2, '0')}`; o.textContent = `${MON[m]} ${y}`; $('s').append(o); }
const q = new URLSearchParams(location.search); $('s').value = /^\d{4}-\d\d$/.test(q.get('s') || '') ? q.get('s') : '2020-04'; if (!$('s').value) $('s').value = '2020-04';
const setD = n => { let best = 0; for (let v = 0; v <= 100; v++) if (Math.abs(per(v) - n) < Math.abs(per(best) - n)) best = v; $('d').value = best; };
setD(+q.get('d') || 90);
if (+q.get('h') > 0) $('dare').textContent = `Someone's is ${fmtH(+q.get('h'))}. How tall is yours?`;
function hint() { const n = per(+$('d').value); $('dv').textContent = nf(n); $('dh').textContent = n < 60 ? 'Light. You have hobbies.' : n <= 130 ? 'About typical: a study of 347 people found a median of 90.' : n < 320 ? `About ${nf(n * 18 / 3600, 1)} hours a day at 18 seconds each.` : `Heavy. About ${nf(n * 18 / 3600, 1)} hours a day at 18 seconds each.`; }
$('d').oninput = hint; hint();

/* ---------- drawing ---------- */
let h = .001, V = .43, t0 = performance.now(), fly = null, ready = false, scale = 1, slow = 0, fast = 0, last = 0, up = 0, idle = 0;
function fitSize() { const r = innerWidth / innerHeight, base = 700 * scale, hh = Math.round(Math.min(base * 1.35, innerHeight * Math.min(2, devicePixelRatio))), ww = Math.round(hh * r); size(Math.max(160, Math.min(ww, Math.round(1100 * scale))) & ~1, hh & ~1); }
addEventListener('resize', () => { if (ready) { fitSize(); idle = 0; } });
const view = h => Math.max(.43, h / .5);
function tick(now) {
  requestAnimationFrame(tick); const t = (now - t0) / 1000, dt = now - last;
  if (!fly && dt < 33 && !document.hidden) { if (dt < 30) return; }            // resting: 30 frames a second is plenty
  last = now; if (document.hidden) return;
  if (dt > 60 && dt < 400) { if (++slow > 5 && scale > .42) { scale *= .82; slow = 0; fitSize(); } } else slow = Math.max(0, slow - .3);
  if (fly) { const k = cl((now - fly.a) / fly.T); const p = cl(ease(k)); h = Math.exp(mix(Math.log(.12), Math.log(fly.h), p)); V = view(h); up = cl(k * 9);
    $('big').textContent = fmtH(h); const past = MARKS.filter(m => h >= m[0] && m[0] > 80).pop(); $('small').textContent = past ? (past[0] === 11000 ? 'up where planes fly' : past[0] === SPACE ? "you're in space" : 'past ' + past[1]) : ''; if (k >= 1) { const f = fly; fly = null; finish(f); } }
  render(t, h, V, up);
}
const ease = k => k < .1 ? k * k / .18 : k > .9 ? 1 - (1 - k) * (1 - k) / .18 : (k - .05) / .9;

/* ---------- flying up, and the answer ---------- */
let me = null;
function go(videos, since, exact) {
  const H = videos * PER; me = { videos, since, exact, h: H }; $('ferr').textContent = ''; B.className = 'fly'; $('res').hidden = true; h = .12; V = .43;
  const T = reduce ? 1 : 1000 * cl(1.35 * Math.log10(H / .12) - .4, 3, 9); fly = { a: performance.now(), T, h: H };
}
const span = d => { const y = Math.floor(d / 365.25), m = Math.floor((d - y * 365.25) / 30.44); return y ? `${y} year${y > 1 ? 's' : ''}${m ? ` and ${m} month${m > 1 ? 's' : ''}` : ''}` : m ? `${m} month${m > 1 ? 's' : ''}` : `${Math.max(1, Math.round(d))} day${Math.round(d) > 1 ? 's' : ''}`; };
function finish() {
  const { h: H, videos, since, exact } = me, days = Math.max(1, (Date.now() - since) / 864e5), rate = H / days; $('ht').textContent = fmtH(H);
  let a, b = `${nf(videos)} TikToks, end to end.`;
  if (H >= SPACE) { const d = new Date(+since + SPACE / rate * 864e5); a = `You've been in space since ${d.toLocaleString('en-US', { month: 'long', year: 'numeric' })}.`; }
  else { const m = MARKS.filter(x => H >= x[0]).pop() || [1, 'a doorstep'], n = H / m[0]; a = m[0] === 11000 && H < 14000 ? "That's up where planes fly." : m[0] >= 11000 ? `That's ${nf(H / 8849, 1)} Mount Everests, stacked.` : n >= 1.95 ? `That's ${nf(n, n < 10 ? 1 : 0)} of ${m[1]}, stacked.` : `That's taller than ${m[1]}.`; b += ` You reach space in ${span((SPACE - H) / rate)}.`; if (m[0] === 2) a = "That's taller than you."; }
  $('line').textContent = a; $('line2').textContent = b; me.a = a; me.b = b;
  $('fine').innerHTML = (exact ? 'Counted from your own file, on this device. ' : 'A guess from your two answers. ') + '14.5 cm of screen per video. The tower is drawn wider than life. <a href="https://dl.acm.org/doi/10.1145/3613904.3642433">The study behind "90 a day"</a>. Not affiliated with TikTok.';
  $('res').hidden = false; requestAnimationFrame(() => { B.className = 'done'; $('share').focus({ preventScroll: true }); });
}
$('f').onsubmit = e => { e.preventDefault(); if (!ready) return; const [y, m] = $('s').value.split('-').map(Number), since = new Date(y, m - 1, 1); go(Math.max(1, Math.round((Date.now() - since) / 864e5 * per(+$('d').value))), since, false); };
$('again').onclick = () => { B.className = ''; $('res').hidden = true; h = .001; V = .43; up = 0; };

/* ---------- a picture to share ---------- */
async function card() {
  const ow = W, oh = H; size(1080, 1920); render((performance.now() - t0) / 1000, h, V, 1); const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const x = c.getContext('2d'); x.drawImage(gl.domElement, 0, 0); size(ow, oh);
  let g = x.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(10,8,30,.55)'); g.addColorStop(1, 'rgba(10,8,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 720); g = x.createLinearGradient(0, 1560, 0, 1920); g.addColorStop(0, 'rgba(10,8,30,0)'); g.addColorStop(1, 'rgba(10,8,30,.75)'); x.fillStyle = g; x.fillRect(0, 1560, 1080, 360);
  const T = (s, y, z, col, wt = 900, max = 960) => { x.font = `${wt} ${z}px IT`; const w = x.measureText(s).width; if (w > max) x.font = `${wt} ${z * max / w}px IT`; x.textAlign = 'center'; x.fillStyle = col; x.shadowColor = 'rgba(6,6,20,.6)'; x.shadowBlur = 30; x.fillText(s, 540, y); x.shadowBlur = 0; };
  T('my scrolling is', 170, 62, '#fff'); T(me.h >= SPACE ? 'in space' : fmtH(me.h) + ' tall', 330, 170, YEL); T(me.h >= SPACE ? `${fmtH(me.h)}. ${nf(me.videos)} TikToks` : me.a, 420, 48, '#fff', 700); T('how tall is yours?', 1790, 64, '#fff'); T('sevask.github.io/scroll', 1860, 44, YEL, 700);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
$('share').onclick = async () => {
  const b = $('share'), was = b.textContent; b.disabled = true; b.textContent = 'Drawing…'; await new Promise(r => setTimeout(r, 30));
  const url = 'https://sevask.github.io/scroll/?h=' + Math.round(me.h), text = `If you stacked every TikTok I've watched it'd be ${fmtH(me.h)} tall${me.h >= SPACE ? '. That is space' : ''}. How tall is yours?`;
  try { const f = new File([await card()], 'my-scrolling.jpg', { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: text + ' ' + url }); } catch (e) { if (e.name !== 'AbortError') throw e; } }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); try { await navigator.clipboard.writeText(text + ' ' + url); b.textContent = 'Saved. Link copied'; } catch (e) { b.textContent = 'Picture saved'; } b.disabled = false; setTimeout(() => { b.textContent = was; }, 2600); return; }
  } catch (e) { b.textContent = "Couldn't make the picture"; b.disabled = false; setTimeout(() => { b.textContent = was; }, 2600); return; }
  b.textContent = was; b.disabled = false;
};

/* ---------- the person's own TikTok file: json, txt, or the zip it comes in. Read here, sent nowhere. ---------- */
async function unzip(buf) {
  const d = new DataView(buf), u = new Uint8Array(buf); let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw 0; let p = d.getUint32(e + 16, true); const n = d.getUint16(e + 10, true), outp = [];
  for (let i = 0; i < n; i++) { const m = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), kl = d.getUint16(p + 32, true), off = d.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + kl;
    if (!/\.json$|(watch|brows)[^/]*\.txt$/i.test(name)) continue; const s = off + 30 + d.getUint16(off + 26, true) + d.getUint16(off + 28, true), raw = u.subarray(s, s + cs); outp.push([name, m === 0 ? new TextDecoder().decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()]); }
  return outp;
}
function dates(txt) {
  let list = []; const when = s => { const t = Date.parse(String(s).replace(' UTC', '').trim().replace(' ', 'T') + 'Z'); return t; };
  try { const j = JSON.parse(txt), walk = (o, k) => { if (!o || typeof o !== 'object') return; for (const key in o) { const v = o[key]; if (Array.isArray(v) && /^VideoList$/i.test(key) && /watch|brows/i.test(k)) list = list.concat(v.map(x => when(x.Date || x.date))); else walk(v, key); } }; walk(j, ''); }
  catch (e) { list = (txt.match(/^Date:.*$/gmi) || []).map(l => when(l.slice(5))); }
  return list.filter(x => x > Date.UTC(2016, 0, 1));
}
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !ready) return; $('ferr').textContent = 'Reading…';
  try { const parts = /\.zip$/i.test(f.name) ? await unzip(await f.arrayBuffer()) : [[f.name, await f.text()]]; let l = []; for (const [, s] of parts) l = l.concat(dates(s)); if (!l.length) { $('ferr').textContent = "I couldn't find a watch history in that file. Ask TikTok for the JSON version with your activity included."; return; } let min = Infinity; for (const x of l) if (x < min) min = x; go(l.length, new Date(min), true); }
  catch (err) { $('ferr').textContent = "I couldn't read that file. It should be the .json or .zip TikTok gives you."; }
};

(async () => {
  await new Promise(r => setTimeout(r, 40));
  try { if (!gl.capabilities.isWebGL2) throw 0; await Promise.all(['900 40px IT', '700 40px IT'].map(f => document.fonts.load(f))); for (let i = 0; i < 24; i++) drawCell(i); aTex = new THREE.CanvasTexture(atlas); aTex.generateMipmaps = true; aTex.minFilter = THREE.LinearMipmapLinearFilter; aTex.anisotropy = 4; strip.material.uniforms.t.value = aTex; U.N3.value = noise3(); build(); fitSize(); render(0, h, V, 0); ready = true; $('load').remove(); requestAnimationFrame(tick); }
  catch (e) { console.error(e); $('load').textContent = "This browser can't draw the 3D part. Try Chrome or Safari on a newer phone."; }
})();
