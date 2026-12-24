// Plants the jungle. Every plant is made of whole leaves cut from the painting: blades, sprigs, great dark leaves, trees. See leaves.js for how they are drawn.
import { clamp, mix, random, breathe } from '../../engine/gl.js';
import { packTint } from '../../engine/brush.js';
import { height, poolDist, BOX, WATER } from './leaves.js';

export const CHUNK = 8;
// the way through: x, z
export const PATH = [[0, 1], [0, 3.2], [.35, 5], [.9, 7], [1.35, 10], [1.2, 13], [.2, 16.5], [-2.2, 20], [-4.6, 23], [-7.2, 26], [-8.6, 28.6], [-7.4, 32], [-6.4, 35.5], [-4.6, 38.4], [-1.4, 40.6], [2, 43], [4.6, 46.6], [4.8, 50], [3.6, 53.4], [1.8, 56.6], [.9, 60.6]];
export const CLEAR = [[-8.4, 29.2, 2.3], [4.6, 47.2, 2.6], [.9, 59.6, 1.7], [0, 3.2, 1.2]];   // clearings: x, z, radius
const segs = PATH.slice(1).map((b, i) => [PATH[i], b]), legs = segs.map(([[x, z], b]) => { const dx = b[0] - x, dz = b[1] - z; return { x, z, dx, dz, l: dx * dx + dz * dz }; });
export const pathDist = (x, z) => {
  let m = 1e9; for (const s of legs) { const u = x - s.x, v = z - s.z, t = clamp((u * s.dx + v * s.dz) / s.l, 0, 1), a = u - s.dx * t, b = v - s.dz * t, far = m + .55; if (a * a + b * b < far * far * 1.000001) m = Math.min(m, Math.hypot(a, b) - .55); }      // what is surely further off than the nearest so far is not measured
  for (const [a, b, r] of CLEAR) m = Math.min(m, Math.hypot(x - a, z - b) - r); return m;
};
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const bez = (P, s) => { const t = 1 - s; return [0, 1, 2].map((k) => P[0][k] * t * t * t + 3 * P[1][k] * t * t * s + 3 * P[2][k] * t * s * s + P[3][k] * s * s * s); };

const WEAK = new Set([11, 12, 31, 34, 41, 60, 78, 89, 91, 93, 95, 100, 111, 112, 113, 116, 120, 121, 122, 128, 129, 140, 141, 142]);      // cut leaves too ragged to stand alone

export class Garden {
  constructor(w, seed = 5) {
    this.w = w; this.r = random(seed); this.out = []; this.trunks = []; this.by = {}; const { cells, spines } = w.scene.leaves; this.cells = cells; this.spines = spines;
    cells.forEach((c, i) => { if (!WEAK.has(i)) (this.by[c[4]] ??= []).push(i); });
  }
  rnd(a = 1, b) { return b === undefined ? this.r() * a : a + this.r() * (b - a); }
  one(g) { const l = Array.isArray(g) ? g : this.by[g]; return l[this.r() * l.length | 0]; }
  kin(g, n = 3) { const a = this.cells[this.one(g)], d = (i) => { const c = this.cells[i]; return Math.abs(c[8] - a[8]) + Math.abs(c[9] - a[9]) + Math.abs(c[10] - a[10]); }; return [...this.by[g]].sort((i, j) => d(i) - d(j)).slice(0, n); }      // he paints each plant in its own green: leaves near one another in colour
  near(p) { return this.w.hidden(p, .12); }
  // One ribbon along a curve of four points. o: half, cell, tint, bend, face, flutter, taper, rank, kind
  put(P, o) {
    const kind = o.kind ?? (this.near(P[0]) && this.near(bez(P, .5)) && this.near(P[3]) ? 1 : 0), t = o.tint ?? 1, tint = Array.isArray(t) ? t : [t, t, t];
    this.out.push([...P[0], o.rank ?? this.rnd(.12, 1), ...P[1], o.half, ...P[2], o.cell, ...P[3], packTint(...tint), o.bend ?? .03, o.face ?? .5, o.flutter ?? 1, kind + clamp(o.taper ?? 0, 0, .95)]);
  }
  // A leaf: from p towards d, L long, drooping by `droop` of its length
  leaf(p, d, L, cell, o = {}) {
    const u = unit(d), dr = (o.droop ?? .25) * L, half = o.half ?? L * this.cells[cell][5] / this.cells[cell][6] * (o.fat ?? 1);
    this.put([p, add(add(p, u, L * .33), [0, 1, 0], dr * .22), add(add(p, u, L * .68), [0, 1, 0], -dr * .10), add(add(p, u, L * .97), [0, 1, 0], -dr)], { cell, half, ...o });
  }
  shade(a = .16) { const k = this.rnd(1 - a, 1 + a), w = this.rnd(-.06, .06); return [k * (1 + w), k, k * (1 - w)]; }

