// The train, built from Turner's strokes: an engine of the Firefly class, its tender, and open carriages full of people. It stands where he painted it, 37 m off, and is slid along the rails from there.
// Local measures: s = metres to the right of the middle of the track, y = above the rails, q = metres back from the engine's front.
import { TX, RAIL } from './place.js';
import { vec } from '../../engine/brush.js';
export const HOME = 37, MID = 6.6, LENGTH = 74;
const P = (s, y, q) => [MID + s + TX * (HOME + q), RAIL + y, HOME + q], mix = (a, b, t) => a + (b - a) * t, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const BLACK = [20, 18, 19], SOOT = [40, 34, 32], RED = [150, 34, 26], FIRE = [246, 226, 168], AMBER = [216, 120, 44], BRASS = [150, 118, 60], GREEN = [58, 58, 34];
export function* buildTrain(b) {
  const r = b.rnd, dark = ['face', 'wall'], hot = ['sky_light', 'track_light'], red = ['cope'], O = { hidden: false, pull: .92 };
  const quad = (o, u, v, L, colour, groups, more = {}) => b.face(o, u, v, { L, colour, groups, dir: () => [1, .1], ...O, ...more });
  // A box from q0 to q1: sides, ends and top
  const box = (s0, s1, y0, y1, q0, q1, L, colour, groups, more) => {
    quad(P(s0, y0, q0), [TX * (q1 - q0), 0, q1 - q0], [0, y1 - y0, 0], L, colour, groups, more); quad(P(s1, y0, q0), [TX * (q1 - q0), 0, q1 - q0], [0, y1 - y0, 0], L, colour, groups, more);
    quad(P(s0, y0, q0), [s1 - s0, 0, 0], [0, y1 - y0, 0], L, colour, groups, more); quad(P(s0, y0, q1), [s1 - s0, 0, 0], [0, y1 - y0, 0], L, colour, groups, more); quad(P(s0, y1, q0), [s1 - s0, 0, 0], [TX * (q1 - q0), 0, q1 - q0], L, colour, groups, more);
  };
  // A barrel lying along the track
  const barrel = (q0, q1, R, yc, L, colour, groups) => { const W = .17, n = 2 * Math.PI * R * (q1 - q0) * 3.4 / (L * W); for (let i = 0; i < n; i++) { const a = r() * 6.283, l = L * (.6 + .7 * r()), q = mix(q0 + l * .35, q1 - l * .35, r()), k = [Math.cos(a), Math.sin(a), 0]; b.stroke(P(k[0] * R, yc + k[1] * R, q), [TX + (r() - .5) * .05, (r() - .5) * .05, 1], l, { W, n: k, groups, rgb: colour(k[1]), ...O }); } };
  // Hoops round it
  const hoop = (q, R, yc, W, colour, groups) => { const n = Math.ceil(6.283 * R / .2) * 2; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = [Math.cos(a), Math.sin(a), 0]; b.stroke(P(k[0] * R, yc + k[1] * R, q + (r() - .5) * .04), [-k[1], k[0], 0], .34 + .16 * r(), { W, n: k, groups, rgb: colour(k[1]), rank: r() * .6, ...O }); } };
  const disc = (s, yc, q, R, colour, L = .5) => { const n = R * R * 34; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, rim = d > R * .78; if (!rim && r() < .45 && Math.abs(Math.sin(a * 4)) > .35) continue; b.stroke(P(s, yc + Math.sin(a) * d, q + Math.cos(a) * d), rim ? [0, Math.cos(a), -Math.sin(a)] : [0, Math.sin(a), Math.cos(a)], L * (.6 + .5 * r()), { n: [s < 0 ? -1 : 1, 0, 0], groups: dark, rgb: colour(rim), ...O }); } };
  // ---------- the engine ----------
  const smoky = (k) => lerp(SOOT, [96, 84, 70], Math.max(0, k) * .5 * r());
  for (let i = 0; i < 90; i++) b.stroke(P((r() * 2 - 1) * .85, .78 + .3 * r(), .02 + .1 * r()), [1, (r() - .5) * .06, 0], .6 + .4 * r(), { W: .13, n: [0, 0, -1], groups: red, rgb: lerp(r() < .3 ? [96, 24, 20] : RED, AMBER, r() ** 3 * .6), ...O }); for (const s of [-.75, .75]) for (let i = 0; i < 14; i++) { const a = r() * 6.28; b.stroke(P(s + Math.cos(a) * .14, .93 + Math.sin(a) * .14, -.28), [-Math.sin(a), Math.cos(a), 0], .2, { W: .1, n: [0, 0, -1], groups: dark, rgb: lerp(BLACK, [140, 126, 100], r() ** 3), ...O }); } box(-1.05, 1.05, .55, 1.05, .25, 6.2, .8, () => lerp(BLACK, SOOT, r()), dark);
  // its face: a black arch, red at the edges, the fire behind it. Turner put the fire in front, where nobody could have seen it; so it is
  for (let i = 0; i < 620; i++) {
    const s = (r() * 2 - 1) * 1.16, y = .85 + r() * 2.5, over = y > 2.05 ? Math.hypot(s, (y - 2.05) * .95) : Math.abs(s); if (over > 1.16) continue;
    const e = Math.max(Math.abs(s) / .84, y > 1.45 ? (y - 1.45) / .72 : 0) + (r() - .5) * .34; let c, g; if (e < .72) { c = lerp(FIRE, [205, 196, 150], r()); g = hot; } else if (e < 1.05) { c = lerp(RED, r() < .3 ? AMBER : [120, 24, 22], r()); g = red; } else { c = lerp(BLACK, SOOT, r() * r()); g = dark; }
    b.stroke(P(s, y, .02 - .05 * r()), e < .72 ? [r() < .5 ? 1 : .15, r() < .5 ? .1 : 1, 0] : [-(y - 1.9), s, 0], .3 + .34 * r(), { n: [0, 0, -1], groups: g, rgb: c, rank: e < .72 ? r() * .5 : r(), ...O });
  }
  yield; barrel(.05, 1.1, 1.14, 2.0, .6, (k) => lerp(BLACK, [104, 98, 88], Math.max(0, k) ** 3 * .8 * r()), dark); hoop(.1, 1.16, 2.0, .13, (k) => lerp(BLACK, [150, 136, 110], Math.max(0, k) * r()), dark); barrel(1.1, 4.3, .84, 2.05, .95, (k) => lerp(lerp(BLACK, GREEN, .3 + .7 * r()), [168, 164, 138], Math.max(0, k - .35) ** 1.5 * .9 * r()), dark); for (const q of [1.5, 2.45, 3.4]) hoop(q, .87, 2.05, .1, (k) => lerp(BRASS, k > .3 ? [226, 196, 122] : [84, 60, 34], Math.abs(k) * r()), ['track_brown', 'bank']); for (const y of [2.62, 2.66]) b.stroke(P(-.78, y, 2.6), [TX, 0, 1], 3.1, { W: .06, n: [-1, 0, 0], groups: hot, rgb: [206, 184, 130], ...O });
  const drum = (s, q, y0, y1, r0, r1, L, colour, groups = dark) => { const [x, , z] = P(s, 0, q); b.drum([x, 0, z], RAIL + y0, RAIL + y1, r0, r1, { L, colour, groups, ...O, dir: () => [.1, 1] }); };
  drum(0, .62, 2.85, 4.36, .24, .21, .42, () => lerp(BLACK, [96, 84, 70], r() ** 4)); for (let i = 0; i < 70; i++) { const a = r() * 6.283, y = 4.3 + .3 * r(), R = .24 + .12 * ((y - 4.3) / .3), [x, , z] = P(0, 0, .62); b.stroke([x + Math.cos(a) * R, RAIL + y, z + Math.sin(a) * R], [-Math.sin(a), 0, Math.cos(a)], .26, { W: .09, n: [Math.cos(a), 0, Math.sin(a)], groups: dark, rgb: lerp(BLACK, [132, 112, 80], r() ** 3), ...O }); }
  { const [x, , z] = P(0, 0, 4.9); b.blob([x, RAIL + 2.55, z], [.92, 1.18, .92], { L: .5, per: 34, groups: ['track_brown', ...dark], colour: (n) => lerp(lerp([44, 32, 26], [104, 66, 38], r() * .8), [214, 172, 106], Math.max(0, n[1] - .05) ** 1.6 * .75 * r()), dir: (n) => [-n[0] * n[1], 1.02 - n[1] * n[1], -n[2] * n[1]], sway: 0, depth: .03, ...O }); }                                    // the haystack firebox, the grey dome in the picture
  box(-.98, .98, .95, 2.5, 4.1, 5.7, .6, () => lerp(BLACK, GREEN, r()), dark); for (const s of [-1.12, 1.12]) { disc(s, 1.07, 3.1, 1.07, (rim) => (rim ? lerp(SOOT, BRASS, r() * .6) : RED)); disc(s, .6, 1.2, .6, () => SOOT); disc(s, .6, 5.1, .6, () => SOOT); }
  const person = (s, y, q, coat, hat, seated) => {                    // a few dabs: coat, face, hat
    const h = seated ? .55 : 1.1, n = seated ? 6 : 9; for (let i = 0; i < n; i++) b.stroke(P(s + (r() - .5) * .24 * (1.15 - .5 * i / n), y + h * (.12 + .88 * i / n), q + (r() - .5) * .14), [r() * .5 - .25, 1, 0], .30 + .1 * r(), { W: .17, rank: .02 + .4 * r(), groups: dark, rgb: lerp(coat, SOOT, r() * .4), ...O });
    for (let i = 0; i < 3; i++) b.stroke(P(s + (r() - .5) * .05, y + h + .05 + .05 * r(), q), [Math.cos(i * 1.1), Math.sin(i * 1.1), 0], .2, { W: .11, rank: .3 * r(), groups: ['field_rose', ...dark], rgb: lerp([196, 150, 116], [120, 78, 58], r() * .7), ...O });
    if (hat) for (let i = 0; i < 4; i++) { const pale = hat[0] > 120; b.stroke(P(s + (r() - .5) * .08, y + h + .17 + (pale ? .04 : .045 * i), q), pale ? [1, (r() - .5) * .9, 0] : [(r() - .5) * .3, i ? 1 : .1, 0], pale ? .3 : i ? .17 : .26, { W: pale ? .1 : .12, rank: .02 + .3 * r(), groups: pale ? hot : dark, rgb: lerp(hat, pale ? [150, 132, 104] : [60, 48, 40], r() * .6), ...O }); }
  };
  yield; person(-.5, 1.25, 6.1, BLACK, SOOT); person(.45, 1.25, 6.3, [70, 50, 38], BLACK);
  // ---------- the tender and the open carriages ----------
  const wheels = (a, z) => { for (const s of [-1.1, 1.1]) for (const q of [a, z]) disc(s, .5, q, .5, () => lerp(BLACK, [130, 122, 104], r() < .2 ? .8 : .1), .42); };
  box(-1.1, 1.1, .8, 2.1, 6.9, 9.9, .8, () => lerp(BLACK, GREEN, r()), dark); wheels(7.6, 9.2);
  const coats = [[44, 38, 40], [92, 66, 44], [60, 62, 40], [128, 100, 62], [70, 74, 92], [120, 52, 40], [196, 184, 148]], hats = [BLACK, BLACK, SOOT, [214, 204, 170], [198, 170, 104], [226, 214, 190], null];
  for (let c = 0, q = 10.7; c < 9; c++, q += 7) {
    const tone = [[74, 62, 36], [58, 46, 32], [92, 76, 44]][c % 3]; box(-1.18, 1.18, .76, 1.08, q + .2, q + 6.1, .7, () => lerp(BLACK, SOOT, r()), dark, { dir: () => [1, 0], jitter: .04 }); quad(P(-1, 1.1, q), [2, 0, 0], [TX * 6.3, 0, 6.3], .9, () => SOOT, dark);
    for (const s of [-1.2, 1.2]) {                       // three planks and a worn rail on top, a post here and there
      const n = [Math.sign(s), 0, 0], along = [TX, 0, 1], plank = (y, L, c, W, o = 0) => { for (let i = 0, N = 6.3 / L * 2.6; i < N; i++) { const l = L * (.7 + .5 * r()); b.stroke(P(s + Math.sign(s) * o, y + (r() - .5) * .05, q + mix(l * .5, 6.3 - l * .5, (i + r()) / N)), along, l, { W: W * (.9 + .3 * r()), n, groups: ['bank', 'tree_dark', 'face'], rgb: c(), ...O }); } };
      for (let i = 0; i < 3; i++) for (const k of [0, 1]) plank(1.14 + .19 * i, .8, () => lerp(lerp(tone, [150, 128, 70], r() ** 3 * .7), BLACK, .15 + .45 * r() + (k ? 0 : .25)), .2, k * .012);
      plank(1.05, .7, () => lerp(BLACK, tone, .3 * r()), .07, .03); plank(1.71, .8, () => lerp(tone, [212, 186, 110], .4 + .45 * r()), .09, .03);
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) b.stroke(P(s + Math.sign(s) * .05, 1.22 + .2 * k, q + .12 + 1.51 * i), [0, 1, 0], .3, { W: .1, n, groups: ['tree_dark', 'face'], rgb: lerp(tone, k === 2 ? [190, 160, 92] : BLACK, .5 * r()), ...O });
    }
    yield; for (const e of [0, 6.3]) quad(P(-1.15, 1.12, q + e), [2.3, 0, 0], [0, .52, 0], .5, () => lerp(tone, BLACK, r() * .7), dark); wheels(q + 1.2, q + 5.1);
    for (let i = 0; i < 15; i++) if (r() < .92) person(-.8 + .8 * (i % 3) + (r() - .5) * .2, 1.12 + (r() < .35 ? .3 : .05), q + .7 + 1.2 * Math.floor(i / 3) + (r() - .5) * .3, coats[r() * coats.length | 0], hats[r() * hats.length | 0], r() < .8);
    for (const s of [-1.24, 1.24]) for (let i = 0; i < 4; i++) b.stroke(P(s, .74 + .06 * r(), q + .8 + 1.5 * i), [0, .4, 1], .22, { W: .12, n: [s, 0, 0], groups: hot, rgb: [232, 226, 200], ...O });                                                     // the string of white dabs along the footboards
  }
}
