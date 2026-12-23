#!/usr/bin/env node
// Laws of the museum that nobody had written down, tried out. See README.md.
//
//   node tests/invariants/run.mjs                    everything, about three minutes
//   node tests/invariants/run.mjs life wiring        these families
//   node tests/invariants/run.mjs wiring --world sun one world (families that run in the page)
//   node tests/invariants/run.mjs life --replay '…'  one case, as printed by a failure
//   --seed N       other random cases (default 1)    --over DIR   take files in DIR before those in web/, to see a law fail
//   --list         what there is                     --session S  name for the browser sessions
//   EVERY=1 node tests/invariants/run.mjs            every case there is, about forty minutes
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { run } from './pool.mjs';

const HERE = import.meta.dirname, all = !!process.env.EVERY, start = performance.now(), names = async (d, end) => (await readdir(path.join(HERE, d))).filter((f) => f.endsWith(end)).map((f) => f.slice(0, -end.length)).sort(), quote = (s) => `'${s.replaceAll("'", "'\\''")}'`;
const { values: o, positionals: asked } = parseArgs({ allowPositionals: true, options: { world: { type: 'string' }, seed: { type: 'string', default: '1' }, replay: { type: 'string' }, over: { type: 'string' }, session: { type: 'string', default: 'museum-invariants' }, list: { type: 'boolean' } } });
const BENCH = await names('bench', '.mjs'), PAGE = await names('page', '.js'), wrong = asked.find((n) => !BENCH.includes(n) && !PAGE.includes(n)); if (wrong) throw new Error(`there is no family ${wrong}; there are ${[...BENCH, ...PAGE].join(', ')}`);
const page = (...a) => new Promise((ok) => spawn('node', [path.join(HERE, '../bugs/run.mjs'), '--from', path.join(HERE, 'page'), '--session', o.session, ...a], { stdio: 'inherit' }).on('close', ok));
if (o.list) { for (const n of BENCH) console.log(n.padEnd(9), (await import(`./bench/${n}.mjs`)).default.says); process.exit(await page('--list')); }
const mine = (l) => l.filter((n) => !asked.length || asked.includes(n)); let broken = 0, tried = 0;
for (const n of o.world ? [] : mine(BENCH)) {
  const t = performance.now(), r = await run(path.join(HERE, 'bench', n + '.mjs'), { seed: +o.seed, all, over: o.over, replay: o.replay ? JSON.parse(o.replay) : null }); tried += r.tried; broken += r.failures.length;
  console.log(`${r.failures.length ? 'FAIL' : 'ok  '} ${n.padEnd(9)} without a browser ${String(r.tried).padStart(6)} tried ${((performance.now() - t) / 1000).toFixed(1).padStart(5)} s`); for (const f of r.failures) console.log(`       ${f.what}   (${f.count} times)\n       again:   node tests/invariants/run.mjs ${n} --replay ${quote(JSON.stringify(f.repro))}${o.over ? ' --over ' + o.over : ''}`);
}
if (tried) console.log(`\n${broken ? `${broken} laws broken` : 'all hold'} without a browser, ${tried} cases, ${((performance.now() - start) / 1000).toFixed(0)} s\n`);
const inPage = mine(PAGE), code = inPage.length ? await page(...inPage, '--seed', o.seed, ...o.world ? ['--world', o.world] : [], ...o.replay ? ['--replay', o.replay] : [], ...o.over ? ['--over', o.over] : [], ...all ? ['--all'] : []) : 0;
process.exit(broken || code ? 1 : 0);
