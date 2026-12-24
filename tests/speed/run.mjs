#!/usr/bin/env node
// How long a visitor waits. See README.md.
//
//   node tests/speed/run.mjs                      the museum as it is, about half an hour
//   node tests/speed/run.mjs --old DIR            and an older one in turns with it (DIR has a folder web/ in it)
//   node tests/speed/run.mjs open stroll          only these: open worlds stroll still memory
//   --setting full,home,phone    --turns N (10)   --world a,b     --zip: the server packs text, as most hosts do
//   --save FILE   every number, as JSON           --session S     --port N: old is served on the port after it
import { writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { serve } from '../bugs/serve.mjs';
import { open } from './browser.mjs';

const ALL = ['open', 'worlds', 'stroll', 'still', 'memory'], { values: o, positionals } = parseArgs({ allowPositionals: true, options: { old: { type: 'string' }, setting: { type: 'string', default: 'full,home,phone' }, turns: { type: 'string', default: '10' }, world: { type: 'string', default: '' }, zip: { type: 'boolean', default: false }, save: { type: 'string' }, session: { type: 'string', default: 'museum-speed' }, port: { type: 'string', default: '0' } } });
const what = positionals.length ? positionals : ALL; for (const w of what) if (!ALL.includes(w)) throw new Error(`there is no ${w}; there are ${ALL}`);
const here = import.meta.dirname, kit = readFileSync(path.join(here, 'page.js'), 'utf8'), probe = readFileSync(path.join(here, '../bugs/probe.js'), 'utf8'), port = +o.port, set = { keep: 3600, zip: o.zip, plain: true };
const sites = [...o.old ? [['old', await serve({ root: path.resolve(o.old), port: port && port + 1, ...set })]] : [], ['new', await serve({ root: path.join(here, '../..'), port, ...set })]];
const all = [], b = await open(o.session), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const note = (setting, name, side, state, r) => { all.push({ setting, name, side, state, ...r, others: +os.loadavg()[0].toFixed(1) }); };

// Everything that comes over the wire while f runs, with the moment it came.
async function wired(f) { const got = []; let t0 = 0; const hear = ({ method, params: p }) => { if (method === 'Network.requestWillBeSent' && p.type === 'Document') t0 = p.timestamp; if (method === 'Network.dataReceived' && p.encodedDataLength) got.push([p.timestamp, p.encodedDataLength]); }; b.heard.add(hear); try { const r = await f(); await sleep(100); return [r, (ms = Infinity) => got.reduce((n, [t, k]) => n + (t - t0 <= ms / 1000 ? k : 0), 0) / 1e6]; } finally { b.heard.delete(hear); } }
// First to an empty page, until nothing of the last visit is on the line any more.
let pictures = 0;
async function visit(site, extra, most = 110) { await b.blank(); await sleep(1200); const [r, mb] = await wired(async () => { await b.go(`${site.url}?full${extra}`); await b.run(`new Promise((ok, no) => { const end = performance.now() + ${most * 1000}, f = () => speed.walk ? ok() : performance.now() > end ? no(new Error('the museum never opened')) : setTimeout(f, 20); f(); })`); return b.run('({ drawn: speed.drawn, walk: speed.walk, gaps: speed.smooth(speed.gaps), pictures: portal.worlds.size })'); }); pictures ||= r.pictures; if (r.pictures !== pictures) throw new Error(`${r.pictures} pictures in the museum, not ${pictures}`); return [r, mb]; }
// Once for nothing, at full speed: a browser that has just started takes the card away once more, now and then forgets to give it back, and has read no shader before.
async function warmUp() { await b.sit('full', kit); for (const [, site] of sites) for (let i = 0; ; i++) try { await visit(site, '', 12); break; } catch (e) { if (i === 5) throw e; } }

const rows = async (setting, turns, f) => { const extra = await b.sit(setting, kit); for (let i = 0; i < turns; i++) for (const [side, site] of i % 2 ? [...sites].reverse() : sites) { await f(side, site, extra); process.stderr.write('.'); } process.stderr.write('\n'); };
try {
  await warmUp(); for (const setting of o.setting.split(',')) {
    if (what.includes('open')) await rows(setting, +o.turns, async (side, site, extra) => {
      for (const state of ['cold', 'warm']) { if (state === 'cold') await b.forget(); const [r, mb] = await visit(site, extra); note(setting, 'open', side, state, { drawn: r.drawn, drawnMB: mb(r.drawn), walk: r.walk, walkMB: mb(r.walk), late: r.gaps.lateMs, longest: r.gaps.longest }); await sleep(300); }
    });
    if (what.includes('worlds')) await rows(setting, Math.max(1, Math.round(+o.turns / 3)), async (side, site, extra) => {
      await visit(site, extra); await b.run('speed.quiet()'); const names = o.world ? o.world.split(',') : await b.run('speed.names()');
      for (const n of names) for (const state of ['cold', 'warm']) { if (state === 'cold') await b.forget(); const [r, mb] = await wired(() => b.run(`speed.world('${n}')`)); note(setting, 'world ' + n, side, state, { ...r, MB: mb() }); }
    });
    if (what.includes('stroll') && setting !== 'home') await rows(setting, Math.max(1, Math.round(+o.turns / 2)), async (side, site, extra) => { await visit(site, extra); await sleep(1500); const r = await b.run('speed.stroll()'); note(setting, 'stroll', side, 'warm', r); });
    if (what.includes('still') && setting !== 'home') await rows(setting, +o.turns, async (side, site, extra) => { await visit(site, extra); note(setting, 'still', side, 'warm', await b.run('speed.still()')); });
    // The most there ever was at once, of what the museum put on the card, and of the page's own memory.
    if (what.includes('memory') && setting !== 'home') { const extra = await b.sit(setting, `${probe}\n${kit}\n{ speed.most = 0; const f = () => { speed.most = Math.max(speed.most, probe.count().bytes); setTimeout(f, 30); }; f(); }`); for (const [side, site] of sites) {
      await b.blank(); await sleep(1500); let page = 0, on = true; const watch = (async () => { while (on) { const list = (await b.pid()).filter((q) => q.type === 'renderer').map((q) => { try { return +readFileSync(`/proc/${q.id}/smaps_rollup`, 'utf8').match(/^Pss:\s+(\d+)/m)[1] / 1024; } catch { return 0; } }); page = Math.max(page, ...list); await sleep(100); } })();
      await visit(site, extra); await sleep(1500); await b.run('speed.stroll()'); on = false; await watch; note(setting, 'memory', side, 'warm', { cardMB: await b.run('speed.most / 1e6'), pageMB: page });
    } }
  }
} finally { if (o.save) await writeFile(o.save, JSON.stringify(all)); await b.close(); for (const [, s] of sites) s.close(); }

// ---------- the table ----------
const at = (v, q) => { const s = [...v].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(s.length * q) - 1)]; }, show = (x) => (x === undefined ? '-' : x >= 100 ? x.toFixed(0) : x.toFixed(x < 10 ? 2 : 1));
const KEYS = { open: ['drawn', 'drawnMB', 'walk', 'walkMB', 'longest', 'late'], world: ['load', 'ready', 'MB', 'longest', 'lateMs'], stroll: ['longest', 'late', 'lateMs', 'p99', 'median', 'hung'], still: ['before', 'inside'], memory: ['cardMB', 'pageMB'] };
console.log('p50 / p95, in milliseconds or MB'); const groups = new Map(); for (const r of all) { const k = `${r.setting}|${r.name}|${r.state}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
for (const [k, list] of groups) for (const key of KEYS[k.split('|')[1].split(' ')[0]]) { const of = (side) => { const v = list.filter((r) => r.side === side).map((r) => r[key]); return v.length ? [at(v, .5), at(v, .95)] : null; }, a = of('old'), c = of('new'); console.log(`${k.replaceAll('|', ' ').padEnd(28)} ${key.padEnd(8)} ${a ? `old ${show(a[0]).padStart(7)} / ${show(a[1]).padStart(7)}   ` : ''}new ${show(c[0]).padStart(7)} / ${show(c[1]).padStart(7)}${a && c[0] ? `   ${(a[0] / c[0]).toFixed(1)} x` : ''}`); }
console.log(`load average ${Math.min(...all.map((r) => r.others))} to ${Math.max(...all.map((r) => r.others))}; workers slowed with the page: ${b.workersSlowed ?? 'none seen'}`);
