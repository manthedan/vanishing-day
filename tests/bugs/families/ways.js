// Bug 8: a jetty that began 1.1 m above the river bed, so nobody could get onto it: where you may walk and how high the ground is there didn't agree.
import { p, S, outward, move, eyeHeight, startTour, stopTour, rand } from '../kit.js';

const STILL = { x: 0, z: 0, turn: 0 }, RISE = .45, SLOPE = 1.3, HANDS = 8;                              // metres a person steps up or down, and how much more for every metre along | directions tried from every place
const here = () => ({ w: S.world, x: S.x, y: S.y, z: S.z }), place = (q) => `${q.w.name ?? 'the hall'} (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`;
const put = (q) => { S.world === q.w || p.place(q.w, q.x, q.z); Object.assign(S, { world: q.w, x: q.x, z: q.z, y: q.y, vx: 0, vz: 0 }); };
// Stand at q again. A world may remember how you came (the train knows whether you went under the bridge), so when the ground isn't where it was, or to be quite sure, go the whole way from the entrance once more, or along the guided walk.
function goTo(q, sure = false) { put(q); if (!sure && Math.abs(eyeHeight() - q.y) < .02) return; if (q.tour) return follow(q.w, q.tour); const way = []; for (let o = q; o; o = o.from) way.unshift(o); q.w.reset(); put(way[0]); p.walk(0, 0); for (const o of way.slice(1)) { const { a, s, n } = o.by; for (let i = 0; i < n; i++) { p.walk(Math.sin(a) * s, Math.cos(a) * s); S.y = eyeHeight(); } } }
// The first n steps of the guided walk, and then stop it.
function follow(w, n) { startTour(w, { lead: false }); for (let i = 0; i < n; i++) move(.05, STILL); stopTour(); }
// Walk from q in direction a for L metres in small steps, as a visitor would. What the ground did on the way comes along.
function stroll(q, a, L, high, sure = false) {
  goTo(q, sure); const n = 6, s = L / n;
  for (let i = 0; i < n; i++) { const b = here(), h0 = eyeHeight(); p.walk(Math.sin(a) * s, Math.cos(a) * s); if (S.world !== q.w) return { left: S.world }; const d = Math.hypot(S.x - b.x, S.z - b.z), h = eyeHeight(), size = Math.max(1, q.w.eye(b.x, b.z) / 1.6), rise = Math.abs(h - h0) / size; if (d < s * 40 && rise > RISE + SLOPE * d / size && rise > high.most) if (!sure) return stroll(q, a, L, high, true); else Object.assign(high, { most: rise, at: `${place(b)} to (${S.x.toFixed(1)}, ${S.z.toFixed(1)})` }); S.y = h; }
  return { ...here(), from: q, by: { a, s, n } };
}
// Spread out over a world from one place, looking on from `most` places in all. A place is known by the square it is in. Then: from which of them can the way out not be found?
function explore(w, from, most, r) {
  const g = .7 * w.D.K, id = (q) => Math.round(q.x / g) + ',' + Math.round(q.z / g) + ',' + Math.round(q.y / 1.5), all = new Map(), open = [], high = { most: 0, at: null };
  const add = (q) => { const k = id(q); if (!all.has(k)) { all.set(k, { q, back: [], done: false, out: false }); open.push(k); } return all.get(k); }; add(from);
  for (let n = 0; n < most && open.length; n++) {                      // half of the time from the newest place, so that it also gets far
    const i = r() < .5 ? open.length - 1 : r() * open.length | 0, c = all.get(open[i]); open.splice(i, 1); c.done = true;
    for (let j = 0; j < HANDS; j++) { const e = stroll(c.q, (j + r() * .9) * 2 * Math.PI / HANDS, g * 1.05, high); if (e.left) c.out ||= e.left === w.parent; else { const d = add(e); if (d !== c) d.back.push(c); } }
  }
  // Whoever can walk out over the frame, or to a place nobody has looked further from yet, is free; and so is whoever can walk to somebody free.
  const free = new Set([...all.values()].filter((c) => c.out || !c.done)), todo = [...free]; while (todo.length) for (const b of todo.pop().back) if (!free.has(b)) { free.add(b); todo.push(b); }
  return { all, high, held: [...all.values()].filter((c) => !free.has(c)) };
}
// Try hard to get away from q: out of this world, or six metres off.
function escape(q, r) { const K = q.w.D.K; for (let i = 0; i < 60; i++) { goTo(q, i % 10 === 9); let a = r() * 6.2832; for (let j = 0; j < 160; j++) { p.walk(Math.sin(a) * .12 * K, Math.cos(a) * .12 * K); if (S.world !== q.w || Math.hypot(S.x - q.x, S.z - q.z) > 6 * K) return true; S.y = eyeHeight(); a += (r() - .5) * .3; } } return false; }
// Step in over the frame, a little further each time; where that takes the visitor.
function comeIn(w) { const q = outward(w.pose, [0, 0, 2.6]), o = []; p.place(w.parent, q[0], q[2], w.pose.yaw, 0); for (let i = 0; i < 60; i++) { move(1 / 20, { x: 0, z: 1, turn: 0 }); o.push([S.world, S.x, S.y, S.z]); } return o; }

