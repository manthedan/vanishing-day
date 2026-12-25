// The graphics card: one context, shared by every painted world.
export const $ = (id) => document.getElementById(id);
export const canvas = $('view');
export const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
export const say = (m) => { $('note').textContent = m; $('note').hidden = false; $('loading').hidden = true; };
export function fail(m) { say(m); throw new Error(m); }
if (!gl) fail('This page draws with WebGL 2, which this browser has switched off or doesn’t support. A current version of Chrome, Edge, Firefox or Safari should work.');

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
// Between two lists of numbers, one by one; and an angle by the short way round, -PI to PI.
export const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const random = (seed) => { const next = new Int32Array([seed + 0x6D2B79F5]); return () => { const s = next[0]; next[0] = s + 0x6D2B79F5; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// Texture slots, the same in every world. The uExtra slots are free for a world's own use.
export const UNIT = { uPaint: 0, uAtlas: 1, uSprites: 2, uSky: 3, uGround: 4, uExtra: 5, uTab: 6, uImg: 7, uExtra2: 8, uExtra3: 9, uExtra4: 10 };

// With what a shader is told a number, by the kind it asks for: a list for a vec, one for any other.
const TOLD = { [gl.FLOAT]: 'uniform1f', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv', [gl.INT_VEC3]: 'uniform3iv', [gl.INT_VEC4]: 'uniform4iv' };
// Start compiling now; call .done() for the finished program once .busy() is false.
export function compile([vs, fs], name = '') {
  const late = gl.getExtension('KHR_parallel_shader_compile');           // ask every time: in Safari it goes with the card, and who still has the old one is told nothing, ever
  const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p);
  return {
    busy: () => !!late && !gl.isContextLost() && gl.getProgramParameter(p, late.COMPLETION_STATUS_KHR) === false,
    done() {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (gl.isContextLost()) return null; const log = sh.map((o) => gl.getShaderInfoLog(o)).join('') + gl.getProgramInfoLog(p); console.error('SHADER', name, log); throw new Error(`shader ${name}: ${log}`); }
      sh.forEach((o) => gl.deleteShader(o)); const u = {}, how = {};
      for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const { name, type, size } = gl.getActiveUniform(p, i), n = name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, name); how[n] = type === gl.FLOAT && size > 1 ? 'uniform1fv' : TOLD[type] ?? 'uniform1i'; }
      // Tells the shader numbers by the names it has for them, while it is the one in use. What it doesn't ask for is passed over.
      const tell = (values) => { for (const k in values) if (u[k]) gl[how[k]](u[k], values[k]); };
      gl.useProgram(p); tell(UNIT); return { p, u, tell };
    },
    drop() { for (const o of sh) gl.deleteShader(o); gl.deleteProgram(p); },
  };
}
// src: a picture, or with data: [width, height] a list of numbers, four to a pixel. mips: smaller ones for far away. near: only ever one pixel, nothing in between.
export function texture(src, { data, mips = !data, near = !!data, inner = data ? gl.RGBA32F : gl.RGBA8, ...wrap } = {}) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
  if (data) gl.texImage2D(gl.TEXTURE_2D, 0, inner, ...data, 0, gl.RGBA, gl.FLOAT, src);
  else if (src.data) gl.texImage2D(gl.TEXTURE_2D, 0, inner, src.width, src.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data);
  else gl.texImage2D(gl.TEXTURE_2D, 0, inner, gl.RGBA, gl.UNSIGNED_BYTE, src);
  return finish(t, { mips, near, ...wrap });
}
// How the texture bound last is read: made smaller, made larger, and past its sides.
export function sampled(min, mag = gl.LINEAR, wrapX = gl.CLAMP_TO_EDGE, wrapY = gl.CLAMP_TO_EDGE) {
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrapX], [gl.TEXTURE_WRAP_T, wrapY]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
function finish(t, { mips = true, near = false, wrapX, wrapY }) {
  if (mips) gl.generateMipmap(gl.TEXTURE_2D); sampled(near ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, near ? gl.NEAREST : gl.LINEAR, wrapX, wrapY);
  const an = mips && gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}
