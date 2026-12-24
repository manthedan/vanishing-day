// The harbour from above: where the water ends, how high the stone lies, and where a visitor can go. World metres, x right, z into the picture.
import { clamp, mix, ease, breathe } from '../../engine/gl.js';

export const SEA = -3, X0 = -170, Z0 = -130, N = 400;                      // the ground map: N x N squares of one metre
export const W0 = [1.364, 4], U = [.574, .819], NN = [.819, -.574], THICK = .46;   // the parapet: a point of its water edge, along it (away from the painter), across it (onto the land)
export const along = (x, z) => [(x - W0[0]) * U[0] + (z - W0[1]) * U[1], (x - W0[0]) * NN[0] + (z - W0[1]) * NN[1]];
export const onWall = (t, d = 0) => [W0[0] + U[0] * t + NN[0] * d, W0[1] + U[1] * t + NN[1] * d];
export const top = (z) => .485 - .235 * Math.exp(-(Math.max(Math.abs(z - 1.95) - .7, 0) ** 2) / .45);   // worn down where people climb over
export const T_BRIDGE = -17.5, B0 = onWall(T_BRIDGE), BDIR = [-.819, .574], BLEN = 26.65, BW = .95;      // the plank bridge over the head of the basin
export const deckY = (s) => mix(.42, -.36, ease(0, BLEN, s)) + .95 * Math.sin(Math.PI * clamp(s / BLEN, 0, 1));       // how high its planks are, s metres from this side
export const onBridge = (x, z) => [(x - B0[0]) * BDIR[0] + (z - B0[1]) * BDIR[1], (x - B0[0]) * BDIR[1] - (z - B0[1]) * BDIR[0]];
export const STAIR = { x0: -30.6, x1: -26.4, z0: 23.1, z1: 25.1, drop: 2.05 }, STAGE = { x0: -26.6, x1: -20.4, z0: 21.2, z1: 27, y: -2.62 };   // stone steps on the far quay, and the landing stage they lead to
export const LAND0 = { x0: -1.5, x1: .6, z0: .7, z1: 2.12, y: .24 };       // a stone landing under the left half of the frame, below the edge of the picture
const rect = (x, z, r, m) => Math.min(x - r.x0, r.x1 - x, z - r.z0, r.z1 - z) - m;

