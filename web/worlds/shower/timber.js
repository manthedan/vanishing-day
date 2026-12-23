// Everything built or grown: the bridge, the stairs, houses, pines, the banks. Plain meshes; ink.js prints them.
// Each corner: place, material | across, along, width, length (metres on that face, for the contour lines) | normal, seed. Material + 100 is a log: a strip that always turns its broad side to you.
import * as P from './plan.js';
import { random, mix, clamp, breathe } from '../../engine/gl.js';
export const M = { deck: 0, rail: 1, timber: 2, stone: 3, land: 4, roof: 5, wall: 6, slab: 7, pine: 8, bark: 9, raft: 10, border: 11, edge: 12, paper: 13, ends: 14, shore: 15 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Mesh {
  constructor(seed = 5) { this.d = []; this.rnd = random(seed); this.faces = []; this.logs = []; this.mute = false; }   // faces, logs: where Van Gogh's strokes will go
  corner(p, m, u, v, w, l, n, s) { this.d.push(p[0], p[1], p[2], m, u, v, w, l, n[0], n[1], n[2], s); }
  // a, b, c, d go round the face; u runs from a to b, v from a to d
  quad(a, b, c, d, m, { size, n, s = this.rnd(), at = [0, 0] } = {}) {
    const w = size?.[0] ?? (len(sub(b, a)) + len(sub(c, d))) / 2, l = size?.[1] ?? (len(sub(d, a)) + len(sub(c, b))) / 2; n ??= unit(cross(sub(b, a), sub(d, a)));
    if (!this.mute && n[1] > -.5) this.faces.push({ a, u: sub(b, a), v: sub(d, a), m, n }); const w1 = size ? at[0] + len(sub(b, a)) : w, l1 = size ? at[1] + len(sub(d, a)) : l, A = [a, at[0], at[1]], B = [b, w1, at[1]], C = [c, w1, l1], D = [d, at[0], l1]; for (const [p, u, v] of [A, B, C, A, C, D]) this.corner(p, m, u, v, w, l, n, s);
  }
  tri(a, b, c, m, n, s = this.rnd()) { const w = len(sub(b, a)); for (const [p, u, v] of [[a, 0, 0], [b, w, 0], [c, w / 2, 1]]) this.corner(p, m, u, v, w, 9, n ?? unit(cross(sub(b, a), sub(c, a))), s); }
  // a squared timber from p to q, w wide (along side) and h high
  beam(p, q, w, h, m, { side, ends = m, skip = '', open = false } = {}) {
    const ax = unit(sub(q, p)); side ??= Math.abs(ax[1]) > .9 ? [P.U[0], 0, P.U[1]] : unit(cross([0, 1, 0], ax)); const up = unit(cross(ax, side)), s = this.rnd(), k = (o, x, y) => add(add(o, side, x * w / 2), up, y * h / 2), F = (n) => (open ? { s, size: [n, 1e3], at: [0, 10] } : { s });      // open: one of many lengths in a row, no line across its ends
    const [a, b, c, d, e, f, g, i] = [k(p, -1, -1), k(p, 1, -1), k(p, 1, 1), k(p, -1, 1), k(q, -1, -1), k(q, 1, -1), k(q, 1, 1), k(q, -1, 1)];
    if (!skip.includes('t')) this.quad(d, c, g, i, m, F(w)); if (!skip.includes('b')) this.quad(b, a, e, f, m, F(w)); this.quad(a, d, i, e, m, F(h)); this.quad(c, b, f, g, m, F(h));
    if (!skip.includes('p')) this.quad(a, b, c, d, ends, { s }); if (!skip.includes('q')) this.quad(f, e, i, g, ends, { s });
  }
  log(p, q, r0, r1, m, s = this.rnd()) { if (r0 > .04) this.logs.push({ p, q, r: r0, m }); const ax = unit(sub(q, p)), L = len(sub(q, p)), c = (o, x, r, v) => this.corner(o, m + 100, x * r, v, 2 * r, L, ax, s); c(p, -1, r0, 0); c(p, 1, r0, 0); c(q, 1, r1, L); c(p, -1, r0, 0); c(q, 1, r1, L); c(q, -1, r1, L); }
  done() { const f = new Float32Array(this.d); this.d = null; return f; }
}

// ---------- the bridge ----------
const NEAR_POSTS = [45, 215, 380, 530, 680, 815, 955, 1090, 1222, 1358, 1488], FAR_POSTS = [78, 222, 365, 503, 632, 758, 893, 1032, 1160, 1283, 1408, 1532], FP = 1600 * 3.2 / 1.29;
const across = (x, v) => { const t = (x - 800) / FP, [ax, az] = P.onBridge(0, v); return (t * az - ax) / (P.U[0] - t * P.U[1]); };                                    // column x of the print on the upright plane over v
const posts = (v) => { const e = (v ? FAR_POSTS : NEAR_POSTS).map((x) => across(x, v)), f = (v ? NEAR_POSTS : FAR_POSTS).map((x) => 2 * P.MID - across(x, P.WIDE - v)).reverse(), out = [], run = (a, b) => { const n = Math.round((b - a) / 1.4); for (let i = 1; i < n; i++) out.push(mix(a, b, i / n)); }; const lo = P.MID - P.END + .3, hi = P.MID + P.END - .3; out.push(lo); run(lo, e[0]); out.push(...e); run(e.at(-1), f[0]); out.push(...f); run(f.at(-1), hi); out.push(hi); return out; };
// where each trestle stands: s on the painter's side, from the feet of the piles in the print; every third metre or so beyond
const FEET = [110, 321, 595, 815, 1040, 1290, 1565].map((x) => across(x, -.55)); { const step = 2.3; while (FEET.at(-1) < P.MID - 3) FEET.push(FEET.at(-1) + step); while (FEET[0] > P.MID - P.END + 4.5) FEET.unshift(FEET[0] - step); }
export const trestles = [...FEET, ...FEET.map((s) => 2 * P.MID - s + .35 * P.WIDE).reverse()].filter((s, i, a) => !i || s - a[i - 1] > 1.2);
const SKEW = .35, on = (s, v, y) => { const [x, z] = P.onBridge(s, v); return [x, y, z]; }, along3 = [P.U[0], 0, P.U[1]], out3 = [P.N[0], 0, P.N[1]];
export async function bridge(b) {
  const lo = P.MID - P.END, hi = P.MID + P.END, W = P.WIDE, n = Math.round(hi - lo), pt = (s, v, dy) => on(s, v, P.arch(s) + dy), step = (hi - lo) / n;
  for (let i = 0; i < n; i++) {
    const s = lo + i * step, e = s + step; b.quad(pt(s, 0, 0), pt(s, W, 0), pt(e, W, 0), pt(e, 0, 0), M.deck, { size: [W, 1e3], n: [0, 1, 0], s: 0, at: [0, s + 10] }); b.quad(pt(s, W, -.16), pt(s, 0, -.16), pt(e, 0, -.16), pt(e, W, -.16), M.timber, { size: [W, 1e3], n: [0, -1, 0], s: .4, at: [0, s + 10] });
    for (const [v, o, k] of [[0, -1, -.07], [W, 1, W + .07]]) {                 // the edge: two pale boards, one set back under the other, and the long beam below
      const f = (q, vv, y0, y1, m) => { const A = pt(q, vv, y1), B = pt(q, vv, y0), C2 = pt(q + step, vv, y0), D = pt(q + step, vv, y1); return [A, B, C2, D, m]; };
      for (const [vv, y0, y1, m] of [[k, -.13, .0, M.edge], [k * .6 + v * .4, -.25, -.13, M.edge], [v, -.60, -.25, M.timber]]) { const [A, B, C2, D] = f(s, vv, y0, y1); b.quad(A, B, C2, D, m, { size: [y1 - y0, 1e3], n: [P.N[0] * o, 0, P.N[1] * o], s: .5, at: [0, s + 10] }); }
      const lip = (y, v0, v1, m) => b.quad(pt(s, v0, y), pt(s, v1, y), pt(e, v1, y), pt(e, v0, y), m, { size: [Math.abs(v1 - v0), 1e3], n: [0, 1, 0], s: .5, at: [0, s + 10] }); lip(.001, k, v + (v ? -.05 : .05), M.edge); b.quad(pt(s, v, -.6), pt(s, v - o * .34, -.6), pt(e, v - o * .34, -.6), pt(e, v, -.6), M.timber, { size: [.34, 1e3], n: [0, -1, 0], s: .5, at: [0, s + 10] }); b.quad(pt(s, v - o * .34, -.16), pt(s, v - o * .34, -.6), pt(e, v - o * .34, -.6), pt(e, v - o * .34, -.16), M.timber, { size: [.44, 1e3], n: [-P.N[0] * o, 0, -P.N[1] * o], s: .5, at: [0, s + 10] });
    }
    if (i % 24 === 23) await breathe();
    b.mute = true; for (const v of [1.25, 2.05, 2.7, 3.35, 4.15]) b.beam(pt(s, v, -.34), pt(e, v, -.34), .24, .36, M.timber, { skip: 'tpq', open: true }); b.mute = false;   // girders under the planks
  }
  for (const v of [0, W]) { await breathe();                                      // railings: a broad top rail, a slim one, a foot rail, posts
    const o = v ? -1 : 1, vv = v + o * .02, ps = posts(v); for (let i = 0; i < ps.length - 1; i++) {
      const s = ps[i], e = ps[i + 1], k = Math.max(1, Math.round((e - s) / .75)); for (let j = 0; j < k; j++) { const p = mix(s, e, j / k), q = mix(s, e, (j + 1) / k); for (const [t, h, w, m] of [[1, .125, .17, .0], [.52, .085, .07, 0], [0, .11, .13, .055]]) { const y = (x) => P.rail(x, v) * t - (t === 1 ? h / 2 : 0) + m; b.beam(pt(p, vv, y(p)), pt(q, vv, y(q)), w, h, M.rail, { skip: j === 0 && t === 1 && i === 0 ? 'q' : j === k - 1 && t === 1 && i === ps.length - 2 ? 'p' : 'pq', open: true }); } }
    }
    for (const [i, s] of ps.entries()) { const end = i === 0 || i === ps.length - 1, top = end ? P.rail(s, v) + .3 : P.rail(s, v) - .12, w = end ? .26 : .15; b.beam(pt(s, vv, .0), pt(s, vv, top), w, end ? .26 : .11, M.rail, { side: along3, skip: end ? 'p' : 'pq' }); if (end) b.beam(pt(s, vv, top), pt(s, vv, top + .09), .36, .36, M.timber, { side: along3 }); }
  }
  await breathe(); for (const [i, s] of trestles.entries()) { if (i % 8 === 7) await breathe();
    if (Math.abs(s - P.MID) > P.END - 1.5) continue; const floor = P.WATER - 1.2, at = (v, y, vt = v) => { const t = clamp((y - P.WATER) / 3.6, 0, 1.2); return [s - SKEW * (v + .55), mix(v, vt, t)]; }, under = (v) => P.arch(s - SKEW * (v + .55)) - .6, deck = under(2.7), L = deck - P.WATER;
    const piles = [[-.62, .30], [1.15, 1.15], [2.7, 2.7], [4.25, 4.25], [6.02, 5.10]].map(([v0, v1], i) => { const s0 = s - SKEW * (v0 + .55), s1 = s - SKEW * (v1 + .55), r = i === 2 ? .2 : .24, deck = under(v1), F = (y) => { const t = (y - P.WATER) / (deck - P.WATER); return on(mix(s0, s1, t), mix(v0, v1, t), y); }; const foot = P.WATER + .75 + .12 * Math.sin(s * 5 + i); b.log(F(floor), F(foot), r + .055, r + .05, M.timber); b.log(F(foot - .08), F(foot + .06), r + .085, r + .085, M.timber); b.log(F(foot), F(deck), r, r - .03, M.timber); return F; });
    const q0 = on(s - SKEW * -.2, -.42, under(-.42) - .18), q1 = on(s - SKEW * 6.1, W + .42, under(W + .42) - .18); b.beam(q0, q1, .34, .36, M.timber); b.beam(on(s - SKEW * .1, -.24, under(-.24) + .1), on(s - SKEW * 5.9, W + .24, under(W + .24) + .1), .26, .26, M.timber);     // cap and cushion, their heads showing past the edge
    if (L > 2.2) for (const t of [.80, .36]) { const y = P.WATER + L * t; b.beam(add(piles[0](y), out3, -.38), add(piles[4](y), out3, .38), .13, .24, M.timber); }
    if (L > 2.2) for (const [i, j, k] of [[0, 1, -1], [1, 2, 1], [2, 3, -1], [3, 4, 1]]) { const y0 = P.WATER + L * .38, y1 = P.WATER + L * .80, z = add([0, 0, 0], along3, .17 * k); b.beam(add(piles[i](y0), z), add(piles[j](y1), z), .09, .2, M.timber, { side: along3 }); b.beam(add(piles[i](y1), z, -1), add(piles[j](y0), z, -1), .09, .2, M.timber, { side: along3 }); }
  }
}

// ---------- the banks ----------
// Both banks at once: whatever is built here is built again, turned half round, on the far side.
export const both = (f) => { f((x, z) => [x, z]); f(P.turned); };
export const PATH = { stairs: [[0, 3.9], [-2.2, 7.2], [-6.4, 11.6], [-10.2, 15.6], [-11.9, 18.6]], road: [[-11.9, 18.6], [-12.2, 21.9], [-17, 18.6], [-26, 12.6], [-40, 4]] };
export async function banks(b) {
  const [q0] = P.river(...P.TOP), g = (q, r) => P.hill(q, r);
  for (const side of [1, -1]) {
    const at = (q, r, y) => { const [x, z] = P.fromRiver(q * side, r * side); return [x, y ?? g(q, r), z]; }, face = (a, b2, c, d, m, o) => (side > 0 ? b.quad(a, b2, c, d, m, o) : b.quad(a, b2, c, d, m, o));
    const Q = []; for (let q = -300; q < -120; q += 20) Q.push(q); for (let q = -120; q < q0 - 30; q += 5) Q.push(q); for (let q = q0 - 30; q < q0 + 40; q += 1.25) Q.push(q); for (let q = q0 + 40; q < 120; q += 5) Q.push(q); for (let q = 120; q <= 300; q += 20) Q.push(q);
    const T = [0, .35, .8, 1.5, 2.5, 3.6, 4.8, 6, 7.2, 8.4, 9.6, 10.8, 12, 13.2, 14.4, 15.6, 16.8, 18, 19.4, 21, 23, 25.5, 28.5, 32, 36, 41, 47, 55, 70, 100, 150];
    for (let i = 0; i < Q.length - 1; i++) {
      if (i % 16 === 15) await breathe();
      const a = Q[i], c = Q[i + 1], ra = P.shore(a), rc = P.shore(c), nrm = (q, r) => { const e = .4; const n = unit([-(g(q + e, r) - g(q - e, r)) / (2 * e), 1, -(g(q, r + e) - g(q, r - e)) / (2 * e)]); return [side * (n[0] * P.Q[0] + n[2] * P.M[0]), n[1], side * (n[0] * P.Q[1] + n[2] * P.M[1])]; };
      for (let j = 0; j < T.length - 1; j++) { const A = [a, ra - T[j]], B = [c, rc - T[j]], C2 = [c, rc - T[j + 1]], D = [a, ra - T[j + 1]], put = ([q, r]) => b.corner(at(q, r), M.land, q, r, 1e3, 1e3, nrm(q, r), T[j] / 100); for (const p of [A, B, C2, A, C2, D]) put(p); }
      const L = Math.hypot(c - a, rc - ra), top = -.02; face(at(a, ra, g(a, ra) + top), at(a, ra + .25, P.WATER - 1), at(c, rc + .25, P.WATER - 1), at(c, rc, g(c, rc) + top), M.stone, { size: [3, 1e3], at: [0, 400 + a], s: .3 });             // the wall along the water
      face(at(a, ra - .32, g(a, ra) + .05), at(a, ra + .06, g(a, ra) + .05), at(c, rc + .06, g(c, rc) + .05), at(c, rc - .32, g(c, rc) + .05), M.slab, { size: [.38, L], s: b.rnd() }); face(at(a, ra + .06, g(a, ra) + .05), at(a, ra + .06, g(a, ra) - .14), at(c, rc + .06, g(c, rc) - .14), at(c, rc + .06, g(c, rc) + .05), M.slab, { size: [.19, L] });
    }
  }
  both((t) => {                                                                  // steps down the hill
    const p = PATH.stairs, cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const total = cum.at(-1), spot = (d) => { let i = 0; while (i < p.length - 2 && cum[i + 1] < d) i++; const u = (d - cum[i]) / (cum[i + 1] - cum[i]); return [mix(p[i][0], p[i + 1][0], u), mix(p[i][1], p[i + 1][1], u)]; };
    for (let d = .3; d < total - .2; d += .62) { const [x, z] = spot(d), [x2, z2] = spot(d + .1), a = Math.atan2(z2 - z, x2 - x), nx = -Math.sin(a), nz = Math.cos(a), w = .95, h = Math.max(P.ground(x - nx * w, z - nz * w), P.ground(x + nx * w, z + nz * w)) - .05, A = t(x - nx * w, z - nz * w), B = t(x + nx * w, z + nz * w); b.beam([A[0], h - .22, A[1]], [B[0], h - .22, B[1]], .44, .5, M.slab); }
  });
}
// ---------- houses by the road, and pines ----------
export function house(b, x, z, w, d, h, a, t, { eaves = .7, rise = 1.5 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), y = P.ground(x, z) - .1, k = (u, v, yy) => { const [X, Z] = t(x + u * c - v * s, z + u * s + v * c); return [X, y + yy, Z]; }, W = w / 2, D = d / 2, e = eaves, R = h + rise;
  b.quad(k(-W, -D, 0), k(W, -D, 0), k(W, -D, h), k(-W, -D, h), M.wall); b.quad(k(W, D, 0), k(-W, D, 0), k(-W, D, h), k(W, D, h), M.wall); b.quad(k(W, -D, 0), k(W, D, 0), k(W, D, h), k(W, -D, h), M.wall); b.quad(k(-W, D, 0), k(-W, -D, 0), k(-W, -D, h), k(-W, D, h), M.wall);
  const lo = h - e * rise / D * .75, X0 = W + .45; for (const g of [1, -1]) { b.quad(k(-X0 * g, -(D + e) * g, lo), k(X0 * g, -(D + e) * g, lo), k(X0 * g, 0, R), k(-X0 * g, 0, R), M.roof); b.quad(k(X0 * g, -(D + e) * g, lo - .1), k(-X0 * g, -(D + e) * g, lo - .1), k(-X0 * g, 0, R - .1), k(X0 * g, 0, R - .1), M.timber); b.tri(k(W * g, -D * g, h), k(W * g, D * g, h), k(W * g, 0, R - .1), M.wall); b.beam(k(-X0 * g, -(D + e) * g, lo - .05), k(X0 * g, -(D + e) * g, lo - .05), .08, .16, M.timber); }
  b.beam(k(-X0 - .1, 0, R + .05), k(X0 + .1, 0, R + .05), .34, .26, M.timber);
}
export function pine(b, x, z, H, t, lean = 0) {                                    // a crooked trunk and flat pads of needles; the pads are cards, see ink.js
  const y0 = P.ground(x, z) - .3, r = b.rnd, pts = []; let px = x, pz = z; const a = r() * 6.28, n = 6; for (let i = 0; i <= n; i++) { const k = i / n; px = x + Math.cos(a) * H * (.13 * Math.sin(k * 5 + a) + lean * k * k); pz = z + Math.sin(a) * H * (.13 * Math.sin(k * 4.3 + a) + lean * k * k); const [X, Z] = t(px, pz); pts.push([X, y0 + H * k, Z]); }
  for (let i = 0; i < n; i++) b.log(pts[i], add(pts[i + 1], sub(pts[i + 1], pts[i]), .04), H * .028 * (1 - i / n * .75) + .02, H * .028 * (1 - (i + 1) / n * .75) + .02, M.bark);
  const pads = []; for (let i = 0; i < 9 + H * .8; i++) { const k = .34 + .66 * Math.sqrt(i / (8 + H * .8)), p = pts[Math.min(n - 1, k * n | 0)], q = pts[Math.min(n, (k * n | 0) + 1)], f = k * n % 1, o = [mix(p[0], q[0], f), mix(p[1], q[1], f), mix(p[2], q[2], f)], g = i * 2.4 + r(), reach = H * (.12 + .26 * (1 - k)) * (k > .97 ? .1 : 1), e = [o[0] + Math.cos(g) * reach, o[1] + H * .02, o[2] + Math.sin(g) * reach]; if (k < .95) b.log(o, e, .05 * H / 9, .03 * H / 9, M.bark); const w = H * (.17 + .14 * (1 - k) + .05 * r()); pads.push([e[0], e[1] + w * .1, e[2], w * 2.1, w * .7, r()]); }
  return pads;
}
export { PINES, HOUSES } from './plan.js';
// ---------- the raft, floating at home; twice, for both banks ----------
export function raft(b, { a, b: e }, t) {
  const ax = [e[0] - a[0], e[1] - a[1]], L = Math.hypot(...ax), u = [ax[0] / L, ax[1] / L], n = [-u[1], u[0]], at = (d, v, y) => { const [x, z] = t(a[0] + u[0] * d + n[0] * v, a[1] + u[1] * d + n[1] * v); return [x, y, z]; };
  for (let i = 0; i < 9; i++) { const v = (i - 4) * .27, h = b.rnd(), d0 = 1.6 * h * (i % 3 ? 1 : .3), d1 = L - 5.2 * b.rnd() * Math.abs(i - 3) / 4, r = .11 + .05 * h; b.log(at(d0, v, P.WATER + .10), at(mix(d0, d1, .55), v + .1 * (h - .5), P.WATER + .12), r, r * .95, M.raft); b.log(at(mix(d0, d1, .5), v + .1 * (h - .5), P.WATER + .16), at(d1, v * .8, P.WATER + .10), r * .95, r * .6, M.raft); }
  for (const d of [1.9, 5.4, 9]) b.log(at(d, -1.2, P.WATER + .28), at(d + .1, 1.2, P.WATER + .28), .06, .05, M.raft);
}
// ---------- the shore opposite, as the print has it: one flat shape. Its tree tops are read off the print where the print shows them. ----------
export function shores(b, scene) {
  b.shoreline = [];
  const F = 1600 * 3.2 / 1.29, R = 58, [, r0] = P.river(0, 0), prof = []; scene.trees.forEach((row, i) => { const dx = (i / 199 * 1599 - 800) / F, z = (R - r0) / (dx * P.M[0] + P.M[1]), [q] = P.river(dx * z, z); prof.push([q, P.EYE + (640 - row) / F * z]); });      // along the river, height
  const known = (q) => { if (q <= prof[0][0] || q >= prof.at(-1)[0]) return null; let i = 0; while (prof[i + 1][0] < q) i++; return mix(prof[i][1], prof[i + 1][1], (q - prof[i][0]) / (prof[i + 1][0] - prof[i][0])); };
  const wild = (q) => -3.2 + 3.4 * Math.sin(q * .023 + 1) + 1.8 * Math.sin(q * .057) + .9 * Math.sin(q * .13 + 2), q0 = prof[0][0], q1 = prof.at(-1)[0], top = (q) => { const k = known(q); if (k !== null) return [k, 0]; const d = q < q0 ? q0 - q : q - q1, t = Math.min(1, d / 25); return [mix(q < q0 ? prof[0][1] : prof.at(-1)[1], wild(q), t), t]; };
  const wall = (p, r, y0, h, l, sd = .5) => { for (let i = 0; i < p.length - 1; i++) { const put = (k, hi) => b.corner([p[k][0], hi ? h[k] + 2.4 : y0, p[k][1]], M.shore, l[k], h[k], 1e3, r[k], [0, 1, 0], sd); for (const [k, hi] of [[i, 0], [i + 1, 0], [i + 1, 1], [i, 0], [i + 1, 1], [i, 1]]) put(k, hi); } };
  for (const side of [1, -1]) {
    const p = [], h = [], r = [], l = []; for (let q = -420; q <= 420; q += q > q0 && q < q1 ? 1 : 3) { const [a, t] = top(q); p.push(P.fromRiver(q * side, (R + Math.max(0, Math.abs(q) - 300) * -.45) * side)); h.push(a); r.push(t); l.push(q + side * 500); } wall(p, r, P.WATER - .2, h, l); for (let i = 0; i < p.length - 1; i++) if (Math.abs(p[i][0]) + Math.abs(p[i][1]) < 420) b.shoreline.push([(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2, h[i], -side * P.M[0], -side * P.M[1], Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1])]);
  }
  for (const side of [1, -1]) { const p = [], h = [], r = [], l = []; for (let q = -440; q <= 440; q += 6) { p.push(P.fromRiver(q * side, (140 + 10 * Math.sin(q * .021 + side) - Math.max(0, Math.abs(q) - 260) * .4) * side)); h.push(1.6 + 3.6 * Math.sin(q * .027 + 2 + side) + 2.2 * Math.sin(q * .061)); r.push(1.6); l.push(q * .7 + side * 1500); } wall(p, r, -10, h, l, .2); }      // woods further inland, for whoever stands on that bank and looks away from the river
  for (const side of [1, -1]) { const p = [], h = [], r = [], l = []; for (let k = -70; k <= 70; k += 4) { p.push(P.fromRiver(side * (372 + 14 * Math.cos(k * .03)), k)); h.push(-4.6 + 1.6 * Math.sin(k * .07 + side)); r.push(1); l.push(k + side * 900); } wall(p, r, P.WATER - .2, h, l, .8); }
}
