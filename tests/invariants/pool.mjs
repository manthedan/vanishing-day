// Shares the cases of one family among all the processors, and makes the first failure of each law as small as it goes.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';

// Node never lets go of a module made with vm.SourceTextModule, nor of what its code holds: one to two megabytes for every page. So a worker is thrown away, and everything in it, after this many pages.
const PAGES = 150, TRIES = 600;
const rand = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
if (!isMainThread) {
  const { file, over } = workerData, family = (await import(file)).default;
  parentPort.on('message', async ({ list, shrink, make }) => {
    if (make) { const { seed, all, tries } = make, made = []; for await (const c of family.cases(rand(seed), all)) { if (made.length >= tries) break; made.push(c); } return parentPort.postMessage({ made, pages: 0 }); }
    if (list) { const bad = []; for (const c of list) { const b = await family.check({ ...c, over }); if (b) bad.push({ c, what: b.what, law: b.law ?? b.what }); } return parentPort.postMessage({ bad, pages: list.length }); }
    // at: how far the list of simpler cases has been tried. Goes on in a new worker when this one has had its share.
    let { c, law, what, at } = shrink, pages = 0; for (let list = family.simpler?.(c) ?? []; at < list.length && pages < PAGES;) { pages++; const b = await family.check({ ...list[at], over }); if (b && (b.law ?? b.what) === law) { c = list[at]; what = b.what; list = family.simpler(c); at = 0; } else at++; }
    parentPort.postMessage({ c, law, what, at, pages });
  });
}
// One pair of hands: does what it is asked, and is replaced when it has had its share of pages.
function hands(file, over) {
  let w = null, had = 0; const end = async () => { await w?.terminate(); w = null; had = 0; };
  return { end, async ask(m, pages) { if (had + pages > PAGES) await end(); w ??= new Worker(new URL(import.meta.url), { workerData: { file, over }, execArgv: ['--experimental-vm-modules', '--no-warnings'] }); const r = await new Promise((ok, no) => { w.once('error', no); w.once('message', (r) => { w.off('error', no); ok(r); }); w.postMessage(m); }); had += r.pages; return r; } };
}
// Resolves to { tried, failures: [{ law, what, repro, count }] }, one failure for each law that was broken. small: make each as small as it goes. told(tried, all, bytes): called now and then.
export async function run(file, { seed = 1, all = false, tries = Infinity, over = null, replay = null, small = true, workers = Math.max(2, Math.min(12, os.availableParallelism() >> 1)), told = () => {} } = {}) {
  const first = hands(file, over), list = replay ? [replay] : (await first.ask({ make: { seed, all, tries } }, 0)).made; await first.end();
  const n = Math.min(workers, list.length), size = Math.max(1, Math.min(PAGES / 3, Math.ceil(list.length / n / 4))), laws = new Map(), team = Array.from({ length: n }, () => hands(file, over)); let next = 0, tried = 0;
  await Promise.all(team.map(async (h) => { while (next < list.length) { const part = list.slice(next, next += size), r = await h.ask({ list: part }, part.length); tried += r.pages; told(tried, list.length, process.memoryUsage().rss); for (const b of r.bad) { const l = laws.get(b.law); if (l) l.count++; else laws.set(b.law, { ...b, count: 1 }); } } }));
  const failures = [], todo = [...laws.values()];
  await Promise.all(team.map(async (h) => { while (todo.length) { const f = todo.pop(); let s = { c: f.c, law: f.law, what: f.what, at: 0 }; for (let n = 0; small && !replay && n < TRIES;) { const r = await h.ask({ shrink: s }, PAGES); n += r.pages; s = r; if (r.pages < PAGES) break; } failures.push({ law: s.law, what: s.what, repro: s.c, count: f.count }); } await h.end(); }));
  return { tried, failures };
}
