// Edvard Munch, The Sun. A bare coast in Norway, and a sun that every mark in the world turns to.
import { clamp, mix, ease, random, unpack, inOrder, breathe } from '../../engine/gl.js';
import * as mine from './shaders.js';
const [X0, Z0, SIZE] = mine.MAP, SEA = mine.SEA, ZC = 6.4, HW = 4.6, EYE = 3.2, TAU = 2 * Math.PI, bits = new Uint32Array(1), word = new Float32Array(bits.buffer);
const pack = (r, g, b) => { bits[0] = clamp(r, 0, 255) | clamp(g, 0, 255) << 8 | clamp(b, 0, 255) << 16; return word[0]; };
let relief = null, N = 832;                                              // the coast from above, shared by height() and walk()
const sample = (a, x, z) => { if (!a) return 0; const u = clamp((x - X0) / SIZE * N - .5, 0, N - 1.001), v = clamp((z - Z0) / SIZE * N - .5, 0, N - 1.001), i = u | 0, j = v | 0, s = u - i, t = v - j, k = j * N + i; return (a[k] * (1 - s) + a[k + 1] * s) * (1 - t) + (a[k + N] * (1 - s) + a[k + N + 1] * s) * t; };
const height = (x, z) => Math.max(sample(relief?.h, x, z), SEA - .1), free = (x, z) => sample(relief?.ok, x, z) > .5;
const PINES = [];
const eye = (x, z) => (z < ZC - .01 ? 1.6 : 1.6 + (EYE - height(x, z) - 1.6) * (1 - ease(ZC, ZC + 9, z)) * (1 - ease(HW, HW + 2, Math.abs(x))));