  // ---------- grasses ----------
  clump(x, z, { n = 9, h = 1.6, group = 'blade', out = .55, lean = [0, 0], fat = 1, dark = 1, bend = .05 } = {}) {
    const y = height(x, z), K = this.kin(group, 4);
    for (let i = 0; i < n; i++) {
      const a = this.rnd(6.283), H = h * this.rnd(.62, 1.08), R = H * out * this.rnd(.25, 1.1), dx = Math.cos(a) * R + lean[0] * H, dz = Math.sin(a) * R + lean[1] * H, r0 = this.rnd(.05, .22), p = [x + Math.cos(a) * r0, y - .04, z + Math.sin(a) * r0], cell = this.one(K), c = this.cells[cell], nod = this.rnd(.0, .34);
      this.put([p, [p[0] + dx * .06, y + H * .45, p[2] + dz * .06], [p[0] + dx * .42, y + H * (1.02 + nod * .3), p[2] + dz * .42], [p[0] + dx, y + H * (1 - nod), p[2] + dz]], { cell, half: Math.min(H * c[5] / c[6], .21) * fat * this.rnd(.85, 1.2), tint: this.shade().map((v) => v * dark), bend, face: .45, flutter: .8 });
    }
  }
  tuft(x, z, h = .45, tint) { const y = height(x, z), a = this.rnd(-.3, .3), cell = this.one('tuft'); this.put([[x, y - .06, z], [x, y + h * .4, z], [x + a * h * .6, y + h * .8, z], [x + a * h + h * .12, y + h, z]], { cell, half: h * this.rnd(.3, .5), face: 1, bend: .12, flutter: .3, tint: tint ?? this.shade(.2), rank: this.rnd(.3, 1) }); }
  plume(x, z, h = 2.4) {
    this.clump(x, z, { n: 6, h: h * .8, group: 'sword', out: .5, fat: 1.05 }); const y = height(x, z);
    for (let i = 0; i < 2; i++) { const a = this.rnd(6.283), R = h * .3, tip = [x + Math.cos(a) * R, y + h * this.rnd(.85, 1.05), z + Math.sin(a) * R], cell = this.one('plume'); this.put([[x, y, z], [x, y + h * .5, z], [mix(x, tip[0], .5), y + h * .85, mix(z, tip[2], .5)], tip], { cell: this.one('stem'), half: .012, face: 1, bend: .05 }); this.leaf(tip, [Math.cos(a), .35, Math.sin(a)], h * .42, cell, { face: .9, droop: .5, bend: .05, tint: this.shade(.1) }); }
  }
  // ---------- low plants ----------
  sprig(x, z, h = 1.1, { group = this.kin('sprig', 7), size = .24, lean = this.rnd(.15, .5), tint = 1, pairs = Math.round(h * 7) } = {}) {
    const y = height(x, z), a = this.rnd(6.283), R = h * lean, P = [[x, y - .03, z], [x + Math.cos(a) * R * .1, y + h * .4, z + Math.sin(a) * R * .1], [x + Math.cos(a) * R * .5, y + h * .85, z + Math.sin(a) * R * .5], [x + Math.cos(a) * R, y + h, z + Math.sin(a) * R]], ph = this.rnd(6.28);
    this.put(P, { cell: this.one('stem'), half: .011 + h * .004, face: 1, taper: .6, bend: .05, flutter: 0, rank: .15 });
    for (let i = 0; i <= pairs; i++) {
      const s = mix(.22, 1, i / pairs), p = bez(P, s), t = unit(sub(bez(P, Math.min(1, s + .02)), bez(P, s - .02)));
      for (const e of i === pairs ? [0] : [1, -1]) { const side = unit(cross(t, [Math.cos(ph), .1, Math.sin(ph)])), d = add([t[0] * .75, t[1] * .75, t[2] * .75], side, e * .9), k = size * (1.12 - .4 * s) * this.rnd(.8, 1.15), sh = this.shade(.18); this.leaf(p, d, k, this.one(group), { droop: .25, tint: sh.map((v) => v * tint), bend: .05, face: .6, flutter: 1.4 }); }
    }
  }
  rubber(x, z, h = 1.8, { size = .62, n = Math.round(6 + h * 3), dark = 1 } = {}) {
    const K = this.kin('dark', 4), y = height(x, z), a = this.rnd(6.283), P = [[x, y - .05, z], [x, y + h * .35, z], [x + Math.cos(a) * h * .06, y + h * .7, z + Math.sin(a) * h * .06], [x + Math.cos(a) * h * .16, y + h, z + Math.sin(a) * h * .16]];
    this.put(P, { cell: this.one('limb'), half: .022 + h * .006, face: 1, taper: .55, bend: .02, flutter: 0, rank: .1 });
    for (let i = 0; i < n; i++) { const s = mix(.12, 1, (i + .5) / n), p = bez(P, s), az = i * 2.4 + a, up = mix(.1, .75, s) + this.rnd(-.15, .15), L = size * mix(1.1, .72, s) * this.rnd(.85, 1.2); this.leaf(p, [Math.cos(az), up, Math.sin(az)], L, this.one(K), { droop: this.rnd(.2, .6), tint: this.shade(.14).map((v) => v * dark), bend: .02, face: .5, flutter: .7 }); }
  }
  shrub(x, z, h = 2.2, { group = 'broad', size = .5, arms = 4, per = 7, tint = 1 } = {}) {
    const y = height(x, z), K = this.kin(group, 6);
    for (let k = 0; k < arms; k++) {
      const a = this.rnd(6.283), R = h * this.rnd(.25, .6), H = h * this.rnd(.7, 1.05), P = [[x, y - .05, z], [x + Math.cos(a) * R * .15, y + H * .4, z + Math.sin(a) * R * .15], [x + Math.cos(a) * R * .5, y + H * .8, z + Math.sin(a) * R * .5], [x + Math.cos(a) * R, y + H, z + Math.sin(a) * R]];
      this.put(P, { cell: this.one('twig'), half: .014 + h * .005, face: 1, taper: .6, bend: .025, flutter: 0, rank: .12 });
      for (let i = 0; i < per; i++) { const s = mix(.35, 1, (i + .5) / per), p = bez(P, s), az = a + (i % 2 ? 1 : -1) * this.rnd(.5, 1.7); this.leaf(p, [Math.cos(az), this.rnd(-.35, .5), Math.sin(az)], size * this.rnd(.75, 1.2), this.one(K), { droop: this.rnd(.2, .6), tint: this.shade(.18).map((v) => v * tint), bend: .025, face: .55, flutter: 1 }); }
    }
  }
  palm(x, z, h = 1.7, n = 13) {                                        // long green ribbons arching from one foot
    const y = height(x, z);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + this.rnd(.5), H = h * this.rnd(.7, 1.1), R = h * this.rnd(.55, 1.15), dx = Math.cos(a) * R, dz = Math.sin(a) * R, cell = this.one(this.r() < .7 ? 'arch' : 'blade'), p = [x + dx * .05, y - .03, z + dz * .05]; this.put([p, [x + dx * .2, y + H * .95, z + dz * .2], [x + dx * .62, y + H * 1.22, z + dz * .62], [x + dx, y + H * this.rnd(.3, .62), z + dz]], { cell, half: h * this.rnd(.028, .045), tint: this.shade(.18), bend: .05, face: .4, flutter: .8 }); }
  }
  redbush(x, z, h = 1.6, n = 16) { const y = height(x, z); for (let i = 0; i < n; i++) { const a = this.rnd(6.283), u = this.rnd(.1, 1), p = [x + Math.cos(a) * h * .16 * u, y + h * mix(.15, .7, this.r()), z + Math.sin(a) * h * .16 * u]; this.leaf(p, [Math.cos(a), this.rnd(-.1, .7), Math.sin(a)], h * this.rnd(.32, .5), this.one('red'), { face: .85, droop: .4, tint: this.shade(.14), bend: .05, flutter: 1 }); } }
  fern(x, z, h = 1.2, n = 6) { const y = height(x, z), cell = this.one('fern'); for (let i = 0; i < n; i++) { const a = this.rnd(6.283); this.leaf([x, y - .02, z], [Math.cos(a) * .7, 1, Math.sin(a) * .7], h * this.rnd(.7, 1.1), cell, { face: .9, droop: .3, fat: .8, tint: this.shade(.14), bend: .06 }); } }

  // ---------- trees ----------
  // A trunk or bough through several points, from r0 to r1 thick. Returns a function giving the point and direction at 0..1.
  bough(pts, r0, r1, group, { bend = .0016, tint = 1, rank = 0, kind, cell, both = false, fork = false } = {}) {
    const skin = cell ?? this.one(group);      // one strip of bark all the way, every second piece turned round, so the ends meet
    const N = pts.length - 1, at = (i) => pts[clamp(i, 0, N)], T = (i) => sub(at(i + 1), at(i - 1)).map((v) => v / (i === 0 || i === N ? 1 : 2)), list = [];
    const rad = (i) => both ? r0 * mix(.22, 1, Math.sin(Math.PI * i / N)) : mix(r0, r1, i / N);      // both: it hangs free, and thins out to either side
    for (let i = 0; i < N; i++) {
      if (i && cell === undefined) this.r(); const a = at(i), b = at(i + 1), P = [a, add(a, T(i), 1 / 3), add(b, T(i + 1), -1 / 3), b], ra = rad(i), rb = rad(i + 1), back = rb > ra; list.push(P);
      this.put(back ? [...P].reverse() : P, { cell: skin + ((i % 2 === 1) !== back ? 1 : 0) * this.cells.length, half: Math.max(ra, rb), taper: 1 - Math.min(ra, rb) / Math.max(ra, rb), face: 1, bend, flutter: fork && !i ? -1 : 0, rank, tint, ...(kind === undefined ? {} : { kind }) });
    }
    return (s) => { const q = clamp(s, 0, .9999) * N, i = q | 0, P = list[i], p = bez(P, q - i); return [p, unit(sub(bez(P, Math.min(1, q - i + .03)), bez(P, Math.max(0, q - i - .03))))]; };
  }
  // A spray of leaves at the end of a twig
  bunch(p, d, L, group, n, o = {}) {
    const u = unit(d), sd = unit(cross(u, [0, 1, 0.01])), tip = add(add(p, u, L), [0, -1, 0], L * .22), P = [p, add(p, u, L * .35), add(add(p, u, L * .7), [0, -1, 0], L * .04), tip]; this.put(P, { cell: this.one('twig'), half: .008 + L * .01, face: 1, taper: .7, bend: o.bend ?? .0016, flutter: 0, rank: .14, tint: .9 });
    for (let i = 0; i < n; i++) { const s = mix(.15, 1, (i + .6) / n), q = bez(P, s), e = i % 2 ? 1 : -1, dir = i === n - 1 ? u : [u[0] * .6 + sd[0] * e * .8, this.rnd(-.5, .25), u[2] * .6 + sd[2] * e * .8]; this.leaf(q, dir, (o.size ?? .5) * this.rnd(.75, 1.2), this.one(group), { droop: this.rnd(.25, .7), tint: this.shade(.17).map((v) => v * (o.tint ?? 1)), bend: o.bend ?? .0016, face: .55, flutter: 1.1, fat: o.fat ?? 1 }); }
  }
  tree(x, z, { h = 8, r = .16, bark = 'moss', leaves = 'broad', size = .55, boughs = 5, twigs = 4, n = 6, low = .38, tint = 1, solid = true, spread = .42 } = {}) {
    const y = height(x, z), a = this.rnd(6.283), w = h * .07, pts = [[x, y - .1, z]]; for (let i = 1; i <= 3; i++) pts.push([x + Math.cos(a + i * 1.7) * w * i * .5, y + h * i / 3 * .82, z + Math.sin(a + i * 1.7) * w * i * .5]); const K = this.kin(leaves, 5);
    const at = this.bough(pts, r, r * .42, bark, { tint: this.rnd(.85, 1.1) }); if (solid) this.trunks.push([x, z, r + .22]);
    for (let k = 0; k < boughs; k++) {
      const s = mix(low, .98, k / Math.max(1, boughs - 1)), [p] = at(s), az = a + k * 2.4 + this.rnd(-.4, .4), L = h * spread * mix(1.05, .6, s) * this.rnd(.8, 1.15), d = [Math.cos(az), this.rnd(.12, .5), Math.sin(az)], q = [at(Math.max(0, s - .07))[0], add(add(p, d, r * 1.6), [0, 1, 0], h * .02), add(add(p, d, L * .5), [0, 1, 0], L * .08), add(add(p, d, L), [0, 1, 0], -L * .05)], limb = this.bough(q, r * mix(.55, .32, s), r * .10, bark === 'moss' ? 'limb' : bark, { rank: .04, fork: true }), b = (v) => limb((1 + 2 * v) / 3);      // it leaves the trunk as his do: along it first, then away
      for (let j = 0; j < twigs; j++) { const [m, t] = b(mix(.3, 1, (j + 1) / twigs)), e = az + (j % 2 ? 1 : -1) * this.rnd(.3, 1.2); this.bunch(m, j === twigs - 1 ? t : [Math.cos(e), this.rnd(-.35, .4), Math.sin(e)], h * .11 * this.rnd(.7, 1.3), K, n, { size, tint }); }
    }
  }
  // A plant that leans in over the way: n points from it towards the path
  wing(x, z, n, h, kind) {
    const y = height(x, z), side = Math.atan2(n[1], n[0]);
    if (kind === 'grass') return this.clump(x, z, { n: 10, h, group: this.r() < .7 ? 'blade' : 'sword', lean: [n[0] * .24, n[1] * .24], out: .34, fat: 1.15 });
    if (kind === 'arch') { const K = this.kin('arch', 3); for (let i = 0; i < 9; i++) { const a = side + this.rnd(-1.1, 1.1), R = h * this.rnd(.35, .75), H = h * this.rnd(.75, 1.05), dx = Math.cos(a) * R, dz = Math.sin(a) * R; this.put([[x, y - .03, z], [x + dx * .08, y + H * .8, z + dz * .08], [x + dx * .5, y + H * 1.2, z + dz * .5], [x + dx, y + H * this.rnd(.4, .75), z + dz]], { cell: this.one(K), half: h * this.rnd(.028, .042), tint: this.shade(.16), bend: .05, face: .4, flutter: .8 }); } return; }
    const g = kind === 'dark' ? 'dark' : kind === 'lance' ? 'lance' : 'broad', K = this.kin(g, 5), big = g === 'dark' ? [.6, 1.05] : g === 'broad' ? [.5, .85] : [.45, .7];
    for (let k = 0; k < 2; k++) {
      const a = side + this.rnd(-.7, .7), R = h * this.rnd(.10, .22), H = h * (k ? .72 : 1), P = [[x, y - .05, z], [x, y + H * .4, z], [x + Math.cos(a) * R * .5, y + H * .8, z + Math.sin(a) * R * .5], [x + Math.cos(a) * R, y + H, z + Math.sin(a) * R]], m = Math.round(3 + H * 3);
      this.put(P, { cell: this.one('twig'), half: .016 + h * .006, face: 1, taper: .55, bend: .03, flutter: 0, rank: .1 });
      for (let i = 0; i < m; i++) { const s = mix(.18, 1, (i + .5) / m), az = side + (i % 2 ? 1 : -1) * this.rnd(.15, 1.5); this.leaf(bez(P, s), [Math.cos(az), this.rnd(-.1, .6), Math.sin(az)], this.rnd(...big), this.one(K), { droop: this.rnd(.2, .6), tint: this.shade(.15), bend: .03, face: .55, flutter: .8, rank: this.rnd(.1, .7) }); }
    }
  }
  // Paddle leaves taller than a man, each on its own stalk
  giant(x, z, h, group = 'broad', n = 7) {
    const y = height(x, z), K = this.kin(group, 3), a0 = this.rnd(6.283);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * 2.4, H = h * this.rnd(.62, 1.05), s = H * this.rnd(.30, .42), c = [Math.cos(a), Math.sin(a)], b = [x + c[0] * h * .05, y + s, z + c[1] * h * .05], L = H - s, R = L * this.rnd(.25, .75), nod = this.rnd(-.05, .38), sh = this.shade(.14);
      this.put([[x, y - .05, z], [x, y + s * .4, z], [x + c[0] * h * .03, y + s * .75, z + c[1] * h * .03], b], { cell: this.one('stem'), half: .018 + h * .006, face: 1, taper: .3, bend: .012, flutter: 0, rank: .1 });
      this.put([b, [b[0] + c[0] * R * .15, b[1] + L * .45, b[2] + c[1] * R * .15], [b[0] + c[0] * R * .5, b[1] + L * .98, b[2] + c[1] * R * .5], [b[0] + c[0] * R, b[1] + L * (1 - nod), b[2] + c[1] * R]], { cell: this.one(K), half: L * this.rnd(.15, .2), tint: sh, bend: .012, face: .6, flutter: .5, rank: this.rnd(.1, .5) });
    }
  }
  // A branch from side to side over the way, with leaves hanging from it
  over(a, b, group, size = .7, n = 9) {
    const m = [(a[0] + b[0]) / 2 + this.rnd(-.4, .4), Math.max(a[1], b[1]) + this.rnd(.1, .5), (a[2] + b[2]) / 2 + this.rnd(-.4, .4)], K = this.kin(group, 5), at = this.bough([a, m, b], .055, .018, 'twig', { rank: .05, both: true });
    for (let i = 0; i < n; i++) { const [p] = at((i + .6) / n), az = this.rnd(6.283), e = i % 2; if (e) this.bunch(p, [Math.cos(az), this.rnd(-.5, .1), Math.sin(az)], this.rnd(.5, .9), K, 5, { size: size * .9 }); else this.leaf(p, [Math.cos(az), this.rnd(-.8, 0), Math.sin(az)], size * this.rnd(.8, 1.3), this.one(K), { droop: .6, tint: this.shade(), bend: .002 }); }
  }
  pot(x, z, r = .2) { const y = height(x, z), c = this.by.bark[0], t = [1.75, .92, .62]; this.put([[x, y + r * 1.75, z], [x, y + r * 1.2, z], [x, y + r * .5, z], [x, y - .02, z]], { cell: c, half: r, taper: .3, face: 1, bend: 0, flutter: 0, rank: 0, tint: t }); this.put([[x, y + r * 1.95, z], [x, y + r * 1.8, z], [x, y + r * 1.65, z], [x, y + r * 1.5, z]], { cell: c, half: r * 1.12, face: 1, bend: 0, flutter: 0, rank: 0, tint: t.map((v) => v * 1.12) }); }
  liana(a, b, sag = 1.2, leafy = 6) { const m = add(add([0, 0, 0], a, .5), b, .5); m[1] -= sag; const at = this.bough([a, add(add([0, 0, 0], add(add([0, 0, 0], a, .5), m, .5)), [0, -1, 0], sag * .25), m, add(add(add([0, 0, 0], b, .5), m, .5), [0, -1, 0], sag * .25), b], .026, .02, 'twig', { rank: .1, bend: .004, both: true }); for (let i = 0; i < leafy; i++) { const [p] = at((i + .5) / leafy), az = this.rnd(6.283); this.leaf(p, [Math.cos(az), -.5, Math.sin(az)], this.rnd(.3, .5), this.one('broad'), { droop: .8, tint: this.shade(), bend: .004 }); } }
  far(x, z, h = 7, kind) {                                              // a pale trunk with a few great dabs of leaf, for the back of the stage
    const y = height(x, z), k = kind === undefined ? {} : { kind }, K = this.kin(this.r() < .6 ? 'broad' : 'lance', 5); this.put([[x, y - .2, z], [x + .1, y + h * .3, z], [x - .1, y + h * .6, z], [x + this.rnd(-.6, .6), y + h, z]], { cell: this.one('moss'), half: this.rnd(.10, .22), face: 1, taper: .3, bend: .0015, flutter: 0, rank: 0, tint: [1.5, 1.45, 1.4], ...k });
    for (let i = 0; i < 11; i++) { const a = this.rnd(6.283), v = this.rnd(.18, 1.05), p = [x + Math.cos(a) * h * .12, y + h * v, z + Math.sin(a) * h * .12]; this.leaf(p, [Math.cos(a), this.rnd(-.4, .3), Math.sin(a)], this.rnd(.8, 1.5), this.one(K), { fat: 1.25, droop: .5, face: .85, tint: this.shade(.14).map((q) => q * 1.08), bend: .002, ...k }); }
  }
  // ---------- pieces put back where they were cut ----------
  own(D) {
    const at = ([x, y], z) => [(x - 800) / D.F * z, D.EYE + (D.HOR - y) / D.F * z, z], up = ['broad', 'lance', 'hand', 'spray', 'limb', 'bark', 'moss', 'twig', 'pale'];
    this.cells.forEach((c, i) => {
      const [, , , , g, half, , z0] = c; if (g === 'tuft' || g === 'limb' || g === 'pale' || g === 'bark' || g === 'moss') return; const r = random(900 + i), z = z0 + (r() - .5) * .24, high = up.includes(g), B = this.spines[i], tip = (g === 'dark' || g === 'broad' || g === 'sprig') ? (r() - .5) * .16 * z0 / 4 : (r() - .5) * .1, P = B.map((q, k) => at(q, z + tip * k / 3));
      this.put(P, { cell: i, half: half / D.F * z, kind: 2, face: 1, bend: high ? .0016 : .04, flutter: ['limb', 'bark', 'moss', 'pale', 'stem', 'twig'].includes(g) ? 0 : .8, rank: 0 });
    });
    // the painted trees, from the ground up and out beyond the top of the canvas
    const line = (pts, half0, half1, z, group, o = {}) => this.bough(pts.map((q) => at(q, q[2] ?? z)), half0 / D.F * z, half1 / D.F * z, group, { kind: 2, ...o });
    line([[300, 905], [306, 700], [322, 560], [346, 435]], 56, 46, 8.6, 'moss'); const left = line([[330, 392], [262, 270], [168, 160], [58, 0], [-60, -170]], 38, 20, 8.6, 'moss'), right = line([[356, 420], [398, 345], [500, 228], [640, 58], [790, -150]], 48, 24, 8.6, 'moss');
    const mid = line([[600, 885], [606, 640], [614, 400], [664, 230], [708, 92], [768, -10], [860, -210]], 26, 24, 9, 'bark'), brown = line([[236, 860], [236, 640], [246, 420], [300, 250], [360, 110], [432, -10], [520, -170]], 26, 16, 9.6, 'bark'), edge = line([[88, 860], [74, 640], [62, 380], [40, 200], [6, -10], [-30, -190]], 16, 14, 9.6, 'bark');
    const big = [[1760, 960], [1735, 600], [1700, 330], [1690, 60], [1730, -220]].map((q) => at(q, 7.8)); const bigAt = this.bough(big, .2, .12, 'moss');
    line([[1700, 330], [1600, 318], [1450, 232], [1350, 185], [1230, 146], [1060, 142], [900, 122], [800, 105], [700, 107]], 17, 20, 7.6, 'limb'); line([[1700, 440], [1560, 392], [1470, 310], [1400, 252], [1200, 180], [1060, 165], [940, 165]], 14, 8, 7.65, 'limb');
    line([[740, 122], [850, 141], [920, 171], [1000, 225], [1060, 265], [1150, 310], [1240, 380], [1300, 425]], 14, 6, 7.55, 'limb'); line([[905, 185], [950, 262], [1040, 332], [1110, 380], [1160, 430], [1215, 470], [1270, 545], [1310, 575], [1400, 558]], 11, 5, 7.5, 'limb'); line([[1600, 388], [1490, 380], [1420, 310], [1300, 245], [1200, 225], [1010, 238]], 6, 5, 7.6, 'limb');
    for (const [q, z, r] of [[[306, 895], 8.6, .4], [[602, 883], 9, .24], [[236, 868], 9.6, .2], [[88, 868], 9.6, .2], [[1760, 920], 7.8, .3]]) { const p = at(q, z); this.trunks.push([p[0], p[2], r]); }
    for (const [f, s0, leaves, size, k] of [[left, .62, 'broad', .6, 9], [right, .6, 'broad', .6, 10], [mid, .72, 'broad', .55, 9], [brown, .74, 'spray', .6, 7], [edge, .72, 'broad', .5, 6], [bigAt, .55, 'lance', .5, 12]]) for (let i = 0; i < k; i++) { const [p] = f(mix(s0, 1, (i + .5) / k)), a = this.rnd(6.283); this.bunch(p, [Math.cos(a), this.rnd(-.1, .6), Math.sin(a)], this.rnd(.7, 1.7), leaves, 7, { size }); }
  }
}

