// Bug 4: a dark strip of water that belonged to the foreground ran on to the horizon without fading, and stood there like a cliff.
import { p, S, root, fresh, see, size, round, mark, placeOf } from '../kit.js';

const CELL = 8, LONG = 11, APART = 2, NEAR = 30, FAR = 400, LIMIT = 100;                 // pixels, cells, cells, metres, metres; for the limit see `bad` below
// Does the visitor see this place through the frame, in the world outside?
const outside = (w, pos, X) => { const { ZC, HW, YB, YT, K } = w.D; if (X[2] > ZC || pos[2] < ZC) return X[2] < ZC && pos[2] < ZC; const t = (pos[2] - ZC) / (pos[2] - X[2]), x = pos[0] + (X[0] - pos[0]) * t, y = pos[1] + (X[1] - pos[1]) * t; return Math.abs(x) < HW + .3 * K && y > YB - .3 * K && y < YT + .3 * K; };
// Long straight steps of colour in the middle of one level sheet of ground or water, more than NEAR metres away. The picture is averaged in cells, so that strokes don't count, and shores don't either: there the land stands higher than the water.
// bad: how strong the step is (of 255) times how far it runs into the distance (the logarithm of its far end's distance over its near end's). A shadow or a ripple lies across the view and scores little; the edge of something that never fades runs to the horizon.
// Measured over 36 views of every world: at most 69, and most worlds have no such step at all. The river that ran on scored 143 to 226 in 6 of them.
export function steps(w, v) {
  const W = v.w / CELL | 0, H = v.h / CELL | 0, c = new Float32Array(W * H * 3), far = new Array(W * H).fill(null);                      // far: the place a cell shows, or null where it can't be used
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let lo = 1e9, hi = 0, s = 0; const j = y * W + x; for (let b = 0; b < CELL; b++) for (let a = 0; a < CELL; a++) { const i = (y * CELL + b) * v.w + x * CELL + a, z = v.z[i]; lo = Math.min(lo, z); hi = Math.max(hi, z); s += 1 / z; for (let k = 0; k < 3; k++) c[j * 3 + k] += v.c[i * 4 + k] / CELL / CELL; }
    if (lo > NEAR && hi < FAR && hi < lo * 1.6) { const X = placeOf(v, (x + .5) * CELL - .5, (y + .5) * CELL - .5, CELL * CELL / s); if (!outside(w, v.pos, X)) far[j] = X; }
  }
  const level = (a, b) => Math.abs(a[1] - b[1]) < .4 + .02 * Math.hypot(a[0] - b[0], a[2] - b[2]);
  const out = []; for (let d = 0; d < 12; d++) {
    const a = d * Math.PI / 12, tx = Math.cos(a), ty = Math.sin(a), nx = -ty * APART, ny = tx * APART;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!far[y * W + x]) continue; const s = [0, 0, 0]; let n = 0; const all = [];
      for (let i = 0; i < LONG; i++) {
        const px = x + tx * i, py = y + ty * i, m = Math.round(py) * W + Math.round(px), ax = Math.round(px + nx), ay = Math.round(py + ny), bx = Math.round(px - nx), by = Math.round(py - ny); if (Math.min(ax, bx, ay, by, px, py) < 0 || Math.max(ax, bx, px) > W - 1 || Math.max(ay, by, py) > H - 1) break;
        const A = ay * W + ax, B = by * W + bx; if (!far[A] || !far[B] || !far[m] || !level(far[A], far[B]) || !level(far[A], far[m])) break; n++; const q = [0, 1, 2].map((k) => c[A * 3 + k] - c[B * 3 + k]); all.push(q); for (let k = 0; k < 3; k++) s[k] += q[k] / LONG;
      }
      if (n < LONG) continue; const k = [0, 1, 2].reduce((a, b) => Math.abs(s[b]) > Math.abs(s[a]) ? b : a), size = Math.abs(s[k]), least = Math.min(...all.map((q) => q[k] * Math.sign(s[k]))); if (least < size * .5) continue;                          // all along it, not just here and there
      const z = [0, LONG - 1].map((i) => v.z[(Math.round(y + ty * i) * CELL + CELL / 2) * v.w + Math.round(x + tx * i) * CELL + CELL / 2]).sort((a, b) => a - b); out.push({ bad: size * Math.log(z[1] / z[0]), size, z, line: Array.from({ length: LONG }, (_, i) => ({ x: Math.round(x + tx * i) * CELL, y: Math.round(y + ty * i) * CELL })) });
    }
  }
  return out.sort((a, b) => b.bad - a.bad);
}
export default {
  says: 'nothing far away ends in a straight edge: no long straight step of colour runs off into the distance over water or ground',
  cases: (w, r) => Array.from({ length: 14 }, () => ({ x: round((r() - .5) * 10 * w.D.K), z: round(w.D.ZC + (1 + r() * 9) * w.D.K), yaw: round(r() * 6.28), pitch: round(-r() * .15) })),
  check(w, { x, z, yaw, pitch }) {
    size(960, 540); fresh(20); p.place(w, x, z, yaw, pitch); p.walk(0, 0); const v = see(true), [bad] = steps(w, v); w.step1 = Math.max(w.step1 ?? 0, bad?.bad ?? 0);
    return bad?.bad > LIMIT ? { what: `a straight step of ${bad.size.toFixed(0)} of 255 runs from ${bad.z[0].toFixed(0)} to ${bad.z[1].toFixed(0)} m away (${bad.bad.toFixed(0)}, at most ${LIMIT})`, view: mark(v, bad.line, CELL) } : null;
  },
  simpler: (c) => [{ ...c, pitch: 0 }, { ...c, x: 0 }],
  note: (w) => `${w.step1.toFixed(0)} of ${LIMIT}`,
};