// ---------- the light: where he put a mark in the sky, the world keeps his; round it the same rings and rays go on, all the way to the point opposite the sun ----------
async function lightMarks(w) {
  const at = w.scene.atlas, R = at.ranges, rnd = random(31), out = [], G = (n) => R[n][0] + rnd() * R[n][1] | 0, pick = (...a) => a[rnd() * a.length | 0], S0 = w.scene.sun;
  // Did he paint sky or water in this direction? If a rock stood there, ours may show as soon as the visitor sees past it.
  const S = S0, sr = Math.hypot(S[0], S[2]), right = [S[2] / sr, 0, -S[0] / sr], up = [S[1] * right[2], S[2] * right[0] - S[0] * right[2], -S[1] * right[0]], { D, near } = w;
  const covered = (type, a, b) => { let d; if (type === 1 || type === 2) { const c = Math.cos(a), s = Math.sin(a), p = Math.cos(b), q = Math.sin(b); d = [0, 1, 2].map((i) => c * S[i] + s * (p * right[i] + q * up[i])); } else d = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]; if (d[2] < .1) return true;
    const x = D.W / 2 + d[0] / d[2] * D.F, y = D.HOR - d[1] / d[2] * D.F; if (x < 0 || y < 0 || x >= D.W || y >= D.H) return true; const z = near.z[(y / D.H * near.GH | 0) * near.GW + (x / D.W * near.GW | 0)]; return z > 62; };
  const add = (type, a, b, turn, L, W, group, [r, g, bl], j = .1) => { const k = 1 + (rnd() - .5) * j; out.push(a, b, turn, type + (covered(type, a, b) ? 0 : .25), L, W, G(group), rnd(), pack(r * k, g * k, bl * k)); };
  const px = w.state.sky, sky = (az, el) => { const x = clamp((az / TAU + .5) * px.w | 0, 0, px.w - 1), y = clamp((90 - el * 180 / Math.PI) / 96 * px.h / 2 | 0, 0, px.h / 2 - 1), i = (y * px.w + x) * 4; return [px.d[i], px.d[i + 1], px.d[i + 2]]; };
  for (let i = 0; i < 9000; i++) { if (!(i & 255)) await breathe(); const s = mix(-.03, .9995, (i + rnd()) / 9000), az = (i * 2.399963) % TAU - Math.PI, el = Math.asin(s), c = sky(az, el), d = [Math.cos(el) * Math.sin(az), s, Math.cos(el) * Math.cos(az)], r = Math.acos(clamp(d[0] * S0[0] + d[1] * S0[1] + d[2] * S0[2], -1, 1)), bare = rnd() < .3 ? 1.05 : 1, turn = (rnd() - .5) * .5 + (rnd() < .22 ? 1.4 : 0), low = ease(.16, .05, el); add(0, az, el, turn * (1 - .93 * low), mix(.10, .17, rnd()) * (1 + .5 * s), mix(.030, .046, rnd()) * (1 + .5 * s) * (1 - .5 * low), 'wash_sky', c.map((v) => v * bare), .07); void r; }
  // the rays, at the angles he gave them, and a few more where his canvas stops: [angle, half width, how full]
  const rays = [[.30, .085, 1], [2.86, .10, 1], [-.72, .10, .9], [-2.27, .09, .9], [1.57, .10, .5], [1.02, .06, .55], [2.13, .06, .55], [-1.22, .045, .45], [-1.86, .045, .45], [3.52, .05, .5], [-.36, .05, .5]];
  const inRay = (th) => { for (const q of rays) { const d = Math.atan2(Math.sin(th - q[0]), Math.cos(th - q[0])); if (Math.abs(d) < q[1]) return [q, d / q[1]]; } return null; };
  const teal = [[70, 158, 140], [104, 178, 164], [140, 184, 178], [92, 150, 170], [120, 170, 132]], warm = [[208, 84, 58], [214, 178, 60], [226, 140, 120], [198, 66, 48]];
  for (let r = .10, ring = 0; r < Math.PI - .04; ring++) {              // bars side by side, each a piece of a ring, larger the farther they are from the sun
    const round = Math.sin(r), far = clamp((r - .1) / 1.1, 0, 1), big = mix(1, 2.5, far) * (r > 2.3 ? mix(1, .55, (r - 2.3) / .84) : 1), gap = .017 * big, n = Math.max(7, Math.round(TAU * round / (.041 * big))), off = rnd() * 9, bold = rnd() < .16;
    for (let i = 0; i < n; i++) {
      const th = (i + .5 + (rnd() - .5) * .25) / n * TAU + off, a = Math.atan2(Math.sin(th), Math.cos(th)), hit = inRay(a), swell = Math.sin(a * 3 + r * 5.1) + Math.sin(a * 8 - r * 3.7); if (hit || rnd() < .10 + .17 * swell + (r > 1.4 ? .08 : 0)) continue;
      const field = Math.sin(a * 4 + r * 3.3) + .6 * Math.sin(a * 9 - r * 2), red = rnd() < (field > 1.05 ? .75 : .05), gold = r < .36 && rnd() < .62, c = gold ? [212, 176, 48] : red ? pick(...warm) : field < -.8 ? pick([92, 150, 170], [120, 156, 196], [140, 184, 178]) : pick(...teal);
      add(1, r + (rnd() - .5) * gap * .3, th, Math.PI / 2 + (rnd() - .5) * .10, .036 * big * mix(.62, 1.12, rnd()), .0068 * big * mix(.7, 1.3, rnd()) * (bold ? 1.7 : 1), gold ? 'yellow' : red ? (c[1] > 150 ? 'yellow' : 'red') : 'teal', c, .22);
    }
    r += gap * (bold ? 1.6 : 1);
  }
  for (const [a, half, full] of rays) for (let i = 0, n = 620 * full; i < n; i++) {           // bars along the ray, thin gold lines down its sides
    const r = .16 + 2.86 * Math.pow(rnd(), 1.25), edge = rnd() < .36, side = edge ? (rnd() < .5 ? -1 : 1) * mix(.96, 1.04, rnd()) : rnd() * 1.8 - .9, big = mix(.8, 2.4, clamp(r / 1.6, 0, 1)), th = a + side * half * mix(1.15, .85, clamp(r, 0, 1)), q = rnd();
    if (edge) add(2, r, th, (rnd() - .5) * .03, .085 * big, .0042 * big, q < .72 ? 'yellow' : 'red', q < .72 ? [212, 180, 58] : [206, 92, 66], .15);
    else { const c = q < .38 ? ['red', pick(...warm)] : q < .62 ? ['teal', pick(...teal)] : q < .76 ? ['yellow', [220, 190, 70]] : q < .9 ? ['white', [244, 236, 230]] : ['rose', [232, 176, 168]]; add(2, r, th, (rnd() - .5) * .10, .040 * big * mix(.7, 1.5, rnd()), .0085 * big * mix(.7, 1.3, rnd()), ...c, .2); }
  }
  // clouds: level hatches of blue and violet, gathered into long flat shapes
  for (let c = 0; c < 26; c++) {
    const az = (c * 2.399963 + .55) % TAU - Math.PI, el = [.09, .16, .27, .42, .62][c % 5] + rnd() * .05, wide = mix(.20, .46, rnd()) * (1 + el * .5), high = mix(.018, .055, rnd()) * (1 + el), tint = rnd() < .5 ? [142, 146, 184] : [120, 150, 192], n = 46 + 1100 * wide * high | 0;
    for (let i = 0; i < n; i++) { const v = rnd() * 2 - 1, u = (rnd() * 2 - 1) * Math.sqrt(1 - v * v * .8) * (1 + .15 * Math.sin(v * 9 + c)); add(3, az + u * wide, el + v * high, (rnd() - .5) * .10 + (v > .72 ? .12 * Math.sin(u * 9 + c) : 0), mix(.05, .12, rnd()), mix(.0026, .0065, rnd()), rnd() < .6 ? 'violet' : 'blue', tint, .28); }
  }
  // the far shore: upright hatching under a drawn line, where the sea is open
  for (let i = 0; i < 2600; i++) {
    const az = (rnd() * 2 - 1) * 1.62, top = (.026 + .012 * Math.sin(az * 4.1 + 1) + .007 * Math.sin(az * 11.3) + .003 * Math.sin(az * 31)) * ease(1.62, 1.3, Math.abs(az)), gap = Math.sin(az * 2.3 + 2.2) + .35 * Math.sin(az * 8); if (gap < -.55 || top < .004) continue; const line = rnd() < .16;
    if (line) add(4, az, top, Math.atan((Math.cos(az * 4.1 + 1) * .049 + Math.cos(az * 11.3) * .08) * .8), .034, .0028, rnd() < .5 ? 'navy' : 'violet', [88, 100, 150]); else { const h = top * mix(.55, 1, rnd()); add(4, az, h * .5, Math.PI / 2 + (rnd() - .5) * .08, h, .0034, rnd() < .55 ? 'blue' : 'violet', pick([112, 148, 188], [140, 156, 186], [94, 120, 172], [156, 160, 178]), .2); }
  }
  // the open sea too far off for the strokes on the water: level lines and scumbles of turquoise that go along with the visitor
  for (let i = 0; i < 2300; i++) { const az = (rnd() * 2 - 1) * 1.7, k = Math.pow(rnd(), 1.5), el = -mix(.0022, .085, k), broad = rnd() < .36, q = rnd(), [group, c] = broad ? ['wash_sea', pick([176, 204, 204], [206, 214, 208], [160, 194, 198], [226, 216, 208])] : q < .40 ? ['blue', pick([116, 156, 200], [140, 172, 206], [92, 134, 186])] : q < .72 ? ['teal', pick([124, 182, 178], [150, 196, 190])] : q < .88 ? ['white', [236, 230, 224]] : ['navy', [62, 92, 142]]; add(7, az, el, (rnd() - .5) * .05, mix(.035, .10, rnd()) * (1 + k), (broad ? mix(.006, .012, rnd()) : mix(.0016, .0032, rnd())) * (.5 + 1.6 * k), group, c, .14); }
  // the moon: a disc of gold strokes in rings; it waits inside the sun
  for (let i = 0; i < 150; i++) { const r = .029 * Math.sqrt((i + .5) / 150), th = i * 2.399963, rim = r > .0245; add(5, r, th, Math.PI / 2 + (rnd() - .5) * .2, mix(.012, .020, rnd()) * (rim ? 1 : .9), .0056, rnd() < .3 ? 'white' : 'yellow', rim ? pick([226, 176, 70], [236, 196, 96]) : pick([246, 226, 150], [250, 238, 190], [240, 212, 120])); }
  // the road on the water: a pillar with golden edges close to the horizon, lying dashes nearer the shore
  for (let i = 0; i < 640; i++) {
    const near = Math.pow(rnd(), 1.9), el = -mix(.004, 1.15, near), wide = mix(.024, .040, clamp(near * 3, 0, 1)), up = near < .11 && rnd() < .62, edge = up && rnd() < .6, u = edge ? (rnd() < .5 ? -1 : 1) * mix(.86, 1.04, rnd()) : (rnd() * 2 - 1) * (up ? .8 : 1.25), gold = edge || rnd() < .42;
    add(6, u * wide, el, up ? Math.PI / 2 : (rnd() - .5) * .08, up ? mix(.016, .034, rnd()) : mix(.03, .062, rnd()) * (1 + near * 2.2), (up ? .0052 : mix(.0038, .0062, rnd())) * (1 + near * 4.5), gold ? 'yellow' : 'white', gold ? [220, 184, 62] : [246, 240, 222]);
  }
  const turn = [0, 3, 4, 1, 2, 7, 6, 5]; return inOrder(out, (_, at) => turn.indexOf(out[at + 3] | 0) + out[at + 7] * 57.3 % 1);   // wash, clouds, far shore, rings, rays, water, moon: painted in this order
}

