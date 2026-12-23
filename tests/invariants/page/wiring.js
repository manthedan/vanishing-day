// What the drawing of one world leaves behind for the next, and whether everything the shaders ask for has been given to them. Watches every call to the graphics card while a world is built and drawn.
import { p, S, probe, root, before, fresh, round, move, startTour, stopTour, wait, size, around } from '/_bugs/kit.js';
import { rebuild } from '/engine/scene.js';

const g = probe.gl, own = probe.own, call = (k, ...a) => own[k].apply(g, a), get = (k) => call('getParameter', g[k]), WRAPPED = [];
const STATE = ['BLEND', 'CULL_FACE', 'DEPTH_TEST', 'STENCIL_TEST', 'SCISSOR_TEST', 'POLYGON_OFFSET_FILL', 'RASTERIZER_DISCARD', 'SAMPLE_ALPHA_TO_COVERAGE', 'SAMPLE_COVERAGE', 'COLOR_WRITEMASK', 'DEPTH_WRITEMASK', 'STENCIL_WRITEMASK', 'STENCIL_FUNC', 'STENCIL_REF', 'STENCIL_VALUE_MASK', 'STENCIL_FAIL', 'STENCIL_PASS_DEPTH_FAIL', 'STENCIL_PASS_DEPTH_PASS', 'DRAW_FRAMEBUFFER_BINDING', 'READ_FRAMEBUFFER_BINDING', 'VIEWPORT', 'DEPTH_RANGE', 'UNPACK_FLIP_Y_WEBGL', 'UNPACK_SKIP_ROWS', 'UNPACK_ALIGNMENT', 'UNPACK_ROW_LENGTH'];
const same = (a, b) => a === b || a?.length !== undefined && a.length === b?.length && [...a].every((x, i) => x === b[i]), say = (v) => (v?.length !== undefined ? `[${[...v]}]` : v && typeof v === 'object' ? v.constructor.name : v);
const SAMPLER = { 0x8B5E: 'TEXTURE_2D', 0x8DC1: 'TEXTURE_2D_ARRAY', 0x8B60: 'TEXTURE_CUBE_MAP', 0x8B5F: 'TEXTURE_3D', 0x8DCA: 'TEXTURE_2D', 0x8DD2: 'TEXTURE_2D', 0x8B62: 'TEXTURE_2D' };

