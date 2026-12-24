// Bugs 1, 2 and 7: crows, a cat, a train that weren't there until the picture opened, or that vanished while it did; a tree painted twice.
import { S, before, see, inward, outward, pixelOf, placeOf, fresh, size, mark, round } from '../kit.js';

const CELL = 14;                                                       // pixels: smaller than the smallest thing that has ever gone missing
const pose = (w) => ({ ...w.pose, y: w.pose.y || 0 });
// Stand before the picture with the eye at the painter's height, whatever the ground does there.
function stand(w, { x, z, yaw = 0, pitch = 0 }) { before(w, x, z, yaw, pitch); S.y = pose(w).y + 1.6; fresh(); S.y = pose(w).y + 1.6; }
const flat = (w, draw) => { const was = w.card; w.card = { is: 'off' }; try { return draw(); } finally { w.card = was; } };
// The painting as the painter saw it: for every pixel of a view from E its colour on the untouched canvas, and how far away the thing is that is painted there.
function painted(w) {
  stand(w, { x: 0, z: 0 }); const open = see(true), canvas = flat(w, see), { HW, YB, YT } = w.D.hung, spots = [];
  for (let y = 0; y < open.h; y++) for (let x = 0; x < open.w; x++) { const q = inward(pose(w), placeOf(open, x, y, 1)), k = 3.2 / q[2], X = q[0] * k, Y = 1.6 + (q[1] - 1.6) * k; if (Math.abs(X) > HW - .02 || Y < YB + .02 || Y > YT - .02) continue; const i = y * open.w + x; spots.push([x, y, (q[0]) / q[2], (q[1] - 1.6) / q[2], Math.min(open.z[i], 1e4) * 1, canvas.c[i * 4], canvas.c[i * 4 + 1], canvas.c[i * 4 + 2]]); }
  return { open, canvas, spots };
}
const cache = new Map();
// Walk to (x, z), find every spot of the painting where its depth says it should be by now, and compare colours, block by block.
export function strays(w, at) {
  size(960, 540); const ref = cache.get(w) ?? painted(w); cache.clear(); cache.set(w, ref); stand(w, at); const v = see(true), H = inward(pose(w), [S.x, S.y, S.z]), HW = w.D.hung.HW, ease = (a, b, q) => { const t = Math.min(1, Math.max(0, (q - a) / (b - a))); return t * t * (3 - 2 * t); };
  const t = Math.max(.02, ease(-2.7, -.25, H[2]) * (1 - ease(HW + 1.6, HW + 3.4, Math.abs(H[0])))), far = t <= .021, cells = new Map(), front = flat(w, see);
  for (const [x, y, a, b, z, r, g, bl] of ref.spots) {
    const f = far ? 3.2 / z : 1 / (z / 3.2 * (1 - t) + t), zz = z * f, q = pixelOf(v, outward(pose(w), [a * zz, 1.6 + b * zz, zz])); if (!q) continue; const X = q[0] | 0, Y = q[1] | 0; if (X < 0 || Y < 0 || X >= v.w || Y >= v.h) continue;
    const i = Y * v.w + X; if (v.z[i] < q[2] * .93 - .05) continue;   // something nearer stands in the way
    const id = (x / CELL | 0) + (y / CELL | 0) * 1000; let c = cells.get(id); if (!c) cells.set(id, c = { n: 0, x, y, X, Y, got: [0, 0, 0], open: [0, 0, 0], shut: [0, 0, 0] }); const o = [r, g, bl]; c.n++; for (let k = 0; k < 3; k++) { c.got[k] += v.c[i * 4 + k]; c.open[k] += o[k]; c.shut[k] += front.c[i * 4 + k]; }
  }
  // While it opens, the flat canvas and the open picture lie over each other: anything between the two colours is right. What is left over is averaged with its sign over a patch of three by three blocks, so that brush marks that shifted a little cancel out and a thing that is missing doesn't.
  const left = new Map(); for (const [id, { n, got, open, shut }] of cells) if (n > CELL * CELL * .5) { const g = got.map((q) => q / n), a = open.map((q) => q / n), b = shut.map((q) => q / n), d = b.map((q, k) => q - a[k]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, s = far ? 1 : L ? Math.min(1, Math.max(0, g.reduce((m, q, k) => m + (q - a[k]) * d[k], 0) / L)) : 0; left.set(id, g.map((q, k) => q - a[k] - s * d[k])); }
  const out = []; for (const id of left.keys()) { const c = cells.get(id), sum = [0, 0, 0]; let n = 0; for (const o of [-1001, -1000, -999, -1, 0, 1, 999, 1000, 1001]) { const q = left.get(id + o); if (q) { n++; for (let k = 0; k < 3; k++) sum[k] += q[k]; } } out.push({ one: Math.max(...left.get(id).map(Math.abs)), d: n < 6 ? 0 : Math.max(...sum.map((q) => Math.abs(q / n))), x: c.x, y: c.y, X: c.X, Y: c.Y }); }
  return { view: v, ref, front, t, cells: out.sort((p, q) => q.d - p.d), one: Math.max(...out.map((c) => c.one)) };
}
const pick = (r, a, b) => a + r() * (b - a), LIMIT = [14, 38];        // steps in colour, of 255, over a patch of three by three blocks: from across the hall | while it opens. The worst there is without anything missing is 37: thin twigs in winter, drawn sharp over his soft ones
export default {
  says: 'a picture on the wall is the whole untouched painting, and nothing in it vanishes or appears while you walk up to it',
  cases(w, r) {
    const H = w.D.hung.HW, c = [-3.2, -2.3, -1.9, -1.6, -.9, -.4].map((z) => ({ x: 0, z }));
    for (const [a, b] of [[-6, -2.8], [-2.4, -1.4], [-1.4, -.3]]) { const z = pick(r, a, b), x = pick(r, -.7, .7) * Math.min(H, 1.2); c.push({ x: round(x), z: round(z), yaw: round(-Math.atan2(x, 3.2 - z) * .8) }); }
    return c;
  },
  check(w, at) { const s = strays(w, at), limit = LIMIT[s.t <= .021 ? 0 : 1], [c] = s.cells; return c.d <= limit ? null : { what: `at (${c.X}, ${s.view.h - c.Y}) of the picture, the colour is ${c.d.toFixed(0)} of 255 off what is painted there (at most ${limit}); the picture is ${(s.t * 100).toFixed(0)} % open`, view: mark(s.view, s.cells.filter((q) => q.d > limit).slice(0, 60).map((q) => ({ x: q.X, y: q.Y }))) }; },
  simpler: (c) => [{ x: 0, z: c.z }, { ...c, yaw: 0 }, { ...c, x: round(c.x, 1) }, { ...c, z: round(c.z, 1) }],
};