export default {
  says: 'every place that a guided or a free walk reaches can be left again, no step is higher than a person can take, and coming in is the same whatever you did before',
  cases: (w, r) => [{ do: 'explore', most: 700, seed: r() * 1e6 | 0 }, { do: 'stop the tour', seed: r() * 1e6 | 0 }, { do: 'come back', seed: r() * 1e6 | 0 }],
  check(w, c) {
    const r = rand(c.seed), { K, ZC } = w.D, wrong = [];
    if (c.do === 'come back') {                                        // come in; break off the guided walk somewhere, or wander about; leave by the list of pictures; come in again
      const one = comeIn(w), say = (q) => `${q[0].name ?? 'the hall'} (${q.slice(1).map((x) => x.toFixed(2))})`;
      for (let k = 0; k < 8; k++) {
        let did; if (k < 5) { startTour(w, { lead: false }); const end = S.tour.length * (k + r()) / 5; while (S.tour && S.tour.t < end) move(.1, STILL); stopTour(); did = `${end.toFixed(0)} s of the guided walk`; }
        else { p.place(w, 0, ZC + .5 * K); did = `a walk to`; for (let j = 0, a = r() * 6.3; j < 400; j++) { p.walk(Math.sin(a) * .15 * K, Math.cos(a) * .15 * K); if (S.world !== w) break; S.y = eyeHeight(); a += (r() - .5) * .4; } did += ` (${S.x.toFixed(1)}, ${S.z.toFixed(1)})`; }
        const two = comeIn(w), i = one.findIndex((q, i) => q[0] !== two[i][0] || Math.hypot(q[1] - two[i][1], q[2] - two[i][2], q[3] - two[i][3]) > .4 * K); if (i >= 0) return { what: `the first time, walking in over the frame led to ${say(one[i])}; after ${did}, to ${say(two[i])}` };
      }
      return null;
    }
    if (c.do === 'stop the tour') {                                    // stop the guided walk at every second of it, and walk away
      const from = []; startTour(w, { lead: false }); for (let n = 1; S.tour; n++) { move(.05, STILL); if (S.world === w && n % 20 === 0) from.push({ ...here(), y: eyeHeight(), tour: n }); }
      const q = from.find((q) => !escape(q, r)); return q ? { what: `the guided walk passes ${place(q)}; whoever stops it there can't get away` } : null;
    }
    p.place(w, 0, ZC + .5 * K); p.walk(0, 0); S.y = eyeHeight(); const { all, high, held } = explore(w, here(), c.most, r), stuck = held.find((h) => !escape(h.q, r));
    if (high.at) wrong.push(`a step of ${high.most.toFixed(2)} m, from ${high.at}`); if (all.size < Math.min(60, c.most)) wrong.push(`only ${all.size} places can be reached at all`); if (stuck) wrong.push(`${held.length} of ${all.size} places have no way back, such as ${place(stuck.q)}`);
    return wrong.length ? { what: wrong.join('\n') } : null;
  },
  simpler: (c) => c.most > 60 ? [{ ...c, most: c.most >> 1 }] : [],
};
