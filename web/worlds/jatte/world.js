// Georges Seurat, A Sunday on La Grande Jatte. Everybody stands still, everything is dots, and across the river are the Bathers.
import { clamp, mix, ease, random, breathe } from '../../engine/gl.js';
import { quality, emptyArray, hand } from '../../engine/world.js';
import { FRAME, D, D2, TWO, WATER, height, eye, keep, land, shore } from './plan.js';
import { sky, base, ground, ring } from './dots.js';
import { people, leaves, fringe, FRINGE, built, motes } from './bodies.js';
import { Bodies, build as construct, ballMesh } from './shapes.js';

const LOOSE = new Set(['child', 'sail', 'sail2', 'steamer']), LOW = /^(cane|monkey|pug|whitedog|things|bouquet|blueshade|oldshade|redshade|sunshade|edgeshade|fallenshade|skiff|punt|rowers|sail|sail2|steamer)$/, WITH = { blueshade: 'violet', bouquet: 'violet', oldshade: 'old', redshade: 'lady' };
const c2 = Math.cos(TWO.yaw), s2 = Math.sin(TWO.yaw), into2 = (v) => [v[0] * c2 - v[2] * s2, v[1], v[0] * s2 + v[2] * c2], STILL = { from: [0, 0, 0, 0], to: [0, 0, 0, 1], how: [1, 0, 0] };
// The dots of one of his pictures: they do not fade by distance alone near the second one, and the light on them trembles.
const strokes = (D, sh, second) => { const [v, f] = sh.canvasStrokes(D, { skyish: 0, fade: second ? 'vec2 fadeOf(float kind) { return kind < 7.5 && kind != 7. ? vec2(9., 9.9) : vec2(.16, .40); }' : 'vec2 fadeOf(float kind) { return kind == 7. ? vec2(.07, .24) : kind == 14. ? (uMode == 0 ? vec2(50., 60.) : vec2(-2., -1.)) : kind >= 11. && kind < 14. ? vec2(.06, .22) : vec2(.24, .55); }' });
  return [v.replace('  float live',`  if (uMode > 0 && a1.z >= 11. && a1.z < 14.) g *= clamp((a0.y - 16. - 150. * h.z) / 14., 0., 1.);\n  if (uMode > 0 && sky) g *= ${second ? 'clamp((min(min(a0.x, IMG.x - a0.x), a0.y) - 12. - 170. * h.y) / 14., 0., 1.)' : '1. - smoothstep(.0, .35, distance(uP, E) - ZC - .06 - .6 * h.y)'};\n  float live`).replace('float live = smoothstep(.0, .9, uT)', 'float live = 0.').replace('vField = sky ? 0. : smoothstep(.06, .16, moved(X));', `vField = 0.;${second ? ' g = sky ? 1. : g; g *= 1. - smoothstep(.5, 2.2, distance(uP, E) + (h.x - .5) * .7);' : ' if (uMode > 0 && a1.z == 7.) g *= 1. - smoothstep(ZC + .2, ZC + 2.4, distance(uP, E) + (h.x - .5) * .8);'}`).replace('- 10. - 110. * h.z) / 14.', second ? '- 4. - 300. * h.z) / 14.' : '- 10. - 110. * h.z) / 14.'), f.replace('o = vec4(c, a);', 'c *= 1. + .045 * sin(uTime * (.4 + .9 * vSeed) + vSeed * 80.) * uCalm; o = vec4(c, a);')]; };

