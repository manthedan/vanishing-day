// The lie of the land. Everything is worked out from the print: the bridge's line, width and arch are read off its railings, the far shore off its waterline.
// The whole place is the same turned half round about C, the middle of the bridge. So the hill on the far bank sees the view that the hill on this bank sees.
import { clamp, mix, ease } from '../../engine/gl.js';
export const EYE = 1.6, WATER = -10.9, BANK = -9, A = 34 * Math.PI / 180, U = [Math.cos(A), Math.sin(A)], N = [-U[1], U[0]], P0 = [-4, 24.3], WIDE = 5.4, MID = 27, END = 35;   // the deck runs from s = MID - END to MID + END
export const C = [P0[0] + U[0] * MID + N[0] * WIDE / 2, P0[1] + U[1] * MID + N[1] * WIDE / 2];
export const M = [.872, .4895], Q = [.4895, -.872], RIVER = 39;              // across the river (towards the far bank), along it
export const turned = (x, z) => [2 * C[0] - x, 2 * C[1] - z];                // the same spot on the other side
export const TOP = [0, 1.2], FLAT = 2.2, FOOT = 17.8, SLOPE = .55;                         // the hill the frame stands on: its top, how far its foot reaches, how steep it is
const smax = (a, b, k) => { const h = clamp(.5 + .5 * (a - b) / k, 0, 1); return mix(b, a, h) + k * h * (1 - h); };

// ---------- the bridge: s metres along it, v metres across it (0 = the edge nearer the painter) ----------
const table = (rows) => (x) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < x) i++; const p = (k) => rows[clamp(k, 0, rows.length - 1)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], h = c[0] - b[0], u = clamp((x - b[0]) / h, 0, 1), m = (l, r) => (r === l ? 0 : (r[1] - l[1]) / (r[0] - l[0]) * h); return (2 * u ** 3 - 3 * u * u + 1) * b[1] + (u ** 3 - 2 * u * u + u) * m(a, c) + (3 * u * u - 2 * u ** 3) * c[1] + (u ** 3 - u * u) * m(b, d); };
const ARCH = [[0, -5.85], [10, -5.92], [12, -5.95], [14, -6.02], [16, -6.11], [18, -6.23], [20, -6.41], [22, -6.72], [24, -7.13], [26, -7.58], [28, -8.02], [30, -8.46], [32, -8.80], [33.6, -8.94], [35, -8.96]];      // deck height by distance from the middle, read off both railings
const deck = table(ARCH); export const arch = (s) => deck(Math.abs(s - MID));
const LOW = table([[-1, .66], [2, .60], [5, .55], [8, .50], [12, .485], [22, .52]]), HIGH = table([[-1, .76], [4, .74], [6, .64], [8, .65], [11, .72], [14, .61], [22, .58]]);     // the railing nearer the painter is a little lower than the other
export const rail = (s, v) => { const near = (v > WIDE / 2) === (s > MID), t = s > MID ? 2 * MID - s : s; return (near ? LOW : HIGH)(t); };
export const bridge = (x, z) => { const a = x - P0[0], b = z - P0[1]; return [a * U[0] + b * U[1], a * N[0] + b * N[1]]; };
export const onBridge = (s, v) => [P0[0] + U[0] * s + N[0] * v, P0[1] + U[1] * s + N[1] * v];

