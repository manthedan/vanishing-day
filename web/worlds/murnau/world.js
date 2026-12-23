// Wassily Kandinsky, Murnau, Village Street, 1908. A Bavarian street in burning colour. The further you walk, the more the world lets go of things,
// until at the top of the hill there is only what he painted four years later: colours, lines and rhythms. Walk back and the village puts itself together again.
import { clamp, mix, ease, random, inOrder, breathe, textureInSteps } from '../../engine/gl.js';
import { packTint } from '../../engine/brush.js';
import { laySky } from '../../engine/world.js';
import { guard, laws, thingsV, skyV, formsV, formsF, background } from './letgo.js';
import { village } from './village.js';
const TOP = [4, 98], EYES = 1.6;                                        // where the hill ends: from here the forms in the air fall into place
const height = (x, z) => { const t = clamp((Math.hypot(x - TOP[0], Math.min(z - TOP[1], 0)) - 3) / 55, 0, 1); return -2.5 * ease(12, 44, z) + 18.5 * (1 - .4 * t * t * (3 - 2 * t) - .6 * t * (2 - t)) + 7 * ease(38, 120, Math.max(Math.abs(x - 6), -z)); };
const terrain = `float d = clamp((length(vec2(p.x - ${TOP[0]}., min(p.y - ${TOP[1]}., 0.))) - 3.) / 55., 0., 1.); return -2.5 * smoothstep(12., 44., p.y) + 18.5 * (1. - .4 * d * d * (3. - 2. * d) - .6 * d * (2. - d)) + 7. * smoothstep(38., 120., max(abs(p.x - 6.), -p.y));`;
const far = (z) => clamp((z - 16) / 79, 0, 1);                          // how far the visitor has come: 0 in the street, 1 on the hilltop
const together = (x, z) => 1 - ease(.7, 7, Math.hypot(x - TOP[0], (z - TOP[1]) * (z > TOP[1] ? .8 : 1)));

// The hill of 1912: his later picture, spread out over the land, far too big to be seen as one.
const spread = `
// Right in front of the lowest ground he painted (4.45 m off) the street goes on as it is there, for a step or so, before the shade of the map begins.
vec2 goesOn(vec2 xz) { float t = 4.45 - xz.y; return t > 0. && t < .7 + .9 * vnoise(xz * 1.3 + 3.) ? vec2(xz.x, 4.55 + t) : xz; }
vec3 spread(vec2 p, float lod) { vec2 q = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6) / 36. + vec2(.18, .30); q = abs(fract(q * .5) * 2. - 1.); vec3 c = textureLod(uExtra, vec2(q.x, clamp(q.y, .012, .988) * .5), lod).rgb; float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), s = (hi - lo) / max(hi, .1); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.4); vec3 bare = mix(mix(mix(vec3(.92, .86, .72), vec3(.94, .76, .70), smoothstep(.45, .7, vnoise(p * .13 + 3.))), vec3(.72, .81, .84), smoothstep(.5, .7, vnoise(p * .11 + 41.))), vec3(.95, .84, .50), smoothstep(.52, .72, vnoise(p * .12 + 77.))); return clamp(mix(c, mix(bare, c * mix(.88, .74, step(c.r, c.b)) / max(hi, .3), smoothstep(.08, .34, s)), .75), 0., 1.); }
`;