// A big picture goes to the card a strip at a time, so that the frame being drawn doesn't have to wait for all of it.
export async function textureInSteps(src, how = {}) {
  const { width: w, height: h } = src, t = gl.createTexture(), rows = Math.max(64, 2 ** 20 / w | 0), bind = () => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); }; bind(); gl.texStorage2D(gl.TEXTURE_2D, how.mips === false ? 1 : 1 + Math.log2(Math.max(w, h)) | 0, gl.RGBA8, w, h);
  for (let y = 0; y < h; y += rows) {
    bind(); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const n = Math.min(rows, h - y);
    if (src.data) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, n, gl.RGBA, gl.UNSIGNED_BYTE, src.data, y * w * 4);
    else { gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, n, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); }
    await caughtUp(); if (gl.isContextLost()) return t;
  }
  bind(); finish(t, how); await caughtUp(); return t;
}
export function buffer(data, layout, instanced, usage = gl.STATIC_DRAW, stride = layout.reduce((x, y) => x + y) * data.BYTES_PER_ELEMENT) {
  const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage);
  feed(b, layout, stride, instanced ? 1 : 0, 0, data.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.FLOAT); gl.bindVertexArray(null); return { a, b, n: data.byteLength / stride };
}
// The numbers of buffer b go to the shader's inputs, from input first on, as many to each as layout says. each: 1 when all corners of a stroke get the same row, 0 when every corner has its own.
export function feed(b, layout, stride, each = 1, first = 0, type = gl.FLOAT) {
  gl.bindBuffer(gl.ARRAY_BUFFER, b); let at = 0; layout.forEach((n, i) => { gl.enableVertexAttribArray(first + i); gl.vertexAttribPointer(first + i, n, type, false, stride, at); gl.vertexAttribDivisor(first + i, each); at += n * (type === gl.FLOAT ? 4 : 2); });
}
// Other numbers into a buffer that is there already; of a long list only the first so many.
export const refill = ({ b }, data, count = data.length) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count); };
// A small picture that a world paints anew in every frame, for its water to mirror: { t, w, h }. It is read from slot; paint(draw) fills it, with smaller ones of it for far away.
export function mirror(slot, w, h) {
  const t = gl.createTexture(), z = gl.createRenderbuffer(), fb = gl.createFramebuffer(), was = gl.getParameter(gl.FRAMEBUFFER_BINDING), look = () => { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); };
  look(); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.log2(Math.max(w, h)) | 0, gl.RGBA8, w, h); sampled(gl.LINEAR_MIPMAP_LINEAR); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); gl.bindFramebuffer(gl.FRAMEBUFFER, was);
  return {
    t, w, h, free() { gl.deleteTexture(t); gl.deleteRenderbuffer(z); gl.deleteFramebuffer(fb); },
    paint(draw) {
      const was = gl.getParameter(gl.FRAMEBUFFER_BINDING), port = gl.getParameter(gl.VIEWPORT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.disable(gl.STENCIL_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.viewport(...port); gl.enable(gl.STENCIL_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); look(); gl.generateMipmap(gl.TEXTURE_2D);
    },
  };
}
let empty = null; canvas.addEventListener('webglcontextlost', () => { empty = null; });
const array = (b) => gl.bindVertexArray(b ? b.a : empty ??= gl.createVertexArray());
// Draw strokes: one for each row of b, or only for the first n, each a strip of so many corners. Without b (null) the shader makes them up from their numbers alone.
export const cards = (b, n = b.n, corners = 4) => { array(b); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, corners, n); };
// Draw the triangles of b, or n corners that the shader makes up: without anything, the one triangle that covers the screen. copies: the same so many times, each with its own row of numbers.
export const triangles = (b = null, n = b ? b.n : 3, copies = 0) => { if (!n) return; array(b); if (copies) gl.drawArraysInstanced(gl.TRIANGLES, 0, n, copies); else gl.drawArrays(gl.TRIANGLES, 0, n); };
// Paint that lets through what is behind it, and leaves no depth. Afterwards the strokes are solid again.
export const glaze = (own = gl.SRC_ALPHA, behind = gl.ONE_MINUS_SRC_ALPHA) => { gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendFunc(own, behind); gl.depthMask(false); };
export const solid = () => { gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); };
// Long jobs call breathe() now and then, so the picture on screen keeps moving while a new world is prepared. A message lets everybody else have a turn as a timer does, but comes back at once: not after four milliseconds, nor after a whole second in a tab that nobody looks at.
const bell = new MessageChannel(), turns = []; bell.port1.onmessage = () => turns.shift()(); const pause = () => new Promise((r) => { turns.push(r); bell.port2.postMessage(0); });
let since = performance.now(); export async function breathe(ms = 6) { if (performance.now() - since < ms) return; await pause(); since = performance.now(); }
// What is asked of the card is done later, in the order asked, and the next frame waits behind all of it. So wait until it has caught up before asking for more; not in a tab that nobody looks at, where there are no frames and timers come once a second.
export async function caughtUp() { const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); await pause(); while (s && !document.hidden && !gl.isContextLost() && gl.getSyncParameter(s, gl.SYNC_STATUS) === gl.UNSIGNALED) await new Promise((r) => setTimeout(r)); gl.deleteSync(s); since = performance.now(); }
// index.html has asked for the first picture already, before there was any code (window.early).
const early = (url) => { const r = window.early?.[url]; if (r) delete window.early[url]; return r; };
// A line can break off, or fall silent and never say so. To listen for every byte costs a phone its smoothness, so at first only whole files count: once none has come to its end for a minute, everything that is open is given up, and from then on every byte is listened for. Something always comes on a slow line, if not of this file then of another: when nothing at all has come for half a minute, it is dead.
// But a line may be so slow that a big picture alone takes that minute (the biggest are near 4 MB). It shows in the smaller files, which come first: from the first that crawls (SLOW: bytes in a thousandth of a second) every byte is listened for too, and there it costs nothing.
const lines = new Set(), SLOW = 170; let watch = 0, wary = false;
const heard = () => { clearTimeout(watch); if (lines.size) watch = setTimeout(() => { wary = true; for (const l of lines) l.abort(); }, [...lines].every((l) => l.wary) ? 30000 : 60000); };
async function follow(what, job) {
  const line = Object.assign(new AbortController(), { wary }), silent = new Promise((_, no) => { line.signal.onabort = () => no(new Error(`${what}: nothing comes any more`)); }); silent.catch(() => {}); lines.add(line); heard();
  try { return await job((coming) => Promise.race([coming, silent]), line); } finally { lines.delete(line); heard(); }
}
// What was given up or broke off is asked for once more; what the server hasn't got is not.
async function got(url, how, again = true) {
  try {
    return await follow(url, async (wait, line) => {
      let r = await wait(early(url) ?? fetch(url, { signal: line.signal })); if (!r.ok) { again = false; throw new Error(`${url} (${r.status})`); }
      if (line.wary ||= wary) r = new Response(r.body.pipeThrough(new TransformStream({ transform(bytes, on) { heard(); on.enqueue(bytes); } })), r);
      const from = Date.now(), all = await wait(r[how]()), ms = Date.now() - from; if (ms > 3000 && (how === 'text' ? all.length : all.size) / ms < SLOW) wary = true; return all;
    });
  } catch (e) { if (!again) throw e; }
  await new Promise((r) => setTimeout(r, 1000)); return got(url, how, false);
}
export const file = (url) => got(url, 'blob');
// The code of a world is brought by the browser itself, which would wait for it for ever. It can't be asked for again.
export const code = (what, coming) => follow(what, (wait, line) => { line.wary = false; return wait(coming); });
// Raw numbers ('x.bin') travel as text ('x.bin.json', packed by tools/pack_bins.py), because a hosted page may not serve raw files. Gives back the bytes of x.bin.
export async function numbers(url) {
  const t = (await got(`${url}.json`, 'text')).trim().slice(1, -1), parts = [];
  if (Uint8Array.fromBase64) parts.push(Uint8Array.fromBase64(t));
  else for (let i = 0; i < t.length; i += 65536) { const s = atob(t.slice(i, i + 65536)), d = new Uint8Array(s.length); for (let j = 0; j < s.length; j++) d[j] = s.charCodeAt(j); parts.push(d); await breathe(3); }
  // First how long a row is, then the first byte of every row, the second of every row, ...
  const d = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), row = d[0], all = new Uint8Array(d.length - 1);
  for (let j = 0, at = 1; j < row; j++) for (let i = j; i < all.length; i += row) all[i] = d[at++]; return all.buffer;
}
// The strokes of a painting out of such a file, eight numbers each: x, y, angle, length, width, depth in metres, kind, layer. write_strokes in tools/pack_bins.py put them in, in whole numbers.
export function strokes(raw) {
  const n = raw.byteLength / 16, h = new Uint16Array(raw), b = new Uint8Array(raw), z = new Uint32Array(raw), c = new Float32Array(n * 8);
  for (let i = 0; i < n; i++) { const o = i * 8; c[o] = h[o] / 10; c[o + 1] = h[o + 1] / 10; c[o + 2] = h[o + 2] / 1000; c[o + 3] = h[o + 3] / 10; c[o + 4] = h[o + 4] / 10; c[o + 5] = z[i * 4 + 3] / 100; c[o + 6] = b[i * 16 + 10]; c[o + 7] = b[i * 16 + 11]; } return c;
}
// Lets so many jobs work at a time, in the order they came.
export const gate = (n) => { const wait = []; return async (job) => { if (n) n--; else await new Promise((r) => wait.push(r)); try { return await job(); } finally { if (wait.length) wait.shift()(); else n++; } }; };
// Pictures stay packed (as blobs) and are unpacked only when the graphics card needs them.
const HOW = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
async function unpacked(blob) {
  try { return await createImageBitmap(blob, HOW); }
  catch { const u = URL.createObjectURL(blob); try { return await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = u; }); } finally { URL.revokeObjectURL(u); } }
}
// most: the longest side wanted; bigger pictures are halved until they fit.
async function fit(i, most) {
  let k = 1; while (Math.max(i.width, i.height) * k > most) k /= 2; if (k === 1) return i;
  try { const s = await createImageBitmap(i, { ...HOW, resizeWidth: Math.round(i.width * k), resizeHeight: Math.round(i.height * k), resizeQuality: 'high' }); i.close?.(); return s; } catch { return i; }
}
// Safari's engine forgets what colour a picture has where it is clear, however it is unpacked: strokes get dark seams, and what is painted with that very colour turns black.
// But a .webp with clear parts holds its colours as a whole picture without any. There that one is taken out and unpacked too, and what comes back is the numbers of both together: { width, height, data }.
const SAFARI = /^Apple/.test(navigator.vendor);
async function colours(blob) {
  const b = await blob.arrayBuffer(), v = new DataView(b), name = (i) => (i + 8 > b.byteLength ? '' : String.fromCharCode(...new Uint8Array(b, i, 4))); if (name(8) !== 'WEBP') return null;
  for (let at = 12, clear = false, end; name(at); at = end) {
    const n = v.getUint32(at + 4, true); end = at + 8 + n + n % 2; if (name(at) === 'ALPH') clear = true;
    if (name(at) === 'VP8 ' && clear) { v.setUint32(4, end - at + 4, true); return new Blob([b.slice(0, 12), b.slice(at, end)], { type: blob.type }); }
  }
  return null;
}
function together(clear, colour) {
  const { width: w, height: h } = clear, rows = Math.max(16, 2 ** 20 / w | 0), data = new Uint8Array(w * h * 4), [of, all] = [clear, colour].map((i) => { const c = self.OffscreenCanvas ? new OffscreenCanvas(w, rows) : document.createElement('canvas'); c.width = w; c.height = rows; const x = c.getContext('2d', { willReadFrequently: true }); x.globalCompositeOperation = 'copy'; return (y, n) => { x.drawImage(i, 0, y, w, n, 0, 0, w, n); return x.getImageData(0, 0, w, n).data; }; });
  for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y), at = y * w * 4, a = of(y, n); data.set(all(y, n), at); for (let i = 3; i < a.length; i += 4) data[at + i] = a[i]; } clear.close?.(); colour.close?.(); return { width: w, height: h, data };
}
async function whole(blob, most, open) { const i = await fit(await open(blob), most), c = SAFARI && await colours(blob); return c ? together(i, await fit(await open(c), most)) : i; }
// The browser unpacks beside the page, but whoever asked must then take over the whole picture, and in the page that stops the frame for up to 60 ms. So a helper asks, and hands it on as it is.
// It may not be allowed, or die, or not know how; and one that keeps silent for PATIENCE is not waited for. The page then does it itself, that picture and all after it. So it does with the very first one, as the helper takes a moment to come.
// Numbers can always be handed on. But a picture, in Safari's engine, can arrive before it is finished, and is then painted with holes or with parts of another one: there the page gets a copy.
const PATIENCE = 10000, HELP = `const HOW = ${JSON.stringify(HOW)}, SAFARI = ${SAFARI}; ${[fit, colours, together, whole].join('\n')}
  onmessage = async ({ data: [n, blob, most] }) => { let i; try { i = await whole(blob, most, (b) => createImageBitmap(b, HOW)); } catch {} postMessage([n, i], !i ? [] : i.data ? [i.data.buffer] : SAFARI ? [] : [i]); if (SAFARI) i?.close?.(); };`;
