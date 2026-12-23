// Bugs 3 and 6: a torn white line round the picture while walking up to it, and the straight edge of the canvas standing in the world just inside the frame.
import { S, p, before, see, placeOf, fresh, size, mark, round } from '../kit.js';

export function stand(w, { x, z, yaw, pitch }) { size(960, 540); if (z < 3.2) before(w, x, z, yaw, pitch); else p.place(w, x * w.D.K, z * w.D.K, yaw, pitch); const y = S.y; fresh(); S.y = y; }
// For every pixel: where on the canvas the painter would have painted what it shows (Q across, R down, in canvas pixels; the canvas is D.W wide).
function onCanvas(w, v) {
  const { D } = w, outside = S.world !== w, K = outside ? 1 : D.K, c = Math.cos(w.pose.yaw), s = Math.sin(w.pose.yaw), n = v.w * v.h, Q = new Float32Array(n).fill(NaN), R = new Float32Array(n);
  for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) {
    const i = y * v.w + x; let X = placeOf(v, x, y, Math.min(v.z[i], 5000)); if (outside) { const a = X[0] - w.pose.x, b = X[2] - w.pose.z; X = [a * c - b * s, X[1] - (w.pose.y || 0), a * s + b * c]; if (X[2] < 3.25) continue; } if (X[2] < .1 * K) continue;
    Q[i] = X[0] / X[2] * D.F + D.W / 2; R[i] = D.HOR - (X[1] - 1.6 * K) / X[2] * D.F;
  }
  return [Q, R];
}
const sidesOf = (v, { W, H }, [Q, R]) => [['left', (i) => -Q[i], R, H, 1, v.h, v.w], ['right', (i) => Q[i] - W, R, H, 1, v.h, v.w], ['top', (i) => -R[i], Q, W, v.w, v.w, v.h], ['bottom', (i) => R[i] - H, Q, W, v.w, v.w, v.h]];

// The canvas cut off straight: line after line of pixels, paint that ends exactly at its edge, next to paint of the same ground or the same bush that begins well beyond it, in another colour.
const HANG = 14, GAP = 25, SAME = .27;                                 // canvas pixels a stroke may stop short of the edge or hang over it | canvas pixels nothing is seen of | how much farther the other side may be and still be the same thing (log)
const REACH = 6, RUN = 48, STRAIGHT = 1.5, CLEAR = .45, CUT = 8;          // screen pixels averaged on each side | screen pixels of edge taken together | how far they may stray from a line (the outline of a real thing strays by 3 or more) | step against its own unevenness | step in colour, of 255
export function cuts(w, at) {
  stand(w, at); const v = see(true), map = onCanvas(w, v), found = [], mean = (i, d) => { const m = [0, 0, 0]; for (let q = 0; q < REACH; q++) for (let k = 0; k < 3; k++) m[k] += v.c[(i + d * q) * 4 + k] / REACH; return m; };
  for (const [side, over, along, end, step, rows, cols] of sidesOf(v, w.D, map)) {
    const row = step === 1 ? v.w : 1, hits = [];
    for (let a = 0; a < rows; a++) for (let b = 2 * REACH; b < cols - 2 * REACH; b++) {
      const i = a * row + b * step, j = i - step, p1 = over(j), p2 = over(i); if (!(p1 < 0 !== p2 < 0) || Number.isNaN(p1 + p2)) continue; const inn = p1 < 0 ? j : i, out = p1 < 0 ? i : j, d = p1 < 0 ? -1 : 1;
      if (over(inn) < -HANG || over(out) < GAP || along[inn] < 0 || along[inn] > end) continue; const s = d * step, [near, on] = [0, REACH].map((q) => { const m = mean(inn + q * s, s), o = mean(out - q * s, -s); return o.map((c, k) => c - m[k]); }); hits[a] = { at: b, far: Math.log(v.z[out] / v.z[inn]), d: near.map((c, k) => c * on[k] > 0 ? Math.sign(c) * Math.min(Math.abs(c), Math.abs(on[k])) : 0) }; break;      // and still there further on: a blade of grass that happens to stand along the edge is no step in colour
    }
    for (let a = 0; a + RUN <= rows; a += RUN / 4) {
      const g = hits.slice(a, a + RUN).filter(Boolean); if (g.length < RUN * .7) continue; const mid = (f) => g.map(f).sort((x, y) => x - y)[g.length >> 1], avg = (f) => g.reduce((t, h) => t + f(h), 0) / g.length, line = mid((h) => h.at);
      const [d, k] = [0, 1, 2].map((k) => [Math.abs(avg((h) => h.d[k])), k]).sort((x, y) => y[0] - x[0])[0], m = avg((h) => h.d[k]), rough = Math.sqrt(avg((h) => (h.at - line) ** 2)), clear = d / Math.sqrt(avg((h) => (h.d[k] - m) ** 2));
      if (Math.abs(mid((h) => h.far)) < SAME) found.push({ d, side, rough, clear, bad: d > CUT && rough < STRAIGHT && clear > CLEAR, box: Array.from({ length: 8 }, (_, q) => step === 1 ? { x: line - 2, y: a + q * 6 } : { x: a + q * 6, y: line - 2 }) });
    }
  }
  return { view: v, found: found.sort((a, b) => b.bad - a.bad || b.d - a.d) };
}

