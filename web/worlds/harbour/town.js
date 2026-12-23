// Everything that stands still round the harbour: the parapet and quays, the plank bridge, the town, the limes, the sheds and the far woods.
import { clamp, mix, ease } from '../../engine/gl.js';
import { vec } from '../../engine/brush.js';
import { SEA, U, NN, THICK, onWall, top, T_BRIDGE, B0, BDIR, BLEN, BW, deckY, STAIR, STAGE, LAND0 } from './plan.js';
const { add, unit, cross, dot, len } = vec, SUN = unit([-.45, .62, -.64]), UP = [0, 1, 0];
export const lit = (c, n) => { const s = Math.max(0, dot(n, SUN)), k = .84 + .22 * s + .04 * n[1], cool = (1 - s) * .012; return [c[0] * (k - cool), c[1] * k, c[2] * (k + cool * 1.3)]; };
export const C = { slate: [104, 108, 118], slate2: [84, 88, 102], mauve: [122, 108, 104], tile: [168, 112, 84], cream: [236, 226, 194], tan: [192, 170, 140], grey: [196, 190, 176], pink: [214, 186, 166], white: [240, 234, 212], ochre: [202, 174, 118], stone: [172, 152, 118], leaf: [56, 62, 42], wood: [122, 98, 68], pale: [206, 186, 146], tar: [58, 52, 44] };

// Lays strokes on faces, with a thin wash of the same colour beneath them.
export class Kit {
  constructor(b, q) { this.b = b; this.q = q; this.r = b.rnd; }
  vary(c, k = .12) { const a = 1 + (this.r() - .5) * 2 * k, w = (this.r() - .5) * k * .8; return [c[0] * (a + w), c[1] * a, c[2] * (a - w)]; }
  // One flat face from corner o along u and v; n: outward. per: strokes per square metre.
  face(o, u, v, n, rgb, { L = 1, per = 1.35 / (L * L * .32), groups = ['white', 'dress'], inside, vary = .12, up = .5, wash = 1, kind = 0, rag = .1, jitter = .3, courses = 0, dir, pull = .8 } = {}) {
    const c = lit(rgb, n), lu = len(u), lv = len(v), U1 = unit(u), V1 = unit(v), N = lu * lv * per;
    if (wash) { if (inside) this.q.quad(o, add(o, u), add(add(o, v), u, .5), add(add(o, v), u, .5), c, { kind, rag }); else this.q.face(o, u, v, c, { kind, rag }); }
    for (let i = 0; i < N; i++) {
      const s = this.r(), t = this.r(); if (inside && !inside(s, t)) continue; let k = 1; if (courses) k = .9 + .2 * (((Math.floor(t * lv / courses) * 7.3 + Math.floor(s * lu / (courses * 2.1) + (Math.floor(t * lv / courses) % 2) * .5) * 3.7) % 1 + 1) % 1);
      const l = Math.min(L * (.6 + .8 * this.r()), Math.max(lu, lv) * .9), d = dir ? dir(s, t) : this.r() < up ? [0, 1] : [1, 0], th = Math.atan2(d[1], d[0]) + (this.r() - .5) * 2 * jitter, reach = l * .42, ds = Math.abs(Math.cos(th)) * reach / lu, dt = Math.abs(Math.sin(th)) * reach / lv;
      const p = add(add(add(o, u, clamp(s, Math.min(ds, .5), Math.max(1 - ds, .5))), v, inside ? t : clamp(t, Math.min(dt, .5), Math.max(1 - dt, .5))), n, this.r() * .012);
      this.b.stroke(p, [0, 1, 2].map((q) => U1[q] * Math.cos(th) + V1[q] * Math.sin(th)), l, { n, groups, rgb: this.vary(c.map((x) => x * k), vary), pull });
    }
  }
  dab(p, d, L, W, n, rgb, groups = ['dark'], opt = {}) { this.b.stroke(p, d, L, { n, W, groups, rgb, pull: .85, ...opt }); }
  // A thin thing: a post, a rail, a mast.
  rod(a, b, r, rgb, { groups = ['earth', 'ochre'], L = .8, kind = 0, some = 1 } = {}) {
    this.q.rod(a, b, r, rgb, { kind }); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = len(d), n = Math.max(1, Math.round(l / L * 1.7 * some)); if (!some) return;
    for (let i = 0; i < n; i++) { const t = (i + .5 + (this.r() - .5) * .6) / n; this.b.stroke(add(a, d, t), d, Math.min(l * 1.05, L * (.8 + .5 * this.r())), { W: r * 2.6 * (.7 + .5 * this.r()), groups, rgb: this.vary(rgb, .2), pull: .8 }); }
  }
}

