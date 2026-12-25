// Bug 23: from the end of the path in the wheatfield, the slope behind the frame was further away than any stroke was laid, and stood there as a flat strip of one colour under the sky.
import { p, S, fresh, see, size, round, mark } from '../kit.js';

const CELL = 4, NEAR = 40, FLAT = 5, LIMIT = .3;                                         // pixels, metres, how little the colour changes in a cell (of 255), share of the picture's width
// Rows of cells that show something far off but no brush marks, longest first. One painted cell in between doesn't end a row: a bird, a post.
export function strips(v) {
  const W = v.w / CELL | 0, H = v.h / CELL | 0, out = [];
  for (let y = 0; y < H; y++) for (let x = 0, from = -1, last = -9; x <= W; x++) {
    let flat = x < W; if (flat) { const lo = [255, 255, 255], hi = [0, 0, 0]; for (let b = 0; b < CELL && flat; b++) for (let a = 0; a < CELL; a++) { const i = (y * CELL + b) * v.w + x * CELL + a; if (v.z[i] > 1e8 || v.z[i] < NEAR) { flat = false; break; } for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v.c[i * 4 + k]); hi[k] = Math.max(hi[k], v.c[i * 4 + k]); } } flat &&= hi.every((h, k) => h - lo[k] <= FLAT); }
    if (flat) { if (x - last > 2) from = x; last = x; }
    if ((!flat && x - last === 2 || x === W) && last > from) { out.push({ long: (last - from + 1) / W, line: Array.from({ length: last - from + 1 }, (_, i) => ({ x: (from + i) * CELL, y: y * CELL })) }); if (x === W) break; }
  }
  return out.sort((a, b) => b.long - a.long);
}
export default {
  says: 'there is no bare strip on the horizon: wherever you walk to, and whichever way you look from there, the far ground has brush marks',
  cases: (w, r) => Array.from({ length: 12 }, (_, i) => ({ walk: round(i % 3 * 35 + r() * 20), head: round((r() - .5) * 2.4), yaw: round(i % 2 ? 3.14 + (r() - .5) : r() * 6.28) })),
  check(w, { walk, head, yaw }) {
    size(960, 540); fresh(20); const { ZC, K } = w.D; p.place(w, 0, ZC + 2 * K, 0, 0); for (let i = 0; i < walk * 4; i++) p.walk(Math.sin(head) * .25, Math.cos(head) * .25); if (S.world !== w) return null; p.place(w, S.x, S.z, yaw, 0); p.walk(0, 0);
    const v = see(true), [bad] = strips(v), long = bad?.long ?? 0; w.bare = Math.max(w.bare ?? 0, long);
    return long > LIMIT ? { what: `a strip without a brush mark across ${(long * 100).toFixed(0)}% of the picture, seen from ${S.x.toFixed(0)}, ${S.z.toFixed(0)} (at most ${LIMIT * 100}%)`, view: mark(v, bad.line, CELL) } : null;
  },
  simpler: (c) => [{ ...c, head: 0 }, { ...c, yaw: 3.14 }],
  note: (w) => `${((w.bare ?? 0) * 100).toFixed(0)}% of ${LIMIT * 100}%`,
};