export default {
  about: {
    who: 'Wassily Kandinsky', title: 'Murnau, Village Street', when: 'Murnau, Bavaria, 1908',
    lines: ['Oil on board. Four years later his pictures', 'had let go of things altogether.', '', 'Walk down the street, round the corner', 'and up the hill, to the very end.'],
    credit: 'Kandinsky, Murnau, Village Street (1908): Wikimedia Commons, public domain. Improvisation 26 (Rowing) (1912): Städtische Galerie im Lenbachhaus, Munich, public domain.',
  },
  frame: { H: 1104, HOR: 700, HW: 2.4 },
  files: { sky2: 'sky2.png', rowing: 'rowing.jpg', forms: 'forms.bin', small: 'small.jpg' },
  height, terrain, reach: 290, lift: 0, skyish: 0, sound: { wind: 1 }, light: [1, .97, .9], cover: 1.05, rings: 8, strip: '.02, .35',
  background, sky: false,
  tone: laws + spread + `
  const float X0 = -60., Z0 = -42., EXT = 150.; const vec3 LAND[11] = vec3[11](vec3(.80, .66, .30), vec3(.68, .46, .42), vec3(.13, .13, .28), vec3(.82, .76, .66), vec3(.42, .52, .30), vec3(.16, .32, .24), vec3(.60, .40, .20), vec3(.36, .26, .36), vec3(.10, .09, .12), vec3(.25, .36, .58), vec3(.62, .26, .16));
  vec3 tone(vec3 X) {
    float l = loose((X.z - 16.) / 79.), n = vnoise(X.xz * .8), r = vnoise(X.xz * .13); vec2 m = (goesOn(X.xz) + (vec2(n, r) - .5) * 2. - vec2(X0, Z0)) / EXT; vec3 c = LAND[4]; if (all(greaterThan(m, vec2(.002))) && all(lessThan(m, vec2(.998)))) c = LAND[clamp(int(texelFetch(uGround, ivec2(m * 1024.), 0).r * 255. + .5) >> 4, 0, 10)];
    float off = distance(X, uP); vec3 bare = spread(X.xz, 5.) * .96;
    return mix(mix(c * (.72 + .2 * n), bare, smoothstep(0., .3, (l - .08) * 1.5 - (.75 * vnoise(X.xz * .16 + 7.) + .25 * n) * .85)), mix(vec3(.24, .33, .40), mix(vec3(.36, .44, .44), vec3(.80, .79, .74), l), smoothstep(-40., 60., X.z)), smoothstep(60., 150., off));
  }`,
  sway: 'float swayOf(float kind, vec3 X) { return 0.; }',
  fade: 'vec2 fadeOf(float kind) { return kind == 6. ? vec2(.09, .26) : kind > 16.5 && kind < 19.5 ? vec2(.26, .46) : vec2(.40, .74); }',
  lay: laws + `
  const float X0 = -60., Z0 = -42., EXT = 150.;
  uniform sampler2D uExtra;` + spread + `
  void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec2 m = (goesOn(xz) - vec2(X0, Z0)) / EXT; vec3 A = vec3(4. / 16., .5, 1.); if (all(greaterThan(m, vec2(.002))) && all(lessThan(m, vec2(.998)))) A = texelFetch(uGround, ivec2(m * 1024.), 0).rgb;
    int code = int(A.r * 255. + .5), c = code >> 4; float off = float(code & 15) * .25, ta = .5 * atan(A.b * 2. - 1., A.g * 2. - 1.), turn = (e.z - .5) * .5, l = loose((xz.y - 16.) / 79.), n = vnoise(xz * .23 + 7.);
    s.ax = normalize(vec3(cos(ta + turn), 0., sin(ta + turn))); s.y += .02; s.heff = 1.75; s.thin = 1.25; s.L *= .92; s.tint = .45;
    if (xz.y > edge(xz.x)) {                                            // past the edge of the hill there is no ground: every step lays its own
      s.g = (1. - smoothstep(.9, 2.7, d + (k.y - .5) * 1.4)) * smoothstep(.7, .9, uFar); float q = vnoise(xz * .7 + 3.);
      s.grp = q < .3 ? G_r_blue : q < .48 ? G_r_pale : q < .62 ? G_r_yellow : q < .74 ? G_r_pink : G_r_green; s.L *= 1.2; s.ax = normalize(vec3(k.x - .5, 0., k.z - .5)); s.tint = 0.; return;
    }
    s.heff *= 1. + .5 * max(uP.y - s.y - 1.6, 0.); if (mix(.5, h.z, .45) < smoothstep(0., .3, (l - .08) * 1.5 - (.75 * vnoise(xz * .16 + 7.) + .25 * n) * .85)) {                // the ground of 1912: bare canvas, and colours that no longer belong to anything
      float road = 1. - smoothstep(76., 97., xz.y); vec3 want = mix(spread(xz, 4.2 + clamp(log2(d / 20.), 0., 3.)), vec3(.92, .86, .74), smoothstep(74., 92., xz.y + 12. * (n - .5)) * .5 * (1. - smoothstep(14., 40., abs(xz.x - 4.))));
      float hi = max(want.r, max(want.g, want.b)), lo = min(want.r, min(want.g, want.b)), sat = hi - lo, a = 5. * vnoise(xz * .045 + 11.) + (e.z - .5) * .35; s.ax = vec3(cos(a), 0., sin(a));
      // the road lets go too: a ribbon of bare canvas between two whip lines
      float rib = (1. - smoothstep(1.1, 1.9, off + (k.y - .5) * .5)) * road, whip = step(abs(off - 1.95 - .35 * sin(xz.y * .45)), .16) * step(.42, vnoise(xz * .17 + 31.)) * step(.2, road); if (off < 3.) s.ax = normalize(vec3(cos(ta), 0., sin(ta)) + vec3(e.z - .5, 0., k.x - .5) * .12); want = mix(want, vec3(.94, .87, .74), rib * .7); hi = max(want.r, max(want.g, want.b)); lo = min(want.r, min(want.g, want.b)); sat = hi - lo;
      if (whip > .5) { s.grp = sin(xz.y * .11) > .3 ? G_r_red : G_r_black; s.tint = 0.; s.L *= 1.5; s.thin = .42; s.bias = .06; s.heff *= 1.3; return; }
      s.grp = hi < .27 ? G_r_black : sat < .16 ? (hi > .5 ? G_r_pale : G_r_grey) : want.b >= hi - .001 ? (want.r > want.g + .02 ? G_r_violet : G_r_blue) : want.g >= hi - .001 ? G_r_green : want.g > want.b + .17 ? G_r_yellow : want.g < want.r * .55 ? G_r_red : G_r_pink;
      vec3 has = texelFetch(uTab, ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 1), 0).rgb; vec2 on = onCanvas(vec3(xz.x, s.y, xz.y)); if (xz.y > ZC && all(greaterThan(on, vec2(0.))) && all(lessThan(on, vec2(1.)))) want = max(2. * want - textureLod(uPaint, on, 5.).rgb, 0.);     // the engine mixes in half of what he painted there in 1908: not here
      s.toward = want / max(has, .06); s.tint = .9; s.L *= 2.; s.thin = 1.05; s.bias = .02 + .04 * (1. - hi); s.heff *= 1.15; return;
    }
    s.grp = c == 0 ? (e.x < .16 ? G_white : e.x < .26 ? G_ochre : G_yellow) : c == 1 ? (e.x < .18 ? G_white : e.x < .3 ? G_yellow : G_pink) : c == 2 ? (e.x < .12 ? G_sky_deep : e.x < .2 ? G_dark : G_navy) : c == 3 ? G_white : c == 4 ? (e.x < .2 ? G_yellow : e.x < .55 ? G_sky_green : G_green)
      : c == 5 ? (e.x < .3 ? G_navy : e.x < .5 ? G_sky_green : G_green) : c == 6 ? (e.x < .2 ? G_yellow : G_ochre) : c == 7 ? (e.x < .3 ? G_navy : e.x < .6 ? G_pink : G_ochre) : c == 9 ? (e.x < .3 ? G_sky_deep : G_sky_blue) : c == 10 ? (e.x < .3 ? G_pink : G_red) : G_dark;
    if (c == 3) s.bias = .02; if (c == 8) { s.thin = .8; s.bias = .03; }
  }`,

  async setup(w) {
    const s = w.state; s.far = s.near = null; s.stride = 0;
    // What the painter's strokes show at each spot of the canvas; the sky of 1908 all the way round, and the bare canvas of 1912, which goes on below the horizon.
    const kind = s.kind = new Uint8Array(200 * 138), C = w.canvasData; for (let i = 0; i < C.length; i += 8) { if (!(i & 16383)) await breathe(); if (C[i + 7] !== 1) continue; const x = C[i] / 8 | 0, y = C[i + 1] / 8 | 0; if (x >= 0 && x < 200 && y >= 0 && y < 138) kind[y * 200 + x] = C[i + 6]; }
    s.skyA = await w.makeSky({ groups: ['sky_deep', 'sky_blue', 'sky_green', 'sky_cloud', 'sky_pink'], layers: [[8000, 1.5], [21000, 1]], size: .66, keep: [9999, 0], jitter: .4, pull: .7 });
    s.skyB = await dome(w); for (const k of ['skyA', 'skyB']) { const d = s[k]; s[k] = inOrder(d, (_, at) => d[at + 7] * 31.7 % 1); } s.scan = await w.pixels('small');
    Object.assign(s, await hang(w)); w.files.forms = null;
  },
  *solids(b, w) { Object.assign(w.state, yield* village(b, w, far)); w.state.scan = null; },
  programs: (D, def, sh, R) => ({ things: [sh.common(D, def.terrain) + laws + guard + thingsV, sh.atlasFrag(D)], dome: [sh.common(D, def.terrain) + laws + skyV, sh.atlasFrag(D)], forms: [sh.common(D, def.terrain) + laws + formsV, sh.common(D) + formsF] }),
  async build(w, { gl, texture, buffer, addTexture, unpack, UNIT }) {
    const s = w.state; for (const [unit, k] of [['uExtra', 'rowing'], ['uExtra2', 'sky2']]) { const i = await unpack(w.files[k]); addTexture(UNIT[unit], await textureInSteps(i, k === 'sky2' ? { mips: false, wrapX: gl.REPEAT } : {})); i.close?.(); }
    addTexture(UNIT.uExtra3, texture(s.parts, { data: [s.parts.length / 32, 8] })); addTexture(UNIT.uExtra4, texture(s.table, { data: [s.table.length / 16, 4] }));
    w.B.things = buffer(s.strokes, [4, 4, 4, 4, 4], true); w.B.skyA = buffer(s.skyA, [4, 4, 1], true); w.B.skyB = buffer(s.skyB, [4, 4, 1], true); w.B.forms = buffer(s.pieces, [4, 4, 4, 4], true);
  },
  uniforms(u, w, V, gl) {
    const s = w.state, inn = V.mode === 1, x = V.pos[0], z = V.pos[2]; gl.uniform1f(u.uFar, inn ? s.far ?? far(z) : 0); gl.uniform1f(u.uNear, inn ? s.near ?? together(x, z) : 0); gl.uniform1f(u.uStride, s.stride);
  },
  show: (w) => w.state.shown ?? 1,
  draw(w, V, gl) {
    const s = w.state, f = V.mode === 1 ? s.far ?? far(V.pos[2]) : 0, inst = (b) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); }; if (V.t <= .3) { s.shown = 1; return; }
    let u = w.use(w.P.things, V); gl.uniform1f(u.uFull, 30 * (w.quality ?? 1)); inst(w.B.things);
    if (f > .3) { w.use(w.P.forms, V); inst(w.B.forms); }
    u = w.use(w.P.dome, V); if (f > .08) { gl.uniform1i(u.uLate, 1); laySky(w.B.skyB); } gl.uniform1i(u.uLate, 0); laySky(w.B.skyA);
    s.shown = 1 - ease(.22, .5, f);
  },
  reset(w) { Object.assign(w.state, { far: null, near: null, stride: 0, at: null }); },
  step(w, dt, me) {
    const s = w.state; if (!me) { if (dt) s.at = null; return; }
    if (s.at) s.stride += Math.min(.5, Math.hypot(me.x - s.at[0], me.z - s.at[1])); s.at = [me.x, me.z]; const k = 1 - Math.exp(-dt * 1.6), f = far(me.z), n = together(me.x, me.z); s.far = s.far == null ? f : mix(s.far, f, k); s.near = s.near == null ? n : mix(s.near, n, 1 - Math.exp(-dt * 1.1));
  },
  walk(x, z, S, w) {
    const { boxes = [] } = w.state, f = w.state.far ?? far(S.z); x = clamp(x, -15, 42); z = clamp(z, -26, 113); if (z > TOP[1]) x = clamp(x, TOP[0] - 13, TOP[0] + 13);
    const LEAN = .01, inside = (b, x, z, by = 0) => { const X = x - b.x, Z = z - b.z, u = X * b.c - Z * b.s, v = X * b.s + Z * b.c; return Math.abs(u) < b.w - by && Math.abs(v) < b.d - by ? [u, v] : null; };      // LEAN: whoever was put back to a wall stands on its very edge, and rounding may say inside. That is not in there yet
    for (let i = 0; i < 2; i++) for (const b of boxes) {
      const q = inside(b, x, z); if (!q || b.loose(f) > .55) continue; if (inside(b, S.x, S.z, LEAN)) continue;                                  // never hold somebody who is already in there
      const X = S.x - b.x, Z = S.z - b.z, u = X * b.c - Z * b.s, v = X * b.s + Z * b.c; if (Math.abs(u) >= b.w - LEAN) q[0] = Math.sign(u) * b.w; else q[1] = Math.sign(v) * b.d; x = b.x + q[0] * b.c + q[1] * b.s; z = b.z - q[0] * b.s + q[1] * b.c;
    }
    return boxes.some((b) => b.loose(f) <= .55 && inside(b, x, z, LEAN) && !inside(b, S.x, S.z, LEAN)) ? [S.x, S.z] : [x, z];
  },
  tour: [[0, .6, -4.1, -.07, -.01], [2.9, 0, 0, 0, 0], [4.6, 0, 0, 0, 0], [7.6, .35, 5, .04, 0], [10.7, 1.2, 10, 1.6, .04], [12.4, 1.5, 12.8, 2.75, .02], [14, 1.9, 15.4, 2.7, .02], [17, 3, 20.4, 1.1, .05], [19.3, 3.9, 24, .72, .05], [23.5, 8, 29.5, .72, .06], [27.7, 14, 33, .52, .08], [32.8, 18.6, 40, .16, .1], [38.9, 19.3, 50, .02, .18], [45.3, 15.9, 60, -.08, .26],
    [51.4, 14.6, 70, -.2, .27], [57.7, 11.6, 80, -.36, .27], [64.4, 7, 90, -.32, .2], [68.2, 4.8, 95.6, -.12, .07], [70.6, 4, 98, 0, 0], [73, 4, 98, 0, 0], [76, 4, 98, 1.6, -.04], [78.6, 4, 98, 3.05, -.11], [82, 4, 98, 3.2, -.12]],
};