// Everything that is wrong, each with where. now: the world being drawn; turn: how many worlds have been drawn, so that what an earlier one left in place is told from what this one put there.
let wrong, now, turn, bound, unit, asks, left, seen = false; const given = new Map(), places = new WeakMap();            // seen: what all worlds share has been put on the card while we were watching
const fault = (law, what) => { const q = wrong.find((q) => q.law === law); if (!q) wrong.push({ law, what }); else if (!q.what.includes(what) && q.what.length < 400) q.what += '; ' + what; };
// What a world may leave out, and why. nought: numbers never given, because 0, which every program starts with, is what is meant. spare: pictures that the shader doesn't look at while this is true (read: what a number of the program is now).
const NOUGHT = { train: ['uSoft', 'uPart'], shower: ['uMove'] }, SPARE = { harbour: { uExtra: (read) => !read('uMode') && (read('uP')[2] <= .2 || read('uT') <= .9) } };
function needs(q) { if (asks.has(q)) return asks.get(q); const u = [], a = []; for (let i = call('getProgramParameter', q, g.ACTIVE_UNIFORMS); i--;) { const { name, type } = call('getActiveUniform', q, i); u.push({ name, map: SAMPLER[type], at: call('getUniformLocation', q, name) }); } for (let i = call('getProgramParameter', q, g.ACTIVE_ATTRIBUTES); i--;) { const { name } = call('getActiveAttrib', q, i), at = call('getAttribLocation', q, name); if (at >= 0) a.push({ name, at }); } asks.set(q, { u, a }); return asks.get(q); }
function look(what, count) {
  const q = get('CURRENT_PROGRAM'), who = now ? now.name ?? 'the hall' : 'the frame', e = call('getError'); if (e) fault('the card has nothing to complain about', `${who}, before ${what}: error ${e}`); if (!q) return fault('something is drawn with a program', who); if (count !== undefined && !(Number.isInteger(count) && count >= 0)) fault('a whole number of marks is drawn', `${who}: ${count}`);
  const { u, a } = needs(q); for (const { name, map, at } of u) {
    if (!given.get(q)?.has(name) && !NOUGHT[who]?.includes(name)) fault('every number a shader asks for has been given to it', `${who}: ${name}`); if (!map) continue; const n = call('getUniform', q, at), b = bound.get(`${n} ${g[map]}`);
    if (!b?.o) fault('every picture a shader asks for is there', `${who}: nothing in slot ${n} for ${name}`); else if (now && b.turn !== turn && !SPARE[who]?.[name]?.((k) => call('getUniform', q, u.find((v) => v.name === k).at))) fault('a world draws with no picture that another one left behind', `${who}: ${name}, slot ${n}`);
  }
  for (const { name, at } of a) if (!call('getVertexAttrib', at, g.VERTEX_ATTRIB_ARRAY_ENABLED) || !call('getVertexAttrib', at, g.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)) fault('every number of a mark that a shader asks for is there', `${who}: ${name}`);
  if (now) { const deep = get('STENCIL_REF'); if (deep < 1 || deep > 2) fault('no more than one picture is open inside another', `${who} is drawn at ${deep}`); }
}
const finite = (d, what) => { if (d instanceof Float32Array || Array.isArray(d)) for (let i = 0; i < d.length; i++) if (!Number.isFinite(d[i])) { fault('every number that goes to the card is one', `${now?.name ?? 'building'}: ${what}, number ${i} of ${d.length} is ${d[i]}`); return; } };
const watch = (k, f) => { WRAPPED.push(k); g[k] = f; };
function start() {
  wrong = []; now = null; turn = 0; bound = new Map(); asks = new WeakMap(); left = []; unit = get('ACTIVE_TEXTURE') - g.TEXTURE0;
  watch('getUniformLocation', (q, n) => { const l = call('getUniformLocation', q, n); if (l) places.set(l, [q, n]); return l; });
  for (const k in own) if (/^uniform(Matrix)?\d/.test(k)) watch(k, (l, ...a) => { const at = l && places.get(l); if (at) { if (!given.has(at[0])) given.set(at[0], new Set()); given.get(at[0]).add(at[1]); if (/^uniform\df$|v$/.test(k)) finite(k.endsWith('v') ? [...a.at(-1)] : a, at[1]); } return call(k, l, ...a); });
  watch('activeTexture', (n) => { unit = n - g.TEXTURE0; return call('activeTexture', n); }); watch('bindTexture', (t, o) => { bound.set(`${unit} ${t}`, { o, turn }); return own.bindTexture.call(g, t, o); });
  watch('bufferData', (t, d, ...a) => { finite(d, 'marks'); return WebGL2RenderingContext.prototype.bufferData.call(g, t, d, ...a); }); watch('bufferSubData', (t, o, d, ...a) => { finite(d, 'marks'); return call('bufferSubData', t, o, d, ...a); });
  for (const k of ['drawArrays', 'drawElements']) watch(k, (...a) => { look(k); return call(k, ...a); }); for (const k of ['drawArraysInstanced', 'drawElementsInstanced']) watch(k, (...a) => { look(k, a.at(-1)); return call(k, ...a); });
  // Just before the finished picture is copied out: is there any place left that still counts as inside a picture? (every one is closed again, so that nothing can be painted over it)
  watch('blitFramebuffer', (...a) => {
    if (a[8] === g.COLOR_BUFFER_BIT && a[2] === view.width) { const [from, to, q, v] = ['READ_FRAMEBUFFER_BINDING', 'DRAW_FRAMEBUFFER_BINDING', 'CURRENT_PROGRAM', 'VERTEX_ARRAY_BINDING'].map(get), ask = call('createQuery'); call('bindFramebuffer', g.FRAMEBUFFER, from); call('useProgram', plain()); call('bindVertexArray', none); call('enable', g.STENCIL_TEST); call('stencilFunc', g.LESS, 1, 255); call('stencilOp', g.KEEP, g.KEEP, g.KEEP); call('colorMask', false, false, false, false); call('beginQuery', g.ANY_SAMPLES_PASSED, ask); call('drawArrays', g.TRIANGLES, 0, 3); call('endQuery', g.ANY_SAMPLES_PASSED); call('colorMask', true, true, true, true); call('disable', g.STENCIL_TEST); call('bindFramebuffer', g.READ_FRAMEBUFFER, from); call('bindFramebuffer', g.DRAW_FRAMEBUFFER, to); call('useProgram', q); call('bindVertexArray', v); left.push(ask); }
    return WebGL2RenderingContext.prototype.blitFramebuffer.apply(g, a);
  });
  for (const w of [root, ...p.worlds.values()]) w.draw = function (V) { const was = STATE.map(get), up = now; now = w; turn++; try { return Object.getPrototypeOf(w).draw.call(w, V); } finally { const is = STATE.map(get), i = is.findIndex((v, i) => !same(v, was[i])); if (i >= 0) fault('a world leaves the card as it found it', `${w.name ?? 'the hall'}: ${STATE[i]} was ${say(was[i])}, is ${say(is[i])}`); if (get('DEPTH_FUNC') !== g.LEQUAL) fault('a world leaves the card as it found it', `${w.name ?? 'the hall'}: what is nearer no longer covers what is further`); now = up; } };
}
const view = document.getElementById('view'); view.addEventListener('webglcontextrestored', () => { seen = false; }); let simple = null, none = null;
function plain() { if (simple && call('isProgram', simple)) return simple; simple = call('createProgram'); none = call('createVertexArray'); for (const [t, s] of [[g.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }'], [g.FRAGMENT_SHADER, '#version 300 es\nprecision mediump float; out vec4 o; void main() { o = vec4(1); }']]) { const o = call('createShader', t); call('shaderSource', o, s); call('compileShader', o); call('attachShader', simple, o); } call('linkProgram', simple); return simple; }
async function end() {
  for (const q of left) { while (!call('getQueryParameter', q, g.QUERY_RESULT_AVAILABLE)) await wait(1); if (call('getQueryParameter', q, g.QUERY_RESULT)) fault('every picture that was opened in a frame is closed again', 'some of the screen still counts as inside one'); call('deleteQuery', q); } left = [];
}
function stop() { for (const k of WRAPPED.splice(0)) delete g[k]; for (const w of [root, ...p.worlds.values()]) delete w.draw; if (simple) { call('deleteProgram', simple); call('deleteVertexArray', none); simple = null; } }

export default {
  says: 'every world gives its shaders all they ask for, uses nothing another world left behind, and leaves the graphics card as it found it, from outside, inside and all along the guided walk',
  // build: hang it anew while watching. The rest: [metres before the painter's place, or inside when more than 3.2; sideways; which way; up or down; the world's clock]
  cases: (w, r, all) => [{ build: 1, at: [0, 0, 0, 0, 0] }, ...Array.from({ length: all ? 80 : 7 }, (_, i) => ({ at: [round([-2.4, .8, 2.6, 3.6, 6, 14, 30][i % 7] + r() * .5, 2), round((r() - .5) * 2, 2), round(i % 7 < 3 ? (r() - .5) * .8 : r() * 6.28, 2), round((r() - .5) * .5, 2), round(r() * 90, 0)] })), { walk: all ? 1 : 6 }],
  async check(w, { build, at, walk }) {
    size(480, 270); start(); call('getError');
    try {
      if (!seen) { seen = true; rebuild(); await p.need(...around(w)); }
      if (build) for (const n of around(w)) { const v = p.worlds.get(n); await v.load(); v.free(); await v.build(); } if (!w.ready) return { what: 'it could not be built' }; { const u = w.tex.map(([n]) => n), i = u.findIndex((n, i) => u.indexOf(n) !== i); if (i >= 0) fault('no two pictures of a world want the same slot', `slot ${u[i]}`); if (u.some((n) => !(n >= 0 && n < 16))) fault('every picture has a slot that every card has', `${u}`); }
      if (at) { const [z, x, yaw, up, t] = at, K = w.D.K; fresh(t); if (z < 3.2) before(w, x, z, yaw, up); else p.place(w, x * K, z * K, yaw, up); p.render(); p.step(.05); p.render(); }
      if (walk) { startTour(w, { lead: false }); for (let i = 0; S.tour; i++) { move(.1, { x: 0, z: 0, turn: 0 }); if (i % (walk * 10) === 0) p.render(); if (wrong.length) break; } stopTour(); }
      await end(); const e = call('getError'); if (e) fault('the card has nothing to complain about', `at the end: error ${e}`);
    } finally { stop(); }
    return wrong.length ? { what: wrong.map((q) => `${q.law}: ${q.what}`).join('\n') } : null;
  },
  simpler: (c) => c.at ? c.at.flatMap((v, i) => (v ? [{ ...c, at: c.at.map((q, j) => (j === i ? 0 : q)) }] : [])) : [],
};
