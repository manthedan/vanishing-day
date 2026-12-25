// What the game draws by hand on paper, wall and canvas: strokes with bristles, the nine signs, lettering.
import { random } from '../engine/gl.js';
import { r as LETTER } from '../brand/word.js';
import { TOUCHES, RED } from './words.js';

const css = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
// One stroke of a brush through the points way, w wide: many hairs, each with its own tone, lifting off towards the end.
export function dab(x, way, w, rgb, { rnd = random(way[0][0] * 7 + way[0][1] | 0), hairs = Math.max(4, w / 1.6 | 0), dry = .35, thin = 0 } = {}) {
  x.lineCap = 'round'; x.lineJoin = 'round'; const n = way.length; for (let h = 0; h < hairs; h++) {
    const q = hairs > 1 ? h / (hairs - 1) - .5 : 0, g = .84 + .32 * rnd(), end = 1 - dry * rnd() * rnd(), from = dry * .3 * rnd(), at = (t) => { const k = Math.min(n - 1.001, t * (n - 1)), i = k | 0, f = k - i, a = way[i], b = way[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, s = q * w * (1 - thin * t); return [a[0] + dx * f - dy / l * s, a[1] + dy * f + dx / l * s]; };
    x.strokeStyle = css(rgb.map((v) => Math.min(255, v * g)), .92); x.lineWidth = w / hairs * (1.3 + 1.1 * rnd()); x.beginPath(); for (let i = 0, m = 10 * (n - 1); i <= m; i++) { const [a, b] = at(from + (end - from) * i / m); if (i) x.lineTo(a, b); else x.moveTo(a, b); } x.stroke();
  }
}
const arc = (cx, cy, r, a, b, n = 7) => Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (n - 1); return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
// The nine signs, each in a square from -1 to 1. p(way, width, which colour)
const SIGNS = {
  quiet(p) { p([[-.9, -.35], [.2, -.4], [.9, -.3]], .16, 0); p([[-.6, .02], [.1, -.03], [.75, .05]], .16, 1); p([[-.9, .4], [-.1, .36], [.6, .42]], .16, 0); },
  cold(p) { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + .1, l = i % 2 ? .55 : .92; p([[-Math.cos(a) * l, -Math.sin(a) * l], [Math.cos(a) * l, Math.sin(a) * l]], .13, i % 2 ? 0 : 1); } },
  light(p) { p([[-.8, .55], [.8, .55]], .3, 1); p([[-.72, .3], [-.3, -.25], [0, -.75]], .24, 0); p([[.72, .3], [.3, -.25], [0, -.75]], .24, 1); p([[-.2, .25], [.2, .2]], .34, 2); },
  weight(p) { p([[-.95, .55], [-.35, -.1], [.1, -.62]], .22, 0); p([[.1, -.62], [.45, -.1], [.95, .5]], .22, 0); p([[-.6, .72], [.7, .7]], .2, 1); p([[-.15, .35], [.2, -.15]], .2, 2); },
  road(p) { p(arc(0, -.66, .2, -1.5, 5, 9), .16, 1); for (let i = 0; i < 4; i++) p([[-.16 - .1 * i, -.18 + .32 * i], [.16 + .1 * i, -.18 + .32 * i]], .15, i % 2 ? 2 : 0); },
  door(p) { p([[-.5, .85], [-.5, -.2], [-.3, -.65], [0, -.88]], .17, 1); p([[.5, .85], [.5, -.2], [.3, -.65], [0, -.88]], .17, 1); p([[0, .7], [0, -.4]], .42, 0); },
  gold(p) { p([[0, .95], [0, -.2]], .1, 2); p([[-.02, -.75], [-.5, -.1], [-.03, .45]], .3, 0); p([[.02, -.75], [.5, -.1], [.03, .45]], .3, 1); },
  fright(p) { p([[-.85, -.6], [-.1, -.3], [.8, -.65]], .26, 0); p([[-.85, -.12], [0, .16], [.85, -.18]], .2, 1); p([[-.7, .35], [0, .62], [.75, .3]], .26, 0); p([[-.4, .75], [.05, .92], [.45, .72]], .14, 1); },
  sound(p) { p(arc(-.35, .45, .28, 0, 6, 8), .3, 0); p([[-.1, .4], [-.06, -.85]], .12, 1); p([[-.06, -.85], [.4, -.6], [.62, -.1]], .2, 2); p([[.35, .5], [.8, .35]], .26, 1); },
};
// id at (cx, cy), s: half its size in pixels. ink: all in one colour.
export function sign(x, id, cx, cy, s, ink = null) { const c = TOUCHES[id].colour, rnd = random(id.length * 31 + id.charCodeAt(1)); SIGNS[id]((way, w, k) => dab(x, way.map(([a, b]) => [cx + a * s, cy + b * s]), w * s * 1.15, ink ?? c[k % c.length], { rnd, dry: .16 })); }
export function red(x, cx, cy, s) { const rnd = random(1832); for (let i = 0; i < 5; i++) dab(x, arc(cx, cy, s * (.22 + .13 * i), .4 + i, 6.1 + i, 10), s * .42, RED.colour[i % 3], { rnd, dry: .05 }); }
// The r, h pixels high from foot to shoulder, standing at (cx, foot).
export function letter(x, cx, foot, h, rgb = [26, 22, 20]) { const k = h / 48, m = (LETTER.from + LETTER.to) / 2; x.save(); x.translate(cx, foot); x.scale(k, k); x.translate(-m, 0); x.fillStyle = css(rgb); x.fill(new Path2D(LETTER.d)); x.restore(); }
// Words with a wide brush, as somebody writes who is in a hurry. Only the letters that are needed.
const G = { A: [[[0, 1], [.45, 0], [.95, 1]], [[.2, .65], [.8, .6]]], D: [[[.05, 0], [.05, 1]], [[.05, .02], [.8, .2], [.8, .8], [.05, .98]]], E: [[[.05, 0], [.05, 1]], [[.05, .02], [.8, 0]], [[.05, .5], [.65, .47]], [[.05, .98], [.85, .96]]], F: [[[.05, 0], [.05, 1]], [[.05, .02], [.8, 0]], [[.05, .5], [.65, .47]]], G: [[[.85, .12], [.4, 0], [.02, .5], [.4, 1], [.85, .85], [.85, .55], [.5, .55]]], H: [[[.05, 0], [.05, 1]], [[.85, 0], [.85, 1]], [[.05, .52], [.85, .48]]], I: [[[.3, 0], [.3, 1]]], L: [[[.05, 0], [.05, .98], [.75, .95]]], N: [[[.05, 1], [.05, 0], [.85, 1], [.85, 0]]], O: [[[.45, 0], [.02, .5], [.45, 1], [.88, .5], [.45, 0]]], R: [[[.05, 0], [.05, 1]], [[.05, .02], [.75, .1], [.7, .45], [.08, .52], [.85, 1]]], S: [[[.8, .1], [.35, 0], [.1, .28], [.75, .62], [.6, .95], [.02, .9]]], T: [[[0, .02], [.9, 0]], [[.45, 0], [.45, 1]]], U: [[[.05, 0], [.08, .8], [.45, 1], [.8, .8], [.85, 0]]], V: [[[0, 0], [.42, 1], [.9, 0]]], Y: [[[0, 0], [.42, .5]], [[.9, 0], [.42, .5], [.4, 1]]], P: [[[.05, 0], [.05, 1]], [[.05, .02], [.8, .12], [.7, .5], [.06, .55]]], M: [[[0, 1], [.1, 0], [.45, .7], [.82, 0], [.92, 1]]], W: [[[0, 0], [.22, 1], [.46, .35], [.7, 1], [.94, 0]]], C: [[[.85, .12], [.4, 0], [.02, .5], [.4, 1], [.85, .88]]], B: [[[.05, 0], [.05, 1]], [[.05, .02], [.7, .12], [.6, .45], [.08, .48], [.8, .7], [.6, .96], [.05, .98]]] };
export function lettering(x, text, x0, y0, h, w, rgb, { rnd = random(text.length), gap = .32, slip = .05 } = {}) { let at = x0; for (const c of text) { if (c === ' ') { at += h * .5; continue; } const wide = c === 'I' ? .5 : .62, j = () => (rnd() - .5) * h * slip; for (const way of G[c] ?? []) dab(x, way.map(([a, b]) => [at + a * h * .68 + j(), y0 + b * h + j()]), w, rgb, { rnd, dry: .22 }); at += h * (wide + gap * (c === 'I' ? .3 : .55)); } return at; }
// Paper with a deckled edge, w by h.
export function leaf(x, w, h, rgb = [240, 230, 204], seed = 4) { const r = random(seed); x.fillStyle = css(rgb); x.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * 4, s = t | 0, f = t - s, j = 3 + 3 * r(), p = [[j + f * (w - 2 * j), j], [w - j, j + f * (h - 2 * j)], [w - j - f * (w - 2 * j), h - j], [j, h - j - f * (h - 2 * j)]][Math.min(3, s)]; if (i) x.lineTo(...p); else x.moveTo(...p); } x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 500; i++) { x.fillStyle = css([90, 70, 40], .05 * r()); x.fillRect(r() * w, r() * h, 1 + 14 * r(), 1); } x.globalCompositeOperation = 'source-over'; }
// Handwriting that says nothing: lines of it.
export function scribble(x, x0, y0, w, lines, step, rgb = [52, 44, 40], seed = 9) { const r = random(seed); x.strokeStyle = css(rgb, .8); x.lineWidth = Math.max(1, step * .07); for (let l = 0; l < lines; l++) { let a = x0; const y = y0 + l * step, end = x0 + w * (l === lines - 1 ? .5 : .9 + .1 * r()); while (a < end) { const ww = step * (.8 + 2.2 * r()); x.beginPath(); x.moveTo(a, y); for (let b = 0; b < ww; b += step * .16) x.lineTo(a + b, y - step * (.05 + (r() < .15 ? .6 : .3) * r())); x.stroke(); a += ww + step * .35; } } }
export { css };
