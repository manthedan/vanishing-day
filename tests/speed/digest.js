// Runs in the page: what one world is made of once load() is done, and what lies on the card once build() is, each thing as a digest. Two versions of the museum with the same digests show the same.
(() => {
  const G = WebGL2RenderingContext.prototype, own = Object.fromEntries(['texStorage2D', 'texImage2D', 'bindTexture'].map((k) => [k, G[k]])), made = new Map(); let at = null;
  G.bindTexture = function (t, o) { at = o; return own.bindTexture.call(this, t, o); };
  G.texStorage2D = function (t, n, f, w, h) { made.set(at, { n, f, w, h }); return own.texStorage2D.call(this, t, n, f, w, h); };
  G.texImage2D = function (...a) { if (!a[1]) made.set(at, { n: 1, f: a[2], w: a.length < 9 ? a[5].width : a[3], h: a.length < 9 ? a[5].height : a[4] }); return own.texImage2D.apply(this, a); };
  const sum = async (parts) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await new Blob(parts).arrayBuffer()))].slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join('');
  // Everything a value holds, in the order it holds it: numbers to the last bit, lists of numbers as their bytes. Functions by their text, which may be written differently and do the same: they are kept apart.
  const sort = (o) => { const c = Object.getPrototypeOf(o)?.constructor; return c === Object || !c ? '' : c.name; };
  function lay(v, seen = new Map(), out = [], code = []) {
    if (typeof v === 'function') { code.push(String(v)); out.push('f;'); } else if (typeof v === 'number') out.push(Object.is(v, -0) ? '-0;' : `${v};`); else if (v === null || typeof v !== 'object') out.push(`${typeof v} ${v};`); else if (seen.has(v)) out.push(`#${seen.get(v)};`);
    else { seen.set(v, seen.size); if (v instanceof Blob || (window.ImageBitmap && v instanceof ImageBitmap)) out.push('picture;'); else if (ArrayBuffer.isView(v)) out.push(`${sort(v)}${v.length}:`, v); else if (v instanceof ArrayBuffer) out.push(`${v.byteLength}:`, v);
      else if (v instanceof Map) { out.push('map{'); for (const [k, x] of v) { lay(k, seen, out, code); lay(x, seen, out, code); } out.push('}'); } else if (v instanceof Set) { out.push('set{'); for (const x of v) lay(x, seen, out, code); out.push('}'); }
      else if (Array.isArray(v)) { out.push(`${v.length}[`); for (const x of v) lay(x, seen, out, code); out.push(']'); } else { out.push(`${sort(v)}{`); for (const k of Object.keys(v).sort()) { out.push(`${k}:`); lay(v[k], seen, out, code); } out.push('}'); } }
    return { out, code };
  }
  const SKIP = new Set(['name', 'def', 'more', 'learned', 'D', 'base', 'kids', 'parent', 'pose', 'loading', 'card', 'time', 'B', 'P', 'tex', 'files', 'state', 'laid', 'brush', 'brought', 'on', 'read', 'all', 'here']);
  async function left(w) { const o = {}, put = async (k, v) => { const { out, code } = lay(v); if (out.length) o[k] = await sum(out); if (code.length) o[`(code) ${k}`] = await sum(code); }; for (const k of Object.keys(w)) if (!SKIP.has(k)) await put(k, w[k]); for (const k of Object.keys(w.state)) await put(`state.${k}`, w.state[k]); return o; }

  async function card(g, before) {
    const l = [], fb = g.createFramebuffer(); g.getExtension('EXT_color_buffer_float'); while (g.getError());
    for (const [o, { kind }] of [...probe.live]) if (!before.has(o)) {
      if (kind === 'Texture') {
        const { n = 0, f = 0, w = 0, h = 0 } = made.get(o) ?? {}, how = [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER, g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T, g.TEXTURE_BASE_LEVEL, g.TEXTURE_MAX_LEVEL, g.TEXTURE_MIN_LOD, g.TEXTURE_MAX_LOD]; g.activeTexture(g.TEXTURE0); own.bindTexture.call(g, g.TEXTURE_2D, o); const par = how.map((k) => g.getTexParameter(g.TEXTURE_2D, k)), all = [];
        for (let i = 0; i < n; i++) { const W = Math.max(1, w >> i), H = Math.max(1, h >> i), real = f === g.RGBA16F || f === g.RGBA32F; g.bindFramebuffer(g.READ_FRAMEBUFFER, fb); g.framebufferTexture2D(g.READ_FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o, i); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); g.pixelStorei(g.PACK_ALIGNMENT, 1); const d = real ? new Float32Array(W * H * 4) : new Uint8Array(W * H * 4); if (g.checkFramebufferStatus(g.READ_FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) { all.push('unreadable'); break; } g.readPixels(0, 0, W, H, g.RGBA, real ? g.FLOAT : g.UNSIGNED_BYTE, d); all.push(await sum([d])); }
        l.push(`picture ${w} x ${h}, ${n} sizes, 0x${f.toString(16)}, ${par}: ${await sum(all)}`);
      } else if (kind === 'Buffer') { g.bindBuffer(g.COPY_READ_BUFFER, o); const n = g.getBufferParameter(g.COPY_READ_BUFFER, g.BUFFER_SIZE) ?? 0, d = new Uint8Array(n); if (n) g.getBufferSubData(g.COPY_READ_BUFFER, 0, d); l.push(`numbers ${n}: ${await sum([d])}`); g.bindBuffer(g.COPY_READ_BUFFER, null); }
      else if (kind === 'Program') { const src = (g.getAttachedShaders(o) ?? []).map((s) => g.getShaderSource(s).replace(/\/\/.*|\/\*[^]*?\*\//g, '')), u = []; for (let i = 0, n = g.getProgramParameter(o, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(o, i), v = g.getUniform(o, g.getUniformLocation(o, a.name)); u.push(`${a.name}=${v?.length ? [...v] : v}`); } l.push(`program: ${await sum(src)} ${await sum(u.sort())}`); }
      else if (kind === 'VertexArray') { g.bindVertexArray(o); const a = []; for (let i = 0; i < 16; i++) if (g.getVertexAttrib(i, g.VERTEX_ATTRIB_ARRAY_ENABLED)) a.push([i, ...[g.VERTEX_ATTRIB_ARRAY_SIZE, g.VERTEX_ATTRIB_ARRAY_STRIDE, g.VERTEX_ATTRIB_ARRAY_TYPE, g.VERTEX_ATTRIB_ARRAY_NORMALIZED, g.VERTEX_ATTRIB_ARRAY_DIVISOR].map((k) => g.getVertexAttrib(i, k)), g.getVertexAttribOffset(i, g.VERTEX_ATTRIB_ARRAY_POINTER)]); g.bindVertexArray(null); l.push(`layout: ${JSON.stringify(a)}`); }
      else l.push(kind);
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(fb); const e = g.getError(); if (e) l.push(`error ${e}`); return l.sort();
  }
  window.digest = async (name) => {
    const w = portal.worlds.get(name), v = new w.constructor(w.name, w.def); v.parent = w.parent; v.pose = w.pose; v.kids = w.kids; v.thumb = w.thumb; await v.load(); const load = await left(v); const before = new Set(probe.live.keys());
    await v.build(); if (!v.ready) throw new Error(`${name} never got ready`); const r = { load, card: await card(probe.gl, before) }; v.free(); return r;
  };
})();