// A house. (x, z): middle of its front at the ground. face: the way the front looks, 0 = +x, 1 = +z, 2 = -x, 3 = -z. w wide, d deep, h to the eaves, rh from there to the ridge.
// roof: 'long' = ridge along the front, 'gable' = the gable is the front, 'hip'.
export function house(k, { x, z, face = 0, w = 9, d = 9, h = 7, rh = 3, y = 0, wall = C.cream, tile = C.slate, roof = 'long', floors = 2, bays = 3, shop = 0, shutter = [146, 158, 160], detail = 1, sides = [1, 1, 1, 1], chimney = 1 }) {
  const N = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]][face], R = [-N[2], 0, N[0]], P = (a, b, c) => [x + R[0] * a + N[0] * c, y + b, z + R[2] * a + N[2] * c], S = (a, b, c) => [R[0] * a + N[0] * c, b, R[2] * a + N[2] * c], r = k.r;
  const den = .56 * detail, L = 1.25, o = { L, per: 3.6 * den, groups: ['white', 'dress', 'warm'] };
  if (sides[0]) k.face(P(-w / 2, 0, 0), S(w, 0, 0), S(0, h, 0), N, wall, o); if (sides[2]) k.face(P(-w / 2, 0, -d), S(w, 0, 0), S(0, h, 0), N.map((v) => -v), wall, { ...o, per: 2 * den });
  if (sides[1]) k.face(P(w / 2, 0, 0), S(0, 0, -d), S(0, h, 0), R, wall, { ...o, per: 3 * den }); if (sides[3]) k.face(P(-w / 2, 0, 0), S(0, 0, -d), S(0, h, 0), R.map((v) => -v), wall, { ...o, per: 3 * den });
  const tr = { L: 1.4, per: 3.2 * den, groups: ['roof', 'dark'], vary: .16, up: .75, jitter: .22 }, e = .3, tri = (s, t) => Math.abs(s - .5) * 2 < 1 - t;
  if (tile[0] > 140) tr.groups = ['brick', 'warm', 'earth'];
  if (roof === 'gable') {
    for (const s of [-1, 1]) { const n = unit(S(s * rh, w / 2, 0)); k.face(P(s * (w / 2 + e), h - e * rh / (w / 2), e), S(0, 0, -d - 2 * e), S(-s * (w / 2 + e), rh + e * rh / (w / 2), 0), n, tile, tr); }
    if (sides[0]) k.face(P(-w / 2, h, 0), S(w, 0, 0), S(0, rh, 0), N, wall, { ...o, inside: tri }); if (sides[2]) k.face(P(-w / 2, h, -d), S(w, 0, 0), S(0, rh, 0), N.map((v) => -v), wall, { ...o, inside: tri });
  } else {
    const hip = roof === 'hip' ? Math.min(w * .28, 2.6) : 0;
    for (const s of [0, 1]) { const n = unit(S(0, d / 2, s ? -rh : rh)), a = P(-w / 2 - (hip ? e : .1), h - e * .5, s ? -d - e : e), v = S(0, rh + e * .5, s ? d / 2 + e : -d / 2 - e); k.face(a, S(w + (hip ? 2 * e : .2), 0, 0), v, n, tile, { ...tr, wash: hip ? 0 : 1, inside: hip ? (q, t) => q * w > hip * t && (1 - q) * w > hip * t : undefined }); if (hip) k.q.quad(a, add(a, S(w + 2 * e, 0, 0)), add(add(a, v), S(w + e - hip, 0, 0)), add(add(a, v), S(hip + e, 0, 0)), lit(tile, n)); }
    for (const s of [-1, 1]) if (hip) k.face(P(s * (w / 2 + e), h - e * .5, e), S(0, 0, -d - 2 * e), S(-s * (hip + e), rh + e * .5, 0), unit(S(s * rh, hip, 0)), tile, { ...tr, inside: tri }); else if (sides[s < 0 ? 3 : 1]) k.face(P(s * w / 2, h, 0), S(0, 0, -d), S(0, rh, 0), S(s, 0, 0), wall, { ...o, inside: tri });
    for (let i = 0; i < w * .8; i++) k.dab(P((r() - .5) * (w - 2 * hip), h + rh + .02, -d / 2), S(1, 0, 0), 1.1, .16, null, [170, 160, 146], ['stone', 'dress']);
  }
  for (let i = 0; i < w * 1.2; i++) k.dab(P((r() - .5) * w, h - .08, .07), S(1, .02 * (r() - .5), 0), .9, .15, N, k.vary([150, 140, 124], .2), ['stone', 'dress']);              // the eaves
  for (let c = 0; c < chimney; c++) {
    const a = (c ? 1 : -1) * (roof === 'gable' ? w * .2 : w / 2 - .7), yy = h + rh * (roof === 'gable' ? .42 : roof === 'hip' ? .3 : .86), b = c % 2 ? [186, 132, 104] : [204, 178, 146], q = (i, j, m) => P(a + i, yy + j, -d / 2 + m);
    for (const [n, u, oo] of [[S(0, 0, 1), S(.9, 0, 0), q(-.45, 0, .3)], [S(0, 0, -1), S(.9, 0, 0), q(-.45, 0, -.3)], [S(1, 0, 0), S(0, 0, .6), q(.45, 0, -.3)], [S(-1, 0, 0), S(0, 0, .6), q(-.45, 0, -.3)]]) k.face(oo, u, [0, 1.7, 0], n, b, { L: .6, per: 7 * den, groups: ['brick', 'warm'], rag: .04 }); k.dab(q(0, 1.85, 0), S(1, 0, 0), .8, .22, null, [176, 104, 78], ['brick']);
  }
  // windows and doors: a dark touch, a pale one each side, a light one under it
  const front = (P2, S2, n, W, bays2, some) => { const fh = h / floors; for (let f = 0; f < floors; f++) for (let i = 0; i < bays2; i++) {
    if (r() > some) continue; const a = (i + .5) / bays2 * W - W / 2, wh = Math.min(fh * .52, 1.75), ww = Math.min(1, W / bays2 * .36), yy = f * fh + fh * .54, door = f === 0 && (i === (bays2 >> 1) || shop); const open = r() < .8;
    if (door) { k.dab(P2(a, 1.15, .05), UP, 2.5, ww * 1.25, n, shop ? [74, 76, 78] : k.vary([92, 88, 76], .3), ['dark', 'earth']); k.dab(P2(a, 1.1, .06), UP, 1.9, ww * .6, n, k.vary(shop ? [58, 60, 62] : shutter.map((v) => v * .72), .2), ['dark', 'roof']); if (shop) for (let j = 0; j < 9; j++) k.dab(P2(a + (r() - .5) * W / bays2 * .92, 2.75 + r() * .3, .35 + r() * .6), S2(1, 0, .1), .8, .3, unit(S2(0, 1, .7)), k.vary(shop > 1 ? [214, 164, 132] : [226, 214, 184], .1), ['warm', 'white']); continue; }
    k.dab(P2(a, yy, .04), UP, wh * 1.05, ww, n, k.vary([92, 98, 104], .25), ['roof', 'dark']); k.dab(P2(a + (r() - .5) * .2, yy + .1, .055), [0, 1, .1], wh * .6, ww * .45, n, k.vary([62, 66, 72], .3), ['dark', 'roof']); if (r() < .4) k.dab(P2(a + .1, yy + wh * .2, .06), UP, wh * .4, .14, n, [206, 214, 208], ['sky_blue', 'white']);
    if (open) for (const s of [-1, 1]) k.dab(P2(a + s * (ww * .5 + .2), yy, .06), UP, wh * 1.1, .34, n, k.vary(lit(shutter, n), .12), ['white', 'dress', 'roof']); k.dab(P2(a, yy - wh * .58, .07), S2(1, 0, 0), ww * 1.9, .13, n, k.vary(lit([236, 226, 200], n), .08), ['white']);
  } };
  if (sides[0] && bays) front(P, S, N, w, bays, .95); if (sides[1] > 1) front((a, b, c) => P(w / 2 + c, b, -d / 2 - a), (a, b, c) => S(c, b, -a), R, d, 2, .7); if (sides[3] > 1) front((a, b, c) => P(-w / 2 - c, b, -d / 2 + a), (a, b, c) => S(-c, b, a), R.map((v) => -v), d, 2, .7);
}

// People standing about: the townswoman who walks the quay, in fewer and broader touches and in their own clothes. A man wears a long coat.
export function folk(k, rows, x, y, z, { dress = [66, 64, 76], head = [238, 234, 224], man = false, apron = null } = {}) {
  const r = k.r, a = r() * 6.283, C = Math.cos(a), D = Math.sin(a), turn = ([p, q, s]) => [p * C + s * D, q, s * C - p * D], big = dress[0] + dress[1] + dress[2] > 330 ? ['dress', 'white'] : ['dark', 'roof'];
  for (const [px, py, pz, nx, ny, nz, dx, dy, dz, L, cr, cg, cb, group] of rows) {
    const face = py > 1.38; if (r() > (face ? .5 : z > 14 && z < 60 ? .19 : .12)) continue; const thin = man && py < 1 ? .52 + .2 * (1 - py) : 1, p = turn([px * thin, py, pz * thin]), cap = group === 'white' && face, tint = group === 'warm' ? null : cap ? [cr / 238, head] : group === 'white' ? null : group === 'dress' ? [cr / 150, apron ?? dress] : [cr / 63, dress];
    k.b.stroke([x + p[0], y + p[1], z + p[2]], turn([dx, dy, dz]), L * (face ? 1.25 : z > 14 && z < 60 ? 2.05 : 2.4), { n: turn([nx, ny, nz]), groups: group === 'warm' ? ['warm'] : cap ? [head[0] > 150 ? 'white' : 'dark'] : group === 'white' ? ['white'] : group === 'dress' && apron ? ['dress', 'white'] : big, rgb: k.vary(tint ? tint[1].map((v) => Math.min(255, v * tint[0])) : [cr, cg, cb], .08), pull: .9 });
  }
  k.q.quad([x - .24, y, z], [x + .24, y, z], [x + .1, y + 1.3, z], [x - .1, y + 1.3, z], dress, { kind: 1 }); k.q.quad([x, y, z - .24], [x, y, z + .24], [x, y + 1.3, z + .1], [x, y + 1.3, z - .1], dress, { kind: 1 });
}

