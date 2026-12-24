// Bugs 10 and 13: a world put back with reset() before its setup() had finished broke, and the picture froze for up to 400 ms while the next world was being prepared.
import { p, clamp, probe, wait } from '../kit.js';

const LONGEST = 160, PICTURE = 6e6, NUMBERS = 24e6, PACE = 20, TRIES = 4;                               // milliseconds, bytes, bytes, milliseconds that work() takes on a machine with nothing else to do
// How busy this machine is just now: a fixed piece of work, the quickest of three. (One alone won't do: now and then the first takes 300 ms because the browser hasn't compiled it yet, and would excuse anything.)
const work = () => { const t = performance.now(); let x = 1; for (let i = 0; i < 2e7; i++) x = Math.imul(x, 1664525) + i | 0; return x === .5 ? 0 : performance.now() - t; };
const pace = () => clamp(Math.min(work(), work(), work()) / PACE, 1, 4);
// Something that wants a turn all the time, as the picture on the screen does, and remembers the longest it had to wait.
function heart(each) { const c = new MessageChannel(), b = { worst: 0, stop() { on = false; } }; let on = true, last = performance.now(); c.port1.onmessage = () => { b.worst = Math.max(b.worst, performance.now() - last); each(); last = performance.now(); if (on) setTimeout(() => c.port2.postMessage(0)); }; c.port2.postMessage(0); return b; }
const DATA = ['canvasData', 'solidData', 'skyData', 'tab'], same = (a, b) => a === b || a?.length === b?.length && a.every((x, i) => Object.is(x, b[i]));
// The world once more, from nothing: loaded and hung, one after the other or, as the museum does, both at once, while the museum keeps putting it back.
async function again(w, apart) {
  const v = new w.constructor(w.name, w.def), broke = new Set(); v.parent = w.parent; v.pose = w.pose; v.kids = w.kids; v.thumb = w.thumb; const slow = pace(), b = heart(() => { try { v.reset(); } catch (e) { broke.add(String(e)); } }); probe.biggest = { picture: 0, numbers: 0 };
  try { if (apart) { await v.load(); await wait(); } await v.build(); await wait(20); } catch (e) { broke.add(String(e)); } b.stop(); const { picture, numbers } = probe.biggest, odd = DATA.filter((k) => !same(v[k], w[k])), ready = v.ready; v.free(); return { broke: [...broke], odd, ready, picture, numbers, worst: b.worst, held: b.worst / Math.max(slow, pace()) };
}
export default {
  late: true,
  says: `a world can be put back at any moment while it loads, and nothing holds the picture up for longer than ${LONGEST} ms meanwhile`,
  cases: () => [{}],
  async check(w) {
    await w.load(); p.place(p.scene.root, 0, 0); for (const apart of [false, true]) {
      let best = null, n = 0;
      for (; n < TRIES && !(best?.held <= LONGEST); n++) {               // other work on this machine can only make it slower: what counts is the best of a few tries
        const a = await again(w, apart); w.held = Math.min(w.held ?? 1e9, a.held); if (a.broke.length) return { what: `putting it back while it loaded broke it: ${a.broke[0]}` }; if (!a.ready) return { what: 'put back while it loaded, it never came to hang' };
        if (a.odd.length) return { what: `put back while it loaded, it was laid out differently: ${a.odd}` }; if (a.picture > PICTURE || a.numbers > NUMBERS) return { what: `${(a.picture / 1e6).toFixed(1)} MB of a picture and ${(a.numbers / 1e6).toFixed(1)} MB of numbers go to the graphics card in one go (at most ${PICTURE / 1e6} and ${NUMBERS / 1e6})` }; if (!best || a.held < best.held) best = a;
      }
      if (best.held > LONGEST) return { what: `the picture stands still for ${best.worst.toFixed(0)} ms, ${best.held.toFixed(0)} on a machine at rest (at most ${LONGEST}), even in the best of ${n} tries` };
    }
    return null;
  },
  note: (w) => `${w.held.toFixed(0)} ms of ${LONGEST}`,
};
