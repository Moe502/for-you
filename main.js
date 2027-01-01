// Envelope -> folded letter -> the letter breaks apart -> rose bouquet.
import { clamp, mix, sm, hash, envelope, seal, paper, petals, glyphs, image, EW, EH, FH } from './art.js';
import { renderer, M } from './gl.js?v=3';
const $ = id => document.getElementById(id), cv = $('c'), L = $('letter'), g = renderer(cv), { of, t: tr, rx, ry, rz, s: sc } = M;
let seed = 11; const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PI = Math.PI, io = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2; }, outC = t => 1 - (1 - clamp(t)) ** 3, back = (t, c = 1.25) => { t = clamp(t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };

// ---- art -------------------------------------------------------------------------------------
let E, SEAL, PET, GLOW, GA, BQ, BD, PAPER, PBACK, PIM;
const SW = 180, SH = 194, FOOT = 160, COLS = 10, LAST = 136, END = 137;
const uvF = f => [f % COLS * SW, (f / COLS | 0) * SH, SW, SH];

// ---- layout ----------------------------------------------------------------------------------
let W, H, cell, dpr, pw, ph, eY, bs, bY, stars = [], phase = 'idle', T = 0, off = 0;
const now = () => performance.now() / 1000 + off;
function layout() {
  const w = innerWidth, h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); const z = Math.max(1, Math.round(Math.min(w / 146, h / 292) * dpr)); cell = z / dpr;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); W = cv.width / z; H = cv.height / z; g.size(W, H, z);
  const snap = v => Math.round(v * z) / z; pw = Math.min(Math.floor(W) - 10, 142); ph = Math.min(Math.round(H * .8 / 3) * 3, 249); pw -= pw & 1; eY = snap(-H * .045);
  const P = paper(pw, ph); PIM = P.im; g.free(PAPER); g.free(PBACK); PAPER = g.texture(P.im); PBACK = g.texture(P.back);
  paper.x = snap(-pw / 2); paper.y = snap(-ph / 2);
  Object.assign(L.style, { left: w / 2 + (paper.x + 11) * cell + 'px', top: h / 2 + (paper.y + 23) * cell + 'px', width: (pw - 22) * cell + 'px', height: (ph - 31) * cell + 'px' });
  const text = 116 / cell; bs = Math.min(1.12, (W - 8) / 124, (H - text - 34) / FOOT); bY = snap(-(FOOT * bs + text) / 2 - 2); // top of the bouquet frame
  $('end').style.top = h / 2 + (bY + (FOOT + 7) * bs) * cell + 'px'; $('open').style.top = h / 2 + (eY + EH / 2 + 15) * cell + 'px';
  seed = 5; stars = Array.from({ length: Math.round(W * H / 620) }, () => ({ x: (R() - .5) * W, y: (R() - .5) * H, p: R() * 6.28, s: .4 + R() * 1.3, b: R(), z: .3 + R() * .7 }));
  if (phase === 'break') { phase = 'flower'; T = now(); g.particles(null); }
}

// ---- state -----------------------------------------------------------------------------------
let pull = 0, lag = 0, chars = [], shown = 0, letters = [], bits = [], falling = [], mx = 0, my = 0, tx = 0, ty = 0, last = 0, flags = {};
const A = new Audio('music.m4a'); A.loop = true; A.preload = 'auto';
const go = p => { phase = p; T = now(); flags = {}; };
const once = (k, ok, f) => { if (ok && !flags[k]) { flags[k] = 1; f(); } };
function open() { if (phase !== 'idle' || !BQ) return; go('open'); $('open').classList.add('off'); $('snd').classList.add('on'); if (A.paused) { A.currentTime = 0; A.play().catch(() => { }); } }
function read() { go('read'); shown = 0; pull = lag = 0; L.scrollTop = 0; L.style.transform = ''; L.classList.add('on'); chars.forEach(c => c.classList.remove('v')); document.querySelectorAll('.late').forEach(e => e.classList.remove('v')); $('end').classList.remove('on'); bits = []; falling = []; }
const spark = (x, y, n, v, c, o = {}) => { for (let i = 0; i < n && bits.length < 1500; i++) { const a = R() * 2 * PI, k = v * (.25 + R() * .75); bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - (o.up || 0), l: 1, d: 1 / ((o.life || 1) * (.6 + R() * .7)), s: (o.size || 1) * (.6 + R() * .7), c: c[R() * c.length | 0], g: o.g ?? 40, f: o.f ?? 1.2, k: o.k || 0 }); } };
const GOLD = [[255, 222, 150], [255, 190, 96], [255, 246, 220]], ROSE = [[255, 120, 130], [232, 60, 84], [255, 196, 180]], WAX = [[190, 28, 52], [120, 12, 34], [236, 96, 104]];

