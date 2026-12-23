// Bugs 2, 3 and 6: things that are only there, or only missing, on one side of the frame.
import { S, p, before, see, patches, fresh, size, mark, round } from '../kit.js';

export const STEP = .001;                                              // hall metres before and beyond the canvas: so little that nothing may have shifted
// A hair of time passes as well: a world that is only posed for a picture may show at once what a visitor sees come up slowly (the storm in ejiri).
const anew = (w) => { fresh(); w.step(1e-6, null); };
// The same eye, a hand's breadth before the canvas and just as far beyond it.
export function pair(w, { x, yaw, pitch }) {
  size(960, 540); before(w, x, 3.2 - STEP, yaw, pitch); const y = S.y; anew(w); S.y = y; const out = see(true);
  const K = w.D.K; p.place(w, x * K, (3.2 + STEP) * K, yaw, pitch); S.y = (y - (w.pose.y || 0)) * K; const Y = S.y; anew(w); S.y = Y; const inn = see(true), near = .6, side = (i, x, y) => { const a = ((x + .5) / inn.w * 2 - 1) / inn.foc[0], b = ((y + .5) / inn.h * 2 - 1) / inn.foc[1]; return (inn.r[2] * a + inn.u[2] * b + inn.f[2]) / Math.hypot(a, b, 1) < .15; };
  const skip = (i, x, y) => out.z[i] < near || inn.z[i] < near * K || side(i, x, y);
  const big = patches(out, inn, { r: 2, skip }).map((b) => ({ ...b, over: b.d / LIMIT })), small = patches(out, inn, { skip }).map((b) => ({ ...b, over: b.d / (8 + b.rest) / STANDS_OUT }));
  return { out, inn, bad: [...big, ...small].sort((a, b) => b.over - a.over) };   // (the frame itself is within arm's reach, and right along the canvas you see its edge)
}
const pick = (r, a, b) => a + r() * (b - a), LIMIT = 45, STANDS_OUT = 1.7;     // a step in colour, of 255, over a patch of 70 by 70 pixels | the same over 42 by 42, but against how restless the picture is there: a small dark figure on a smooth beach counts, the same step among leaves doesn't
export default {
  says: 'stepping over the frame changes nothing: the last picture outside and the first inside are the same',
  cases(w, r) { const H = w.D.hung.HW * .8, c = [{ x: 0, yaw: 0, pitch: 0 }]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) c.push({ x: round(pick(r, -H, H)), yaw: round(s * pick(r, .3, .8)), pitch: round(pick(r, -.2, .3)) }); return c; },
  check(w, at) { const { inn, bad } = pair(w, at), [b] = bad; return !b || b.over <= 1 ? null : { what: `at (${b.x}, ${inn.h - b.y}) of the picture, the colour jumps by ${b.d.toFixed(0)} of 255 at the frame, where the picture itself is ${b.rest.toFixed(0)} restless (${b.over.toFixed(1)} times what is allowed)`, view: mark(inn, bad.filter((q) => q.over > 1).slice(0, 80)) }; },
  simpler: (c) => [{ ...c, x: 0 }, { ...c, pitch: 0 }, { ...c, yaw: 0 }, { ...c, x: round(c.x, 1), yaw: round(c.yaw, 1), pitch: round(c.pitch, 1) }],
};
