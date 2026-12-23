// What happens in a world by itself while you walk about: a cat, a tiger, lightning, a painter at work, sheets of paper coming down. Two things that can't both be true never are, however you come, go and turn back.
import { p, S, move, rand, round } from '/_bugs/kit.js';

const DT = 1 / 60, TELL = {
  glow: (w) => w.state.flash,                                             // how bright the lightning is, 0..1
  tiger: (w) => { const c = w.state.cat; return { up: c.up, leaps: c.mode === 'leap', home: c.at < 0 }; },
  cat: (w) => { const c = w.state.cat.inner; return { at: c.at, sits: c.sit > .9 }; },
};
// Somebody at (x, z), looking along yaw a.
const me = (w, x, z, a = 0) => ({ x, y: w.height(x, z) + w.eye(x, z), z, right: [Math.cos(a), 0, -Math.sin(a)] });
const start = (w) => { Math.random = rand(1); w.reset(); w.step(0, null); };
// Go after it: the real visitor, with the walls of the world. to: where to, asked at every step. each: called after every step.
function chase(w, secs, to, each) { p.place(w, 0, w.D.ZC + 1, 0, 0); for (let i = 0; i < secs / DT; i++) { const [x, z, fast = true] = to(i), far = Math.hypot(x - S.x, z - S.z); S.yaw = Math.atan2(x - S.x, z - S.z); move(DT, { x: 0, z: far > .4 ? 1 : 0, turn: 0, fast }); if (S.world !== w) p.place(w, 0, w.D.ZC + 1, 0, 0); const bad = each(i * DT); if (bad) return bad; } return null; }

const STORIES = {
  garden: {
    // It trots off from whoever comes closer than 1.45 m, also when it has been chased all the way home.
    'the cat sits with nobody at its side'(w, { seed }) { const r = rand(seed); let near = 0; start(w); return chase(w, 400, (i) => { const { at } = TELL.cat(w); return i % 1200 < 900 ? at : [(r() * 2 - 1) * 5, 5 + r() * 20]; }, (t) => { const { at, sits } = TELL.cat(w), d = Math.hypot(at[0] - S.x, at[1] - S.z); near = sits && d < 1.4 ? near + DT : 0; return near > 1 && `for a second the cat has been sitting ${d.toFixed(2)} m from you, ${t.toFixed(0)} s into the garden`; }); },
  },
  jungle: {
    // Out over the frame during a flash, and in again a little later: the light always comes up softly, in half a second.
    'lightning never comes at once'(w) { for (let out = 11; out < 14.4; out += .1) for (const gap of [.02, .4, 2, 30]) { start(w); let was = 0; const go = (secs, who) => { for (let i = Math.round(secs / DT); i-- > 0;) { w.step(DT, who); const now = TELL.glow(w); if (now - was > .07) return `out after ${out.toFixed(1)} s and in again ${gap} s later: from one frame to the next the light goes from ${was.toFixed(2)} to ${now.toFixed(2)}`; was = now; } }; const bad = go(out, me(w, 0, 5)) ?? go(gap, null) ?? go(6, me(w, 0, 5)); if (bad) return bad; } },
    // However you come upon him: 2.5 m where he was painted, 3.7 m everywhere else.
    'no tiger lets you come close'(w, { seed }) { const r = rand(seed); let to = null, n = 0; start(w); return chase(w, 400, () => { if (!to || Math.hypot(to[0] - S.x, to[1] - S.z) < 1 || ++n > 900) { n = 0; const q = w.def.catAt(w); to = r() < .5 ? [(r() * 2 - 1) * 14, 3 + r() * 55] : [q.x, q.z]; } return [...to, r() < .8]; }, (t) => { const c = TELL.tiger(w), q = w.def.catAt(w), d = Math.hypot(q.x - S.x, q.z - S.z); return c.up > .4 && !c.leaps && d < (c.home ? 2.5 : 3.7) && `the tiger stands there and does nothing, with you ${d.toFixed(2)} m from him, ${t.toFixed(0)} s into the forest`; }); },
  },
};
export default {
  says: 'what happens in a world by itself never contradicts itself, however you come, go and turn back',
  cases: (w, r, all) => Object.keys(STORIES[w.name] ?? {}).flatMap((story) => Array.from({ length: STORIES[w.name][story].length > 1 ? (all ? 40 : 3) : 1 }, () => ({ story, seed: r() * 1e6 | 0 }))),
  check(w, c) { const what = STORIES[w.name][c.story](w, c); return what ? { what: `${c.story}: ${what}` } : null; },
};
