// Geometry: the rounded people, and the few things that are built from scratch.
import { D, TWO, WATER, DECK, height, land, shore, world2 } from './plan.js';
const c2 = Math.cos(TWO.yaw), s2 = Math.sin(TWO.yaw);
// Two shells for every cut-out: the near one lies exactly on the painter's lines of sight, the far one bulges straight back.
export class Bodies {
  constructor(rims) { this.v = []; this.i = []; this.at = {}; this.rims = rims; }
  // rows: only this part of the figure (in picture rows). Returns where in the index list it is.
  add(f, relief, start, name = f.n, rows = [-1e4, 1e4]) {
    const { box, g, nx, ny, top, uv, ub = uv, z } = f, two = f.w === 'b', F = two ? TWO.F : D.F, H = two ? TWO.HOR : D.HOR, k = uv[2] / (box[2] - box[0]), per = z / F / k, first = this.i.length, base = this.v.length / 8, id = new Int32Array(nx * ny * 3).fill(-1), V = this.v; let n = base, r = this.rims + f.rim * 2; const ox = new Float32Array(nx * ny), oy = new Float32Array(nx * ny), full = (i, j) => i >= 0 && j >= 0 && i < nx - 1 && j < ny - 1 ? relief[start + j * nx + i] & 1 : 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = full(i - 1, j - 1) + full(i, j - 1) + full(i - 1, j) + full(i, j); if (c > 0 && c < 4) { ox[j * nx + i] = (relief[r++] << 24 >> 24) / 64 * g; oy[j * nx + i] = (relief[r++] << 24 >> 24) / 64 * g; } }   // the rim, pulled in to the outline
    const ground = (x, zz) => (two ? .35 + (H - f.foot) / F * z : f.foot > 0 && !f.wet ? height(x, zz) : -9);
    const low = f.foot ? 1.6 + (H - f.foot) / F * z : -9, put = (i, j, far) => {
      const q = (j * nx + i) * 3 + far; if (id[q] >= 0) return id[q]; const t = (relief[start + j * nx + i] >> 1) / 127 * top, px = box[0] + i * g + ox[j * nx + i], py = box[1] + j * g + oy[j * nx + i], dx = (px - 800) / F, dy = (H - py) / F, zz = far ? z : z - t; let x = dx * zz, y = 1.6 + dy * zz, w = far ? z + t : zz;
      if (far && f.foot && py > f.foot - 26) { let last = j; while (last + 1 < ny && relief[start + (last + 1) * nx + i] & 1) last++; if (j >= last - 1 && y - low < .16) y = Math.min(y, low - .02); }
      if (two) { const a = x, b = w; x = TWO.x + a * c2 + b * s2; w = TWO.z - a * s2 + b * c2; y += TWO.y - 1.6; }
      const u = far === 1 ? ub : uv; V.push(x, y, w, (far ? t : -t) / per, u[0] + (px - box[0]) * k, u[1] + (py - box[1]) * k, far && 1, per); return (id[q] = n++);
    };
    for (let j = 0; j < ny - 1; j++) { const py = box[1] + j * g; if (py < rows[0] || py >= rows[1]) continue; for (let i = 0; i < nx - 1; i++) { if (!(relief[start + j * nx + i] & 1)) continue; for (const s of [0, 1]) { const a = put(i, j, s), b = put(i + 1, j, s), c = put(i, j + 1, s), d = put(i + 1, j + 1, s); this.i.push(a, b, c, b, d, c); }
      const no = (x, y) => x < 0 || y < 0 || x >= nx - 1 || y >= ny - 1 || !(relief[start + y * nx + x] & 1), join = (x0, y0, x1, y1) => { const a = put(x0, y0, 0), b = put(x1, y1, 0), c = put(x0, y0, 2), d = put(x1, y1, 2); this.i.push(a, b, c, b, d, c); };        // close the seam between the two
      if (no(i - 1, j)) join(i, j, i, j + 1); if (no(i + 1, j)) join(i + 1, j, i + 1, j + 1); if (no(i, j - 1)) join(i, j, i + 1, j); } }
    return (this.at[name] = [first, this.i.length - first]);
  }
}
// ---------- tubes, boxes ----------
export class Built {
  constructor(rnd) { this.d = []; this.rnd = rnd; }
  tri(a, b, c, na, nb, nc, k, r) { for (const [p, n] of [[a, na], [b, nb], [c, nc]]) this.d.push(...p, k, ...n, r); }
  quad(a, b, c, d, n, k) { const r = this.rnd(); this.tri(a, b, c, n, n, n, k, r); this.tri(a, c, d, n, n, n, k, r); }
  tube(pts, rad, k, sides = 7, own = .5) {
    const ring = pts.map((p, i) => { const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)]; let d = b.map((v, j) => v - a[j]); const l = Math.hypot(...d); d = d.map((v) => v / l); let u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], m = Math.hypot(...w); const e = w.map((v) => v / m), h = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; return Array.from({ length: sides + 1 }, (_, s) => { const q = s / sides * 2 * Math.PI, n = e.map((v, j) => v * Math.cos(q) + h[j] * Math.sin(q)); return [p.map((v, j) => v + n[j] * rad[i]), n]; }); });
    for (let i = 0; i + 1 < ring.length; i++) for (let s = 0; s < sides; s++) { const [a, na] = ring[i][s], [b, nb] = ring[i][s + 1], [c, nc] = ring[i + 1][s], [d, nd] = ring[i + 1][s + 1]; this.tri(a, b, c, na, nb, nc, k, own); this.tri(b, d, c, nb, nd, nc, k, own); }
  }
  // o: corner, u v w: edges
  box(o, u, v, w, k) { const p = (a, b, c) => o.map((q, i) => q + u[i] * a + v[i] * b + w[i] * c), n = (a, s) => { const l = Math.hypot(...a) * s; return a.map((q) => q / l); }; this.quad(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0), n(w, -1), k); this.quad(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), n(w, 1), k); this.quad(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), n(u, -1), k); this.quad(p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0), n(u, 1), k); this.quad(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1), n(v, -1), k); this.quad(p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1), n(v, 1), k); }
}
export function build(scene, rnd) {
  const b = new Built(rnd), j = (s) => (rnd() - .5) * s;
  for (const [x, z, h, r, lean] of scene.trees) {                      // trunks lean and fork, like his
    const y = height(x, z) - .15, at = (t) => [x + lean * h * t + .16 * Math.sin(t * 4 + x), y + (h - y) * t, z + .12 * Math.sin(t * 3 + z)], R = r * .058, pts = [0, .06, .16, .32, .5, .68, .86, 1.02].map(at); b.tube(pts, [1.55, 1.18, 1, .92, .84, .7, .5, .25].map((v) => v * R), 0, 8);
    for (let i = 0; i < 3; i++) { const t = .46 + .13 * i, p = at(t), a = i * 2.3 + x, l = r * (.8 - .12 * i); b.tube([p, [p[0] + Math.cos(a) * l * .45, p[1] + l * .38, p[2] + Math.sin(a) * l * .45], [p[0] + Math.cos(a) * l * .95, p[1] + l * .95, p[2] + Math.sin(a) * l * .95]], [.5 * R, .36 * R, .14 * R], 0, 6); }
  }
  let own = 2; for (const f of scene.figs) if (f.head) {               // his trunks go on above the edge of the picture, just as thick and in their own colours
    const [m, h, row] = f.head, k = f.z / D.F, x = (m - 800) * k, y = 1.6 + (D.HOR - row) * k, w = h * k * .92, up = f.n === 'tree1' ? 1.6 : 2.8, lean = f.lean * up * .6; b.tube([[x, y - .12, f.z + .02], [x + lean * .5, y + up * .5, f.z + .1], [x + lean + j(.3), y + up, f.z + .2]], [w, w * .8, w * .4], 0, 9, own++);
  }
  for (let z = -44; z < 62; z += 1.9) { const e = scene.wood.findIndex((q) => q[0] > z), [z0, x0] = scene.wood[e - 1], [z1, x1] = scene.wood[e], x = x0 + (x1 - x0) * (z - z0) / (z1 - z0) + .3 + rnd() * 1.4; if (z > 17 && z < 24) continue; const y = -.1, l = j(.7); b.tube([[x, y, z], [x + l * .3, 2.2, z + j(.2)], [x + l, 5.4, z + j(.5)]], [.15, .11, .07], 0, 7); }
  // the landing stage: planks, posts, one rail
  const { x0, x1, z0, z1, y } = DECK; for (let x = x0; x < x1; x += .245) { const o = j(.05), h = j(.014); b.box([x, y - .045 + h, z0 + o], [.225, 0, j(.012)], [0, .045, 0], [j(.01), 0, z1 - z0 + j(.05)], 1); }
  for (const z of [z0 + .12, z1 - .2]) b.box([x0, y - .19, z], [x1 - x0, 0, 0], [0, .14, 0], [0, 0, .09], 1);
  const rail = []; for (let x = x0 + 1.2; x < x1 - .4; x += 2.35) for (const [z, up] of [[z0 + .02, .92], [z1 - .02, .10]]) { const xx = x + j(.06); b.tube([[xx, land(x, z) - .9, z], [xx, y + up, z]], [.062, .055], 0, 7); if (up > .5) rail.push([xx, y + up - .06, z]); } b.tube(rail, rail.map(() => .032), 4, 6);
  // the white wall and the house behind the bathers
  const T = (u, yy, v) => { const [x, z] = world2(u, v); return [x, yy, z]; }, dir = (u, v) => { const [x, z] = world2(u, v), [a, c] = world2(0, 0); return [x - a, 0, z - c]; }, Y = (r, v) => TWO.y + (TWO.HOR - r) / TWO.F * v;
  b.box(T(-40, 0, 61), dir(23.4, 0), [0, Y(347, 61), 0], dir(0, .3), 2); b.box(T(-14.9, 0, 61), dir(1.5, 0), [0, Y(304, 61), 0], dir(0, 1.5), 2); b.box(T(-15.1, Y(304, 61), 60.8), dir(1.9, 0), [0, .35, 0], dir(0, 1.9), 3); b.box(T(-20.4, 0, 65), dir(3.2, 0), [0, Y(306, 65), 0], dir(0, 5), 2); b.box(T(-20.6, Y(306, 65), 64.8), dir(3.6, 0), [0, .6, 0], dir(0, 5.4), 3); 
  return new Float32Array(b.d);
}
export function ballMesh(nu = 18, nv = 11) { const v = [], i = []; for (let a = 0; a <= nv; a++) for (let b = 0; b <= nu; b++) { const p = a / nv * Math.PI, q = b / nu * 2 * Math.PI; v.push(Math.sin(p) * Math.cos(q), Math.cos(p), Math.sin(p) * Math.sin(q)); } for (let a = 0; a < nv; a++) for (let b = 0; b < nu; b++) { const k = a * (nu + 1) + b; i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } return [new Float32Array(v), new Uint16Array(i)]; }
