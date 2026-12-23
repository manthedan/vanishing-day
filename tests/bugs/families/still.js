// Bugs 18, 19 and 20: strokes hanging at the same distance took turns in lying on top, and a colour picked at random was picked again for every picture. So a hair's turn of the head made the sky and the lawn flicker. The first cure was to give
// all sky strokes exactly the same depth, which holds on the card it was tried on and made every sky boil on a Mac, whose card rounds otherwise. So this runs once more on an imitation of such a card, see othercard.js.
import { p, S, probe, fresh, see, size, round, mark } from '../kit.js';

const STEPS = 14, TURN = 1e-4, JUMP = 24, LIMIT = 25;                  // pictures, radians between them, how much a colour must change to count, pixels in 10000 that may: Sohlberg's twigs, thinner than a pixel when seen from the hall, make 16
const STOPS = [.04, .12, .22, .33, .44, .55, .66, .77, .88, .97];      // how far along the guided walk to stop and look
const light = (v) => ((v & 255) * 3 + (v >> 8 & 255) * 6 + (v >> 16 & 255)) / 10 | 0, warm = (v) => (v & 255) - (v >> 16 & 255);
// How often a pixel turns round by more than JUMP. Something that moves across it makes it go up and down once; more than that is flicker.
function turns(views, j, of) { let lo = of(views[0][j]), hi = lo, dir = 0, n = 0; for (const c of views) { const q = of(c[j]); if (dir >= 0) { if (q > hi) hi = q; if (hi - q > JUMP) { if (dir) n++; dir = -1; lo = q; } } if (dir <= 0) { if (q < lo) lo = q; if (q - lo > JUMP) { if (dir) n++; dir = 1; hi = q; } } } return n; }
// What flickers in front of the visitor as they stand: how many pixels in 10000, where, and what they see.
export function flicker() {
  const yaw = S.yaw, v = see(), n = v.w * v.h, first = new Uint32Array(v.c.buffer), views = [first], moves = new Uint8Array(n), jumps = [new Uint8Array(n), new Uint8Array(n)];
  for (let i = 1; i <= STEPS; i++) { S.yaw = yaw + i * TURN; const c = new Uint32Array(see().c.buffer); views.push(c); for (let j = 0; j < n; j++) { const q = c[j], f = first[j]; if (q !== f && !moves[j] && (Math.abs(light(q) - light(f)) > JUMP / 2 || Math.abs(warm(q) - warm(f)) > JUMP / 2)) moves[j] = 1; } }      // most pixels never get far from where they began: leave those out
  for (let j = 0; j < n; j++) if (moves[j]) { jumps[0][j] = turns(views, j, light) >= 2; jumps[1][j] = turns(views, j, warm) >= 2; }
  // Alone or in a thin row: the stair of an edge. In a clump (5 of the 9 pixels around): a stroke.
  const hit = new Uint8Array(n), at = []; for (const jump of jumps) for (let y = 1; y < v.h - 1; y++) for (let x = 1; x < v.w - 1; x++) { const j = y * v.w + x; if (!jump[j]) continue; let k = 0; for (const p of [-v.w, 0, v.w]) for (const q of [-1, 0, 1]) k += jump[j + p + q]; if (k >= 5 && !hit[j]) { hit[j] = 1; at.push({ x, y }); } }
  S.yaw = yaw; return { per: at.length / n * 1e4, at, view: v };
}
export default {
  says: 'turning your head by a hair makes nothing flicker, not in the sky and not on the ground, wherever a guided walk takes you, and on no card, however it rounds',
  cards: true,
  cases: (w, r) => [...[{ x: 0, z: 4, yaw: 0, pitch: .3 }, { x: 0, z: 3, yaw: 0, pitch: -.5 }, { x: round((r() - .5) * 6), z: round(1 + r() * 6), yaw: round(r() * 6.28), pitch: round(r() * .8 - .2) }].map((c) => ({ ...c, x: round(c.x * w.D.K), z: round(w.D.ZC + c.z * w.D.K) })), { stops: STOPS }],
  check(w, c) {
    if (probe.other === 0) throw new Error('this is not the other card: no program was changed'); size(960, 540); const seen = [];
    if (c.stops) { fresh(); const frames = p.record(w.name) * 30; let n = 0; for (const s of c.stops) { while (S.tour && n < Math.round(s * frames)) { p.step(1 / 30); n++; } seen.push({ ...flicker(), where: `${s} of the way along the walk, ` }); } p.still(); }
    else { fresh(20); p.place(w, c.x, c.z, c.yaw, c.pitch); seen.push({ ...flicker(), where: '' }); }
    const { per, at, view, where } = seen.sort((a, b) => b.per - a.per)[0]; w.flickers = Math.max(w.flickers ?? 0, per);
    return per > LIMIT ? { what: `${where}${per.toFixed(1)} of every 10000 pixels flicker while the head turns by ${STEPS * TURN} rad (at most ${LIMIT})`, view: mark(view, at.slice(0, 300), 4) } : null;
  },
  simpler: (c) => c.stops ? c.stops.length > 1 ? c.stops.map((s) => ({ stops: [s] })) : [] : [{ ...c, pitch: 0 }, { ...c, yaw: 0 }, { ...c, x: 0 }],
  note: (w) => `${w.flickers.toFixed(1)} in 10000`,
};
