// Bugs 18 and 19: strokes hanging at the same distance took turns in lying on top, and a colour picked at random was picked again for every picture. So a hair's turn of the head made the sky and the lawn flicker.
import { p, S, fresh, see, size, round, mark } from '../kit.js';

const STEPS = 14, TURN = 1e-4, JUMP = 24, LIMIT = 15;                  // pictures, radians between them, how much a colour must change to count, pixels in 10000 that may
const MEASURES = [(c, j) => (c[j] * 3 + c[j + 1] * 6 + c[j + 2]) / 10 | 0, (c, j) => c[j] - c[j + 2]];                    // how light, how warm
// How often each pixel turns round by more than JUMP. Something that moves across a pixel makes it go up and down once; more than that is flicker.
export function flicker(w, { x, z, yaw, pitch }) {
  size(960, 540); fresh(20); p.place(w, x, z, yaw, pitch); const v = see(), n = v.w * v.h, state = MEASURES.map((of) => { const lo = Int16Array.from({ length: n }, (_, j) => of(v.c, j * 4)); return { of, lo, hi: lo.slice(), dir: new Int8Array(n), turns: new Uint8Array(n) }; });
  for (let i = 1; i <= STEPS; i++) {
    S.yaw = yaw + i * TURN; const { c } = see();
    for (const { of, lo, hi, dir, turns } of state) for (let j = 0; j < n; j++) { const q = of(c, j * 4); if (dir[j] >= 0) { if (q > hi[j]) hi[j] = q; if (hi[j] - q > JUMP) { if (dir[j]) turns[j]++; dir[j] = -1; lo[j] = q; } } if (dir[j] <= 0) { if (q < lo[j]) lo[j] = q; if (q - lo[j] > JUMP) { if (dir[j]) turns[j]++; dir[j] = 1; hi[j] = q; } } }
  }
  // Alone or in a thin row: the stair of an edge. In a clump (5 of the 9 pixels around): a stroke.
  const hit = new Uint8Array(n), at = []; for (const { turns } of state) for (let y = 1; y < v.h - 1; y++) for (let x = 1; x < v.w - 1; x++) { const j = y * v.w + x; if (turns[j] < 2) continue; let k = 0; for (const a of [-v.w, 0, v.w]) for (const b of [-1, 0, 1]) k += turns[j + a + b] >= 2; if (k >= 5 && !hit[j]) { hit[j] = 1; at.push({ x, y }); } }
  return { per: at.length / n * 1e4, at, view: v };
}
export default {
  says: 'turning your head by a hair makes nothing flicker, not in the sky and not on the ground',
  cases: (w, r) => [{ x: 0, z: 4, yaw: 0, pitch: .3 }, { x: 0, z: 3, yaw: 0, pitch: -.5 }, { x: round((r() - .5) * 6), z: round(1 + r() * 6), yaw: round(r() * 6.28), pitch: round(r() * .8 - .2) }].map((c) => ({ ...c, x: round(c.x * w.D.K), z: round(w.D.ZC + c.z * w.D.K) })),
  check(w, c) {
    const { per, at, view } = flicker(w, c); w.flickers = Math.max(w.flickers ?? 0, per);
    return per > LIMIT ? { what: `${per.toFixed(1)} of every 10000 pixels flicker while the head turns by ${STEPS * TURN} rad (at most ${LIMIT})`, view: mark(view, at.slice(0, 300), 4) } : null;
  },
  simpler: (c) => [{ ...c, pitch: 0 }, { ...c, yaw: 0 }, { ...c, x: 0 }],
  note: (w) => `${w.flickers.toFixed(1)} in 10000`,
};
