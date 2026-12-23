// Bug 5: the bank beside the seated woman turned cream. It took its colour from the painting, and where she sits in front of it the painting shows her dress.
// Bug 7: a second, ghostly tree. It had been lifted out to stand by itself, and was still in the picture that lies behind it as well.
import { p, probe, S, clamp, fresh, see, size, round, mark, placeOf, pixelOf } from '../kit.js';

const G = 400, LIMIT = 25, FRONT = .7;                                                   // cells across the picture, for the limit see `bad` below, share of the distance
const eyes = (D, X) => (X[2] < D.ZC ? null : [(X[0] / X[2] * D.F / D.W + .5) * G, (D.HOR - (X[1] - D.EYE) / X[2] * D.F) / D.W * G]);      // where the painter saw this place, in cells
// Fill the holes (n = 0) of a small picture from what is around them: halve it until nothing is missing, then take the missing colours from the next smaller one.
function fill(c, n, w, h) {
  if (!n.includes(0) || w < 2 && h < 2) return; const W = w + 1 >> 1, H = h + 1 >> 1, C = new Float32Array(W * H * 3), N = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * W + (x >> 1); if (n[i]) { N[j]++; for (let k = 0; k < 3; k++) C[j * 3 + k] += c[i * 3 + k]; } } for (let j = 0; j < N.length; j++) if (N[j]) { for (let k = 0; k < 3; k++) C[j * 3 + k] /= N[j]; N[j] = 1; }
  fill(C, N, W, H); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, j = (y >> 1) * W + (x >> 1); if (!n[i]) for (let k = 0; k < 3; k++) c[i * 3 + k] = C[j * 3 + k]; }
}
// Every picture on the card that has the shape of the painting and no holes: the painting itself, and in some worlds a copy from which things were taken out.
function pictures(w) {
  const g = probe.gl, own = probe.own, f = own.createFramebuffer.call(g), out = []; for (const e of w.tex) {
    const [W, H] = probe.sizes.get(e[1]) ?? []; if (!W || W < 800 || Math.abs(W / H / (w.D.W / w.D.H) - 1) > .02) continue; own.bindFramebuffer.call(g, g.FRAMEBUFFER, f); own.framebufferTexture2D.call(g, g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, e[1], 0);
    if (own.checkFramebufferStatus.call(g, g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE) { const d = new ImageData(W, H), x = board(W, H); own.readPixels.call(g, 0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(d.data.buffer)); let holes = 0; for (let i = 3; i < d.data.length; i += 404) if (d.data[i] < 250) holes++; if (holes > d.data.length / 404 * .01) continue; x.putImageData(d, 0, 0); out.push({ e, full: x.canvas }); }
  }
  own.bindFramebuffer.call(g, g.FRAMEBUFFER, null); own.deleteFramebuffer.call(g, f); return out;
}
const board = (w, h) => new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
// From the painter's own place: how far everything in the picture is, and the pictures the world takes its colours from, in cells.
async function look(w) {
  const { D } = w, H = Math.ceil(D.H / D.W * G), far = new Float32Array(G * H).fill(1e9), seen = new Float32Array(G * H * 3), hit = new Uint8Array(G * H); size(960, 540); fresh(); p.place(w, 0, 0, 0, 0); p.S.y = D.EYE; const v = see(true);
  for (let j = 0; j < H; j++) for (let i = 0; i < G; i++) {
    const at = pixelOf(v, [v.pos[0] + ((i + .5) / G - .5) * D.W / D.F, v.pos[1] + (D.HOR - (j + .5) / G * D.W) / D.F, v.pos[2] + 1]), o = j * G + i, a = at[0] | 0, b = at[1] | 0; if (a < 1 || b < 1 || a > v.w - 2 || b > v.h - 2) continue;
    far[o] = v.z[b * v.w + a]; hit[o] = 1; for (let k = 0; k < 3; k++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) seen[o * 3 + k] += v.c[((b + q) * v.w + a + r) * 4 + k] / 9;
  }
  // Some worlds keep a picture from which the things in front were taken out already. There it isn't what he saw, and needs no cleaning: own: most of the thing this cell belongs to is really there.
  // The whole painting is the one most like what he saw. (Seurat's world dips its colours from an island without people: a dark skirt taken for dark grass, and she would seem to be in it still.)
  let first = null; const off = (c, o, d, n) => Math.abs(d[o * n] - c[o * 4]) + Math.abs(d[o * n + 1] - c[o * 4 + 1]) + Math.abs(d[o * n + 2] - c[o * 4 + 2]), pics = pictures(w).map(({ e, full }) => {
    const x = board(G, H); x.imageSmoothingQuality = 'high'; x.drawImage(full, 0, 0, G, H); const c = x.getImageData(0, 0, G, H).data; return { e, full, c, unlike: hit.reduce((s, h, o) => s + (h && off(c, o, seen, 3)), 0) };
  }).sort((a, b) => a.unlike - b.unlike).map(({ e, full, c }) => {
    const same = hit.map((h, o) => +(h && off(c, o, seen, 3) < 90 && (!first || off(c, o, first, 4) < 24))); first ??= c;
    return { e, full, c, own: same.map((_, o) => { let n = 0, m = 0; for (let y = -12; y <= 12; y += 3) for (let x = -12; x <= 12; x += 3) { const a = o % G + x, b = (o / G | 0) + y, q = b * G + a; if (a >= 0 && b >= 0 && a < G && b < H && Math.abs(far[q] / far[o] - 1) < .25) { n++; m += same[q]; } } return m > n * .8 ? 1 : 0; }) };
  }), whole = far.map((_, o) => +pics.some((q) => q.own[o]));
  const edges = [[], []]; for (let j = 0; j < H; j++) for (let i = 6; i < G - 6; i++) { const o = j * G + i; if (whole[o] && far[o] < 40 * D.K) for (const e of [0, 1]) if (far[o + (e ? 4 : -4)] > 2 * far[o]) edges[e].push(o); }                  // where something stands before something much farther away: its left edges and its right edges
  return { H, far, pics, edges };
}
// One of the pictures without anything nearer than `z`, as the graphics card wants it.
function without({ H, far }, s, z) {
  const n = new Float32Array(G * H).fill(1), c = new Float32Array(G * H * 3), x = board(G, H), i = x.createImageData(G, H), full = board(s.full.width, s.full.height);
  for (let o = 0; o < n.length; o++) if (s.own[o] && far[o] < z) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const a = o % G + x, b = (o / G | 0) + y; if (a >= 0 && b >= 0 && a < G && b < H) n[b * G + a] = 0; }
  if (!n.includes(0) || !n.includes(1)) return null; for (let o = 0; o < n.length; o++) for (let k = 0; k < 3; k++) c[o * 3 + k] = n[o] ? s.c[o * 4 + k] : 0; const hole = n.slice(); fill(c, n, G, H);
  for (let o = 0; o < n.length; o++) { for (let k = 0; k < 3; k++) i.data[o * 4 + k] = c[o * 3 + k]; i.data[o * 4 + 3] = hole[o] ? 0 : 255; } x.putImageData(i, 0, 0); full.drawImage(s.full, 0, 0); full.drawImage(x.canvas, 0, 0, s.full.width, s.full.height); return { e: s.e, full: full.canvas, less: c.map((q, i) => s.c[(i / 3 | 0) * 4 + i % 3] - q) };                  // less: how much the thing in front changed the picture's colour there
}
export default {
  says: 'what stands behind a thing keeps its own colour: walk round it, and nothing shows that the painter saw the thing in front of it',
  cases: (w, r) => Array.from({ length: 12 }, () => ({ x: round((r() < .5 ? -1 : 1) * (.3 + r() * 2.2)), z: round(r() * 5 - .5), spot: round(r()) })),
  async check(w, c) {
    const s = w.bugs5 ??= await look(w), { D } = w; const side = s.edges[c.x > 0 ? 1 : 0]; if (!side.length) return null; const o = side[c.spot * side.length | 0], z = s.far[o], T = [((o % G + .5) / G - .5) * D.W / D.F * z, D.EYE + (D.HOR - ((o / G | 0) + .5) / G * D.W) / D.F * z, z];
    size(960, 540); fresh(20); p.place(w, c.x * D.K, c.z * D.K, 0, 0); p.walk(0, 0); S.yaw = Math.atan2(T[0] - S.x, T[2] - S.z); S.pitch = clamp(Math.atan2(T[1] - S.y, Math.hypot(T[0] - S.x, T[2] - S.z)), -.6, .3);                 // a step to the left uncovers what is behind the left edge of a thing in front: look there
    const v = see(true), bare = (w.def.reach ?? 115) * 1.3;                 // bare: the depth that stands for the ground between the strokes, which has none of its own
    const hid = new Float32Array(v.w * v.h), all = []; for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const i = y * v.w + x; if (Math.abs(v.z[i] / bare - 1) < .01) continue; const X = placeOf(v, x, y, Math.min(v.z[i], 2000)), e = eyes(D, X); if (!e || e[0] < 0 || e[1] < 0 || e[0] >= G || e[1] >= s.H) continue; if (s.far[(e[1] | 0) * G + (e[0] | 0)] < X[2] * FRONT) { hid[i] = 1 + (e[1] | 0) * G + (e[0] | 0); if (!(i & 15)) all.push(X[2]); } }
    if (all.length < 100) return null; const near = all.sort((a, b) => a - b)[all.length * .2 | 0] * FRONT, clean = s.pics.map((q) => without(s, q, near)).filter(Boolean); if (!clean.length) return null;                                      // only what the painter couldn't see; there must be enough of it
    const g = probe.gl, bind = (u, q) => { g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, q); };
    // The same view with those pictures in place of the real ones; only his own brush marks are the painting, and keep it.
    const swapped = (list) => {
      for (const q of list) { q.was = q.e[1]; q.now = g.createTexture(); bind(0, q.now); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, q.full); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); q.e[1] = q.now; }
      w.drawCanvas = function (...a) { for (const q of list) bind(q.e[0], q.was); Object.getPrototypeOf(w).drawCanvas.apply(this, a); for (const q of list) bind(q.e[0], q.now); };
      try { return see(); } finally { delete w.drawCanvas; for (const q of list) { q.e[1] = q.was; g.deleteTexture(q.now); } }
    };
    // Things take their colours from the painting. The sky and what stands along the horizon may take them from a copy as well, from which something was to be left out.
    const own = clean.filter((q) => q.e[0] === 0), some = (l, o, k) => l.reduce((m, c) => (Math.abs(c.less[o * 3 + k]) > Math.abs(m) ? c.less[o * 3 + k] : m), 0), near_ = own.length ? swapped(own) : v, far_ = clean.length > own.length ? swapped(clean) : near_;
    // How much of the colour of the thing in front got onto what is behind it, in patches of 5 x 5 cells. got: how far that changed the colour, of 255. had: how far it would have if all of it had got there. bad: got times that share.
    // Everywhere the painting lends its colour a little to what grows there, up to 22 in the garden and the jungle. The bank at Lorient took 85 to 115 % of it, and scored up to 43.
    const C = 8, W = v.w / C | 0, h = v.h / C | 0, n = new Float32Array(W * h), a = new Float32Array(W * h * 3), b = new Float32Array(W * h * 3), list = []; for (let y = 0; y < h * C; y++) for (let x = 0; x < W * C; x++) { const i = y * v.w + x, j = (y / C | 0) * W + (x / C | 0), q = hid[i] - 1; if (q < 0) continue; const away = v.z[i] > 200, u = away ? far_ : near_; n[j]++; for (let k = 0; k < 3; k++) { a[j * 3 + k] += v.c[i * 4 + k] - u.c[i * 4 + k]; b[j * 3 + k] += some(away ? clean : own, q, k); } }
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < W - 2; x++) { let m = 0; const A = [0, 0, 0], B = [0, 0, 0]; for (let t = -2; t <= 2; t++) for (let r = -2; r <= 2; r++) { const j = (y + t) * W + x + r; m += n[j]; for (let k = 0; k < 3; k++) { A[k] += a[j * 3 + k]; B[k] += b[j * 3 + k]; } } if (m < 9 * C * C) continue; const [got, had] = [A, B].map((q) => Math.max(...q.map(Math.abs)) / m); if (had > 25) list.push({ bad: got * got / had, got, had, x: x * C, y: y * C }); }
    list.sort((p, q) => q.bad - p.bad); const [bad] = list; w.stain = Math.max(w.stain ?? 0, bad?.bad ?? 0);
    return bad?.bad > LIMIT ? { what: `what stands behind has taken ${(bad.got / bad.had * 100).toFixed(0)} % of the colour of what the painter saw in front of it, and changed by ${bad.got.toFixed(0)} of 255 (${bad.bad.toFixed(0)}, at most ${LIMIT})`, view: mark(v, list.filter((q) => q.bad > LIMIT), C) } : null;
  },
  simpler: (c) => [{ ...c, z: 0 }],
  note: (w) => (w.stain === undefined ? 'nothing hidden comes into sight' : `${w.stain.toFixed(0)} of ${LIMIT}`),
};
