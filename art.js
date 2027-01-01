// Every drawing that is made in code: envelope, seal, letter paper, petals, glyphs.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hash = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k], lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const image = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4), set(x, y, c, a = 255) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a; } });
// paper grain: a few darker and lighter cells instead of noise everywhere
const grain = (c, x, y, k = 1) => { const n = hash(x, y), m = hash(x >> 1, y); return mul(c, n < .1 ? 1 - .075 * k : n < .2 ? 1 - .035 * k : m > .94 ? 1 - .05 * k : 1); };
const H7 = ['011000110', '111101111', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000'], H5 = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
const stamp = (im, m, x, y, c, hi) => m.forEach((r, j) => [...r].forEach((b, i) => { if (+b) im.set(x + i, y + j, hi && j < 3 && i > 0 && i < 3 ? hi : c); }));

export const EW = 112, EH = 74, FH = 45;
const tri = x => 1 - Math.abs(2 * (x + .5) / EW - 1);
export function envelope() {
  const inside = image(EW, EH), front = image(EW, EH), out = image(EW, FH), lining = image(EW, FH);
  const A = [253, 244, 224], B = [244, 226, 200], C = [222, 178, 148], LINE = [70, 24, 30], SEAM = [150, 98, 78], ROSE = [212, 112, 108], RED = [190, 30, 54];
  const spots = (x, y) => { const r = y / 9 | 0, u = (x + (r & 1) * 6) % 12, v = y % 9; return v > 1 && v < 6 && u > 2 && u < 8 && !(v === 2 && u === 5) && !(v === 5 && (u < 5 || u > 5)) && !(v === 4 && (u === 3 || u === 7)); };
  for (let y = 0; y < EH; y++) for (let x = 0; x < EW; x++) {
    inside.set(x, y, mul(spots(x, y) ? [186, 42, 58] : [150, 20, 40], 1.02 - .35 * y / EH));
    const v = 47 * tri(x), b = EH - 42 * tri(x), edge = x < 1 || x >= EW - 1 || y >= EH - 1; if (y <= v) continue;
    const low = y > b, u = x / EW; let c = low ? lerp(A, B, .15 + .35 * (y / EH)) : x < EW / 2 ? lerp(A, C, .22 + .55 * u + .18 * y / EH) : lerp(B, C, .3 + .7 * clamp((u - .5) * 1.3 + .25 * (y / EH)));
    c = grain(c, x, y); const d = y - b;
    if (d > -1 && d < 1) c = SEAM; else if (d >= 1 && d < 2.4) c = [255, 251, 238];
    if (y - v < 1.6) c = [176, 124, 104]; if (y === EH - 5 && low && x > 8 && x < EW - 9) c = ROSE; if (edge) c = LINE; front.set(x, y, c);
  }
  for (const x of [17, 25, 33, 72, 80, 88]) stamp(front, H5, x, EH - 13, RED, [224, 84, 96]);
  for (let y = 0; y < FH; y++) for (let x = 0; x < EW; x++) {
    const m = FH * Math.min(1, tri(x) * 1.035), d = m - y; if (d <= 0) continue;
    let c = grain(lerp(A, B, .1 + .3 * y / FH), x, y); if (d < 2 || (y < 1)) c = [48, 16, 22]; else if (d < 3) c = [255, 252, 240]; else if (d > 7 && d < 8.2 && y > 4 || y === 5 && d > 8) c = ROSE; if (d < 1 && y > 2) c = LINE; out.set(x, y, c);
    c = spots(x, y + 3) ? [224, 74, 84] : [192, 34, 54]; if (d < 5) c = grain([250, 236, 212], x, y); else if (d < 6) c = [140, 18, 38]; if (d < 1.4 || y < 1) c = LINE; lining.set(x, y, c);
  }
  return { inside, front, out, lining };
}
export function seal() {
  const n = 29, im = image(n, n), c0 = 14;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = Math.atan2(y - c0, x - c0), r = Math.hypot(x - c0, y - c0), m = 12.9 + .75 * Math.sin(a * 6 + .6) + .45 * Math.sin(a * 11), l = -(x + y - 2 * c0) / (r * 1.42 + .01); if (r > m) continue;
    let c = lerp([176, 24, 46], [150, 16, 38], r / 12); if (r > m - 1.3) c = [66, 10, 24]; else if (r > m - 3.4) c = l > .35 ? [244, 112, 112] : l > -.3 ? [212, 48, 62] : [158, 22, 44]; else if (r > m - 4.6) c = l > .2 ? [202, 40, 58] : [186, 32, 52]; else if (r > m - 5.8) c = l > 0 ? [112, 10, 32] : [206, 52, 68];
    im.set(x, y, c);
  }
  stamp(im, H7, 10, 11, [104, 8, 30]); stamp(im, H7, 10, 10, [240, 112, 124], [255, 196, 196]); return im;
}
export function paper(w, h) {
  const im = image(w, h), back = image(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = Math.min(x, y, w - 1 - x, h - 1 - y), base = lerp([255, 246, 226], [250, 234, 208], .25 * hash(x >> 3, y >> 3) + .6 * y / h); let c = grain(base, x, y, .55);
    if (e === 0) c = [120, 34, 40]; else if (e === 1) c = [255, 252, 240]; else if (e === 3) c = [200, 52, 70]; else if (e === 5 && (x + y) % 5 < 3) c = [226, 140, 134];
    im.set(x, y, c); back.set(x, y, e === 0 ? [120, 34, 40] : grain(lerp([246, 228, 202], [236, 212, 184], y / h), x, y));
  }
  // heart between two small rose vines
  const m = w >> 1, G = [86, 128, 84], G2 = [122, 160, 104], R = [196, 34, 60], R2 = [236, 104, 120]; stamp(im, H7, m - 4, 10, R, R2);
  for (const s of [-1, 1]) for (let i = 9; i < 40; i++) {
    const y = Math.round(14 + 2.1 * Math.sin(i * .36)), X = m + s * i; im.set(X, y, G); if (i % 8 === 4) for (const [a, b] of [[0, 1], [1, 1], [1, 2], [2, 2], [0, 2]]) im.set(X + s * a, y + b + 0, G2); if (i % 8 === 0) for (const [a, b] of [[0, 1], [1, 1], [1, 2], [2, 2]]) im.set(X + s * a, y - b, G2);
    if (i === 20 || i === 39) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < 7) im.set(X + a, y + b, a * a + b * b > 3 ? [150, 18, 44] : a + b < 0 ? R2 : R);
  }
  return { im, back };
}
export function petals() { // three little petals, 8x8 each
  const im = image(24, 8), P = [['00011000', '00122100', '01222210', '12222231', '12222331', '01233310', '00133100', '00011000'], ['00000000', '00111100', '01222210', '12222331', '01333310', '00111100', '00000000', '00000000'], ['00000000', '00011100', '00122310', '01223310', '01233100', '00111000', '00000000', '00000000']];
  const C = [null, [122, 12, 34], [226, 54, 76], [180, 26, 52]]; P.forEach((p, k) => p.forEach((r, y) => [...r].forEach((b, x) => { if (+b) im.set(k * 8 + x, y, C[+b]); }))); return im;
}
export const TONES = [[255, 243, 222], [238, 96, 114], [250, 208, 112], [74, 35, 32], [176, 29, 56]];
export function glyphs(chars) { // atlas: one 18x18 cell per character (columns) and tone (rows)
  const N = 18, list = [...new Set(chars)], cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), im = image(list.length * N, N * TONES.length), px = {};
  cv.width = cv.height = N; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 13px PX'; x.fillStyle = '#fff';
  list.forEach((ch, k) => {
    x.clearRect(0, 0, N, N); let on = []; if (ch === '♥') H7.forEach((r, j) => [...r].forEach((b, i) => +b && on.push([4 + i, 5 + j]))); else { x.fillText(ch, N / 2, N / 2); const d = x.getImageData(0, 0, N, N).data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (d[(j * N + i) * 4 + 3] > 110) on.push([i, j]); }
    px[ch] = on.map(p => [p[0] - N / 2 + .5, p[1] - N / 2 + .5]);
    TONES.forEach((c, t) => { if (t < 3) for (const [i, j] of on) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) im.set(k * N + clamp(i + a, 0, N - 1), t * N + clamp(j + b, 0, N - 1), [70, 12, 26]); for (const [i, j] of on) im.set(k * N + i, t * N + j, c); });
  });
  return { im, N, index: Object.fromEntries(list.map((c, i) => [c, i])), px };
}