const FLY = [[1.75, .62, 6.3, [.96, .93, .80], [.93, .66, .30]], [-.9, .6, 8.6, [.93, .72, .34], [.55, .48, .74]], [3.0, .8, 10.6, [.97, .95, .88], [.62, .70, .90]], [-1.2, .7, -4.2, [.95, .80, .36], [.96, .92, .78]]], by251 = (f) => (px, py) => [(px - 800) / D.F * f.z, 1.6 + (D.HOR - py) / D.F * f.z, f.z];
// ---------- the grid of dots ----------
// For each ring round the viewer: the block of cells that can be seen.
function rings(V) {
  const [px, py, pz] = V.pos, yaw = Math.atan2(V.f[0], V.f[2]), p = Math.asin(clamp(V.f[1], -1, 1)), th = 1 / V.foc[0], tv = 1 / V.foc[1], dip = Math.atan(tv) - p, h = Math.max(py + .2, .6), out = []; if (dip <= .004) return out;
  const near = dip > 1.45 ? 0 : (py + 0) / Math.tan(dip), den = Math.cos(p) - tv * Math.abs(Math.sin(p)), ha = den < .12 || dip > 1.35 ? Math.PI : Math.min(Math.PI, Math.atan(th / den) + .04), q = 64 / quality.cells;
  for (let l = 0, R = 1.6; l < 9; l++, R *= 2) {
    const r0 = l ? R / 2 : 0; if (R < near * .9 - .3) continue; const d = .66 * R, dd = Math.hypot(d, 1.6), L = .0098 * dd + .0012, c = L * Math.sqrt(.5 * dd / 1.6 / 1.35) * q * (V.thin ?? 1); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const see = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    const n = 12, inner = Math.max(r0 * .7, near * .85 - .3); for (let i = 0; i <= n; i++) { const a = yaw + mix(-ha, ha, i / n), s = Math.sin(a), t = Math.cos(a), o = i === 0 || i === n ? 1 : 1 / Math.cos(ha / n); see(px + s * R * o, pz + t * R * o); see(px + s * Math.max(inner, 0), pz + t * Math.max(inner, 0)); }
    if (V.mode === 0) z0 = Math.max(z0, D.ZC); if (z1 <= z0) continue; const i0 = Math.floor(x0 / c), j0 = Math.floor(z0 / c), nx = Math.ceil(x1 / c) - i0 + 1, nz = Math.ceil(z1 / c) - j0 + 1; out.push([i0, j0, nx, nz, c, r0, R, l]);
  }
  return out;
}

// The crowns in sight, nearest first.
function crowns(s, V) {
  const L = s.leaves, list = [], F = s.fringe = [0, 0, 0]; for (let i = 0; i < L.length; i += 8) { const x = L[i] - V.pos[0], y = L[i + 1] - V.pos[1], z = L[i + 2] - V.pos[2], r = Math.max(L[i + 4], L[i + 5]) * 1.35, d = x * V.f[0] + y * V.f[1] + z * V.f[2]; if (d < -r || (V.mode === 0 && L[i + 2] < 3)) continue; const a = Math.abs(x * V.r[0] + z * V.r[2]), b = Math.abs(x * V.u[0] + y * V.u[1] + z * V.u[2]); if ((a - r * 1.4) * V.foc[0] > d + r || (b - r * 1.6) * V.foc[1] > d + r) continue; const g = r / Math.hypot(x, y, z), k = g > .42 ? 0 : g > .13 ? 1 : 2; F[k]++; list.push([d + k * 1e4, i]); }
  list.sort((a, b) => a[0] - b[0]); list.forEach(([, i], k) => { for (let j = 0; j < 8; j++) s.near[k * 8 + j] = L[i + j]; }); return list.length;
}