// A band along the edge that looks like neither side of it, and that isn't in the painting.
const BIN = 8, FAR = 96, PARTS = 12, NEAR = [-40, 8], BAND = 32;       // canvas pixels | how far to either side | pieces of each side | where a band can start | step in colour, of 255
const OWN = { murnau: ['left'] };                                      // something in the picture really does stand right along that side: the yellow house at the left end of the street
const canvases = new Map();
function canvasOf(w) { let c = canvases.get(w); if (!c) { const { W, H } = w.D, e = new OffscreenCanvas(W / 2 | 0, H / 2 | 0), x = e.getContext('2d'); x.drawImage(w.thumb, 0, 0, e.width, e.height); canvases.set(w, c = { w: e.width, h: e.height, d: x.getImageData(0, 0, e.width, e.height).data }); } return c; }
export function bands(w, at) {
  stand(w, at); const v = see(true), map = onCanvas(w, v), found = [], N = 2 * FAR / BIN, C = canvasOf(w), [Q, R] = map;
  for (const [side, over, along, end] of sidesOf(v, w.D, map)) {
    if (OWN[w.name]?.includes(side)) continue; const c = new Float64Array(PARTS * N * 6), n = new Float64Array(PARTS * N), e = new Float64Array(PARTS * N);
    for (let i = 0; i < v.w * v.h; i++) { const d = over(i), a = along[i] / end; if (!(d >= -FAR && d < FAR && a >= 0 && a < 1)) continue; const j = (a * PARTS | 0) * N + ((d + FAR) / BIN | 0), o = d < 0 ? ((R[i] / 2 | 0) * C.w + (Q[i] / 2 | 0)) * 4 : -1; n[j]++; e[j] += Math.abs(v.c[i * 4 + 1] - v.c[i * 4 + 5]) + Math.abs(v.c[i * 4 + 1] - (v.c[(i + v.w) * 4 + 1] ?? v.c[i * 4 + 1])) < 4; for (let k = 0; k < 3; k++) { c[j * 6 + k] += v.c[i * 4 + k]; if (o >= 0) c[j * 6 + 3 + k] += C.d[o + k]; } }
    for (let o = 6; o <= N - 8; o++) {
      const s = o * BIN - FAR; if (s < NEAR[0] || s > NEAR[1]) continue; const sum = [0, 0, 0], bare = [0, 0, 0]; let m = 0;
      for (let q = 0; q < PARTS; q++) {
        const take = (a, b, h = 0) => { const r = [0, 0, 0]; let t = 0; for (let j = a; j < b; j++) { const i = q * N + j; t += n[i]; for (let k = 0; k < 3; k++) r[k] += c[i * 6 + h + k]; } return t < 40 ? null : r.map((x) => x / t); };
        const L = take(o - 6, o - 2), M = take(o, o + 2), T = s + 2 * BIN <= 0 ? take(o, o + 2, 3) : null, far = take(o + 4, o + 8); if (!L || !M || !far) continue; m++; [[o - 6, o - 2], [o, o + 2], [o + 4, o + 8]].forEach(([a, b], h) => { let t = 0, u = 0; for (let j = a; j < b; j++) { t += n[q * N + j]; u += e[q * N + j]; } bare[h] += u / t; });
        for (let k = 0; k < 3; k++) { const f = [M[k] - L[k], M[k] - far[k]]; if (T) f.push(M[k] - T[k]); if (f.every((x) => x * f[0] > 0)) sum[k] += Math.sign(f[0]) * Math.min(...f.map(Math.abs)); }
      }
      if (m >= 4) found.push({ d: Math.max(...sum.map((x) => Math.abs(x / m))), side, at: s, m, bare: bare.map((x) => x / m) });
    }
  }
  return { view: v, found: found.sort((a, b) => b.d - a.d) };
}

const pick = (r, a, b) => a + r() * (b - a);
export default {
  says: 'the edge of the canvas never shows: no band along it, and no paint cut off straight, walking up to the frame and just inside it',
  cases(w, r) {
    const H = w.D.hung.HW, c = [{ x: 0, z: .3, yaw: 0, pitch: 0 }, { x: 0, z: .6, yaw: 0, pitch: 0 }, { x: 0, z: 1, yaw: 0, pitch: 0 }, { x: 0, z: 3.43, yaw: -.4, pitch: .1 }, { x: 0, z: 3.43, yaw: .4, pitch: .1 }];
    for (let i = 0; i < 4; i++) { const z = pick(r, .4, 2.9), x = pick(r, -.8, .8) * H; c.push({ x: round(x), z: round(z), yaw: round(Math.atan2(pick(r, -.7, .7) * H - x, 3.2 - z) * .8), pitch: round(pick(r, -.2, .2)) }); }
    for (let i = 0; i < 4; i++) { const s = r() < .5 ? -1 : 1; c.push({ x: round(pick(r, -.1, .5) * -s), z: round(pick(r, 3.3, 5)), yaw: round(s * pick(r, .3, .9)), pitch: round(pick(r, -.1, .25)) }); }
    return c;
  },
  check(w, at) {
    if (at.z < 3.2) { const { view, found: [b] } = bands(w, at); return b && b.d > BAND ? { what: `a band along the ${b.side} of the canvas, ${b.at} to ${b.at + 2 * BIN} canvas pixels from its edge, that looks like neither side of it: ${b.d.toFixed(0)} of 255 (at most ${BAND})`, view } : null; }
    const { view, found: [c] } = cuts(w, at); return c?.bad ? { what: `the ${c.side} edge of the canvas stands in the picture as a straight line: a step of ${c.d.toFixed(0)} of 255 along ${RUN} pixels (at most ${CUT})`, view: mark(view, c.box, 5) } : null;
  },
  simpler: (c) => [{ ...c, pitch: 0 }, { ...c, x: 0 }, ...[1, 2].flatMap((n) => ['x', 'z', 'yaw', 'pitch'].map((k) => ({ ...c, [k]: round(c[k], n - 1 + (k === 'z' ? 0 : 1)) })))],
};
