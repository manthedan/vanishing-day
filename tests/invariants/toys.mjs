// Small painted worlds that do everything on the graphics card that the real ones do, in the same order and with the same pauses, but with next to nothing in them.
// Where each habit comes from: textures put first and looked up again (jatte, rocket), programs given another name after they were made (shower, rocket), a mirror made while drawing or while building and given back in free() (harbour, keitele), files used up by the first build (garden, rocket), sprites, ground and sky (field, garden), a build that isn't async (keitele).
import { deflateSync } from 'node:zlib';
const head = `import { gl, UNIT, breathe, compile, textureInSteps } from '../../engine/gl.js'; import { emptyArray, laySky } from '../../engine/world.js'; import { front } from '../../engine/visitor.js';
const mirror = () => { const t = gl.createTexture(), rb = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); return { t, rb, fb, free() { gl.deleteTexture(t); gl.deleteRenderbuffer(rb); gl.deleteFramebuffer(fb); } }; };
const quads = (b) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); };`;
const about = (n) => `about: { who: 'who', title: '${n}', when: '', lines: [] }`;
const frame = `frame: { H: 900, HOR: 400, HW: 1.8, EYE: 2 }`;

export const KINDS = {
  // The least a world can be.
  plain: (n) => `${head} export default { ${about(n)}, ${frame}, files: { atlas: null, sky: null, ground: null }, step(w) { if (!w.ready) throw new Error('step before it is ready'); } };`,
  // Looks up and renames what the engine made, and pauses in between.
  picky: (n) => `${head} export default { ${about(n)}, ${frame}, files: { atlas: null, sky: null, ground: null, more: 'more.webp' }, whole: true,
    async setup(w) { w.state.n = 0; await breathe(); w.spriteData = new Float32Array(12); }, *solids(b, w) { yield; b.stroke([0, 1, 9], [1, 0, 0], .3, { rgb: [9, 9, 9], groups: ['a'] }); },
    programs: () => ({ extra: ['v', 'f'] }),
    async build(w, { buffer, unpack, addTexture }) { const s = w.state, i = await unpack(w.files.more); if (gl.isContextLost()) return; await breathe(1); w.tex.unshift([UNIT.uExtra3, await textureInSteps(i)]); s.paint = w.tex.find(([u]) => u === UNIT.uPaint)[1]; w.P.late = w.P.extra; delete w.P.extra; await breathe(1); w.B.late = buffer(new Float32Array(8), [4, 4], true); s.mirror = mirror(); addTexture(UNIT.uExtra4, s.mirror.t); },
    free({ state: s }) { if (s.mirror) { gl.deleteFramebuffer(s.mirror.fb); gl.deleteRenderbuffer(s.mirror.rb); s.mirror = null; } },
    draw(w, V) { w.use(w.P.late, V); gl.bindTexture(gl.TEXTURE_2D, w.state.paint); gl.bindFramebuffer(gl.FRAMEBUFFER, w.state.mirror.fb); quads(w.B.late); },
    reset(w) { w.state.n = 0; w.updateSprites(); }, step(w) { if (!w.ready) throw new Error('step before it is ready'); w.state.n++; } };`,
  // Uses up a file in its first build, and makes its mirror while drawing.
  lazy: (n) => `${head} export default { ${about(n)}, ${frame}, sky: { groups: ['a'], layers: [[4, 1]] }, files: { ground: null, once: 'once.json' },
    async build(w, { buffer }) { const s = w.state; if (!s.rows) { await breathe(1); s.rows = new Float32Array(w.files.once); await breathe(1); w.files.once = null; } w.B.rows = buffer(s.rows, [4, 4], true); await breathe(1); w.P.sky2 = w.P.sky; delete w.P.sky; },
    free({ state: s }) { s.mirror?.free(); s.mirror = null; },
    draw(w, V) { const s = w.state; if (V.mode === 1) { if (!s.mirror || !gl.isTexture(s.mirror.t)) { s.mirror?.free(); s.mirror = mirror(); } gl.bindFramebuffer(gl.FRAMEBUFFER, s.mirror.fb); gl.bindTexture(gl.TEXTURE_2D, s.mirror.t); } w.use(w.P.sky2, V); laySky(w.B.sky); quads(w.B.rows); },
    step(w) { if (!w.ready) throw new Error('step before it is ready'); } };`,
};
// Strokes as tools/pack_bins.py writes them: sixteen bytes each, and first the first byte of all of them.
export const pack = (rows, row = 16) => { const b = Buffer.alloc(rows.length * 16); rows.forEach(([x, y, a, l, w, z, kind, layer], i) => { const o = i * 16; [x, y, a, l, w].forEach((v, j) => b.writeUInt16LE(v, o + j * 2)); b[o + 10] = kind; b[o + 11] = layer; b.writeUInt32LE(z, o + 12); }); const c = [row]; for (let j = 0; j < 16; j++) for (let i = 0; i < rows.length; i++) c.push(b[i * 16 + j]); return JSON.stringify(deflateSync(Buffer.from(c)).toString('base64')); };
const scene = { atlas: { size: [64, 64], strokes: [[0, 0, 9, 9, 90, 90, 90]], ranges: { a: [0, 1] } } }, canvas = pack([[2000, 1000, 100, 90, 20, 9000, 1, 0], [8000, 4000, 0, 90, 20, 900, 5, 1]]);
// What the server has for the toys. url: worlds/<name>/<file>
export const files = (url) => (url.endsWith('canvas.bin.json') ? canvas : url.endsWith('scene.json') ? scene : url.endsWith('once.json') ? [1, 2, 3, 4, 5, 6, 7, 8] : 'picture');
// A museum of toys: kinds hang along the walls, inner ones stand inside the first.
export function toys(kinds, inner = []) {
  const defs = {}, hall = kinds.map((k, i) => { const n = `${k}${i}`; defs[n] = KINDS[k](n); return n; }), inside = {};
  if (inner.length) inside[hall[0]] = inner.map((k, i) => { const n = `in${k}${i}`; defs[n] = KINDS[k](n); return { world: n, at: [i ? 9 : -9, 12], yaw: i ? 1.2 : -1.2 }; });
  const pictures = Object.fromEntries(Object.keys(defs).map((n) => [n, { frame: { H: 900, HOR: 400, HW: 1.8, EYE: 2 }, about: { who: 'who', title: n, when: '', lines: [] } }]));
  return { defs, museum: { hall, inside, pictures }, files };
}
