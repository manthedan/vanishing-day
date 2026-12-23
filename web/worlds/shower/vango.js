// The far bank belongs to Van Gogh. In 1887 he painted a copy of this print; walk across the bridge and his copy takes over, stroke by stroke. Walk back and it is a print again.
// All strokes here are cut out of his canvas (strokes.webp). They are only drawn once he has begun.
import * as P from './plan.js';
import { mix, clamp, random, breathe } from '../../engine/gl.js';
import { M } from './timber.js';
export const START = -14, SPAN = 44;                                          // he begins when the visitor is this far across the river, and needs this many metres more
export const begun = (x, z) => clamp((P.river(x, z)[1] - START) / SPAN, 0, 1);
export const order = (r) => clamp((r + 45) / 110, 0, 1);                      // far bank first, this bank last
export const van = (turn, r, seed) => { const t = clamp((turn * 1.5 - (1 - order(r)) * .9 - seed * .4) / .1, 0, 1); return t * t * (3 - 2 * t); };
export const vanGLSL = `
float van(float r, float seed) { return smoothstep(0., .10, uTurn * 1.5 - (1. - clamp((r + 45.) / 110., 0., 1.)) * .9 - seed * .4); }
vec3 turned(vec3 X) { return vec3(2. * C2.x - X.x, X.y, 2. * C2.y - X.z); }
float moved2(vec3 X) { return distance(uP, uE2) / max(distance(X, uE2), .01); }
// Loose strokes keep out of his own picture while the visitor stands where he stood.
float apart(vec3 X, float L, float seed) { vec3 Y = turned(X); if (Y.z < ZC) return 1.; vec2 q = onCanvas(Y), e = min(q, 1. - q) * IMG; return min(e.x, e.y) < -30. - L * .6 * F / Y.z ? 1. : smoothstep(.10, .34, moved2(X) + (seed - .5) * .12); }
`;