function shatter() {
  if (phase !== 'read' || shown < chars.length) return; const w = innerWidth / 2, h = innerHeight / 2, box = L.getBoundingClientRect(), tg = [], oy = -lag * 12;
  const [fx, fy] = uvF(0); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const k = ((fy + y) * BD.width + fx + x) * 4; if (BD.data[k + 3] > 120) tg.push([(x + .5 - SW / 2) * bs, bY + (y + .5) * bs, BD.data[k], BD.data[k + 1], BD.data[k + 2]]); }
  for (let i = tg.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[tg[i], tg[j]] = [tg[j], tg[i]]; }
  letters = []; for (const c of chars) { const r = c.getBoundingClientRect(); if (r.bottom < box.top + 2 || r.top > box.bottom - 2) continue; const red = !!c.closest('h1,h2'); letters.push({ ch: c.textContent, x: (r.left + r.width / 2 - w) / cell, y: (r.top + r.height / 2 - h) / cell, red, k0: red ? .8 : .52 }); }
  const hs = document.querySelector('.h').getBoundingClientRect(); for (let i = 0; i < 3; i++) letters.push({ ch: '♥', x: (hs.left + hs.width * (.12 + .38 * i) - w) / cell, y: (hs.top + 8 - h) / cell, red: true, k0: .6 });
  const cy = bY + 70 * bs, out = [], rec = (...a) => { for (const v of a) out.push(v); };
  for (const l of letters) { const a = Math.atan2(l.y - cy, l.x) + .5 + R() * 1.5, r = 14 + 58 * Math.sqrt(R()); Object.assign(l, { d: .04 + R() * .5, u: 1.9 + R() * .35, ex: Math.cos(a) * r, ey: cy + Math.sin(a) * r * .95, turn: 1.1 + R() * 1.1, tone: R() * 3 | 0, k1: .8 + R() * .45, rot: (R() - .5) * 1.4, wob: R() * 6.28 }); }
  let n = 0; const keep = Math.min(.9, tg.length * .68 / (pw * ph)); for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) { const k = (y * pw + x) * 4, s = R(), q = R() < keep && n < tg.length ? tg[n++] : null, c0 = [PIM.d[k] / 255, PIM.d[k + 1] / 255, PIM.d[k + 2] / 255, 1], X = paper.x + x + .5, Y = paper.y + y + .5 + oy, d = .05 + (1 - y / ph) * .75 + .22 * Math.abs(x / pw - .5) + s * .3; q ? rec(X, Y, q[0], q[1], ...c0, q[2] / 255, q[3] / 255, q[4] / 255, 1, d, R(), 2.3 + R() * .4, 1) : rec(X, Y, X, Y, ...c0, ...c0, d, s, 1.3 + R() * 1.1, 0); }
  const C3 = [[255, 243, 222], [238, 96, 114], [250, 208, 112]]; letters.forEach((l, i) => { const px = GA.px[l.ch] || [[0, 0]], c = C3[l.tone].map(v => v / 255), co = Math.cos(l.rot), si = Math.sin(l.rot); let j = 0; for (let k = n + i; k < tg.length; k += letters.length) { const q = tg[k], p = px[j++ % px.length]; rec(l.ex + (p[0] * co - p[1] * si) * l.k1, l.ey + (p[0] * si + p[1] * co) * l.k1, q[0], q[1], ...c, 1, q[2] / 255, q[3] / 255, q[4] / 255, 1, l.d + l.u, R(), 1.25 + R() * .35, 2); } });
  g.particles(new Float32Array(out)); L.classList.remove('on'); bits = []; go('break');
}