// ---------- the banks: q along the river, r across it, both from C ----------
export const river = (x, z) => { const a = x - C[0], b = z - C[1]; return [a * Q[0] + b * Q[1], a * M[0] + b * M[1]]; };
export const fromRiver = (q, r) => [C[0] + Q[0] * q + M[0] * r, C[1] + Q[1] * q + M[1] * r];
const GATE = river(...onBridge(MID - END, WIDE / 2)), [QT, RT] = river(...TOP), KNOLL = [QT + 7, RT - 17];                   // the hill goes on behind the frame
export const shore = (q) => {                                                // how far out this bank reaches at q, on this side; the far side is the same turned round
  const bulge = -RIVER + 6.2 * ease(-22, -8, q) * (1 - ease(46, 60, q)) + .5 * Math.sin(q * .21 + 1) + .35 * Math.sin(q * .53), d = q - QT, disc = Math.abs(d) < FOOT ? RT + Math.sqrt(FOOT * FOOT - d * d) : -99;
  return Math.max(bulge, disc);
};
export const hill = (q, r) => {                                              // height of this bank at (q, r)
  const d = Math.hypot(q - QT, r - RT), e = Math.hypot((q - KNOLL[0]) * .8, r - KNOLL[1]); let y = Math.min(0, -SLOPE * (d - FLAT)); y = smax(y, Math.min(.5, 5.2 - .5 * e), .8);
  const back = -9 + 2.6 * ease(-50, -95, r) + .35 * Math.sin(q * .13) * Math.sin(r * .17) * ease(7, 16, Math.hypot(q - GATE[0], r - GATE[1])); return Math.min(smax(y, back, 1.1), .9);
};
export function ground(x, z) { let [q, r] = river(x, z); if (r > 0) { q = -q; r = -r; } return r < shore(q) ? hill(q, r) : WATER; }
export function height(x, z) { const [s, v] = bridge(x, z); if (v > -.2 && v < WIDE + .2 && Math.abs(s - MID) < END) return arch(s); return ground(x, z); }

// How far across the visitor is: 0 on this bank, 1 on the far one.
export const progress = (x, z) => { const [s, v] = bridge(x, z), [, r] = river(x, z); return clamp(r / 66 + .5, 0, 1); };

// Pines: x, z, height, lean. Houses: x, z, width, depth, height of the wall, angle. All on this bank, and turned half round on the other.
export const PINES = [[-9.5, -9, 11, .1], [7, -8.5, 9, .05], [9.4, 1.4, 7.4, .16], [-18, -4, 12, .08], [8, -23, 12, 0], [-31, -17, 10, .1], [11, -35, 13, .05], [-46, -6, 11, .1], [-58, 9, 12, .12], [15, -48, 12, .1], [-24, 27.5, 8, .2], [23, -63, 12, 0], [-30, -40, 13, 0], [-2, -42, 12, 0]];
export const HOUSES = [[-26, 5.4, 7, 5, 2.7, -.58], [-35.5, -.6, 8, 5, 2.7, -.58], [-45.5, -7, 7, 5, 2.9, -.55], [-22.5, 20.8, 4.4, 3.4, 2.5, -.58], [-8, -26, 9, 5.5, 2.8, -.5], [7, -45, 8, 5, 2.8, -.9], [12, -57, 9, 5, 2.8, -.95]];
const solid = (x, z) => PINES.some(([a, b, h]) => Math.hypot(x - a, z - b) < .3 + h * .028) || HOUSES.some(([a, b, w, d, , t]) => { const u = x - a, v = z - b, c = Math.cos(t), s = Math.sin(t); return Math.abs(u * c + v * s) < w / 2 + .4 && Math.abs(v * c - u * s) < d / 2 + .4; });