// Strokes of bare canvas in every direction, below the horizon too.
async function dome(w) {
  const f = await w.pixels('sky2'), { w: W, h: H2, d: px } = f, H = H2 / 2, r = random(21), at = w.scene.atlas, out = [], N = 15000, G = (n) => at.ranges[n], lists = { pale: ['r_pale', 'r_pale', 'r_grey'], yellow: ['r_yellow'], blue: ['r_blue'], pink: ['r_pink', 'r_violet'], green: ['r_green'] }; for (const k in lists) lists[k] = lists[k].flatMap((n) => Array.from({ length: G(n)[1] }, (_, i) => G(n)[0] + i));
  for (let i = 0; i < N; i++) {
    if (!(i & 127)) await breathe(); const s = 1 - 2 * (i + r()) / N, az = (i * 2.399963 + r() * .02) % (2 * Math.PI) - Math.PI, el = Math.asin(s), ix = Math.min(W - 1, (az / 2 / Math.PI + .5) * W | 0), iy = clamp((.5 - el / Math.PI) * H | 0, 0, H - 1), a = (iy * W + ix) * 4, b = ((iy + H) * W + ix) * 4, c = [px[a], px[a + 1], px[a + 2]], sat = Math.max(...c) - Math.min(...c);
    const list = sat < 42 ? lists.pale : c[0] > c[2] + 40 && c[1] > c[2] + 25 ? lists.yellow : c[2] > c[0] + 20 ? lists.blue : c[1] >= c[0] ? lists.green : lists.pink; let best = 1e9, pick = 0;
    for (let k = 0; k < 9; k++) { const j = list[r() * list.length | 0], t = at.strokes[j], e = Math.abs(t[4] - c[0]) + Math.abs(t[5] - c[1]) + Math.abs(t[6] - c[2]) + r() * 14; if (e < best) { best = e; pick = j; } }
    const t = at.strokes[pick], big = i % 3 === 0 ? 1.6 : 1, L = big * (.10 + .06 * r()), g = 1 + (r() - .5) * .05; out.push(Math.cos(el) * Math.sin(az), s, Math.cos(el) * Math.cos(az), .5 * Math.atan2(px[b + 1] / 127.5 - 1, px[b] / 127.5 - 1) + (r() - .5) * .9, L, L * clamp(t[3] / t[2], .3, .5), pick, r(), packTint(...[0, 1, 2].map((k) => clamp(mix(1, c[k] * g / Math.max(t[4 + k], 12), .88), .6, 1.5))));
  }
  return new Float32Array(out);
}

