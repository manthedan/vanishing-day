// Where everything stands in the birch wood, worked out once: the trunks and flowers (a forest that joins up with itself, so it has no edge) and the Tree of Life.
import { clamp, mix, random, breathe } from '../../engine/gl.js';
export const PER = 153.6, HALF = PER / 2, MID = 30, TREE = [-6, 50];    // the wood repeats every PER metres; TREE: the clearing
export const wrap = (d) => d - PER * Math.round(d / PER);
export const goldAt = (x, z) => { const r = Math.hypot(wrap(x - TREE[0]), wrap(z - TREE[1])); return Math.exp(-Math.max(r - 9.5, 0) / 7.5); };
const CELL = 3.2, NC = PER / CELL, cellOf = (v) => ((Math.floor(v / CELL) % NC) + NC) % NC;
export class Grid {                                                     // finds what stands near a spot
  constructor() { this.c = new Map(); }
  add(o) { const k = cellOf(o.x) + NC * cellOf(o.z); (this.c.get(k) ?? this.c.set(k, []).get(k)).push(o); }
  *near(x, z) { const i = cellOf(x), j = cellOf(z); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) yield* this.c.get(((i + a + NC) % NC) + NC * ((j + b + NC) % NC)) ?? []; }
  free(x, z, d) { for (const o of this.near(x, z)) if (Math.hypot(wrap(o.x - x), wrap(o.z - z)) < d + (o.r ?? 0)) return false; return true; }
}
const toLine = (x, z, path) => { let best = 1e9; for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1), 0, 1); best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t)); } return best; };

export const TRUNK = 16;                                                // numbers per trunk
export async function plantTrees(scene, path) {
  const T = scene.trunks, B = scene.bark, rnd = random(1903), grid = new Grid(), out = [], stand = { T4: 'W2', T5: 'W2', T12: 'T3', T13: 'W1', T9: 'T2', T7: 'W2' }, thinBark = ['S1', 'S2', 'S3', 'S17', 'S19', 'S11'], bigBark = ['T1', 'T2', 'T3', 'W1', 'W2', 'W2'], bigShape = ['T1', 'T2', 'T3', 'T6', 'T7', 'T8', 'T5', 'T13'], idx = Object.fromEntries(T.map((t, i) => [t.n, i]));
  const add = (o) => { out.push(o); grid.add(o); return o; };
  // his own trunks, exactly where he painted them
  T.forEach((t, i) => { const big = t.n[0] === 'T'; add({ x: t.x, z: t.z, s: 1, face: Math.atan2(-t.x, -t.z), prof: i, bark: B[stand[t.n]] ?? B[t.n] ?? B[thinBark[i % 6]], own: 1, lean: [0, 0], flip: 1, r: big ? t.r : t.r, big }); });
  const grow = (x, z, big, r, o = {}) => { const n = big ? bigShape[rnd() * bigShape.length | 0] : `S${[1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 17, 21, 24][rnd() * 14 | 0]}`, t = T[idx[n]], a = rnd() * 6.2832, l = rnd() * (big ? .02 : .055); return add({ x, z, s: clamp(r / t.r, .7, 2.6), face: rnd() * 6.2832, prof: idx[n], bark: B[(big ? bigBark : thinBark)[rnd() * 6 | 0]], own: 0, lean: [Math.cos(a) * l, Math.sin(a) * l], flip: rnd() < .5 ? -1 : 1, r, big, ...o }); };
  grow(-1.34, 3.86, true, .13, { prof: idx.T2, s: 1.15, bark: B.T3, face: 1.0 }); grow(1.83, 5.55, true, .13, { prof: idx.T1, s: 1.1, bark: B.T2, face: -2.4 });      // the two whose feet show at the edges of the canvas
  const wave = (x, z) => .5 + .25 * Math.sin(x / PER * 6.2832 * 9 + 1.3 * Math.sin(z / PER * 6.2832 * 4)) + .25 * Math.sin(z / PER * 6.2832 * 11 + 1.7 * Math.sin(x / PER * 6.2832 * 5) + 2);
  for (const [n, big, gap] of [[2100, true, 1.5], [2600, false, .55]]) for (let i = 0; i < n; i++) {
    if (!(i & 63)) await breathe(); const x = (rnd() - .5) * PER, z = MID + (rnd() - .5) * PER, m = big ? .8 : .35; if (rnd() > .25 + .9 * wave(x, z)) continue;
    const seen = z > -1 && z < 36.6 && Math.abs(x) < .275 * z + m; if (seen && z < 11.5) continue;      // nothing invented close by where the painter was looking; further off it waits until you are in the wood
    if (Math.abs(x) < 1.35 && z > -7.5 && z < 3.7) continue; const dt = Math.hypot(x - TREE[0], z - TREE[1]); if (dt < (big ? 9.3 : 8.6) || (dt < 11 && z < 44 && Math.abs(x + 4) < 3)) continue;
    if (toLine(x, z, path) < (big ? 1.1 : .7) || !grid.free(x, z, gap)) continue; grow(x, z, big, big ? .075 + .12 * rnd() ** 1.6 : .011 + .017 * rnd(), { veil: seen });
  }
  return { list: out, grid };
}
export function trunkRows(list) {                                       // x, z, scale, facing | shape, bark u, bark width, own | seed, lean x, lean z, flip | gold, big, veiled, -
  const d = new Float32Array(list.length * TRUNK); list.forEach((o, i) => d.set([o.x, o.z, o.s, o.face, o.prof, o.bark[0] / 4096, o.bark[1] / 4096, o.own, (i * .61803) % 1, ...o.lean, o.flip, goldAt(o.x, o.z), o.big ? 1 : 0, o.veil ? 1 : 0, 0], i * TRUNK)); return d;
}

