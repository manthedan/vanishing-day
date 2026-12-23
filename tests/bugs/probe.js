// Runs before the museum does. Keeps a ledger of everything that lives on the graphics card, and can say how far away each pixel is.
(() => {
  const G = WebGL2RenderingContext.prototype, own = Object.fromEntries(Object.getOwnPropertyNames(G).map((k) => [k, Object.getOwnPropertyDescriptor(G, k).value]).filter(([, f]) => typeof f === 'function'));
  const KINDS = ['Texture', 'Buffer', 'Program', 'Shader', 'VertexArray', 'Framebuffer', 'Renderbuffer'], live = new Map();
  // live: object -> { kind, bytes }. biggest: the most bytes handed to the card in one call, of a picture and of plain numbers. sizes: how large a picture on the card is. want: set it before drawing, and z holds that picture's distances.
  const probe = window.probe = { own, gl: null, live, biggest: { picture: 0, numbers: 0 }, want: false, z: null, errors: [], words: new Set(), sizes: new WeakMap() };
  for (const k of KINDS) {
    G['create' + k] = function (...a) { probe.gl = this; const o = own['create' + k].apply(this, a); if (o) live.set(o, { kind: k, bytes: 0 }); return o; };
    G['delete' + k] = function (o) { live.delete(o); return own['delete' + k].call(this, o); };
  }
  const at = {}, size = (o, n) => { const e = live.get(o); if (e) e.bytes = n; }, handed = (n, what = 'picture') => { probe.biggest[what] = Math.max(probe.biggest[what], n); };
  for (const k of ['Texture', 'Buffer', 'Renderbuffer']) G['bind' + k] = function (t, o) { at[k + t] = o; return own['bind' + k].call(this, t, o); };
  const px = { 0x8058: 4, 0x8814: 16, 0x881A: 8, 0x8229: 1, 0x822B: 2, 0x88F0: 4, 0x8051: 4 };          // bytes per pixel of the formats in use
  G.texStorage2D = function (t, n, f, w, h) { if (at['Texture' + t]) probe.sizes.set(at['Texture' + t], [w, h]); size(at['Texture' + t], w * h * (px[f] ?? 4) * (n > 1 ? 4 / 3 : 1)); return own.texStorage2D.call(this, t, n, f, w, h); };
  G.texStorage3D = function (t, n, f, w, h, d) { size(at['Texture' + t], w * h * d * (px[f] ?? 4) * (n > 1 ? 4 / 3 : 1)); return own.texStorage3D.call(this, t, n, f, w, h, d); };
  G.texImage2D = function (...a) { const [t, , f] = a, s = a.length < 9 ? a[5] : null, w = s ? s.width ?? s.videoWidth : a[3], h = s ? s.height ?? s.videoHeight : a[4], n = w * h * (px[f] ?? 4); if (!a[1] && at['Texture' + t]) probe.sizes.set(at['Texture' + t], [w, h]); size(at['Texture' + t], n); if (s || a[8]) handed(n); return own.texImage2D.apply(this, a); };
  G.texSubImage2D = function (...a) { if (a.length >= 9) handed(a[4] * a[5] * 4); return own.texSubImage2D.apply(this, a); };
  G.renderbufferStorageMultisample = function (t, n, f, w, h) { size(at['Renderbuffer' + t], w * h * 4 * Math.max(1, n)); return own.renderbufferStorageMultisample.call(this, t, n, f, w, h); };
  G.bufferData = function (...a) { const n = typeof a[1] === 'number' ? a[1] : a[1].byteLength; size(at['Buffer' + a[0]], n); if (typeof a[1] !== 'number') handed(n, 'numbers'); return own.bufferData.apply(this, a); };
  // What is on the card now: { objects, bytes, and how many of each kind }.
  probe.count = () => { const c = { objects: live.size, bytes: 0 }; for (const k of KINDS) c[k] = 0; for (const { kind, bytes } of live.values()) { c[kind]++; c.bytes += Math.round(bytes); } return c; };

  // How far away each pixel is. The museum draws into a buffer of its own and throws the depths away once the colours are copied out, so take them just before that copy.
  const VS = '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }';
  const FS = '#version 300 es\nprecision highp float; uniform highp sampler2D d; out vec4 o; void main() { const float n = .05, f = 900.; float z = texelFetch(d, ivec2(gl_FragCoord.xy), 0).r; o = vec4(z >= 1. ? 1e9 : 2. * f * n / (f - n) / ((f + n) / (f - n) - (2. * z - 1.)), 0., 0., 1.); }';
  let kit = null;
  function tools(g, w, h) {
    if (kit && kit.g === g && kit.w === w && kit.h === h && own.isProgram.call(g, kit.p)) return kit;
    if (!own.getExtension.call(g, 'EXT_color_buffer_float')) throw new Error('no float buffers: cannot read distances');
    const p = own.createProgram.call(g); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const o = own.createShader.call(g, t); own.shaderSource.call(g, o, s); own.compileShader.call(g, o); own.attachShader.call(g, p, o); } own.linkProgram.call(g, p);
    if (!own.getProgramParameter.call(g, p, g.LINK_STATUS)) throw new Error('probe: ' + own.getProgramInfoLog.call(g, p));
    own.useProgram.call(g, p); own.uniform1i.call(g, own.getUniformLocation.call(g, p, 'd'), 7);
    const tex = (f) => { const t = own.createTexture.call(g); own.activeTexture.call(g, g.TEXTURE7); own.bindTexture.call(g, g.TEXTURE_2D, t); own.texStorage2D.call(g, g.TEXTURE_2D, 1, f, w, h); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) own.texParameteri.call(g, g.TEXTURE_2D, k, g.NEAREST); return t; };
    const into = (t, a) => { const b = own.createFramebuffer.call(g); own.bindFramebuffer.call(g, g.FRAMEBUFFER, b); own.framebufferTexture2D.call(g, g.FRAMEBUFFER, a, g.TEXTURE_2D, t, 0); return b; };
    const depth = tex(probe.other ? g.DEPTH32F_STENCIL8 : g.DEPTH24_STENCIL8), far = tex(g.R32F); return kit = { g, w, h, p, depth, a: into(depth, g.DEPTH_STENCIL_ATTACHMENT), b: into(far, g.COLOR_ATTACHMENT0), vao: own.createVertexArray.call(g), buf: new Float32Array(w * h * 4) };
  }
  G.blitFramebuffer = function (...a) {
    if (probe.want && a[8] === this.COLOR_BUFFER_BIT) {
      probe.want = false; const g = this, [, , w, h] = a, from = own.getParameter.call(g, g.READ_FRAMEBUFFER_BINDING), to = own.getParameter.call(g, g.DRAW_FRAMEBUFFER_BINDING), k = tools(g, w, h), bind = (t, f) => own.bindFramebuffer.call(g, t, f);
      bind(g.READ_FRAMEBUFFER, from); bind(g.DRAW_FRAMEBUFFER, k.a); own.blitFramebuffer.call(g, 0, 0, w, h, 0, 0, w, h, g.DEPTH_BUFFER_BIT, g.NEAREST);
      bind(g.FRAMEBUFFER, k.b); own.viewport.call(g, 0, 0, w, h); own.useProgram.call(g, k.p); own.bindVertexArray.call(g, k.vao); own.activeTexture.call(g, g.TEXTURE7); own.bindTexture.call(g, g.TEXTURE_2D, k.depth); own.drawArrays.call(g, g.TRIANGLES, 0, 3);
      own.readPixels.call(g, 0, 0, w, h, g.RGBA, g.FLOAT, k.buf); const z = probe.z = new Float32Array(w * h); for (let i = 0; i < z.length; i++) z[i] = k.buf[i * 4];
      bind(g.READ_FRAMEBUFFER, from); bind(g.DRAW_FRAMEBUFFER, to);
    }
    return own.blitFramebuffer.apply(this, a);
  };
  // Where on the screen every single brush mark lands: set `marks` to a function before drawing, and it is called for every program that draws marks (four corners each) with the program, how many, and their corners as they are given to the card,
  // 4 x 4 numbers a mark, the fourth of each corner being metres ahead. For that the program is linked once more, to write the corners into a buffer instead of drawing.
  const twins = new WeakMap(), SET = { 0x1406: 'uniform1f', 0x8B50: 'uniform2fv', 0x8B51: 'uniform3fv', 0x8B52: 'uniform4fv', 0x1404: 'uniform1i', 0x8B53: 'uniform2iv', 0x8B54: 'uniform3iv', 0x8B55: 'uniform4iv', 0x1405: 'uniform1ui', 0x8B5A: 'mat2', 0x8B5B: 'mat3', 0x8B5C: 'mat4', 0x8B56: 'uniform1i', 0x8B5E: 'uniform1i', 0x8DC1: 'uniform1i', 0x8B5F: 'uniform1i', 0x8B60: 'uniform1i' }; let room = null;
  function twin(g, p) {
    if (twins.has(p)) return twins.get(p); const q = own.createProgram.call(g); for (const o of own.getAttachedShaders.call(g, p)) { const c = own.createShader.call(g, own.getShaderParameter.call(g, o, g.SHADER_TYPE)); own.shaderSource.call(g, c, own.getShaderSource.call(g, o)); own.compileShader.call(g, c); own.attachShader.call(g, q, c); }
    own.transformFeedbackVaryings.call(g, q, ['gl_Position'], g.INTERLEAVED_ATTRIBS); own.linkProgram.call(g, q); if (!own.getProgramParameter.call(g, q, g.LINK_STATUS)) throw new Error('probe: ' + own.getProgramInfoLog.call(g, q));
    const list = []; for (let i = own.getProgramParameter.call(g, q, g.ACTIVE_UNIFORMS); i--;) { const { name, type, size } = own.getActiveUniform.call(g, q, i); if (!SET[type]) throw new Error(`probe: a uniform of kind ${type.toString(16)}, ${name}`); for (let k = 0; k < size; k++) { const n = size > 1 ? name.replace('[0]', `[${k}]`) : name; list.push([own.getUniformLocation.call(g, p, n), own.getUniformLocation.call(g, q, n), SET[type]]); } } twins.set(p, { q, list }); return twins.get(p);
  }
  probe.marks = null;
  G.drawArraysInstanced = function (mode, first, count, n) {
    if (probe.marks && mode === this.TRIANGLE_STRIP && count === 4 && n) {
      const g = this, call = (k, ...a) => own[k].apply(g, a), p = call('getParameter', g.CURRENT_PROGRAM), t = twin(g, p), bytes = n * 64; if (!room || room.g !== g || room.n < bytes || !call('isBuffer', room.b)) { if (room?.g === g) call('deleteBuffer', room.b); room = { g, n: bytes, b: call('createBuffer') }; call('bindBuffer', g.TRANSFORM_FEEDBACK_BUFFER, room.b); call('bufferData', g.TRANSFORM_FEEDBACK_BUFFER, bytes, g.STREAM_READ); call('bindBuffer', g.TRANSFORM_FEEDBACK_BUFFER, null); }
      const values = t.list.map(([a, b, set]) => [set, b, a && call('getUniform', p, a)]); call('useProgram', t.q); for (const [set, b, v] of values) if (b && v !== null) if (set.startsWith('mat')) call(`uniformMatrix${set[3]}fv`, b, false, v); else call(set, b, v);
      call('bindBufferBase', g.TRANSFORM_FEEDBACK_BUFFER, 0, room.b); call('enable', g.RASTERIZER_DISCARD); call('beginTransformFeedback', g.POINTS); call('drawArraysInstanced', g.POINTS, first, 4, n); call('endTransformFeedback'); call('disable', g.RASTERIZER_DISCARD); call('bindBufferBase', g.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      const d = new Float32Array(n * 16); call('bindBuffer', g.TRANSFORM_FEEDBACK_BUFFER, room.b); call('getBufferSubData', g.TRANSFORM_FEEDBACK_BUFFER, 0, d); call('bindBuffer', g.TRANSFORM_FEEDBACK_BUFFER, null); call('useProgram', p); probe.marks(p, n, d);
    }
    return own.drawArraysInstanced.call(this, mode, first, count, n);
  };
  // A card that was taken away has taken everything on it along.
  addEventListener('webglcontextlost', () => { live.clear(); kit = null; }, true);
  // Every word written on a wall label, and room to remember every file the page asks for.
  const T = CanvasRenderingContext2D.prototype, write = T.fillText; T.fillText = function (t, ...a) { probe.words.add(String(t)); return write.call(this, t, ...a); }; performance.setResourceTimingBufferSize(5000);
  addEventListener('error', (e) => probe.errors.push(String(e.message))); addEventListener('unhandledrejection', (e) => probe.errors.push(String(e.reason?.stack ?? e.reason)));
  const loud = console.error; console.error = (...a) => { probe.errors.push(a.map((x) => x?.stack ?? String(x)).join(' ')); loud.apply(console, a); };
})();
