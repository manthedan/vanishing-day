// What happens in a world by itself while you walk about: a cat, a tiger, lightning, a painter at work, sheets of paper coming down. Two things that can't both be true never are, however you come, go and turn back.
import { p, S, move, rand } from '/_bugs/kit.js';

const DT = 1 / 60, TELL = {
  cat: (w) => { const c = w.state.cat.inner; return { at: c.at, sits: c.sit > .9 }; },
};
const start = (w) => { Math.random = rand(1); w.reset(); w.step(0, null); };
// Go after it: the real visitor, with the walls of the world. to: where to, asked at every step. each: called after every step.
function chase(w, secs, to, each) { p.place(w, 0, w.D.ZC + 1, 0, 0); for (let i = 0; i < secs / DT; i++) { const [x, z, fast = true] = to(i), far = Math.hypot(x - S.x, z - S.z); S.yaw = Math.atan2(x - S.x, z - S.z); move(DT, { x: 0, z: far > .4 ? 1 : 0, turn: 0, fast }); if (S.world !== w) p.place(w, 0, w.D.ZC + 1, 0, 0); const bad = each(i * DT); if (bad) return bad; } return null; }

const STORIES = {
  garden: {
    // It trots off from whoever comes closer than 1.45 m, also when it has been chased all the way home.
    'the cat sits with nobody at its side'(w, { seed }) { const r = rand(seed); let near = 0; start(w); return chase(w, 400, (i) => { const { at } = TELL.cat(w); return i % 1200 < 900 ? at : [(r() * 2 - 1) * 5, 5 + r() * 20]; }, (t) => { const { at, sits } = TELL.cat(w), d = Math.hypot(at[0] - S.x, at[1] - S.z); near = sits && d < 1.4 ? near + DT : 0; return near > 1 && `for a second the cat has been sitting ${d.toFixed(2)} m from you, ${t.toFixed(0)} s into the garden`; }); },
  },
};
export default {
  says: 'what happens in a world by itself never contradicts itself, however you come, go and turn back',
  cases: (w, r, all) => Object.keys(STORIES[w.name] ?? {}).flatMap((story) => Array.from({ length: STORIES[w.name][story].length > 1 ? (all ? 40 : 3) : 1 }, () => ({ story, seed: r() * 1e6 | 0 }))),
  check(w, c) { const what = STORIES[w.name][c.story](w, c); return what ? { what: `${c.story}: ${what}` } : null; },
};
