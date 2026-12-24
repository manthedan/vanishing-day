// The lie of the land: a lawn at height 0, its bank down to the river on the left, and across the water the other bank, where the bathers are. The same formulas as paintings/jatte/land.py.
import { clamp, dims } from '../../engine/gl.js';
import { pictures } from '../../museum.js';
export const D = dims(pictures.jatte.frame), WATER = -1.25;
export const TWO = { x: -20.5, y: .35, z: -8, yaw: -40 * Math.PI / 180, F: 2200, HOR: 381, H: 1062 };                 // where Seurat's Bathers at Asnières lines up: the eye, which way it looks, its lens
export const D2 = dims({ H: TWO.H, HOR: TWO.HOR, HW: 1600 * 3.2 / (2 * TWO.F), EYE: 1.6 });
export const DECK = { x0: -19.5, x1: -2.95, z0: -8.75, z1: -7.35, y: -.42 };                                          // the landing stage that leads across
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, c2 = Math.cos(TWO.yaw), s2 = Math.sin(TWO.yaw);
export const shore = (z) => -4.95 - 2.9 * (ss(14, 29, z) - ss(33, 52, z)) + .075 * Math.max(z - 48, 0) + .9 * Math.max(z - 230, 0) + .6 * (1 - ss(-12, 0, z)) * Math.sin(z * .21);
export const local2 = (x, z) => [(x - TWO.x) * c2 - (z - TWO.z) * s2, (x - TWO.x) * s2 + (z - TWO.z) * c2], world2 = (u, v) => [TWO.x + u * c2 + v * s2, TWO.z - u * s2 + v * c2];
export const shore2 = (v) => Math.min(1.4 + .84 * Math.min(v, 0), Math.max(.86, .31 * v - .2)) - 1.4 * ss(7.5, 11.5, v) - .165 * Math.max(v - 10.5, 0);
export function land(x, z) { const s = x - shore(z), a = -1.05 * (1 - ss(.2, 3.4, s)) - .8 * (1 - ss(-.4, .2, s)); const [u, v] = local2(x, z), t = shore2(v) - u, b = -.45 - .8 * (1 - ss(-.35, .25, t)) - .6 * (1 - ss(-2, -.3, t)) + .45 * ss(3, 14, t); return Math.max(a, b); }
export const onDeck = (x, z, m = 0) => x > DECK.x0 + m && x < DECK.x1 - m * .2 && z > DECK.z0 + m && z < DECK.z1 - m;
export const height = (x, z) => (onDeck(x, z) ? Math.max(land(x, z), DECK.y) : land(x, z));
const f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
export const terrainParts = `
float shore(float z) { return -4.95 - 2.9 * (smoothstep(14., 29., z) - smoothstep(33., 52., z)) + .075 * max(z - 48., 0.) + .9 * max(z - 230., 0.) + .6 * (1. - smoothstep(-12., 0., z)) * sin(z * .21); }
const vec3 E2 = vec3(${f(TWO.x)}, ${f(TWO.y)}, ${f(TWO.z)}); const vec2 T2 = vec2(${c2}, ${s2}); const float F2 = ${f(TWO.F)}, HOR2 = ${f(TWO.HOR)}, WATER = ${f(WATER)}; const vec2 IMG2 = vec2(1600., ${f(TWO.H)});
vec2 local2(vec2 p) { vec2 v = p - E2.xz; return vec2(v.x * T2.x - v.y * T2.y, v.x * T2.y + v.y * T2.x); }
float shore2(float v) { return min(1.4 + .84 * min(v, 0.), max(.86, .31 * v - .2)) - 1.4 * smoothstep(7.5, 11.5, v) - .165 * max(v - 10.5, 0.); }
float west(vec2 p) { vec2 l = local2(p); return shore2(l.y) - l.x; }                                                 // metres in from the water on the bathers' bank
float land(vec2 p) {
  float s = p.x - shore(p.y), t = west(p), a = s > 3.4 ? 0. : -1.05 * (1. - smoothstep(.2, 3.4, s)) - .8 * (1. - smoothstep(-.4, .2, s));
  float b = -.45 - .8 * (1. - smoothstep(-.35, .25, t)) - .6 * (1. - smoothstep(-2., -.3, t)) + .45 * smoothstep(3., 14., t); return max(a, b); }
`;
// ---------- where one can go ----------
// Round things to walk round: [ax, az, bx, bz, radius], a segment with a radius.
export function keep(x, z, S, w) {
  const { solid, edge } = w.state; let onW = false;
  for (let n = 0; n < 3; n++) {
    for (const [ax, az, bx, bz, r] of solid) { if (Math.abs(x - ax) > 3 + r || Math.abs(z - az) > 3 + r) continue; const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz + 1e-6), 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < r) { const k = d > 1e-4 ? r / d : 0; x = px + (x - px) * k + (d > 1e-4 ? 0 : r); z = pz + (z - pz) * k; } }
    const deckish = z > DECK.z0 - .05 && z < DECK.z1 + .05 && x > DECK.x0 - 1.5 && x < DECK.x1 + 1.5, [u, v] = local2(x, z), t = shore2(v) - u; onW = t > -.5;
    if (deckish && !(x - shore(z) > .9) && !(t > .55)) { const m = -.05 + .27 * clamp(Math.min(.9 - x + shore(z), .55 - t) / .4, 0, 1); z = clamp(z, DECK.z0 + m, DECK.z1 - m - .22 * (1 - ss(.3, 1.2, Math.abs(x - DECK.x0)))); continue; }      // at its far end the bank falls away beside the last plank
    if (onW && !(x - shore(z) > .5)) { const v2 = clamp(v, -9, 24), u2 = clamp(u, -13, shore2(v2) - .55); if (!deckish || t < .55) [x, z] = world2(u2, v2); else { [x, z] = world2(clamp(u, -13, 99), v2); } continue; }
    z = clamp(z, -43, 72); if (!deckish) x = Math.max(x, shore(z) + .95); x = Math.min(x, edge(z) - .6);
  }
  return [x, z];
}
export const eye = (x, z) => 1.6 - .8 * (1 - ss(.35, 2.2, Math.hypot(x - TWO.x, z - TWO.z)));                       // on the far bank, in the right place, you sit down in the grass with them
