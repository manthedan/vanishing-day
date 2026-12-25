// Runs in the page: hands every world to every property, and makes what fails as small as it can be.
//
// A family (families/<name>.js) is one root cause of past bugs, turned into something that must always hold:
//   says     the property, in one line
//   cases    (world, random) => list of plain values to try. Always the same for the same seed.
//   check    async (world, case) => null when it holds, otherwise { what, view? }: what went wrong, and a picture of it
//   simpler  (case) => simpler cases, simplest first; a failing case is replaced by the first of these that still fails, until none does
//   first    (world) => what to remember of a world before anything else is done with it
//   late     true for what must wait until everything else is done, because it loads every world once more, and some keep their ground outside of themselves
//   once     true when it is about the whole museum and not one world at a time
//   cards    true for what must also hold on another graphics card: it runs once more on the imitation in othercard.js
import { p, S, root, rand, seedOf, fresh, around, keep, say, probe } from './kit.js';

export const FAMILIES = ['labels', 'files', 'hall', 'crossing', 'edge', 'far', 'bare', 'behind', 'close', 'still', 'ways', 'tours', 'lives', 'memory', 'visit', 'loading', 'phone', 'limits'];
const family = async (n, from = './families/') => ({ name: n, ...(await import(`${from}${n}.js`)).default });

const key = (c) => JSON.stringify(Object.entries(c).filter(([, v]) => v !== 0).sort());
async function hold(f, w, one) { S.world === root || p.place(root, 0, 0); fresh(); try { return await f.check(w, one); } catch (e) { return { what: 'threw ' + (e?.stack ?? e), broken: true }; } }
async function shrink(f, w, one, bad, until) {
  const seen = new Set([key(one)]);
  for (let better = true; better && performance.now() < until;) { better = false; for (const s of f.simpler?.(one) ?? []) { if (performance.now() > until) break; if (seen.has(key(s))) continue; seen.add(key(s)); const b = await hold(f, w, s); if (b && !b.broken) { one = s; bad = b; better = true; break; } } }
  return [one, bad];
}
// from: where the families are, when not here. all: families that know more cases than fit in a few minutes try them all. page: which of the pages working side by side this is. whole: do what is about the whole museum here too. seed: any number. replay: try just this case. tries: at most so many cases per world. card: 'other' in the page with the imitated card.
export async function run({ from, all: many = false, page = 0, families = FAMILIES, worlds, whole = false, seed = 1, replay = null, tries = Infinity, card }) {
  const list = []; for (const n of families) list.push(await family(n, from));
  const all = worlds.map((n) => p.worlds.get(n) ?? (() => { throw new Error(`there is no world ${n}`); })()), tell = (r) => say('result', JSON.stringify({ page, card, ...r })); await p.still();
  const one = async (f, w) => {
    const t = performance.now(), cases = replay ? [replay] : (await f.cases?.(w, rand(seedOf(seed, f.name, w?.name ?? '')), many)) ?? [{}]; let n = 0, heard = t;
    for (const c of cases.slice(0, tries)) {
      if (performance.now() - heard > 20000) { heard = performance.now(); await tell({ alive: true }); }
      n++; let bad = await hold(f, w, c); if (!bad) continue; let small = c; if (!bad.broken && !replay) [small, bad] = await shrink(f, w, c, bad, performance.now() + 20000);
      const shot = bad.view ? `${f.name}-${w?.name ?? 'museum'}` : null; if (shot) await keep(shot, bad.view); await tell({ family: f.name, world: w?.name, ok: false, tries: n, ms: performance.now() - t, what: bad.what, repro: small, first: c, shot }); return;
    }
    await tell({ family: f.name, world: w?.name, ok: true, tries: n, ms: performance.now() - t, note: f.note?.(w) });
  };
  const now = list.filter((f) => !f.once && !f.late), late = list.filter((f) => f.late);
  if (now.length) for (const w of all) { await p.only(...around(w)); for (const f of now) await f.first?.(w); for (const f of now) { if (!f.alone) await p.only(...around(w)); await one(f, w); } }
  if (whole) for (const f of list.filter((f) => f.once)) await one(f, null); for (const w of all) for (const f of late) await one(f, w);
  await tell({ done: true, errors: probe.errors });
}
window.bugs = { run, FAMILIES, family };