// the finished bouquet as 3D pixel blocks: every art pixel gets a height (rose domes, curved paper, raised bow)
const ROSES = [[90, 29, 14], [64, 40, 13], [117, 38, 13], [90, 44, 12], [51, 60, 12], [72, 58, 12], [109, 57, 12], [132, 57, 11], [64, 76, 13], [92, 74, 16], [121, 76, 13]];
function solidify(d) {
  const Z = new Float32Array(SW * SH).fill(-99), on = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH && d[(y * SW + x) * 4 + 3] > 120, out = [];
  for (let y = 0; y < SH; y++) { let a = SW, b = 0; for (let x = 0; x < SW; x++) if (on(x, y)) { a = Math.min(a, x); b = Math.max(b, x); } const hw = Math.max(4, (b - a) / 2 + 1), mid = (a + b) / 2;
    for (let x = a; x <= b; x++) { if (!on(x, y)) continue; const i = (y * SW + x) * 4, r = d[i], gr = d[i + 1], u = (x - mid) / hw, c = Math.sqrt(Math.max(0, 1 - u * u)), edge = x < 90 ? 66 + (x - 33) * .6 : 100 - (x - 90) * .65; let z;
      if (y > 112) z = 4 + hw * .62 * c + (r > 60 && r > gr * 2.1 ? 7 : 0) + (y < 131 && Math.abs(x - 91) < 5 ? 3 : 0);
      else if (y > edge) z = 6 + hw * .5 * c;
      else { z = r > gr * 1.15 && r > 120 && gr > 70 && (y < 32 || Math.abs(x - 90) > 50) ? -4 + 5 * Math.abs(u) : 2 + 7 * c; for (const [X, Y, q] of ROSES) { const e = Math.hypot(x - X, y - Y) / q; if (e < 1.05) { const v = (x - 90) / 62; z = Math.max(z, 7 + 10 * (1 - v * v) + (Y - 29) * .1 + q * .95 * Math.sqrt(Math.max(0, 1 - e * e * .9)) - 5 * Math.max(0, 1 - e * 2.6) + (r - 120) * .018); } } }
      Z[y * SW + x] = Math.round(z); } }
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const z = Z[y * SW + x]; if (z < -90) continue; let lo = z - 1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = on(x + a, y + b) ? Z[(y + b) * SW + x + a] : z - 9; lo = Math.min(lo, n - 1); } const i = (y * SW + x) * 4; out.push(x - SW / 2, y - 80, z, z - lo, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255); }
  g.blocks(new Float32Array(out));
}

// ---- drawing ---------------------------------------------------------------------------------
const glyph = (ch, tone, x, y, k, rot, a, z = 0, tilt = 0) => { const N = GA.N, i = GA.index[ch]; if (i === undefined || a <= 0) return; g.sprite(GA.tex, of(tr(x, y, z), rz(rot), ry(tilt), sc(k)), [-N / 2, -N / 2, N, N], { uv: [i * N, tone * N, N, N], a }); };
const halo = (x, y, w, h, c, a) => g.sprite(GLOW, tr(x, y), [-w / 2, -h / 2, w, h], { soft: 1, add: 1, k: c, a });
const lit = a => { const k = Math.abs(Math.cos(a)) ** .8 * .82 + .18; return [mix(.42, 1, k), mix(.20, 1, k), mix(.12, 1, k), 1].map((v, i) => i < 3 ? mix(v, 1, .1) : 1); }; // shading of a folding panel

