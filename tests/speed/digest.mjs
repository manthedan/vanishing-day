#!/usr/bin/env node
// Is what gets ready the same as before, to the last bit? See README.md.
//
//   node tests/speed/digest.mjs --old DIR         every world of the museum against the older one in DIR/web: what load() leaves, and what build() puts on the card
//   --world a,b     --hand: as on a phone     --session S     --port N: old is served on the port after it
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { serve } from '../bugs/serve.mjs';
import { open } from './browser.mjs';
const { values: o } = parseArgs({ options: { old: { type: 'string' }, world: { type: 'string', default: '' }, hand: { type: 'boolean', default: false }, session: { type: 'string', default: 'museum-speed' }, port: { type: 'string', default: '0' } } }), here = import.meta.dirname, port = +o.port; if (!o.old) throw new Error('--old DIR: what to compare with');
const kit = ['../bugs/probe.js', 'digest.js'].map((f) => readFileSync(path.join(here, f), 'utf8')).join('\n'), b = await open(o.session), sites = [await serve({ root: path.resolve(o.old), port: port && port + 1 }), await serve({ root: path.join(here, '../..'), port })]; let bad = 0, things = 0;
try {
  const got = []; for (const site of sites) {
    await b.sit('full', kit); await b.blank(); await b.go(`${site.url}?full${o.hand ? '&hand' : ''}`); await b.run('new Promise((ok) => { const f = () => window.portal && document.body.classList.contains("ready") ? ok() : setTimeout(f, 30); f(); })'); await b.run('portal.still().then(() => portal.only())');
    const names = o.world ? o.world.split(',') : await b.run('[...portal.worlds.keys()]'), r = {}; for (const n of names) { r[n] = await b.run(`digest('${n}')`); process.stderr.write('.'); } got.push(r); process.stderr.write('\n');
  }
  const [a, c] = got; for (const n of new Set([...Object.keys(a), ...Object.keys(c)])) {
    if (!a[n] || !c[n]) { bad++; console.log(`${n}: only in one of them`); continue; } const wrong = []; let code = 0;
    for (const k of new Set([...Object.keys(a[n].load), ...Object.keys(c[n].load)])) { things++; if (a[n].load[k] !== c[n].load[k]) k.startsWith('(code)') ? code++ : wrong.push(`${k} after load()${a[n].load[k] ? c[n].load[k] ? '' : ' is gone' : ' is new'}`); }
    const count = (l) => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) ?? 0) + 1); return m; }, A = count(a[n].card), C = count(c[n].card); things += a[n].card.length;
    for (const [x, k] of A) if ((C.get(x) ?? 0) < k) wrong.push(`only the old one has on the card: ${x}`); for (const [x, k] of C) if ((A.get(x) ?? 0) < k) wrong.push(`only the new one has on the card: ${x}`);
    bad += wrong.length; console.log(`${n.padEnd(10)} ${Object.keys(a[n].load).length} things after load(), ${a[n].card.length} on the card: ${wrong.length ? 'NOT the same' : 'the same'}${code ? ` (${code} functions are written differently)` : ''}`); for (const w of wrong) console.log(`    ${w}`);
  }
} finally { await b.close(); for (const s of sites) s.close(); }
console.log(bad ? `${bad} differences` : `the same, all ${things} things`); process.exitCode = bad ? 1 : 0;
