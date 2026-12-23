// Bugs 10 and 11: a world put back before it had been laid out, and the graphics card taken away and given back while worlds were being built, left them half finished or built twice.
import { p, S, probe, root, move, startTour, stopTour, fresh, wait, outward, see, size, round } from '../kit.js';

const LIMIT = 15000, late = (what) => new Error(`waited ${LIMIT / 1000} s for ${what}`);
const heard = (what) => new Promise((ok, no) => { const t = setTimeout(() => no(late(what)), LIMIT); document.getElementById('view').addEventListener(what, () => { clearTimeout(t); setTimeout(ok); }, { once: true }); });
export async function until(what, yes) { for (const end = performance.now() + LIMIT; !yes();) { if (performance.now() > end) throw late(what); await wait(10); } }
// The museum draws only once the visitor's world is hung, so these do too.
const can = (...w) => !probe.gl.isContextLost() && w.every((v) => v === root || v.ready);
export const names = (w) => [w, ...(w.parent === root ? [] : [w.parent]), ...w.kids].map((v) => v.name);
// What can happen to a world, in the order given. The numbers are milliseconds before the next thing happens, or for look metres, for stay and tour seconds of the world's own clock.
export async function live(w, list) {
  for (const [what, n] of list) {
    if (what === 'build') { const q = w.load().then(() => w.ready || w.build()); q.catch(() => {}); if (n === undefined) await q; else await wait(n); }
    if (what === 'free') { if (S.world === w) p.place(root, 0, 0); w.free(); } if (what === 'reset') w.reset(); if (what === 'wait') await wait(n);
    if (what === 'look' && can(w.parent)) { const q = outward(w.pose, [0, 0, n]); p.place(w.parent, q[0], q[2], w.pose.yaw, 0); p.render(); }
    if (what === 'stay' && can(w)) { p.place(w, 0, w.D.ZC * 1.4); for (let i = 0; i < n * 10; i++) { move(.1, { x: 0, z: i % 30 < 20 ? 1 : 0, turn: .2 }); if (i % 10 === 0 && can(S.world)) p.render(); } }
    if (what === 'tour' && can(w, w.parent)) { startTour(w, { lead: false }); for (let i = 0; S.tour && i < n * 10; i++) move(.1, { x: 0, z: 0, turn: 0 }); stopTour(); if (can(S.world)) p.render(); }
    if (what === 'lose') { const x = probe.own.getExtension.call(probe.gl, 'WEBGL_lose_context'), gone = heard('webglcontextlost'); x.loseContext(); await gone; await wait(n); const back = heard('webglcontextrestored'); x.restoreContext(); await back; await wait(n); }
  }
}
// Wait until everything around a world can be drawn. A build that was overtaken by something else is started again, as the museum does.
export async function settle(w) {
  p.place(root, 0, 0); const all = names(w); await until('the graphics card', () => !probe.gl.isContextLost());
  const hang = async () => { await p.still(); await p.only(...all); }, slow = wait(LIMIT).then(() => { throw late('the build'); }); slow.catch(() => {});
  for (let i = 0; i < 20; i++) { await Promise.race([hang(), slow]); if (all.every((n) => p.worlds.get(n).ready)) return; await wait(20); } throw new Error(`${w.name} never got ready again`);
}
const VIEWS = [[-1, 0], [1.2, .3], [4.6, 0], [6, 2.4]];                // hung metres towards the picture, and the way to look
export function views(w) { size(480, 270); return VIEWS.map(([z, yaw]) => { fresh(); if (z < 3.2) { const q = outward(w.pose, [0, 0, z]); p.place(w.parent, q[0], q[2], w.pose.yaw + yaw, 0); } else p.place(w, 0, z * w.D.K, yaw, 0); fresh(3); return see(); }); }
// Null when these pictures show what those from the beginning showed, else the first that doesn't.
export function unlike(now, old) {
  for (const [i, v] of now.entries()) {
    const a = old[i]; let n = 0; for (let j = 0; j < v.c.length; j += 4) if (Math.abs(v.c[j] - a.c[j]) + Math.abs(v.c[j + 1] - a.c[j + 1]) + Math.abs(v.c[j + 2] - a.c[j + 2]) > 12) n++;
    if (n > .001 * v.w * v.h) return { what: `${(n / v.w / v.h * 100).toFixed(1)} % of the picture from ${i < 2 ? 'before the frame' : 'inside'} (${VIEWS[i][0]} m, looking ${VIEWS[i][1]}) is not as it was in the beginning`, view: v };
  }
  return null;
}
const before = new Map(), pick = (r, a) => a[r() * a.length | 0];
const some = (r) => { const n = round(r() * 120, 0); return pick(r, [['build'], ['build', n], ['free'], ['reset'], ['look', round(r() * 3, 1)], ['stay', round(1 + r() * 4, 0)], ['tour', round(r() * 70, 0)], ['lose', n], ['wait', n]]); };
export const fewer = ({ list }) => list.map((_, i) => ({ list: list.filter((_, j) => j !== i) })).filter((c) => c.list.length);
export default {
  says: 'whatever happens to a world, in whatever order (built, freed, reset, visited, the graphics card taken away and given back), afterwards it draws the same as a fresh one',
  first: (w) => { before.set(w, views(w)); },
  // One list that always holds the dangerous things, in a random order, and a visit that ends inside; two long guided visits, broken off somewhere; and one list that may hold anything.
  cases: (w, r) => {
    const mixed = [['lose', r() < .6 ? 0 : round(r() * 40, 0)], ['free'], ['reset']].map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).flatMap(([, q]) => [['build', round(r() * 60, 0)], q]);
    const long = () => ({ list: [['build'], ['tour', round(40 + r() * 40, 0)]] });
    return [{ list: [...mixed, ['build'], ['stay', 4]] }, long(), long(), { list: Array.from({ length: 6 }, () => some(r)) }];
  },
  async check(w, { list }) {
    w.free(); try { await live(w, list); } catch (e) { return { what: `it could not be built on the way: ${e.message}` }; } try { await settle(w); } catch (e) { return { what: `it could not be hung again: ${e.message}` }; }
    return unlike(views(w), before.get(w));
  },
  simpler: fewer,
};
