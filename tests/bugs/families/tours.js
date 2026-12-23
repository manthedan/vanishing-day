// Bugs 8 and 9: guided walks that jumped, snagged on something solid, or ended somewhere else than their last key.
import { p, S, root, outward, move, startTour, stopTour, tourAt, toHall, fromHall, round } from '../kit.js';

const FAST = 3.05, OFF = .5, END = .2, pick = (r, a, b) => a + r() * (b - a);     // metres a second | metres off the path | metres from the last key (all as measured in the hall)
export default {
  says: `no guided walk goes faster than ${FAST} m/s, snags on anything, or ends elsewhere than at its last key, from wherever it was started`,
  // The fifth and sixth start with a bench in between. from: where before the picture the visitor stood when they pressed the button (which takes the picture they face, up to 9.5 m off), and turn: how far they looked away from it. None: started from inside, which begins at the picture itself.
  cases(w, r) { const c = [{ fps: 30 }]; if (w.parent === root) { c.push({ fps: 30, from: [0, 1.2], turn: 0 }, { fps: 30, from: [0, -5.5], turn: 0 }, { fps: 30, from: [-4, -3], turn: 0 }, { fps: 30, from: [4, -3], turn: 0 }); for (let i = 0; i < 6; i++) c.push({ fps: r() < .5 ? 60 : 20, from: [round(pick(r, -4, 4), 2), round(pick(r, -6, 1.6), 2)], turn: round(pick(r, -1.4, 1.4), 2) }); } return c; },
  check(w, { fps, from, turn = 0 }) {
    const keys = p.tourOf(w), last = keys.at(-1), dt = 1 / fps; for (const [i, k] of keys.entries()) { if (!k.slice(0, 5).every(Number.isFinite) || !k[5]) return { what: `key ${i} is broken: ${JSON.stringify(k.slice(0, 5))}` }; if (i && k[0] <= keys[i - 1][0]) return { what: `key ${i} comes at ${k[0]} s, not after key ${i - 1} at ${keys[i - 1][0]} s` }; }
    if (from) { const q = outward(w.pose, [from[0], 0, from[1]]); p.place(root, q[0], q[2], w.pose.yaw + Math.atan2(-from[0], 3.2 - from[1]) + turn, 0); p.walk(0, 0); }
    startTour(w, { lead: !!from }); const T = S.tour; let n = 0, fast = { m: 0 }, off = { d: 0 }, x = S.x, z = S.z, v = S.world;
    try {
      while (S.tour) {
        if (++n > (T.length + 60) * fps) return { what: `still going ${(n / fps).toFixed(0)} s after it began; it should take ${T.length.toFixed(0)}` };
        move(dt, { x: 0, z: 0, turn: 0 }); const K = S.world.D?.K ?? 1, at = `at ${(n / fps).toFixed(1)} s, in ${S.world.name ?? 'the hall'} (${S.x.toFixed(1)}, ${S.z.toFixed(1)})`;
        if (S.world === v) { const m = Math.hypot(S.x - x, S.z - z) / K / dt; if (m > (fast.m)) fast = { m, at }; } [x, z, v] = [S.x, S.z, S.world];
        const q = tourAt(T.keys, T.t), [a, b] = fromHall(S.world, q[0], q[1]), d = Math.hypot(a - S.x, b - S.z) / K; if (d > (off.d)) off = { d, at };
      }
    } finally { stopTour(); }
    const wrong = []; if (fast.m > FAST) wrong.push(`${fast.m.toFixed(1)} m/s ${fast.at} (at most ${FAST})`); if (off.d > OFF) wrong.push(`${off.d.toFixed(1)} m off its path ${off.at} (at most ${OFF})`);
    const [hx, hz] = toHall(S.world, S.x, S.z), d = Math.hypot(hx - last[1], hz - last[2]); if (d > END || S.world !== last[5]) wrong.push(`it ends in ${S.world.name ?? 'the hall'}, ${d.toFixed(2)} m from its last key in ${last[5].name}`);
    return wrong.length ? { what: wrong.join('\n') } : null;
  },
  simpler: (c) => c.from ? [{ fps: c.fps }, { ...c, turn: 0 }, { ...c, from: [0, c.from[1]] }, { ...c, from: c.from.map((x) => round(x, 0)) }, { ...c, fps: 30 }] : [],
};
