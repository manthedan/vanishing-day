// The trees. Those in the picture come from the scan, branch by branch. The rest of the wood grows here, out of pieces of the same paint.
import { clamp, mix, ease, random } from '../../engine/gl.js';
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function* grow({ lines, dabs, first }, D, ground, keepOff) {
  const out = [], trunks = [], place = (x, y, z) => [(x / 10 - 800) / D.F * z / 1000, D.EYE + (D.HOR - y / 10) / D.F * z / 1000, z / 1000], rnd = random(41), pick = (l) => l[rnd() * l.length | 0], R = (a, b) => a + (b - a) * rnd();
  // ---------- his trees ----------
  const bark = [], limbs = [], twigs = [];
  let turn = 0; for (const [rank, name, free, thin, v] of lines) {
    if (!(++turn & 127)) yield;
    const n = v.length / 4, pt = []; let L = 0, r = 0;
    for (let i = 0; i < n; i++) { const [x, y, z, q] = v.slice(i * 4, i * 4 + 4); pt.push([x / 10, y / 10, q / 10]); r += q / 10 / n; if (i) L += Math.hypot(x - v[i * 4 - 4], y - v[i * 4 - 3]) / 10; }
    for (let i = 0; i < n - 1; i++) out.push(...place(v[i * 4], v[i * 4 + 1], v[i * 4 + 2]), v[i * 4 + 3] / 10, ...place(v[i * 4 + 4], v[i * 4 + 5], v[i * 4 + 6]), v[i * 4 + 7] / 10, thin[i] / 10, thin[i + 1] / 10, free, 0, 1, rank, 0, rnd());      // the third four: how thick it truly is at each end, and whether it hangs on nothing
    if (['pine', 'pine2', 'curly', 'big', 'fork', 'bend', 'left2'].includes(name)) bark.push(pt); else if (!name && L > 26 && r > 1.6) limbs.push(pt); else if (!name && L > 13 && r <= 1.6) twigs.push(pt);
    if (name && !['log', 'beam', 'forkb', 'bendb'].includes(name)) {    // roots: the foot of the trunk goes on down into the snow, and spreads a little
      const f = place(v[0], v[1], v[2]), r0 = v[7] / 10 / D.F * f[2] * 1.05, y = ground(f[0], f[2]), [u0, v0, q0] = pt[Math.min(2, n - 1)], [u1, v1] = pt[Math.min(4, n - 1)]; out.push(f[0], f[1] + .05, f[2], r0, f[0], y - .25, f[2], r0 * 1.35, u0, v0, u1, v1, q0 * .8, 0, 4, rnd());
      for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd() * .8, s = r0 * R(1.6, 2.6); out.push(f[0] + Math.cos(a) * r0 * .3, y + r0 * R(.7, 1.3), f[2] + Math.sin(a) * r0 * .3, r0 * .5, f[0] + Math.cos(a) * s, y - .06, f[2] + Math.sin(a) * s, r0 * .24, u0, v0, u1, v1, q0 * .5, .02, 4, rnd()); }
    }
    if (name && !['log', 'beam', 'lean', 'slant'].includes(name)) { const p = place(v[0], v[1], v[2]); trunks.push([p[0], p[2], Math.min(v[7] / 10 / D.F * p[2], .4) + .16]); }
  }
  const needles = []; for (const [i, [x, y, z, r]] of dabs.entries()) { if (!(i & 1023)) yield; out.push(...place(x, y, z), r / 10, 0, 0, 0, 0, i < first ? 0 : 1, 0, 0, 0, 1, i < first ? .1 : .3, 2, rnd()); if (r > 62 && y < 10400) needles.push([x / 10, y / 10, r / 10]); }
  // Snow lies heaped round the foot of every trunk, and the roots go down into it.
  const heap = (x, y, z, r, moved) => { for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd(), q = r * R(.7, 1.25); out.push(x + Math.cos(a) * q, y + .01, z + Math.sin(a) * q, r * R(.24, .38), 0, 0, 0, r * R(.7, 1.15), 0, 0, 0, 0, 1, .05, 5, rnd()); } };
  const his = out.length / 16; for (const [x, z, r] of trunks) heap(x, ground(x, z), z, r * .8); yield;
  // ---------- the wood behind you and on either side ----------
  // A branch follows points in space; its paint follows a branch of his, from the thick end to the thin one.
  const stroke = (to, pts, w0, w1, from, rank) => {
    const n = pts.length - 1, at = (t) => { const f = t * (from.length - 1), i = Math.min(f | 0, from.length - 2), u = f - i; return [0, 1, 2].map((k) => mix(from[i][k], from[i + 1][k], u)); };
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n); to.push([pts[i], mix(w0, w1, (i / n) ** .8), pts[i + 1], mix(w0, w1, ((i + 1) / n) ** .8), a[0], a[1], b[0], b[1], (a[2] + b[2]) / 2 * .8, rank, 1, rnd()]); }
  };
  const crooked = (p, dir, L, n, bend, lift = 0) => { const pts = [p]; let d = unit(dir); for (let i = 0; i < n; i++) { d = unit([d[0] + R(-bend, bend), d[1] + R(-bend, bend) + lift, d[2] + R(-bend, bend)]); p = add(p, d, L / n); pts.push(p); } return pts; };
  const tuft = (to, p, w, h, n) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28), r = Math.sqrt(rnd()), s = R(.07, .17) * (.7 + w * .4), c = pick(needles); to.push([add(p, [Math.cos(a) * r * w, R(-.5, 1) * h * (1.15 - r), Math.sin(a) * r * w]), s, [0, 0, 0], s * R(1.3, 2.1), c[0], c[1], c[0], c[1], c[2] * .9, .02 + .58 * rnd(), 3, rnd()]); } };
  const pine = (h) => {
    const to = [], n = 11, lean = [R(-.1, .1), 1, R(-.1, .1)], T = crooked([0, -.15, 0], lean, h * .5, n >> 1, .07, .02), T2 = crooked(T.at(-1), [R(-.22, .22), 1, R(-.22, .22)], h * .5, n - (n >> 1), .17, .1), P = [...T, ...T2.slice(1)], r0 = .034 * h + .02; stroke(to, P, r0, r0 * .3, pick(bark), 0);
    const at = (t) => { const f = t * (P.length - 1), i = Math.min(f | 0, P.length - 2); return P[i].map((v, k) => mix(v, P[i + 1][k], f - i)); }; let a = R(0, 6.28);
    for (let t = R(.42, .5); t < .98; t += R(.045, .09)) {              // limbs: out, a little down, and up again at the tips, with flat clouds of needles
      a += 2.4 + R(-.5, .5); const L = h * mix(.27, .09, ease(.45, 1, t)) * R(.6, 1.15), b = crooked(at(t), [Math.cos(a), R(-.1, .25), Math.sin(a)], L, 5, .2, .03), w = r0 * mix(.4, .18, t); stroke(to, b, w, w * .3, pick(limbs), .12);
      for (const i of [2, 3, 4]) { const d = add(b[i], b[i - 1], -1), s = crooked(b[i], [d[0] + R(-.3, .3), R(-.05, .4), d[2] + R(-.3, .3)], L * R(.25, .5), 3, .3, .04); stroke(to, s, w * .5, w * .16, pick(limbs), .35); if (rnd() < .5) { const u = crooked(s[2], [R(-1, 1), R(0, .9), R(-1, 1)], L * .22, 2, .3); stroke(to, u, .011, .005, pick(twigs), .7); } }
      if (rnd() < .86) tuft(to, add(b[5], [0, .06, 0]), L * .48, .11 + .05 * h * .3, 12 + L * 11 | 0); if (rnd() < .5) tuft(to, b[3], L * .33, .10, 9);
    }
    tuft(to, P.at(-1), h * .10, .17, 24); for (let i = 0; i < 9; i++) { const t = R(.1, .45), a2 = R(0, 6.28); stroke(to, crooked(at(t), [Math.cos(a2), R(-.3, .5), Math.sin(a2)], R(.15, .7), 3, .35), .017, .006, pick(limbs), .45); }
    return { to, r: r0 + .16, wide: h * .3 };
  };
  const bare = (h, stems) => {                                          // birch and mountain willow: twisted, bare, with long shoots that all turn up
    const to = [], branch = (p, dir, L, w, level) => {
      const n = level ? 4 : 7, b = crooked(p, dir, L, n, level ? .26 : .20, level ? .10 : .05); stroke(to, b, w, w * (level > 1 ? .3 : .45), level === 0 ? pick(bark) : level === 1 ? pick(limbs) : pick(twigs), [0, .1, .3, .62][level]); if (level > 2) return;
      const kids = [6, 4, 3][level]; for (let i = 0; i < kids; i++) { const t = mix(level ? .25 : .36, 1, (i + R(.1, .9)) / kids), j = Math.min(t * n | 0, n - 1), q = b[j].map((v, k) => mix(v, b[j + 1][k], t * n - j)), a = i * 2.4 + R(-.6, .6), s = R(.5, 1.1), d = add(b[j + 1], b[j], -1), du = unit(d); branch(q, [du[0] * .5 + Math.cos(a) * s, du[1] * .4 + R(.25, .9), du[2] * .5 + Math.sin(a) * s], L * R(.34, .58), Math.max(w * mix(.62, .35, t), .0045), level + 1); }
    };
    for (let i = 0; i < stems; i++) { const a = i * 2.4 + R(0, 1), o = stems > 1 ? .5 : .12; branch([Math.cos(a) * .12 * (stems - 1), -.12, Math.sin(a) * .12 * (stems - 1)], [Math.cos(a) * o, 1, Math.sin(a) * o], h * R(.55, .75) * (i ? R(.6, 1) : 1), .017 * h + .012, 0); }
    return { to, r: .2 + .05 * stems, wide: h * .3 };
  };
  const snag = (h) => { const to = [], P = crooked([0, -.1, 0], [R(-.2, .2), 1, R(-.2, .2)], h, 8, .10), r0 = .05 * h + .02; stroke(to, P, r0, r0 * .5, pick(bark), 0); for (let i = 0; i < 11; i++) { const j = 2 + rnd() * 6 | 0, a = R(0, 6.28), b = crooked(P[j], [Math.cos(a), R(-.4, .5), Math.sin(a)], R(.2, .9), 4, .35); stroke(to, b, .024, .007, pick(limbs), .2); if (rnd() < .6) stroke(to, crooked(b[2], [R(-1, 1), R(-.2, .8), R(-1, 1)], .3, 2, .3), .010, .005, pick(twigs), .6); } return { to, r: r0 + .16, wide: .8 }; };
  const kinds = { pine: [], bare: [], snag: [] }; for (const h of [4.2, 5.1, 6, 6.8, 7.6, 5.5]) { kinds.pine.push(pine(h)); yield; } for (const [h, n] of [[3.2, 1], [4.1, 1], [3.6, 2], [2.4, 3], [4.6, 1]]) { kinds.bare.push(bare(h, n)); yield; } for (const h of [1.3, 2.1, 3]) kinds.snag.push(snag(h));
  const stood = trunks.map(([x, z]) => [x, z, 1]);
  const stand = (k, x, z, s = 1) => {
    const a = R(0, 6.28), c = Math.cos(a) * s, e = Math.sin(a) * s, y = ground(x, z), t = (p) => [x + p[0] * c - p[2] * e, y + p[1] * s, z + p[0] * e + p[2] * c];
    heap(x, y, z, (k.r - .1) * s); const [, , , , u0, v0, u1, v1, q0] = k.to[0]; for (let i = 0; i < 5; i++) { const b = i * 1.257 + rnd() * .8, r0 = (k.r - .13) * s, f = r0 * R(1.5, 2.6); out.push(x + Math.cos(b) * r0 * .25, y + r0 * R(.8, 1.6), z + Math.sin(b) * r0 * .25, r0 * .45, x + Math.cos(b) * f, y - .05, z + Math.sin(b) * f, r0 * .2, u0, v0, u1, v1, q0 * .5, .02, 1, rnd()); }
    for (const [A, wa, B, wb, ...rest] of k.to) { const dab = rest[6] === 3; out.push(...t(A), wa * s, ...(dab ? [0, 0, 0] : t(B)), wb * s, ...rest); } trunks.push([x, z, k.r * s]); stood.push([x, z, 1]);
  };
  const free = (x, z, gap) => { if (keepOff(x, z)) return false; for (const [a, b] of stood) if ((a - x) ** 2 + (b - z) ** 2 < gap * gap) return false; return true; };
  let count = 0; for (let i = 0; i < 2600 && count < 104; i++) {
    const a = R(-Math.PI, Math.PI), r = 5 + 78 * rnd() ** 1.35, x = Math.sin(a) * r, z = 6 + Math.cos(a) * r; if (z > 30 && Math.abs(x) < 26) continue; const near = r < 24, wide = near ? 2.3 : 4.4; if (!free(x, z, wide + R(0, 3) * (near ? .8 : 1.6))) continue;
    const q = rnd(), k = q < (near ? .42 : .58) ? pick(kinds.pine) : q < .88 ? pick(kinds.bare) : pick(kinds.snag); if (z > 6.4 && Math.abs(x) < .66 * z + k.wide * 1.15 + .4) continue; stand(k, x, z, R(.82, 1.12)); count++; if (!(count & 7)) yield;
  }
  return { data: new Float32Array(out), trunks, his, count };
}