let helper, count = 0; const asked = new Map(), answer = (n, i) => { const a = asked.get(n); if (!a) return i?.close?.(); asked.delete(n); clearTimeout(a.late); a.ok(i); };
const dismiss = () => { helper?.terminate(); helper = null; for (const n of [...asked.keys()]) answer(n); };
function help(blob, most) {
  if (helper) return new Promise((ok) => { asked.set(++count, { ok, late: setTimeout(dismiss, PATIENCE) }); helper.postMessage([count, blob, most]); });
  if (helper === undefined) try { helper = null; helper = new Worker(URL.createObjectURL(new Blob([HELP], { type: 'text/javascript' }))); helper.onmessage = ({ data }) => answer(...data); helper.onerror = helper.onmessageerror = dismiss; } catch { /* not allowed */ }
}
// Never larger than the card takes: it would refuse the picture without a word, and leave its place black.
export const unpack = async (blob, most) => { most = Math.min(most || Infinity, gl.getParameter(gl.MAX_TEXTURE_SIZE) || Infinity); return await help(blob, most) ?? whole(blob, most, unpacked); };
// Pictures that will be asked for soon, unpacked meanwhile: never more than so many that nobody has taken yet. One that is wanted before its turn is unpacked at once.
export class Ahead {
  constructor(most) { this.most = most; this.wait = []; this.have = new Map(); }
  add(...blobs) { this.wait.push(...blobs); this.#more(); }
  #more() { while (this.have.size < this.most && this.wait.length) { const b = this.wait.shift(), i = unpack(b); i.catch(() => {}); this.have.set(b, i); } }
  async take(blob, most) { const i = this.have.get(blob); this.have.delete(blob); this.wait = this.wait.filter((b) => b !== blob); this.#more(); const p = await i; return !p || Math.max(p.width, p.height) > (most || Infinity) ? (p?.close?.(), unpack(blob, most)) : p; }
  end() { this.wait = []; for (const i of this.have.values()) i.then((i) => i.close?.(), () => {}); this.have.clear(); }
}
// Sky strokes all lie at the same depth, so the one painted later covers the one before. This puts rows of numbers (n to a row) in the order of key(row number, where it starts).
export function inOrder(rows, key, n = 9) {
  const m = rows.length / n, k = new Float64Array(m), same = new Uint32Array(m), all = new Float32Array(rows.length); for (let i = 0; i < m; i++) k[i] = key(i, i * n); const sorted = k.slice().sort();      // numbers sort fast by themselves; then each row looks up its place, rows with the same key one after the other
  for (let i = 0; i < m; i++) { let a = 0, b = m; while (a < b) { const c = (a + b) >> 1; if (sorted[c] < k[i]) a = c + 1; else b = c; } const to = (a + same[a]++) * n; for (let j = 0; j < n; j++) all[to + j] = rows[i * n + j]; } return all;
}
export const json = (url) => got(url, 'json');

// The same for a big picture, a strip at a time.
export async function pixelsInSteps(img) {
  if (img.data) return { w: img.width, h: img.height, d: img.data };
  const { width: w, height: h } = img, rows = Math.max(16, 2 ** 20 / w | 0), d = new Uint8ClampedArray(w * h * 4), c = document.createElement('canvas'); c.width = w; c.height = Math.min(rows, h); const x = c.getContext('2d', { willReadFrequently: true }); x.globalCompositeOperation = 'copy';
  for (let y = 0; y < h; y += rows) { const n = Math.min(rows, h - y); x.drawImage(img, 0, y, w, n, 0, 0, w, n); d.set(x.getImageData(0, 0, w, n).data, y * w * 4); await breathe(3); } return { w, h, d };
}

// ---------- frames and poses ----------
// A painting is 1600 px wide on paper, H tall, with the painter's eye level on row HOR. HW is half its hung width in metres.
// EYE is how high the painter's eye was above the ground, in the world's own metres: 1.6 standing in a field, more from a hill or a bridge.
// The gallery visitor's eye is always at 1.6, so K = EYE / 1.6 is how much bigger the world is than its picture on the wall.
export function dims({ H, HOR, HW, EYE = 1.6 }) {
  const W = 1600, K = EYE / 1.6, F = W * 3.2 / (2 * HW), of = (k) => ({ HW: HW * k, ZC: 3.2 * k, YT: (1.6 + HOR / F * 3.2) * k, YB: (1.6 - (H - HOR) / F * 3.2) * k });
  return { W, H, HOR, F, EYE, K, ...of(K), hung: of(1) };
}
// The place that lies z metres in front of the painter and is seen at (x, y) of the picture.
export const seenAt = (D, x, y, z) => [(x - D.W / 2) / D.F * z, D.EYE + (D.HOR - y) / D.F * z, z];
const rot = (v, c, s) => [v[0] * c - v[2] * s, v[1], v[0] * s + v[2] * c];
// A pose says where the painter's feet stand in the parent world, and which way the painter faces. These work in "hung" metres, the parent's; multiply by K for the world's own.
export const inward = (p, v) => rot([v[0] - p.x, v[1] - (p.y || 0), v[2] - p.z], Math.cos(p.yaw), Math.sin(p.yaw));
export const outward = (p, v) => { const q = rot(v, Math.cos(p.yaw), -Math.sin(p.yaw)); return [q[0] + p.x, q[1] + (p.y || 0), q[2] + p.z]; };
export const turnIn = (p, v) => rot(v, Math.cos(p.yaw), Math.sin(p.yaw)), turnOut = (p, v) => rot(v, Math.cos(p.yaw), -Math.sin(p.yaw));
// What a camera V of the parent is in the pose's own space.
export const seenIn = (p, V) => ({ ...V, pos: inward(p, V.pos), r: turnIn(p, V.r), u: turnIn(p, V.u), f: turnIn(p, V.f) });