// Keep the visitor on the banks and on the bridge, and out of walls and trunks.
export function walk(x, z, S) {
  const inside = (a, b) => {
    const [s, v] = bridge(a, b), t = Math.abs(s - MID); if (t < END + .3) { const w = t > END - 4 ? .15 : .42; if (v > w && v < WIDE - w) return true; }
    if (Math.abs(b - 2 * C[1] + 3.2) < .22 && Math.abs(Math.abs(a - 2 * C[0]) - .9) < .42) return false;         // the frame on the far hill: through it, not through its sides
    let [q, r] = river(a, b); const far = r > 0; if (far) { q = -q; r = -r; } if (r > shore(q) - .55 || r < -92 || Math.abs(q) > 105) return false;
    if (solid(...(far ? turned(a, b) : [a, b]))) return false;
    if (t < END + .1 && v > -.35 && v < WIDE + .35) return false; return true;               // not through the side of the railing
  };
  if (inside(x, z)) return [x, z]; if (!inside(S.x, S.z)) { const p = height(x, z) > WATER + .5 ? [x, z] : [S.x, S.z]; return p; }
  const dx = x - S.x, dz = z - S.z, L = Math.hypot(dx, dz); for (const a of [.3, -.3, .6, -.6, .95, -.95, 1.3, -1.3]) { const c = Math.cos(a), k = Math.sin(a), u = S.x + (dx * c - dz * k) * c, w = S.z + (dx * k + dz * c) * c; if (inside(u, w)) return [u, w]; }
  return [S.x, S.z];
}
// The path: down the steps, along the quay to the foot of the bridge, and off to the houses.
export const PATH = [[0, 3.9], [-2.2, 7.2], [-6.4, 11.6], [-10.2, 15.6], [-11.9, 18.6], [-19.6, 13.6], [-30, 7.2], [-44, -1.6], [-62, -11]];
const f = (v) => (Number.isInteger(v) ? v + '.' : v.toFixed(5));
// The same in GLSL.
export const planGLSL = `
const float WATER = ${f(WATER)}, BANK = ${f(BANK)}, WIDE = ${f(WIDE)}, MID = ${f(MID)}, END = ${f(END)}; const vec2 C2 = vec2(${C.map(f)}), BU = vec2(${U.map(f)}), BN = vec2(${N.map(f)}), BP = vec2(${P0.map(f)}), RM = vec2(${M.map(f)}), RQ = vec2(${Q.map(f)});
vec2 river(vec2 p) { p -= C2; return vec2(dot(p, RQ), dot(p, RM)); }
vec2 bridge(vec2 p) { p -= BP; return vec2(dot(p, BU), dot(p, BN)); }
float smax(float a, float b, float k) { float h = clamp(.5 + .5 * (a - b) / k, 0., 1.); return mix(b, a, h) + k * h * (1. - h); }
float shoreAt(float q) { float d = q - ${f(QT)}, b = ${f(-RIVER)} + 6.2 * smoothstep(-22., -8., q) * (1. - smoothstep(46., 60., q)) + .5 * sin(q * .21 + 1.) + .35 * sin(q * .53); return max(b, abs(d) < ${f(FOOT)} ? ${f(RT)} + sqrt(${f(FOOT * FOOT)} - d * d) : -99.); }
float hillAt(vec2 w) { float d = length(w - vec2(${f(QT)}, ${f(RT)})), e = length((w - vec2(${f(KNOLL[0])}, ${f(KNOLL[1])})) * vec2(.8, 1.)), y = min(0., -${f(SLOPE)} * (d - ${f(FLAT)})); y = smax(y, min(.5, 5.2 - .5 * e), .8); return min(smax(y, -9. + 2.6 * smoothstep(-50., -95., w.y) + .35 * sin(w.x * .13) * sin(w.y * .17) * smoothstep(7., 16., length(w - vec2(${GATE.map(f)}))), 1.1), .9); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 v = b - a, w = p - a; return length(w - v * clamp(dot(w, v) / dot(v, v), 0., 1.)); }
float pathAt(vec2 p) { if (river(p).y > 0.) p = 2. * C2 - p; float d = 99.; ${PATH.slice(1).map((b, i) => `d = min(d, seg(p, vec2(${PATH[i].map(f)}), vec2(${b.map(f)})));`).join(' ')} vec2 b = bridge(p); d = min(d, length(max(vec2(-(b.x - MID + END), abs(b.y - WIDE * .5) - WIDE * .5 + .6), vec2(b.x - MID + END - .5, 0.))) ); return d; }
float groundAt(vec2 p) { vec2 w = river(p); if (w.y > 0.) w = -w; return w.y < shoreAt(w.x) ? hillAt(w) : WATER; }
`;
