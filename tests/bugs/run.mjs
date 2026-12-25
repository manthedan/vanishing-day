#!/usr/bin/env node
// Every past bug, as something that must hold for every world. See README.md.
//
//   node tests/bugs/run.mjs                       everything, about three minutes
//   node tests/bugs/run.mjs hall edge             these families
//   node tests/bugs/run.mjs --world jatte,sun     these worlds
//   node tests/bugs/run.mjs edge --world rocket --replay '{"x":0.5}'    one case, as printed by a failure
//   --seed N       other random places (default 1)         --tries N    at most N cases per family and world
//   --list         what there is                           --over DIR   take files in DIR before those in web/, to see a property fail
//   --root DIR     another checkout                        --keep DIR   where pictures of failures go
//   --pages N      browser pages side by side (default 3)  --session S  name for the browser sessions
//   --card this    only on this graphics card; --card other: only on the imitated one, and then everything asked for and not just what is meant for both
//   --stay         leave the page open afterwards, for looking around
//   --from DIR     families in another folder (tests/invariants/page has some), served as /_more/;  --all: every case such a family knows, not just a few
import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { serve } from './serve.mjs';

const { values: o, positionals: families } = parseArgs({ allowPositionals: true, options: { world: { type: 'string', default: '' }, seed: { type: 'string', default: '1' }, tries: { type: 'string' }, replay: { type: 'string' }, over: { type: 'string' }, root: { type: 'string', default: path.join(import.meta.dirname, '../..') }, keep: { type: 'string', default: path.join(os.tmpdir(), 'museum-bugs') }, session: { type: 'string', default: 'museum-bugs' }, pages: { type: 'string', default: '3' }, list: { type: 'boolean' }, card: { type: 'string' }, stay: { type: 'boolean' }, from: { type: 'string' }, all: { type: 'boolean' } } });
const SILENCE = 90000, start = performance.now(), results = [], pages = [], faults = [], split = (s) => s.split(',').filter(Boolean), quote = (s) => `'${s.replaceAll("'", "'\\''")}'`;

