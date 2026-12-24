#!/usr/bin/env node
// The museum in other browsers' engines: WebKit (Safari's) and Firefox. See README.md.
//
//   node tests/engines/run.mjs webkit [world ...]    is every world painted the same with and without the helper that unpacks pictures?
//   --old DIR      and the same as by the older museum in DIR/web/?
//   --keep DIR     save what was seen, as PNG       --over DIR   take files in DIR before those in web/, to see the test fail
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { serve } from '../bugs/serve.mjs';

const { values: o, positionals: [kind, ...asked] } = parseArgs({ allowPositionals: true, options: { old: { type: 'string' }, keep: { type: 'string' }, over: { type: 'string' } } }); if (!['webkit', 'firefox'].includes(kind)) throw new Error('which engine: webkit or firefox?');
const engine = createRequire(path.resolve('x.js'))(process.env.PLAYWRIGHT ?? 'playwright-core')[kind], root = path.join(import.meta.dirname, '../..'), start = performance.now();
// Firefox has no WebGL without a window; on a machine without a screen: xvfb-run -a.
const browser = await engine.launch({ headless: kind !== 'firefox', firefoxUserPrefs: { 'webgl.force-enabled': true } }), said = [];

// What a visitor sees two metres behind the frame, read from the canvas itself: a screenshot may show the frame before.
async function look(name) {
  const w = portal.worlds.get(name); await portal.only(name); await portal.pose(0, w.D.ZC + 2, 0, 0, { world: name }); portal.render(); const c = document.getElementById('view'), g = c.getContext('webgl2'), { width: W, height: H } = c, d = new Uint8Array(W * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, d);
  const k = document.createElement('canvas'), x = k.getContext('2d'); k.width = W; k.height = H; const i = x.createImageData(W, H); for (let y = 0; y < H; y++) i.data.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let j = 3; j < i.data.length; j += 4) i.data[j] = 255; x.putImageData(i, 0, 0); return { png: k.toDataURL().split(',')[1], error: g.getError(), empty: !d.some((v, j) => j % 4 < 3 && v) };
}
// One walk through all worlds. Gives back name -> digest of what was seen.
async function walk(as, dir, { helper = true, over } = {}) {
  const site = await serve({ root: dir, over, plain: true }), page = await browser.newPage({ viewport: { width: 960, height: 540 } }), seen = new Map(); page.on('pageerror', (e) => said.push(`${as}: ${e.message}`)); page.on('console', (m) => m.type() === 'error' && said.push(`${as}: ${m.text()}`));
  if (!helper) await page.addInitScript(() => { window.Worker = undefined; });
  await page.goto(site.url + '?full'); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 120000 });
  for (const n of asked.length ? asked : await page.evaluate(() => [...portal.worlds.keys()])) { const r = await page.evaluate(look, n), png = Buffer.from(r.png, 'base64'); if (r.error || r.empty) said.push(`${as}: ${n}: ${r.empty ? 'nothing to see' : `card error ${r.error}`}`); if (o.keep) { await mkdir(path.join(o.keep, as), { recursive: true }); await writeFile(path.join(o.keep, as, n + '.png'), png); } seen.set(n, createHash('sha256').update(png).digest('hex')); }
  await page.close(); site.close(); return seen;
}
const now = await walk('helper', root, { over: o.over }), others = [['without the helper', await walk('no helper', root, { helper: false, over: o.over })], ...o.old ? [['by the older museum', await walk('old', path.resolve(o.old))]] : []]; let bad = 0;
for (const [n, d] of now) { const not = others.filter(([, s]) => s.get(n) !== d).map(([as]) => as); if (not.length) bad++; console.log(`${not.length ? 'FAIL' : 'ok  '} ${n.padEnd(9)} ${not.length ? 'painted differently ' + not.join(' and ') : 'the same'}`); }
for (const s of new Set(said)) console.log('      ', s); console.log(`\n${kind} ${browser.version()}: ${bad || said.length ? `${bad} worlds differ, ${said.length} complaints` : 'all the same'}, ${now.size} worlds, ${((performance.now() - start) / 1000).toFixed(0)} s`); await browser.close(); process.exit(bad || said.length ? 1 : 0);