// ---------- things that stand ----------
// His marks on the land. For each, the dash in the library most like it: in colour, in proportion, and cut from a stroke big enough to be seen from nearby. Broad ones become a few lying side by side.
async function hisMarks(w) {
  const st = w.scene.atlas.strokes, end = w.scene.atlas.ranges.wash_sky[0], rnd = random(12), out = [];
  const alike = (r, g, b, L, W) => { let best = 1e9, at = 0; for (let k = 0; k < 90; k++) { const j = rnd() * end | 0, t = st[j], e = Math.abs(t[4] - r) + Math.abs(t[5] - g) + Math.abs(t[6] - b) + 46 * Math.abs(Math.log((t[2] / t[3]) / Math.max(L / W, 1.2))) + Math.max(0, clamp(L * 130, 30, 110) - t[7]) * 1.1 + rnd() * 34; if (e < best) { best = e; at = j; } } return at; };
  for (const [x, y, z, dx, dy, dz, L, nx, ny, nz, W, r, g, b] of w.scene.marks) {
    await breathe();
    const lanes = clamp(Math.round(W / .09), 1, 9), parts = clamp(Math.round(L / Math.max(.75, W / lanes * 9)), 1, 7), cx = ny * dz - nz * dy, cy = nz * dx - nx * dz, cz = nx * dy - ny * dx;
    for (let i = 0; i < lanes; i++) for (let j = 0; j < parts; j++) { const s = ((i + .5) / lanes - .5) * W * .95, t = ((j + .5) / parts - .5) * L + (lanes > 1 ? (rnd() - .5) * L * .12 : 0), l = L / parts * (parts > 1 ? 1.18 : 1), k = 1 + (rnd() - .5) * .12, wd = W / lanes * (lanes > 1 ? mix(1.3, 2.1, rnd()) : 1); out.push(x + dx * t + cx * s, y + dy * t + cy * s, z + dz * t + cz * s, l, dx, dy, dz, wd, nx, ny, nz, alike(r, g, b, l, wd), pack(r * k, g * k, b * k)); }
  }
  // cracks the ice left in the rock: they wander downhill and fork now and then
  const R = w.scene.atlas.ranges, from = (n) => R[n][0] + rnd() * R[n][1] | 0, { h, plan } = relief, dark = ['navy', 'navy', 'violet', 'black', 'earth'], ink = [[50, 52, 92], [66, 60, 104], [104, 88, 124], [48, 44, 66], [112, 80, 92]];
  const crack = (x, z, a, n, wide) => {
    const which = rnd() * 5 | 0; let y = sample(h, x, z);
    for (let i = 0; i < n; i++) {
      const e = .5, gx = sample(h, x + e, z) - sample(h, x - e, z), gz = sample(h, x, z + e) - sample(h, x, z - e), m = Math.hypot(gx, gz); a += (rnd() - .5) * .5 + (m > .12 ? .12 * Math.sin(Math.atan2(-gx, -gz) - a) : 0);
      const l = mix(.45, .95, rnd()), u = x + Math.sin(a) * l, v = z + Math.cos(a) * l, q = sample(h, u, v); if (q < SEA + .15 || sample(plan, u, v) > .4) return; const L = Math.hypot(l, q - y), ny = 1 / Math.hypot(gx, 1, gz);
      if (rnd() < .86) out.push((x + u) / 2, (y + q) / 2 + .02, (z + v) / 2, L * mix(1.05, 1.3, rnd()), (u - x) / L, (q - y) / L, (v - z) / L, wide * mix(.7, 1.3, rnd()) * Math.min(1, (n - i) / 5 + .3), -gx * ny, ny, -gz * ny, from(dark[which]), pack(...ink[which].map((c) => c * mix(.9, 1.15, rnd())))); x = u; z = v; y = q; if (rnd() < .035) crack(x, z, a + (rnd() < .5 ? -1 : 1) * mix(.5, 1.1, rnd()), n / 3 | 0, wide * .8);
    }
  };
  for (let i = 0; i < 420; i++) crack(mix(-88, 88, rnd()), mix(-78, 64, rnd()), rnd() * TAU, mix(10, 42, rnd()) | 0, mix(.045, .10, rnd()));
  return new Float32Array(out);
}
const LEAF = [[60, 120, 44], [98, 144, 52], [142, 160, 62], [36, 92, 58], [172, 172, 58]], pickOf = (b, a) => a[b.rnd() * a.length | 0];
function bush(b, x, y, z, rx, ry, shade = 1) {                           // his little trees: a pale green ball with hanging dashes in it
  b.blob([x, y, z], [rx * .92, ry * .92, rx * .8], { L: .26, groups: ['leaf', 'wash_green'], colour: (n) => (n[1] > .2 ? [166, 176, 78] : [128, 150, 66]).map((v) => v * shade), dir: () => [0, 1, .02], sway: .3, per: 34, depth: .2 });
  b.blob([x, y, z], [rx, ry, rx * .9], { L: .24, groups: ['leaf', 'teal', 'black'], colour: () => { const c = pickOf(b, LEAF); return c.map((v) => v * shade); }, dir: () => [(b.rnd() - .5) * .2, 1, 0], sway: .5, per: 46, W: .055, depth: .3 });
}
function pine(b, [x, y, z, h], i, near) {                                // straight red trunks and a dark, level-hatched crown, as in his pictures of the shore at Åsgårdstrand
  const r0 = .11 + h * .012, lean = (b.rnd() - .5) * .05 * h, lz = (b.rnd() - .5) * .03 * h, at = (t) => [x + lean * t * t, y - .15 + h * t, z + lz * t * t]; let n = 0;
  const round = near ? 7 : 4, rows = Math.ceil(h / (near ? .55 : 1.0)); n = round * rows;
  for (let k = 0; k < n; k++) {
    const t = Math.min(.98, ((k / round | 0) + b.rnd() * .7) / rows), a = (k % round + (b.rnd() - .5) * .5) / round * TAU + t * 3, r = r0 * (1 - .72 * t), p = at(t), nx = Math.cos(a), nz = Math.sin(a), sun = nz; p[0] += nx * r; p[2] += nz * r;
    const rgb = sun > .35 ? pickOf(b, [[206, 118, 78], [226, 160, 104], [190, 96, 72]]) : sun > -.3 ? pickOf(b, [[132, 74, 78], [150, 84, 74], [98, 62, 88]]) : pickOf(b, [[70, 52, 92], [52, 48, 90], [94, 58, 82]]); b.stroke(p, [lean * t * 2 / h, 1, 0], (near ? .95 : 1.7) * (.8 + .5 * b.rnd()), { n: [nx, 0, nz], W: r * TAU / round * 2.1, groups: ['earth', 'navy', 'red'], rgb, pull: .9 });
  }
  const boughs = near ? 13 : 9;
  for (let k = 0; k < boughs; k++) {
    const t = mix(.52, 1, (k + .4) / boughs), p = at(t), reach = (.5 + h * .17) * Math.sqrt(1.06 - (t - .52) / .5) * mix(.75, 1.15, b.rnd()), a0 = k * 2.4 + i, m = near ? 13 : 6;
    for (let q = 0; q < m; q++) { const a = a0 + (b.rnd() - .5) * 2.6, s = Math.pow(b.rnd(), .6), dx = Math.cos(a), dz = Math.sin(a), lit = dz * s; b.stroke([p[0] + dx * reach * s, p[1] + (b.rnd() - .4) * .42 - s * .12 * reach, p[2] + dz * reach * s], [dx + (b.rnd() - .5) * .7, .10 - .2 * s, dz * .6], (near ? .62 : .95) * (.7 + .7 * b.rnd()), { W: near ? .15 : .26, groups: ['black', 'leaf', 'teal', 'navy'], rgb: lit > .4 && b.rnd() < .5 ? pickOf(b, [[120, 140, 60], [150, 150, 66], [84, 124, 74]]) : pickOf(b, [[28, 58, 52], [36, 74, 54], [30, 44, 74], [52, 88, 62]]), sway: .35, pull: .85 }); }
    if (k % 2 === 0) b.stroke([p[0] + Math.cos(a0) * reach * .3, p[1], p[2] + Math.sin(a0) * reach * .3], [Math.cos(a0), .18, Math.sin(a0)], reach * .8, { W: .05, groups: ['earth'], rgb: [104, 62, 74], pull: .9 });
  }
}