function drawEnvelope(q, y, flap, light, sealT, a, tilt, card) {
  const m = of(tr(0, y, 0), rx(-.05 + ty * .12 + tilt), ry(tx * .2), rz(.012 * Math.sin(q * .9))), x0 = -EW / 2, y0 = -EH / 2, o = { a };
  halo(0, y + 6, 290, 230, [.27 + .25 * light, .10 + .14 * light, .06 + .05 * light], a * .8);
  g.sprite(GLOW, of(tr(0, y + EH / 2 + 15), rx(0)), [-62, -9, 124, 18], { soft: 1, k: [0, 0, 0], a: .55 * a });
  const fl = top => { const back = flap > PI / 2; if (back === top) return; g.sprite(back ? E.lining : E.out, of(m, tr(0, y0, .4), rx(flap)), [x0, 0, EW, FH], { a, k: back ? lit(flap) : lit(flap * .9) }); };
  g.sprite(E.inside, m, [x0, y0, EW, EH], o); fl(false);
  if (light > 0) { g.sprite(GLOW, of(m, tr(0, y0 + 24, 1)), [-52, -32, 104, 64], { soft: 1, add: 1, k: [1, .62, .3], a: light * a * (.8 + .08 * Math.sin(q * 7)) }); }
  card && card(m); g.sprite(E.front, of(m, tr(0, 0, 1)), [x0, y0, EW, EH], o);
  if (flap < PI / 2) { const sh = .34 * Math.cos(flap); g.sprite(E.out, of(m, tr(0, y0 + 2.4, 1.1), rx(flap * .96)), [x0, 0, EW, FH], { k: [.16, .03, .05], a: sh * a }); } fl(true);
  const sy = y0 + 43; if (sealT < 0) { const p = 1 + .035 * Math.sin(q * 2.6) + .09 * light; halo(0, y + sy, 64, 64, [.62, .1, .14], a * (.38 + .18 * Math.sin(q * 2.6) + light)); g.sprite(GLOW, of(m, tr(0, sy + 3, 1.4)), [-18, -17, 36, 36], { soft: 1, k: [.12, 0, .02], a: .5 * a }); g.sprite(SEAL, of(m, tr(0, sy, 2), sc(p)), [-14.5, -14.5, 29, 29], o); }
  else if (sealT < 1.3) for (const s of [-1, 1]) { const d = sealT, r = { uv: s < 0 ? [0, 0, 14, 29] : [14, 0, 15, 29], a: a * (1 - sm(.75, 1.25, d)) }; g.sprite(SEAL, of(m, tr(s * (2 + d * 26), sy - 22 * d + 104 * d * d, 6 + 40 * d), rz(s * d * 1.9), rx(d * 1.2)), s < 0 ? [-12, -14.5, 14, 29] : [-2, -14.5, 15, 29], r); }
}
// folded letter: middle panel with the two outer panels hinged to it (angles in radians, PI = folded shut)
function drawFolded(m, top, bot) {
  const h = ph / 3, x = -pw / 2, y = -h / 2, face = (mm, r, k, ang) => { const b = Math.abs(ang) > PI / 2; g.sprite(b ? PBACK : PAPER, mm, r, { uv: [0, k * h, pw, h], k: lit(ang) }); };
  g.sprite(PAPER, m, [x, y, pw, h], { uv: [0, h, pw, h] });
  const B = of(m, tr(0, h / 2, .3), rx(-bot)), U = of(m, tr(0, -h / 2, .6), rx(top)); face(B, [x, 0, pw, h], 2, bot); face(U, [x, -h, pw, h], 0, top);
  if (top < .5 && top > 0) g.sprite(GLOW, of(m, tr(0, -h / 2, 1)), [x, -4, pw, 8], { soft: 1, k: [.3, .1, .08], a: top * .5 });
}
function drawStars(q) { for (const s of stars) { const k = .35 + .65 * Math.max(0, Math.sin(q * s.s + s.p)), x = s.x + mx * 0 + tx * s.z * -5, y = ((s.y - q * s.z * .55 + H * 4) % H + H) % H - H / 2; s.b > .93 ? g.dot(x, y, 5, 255, 226, 190, k * .95, 1) : g.dot(x, y, .32 + s.b * .5, 255, 214, 178, k * (.2 + s.b * .5)); } g.flush(true); }
function drawBits(dt) { bits = bits.filter(b => { b.vx *= 1 - b.f * dt; b.vy = b.vy * (1 - b.f * dt) + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.l -= b.d * dt; if (b.l <= 0) return false; const a = Math.min(1, b.l * 1.8); g.dot(b.x, b.y, b.s * (.5 + .5 * b.l), ...b.c, a); if (b.tail) for (let i = 1; i < 5; i++) g.dot(b.x - b.vx * .022 * i, b.y - b.vy * .022 * i, b.s * (1 - i * .15), ...b.c, a * (.55 - i * .11)); if (b.k) g.dot(b.x, b.y, b.s * 5, ...b.c, a * .22, 2); return true; }); g.flush(false); }
const petal = (p, q, a) => g.sprite(PET, of(tr(p.x, p.y, p.z), rz(p.r + q * p.w), ry(q * p.v + p.p), rx(q * p.v * .7), sc(p.k)), [-4, -4, 8, 8], { uv: [p.i * 8, 0, 8, 8], a });
function drawPetals(q, dt, front, a) { for (const p of falling) { if ((p.z > 0) !== front) continue; p.vx *= 1 - 1.1 * dt; p.vy += (p.f - p.vy) * 1.3 * dt; p.x += (p.vx + Math.sin(q * p.s + p.p) * 7) * dt; p.y += p.vy * dt; if (p.y > H / 2 + 12) { if (p.once) { p.dead = 1; continue; } p.y = -H / 2 - 12 - R() * 30; p.x = (R() - .5) * W; p.vx = 0; } petal(p, q, a); } falling = falling.filter(p => !p.dead); }
const newPetal = (x, y, vx, vy, o = {}) => ({ x, y, vx, vy, z: R() < .4 ? -20 - R() * 50 : 10 + R() * 60, r: R() * 6.28, w: (R() - .5) * 1.6, v: .8 + R() * 1.8, p: R() * 6.28, s: .5 + R(), k: .55 + R() * .55, f: 11 + R() * 12, i: R() * 3 | 0, ...o });
const burst = (x, y, n, v) => { for (let i = 0; i < n && falling.length < 130; i++) { const a = R() * 2 * PI, k = v * (.3 + R() * .7); falling.push(newPetal(x, y, Math.cos(a) * k * 1.3, Math.sin(a) * k - 18, { once: 1, z: 10 + R() * 50 })); } };
function firework(x, y) { const c = [GOLD, ROSE, [[255, 232, 200], [255, 130, 130], [255, 210, 120]]][R() * 3 | 0], n = 64, v = 50 + R() * 26; for (let i = 0; i < n; i++) { const a = R() * 2 * PI, k = v * Math.sqrt(.06 + .94 * R()); bits.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - 6, l: 1, d: .42 + R() * .4, s: .8 + R() * .7, c: c[i % 3], g: 20, f: 1.7, k: i % 4 ? 0 : 1, tail: 1 }); } bits.push({ x, y, vx: 0, vy: 0, l: 1, d: 3.5, s: 5, c: [255, 240, 210], g: 0, f: 0, k: 1 }); }

