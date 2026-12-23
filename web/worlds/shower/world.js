// Utagawa Hiroshige, Sudden Shower over Shin-Ohashi Bridge and Atake. A hill over the river, a long wooden bridge, rain; and on the far side Van Gogh, copying.
import { clamp, mix, ease, random, breathe, textureInSteps } from '../../engine/gl.js';
import { emptyArray, quality } from '../../engine/world.js';
import * as P from './plan.js';
import * as T from './timber.js';
import * as K from './ink.js';
import * as Folk from './folk.js';
import * as VG from './vango.js';
const smooth = (from, to, dt, rate) => from + (to - from) * (1 - Math.exp(-rate * dt));

export default {
  about: {
    who: 'Utagawa Hiroshige', title: 'Sudden Shower over Shin-Ōhashi Bridge and Atake', when: 'Edo, ninth month of 1857',
    lines: ['Colour woodblock print, here about four times', 'its real size. From One Hundred Famous Views of Edo.', '', 'Take the steps down to the river and cross the bridge.', 'Someone on the other side has been copying.'],
    credit: 'Scans: Wikimedia Commons; Bridge in the Rain (after Hiroshige), 1887, Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).',
  },
  frame: { H: 2467, HOR: 640, HW: .645 },
  files: { sky: null, ground: null, sprites: 'sprites.webp', clean: 'clean.jpg', label: 'label.png', ink: 'ink.webp', grain: 'grain.webp', vg: 'vg.jpg', border: 'border.webp' },
  sky: false, height: P.height, walk: (x, z, S) => P.walk(x, z, S), sound: { wind: .25, rain: 1, water: .35 }, light: [.84, .90, .96],
  terrain: 'return -9.5;', solids: VG.solids, lay: K.inkV + VG.lay, solidTint: K.inkV + VG.solidTint, skyTint: K.inkV + VG.skyTint, rings: 7,

  async setup(w) {
    const s = w.state; s.turn = 0; s.open = 0;
    const b = new T.Mesh(); await T.bridge(b); await breathe(); await T.banks(b); await breathe(); T.shores(b, w.scene); await breathe(); T.both((t) => { for (const [x, z, a, c, h, r] of T.HOUSES) T.house(b, x, z, a, c, h, r, t); }); await breathe();
    const pads = []; T.both((t) => { for (const [x, z, h, lean] of T.PINES) pads.push(...T.pine(b, x, z, h, t, lean)); }); s.pads = new Float32Array(pads.flat()); await breathe(); VG.frame(b, w.scene.border, w.D); Object.assign(s, { faces: b.faces, logs: b.logs, shoreline: b.shoreline }); s.mesh = b.done(); await breathe(); w.skyData = await VG.sky(w);
    const r = new T.Mesh(9); T.raft(r, Folk.RAFT, (x, z) => [x, z]); s.raftHalf = r.d.length / 12; r.rnd = random(9); T.raft(r, Folk.RAFT, P.turned); s.raftMesh = r.done();
    s.folk = Folk.make(w.scene); s.folk.cuts = w.scene.cuts; const rnd = random(3); s.lines = new Float32Array(w.scene.rain.flatMap(([x0, y0, x1, y1, wd, k]) => [x0, y0, x1, y1, wd, 3.7 + 6.6 * rnd() ** 1.4, rnd(), k]));
  },
  step(w, dt, me, calm) {
    const s = w.state; if (!s.folk) return; const near = me ? Math.min(Math.hypot(me.x, me.z), Math.hypot(me.x - 2 * P.C[0], me.z - 2 * P.C[1])) : 0; s.home = me ? near < (s.home ? 6.2 : 4.6) : true;
    Folk.step(s.folk, dt, me, w.time, s.home);
    const want = me ? VG.begun(me.x, me.z) : 0; s.turn = Math.abs(want - s.turn) < 1e-3 || (me && s.folk.jump) ? want : smooth(s.turn, want, dt, 1.6); if (s.turn < 1e-3) s.turn = 0;
  },
  reset(w) { w.state.turn = 0; w.state.folk = Object.assign(Folk.make(w.scene), { cuts: w.scene.cuts }); },
  background: (D, def, sh) => K.background(D, def, sh),
  programs: (D, def, sh) => ({ mesh: K.mesh(D, def, sh), pads: K.pads(D, def, sh), grass: K.grass(D, def, sh), puppets: K.puppets(D, def, sh), lines: K.lines(D, def, sh), rain: K.rain(D, def, sh) }),
  async build(w, { gl, UNIT, texture, buffer, unpack, addTexture }) {
    const s = w.state, put = async (unit, name, o = {}) => { const i = await unpack(w.files[name]); const t = await textureInSteps(i, o); i.close?.(); addTexture(UNIT[unit], t); return t; };
    await put('uExtra', 'clean'); const lab = await put('uExtra2', 'label', { mips: false }); gl.bindTexture(gl.TEXTURE_2D, lab); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    const gr = await put('uExtra3', 'grain', { wrapX: gl.REPEAT }); gl.bindTexture(gl.TEXTURE_2D, gr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); await put('uExtra4', 'vg'); await put('uSky', 'ink'); await put('uGround', 'border');
    for (const [a, b] of [['ground', 'sown'], ['solids', 'dabs'], ['sky', 'slants']]) { w.P[b] = w.P[a]; delete w.P[a]; }                                 // Van Gogh's strokes are drawn below, and only once he has begun
    await breathe(1); w.B.mesh = buffer(s.mesh, [4, 4, 4], false); await breathe(1); w.B.pads = buffer(s.pads, [4, 2], true); w.B.raft = buffer(s.raftMesh, [4, 4, 4], false); w.B.folk = buffer(new Float32Array(Folk.ROOM), Folk.LAYOUT, false, gl.DYNAMIC_DRAW); w.B.lines = buffer(s.lines, [4, 4], true);
  },
  // down the steps, over the bridge with everybody else, up the far hill, through his frame, and round
  tour: [[0, .6, -4.1, -.06, -.02], [3.4, .05, -1.3, 0, 0], [5, 0, 0, 0, 0], [7, 0, 0, 0, 0], [9.6, 0, 3.5, -.02, -.03], [12, -1.7, 6.5, -.25, -.1], [15.2, -5.6, 10.8, -.2, -.1], [18.4, -9.6, 15.0, .15, -.03], [21, -11.6, 18.4, .6, .02], [23, -11.3, 22.3, .93, .03],
    [26, -5.2, 26.9, .92, .05], [30, 3.3, 32.1, .55, -.12], [33.5, 9.7, 37.0, .5, -.12], [37, 16.4, 42.4, 1.1, .02], [41, 24.6, 48.0, 1.3, -.02], [45, 33.1, 53.7, 1.0, .02], [49, 41.8, 58.6, .85, .04], [51.5, 45.6, 62.6, .2, .06], [54, 44.9, 66.2, -.5, .12], [57.5, 41.2, 70.8, -.72, .14], [61, 36.6, 75.8, -.66, .12], [64, 33.9, 79.3, -.3, .02], [66.5, 33.75, 83.0, -.35, 0], [70.8, 33.75, 83.27, -3.1416, 0], [75, 33.75, 83.27, -3.1416, 0]],
  uniforms(u, w, V, gl) {
    const [x, , z] = V.pos, near = Math.hypot(x, z), s = w.state; if (V.mode && !s.folk?.seen) s.turn = VG.begun(x, z);                 // a still picture, nobody walking
    if (u.uOpen) gl.uniform1f(u.uOpen, V.mode ? ease(3.4, 13, near) : 0); if (u.uTurn) gl.uniform1f(u.uTurn, w.state.turn); if (u.uOpen2) gl.uniform1f(u.uOpen2, ease(.5, 8, Math.hypot(x - 2 * P.C[0], z - 2 * P.C[1]))); if (u.uE2) gl.uniform3f(u.uE2, 2 * P.C[0], P.EYE, 2 * P.C[1]);
  },
  draw(w, V, gl) {
    const { B, P: prog, state: s } = w, m = w.use(prog.mesh, V), open = V.mode ? ease(3.4, 13, Math.hypot(V.pos[0], V.pos[2])) : 0; gl.uniform3f(m.uPin, 0, 0, 0); const away2 = Math.hypot(V.pos[0] - 2 * P.C[0], V.pos[2] - 2 * P.C[1]), open2 = s.turn > 0 ? ease(2, 9, away2) : 1, dry = ease(1.5, 4.5, Math.hypot(V.pos[0], V.pos[2])) * V.t; gl.uniform1f(m.uRaft, 1); gl.bindVertexArray(B.mesh.a); gl.drawArrays(gl.TRIANGLES, 0, B.mesh.n);
    const r = s.folk.raft, c = Folk.RAFT.c; gl.bindVertexArray(B.raft.a); for (const twin of [0, 1]) { const p = twin ? P.turned(...c) : c, k = twin ? -1 : 1; gl.uniform1f(m.uRaft, twin ? (s.turn > 0 ? ease(1.5, 4.5, away2) : 1) : dry); gl.uniform3f(m.uPin, p[0], p[1], 1); gl.uniform4f(m.uMove, r.off[0] * k, r.off[1] * k, Math.cos(r.turn), Math.sin(r.turn)); gl.drawArrays(gl.TRIANGLES, twin * s.raftHalf, s.raftHalf); }
    w.use(prog.pads, V); gl.bindVertexArray(B.pads.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.pads.n);
    if (V.mode) { const u = w.use(prog.grass, V); gl.uniform1i(u.uN, 60); gl.bindVertexArray(emptyArray()); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 3600); }
    if (s.turn > 0 && V.mode) {
      let u = w.use(prog.dabs, V); gl.uniform1f(u.uFull, 15 * quality.cells / 64); gl.bindVertexArray(B.solids.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.solids.n);
      u = w.use(prog.sown, V); const N = quality.cells; gl.bindVertexArray(emptyArray()); gl.uniform1i(u.uN, 2 * N + 2); gl.uniform1f(u.uCov, quality.cover * .5); for (let l = 0, R = 1.6; l < 7; l++, R *= 2) { gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uCell, R / N); gl.uniform1f(u.uR0, R / 2); gl.uniform1f(u.uR1, R); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (2 * N + 2) ** 2); }
      w.use(prog.slants, V); gl.bindVertexArray(B.sky.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.sky.n);
    }
    const taken = (x, z, seed) => (s.turn > 0 ? VG.van(s.turn, P.river(x, z)[1], seed) : 0); taken.raft = 1 - dry; taken.raft2 = s.turn > 0 ? 1 - ease(1.5, 4.5, away2) : 0; const n = Folk.lay(s.folk, V, taken, w.time, V.t); w.use(prog.puppets, V); gl.bindVertexArray(B.folk.a); gl.bindBuffer(gl.ARRAY_BUFFER, B.folk.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.folk.data, 0, n * 8); gl.drawArrays(gl.TRIANGLES, 0, n);
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false);
    if (open < .85) { w.use(prog.lines, V); gl.bindVertexArray(B.lines.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.lines.n); }
    if (V.mode && open > .02) { const u = w.use(prog.rain, V); gl.bindVertexArray(emptyArray()); for (const [of, box, count] of [[2, [92, 46, 92, 6], 3400], [1, [30, 18, 30, 2.5], 3400]]) { gl.uniform1f(u.uAmount, open * mix(.2, 1, open2)); gl.uniform1i(u.uOf, of); gl.uniform4f(u.uBox, ...box); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); } }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  },
};
