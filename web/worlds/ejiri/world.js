// Katsushika Hokusai, Ejiri in Suruga Province. A gust of wind on the Tokaido: a woman's papers, a hat, and Fuji, drawn with one line.
import { clamp, mix, ease, random, breathe, textureInSteps } from '../../engine/gl.js';
import { emptyArray, quality, calm } from '../../engine/world.js';
import { background, programs, STONE, CLEAR } from './print.js';
const DYKE = .3, BANK = .8, V3 = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); } };
const place = (D, px, py, z) => [(px - 800) / D.F * z, D.EYE + (D.HOR - py) / D.F * z, z];

// ---------- the ground plan, as in print.js ----------
let plan = null;                                                       // distance to the path, 1024 x 1024 over 192 m
function away(x, z) {
  if (!plan) return 4; if (z < -56) z = -112 - z; if (z > 136) { const n = Math.ceil((z - 136) / 64); x += 21.25 * n; z -= 64 * n; } let u = (((x + 90) % 384) + 384) % 384; if (u > 192) u = 384 - u;
  const a = clamp(u / 192 * 1024 - .5, 0, 1022.99), b = clamp((z + 56) / 192 * 1024 - .5, 0, 1022.99), i = a | 0, j = b | 0, s = a - i, t = b - j, p = (k) => plan[k]; const k = j * 1024 + i;
  return mix(mix(p(k), p(k + 1), s), mix(p(k + 1024), p(k + 1025), s), t) / 255 * 8 - 4;
}
const height = (x, z) => DYKE * (1 - ease(0, BANK, Math.min(away(x, z), Math.hypot(x - STONE[0], z - STONE[1]) - CLEAR)));

// ---------- the road the papers take ----------
// Out of her robe, through the places where he drew them, up, and along above the path; past the milestone it repeats, like the land.
const ROAD = [[-3.17, 1.9, 7.32], [-2.3, 2.05, 7.5], [-1.5, 2.1, 7.8], [-.62, 2.45, 8.1], [.1, 3.0, 8.4], [1.1, 3.35, 8.8], [2.5, 3.9, 9.4], [3.9, 4.8, 10.2], [4.9, 5.9, 12], [5.6, 6.7, 15.5], [5.2, 7.3, 21], [4.4, 7.6, 28], [5.6, 7.6, 36], [9.2, 7.3, 44], [12.8, 6.7, 51], [15.2, 6.8, 58], [16.2, 7.6, 65], [18.2, 8.4, 72]],
  ON = [[18.2, 8.4, 72], [18.6, 8.8, 81], [12, 8.6, 92], [6.6, 7.8, 103], [7, 7.9, 114], [2.2, 8.5, 125], [-3.05, 8.4, 136]], STEP = .25, SHIFT = [-21.25, 0, 64];
function trace(pts, before, after) {
  const p = [before ?? V3.add(pts[0], V3.add(pts[0], pts[1], -1)), ...pts, after ?? pts[pts.length - 1]], fine = []; for (let i = 1; i < p.length - 2; i++) for (let k = 0; k < 40; k++) { const t = k / 40, [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]]; fine.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
  fine.push(pts[pts.length - 1]); const out = [fine[0]]; let need = STEP; for (let i = 1; i < fine.length; i++) { let a = fine[i - 1]; const b = fine[i]; let l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (l >= need) { a = a.map((v, j) => mix(v, b[j], need / l)); out.push(a); l -= need; need = STEP; } need -= l; } return out;
}
const roadA = trace(ROAD, null, ON[1]), roadB = trace(ON, ROAD[ROAD.length - 2], V3.add(ON[1], SHIFT)), LA = (roadA.length - 1) * STEP, LB = (roadB.length - 1) * STEP;
function road(s) { let r = roadA, n = 0; if (s < 0) s = 0; if (s >= LA) { s -= LA; n = Math.floor(s / LB); s -= n * LB; r = roadB; } const a = s / STEP, i = Math.min(a | 0, r.length - 2), t = Math.min(a - i, 1), p = r[i], q = r[i + 1]; return [mix(p[0], q[0], t) + SHIFT[0] * n, mix(p[1], q[1], t), mix(p[2], q[2], t) + 64 * n]; }
function along(x, z) { let n = 0; while (z > 136) { z -= 64; n++; } const r = z > 72 ? roadB : roadA; let i = 0, j = r.length - 1; if (z <= 7.4) return 0; while (j - i > 1) { const m = (i + j) >> 1; if (r[m][2] < z) i = m; else j = m; } return (r === roadB ? LA : 0) + i * STEP + n * LB; }