export default {
  about: {
    who: 'Georges Seurat', title: 'A Sunday on La Grande Jatte', when: 'Paris, 1884–86',
    lines: ['Two years, some sixty studies, millions of dots.', 'He put blue beside orange, and left it to your eye', 'to mix them into light.', '', 'Nobody will move. Cross the landing stage, though:', 'someone over there is calling.'],
    credit: 'Scan: Art Institute of Chicago. The other bank: National Gallery, London.',
  },
  frame: FRAME, files: { paint: 'painting.webp', atlas: null, sky: null, ground: null, flat: 'flat.jpg', figures: 'figures.webp', relief: 'relief.bin', bathers: 'bathers.webp', strokes2: 'bathers.bin', map: 'map.png' }, sky: false,
  height, eye, walk: keep, sound: { wind: .5, water: .5, leaves: .3 }, light: [1.02, 1, .93],
  background: sky,
  programs: (D, def, sh) => ({ canvas: strokes(D, sh), second: strokes(D2, sh, true), base: base(D, def, sh), dots: ground(D, def, sh), ring: ring(D, def, sh), people: people(D, def, sh), leaves: leaves(D, def, sh), fringe: fringe(D, def, sh), built: built(D, def, sh), motes: motes(D, def, sh) }),
  uniforms(u, w) { const s = w.state; if (u.uLit) { gl4(u.uLit, s.lit); gl4(u.uDim, s.dim); if (u['uBark[0]']) gl4(u['uBark[0]'], s.bark); } },

  async setup(w) {
    const s = w.state, figs = w.scene.figs, relief = new Uint8Array(await w.files.relief.arrayBuffer()), B = new Bodies(figs.reduce((n, f) => n + f.nx * f.ny, 0)), by = s.by = {}; let at = 0; s.still = [];
    { const q = new Uint16Array(await w.files.strokes2.arrayBuffer()), n = q.length / 7, o = s.second = new Float32Array(n * 8); for (let i = 0; i < n; i++) { const a = i * 7; o.set([q[a] / 32 - 64, q[a + 1] / 32 - 64, q[a + 2] / 1e4 - Math.PI, q[a + 3] / 64, q[a + 4] / 64, 2 ** (q[a + 5] / 6000), q[a + 6] >> 8, q[a + 6] & 255], i * 8); if (!(i & 255)) await breathe(); } }
    const later = []; for (const f of figs) { f.start = at; at += f.nx * f.ny; by[f.n] = f; if (/^(sail|sail2|sail3|sail4|sail5|steamer|skiff|punt|rowers|ferry|rower)$/.test(f.n)) f.wet = 1; if (LOOSE.has(f.n)) later.push(f); else { B.add(f, relief, f.start); await breathe(); } }
    s.all = [0, B.i.length]; for (const f of later) if (f.n === 'child') { B.add(f, relief, f.start, 'head', [-1, 462]); B.add(f, relief, f.start, 'body', [456, 1e4]); } else B.add(f, relief, f.start);
    s.verts = new Float32Array(B.v); await breathe(); s.index = new Uint32Array(B.i); s.at = B.at; await breathe();
    // somebody's place on the grass: the point they turn about
    const pivot = (f) => { const k = f.z / D.F; return [((f.box[0] + f.box[2]) / 2 - 800) * k, 1.6 + (D.HOR - (f.foot || f.box[3])) * k, f.z]; };
    s.more = w.scene.more.map(([n, x, z, yaw, flip, size, hue]) => { const f = by[n], p = pivot(by[WITH[n] && n !== 'bouquet' ? WITH[n] : n]), k = f.uv[3] / (f.box[3] - f.box[1]), sits = f.box[3] - f.box[1] < 1.6 * (f.box[2] - f.box[0]); return { at: s.at[n], from: [...p, yaw], to: [x, height(x, z), z, size], how: [flip, hue, f.uv[1] + (/shade/.test(n) ? 0 : f.uv[3] * (sits ? .42 : .24))] }; });
    const c = by.child; s.girl = { at: [(727 - 800) / D.F * c.z, c.z], head: 0, body: 0 }; s.clock = 0;
    // what stops you
    s.solid = []; const foot = (f) => { let a = 1e9, b = -1e9; for (let j = Math.floor(f.ny * .9) - 2; j < f.ny; j++) for (let i = 0; i < f.nx; i++) if (relief[f.start + j * f.nx + i] & 1) { a = Math.min(a, i); b = Math.max(b, i + 1); } return [f.box[0] + a * f.g, f.box[0] + b * f.g]; };
    for (const f of figs) { if (LOW.test(f.n) || f.z > 60 || f.wet) continue; const two = f.w === 'b', k = f.z / (two ? TWO.F : D.F), r = f.n === 'dog' ? .10 : .20, [a, b] = foot(f).map((x) => (x - 800) * k), m = (a + b) / 2, h = Math.max((b - a) / 2 - .06, 0); let p = [[m - h, f.z], [m + h, f.z]]; if (two) p = p.map(([x, z]) => [TWO.x + x * c2 + z * s2, TWO.z - x * s2 + z * c2]); f.stop = [m, h, r]; s.solid.push([...p[0], ...p[1], r + (h > .1 ? .08 : 0)]); }
    for (const m of w.scene.more) { const f = by[m[0]]; if (!f.stop) continue; const h = f.stop[1], c = Math.cos(m[3]), q = Math.sin(m[3]); s.solid.push([m[1] - h * c, m[2] + h * q, m[1] + h * c, m[2] - h * q, .3]); }
    for (const [x, z, , r] of w.scene.trees) s.solid.push([x, z, x, z, .16 + r * .07]);
    const W = w.scene.wood; s.edge = (z) => { let i = 1; while (i < W.length - 1 && W[i][0] < z) i++; const [a, b] = W[i - 1], [c, d] = W[i]; return mix(b, d, clamp((z - a) / (c - a), 0, 1)); };
    // the tops of his trunks: middle, half the width, row, and which way they are going
    s.bark = new Float32Array(56); let nb = 0; for (const f of figs) if (/^(tree|wood)/.test(f.n)) { const row = (j) => { let a = 1e9, b = -1e9; for (let i = 0; i < f.nx; i++) if (relief[f.start + j * f.nx + i] >> 1 > 2) { a = Math.min(a, i); b = Math.max(b, i + 1); } return a > b ? null : [f.box[0] + (a + b) / 2 * f.g, (b - a) / 2 * f.g]; }; let j = 2; while (j < f.ny - 12 && !row(j)) j++; const p = row(j + 1) ?? row(j), q = row(j + 9) ?? p; f.head = [p[0], p[1], f.box[1] + (j + 1) * f.g]; f.lean = clamp((p[0] - q[0]) / (8 * f.g), -.6, .6); const k = f.uv[2] / (f.box[2] - f.box[0]); s.bark.set([f.uv[0] + (p[0] - p[1] * .6 - f.box[0]) * k, f.uv[1] + (j + 2) * f.g * k, p[1] * 1.2 * k, 14 * f.g * k * .8], nb++ * 4); }
    await breathe(); s.wood = construct(w.scene, random(4)); await breathe();
    const L = w.scene.leaves; s.leaves = new Float32Array(L.length * 8); L.forEach(([x, y, z, a, b, c, t], i) => s.leaves.set([x, y, z, (i * .618) % 1, a, b, c, t], i * 8));
    const t4 = by.tree4.uv, t2 = by.tree2.uv; s.lit = [t4[0] + 341, t4[1] + 620, 34, 220]; s.dim = [t2[0] + 34, t2[1] + 40, 26, 230]; s.motes = new Float32Array(200 * 8);
  },
  async build(w, { gl, UNIT, texture, buffer, unpack, addTexture }) {
    const s = w.state, load = async (k, u, first) => { const i = await unpack(w.files[k], hand ? 2560 : 0); if (gl.isContextLost()) return; await breathe(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const t = await (await import('../../engine/gl.js')).textureInSteps(i, k === 'map' ? { mips: false } : {}); i.close?.(); first ? w.tex.unshift([u, t]) : w.tex.push([u, t]); return t; };
    await load('flat', UNIT.uExtra3, true); await load('figures', UNIT.uExtra); s.tex2 = await load('bathers', UNIT.uExtra2); await load('map', UNIT.uExtra4); s.tex1 = w.tex.find(([u]) => u === UNIT.uPaint)[1];
    w.B.second = buffer(s.second, [4, 4], true); await breathe(1);
    const PART = 2 ** 17, fill = async (kind, b, data) => { gl.bindBuffer(kind, b); gl.bufferData(kind, data.byteLength, gl.STATIC_DRAW); for (let i = 0; i < data.length; i += PART) { gl.bindVertexArray(null); gl.bindBuffer(kind, b); gl.bufferSubData(kind, i * data.BYTES_PER_ELEMENT, data, i, Math.min(PART, data.length - i)); await breathe(2); if (gl.isContextLost()) return; } };   // half a megabyte at a time
    const index = async (b, data) => { const i = gl.createBuffer(); gl.bindVertexArray(null); await fill(gl.ELEMENT_ARRAY_BUFFER, i, data); gl.bindVertexArray(b.a); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bindVertexArray(null); return { b: i, a: null, n: data.length }; };
    const body = buffer(s.verts.subarray(0, 8), [4, 4], false); await fill(gl.ARRAY_BUFFER, body.b, s.verts); body.n = s.verts.length / 8; const bodyI = await index(body, s.index); if (gl.isContextLost()) return; w.B.people = body; w.B.peopleI = bodyI; await breathe(1); w.B.built = buffer(s.wood, [4, 4], false); w.B.motes = buffer(s.motes, [4, 4], true, gl.DYNAMIC_DRAW);
    const [v, i] = ballMesh(); w.B.leaves = buffer(v, [3], false); w.B.leavesI = await index(w.B.leaves, i); const b = gl.createBuffer(), f = gl.createVertexArray(); gl.bindVertexArray(f); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); } gl.bindVertexArray(w.B.leaves.a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, s.leaves, gl.DYNAMIC_DRAW); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 1) * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); w.B.leavesD = { b, a: f, n: s.leaves.length / 8 }; s.near = new Float32Array(s.leaves.length);
  },
  step(w, dt, me, calm) {
    const s = w.state; if (!s.girl) return; s.clock += dt * calm;
    if (me) {                                                          // the little girl looks at you, always; first her head, then the rest of her
      const g = s.girl, want = Math.atan2(me.x - g.at[0], me.z - g.at[1]) + Math.PI, near = (a) => Math.atan2(Math.sin(a), Math.cos(a)); g.head += near(want - g.head) * (1 - Math.exp(-dt * 3.2)); const off = near(g.head - g.body); if (Math.abs(off) > .75) g.body += (off - Math.sign(off) * .75) * (1 - Math.exp(-dt * 2.4));
    }
  },
  reset(w) { const s = w.state; s.clock = 0; s.girl.head = s.girl.body = 0; },
  draw(w, V, gl) {
    const { P, B, state: s } = w; if (V.t < .3) return; const E = gl.TRIANGLES, t = s.clock;
    // people
    let u = w.use(P.people, V); gl.bindVertexArray(B.people.a); const part = ([a, n], o) => { gl.uniform4fv(u.uFrom, o.from); gl.uniform4fv(u.uTo, o.to); gl.uniform3fv(u.uHow, o.how); gl.drawElements(E, n, gl.UNSIGNED_INT, a * 4); };
    part(s.all, STILL); const g = s.girl, turn = (a) => ({ from: [g.at[0], 0, g.at[1], a], to: [g.at[0], 0, g.at[1], 1], how: [1, 0, 0] }); part(s.at.body, turn(g.body)); part(s.at.head, turn(g.head));
    const glide = (x) => ({ from: [0, 0, 0, 0], to: [x, 0, 0, 1], how: [1, 0, 0] }); part(s.at.sail, glide(-7 * (1 - Math.cos(t * .035)))); part(s.at.sail2, glide(9 * (1 - Math.cos(t * .03)))); part(s.at.steamer, glide(12 * (1 - Math.cos(t * .022))));
    if (V.mode === 1) for (const m of s.more) part(m.at, m);
    // smoke from the steamer, and three butterflies over the grass
    { const M = s.motes; let n = 0; const put = (...q) => M.set(q, n++ * 8), k = by251(s.by.steamer), X = k(609, 181), gx = 12 * (1 - Math.cos(t * .022));
      for (let i = 0; i < 46; i++) { const a = (i / 46 + t * .012) % 1, r = (i * .618) % 1, q = (i * .37) % 1; put(X[0] + gx + 34 * a * (.6 + .5 * r) + 1.2 * Math.sin(t * .3 + i), X[1] + .6 + 17 * Math.pow(a, .7) * (.55 + .6 * q), X[2], (.7 + 2.4 * a) * Math.min(a * 9, 1) * Math.min((1 - a) * 3, 1), .72 + .14 * r - .1 * q, .73 + .12 * r - .06 * q, .77 + .06 * r, r); }
      if (V.mode === 1) FLY.forEach(([x, y, z, c, d], i) => { const p = t * .5 + i * 2.1, h = p + .9 * Math.sin(p * 1.7), at = [x + .8 * Math.sin(p * .7) + .25 * Math.sin(p * 2.9), y + .22 * Math.sin(p * 1.9) + .05 * Math.sin(p * 9), z + .7 * Math.cos(p * .53)], o = .25 + .75 * Math.abs(Math.sin(t * 5.5 + i)), cx = Math.cos(h), cz = Math.sin(h); for (const v of [-1, 1]) { put(at[0] + cx * v * .025 * o, at[1] + .026 * (1 - o), at[2] + cz * v * .025 * o, .021, ...c, .3 + i * .2); put(at[0] + cx * v * .019 * o, at[1] - .016 + .015 * (1 - o), at[2] + cz * v * .019 * o, .015, ...d, .5 + i * .2); } put(...at, .008, .22, .18, .34, .1); });
      gl.bindBuffer(gl.ARRAY_BUFFER, B.motes.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, M, 0, n * 8); w.use(P.motes, V); gl.bindVertexArray(B.motes.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    u = w.use(P.built, V); gl.bindVertexArray(B.built.a); gl.drawArrays(E, 0, B.built.n);
    const nl = crowns(s, V); gl.bindBuffer(gl.ARRAY_BUFFER, B.leavesD.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.near, 0, nl * 8); u = w.use(P.leaves, V); gl.bindVertexArray(B.leaves.a); for (const k of [1, 0]) { gl.uniform1f(u.uShell, k); gl.drawElementsInstanced(E, B.leavesI.n, gl.UNSIGNED_SHORT, 0, nl); }
    u = w.use(P.fringe, V); gl.bindVertexArray(B.leavesD.a); gl.bindBuffer(gl.ARRAY_BUFFER, B.leavesD.b);
    // (a divisor over 255 is slow: the largest go in two halves)
    s.fringe.reduce((from, n, k) => { const all = FRINGE[k], half = all > 255 ? all / 2 : all; if (n) for (const a of [0, 1]) { gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 32, from * 32 + a * 16); gl.vertexAttribDivisor(a, half); } if (n) for (let o = 0; o < all; o += half) { gl.uniform3i(u.uMany, half, o, all); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * half); } return from + n; }, 0);
    // grass and water
    u = w.use(P.dots, V); gl.bindVertexArray(emptyArray()); s.count = 0; for (const [i, j, nx, nz, c, r0, r1, l] of rings(V)) { gl.uniform4i(u.uRect, i, j, nx, nz); gl.uniform4f(u.uRing, c, r0, r1, 0); gl.uniform1i(u.uSalt, l * 3 + 200); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nx * nz); s.count += nx * nz; }
    w.use(P.ring, V); gl.drawArrays(E, 0, 128 * 6); w.use(P.base, V); gl.drawArrays(E, 0, 96 * 56 * 6);
    // the second picture, only from close to the place where it was painted
    if (V.mode === 1 && Math.hypot(V.pos[0] - TWO.x, V.pos[1] - TWO.y, V.pos[2] - TWO.z) < 2.8) {
      const at = into2([V.pos[0] - TWO.x, V.pos[1] - TWO.y, V.pos[2] - TWO.z]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex2); u = w.use(P.second, { ...V, pos: [at[0], at[1] + 1.6, at[2]], r: into2(V.r), u: into2(V.u), f: into2(V.f) }); gl.uniform1f(u.uShow, 1); gl.bindVertexArray(B.second.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.second.n); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex1);
    }
  },
  tour: [[0, 0, -4.1, 0, 0], [5, 0, 0, 0, 0], [7.2, 0, 0, 0, 0], [9.8, .25, 3.5, -.02, 0], [11.8, .16, 5.2, -.12, -.03], [14.8, -.55, 6.4, .10, -.08], [18, -.64, 8.6, -.16, 0], [21.5, -.72, 11, -.50, .02], [26.8, -.95, 11.3, -2.95, -.02], [28.6, -.85, 10.9, -3.05, -.04], [31.6, -.64, 8.7, -3.16, -.06], [34.8, -1.15, 6.4, -2.6, -.02], [38, -2.9, 5, -2.25, 0], [42.4, -2.85, -.4, -2.2, 0],
    [46.8, -2.7, -5.9, -1.95, 0], [49.4, -4.3, -8.02, -1.55, -.03], [61.4, -18.7, -8.05, -1.2, -.02], [64, -20.4, -8, -.88, 0], [66.2, -20.5, -8, -.698, .02], [73, -20.5, -8, -.698, .02]],
};
import { gl } from '../../engine/gl.js'; const gl4 = (l, v) => gl.uniform4fv(l, v);
