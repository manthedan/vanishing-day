// What the puzzles agree on, and how it looks once it is copied into the daybook.
import { ORDER } from './words.js';
import { dab, sign, red, css } from './signs.js';
import { random } from '../engine/gl.js';

// The three rockets: which way each falls (1 right, -1 left) and what season its colour is (1 frost, 2 gold, 3 violet). Monet's stacks open to the same.
export const CODE = [[-1, 1], [1, 2], [-1, 3]], FIRE = { 1: [226, 236, 246], 2: [255, 190, 70], 3: [196, 128, 236] };
// How many times round the church, against the clock.
export const TIMES = 3;
// Seven stars, in the order in which they come out: how far to the right (-1..1) and how high up (0..1) they stand over the ice.
export const SEVEN = [[-.18, .36], [.82, .74], [-.92, .24], [.42, .52], [-.52, .80], [.70, .10], [.12, .98]];

const INK = [54, 44, 40];
export function arrows(x, w, h) {                                     // three fountains, and the way they fall
  x.scale(w / 560, h / 170); CODE.forEach(([way, s], i) => {
    const cx = 110 + i * 175, c = s === 1 ? [150, 172, 196] : FIRE[s].map((v) => v * .86), rnd = random(i + 3); dab(x, [[cx, 160], [cx, 60]], 5, INK, { rnd }); for (let k = 0; k < 5; k++) { const d = way * (22 + 13 * k); dab(x, [[cx, 56 - k * 4], [cx + d * .55, 30 - k * 3], [cx + d, 58 + k * 13]], 7, c, { rnd, thin: .7 }); }
    x.fillStyle = css(INK); x.font = 'italic 19px Georgia, serif'; x.fillText(['white', 'gold', 'violet'][s - 1], cx - (way > 0 ? 62 : -14), 146);
  });
}
// Round a steeple against the clock, and three strokes. Also what lies scattered on the lawn of the Grande Jatte.
export function dotSign(x, w, h, plain = false) {
  x.scale(w / 300, h / 300); x.strokeStyle = x.fillStyle = plain ? '#000' : css([150, 60, 40]); x.lineCap = 'round'; x.lineWidth = 17; if (!plain) x.setLineDash([1, 21]); const R = 92, cx = 150, cy = 118, a0 = .25, a1 = -4.75;
  x.beginPath(); x.arc(cx, cy, R, a0, a1, true); x.stroke(); const ex = cx + R * Math.cos(a1), ey = cy + R * Math.sin(a1); x.beginPath(); x.moveTo(ex + 26, ey - 26); x.lineTo(ex - 4, ey); x.lineTo(ex + 28, ey + 24); x.stroke();                         // the head points to the left at the top: against the clock
  x.beginPath(); x.moveTo(cx - 26, cy + 44); x.lineTo(cx - 26, cy); x.lineTo(cx, cy - 48); x.lineTo(cx + 26, cy); x.lineTo(cx + 26, cy + 44); x.closePath(); x.stroke();
  for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(cx + i * 42, 240); x.lineTo(cx + i * 42, 286); x.stroke(); }
}
export function iceMap(x, w, h) {
  x.scale(w / 420, h / 300); x.fillStyle = '#2b3c63'; x.fillRect(0, 0, 420, 300); const at = ([a, b]) => [210 + a * 175, 262 - b * 218]; x.strokeStyle = 'rgba(230,236,250,.35)'; x.lineWidth = 1.5; x.setLineDash([4, 6]); x.beginPath(); SEVEN.forEach((s, i) => (i ? x.lineTo(...at(s)) : x.moveTo(...at(s)))); x.stroke(); x.setLineDash([]);
  SEVEN.forEach((s, i) => { const [a, b] = at(s); x.fillStyle = '#f2f4fc'; x.beginPath(); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4, r = k % 2 ? 3.5 : 11; x.lineTo(a + r * Math.sin(t), b - r * Math.cos(t)); } x.fill(); x.font = 'italic 17px Georgia, serif'; x.fillText('1234567'[i], a + 11, b + 16); });
}
// The border that Van Gogh copies: from the right, and downwards; then the left side. At its foot the red seal.
export const BORDER = (w, h) => { const m = w * .115, five = ORDER.slice(0, 5), four = ORDER.slice(5), y = (i) => h * .10 + i * (h * .80 / 4); return [...five.map((id, i) => [id, w - m, y(i)]), ...four.map((id, i) => [id, m, y(i)]), ['red', m, y(4)]]; };
export function dance(x, w, h) {
  x.fillStyle = '#e9b8a0'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8dfc6'; x.fillRect(w * .23, h * .03, w * .54, h * .94); const rnd = random(57); for (let i = 0; i < 26; i++) { const a = w * (.25 + .5 * rnd()), b = h * (.05 + .7 * rnd()); dab(x, [[a, b], [a - w * .02, b + h * .15]], w * .005, [90, 100, 120], { rnd, hairs: 1 }); } dab(x, [[w * .24, h * .72], [w * .5, h * .62], [w * .76, h * .70]], h * .05, [190, 140, 70], { rnd });
  for (const [id, a, b] of BORDER(w, h)) { x.fillStyle = '#f3ead2'; x.fillRect(a - w * .085, b - w * .085, w * .17, w * .17); if (id === 'red') red(x, a, b, w * .06); else sign(x, id, a, b, w * .062); }
}
