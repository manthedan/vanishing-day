// Utagawa Hiroshige, Sudden Shower over Shin-Ohashi Bridge and Atake. A hill over the river, a long wooden bridge, rain; and on the far side Van Gogh, copying.
import { gl, mix, ease, random, breathe, refill, cards, triangles, glaze, solid } from '../../engine/gl.js';
import { quality, laySky, rings } from '../../engine/world.js';
import * as P from './plan.js';
import * as T from './timber.js';
import * as K from './ink.js';
import * as Folk from './folk.js';
import * as VG from './vango.js';
import { pictures } from '../../museum.js';
const away = ([x, , z]) => Math.hypot(x, z), away2 = ([x, , z]) => Math.hypot(x - 2 * P.C[0], z - 2 * P.C[1]);      // how far from the painter's place, and from the same on the far hill

export default {
  ...pictures.shower,
  files: { sky: null, ground: null, sprites: 'sprites.webp', clean: 'clean.jpg', label: 'label.webp', ink: 'ink.webp', grain: 'grain.webp', vg: 'vg.jpg', border: 'border.webp' },
  sky: false, height: P.height, walk: P.walk, sound: { wind: .25, rain: 1, water: .35 }, light: [.84, .90, .96],
  terrain: 'return -9.5;', solids: VG.solids, lay: K.inkV + VG.lay, solidTint: K.inkV + VG.solidTint, skyTint: K.inkV + VG.skyTint, background: K.background, programs: K.programs,

  async setup(w) {
    const s = w.state; s.turn = 0; s.open = 0;
    const b = new T.Mesh(); await T.bridge(b); await breathe(); await T.banks(b); await breathe(); T.shores(b, w.scene); await breathe(); T.both((t) => { for (const [x, z, a, c, h, r] of P.HOUSES) T.house(b, x, z, a, c, h, r, t); }); await breathe();
    const pads = []; T.both((t) => { for (const [x, z, h, lean] of P.PINES) pads.push(...T.pine(b, x, z, h, t, lean)); }); s.pads = new Float32Array(pads.flat()); await breathe(); VG.frame(b, w.scene.border, w.D); Object.assign(s, { faces: b.faces, logs: b.logs, shoreline: b.shoreline }); s.mesh = b.done(); await breathe(); w.skyData = await VG.sky(w);
    const r = new T.Mesh(9); T.raft(r, Folk.RAFT, (x, z) => [x, z]); s.raftHalf = r.d.length / 12; r.rnd = random(9); T.raft(r, Folk.RAFT, P.turned); s.raftMesh = r.done();
    s.folk = Folk.make(w.scene); s.folk.cuts = w.scene.cuts; const rnd = random(3); s.lines = new Float32Array(w.scene.rain.flatMap(([x0, y0, x1, y1, wd, k]) => [x0, y0, x1, y1, wd, 3.7 + 6.6 * rnd() ** 1.4, rnd(), k]));
  },
  step(w, dt, me) {
    const s = w.state, at = me && [me.x, 0, me.z]; s.home = me ? Math.min(away(at), away2(at)) < (s.home ? 6.2 : 4.6) : true;
    Folk.step(s.folk, dt, me, w.time, s.home);
    const want = me ? VG.begun(me.x, me.z) : 0; s.turn = Math.abs(want - s.turn) < 1e-3 || (me && s.folk.jump) ? want : mix(s.turn, want, 1 - Math.exp(-1.6 * dt)); if (s.turn < 1e-3) s.turn = 0;
  },
  reset(w) { w.state.turn = 0; w.state.folk = Object.assign(Folk.make(w.scene), { cuts: w.scene.cuts }); },
  async build(w, { buffer, hang }) {
    const s = w.state; await hang('uExtra', 'clean'); await hang('uExtra2', 'label', { mips: false, near: true }); await hang('uExtra3', 'grain', { wrapX: gl.REPEAT, wrapY: gl.REPEAT }); await hang('uExtra4', 'vg'); await hang('uSky', 'ink'); await hang('uGround', 'border');
    for (const [a, b] of [['ground', 'sown'], ['solids', 'dabs'], ['sky', 'slants']]) { w.P[b] = w.P[a]; delete w.P[a]; }                                 // Van Gogh's strokes are drawn below, and only once he has begun
    await breathe(1); w.B.mesh = buffer(s.mesh, [4, 4, 4], false); await breathe(1); w.B.pads = buffer(s.pads, [4, 2], true); w.B.raft = buffer(s.raftMesh, [4, 4, 4], false); w.B.folk = buffer(new Float32Array(Folk.ROOM), Folk.LAYOUT, false, gl.DYNAMIC_DRAW); w.B.lines = buffer(s.lines, [4, 4], true);
  },
  // down the steps, over the bridge with everybody else, up the far hill, through his frame, and round
  tour: [[0, .6, -4.1, -.06, -.02], [3.4, .05, -1.3, 0, 0], [5, 0, 0, 0, 0], [7, 0, 0, 0, 0], [9.6, 0, 3.5, -.02, -.03], [12, -1.7, 6.5, -.25, -.1], [15.2, -5.6, 10.8, -.2, -.1], [18.4, -9.6, 15.0, .15, -.03], [21, -11.6, 18.4, .6, .02], [23, -11.3, 22.3, .93, .03],
    [26, -5.2, 26.9, .92, .05], [30, 3.3, 32.1, .55, -.12], [33.5, 9.7, 37.0, .5, -.12], [37, 16.4, 42.4, 1.1, .02], [41, 24.6, 48.0, 1.3, -.02], [45, 33.1, 53.7, 1.0, .02], [49, 41.8, 58.6, .85, .04], [51.5, 45.6, 62.6, .2, .06], [54, 44.9, 66.2, -.5, .12], [57.5, 41.2, 70.8, -.72, .14], [61, 36.6, 75.8, -.66, .12], [64, 33.9, 79.3, -.3, .02], [66.5, 33.75, 83.0, -.35, 0], [70.8, 33.75, 83.27, -3.1416, 0], [75, 33.75, 83.27, -3.1416, 0]],
  uniforms(u, { state: s }, { mode, pos }) {
    if (mode && !s.folk.seen) s.turn = VG.begun(pos[0], pos[2]);                 // a still picture, nobody walking
    return { uOpen: mode ? ease(3.4, 13, away(pos)) : 0, uTurn: s.turn, uOpen2: ease(.5, 8, away2(pos)), uE2: [2 * P.C[0], P.EYE, 2 * P.C[1]] };
  },
  draw(w, V) {
    const { B, P: prog, state: s } = w; w.use(prog.mesh, V, { uPin: [0, 0, 0], uRaft: 1 }); triangles(B.mesh);
    const one = away(V.pos), two = away2(V.pos), open = V.mode ? ease(3.4, 13, one) : 0, begun = s.turn > 0, dry = ease(1.5, 4.5, one) * V.t, dry2 = ease(1.5, 4.5, two), { off: [x, z], turn } = s.folk.raft, { c } = Folk.RAFT;
    for (const twin of [0, 1]) { const k = twin ? -1 : 1; prog.mesh.tell({ uRaft: !twin ? dry : begun ? dry2 : 1, uPin: [...(twin ? P.turned(...c) : c), 1], uMove: [x * k, z * k, Math.cos(turn), Math.sin(turn)] }); gl.bindVertexArray(B.raft.a); gl.drawArrays(gl.TRIANGLES, twin * s.raftHalf, s.raftHalf); }
    w.use(prog.pads, V); cards(B.pads);
    if (V.mode) { w.use(prog.grass, V, { uN: 60 }); cards(null, 3600); }
    if (begun && V.mode) {
      w.use(prog.dabs, V, { uFull: 15 * quality.cells / 64 }); cards(B.solids);
      w.use(prog.sown, V, { uCov: quality.cover * .5 }); rings(prog.sown);
      w.use(prog.slants, V); laySky(B.sky);
    }
    const taken = (x, z, seed) => (begun ? VG.van(s.turn, P.river(x, z)[1], seed) : 0); taken.raft = 1 - dry; taken.raft2 = begun ? 1 - dry2 : 0; const n = Folk.lay(s.folk, V, taken, w.time, V.t); w.use(prog.puppets, V); refill(B.folk, s.folk.data, n * 8); triangles(B.folk, n);
    glaze(gl.ZERO, gl.SRC_COLOR);
    if (open < .85) { w.use(prog.lines, V); cards(B.lines); }
    if (V.mode && open > .02) { w.use(prog.rain, V, { uAmount: open * mix(.2, 1, begun ? ease(2, 9, two) : 1) }); for (const [uOf, uBox] of [[2, [92, 46, 92, 6]], [1, [30, 18, 30, 2.5]]]) { prog.rain.tell({ uOf, uBox }); cards(null, 3400); } }
    solid();
  },
};
