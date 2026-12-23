// Harald Sohlberg, Winter Night in the Mountains. Two round white mountains, one star, black trees like a gate, and a frozen valley you can ski down into.
import { gl, clamp, mix, ease, random, breathe, textureInSteps } from '../../engine/gl.js';
import { quality } from '../../engine/world.js';
const rest = () => new Promise((ok) => setTimeout(ok));                 // let the visitor's next frame through
import { programs } from './paint.js';
import { grow } from './wood.js';
const N = 1024, X0 = -512, Z0 = -400, ZC = 6.4, PRINTS = 420;
let H = null;                                                           // height and visibility, one pair a metre
const height = (x, z) => { if (!H) return 0; const a = clamp(x - X0 - .5, 0, N - 1.01), b = clamp(z - Z0 - .5, 0, N - 1.01), i = a | 0, j = b | 0, u = a - i, v = b - j, o = (j * N + i) * 2; return mix(mix(H[o], H[o + 2], u), mix(H[o + 2 * N], H[o + 2 * N + 2], u), v); };
// Somebody went this way before you, on skis: out through the trees, over the ice, up the small round mountain.
const TRACK = [[-.1, 6.7], [-.62, 7.7], [-.7, 9], [-.55, 12], [-.3, 17.8], [1.6, 21.5], [5, 28], [10.4, 37], [15, 48], [16.4, 60], [14, 74], [11.5, 88], [14, 101], [22, 112], [31, 121], [34.5, 131], [28, 141], [17, 148], [5, 154], [-2.5, 162], [1, 171], [8, 177.5], [10.6, 182.5]];
const smoothLine = (P, step) => { const out = [], at = (i) => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } out.push(P.at(-1)); return out; };
const TRAIL = smoothLine(TRACK, .5);

