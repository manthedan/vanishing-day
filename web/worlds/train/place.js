// The lie of the land: a river, two banks, a brick bridge with the railway on it, and a timber landing with stairs. The same shapes in JavaScript and in GLSL.
// A line along the track has X = x - TX z. Heights: water -11.6, meadow about -10.5, rails -2.2, parapet tops -.5, the landing at the frame 0.
const mix = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const TX = .032812, WATER = -11.6, RAIL = -2.2, PARA = -.5, ZC = 4.8;
export const Z0 = -22.5, Z1 = 60.5, ARCH = [[-22.5, 1.5], [7, 31], [36.5, 60.5]], PIER = [[1.5, 7], [31, 36.5]], LEFT = [1.5, 2.5], RIGHT = [8, 9.1];   // the bridge: where it starts and ends, its arches, piers and parapets
export const LAND = { x0: -5.4, x1: 4.9, z0: 1.4, z1: 8.2 }, STAIR = { x0: -1.5, x1: 1.2, z0: 8.2, z1: 27.6, y1: -10.75 }, RAMP = { X0: 2.85, X1: 4.85, a: 8.2, b: 12.8, c: 1.4, d: -3.2 }, JETTY = { x0: -29.4, x1: -26.6, z0: 20.9, z1: 34, y: -10.5 };
export const VIEW = [-28, 32.4], SUNWARD = -1.745;                      // the end of the jetty, and the way to look from there
export const archY = (z) => { for (const [a, b] of ARCH) if (z > a && z < b) { const c = (a + b) / 2, r = (b - a) / 2, t = (z - c) / r; return -8.2 + 5.3 * Math.sqrt(Math.max(0, 1 - t * t)); } return -99; };
const shoreN = (x) => 29 - .0062 * (x - 3) ** 2 - .9 * Math.max(0, -x - 31), shoreF = (x) => Math.min(58 + (x < 3 ? .022 : -.0045) * (x - 3) ** 2, 112 + .15 * Math.max(0, -128 - x) + 3 * Math.max(0, x + 128));
export const wet = (x, z) => { const q = x - 3, n = Math.hypot(1, -.0124 * q + (x < -31 ? .9 : 0)), f = Math.hypot(1, x < -128 ? .15 : .044 * Math.min(q, 0)); return Math.min((z - shoreN(x)) / n, (shoreF(x) - z) / f); };          // metres from the shore, more than 0 in the river
export function ground(x, z) {                                          // without the bridge
  const d = -wet(x, z); let y = -11.9 + 1.3 * ease(-.5, 2.4, d) + .55 * ease(4, 30, d) + .22 * ease(3, 12, d) * Math.sin(x * .13 + 1) * Math.sin(z * .11 + 2);
  if (z < Z0 || z > Z1) y = Math.max(y, RAIL - Math.max(0, Math.abs(x - TX * z - 5.3) - 4.1) * .6); return Math.max(y, WATER);
}
export const terrain = `
  float X = p.x - ${TX} * p.y, q = p.x - 3.; bool on = p.y > -22.5 && p.y < 60.5; if (on && uP.y > -1.2 && X > 1.5 && X < 9.1) return -2.2;
  float n = 29. - .0062 * q * q - .9 * max(0., -p.x - 31.), f = min(58. + (q < 0. ? .022 : -.0045) * q * q, 112. + .15 * max(0., -128. - p.x) + 3. * max(0., p.x + 128.));
  float d = -min((p.y - n) / length(vec2(1., -.0124 * q + (p.x < -31. ? .9 : 0.))), (f - p.y) / length(vec2(1., p.x < -128. ? .15 : .044 * min(q, 0.))));
  float y = -11.9 + 1.3 * smoothstep(-.5, 2.4, d) + .55 * smoothstep(4., 30., d) + .22 * smoothstep(3., 12., d) * sin(p.x * .13 + 1.) * sin(p.y * .11 + 2.);
  if (!on) y = max(y, -2.2 - max(0., abs(X - 5.3) - 4.1) * .6); return max(y, -11.6);`;
