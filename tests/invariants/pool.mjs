// Shares the cases of one family among all the processors, and makes the first failure of each law as small as it goes.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';

const rand = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
if (!isMainThread) {
  const { file, over } = workerData, family = (await import(file)).default;
  parentPort.on('message', async ({ list, shrink }) => {
    if (!shrink) { const bad = []; for (const c of list) { const b = await family.check({ ...c, over }); if (b) bad.push({ c, what: b.what, law: b.law ?? b.what }); } return parentPort.postMessage({ bad, n: list.length }); }
    let { c, law, what } = shrink, tried = 0; for (let better = true; better && tried < 600;) { better = false; for (const s of family.simpler?.(c) ?? []) { tried++; const b = await family.check({ ...s, over }); if (b && (b.law ?? b.what) === law) { c = s; what = b.what; better = true; break; } } } parentPort.postMessage({ small: c, what, law });
  });
}
// Resolves to { tried, failures: [{ law, what, repro, count }] }, one failure for each law that was broken.
export async function run(file, { seed = 1, all = false, tries = Infinity, over = null, replay = null, workers = Math.max(2, Math.min(12, os.availableParallelism() >> 1)) } = {}) {
  const family = (await import(file)).default, list = []; if (replay) list.push(replay); else for await (const c of family.cases(rand(seed), all)) { if (list.length >= tries) break; list.push(c); }
  const n = Math.min(workers, list.length), size = Math.max(1, Math.min(50, Math.ceil(list.length / n / 4))), laws = new Map(); let next = 0, tried = 0;
  const hands = Array.from({ length: n }, () => new Worker(new URL(import.meta.url), { workerData: { file, over }, execArgv: ['--experimental-vm-modules', '--no-warnings'] })), ask = (w, m) => new Promise((ok, no) => { w.once('message', (r) => { w.off('error', no); ok(r); }); w.once('error', no); w.postMessage(m); });
  await Promise.all(hands.map(async (w) => { while (next < list.length) { const part = list.slice(next, next += size), r = await ask(w, { list: part }); tried += r.n; for (const b of r.bad) { const l = laws.get(b.law); if (l) l.count++; else laws.set(b.law, { ...b, count: 1 }); } } }));
  const failures = []; const todo = [...laws.values()]; await Promise.all(hands.map(async (w) => { while (todo.length) { const f = todo.pop(), s = replay ? { small: f.c, what: f.what, law: f.law } : await ask(w, { shrink: f }); failures.push({ law: s.law, what: s.what, repro: s.small, count: f.count }); } }));
  for (const w of hands) await w.terminate(); return { tried, failures };
}