// The clipped limes: one long dark mass on thin trunks, with light coming through beneath.
function limes(k, w, x, z0, z1, { gap = 5.4, y1 = 4.85, y0 = 1.65, half = 1.55, dense = 1 } = {}) {
  const r = k.r, G = (z) => w.height(x, z);
  for (let z = z0; z < z1; z += gap) {
    const g = G(z), c = [x + (r() - .5) * .3, g, z + (r() - .5) * .4], m = (y0 + y1) / 2, rr = [half, (y1 - y0) / 2 * (.94 + .16 * r()), gap * .56];
    k.rod([c[0], g, c[2]], [c[0] + .08, g + y0 + .5, c[2] + .06], .085, [74, 62, 48], { groups: ['earth', 'dark'], L: .7 });
    k.b.blob([c[0], g + m, c[2]], rr, { L: .9, per: 3.7 * dense, groups: ['leaf'], sway: .35, depth: .3, colour: (n) => { const s = .76 + .6 * Math.max(0, dot(n, SUN)), warm = r() < .16 ? 1.5 : 1; return [60 * s * warm, 68 * s * warm, 46 * s]; } });
    k.b.blob([c[0], g + m, c[2]], rr.map((v) => v * 1.02), { L: .5, per: 1.2 * dense, groups: ['grass', 'leaf'], sway: .5, depth: .1, colour: (n) => { const s = .6 + .7 * Math.max(0, dot(n, SUN)); return [112 * s, 114 * s, 70 * s]; } });
    k.q.quad([x + .3, g + y0 + .15, z - gap / 2], [x + .3, g + y0 + .15, z + gap / 2], [x + .3, g + y1 - .5, z + gap / 2], [x + .3, g + y1 - .5, z - gap / 2], [50, 54, 38], { rag: .5 }); k.q.quad([x + half, g + y0, z - gap / 2], [x + half, g + y0, z + gap / 2], [x + half * .7, g + y1, z + gap / 2], [x + half * .7, g + y1, z - gap / 2], [58, 62, 44], { kind: 1 });
  }
}
function tree(k, x, y, z, s, { trunk = 1.5, dark = 1, tall = 1 } = {}) {
  const r = k.r, lean = (r() - .5) * .5, puffs = []; k.rod([x, y, z], [x + lean * s, y + (trunk + 2) * s, z], .14 * s, [92, 78, 62], { groups: ['earth', 'dark'], L: .9 }); for (const q of [-1, 1]) k.rod([x + lean * .4 * s, y + trunk * .8 * s, z], [x + q * 1.1 * s, y + (trunk + 1.9) * s, z + q * .6 * s], .07 * s, [92, 78, 62], { groups: ['earth', 'dark'], L: .8 });
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + r() * .8, t = (i + .5) / 7, d = (1.75 - 1.35 * t) * s * (.7 + .5 * r()); puffs.push([[x + lean * s * t + Math.sin(a) * d, y + (trunk + .55 + 3.6 * tall * t + .5 * (r() - .5)) * s, z + Math.cos(a) * d], (1.35 - .55 * t) * s * (.8 + .45 * r())]); }
  for (const [c, q] of puffs) {
    const tone = .85 + .3 * r(); k.b.blob(c, [q, q * .72, q], { L: .78 * Math.sqrt(s), per: 2.6 / s, groups: ['leaf', 'grass', 'roof'], sway: .6, depth: .55, colour: (n) => { const v = (.78 + .55 * Math.max(0, dot(n, SUN))) * dark * tone, w = r(); return w < .26 ? [132 * v, 134 * v, 92 * v] : w < .4 ? [108 * v, 118 * v, 104 * v] : [80 * v, 88 * v, 62 * v]; } });
    k.q.quad([c[0] - q * .7, c[1] - q * .42, c[2]], [c[0] + q * .7, c[1] - q * .42, c[2]], [c[0] + q * .5, c[1] + q * .42, c[2]], [c[0] - q * .5, c[1] + q * .42, c[2]], [84, 90, 66], { kind: 1 }); k.q.quad([c[0], c[1] - q * .42, c[2] - q * .7], [c[0], c[1] - q * .42, c[2] + q * .7], [c[0], c[1] + q * .42, c[2] + q * .5], [c[0], c[1] + q * .42, c[2] - q * .5], [84, 90, 66], { kind: 1 });
  }
}
function bush(k, x, y, z, a, h, d = a, tone = [104, 106, 70]) { const r = k.r; k.b.blob([x, y + h * .42, z], [a, h * .6, d], { L: Math.min(.55 * Math.sqrt(h), 1), per: 4.4 / Math.max(h, .8), groups: ['grass', 'leaf', 'earth'], sway: .5, low: -.7, colour: (n) => { const v = .74 + .5 * Math.max(0, dot(n, SUN)), w = r() < .25 ? 1.25 : 1; return tone.map((c) => c * v * w); } }); }

