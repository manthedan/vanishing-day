// Vincent van Gogh, The Church at Auvers. The whole church stands here, built on the painting's own leaning lines, with the village below it and the wheat above.
import { clamp, mix, ease, random, breathe, textureInSteps } from '../../engine/gl.js';
import { vec, packTint } from '../../engine/brush.js';
const X0 = -72, Z0 = -58, EXT = 172;                                   // the ground plan covers this square, in metres
const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
// The same formula three times: here, in GLSL below, and in paintings/church/land.py.
const height = (x, z) => {
  const d = 2.5 * ease(3, 6.5, -x), s = -smax(-smax(.27 * (z - 7.4 - d), 0, .4), -3.4, .5);
  return s + 1.7 * ease(8, 13, -x) * ease(20, 33, z) + 1.5 * ease(5.5, 11, x) * ease(15, 28, z) + .9 * ease(17, 26, x) * ease(36, 54, z) + 1.2 * ease(34, 56, z) + 2.6 * ease(56, 88, z) - 8 * ease(6, 66, -z) + .25 * Math.sin(x * .16 + 1) * Math.sin(z * .13) * ease(24, 40, Math.hypot(x, z));
};
const terrain = `
  float x = p.x, z = p.y, a = .27 * (z - 7.4 - 2.5 * smoothstep(3., 6.5, -x)), h = max(.4 - abs(a), 0.) / .4; a = max(a, 0.) + h * h * .1; h = max(.5 - abs(a - 3.4), 0.) / .5; a = min(a, 3.4) - h * h * .125;
  return a + 1.7 * smoothstep(8., 13., -x) * smoothstep(20., 33., z) + 1.5 * smoothstep(5.5, 11., x) * smoothstep(15., 28., z) + .9 * smoothstep(17., 26., x) * smoothstep(36., 54., z) + 1.2 * smoothstep(34., 56., z) + 2.6 * smoothstep(56., 88., z)
    - 8. * smoothstep(6., 66., -z) + .25 * sin(x * .16 + 1.) * sin(z * .13) * smoothstep(24., 40., length(p));`;
// ground.png, three squares: 0 distance to the path and its direction; 1 dark mound, flowers, wheat; 2 distance to walls, hidden from the painter, churchyard
const plan = `
vec3 planAt(vec2 xz, float n) { vec2 m = (xz - vec2(${X0}., ${Z0}.)) / ${EXT}.; return textureLod(uGround, vec2(m.x, (clamp(m.y, .001, .999) + n) / 3.), 0.).rgb; }
bool onPlan(vec2 xz) { vec2 m = (xz - vec2(${X0}., ${Z0}.)) / ${EXT}.; return all(greaterThan(m, vec2(.004))) && all(lessThan(m, vec2(.996))); }
float unseen(vec2 xz) { return onPlan(xz) ? planAt(xz, 2.).g : 1.; }
float river(vec2 xz) { return abs(xz.y + 84. + 5. * sin(xz.x * .035)) - 6.5; }
`;
// Keeps what is built out of the painter's own view until the visitor has walked off to the side. The engine's own rule, for the programs below.
const guard = `
float guard(vec3 X, float reach, float seed) {
  vec3 v = X - E; vec2 q = onCanvas(X); float mv = moved(X);
  if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { float side = uMode > 0 ? 1. - clamp((min(q.x, 1. - q.x) * IMG.x - 30. - 130. * seed) / 14., 0., 1.) : 0.; return max(smoothstep(.15, .5, mv + (seed - .5) * .15), side); }
  if (uMode == 0 && v.z > ZC) { float o = max(max(-q.x, q.x - 1.) * IMG.x, max(-q.y, q.y - 1.) * IMG.y); return mix(smoothstep(.45, 1., o * v.z / (F * reach * .5)), 1., smoothstep(.1, 1.3, uP.z / K)); }
  return 1.;
}`;
const { sub, add, cross, len, unit, dot } = vec, GRAVES = [21.35, 22.65, 109];
const LETTERS = { V: [[0, 1, .5, 0], [.5, 0, 1, 1]], I: [[.5, 0, .5, 1]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], C: [[1, .9, .35, 1], [.35, 1, 0, .5], [0, .5, .35, 0], [.35, 0, 1, .1]], E: [[0, 0, 0, 1], [0, 1, 1, 1], [0, .5, .8, .5], [0, 0, 1, 0]], T: [[0, 1, 1, 1], [.5, 1, .5, 0]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]], O: [[.3, 1, 0, .7], [0, .7, 0, .3], [0, .3, .3, 0], [.3, 0, .7, 0], [.7, 0, 1, .3], [1, .3, 1, .7], [1, .7, .7, 1], [.7, 1, .3, 1]] };

// A list of numbers that grows without holding up the page.
const pile = (n) => { let a = new Float32Array(n), at = 0; return { push(...v) { if (at + v.length > a.length) { const b = new Float32Array(a.length * 1.5 | 0); b.set(a); a = b; } for (let i = 0; i < v.length; i++) a[at++] = v[i]; }, done: () => a.slice(0, at) }; };

