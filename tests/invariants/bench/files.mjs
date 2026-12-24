// What Python wrote and what the page reads: sizes, shapes, packed numbers and colours, for every world, from the real files.
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync } from 'node:fs';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { Page, ROOT } from '../museum.mjs';
import { files as toy } from '../toys.mjs';

// How many bytes one row of each packed file has, as its build.py writes it. (reeds: 16 at the start, then a library of 16 each, then half floats)
const ROW = { walls: 10, bricks: 8, relief: 1, bathers: 14, forms: 20, frost: 14, gold: 14, violet: 14, mount: 36, view2: 16, reeds: 2, canvas: 16, study: 16, bridge: 16 }, STROKES = ['canvas', 'study', 'bridge'];
// A packed file as Python reads it: how long a row is, then the first byte of every row, the second of every row, ... And what the strokes in it are, in the page's own measures.
const unpacked = (file) => { const t = JSON.parse(readFileSync(file, 'utf8')), z = Buffer.from(t, 'base64'); if (z.toString('base64') !== t) throw new Error('not base64 from end to end'); const b = inflateSync(z), row = b[0], n = (b.length - 1) / row, raw = new Uint8Array(b.length - 1); if (n % 1) throw new Error(`${b.length - 1} bytes are no number of rows of ${row}`); for (let i = 0; i < raw.length; i++) raw[i] = b[1 + i % row * n + (i / row | 0)]; return { row, raw }; };
const strokesIn = ({ raw }) => { const d = new DataView(raw.buffer); return Array.from({ length: raw.length / 16 }, (_, i) => { const o = i * 16, h = (j) => d.getUint16(o + j * 2, true); return [h(0) / 10, h(1) / 10, h(2) / 1000, h(3) / 10, h(4) / 10, d.getUint32(o + 12, true) / 100, raw[o + 10], raw[o + 11]]; }); };
const find = (over, p) => [over && path.resolve(over, p), path.join(ROOT, 'web', p)].find((f) => f && existsSync(f));
// The size of a picture, from its first bytes.
function sizeOf(file) {
  const b = Buffer.alloc(65536), fd = openSync(file); readSync(fd, b, 0, b.length, 0); closeSync(fd); if (b.toString('latin1', 1, 4) === 'PNG') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString('latin1', 0, 4) === 'RIFF') { const k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (k === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 16383), 1 + (n >> 14 & 16383)]; } return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; }
  for (let i = 2; i < b.length;) { const m = b[i + 1]; if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } throw new Error('no size in ' + file);
}
let one = null, museum = null; async function page(over) { if (museum && one === over) return museum; const p = new Page({ files: (url) => (url.endsWith('.bin.json') ? readFileSync(find(over, url), 'utf8') : toy(url)), over }); const g = p.globals; p.globals = () => Object.assign(g.call(p), { atob, Uint8Array, Float32Array, Uint32Array, Float64Array }); await p.start(); await p.until(() => p.worlds?.size); for (const w of p.worlds.values()) await ask(p, w.learn().then(() => true)); one = over; return museum = p; }
const ask = async (p, job) => { let r = null, e = null; job.then((v) => { r = v; }, (x) => { e = x; }); for (let i = 0; i < 1e5 && r === null && !e; i++) { if (!(await p.step())) await new Promise((ok) => setTimeout(ok)); } if (e) throw e; return r; };

