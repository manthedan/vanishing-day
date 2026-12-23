// Gustav Klimt, Birch Forest. A wood without an edge; further in, one leaf in a hundred is gold, then one in ten, and then the Tree of Life.
import { clamp, breathe, textureInSteps } from '../../engine/gl.js';
import { quality } from '../../engine/world.js';
import { PER, HALF, MID, TREE, TRUNK, CARD, wrap, plantTrees, trunkRows, plantCards, treeOfLife } from './wood.js';
import { ROWS, TWIGS, TWIG, HANG, FOOT, backdrop, trunks, twigs, touches, falling, cards, boughs, stem } from './paint.js';
const SEE = 46;                                                          // how far trunks are drawn, metres
export const path = [[0, -5], [0, 3.2], [-.1, 4.0], [-.55, 5.4], [-.62, 6.3], [-.2, 7.15], [.38, 7.7], [.42, 8.7], [.2, 10], [.35, 11.4], [.2, 14], [-.6, 17.5], [-1.0, 21], [-.4, 25], [-1.6, 30], [-3, 36], [-4.4, 41.5]];
const LIFE = { x: TREE[0], z: TREE[1], r: .55, big: true };
let far = [.87, .99, 1.1];

export default {
  whole: true,          // painting.jpg has had things lifted out of it, so across the hall show flat.jpg
  about: {
    who: 'Gustav Klimt', title: 'Birch Forest', when: 'Litzlberg on the Attersee, 1903',
    lines: ['Oil on canvas, 110 × 110 cm. Private collection.', '', 'There is no way out of this wood on the far side:', 'keep walking and you come back to where you began.', 'Look for the first gold leaf, and follow the gold.'],
    credit: 'Scan: Wikimedia Commons. Gold after The Kiss (Belvedere) and the Stoclet Frieze (MAK, Vienna).',
  },
  frame: { H: 1600, HOR: 256, HW: .88 }, sky: false, skyish: 0,
  files: { sky: null, ground: null, bark: 'bark.webp', floor: 'floor.webp', gold: 'gold.webp', wood: 'wood.webp', orn: 'orn.webp' },
  sound: { wind: .5, leaves: 1 }, light: [1, .97, .9],
  background: (D, def, sh) => backdrop(D, sh, far),
  // his trunks turn into standing ones early, since they are round and he only painted the front; the wall and the leaves last longer
  fade: `vec2 fadeOf(float k) { return k >= 20. ? vec2(.16, .40) : k == 6. ? vec2(.03, .13) : k == 9. ? vec2(.02, .085) : k == 8. ? vec2(.14, .40) : k == 4. ? vec2(.12, .38) : vec2(.14, .42); }`,
  sway: `float swayOf(float k, vec3 X) { return k == 8. ? .5 : 0.; }`,

  async setup(w) {
    far = w.scene.far; const s = w.state; s.trees = await plantTrees(w.scene, path); s.rows = trunkRows(s.trees.list); s.life = await treeOfLife(); const c = await plantCards(w, s.trees, s.life); s.cards = c.wood; s.hang = c.tree; s.steps = new Float32Array(24); s.foot = 0;
    s.nearBuf = new Float32Array(260 * TRUNK); s.farBuf = new Float32Array(1100 * TRUNK); s.cardBuf = new Float32Array(1500 * CARD);
  },
  programs: (D, def, sh, R) => ({ trunks: trunks(D, sh), twigs: twigs(D, sh, R), touches: touches(D, sh, R), falling: falling(D, sh, R), cards: cards(D, sh), boughs: boughs(D, sh), stem: stem(D, sh) }),
  async build(w, { gl, UNIT, texture, buffer, unpack, addTexture }) {
    const put = async (slot, k, o = {}) => { const i = await unpack(w.files[k]); await breathe(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const t = await textureInSteps(i, o); i.close?.(); addTexture(slot, t); };
    await put(UNIT.uExtra, 'bark', { wrapX: gl.REPEAT }); await put(UNIT.uExtra2, 'floor', { wrapX: gl.REPEAT }); await put(UNIT.uExtra3, 'gold', { wrapX: gl.REPEAT }); await put(UNIT.uExtra4, 'wood', { wrapX: gl.REPEAT }); await put(UNIT.uSky, 'orn');
    const T = w.scene.trunks, tab = new Float32Array(ROWS * T.length * 4); T.forEach((t, j) => t.w.forEach((r, i) => { tab[(j * ROWS + i) * 4] = t.c[i]; tab[(j * ROWS + i) * 4 + 1] = r; })); addTexture(UNIT.uSprites, texture(tab, { data: [ROWS, T.length] }));
    // half drums, fine and coarse
    const drum = (nx, ny) => { const v = [], q = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx * 2 - 1, j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; q.push(a, a + 1, b, b, a + 1, b + 1); } return [new Float32Array(v), new Uint16Array(q)]; };
    const mesh = (name, nx, ny, rows) => {
      const [v, q] = drum(nx, ny), a = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q, gl.STATIC_DRAW);
      let d = null; if (rows) { d = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, d); gl.bufferData(gl.ARRAY_BUFFER, rows.byteLength, gl.DYNAMIC_DRAW); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(k + 1); gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, TRUNK * 4, k * 16); gl.vertexAttribDivisor(k + 1, 1); } }
      gl.bindVertexArray(null); w.B[name] = { a, b, n: q.length }; w.B[`${name}Index`] = { b: i, a: null, n: 0 }; if (d) { const t = gl.createVertexArray(); gl.bindVertexArray(t); gl.bindBuffer(gl.ARRAY_BUFFER, d); for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, TRUNK * 4, k * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); w.B[`${name}Rows`] = { b: d, a: t, n: 0 }; }
    };
    mesh('near', 14, 40, w.state.nearBuf); mesh('far', 6, 14, w.state.farBuf); mesh('stem', 28, 60); w.B.cards = buffer(w.state.cardBuf, [4, 4, 4, 4], true, gl.DYNAMIC_DRAW);
    const P = w.state.life.pts, a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const k = i * 2 + j; gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, i * 32 + j * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); w.B.boughs = { a, b, n: P.length / 8 - 3 };
  },
  draw(w, V, gl) {
    if (V.t <= .3) return; const { P, B, state: s } = w, [px, , pz] = V.pos, [fx, , fz] = V.f, fl = Math.hypot(fx, fz), side = V.res[0] / Math.max(V.res[1], 1), wide = Math.hypot(1 / V.foc[0], 1 / V.foc[1] * .7), all = fl < .75;
    const seen = (x, z, r) => { if (all) return true; const a = (x * fx + z * fz) / fl, b = Math.abs(x * fz - z * fx) / fl; return a > -r && b < Math.max(a, 0) * wide / fl + r + .6; };
    const d = Math.hypot(wrap(px - TREE[0]), wrap(pz - TREE[1])), see = V.mode === 0 ? SEE : clamp(12 + (d - 6) * 2.1, 17, SEE), quad = (b, n = b.n) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    const pick = (rows, zi, own, f) => { for (let i = 0; i < rows.length; i += 16) { const at = rows[i + own] > .5, x = at ? rows[i] - px : wrap(rows[i] - px), z = at ? rows[i + zi] - pz : wrap(rows[i + zi] - pz), r = Math.hypot(x, z); if (r < see + 1 && seen(x, z, 1)) f(i, r); } };
    // trunks
    let a = 0, b = 0; pick(s.rows, 1, 7, (i, r) => { if (r < 11 && a < 260) { s.nearBuf.set(s.rows.subarray(i, i + TRUNK), a++ * TRUNK); } else if (b < 1100) s.farBuf.set(s.rows.subarray(i, i + TRUNK), b++ * TRUNK); });
    let u = w.use(P.trunks, V); gl.uniform1f(u.uSee, see); for (const [n, buf, k] of [['near', s.nearBuf, a], ['far', s.farBuf, b]]) if (k) { gl.bindBuffer(gl.ARRAY_BUFFER, B[`${n}Rows`].b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, k * TRUNK); gl.bindVertexArray(B[n].a); gl.drawElementsInstanced(gl.TRIANGLES, B[n].n, gl.UNSIGNED_SHORT, 0, k); }
    s.count = [a, b];
    u = w.use(P.twigs, V); gl.uniform1f(u.uSee, Math.min(see, 34)); for (const [kind, n] of [[0, TWIGS * TWIG * 6], [1, TWIGS * HANG * 6], [2, FOOT * 6]]) { gl.uniform1i(u.uKind, kind); for (const [q, k] of [['near', a], ['far', b]]) if (k) { gl.bindVertexArray(B[`${q}Rows`].a); gl.drawArraysInstanced(gl.TRIANGLES, 0, n, k); } }
    // the Tree of Life
    const show = V.mode === 1 ? clamp((40 - d) / 12, 0, 1) : 0; s.turn ??= Math.atan2(wrap(px - TREE[0]), wrap(pz - TREE[1])); s.show = show; if (show > 0) { w.use(P.stem, V); gl.bindVertexArray(B.stem.a); gl.drawElements(gl.TRIANGLES, B.stem.n, gl.UNSIGNED_SHORT, 0); w.use(P.boughs, V); quad(B.boughs); }
    // flowers and ferns
    let c = 0; const cs = Math.min(see, 26); pick(s.cards, 2, 6, (i, r) => { if ((r < cs || s.cards[i + 15] > .5) && c < 1300) s.cardBuf.set(s.cards.subarray(i, i + CARD), c++ * CARD); }); if (show > 0) { s.cardBuf.set(s.hang, c * CARD); c += s.hang.length / CARD; } if (c) { gl.bindBuffer(gl.ARRAY_BUFFER, B.cards.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.cardBuf, 0, c * CARD); u = w.use(P.cards, V); gl.uniform1f(u.uSee, d < 60 ? 60 : cs); quad(B.cards, c); } s.count[2] = c; const fine = quality.cells / 64;
    // leaves on the ground and overhead
    u = w.use(P.touches, V); gl.uniform4fv(u['uStep[0]'], s.steps);  
    for (const [kind, M0, R0, levels] of [[0, 56, 1.6, 6], [1, 50, 8, 3]]) { const M = Math.round(M0 * fine), N = 2 * M + 2; gl.uniform1i(u.uKind, kind); gl.uniform1i(u.uN, N); for (let l = 0, R = R0; l < levels; l++, R *= 2) { const cell = PER / Math.round(PER / (R / M)); gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uCell, cell); gl.uniform1f(u.uR0, R / 2); gl.uniform1f(u.uR1, R); gl.bindVertexArray(s.none ??= gl.createVertexArray()); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N * N); } }
    w.use(P.falling, V); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 90);
  },

  // Trunks stop you, gently; and whoever walks out of the wood on one side comes in on the other.
  walk(x, z, S, w) {
    const sx = x >= HALF ? -PER : x < -HALF ? PER : 0, sz = z >= MID + HALF ? -PER : z < MID - HALF ? PER : 0; if (sx || sz) { S.x += sx; S.z += sz; x += sx; z += sz; for (const q of [0, 1, 2, 3, 4, 5]) { w.state.steps[q * 4] += sx; w.state.steps[q * 4 + 1] += sz; } }
    if (!w.state.trees) return [x, z]; const mx = x - S.x, mz = z - S.z, list = [...w.state.trees.grid.near(x, z), LIFE]; let hit = false;
    for (let k = 0; k < 6; k++) {                                         // pushed out, and a little to the side as well: whoever walks straight at a tree goes round it
      hit = false; for (const o of list) {
        const dx = wrap(x - o.x), dz = wrap(z - o.z), r = o.big ? o.r * 1.15 + .2 : o.r + .1, d = Math.hypot(dx, dz); if (d >= r) continue; const g = Math.max(d, 1e-4), nx = dx / g, nz = dz / g, c = nz * mx - nx * mz, side = Math.abs(c) > .1 * Math.hypot(mx, mz) ? Math.sign(c) : o.side ??= o.x > 0 === o.z > 12 ? 1 : -1, slip = k ? 0 : (r - d) * 1.3 * side;
        x += nx * (r - d) + nz * slip; z += nz * (r - d) - nx * slip; hit = true;
      }
      if (!hit) break;
    }
    return hit ? [S.x, S.z] : [x, z];
  },
  uniforms(u, w, V, gl) { if (u.uTurn) gl.uniform1f(u.uTurn, w.state.turn ?? 0); if (u.uShow) gl.uniform1f(u.uShow, w.state.show ?? 0); },
  step(w, dt, me, calm) {
    const s = w.state, A = s.steps; if (!A) return; for (let i = 0; i < 6; i++) if (A[i * 4 + 2] > 0) A[i * 4 + 2] += dt; if (!me) { s.last = null; return; }
    const to = Math.atan2(wrap(me.x - TREE[0]), wrap(me.z - TREE[1])); s.turn ??= to; s.turn += Math.atan2(Math.sin(to - s.turn), Math.cos(to - s.turn)) * (1 - Math.exp(-dt * .8));         // the tree turns to face you, in its own time
    s.last ??= [me.x, me.z]; if (Math.hypot(me.x - s.last[0], me.z - s.last[1]) > .42) { s.last = [me.x, me.z]; const i = s.foot++ % 6, side = (s.foot & 1 ? 1 : -1) * .1; A.set([me.x + me.right[0] * side, me.z + me.right[2] * side, .001, side * 10 * calm], i * 4); }
  },
  reset(w) { w.state.steps?.fill(0); w.state.last = null; w.state.turn = null; },
  tour: [[0, 0, -4.1, 0, 0], [5, 0, -.2, 0, -.06], [7, 0, 0, 0, -.07], [11, 0, 3.0, -.03, -.08], [13, -.1, 4.0, -.2, -.05], [16, -.55, 5.4, .05, -.02], [18, -.62, 6.3, .3, 0], [20, -.2, 7.15, .75, .05], [22, .38, 7.7, .5, .3], [25, .42, 8.7, .9, .55], [28, .2, 9.7, 2.2, .1], [30.5, .3, 10.4, 3.1, -.03], [33, .33, 11, 3.0, -.03], [36, .3, 12, 1.2, -.35], [39, .2, 14, .1, -.2],
    [44, -.6, 17.5, -.2, .05], [48, -1.0, 21, -.1, 0], [52, -.4, 25, -.15, 0], [57, -1.6, 30, -.25, .02], [62, -3, 36, -.25, .12], [67, -4.0, 40.5, -.22, .24], [70, -4.2, 41.4, -.2, .28], [74, -3.2, 43, -.38, .3], [79, -.9, 46.2, -.93, .3], [85, 1.0, 50.5, -1.63, .28], [89, 1.1, 51.2, -1.74, .27]],
};