export default {
  about: {
    who: 'Vincent van Gogh', title: 'The Church at Auvers', when: 'Auvers-sur-Oise, June 1890',
    lines: ['Oil on canvas, 94 × 74 cm. Musée d’Orsay, Paris.', '', 'Take either path: both go round.', 'Behind the church a lane climbs to the wheat.'],
    credit: 'Scan: Google Art Project / Musée d’Orsay. Colours corrected with the help of a photograph by Jean-Pierre Dalbéra (CC BY 2.0).',
  },
  frame: { H: 2065, HOR: 1530, HW: 1.42 },
  files: { sprites: 'sprites.webp', walls: 'walls.bin', bricks: 'bricks.bin', church: 'church.png', flat: 'flat.jpg' },
  height, terrain, skyish: 0, strip: '.02, .35', sound: { wind: .7, leaves: .35 }, light: [1, .99, .95],
  tone: plan + `vec3 tone(vec3 X) {
    vec2 m = X.xz; if (river(m) < 0.) return vec3(.22, .36, .62);
    if (!onPlan(m)) return mix(vec3(.44, .51, .18), vec3(.62, .49, .13), smoothstep(-10., 30., X.z + 20. * vnoise(m * .02)));
    vec3 A = planAt(m, 0.), B = planAt(m, 1.), C = planAt(m, 2.); float sd = A.r * 8. - 2.;
    vec3 c = mix(vec3(.50, .56, .18), vec3(.13, .17, .11), B.r); c = mix(c, vec3(.22, .33, .12), B.g); c = mix(c, vec3(.60, .49, .13), B.b); c = mix(c, vec3(.66, .60, .42), C.b);
    return mix(vec3(.74, .66, .48), c, smoothstep(-.08, .1, sd));
  }`,
  fade: `vec2 fadeOf(float kind) { return kind == 2. ? vec2(.0025, .012) : vec2(.40, .74); }`,
  sway: `float swayOf(float kind, vec3 X) { return kind == 5. ? .5 : kind == 4. || kind == 7. || kind == 8. ? .22 : 0.; }`,
  lay: plan + `void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec3 A = vec3(1., 1., .5), B = vec3(0., 0., 1.), C = vec3(1., 0., 0.); float gy = s.y, far = smoothstep(9., 24., d + (k.z - .5) * 6.);
    if (onPlan(xz)) { A = planAt(xz, 0.); B = planAt(xz, 1.); C = planAt(xz, 2.); if (C.r < .22) { s.g = 0.; return; } } else if (xz.y + 20. * vnoise(xz * .02) < 10.) B = vec3(0., smoothstep(.45, .6, vnoise(xz * .03)), smoothstep(.62, .7, vnoise(xz * .022 + 9.)));
    float rv = river(xz) + (e.y - .5) * 2.; if (rv < 0.) { s.grp = h.z < .72 ? G_mound_blue : h.z < .86 ? G_path_white : G_sky_light; s.ax = normalize(vec3(1., 0., .175 * cos(xz.x * .035))); s.heff = 1.6; s.y = gy + .05; s.sway = .6; return; }
    float sd = A.r * 8. - 2. + (e.y - .5) * .10, ta = .5 * atan(A.b * 2. - 1., A.g * 2. - 1.), pt = vnoise(xz * .55 + 3.), pt2 = vnoise(xz * .23 + 17.); vec3 along = vec3(sin(ta), 0., cos(ta));
    if (sd < 0. || C.b > .5) {                                         // pale sand, combed along the way. The brown dashes on it are laid in solids()
      bool yard = sd >= 0.; if (yard) along = normalize(vec3(pt - .5, 0., pt2 - .4)); s.y = gy + .01; s.bias = -.14; s.ax = normalize(along + vec3(e.z - .5, 0., k.y - .5) * .22);
      if (yard && pt2 > .5 && k.y < .85) { s.grp = h.z < .7 ? G_lawn : G_lawn_olive; s.L *= 1.1; s.heff = 1.6; s.flat_ = h.z < .7; s.phi = (k.y - .4) * 2.; return; }
      s.grp = fract(h.z * 23.) < .72 + .5 * (pt - .5) ? G_path_cream : G_path_white; s.L *= 1.35; s.thin = mix(.55, .36, smoothstep(3., 12., d)); s.heff = 2.2; s.tint = 1.; bool warm = s.grp.x == G_path_cream.x; s.toward = mix(warm ? vec3(1., .98, .86) : vec3(1.02, .96, .72), warm ? vec3(.98, .98, 1.08) : vec3(1., .98, 1.), smoothstep(.35, .7, pt2)); if (yard && h.z < .16) { s.grp = G_path_olive; s.L *= .6; s.bias = .02; }
      return;
    }
    float worn = trodden(xz); s.sway = .5 * (1. - far); s.flat_ = false;
    if (B.b > e.x * .8 + .1) {                                         // standing wheat
      float crop = clamp(sd / .7, 0., 1.) * (1. - .85 * worn), top = 1.0 * crop * smoothstep(.05, .55, B.b), up = 1. - .9 * pow(k.y, 1.5) * (1. - .6 * far); s.heff = 1.25; s.sway = 1. - far * .5;
      s.phi = mix(-.35, .75, smoothstep(.22, .62, vnoise(xz * .09 + 5.))) + (e.x - .5) * .5; float red = mix(.05, .16, far);
      if (h.z < red) { s.grp = G_wheat_brown; s.bias = .2; s.L *= .8; } else if (h.z < red + .06 * (1. - far)) { s.grp = G_wheat_dark; s.thin = .7; } else if (h.z < red + .13) { s.grp = G_lawn_olive; up *= .7; } else s.grp = G_wheat_gold;
      s.L *= 1.15; s.y = gy + max(top * up, .05); s.shade = mix(1.04, .7, (1. - up) * smoothstep(14., 3., d)); s.phi = mix(s.phi, 1.5708 + (k.x - .5) * .9, far);
      vec2 to = xz - uP.xz; if (d < 1.1) { s.xz += to / max(d, .05) * (1.1 - d) * .55; s.g *= smoothstep(.25, .8, d); }
      return;
    }
    if (sd < .20 && h.z < .62) { float ink = smoothstep(.42, .6, pt); s.grp = k.x < .5 * ink ? G_mound_blue : k.x < .85 * ink ? G_mound : G_lawn_olive; s.L = .30 * pow(max(d, 2.) / 6., .4) * (.8 + .5 * k.x); s.thin = .7; s.phi = .55 * (vnoise(xz * .4 + 70.) - .5) * 4. + (k.y - .5) * .5; s.y = gy + .07; s.shade = .9; s.bias = .04; return; }   // a comb of dark blades along the edge
    float lean = mix(.5, 1.9, vnoise(xz * .16 + 40.)); s.y = gy + .05 * (1. - far);
    if (B.r > e.x * .7 + .15) {                                        // the dark mound the church stands on
      s.phi = lean + 1.1 + (k.y - .5) * .7; s.heff = 1.3; s.thin = .85;
      if (h.z < .055) { s.grp = G_fleck_white; s.L *= .36; s.bias = .1; s.phi = 1.5 + (k.x - .5); s.tint = .25; } else if (h.z < .17) { s.grp = G_mound_blue; s.L *= .75; s.bias = .06; s.shade = .92; } else if (h.z < .34) { s.grp = G_lawn_olive; s.L *= .75; s.bias = .05; s.shade = .82; } else { s.grp = G_mound; s.L *= 1.2; }
      return;
    }
    float bloom = smoothstep(.45, .75, pt); if (B.g > e.x * .7 + .15) {  // long grass full of flowers
      s.phi = 1.35 + (k.y - .5) * .8; s.heff = 1.2; float f = .22 + .25 * bloom;
      if (h.z < f) { float q = h.z / f; s.grp = q < .5 ? G_fleck_white : q < .85 ? G_fleck_yellow : G_fleck_teal; s.L *= .42; s.bias = .1; s.y += .08 * k.x; s.tint = .25; } else { s.phi = (k.y - .5) * 1.6 + .5; s.grp = h.z < f + .28 ? G_lawn_olive : h.z < f + .40 ? G_lawn : G_tree_dark; s.L *= 1.1; s.y += .05; }
      return;
    }
    float f = .015 + .16 * smoothstep(.56, .8, pt) * smoothstep(.35, .6, pt2);   // the light lawn
    if (h.z < f) { float q = h.z / f; s.grp = pt2 > .62 ? (q < .7 ? G_fleck_yellow : G_fleck_teal) : (q < .6 ? G_fleck_white : q < .85 ? G_fleck_yellow : G_fleck_teal); s.L *= .40; s.bias = .1; s.phi = 1.45 + (k.x - .5) * .8; s.tint = .25; }
    else if (h.z < f + .03 + .55 * smoothstep(.60, .78, vnoise(xz * .9 + 50.))) { s.grp = G_lawn_olive; s.L *= .72; s.thin = .7; s.tint = .85; s.toward = vec3(1.12, 1.1, 1.); s.phi = .5 + (k.y - .5) * .7; s.bias = .04; s.y += .03; }   // tufts
    else { s.flat_ = d < 14.; s.ax = normalize(vec3(sin(lean * 2.), .15, cos(lean * 2.))); s.phi = 1.4 + (k.y - .5) * .7; s.grp = G_lawn; s.L *= 1.35; s.heff = 1.9; }
  }`,
  sky: { layers: [] },                                                   // its strokes are laid in setup(), in long curling chains

  // ---------- the church and the village ----------
  async setup(w) {
    const { D, scene, canvasData: C } = w, raw = new Int16Array(await w.files.walls.arrayBuffer()), rnd = random(5), G = 40, cols = 1600 / G, rows = Math.ceil(D.H / G), near = Array.from({ length: cols * rows }, () => []), mesh = pile(9 * 95000), st = pile(20 * 52000), strewn = new Map(), pic = await w.pixels('flat'), hue = (i) => { const o = ((clamp(C[i + 1] / D.H, 0, .999) * pic.h | 0) * pic.w + (clamp(C[i] / 1600, 0, .999) * pic.w | 0)) * 4; return [pic.d[o], pic.d[o + 1], pic.d[o + 2]]; }; let at = 0;
    for (let i = 0; i < C.length; i += 8) { if (!(i & 32767)) await breathe(4); if (C[i + 7] < 1.5) near[(clamp(C[i + 1], 0, D.H - 1) / G | 0) * cols + (clamp(C[i], 0, 1599) / G | 0)].push(i); }
    let tick = 0; const rest = async () => { if (!(++tick & 15)) await breathe(4); };
    const found = async (q) => { await breathe(1); const key = q.join(); let l = strewn.get(key); if (!l) { l = []; for (let i = 0; i < C.length; i += 8) { if (C[i + 7] > 1.5 || C[i + 6] < 3) continue; let inside = false; for (let a = 0, b = 6; a < 8; b = a, a += 2) if ((q[a + 1] > C[i + 1]) !== (q[b + 1] > C[i + 1]) && C[i] < (q[b] - q[a]) * (C[i + 1] - q[a + 1]) / (q[b + 1] - q[a + 1]) + q[a]) inside = !inside; if (inside) l.push(i); }
      const mid = [0, 1, 2].map((k) => l.map((i) => hue(i)[k]).sort((a, b) => a - b)[l.length >> 1]), off = new Map(l.map((i) => { const c = hue(i); return [i, Math.abs(c[0] - mid[0]) + Math.abs(c[1] - mid[1]) + Math.abs(c[2] - mid[2])]; })); l = l.sort((a, b) => off.get(a) - off.get(b)).slice(0, Math.ceil(l.length * .72));   // the odd ones out would come back as spots
      let most = 0, lean = 0; const turn = (i, a) => Math.atan(Math.tan(C[i + 2] - a)); for (let a = 0; a < 3.1; a += .13) { let k = 0; for (const i of l) if (Math.abs(turn(i, a)) < .5) k += C[i + 3]; if (k > most) { most = k; lean = a; } }
      l = l.filter((i) => Math.abs(turn(i, lean)) < .75); l.lean = lean; l.turn = turn; strewn.set(key, l); } return l; };
    for (const [m, n, own, kind, shade0, village, fine, ...patch] of scene.faces) {    // each face is a grid of points, each point knows its place in the painting
      await breathe(); const P = [], U = [], H = [], shade = shade0 * (own ? 1 : .93 + .12 * rnd()); for (let i = 0; i < m * n; i++) { const o = (at + i) * 5, p = [raw[o] / 200, raw[o + 1] / 200, raw[o + 2] / 200]; P.push(p); U.push([raw[o + 3] / 10, raw[o + 4] / 10]); H.push(!own && w.hidden(p, .3) ? 1 : 0); } at += m * n;
      // the face laid flat, so that strokes can be trimmed at its edges
      const O = P[0], low = len(sub(P[n - 1], O)) > .05 ? sub(P[n - 1], O) : sub(P[n * m - 1], P[n * (m - 1)]), up = sub(P[n * (m - 1)], O), face = unit(cross(low, up)), level = cross([0, 1, 0], face), eu = Math.abs(face[1]) > .97 ? unit(low) : unit(level).map((v) => v * (dot(level, low) < 0 ? -1 : 1)), ev = unit(add(up, eu, -dot(up, eu))), flat = (p) => { const v = sub(p, O); return [dot(v, eu), dot(v, ev)]; }, rim = [];
      for (let i = 0; i < n; i++) rim.push(P[i]); for (let j = 1; j < m; j++) rim.push(P[j * n + n - 1]); for (let i = n - 2; i >= 0; i--) rim.push(P[(m - 1) * n + i]); for (let j = m - 2; j > 0; j--) rim.push(P[j * n]); const R = rim.map(flat);
      const reach = (x, y, a, b) => { let t = 1e9; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], c = q[0] - p[0], d = q[1] - p[1], k = a * d - b * c; if (Math.abs(k) < 1e-7) continue; const s = ((p[0] - x) * d - (p[1] - y) * c) / k, e = ((p[0] - x) * b - (p[1] - y) * a) / k; if (s > 0 && e >= 0 && e <= 1 && s < t) t = s; } return t > 1e8 ? 0 : t; };
      const lay = (p, d3, a3, nn, o, hid, long = 1.4, wide = .42) => {                         // stroke o of the canvas, at p, d3 and a3: what one painted pixel along and across it is here
        const an = C[o + 2], lp = C[o + 3], wp = C[o + 4], kl = len(d3), kw = len(a3), [x, y] = flat(p), dx = dot(d3, eu) / kl, dy = dot(d3, ev) / kl, ax = dot(a3, eu) / kw, ay = dot(a3, ev) / kw, over = .07, one = Math.min(lp * kl, long) / 2, two = Math.min(wp * kw, wide) / 2;
        const l1 = Math.min(one, reach(x, y, dx, dy) + over), l0 = Math.min(one, reach(x, y, -dx, -dy) + over), w1 = Math.min(two, reach(x, y, ax, ay) + over), w0 = Math.min(two, reach(x, y, -ax, -ay) + over), L = l0 + l1, W = w0 + w1; if (L < .06 || W < .025 || L < W * .8) return;
        const sl = (l1 - l0) / 2, sw = (w1 - w0) / 2, c = Math.cos(an), k = Math.sin(an);
        st.push(...add(add(p, d3, sl / kl), a3, sw / kw), rnd(), ...d3.map((v) => v / kl), L, ...nn, W * (dot(cross(nn, d3), a3) < 0 ? -1 : 1), C[o] + (c * sl / kl - k * sw / kw), C[o + 1] + (k * sl / kl + c * sw / kw), an, L / kl, W / kw, hid, shade * (.93 + .14 * rnd()), village);
      };
      const bag = patch.length ? await found(patch) : null; const side = [0, 1].map((k) => Math.max(...R.map((p) => p[k])) - Math.min(...R.map((p) => p[k]))), long = clamp(.5 * Math.min(...side), .4, 1.1), wide = long * .28; let mean = 0; if (bag) { for (const o of bag) mean += Math.min(C[o + 3] / fine, long) * Math.min(C[o + 4] / fine, wide); mean /= bag.length; }
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { await rest();
        const q = j * n + i, all = [q, q + 1, q + n + 1, q + n]; for (const t of [[all[0], all[1], all[2]], [all[0], all[2], all[3]]]) {
          const [A, B, E] = t, F1 = sub(P[B], P[A]), F2 = sub(P[E], P[A]); let nn = cross(F2, F1); const area = len(nn); if (area < 1e-4) continue; nn = nn.map((v) => v / area); for (const v of t) mesh.push(...P[v], ...U[v], H[v], own, shade, kind); const hid = H[A] && H[B] && H[E] ? 1 : 0;
          if (bag) {                                                  // strew the strokes of this piece of painting afresh, at their own size and slant
            const u = unit(add(eu, nn, -dot(eu, nn))), v = add(ev, nn, -dot(ev, nn)); const e2 = unit(add(v, u, -dot(u, v))); let N = area / 2 / mean * (village ? 1.5 : 1.75); N = Math.floor(N) + (rnd() < N % 1 ? 1 : 0);
            for (let z = 0; z < N; z++) { let s = rnd(), r = rnd(); if (s + r > 1) { s = 1 - s; r = 1 - r; } const o = bag[rnd() * bag.length | 0], an = bag.lean + .7 * bag.turn(o, bag.lean), c = Math.cos(an) / fine, k = Math.sin(an) / fine; lay(add(add(P[A], F1, s), F2, r), add(u.map((v) => v * c), e2, -k), add(u.map((v) => -v * k), e2, -c), nn, o, hid, long, wide); }
            continue;
          }
          const ux = U[B][0] - U[A][0], uy = U[B][1] - U[A][1], vx = U[E][0] - U[A][0], vy = U[E][1] - U[A][1], det = ux * vy - uy * vx; if (Math.abs(det) < 3) continue;   // lay his own strokes back on the wall, leaning the way the wall leans
          const xs = t.map((v) => U[v][0]), ys = t.map((v) => U[v][1]), i0 = Math.max(0, Math.min(...xs) / G | 0), i1 = Math.min(cols - 1, Math.max(...xs) / G | 0), j0 = Math.max(0, Math.min(...ys) / G | 0), j1 = Math.min(rows - 1, Math.max(...ys) / G | 0), J = (x, y) => add(F1.map((v) => v * (x * vy - y * vx) / det), F2, (y * ux - x * uy) / det);
          for (let b = j0; b <= j1; b++) for (let a = i0; a <= i1; a++) for (const o of near[b * cols + a]) {
            const x = C[o] - U[A][0], y = C[o + 1] - U[A][1], s = (x * vy - y * vx) / det, r = (y * ux - x * uy) / det; if (s < 0 || r < 0 || s + r > 1 || C[o + 6] < 3 || (own && C[o + 6] !== kind)) continue; if (rnd() > (C[o + 7] === 0 ? 1 : .45)) continue;
            const an = C[o + 2], c = Math.cos(an), k = Math.sin(an); lay(add(add(P[A], F1, s), F2, r), J(c, k), J(-k, c), nn, o, hid);
          }
        }
      }
    }
    w.meshData = mesh.done(); w.wallData = st.done(); await breathe();
    // the sky: a calm blue ground, then long curls, each a chain of strokes that follows the whorls. They come and go together, so the sky never stops turning
    await breathe(); const px = await w.pixels('sky'), half = px.h / 2, mask = await w.pixels('church'), A = scene.atlas, ids = ['sky_light', 'sky_mid', 'sky_dark'].flatMap((g) => Array.from({ length: A.ranges[g][1] }, (_, i) => A.ranges[g][0] + i)), slim = ids.filter((i) => A.strokes[i][2] > 3.6 * A.strokes[i][3]), sky = pile(9 * 33000);
    const spot = (az, el) => (clamp((90 - el * 57.29578) / 96 * half | 0, 0, half - 1) * px.w + (((az / 6.283185 + 1.5) % 1) * px.w | 0)) * 4, paint = (az, el) => { const i = spot(az, el); return [px.d[i], px.d[i + 1], px.d[i + 2]]; }, flow = (az, el) => { const i = spot(az, el) + half * px.w * 4; return .5 * Math.atan2(px.d[i + 1] / 127.5 - 1, px.d[i] / 127.5 - 1); };
    const open = (d) => { if (d[2] < .2) return true; const u = 800 + d[0] / d[2] * D.F, v = D.HOR - d[1] / d[2] * D.F; return u < 130 || u > 1470 || v < 110 || v > 1400 || mask.d[((v / D.H * mask.h | 0) * mask.w + (u / 1600 * mask.w | 0)) * 4 + 1] > 100; };
    const dab = (az, el, ang, L, W, rgb, from, seed) => { const d = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)]; if (!open(d)) return; let best = 1e9, pick = 0; for (let k = 0; k < 9; k++) { const j = from[rnd() * from.length | 0], t = A.strokes[j], e = Math.abs(t[4] - rgb[0]) + Math.abs(t[5] - rgb[1]) + Math.abs(t[6] - rgb[2]); if (e < best) { best = e; pick = j; } } const t = A.strokes[pick]; sky.push(...d, ang, L, W || L * clamp(t[3] / t[2], .16, .4), pick, seed, packTint(...[0, 1, 2].map((k) => clamp(mix(1, rgb[k] / Math.max(t[4 + k], 12), .72), .39, 1.72)))); };
    for (const [n, size] of [[8000, .125], [8000, .088]]) { await breathe(); for (let i = 0; i < n; i++) { const el = Math.asin(mix(-.085, .9995, (i + rnd()) / n)), az = (i * 2.399963) % 6.283185 - Math.PI, j = 1.04 + (rnd() - .5) * .2; dab(az, el, flow(az, el) + (rnd() - .5) * .4, size * (.8 + .5 * rnd()), size * (.17 + .09 * rnd()), paint(az, el).map((v, k) => v * (k === 2 ? mix(1, j, .5) : j)), rnd() < .6 ? slim : ids, rnd()); } }
    for (let i = 0, made = 0; i < 12000 && made < 4300; i++) {
      if (!(i & 255)) await breathe(); let el = Math.asin(mix(-.05, .9995, rnd())), az = (rnd() * 2 - 1) * Math.PI; const c0 = paint(az, el), deep = clamp(1.25 - (c0[0] * .3 + c0[1] * .6 + c0[2] * .1) / 84, 0, 1); if (rnd() > .12 + deep) continue; made++;
      const dark = rnd() < .35 + .5 * deep, seed = rnd(), n = 2 + rnd() * 4 | 0, L = .062 + .03 * rnd(), W = L * (.15 + .09 * rnd()), k = dark ? mix(.42, .72, rnd()) : mix(1.06, 1.32, rnd()); let a = flow(az, el), back = rnd() < .5 ? Math.PI : 0;
      for (let q = 0; q < n; q++) { const c = paint(az, el); dab(az, el, a, L, W * (q === n - 1 ? .75 : 1), dark ? [c[0] * k, c[1] * k, c[2] * (.35 + .65 * k)] : c.map((v) => v * k), slim, seed); el += Math.sin(a + back) * L * .62; az += Math.cos(a + back) * L * .62 / Math.max(Math.cos(el), .15); if (el > 1.5 || el < -.08) break; let b = flow(az, el); while (b - a > Math.PI / 2) b -= Math.PI; while (a - b > Math.PI / 2) b += Math.PI; a = b; }
    }
    w.skyData = sky.done(); await breathe();
    w.bricks = await w.files.bricks.arrayBuffer();
    // where a body may walk
    const g = await w.pixels('ground'), N = g.w; w.room = (x, z) => { const u = clamp((x - X0) / EXT * N - .5, 0, N - 1.01), v = clamp((z - Z0) / EXT * N - .5, 0, N - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, p = (i, j) => g.d[((j + 2 * N) * N + i) * 4]; return mix(mix(p(i, j), p(i + 1, j), a), mix(p(i, j + 1), p(i + 1, j + 1), a), b) / 255 * 4 - 1; };
    // the woman
    const [me, face] = scene.sprites, [x0, y0, x1, y1] = me.box, cx = (x0 + x1) / 2; let z = 5; while (z < 12 && D.EYE + (D.HOR - (y1 - 6)) / D.F * z > height((cx - 800) / D.F * z, z)) z += .01;
    const way = scene.walk, run = [0]; way.forEach((p, i) => { const q = way[(i + 1) % way.length]; run.push(run[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
    w.state = { t: 0, wait: 0, sp: 0, ph: 0, back: me.uv, front: (face ?? me).uv, toward: false, home: [(cx - 800) / D.F * z, D.EYE + (D.HOR - (y0 + y1) / 2) / D.F * z, z], size: [(x1 - x0) / D.F * z, (y1 - y0) / D.F * z], way, run };
    w.spriteData = new Float32Array(12);
  },
  *solids(b, w) {
    const { scene, D } = w, r = b.rnd, LINE = [20, 24, 42], CREAM = [226, 206, 170];
    let ln = 0; for (const [style, wide, village, ...q] of scene.lines) { if (!(++ln & 15)) yield;          // his dark outlines, which no wall here is without
      const P = []; for (let i = 0; i < q.length; i += 3) P.push([q[i] / 100, q[i + 1] / 100, q[i + 2] / 100]); const run = [0]; for (let i = 1; i < P.length; i++) run.push(run[i - 1] + len(sub(P[i], P[i - 1]))); const all = run[run.length - 1], L = village ? .95 : .7;
      const at = (s) => { let i = 1; while (i < P.length - 1 && run[i] < s) i++; const t = (s - run[i - 1]) / Math.max(run[i] - run[i - 1], .01); return [add(P[i - 1], sub(P[i], P[i - 1]), t), sub(P[i], P[i - 1])]; };
      for (let n = Math.max(1, Math.round(all / (L * .52))), i = 0; i <= n; i++) {
        const lk = Math.min(L * (.75 + .5 * r()), all * 1.04), s = mix(lk * .46, all - lk * .46, i / n), [p, d] = at(clamp(s, 0, all)), j = () => (r() - .5) * .05, up = style === 2 ? .10 : 0; b.stroke([p[0] + j(), p[1] + up + j(), p[2] + j()], d, lk, { W: .125 * wide * (.8 + .5 * r()), groups: ['line'], rgb: LINE, pull: .5 });
        if (style === 2) b.stroke([p[0] + j(), p[1] - .05 + j(), p[2] + j()], d, lk, { W: .17 * wide * (.7 + .5 * r()), groups: ['edge'], rgb: CREAM, pull: .4 });
      }
    }
    yield; const lay = new Int16Array(w.bricks), nrm = (x, z) => unit([height(x - .3, z) - height(x + .3, z), .6, height(x, z - .3) - height(x, z + .3)]);
    for (let i = 0; i < lay.length; i += 4) { if (!(i & 2047)) yield; const x = lay[i] / 200, z = lay[i + 1] / 200, a = lay[i + 2] / 5000, n = nrm(x, z), h = [Math.sin(a), 0, Math.cos(a)], c = lay[i + 3] ? mixc([176, 92, 34], [150, 100, 46], r()) : mixc([168, 142, 62], [132, 122, 56], r()); b.stroke([x, height(x, z) + .05, z], add(h, n, -dot(h, n)), .40 * (.75 + .5 * r()), { n, W: .088 * (.8 + .5 * r()), groups: lay[i + 3] ? ['path_brown'] : ['path_olive', 'path_brown'], rgb: c, pull: .75 }); }
    // the rose in the west front, his way: pale tracery on dark blue glass
    { const [c, e] = scene.rose, up = [0, 1, 0], n = unit(cross(up, e)), on = (x, y, k) => add(add(add(c, e, x), up, y), n, k + .16), R = 1.18; yield;
      for (let i = 0; i < 200; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * R * .95; b.stroke(on(Math.cos(a) * q, Math.sin(a) * q, .05), add(e.map((v) => -v * Math.sin(a)), up, Math.cos(a)), .42, { n, W: .15, groups: ['sky_dark', 'mound_blue'], rgb: mixc([28, 40, 96], [44, 70, 150], r()), hidden: true, rank: r() * .5 }); }
      const ring = (q, W, groups, rgb, k, m) => { for (let i = 0; i < m; i++) { const a = i / m * 6.283 + r() * .05; b.stroke(on(Math.cos(a) * q, Math.sin(a) * q, k), add(e.map((v) => -v * Math.sin(a)), up, Math.cos(a)), 6.283 * q / m * 1.5, { n, W, groups, rgb, hidden: true, rank: r() * .4 }); } };
      ring(R + .1, .13, ['line'], LINE, .06, 26); ring(R - .04, .17, ['edge'], CREAM, .10, 24); ring(R * .36, .07, ['edge'], CREAM, .12, 9); for (let i = 0; i < 8; i++) { const a = i * .7854 + .2; for (const [q, l] of [[.55, .45], [.8, .45]]) b.stroke(on(Math.cos(a) * q * R, Math.sin(a) * q * R, .11), add(e.map((v) => v * Math.cos(a)), up, Math.sin(a)), l, { n, W: .07, groups: ['edge'], rgb: CREAM, hidden: true, rank: 0 }); } }
    // and its door: dark boards under a pointed arch
    { const [c, e] = scene.door, up = [0, 1, 0], n = unit(cross(up, e)), on = (x, y, k) => add(add(add(c, e, x), up, y), n, k + .16), Wd = 1.02, Hs = 1.9, side = (t) => { const a = t * 1.0472; return t < 0 ? [Wd, Hs * (1 + t)] : [Wd * (2 * Math.cos(a) - 1), Hs + 2 * Wd * Math.sin(a)]; };
      for (let i = 0; i < 320; i++) { const x = (r() * 2 - 1) * Wd, y = r() * 3.6, lim = y < Hs ? 0 : Math.acos(Math.min(1, (Math.abs(x) + Wd) / (2 * Wd))); if (y > Hs + 2 * Wd * Math.sin(lim) - .1) continue; b.stroke(on(x, y, .06), [0, 1, 0], .55, { n, W: .13, groups: ['mound_blue', 'path_brown', 'line'], rgb: mixc([34, 38, 62], r() < .3 ? [96, 66, 44] : [52, 66, 104], r()), hidden: true, rank: r() * .5 }); }
      for (const g of [-1, 1]) for (const [k, W, grp, rgb, z] of [[1.16, .15, ['line'], LINE, .09], [1.04, .20, ['edge'], CREAM, .13], [.94, .09, ['line'], LINE, .15]]) for (let t = -1; t < 1; t += .11) { const [x, y] = side(t), [x2, y2] = side(t + .1); b.stroke(on(g * x * k, y * (y > Hs ? (k + 1) / 2 : 1), z), add(e.map((v) => v * g * (x2 - x)), up, y2 - y), .36, { n, W, groups: grp, rgb, hidden: true, rank: r() * .3 }); } }
    yield;
    const spot = (x, y, z) => [(x - 800) / D.F * z, D.EYE + (D.HOR - y) / D.F * z, z];
    for (const [x, y, z, s] of [[838, 246, 29.2, .34], [1015, 212, 28.1, .30], [1128, 300, 29., .36]]) b.blob(spot(x, y, z), [s, s * 1.1, s], { L: .32, groups: ['mound_blue', 'edge', 'line'], sway: 0, colour: (n) => (n[1] > .2 ? [120, 160, 214] : [32, 44, 84]) });
    for (let i = 0; i < 7; i++) { const p = spot(917, 158 - i * 8, 28.5); b.stroke(p, [.1, 1, 0], .4, { W: .16 - .012 * i, groups: i % 2 ? ['line'] : ['edge'], rgb: i % 2 ? LINE : CREAM }); }
    // trees: near-black green masses with curls of light, as at the left edge of the picture
    for (const [x, z, R, h] of scene.trees) {
      yield; const g = height(x, z), yew = R < 1.6, lobes = yew ? [[0, h * .32, 0, 1, 1.5], [0, h * .68, 0, .75, 1.5]] : [[0, h - R, 0, 1, 1], [-.55 * R, h - R * 1.35, .1 * R, .62, 1], [.6 * R, h - R * 1.25, -.1 * R, .6, 1], [.1 * R, h - R * 1.5, .5 * R, .6, .9]], L = Math.max(R * .30, .5), lit = (n, c) => Math.sin(n[0] * 4.1 + c[0]) + Math.sin(n[1] * 5.3 + c[2]) + Math.sin(n[2] * 4.7 + c[1] * 2) + n[1] * .9;
      for (let i = 0; i < 44; i++) { const t = i / 44, a = r() * 6.283, q = .16 * (1.5 - t); b.stroke([x + Math.cos(a) * q, g + t * (h - R), z + Math.sin(a) * q], [.1 * Math.sin(i), 1, .1], 1.1, { W: .2, groups: i % 3 ? ['mound', 'line'] : ['path_brown'], rgb: i % 3 ? [38, 38, 40] : [96, 70, 48] }); }
      for (const [dx, dy, dz, s, tall] of lobes) {
        yield;        const c = [x + dx, g + dy, z + dz], rad = [R * s, R * s * tall, R * s];
        b.blob(c, rad, { L: L * 1.3, per: 1.75 / (L * L * 1.69 * .3), depth: .25, sway: .5, groups: ['tree_dark', 'mound'], colour: (n) => mixc([26, 50, 48], [66, 112, 66], clamp(n[1] * .6 + .45 - n[0] * .25 + (r() - .5) * .3, 0, 1)), dir: (n) => unit(add(cross(n, [.2, 1, .1]), [0, 1, 0], Math.sin(n[0] * 3 + n[1] * 4) * .8)) });
        yield; const before = b.out.length; b.blob(c, rad.map((v) => v * 1.02), { L: L * .62, per: .85 / (L * L * .38 * .3), depth: .05, sway: .5, low: -.6, groups: ['tree_light', 'lawn_olive'], colour: (n) => (lit(n, c) > .1 ? mixc([84, 126, 60], [156, 176, 78], clamp(lit(n, c) * .7 - .1 + (r() - .5) * .5, 0, 1)) : [0, 0, 0]), dir: (n) => { const k = Math.sin(n[0] * 6 + n[1] * 8); return unit(add(cross(n, [0, 1, 0]), [0, 1, 0], k)); } });
        dark(b, before, c, rad, lit);
      }
    }
    // the far side of the valley of the Oise, blue with distance; wheat to the skyline on the other side, and a line of far trees
    b.band(150, -10, (az) => -10 + 24 * ease(1., 1.65, Math.abs(az)) * (.86 + .14 * Math.sin(az * 5 + 1) + .07 * Math.sin(az * 11)), { rank: 0, L: 4.2, per: .24, groups: ['mound_blue', 'tree_dark', 'sky_mid'], colour: (az, t) => mixc([70, 104, 84], [70, 112, 176], clamp(t * 1.3 - .1 + .3 * (r() - .5), 0, 1)), dir: () => [1, .12] });
    yield; const rim = (az) => height(6 + 128 * Math.sin(az), 32 + 128 * Math.cos(az)), north = (az) => ease(1.95, 1.5, Math.abs(az)), top = (az) => 1.7 + .35 * Math.sin(az * 5 + 1) + .25 * Math.sin(az * 13);
    yield; b.band(230, (az) => rim(az) - 2, (az) => rim(az) - 2 + north(az) * (3.2 + 2.4 * Math.max(0, Math.sin(az * 7 + 2)) + 2.6 * Math.max(0, Math.sin(az * 3.1 + 1)) * (.7 + .3 * Math.sin(az * 47))), { at: [6, 32], rank: 0, L: 3.6, per: .2, groups: ['tree_dark', 'mound_blue'], colour: (az, t) => mixc([54, 82, 74], [72, 108, 132], r()), dir: () => [.4, 1], jitter: .6 });
    yield; b.band(128, (az) => rim(az) - 3.2, (az) => rim(az) + top(az), { at: [6, 32], rank: 0, L: 1.9, per: 1., groups: ['wheat_gold', 'wheat_brown', 'lawn_olive'], colour: (az, t) => (Math.sin(az * 9 + 2) > mix(-1.2, .55, north(az)) ? mixc([120, 140, 52], [150, 160, 66], r()) : mixc([196, 154, 44], [226, 186, 72], r())), dir: () => [.35, 1], jitter: .5 });
    yield;
    // two plain stones against the wall, under one blanket of ivy
    const PALE = [204, 200, 180], stone = (x, z, wd, hg, tilt, word, L = .17) => {
      const g = height(x, z), top = (s, t) => { t += .05; return Math.abs(s - .5) < .45 && (t < .68 || ((s - .5) / .46) ** 2 + ((t - .68) / .32) ** 2 < 1); }, tone = (s, t) => mixc(PALE, r() < .3 ? [142, 160, 172] : [186, 172, 132], r() * .8), T = .14, o = { L, groups: ['path_white', 'edge', 'path_cream'], colour: tone, dir: () => [.12, 1], pull: .6, inside: top, hidden: true };
      b.face([x + wd / 2, g - .1, z], [-wd, 0, 0], [tilt, hg, .03], o); b.face([x - wd / 2, g - .1, z + T], [wd, 0, 0], [tilt, hg, .0], o);
      for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40, e = i / 40; let px, py; if (e < .3) { px = wd / 2; py = hg * .68 * e / .3; } else if (e > .7) { px = -wd / 2; py = hg * .68 * (1 - e) / .3; } else { const q = Math.PI * (e - .3) / .4; px = wd / 2 * Math.cos(q); py = hg * (.68 + .32 * Math.sin(q)); } const slope = [e < .3 || e > .7 ? 0 : -Math.sin(Math.PI * (e - .3) / .4) * wd / 2, e < .3 || e > .7 ? 1 : Math.cos(Math.PI * (e - .3) / .4) * hg * .32, 0]; for (const dz of [0, .5, 1]) b.stroke([x + px + tilt * py / hg, g - .1 + py, z + T * dz], slope, .2, { W: dz === .5 ? .13 : .034, groups: dz === .5 ? ['path_white', 'mound_blue'] : ['line'], rgb: dz === .5 ? [150, 160, 166] : LINE, hidden: true }); }
      if (word) { const H = .105, Wd = .052, gap = .075, x0 = x - (word.length * gap - (gap - Wd)) / 2; [...word].forEach((ch, i) => LETTERS[ch].forEach(([a, c, d, e]) => { const p = [x0 + i * gap + a * Wd, g + hg * .56 + c * H, z - .05], q = [x0 + i * gap + d * Wd, g + hg * .56 + e * H, z - .05], v = sub(q, p); b.stroke(add(p, v, .5), v, len(v) * 1.35, { n: [0, 0, -1], W: .021, groups: ['line'], rgb: [30, 34, 52], pull: .6, hidden: true, rank: 0 }); })); }
    };
    const [gx, hx, gz] = GRAVES, gy = height(22, gz - 1); stone(gx, gz, .62, 1.0 + height(hx, gz) - height(gx, gz), 0, 'VINCENT'); stone(hx, gz, .62, 1.0, .02, 'THEO'); yield;
    const leaf = (n) => mixc([26, 60, 36], [128, 166, 66], clamp(n[1] * .7 + (r() - .5) * 1.1, 0, 1));
    for (let i = 0; i < 420; i++) { const a = r() * 6.283, q = Math.sqrt(r()), y = (1 - q * q) * .3; b.stroke([22 + Math.cos(a) * q * 1.5, gy + .03 + y, gz - 1.15 + Math.sin(a) * q * 1.2], [Math.cos(i), 0, Math.sin(i)], .42, { n: unit([Math.cos(a) * q * .4, 1, Math.sin(a) * q * .4]), W: .17, groups: ['tree_dark', 'mound'], rgb: mixc([26, 62, 34], [44, 88, 40], r()), hidden: true, rank: 0 }); }   // the shade under the leaves
    b.blob([22, gy + .02, gz - 1.15], [1.55, .42, 1.25], { L: .17, per: 260, low: -.05, depth: .12, sway: .12, groups: ['tree_dark', 'tree_light', 'lawn_olive', 'mound'], colour: leaf, hidden: true });
    for (let i = 0; i < 260; i++) { const x = 20.7 + 2.6 * r(), t = r() * r(); b.stroke([x, gy + .1 + .55 * t * (1.2 - Math.min(Math.abs(x - gx), Math.abs(x - hx)) * 1.2), gz - .05 - .12 * r()], [r() - .5, r() - .3, 0], .16, { groups: ['tree_dark', 'tree_light'], rgb: leaf([0, r(), 0]), sway: .12, hidden: true }); }
    for (const [x, z, k] of [[13.4, 96, 0], [15.2, 96.3, 1], [13.6, 101, 1], [15.8, 101.4, 0], [28.6, 95.6, 1], [30.4, 95.9, 0], [28.4, 100.6, 0], [30.6, 101, 1], [13.2, 106.4, 0], [16., 106.8, 1]]) {   // others, long forgotten
      yield; if (k) { stone(x, z, .55, .7 + .2 * r(), .12 * (r() - .5), '', .24); continue; } const g = height(x, z), t = .1 * (r() - .5); for (let i = 0; i < 22; i++) { const s = r(), arm = i % 3 === 0; b.stroke(arm ? [x + (s - .5) * .62 + t * .85, g + .86 + (r() - .5) * .05, z] : [x + t * s * 1.25, g + s * 1.25, z], arm ? [1, .05, 0] : [t, 1, 0], .34, { W: .075, groups: ['line'], rgb: [34, 40, 58], hidden: true }); }
    }
  },
  programs: (D, def, sh, R) => {
    // the ground behind the church needs neither the guard nor the painting's colour: the painter never saw it
    const ground = sh.groundStrokes(D, def, R); ground[0] = ground[0].replace('guard(X, L, e.y);', 'max(guard(X, L, e.y), smoothstep(.3, .7, unseen(xz)));').replace('mix(target, seen, .5 * (1. - blue))', 'mix(target, seen, .5 * (1. - unseen(xz)))');
    const sky = sh.skyStrokes(D, def).map((t) => t.replaceAll('400.', '860.')); sky[0] = sky[0].replace('if (a.z < .1 ||', 'vec2 oc = onCanvas(X); if (all(greaterThan(oc, vec2(0))) && all(lessThan(oc, vec2(1)))) vG *= smoothstep(0., .3, distance(uP, E) - .3 - 1.8 * fract(a1.w * 13.3));   // from his spot the canvas has all the strokes it needs\n  if (a.z < .1 ||');   // behind his own sky, which hangs 600 m off, so that both keep together as you walk
    const canvas = sh.canvasStrokes(D, def); canvas[0] = canvas[0].replace('(h.x - .5) * .16', '(h.x - .5) * (a1.z == 2. ? .004 : .16)').replace('fd = fadeOf(a1.z);', 'fd = a1.z == 2. && z < 400. ? vec2(.045, .11) : fadeOf(a1.z);');   // sky strokes that carry a bit of outline all go in the first steps
    return {
      ground, sky, canvas,
      mesh: [sh.common(D, terrain) + `
layout(location = 0) in vec3 a0; layout(location = 1) in vec2 a1; layout(location = 2) in vec4 a2; out vec3 vX; out vec2 vU; out vec4 vA;
void main() { float fl = uMode == 0 ? flatten(max(a0.z, .1)) : 1.; vec3 C = E + (a0 - E) * fl * (1. + .004 * a2.y); gl_Position = proj(toView(C)); vX = a0; vU = a1 / IMG; vA = a2; }`, sh.common(D, terrain) + guard + `
uniform sampler2D uPaint, uExtra; in vec3 vX; in vec2 vU; in vec4 vA; out vec4 o;
void main() {
  if (cut(vX) || (uMode == 0 && vX.z < ZC + .1)) discard; vec2 q = onCanvas(vX); float n = vnoise(vX.xy * 2.3 + vX.z * 1.7) * .6 + vnoise(vX.zy * 7.1 + vX.x * 5.) * .4, mv = moved(vX);
  if (vA.y > .5) { if (vX.z > ZC && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1))) && texture(uExtra, q).r < .5 && mv < .10 + .35 * n) discard; }
  else if (vA.x < .5 && guard(vX, 1., n) < n * .98 + .01) discard;
  vec3 c = texture(uPaint, vU).rgb; o = vec4(c * vA.z * (.93 + .12 * vnoise(vX.xz * .6 + vX.y * .8)), 1.);
}`],
      wall: [sh.common(D, terrain) + guard + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; layout(location = 4) in vec4 a4;   // place, rank | direction, length | normal, width | place in the painting, angle, length | width, hidden, shade, village
uniform float uFull; out vec2 vUV, vQ; out float vG, vSeed, vAsp, vS, vWid;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vG = vSeed = vAsp = vS = vWid = 0.; vec3 X = a0.xyz, n = a2.xyz; if (cut(X) || (uMode == 0 && X.z < ZC + .1) || dot(n, uP - X) < 0.) return;
  vec3 v0 = toView(X); if (v0.z < .12) return; float d = length(v0), seed = fract(a0.w * 57.31), g = smoothstep(0., .12, clamp(uFull / d, .25, 1.) * 1.12 - a0.w); if (a4.y < .5) g *= guard(X, a1.w, seed); if (g < .01) return;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl, cr = normalize(cross(n, a1.xyz)) * sign(a2.w), P = C + (a1.xyz * q.x * a1.w * .5 + cr * q.y * abs(a2.w) * .5 + n * (.012 + .03 * seed)) * fl, v = toView(P);
  if (v.z < .06) return; gl_Position = proj(v); vec4 b = proj(vec3(v.xy, max(v.z - (.01 + .03 * seed) * fl - .002 * v.z * seed, .055))); gl_Position.z = b.z / b.w * gl_Position.w;
  vec2 dir = vec2(cos(a3.z), sin(a3.z)); vUV = (a3.xy + dir * q.x * a3.w * .5 + vec2(-dir.y, dir.x) * q.y * a4.x * .5) / IMG; vQ = q; vG = g; vSeed = seed; vAsp = a3.w / a4.x; vS = a4.z; vWid = abs(a2.w) * .5;
}`, sh.common(D) + `
uniform sampler2D uPaint; in vec2 vUV, vQ; in float vG, vSeed, vAsp, vS, vWid; out vec4 o;
void main() {
  if (vUV.x < .001 || vUV.x > .999 || vUV.y < .002 || vUV.y > .998) discard; vec2 px = vUV * vec2(textureSize(uPaint, 0)); float mag = clamp(1.3 - length(dFdx(px)) - length(dFdy(px)), 0., 1.);
  float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.)), ex = (1. - abs(vQ.x)) * vAsp - .55 * br, ey = 1. - abs(vQ.y) - .22 * br2;
  float m = min(min(ex * 2., ey * 2.), (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.), a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard;
  o = vec4(texture(uPaint, vUV).rgb * vS * (.97 + .06 * br2) * (1. + .30 * mag * (vnoise(vec2(vQ.y * vWid * 260. + vSeed * 40., vQ.x * vWid * vAsp * 14. + vSeed * 9.)) - .5)), a);
}`],
    };
  },
  background: (D, def, sh) => { const s = sh.background(D, def); s[1] = s[1].replace('d.y < .06', 'd.y < .17').replace('gl_FragDepth = k > 0. && (uMode > 0 || uT > .99) ? depthOf(REACH * 1.3) : 1.;', `
  // bare ground hides what stands far behind it (the bands on the horizon), except where his own strokes lie
  float zb = REACH * 3.4; vec3 G = uP + d * k; vec2 gq = onCanvas(G); if (k < REACH && !(G.z > ZC && all(greaterThan(gq, vec2(0))) && all(lessThan(gq, vec2(1))))) zb = min(zb, (k * 1.7 + 6.) * dot(d, uFw)); if (uMode == 0) { float m = dot(d, uFw) / max(d.z, .01), Z = uP.z + zb / m; zb = (Z * flatten(Z) - uP.z) * m; }   // as deep as everything else that stands there while the picture opens
  gl_FragDepth = k > 0. && (uMode > 0 || uT > .3) ? depthOf(zb) : 1.;`).replace('c = tone(X);', 'c = tone(X); if (k >= REACH) c = mix(c, vec3(.26, .40, .42), .8 * smoothstep(60., -10., X.z));').replace('if (X.z > ZC - .2 &&', 'if (unseen(X.xz) < .5 && X.z > ZC - .2 &&'); return s; },
  async build(w, { buffer, texture, addTexture, unpack, UNIT }) { w.B.mesh = buffer(w.meshData, [3, 2, 4], false); await breathe(1); w.B.wall = buffer(w.wallData, [4, 4, 4, 4, 4], true); await breathe(1); const i = await unpack(w.files.church); addTexture(UNIT.uExtra, texture(i)); i.close?.();
    if (w.thumb) { await breathe(1); w.tex.unshift([UNIT.uImg, await textureInSteps(w.thumb)]); } },   // painting.jpg has lost the woman, so from across the hall you see the untouched one
  draw(w, V, gl) {
    if (V.t <= .3) return; w.use(w.P.mesh, V); gl.bindVertexArray(w.B.mesh.a); gl.drawArrays(gl.TRIANGLES, 0, w.B.mesh.n);
    const u = w.use(w.P.wall, V); gl.uniform1f(u.uFull, 20); gl.bindVertexArray(w.B.wall.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.wall.n);
  },

  // ---------- walls stop you ----------
  walk(x, z, S, w) {
    const R = .42, far = Math.hypot(x - 6, z - 32); if (far > 92) { x = 6 + (x - 6) / far * 92; z = 32 + (z - 32) / far * 92; }
    if (!w.room) return [x, z]; for (let i = 0; i < 4; i++) { const d = w.room(x, z); if (d >= R) return [x, z]; const e = .2, gx = w.room(x + e, z) - w.room(x - e, z), gz = w.room(x, z + e) - w.room(x, z - e), l = Math.hypot(gx, gz); if (l < 1e-3) break; x += gx / l * (R - d + .01); z += gz / l * (R - d + .01); }
    return w.room(x, z) > R * .7 ? [x, z] : [S.x, S.z];
  },

  // ---------- the woman walks on, once somebody has come in ----------
  reset(w) { Object.assign(w.state, { t: 0, wait: 0, sp: 0, ph: 0, toward: false }); },
  step(w, dt, me, calm) {
    const s = w.state; if (me) s.wait += dt; const n = s.way.length, all = s.run[n];
    const at = (t) => { t = ((t % all) + all) % all; let a = 0, b = n; while (b - a > 1) { const c = (a + b) >> 1; if (s.run[c] <= t) a = c; else b = c; } const k = (t - s.run[a]) / (s.run[a + 1] - s.run[a]), p = s.way[a], q = s.way[(a + 1) % n]; return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
    const p = at(s.t), q = at(s.t + .3), hx = (q[0] - p[0]) / .3, hz = (q[1] - p[1]) / .3; let want = s.wait > 2.5 ? .52 : 0;
    if (me) { const vx = me.x - p[0], vz = me.z - p[1], d = Math.hypot(vx, vz), ahead = (vx * hx + vz * hz) / Math.max(d, .1); if (d < 1.6 && ahead > .3) want = 0; if (Math.abs(ahead) > .12) s.toward = ahead > 0 && s.t > 1; }
    s.sp += (want * calm - s.sp) * Math.min(1, dt * 1.6); s.t += s.sp * dt; s.ph += s.sp * dt * 5.2; const k = ease(0, 4, s.t), a = Math.min(1, s.sp * 3), x = mix(s.home[0], p[0], k), z = mix(s.home[2], p[1], k), y0 = s.home[1] - height(s.home[0], s.home[2]);
    w.spriteData.set([x, height(x, z) + y0 + .022 * a * Math.abs(Math.sin(s.ph)), z, 0, ...s.size, .028 * a * Math.sin(s.ph), me ? 1 : 0, ...(s.toward ? s.front : s.back)]); w.updateSprites();
  },

  tour: [[0, 0, -3.5, 0, 0.06], [3.1, 0, 0, 0, 0.09], [4.6, 0, 0, 0, 0.09], [6.33, 0.16, 1.04, 0.035, 0.091], [8.07, 0.66, 3.75, 0.087, 0.102], [9.8, 1.48, 6.54, 0.1, 0.12], [11.53, 2.77, 9.15, 0.051, 0.149], [13.27, 4.57, 11.42, -0.027, 0.175], [15, 6.51, 13.59, -0.164, 0.196], [16.73, 8.43, 15.79, -0.369, 0.196], [18.47, 10.27, 18.04, -0.646, 0.177], [20.2, 11.99, 20.39, -0.999, 0.143], [21.93, 13.57, 22.84, -1.456, 0.108], [23.66, 15.1, 25.32, -1.972, 0.075], [25.4, 16.67, 27.77, -2.36, 0.051], [27.13, 18.24, 30.22, -2.548, 0.04], [28.86, 19.66, 32.76, -2.371, 0.068], [30.6, 20.78, 35.44, -2.055, 0.102], [32.33, 21.48, 38.27, -1.598, 0.133], [34.06, 21.67, 41.17, -1.55, 0.15], [35.8, 21.39, 44.06, -1.55, 0.16], [37.53, 20.71, 46.9, -1.722, 0.167], [39.26, 19.69, 49.62, -2.002, 0.17], [41, 18.38, 52.22, -2.283, 0.167], [42.73, 17.01, 54.79, -2.45, 0.16], [44.46, 15.84, 57.45, -2.214, 0.13], [46.2, 15.36, 60.31, -1.713, 0.085], [47.93, 15.73, 63.19, -0.892, 0.036], [49.66, 16.33, 66.04, -0.268, 0.024], [51.4, 16.97, 68.88, 0.144, 0.02], [53.13, 17.73, 71.69, 0.255, 0.02], [54.86, 18.61, 74.47, 0.318, 0.02], [56.59, 19.56, 77.22, 0.325, 0.019], [58.33, 20.51, 79.97, 0.272, 0.011], [60.06, 21.29, 82.77, 0.201, 0], [61.79, 21.78, 85.64, 0.112, -0.011], [63.53, 22, 88.55, 0.041, -0.02], [65.26, 22.04, 91.46, 0.014, -0.024], [66.99, 22.01, 94.37, 0.001, -0.028], [68.73, 21.99, 97.28, 0, -0.042], [70.46, 22, 100.19, 0, -0.072], [72.19, 22.01, 102.95, 0, -0.131], [73.93, 22, 104, 0, -0.16], [75.33, 22, 104, 0, -0.16]],
};
const mixc = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
// Takes back the light strokes that fell on the shady side of a tree.
const dark = (b, from, c, rad, lit) => { const keep = []; for (let i = from; i < b.out.length; i += 16) { const n = vec.unit([(b.out[i] - c[0]) / rad[0], (b.out[i + 1] - c[1]) / rad[1], (b.out[i + 2] - c[2]) / rad[2]]); if (lit(n, c) > .1) for (let k = 0; k < 16; k++) keep.push(b.out[i + k]); } b.out.length = from; for (const v of keep) b.out.push(v); };
