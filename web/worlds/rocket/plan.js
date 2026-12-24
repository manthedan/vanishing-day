// The lie of the land at Cremorne: a grass bank, a spit of pale sand, the river, the fireworks platform and the long landing stage.
// Everything is in metres. The river's surface is y = 0. paintings/rocket/build.py reads SHORE from here, so the map and the walls agree.
import { clamp, ease } from '../../engine/gl.js';
export const SHORE = [[64, -14], [40, -2.2], [26, 3.6], [16, 7.6], [9, 9.9], [4.8, 10.8], [3, 11.2], [1, 11.6], [.1, 11.9], [-1, 12.4], [-1.9, 14.1], [-3.1, 17], [-4.6, 21.4], [-5.8, 24.3], [-7.6, 25.3], [-9.6, 26], [-11.6, 28.6], [-13.6, 34], [-14.8, 41], [-14.6, 49], [-13, 55.5]];      // the water's edge, walking from the far right to the platform
export const QUAY = [-34, 55, -3, 66], STAGE = [-4.2, 56.7, 31, 59.3], HEAD = [30.4, 54.2, 38, 61.8], RAMP = [-20.6, 51.4, -17.2, 55.2], DECK = 1.1;   // x0, z0, x1, z1
export const DECKS = [QUAY, STAGE, HEAD], FIRES = [[-19, 60.4], [-6.5, 60.6]];
export const KIOSK = [6, -14.5];                                                                      // a little dancing pavilion hung with lamps, behind you when you step in
export const TOWER = [[-13.4, 62.4], [-10.4, 62.4], [-7.5, 62.4], [-4.7, 62.4]];                       // the feet of the scaffold the lamps hang on
// The second painting: where Whistler would have to stand, on the end of the landing stage, and which way he looks.
export const OLD = { x: 35.6, z: 58, yaw: .95, eye: 2.7 };
const within = ([a, b, c, d], x, z, m = 0) => x > a + m && x < c - m && z > b + m && z < d - m;
export const onDeck = (x, z, m = 0) => within(QUAY, x, z, m) || within(STAGE, x, z, m) || within(HEAD, x, z, m);
export const onRamp = (x, z) => x > RAMP[0] + .2 && x < RAMP[2] - .2 && z > RAMP[1] - .3 && z < RAMP[3] + .3;
export function height(x, z) {
  if (onDeck(x, z)) return DECK; if (within(RAMP, x, z)) return .1 + (DECK - .1) * clamp((z - RAMP[1]) / 3.4, 0, 1);
  const a = clamp((9.9 - .42 * Math.max(x - 6, 0) - z) * .31, 0, 2.2), b = clamp((-x - 20) * .2, 0, 2.2) * (1 - ease(38, 50, z)); return .1 + Math.max(a, b);
}
export const eye = (x, z) => 1.6 + .9 * (z > 7 ? 1 - ease(7, 11.5, z) : Math.exp((z - 7) / 1.4)) * (1 - ease(3.6, 8, Math.abs(x)));
const box = ([a, b, c, d]) => `(p.x > ${a.toFixed(2)} && p.x < ${c.toFixed(2)} && p.y > ${b.toFixed(2)} && p.y < ${d.toFixed(2)})`;
export const deckTest = DECKS.map(box).join(' || ');
export const terrain = `if (${deckTest}) return ${DECK}; if ${box(RAMP)} return .1 + ${(DECK - .1).toFixed(2)} * clamp((p.y - ${RAMP[1]}) / 3.4, 0., 1.);
  float a = clamp((9.9 - .42 * max(p.x - 6., 0.) - p.y) * .31, 0., 2.2), b = clamp((-p.x - 20.) * .2, 0., 2.2) * (1. - smoothstep(38., 50., p.y)); return .1 + max(a, b);`;
// Metres inland (+) or out on the water (-).
const LAND = [...SHORE, [-13, 90], [-90, 90], [-90, -60], [90, -60], [90, -26]];
export function inland(x, z) {
  let hit = false, best = 1e9; for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) {
    const [a, b] = LAND[i], [c, d] = LAND[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) hit = !hit;
    const ex = c - a, ez = d - b, t = clamp(((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez), 0, 1); best = Math.min(best, Math.hypot(x - a - ex * t, z - b - ez * t)); }
  return hit ? best : -best;
}