// ---------- turning ----------
const spin = ([x, y, z], a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const facing = (r, u) => { const n = V3.cross(r, u), [a, b, c, d, e, f, g, h, i] = [r[0], u[0], n[0], r[1], u[1], n[1], r[2], u[2], n[2]], t = a + e + i; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(c + g) / s, (f + h) / s, s / 4, (d - b) / s]; } return q; };
const blend = (p, q, t) => { const s = p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0 ? -1 : 1, o = p.map((v, i) => mix(v, q[i] * s, t)), l = Math.hypot(...o) || 1; return o.map((v) => v / l); };

const STREAM = 104, GAP = 1.75, SPAN = STREAM * GAP, VIEWS = 8, HUT = [1.62, 20.3];
const BLOCK = [];                                                    // what stops the visitor: x, z, radius

export default {
  about: {
    who: 'Katsushika Hokusai', title: 'Ejiri in Suruga Province', when: 'Edo, about 1830–32',
    lines: ['Colour woodblock print, from the Thirty-six', 'Views of Mount Fuji. The sheet he printed', 'is small, about 25 by 37 cm.', '', 'Hold on to your hat, step over the frame', 'and follow the papers.'],
    credit: 'Scan: The Metropolitan Museum of Art, New York. The other views of Fuji: The Cleveland Museum of Art. All public domain (CC0).',
  },
  DYKE: DYKE.toFixed(2), BANK: BANK.toFixed(2),
  frame: { H: 1055, HOR: 503, HW: 2.1, EYE: 3.45 }, terrain: 'return 0.;', light: [1, .975, .92], sound: { wind: 1, leaves: .4 }, sky: false,
  files: { atlas: 'plate.jpg', sprites: 'cards.webp', sky: null, ground: null, map: 'map.png', grain: 'grain.jpg', views: 'views.jpg', reeds: 'reeds.bin' },
  height, background, programs, show: () => 0,
  eye(x, z) { return mix(3.45 - height(x, z), 1.6, ease(0, 4.5, Math.hypot(Math.max(0, Math.abs(x) - 4.6), z - 6.9))); },        // his height at the frame, your own a few steps from it, on every side
  walk(x, z, S) {
    for (let n = 0; n < 3; n++) for (const [a, b, r] of BLOCK) { const dx = x - a, dz = z - b, d = Math.hypot(dx, dz); if (d < r) { if (d < 1e-3) x = a + r; else { x = a + dx / d * r; z = b + dz / d * r; } } }
    return [x, z];
  },

  async setup(w) {
    BLOCK.length = 0; const { D, scene, files } = w, s = w.state; this.S = scene; scene.glyph = scene.cards.find((c) => c.kind === 'glyph').uv.map((v) => v.toFixed(5)); Object.assign(s, { T: 0, wind: .06, blow: 0, run: 0, land: null, posed: false, hat: 14 });
    const m = await w.pixels('map'); plan = new Uint8Array(1024 * 1024); for (let i = 0; i < plan.length; i++) { if (!(i & 65535)) await breathe(); plan[i] = m.d[i * 4]; }
    // reeds.bin: how many, how many shapes; the shapes; then every reed as eight half floats
    const raw = await files.reeds.arrayBuffer(), [n, lib] = new Float32Array(raw, 0, 4), half = new Uint16Array(raw, 16 + lib * 16), f16 = (h) => { const e = (h >> 10) & 31, f = h & 1023, g = h >> 15 ? -1 : 1; return e ? g * 2 ** (e - 15) * (1 + f / 1024) : g * 2 ** -14 * f / 1024; };
    s.shapes = new Float32Array(raw.slice(16, 16 + lib * 16)); const r = s.reeds = new Float32Array(n * 8); for (let i = 0; i < n; i++) { if (!(i & 255)) await breathe(); const v = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => f16(half[i * 8 + k])); r.set([v[0], v[1], v[2], v[7], v[3], v[4], v[5], v[6]], i * 8); }

    // Some leaves and twigs were measured a hand nearer than the paper, where nothing is drawn from the hall: they go just behind it, and stay in the same order.
    const behind = (z) => (z < 7.1 ? 7.1 - (7.1 - z) * .3 : z); for (const c of scene.cards) { if (c.kind === 'tuft') c.z = behind(c.z); if (c.line) for (const p of c.line) p[2] = behind(p[2]); }
    const rnd = random(5), all = [-2, -1, 1e3, 1e4], cards = [], card = (c, kind, z, seen = all, { at, size = 1 } = {}) => { const [x0, y0, x1, y1] = c.box, p = at ?? place(D, (x0 + x1) / 2, (y0 + y1) / 2, z); cards.push(...p, kind, (x1 - x0) / 2 / D.F * z * size, (y1 - y0) / 2 / D.F * z * size, rnd() * 6.28, 0, ...c.uv, ...seen); return p; };
    const of = (k) => scene.cards.filter((c) => c.kind === k), by = Object.fromEntries(scene.cards.map((c) => [c.name, c]));
    for (const c of of('man')) { const p = card(c, 1, c.z); BLOCK.push([p[0], p[2], .36]); }
    card(by.grove, 6, 19.6, [-2, -1, .33, .355]); card(by.hut, 6, 19.55, [-2, -1, .33, .355]);
    // the bushes round the shrine, set out in depth, with a few more behind it
    const bush = (n, dx, z, size, flat) => { const c = by[n], z0 = c.z, [x0, y0, x1, y1] = c.box, h = (y1 - y0) / 2 / D.F * z0 * size, x = ((x0 + x1) / 2 - 800) / D.F * z0 + dx; card(c, 4, z0, [.325, .35, 1e3, 1e4], { at: [x, height(x, z) + h * .93, z], size }); return [x, z]; };
    bush('blue', -.25, 19.5, 1); bush('spray1', -.1, 19.2, 1); bush('spray2', .3, 19.25, 1.05); bush('spray3', .45, 19.7, 1.05); bush('pine', .15, 21.2, 1.7); bush('blue', 1.7, 21.1, 1.15); bush('blue', .5, 21.7, 1.1); bush('spray3', -2.5, 21.2, .9); bush('spray1', -.75, 20.4, 1.1); bush('spray2', 1.2, 21.7, 1.2); bush('spray3', -.2, 22, .8);
    BLOCK.push([1.35, 20.45, 1.2], [2.1, 20.5, 1.25], [2.8, 20.55, 1.2], [STONE[0], STONE[1], .5]);   // one smooth lump round the shrine and its bushes, without corners to be caught in
    for (const [px, z] of [[305, 7.74], [339, 7.5]]) BLOCK.push([(px - 800) / D.F * z, z, .30]);

    // the crown: every tuft at its own depth. For the sides he did not see, tufts are hung along boughs turned about the trunks; those his paper cut off at the top give way to whole ones.
    const tufts = of('tuft'), whole = tufts.filter((c) => c.box[1] > 9 && c.box[2] - c.box[0] > 22), any = () => whole[rnd() * whole.length | 0], late = () => { const t = .10 + rnd() * .16; return [t, t + .08, 1e3, 1e4]; }, twigs = [];
    for (const c of tufts) card(c, 2, c.z, c.box[1] > 9 ? all : [-2, -1, .14, .22]);
    const turned = (line, a, up = 0) => { const [bx, , bz] = line[0]; return line.map(([x, y, z]) => [bx + (x - bx) * Math.cos(a) + (z - bz) * Math.sin(a), y + up, bz - (x - bx) * Math.sin(a) + (z - bz) * Math.cos(a)]); };
    const dress = (line, n) => { for (let i = 0; i < n; i++) { const t = .42 + .62 * Math.sqrt(rnd()), j = Math.min(line.length - 2, t * (line.length - 1) | 0), k = t * (line.length - 1) - j, c = any(), p = line[j].map((v, q) => mix(v, line[j + 1][q], k) + (rnd() - .5) * [.75, .6, .75][q]); p[0] += .12; card(c, 2, c.z, late(), { at: p }); } };
    for (const c of of('strip')) if (c.name.startsWith('limb')) { const line = c.line.map(([x, y, z]) => place(D, x, y, z)); for (const a of c.line.length > 5 ? [1.15, -1.25] : [.9]) { const l = turned(line, a * (.85 + .3 * rnd()), .03); twigs.push([c, l]); dress(l, c.line.length > 5 ? 12 : 5); } dress(line, 3); }
    for (let i = 0; i < 60; i++) { const px = 470 + 340 * rnd(), k = 1 - ((px - 640) / 340) ** 2; card(any(), 2, 7.6, all, { at: place(D, px, -22 - 85 * rnd() * k, 7.62 + (rnd() - .5) * 2.1) }); }

    // papers, leaves and the hat where he drew them
    s.first = of('paper').map((c, i) => { const cx = (c.box[0] + c.box[2]) / 2, k = clamp((cx - 300) / 1000, 0, 1), z = 7.36 + k * 2.9 * (cx > 480 ? 1 : .3) * (cx > 480 ? clamp((cx - 380) / 300, .4, 1) : 1), at = card(c, 3, z); let best = 1e9, s0 = 0; for (let j = 0; j < 90; j++) { const p = road(j * .25), d = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]); if (d < best) { best = d; s0 = j * .25; } } return { at, s0, off: V3.add(at, road(s0), -1) }; });
    for (const c of of('leaf')) card(c, 3, 7.9 + rnd() * 1.6); s.hatHome = card(by.hat, 3, 9.6);
    s.cards = new Float32Array(cards); await breathe();

    // trunks and boughs, as ribbons that always turn their print to the visitor
    const rib = []; const ribbon = (c, line, half, show = 0) => {
      const [u0, v0, u1, v1] = c.uv, n = line.length, P = line, row = (i, side) => { const t = i / (n - 1), T = V3.unit(V3.add(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)], -1)), k = (side + 1) / 2; return [...P[i], half * P[i][2] / D.F, ...T, side, ...(c.turned ? [mix(u0, u1, t), mix(v1, v0, k)] : [mix(u0, u1, k), mix(v0, v1, t)]), show, 0]; };
      for (let i = 0; i < n - 1; i++) for (const [a, b] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) rib.push(...row(i + a, b));
    };
    for (const c of of('strip')) ribbon(c, c.line.map(([x, y, z]) => place(D, x, y, z)), c.half); for (const [c, line] of twigs) ribbon(c, line, c.half * .85, .12);
    s.ribbons = new Float32Array(rib); await breathe();

    // the shrine and the milestone
    const built = [], face = (mid, from, a, b, c, d, col, glyph = 0) => { const L = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), sx = L(a, b), sy = L(a, d), v = [[a, 0, 0], [b, sx, 0], [c, sx, sy], [a, 0, 0], [c, sx, sy], [d, 0, sy]]; for (const [p, x, y] of v) built.push(...p, 0, x, y, sx, sy, ...col, glyph, ...mid, from); };
    const three = (mid, from, a, b, c, col) => { const h = (p, q, r) => { const u = V3.unit(V3.add(q, p, -1)), v = V3.add(r, p, -1), t = u[0] * v[0] + u[1] * v[1] + u[2] * v[2]; return Math.hypot(v[0] - u[0] * t, v[1] - u[1] * t, v[2] - u[2] * t); }, ha = h(b, c, a), hb = h(c, a, b), hc = h(a, b, c); for (const [p, x, y, z] of [[a, ha, 0, 0], [b, 0, hb, 0], [c, 0, 0, hc]]) built.push(...p, 0, x, y, x + 9, y + z, ...col, 0, ...mid, from); };
    const frameAt = ([x, z], yaw, y = 0) => (a, b, c) => [x + a * Math.cos(yaw) + c * Math.sin(yaw), y + b, z - a * Math.sin(yaw) + c * Math.cos(yaw)];
    const box = (M, mid, from, x0, x1, y0, y1, z0, z1, cols, glyph) => { const [f, r, t] = cols; face(mid, from, M(x0, y0, z0), M(x1, y0, z0), M(x1, y1, z0), M(x0, y1, z0), f, glyph); face(mid, from, M(x1, y0, z1), M(x0, y0, z1), M(x0, y1, z1), M(x1, y1, z1), f); face(mid, from, M(x1, y0, z0), M(x1, y0, z1), M(x1, y1, z1), M(x1, y1, z0), r); face(mid, from, M(x0, y0, z1), M(x0, y0, z0), M(x0, y1, z0), M(x0, y1, z1), r); face(mid, from, M(x0, y1, z0), M(x1, y1, z0), M(x1, y1, z1), M(x0, y1, z1), t); face(mid, from, M(x0, y0, z1), M(x1, y0, z1), M(x1, y0, z0), M(x0, y0, z0), r); };
    { const M = frameAt(HUT, -.45), c = [HUT[0], 1, HUT[1]], f = .325, red = [.74, .345, .235], dim = [.64, .275, .19], post = [.36, .45, .54], pale = [.93, .87, .75]; for (const x of [-.36, .30]) for (const z of [-.28, .22]) box(M, c, f, x, x + .06, 0, .58, z, z + .06, [post, post, post]); box(M, c, f, -.42, .42, .56, .62, -.35, .35, [pale, post, pale]); box(M, c, f, -.38, .38, .62, 1.16, -.31, .31, [red, dim, dim]); face(c, f, M(-.2, .74, -.316), M(.06, .74, -.316), M(.06, 1.04, -.316), M(-.2, 1.04, -.316), pale); face(c, f, M(-.2, .86, -.32), M(.06, .86, -.32), M(.06, 1.04, -.32), M(-.2, 1.04, -.32), [.55, .70, .70]);
      const e = .54, y = 1.08, t = 1.56, g = .52; for (const k of [-1, 1]) { face(c, f, M(-e, y, k * g), M(e, y, k * g), M(e, t, 0), M(-e, t, 0), red); face(c, f, M(-e, y - .05, k * g), M(e, y - .05, k * g), M(e, y, k * g), M(-e, y, k * g), pale); three(c, f, M(k * .385, 1.16, -.40), M(k * .385, 1.16, .40), M(k * .385, 1.53, 0), pale); face(c, f, M(k * e, y - .05, -g), M(k * e, y + .02, -g), M(k * e, t + .02, 0), M(k * e, t - .07, 0), pale); face(c, f, M(k * e, y - .05, g), M(k * e, y + .02, g), M(k * e, t + .02, 0), M(k * e, t - .07, 0), pale); } }
    { const yaw = s.stoneYaw = .12, M = frameAt(STONE, yaw, DYKE - .02), c = [STONE[0], 1, STONE[1]], f = .13, a = [.80, .81, .74], b = [.55, .64, .62], t = [.88, .86, .77]; box(M, c, f, -.34, .34, 0, .15, -.34, .34, [b, b, a]); box(M, c, f, -.18, .18, .15, 1.36, -.18, .18, [a, b, t], 1); const q = [[-.18, -.18], [.18, -.18], [.18, .18], [-.18, .18]]; q.forEach((p, i) => { const n = q[(i + 1) % 4]; three(c, f, M(p[0], 1.36, p[1]), M(n[0], 1.36, n[1]), M(0, 1.55, 0), i % 2 ? b : t); }); }
    s.built = new Float32Array(built);

    // where his other views come to rest: a ring round the stone, each with its head towards it; the red Fuji leans on the stone itself
    const r8 = random(21); s.homes = Array.from({ length: VIEWS }, (_, i) => {
      const red = i === 0, a = red ? Math.PI : Math.PI + [0, -.62, .62, -1.28, 1.28, -2.05, 2.05, 3.14][i] + (i === 7 ? 0 : (r8() - .5) * .12), d = red ? .46 : 1.72 + .24 * r8(), n = [Math.sin(a), 0, Math.cos(a)], f = [-n[0], 0, -n[2]], tilt = red ? 1.12 : .30 + .1 * r8(), tw = red ? .03 : (r8() - .5) * .35, r = [f[2] * Math.cos(tw) + f[0] * Math.sin(tw), 0, -f[0] * Math.cos(tw) + f[2] * Math.sin(tw)], ff = [-r[2], 0, r[0]], u = [ff[0] * Math.cos(tilt), Math.sin(tilt), ff[2] * Math.cos(tilt)], hw = red ? .50 : .46;
      return { view: i, order: red ? VIEWS - 1 : i - 1, at: [STONE[0] + n[0] * d, DYKE + (red ? .03 : .085) + Math.sin(tilt) * hw * .672, STONE[1] + n[2] * d], q: facing(r, u), hw, sway: r8() * 6.28 };
    });
    const g = random(9); s.kin = Array.from({ length: STREAM + s.first.length }, () => ({ ax: V3.unit([g() - .5, (g() - .5) * .8, g() - .5]), rate: (.30 + g() * .45) * (g() < .5 ? -1 : 1), ph: g() * 6.28, a: g() * 6.28, b: g() * 6.28, r: Math.sqrt(g()), jit: (g() - .5) * 1.2, bend: (g() - .5) * .9, twist: (g() - .5) * .8, size: .85 + g() * .4 }));
    s.sheets = new Float32Array((STREAM + s.first.length + VIEWS) * 12); s.shapeUV = new Float32Array(of('shape').slice(0, 18).flatMap((c) => c.uv)); s.wind4 = new Float32Array(4); s.hatAt = new Float32Array([0, 0, 0, 0]); s.hatQ = new Float32Array([0, 0, 0, 1]);
  },

  async build(w, { gl, UNIT, texture, buffer, unpack, addTexture }) {
    const s = w.state, turn = w.turn, put = async (u, k, o) => { const i = await unpack(w.files[k]); if (w.turn !== turn) return i.close?.(); const t = await textureInSteps(i, o); i.close?.(); if (w.turn !== turn) gl.deleteTexture(t); else addTexture(UNIT[u], t); return t; };
    await put('uGround', 'map'); const grain = await put('uExtra', 'grain', { wrapX: gl.REPEAT }); await put('uExtra4', 'views'); if (w.turn !== turn) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grain); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); addTexture(UNIT.uTab, texture(s.shapes, { data: [s.shapes.length / 4, 1] })); await breathe();
    const cut = w.tex.find(([u]) => u === UNIT.uSprites); if (cut) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, cut[1]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3); }
    Object.assign(w.B, { reeds: buffer(s.reeds, [4, 4], true), cards: buffer(s.cards, [4, 4, 4, 4], true), ribbons: buffer(s.ribbons, [4, 4, 4]), built: buffer(s.built, [4, 4, 4, 4]), sheets: buffer(s.sheets, [4, 4, 4], true, gl.DYNAMIC_DRAW) });
  },
  uniforms(u, w, V, gl) { gl.uniform4fv(u.uWind ?? null, w.state.wind4); },

  reset(w) { Object.assign(w.state, { T: 0, wind: .06, blow: 0, run: 0, land: null, posed: false, hat: 14 }); },
  step(w, dt, me) {
    const s = w.state; if (dt === 0) { s.posed = true; return; }
    if (me) {
      if (s.posed) { s.T = w.time; s.blow = s.T * 4; s.run = Math.max(s.T * 3.4, along(me.x, me.z) + 70); s.wind = .7; if (Math.hypot(me.x - STONE[0], me.z - STONE[1]) < 16) s.land = s.T - 60; } s.T += dt;
      const T = s.T, rise = ease(.2, 1.4, T), first = 1 - ease(5, 9, T), swell = .5 + .5 * Math.sin(T * .37 + 1.2 * Math.sin(T * .13)), want = calm * rise * Math.max(first, .34 + .66 * swell * swell); s.wind += (want - s.wind) * (1 - Math.exp(-dt * 1.8));
      if (s.land === null && T > 2 && Math.hypot(me.x - STONE[0], me.z - STONE[1]) < 15) s.land = T;
      const goal = along(me.x, me.z) + 13; s.hat += clamp((goal - s.hat) * (1 - Math.exp(-dt * .5)), -9 * dt, 9 * dt); s.run += dt * (1 + 3 * s.wind + 9 * rise * (1 - ease(2.4, 7, T)) + (T > 7 && s.run < goal + 60 ? 5 : 0));   // the first gust tears the whole sheaf away
    } else { s.land = null; s.T = Math.max(0, Math.min(s.T, .35) - dt); s.wind += (.06 - s.wind) * (1 - Math.exp(-dt * 2)); if (!s.T) { s.run = 0; s.hat = 14; } }
    s.posed = false; s.blow += dt * s.wind * 5.5 + dt * .15;
  },
  // Where every sheet is now. Runs once a frame, only when something is in the air.
  lay_(w, eye, still) {
    const s = w.state, T = still ? w.time : s.T, run = still ? Math.max(T * 3.4, along(eye[0], eye[2]) + 70) * ease(0, 1, T) : s.run, blow = still ? T * 4 : s.blow, on = ease(.02, .35, T), out = s.sheets, sv = along(eye[0], eye[2]), w0 = sv - 52; let n = 0;
    const near = Math.hypot(eye[0] - STONE[0], eye[2] - STONE[1]), land = still ? (near < 16 ? T - 60 : null) : s.land, set = (p, q, hw, bend, twist, view, show) => { if (show < .03) return; out.set([p[0], p[1], p[2], hw, q[0], q[1], q[2], q[3], bend, twist, view, show], n * 12); n++; };
    const fly = (k, at, off, keep, view = -1, more = 1) => { const wide = mix(.12, 2.1, ease(0, 26, at)) * k.r, p = road(at), u = run * .11, a = k.a + u * 1.3, b = k.b + u * 1.9, gone = 1 - ease(SPAN - 50, SPAN - 8, at - w0); const at3 = [p[0] + wide * Math.sin(a) + off[0] * keep, p[1] + wide * .8 * Math.sin(b) + .25 * Math.sin(u * 5 + k.a) * ease(4, 10, at) + off[1] * keep, p[2] + wide * .7 * Math.cos(a * .8) + off[2] * keep], to = V3.add(at3, eye, -1), d = Math.hypot(...to); if (d < 3.4) at3.forEach((v, i) => { at3[i] = eye[i] + to[i] / Math.max(d, .1) * (2.5 + d * .265); });
      set(at3, spin(k.ax, k.ph + k.rate * blow * .9), .25 * k.size * mix(.4, 1, ease(0, 2, at)) * mix(1, 1.45, ease(10, 30, at)) * (.3 + .7 * gone), k.bend + .3 * Math.sin(blow * .8 + k.a), k.twist, view, on * gone * more); };
    if (T > 0) {
      s.first.forEach((f, i) => { const at = f.s0 + run; if (at < w0 + SPAN) fly(s.kin[STREAM + i], at, f.off, Math.exp(-run / 9)); });
      for (let i = 0; i < STREAM; i++) { const k = s.kin[i], ph = i * GAP + k.jit, at = w0 + ((((run - ph - w0) % SPAN) + SPAN) % SPAN); if (at > 0 && at < run) fly(k, at, [0, 0, 0], 0); }
      if (land !== null) for (const h of s.homes) {
        const t = clamp((T - land - .3 - h.order * 1.15) / 4.2, 0, 1); if (t <= 0) continue; const e = 1 - (1 - t) ** 1.7, from = [STONE[0] - 2.6 + h.sway * .35, 7.2, STONE[1] - 2.2 + h.sway * .3], sw = (1 - e) * Math.sin(t * 13 + h.sway), rest = ease(.55, .97, t), flap = Math.sin(blow * 1.5 + h.sway) * s.wind;
        set([mix(from[0], h.at[0], e) + sw * 1.1, mix(from[1], h.at[1], e) + Math.abs(sw) * .35, mix(from[2], h.at[2], e) + (1 - e) * Math.cos(t * 9 + h.sway) * .9], blend(spin(V3.unit([.4, .3, .8]), h.sway + t * 9), h.q, rest), h.hw * mix(.55, 1, ease(0, .3, t)), mix(.7, .10 + .035 * flap, rest), mix(.4, .06, rest), h.view, on * ease(0, .06, t));
      }
      const p = road(still ? sv + 13 : s.hat), k = ease(.3, 3.4, T), low = 1 - .38 * ease(12, 24, still ? sv + 13 : s.hat), loop = [1.5 * Math.sin(blow * .21), 1.0 * Math.sin(blow * .33 + 1) + .5, 1.3 * Math.cos(blow * .21)]; const H = [p[0] + loop[0], p[1] * low + loop[1], p[2] + loop[2]].map((v, i) => mix(s.hatHome[i], v, k));
      s.hatAt.set([H[0], H[1], H[2], on]); const q = spin(V3.unit([.8, 0, .5 + .4 * Math.sin(blow * .17)]), .55 + .75 * Math.sin(blow * .25)), y = spin([0, 1, 0], blow * 1.6), [a, b, c, d] = q, [e, f, g, h] = y; s.hatQ.set([d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g]);
    } else s.hatAt[3] = 0;
    s.flying = n; s.wind4.set(still ? [.72, blow, 1, T] : [s.wind, blow, 1, T]); return n;
  },
  draw(w, V, gl) {
    const { P, B, state: s } = w, still = s.posed && V.mode === 1; if (s.posed && V.mode === 0) { s.T = 0; }
    const n = this.lay_(w, V.pos, still), bind = (k) => gl.bindVertexArray(B[k].a);
    w.use(P.limbs, V); bind('ribbons'); gl.drawArrays(gl.TRIANGLES, 0, B.ribbons.n);
    w.use(P.cards, V); bind('cards'); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.cards.n);
    {
      w.use(P.built, V); bind('built'); gl.drawArrays(gl.TRIANGLES, 0, B.built.n);
      let u = w.use(P.traced, V); gl.uniform1i(u.uSeg, 6); bind('reeds'); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, B.reeds.n);
      u = w.use(P.sown, V); gl.bindVertexArray(emptyArray()); const M = Math.round(quality.cells * .56), N = 2 * M + 2; gl.uniform1i(u.uN, N);
      for (let l = 0, R = 5; l < 6; l++, R *= 2) { const seg = [7, 6, 5, 4, 3, 3][l]; gl.uniform1i(u.uSeg, seg); gl.uniform1f(u.uCell, R / M); gl.uniform1f(u.uSpan, R); gl.uniform1i(u.uLevel, l); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * seg + 2, N * N); }
    }
    if (n) {
      gl.bindBuffer(gl.ARRAY_BUFFER, B.sheets.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.sheets, 0, n * 12); w.use(P.sheets, V); bind('sheets'); gl.drawArraysInstanced(gl.TRIANGLES, 0, 192, n);
      let u = w.use(P.leaves, V); gl.uniform4fv(u['uLeaf[0]'], s.shapeUV); gl.bindVertexArray(emptyArray()); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 260);
      u = w.use(P.hat, V); gl.uniform4fv(u.uHat, s.hatAt); gl.uniform4fv(u.uHatQ, s.hatQ); gl.drawArrays(gl.TRIANGLES, 0, 120);
    }
  },

  // A guided walk: seconds, x, z, yaw, pitch.
  tour: [[0, .5, -8.8, -.04, -.02], [6, 0, 0, 0, 0], [8, 0, 0, 0, 0], [12.5, .5, 6.3, .04, 0], [15.5, 1.8, 10.2, .1, .03], [18.5, 3.6, 12.6, -.2, .1], [21.5, 3.9, 13.9, -1.3, .1], [24.5, 3.4, 14.9, -2.6, .04], [26.5, 2.7, 15.5, -2.72, .04], [30, .6, 17.5, -1.6, .02],
    [33, -2.6, 18.9, -.5, .03], [36, -7, 19.9, 0, .05], [38, -8.3, 22.4, .1, .06], [41, -5.8, 26.7, -.1, .05], [44, -3, 31.4, .06, .08], [47, 1.6, 38.2, .24, .1], [50, 5.6, 44.2, .3, .12], [53, 8.9, 50, .5, .06], [56, 12.2, 52, .4, -.1], [59, 13.6, 52.6, .16, -.3], [64, 13.9, 52.9, .06, -.34], [68, 14.1, 51.9, -.04, -.08], [71, 14.2, 51.6, -.08, .02]],
};