// ---------- the whole hothouse ----------
export async function plant(w, tigers) {
  const G = new Garden(w), R = (a, b) => G.rnd(a, b), [X0, X1, Z0, Z1] = BOX, free = (x, z, r = 0) => pathDist(x, z) > r && poolDist(x, z) > .25 + r * .4 && x > X0 + .5 && x < X1 - .5 && z > Z0 + .5 && z < Z1 - .5 && !(Math.abs(x) < 2.5 && z > -.6 && z < 3.6);
  const spots = async (gap, r, make, seed) => { const q = random(seed), list = []; for (let x = X0; x < X1; x += gap) for (let z = Z0; z < Z1; z += gap) { const a = x + q() * gap, b = z + q() * gap; if (free(a, b, r)) list.push([a, b]); } for (const [i, [a, b]] of list.entries()) { make(a, b, pathDist(a, b), i); if (!(i & 7)) await breathe(); } };
  const wood = (x, z) => .5 + .5 * Math.sin(x * .21 + Math.sin(z * .13) * 2 + 1), wood2 = (x, z) => .5 + .5 * Math.sin(z * .19 - x * .12 + 2.2);   // which plants grow together
  // a slit is left open from the way to each place where the tiger waits: towards his head, and his shoulder
  const slits = tigers.flatMap(([x, z, flip, a, b]) => { const l = Math.hypot(x - a, z - b), ux = (x - a) / l, uz = (z - b) / l, e = flip ? -1 : 1; return [[a, b, x + uz * 1.25 * e, z - ux * 1.25 * e], [a, b, x + uz * .3 * e, z - ux * .3 * e]]; });
  const slit = (x, z) => { let m = 1e9; for (const [a, b, c, d] of slits) { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(x - a - dx * t, z - b - dz * t)); } return m; }, home = (x, z) => x < 1 && x > -4.4 && z > 3.3 && z < 6.8, stage = (x, z) => z > 3.3 && z < 8.6 && Math.abs(x) < 3.4;      // where the painting's own leaves still stand
  const lair = (x, z) => tigers.some(([tx, tz, , a, b]) => { const l = Math.hypot(tx - a, tz - b), ux = (tx - a) / l, uz = (tz - b) / l, f = (x - tx) * ux + (z - tz) * uz, s = (x - tx) * uz - (z - tz) * ux; return Math.abs(s) < 2.1 && f > -.4 && f < 1.5; });      // nothing tall close behind him: it would come out through his back
  const low = (x, z) => slit(x, z) < .6 && tigers.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 3.4) ? .36 : 1;      // grass in front of his face stays short
  await breathe(); G.own(w.D); { const r = G.r; G.r = random(77); for (const [x, z, h, g] of [[-2.95, 6.12, 1.4, 'blade'], [-2.6, 6.12, 1.35, 'sword'], [-2.7, 6.3, 1.5, 'blade'], [-2.1, 6.4, 1.15, 'blade'], [-1.5, 6.6, 1, 'sword'], [-.8, 6.7, .9, 'blade']]) G.clump(x, z, { n: 9, h, group: g, out: .38 }); G.r = r; } await breathe();      // and what the tiger hid while he lay there: the foot of the plumes
  // trees: crowns that nearly close, with one gap over the clearing where the lit sky shows
  const trees = []; await spots(3.5, 1.05, (x, z) => { if (trees.some(([a, b]) => Math.hypot(a - x, b - z) < 2.5) || (z > 2.6 && z < 10.5 && Math.abs(x) < 6.2) || poolDist(x, z) < 1.2 || slit(x, z) < .9 || Math.hypot(x - 4.9, (z - 50.4) * .8) < 3.6 || (Math.abs(x - .7) < 3.4 && z > 55.4)) return; trees.push([x, z]); }, 11);
  for (const [i, [x, z]] of trees.entries()) { const k = i % 5, big = R(.82, 1.28), d = pathDist(x, z), o = d < 4 ? {} : { boughs: 5, twigs: 3, n: 5 }; G.tree(x, z, { ...[{ h: 8.5 * big, r: .2, bark: 'moss', leaves: 'broad', size: .85 }, { h: 7.5 * big, r: .15, bark: 'bark', leaves: 'lance', size: .72, n: 7 }, { h: 7 * big, r: .13, bark: 'moss', leaves: 'hand', size: .85, n: 4, tint: 1.15 }, { h: 6.5 * big, r: .12, bark: 'bark', leaves: 'spray', size: 1.05, n: 4 }, { h: 9.5 * big, r: .24, bark: 'moss', leaves: 'dark', size: .95, n: 5, tint: 1.2 }][k], low: .3, ...o }); await breathe(); }
  for (let i = 0; i + 1 < trees.length; i += 2) { const a = trees[i], b = trees[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 9) G.liana([a[0], height(...a) + R(3.4, 5), a[1]], [b[0], height(...b) + R(3.2, 5), b[1]], R(.8, 1.7)); }
  await breathe();
  // along the way: giants that lean in from both sides, and every few metres a curtain of leaves right across it
  let run = 0, k = 0, curtain = 0; const kinds = ['dark', 'grass', 'broad', 'arch', 'grass', 'dark', 'lance'];
  for (const [a, b] of segs) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (; run < l; run += .62) {
      const x = a[0] + t[0] * run, z = a[1] + t[1] * run; if (z < 4) continue; const e = k++ % 2 ? 1 : -1, n = [t[1] * e, -t[0] * e], o = R(1.05, 1.75), px = x + n[0] * o, pz = z + n[1] * o;
      if (pathDist(px, pz) > .3 && poolDist(px, pz) > .5 && !stage(px, pz) && !(z > 57)) { const low = slit(px, pz) < .85; if (low) G.clump(px, pz, { n: 6, h: .7 }); else G.wing(px, pz, [-n[0], -n[1]], k % 4 < 2 ? R(1.9, 2.9) : R(1.1, 1.9), kinds[(k * 5 + (k >> 3)) % 7]); }
      if (k % 9 === 0 && z > 7 && z < 56 && !CLEAR.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r + .3) && slit(x, z) > .5) { const g = kinds[curtain++ % 7]; for (const q of [1, -1]) { const m = [t[1] * q, -t[0] * q]; G.wing(x + m[0] * .72, z + m[1] * .72, [-m[0], -m[1]], R(1.7, 2.3), q > 0 ? g : 'grass'); } }
      if (k % 6 === 0 && z > 8 && Math.hypot(x - 4.6, z - 48) > 4.5 && z < 57) { const h = height(x, z), s = [t[1] + t[0] * .3, -t[0] + t[1] * .3]; G.over([x - s[0] * 2.6, h + R(2.7, 3.6), z - s[1] * 2.6], [x + s[0] * 2.4, h + R(2.9, 4.1), z + s[1] * 2.4], ['broad', 'dark', 'lance', 'spray'][k / 6 % 4], R(.6, .95)); }
    }
    run -= l; await breathe();
  }
  for (const [x, z, a, h, g] of [[2.9, 56.1, Math.PI, 2.5, 'dark'], [.75, 56.7, 0, 2.4, 'dark'], [2.6, 56.9, 2.7, 2, 'broad'], [1.0, 55.9, .3, 2.1, 'grass'], [3.5, 56.6, 3.3, 2.9, 'broad'], [.0, 56.4, -.2, 2.9, 'lance'], [-.9, 56.8, 0, 2.8, 'dark'], [4.4, 56.4, 3, 2.7, 'grass']]) G.wing(x, z, [Math.cos(a), Math.sin(a)], h, g);      // the last leaves
  // the undergrowth behind them, higher and higher
  await spots(1.7, .35, (x, z, d) => {
    const a = wood(x, z), b = wood2(x, z), u = G.r(), up = d > 2.4 ? 1.3 : 1; if (slit(x, z) < .8) { if (u < .5) G.clump(x, z, { n: 6, h: R(.5, .8) }); return; } if (lair(x, z)) { if (u < .6) G.sprig(x, z, R(.6, 1), { size: .24 }); return; } if (d < 1.9 && u < .35) return; if (z > 57.3 && Math.abs(x - .9) < 3.6) { if (u < .5) G.sprig(x, z, R(.5, .8), { size: .22 }); else G.fern(x, z, R(.5, .8)); return; } if (stage(x, z)) { if (!home(x, z)) { if (u < .5) G.palm(x, z, R(.7, 1), 8); else G.sprig(x, z, R(.6, .9), { size: .22 }); } return; }
    if (d < .95) { const h = R(.7, 1.25); if (u < .5) G.sprig(x, z, h, { size: .26 }); else if (u < .68) G.clump(x, z, { n: 8, h: h * 1.15, group: a > .5 ? 'blade' : 'sword' }); else if (u < .85) G.palm(x, z, h * .8, 9); else if (u < .93) G.fern(x, z, h); else G.rubber(x, z, h, { size: .5 }); }
    else if (a > .62) { if (u < .5) G.clump(x, z, { n: 11, h: R(2.1, 3.4) * up, out: .42 }); else if (u < .8) G.rubber(x, z, R(1.8, 3) * up, { size: R(.75, 1.1) }); else G.palm(x, z, R(1.7, 2.6) * up); }
    else if (a > .3) { if (u < .36) G.plume(x, z, R(2.2, 3.2) * up); else if (u < .75) G.shrub(x, z, R(2, 3.2) * up, { size: .72, per: 6 }); else if (u < .85) G.sprig(x, z, R(1.4, 2.3), { size: .36 }); else G.palm(x, z, R(1.6, 2.6)); }
    else if (b > .55) { if (u < .5) G.redbush(x, z, R(1.5, 2.4)); else if (u < .7) G.fern(x, z, R(1.2, 2)); else G.shrub(x, z, R(1.8, 3) * up, { group: 'lance', size: .58, per: 8 }); }
    else { if (u < .5) G.rubber(x, z, R(1.9, 3.4) * up, { size: R(.8, 1.15) }); else if (u < .8) G.clump(x, z, { n: 11, h: R(1.9, 3) * up, group: 'sword', out: .45 }); else G.shrub(x, z, R(2, 3) * up, { size: .75, per: 6 }); }
  }, 23); await breathe();
  await spots(3.4, 1.7, (x, z, d) => { if (slit(x, z) < 1.1 || lair(x, z) || home(x, z) || (z > 56 && Math.abs(x - .9) < 5) || (z < 9.5 && z > 2.6 && Math.abs(x) < 4.5)) return; const u = G.r(), h = Math.min(R(3, 4.6) + d * .16, 6.2); if (u < .72) G.giant(x, z, h, u < .3 ? 'broad' : u < .5 ? 'dark' : 'lance', 6 + (u * 40 | 0) % 4); else G.clump(x, z, { n: 12, h, out: .34, fat: 1.2, bend: .03 }); }, 51); await breathe();
  await spots(.72, -.3, (x, z, d) => { if (d < 0 && G.r() < .6) return; if (d > 3 && G.r() < .45) return; G.tuft(x, z, (d < .1 ? R(.12, .28) : R(.35, .85)) * low(x, z)); }, 37); await breathe();
  // round the pool: rushes that lean over the water
  for (let i = 0; i < 96; i++) { if (!(i & 15)) await breathe(); const a = i / 96 * 6.283 + R(-.03, .03); let r = 3; while (poolDist(-12.2 + Math.cos(a) * r, 33.4 + Math.sin(a) * r) < (i % 3 ? R(.02, .2) : R(.15, .6))) r += .06; const x = -12.2 + Math.cos(a) * r, z = 33.4 + Math.sin(a) * r; if (i % 3 || pathDist(x, z) < .6 || slit(x, z) < .9) { G.tuft(x, z, R(.22, .5) * low(x, z)); continue; } G.clump(x, z, { n: 7, h: R(.8, 1.9), group: i % 2 ? 'sword' : 'blade', lean: [-Math.cos(a) * .22, -Math.sin(a) * .22] }); }
  for (let i = 0; i < 200; i++) { if (!(i & 15)) await breathe(); const a = i / 200 * 6.283 + R(-.02, .02), q = R(-.08, .32); let r = 3; while (poolDist(-12.2 + Math.cos(a) * r, 33.4 + Math.sin(a) * r) < q) r += .05; const x = -12.2 + Math.cos(a) * r, z = 33.4 + Math.sin(a) * r; G.tuft(x, z, R(.2, .42) * low(x, z)); }
  for (const [x, z, flip, a, b] of tigers) { const l = Math.hypot(x - a, z - b), ux = (a - x) / l, uz = (b - z) / l, at = (s, f) => [x + ux * f + uz * s, z + uz * f - ux * s]; const e = flip ? -1 : 1; G.clump(...at(-1.1 * e, .8), { n: 9, h: 1.15, out: .6 }); G.clump(...at(-.2 * e, .75), { n: 8, h: .95, group: 'sword', out: .7 }); G.clump(...at(.7 * e, .8), { n: 7, h: .72, out: .9 }); G.clump(...at(1.7 * e, .7), { n: 7, h: .9, out: .6 }); G.sprig(...at(.35 * e, 1), .95, { size: .24 }); G.sprig(...at(-.7 * e, 1.1), 1.05, { size: .24 }); }
  // the last plants stand in pots
  for (const [x, z, h, g] of [[2.55, 60.4, 1.7, 0], [-1.5, 60.7, 1.5, 1], [3.7, 60.9, 1.3, 2], [-2.7, 60.5, 2.1, 0]]) { G.pot(x, z, .17 + h * .05); const y = height(x, z); if (g === 0) G.rubber(x, z, h, { size: .6 }); else if (g === 1) G.palm(x, z, h, 12); else G.fern(x, z, h, 7); G.trunks.push([x, z, .45]); }
  await breathe();
  // beyond the glass: more wood, until Paris takes its place
  const q = random(77); for (let i = 0; i < 190; i++) { if (!(i & 15)) await breathe(); const s = q() * 2 * (X1 - X0 + Z1 - Z0), o = 1.5 + q() * 9, lx = X1 - X0, lz = Z1 - Z0, [x, z] = s < lx ? [X0 + s, Z0 - o] : s < lx + lz ? [X1 + o, Z0 + s - lx] : s < 2 * lx + lz ? [X1 - (s - lx - lz), Z1 + o] : [X0 - o, Z1 - (s - 2 * lx - lz)]; G.far(x, z, 5 + q() * 4, 4); }
  return G;
}

