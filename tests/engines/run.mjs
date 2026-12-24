#!/usr/bin/env node
// The museum in other browsers' engines: WebKit (Safari's) and Firefox. See README.md.
//
//   node tests/engines/run.mjs webkit [world ...]    is every world painted the same with and without the helper that unpacks pictures, and do its pictures keep their colours where they are clear?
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
// The pictures with clear parts whose colours under those have not come through to the card: all black there, though the file has some. In the file the colours are a whole picture of their own, the last piece of it.
async function faded(name) {
  const E = await import('/engine/gl.js'), g = E.gl, w = portal.worlds.get(name), out = [], read = async (i) => { const t = await E.textureInSteps(i, { mips: false }), f = g.createFramebuffer(), d = new Uint8Array(i.width * i.height * 4); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.readPixels(0, 0, i.width, i.height, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(f); g.deleteTexture(t); return d; };
  for (const [k, blob] of Object.entries(w.files)) {
    if (!(blob instanceof Blob)) continue; const b = new Uint8Array(await blob.arrayBuffer()), is = (at, t) => [...t].every((c, j) => b[at + j] === c.charCodeAt(0)); if (!is(8, 'WEBPVP8X')) continue;
    let at = 12, clear = false; const size = (i) => b[i + 4] + b[i + 5] * 256 + b[i + 6] * 65536; while (at < b.length && !is(at, 'VP8 ')) { clear ||= is(at, 'ALPH'); at += 8 + size(at) + size(at) % 2; } if (!clear) continue;
    const head = b.slice(0, 12), n = b.length - at + 4; for (let j = 0; j < 4; j++) head[4 + j] = n >>> 8 * j; const want = await read(await createImageBitmap(new Blob([head, b.slice(at)], { type: 'image/webp' }), { colorSpaceConversion: 'none' })), got = await read(await E.unpack(blob)); let off = 0; for (let j = 0; j < got.length; j += 4) if (got[j] !== want[j] || got[j + 1] !== want[j + 1] || got[j + 2] !== want[j + 2]) off++; if (off) out.push(`${k}: ${(400 * off / got.length).toFixed(1)}% of it has another colour than the file`);
  } return out;
}
// One walk through all worlds. Gives back name -> digest of what was seen.
async function walk(as, dir, { helper = true, over } = {}) {
  const site = await serve({ root: dir, over, plain: true }), page = await browser.newPage({ viewport: { width: 960, height: 540 } }), seen = new Map(); page.on('pageerror', (e) => said.push(`${as}: ${e.message}`)); page.on('console', (m) => m.type() === 'error' && said.push(`${as}: ${m.text()}`));
  if (!helper) await page.addInitScript(() => { window.Worker = undefined; });
  await page.goto(site.url + '?full'); await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 120000 });
  for (const n of asked.length ? asked : await page.evaluate(() => [...portal.worlds.keys()])) { const r = await page.evaluate(look, n), png = Buffer.from(r.png, 'base64'); if (r.error || r.empty) said.push(`${as}: ${n}: ${r.empty ? 'nothing to see' : `card error ${r.error}`}`); if (o.keep) { await mkdir(path.join(o.keep, as), { recursive: true }); await writeFile(path.join(o.keep, as, n + '.png'), png); } seen.set(n, createHash('sha256').update(png).digest('hex')); if (as === 'helper') for (const t of await page.evaluate(faded, n)) said.push(`${n}: ${t}`); }
  await page.close(); site.close(); return seen;
}
const now = await walk('helper', root, { over: o.over }), others = [['without the helper', await walk('no helper', root, { helper: false, over: o.over })], ...o.old ? [['by the older museum', await walk('old', path.resolve(o.old))]] : []]; let bad = 0;
for (const [n, d] of now) { const not = others.filter(([, s]) => s.get(n) !== d).map(([as]) => as); if (not.length) bad++; console.log(`${not.length ? 'FAIL' : 'ok  '} ${n.padEnd(9)} ${not.length ? 'painted differently ' + not.join(' and ') : 'the same'}`); }
for (const s of new Set(said)) console.log('      ', s); console.log(`\n${kind} ${browser.version()}: ${bad || said.length ? `${bad} worlds differ, ${said.length} complaints` : 'all as it should be'}, ${now.size} worlds, ${((performance.now() - start) / 1000).toFixed(0)} s`); await browser.close(); process.exit(bad || said.length ? 1 : 0);
