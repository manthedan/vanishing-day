#!/usr/bin/env node
// Somebody who knows the answers plays after hours from beginning to end, in a browser. It gives the game away. See README.md.
//
//   node tests/after/play.mjs                     everything, in one go: about five minutes on a graphics card
//   node tests/after/play.mjs quiet door          only these, as if that night had just begun
//   node tests/after/play.mjs bird ours --won     these, with everything found and the last picture open
//   --phone        a small upright screen, with a finger           --size 960x540   the window
//   --shots DIR    pictures on the way                             --soft           without a graphics card: slow, for one or two at a time
//   --url URL      a museum that is already served somewhere, instead of the one in web/
//   --save JSON    what has been found already                     --list           what there is
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { serve } from '../bugs/serve.mjs';

export const ALL = ['entrance', 'leaves', 'quiet', 'rockets', 'light', 'gold', 'weight', 'sign', 'door', 'fright', 'stars', 'cold', 'road', 'red', 'lamp', 'box', 'sound', 'border', 'first', 'lay:wrong', 'bird', 'theirs', 'ours', 'free', 'tidy'];
const { values: o, positionals } = parseArgs({ allowPositionals: true, options: { phone: { type: 'boolean' }, size: { type: 'string' }, shots: { type: 'string' }, soft: { type: 'boolean' }, url: { type: 'string' }, save: { type: 'string' }, won: { type: 'boolean' }, list: { type: 'boolean' } } });
if (o.list) { console.log(ALL.join('\n')); process.exit(0); }
const names = positionals.length ? positionals : ALL, { chromium } = createRequire(path.resolve('x.js'))(process.env.PLAYWRIGHT ?? 'playwright-core');
const NIGHT = { v: 1, night: true, letter: 'bird', has: [], on: [], book: true, seen: { night: 1 } }, WON = { has: ['quiet', 'cold', 'light', 'weight', 'road', 'door', 'gold', 'fright', 'sound'], on: ['quiet', 'cold', 'light', 'weight', 'road', 'door', 'gold', 'fright', 'sound'], open: true, red: 'on', box: 'open', leaves: ['wood', 'round', 'tiger', 'stars'] };
const save = names[0] === 'entrance' ? null : { ...NIGHT, ...(o.won ? WON : {}), ...(o.save ? JSON.parse(o.save) : {}) };
const [w, h] = (o.size ?? (o.phone ? '390x844' : o.soft ? '160x90' : '960x540')).split('x').map(Number), site = o.url ? { url: o.url.replace(/\/?$/, '/'), close() {} } : await serve({ root: path.join(import.meta.dirname, '../..'), plain: true });
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: o.soft ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] : ['--no-sandbox', '--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: w, height: h }, ...(o.phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) }), page = await context.newPage(), heard = new Set();
const noise = /ReadPixels|willReadFrequently|CONTEXT_LOST_WEBGL: loseContext/, note = (t) => { if (!noise.test(t) && !heard.has(t)) { heard.add(t); console.log('  !  ' + t.slice(0, 1200)); } };
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && note(m.text())); page.on('pageerror', (e) => note(e.stack ?? String(e)));
await page.route('**/_after/player.js', async (r) => r.fulfill({ contentType: 'text/javascript', body: await readFile(path.join(import.meta.dirname, 'player.js'), 'utf8') }));
if (save) await page.addInitScript((s) => { if (!localStorage.getItem('after-hours')) localStorage.setItem('after-hours', s); }, JSON.stringify(save));
await page.goto(site.url + '?full'); await page.waitForFunction(() => window.portal && document.body.classList.contains('ready'), null, { timeout: 180000 });
if (o.shots) { await mkdir(o.shots, { recursive: true }); await page.exposeFunction('shot', (n) => page.screenshot({ path: path.join(o.shots, n + '.jpg'), type: 'jpeg', quality: 88 }).then(() => {})); }
await page.addScriptTag({ type: 'module', url: '/_after/player.js' }); await page.waitForFunction(() => window.player);
let bad = 0; for (const n of names) {
  const [name, arg] = n.split(':'), r = await page.evaluate(([n, a]) => window.player.play(n, a), [name, arg]); if (!r.ok) bad++;
  console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${n.padEnd(10)} ${r.ok ? (r.ms / 1000).toFixed(1).padStart(6) + ' s' : r.what}${r.said.length ? '\n       ' + r.said.join(' | ') : ''}`);
}
console.log(bad || heard.size ? `${bad} of ${names.length} failed, ${heard.size} complaints from the page` : `all ${names.length} hold`); await browser.close(); site.close(); process.exit(bad || heard.size ? 1 : 0);