export default {
  about: {
    who: 'Edvard Munch', title: 'The Sun', when: 'Kragerø, 1910–11',
    lines: ['Oil on canvas, 4.5 by 7.7 metres. From his window', 'Munch saw the sun rise out of the sea; he painted light', 'as marks you could count.', '', 'Go down over the green hollow to the water, and wait there.'],
    credit: 'Scan: Munchmuseet, Oslo (Google Art Project).',
  },
  frame: { H: 862, HOR: 358, HW: 2.3, EYE },
  files: { ground: null, relief: 'ground.png', cover: 'cover.webp', plan: 'plan.png', way: 'walk.png' },
  height, eye, skyish: 0, rings: 8, full: 70, light: [1, .97, .95], sound: { wind: .5, water: .9 }, sky: false,
  background: (D, def, sh) => mine.background(D, sh, SUN, sh.NEAR, sh.FAR),
  programs: (D, def, sh, R) => ({ canvas: mine.canvas(D, sh, SUN), ground: mine.ground(D, sh, SUN, R), light: mine.sky(D, sh, SUN), his: mine.his(D, sh, SUN) }),
  // standing things take the evening too: from the stroke's own colour and its tint we know its colour by day
  solidTint: `uniform vec3 uSun; uniform float uNight; uniform vec4 uBeat;
  vec3 nightly(vec3 c) { float l = dot(c, vec3(.30, .55, .15)); vec3 q = c - l; vec3 n = l < .5 ? mix(vec3(.055, .075, .19), vec3(.20, .27, .50), l * 2.) : mix(vec3(.20, .27, .50), vec3(.63, .66, .84), (l - .5) * 2.); return clamp(n + q * vec3(.46, .30, .32), 0., 1.); }
  vec3 solidTint(vec3 tint, vec3 X, vec3 n, float seed) { vec3 mean = max(texelFetch(uTab, ivec2(int(a3.x), 1), 0).rgb, vec3(.05)), c = mean * tint; float r = acos(clamp(dot(normalize(X - uP), uSun), -1., 1.)); vec3 e = r - uBeat.xyz; e = exp(-e * e / (.0009 + .0045 * r * r)); float b = (e.x + e.y + e.z) * uBeat.w; c = mix(c, c + (c - dot(c, vec3(.33))) * .7 + .06, b); c = mix(c, nightly(c) * vec3(.80, .82, .90), smoothstep(0., .12, uNight * 1.12 - seed)); return c / mean; }`,
  uniforms(u, w, V, gl) { const s = w.state; if (u.uSun) gl.uniform3fv(u.uSun, s.sun ?? SUN); if (u.uNight) gl.uniform1f(u.uNight, s.night ?? 0); if (u.uBeat) gl.uniform4f(u.uBeat, ...(s.rings ?? [9, 9, 9]), V.mode ? 1 : .4 * ease(.2, 1, V.t)); },

  async setup(w) {
    const g = await w.pixels('relief'), way = await w.pixels('way'); N = g.w; const h = new Float32Array(N * N), lit = new Float32Array(N * N), ok = new Float32Array(N * N); await breathe(1); for (let i = 0; i < N * N; i++) { h[i] = (g.d[i * 4] * 256 + g.d[i * 4 + 1]) / 65535 * 34 - 14; lit[i] = g.d[i * 4 + 2] / 255; ok[i] = way.d[i * 4] / 255; }
    const green = await w.pixels('plan'), plan = new Float32Array(N * N); for (let i = 0; i < N * N; i++) plan[i] = green.d[i * 4] / 255; relief = { h, ok, lit, plan }; await breathe(1); w.state.sky = await w.pixels('sky'); PINES.length = 0; PINES.push(...w.scene.pines); w.state.lightData = await lightMarks(w); await breathe(); w.state.hisData = await hisMarks(w); w.state.sky = null; this.reset(w);
  },
  *solids(b, w) {
    const P = (px, py, z) => [(px - 800) / w.D.F * z, EYE - (py - w.D.HOR) / w.D.F * z, z], k = 11.7 / w.D.F;                       // the three little trees, where he painted them
    for (const [x, y, rx, ry] of [[1016, 660, 48, 50], [1032, 730, 34, 52], [1098, 668, 36, 34], [1108, 722, 40, 44], [1184, 716, 34, 44], [1160, 770, 34, 40], [1288, 748, 34, 28], [1258, 806, 36, 44], [1205, 846, 40, 24], [900, 786, 40, 34], [926, 834, 34, 34], [880, 840, 30, 28]]) { const [a, c, z] = P(x, y, 11.7); bush(b, a, c, z, rx * k, ry * k); yield; }
    for (const [x0, y0, x1, y1] of [[1110, 872, 1022, 700], [1110, 860, 1100, 700], [1116, 868, 1182, 740], [1218, 880, 1284, 760], [900, 880, 900, 800], [904, 878, 926, 830]]) for (let i = 0; i < 16; i++) { const t = (i + .5) / 16, p = P(mix(x0, x1, t), mix(y0, y1, t), 11.75), q = P(x1, y1, 11.75), o = P(x0, y0, 11.75); b.stroke([p[0] + (b.rnd() - .5) * .05, p[1], p[2]], [q[0] - o[0], q[1] - o[1], 0], .3, { W: .055, groups: ['leaf', 'earth', 'yellow'], rgb: pickOf(b, [[150, 156, 70], [120, 96, 60], [170, 150, 70]]) }); }
    const [bx, bz] = [-33.6, 80.2], on = (u, v, y) => [bx + u * .93 - v * .36, SEA + y, bz + u * .36 + v * .93];                 // the boat of The Voice, out of his sight behind the headland
    for (let i = 0; i < 90; i++) { const t = b.rnd() * 2 - 1, side = b.rnd() < .5 ? -1 : 1, v = side * .62 * (1 - t * t * .9), y = .08 + .42 * b.rnd() + .22 * t * t, top = y > .42 + .22 * t * t; b.stroke(on(t * 2.1, v, y), [.93, .16 * t, .36], .55 + .3 * b.rnd(), { n: [-.36 * side, .2, .93 * side], W: .085, groups: ['navy', 'earth', 'black'], rgb: top ? [176, 130, 88] : pickOf(b, [[70, 50, 70], [46, 50, 86], [96, 62, 66]]), pull: .8 }); }
    for (const [u, tall, dress] of [[-.75, 1.25, [236, 228, 222]], [.15, 1.15, [54, 56, 96]], [.95, 1.2, [176, 70, 62]]]) for (let i = 0; i < 30; i++) { const t = i / 30, r = .24 * (1 - .62 * t), a = i * 2.4, hair = t > .8; b.stroke(on(u + Math.cos(a) * r * .7, Math.sin(a) * r * .7, .35 + tall * t * (hair ? 1.02 : .86)), [.02, 1, 0], hair ? .24 : .50, { n: [Math.cos(a), 0, Math.sin(a)], W: hair ? .17 : .24 * (1.1 - .5 * t), groups: ['wash_rock', 'rose', 'navy'], rgb: hair ? (i & 1 ? [222, 176, 142] : [128, 74, 48]) : dress.map((v) => v * (.9 + .2 * b.rnd())), pull: .9 }); }
    yield; for (const [i, p] of PINES.entries()) { pine(b, p, i, i < w.scene.grove || Math.hypot(p[0], p[2]) < 30); yield; }
  },
  async build(w, { gl, UNIT, texture, buffer, addTexture }) {
    const { h, lit } = relief, d = new Float32Array(N * N * 4), s = SIZE / N; for (let j = 0; j < N; j++, await breathe()) for (let i = 0; i < N; i++) { const k = j * N + i, a = Math.max(i - 3, 0), b = Math.min(i + 3, N - 1), c = Math.max(j - 3, 0), e = Math.min(j + 3, N - 1); d.set([h[k], (h[j * N + b] - h[j * N + a]) / ((b - a) * s), (h[e * N + i] - h[c * N + i]) / ((e - c) * s), lit[k]], k * 4); }
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); addTexture(UNIT.uExtra, t);
    for (const [k, u] of [['cover', UNIT.uExtra2], ['plan', UNIT.uExtra3]]) { gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const i = await unpack(w.files[k]); addTexture(u, texture(i, { mips: false })); i.close?.(); }
    w.B.his = buffer(w.state.hisData, [4, 4, 4, 1], true); w.B.light = buffer(w.state.lightData, [4, 4, 1], true);
  },
  draw(w, V, gl) { if (V.t < .3) return; w.use(w.P.his, V); gl.bindVertexArray(w.B.his.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.his.n); },
  late(w, V, gl) { if (V.t < .3) return; this.marks(w, V, gl, 0); if (w.state.night > 0) this.marks(w, V, gl, 1); },
  marks(w, V, gl, turn) { const u = w.use(w.P.light, V); gl.uniform1i(u.uTurn, turn); gl.bindVertexArray(w.B.light.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.light.n); },

  // ---------- morning and night ----------
  reset(w) { Object.assign(w.state, { night: 0, dwell: 0, dark: false, sun: [...SUN], rings: [9, 9, 9], t: 0 }); },
  step(w, dt, me, calm) {
    const s = w.state; s.t += dt; const T = 7.5, v = .30, a = s.t % T; s.rings = [a * v + .02, (a + T) * v, a > .55 ? (a - .55) * v + .02 : 9];   // two rings close together, like a heartbeat, then a rest
    const low = me && me.z > 40 ? height(me.x, me.z) : 9; if (low < -7.4) s.dwell += dt; else if (low > -6.2) s.dwell = Math.max(0, Math.min(s.dwell, 5) - dt * 2); s.dark = s.dwell > 5 || (s.dark && s.dwell > 0);
    s.night = clamp(s.night + (s.dark ? dt / 15 : -dt / 11), 0, 1); const az = Math.atan2(SUN[0], SUN[2]), el = mix(Math.asin(SUN[1]), .056, ease(0, .7, s.night)); s.sun = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
  },

  walk(x, z, S) {
    if (!relief) return [x, z]; for (const p of PINES) { const dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz), r = .42; if (d < r) { x = p[0] + dx / (d || 1) * r; z = p[2] + dz / (d || 1) * r; } }
    if (free(x, z) || !free(S.x, S.z)) return [x, z]; const dx = x - S.x, dz = z - S.z;
    for (const a of [.35, -.35, .75, -.75, 1.15, -1.15]) { const c = Math.cos(a) * Math.cos(a), q = Math.cos(a) * c, p = Math.sin(a) * c, X = S.x + dx * q - dz * p, Z = S.z + dx * p + dz * q; if (free(X, Z)) return [X, Z]; } return [S.x, S.z];
  },
  tour: [[0, 1.2, -8.2, -.075, -.02], [4, .2, -2.6, -.01, -.01], [7, 0, 0, 0, 0], [9.5, 0, 0, 0, 0], [13.5, 0, 6.9, 0, -.02], [18, -.2, 13.6, -.10, -.03], [21.5, -.6, 18.6, -1.6, 0], [25.5, -1, 23.6, -3.05, .06], [27.5, -1.1, 25.2, -3.08, .06], [31.5, -1, 30.5, -1.7, .02], [36, -.4, 37.2, -.12, -.02], [44, .2, 49.4, .05, -.03], [51.5, -.6, 59.5, 0, -.02], [55, -1, 61, -.12, .02], [60, -1, 61.2, -.06, .10], [66, -1, 61.2, -.02, .0], [70, -1, 61.2, -.02, .0]],
};
const SUN = [-.04653, .07695, .99595];
