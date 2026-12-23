// Everything that stands up: trees, the pine of the Courtauld picture, houses, the viaduct, far hills. All of it in groups of parallel patches.
import { clamp, mix, ease } from '../../engine/gl.js';
import { vec } from '../../engine/brush.js';
import { land, E2 } from './land.js';
const { add, unit, cross } = vec, C2 = Math.cos(E2.yaw), S2 = Math.sin(E2.yaw), EY2 = land(E2.x, E2.z) + 1.6;
// The place seen at (px, py) in the Courtauld picture, d metres in front of Cézanne.
export const at2 = (px, py, d) => { const a = (px - 800) / E2.F * d; return [E2.x + a * C2 + d * S2, EY2 + (E2.HOR - py) / E2.F * d, E2.z - a * S2 + d * C2]; };
const at1 = (px, py, d) => [(px - 800) / 1505.88 * d, 2.4 + (800 - py) / 1505.88 * d, d];

export function* grow(b, w) {
  const rnd = b.rnd, P = w.scene.pal, tone = (p, t) => p[clamp(t * p.length | 0, 0, p.length - 1)], jit = (k) => (rnd() - .5) * k, eggs = [], blocks = w.state.blocks = [], boxes = w.state.boxes = [], G = { dark: ['green_dark', 'green_mid', 'tree_black'], mid: ['green_dark', 'green_mid', 'green_light'], light: ['green_mid', 'green_light', 'earth_green'], pine: ['needle', 'green_dark', 'green_mid'], bark: ['bark', 'tree_black'], trunk: ['tree_black', 'green_dark', 'earth_blue'] };
  const lit = (rgb, k) => rgb.map((v) => clamp(v * k, 0, 255));

  // An egg of leaves: patches in groups of five, side by side, each group turned its own way round the form and shifting its colour in steps.
  function crown(c, r, pal, { L = .8, W = L * .4, m = 5, cover = 2.6, groups = G.mid, sway = .35, low = -1, slant = .9, light = 0, spread = .5, inside = [], outline = true, wind = .5, ...rest } = {}) {
    const [rx, ry, rz] = r, area = 4 * Math.PI * Math.pow((Math.pow(rx * ry, 1.6) + Math.pow(rx * rz, 1.6) + Math.pow(ry * rz, 1.6)) / 3, 1 / 1.6), N = Math.max(8, area * cover / (L * W * m)), turn = rnd() * 6.28, f1 = rnd() * 6.28, f2 = rnd() * 6.28;
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + rnd()) / N; if (y < low) continue; const q = Math.sqrt(1 - y * y), az = i * 2.39996 + turn + jit(.3), n = [q * Math.cos(az), y, q * Math.sin(az)], t1 = unit(cross([0, 1, 0], n)), t2 = cross(n, t1), k = (1 - .3 * rnd() * rnd()) * (1 + .13 * Math.sin(3 * az + f1 + 2 * y) + .09 * Math.sin(5 * y + f2 - 2 * az));
      if (inside.some(([o, s]) => [0, 1, 2].reduce((a, h) => a + ((c[h] + n[h] * r[h] * k - o[h]) / s[h]) ** 2, 0) < .62)) continue;                     // buried in the next egg
      const base = tone(pal, clamp(.36 + light + .30 * y + .20 * n[0] + jit(spread), .02, .98)), a = (rnd() < .68 ? slant : slant + 1.3) + jit(.6), dir = add(t1.map((v) => v * Math.cos(a)), t2, Math.sin(a)), per = cross(n, dir), way = rnd() < .5 ? -1 : 1;
      for (let j = 0; j < m; j++) {
        const o = (j - (m - 1) / 2) * W * .82, e = jit(L * .35), p = [0, 1, 2].map((h) => c[h] + n[h] * r[h] * k + per[h] * o + dir[h] * e); const s = way * (j / (m - 1) - .5);
        b.stroke(p, [0, 1, 2].map((h) => dir[h] + jit(.22)), L * (.72 + .5 * rnd()), { W: W * (.8 + .45 * rnd()), groups, rgb: lit(base, 1 + s * .34), pull: .8, sway, ...rest });
      }
    }
    if (outline) eggs.push([c, r, L, wind]);
  }
  // A trunk or bough along points [x, y, z, radius].
  function limb(pts, pal = P.trunk, { groups = G.bark, step = 1.5, n = 6, sway = 0, ...rest } = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]], d = vec.sub(q, p), len = vec.len(d), u = unit(d), s1 = unit(cross(u, Math.abs(u[1]) > .8 ? [1, 0, 0] : [0, 1, 0])), s2 = cross(u, s1), r0 = p[3], L0 = clamp(r0 * 5, .22, .95), N = Math.max(2, Math.ceil(len / L0 * step));
      for (let k = 0; k < N; k++) for (let j = 0; j < n; j++) {
        const t = (k + rnd()) / N, r = mix(p[3], q[3], t), a = (j + rnd() * .8) / n * 6.283, nr = add(s1.map((v) => v * Math.cos(a)), s2, Math.sin(a)), c = add(add(p, d, t), nr, r * .72), l = .30 + .28 * nr[0] + .16 * nr[1] + jit(.3);
        b.stroke(c, add(u, [jit(.18), jit(.18), jit(.18)]), Math.min(L0, len * 1.2) * (.8 + .5 * rnd()), { W: r * (1.0 + .5 * rnd()), groups: r > .085 ? G.trunk : groups, rgb: tone(pal, l), pull: .85, sway, ...rest });
      }
    }
  }
  const trunk = (x, z, h, r, lean = [0, 0], o) => { const y = land(x, z) - .15; limb([[x, y, z, r * 1.25], [x + lean[0] * .4, y + h * .45, z + lean[1] * .4, r], [x + lean[0], y + h, z + lean[1], r * .7]], P.tc, { groups: ['tree_black', 'bark'], ...o }); };
  // A whole tree: trunk and a few eggs. kind: 'round', 'tall', 'pine', 'bush'
  function tree(x, z, h, kind = 'round', pal = P.tb, o = {}) {
    const y = land(x, z), L = clamp(h * .23, .5, 1.8), rr = () => .8 + .4 * rnd();
    if (kind === 'bush') { crown([x, y + h * .42, z], [h * .62 * rr(), h * .5, h * .6 * rr()], pal, { L, low: -.6, ...o }); blocks.push([x, z, h * .5]); return; }
    if (kind === 'tall') { crown([x, y + h * .52, z], [h * .13, h * .5, h * .13], pal, { L: L * .8, slant: 1.35, ...o }); blocks.push([x, z, h * .13 + .3]); return; }
    trunk(x, z, h * .5, h * .035, [jit(h * .12), jit(h * .1)]); blocks.push([x, z, .5]);
    if (kind === 'pine') for (let i = 0; i < 4; i++) crown([x + jit(h * .4), y + h * (.62 + .12 * i) - h * .03, z + jit(h * .4)], [h * (.34 - .04 * i) * rr(), h * .13, h * (.32 - .04 * i) * rr()], pal, { L, groups: G.pine, slant: .5, ...o });
    else {                                                              // three or four eggs of leaves, leaning one way
      const a0 = rnd() * 6.28, all = [[[x, y + h * .64, z], [h * .27 * rr(), h * .27, h * .27 * rr()]]]; for (let i = 0, m = h > 4.4 ? 3 : 2; i < m; i++) { const a = a0 + i * 2.2 + jit(.8), q = h * (.16 + .1 * rnd()), s = h * (.17 + .08 * rnd()); all.push([[x + Math.cos(a) * q, y + h * [.80, .55, .68][i] + jit(h * .06), z + Math.sin(a) * q], [s * 1.12, s * (.8 + .3 * rnd()), s * 1.12]]); }
      all.forEach(([c, r], i) => crown(c, r, pal, { ...o, L: L * (i ? .85 : 1), inside: all.filter((_, j) => j !== i), light: (o.light ?? 0) + jit(.2) }));
    }
  }

  // ---------- the trees of the painting, standing where he saw them ----------
  const T = w.scene.trees, egg = (k, pal, o) => crown(T[k].c, T[k].r, pal, { L: .62, W: .25, cover: 3.2, ...o });
  egg(11, P.ta, { groups: G.dark, slant: 1.15 }); yield; egg(12, P.tb, { L: .8, W: .32, slant: 1.0 }); yield; egg(13, P.tc, { L: .8, W: .32, groups: G.dark, slant: .8 }); egg(14, P.thick, { groups: G.dark, slant: 1.1 }); egg(15, P.bush, { groups: G.light }); yield;
  { const c = T[13].c; for (const [px, dx] of [[1125, 0], [1178, .16]]) { const p = at1(px, 1030, 15.6); trunk(p[0], 15.6, 3.6, .13, [dx - .25, .5]); blocks.push([p[0], 15.8, .55]); } crown([c[0] + .3, c[1] + .45, c[2] + 1.9], [2.0, 1.35, 1.8], P.tc, { groups: G.dark }); trunk(T[11].c[0], 12.9, 2.6, .10, [.05, .2]); trunk(T[12].c[0] + .2, 19.4, 2.2, .14, [-.1, .3]); }
  blocks.push([T[11].c[0], 12.8, 1.15], [T[12].c[0], 19.4, 1.25], [T[14].c[0], 11.6, .95], [T[15].c[0], 19.5, .8]);
  crown([T[12].c[0] - 1.1, T[12].c[1] - .4, 20.8], [1.5, 1.5, 1.3], P.tb, { L: .8, W: .32 }); crown([-3.7, 2.6, 14.3], [1.0, 1.35, 1.1], P.ta, { L: .62, W: .25, groups: G.dark }); blocks.push([-3.7, 14.3, 1.0], [-1.4, 20.8, 1.2]); yield;
  // the dark wood on the left bank
  for (const [x, y, z, a, c, d] of [[-10.6, 7.6, 24.6, 2.2, 3.4, 1.9], [-12.8, 6.4, 25.4, 2.4, 3.6, 2.2], [-8.4, 5.4, 25.0, 1.5, 2.4, 1.6], [-14.2, 9.4, 27.0, 2.3, 2.8, 2.2], [-15.8, 5.6, 25.6, 2.0, 3.0, 2.0], [-11.4, 4.0, 26.6, 2.4, 1.9, 1.8], [-18.4, 7.2, 27.4, 2.2, 3.3, 2.2]]) { crown([x, y, z], [a, c, d], P.wood, { L: 1.15, W: .46, cover: 2.3, groups: G.dark, slant: 1.05 }); blocks.push([x, z, Math.min(a, d) * .85]); trunk(x, z, y - land(x, z), .16, [jit(.5), jit(.5)]); yield; }
  yield;
  // the pine whose boughs hang into the top of the picture: it stands on the bank to the left, just out of view
  { const g = land(-9.6, 11.6); limb([[-9.6, g - .2, 11.6, .30], [-9.1, g + 2.2, 11.8, .25], [-8.2, g + 4.2, 12.2, .21], [-7.0, g + 5.8, 12.7, .16], [-5.6, 8.9, 13.2, .10]], P.trunk); limb([[-8.2, g + 4.2, 12.2, .15], [-6.0, 7.9, 12.9, .11], [-3.4, 8.7, 13.2, .08], [-.6, 9.0, 13.3, .05], [1.5, 8.9, 13.2, .03]], P.trunk); limb([[-7.0, g + 5.8, 12.7, .12], [-7.4, 10.4, 12.4, .08], [-6.4, 12, 12, .04]], P.trunk); blocks.push([-9.35, 11.7, 1.15]);
    for (const [c, r] of [[[-5.2, 8.5, 13.3], [2.6, 1.0, 1.7]], [[-1.6, 9.2, 13.4], [2.5, .85, 1.5]], [[1.0, 9.3, 13.3], [1.7, .7, 1.2]], [[-7.4, 8.4, 13.0], [1.9, 1.2, 1.7]], [[-4.0, 10.4, 12.7], [3.0, .9, 2.2]], [[-7.0, 11.2, 12.2], [2.6, 1.0, 2.2]], [[-9.6, 9.6, 11.8], [2.2, 1.0, 1.9]], [[-5.8, 12.3, 12.0], [1.9, .8, 1.6]], [[-8.6, 9.0, 9.8], [2.0, .8, 1.7]], [[-10.8, 10.8, 11.2], [1.8, .8, 1.7]]]) { crown(c, r, P.pine, { L: .86, W: .32, cover: 2.2, groups: G.dark, slant: .75, sway: .7, wind: 1 }); yield; } }
  yield;
  // bare shrubs in the orange earth
  for (const [px, py, d] of [[700, 1200, 9], [560, 1160, 9.8], [875, 1200, 9.1], [1000, 1250, 8]]) { const q = at1(px, py, d), y = land(q[0], d); blocks.push([q[0], d, .3]); for (let i = 0; i < 5; i++) { const a = jit(2.4), l = .5 + rnd() * .35; limb([[q[0], y, d, .024], [q[0] + a * .22, y + l * .5, d + jit(.3), .018], [q[0] + a * .6, y + l, d + jit(.6), .008]], P.tc, { n: 2, groups: ['tree_black', 'bark'] }); } }

  // ---------- the pine of the Courtauld picture ----------
  const D0 = 5.4, br = (r0, r1, pts, d0 = 5.6, d1 = 6.4) => limb(pts.map(([x, y], i) => { const t = i / (pts.length - 1), d = mix(d0, d1, t); return [...at2(x, y, d), mix(r0, r1, t) / 2 / E2.F * d]; }), P.trunk, { n: 5, sway: .15 });
  { const g = at2(195, 1156, D0), up = at2(38, 0, D0); limb([[g[0], g[1] - 1.1, g[2], .30], [...g, .235], [...at2(188, 860, D0), .215], [...at2(166, 600, D0), .21], [...at2(120, 330, D0), .20], [...at2(78, 150, D0), .185], [...up, .165], [up[0] - .3, up[1] + 1.6, up[2] + .1, .14], [up[0] - .2, up[1] + 3.2, up[2] + .3, .09], [up[0] + .2, up[1] + 4.6, up[2] + .2, .04]], P.trunk, { n: 8, step: 1.8 }); blocks.push([g[0], g[2], .85]);
    br(24, 13, [[80, 130], [120, 98], [150, 82], [200, 76], [260, 80], [320, 90], [380, 103], [440, 120], [500, 133], [560, 150]], 5.4, 5.9); br(12, 6, [[560, 150], [600, 165], [630, 185], [680, 202], [740, 225], [775, 245], [795, 268]], 5.9, 6.2); br(12, 7, [[550, 140], [610, 132], [690, 145], [740, 146], [790, 152], [840, 172], [880, 190], [915, 205], [950, 235], [970, 262], [978, 300]], 5.9, 6.6);
    br(9, 6, [[870, 190], [895, 215], [908, 245], [900, 275], [885, 310], [860, 335], [820, 345]], 6.4, 6.6); br(9, 6, [[450, 140], [442, 165], [458, 200], [455, 235], [430, 265], [420, 300], [416, 335], [402, 360], [360, 392]], 5.8, 6.1); br(9, 7, [[990, 125], [1100, 132], [1150, 118], [1240, 86], [1300, 78], [1440, 86], [1500, 100], [1550, 125], [1600, 160], [1700, 190]], 6.8, 7.4); br(6, 9, [[1010, 270], [1065, 282], [1140, 278], [1220, 255], [1300, 240], [1370, 222], [1450, 212], [1500, 232], [1600, 300], [1720, 330]], 6.8, 7.4);
    br(6, 9, [[1000, 480], [1060, 490], [1140, 502], [1250, 488], [1340, 492], [1420, 470], [1480, 445], [1600, 448], [1730, 420]], 6.8, 7.4); br(10, 5, [[222, 600], [270, 640], [320, 670], [380, 700], [440, 740], [530, 790]], 5.5, 6.2); br(9, 7, [[105, 512], [70, 500], [30, 485], [-60, 440], [-180, 400]], 5.4, 5.2); br(10, 7, [[95, 380], [50, 310], [0, 260], [-120, 230], [-260, 240]], 5.4, 4.9);
    // the second tree, to the right: the one the other boughs belong to
    const q = at2(1870, 700, 7.8), y = land(q[0], q[2]); limb([[q[0], y - .3, q[2], .26], [q[0] - .1, y + 2, q[2], .22], [...at2(1740, 420, 7.5), .16], [...at2(1720, 200, 7.4), .13], [...at2(1700, -150, 7.3), .1], [...at2(1650, -500, 7.2), .05]], P.trunk, { n: 7 }); blocks.push([q[0], q[2], .6]); yield;
    const st = w.state.view2, tuft = (p, dir, rgb, L, spread = .18) => { const u = [C2, 0, -S2], a0 = Math.atan2(dir[1], dir[0]); for (let j = 0; j < 4; j++) { const a = a0 + (j - 1.5) * .17; b.stroke([p[0] + u[0] * (j - 1.5) * spread * .4 + jit(.08), p[1] + jit(.08), p[2] + u[2] * (j - 1.5) * spread * .4 + jit(.3)], [u[0] * Math.cos(a), Math.sin(a), u[2] * Math.cos(a) + jit(.4)], L * (.7 + .5 * rnd()), { W: L * .3, groups: G.pine, rgb: lit(rgb, 1 + (j - 1.5) * .11), sway: .8, pull: .8 }); } };
    for (let i = 0; i < st.length; i += 8) { const kind = st[i + 6]; if ((kind !== 9 && kind !== 10) || st[i + 7] !== 1 || rnd() > .28) continue; const d = st[i + 5], p = at2(st[i], st[i + 1], d + jit(.9)); tuft(p, [Math.cos(st[i + 2]), -Math.sin(st[i + 2])], tone(kind === 9 ? P.needles : P.bough, .5 + .3 * Math.sin(st[i] * .021) * Math.sin(st[i + 1] * .03) + jit(.45)), .42); }
    for (const [x, y, d, a, c, e] of [[120, -420, 5.6, 1.5, .6, 1.3], [420, -330, 5.9, 1.3, .5, 1.2], [760, -190, 6.3, 1.5, .5, 1.2], [1150, -240, 6.8, 1.6, .5, 1.3], [1540, -260, 7.2, 1.5, .55, 1.3], [-160, 120, 5.2, 1.0, .7, 1.0], [-300, 330, 4.9, .9, .6, 1.0], [-120, -200, 5.2, 1.4, .6, 1.4], [1800, 40, 7.4, 1.3, .7, 1.3], [1840, 330, 7.4, 1.0, .5, 1.1], [1640, -620, 7.2, 1.2, .6, 1.2], [60, -900, 5.4, 1.3, .7, 1.2], [300, -760, 5.6, 1.1, .5, 1.1]]) { const p = at2(x, y, d); crown(p, [a, c, e], P.needles, { L: .5, W: .17, groups: G.pine, slant: .6, sway: .8, cover: 2.2, outline: false }); yield; }
  }
  yield;

  // ---------- the valley ----------
  const V = (px, py, d) => at2(px, py, d), O = { cover: 1.9 };
  for (const [px, d, h, kind] of [[1130, 95, 7, 'round'], [1165, 94, 7.5, 'tall'], [1290, 97, 6.5, 'round'], [1330, 95, 6, 'round'], [1385, 98, 5.5, 'round'], [1220, 93, 4, 'bush'], [1420, 101, 5, 'round'], [1480, 99, 4.6, 'bush'], [1550, 100, 4.6, 'round'], [980, 99, 5.5, 'tall'], [1010, 99, 5, 'tall'], [1050, 100, 5, 'round'], [900, 101, 4.4, 'round'], [840, 104, 4.4, 'round'], [780, 108, 4.6, 'round'], [700, 104, 4, 'bush'], [650, 104, 3.6, 'bush'], [915, 86, 3, 'bush'], [1115, 84, 2.6, 'bush'], [1200, 82, 2.6, 'bush'], [1375, 74, 2.2, 'bush'], [1400, 73, 2.4, 'bush'], [1087, 58, 2.4, 'tall'], [1103, 57.6, 2.5, 'tall']]) { const p = V(px, 700, d); tree(p[0], p[2], h, kind, P.copse, O); if (h > 5) yield; }
  yield;
  for (const [px, d, h] of [[470, 51, 4.6], [540, 49, 4.4], [610, 47, 5.2], [700, 45, 4.6], [780, 46, 5], [860, 48, 4.6], [660, 54, 3.6], [430, 58, 4], [330, 55, 4], [290, 62, 4], [60, 53, 5], [-40, 60, 5.5], [110, 58, 4.2]]) { const p = V(px, 900, d); tree(p[0], p[2], h, rnd() < .5 ? 'round' : 'bush', P.shrubs, { groups: G.light, light: .08, ...O }); yield; }
  yield;
  // along the way down, and to both sides
  for (const [x, z, h, kind, pal] of [[7.8, 28, 5.6, 'pine', 'tc'], [10.4, 33, 6.4, 'pine', 'tb'], [-3.4, 34, 5, 'round', 'thick'], [-6, 40, 6.2, 'pine', 'ta'], [6.8, 44, 5.6, 'round', 'tb'], [3.6, 52, 4.6, 'bush', 'thick'], [-13, 50, 5.4, 'round', 'tb'], [-15, 37, 6.6, 'pine', 'tc'], [15, 46, 7, 'pine', 'ta'], [18, 60, 5, 'round', 'tb'], [22, 38, 7.6, 'pine', 'wood'], [28, 50, 6.4, 'round', 'tc'], [9.6, 62, 4, 'bush', 'tb'], [-22, 47, 4.4, 'bush', 'shrubs'], [32, 66, 6, 'round', 'tb'], [42, 58, 7, 'pine', 'tc'],
    [13, 22, 6, 'pine', 'tc'], [17, 17, 5, 'round', 'tb'], [22, 24, 6.8, 'pine', 'ta'], [27, 12, 6, 'round', 'thick'], [15, 7, 3, 'bush', 'thick'], [33, 27, 7, 'pine', 'wood'], [-15, 6.5, 4.6, 'round', 'tb'], [-20, 12, 5.6, 'pine', 'ta'], [-24.5, 24.6, 4.6, 'round', 'tb'], [-36, 13, 4.4, 'round', 'ta'], [-34, 26, 3, 'bush', 'shrubs'],
    [6.5, 88, 3, 'bush', 'copse'], [22, 97, 3.6, 'bush', 'copse'], [33, 113, 5, 'round', 'copse'], [22, 122, 4.4, 'round', 'copse'], [46, 122, 5.6, 'tall', 'copse'], [50, 126, 5, 'round', 'copse'], [-10, 78, 3, 'bush', 'shrubs'], [28, 86, 5.6, 'tall', 'copse'], [30, 87.6, 5, 'tall', 'copse'], [60, 84, 5, 'round', 'copse'], [70, 100, 6, 'pine', 'copse'], [54, 104, 4.4, 'bush', 'copse'], [-34, 126, 5, 'round', 'copse'], [-50, 132, 5.6, 'pine', 'copse'], [-70, 122, 5, 'round', 'copse'], [-76, 84, 6, 'pine', 'shrubs'], [-84, 60, 7, 'pine', 'shrubs'], [-70, 44, 6, 'pine', 'ta'], [76, 60, 7, 'pine', 'tb'], [82, 122, 5, 'round', 'copse'],
    [5, -12, 6, 'pine', 'tc'], [-7, -10, 5, 'round', 'ta'], [-13, -18, 7, 'pine', 'wood'], [10, -21, 6.4, 'round', 'tb'], [2, -30, 7.4, 'pine', 'tc'], [-6, -34, 6.6, 'round', 'thick'], [18, -13, 5.8, 'round', 'thick'], [24, -28, 7.6, 'pine', 'wood'], [-24, -24, 7, 'pine', 'tb'], [-22, -6, 5, 'round', 'ta'], [34, -8, 6.6, 'pine', 'tc'], [-36, -8, 6.2, 'pine', 'thick'], [-34, -34, 7, 'round', 'wood'], [14, -42, 7, 'pine', 'ta'], [36, -40, 7, 'round', 'tb'], [-14, -46, 7.4, 'pine', 'tc'], [48, 14, 7, 'pine', 'tc'], [44, 34, 6, 'round', 'ta'], [-62, 6, 6.6, 'pine', 'tb'], [-58, 30, 4.6, 'round', 'shrubs'], [-66, 20, 5.6, 'pine', 'ta'], [-50, -4, 6, 'round', 'thick'], [-56, -26, 7, 'pine', 'wood'], [60, -14, 7, 'pine', 'thick'], [62, 32, 6.6, 'round', 'tb']]) { tree(x + jit(.6), z + jit(.6), h, kind, P[pal], { ...O, ...(pal === 'copse' || pal === 'shrubs' ? {} : { groups: pal === 'wood' ? G.dark : G.mid, light: pal === 'wood' ? 0 : .10 }) }); rnd(); yield; }

  // ---------- houses ----------
  const cell = (s, t, a, c) => { const q = Math.sin(Math.floor(s * a) * 12.9898 + Math.floor(t * c) * 78.233 + a) * 43758.5453; return q - Math.floor(q); };
  function plane(o, u, v, rgb, groups, { L = .8, slant = 1.2, inside, step = .22, flip } = {}) {
    const a = Math.max(1, Math.round(vec.len(u) / L / 1.3)), c = Math.max(1, Math.round(vec.len(v) / L / 1.3));
    b.face(o, u, v, { L, W: L * .44, per: 4.5 / (L * L * .44), groups, inside, flip, pull: .85, jitter: .12, dir: (s, t) => { const q = cell(s, t, a, c); return [Math.cos(q < .6 ? slant : slant - 1), Math.sin(q < .6 ? slant : slant - 1)]; }, colour: (s, t) => { const q = cell(s, t, a, c), f = (s * a) % 1; return lit(rgb, 1 + (q - .5) * .2 + (f - .5) * step).map((x, i) => x + (q - .5) * [16, 2, -16][i]); } });
  }
  const edge = (p, q, k = 2, r = .5) => { const d = vec.sub(q, p), l = vec.len(d); for (let j = 0; j < k; j++) for (let t = rnd() * .15; t < .95; t += (1.1 + rnd() * .5) * Math.min(1, 1.6 / l)) { const L = Math.min(1.7, l * .7) * (.7 + .5 * rnd()); b.stroke([0, 1, 2].map((i) => mix(p[i], q[i], Math.min(t + L / l / 2, 1 - L / l / 3)) + jit(.07)), add(d, [jit(.05 * l), jit(.05 * l), jit(.05 * l)]), L, { W: .1 + .06 * rnd(), groups: ['line'], rgb: [44, 54, 78], pull: .9 }); } };
  const OCHRE = [222, 164, 84], CREAM = [214, 186, 142], ROSE = [204, 140, 104], RED = [196, 98, 62], TILE = [212, 128, 74], PALE = [212, 180, 128], WG = ['field_ochre', 'earth_orange', 'earth_light', 'mount_cream'], RG = ['earth_red', 'earth_orange'], shade = (c, k) => [c[0] * k * .86, c[1] * k * .93, c[2] * k * 1.12];
  // cx, cz: middle; W, D: sides; H: height of the walls; a: the way it faces; roof: its height; hip: four slopes
  function house(cx, cz, W, D, H, a, wall, tile, { roof = H * .3, hip = false, over = .25, doors = [[.5, 0]], windows = [], L = clamp(H * .26, .6, 1.2), base } = {}) {
    const y = base ?? Math.min(land(cx - W / 2, cz), land(cx + W / 2, cz), land(cx, cz + D / 2), land(cx, cz - D / 2)) - .1, c = Math.cos(a), s = Math.sin(a), at = (u, h, v) => [cx + u * c + v * s, y + h, cz - u * s + v * c], X = (u, v, h = 0) => [u * c + v * s, h, -u * s + v * c], hw = W / 2, hd = D / 2; boxes.push([cx, cz, a, hw + .45, hd + .45]);
    plane(at(-hw, 0, -hd), X(W, 0), [0, H, 0], wall, WG, { L }); plane(at(-hw, 0, hd), X(W, 0), [0, H, 0], shade(wall, .8), WG, { L }); plane(at(-hw, 0, -hd), X(0, D), [0, H, 0], shade(wall, .72), WG, { L, slant: 1.9 }); plane(at(hw, 0, -hd), X(0, D), [0, H, 0], shade(wall, .93), WG, { L, slant: 1.4 });
    const o = over, R = roof;
    if (hip) { const k = Math.min(hw, hd) * .9; for (const [p, q, r2, tone_] of [[[-hw - o, -hd - o], [W + 2 * o, 0], [0, hd + o], 1.06], [[-hw - o, hd + o], [W + 2 * o, 0], [0, -hd - o], .8], [[-hw - o, -hd - o], [0, D + 2 * o], [hw + o, 0], .82], [[hw + o, -hd - o], [0, D + 2 * o], [-hw - o, 0], .97]]) plane(at(p[0], H, p[1]), X(...q), X(...r2, R), lit(tile, tone_), RG.concat(WG), { L, slant: 1.3, inside: (u, t) => Math.abs(u - .5) < .5 * (1 - t) + .04 }); for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) edge(at(u * (hw + o), H, v * (hd + o)), at(0, H + R, 0), 1); }
    else { for (const [v, k, t] of [[-1, 1, 1.05], [1, 1, .78]]) plane(at(-hw - o, H - R * o / hd, v * (hd + o)), X(W + 2 * o, 0), X(0, -v * (hd + o), R * (1 + o / hd)), lit(tile, t), RG, { L, slant: 1.35 }); for (const u of [-hw, hw]) { plane(at(u, H, -hd), X(0, D), [0, R, 0], shade(wall, u < 0 ? .72 : .93), WG, { L, inside: (q, t) => Math.abs(q - .5) < .5 * (1 - t) }); edge(at(u, H, -hd - o), at(u, H + R, 0), 1); edge(at(u, H, hd + o), at(u, H + R, 0), 1); } edge(at(-hw - o, H + R, 0), at(hw + o, H + R, 0), 2); }
    for (const v of [-1, 1]) { edge(at(-hw - o, H, v * (hd + o * .6)), at(hw + o, H, v * (hd + o * .6)), 2); for (const u of [-1, 1]) edge(at(u * hw, 0, v * hd), at(u * hw, H, v * hd), 1); }
    const hole = (u, h0, w0, h, v, col) => { const z = v < 0 ? -hd - .05 : hd + .05; for (let j = 0; j < 7; j++) b.stroke(at(u + jit(w0 * .5), h0 + h * (.25 + .5 * rnd()), z), [jit(.12), 1, 0], h * (.6 + .3 * rnd()), { W: w0 * .42, n: X(0, v), groups: ['earth_blue', 'mount_blue'], rgb: lit(col, .8 + .4 * rnd()), pull: .9 }); edge(at(u - w0 / 2, h0, z), at(u - w0 / 2, h0 + h, z), 1); edge(at(u - w0 / 2, h0 + h, z), at(u + w0 / 2, h0 + h, z), 1); };
    for (const [t] of doors) hole(mix(-hw, hw, t), 0, .95, 2.05, -1, [70, 86, 104]); for (const [t, h, v = -1] of windows) hole(mix(-hw, hw, t), h, .75, 1.05, v, [66, 92, 118]);
  }
  const hs = (px, d, ...r) => { const p = V(px, 900, d); house(p[0], p[2], ...r); };
  hs(330, 76, 4.7, 5, 5.7, .15, OCHRE, PALE, { hip: true, roof: 1.7, over: .8, windows: [[.3, 3.4], [.72, 3.4]], doors: [] }); hs(376, 74.6, 3.4, 4.6, 3.6, .15, [226, 176, 108], [218, 156, 104], { roof: .9, doors: [[.3]], windows: [] }); yield;
  yield; hs(588, 85, 4, 3.4, 2.7, .15, [206, 190, 150], TILE, { roof: .7 }); hs(1062, 77, 3.4, 3.4, 2.8, .1, CREAM, [150, 150, 150], { roof: .8 }); hs(1030, 53, 1.8, 1.9, 2.3, .15, ROSE, CREAM, { roof: .4, doors: [], windows: [] }); hs(800, 67, 3, 2.6, 2.1, .3, CREAM, RED, { roof: .8 }); yield;
  yield; house(16.6, 82.5, 8.5, 5.6, 4.6, -.35, CREAM, RED, { roof: 1.5, doors: [[.42]], windows: [[.15, 2.7], [.42, 2.8], [.75, 2.7], [.75, .9], [.3, 2.7, 1], [.7, 2.7, 1]] }); house(22.2, 80.6, 4, 4.6, 3, -.35, ROSE, TILE, { roof: 1.1, doors: [[.5]] }); house(3.6, 103, 6, 4.4, 3.6, .3, OCHRE, RED, { roof: 1.3, windows: [[.2, 1.9], [.8, 1.9]] }); yield;
  yield; house(60, 116, 7, 5, 4.2, -.5, CREAM, RED, { roof: 1.5, windows: [[.2, 2.4], [.8, 2.4]] }); house(-24, 137, 6, 4.4, 3.6, .1, CREAM, TILE, { roof: 1.3, windows: [[.25, 1.9], [.75, 1.9]] }); house(-60, 118, 5, 4, 3, .3, ROSE, RED, { roof: 1.2 }); house(40, 74, 5, 4.4, 3.4, -.6, OCHRE, TILE, { roof: 1.2, windows: [[.2, 1.7], [.8, 1.7]] }); yield;
  { // the farm's hedge, on its wall
    const p = V(472, 900, 78); for (const u of [-3, 0, 3]) crown([p[0] + u * C2, land(p[0], p[2]) + 2.7, p[2] - u * S2], [2.1, 2.9, 1.7], P.copse, { L: 1.0, groups: G.dark, slant: 1.4, light: -.12, ...O }); blocks.push([p[0] - 3, p[2] + .4, 1.9], [p[0], p[2], 1.9], [p[0] + 3, p[2] - .4, 1.9]); const q = V(402, 925, 74.5), e = V(546, 925, 74), h = 1.0; plane([q[0], land(q[0], q[2]) - .1, q[2]], [e[0] - q[0], land(e[0], e[2]) - land(q[0], q[2]), e[2] - q[2]], [0, h, 0], CREAM, WG, { L: .6 }); }

  // ---------- the viaduct ----------
  { const A = [12, 163], B = [96, 141], n = 19, y0 = -.9, u = [B[0] - A[0], 0, B[1] - A[1]], len = vec.len(u), U = unit(u), side = unit([u[2], 0, -u[0]]).map((v) => -v), p1 = len / n, half = .74, R = p1 / 2 - half, sp = 2.7, col = [196, 178, 142], GR = ['mount_cream', 'mount_grey', 'earth_light'];
    const put = (s, y, v, dir, L, W, rgb, o) => b.stroke([A[0] + U[0] * s + side[0] * v, y0 + y, A[1] + U[2] * s + side[2] * v], [U[0] * dir[0], dir[1], U[2] * dir[0]], L * (.85 + .3 * rnd()), { W: W * (.85 + .3 * rnd()), n: side.map((k) => k * Math.sign(v)), groups: GR, rgb, pull: .88, ...o }), ink = (s, y, v, dir, L) => put(s, y, v * 1.06, dir, L, .10, [44, 54, 78], { groups: ['line'] });
    for (let i = 0; i <= n; i++) { const c = i * p1, q = .92 + .16 * rnd(); blocks.push([A[0] + U[0] * c, A[1] + U[2] * c, 1.1]);
      for (const v of [-.9, .9]) { const g = v < 0 ? lit(col, q) : shade(lit(col, q), .8);
        for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) put(c + (k - 1) * .5, .35 + r * .78 + jit(.15), v, [jit(.16), 1], 1.05, .58, lit(g, 1 + (k - 1) * .10 + jit(.08)));                 // the pier
        for (const e of [-1, 1]) for (let r = 0; r < 3; r++) if (rnd() < .8) ink(c + e * half, .5 + r * 1.0, v, [jit(.05), 1], 1.1);
        if (i < n) { const m = c + p1 / 2; for (let k = 0; k < 9; k++) { const a = (k + .5) / 9 * Math.PI, cs = Math.cos(a), sn = Math.sin(a); put(m + cs * (R + .24), sp + sn * (R + .24), v, [-sn, cs], .82, .5, lit(g, 1.06 + jit(.12))); if (k % 2 === 0) ink(m + cs * R, sp + sn * R, v, [-sn, cs], .95); } }   // the ring of the arch
        for (let k = 0; k < 4; k++) put(c + jit(1.2), 3.7 + k * .22, v, [1, .25 + jit(.3)], 1.3, .5, lit(g, 1 + jit(.14)));
        if (i < n) for (let k = 0; k < 8; k++) put(c + (k % 4 + rnd()) / 4 * p1, 4.72 + (k >> 2) * .42, v, [1, jit(.05)], 1.7, .5, lit(g, (k >> 2 ? 1.1 : .97) + jit(.08))); }
      for (const e of [-1, 1]) for (let r = 0; r < 4; r++) b.stroke([A[0] + U[0] * (c + e * half) + jit(.5) * side[0], y0 + .4 + r * .85, A[1] + U[2] * (c + e * half) + jit(.5) * side[2]], [side[0] * .1, 1, side[2] * .1], 1.1, { W: 1.0, n: U.map((k) => k * e), groups: ['mount_grey', 'earth_blue'], rgb: [118, 124, 130].map((k) => k * (.9 + .2 * rnd())), pull: .88 });
      for (let k = 0; k < 4; k++) if (i < n) b.stroke([A[0] + U[0] * (c + k / 4 * p1), y0 + 5.42, A[1] + U[2] * (c + k / 4 * p1)], U, 1.8, { W: 1.9, n: [0, 1, 0], groups: GR, rgb: lit(col, 1.06), pull: .88 }); }
    for (const v of [-.9, .9]) for (const h of [5.42, 4.55]) edge([A[0] + side[0] * v * 1.06, y0 + h, A[1] + side[2] * v * 1.06], [B[0] + side[0] * v * 1.06, y0 + h, B[1] + side[2] * v * 1.06], v < 0 ? 2 : 1); }
  yield;

  // ---------- far hills, all the way round; the wood on the rise behind the frame ----------
  const plot = (az, t, a, c) => { const q = Math.sin(Math.floor(az * a) * 12.9898 + Math.floor(t * c) * 78.233) * 43758.5453; return q - Math.floor(q); }, out = (az) => Math.abs(az) > .76, hills = (r, y0, y1, pal, groups, L, lo, hi) => b.band(r, y0, y1, { L, groups, colour: (az, t) => { const q = plot(az, t, 16, 3); return lit(tone(pal, lo + (hi - lo) * (.25 * t + .75 * q)), 1 + (((az * 16) % 1 + 1) % 1 - .5) * .2); }, dir: (az, t) => (plot(az, t, 16, 3) < .6 ? [1, .5] : [1, -.45]), skip: (az) => !out(az), jitter: .12, pull: .85 });
  hills(420, -4, (az) => 34 + 16 * Math.sin(az * 2.3 + 1) + 9 * Math.sin(az * 5.1), P.far, ['mount_blue', 'mount_grey'], 30, .3, .8); yield; hills(300, -4, (az) => 19 + 9 * Math.sin(az * 3.1 + 2.2) + 5 * Math.sin(az * 7.3), P.ridge, ['mount_green', 'mount_grey', 'mount_blue', 'mount_rose'], 20, .1, .8); yield; hills(205, 0, (az) => 13 + 5 * Math.sin(az * 4.3 + .4) + 3 * Math.sin(az * 11), P.tb, ['green_mid', 'green_dark', 'mount_green'], 11, .15, .75); yield;

  // where the contour lines go: the strokes round each egg of leaves
  const R = w.scene.atlas.ranges.line, lines = w.state.lines = [];
  for (const [c, r, L, wind] of eggs) { const size = (r[0] + r[1]) / 2, n = Math.round(clamp(size * 4, 6, 11)); for (let again = 0; again < 2; again++) for (let i = 0; i < n; i++) { if (rnd() < (again ? .66 : .38)) continue; const per = 6.283 * size / n; lines.push(...c, (i + rnd() * .6) / n * 6.283, ...r, R[0] + (rnd() * R[1] | 0), per * (.8 + .9 * rnd()), clamp(L * .09, .03, .11) * (.6 + .7 * rnd()), rnd(), wind); } }
  w.state.count = [b.count, lines.length / 12];
}