// ---------- standing cut-outs: bluebells and ferns through the wood, blossoms and hanging eyes at the tree ----------
export const CARD = 16;                                                 // x, y, z, half width | height, seed, own, tilt | u0, v0, u1, v1 | glint, turn, bias, -
export async function plantCards(w, trees, tree) {
  const { scene: S, D } = w, out = [], rnd = random(77), uv = S.orn; const card = (n, x, y, z, h, o = {}) => { const [u0, v0, u1, v1, a] = uv[n], f = o.flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1]; out.push([x, y, z, h * a / 2, h, o.seed ?? rnd(), o.own ?? 0, o.tilt ?? 0, ...f, o.glint ?? 0, o.sway ?? 0, o.bias ?? 0, o.mid ?? 0]); };
  for (const [n, { box: [x0, y0, x1, y1], z }] of Object.entries(S.stand)) { const k = z / D.F; card(n, ((x0 + x1) / 2 - 800) * k, D.EYE + (D.HOR - y1) * k, z, (y1 - y0) * k, { own: 1, sway: 1 }); }
  const kinds = ['bell1', 'bell2', 'bell1', 'bell2', 'right', 'fern', 'fern', 'tuft', 'fern'], tall = { bell1: .86, bell2: .80, right: .50, fern: .42, tuft: .24 };
  for (let i = 0; i < 1150; i++) { if (!(i & 63)) await breathe();                                       // clumps
    const x = (rnd() - .5) * PER, z = MID + (rnd() - .5) * PER; if ((z > -1 && z < 36.6 && Math.abs(x) < .275 * z + .5) || (Math.abs(x) < 1.2 && z > -7 && z < 3.7) || Math.hypot(x - TREE[0], z - TREE[1]) < 11) continue; const k = rnd() * 9 | 0;
    for (let j = 1 + rnd() * 5 | 0; j--;) { const a = rnd() * 6.28, r = rnd() * .7, n = rnd() < .75 ? kinds[k] : kinds[rnd() * 9 | 0], X = x + r * Math.cos(a), Z = z + r * Math.sin(a); if (trees.grid.free(X, Z, .22)) card(n, X, -.02, Z, tall[n] * (.75 + .5 * rnd()), { flip: rnd() < .5, sway: 1 }); }
  }
  const bl = ['star0', 'star1', 'star2', 'disc0', 'disc1', 'disc2', 'disc3', 'disc4', 'disc5', 'disc6', 'disc7', 'disc8', 'disc9', 'disc10', 'disc11', 'pur0', 'pur1', 'pur2', 'pur3', 'pur4'];
  for (let i = 0; i < 900; i++) { if (!(i & 127)) await breathe();                                       // the flowers of the frieze and of The Kiss, thick under the tree and thinning out into the leaves
    const a = rnd() * 6.2832, r = 1.0 + 11.5 * rnd() ** .62; if (rnd() < (r - 7.5) / 5) continue; const x = TREE[0] + r * Math.cos(a), z = TREE[1] + r * Math.sin(a); if (!trees.grid.free(x, z, .15)) continue;
    const n = bl[rnd() * bl.length | 0]; card(n, x, .02 + .32 * rnd() ** 1.6, z, .115 * (.7 + .75 * rnd()), { tilt: (rnd() - .5) * .5, sway: .6, glint: .12 });
  }
  const pack = () => { const d = new Float32Array(out.length * CARD); out.forEach((r, i) => d.set(r, i * CARD)); out.length = 0; return d; }, wood = pack();
  for (const o of tree.hang) card(o.n, o.p[0], o.p[1], o.p[2], o.h, { own: 2, glint: o.glint ?? .3, bias: o.bias ?? .08, tilt: o.tilt ?? 0, mid: 1 }); return { wood, tree: pack() };
}

