// What happens in a world by itself while you walk about: a cat, a tiger, lightning, a painter at work, sheets of paper coming down. Two things that can't both be true never are, however you come, go and turn back.
import { p, S, probe, move, rand, round } from '/_bugs/kit.js';

const DT = 1 / 60, TELL = {
  glow: (w) => w.def.glow(w),                                             // how bright the lightning is, 0..1
  bolt: (w) => { const g = probe.gl, d = new Float32Array(48 * 8); g.bindBuffer(g.ARRAY_BUFFER, w.B.bolt.b); g.getBufferSubData(g.ARRAY_BUFFER, 0, d); return d.join(); },       // the zigzag, as it lies on the card
  tiger: (w) => { const c = w.state.cat; return { up: c.up, leaps: c.mode === 'leap', home: c.at < 0 }; },
  cat: (w) => { const c = w.state.cat.inner; return { at: c.at, does: c.does.is, sits: c.sit > .9, home: c.guided }; },
  painter: (w) => ({ there: w.state.mv[3 * 12 + 7] === 0, arm: [...w.state.mv.subarray(4 * 12, 5 * 12)], strokes: w.state.painter?.strokes ?? 0 }),      // Berthe at her easel, and how many strokes she has added to what stood on it
  landed: (w, x, z) => { const n = w.def.lay_(w, [x, w.height(x, z) + 1.6, z], false), out = w.state.sheets; let k = 0; for (let i = 0; i < n; i++) if (out[i * 12 + 10] >= 0) k++; return k; },      // how many of the views have come down, or are coming
};
// Somebody at (x, z), looking along yaw a.
const me = (w, x, z, a = 0) => ({ x, y: w.height(x, z) + w.eye(x, z), z, right: [Math.cos(a), 0, -Math.sin(a)] });
const stay = (w, secs, who) => { for (let i = Math.round(secs / DT); i-- > 0;) w.step(DT, who); };
const start = (w) => { Math.random = rand(1); w.reset(); w.step(0, null); };
// Go after it: the real visitor, with the walls of the world. to: where to, asked at every step. each: called after every step.
function chase(w, secs, to, each) { p.place(w, 0, w.D.ZC + 1, 0, 0); for (let i = 0; i < secs / DT; i++) { const [x, z, fast = true] = to(i), far = Math.hypot(x - S.x, z - S.z); S.yaw = Math.atan2(x - S.x, z - S.z); move(DT, { x: 0, z: far > .4 ? 1 : 0, turn: 0, fast }); if (S.world !== w) p.place(w, 0, w.D.ZC + 1, 0, 0); const bad = each(i * DT); if (bad) return bad; } return null; }