export function* town(b, q, w) {
  const k = new Kit(b, q), r = k.r, G = (x, z) => w.height(x, z), W = w.scene.water, plan = w.state.plan; let mark = b.out.length; const pause = () => { if (b.out.length - mark > 5600) { mark = b.out.length; return true; } return false; };

  // ---------- quay walls ----------
  (w.state.tally ??= []).push(['quay walls', b.count]);
  const STONE = { groups: ['stone', 'ochre', 'dress'], vary: .16, up: .12, jitter: .12 };
  for (let i = 1; i < W.length; i++) {
    const [ax, az, s] = W[i], [bx, bz, s2] = W[(i + 1) % W.length], l = Math.hypot(bx - ax, bz - az); if (Math.abs(ax) > 130 || Math.abs(bx) > 130 || Math.max(az, bz) > 340 || Math.min(az, bz) < -90) continue;
    const n = [-(bz - az) / l, 0, (bx - ax) / l], mid = [(ax + bx) / 2, (az + bz) / 2], out = plan.at(mid[0] + n[0], mid[1] + n[2])[0] < 0 ? 1 : -1, N = n.map((v) => v * out), parts = Math.ceil(l / 9);
    for (let j = 0; j < parts; j++) {
      const a = [mix(ax, bx, j / parts), mix(az, bz, j / parts)], c = [mix(ax, bx, (j + 1) / parts), mix(az, bz, (j + 1) / parts)], ga = plan.at(a[0] - N[0] * 1.2, a[1] - N[2] * 1.2)[1], gb = plan.at(c[0] - N[0] * 1.2, c[1] - N[2] * 1.2)[1], g = (ga + gb) / 2, far = Math.hypot(a[0] - clamp(a[0], -80, 60), a[1] - clamp(a[1], -44, 150));
      if (s > 0) { const e = s2 > 0 ? (s + s2) / 2 : s, m = (p, t) => { const x = p[0] - N[0] * e * t, z = p[1] - N[2] * e * t; return [x, plan.land(x, z), z]; }, col = ax < 0 ? [196, 168, 112] : [150, 132, 78]; q.quad([a[0], SEA, a[1]], [c[0], SEA, c[1]], m(c, .5), m(a, .5), col.map((v) => v * .82), { kind: 1 }); q.quad(m(a, .5), m(c, .5), m(c, 1.1), m(a, 1.1), col, { kind: 1 });
        // a sloping bank: broad touches along it, wet and dark at the foot, turf hanging over the top
        if (far <= 0 && Math.max(a[1], c[1]) < 150) for (let i = 0, LB = Math.min(1.5, .45 * l / parts + .3), M = l / parts * Math.hypot(e, 2.4) * (l < 5 ? 5 : .72) * (1.5 / LB) ** 2; i < M; i++) { const t = r() ** (l < 5 ? 1.3 : .85) * 1.02 + .02, u = r(), p = [mix(a[0], c[0], u), mix(a[1], c[1], u)], P0 = m(p, t), P1 = m(p, Math.min(t + .06, 1.1)), up = unit([P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]]), n2 = unit(cross(up, unit([c[0] - a[0], 0, c[1] - a[1]]))), nn = n2[1] < 0 ? n2.map((v) => -v) : n2, turf = t > .62 + .25 * r(), base = turf ? (ax < 0 ? [172, 160, 96] : [146, 142, 74]) : t < .22 ? [96, 86, 58] : ax < 0 ? [186, 158, 106] : [142, 122, 78];
          P0[1] += .03; const LL = LB * (.6 + .7 * r()); b.stroke(P0, unit([c[0] - a[0] + (r() - .5) * 2, up[1] * (r() - .5) * 3, c[1] - a[1] + (r() - .5) * 2]), LL, { W: LL * (.16 + .1 * r()), n: nn, groups: turf ? ['grass', 'ochre'] : ['earth', 'ochre', 'stone'], rgb: k.vary(lit(base, nn), .1), pull: .88 }); }
        continue; }
      const u = [c[0] - a[0], 0, c[1] - a[1]], big = far > 0 ? 2.6 : 1.15; k.face([a[0], SEA - .12, a[1]], u, [0, g - SEA + .13, 0], N, ax < 0 ? C.ochre : [184, 160, 116], { ...STONE, L: big, per: 1.3 / (big * big * .32), courses: .5, rag: 0 });
      if (far <= 0) { k.face([a[0] + N[0] * .02, SEA - .1, a[1] + N[2] * .02], u, [0, .55, 0], N, [104, 92, 62], { L: .9, per: 2.6, groups: ['earth', 'stone', 'leaf'], wash: 0, up: .2 });                 // weed and wet at the waterline
        for (let t = 0; t < l / parts; t += 1.5) k.dab([a[0] + u[0] * t / (l / parts) + N[0] * .05, g - .1, a[1] + u[2] * t / (l / parts) + N[2] * .05], u, 1.7, .24, N, k.vary([214, 194, 150], .1), ['ochre', 'dress']); }
    } if (pause()) yield;
  }
  // iron rings, bollards and their ropes
  for (const z of [-20, -8, 18, 34, 47, 84, 97, 110, 124, 138]) { const x = plan.at(-31, z)[0] < .6 ? -32.2 : -31.2, g = G(x, z); for (let i = 0; i < 16; i++) { const a = r() * 6.283; b.stroke([x + Math.sin(a) * .13, g + r() * .5, z + Math.cos(a) * .13], [0, 1, 0], .26, { groups: ['dark'], rgb: k.vary([74, 66, 56], .25) }); } for (let i = 0; i < 5; i++) b.stroke([x + (r() - .5) * .3, g + .52, z + (r() - .5) * .3], [1, 0, r() - .5], .26, { groups: ['dark', 'stone'], rgb: [112, 100, 82] }); }

  // ---------- the parapet ----------
  (w.state.tally ??= []).push(['the parapet', b.count]);
  for (let t = -45, step; t < .3; t += step) {
    const near = t >= -9; step = near ? .5 : Math.min(3, Math.max(.3, (t < T_BRIDGE - BW - .2 ? T_BRIDGE - BW - .2 : -9) - t)); if (t >= T_BRIDGE - BW - .3 && t < T_BRIDGE + BW + .2) step = T_BRIDGE + BW + .2 - t; const e = Math.min(t + step, .32); if (Math.abs(t + step / 2 - T_BRIDGE) < BW + .2) { const [x, z] = onWall(t, 0); k.face([x, SEA - .1, z], [U[0] * step, 0, U[1] * step], [0, deckY(0) - SEA - .1, 0], [-NN[0], 0, -NN[1]], [150, 130, 98], { ...STONE, L: .8, per: 6.2, courses: .42, rag: 0 }); continue; }
    const p = (s, d, y) => { const [x, z] = onWall(s, d); return [x, y ?? top(z), z]; }, l = e - t, u = [U[0] * l, 0, U[1] * l], size = near ? .2 : .36, g = Math.min(plan.at(...onWall(t, 1))[1], plan.at(...onWall(e, 1))[1]) - .05, n = [NN[0], 0, NN[1]], N = n.map((v) => -v), ya = p(t, 0)[1], yb = p(e, 0)[1], y = Math.min(ya, yb), low = (q) => { q[1] -= .012; return q; };
    k.face(p(t, 0, SEA - .1), u, [0, y - SEA + .08, 0], N, [150, 130, 98], { ...STONE, L: near ? .6 : .8, per: near ? 11 : 6.2, courses: .42, rag: 0 });
    q.quad(low(p(t, 0)), low(p(e, 0)), low(p(e, THICK)), low(p(t, THICK)), lit([132, 113, 84], UP), { rag: 0 }); q.quad(p(t, THICK, g), p(e, THICK, g), low(p(e, THICK)), low(p(t, THICK)), lit([118, 100, 72], n), { rag: 0 });
    // her brown and grey-violet scrubbing along the top, lighter where the edge is worn
    for (let i = 0, M = (near ? 105 : 26) * l; i < M; i++) { const s = t + r() * l, c = r(), d = c < .14 ? .025 : c > .9 ? THICK - .02 : .03 + r() * (THICK - .06), L = size * (.6 + .9 * r()), [x, z] = onWall(s, d), warm = r(), edge = c < .14 || c > .9; b.stroke([x, top(z) + .004 + r() * .008, z], edge ? [U[0], 0, U[1]] : [U[0] + (r() - .5) * .9, 0, U[1] + (r() - .5) * .9], L, { n: UP, groups: warm < .45 ? ['stone'] : warm < .8 ? ['earth', 'stone'] : ['ochre', 'dress'], rgb: k.vary(edge ? [170, 148, 112] : warm < .3 ? [124, 112, 100] : warm < .8 ? [138, 117, 86] : [172, 150, 112], .14), pull: .8 }); }
    for (let i = 0, H = (near ? 80 : 20) * l; i < H; i++) { const s = t + r() * l, [x, z] = onWall(s, THICK + .006), yy = mix(g, top(z), r()); b.stroke([x, yy, z], [U[0], (r() - .5) * .8, U[1]], size * .95 * (.6 + .9 * r()), { n, groups: ['earth', 'stone'], rgb: k.vary(yy < g + .12 ? [104, 98, 52] : [116, 99, 71], .18), pull: .8 }); }
    if (t > -40 && r() < .6 * step + .1) { const [x, z] = onWall(t + r() * step, THICK + .12); bushy(b, x, G(x, z), z, .2 + .16 * r(), r); }
    if (pause()) yield;
  }
  { const [x, z] = onWall(.32, 0); k.face([x, SEA, z], [NN[0] * THICK, 0, NN[1] * THICK], [0, top(z) - SEA, 0], [U[0], 0, U[1]], [130, 112, 82], { ...STONE, L: .4, per: 26, rag: .02 }); for (const s of [-1, 1]) { const [x, z] = onWall(T_BRIDGE + s * (BW + .25), 0); k.face([x, SEA, z], [NN[0] * THICK, 0, NN[1] * THICK], [0, top(z) - SEA, 0], [U[0] * -s, 0, U[1] * -s], [140, 120, 90], { ...STONE, L: .5, per: 12, rag: .02 }); } }
  { const { x0, x1, z0, z1, y } = LAND0, c = [146, 126, 96]; k.face([x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], UP, c, { ...STONE, L: .4, per: 30, rag: 0 }); k.face([x0, SEA - .1, z1], [x1 - x0 - .4, 0, 0], [0, y - SEA + .1, 0], [0, 0, 1], c, { ...STONE, L: .7, per: 7, rag: 0 }); k.face([x0, SEA - .1, z0], [x1 - x0, 0, 0], [0, y - SEA + .1, 0], [0, 0, -1], c, { ...STONE, L: .7, per: 7, rag: 0 }); k.face([x0, SEA - .1, z0], [0, 0, z1 - z0], [0, y - SEA + .1, 0], [-1, 0, 0], c, { ...STONE, L: .7, per: 7, rag: 0 }); }

  // ---------- the plank bridge ----------
  (w.state.tally ??= []).push(['the plank bridge', b.count]);
  {
    const side = [BDIR[1], 0, -BDIR[0]], P = (s, c, y) => [B0[0] + BDIR[0] * s + side[0] * c, y, B0[1] + BDIR[1] * s + side[2] * c], D = [BDIR[0], 0, BDIR[1]], step = BLEN / 20;
    for (let i = 0; i < 20; i++) { const s = i * step, e = s + step, a = deckY(s), c = deckY(e); q.quad(P(s, -BW, a - .02), P(e, -BW, c - .02), P(e, BW, c - .02), P(s, BW, a - .02), lit([168, 144, 104], UP), { rag: 0 }); for (const v of [-1, 1]) { q.quad(P(s, v * BW, a - .34), P(e, v * BW, c - .34), P(e, v * BW, c), P(s, v * BW, a), lit([128, 104, 74], side.map((x) => x * v)), { rag: 0 }); for (let j = 0; j < 4; j++) k.dab(P(s + r() * step, v * (BW + .01), mix(a, c, .5) - .05 - r() * .26), [D[0], (c - a) / step, D[2]], 1.1, .13, side.map((x) => x * v), k.vary([126, 102, 72], .2), ['earth', 'ochre']); } }
    for (let s = -.3; s < BLEN + .4; s += .235) { const y = deckY(s) + .012, c = k.vary(r() < .16 ? [128, 108, 82] : [184, 160, 118], .12); for (const [o, L] of [[-.45, 1.05], [.45, 1.05], [(r() - .5) * .8, .9]]) k.dab(P(s + (r() - .5) * .04, o + (r() - .5) * .1, y + r() * .004), side, L, .2, UP, k.vary(c, .06), ['ochre', 'stone', 'dress']); }
    for (let i = 0; i <= 12; i++) { const s = i * BLEN / 12, y = deckY(s); for (const v of [-1, 1]) k.rod(P(s, v * BW * 1.02, y - .1), P(s, v * BW * 1.02, y + .98), .035, [138, 114, 82], { L: .6 }); if (i % 2 === 0 && i > 0 && i < 12) { for (const v of [-1, 1]) k.rod(P(s, v * BW * 1.25, SEA - .3), P(s, v * BW * .8, y - .1), .1, [108, 88, 62], { L: .9 }); k.rod(P(s, -BW * 1.2, SEA + .5), P(s, BW * .85, y - .5), .055, [104, 86, 60]); k.rod(P(s, -BW, y - .32), P(s, BW, y - .32), .08, [104, 86, 60], { L: 1 }); } }
    for (const v of [-1, 1]) for (const [h, t] of [[.96, .04], [.5, .025]]) for (let i = 0; i < 12; i++) { const s = i * BLEN / 12, e = s + BLEN / 12; k.rod(P(s, v * BW * 1.02, deckY(s) + h), P(e, v * BW * 1.02, deckY(e) + h), t, [166, 142, 104], { L: 1.1 }); } yield;
  }
  // ---------- the steps and the landing stage ----------
  (w.state.tally ??= []).push(['the steps and the landing stage', b.count]);
  {
    const { x0, x1, z0, z1 } = STAIR, n = 11, g = plan.at(-32, 24)[1];
    for (let i = 0; i < n; i++) { const a = mix(x0, x1, i / n), c = mix(x0, x1, (i + 1) / n), y = mix(g, STAGE.y + .1, i / (n - 1)), o = { ...STONE, L: .55, per: 12, rag: 0 }; k.face([a, y, z0], [c - a + .04, 0, 0], [0, 0, z1 - z0], UP, [198, 176, 134], { ...o, dir: () => [0, 1] }); k.face([c, y - .24, z0], [0, 0, z1 - z0], [0, .24, 0], [1, 0, 0], [146, 126, 92], { ...o, up: 0, per: 9 }); for (const [z, s] of [[z0, -1], [z1, 1]]) k.face([a, SEA - .1, z], [c - a + .02, 0, 0], [0, y - SEA + .1, 0], [0, 0, s], [170, 148, 108], { ...STONE, L: .5, per: 7, rag: 0 }); }
    const S = STAGE, col = [176, 152, 112]; q.quad([S.x0, S.y - .02, S.z0], [S.x1, S.y - .02, S.z0], [S.x1, S.y - .02, S.z1], [S.x0, S.y - .02, S.z1], lit(col, UP), { rag: 0 });
    for (let z = S.z0 + .12; z < S.z1; z += .24) { const c = k.vary(r() < .2 ? [126, 108, 82] : col, .12); for (let i = 0; i < 6; i++) k.dab([mix(S.x0 + .5, S.x1 - .5, (i + .5 + (r() - .5) * .5) / 6), S.y + .01 + r() * .004, z], [1, 0, 0], 1.25, .2, UP, k.vary(c, .06), ['ochre', 'stone', 'dress']); }
    for (const [o, u, m] of [[[S.x0, 0, S.z1], [S.x1 - S.x0, 0, 0], [0, 0, 1]], [[S.x1, 0, S.z0], [0, 0, S.z1 - S.z0], [1, 0, 0]], [[S.x0, 0, S.z0], [S.x1 - S.x0, 0, 0], [0, 0, -1]]]) k.face([o[0], SEA - .05, o[2]], u, [0, S.y - SEA + .05, 0], m, [118, 98, 68], { L: .8, per: 7, groups: ['earth', 'stone'], up: .05, rag: 0 });
    for (const [x, z] of [[S.x1 - .1, S.z0 + .1], [S.x1 - .1, S.z1 - .1], [S.x0 + .2, S.z1 - .1], [S.x0 + .2, S.z0 + .1], [S.x1 - .1, 24.1]]) k.rod([x, SEA - .2, z], [x, S.y + .85, z], .09, [112, 92, 64], { L: .7 }); yield;
  }

  // ---------- the town ----------
  (w.state.tally ??= []).push(['the town', b.count]);
  const list = [], side = (o) => list.push(o), X = -48, walls = [C.cream, C.grey, C.white, C.pink, C.tan, C.cream, [226, 214, 190], [208, 200, 186]], tiles = [C.slate, C.slate2, C.slate, C.mauve, C.slate2, C.tile], shut = [[150, 162, 166], [122, 138, 128], [226, 220, 204], [138, 150, 168], [168, 150, 128]];
  const row = [[-39.5, -30.5], [-30.5, -21.5], [-21.5, -12], [-12, -3.6], [-3.6, 4.5], [11.5, 20.2], [20.2, 29], [29, 36.8], [36.8, 46], [50, 58.6], [58.6, 67.4], [67.4, 76], [76, 86]];
  row.forEach(([a, c], i) => side({ x: X + (i % 3 === 1 ? .15 : i % 4 === 3 ? -.35 : 0), z: (a + c) / 2, w: c - a, d: 8.6 + (i % 3), h: 6.4 + [1.3, 0, 2.3, .6, 1.6, .9, 2.6, .2, 1.8, .4, 2.1, 0, 1.2][i], rh: 2.6 + [.4, 1, 0, .8, .5, .2, .9, .4, .7, 1, .3, .8, .2][i], y: G(X, (a + c) / 2), wall: walls[(i * 3 + 1) % 8], tile: tiles[(i * 2 + 1) % 6], roof: ['long', 'gable', 'long', 'hip', 'long', 'hip', 'long', 'gable', 'long', 'long', 'hip', 'gable', 'long'][i], floors: i % 3 === 2 ? 3 : 2, bays: c - a > 8.8 ? 4 : 3, shop: [4, 6, 8].includes(i) ? 1 + (i % 4 === 0) : 0, shutter: shut[i % 5], sides: [1, (i === 4 || i === 8 || i === 12) ? 2 : 1, 1, (i === 5 || i === 9 || i === 0) ? 2 : 1], detail: 1, chimney: 1 + (i % 2) }));
  // both sides of the street that runs up from the quay
  [[-57.6, -66.5], [-66.5, -74.8], [-74.8, -85]].forEach(([a, c], i) => { side({ x: (a + c) / 2, z: 12, face: 3, w: a - c, d: 9, h: [6.6, 7.8, 6][i], rh: [2.8, 2.6, 3.2][i], y: G((a + c) / 2, 12), wall: [C.white, C.pink, C.cream][i], tile: [C.slate, C.tile, C.slate2][i], roof: ['long', 'long', 'gable'][i], bays: 3, shutter: shut[i], sides: [1, 1, .6, 1], detail: .85 }); side({ x: (a + c) / 2, z: 4, face: 1, w: a - c, d: 9, h: [7.4, 6.2, 7][i], rh: 2.8, y: G((a + c) / 2, 4), wall: [C.grey, C.cream, C.tan][i], tile: [C.slate2, C.slate, C.mauve][i], roof: ['hip', 'long', 'long'][i], bays: 3, shop: i === 0 ? 1 : 0, shutter: shut[i + 2], sides: [1, 1, .6, 1], detail: .85 }); });
  // the houses she painted, seen from the side as well
  side({ x: -49, z: 103, w: 10, d: 7.5, h: 6.2, rh: 3.2, y: 0, wall: [206, 192, 164], tile: C.slate, roof: 'hip', sides: [1, 1, 1, 2], detail: .8 }); side({ x: -52.2, z: 124.5, w: 13, d: 8, h: 7.8, rh: 4.3, y: 0, wall: [240, 232, 200], tile: C.slate2, sides: [1, 1, 1, 1], roof: 'long', bays: 4, detail: .8 });
  side({ x: -50.5, z: 141, w: 13, d: 7, h: 8.2, rh: 2.5, y: 0, wall: C.white, tile: [92, 104, 132], roof: 'hip', bays: 4, sides: [1, 1, 1, 2], detail: .7 }); side({ x: -47.3, z: 156, w: 16, d: 8, h: 11.4, rh: 1.7, y: 0, wall: [184, 164, 138], tile: [80, 86, 104], roof: 'hip', floors: 3, bays: 5, detail: .55, sides: [1, 1, 1, 1] });
  side({ x: -46.5, z: 173, w: 16, d: 8, h: 8.2, rh: 4, y: 0, wall: C.tan, tile: C.mauve, bays: 5, detail: .4 }); side({ x: -43, z: 199, w: 24, d: 10, h: 7.5, rh: 2, y: 0, wall: C.grey, tile: C.mauve, bays: 6, detail: .3 }); side({ x: -41.5, z: 220, w: 9, d: 6.5, h: 13.6, rh: .6, y: 0, wall: C.pink, tile: C.mauve, bays: 2, floors: 3, detail: .4, roof: 'hip' }); side({ x: -37, z: 236, w: 18, d: 9, h: 7.8, rh: 4.2, y: 0, wall: C.cream, tile: C.slate, bays: 5, detail: .3 });
  // roofs behind the first row
  for (const [x, z, h, rh, t, ww] of [[-68, 27, 6.5, 3.4, 0, 11], [-70, 41, 8, 2.8, 5, 12], [-68, 58, 7, 3.6, 1, 12], [-69, 74, 8.6, 3, 0, 12], [-66, -12, 7.6, 3, 5, 12], [-68, -26, 7, 3.4, 1, 12], [-72, 92, 7.4, 3.2, 3, 14], [-74, 112, 9, 3, 1, 13]]) side({ x, z, w: ww, d: 9, h, rh, y: G(x, z), wall: walls[(z + 40) % 8 | 0], tile: tiles[t], detail: .45, floors: 2, bays: 3, sides: [1, .7, .5, .7] });
  // along the head of the basin, and one farm across the meadow
  [[-41, -47.5, 11], [-29, -48, 10], [-17, -50, 11]].forEach(([x, z, ww], i) => side({ x, z, face: 1, w: ww, d: 8, h: [6.2, 7.4, 5.4][i], rh: 3, y: G(x, z), wall: [C.cream, C.tan, C.white][i], tile: [C.slate, C.tile, C.slate2][i], roof: ['long', 'hip', 'gable'][i], shutter: shut[i], sides: [1, 1, .5, 1], detail: .8 }));
  side({ x: 44, z: -30, face: 2, w: 13, d: 7, h: 3.6, rh: 3.4, y: G(44, -30), wall: C.white, tile: C.slate, floors: 1, bays: 4, sides: [1, 1, .5, 1], detail: .7 });
  // the red houses behind her, the sheds at the end of the quay
  side({ x: 33.5, z: 59, face: 2, w: 8, d: 9, h: 4.3, rh: 2.8, y: -.95, wall: [172, 126, 98], tile: C.slate2, roof: 'gable', bays: 2, sides: [1, 1, .6, 2], shutter: [120, 96, 78] }); side({ x: 25.2, z: 56.2, face: 3, w: 5.4, d: 6, h: 2.2, rh: 1.6, y: -.8, wall: [178, 134, 104], tile: C.mauve, floors: 1, bays: 2, shutter: [120, 96, 78], chimney: 0, sides: [1, 1, .6, 1] });
  side({ x: 28, z: 112, face: 3, w: 14, d: 9, h: 2.6, rh: 2.2, y: -.2, wall: [196, 178, 150], tile: C.slate, floors: 1, bays: 4, shutter: [150, 120, 96], detail: .8 }); side({ x: 34.5, z: 100, face: 3, w: 6.6, d: 8, h: 3.4, rh: 2.4, y: -.1, wall: [186, 156, 128], tile: C.slate2, roof: 'gable', floors: 1, bays: 2, chimney: 0, detail: .8 }); side({ x: 13.6, z: 101, face: 3, w: 2.6, d: 2.6, h: 1.7, rh: .7, y: -.45, wall: [220, 204, 160], tile: C.mauve, floors: 1, bays: 1, chimney: 0, detail: .8 });
  w.state.houses = list; for (const h of list) { house(k, h); const long = (h.face ?? 0) % 2 === 0, away = [[-1, 0], [0, -1], [1, 0], [0, 1]][h.face ?? 0]; w.state.solid.push({ x: h.x + away[0] * h.d / 2, z: h.z + away[1] * h.d / 2, w: (long ? h.d : h.w) / 2, d: (long ? h.w : h.d) / 2 }); if (pause()) yield; }
  // the church: its tower stands over the roofs in the picture
  { const x = -81.5, z = 193, t = 2.3; for (const [n, u, o] of [[[0, 0, -1], [2 * t, 0, 0], [x - t, 0, z - t]], [[1, 0, 0], [0, 0, 2 * t], [x + t, 0, z - t]], [[-1, 0, 0], [0, 0, 2 * t], [x - t, 0, z - t]], [[0, 0, 1], [2 * t, 0, 0], [x - t, 0, z + t]]]) k.face([o[0], 8, o[2]], u, [0, 14, 0], n, [232, 222, 190], { L: 1.8, per: 1 }); b.drum([x, 0, z], 22, 24.6, 2.1, 1.4, { L: 1.4, groups: ['roof'], colour: () => k.vary(C.slate2) }); b.drum([x, 0, z], 24.6, 30, .5, .08, { L: 1.4, groups: ['roof'], colour: () => k.vary(C.slate2) }); side({}); house(k, { x: -76, z: 196, w: 16, d: 18, h: 12, rh: 6, wall: C.grey, tile: [128, 112, 108], roof: 'long', bays: 0, detail: .35, chimney: 0 }); }
  // the view at the end of the street: a chapel
  { const y = G(-90, 8); house(k, { x: -91.5, z: 8, w: 9, d: 14, h: 6.4, rh: 4.2, y, wall: [238, 230, 206], tile: C.slate, roof: 'gable', bays: 0, chimney: 0 }); for (let i = 0; i < 12; i++) k.dab([-91.4, y + 1.5 + r() * .7, 8 + (r() - .5) * 1.2], UP, 1.8, .5, [1, 0, 0], k.vary([92, 78, 62], .2), ['earth', 'dark']); for (let i = 0; i < 14; i++) { const a = r() * 6.28; k.dab([-91.4, y + 6.6 + Math.sin(a) * .62, 8 + Math.cos(a) * .62], [0, Math.cos(a), -Math.sin(a)], .5, .2, [1, 0, 0], k.vary([104, 116, 142], .2), ['roof', 'water_blue']); } k.rod([-93, y + 10, 8], [-93, y + 14.5, 8], .5, [226, 216, 190], { groups: ['white', 'dress'], L: 1 }); k.rod([-93, y + 14.2, 8], [-93, y + 18.5, 8], .16, [96, 100, 112], { groups: ['roof'], L: 1 }); }
  yield;
  w.state.tally.push(['limes', b.count]);
  // the limes along the quay
  for (let z = -26; z < 70; z += 32.4) { if (z > 0 && z < 12) continue; for (let i = 0; i < 6; i++) { const zz = z + i * 5.4; if (zz > 1.4 && zz < 14.6) continue; limes(k, w, -41.4, zz, zz + 1, {}); if (pause()) yield; } } for (let z = 71.2; z < 235; z += 5.4) { limes(k, w, -41.4, z, z + 1, { dense: z < 120 ? .9 : .5 }); if (pause()) yield; }

  // ---------- small things on the quays ----------
  (w.state.tally ??= []).push(['small things on the quays', b.count]);
  const barrel = (x, z, s = 1, y = G(x, z)) => { for (let i = 0; i < 7; i++) { const p = (j, h) => { const a = j / 7 * 6.283; return [x + Math.sin(a) * .26 * s, y + h * .85 * s, z + Math.cos(a) * .26 * s]; }, a = (i + .5) / 7 * 6.283; q.quad(p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1), lit([146, 112, 74], [Math.sin(a), 0, Math.cos(a)]), { rag: 0 }); } const out = (a, t, R = .27 + .05 * Math.sin(t * Math.PI)) => [x + Math.sin(a) * R * s, y + t * .85 * s, z + Math.cos(a) * R * s], N = (a) => [Math.sin(a), 0, Math.cos(a)];
    for (let i = 0; i < 48; i++) { const a = (i + .4 * r()) / 16 * 6.283, t = [.2, .5, .8][i / 16 | 0], bend = (.5 - t) * .30; k.dab(out(a, t), [Math.sin(a) * bend, 1, Math.cos(a) * bend], .42 * s, .15 * s, N(a), k.vary(lit([176, 138, 94], N(a)), .13), ['ochre', 'earth']); }
    for (const t of [.14, .36, .66, .88]) for (let i = 0; i < 10; i++) { const a = (i + .3 * r()) / 10 * 6.283; k.dab(out(a, t, .315 + .04 * Math.sin(t * Math.PI)), [Math.cos(a), 0, -Math.sin(a)], .25 * s, .05 * s, N(a), k.vary(lit([98, 86, 70], N(a)), .14), ['earth', 'dark']); }
    for (let i = 0; i < 7; i++) k.dab([x + (r() - .5) * .3 * s, y + .86 * s, z + (r() - .5) * .3 * s], [1, 0, r() - .5], .4 * s, .16 * s, UP, k.vary([188, 156, 112], .12), ['ochre']); };
  for (const [x, z] of [[-34.6, 15.2], [-35.4, 15.6], [-34.9, 16.2], [-34.2, -9.4], [-34.9, -9.9], [-35, 52.2], [-36, 70], [-35.2, 70.4], [16.4, 82], [17.2, 82.5], [16.8, 81.2]]) barrel(x, z); barrel(-34.8, 15.7, .95, G(-34.8, 15.7) + .86);
  for (const [x, z, a] of [[-35.4, 35.6, .3], [-34.8, 60.5, -.4], [18.6, 86, .8]]) { const y = G(x, z); for (let i = 0; i < 90; i++) { const u = (r() - .5) * 2.4, v = (r() - .5) * 1.1, h = .42 * (1 - (u / 1.25) ** 2) * (1 - (v / .6) ** 2); b.stroke([x + u * Math.cos(a) + v * Math.sin(a), y + Math.max(h, 0) * (.5 + .5 * r()) + .03, z - u * Math.sin(a) + v * Math.cos(a)], [Math.cos(a) + (r() - .5), .3 * (r() - .5), -Math.sin(a) + (r() - .5)], .5, { groups: ['brick', 'earth', 'stone'], rgb: k.vary(r() < .4 ? [150, 104, 78] : [122, 106, 86], .2) }); } }   // nets heaped up to dry
  for (const [x, z, y1] of [[-38.6, 3.2, 3.6], [-38.6, 12.8, 3.6], [-38.6, 48, 3.6]]) { const y = G(x, z); k.rod([x, y, z], [x, y + y1, z], .055, [70, 74, 72], { groups: ['dark'], L: .8 }); for (let i = 0; i < 14; i++) b.stroke([x + (r() - .5) * .26, y + y1 + .28 + (r() - .5) * .4, z + (r() - .5) * .26], [0, 1, .2], .36, { groups: r() < .5 ? ['dark'] : ['white', 'sky_light'], rgb: r() < .5 ? [66, 70, 70] : [226, 224, 200] }); w.state.solid.push({ x, z, r: .1 }); }
  // washing hung across the lane
  for (const [z, y0, x0, x1] of [[48, 4.6, -49, -56.5], [48.2, 5.2, -58, -64]]) { const y = G(-52, z) + y0; k.rod([x0, y, z - 1.9], [x1, y, z + 1.9], .012, [120, 110, 96], { some: .4 }); for (let i = 0; i < 7; i++) { const t = (i + .6) / 7.4, x = mix(x0, x1, t), zz = z + mix(-1.9, 1.9, t), h = .7 + .5 * r(), c = [[240, 236, 220], [226, 224, 220], [196, 206, 220], [226, 190, 170]][r() * 4 | 0]; for (let j = 0; j < 12; j++) b.stroke([x + (r() - .5) * .5, y - .08 - r() * h, zz + (r() - .5) * .28], [.1 * (r() - .5), 1, 0], .42, { groups: ['white', 'dress'], rgb: k.vary(c, .06), sway: .8 }); } }
  // people under the trees, as she touched them in: a skirt, a cap
  for (const [x, z, o] of [[-37.6, 19.5, { head: [238, 234, 224] }], [-37, 20.1, { dress: [150, 156, 172], head: [214, 186, 128] }], [-43.6, 31, { man: true, dress: [84, 78, 70], head: [60, 58, 62] }], [-39.4, -14, { apron: [206, 204, 200] }], [-38.4, 57, { man: true, dress: [104, 96, 82], head: [70, 66, 66] }], [-37.8, 57.5, { dress: [112, 84, 78] }], [-46.4, 24.4, { dress: [90, 100, 130], apron: [226, 222, 210] }], [-60, 7.2, { dress: [74, 70, 80] }], [-39, 79, {}], [-38, 88, { man: true, dress: [80, 74, 66], head: [60, 58, 60] }], [-37.4, 88.6, { dress: [120, 110, 110] }], [-38.5, 101, { dress: [66, 90, 82] }], [-39, 118, {}], [20, 96, { man: true, dress: [90, 84, 76], head: [70, 66, 62] }], [22.4, 97, { dress: [90, 98, 128] }]]) { folk(k, w.scene.walker, x, G(x, z), z, o); w.state.solid.push({ x, z, r: .22 }); } yield;

  // ---------- the near bank: grass, gorse and a few trees ----------
  (w.state.tally ??= []).push(['the near bank: grass, gorse and a few trees', b.count]);
  for (const [cx, cz, n, size] of [[13, -21, 3, 1.35], [-3, -33, 3, 1.2], [34, -13, 2, 1.4], [51, 14, 4, 1.4], [40, 37, 2, 1.2], [53, 58, 3, 1.4], [46, 86, 3, 1.2], [-24, -41, 2, 1.1], [31, -38, 3, 1.5], [60, -12, 2, 1.5]]) for (let i = 0; i < n; i++) {
    const a = i * 2.2 + cx, x = cx + Math.sin(a) * 2.9 * (i ? 1 : .2) * size, z = cz + Math.cos(a) * 3.3 * (i ? 1 : .2) * size, s = size * (.72 + .4 * r()); if (plan.at(x, z)[0] < 3) continue; tree(k, x, G(x, z), z, s, { trunk: 1 + .6 * r(), tall: .85 + .5 * r() }); w.state.solid.push({ x, z, r: .24 * s });
    if (i % 2 === 0) { const bx = x + 1.6 * s, bz = z + 1.2; bush(k, bx, G(bx, bz), bz, 1.5 * s, 1.1 * s, 1.2 * s); w.state.solid.push({ x: bx, z: bz, r: 1.1 * s }); } if (pause()) yield;
  }
  for (let i = 0; i < 56; i++) { const x = mix(4, 62, r()), z = mix(-42, 92, r()), g = plan.at(x, z); if (g[0] < 7 || Math.hypot(x - 8, z - 8) < 9 || list.some((h) => h.x !== undefined && Math.hypot(x - h.x, z - h.z) < 9)) continue; const s = .5 + 1.1 * r() * r(); bush(k, x, G(x, z), z, s * 1.2, s, s, r() < .3 ? [156, 140, 82] : [104, 106, 70]); if (s > .75) w.state.solid.push({ x, z, r: s * .8 }); if (pause()) yield; }

  // ---------- the distance ----------
  (w.state.tally ??= []).push(['the distance', b.count]);
  const far = (make) => { const own = b.stroke; b.stroke = (p, d, L, o) => own.call(b, p, d, L / 2.24, { ...o, rank: r() * .19 }); make(); delete b.stroke; };
  const deg = (a) => a * 180 / Math.PI, wood = (az) => { const a = deg(az), s = Math.abs(a); return (a > 58 && a < 108 ? 2.2 : a > -36 && a <= 40 ? 0 : a > 40 && a <= 58 ? 2 + (a - 40) * .1 : a >= 108 && a < 130 ? mix(2.2, 8, (a - 108) / 22) : 9.5) * (.8 + .22 * Math.sin(az * 17) + .16 * Math.sin(az * 41 + 1)); };
  far(() => b.band(152, (az) => -.6, (az) => wood(az) * (.86 + .28 * r()), { L: 3.4, per: .5, groups: ['leaf', 'roof', 'grass'], dir: () => (r() < .5 ? [1, .3] : [.4, 1]), jitter: .5, skip: (az) => wood(az) < .1, colour: (az, t) => k.vary(mix3([104, 108, 88], [132, 136, 112], t * .7 + .3 * r()), .1) })); yield;
  for (let i = 0; i < 120; i++) { const a0 = i / 120 * 2 * Math.PI - Math.PI, a1 = (i + 1) / 120 * 2 * Math.PI - Math.PI, h = wood((a0 + a1) / 2); if (h > .5) q.quad([Math.sin(a0) * 156, -1, Math.cos(a0) * 156], [Math.sin(a1) * 156, -1, Math.cos(a1) * 156], [Math.sin(a1) * 156, h * .86, Math.cos(a1) * 156], [Math.sin(a0) * 156, h * .86, Math.cos(a0) * 156], [104, 106, 84], { rag: 1.4 }); }
  const hill = (az) => { const a = deg(az); return a < -62 || a > 46 ? 0 : (6.6 + 1.5 * Math.sin(az * 9 + 1) + 1.1 * Math.sin(az * 23)) * ease(-62, -40, a) * (1 - ease(20, 46, a)); };
  far(() => b.band(334, -3.4, (az) => hill(az), { L: 9, per: .075, groups: ['roof', 'stone', 'leaf'], dir: () => [1, .12], jitter: .3, skip: (az) => hill(az) < .3, colour: (az, t) => k.vary(mix3([128, 122, 100], [124, 122, 116], t), .1) }));
  for (let i = 0; i < 60; i++) { const a0 = mix(-62, 46, i / 60) * Math.PI / 180, a1 = mix(-62, 46, (i + 1) / 60) * Math.PI / 180, h = hill((a0 + a1) / 2); if (h > .4) q.quad([Math.sin(a0) * 338, -3.2, Math.cos(a0) * 338], [Math.sin(a1) * 338, -3.2, Math.cos(a1) * 338], [Math.sin(a1) * 338, h * .9, Math.cos(a1) * 338], [Math.sin(a0) * 338, h * .9, Math.cos(a0) * 338], [124, 119, 104], { rag: 2 }); }
}
const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function bushy(b, x, y, z, s, r) { for (let i = 0; i < 20; i++) b.stroke([x + (r() - .5) * s * 1.8, y + s * .36, z + (r() - .5) * s], [(r() - .5) * 1.1, 1, (r() - .5) * .6], s * (.6 + .6 * r()), { W: s * (.08 + .06 * r()), groups: ['grass'], rgb: [128 + 40 * r(), 116 + 26 * r(), 56], sway: .6 }); }