// Rows of ribbons -> pieces of ground 8 m square, each with its most important ribbons first, so that far pieces can be drawn thinner.
export async function chunks(rows, size = CHUNK) {
  const m = new Map(), out = []; for (const [i, r] of rows.entries()) { if (!(i & 2047)) await breathe(); const k = size > 900 ? '' : `${Math.floor(r[0] / size)},${Math.floor(r[2] / size)}`; let c = m.get(k); if (!c) m.set(k, c = []); c.push(r); }
  for (const list of m.values()) {
    await breathe(); list.sort((a, b) => a[3] - b[3]); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], d = new Float32Array(list.length * 20);
    list.forEach((r, i) => { d.set(r, i * 20); for (const j of [0, 8, 12]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], r[j + k]); hi[k] = Math.max(hi[k], r[j + k]); } });
    const mid = lo.map((v, k) => (v + hi[k]) / 2); out.push({ d, mid, rad: Math.hypot(...hi.map((v, k) => v - mid[k])) + .8, ranks: list.map((r) => r[3]) });
  }
  return out;
}

// ---------- iron, glass and Paris ----------
export function house(w) {
  const G = new Garden(w, 9), C = w.scene.paris.cells, names = Object.keys(C), id = (n) => names.indexOf(n), [X0, X1, Z0, Z1] = BOX, leafy = [], paris = [], iron = [.62, .86, .74], limbs = G.by.limb;
  const bar = (a, b, r, o = {}) => { G.out = leafy; G.put([a, add(a, sub(b, a), 1 / 3), add(a, sub(b, a), 2 / 3), b], { cell: limbs[(leafy.length * 7) % limbs.length], half: r, face: 1, bend: 0, flutter: 0, rank: 0, kind: 3, tint: iron, ...o }); };
  const arch = (a, h1, h2, inn, r) => { G.out = leafy; const [ix, iz] = inn, top = [a[0], h1, a[2]]; bar([a[0], -1.3, a[2]], top, r); const m = [a[0] + ix * 3, (h1 + h2) / 2 + 1.5, a[2] + iz * 3], e = [a[0] + ix * 9, h2, a[2] + iz * 9]; G.put([top, [a[0] + ix * .3, h1 + 1.6, a[2] + iz * .3], [m[0], m[1], m[2]], e], { cell: limbs[0], half: r * .85, face: 1, bend: 0, flutter: 0, rank: 0, kind: 3, tint: iron }); return [top, m, e]; };
  const wall = (p, q, inn) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(L / 2), at = (t, y) => [mix(p[0], q[0], t), y, mix(p[1], q[1], t)]; let last = null;
    for (let i = 0; i <= n; i++) { const a = at(i / n, 0), main = i % 2 === 0; if (main) { const c = arch(a, 5.2, 9.2, inn, .085); if (last) for (const [u, v, k] of [[last[0], c[0], .07], [last[1], c[1], .04], [last[2], c[2], .07]]) bar(u, v, k); last = c; } else bar([a[0], -1.2, a[2]], [a[0], 5.2, a[2]], .042); if (i < n) { bar(at((i + .5) / n, .1), at((i + .5) / n, 5.2), .020); for (const [y, r] of [[-.12, .045], [1.95, .024], [3.55, .024]]) bar(at(i / n, y), at((i + 1) / n, y), r); bar(at(i / n, -.42), at((i + 1) / n, -.42), .27, { cell: G.by.bark[i % 2], tint: [1.75, 1.75, 1.75] }); } }
  };
  wall([X0, Z1], [X1, Z1], [0, -1]); wall([X0, Z0], [X1, Z0], [0, 1]); wall([X0, Z0], [X0, Z1], [1, 0]); wall([X1, Z0], [X1, Z1], [-1, 0]);
  const card = (n, x, z, hgt, o = {}) => { G.out = paris; const [, , cw, ch] = C[n], y = o.y ?? -.55, half = hgt * ch / cw / 2 * (o.stretch ?? 1); G.put([[x, y, z], [x, y + hgt / 3, z], [x, y + hgt * 2 / 3, z], [x, y + hgt, z]], { cell: id(n), half: o.flip ? -half : half, face: 1, bend: 0, flutter: 0, rank: 0, kind: 3, tint: o.tint ?? 1 }); };
  const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, q = random(3);
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, rx = 22 + 34, rz = 40 + 34, x = cx + Math.cos(a) * rx, z = cz + Math.sin(a) * rz; card('houses', x, z, 11 + q() * 2.5, { flip: i % 2, tint: .94 + q() * .1, y: -.8 }); }
  for (let i = 0; i < 44; i++) { const a = (i + q()) / 44 * 6.283, k = 18 + q() * 8; card(q() < .5 ? 'tree' : 'poplar', cx + Math.cos(a) * (24 + k), cz + Math.sin(a) * (42 + k), 4.5 + q() * 3.5, { flip: q() < .5, y: -.7 }); }
  for (const [x, z] of [[-6.4, 73], [7.6, 71.5], [-17, 72], [19, 73], [32, 30], [32, 6], [-32, 20], [-32, 46], [-8, -29], [9, -29]]) card('lamp', x, z, 3.4);
  card('couple', -3.6, 72.5, 1.72); card('balloon', 21, 104, 7, { y: 21 });
  card('me', .55, 64.9, 1.86, { y: -.56 }); { const x = 1.72, z = 60.5, y = height(x, z); card('label', x, z, .40, { y: y + .34 }); bar([x, y - .02, z + .01], [x, y + .36, z + .01], .012, { tint: [.8, .85, .8] }); }
  return { leafy, paris, names };
}