const STORIES = {
  garden: {
    // It trots off from whoever comes closer than 1.45 m, also when it has been chased all the way home.
    'the cat sits with nobody at its side'(w, { seed }) { const r = rand(seed); let near = 0; start(w); return chase(w, 400, (i) => { const { at } = TELL.cat(w); return i % 1200 < 900 ? at : [(r() * 2 - 1) * 5, 5 + r() * 20]; }, (t) => { const { at, sits } = TELL.cat(w), d = Math.hypot(at[0] - S.x, at[1] - S.z); near = sits && d < 1.4 ? near + DT : 0; return near > 1 && `for a second the cat has been sitting ${d.toFixed(2)} m from you, ${t.toFixed(0)} s into the garden`; }); },
    // Whatever it was doing: from 1.45 m it flees, beyond 3.4 m it no longer does, and in between it goes on as it was, so that it doesn't waver when you do.
    'the cat flees when you are near, until you are far'(w) {
      for (const end of [false, true]) for (const was of ['going', 'sitting', 'fleeing']) for (const d of [.5, 1.4, 1.449, 1.451, 1.5, 2.6, 3.3, 3.399, 3.401, 3.5, 8]) {
        const by = (m) => { const [x, z] = TELL.cat(w).at; return me(w, x + m, z); }; start(w); if (end) stay(w, 1, me(w, 0, 30)); for (let i = 0; i < 2 / DT; i++) w.step(DT, by(1));      // away from its door
        for (let i = 0; TELL.cat(w).does !== was; i++) { if (i > 60 / DT) return `after a minute it is still not ${was}`; w.step(DT, by(was === 'fleeing' ? 1 : 5)); }
        w.step(DT, by(d)); const { does } = TELL.cat(w), flees = d < 1.45 || (d < 3.4 && was === 'fleeing'); if ((does === 'fleeing') !== flees) return `${was}, ${end ? 'after you have seen the far end, ' : ''}and then you are ${d} m away: it is ${does}`;
      }
    },
    // Wherever you stand still. It goes from place to place; once you have seen the far end it goes home, and stays there.
    'the cat never gets stuck'(w) { for (const x of [-5, 0, 5]) for (const z of [6, 14, 22, 30]) { start(w); const who = me(w, x, z), step = 2 * DT; let was = '', since = 0; for (let t = 0; t < 90; t += step) { w.step(step, who); const { does, home } = TELL.cat(w); if (does !== was) { was = does; since = t; } if (t - since > 30 && !(home && does === 'sitting')) return `you stand still at ${x}, ${z}, and for half a minute it has been ${does}${home ? ' on its way home' : ''}`; } if (TELL.cat(w).home && (was !== 'sitting' || Math.hypot(TELL.cat(w).at[0] + .95, TELL.cat(w).at[1] - 4.98) > .6)) return `you stand still at ${x}, ${z}, have seen the far end, and after a minute and a half it isn't at its door`; } },
  },
  train: {
    // Wherever you stand on the bridge or under it: one is gone for a few seconds, then the next one whistles, and passes before you think that there will be no more.
    'the next train is never far'(w) { for (const [x, z] of [[0, 6], [0, 30], [-12, 24]]) { start(w); const who = me(w, x, z); let { passed } = w.state, blown = w.def.sound.whistle, last = 0, gone = 0; for (let t = 0; t < 240; t += DT) { w.step(DT, who); const s = w.state; if (s.passed > passed) { passed = s.passed; last = t; } gone = s.phase === 'gone' ? gone + DT : 0; if (gone > 6) return `you stand at ${x}, ${z}, and for ${round(gone)} s there has been no train`; if (t - last > 45) return `you stand at ${x}, ${z}, and none has passed for ${round(t - last)} s`; } blown = w.def.sound.whistle - blown; if (blown < passed - 1 || blown > passed) return `${passed} have passed, and ${blown} have whistled`; } },
  },
  jungle: {
    // Out over the frame during a flash, and in again a little later: the light always comes up softly, in half a second, and only for somebody who is there.
    'lightning never comes at once, nor for nobody'(w) { for (let out = 11; out < 14.4; out += .1) for (const gap of [.02, .4, 2, 30]) { start(w); let was = 0; const go = (secs, who) => { for (let i = Math.round(secs / DT); i-- > 0;) { w.step(DT, who); const now = TELL.glow(w); if (now && !who) return `out after ${out.toFixed(1)} s, and it goes on without you`; if (now - was > .07) return `out after ${out.toFixed(1)} s and in again ${gap} s later: from one frame to the next the light goes from ${was.toFixed(2)} to ${now.toFixed(2)}`; was = now; } }; const bad = go(out, me(w, 0, 5)) ?? go(gap, null) ?? go(6, me(w, 0, 5)); if (bad) return bad; } },
    // Three flashes, one of them on a card that was emptied while it lasted: each dies down, each is drawn, and no two alike.
    async 'every flash has a bolt of its own, and ends'(w) {
      start(w); p.place(w, 0, 5, 0, 0); const who = me(w, 0, 5), bolts = [], none = Array(48 * 8).fill(0).join(), wait = (lit, most) => { for (let t = 0; TELL.glow(w) > .01 !== lit; t += DT) { if (t > most) return `after ${most} s it is still ${lit ? 'dark' : 'light'}`; w.step(DT, who); } };
      for (let n = 0; n < 3; n++) { const bad = wait(true, 21); if (bad) return bad; stay(w, .3, who); p.render(); if (n === 1) { w.free(); await w.build(); p.render(); } const b = TELL.bolt(w); if (b === none) return `flash ${n + 1} has no bolt`; if (bolts.includes(b)) return `flash ${n + 1} has the bolt of one before`; bolts.push(b); const late = wait(false, 4); if (late) return late; }
    },
    // However you come upon him: 2.5 m where he was painted, 3.7 m everywhere else.
    'no tiger lets you come close'(w, { seed }) { const r = rand(seed); let to = null, n = 0; start(w); return chase(w, 400, () => { if (!to || Math.hypot(to[0] - S.x, to[1] - S.z) < 1 || ++n > 900) { n = 0; const q = w.def.catAt(w); to = r() < .5 ? [(r() * 2 - 1) * 14, 3 + r() * 55] : [q.x, q.z]; } return [...to, r() < .8]; }, (t) => { const c = TELL.tiger(w), q = w.def.catAt(w), d = Math.hypot(q.x - S.x, q.z - S.z); return c.up > .4 && !c.leaps && d < (c.home ? 2.5 : 3.7) && `the tiger stands there and does nothing, with you ${d.toFixed(2)} m from him, ${t.toFixed(0)} s into the forest`; }); },
  },
  harbour: {
    // She comes when you are 13 m from where you came in. Look away for more than 1.1 s and there is one stroke more; none while you look, and none for a glance aside, however many. In the end her picture is done.
    'the painter works behind your back'(w) {
      const at = (z, a) => me(w, 0, z, a), look = at(20, Math.PI), away = at(20, 0), there = () => TELL.painter(w).there, n = () => TELL.painter(w).strokes;
      for (const a of [0, Math.PI]) { start(w); stay(w, 3, at(12.99, a)); if (there()) return 'she is there before you are 13 m away'; w.step(DT, at(13.01, a)); if (!there()) return 'she is not there, and you are 13 m away'; stay(w, 1, at(5, a)); if (!there()) return 'she has gone again'; }
      start(w); w.step(DT, away); w.step(DT, look); if (n() !== 1) return `you look at her for the first time, and she has put on ${n()} strokes`;
      for (const secs of [.02, .5, 1, 1.08, 1.12, 1.2, 3, 60]) { const was = n(); stay(w, secs, away); if (n() !== was) return 'a stroke while you look away: you would never see it come'; stay(w, 5, look); if (n() !== was + (secs > 1.1)) return `you look away for ${secs} s, and she has put on ${n() - was} strokes`; }
      { const was = n(); for (let i = 0; i < 400; i++) w.step(DT, i % 2 ? look : away); if (n() !== was) return `at the edge of what you see she puts on ${n() - was} strokes in 7 s`; }
      const all = w.state.easelMax; for (let i = 0; i < all + 9; i++) { w.step(1.2, away); w.step(DT, look); } if (n() !== all) return `there are ${all} strokes to put on, and she has put on ${n()}`;
    },
    // Her arm goes to the first stroke from where it was when the page opened, whoever was here before.
    'the painter is put back whole'(w) { const visit = () => { start(w); const arms = []; for (let i = 0; i < 90; i++) { w.step(DT, me(w, 0, 14, Math.PI)); arms.push(TELL.painter(w).arm); } return arms; }, first = visit(); for (const secs of [1, 5, 20]) { for (let i = 0; i < secs; i++) { stay(w, 1.2, me(w, 0, 14)); stay(w, .5, me(w, 0, 14, Math.PI)); } const again = visit(), i = again.findIndex((arm, i) => arm.some((v, k) => Math.abs(v - first[i][k]) > 1e-6)); if (i >= 0) return `after ${secs} strokes and a new beginning her arm is ${round(Math.max(...again[i].map((v, k) => Math.abs(v - first[i][k]))))} from where it was the first time`; } },
  },
  ejiri: {
    // His other views come down round the milestone whenever you come by, however short a while you were out.
    'every visit has its sheets'(w) { const at = [w.state.homes[0].at[0], w.state.homes[0].at[2] + 3], who = me(w, ...at), all = w.state.homes.length; for (let n = 0; n < 40; n += n < 24 ? 1 : 4) { start(w); stay(w, 25, me(w, 0, w.D.ZC + 2)); stay(w, 8, who); for (let i = 0; i < n; i++) w.step(DT, null); stay(w, 18, who); const k = TELL.landed(w, ...at); if (k !== all) return `out for ${round(n * DT, 2)} s and back: after 18 s at the milestone ${k} of ${all} have come down`; } },
    // A still picture has them on the ground; letting the time run from there doesn't throw them up again.
    'what lies on the ground stays there'(w) { const at = [w.state.homes[0].at[0], w.state.homes[0].at[2] + 3], who = me(w, ...at), all = w.state.homes.length; for (const time of [15, 20, 59, 61]) { start(w); w.time = time; w.step(0, who); for (let i = 0; i < 60; i++) { w.step(DT, who); const k = TELL.landed(w, ...at); if (k !== all) return `a picture taken ${time} s in, and ${round((i + 1) * DT, 2)} s later: ${k} of ${all} are down`; } } },
  },
  keitele: {
    // Put back while he is dissolving into the lake: he rows on as if nobody had ever been there.
    'the rower is put back whole'(w) { const s = w.state; for (const secs of [0, .1, .5, 1, 1.7, 1.9, 2.1, 2.3, 4]) { start(w); const [x, z] = s.at(s.s); stay(w, secs, me(w, x + 10, z)); w.reset(); for (let i = 0; i < 180; i++) { w.step(DT, null); if (s.solid < 1) return `put back ${secs} s after somebody came near, and ${round((i + 1) * DT, 2)} s later there is ${s.solid.toFixed(2)} of him`; } } },
  },
};
export default {
  says: 'what happens in a world by itself never contradicts itself, however you come, go and turn back',
  cases: (w, r, all) => Object.keys(STORIES[w.name] ?? {}).flatMap((story) => Array.from({ length: STORIES[w.name][story].length > 1 ? (all ? 40 : 3) : 1 }, () => ({ story, seed: r() * 1e6 | 0 }))),
  async check(w, c) { const what = await STORIES[w.name][c.story](w, c); return what ? { what: `${c.story}: ${what}` } : null; },
};