await mkdir(o.keep, { recursive: true });
const site = await serve({ root: path.resolve(o.root), over: o.over, more: o.from, async said(name, body) {
  if (name.endsWith('.png')) return writeFile(path.join(o.keep, path.basename(name)), body); const { page, failed, done, alive, errors, ...r } = JSON.parse(body), from = pages[page]; from.heard = performance.now(); if (alive) return;
  if (failed) return from.end(failed); if (done) { faults.push(...errors); return from.end(); } results.push(r);
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.family.padEnd(9)} ${(r.world ?? 'museum').padEnd(9)} ${String(r.tries).padStart(3)} tried ${(r.ms / 1000).toFixed(1).padStart(5)} s${r.note ? '  ' + r.note : ''}${r.card === 'other' ? '  on the other card' : ''}`);
  if (!r.ok) console.log(`       ${r.what.replaceAll('\n', '\n       ')}\n       again:   node tests/bugs/run.mjs ${o.from ? `--from ${o.from} ` : ''}${r.family}${r.world ? ' --world ' + r.world : ''} --replay ${quote(JSON.stringify(r.repro))}${r.card === 'other' ? ' --card other' : ''}${o.over ? ' --over ' + o.over : ''}${r.shot ? `\n       picture: ${path.join(o.keep, r.shot + '.png')}` : ''}`);
} });
const sh = promisify(execFile), ab = (session, ...a) => sh('agent-browser', a, { timeout: 120000, env: { ...process.env, AGENT_BROWSER_SESSION: session, AGENT_BROWSER_ARGS: '--no-sandbox,--use-gl=angle,--use-angle=vulkan,--enable-features=Vulkan,--ignore-gpu-blocklist' } }).then((r) => r.stdout, (e) => { throw new Error(`agent-browser ${a[0]}: ${e.stdout ?? ''}${e.stderr ?? ''}${e.message}`); });
async function open(session, card) { for (let i = 0; ; i++) try { await ab(session, 'open', 'about:blank'); await ab(session, 'set', 'viewport', '640', '360'); await ab(session, 'open', `${site.url}?full&day${card === 'other' ? '&othercard' : ''}`); return await ab(session, 'wait', '--fn', "document.body.classList.contains('ready')&&!!window.portal"); } catch (e) { if (i === 2) throw e; } }
// One browser page, working through its share of the worlds. Resolves to what broke it, if anything did.
async function work(page, worlds, whole, card, families) {
  const session = `${o.session}${page ? '-' + (page + 1) : ''}`, last = () => results.at(-1) ? `${results.at(-1).family} ${results.at(-1).world ?? ''}` : 'the start'; let quiet;
  try {
    await open(session, card); const over = new Promise((end) => { pages[page] = { heard: performance.now(), end }; quiet = setInterval(() => { if (performance.now() - pages[page].heard > SILENCE) end(`nothing heard from the page for ${SILENCE / 1000} s, after ${last()}`); }, 1000); });
    const plan = { page, card, whole, worlds, families, seed: +o.seed, ...o.from && { from: '/_more/' }, all: !!o.all, ...o.tries && { tries: +o.tries }, ...o.replay && { replay: JSON.parse(o.replay) } };
    await ab(session, 'eval', `import('/_bugs/page.js').then(()=>bugs.run(${JSON.stringify(plan)})).catch((e)=>fetch('/_bugs/say/failed',{method:'POST',body:JSON.stringify({page:${page},failed:String(e?.stack??e)})}));1`); return await over;
  } catch (e) { return String(e.message ?? e); } finally { clearInterval(quiet); if (o.stay) console.log(`page left open at ${site.url}, session ${session}`); else await ab(session, 'close').catch(() => {}); }
}

const read = (n) => readFile(path.join(import.meta.dirname, n), 'utf8'), names = o.from ? (await readdir(o.from)).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort() : [...(await read('page.js')).match(/FAMILIES = \[(.*?)\]/)[1].matchAll(/\w+/g)].map(String), text = {}; for (const n of names) text[n] = o.from ? await readFile(path.join(o.from, n + '.js'), 'utf8') : await read(`families/${n}.js`);
for (const n of families) if (!text[n]) throw new Error(`there is no family ${n}; see --list`);
let code = 1; if (o.list) {
  for (const n of names) console.log(n.padEnd(9), text[n].match(/^ {2}says: ['`](.*)['`],$/m)[1].replace(/\$\{.*?\}/g, 'n') + (/^ {2}cards: true,$/m.test(text[n]) ? ' (on two cards)' : '')); code = 0;
} else {
  const { hall, inside } = await import('data:text/javascript,' + encodeURIComponent(await readFile(path.resolve(o.root, 'web/museum.js'), 'utf8'))), all = split(o.world).length ? split(o.world) : [...hall, ...Object.values(inside).flat().map((c) => c.world)], n = o.stay ? 1 : Math.min(+o.pages, all.length);
  const asked = families.length ? families : names, both = asked.filter((n) => o.card === 'other' || /^ {2}cards: true,$/m.test(text[n])), turns = [...o.card === 'other' ? [] : [['this', asked]], ...o.card === 'this' || !both.length ? [] : [['other', both]]];
  const broken = (await Promise.all(Array.from({ length: n }, async (_, i) => { for (const [card, list] of turns) { const b = await work(i, all.filter((_, j) => j % n === i), !o.world && i === n - 1, card, list); if (b) return b; } }))).filter(Boolean), bad = results.filter((r) => !r.ok), said = {}; for (const e of faults) said[e.split('\n')[0]] = (said[e.split('\n')[0]] ?? 0) + 1;
  for (const b of broken) console.log('BROKEN ' + b); for (const e in said) console.log(`page error, ${said[e]} times: ${e}`);
  console.log(`\n${results.length - bad.length} of ${results.length} hold, ${results.reduce((n, r) => n + r.tries, 0)} cases, ${((performance.now() - start) / 1000).toFixed(0)} s${bad.length ? '. Failed: ' + bad.map((r) => `${r.family}/${r.world ?? 'museum'}${r.card === 'other' ? ' on the other card' : ''}`).join(', ') : ''}`);
  code = broken.length || bad.length || faults.length || !results.length ? 1 : 0;
}
if (!o.stay) { site.close(); process.exit(code); }
