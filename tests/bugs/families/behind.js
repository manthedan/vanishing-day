// Bug 5: the bank beside the seated woman turned cream. It took its colour from the painting, and where she sits in front of it the painting shows her dress.
import { unpack } from '/engine/gl.js';
import { p, S, clamp, fresh, see, size, round, mark, placeOf, pixelOf } from '../kit.js';

const G = 400, PAINT = 0, LIMIT = 25, FRONT = .7;                                                   // cells across the picture, the texture slot of the painting, for the limit see `bad` below, share of the distance
const eyes = (D, X) => (X[2] < D.ZC ? null : [(X[0] / X[2] * D.F / D.W + .5) * G, (D.HOR - (X[1] - D.EYE) / X[2] * D.F) / D.W * G]);      // where the painter saw this place, in cells
// Fill the holes (n = 0) of a small picture from what is around them: halve it until nothing is missing, then take the missing colours from the next smaller one.
function fill(c, n, w, h) {
  if (!n.includes(0) || w < 2 && h < 2) return; const W = w + 1 >> 1, H = h + 1 >> 1, C = new Float32Array(W * H * 3), N = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * W + (x >> 1); if (n[i]) { N[j]++; for (let k = 0; k < 3; k++) C[j * 3 + k] += c[i * 3 + k]; } } for (let j = 0; j < N.length; j++) if (N[j]) { for (let k = 0; k < 3; k++) C[j * 3 + k] /= N[j]; N[j] = 1; }
  fill(C, N, W, H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * W + (x >> 1); if (!n[i]) for (let k = 0; k < 3; k++) c[i * 3 + k] = C[j * 3 + k]; }
}
const board = (w, h) => new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
// From the painter's own place: how far everything in the picture is, and the picture the world takes its colours from, in cells.
async function look(w) {
  const { D } = w, H = Math.ceil(D.H / D.W * G), far = new Float32Array(G * H).fill(1e9), own = new Uint8Array(G * H); size(960, 540); fresh(); p.place(w, 0, 0, 0, 0); p.S.y = D.EYE; const v = see(true), paint = await unpack(w.files.paint), x = board(G, H); x.imageSmoothingQuality = 'high'; x.drawImage(paint, 0, 0, G, H); const c = x.getImageData(0, 0, G, H).data;
  for (let j = 0; j < H; j++) for (let i = 0; i < G; i++) {
    const at = pixelOf(v, [v.pos[0] + ((i + .5) / G - .5) * D.W / D.F, v.pos[1] + (D.HOR - (j + .5) / G * D.W) / D.F, v.pos[2] + 1]), o = j * G + i, a = at[0] | 0, b = at[1] | 0; if (a < 1 || b < 1 || a > v.w - 2 || b > v.h - 2) continue;
    far[o] = v.z[b * v.w + a]; let e = 0; for (let k = 0; k < 3; k++) { let s = 0; for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) s += v.c[((b + q) * v.w + a + r) * 4 + k] / 9; e += Math.abs(s - c[o * 4 + k]); } own[o] = e < 90 ? 1 : 0;
  }
  // Some worlds keep a picture from which the things in front were taken out already. There it isn't what he saw, and needs no cleaning: whole: most of the thing this cell belongs to is really there.
  const whole = own.map((_, o) => { let n = 0, m = 0; for (let y = -12; y <= 12; y += 3) for (let x = -12; x <= 12; x += 3) { const a = o % G + x, b = (o / G | 0) + y, q = b * G + a; if (a >= 0 && b >= 0 && a < G && b < H && Math.abs(far[q] / far[o] - 1) < .25) { n++; m += own[q]; } } return m > n * .8 ? 1 : 0; });
  const edges = [[], []]; for (let j = 0; j < H; j++) for (let i = 6; i < G - 6; i++) { const o = j * G + i; if (whole[o] && far[o] < 40 * D.K) for (const e of [0, 1]) if (far[o + (e ? 4 : -4)] > 2 * far[o]) edges[e].push(o); }                  // where something stands before something much farther away: its left edges and its right edges
  return { H, far, own: whole, c, paint, edges };
}
// The painting without anything nearer than `z`, as the graphics card wants it.
function without(s, z) {
  const { H } = s, n = new Float32Array(G * H).fill(1), c = new Float32Array(G * H * 3), x = board(G, H), i = x.createImageData(G, H), full = board(s.paint.width, s.paint.height);
  for (let o = 0; o < n.length; o++) if (s.own[o] && s.far[o] < z) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const a = o % G + x, b = (o / G | 0) + y; if (a >= 0 && b >= 0 && a < G && b < H) n[b * G + a] = 0; }
  if (!n.includes(0) || !n.includes(1)) return null; for (let o = 0; o < n.length; o++) for (let k = 0; k < 3; k++) c[o * 3 + k] = n[o] ? s.c[o * 4 + k] : 0; const hole = n.slice(); fill(c, n, G, H);
  for (let o = 0; o < n.length; o++) { for (let k = 0; k < 3; k++) i.data[o * 4 + k] = c[o * 3 + k]; i.data[o * 4 + 3] = hole[o] ? 0 : 255; } x.putImageData(i, 0, 0); full.drawImage(s.paint, 0, 0); full.drawImage(x.canvas, 0, 0, s.paint.width, s.paint.height); return { full: full.canvas, less: c.map((q, i) => s.c[(i / 3 | 0) * 4 + i % 3] - q) };                  // less: how much the thing in front changed the picture's colour there
}
export default {
  says: 'what stands behind a thing keeps its own colour: walk round it, and nothing shows that the painter saw the thing in front of it',
  cases: (w, r) => Array.from({ length: 12 }, () => ({ x: round((r() < .5 ? -1 : 1) * (.3 + r() * 2.2)), z: round(r() * 5 - .5), spot: round(r()) })),
  async check(w, c) {
    const s = w.bugs5 ??= await look(w), { D } = w; const side = s.edges[c.x > 0 ? 1 : 0]; if (!side.length) return null; const o = side[c.spot * side.length | 0], z = s.far[o], T = [((o % G + .5) / G - .5) * D.W / D.F * z, D.EYE + (D.HOR - ((o / G | 0) + .5) / G * D.W) / D.F * z, z];
    size(960, 540); fresh(20); p.place(w, c.x * D.K, c.z * D.K, 0, 0); p.walk(0, 0); S.yaw = Math.atan2(T[0] - S.x, T[2] - S.z); S.pitch = clamp(Math.atan2(T[1] - S.y, Math.hypot(T[0] - S.x, T[2] - S.z)), -.6, .3);                 // a step to the left uncovers what is behind the left edge of a thing in front: look there
    const v = see(true), bare = (w.def.reach ?? 115) * 1.3;                 // bare: the depth that stands for the ground between the strokes, which has none of its own
    const hid = new Float32Array(v.w * v.h), all = []; for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const i = y * v.w + x; if (v.z[i] > 200 || Math.abs(v.z[i] / bare - 1) < .01) continue; const X = placeOf(v, x, y), e = eyes(D, X); if (!e || e[0] < 0 || e[1] < 0 || e[0] >= G || e[1] >= s.H) continue; if (s.far[(e[1] | 0) * G + (e[0] | 0)] < X[2] * FRONT) { hid[i] = 1 + (e[1] | 0) * G + (e[0] | 0); if (!(i & 15)) all.push(X[2]); } }
    if (all.length < 100) return null; const clean = without(s, all.sort((a, b) => a - b)[all.length * .2 | 0] * FRONT); if (!clean) return null;                                      // only what the painter couldn't see; there must be enough of it
    const was = w.tex.find(([u]) => u === PAINT), old = was[1], g = window.probe.gl, t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, clean.full); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); was[1] = t;
    w.drawCanvas = function (...a) { const on = (q) => { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, q); }; on(old); Object.getPrototypeOf(w).drawCanvas.apply(this, a); on(t); };                       // his own brush marks are the painting, and keep it
    let u; try { u = see(); } finally { delete w.drawCanvas; was[1] = old; g.deleteTexture(t); }
    // How much of the colour of the thing in front got onto what is behind it, in patches of 5 x 5 cells. got: how far that changed the colour, of 255. had: how far it would have if all of it had got there. bad: got times that share.
    // Everywhere the painting lends its colour a little to what grows there, up to 22 in the garden and the jungle. The bank at Lorient took 85 to 115 % of it, and scored up to 43.
    const C = 8, W = v.w / C | 0, h = v.h / C | 0, n = new Float32Array(W * h), a = new Float32Array(W * h * 3), b = new Float32Array(W * h * 3), list = []; for (let y = 0; y < h * C; y++) for (let x = 0; x < W * C; x++) { const i = y * v.w + x, j = (y / C | 0) * W + (x / C | 0), q = hid[i] - 1; if (q < 0) continue; n[j]++; for (let k = 0; k < 3; k++) { a[j * 3 + k] += v.c[i * 4 + k] - u.c[i * 4 + k]; b[j * 3 + k] += clean.less[q * 3 + k]; } }
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < W - 2; x++) { let m = 0; const A = [0, 0, 0], B = [0, 0, 0]; for (let t = -2; t <= 2; t++) for (let r = -2; r <= 2; r++) { const j = (y + t) * W + x + r; m += n[j]; for (let k = 0; k < 3; k++) { A[k] += a[j * 3 + k]; B[k] += b[j * 3 + k]; } } if (m < 9 * C * C) continue; const [got, had] = [A, B].map((q) => Math.max(...q.map(Math.abs)) / m); if (had > 25) list.push({ bad: got * got / had, got, had, x: x * C, y: y * C }); }
    list.sort((p, q) => q.bad - p.bad); const [bad] = list; w.stain = Math.max(w.stain ?? 0, bad?.bad ?? 0);
    return bad?.bad > LIMIT ? { what: `what stands behind has taken ${(bad.got / bad.had * 100).toFixed(0)} % of the colour of what the painter saw in front of it, and changed by ${bad.got.toFixed(0)} of 255 (${bad.bad.toFixed(0)}, at most ${LIMIT})`, view: mark(v, list.filter((q) => q.bad > LIMIT), C) } : null;
  },
  simpler: (c) => [{ ...c, z: 0 }],
  note: (w) => (w.stain === undefined ? 'nothing hidden comes into sight' : `${w.stain.toFixed(0)} of ${LIMIT}`),
};
