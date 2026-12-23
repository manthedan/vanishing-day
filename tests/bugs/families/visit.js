// Bug 12 once more, for the whole museum: on a long walk past many pictures, memory on the graphics card kept growing.
import { p, S, probe, root, outward, wait, round, size, fresh } from '../kit.js';

const MOST = 6, LIMIT = 15000;                                         // the museum keeps five worlds, and one more for the moment in which the next one has just been hung
export default {
  once: true,
  says: `on a long walk past many pictures every picture opens, and never more than ${MOST} worlds are on the graphics card at once`,
  cases(_, r) { const all = [...p.worlds.keys()].map((n) => [r(), n]).sort((a, b) => a[0] - b[0]).map(([, n]) => n); return [{ walk: all.slice(0, 9).map((n) => [n, r() < .4 ? 1 : 0]) }]; },   // 1: also step inside
  async check(_, { walk }) {
    const old = [p.scene.scale, p.quality.cells]; size(480, 270); p.place(root, 0, 0); await p.only(); let most = 0, bytes = 0; const seen = () => { const n = [...p.worlds.values()].filter((w) => w.ready).length; most = Math.max(most, n); bytes = Math.max(bytes, probe.count().bytes); return n; };
    S.frozen = false;
    try {
      for (const [name, enter] of walk) {
        const w = p.worlds.get(name), end = performance.now() + LIMIT;
        for (const v of w.parent === root ? [w] : [w.parent, w]) { const q = outward(v.pose, [0, 0, -1]); p.place(v.parent, q[0], q[2], v.pose.yaw, 0); while (!v.ready) { if (performance.now() > end) return { what: `standing before ${v.name} for ${LIMIT / 1000} s doesn't open it` }; await wait(15); seen(); } }
        if (enter) p.place(w, 0, w.D.ZC * 1.4); for (let i = 0; i < 30; i++) { await wait(15); seen(); }
        if (most > MOST) return { what: `${most} worlds and ${round(bytes / 1e6, 0)} MB are on the graphics card at once (at most ${MOST} worlds)` };
      }
      this.told = `${most} worlds, ${round(bytes / 1e6, 0)} MB`; return null;
    } finally { await p.still(); [p.scene.scale, p.quality.cells] = old; p.place(root, 0, 0); await p.only(); fresh(); }
  },
  simpler: ({ walk }) => walk.map((_, i) => ({ walk: walk.filter((_, j) => j !== i) })).filter((c) => c.walk.length),
  note() { return this.told; },
};