// ---------- strokes on everything that stands ----------
const TONES = {
  [M.deck]: [['deck'], [[214, 190, 128], [198, 172, 104], [226, 208, 150], [184, 154, 92], [206, 184, 138], [170, 152, 116]]], [M.edge]: [['deck', 'rail'], [[206, 168, 88], [186, 146, 66], [222, 192, 118]]],
  [M.rail]: [['rail', 'deck'], [[176, 122, 44], [150, 98, 34], [198, 148, 62], [120, 80, 40]]], [M.timber]: [['timber'], [[112, 88, 98], [92, 74, 84], [130, 108, 84], [72, 86, 84], [152, 130, 86], [84, 66, 88]]],
  [M.stone]: [['timber', 'pale'], [[124, 120, 104], [98, 106, 108], [152, 142, 112]]], [M.slab]: [['deck'], [[208, 190, 140], [186, 164, 112]]], [M.roof]: [['far', 'timber'], [[84, 86, 126], [68, 72, 106], [104, 96, 118]]],
  [M.wall]: [['deck'], [[210, 190, 130], [190, 168, 106], [170, 160, 126]]], [M.bark]: [['timber'], [[98, 74, 62], [70, 58, 62], [120, 96, 66]]], [M.raft]: [['rail', 'timber'], [[150, 110, 60], [120, 86, 60]]],
};
export function* solids(b, w) {
  const s = w.state, rnd = random(11), any = (a) => a[rnd() * a.length | 0]; let k = 0;
  for (const { a, u, v, m, n } of s.faces) {
    const T = TONES[m], lu = Math.hypot(...u), lv = Math.hypot(...v); if (!T || lu * lv < .03 || (m === M.timber && (Math.min(lu, lv) < .1 || n[1] > .5))) continue; const along = m === M.deck || m === M.stone || m === M.wall ? 0 : lu > lv, big = m === M.wall || m === M.roof || m === M.stone, W0 = m === M.wall ? .24 : big ? .34 : m === M.deck ? .2 : .13, L0 = big ? 1.5 : m === M.deck ? 1.25 : .95, lng = along ? lu : lv, wid = along ? lv : lu;
    const N = Math.max(1, Math.round(lng * wid / (Math.min(L0, lng * 1.1) * Math.min(W0, wid * 1.1)) * (m === M.wall ? 1.7 : big ? 1.5 : 1.35) + rnd() - .5)), U = along ? u : v, V = along ? v : u;
    for (let i = 0; i < N; i++) {
      const p = clamp((i + rnd()) / N, 0, 1), q = wid < W0 * 1.4 ? .5 + (rnd() - .5) * .3 : rnd(), L = Math.min(m === M.wall ? .8 : L0, lng * (m === M.wall ? .7 : 1.25)) * (.75 + .5 * rnd()), W = Math.min(W0, wid * 1.15) * (.8 + .5 * rnd()), t = m === M.deck ? [i, rnd()] : 0, x = m === M.wall ? .5 + (p - .5) * Math.max(0, 1 - L / lng - .05) - .02 : t ? rnd() : p;
      b.stroke([0, 1, 2].map((j) => a[j] + U[j] * x + V[j] * q + n[j] * .012), [0, 1, 2].map((j) => U[j] / lng + V[j] / wid * (rnd() - .5) * (big ? .35 : .16)), L, { n, W, groups: T[0], rgb: any(T[1]), pull: .6, hidden: true }); if (!(++k & 255)) yield;
    }
  }
  for (const { p, q, r, m } of s.logs) { const T = TONES[m]; if (!T) continue; const d = [0, 1, 2].map((j) => q[j] - p[j]), l = Math.hypot(...d), N = Math.max(1, Math.round(l / .85 * (r > .15 ? 3 : 1.6))); for (let i = 0; i < N; i++) { const L = Math.min(1.2, l * (m === M.timber ? .7 : 1.2)) * (.8 + .5 * rnd()), t = m === M.timber ? L * .55 / l + (1 - L * 1.1 / l) * (i + rnd()) / N : (i + rnd()) / N; b.stroke(p.map((x, j) => x + d[j] * t + (j === 1 ? 0 : (rnd() - .5) * r * 1.5)), d.map((x) => x / l + (rnd() - .5) * .1), L, { W: Math.max(.05, r * (.8 + .5 * rnd())), groups: T[0], rgb: any(T[1]), pull: .6, hidden: true }); if (!(++k & 255)) yield; } }
  const GREEN = [[44, 82, 58], [32, 62, 54], [66, 108, 62], [26, 50, 62], [88, 126, 70]];
  for (let i = 0; i < s.pads.length; i += 6) { const [x, y, z, wd, h] = s.pads.subarray(i, i + 6), N = clamp(Math.round(wd * h * 3.2), 7, 26); for (let j = 0; j < N; j++) { const a = rnd() * 6.283, e = Math.sqrt(rnd()), c = Math.cos(a) * e; b.stroke([x + c * wd * .52, y + Math.sin(a) * e * h * .5, z + (rnd() - .5) * wd * .8], [c * 1.1, .55 + .4 * rnd(), (rnd() - .5)], .55 + .4 * rnd(), { W: .15, groups: ['green', 'navy'], rgb: Math.sin(a) * e < -.2 ? GREEN[rnd() * 2 | 0] : any(GREEN), pull: .72, sway: .6, hidden: true }); if (!(++k & 255)) yield; } }
  const BLUE = [[82, 98, 138], [68, 84, 124], [94, 110, 148], [60, 74, 114], [106, 122, 152]];
  for (const [x, z, h, nx, nz, len] of s.shoreline) { const H = h + .8 - P.WATER, N = Math.floor(len * H / 3.3 + rnd()); for (let j = 0; j < N; j++) { const t = rnd(); b.stroke([x + nx * .15 + -nz * (rnd() - .5) * len, P.WATER + .3 + H * t, z + nz * .15 + nx * (rnd() - .5) * len], [-nz * 1, t > .6 ? .9 + rnd() : .15 * (rnd() - .5), nx * 1], 2 + 1.6 * rnd(), { n: [nx, 0, nz], W: .55 + .35 * rnd(), rank: rnd() * .1, groups: ['far'], rgb: any(BLUE), pull: .9, hidden: true }); if (!(++k & 255)) yield; } }
  s.faces = s.logs = s.shoreline = null;
}

// ---------- his sky: slanting strokes all round. Format as in World.makeSky; the colour is worked out in skyTint. ----------
export async function sky(w) {
  const rnd = random(23), { ranges: R, strokes } = w.scene.atlas, out = []; for (const [n, size] of [[5000, 1.35], [21000, 1]]) for (let i = 0; i < n; i++) {
    if (!(i & 511)) await breathe(); const s = mix(-.03, .9995, ((i + rnd()) / n) ** 1.12), az = (i * 2.399963 + rnd() * .02) % (2 * Math.PI), el = Math.asin(s), pick = R.sky[0] + (rnd() * R.sky[1] | 0), t = strokes[pick], L = size * (.075 + .065 * rnd()) * (.8 + .5 * clamp(el, 0, .8));
    out.push(Math.cos(el) * Math.sin(az), s, Math.cos(el) * Math.cos(az), (68 + 22 * (rnd() - .5) + 10 * Math.sin(az * 3 + el * 5)) * Math.PI / 180, L, L * clamp(t[3] / t[2], .11, .19), pick, rnd(), 0);
  }
  return new Float32Array(out);
}
export const skyTint = `
vec3 skyTint(vec3 tint, vec3 dir, float seed) {
  gl_Position.z -= fract(seed * 91.7) * 4e-5 * gl_Position.w;                                                                      // each stroke keeps its place in the pile, however you turn your head
  float el = dir.y / max(length(dir.xz), .02); vec3 want = vanSky(el); want = mix(want, want * vec3(.80, .86, .98), smoothstep(.5, 1.4, atan(el))) * (.88 + .24 * fract(seed * 13.7));
  vG *= van(dot(normalize(dir.xz + 1e-5), RM) * 50., fract(seed * 5.3)) * float(uMode); vec3 Y = vec3(-dir.x, dir.y, -dir.z); if (Y.z > 0.) { vec2 q = onCanvas(E + Y), e = min(q, 1. - q) * IMG; if (min(e.x, e.y) > -30. - a1.x * F * .6) vG *= smoothstep(.02, .2, uOpen2 + (seed - .5) * .1 - .05); }
  vec3 c = texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb; return clamp(want / max(c, .06), .35, 1.9);
}`;

