// Bugs 14 and 15: leaves right in front of your eyes turned into big blurred slabs, and so did the straw when you stood against a stack.
import { p, S, probe, view, fresh, see, size, round, rand, mark, placeOf, eyeHeight } from '../kit.js';

const LIMIT = .7, NEAR = 3;                                                                     // of the view (as wide and high as what lies within 45 degrees is 4) | metres
// Marks that are meant to be large and soft or flat, and are drawn as such: mist, rain, the thin second coat of paint in the train, the patches of flat colour of a print.
const SOFT = { train: ['ground', 'veil', 'rain'], rocket: ['veils'], shower: ['pads', 'rain'], jungle: ['rain'] };
// Things that are only painted to be seen from further off, so that the world promises to keep you away from them: metres, and where they stand.
const OFF = { stacks: { least: 1, of: 'the straw', at: (w) => w.def.state_.map(([x, z, r]) => [x, z, r]) } };
// Wander about as a visitor would, for some metres. Whoever walks into something tries along it, and stays standing against it in the end.
function wander(w, c) {
  const { K, ZC } = w.D, r = rand(c.seed); p.place(w, 0, ZC + .5 * K); let a = (r() - .5) * 2, dull = 0;
  for (let i = 0; i < c.far / .15; i++) { const x = S.x, z = S.z; p.walk(Math.sin(a) * .15 * K, Math.cos(a) * .15 * K); if (S.world !== w) { p.place(w, x, z); a += 2; } else if (Math.hypot(S.x - x, S.z - z) < .05 * K) { if (i > c.far / .3) break; if (++dull > 3) { a += (r() - .5) * 3; dull = 0; } } S.y = eyeHeight(); } return a;
}
export default {
  says: 'nothing turns into a big blurred slab before your eyes: brush marks that face you stay small, however close you get, and what is only painted for further off keeps you off',
  cases: (w, r) => [...Array.from({ length: 16 }, () => ({ seed: r() * 1e6 | 0, far: round(3 + r() * 30, 1) })), ...(OFF[w.name] ? Array.from({ length: 6 }, () => ({ to: r() * 100 | 0, a: round(r() * 6.28), seed: 0 })) : [])],
  check(w, c) {
    size(960, 540); fresh(20);
    if (c.to !== undefined) {                                          // walk straight at it from ten metres off
      const { least, of, at } = OFF[w.name], l = at(w), [x, z] = l[c.to % l.length]; p.place(w, x + Math.sin(c.a) * 10, z + Math.cos(c.a) * 10, c.a + Math.PI, 0); for (let i = 0; i < 100; i++) { p.walk(-Math.sin(c.a) * .12, -Math.cos(c.a) * .12); S.y = eyeHeight(); }
      S.yaw = Math.atan2(x - S.x, z - S.z); S.pitch = -.2; const v = see(true), i = (v.h >> 1) * v.w + (v.w >> 1), X = placeOf(v, v.w >> 1, v.h >> 1), mine = l.some(([a, b, r]) => Math.hypot(X[0] - a, X[2] - b) < r + .3); return mine && v.z[i] < least ? { what: `you can walk up to ${v.z[i].toFixed(2)} m from ${of} (at least ${least})`, view: v } : null;
    }
    const a = wander(w, c), soft = SOFT[w.name] ?? []; let worst = { size: 0 };
    for (const turn of c.turn === undefined ? [0, 1.57, 3.14, 4.71] : [c.turn]) {
      S.yaw = a + turn; S.pitch = -.1; const fx = 1 / Math.min(Math.tan(.7), Math.tan(.47) * view.width / view.height), fy = fx * view.width / view.height, names = new Map(Object.entries(w.P).map(([k, o]) => [o?.p, k]));
      probe.marks = (prog, n, d) => {
        const name = names.get(prog), g = probe.gl; if (!name || soft.includes(name) || g.getParameter(g.VIEWPORT)[2] !== view.width) return;                                                // not a mirror or another world
        for (let i = 0; i < n; i++) {
          const o = i * 16, z = d[o + 3]; if (!(z > .05 && z < NEAR && Math.abs(d[o + 7] / z - 1) < 1e-4 && Math.abs(d[o + 11] / z - 1) < 1e-4)) continue;                                    // a mark that faces you is equally far away at all its corners; walls and ground are not
          const X = [d[o] / z, d[o + 4] / z, d[o + 8] / z, d[o + 12] / z], Y = [d[o + 1] / z, d[o + 5] / z, d[o + 9] / z, d[o + 13] / z]; if (Math.min(...X) > 1 || Math.max(...X) < -1 || Math.min(...Y) > 1 || Math.max(...Y) < -1) continue;
          // a thin line that runs on beyond the view is no slab: at most 2 of its length count
          const long = Math.hypot((X[1] - X[0]) / fx, (Y[1] - Y[0]) / fy), area = Math.min(1, 2 / long) * Math.abs((X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0])) / fx / fy; if (area > worst.size) worst = { size: area, z, name, turn, x: (Math.max(-1, Math.min(...X)) * .5 + .5) * view.width | 0, y: (Math.max(-1, Math.min(...Y)) * .5 + .5) * view.height | 0 };
        }
      };
      try { p.render(); } finally { probe.marks = null; }
    }
    w.mark = Math.max(w.mark ?? 0, worst.size); if (worst.size <= LIMIT) return null;
    S.yaw = a + worst.turn; return { what: `a brush mark (${worst.name}) ${worst.z.toFixed(2)} m from your eyes covers ${worst.size.toFixed(2)} of the view (at most ${LIMIT}), at (${S.x.toFixed(1)}, ${S.z.toFixed(1)})`, view: mark(see(), [worst], 40) };
  },
  simpler: (c) => (c.far ? [{ ...c, far: round(c.far / 2, 1) }, { ...c, far: round(c.far * .8, 1) }] : []),
  note: (w) => `${w.mark.toFixed(2)} of ${LIMIT}`,
};
