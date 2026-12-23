// A slow machine takes long steps. Whatever stops you on the way must stop you then as well.
import { p, S, move, round, rand } from '/_bugs/kit.js';

const FAST = { x: 0, z: 1, turn: 0, fast: true }, SHORT = [3, 6, 12, 24];      // the same time in as many frames: 60, 120, 240 and 480 a second
export default {
  says: 'a frame that took long carries nobody through a wall, a person or a tree that would have stopped them in short frames, and leaves no place that is not a number',
  cases: (w, r, all) => [...w.name === 'winter' ? [{ seed: 296869, trips: 5 }] : [], ...Array.from({ length: all ? 200 : 4 }, () => ({ seed: r() * 1e6 | 0, trips: 5 }))],      // winter: two trunks a hand's breadth apart, which steps of 3 cm got between and shorter ones didn't
  // Wander about from the entrance, and every third step try one long frame at a run, in any direction, against the same way in short ones.
  check(w, { seed, trips }) {
    const r = rand(seed), K = w.D.K, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); w.reset(); let n = 0;
    const run = ([x, z], a, k) => { Object.assign(S, { world: w, x, z, yaw: a, tour: null }); const v = 4.6 * Math.max(1, w.eye(x, z) / 1.6); S.vx = Math.sin(a) * v; S.vz = Math.cos(a) * v; for (let i = 0; i < k; i++) { move(.05 / k, FAST); if (S.world !== w) return null; } return [S.x, S.z]; };
    for (let trip = 0; trip < trips; trip++) {
      p.place(w, 0, w.D.ZC + .5 * K); let a = r() * 6.2832; for (let i = 0; i < 500; i++) {
        S.vx = S.vz = 0; p.walk(Math.sin(a) * .1 * K, Math.cos(a) * .1 * K); if (S.world !== w) break; a += (r() - .5) * .5; if (r() < .02) a = r() * 6.2832; if (i % 3) continue; const b = r() * 6.2832; n++;
        const P = [S.x, S.z], L = .23 * Math.max(1, w.eye(...P) / 1.6), Q = run(P, b, 1), Fs = Q && SHORT.map((k) => run(P, b, k)), F = Fs?.[3]; if (Q && !Q.every(Number.isFinite)) return { what: `try ${n - 1}: from (${P}) to (${Q})` };
        if (Q && d(Q, P) > .8 * L && Fs.every((F) => F && d(F, P) < .6 * L && d(Q, F) > .5 * L)) { const B = run(Q, b + Math.PI, 24); if (B && d(B, P) > .5 * L) return { what: `try ${n - 1}: one long frame carries you ${d(Q, P).toFixed(2)} m, from (${P.map((q) => q.toFixed(2))}) to (${Q.map((q) => q.toFixed(2))}); in short frames, 60 to 480 a second, you are stopped after ${d(F, P).toFixed(2)} m, and there is no way straight back either` }; }
        Object.assign(S, { world: w, x: P[0], z: P[1] });
      }
    }
    return null;
  },
  simpler: () => [],
};