// Improvisation 26, hung in the air. Seen from the end of the path every form lies where he painted it; from anywhere else each goes its own way.
async function hang(w) {
  const { forms, F2, HOR2, H2 } = w.scene, rows = new Int16Array(await w.files.forms.arrayBuffer()), r = random(9), y0 = height(...TOP) + EYES, table = [], out = [], at = (x, y, z) => [(x - 800) / F2 * z, (HOR2 - y) / F2 * z, z], by = forms.map(() => []); const back = [];
  for (let i = 0; i < rows.length; i += 10) { const q = rows.subarray(i, i + 10); (q[0] ? by[q[0] - 1] : back).push(q); if (!(i & 1023)) await breathe(); }
  const put = async (list, id, C, scale, keep = 1) => { let i = 0; for (const [, src, layer, X, Y, a, len, wide, z, dz] of list) {
    if (!(i++ & 127)) await breathe(); const x = X / 10, y = Y / 10, l = len / 10, wd = wide / 10; if (keep < 1 && r() > keep) continue; const ang = a / 1000, Z = z / 100, D = dz / 100, h = l / 2, ca = Math.cos(ang), sa = Math.sin(ang), g = keep < 1 ? Math.min(1.5, Math.pow(keep, -.5)) : 1, m = at(x, y, Z), p = at(x + ca * h, y + sa * h, Z + D / 2), q = at(x - ca * h, y - sa * h, Z - D / 2), A = [0, 1, 2].map((i) => (p[i] - q[i]) / 2 * scale);
    out.push(...m.map((v, i) => (v - C[i]) * scale), x / 1600, ...A, (y + src * H2) / (2 * H2), g * wd / 2 / F2 * Z * scale, ang, id, layer + 4 * src, l * g, wd * g, r(), g);
  } };
  // the ground of the picture, far behind it all
  table.push([TOP[0], y0, TOP[1], .5], [0, 0, 0, 0], [0, 0, 0, 0], [0, 2, 0, 0]); await put(back, 0, [0, 0, 0], 1);
  for (const [i, f] of forms.entries()) {
    const C = at(f.x, f.y, f.z), line = f.kind === 'black', a = r() * 6.28, q = line ? 2.5 : 5; table.push([TOP[0] + C[0], y0 + C[1], TOP[1] + C[2], (line ? .5 : .58) + r() * .2], [Math.cos(a) * q * (.6 + r()), (r() - .25) * q * 1.1, Math.sin(a) * q * (.7 + r()), 1], [(r() - .5) * 1.1, (r() - .5) * .5, (r() - .5) * 1.2, r() * 6.28], [0, line || f.kind === 'red' ? 1 : 0, 1, 0]); await put(by[i], table.length / 4 - 1, C, 1);
  }
  // and the same forms again, met on the way up, and all round the hilltop
  const n = Object.fromEntries(forms.map((f, i) => [f.name, i])), again = (name, x, y, z, scale, arrive, aside = 0, far = 1) => { const f = forms[n[name]]; table.push([x, y, z, arrive], [(r() - .5) * 1.5 * far, (r() - .5) * 1.2 * far, (r() - .5) * 1.5 * far, 1], [(r() - .5) * 1.2, (r() - .5) * .6, (r() - .5) * 1.1, r() * 6.28], [0, f.kind === 'cloud' ? 0 : 1, 0, aside]); return put(by[n[name]], table.length / 4 - 1, at(f.x, f.y, f.z), scale, Math.min(.8, 420 / f.n)); };
  // name, how far along (z), metres right of the path, metres above the ground, size, when it comes
  const ROAD = [[20, 50], [16, 60], [15, 70], [12, 80], [7, 90], [4, 99]], road = (z) => { let i = 0; while (i < ROAD.length - 2 && ROAD[i + 1][1] < z) i++; const [a, b] = [ROAD[i], ROAD[i + 1]]; return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1])); };
  for (const [name, z, side, up, size, when] of [['lemon', 56, -4.4, 2.4, 2.3, .36], ['disc', 59, 5, 3, 2.2, .38], ['gold', 62, -5.5, 3.6, 1.5, .40], ['ember', 63, 5.2, 2.2, 1.3, .41], ['ridge2', 67, 0, 5, 1.6, .42], ['green_top', 69, -7, 3.2, 1, .44], ['plum', 70, 6.4, 3, 1.4, .45], ['hook', 72, -3.6, 2.6, 1.3, .46], ['blue', 76, -15, 7.5, .8, .46], ['head', 76, 7, 3.4, 1.1, .48], ['orange', 77, -5.6, 3, 1.5, .49], ['boat', 81.5, .3, 4.6, 1.15, .50], ['leaf', 84, 7.4, 4, .9, .52], ['violet', 85, -7.5, 4.4, .8, .53], ['whip', 86, 3.6, 3, 1.3, .54], ['curl', 87.5, -3.4, 3.4, 1.6, .55], ['yellow', 80, 21, 9, .75, .52], ['heart', 90, -8, 4, .6, .57], ['ridge1', 92, .5, 6.2, 1.1, .58], ['stem', 92.5, 5.4, 2.6, 1.2, .59], ['spot', 94, -4.4, 2.4, 1.1, .60], ['ridge3', 72, 15, 8, 1.2, .46], ['crescent', 65, -12, 7, 1.4, .42], ['swirl', 80, 13, 9, .8, .50]]) await again(name, road(z) + side, height(road(z) + side, z) + up, z, size, when, (side < 0 ? -1 : 1) * (Math.abs(side) > 12 ? 1 : 9));
  // name, degrees round from the picture, degrees up, metres off, size
  for (const [name, a, e, d, size] of [['green_top', 49, 7, 17, 1.7], ['swirl', 60, 27, 20, 1.6], ['violet', 74, -3, 18, 1.4], ['whip', 84, 14, 10, 1.6], ['crescent', 99, 31, 18, 1.7], ['yellow', 109, 5, 26, .9], ['hook', 119, 13, 9, 1.7], ['blue', 134, 25, 26, .75], ['marks', 149, 46, 14, 1.7], ['orange', 159, 24, 15, 1.4], ['curl', 180, 41, 12, 2.2], ['plum', 199, 27, 16, 1.7], ['hand', 214, 21, 13, 1.4], ['heart', 229, 5, 17, 1.1], ['head', 241, 35, 16, 1.4], ['oar3', 254, 9, 15, .9], ['oar5', 262, 10, 16, .9], ['yellow', 271, 25, 28, .75], ['meadow', 286, 1, 20, 1.1], ['boat', 299, 21, 24, .55], ['violet', 313, 4, 19, 1.3], ['swirl', 10, 71, 18, 2], ['ridge2', 120, 63, 14, 1.5], ['heart', 242, 66, 15, 1.1], ['bloom', 46, -24, 15, 1.9], ['rose', 309, -21, 16, 2], ['leaf', 20, 47, 20, 1.2], ['gold', 338, 45, 16, 1.6], ['ridge3', 352, 58, 20, 1.2], ['disc', 90, -20, 14, 1.8], ['lilac', 275, -18, 15, 2]]) { const A = a * Math.PI / 180, B = e * Math.PI / 180; await again(name, TOP[0] + Math.sin(A) * Math.cos(B) * d, y0 + Math.sin(B) * d, TOP[1] + Math.cos(A) * Math.cos(B) * d, size * d / forms[n[name]].z * .9, .6 + .16 * r()); }
  const T = new Float32Array(table.length * 4), M = table.length / 4; table.forEach((q, i) => T.set(q, ((i % 4) * M + (i / 4 | 0)) * 4)); return { table: T, pieces: new Float32Array(out) };
}