// ---------- his water and grass ----------
export const lay = `
void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
  vec2 rv = river(xz); float v = van(rv.y, e.x) * float(uMode), y = groundAt(xz); if (v < .01) { s.g = 0.; return; } bool wet = y < WATER + .01; vec3 X = vec3(xz.x, y, xz.y), want; s.g = v * apart(X, s.L, e.y);
  if (wet) {
    want = vanWater(xz); bool light = e.z > .66; float deep = smoothstep(40., 29.5, waterAt(2. * C2 - xz)); s.grp = k.x < deep ? G_navy : light ? G_pale : G_green; want = light ? mix(vec3(.47, .54, .62), want * 1.3, deep * .8) : want * mix(vec3(.88, .95, .88), vec3(1., 1.16, .98), k.y); s.y = WATER + .02; s.ax = normalize(vec3(1., 0., .22 * sin(xz.x * .4 + xz.y * .9) + (k.z - .5) * .3)); s.L *= 1.2; s.thin = .7; s.heff = 1.5; s.bias = .03;
  } else {
    float pd = pathAt(xz) + (k.x - .5) * .5; vec2 b = bridge(xz); if (b.y > -.1 && b.y < WIDE + .1 && abs(b.x - MID) < END) { s.g = 0.; return; } s.y = y + .015; float g = vnoise(xz * .24); s.sway = .3;
    if (pd < 1.05) { s.grp = G_deck; want = mix(vec3(.80, .71, .47), vec3(.66, .56, .38), k.y); s.ax = normalize(vec3(1., 0., (k.z - .5) * 1.2)); s.L = min(s.L, .10 * d + .06); }
    else { s.grp = k.y < .12 ? G_pale : G_green; want = mix(vec3(.28, .42, .26), vec3(.46, .54, .29), g) * (.82 + .36 * k.y); if (e.z < .18) want = vec3(.66, .62, .30); if (e.z > .93) want = vec3(.24, .36, .42); s.flat_ = false; s.phi = .28 + (k.z - .5) * .9 + .5 * sin(xz.x * .35 + xz.y * .2); s.L = min(s.L * .8, .11 * d); s.y = y + s.L * .24; s.thin = .7; s.heff = 1.25; }
  }
  vec3 c = texelFetch(uTab, ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 1), 0).rgb; s.toward = want / max(c, .06); s.tint = .75;
}`;
// The strokes on standing things wait their turn as well.
export const solidTint = `
vec3 solidTint(vec3 tint, vec3 X, vec3 n, float seed) { vG *= van(river(X.xz).y, fract(seed * 7.7)) * apart(X, a1.w, seed) * float(uMode); if (a2.w > .5) vG *= inlandOf(X.xz, seed); if (vG < .01) gl_Position = vec4(2., 2., 2., 1.); return tint; }`;

// The frame he put round it, with the characters he copied from other prints. It stands on the far hill where the first frame stands on this one.
export function frame(b, [x0, y0, x1, y1], { HW, YB, YT, ZC }) {
  const W = 2 * HW / (x1 - x0), H = (YT - YB) / (y1 - y0), L = -HW - x0 * W, T = YT + y0 * H, at = (u, v, z) => { const [x, y] = P.turned(L + u * W, ZC + z); return [x, T - v * H, y]; };
  for (const [z, f] of [[-.03, 1], [.03, -1]]) for (const [u0, v0, u1, v1] of [[0, 0, 1, y0], [0, y1, 1, 1], [0, y0, x0, y1], [x1, y0, 1, y1]]) { const m = (u) => (f > 0 ? u : 1 - u), q = f > 0 ? [u0, u1] : [1 - u1, 1 - u0]; b.quad(at(m(q[0]), v0, z), at(m(q[1]), v0, z), at(m(q[1]), v1, z), at(m(q[0]), v1, z), M.border, { size: [W, H], at: [q[0] * W, v0 * H], s: 0 }); }
  const rim = (u0, v0, u1, v1) => b.quad(at(u0, v0, -.03), at(u1, v1, -.03), at(u1, v1, .03), at(u0, v0, .03), M.border, { size: [1e3, 1e3], at: [1, 1], s: 1 });
  rim(0, 0, 1, 0); rim(0, 0, 0, 1); rim(1, 0, 1, 1); rim(x0, y0, x1, y0); rim(x0, y1, x1, y1); rim(x0, y0, x0, y1); rim(x1, y0, x1, y1);
}
