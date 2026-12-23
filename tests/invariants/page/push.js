// Whoever keeps walking against something: what stopped them once must go on stopping them, and nothing carries them off.
import { p, S, move, before, rand, toHall, fromHall } from '/_bugs/kit.js';

const ASIDE = { stacks: .6, train: 1.05 };                                 // how far you may be pushed in a twentieth of a second: somebody comes to stand where you are (stacks); off the rails, for here comes the train
const AHEAD = { x: 0, z: 1, turn: 0, fast: false }, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), at = (q) => q.slice(0, 2).map((v) => v.toFixed(2));
export default {
  says: 'pressing on against a wall, a person or a tree never gets you into it: where nobody is let in from anywhere, nobody stands; but for a hand of being pushed aside, nothing carries you off faster than twice your own pace; and one walk in over the frame takes you over it once',
  cases: (w, r, all) => Array.from({ length: all ? 100 : 4 }, () => ({ seed: r() * 1e6 | 0, trips: 25 })),
  // Walk in over the frame, or wander off from there and turn some way, and hold the forward key for four seconds. When that is over, ask the world about the places you came by: would it let anybody in
  // there, or a hand's breadth beside it (you may stand on the very edge of a wall): from where you set out, from the entrance, or from any side? If not, take the same walk again up to that moment before
  // each question: a world changes while you walk (stacks: somebody comes to stand there), and may remember whom it was asked about (train: are you under the bridge or on it?).
  // Over open water (harbour) you are carried ashore: that is not standing.
  check(w, { seed, trips }) {
    const K = w.D.K, door = [0, w.D.ZC + .5 * K], near = Math.max(.06, .03 * K), far = 12 * Math.max(K, 1), here = () => fromHall(w, ...toHall(S.world, S.x, S.z));      // where you are, in this world's metres, also while you are still outside
    const go = (trip, until = 240) => {
      const r = rand(seed + trip * 7919), over = trip % 3 === 0; w.reset(); w.step(0, null); if (over) before(w, (r() * 2 - 1) * (w.D.hung.HW - .5), 2.6, (r() - .5) * .6); else {
        p.place(w, ...door); let a = r() * 6.2832; for (let i = r() * 300 | 0; i > 0; i--) { p.walk(Math.sin(a) * .1 * K, Math.cos(a) * .1 * K); if (S.world !== w) p.place(w, ...door); a += (r() - .5) * .5; } S.yaw = r() * 6.2832;
      }
      Object.assign(S, { vx: 0, vz: 0, tour: null }); let inn = !over, still = 0; const P = here(), was = [P], stood = [], from = `trip ${trip}: from (${at(P)}), looking ${(S.world === w ? S.yaw : S.yaw - w.pose.yaw).toFixed(2)}`;
      for (let k = 0; k <= until; k++) {
        move(1 / 60, AHEAD); const Q = here(); if (S.world === w) inn = true; else if (inn) { if (over && k < 90) return { bad: ['once', `${from}, straight on, ${(k / 60).toFixed(2)} s of walking take you in over the frame and out again at (${at(Q)})`] }; break; } was.push(Q); if (was.length > 4) was.shift();
        const way = d(Q, was[0]), s = (was.length - 1) / 60, pace = 2.1 * Math.max(1, K, w.eye(...Q) / 1.6, w.eye(...was[0]) / 1.6) * s; if (way > 2 * pace + (ASIDE[w.name] ?? .15)) return { bad: ['carried', `${from}, after ${(k / 60).toFixed(2)} s you are carried from (${at(was[0])}) to (${at(Q)}) in ${s.toFixed(2)} s, ${(way / pace).toFixed(1)} times your own pace`] };
        still = way < .02 ? still + 1 : 0; if (inn && k % 5 === 0 && (w.name !== 'harbour' || still) && d(P, Q) > near) stood.push([k, Q]);
      }
      return { stood, P, from };
    };
    const lets = (A, Q) => { S.x = A[0]; S.z = A[1]; const to = w.def.walk?.(...Q, S, w); return !to || d(to, Q) < near; };
    for (let trip = 0; trip < trips; trip++) {
      const { bad, stood, P, from } = go(trip); if (bad) return { law: bad[0], what: bad[1] };
      const shut = (Q, first) => ![P, door, ...Array.from({ length: 8 }, (_, i) => [Q[0] + Math.sin(i * .785) * far, Q[1] + Math.cos(i * .785) * far])].some((A) => { first?.(); return [[0, 0], [near, 0], [-near, 0], [0, near], [0, -near]].some(([e, f]) => lets(A, [Q[0] + e, Q[1] + f])); });
      for (const [k, Q] of stood.filter(([, Q]) => shut(Q)).slice(0, 3)) if (shut(Q, () => go(trip, k))) return { law: 'into', what: `${from}, ${(k / 60).toFixed(1)} s of walking bring you to (${at(Q)}), where nobody is let in from anywhere` };
    }
    return null;
  },
  simpler: (c) => [1, 2, 3, 5, 10, 15].filter((n) => n < c.trips).map((trips) => ({ ...c, trips })),
};
