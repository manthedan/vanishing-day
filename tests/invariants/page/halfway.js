// A world is given back while it is still being put on the card, at any call of its build.
import { p, S, root, probe, round, wait } from '/_bugs/kit.js';
import { MAKES } from './loss.js';

const door = new MessageChannel(), soon = (f) => { door.port1.onmessage = f; door.port2.postMessage(0); };      // as soon as whatever runs now lets go
const G = WebGL2RenderingContext.prototype, calls = new Map(), kinds = (a, b) => Object.keys(a).filter((k) => k !== 'objects' && k !== 'bytes' && a[k] !== b[k]).map((k) => `${b[k] - a[k]} ${k}`).join(', ');
// Builds w while counting what it asks of the card, and does `then` the first time it pauses after the n-th.
async function build(w, n = -1, then = () => {}) { const now = MAKES.map((k) => [k, G[k]]); let c = 0; for (const [k, f] of now) G[k] = function (...a) { if (c++ === n) soon(then); return f.apply(this, a); }; try { await w.build(); while (w.building) await wait(5); } finally { for (const [k, f] of now) G[k] = f; } return c; }
export default {
  says: 'a world that is given back at any moment of its build leaves nothing behind on the graphics card, and can be hung again',
  async first(w) { await w.load(); w.free(); calls.set(w, await build(w)); },
  cases: (w, r, all) => Array.from({ length: all ? 60 : 5 }, (_, i, n = all ? 60 : 5) => ({ at: round((i + r()) / n) })),
  async check(w, { at }) {
    if (S.world !== root) p.place(root, 0, 0); w.free(); const n = Math.min(calls.get(w) - 1, Math.floor(at * calls.get(w))), a = probe.count(); await build(w, n, () => w.free()); await wait(5); const b = probe.count();
    if (w.ready || w.failed) return { what: `given back at call ${n} of ${calls.get(w)}, and it is ${w.ready ? 'ready all the same' : 'given up'}` }; return a.objects === b.objects ? null : { what: `given back at call ${n} of ${calls.get(w)}: ${kinds(a, b)} stay behind, ${((b.bytes - a.bytes) / 1e6).toFixed(1)} MB` };
  },
  simpler: () => [],
  note: (w) => `${calls.get(w)} calls`,
};