function draw() {
  const q = now(), t = q - T, dt = Math.min(.05, Math.max(0, q - last)); last = q; tx += (mx - tx) * (1 - Math.exp(-dt * 5)); ty += (my - ty) * (1 - Math.exp(-dt * 5));
  if (phase === 'idle' || phase === 'open') {
    const light = phase === 'open' ? .5 * sm(0, .6, t) + .5 * sm(1.1, 1.9, t) : 0; g.bg(q, light * .55, 0, eY); drawStars(q);
    if (phase === 'idle') { const a = sm(0, .8, q - T), y = eY + (1 - outC((q - T) / 1.1)) * 16 + Math.sin(q * 1.35) * 2.4; drawEnvelope(q, y, 0, 0, -1, a, 0); }
    else {
      const shake = t < .75 ? Math.sin(t * 46) * .9 * sm(0, .5, t) * (1 - sm(.62, .75, t)) : 0, flap = PI * (1.0 * io((t - .95) / 1.05)) * .965, rise = io((t - 2.0) / 1.25), fwd = io((t - 3.15) / 1.05), y = eY + Math.sin(q * 1.35) * 2.4 * (1 - sm(0, .5, t)) + 20 * io((t - .9) / 1.1);
      once('crack', t > .75, () => { spark(0, eY + 6, 46, 70, WAX, { life: .9, size: 1.5, g: 130 }); spark(0, eY + 6, 26, 90, GOLD, { life: .7, size: .8, g: 20, k: 1 }); });
      once('puff', t > 1.75, () => spark(0, y - 20, 40, 52, GOLD, { life: 1.5, size: .9, g: -8, up: 26, k: 1 }));
      const k0 = (EW - 12) / pw, h = ph / 3, cardY = mix(-EH / 2 + 4 + h * k0 / 2, -EH / 2 - h * k0 / 2 - 2, rise);
      const card = fwd <= 0 && t > 1.0 ? m => drawFolded(of(m, tr(0, cardY, .6), sc(k0)), PI * .995, PI * .992) : null;
      if (fwd < 1) drawEnvelope(q, y + io((t - 3.15) / 1.1) * H * .62, flap, light * (1 - fwd), t - .75, 1 - sm(.35, .95, fwd), .35 * fwd, t < 3.15 ? card : null);
      if (shake) cv.style.transform = `translateX(${shake}px)`; else if (cv.style.transform) cv.style.transform = '';
      if (fwd > 0) { const top = PI * .995 * (1 - io((t - 3.95) / .95)), bot = PI * .992 * (1 - io((t - 4.45) / .95)), a = io((t - 3.15) / 1.05); const Y = mix(y + cardY, 0, a), K = mix(k0, 1, a), z = 16 * Math.sin(PI * clamp((t - 3.15) / 2.25)); halo(0, 0, 330, 380, [.26, .11, .07], .7 * a); drawFolded(of(tr(0, Y, z), rx((.2 * Math.sin(PI * a) + ty * .12) * (1 - sm(4.4, 5.3, t))), ry(tx * .2 * (1 - sm(4.4, 5.3, t))), sc(K)), top, bot); }
      drawBits(dt); if (t > 5.45) read();
    }
  }
  if (phase === 'read') {
    const tt = q - T; g.bg(q, .3, 0, 0); drawStars(q); halo(0, 0, 330, 390, [.26, .11, .07], .7); lag += (pull - lag) * (1 - Math.exp(-dt * 14)); if (!held) pull = Math.max(0, pull - dt * 1.4);
    const y = -lag * 12; g.sprite(GLOW, tr(0, ph / 2 + 4 + y), [-pw * .52, -9, pw * 1.04, 18], { soft: 1, k: [0, 0, 0], a: .6 }); g.sprite(PAPER, tr(0, y), [paper.x, paper.y, pw, ph]); L.style.transform = lag > .002 ? `translateY(${y * cell}px)` : '';
    if (lag > .15 && R() < lag) spark((R() - .5) * pw, ph / 2 + y - 2, 2, 14, [[255, 240, 216], [226, 140, 134]], { life: .9, g: 30 });
    const n = Math.min(chars.length, (tt - .1) * 62 | 0); while (shown < n) chars[shown++].classList.add('v'); once('late', shown === chars.length && chars.length > 0, () => document.querySelectorAll('.late').forEach((e, i) => setTimeout(() => phase === 'read' && e.classList.add('v'), 250 + i * 450))); drawBits(dt);
  }
  const cy = bY + 70 * bs;
  if (phase === 'break') {
    const k = sm(.5, 3, t); g.bg(q, .3 + .5 * Math.sin(PI * k), 0, mix(0, cy, k)); drawStars(q); halo(0, mix(0, cy, k), 320, 340, [.36, .14, .09], .6 + .5 * Math.sin(PI * k));
    g.swarm(t, 0, cy, bs * 1.04); if (t > 3.5) g.sprite(BQ, tr(0, bY), [-SW / 2 * bs, 0, SW * bs, SH * bs], { uv: uvF(0), a: sm(3.5, 4, t) });
    for (const l of letters) { const u = (t - l.d) / l.u; if (u >= 1) continue; const c = clamp(u), e = c * c * (3 - 2 * c), h = Math.sin(PI * e), X = mix(l.x, l.ex, e), Y = mix(l.y, l.ey, e) - cy, a = h * l.turn, r = 1 + h * .55, x = (X * Math.cos(a) - Y * Math.sin(a)) * r, yy = cy + (X * Math.sin(a) + Y * Math.cos(a)) * r, kk = mix(l.k0, l.k1, sm(0, .35, e)), ro = l.rot * e + Math.sin(e * PI * 2 + l.wob) * .25 * h, f = sm(.03, .2, c), ti = Math.sin(PI * 2 * e) * .35; if (f < 1) glyph(l.ch, l.red ? 4 : 3, x, yy, kk, ro, 1 - f, 0, ti); glyph(l.ch, l.tone, x, yy, kk, ro, f, 0, ti); }
    drawBits(dt); if (t > 4.02) { g.particles(null); go('flower'); falling = Array.from({ length: 26 }, () => newPetal((R() - .5) * W, -H / 2 - 10 - R() * H * .9, 0, 10)); }
  }
  if (phase === 'flower') {
    const f = clamp(t * 30, 0, LAST), F = Math.floor(f), zoom = sm(8, 42, F) * (1 - sm(106, 130, F)), x = t - LAST / 30, s = sm(.3, 3, x), m = of(tr(0, bY + 80 * bs + Math.sin((t - 5) * 1.1) * 1.6 * s), ry((tx * .5 + Math.sin(x * .8) * .5) * s), rx((ty * .25 - .1 + Math.sin(x * .5) * .07) * s), rz(Math.sin(t * .43) * .012 * s)), r = [-SW / 2 * bs, -80 * bs, SW * bs, SH * bs], fade = zoom > .01 && { fade: [(W > SW * bs + 4 ? .2 : .02) * zoom, .1 * zoom] };
    g.bg(q, .35 + .25 * zoom + .25 * s, 0, cy); drawStars(q); halo(0, cy, 330, 350, [.32, .10, .08], .65 + .25 * zoom); drawPetals(q, dt, false, .75);
    if (x < .35) g.sprite(BQ, m, r, { uv: uvF(F), a: 1, ...fade }); if (x > 0) { if (x < .34) g.sprite(BQ, m, r, { uv: uvF(END), a: sm(0, .3, x) }); else g.solid(m, bs, sm(.3, 2.2, x)); }
    once('bow', x > -.5, () => { burst(0, bY + 118 * bs, 30, 74); spark(0, bY + 118 * bs, 30, 60, GOLD, { life: 1.1, size: .8, g: 24, k: 1 }); });
    once('title', x > .25, () => $('end').classList.add('on')); for (const [i, [d, X, Y]] of [[1.3, -.3, .1], [1.8, .32, .07], [2.5, .05, .05], [3.3, -.36, .2], [3.9, .36, .17]].entries()) once('fw' + i, x > d, () => firework(Math.max(-1, Math.min(1, W / 320)) * 0 + X * Math.min(W, 260), -H / 2 + Y * H + 12));
    if (x > 6 && R() < dt * .28) firework((R() - .5) * Math.min(W, 300) * .85, -H / 2 + (.05 + R() * .16) * H);
    if (x > .8 && R() < dt * 2.2) bits.push({ x: (R() - .5) * 104 * bs, y: bY + (28 + R() * 56) * bs, vx: 0, vy: 0, l: 1, d: 1.1, s: .9, c: [255, 236, 206], g: 0, f: 0, k: 1 });
    drawBits(dt); drawPetals(q, dt, true, 1);
  }
}