const LAWS = {
  'every file a world names is there': ({ w, F, at }) => Object.values(F).map((f) => (f.endsWith('.bin') ? f + '.json' : f)).find((f) => !at(f)),
  'the picture has the shape of its frame': ({ w, F, at }) => { const { W, H } = w.D; for (const f of [F.paint, 'flat.jpg']) { const [a, b] = sizeOf(at(f)); if (Math.min(Math.abs(a - b * W / H), Math.abs(b - a * H / W)) > 2) return `${f} is ${a} x ${b}, the frame ${W} x ${H}`; } },
  'the frame in museum.js is the one the picture was measured in': ({ w, S }) => { const f = w.def.frame; for (const [k, v] of [['height', f.H], ['horizon', f.HOR], ['hw', f.HW], ['eye', f.EYE ?? 1.6]]) if (S[k] !== undefined && Math.abs(S[k] - v) > .001) return `${k} is ${S[k]} in scene.json and ${v} in museum.js`; },
  'the library of strokes has the size it says, and every stroke lies in it': ({ F, S, at }) => { const A = S.atlas; if (!A) return; const [a, b] = sizeOf(at(F.atlas)), n = A.strokes.length; if (a !== A.size[0] || b !== A.size[1]) return `${F.atlas} is ${a} x ${b}, scene.json says ${A.size}`; if (n > 512) return `${n} strokes`; const i = A.strokes.findIndex(([x, y, w, h, ...c]) => !(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= a && y + h <= b && c.length >= 3 && c.slice(0, 3).every((q) => q >= 0 && q <= 255))); if (i >= 0) return `stroke ${i}: ${A.strokes[i]}`; for (const [k, [from, m]] of Object.entries(A.ranges)) if (!(from >= 0 && m > 0 && from + m <= n)) return `group ${k} is ${m} from ${from}, of ${n}`; },
  'every stroke of the canvas lies in the picture, in front of the painter, and the layers come one after another': ({ w, F, at }) => { const { W, H } = w.D; for (const k of STROKES) { const f = Object.values(F).find((g) => g === `${k}.bin`); if (!f) continue; const rows = strokesIn(unpacked(at(f + '.json'))), i = rows.findIndex(([x, y, , , , z, , layer], j) => k === 'canvas' && (x > W + 40 || y > H + 40) || z <= 0 || layer < (rows[j - 1]?.[7] ?? 0)); if (i >= 0) return `${f}, row ${i}: ${rows[i]}`; } },
  'the sky is twice half as high as it is wide': ({ F, at, w }) => { if (!F.sky || w.def.sky === false || w.name === 'stacks') return; const [a, b] = sizeOf(at(F.sky)); if (b & 1 || a % 2) return `${F.sky} is ${a} x ${b}`; },
  'no more than four pictures stand in a world, no more than 24 hang in the hall': ({ w, p }) => { if (w.kids.length > 4) return `${w.kids.length} in ${w.name}`; if (p.root.kids.length > 24) return `${p.root.kids.length} in the hall`; },
};
export default {
  says: 'what the build wrote is what the page reads: every file there, every size and frame as it says, packed numbers and colours the same after unpacking, whichever way the browser does it',
  async *cases(r, all) {
    yield { first: true }; yield { left: true }; for (const short of ['water', 'path']) for (let i = 0; i < 10; i++) yield { short, seed: r() * 1e9 | 0 }; const p = await page(null); for (const n of p.worlds.keys()) { for (const law of Object.keys(LAWS)) yield { world: n, law }; for (const f of ['canvas.bin', ...Object.values(p.worlds.get(n).def.files ?? {})]) if (f?.endsWith('.bin')) for (const old of [false, true]) yield { bin: `worlds/${n}/${f}`, old }; }
    for (let i = 0; i < (all ? 400 : 20); i++) yield { tint: r() * 1e9 | 0 }; for (let i = 0; i < (all ? 400 : 20); i++) yield { order: r() * 1e9 | 0, n: r() * 60 | 0 };
  },
  async check({ first, left, world, law, bin, old, tint, order, n, short, seed: from, over }) {
    const p = await page(over ?? null), bad = (law, what) => ({ law, what: `${law}: ${what}` });
    if (first) {                                                        // what index.html asks for before any code runs: all code that opening the hall and the first world takes, and the first picture
      const text = readFileSync(find(over, 'index.html'), 'utf8'), asked = [...text.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]), one = [...p.worlds.keys()][0], need = new Set(), look = (f) => { if (need.has(f)) return; need.add(f); for (const [, g] of readFileSync(find(over, f), 'utf8').matchAll(/^(?:import|export) .*?from '(\.[^']+)';/gm)) look(path.join(path.dirname(f), g)); };
      for (const f of ['main.js', `worlds/${one}/world.js`]) look(f); const odd = [...[...need].filter((f) => !asked.includes(f)), ...asked.filter((f) => !need.has(f))]; const early = [...text.matchAll(/'([^']+)': fetch\('([^']+)'\)/g)].flatMap((m) => [m[1], m[2]]);
      return odd.length ? bad('index.html asks beforehand for the code it takes to open, and no other', odd.join(', ')) : early.length !== 2 || early.some((f) => f !== `worlds/${one}/flat.jpg`) ? bad('index.html asks beforehand for the first picture', `${early}, not that of ${one}`) : null;
    }
    if (left) { const raw = [over, path.join(ROOT, 'web')].flatMap((d) => (d && existsSync(path.join(d, 'worlds')) ? readdirSync(path.join(d, 'worlds'), { recursive: true }) : [])).filter((f) => /\.(bin|png)$/.test(f)); return raw.length ? bad('what a build wrote is packed', `${raw.join(', ')}: run tools/pack_bins.py, the page reads the packed one`) : null; }
    if (world) { const w = p.worlds.get(world), F = Object.fromEntries(Object.entries({ paint: 'painting.jpg', atlas: 'strokes.webp', sky: 'sky.webp', ground: 'ground.webp', canvas: 'canvas.bin', scene: 'scene.json', ...w.def.files }).filter(([, f]) => f)), at = (f) => find(over, `worlds/${world}/${f}`), S = JSON.parse(readFileSync(at('scene.json'))), what = LAWS[law]({ w, F, S, at, p }); return what ? bad(law, `${world}: ${what}`) : null; }
    if (bin) {                                                          // old: as a browser does it that can't unpack base64 by itself
      const k = path.basename(bin, '.bin'), has = Uint8Array.fromBase64; if (!ROW[k]) return bad('the test knows how long a row is', bin); let is, got; try { is = unpacked(find(over, bin + '.json')); if (is.row !== ROW[k]) throw new Error(`rows of ${is.row} bytes, not ${ROW[k]}`); } catch (e) { return bad('packed numbers are whole', `${bin}: ${e.message}`); }
      try { if (old) delete Uint8Array.fromBase64; got = await ask(p, p.gljs.numbers(bin)); } catch (e) { return bad('packed numbers come out as they went in', `${bin}: ${e.message}`); } finally { Uint8Array.fromBase64 = has; }
      if (Buffer.compare(is.raw, new Uint8Array(got))) return bad('packed numbers come out as they went in', `${bin}, ${old ? 'the old way' : 'at once'}: ${got.byteLength} bytes, not ${is.raw.length}, or others`);
      if (STROKES.includes(k)) { const want = strokesIn(is).flat(), c = p.gljs.strokes(got), i = want.findIndex((v, j) => Math.fround(v) !== c[j]); if (i >= 0 || c.length !== want.length) return bad('a stroke on the page is the one that was written', `${bin}, number ${i} of ${want.length}: ${c[i]}, not ${want[i]}`); } return null;
    }
    if (short) {                                                        // the nearest of many, worked out by leaving out what is surely further off, and the long way
      const r = p.gljs.random(from), clamp = p.gljs.clamp, near = (x, z, [a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); }, pairs = (l) => l.slice(1).map((b, i) => [l[i], b]);
      const { makePlan, N, X0, Z0 } = p.modules.get('worlds/harbour/plan.js').namespace, { pathDist, PATH, CLEAR } = p.modules.get('worlds/jungle/grow.js').namespace; let far = 0, at = '';
      if (short === 'water') { const S = JSON.parse(readFileSync(find(over, 'worlds/harbour/scene.json'))); p.plan ??= await ask(p, makePlan(S)); for (let i = 0; i < 2000; i++) { const x = r() * N | 0, z = r() * N | 0, d = Math.abs(Math.abs(p.plan.map[(z * N + x) * 4]) - Math.min(30, ...pairs([...S.water, S.water[0]]).map((q) => near(X0 + x + .5, Z0 + z + .5, q)))); if (d > far) { far = d; at = `${x}, ${z}`; } } }
      else for (let i = 0; i < 2000; i++) { const x = (r() - .5) * 60, z = r() * 80 - 10, d = Math.abs(pathDist(x, z) - Math.min(...pairs(PATH).map((q) => near(x, z, q) - .55), ...CLEAR.map(([a, b, c]) => Math.hypot(x - a, z - b) - c))); if (d > far) { far = d; at = `${x}, ${z}`; } }
      return far > 1e-5 ? bad('what is left out was not the nearest', `${short} at ${at} is ${far} m off`) : null;
    }
    const seed = p.gljs.random(tint ?? order);
    if (tint !== undefined) { const { packTint } = p.modules.get('engine/brush.js').namespace, c = [0, 1, 2].map(() => .2 + seed() * 1.8), f = new Float32Array([packTint(...c)]), b = new Uint8Array(f.buffer); for (let i = 0; i < 3; i++) if (Math.abs(b[i] / 128 - Math.min(220 / 128, Math.max(40 / 128, c[i]))) > .5 / 128 + 1e-6) return bad('a colour keeps its value on the way to the card', `${c} became ${[...b].map((x) => x / 128)}`); return b[3] ? bad('a colour keeps its value on the way to the card', 'something in the last byte, which could make it no number at all') : null; }
    const rows = Array.from({ length: n }, (_, i) => [seed() * 5 | 0, i, seed()]), all = p.gljs.inOrder(new Float32Array(rows.flat()), (i, a) => rows[i][0], 3), want = rows.map((q) => q.map(Math.fround)).sort((a, b) => a[0] - b[0] || a[1] - b[1]).flat(); return want.some((x, i) => x !== all[i]) || all.length !== n * 3 ? bad('putting rows in order loses none, doubles none, and keeps equals as they were', `${n} rows`) : null;
  },
  simpler: () => [],
};