export const land = `
float wet(vec2 p) { float q = p.x - 3., n = 29. - .0062 * q * q - .9 * max(0., -p.x - 31.), f = min(58. + (q < 0. ? .022 : -.0045) * q * q, 112. + .15 * max(0., -128. - p.x) + 3. * max(0., p.x + 128.));
  return min((p.y - n) / length(vec2(1., -.0124 * q + (p.x < -31. ? .9 : 0.))), (f - p.y) / length(vec2(1., p.x < -128. ? .15 : .044 * min(q, 0.)))); }
bool onBridge(vec2 p) { float X = p.x - ${TX} * p.y; return p.y > -22.5 && p.y < 60.5 && X > 1.5 && X < 9.1; }
float lowland(vec2 p) { float d = -wet(p); return max(-11.9 + 1.3 * smoothstep(-.5, 2.4, d) + .55 * smoothstep(4., 30., d) + .22 * smoothstep(3., 12., d) * sin(p.x * .13 + 1.) * sin(p.y * .11 + 2.), -11.6); }
`;

// ---------- where a body can stand ----------
const inX = (x, z, a, b) => { const X = x - TX * z; return X > a && X < b; }, box = (x, z, r, m = 0) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
export const onStair = (x, z) => x > STAIR.x0 && x < STAIR.x1 && z > STAIR.z0 - .01 && z < STAIR.z1;
// low: standing on the ground, not on the bridge, the landing or the stairs above it.
export function level(x, z, low) {
  if (box(x, z, JETTY)) return Math.max(JETTY.y, ground(x, z)); if (low) return ground(x, z);
  if (box(x, z, LAND)) return 0; if (onStair(x, z)) return mix(0, STAIR.y1, (z - STAIR.z0) / (STAIR.z1 - STAIR.z0));
  if (inX(x, z, 1.5, 9.1) && z > Z0 && z < Z1) { if (inX(x, z, RAMP.X0 - .3, RAMP.X1 + .3)) { if (z >= RAMP.a && z < RAMP.b) return mix(0, RAIL, (z - RAMP.a) / (RAMP.b - RAMP.a)); if (z <= RAMP.c && z > RAMP.d) return mix(0, RAIL, (RAMP.c - z) / (RAMP.c - RAMP.d)); } return RAIL; }
  return ground(x, z);
}
const trees = []; export const plant = (x, z, r) => trees.push([x, z, r]);
export function allowed(x, z, low, trainNear = false) {
  if (x < -72 || x > 88 || z < -72 || z > 178 || (z > 94 && x < -30)) return false;           // (and not up to the old road bridge, which is only meant to be seen across the water)
  for (const [a, b, r] of trees) if (Math.hypot(x - a, z - b) < r) return false;
  if (box(x, z, { ...JETTY, z0: 22 }, .3)) return true; const open = z > Z1 || z < Z0;
  if (!low && !open) {
    if (box(x, z, LAND, .3)) return true; if (x > STAIR.x0 + .25 && x < STAIR.x1 - .25 && z > 7.6 && z < 28) return true;
    if (inX(x, z, RAMP.X0 + .12, RAMP.X1 - .1) && ((z > 7.6) || z < 2)) return true; return false;
  }
  if (wet(x, z) > -.5) return false; if (inX(x, z, 4.95, 8.25) && ground(x, z) > -3 && (trainNear || (z > 0 && z < 62.5) || (z < 0 && z > -24.5))) return false;
  if (low && !open) {
    if (x > STAIR.x0 - .3 && x < STAIR.x1 + .3 && z > 7 && z < 27) return false; if (x > LAND.x0 - .2 && x < 1.6 && z > LAND.z0 - .3 && z < 8.4) return false;
    for (const [a, b] of PIER) if (z > a - .4 && z < b + .4 && inX(x, z, -1.4, 12)) return false; if (inX(x, z, 1, 9.7) && (z < Z0 + .5 || z > Z1 - .5)) return false;
  }
  return true;
}
export function eyeUp(x, z) { return mix(2.4, 1.6, ease(.5, 3.1, Math.hypot(Math.max(0, Math.abs(x) - 3), z - ZC))); }
