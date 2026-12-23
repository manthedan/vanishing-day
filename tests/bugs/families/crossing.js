// Bugs 2, 3 and 6: things that are only there, or only missing, on one side of the frame.
import { S, p, before, see, patches, fresh, size, mark, round } from '../kit.js';

export const STEP = .001;                                              // hall metres before and beyond the canvas: so little that nothing may have shifted
// The same eye, a hand's breadth before the canvas and just as far beyond it.
export function pair(w, { x, yaw, pitch }) {
  size(960, 540); before(w, x, 3.2 - STEP, yaw, pitch); const y = S.y; fresh(); S.y = y; const out = see(true);
  const K = w.D.K; p.place(w, x * K, (3.2 + STEP) * K, yaw, pitch); S.y = (y - (w.pose.y || 0)) * K; const Y = S.y; fresh(); S.y = Y; const inn = see(true), near = .6, side = (i, x, y) => { const a = ((x + .5) / inn.w * 2 - 1) / inn.foc[0], b = ((y + .5) / inn.h * 2 - 1) / inn.foc[1]; return (inn.r[2] * a + inn.u[2] * b + inn.f[2]) / Math.hypot(a, b, 1) < .15; };
  return { out, inn, bad: patches(out, inn, { r: 2, skip: (i, x, y) => out.z[i] < near || inn.z[i] < near * K || side(i, x, y) }) };   // (the frame itself is within arm's reach, and right along the canvas you see its edge)
}
const pick = (r, a, b) => a + r() * (b - a), LIMIT = 45;              // a step in colour, of 255, over a patch of 70 by 70 pixels
export default {
  says: 'stepping over the frame changes nothing: the last picture outside and the first inside are the same',
  cases(w, r) { const H = w.D.hung.HW * .8, c = [{ x: 0, yaw: 0, pitch: 0 }]; for (const s of [-1, 1]) for (let i = 0; i < 2; i++) c.push({ x: round(pick(r, -H, H)), yaw: round(s * pick(r, .3, .8)), pitch: round(pick(r, -.2, .3)) }); return c; },
  check(w, at) { const { inn, bad } = pair(w, at), [b] = bad; return !b || b.d <= LIMIT ? null : { what: `at (${b.x}, ${inn.h - b.y}) of the picture, the colour jumps by ${b.d.toFixed(0)} of 255 at the frame (at most ${LIMIT})`, view: mark(inn, bad.filter((q) => q.d > LIMIT).slice(0, 80)) }; },
  simpler: (c) => [{ ...c, x: 0 }, { ...c, pitch: 0 }, { ...c, yaw: 0 }, { ...c, x: round(c.x, 1), yaw: round(c.yaw, 1), pitch: round(c.pitch, 1) }],
};