export async function makePlan(scene) {
  const P = scene.water, n = P.length, A = scene.land, map = new Float32Array(N * N * 4), G = N / 4 + 2, lo = new Float32Array(G * G);
  for (let j = 0; j < G; j++) { await breathe(); for (let i = 0; i < G; i++) { const x = X0 + (i - .5) * 4, z = Z0 + (j - .5) * 4; let w = 0, v = 0; for (const [a, b, h] of A) { const q = ((x - a) ** 2 + (z - b) ** 2 + .6) ** -1.6; w += q; v += q * h; } lo[j * G + i] = v / w; } }
  // For each square the nearest stretch of the water's edge. Eight by eight of them ask only the stretches that can be the nearest for one of them: those less than a tile's width further from its middle than the nearest is.
  const edge = Float64Array.from(P.flatMap((a, k) => { const b = P[(k + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1]; return [a[0], a[1], dx, dz, dx * dx + dz * dz, b[1]]; })), T = 8, few = [];
  const share = (o, x, z) => clamp(((x - edge[o]) * edge[o + 2] + (z - edge[o + 1]) * edge[o + 3]) / edge[o + 4], 0, 1), off = (o, x, z, t) => (x - edge[o] - t * edge[o + 2]) ** 2 + (z - edge[o + 1] - t * edge[o + 3]) ** 2;
  for (let j = 0; j < N; j += T) for (let i = 0; i < N; i += T) { const x = X0 + i + T / 2, z = Z0 + j + T / 2, d = P.map((_, k) => Math.sqrt(off(k * 6, x, z, share(k * 6, x, z)))), most = Math.min(...d) + T * 1.5; few.push(d.flatMap((v, k) => (v < most ? [k * 6] : []))); }
  for (let j = 0; j < N; j++) {
    if (!(j & 3)) await breathe();
    const z = Z0 + j + .5, cuts = []; for (let o = 0; o < n * 6; o += 6) if ((edge[o + 1] > z) !== (edge[o + 5] > z)) cuts.push(edge[o] + (z - edge[o + 1]) / edge[o + 3] * edge[o + 2]);
    for (let i = 0; i < N; i++) {
      const x = X0 + i + .5; let best = 1e9, at = 0, along = 0, inside = false; for (const c of cuts) if (x < c) inside = !inside;
      for (const o of few[(j / T | 0) * (N / T) + (i / T | 0)]) { const t = share(o, x, z), d = off(o, x, z, t); if (d < best) { best = d; at = o / 6; along = t; } }
      const a = P[at], b = P[(at + 1) % n], wid = a[2] > 0 && b[2] > 0 ? mix(a[2], b[2], along) : a[2];
      const u = (i + .5) / 4 + .5, v = (j + .5) / 4 + .5, iu = Math.min(u | 0, G - 2), iv = Math.min(v | 0, G - 2), fu = u - iu, fv = v - iv, q = iv * G + iu;
      const m = (j * N + i) * 4; map[m] = clamp(Math.sqrt(best), 0, 30) * (inside ? -1 : 1); map[m + 1] = mix(mix(lo[q], lo[q + 1], fu), mix(lo[q + G], lo[q + G + 1], fu), fv); map[m + 2] = wid;
    }
  }
  // [distance to the water's edge (+ on land), height of the ground there, width of the slope: 0 = a wall]
  const at = (x, z) => { const u = clamp(x - X0 - .5, 0, N - 1.001), v = clamp(z - Z0 - .5, 0, N - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = (j * N + i) * 4; return [0, 1, 2].map((k) => mix(mix(map[q + k], map[q + 4 + k], a), mix(map[q + N * 4 + k], map[q + N * 4 + 4 + k], a), b)); };
  const land = (x, z) => { const [s, g, w] = at(x, z); if (s < 0) return SEA; if (w < .3) return g; const k = clamp(s / w, 0, 1); return SEA + (g - SEA) * (k * k * (3 - 2 * k) * .35 + .65 * Math.sin(k * Math.PI / 2)); };
  return { map, at, land };
}

export const MAP = `
const float SEA = ${SEA}.;
vec4 mapAt(vec2 p) { return textureLod(uGround, (p - vec2(${X0}., ${Z0}.)) / ${N}., 0.); }
float landH(vec4 m) { if (m.r < 0.) return SEA; if (m.b < .3) return m.g; float k = clamp(m.r / m.b, 0., 1.); return mix(SEA, m.g, k * k * (3. - 2. * k) * .35 + .65 * sin(k * 1.5708)); }
vec2 onWall(vec2 p) { p -= vec2(${W0[0]}, ${W0[1]}.); return vec2(dot(p, vec2(${U})), dot(p, vec2(${NN}))); }
`;

// ---------- where feet go ----------
// How far inside the walkable ground a place is, in metres (negative: outside).
function room(w, x, z) {
  const s = w.state, [sh, , wide] = s.plan.at(x, z), [t, d] = along(x, z), [b, c] = onBridge(x, z);
  let edge = .4; if (t > -46 && t < .9 && Math.abs(d) < 3) edge = Math.abs(t - T_BRIDGE) < BW ? .05 : mix(.76, .3, Math.exp(-(((z - 2) / 1.2) ** 4)));
  else if (wide > .3) edge = Math.max(edge, .8 * wide * (1 - ease(2.5, 4, wide)));      // a narrow bank is as steep as a wall: stay on top of it
  let f = sh - edge; if (z > 78 && x < -20) f = Math.min(f, sh - 1);
  f = Math.max(f, Math.min(b + 1.2, BLEN + 1.2 - b, BW - .28 - Math.abs(c)), rect(x, z, STAIR, .3), Math.min(rect(x, z, STAGE, .32)), rect(x, z, { x0: -30.9, x1: -26, z0: 23.1, z1: 25.1 }, .3));
  f = Math.min(f, x + 88, 62 - x, z + 44, 152 - z);
  for (const q of s.solid) { const e = q.r !== undefined ? Math.hypot(x - q.x, z - q.z) - q.r - .28 : Math.max(Math.abs(x - q.x) - q.w, Math.abs(z - q.z) - q.d) - .3; if (e < f && !(q.when && !q.when(s))) f = e; }
  return f;
}
export function keep(w, x, z, S) {
  if (room(w, x, z) >= 0) return [x, z];
  let a = x, b = z; for (let i = 0; i < 7; i++) { const f = room(w, a, b); if (f >= -.002) break; const h = .04, gx = (room(w, a + h, b) - room(w, a - h, b)) / (2 * h), gz = (room(w, a, b + h) - room(w, a, b - h)) / (2 * h), g = Math.hypot(gx, gz); if (g < .05) break; const k = Math.min(-f + .003, .5) / g; a += gx * k / Math.max(g, .4) * Math.max(g, .4); b += gz * k; }
  const now = room(w, S.x, S.z), f = room(w, a, b), D = w.D;
  if (now < -.01) {                                                        // stepping in over the water: glide onto the stone
    const v = Math.hypot(S.vx, S.vz), part = v ? Math.min(1, 60 * Math.hypot(x - S.x, z - S.z) / v) : 1, d = Math.hypot(a - x, b - z), go = Math.min(1, part * (.03 / Math.max(d, 1e-6) + .06));      // part: how much of a sixtieth of a second this step is, so that short steps don't pull harder
    if (f <= now) return [x, z]; const to = z + (b - z) * go; return [x + (a - x) * go, z > D.ZC ? Math.max(to, D.ZC + .001) : to];      // never back out through the frame: that is for the visitor to do
  }
  return f > -.05 && Math.hypot(a - S.x, b - S.z) < 1.5 * Math.hypot(x - S.x, z - S.z) + .06 ? [a, b] : [S.x, S.z];
}
// The surface underfoot.
export function floor(w, x, z) {
  const p = w.state.plan; if (!p) return 0; let y = p.land(x, z); const [t, d] = along(x, z), [b, c] = onBridge(x, z);
  if (b > -.3 && b < BLEN + .5 && Math.abs(c) < BW + .1) return Math.max(deckY(b), y);
  if (t > -46 && t < .32 && d > -.12 && d < THICK + .05) return Math.max(y, top(z));
  if (rect(x, z, STAGE, -.2) > 0 && x > STAIR.x1 - .3) return STAGE.y; if (rect(x, z, STAIR, -.2) > 0) { const k = clamp((x - STAIR.x0 - .5) / (STAIR.x1 - STAIR.x0 - .7), 0, 1); return mix(p.at(-32, 24)[1], STAGE.y + .12, k); }
  if (rect(x, z, LAND0, -.3) > 0) return LAND0.y; if (y < -2.9 && Math.hypot(x, z - 2) < 4) return LAND0.y; return y;      // who steps in over the open water glides to the stone; the bank further on is ground, all the way down
}
export const MAPU = 'uniform sampler2D uGround;' + MAP;

// The air beyond the edge of her picture: the same cream and thin blue, drawn out in long level clouds.
export const AIR = `
uniform sampler2D uSky;
vec3 airAt(vec3 d) {
  vec2 a = vec2(atan(d.x, d.z) / 6.2831853 + .5, (90. - degrees(asin(clamp(d.y, -1., 1.)))) / 96.); vec3 c = textureLod(uSky, vec2(a.x, clamp(a.y, .004, .99) * .5), 0.).rgb;
  float h = max(d.y, 0.); vec2 p = d.xz / (h + .22), q = mat2(.8, -.6, .6, .8) * p; float n = vnoise(vec2(q.x * .55, q.y * 1.5) + 3.7) * .62 + vnoise(vec2(q.x * 1.3, q.y * 3.4) + 9.1) * .38;
  vec3 e = mix(vec3(.715, .800, .765), vec3(.855, .835, .735), smoothstep(.30, .64, n + .10 * smoothstep(.35, .05, h))); e = mix(e, vec3(.835, .790, .700), .7 * smoothstep(.20, .02, h));
  float inside = d.z > .05 ? max(abs(d.x / d.z) - .54, (d.y / d.z) - .31) : 1.; return mix(c, e, .85 * smoothstep(-.02, .5, inside));
}
`;
