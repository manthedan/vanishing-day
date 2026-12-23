// Over the frame and back: the hall's map and a world's own must be the same place, whichever way you come, how fast, and in how long steps.
import { p, S, root, inward, outward, toHall, fromHall, round, rand, eyeHeight } from '/_bugs/kit.js';
import { turnIn, turnOut } from '/engine/gl.js';

const off = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i]))), at = () => `${S.world.name ?? 'the hall'} (${S.x.toFixed(3)}, ${S.z.toFixed(3)})`, STRIDE = .23;       // the longest step there is, in hall metres: 4.6 m/s for a twentieth of a second
const kept = (w, x, z) => { if (w.keep) [x, z] = w.keep(x, z); return w.def.walk?.(x, z, S, w) ?? [x, z]; }, whole = new Map();                  // whole: how many times nothing stood in the way, so that everything could be compared
const is = () => [S.x, S.y, S.z, S.vx, S.vz, S.yaw];
export default {
  says: 'going in over the frame and straight back out puts you where you were, looking and moving the same way, at any angle, speed and length of step; the maps of hall and world agree',
  cases: (w, r, all) => Array.from({ length: all ? 3000 : 250 }, () => ({ x: round((r() * 2 - 1) * .99, 3), a: round((r() - .5) * 2.8, 3), step: round(.004 + r() * STRIDE, 3), on: round(r(), 3), yaw: round(r() * 12 - 6, 2), seed: r() * 1e6 | 0 })),
  // x: where in the frame, -1 to 1; a: which way, 0 = straight in; step: how far; on: how much of it lies before the frame; yaw: which way you look
  check(w, { x, a, step, on, yaw, seed }) {
    const r = rand(seed), v = [r() * 90 - 45, r() * 4, r() * 90 - 45], K = w.D.K;
    for (const [n, f, g] of [['in and out', inward, outward], ['out and in', outward, inward], ['turned in and out', turnIn, turnOut]]) { const e = off(g(w.pose, f(w.pose, v)), v); if (e > 1e-9) return { what: `${n}: a place moves by ${e}` }; }
    { const [a, b, c] = toHall(w, v[0], v[2], yaw), q = fromHall(w, a, b, c), e = off(q, [v[0], v[2], yaw]); if (e > 1e-8) return { what: `from ${w.name} to the hall's map and back: off by ${e}` }; }
    const half = w.D.hung.HW - .1, dx = Math.sin(a) * step, dz = Math.cos(a) * step, from = [x * half - dx * on, 0, 3.2 - dz * on]; if (Math.abs(from[0] + dx * on) >= half || on < .01 || on > .99) return null;      // the middle of the step's way is over the frame
    const q = outward(w.pose, from), u = turnOut(w.pose, [dx, 0, dz]); w.reset(); p.place(w.parent, q[0], q[2], yaw, .1); Object.assign(S, { vx: u[0] * 20, vz: u[2] * 20 }); const was = is(), led = kept(w.parent, q[0] + u[0], q[2] + u[2]); if (off(led, [q[0] + u[0], q[2] + u[2]]) > 1e-9) return null; p.walk(u[0], u[2]);        // led: a wall may turn the step aside; then there is nothing to compare
    if (S.world !== w) return w.parent === root || S.x !== q[0] || S.z !== q[2] ? { what: `a step of ${step} m over the frame leads to ${at()}` } : null;
    const inn = [S.x - (from[0] + dx) * K, S.z - (from[2] + dz) * K]; if (off(inn, [0, 0]) > 1e-9 * K) return { what: `a step of ${step} m over the frame ends ${Math.hypot(...inn).toFixed(4)} m beside where it led` };
    const speed = Math.hypot(S.vx, S.vz) / K / 20; if (Math.abs(speed - step) > 1e-9) return { what: `inside you move ${speed / step} times as fast` }; if (!is().every(Number.isFinite)) return { what: `after stepping in: ${is()}` };
    const to = [S.x - S.vx / 20, S.z - S.vz / 20], free = off(kept(w, ...to), to) < 1e-9; p.walk(-S.vx / 20, -S.vz / 20); if (S.world !== w.parent) return { what: `the same step back doesn't lead out: you stand in ${at()}, ${((S.z / K) - 3.2).toFixed(3)} m behind the frame` };
    if (!free) return null; whole.set(w, (whole.get(w) ?? 0) + 1); const e = off(is(), was); return e > 1e-7 ? { what: `in and back out again: x, y, z, speed and direction were ${was.map((q) => q.toFixed(4))} and are ${is().map((q) => q.toFixed(4))}` } : null;
  },
  note: (w) => `${whole.get(w) ?? 0} of them the whole way`,
  simpler: (c) => [{ ...c, a: 0 }, { ...c, yaw: 0 }, { ...c, x: 0 }, { ...c, on: .5 }, { ...c, step: .1 }].filter((d) => JSON.stringify(d) !== JSON.stringify(c)),
};