// ---- input -----------------------------------------------------------------------------------
let held = false, y0 = 0, armed = false, since = 0; // breaking the letter needs a fresh gesture that starts at its end
const bottom = () => L.scrollTop + L.clientHeight >= L.scrollHeight - 26, tug = d => { if (phase !== 'read' || shown < chars.length || !bottom()) return; pull = clamp(pull + d, 0, 1); if (pull >= 1) shatter(); }, skip = () => { if (phase === 'read' && shown < chars.length) T -= 1e3; };
addEventListener('wheel', e => { const n = performance.now(); if (!bottom()) { since = n; return; } if (n - since > 350) tug(e.deltaY / 420); else since = Math.max(since, n - 200); }, { passive: true });
addEventListener('touchstart', e => { held = true; armed = bottom(); y0 = e.touches[0].clientY; }, { passive: true }); addEventListener('touchend', () => { held = false; }, { passive: true }); addEventListener('touchcancel', () => { held = false; }, { passive: true });
addEventListener('touchmove', e => { const y = e.touches[0].clientY; if (armed) tug((y0 - y) / 130); y0 = y; }, { passive: true });
L.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { held = true; armed = bottom(); y0 = e.clientY; } });
addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; if (held && e.pointerType === 'mouse' && phase === 'read') { const d = y0 - e.clientY; y0 = e.clientY; if (armed) tug(d / 130); else L.scrollTop += d; } }); addEventListener('pointerup', e => { held = false; if (e.pointerType !== 'mouse') mx = my = 0; });
L.addEventListener('click', skip); $('open').addEventListener('click', open); cv.addEventListener('click', () => phase === 'idle' && open());
cv.addEventListener('pointerdown', e => { if (phase === 'flower' && now() - T > 5) burst((e.clientX - innerWidth / 2) / cell, (e.clientY - innerHeight / 2) / cell, 14, 52); });
$('snd').addEventListener('click', () => { A.muted = !A.muted; $('snd').classList.toggle('mute', A.muted); });
addEventListener('keydown', e => { if (phase !== 'read') return; if (e.key === 'Enter' || e.key === ' ') shown < chars.length ? skip() : bottom() && shatter(); if (e.key === 'ArrowDown') { L.scrollTop += 50; tug(.35); } });
document.addEventListener('visibilitychange', () => { if (phase === 'idle') return; document.hidden ? A.pause() : A.play().catch(() => { }); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', () => layout());

// ---- start -----------------------------------------------------------------------------------
(async () => {
  const walk = n => { if (n.nodeType === 3) { const f = document.createDocumentFragment(); for (const w of n.textContent.split(/(\s+)/)) { if (!w) continue; if (!w.trim()) { f.append(' '); continue; } const s = document.createElement('span'); s.className = 'w'; for (const ch of w) { const k = document.createElement('span'); k.className = 'c'; k.textContent = ch; s.append(k); chars.push(k); } f.append(s); } n.replaceWith(f); } else [...n.childNodes].forEach(walk); };
  document.querySelectorAll('#in h1,#in h2,#in p').forEach(walk); let i = 0; for (const id of ['t1', 't2']) { const e = $(id), s = e.textContent; e.textContent = ''; for (const ch of s) { const k = document.createElement('span'); k.textContent = ch; k.style.transitionDelay = (i++ * .07 + (id === 't2' ? .25 : 0)) + 's'; e.append(k); } }
  await Promise.all([document.fonts.load('600 13px PX'), document.fonts.load('23px VT')]);
  const e = envelope(); E = Object.fromEntries(Object.entries(e).map(([k, v]) => [k, g.texture(v)])); SEAL = g.texture(seal()); PET = g.texture(petals());
  const gl = image(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const r = Math.hypot(x - 31.5, y - 31.5) / 31.5, v = Math.exp(-r * r * 3.2) * sm(1, .7, r) * 255; gl.set(x, y, [255, 255, 255], v); } GLOW = g.texture(gl);
  GA = glyphs([...chars.map(c => c.textContent), ...'♥HapyNewYear2027']); GA.tex = g.texture(GA.im); layout(); T = now(); last = T;
  const loop = () => { draw(); requestAnimationFrame(loop); }; loop();
  const im = new Image(); im.src = 'bouquet.webp'; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = SH; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); BD = x.getImageData(0, 0, im.width, SH); BQ = g.texture(im); const [ex, ey] = uvF(END); x.clearRect(0, 0, im.width, SH); x.drawImage(im, ex, ey, SW, SH, 0, 0, SW, SH); solidify(x.getImageData(0, 0, SW, SH).data);
  window.__ny = { audio: () => (A.paused ? 'paused ' : 'playing ') + A.currentTime.toFixed(1), draw, get phase() { return phase; } };
})();