export default {
  about: {
    who: 'Harald Sohlberg', title: 'Winter Night in the Mountains', when: 'Rondane, Norway, 1914',
    lines: ['Oil on canvas. Nasjonalmuseet, Oslo.', '', 'It is quiet in there, and cold. Follow the ski', 'tracks down to the ice. Your own steps stay', 'in the snow. Wait a while: the night has', 'more in it than one star.'],
    credit: 'Scan: Nasjonalmuseet, Oslo, by way of the Google Art Project (public domain).',
  },
  frame: { H: 1409, HOR: 850, HW: 2.0, EYE: 3.2 },
  files: { ground: 'ground.webp', land: 'land.webp', height: 'height.png', stars: 'stars.png' },
  sky: false, height, light: [.42, .62, 1], sound: { wind: .34 },
  // The painter stood on a bank and saw over the trees' feet; you come down from it as you walk in.
  eye(x, z) { const e = Math.max(1.6, 2 * ZC / 4 - height(x, z)); return z < 0 ? mix(1.6, e, ease(-5, 0, z)) : z < ZC ? e : mix(e, 1.6, ease(ZC, ZC + 13, z)); },
  programs, show: () => 0,

  async setup(w) {
    const { d } = await w.pixels('height'), S = w.scene, D = w.D; H = w.field = new Float32Array(N * N * 2); for (let i = 0; i < N * N; i++) { H[i * 2] = (d[i * 4] * 256 + d[i * 4 + 1]) / 200 - 8; H[i * 2 + 1] = d[i * 4 + 2] / 255; if (!(i & 131071)) await rest(); }
    const c = w.canvasData, n = c.length / 8, sky = [], land = []; for (let i = 0; i < n; i++) { (c[i * 8 + 6] < 1.5 ? sky : land).push(...c.subarray(i * 8, i * 8 + 8)); if (!(i & 4095)) await rest(); } w.mine = { sky: new Float32Array(sky), land: new Float32Array(land) }; w.canvasData = new Float32Array(0);
    w.mine.dome = await w.makeSky({ layers: [[4200, 2.3], [9000, 1.6]], keep: [150, 130], jitter: .3, pull: .8 });
    // Trees keep off the trail, the clearing round the frame, and the painter's own view.
    const onTrail = (x, z) => TRAIL.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 5), keepOff = (x, z) => onTrail(x, z) || (z < 7 && Math.abs(x) < 2.7 + .10 * Math.max(0, 5 - z) && z > -16) || (Math.abs(x) < 3.6 && z > 1 && z < 7.5);
    const job = grow(S.trees, D, height, keepOff); let r; while (!(r = job.next()).done) await rest(); Object.assign(w.mine, { sticks: r.value.data }); w.trunks = r.value.trunks; w.wood = [r.value.his, r.value.count]; delete S.trees;
    // Tracks: two grooves and the marks of two poles.
    const t = []; for (let i = 0; i < TRAIL.length - 1; i++) { const [a, b] = TRAIL[i], [e, f] = TRAIL[i + 1], l = Math.hypot(e - a, f - b), nx = -(f - b) / l, nz = (e - a) / l; for (const s of [-.13, .13]) t.push(a + nx * s, b + nz * s, e + nx * s, f + nz * s, .062, 0, .95, (i * .371 + s) % 1); if (i % 5 === 2) { const s = i % 2 ? .46 : -.46; t.push(a + nx * s - .07, b + nz * s, a + nx * s + .07, b + nz * s, .08, 2, .8, i * .17 % 1); } } w.mine.tracks = new Float32Array(t);
    w.prints = new Float32Array(PRINTS * 8); w.state.at = 0;
    // The painter's stars, and the ones that come out later: many small, few large, none in front of the mountains.
    const st = S.stars.flatMap(([x, y, R], i) => [(x - 800) / D.F, (D.HOR - y) / D.F, 1, R, i, 0, (i * .377) % 1, 1]), q = random(77);
    for (let i = 0; i < 330; i++) { const el = Math.asin(mix(.10, .99, q())), az = q() * 6.283, d2 = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], m = q() ** 3; st.push(...d2, 4.5 + 7 * m, 1 + (q() * 7 | 0), 1, q(), .35 + .65 * m); } w.mine.stars = new Float32Array(st);
  },
  async build(w, { buffer, texture, unpack, addTexture, UNIT }) {
    const fine = gl.getExtension('OES_texture_float_linear'), t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.RG32F : gl.RG16F, N, N);
    for (let y = 0; y < N; y += 128) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, N, 128, gl.RG, gl.FLOAT, w.field, y * N * 2); await breathe(3); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); addTexture(UNIT.uExtra, t);
    for (const [k, u] of [['land', UNIT.uExtra2], ['stars', UNIT.uExtra3]]) { const i = await unpack(w.files[k]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); addTexture(u, await textureInSteps(i)); i.close?.(); await breathe(1); }
    const m = w.mine; for (const [k, d, l] of [['skyc', m.sky, [4, 4]], ['landc', m.land, [4, 4]], ['dome', m.dome, [4, 4, 1]], ['stars', m.stars, [4, 4]], ['sticks', m.sticks, [4, 4, 4, 4]], ['tracks', m.tracks, [4, 4]]]) { w.B[k] = buffer(d, l, true); await breathe(1); }
    w.B.prints = buffer(w.prints, [4, 4], true, gl.DYNAMIC_DRAW); w.B.none = buffer(new Float32Array(4), [4], false);
  },
  uniforms(u, w) { if (u.uAur) gl.uniform1f(u.uAur, w.state.aurora ?? 0); },

  draw(w, V) {
    const { P, B } = w, quads = (b, n = b.n) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }, glaze = (a, b) => { gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendFunc(a, b); gl.depthMask(false); }, solid = () => { gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); };
    const deep = V.t > .3, aurora = w.state.aurora ?? 0; let u;
    glaze(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); if (deep) { w.use(P.dome, V); quads(B.dome); } u = w.use(P.strokes, V); gl.uniform1f(u.uSoft, 1); quads(B.skyc);
    if (aurora > .003 && deep) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); u = w.use(P.lights, V); gl.uniform1i(u.uEach, 420); gl.bindVertexArray(B.none.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1260); }
    gl.blendFunc(gl.ONE, gl.ONE); w.use(P.stars, V); quads(B.stars, aurora > .003 ? B.stars.n : 8);
    if (deep) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = w.use(P.lay, V); const small = Math.round(quality.cells * .8), large = Math.round(quality.cells * 1.4); gl.bindVertexArray(B.none.a); 
      for (let l = 8, r = 2.2 * 2 ** 8; l >= 0; l--, r /= 2) { const M = l > 4 ? large : small; gl.uniform1i(u.uN, 2 * M + 2); gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uCell, r / M); gl.uniform1f(u.uR0, r / 2); gl.uniform1f(u.uR1, r); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (2 * M + 2) ** 2); }
      w.use(P.tracks, V); quads(B.tracks); if (w.state.at) quads(B.prints, Math.min(w.state.at, PRINTS));
    }
    solid(); u = w.use(P.strokes, V); gl.uniform1f(u.uSoft, 0); quads(B.landc);
    u = w.use(P.sticks, V); gl.uniform1f(u.uFull, 26 * quality.cells / 64); quads(B.sticks, deep ? B.sticks.n : w.wood[0]);
    if (deep) { glaze(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); w.use(P.drift, V); quads(B.none, 420); solid(); }
  },

  // ---------- what happens ----------
  reset(w) { w.state.inside = 0; w.state.aurora = 0; w.state.at = 0; w.state.last = null; w.state.odd = 0; },
  step(w, dt, me) {
    const s = w.state; if (me) { s.inside = (s.inside ?? 0) + dt; if (me.z > 62) s.called = true; } else s.called = false; const on = me && (s.inside > 45 || s.called); if (!me) s.inside = Math.max(0, (s.inside ?? 0) - dt * 4);
    s.aurora = clamp((s.aurora ?? 0) + dt * (on ? 1 / 16 : -1 / 9), 0, 1);
    // Your own footprints, one every step, left and right.
    if (!me) { s.last = null; return; } const l = s.last; if (!l) { s.last = [me.x, me.z]; return; } const dx = me.x - l[0], dz = me.z - l[1], d = Math.hypot(dx, dz); if (d > 6) { s.last = [me.x, me.z]; return; } if (d < .64) return;
    s.odd = 1 - (s.odd ?? 0); const a = [dx / d, dz / d], o = s.odd ? .105 : -.105, x = me.x - a[1] * o, z = me.z + a[0] * o, turn = (s.odd ? 1 : -1) * .09, t = [a[0] - a[1] * turn, a[1] + a[0] * turn], i = (s.at % PRINTS) * 8; w.prints.set([x - t[0] * .15, z - t[1] * .15, x + t[0] * .15, z + t[1] * .15, .066, 1, .95, (s.at * .619) % 1], i); s.at++; s.last = [me.x, me.z];
    if (w.B.prints) { gl.bindBuffer(gl.ARRAY_BUFFER, w.B.prints.b); gl.bufferSubData(gl.ARRAY_BUFFER, i * 4, w.prints, i, 8); }
  },
  walk(x, z, S, w) {
    for (const [a, b, r] of w.trunks ?? []) { const dx = x - a, dz = z - b, q = r + .16, d2 = dx * dx + dz * dz; if (d2 < q * q) { const d = Math.sqrt(d2) || 1e-3; x = a + dx / d * q; z = b + dz / d * q; } }
    // Too steep to climb: you slip along the slope instead.
    const mx = x - S.x, mz = z - S.z, m = Math.hypot(mx, mz); if (m > 1e-5) { const e = .6, gx = (height(S.x + e, S.z) - height(S.x - e, S.z)) / (2 * e), gz = (height(S.x, S.z + e) - height(S.x, S.z - e)) / (2 * e), g = Math.hypot(gx, gz), up = (gx * mx + gz * mz) / (g || 1); if (g > .82 && up > 0 && z > 30) { x -= gx / g * up; z -= gz / g * up; } }
    // The far edges of the walk: past them the snow is too deep.
    const r = Math.hypot(x, z - 55), R = 178; if (r > R) { x *= R / r; z = 55 + (z - 55) * R / r; }
    return [x, z];
  },

  // A guided walk: seconds, x, z, yaw, pitch.
  tour: [[0, 1.4, -8.2, -.075, -.02], [4, .2, -2.8, -.01, -.01], [7, 0, 0, 0, 0], [9.2, 0, 0, 0, 0], [13, -.35, 6.6, 0, .02], [17, -.7, 11, -.15, .12], [21, -.45, 16.5, -.9, .10], [25, .1, 20.5, -2.3, .03], [28.5, 1.9, 23.6, -3.05, .02], [32.5, 4.2, 28.4, -4.3, .03], [37, 8.2, 35.5, -5.7, .04], [43, 13.4, 47, -6.2, .07], [50, 15.6, 61, -6.45, .10], [57, 14.9, 68.5, -6.46, .17], [63, 14.2, 72.5, -6.43, .23], [70, 13.9, 74, -6.40, .22]],
};