// ---------- the Tree of Life ----------
// Laid out flat, as in the Stoclet Frieze: spirals of every size packed side by side, each growing out of its neighbour and turning the other way.
// Coordinates are its own: across, up, and out towards whoever is looking, since the whole tree turns to face them.
export const STEM = [[0, .72], [.05, .64], [.2, .55], [.5, .5], [1, .47], [1.5, .46], [2, .47], [2.5, .5], [3, .5], [3.5, .44], [4.1, .33], [4.7, .22]];     // height, radius
export const CROWN = [0, 5.0, 4.9, 3.25];                               // middle and half size
export async function treeOfLife() {
  const rnd = random(1909), C = [], pts = [], hang = [], [CX, CY, CW, CH] = CROWN; let area = 0, id = 0;
  const inside = (x, y, r) => ((Math.abs(x) + r - CX) / CW) ** 2 + ((Math.abs(y - CY) + r) / CH) ** 2 < 1 && !(Math.abs(x) < .5 + r && y - r < 4.35) && y - r > 1.9;
  const gap = (x, y, r) => { let m = 9; for (const c of C) { const dx = x - c.x, dy = y - c.y, far = m + r + c.r; if (dx * dx + dy * dy < far * far * 1.000001) m = Math.min(m, Math.hypot(dx, dy) - r - c.r); } return m; };      // to the nearest of them; one that is surely further off is not measured
  const sizes = [1.0, .98, .86, .84, .76, .74, .68, .66, ...Array(10).fill(.54), ...Array(14).fill(.4), ...Array(24).fill(.28), ...Array(40).fill(.19)];
  for (const r0 of sizes) {
    let best = null; const r = r0 * (.94 + .12 * rnd()); for (let t = 0; t < 1400; t++) { if (!(t & 255)) await breathe(); const x = CX + (rnd() * 2 - 1) * CW, y = CY + (rnd() * 2 - 1) * CH; if (!inside(x, y, r)) continue; const g = gap(x, y, r); if (g < .05 + .06 * r) continue; const bad = Math.hypot(x * .9, (y - 3.9) * 1.1) * (r > .5 ? 1 : .15) + g * 1.6 + (x * area > 0 ? .9 * (r > .3) : 0) + rnd() * .3; if (!best || bad < best.bad) best = { x, y, r, bad }; }
    if (best) { C.push(best); area += Math.sign(best.x) * r * r; }
  }
  for (const c of C) c.w = .62 + (rnd() - .5) * .9 - .9 * (c.x / CW) ** 2;
  const put = (path, seed, tone, level) => { let s = 0; const row = (o, i) => { const q = path[i - 1]; if (q) s += Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]); pts.push(o[0], o[1], o[2], o[3], s, seed, tone, level); }; pts.push(...path[0], 0, seed, tone, level); path.forEach(row); pts.push(...path[path.length - 1], s, seed, tone, level); };
  // wind: from the point where the bough meets its circle, inwards
  const wind = (c, a0, o) => { const turns = c.r > .6 ? 2.75 : c.r > .35 ? 2.3 : 1.8, n = Math.round(turns * (c.r > .35 ? 30 : 20)), out = []; for (let i = 0; i <= n; i++) { const t = i / n, r = c.r * (1 - t) ** .88 * .97 + c.r * .03, a = a0 + c.o * t * turns * 6.2832; out.push([c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, c.w + .10 * t, c.b * mix(1, .42, t)]); } return out; };
  const done = [], left = new Set(C); for (const c of C) c.b = .035 + c.r * .165;
  const grow = (c, lead, a0, level) => { c.level = level; left.delete(c); done.push(c); put([...lead, ...wind(c, a0)], ++id, clamp(.2 + .1 * (c.y - 2) + (rnd() - .5) * .5, 0, 1), level); };
  // the great arms spring from the stem
  const arms = C.slice(0, 6).sort((a, b) => a.y - b.y); for (const c of arms) {
    const S = [Math.sign(c.x) * .1, clamp(c.y - 1.5, 2.3, 3.9)], h = [Math.sign(c.x) * .55, .83], d = [c.x - S[0], c.y - S[1]], L = Math.hypot(...d), a = Math.asin(Math.min(c.r / L, .99)); let best = null;
    for (const o of [1, -1]) { const u = [d[0] / L, d[1] / L], k = -o * a, t = [u[0] * Math.cos(k) - u[1] * Math.sin(k), u[0] * Math.sin(k) + u[1] * Math.cos(k)], g = t[0] * h[0] + t[1] * h[1]; if (!best || g > best.g) best = { o, t, g }; }
    c.o = best.o; const T = [c.x + c.o * c.r * best.t[1], c.y - c.o * c.r * best.t[0]], m = Math.hypot(T[0] - S[0], T[1] - S[1]) * 1.1, lead = [], n = 26, b0 = Math.min(c.b * 2.3, .46);
    for (let i = 0; i < n; i++) { const t = i / n, a1 = 2 * t ** 3 - 3 * t * t + 1, a2 = t ** 3 - 2 * t * t + t, a3 = 3 * t * t - 2 * t ** 3, a4 = t ** 3 - t * t; lead.push([a1 * S[0] + a2 * h[0] * m + a3 * T[0] + a4 * best.t[0] * m, a1 * S[1] + a2 * h[1] * m + a3 * T[1] + a4 * best.t[1] * m, mix(mix(.12, .6, clamp(t * 4, 0, 1)), c.w, a3), mix(b0, c.b, t ** .8) * mix(.3, 1, clamp(t * 6, 0, 1) ** .6)]); }
    c.arm = lead; grow(c, lead, Math.atan2(T[1] - c.y, T[0] - c.x), 0);
  }
  // every other spiral leaves its nearest neighbour where one belt would cross over to the next wheel
  while (left.size) {
    let best = null; for (const c of left) for (const p of done) { if (p.r < c.r * .62) continue; const g = Math.hypot(c.x - p.x, c.y - p.y) - c.r - p.r + p.level * .03 + (p.kids ?? 0) * .05; if (!best || g < best.g) best = { g, c, p }; } if (!best) break;
    const { c, p } = best, D = [c.x - p.x, c.y - p.y], L = Math.hypot(...D), k = p.o * Math.asin(Math.min((c.r + p.r) / L, .999)), d = [(D[0] * Math.cos(k) - D[1] * Math.sin(k)) / L, (D[0] * Math.sin(k) + D[1] * Math.cos(k)) / L], n = [-d[1], d[0]]; c.o = -p.o; p.kids = (p.kids ?? 0) + 1;
    const A = [p.x - p.o * p.r * n[0], p.y - p.o * p.r * n[1]], B = [c.x + p.o * c.r * n[0], c.y + p.o * c.r * n[1]], aa = Math.atan2(A[1] - p.y, A[0] - p.x), lead = []; for (let i = 0; i < 8; i++) { const a = aa - p.o * (1 - i / 8) * .75; lead.push([p.x + Math.cos(a) * p.r * (.93 + .07 * i / 8), p.y + Math.sin(a) * p.r * (.93 + .07 * i / 8), p.w - .03, c.b * (.25 + .95 * i / 8)]); }
    const m = Math.max(3, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / .07)); for (let i = 0; i < m; i++) { const t = i / m; lead.push([mix(A[0], B[0], t), mix(A[1], B[1], t), mix(p.w - .03, c.w, t * t * (3 - 2 * t)), c.b * mix(1.2, 1, t)]); }
    grow(c, lead, Math.atan2(B[1] - c.y, B[0] - c.x), p.level + 1);
  }
  // in the gaps: the eyes, blossoms and little discs; rings round the arms; the black bird
  const gaps = []; const free = (x, y, r) => Math.min(gap(x, y, r), gaps.reduce((m, g) => Math.min(m, Math.hypot(x - g[0], y - g[1]) - r - g[2]), 9));
  for (const [n, r, name] of [[10, .15, 'bell'], [16, .125, 'disc'], [26, .085, 'disc'], [30, .06, 'star']]) for (let i = 0; i < n; i++) { let b = null; for (let t = 0; t < 500; t++) { if (!(t & 255)) await breathe(); const x = (rnd() * 2 - 1) * CW, y = CY + (rnd() * 2 - 1) * CH; if (!inside(x, y, r)) continue; const g = free(x, y, r); if (g < .015) continue; if (!b || g < b[2]) b = [x, y, g]; } if (!b) continue; gaps.push([b[0], b[1], r]); hang.push({ n: name === 'bell' ? `bell${[0, 3, 5, 6, 7][i % 5]}` : name === 'disc' ? `disc${rnd() * 14 | 0}` : `star${rnd() * 4 | 0}`, p: [b[0], b[1], .75 - .9 * (b[0] / CW) ** 2 + (rnd() - .5) * .3], h: r * 2.1, glint: .3 }); }
  for (const c of arms) for (const f of [.42, .62, .82]) { const o = c.arm[Math.round(f * 25)], q = c.arm[Math.round(f * 25) - 1]; hang.push({ n: `ring${rnd() * 10 | 0}`, p: [o[0], o[1], o[2]], h: o[3] * .62, bias: .16, glint: .1, tilt: Math.atan2(o[1] - q[1], o[0] - q[0]) }); }
  const over = (c) => { let m = 9; for (let y = .15; y < 1.05; y += .15) m = Math.min(m, gap(c.x, c.y + c.r + y, .14)); return Math.min(m, .25) - Math.abs(c.x - 2.6) * .03; }, perch = C.filter((c) => c.r > .25 && c.x > .8 && c.y < 5).sort((a, b) => over(b) - over(a))[0], B = [perch.x, perch.y + perch.r + .44]; hang.push({ n: 'bird', p: [...B, perch.w + .3], h: 1.05, bias: .25, glint: 0 });
  const mid = C.filter((c) => c.r > .3 && c.r < .8 && c.level > 0 && Math.hypot(c.x - B[0], c.y + c.r * .7 - B[1]) > .85); for (let i = 0; i < 7; i++) { const c = mid[Math.floor((i + .5) / 7 * mid.length)], a = rnd() < .5 ? .7 : 2.4; hang.push({ n: `eye${[3, 2, 1, 0][i % 4]}`, p: [c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r + .05, c.w + .22], h: .30 + .22 * rnd(), bias: .1, glint: .35, tilt: (rnd() - .5) * .3 }); }
  return { pts: new Float32Array(pts), hang, C };
}
