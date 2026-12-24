// Brush: lays strokes on standing things (walls, roofs, trees, stacks) from a world's stroke library.
// Every stroke picked is one of the painter's own, the closest in colour to what you ask for, then tinted the rest of the way.
import { clamp, mix, random } from './gl.js';
const word = new Float32Array(1), bits = new Uint32Array(word.buffer);
export const packTint = (r, g, b) => { bits[0] = clamp(Math.round(r * 128), 40, 220) | clamp(Math.round(g * 128), 40, 220) << 8 | clamp(Math.round(b * 128), 40, 220) << 16; return word[0]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// The direction az round from straight ahead and el up.
const aim = (az, el) => [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
export const vec = { sub, add, cross, len, unit, dot, aim };

// For the skies: numbers of every stroke in the library side by side, [r, g, b, how unwelcome it is], and the closest to a colour among some of them taken at random.
export const looks = (atlas, extra = () => 0) => Float64Array.from(atlas.strokes.flatMap((t) => [t[4], t[5], t[6], extra(t)]));
export function closest(looks, list, rnd, tries, r, g, b, luck = 0) {        // luck: how much chance decides, instead of how unwelcome it is
  let best = 1e9, pick = 0; for (let k = 0; k < tries; k++) { const j = list[rnd() * list.length | 0], o = j * 4, e = Math.abs(looks[o] - r) + Math.abs(looks[o + 1] - g) + Math.abs(looks[o + 2] - b) + (luck ? rnd() * luck : looks[o + 3]); if (e < best) { best = e; pick = j; } } return pick;
}
// How far a stroke t of the library is tinted towards a colour.
export const tinted = (t, r, g, b, pull, lo = .39, hi = 1.72, dark = 12) => { const k = (has, want) => clamp(mix(1, want / Math.max(has, dark), pull), lo, hi); return packTint(k(t[4], r), k(t[5], g), k(t[6], b)); };
// The strokes of these groups, by their numbers in the library.
export const members = ({ ranges }, groups) => groups.flatMap((n) => { const r = ranges[n]; if (!r) throw new Error('no stroke group ' + n); return Array.from({ length: r[1] }, (_, i) => r[0] + i); });
// What sky.webp says of the direction (az, el): the colour there, and the angle at which the strokes lie. down: how many degrees it holds from straight up.
export function overhead({ w, h, d }, az, el, down = 96) {
  const half = h / 2, x = Math.min(w - 1, (az / 2 / Math.PI + .5) * w | 0), y = clamp((90 - el * 180 / Math.PI) / down * half | 0, 0, half - 1), a = (y * w + x) * 4, b = a + half * w * 4;
  return [d[a], d[a + 1], d[a + 2], .5 * Math.atan2(d[b + 1] / 127.5 - 1, d[b] / 127.5 - 1)];
}

export class Brush {
  // atlas: scene.json's atlas. opts.hidden(p) -> true when the painter could not have seen point p from E (use World.hidden).
  constructor(atlas, { seed = 1, hidden = () => false } = {}) { this.atlas = atlas; this.rnd = random(seed); this.out = []; this.hidden = hidden; this.lists = new Map(); this.looks = atlas && looks(atlas, (t) => clamp(t[3] / t[2], .14, .5)); }      // looks: colour and slenderness of every stroke in the library, side by side
  #list(groups) { if (groups === this.last) return this.list; const key = groups.length === 1 ? groups[0] : groups.join(); let list = this.lists.get(key); if (!list) { list = Uint16Array.from(members(this.atlas, groups)); this.lists.set(key, list); } this.last = groups; return this.list = list; }
  // groups: names from atlas.ranges. Finds the stroke for a wanted colour [r,g,b] in 0..255 and leaves its tint in this.tint. pull: how far to tint towards the colour.
  #pick(groups, [r, g, b], pull = .7, tries = 10) { const i = closest(this.looks, this.#list(groups), this.rnd, tries, r, g, b, 12); this.tint = tinted(this.atlas.strokes[i], r, g, b, pull, .4, 1.7, 14); return i; }
  pick(groups, rgb, pull, tries) { return [this.#pick(groups, rgb, pull, tries), this.tint]; }      // [index, tint]
  // One stroke. p: centre. dir: direction. L: length. n: surface normal, or null for a stroke that always faces the viewer. rgb: wanted colour.
  stroke(p, dir, L, { n = null, W = 0, groups, rgb, pull, sway = 0, rank = this.rnd(), hidden } = {}) {
    const { out } = this, i = this.#pick(groups, rgb, pull), l = len(dir) || 1; let at = out.length;
    out[at++] = p[0]; out[at++] = p[1]; out[at++] = p[2]; out[at++] = rank; out[at++] = dir[0] / l; out[at++] = dir[1] / l; out[at++] = dir[2] / l; out[at++] = L; out[at++] = n ? n[0] : 0; out[at++] = n ? n[1] : 0; out[at++] = n ? n[2] : 0; out[at++] = W || L * this.looks[i * 4 + 3]; out[at++] = i; out[at++] = this.tint; out[at++] = sway; out[at] = (hidden ?? this.hidden(p, L)) ? 1 : 0;
  }
  // The way of a stroke, given as [along, up], as an angle: never quite the same one.
  #lean([a, b], jitter) { return Math.atan2(b, a) + (this.rnd() - .5) * 2 * jitter; }
  // Cover a flat four-sided face with corners o, o+u, o+u+v, o+v. dir(s, t) gives stroke direction in the plane as [along u, along v]; colour(s, t, p) gives rgb.
  // per: strokes per square metre at length L. inside(s, t) can cut shapes out (gables, arches).
  face(o, u, v, { L = .5, per = 0, dir = () => [1, 0], colour, groups, inside = () => true, lift = 0, jitter = .25, twoLayers = true, flip = false, ...rest }) {
    const lu = len(u), lv = len(v), U = unit(u), V = unit(v); let n = unit(cross(u, v)); if (flip) n = n.map((x) => -x); const area = lu * lv, cover = per || 5.5 / (L * L * .3);
    for (const [size, share] of twoLayers ? [[1.35, .3], [1, .7]] : [[1, 1]]) for (let i = 0, N = area * cover * share / (size * size); i < N; i++) {
      const s = this.rnd(), t = this.rnd(); if (!inside(s, t)) continue; const p = add(add(add(o, u, s), v, t), n, lift + this.rnd() * .015), th = this.#lean(dir(s, t), jitter);
      this.stroke(p, add(U.map((x) => x * Math.cos(th)), V, Math.sin(th)), L * size * (.7 + .6 * this.rnd()), { n, groups, rgb: colour(s, t, p), ...rest });
    }
  }
  // A ball of leaves or a bush: strokes on the shell of an ellipsoid, facing the viewer. colour(nrm, p) gives rgb, dir(nrm, p) the direction.
  blob(c, r, { L = .4, per = 0, colour, groups, dir = null, sway = .5, depth = .35, low = -1, ...rest }) {
    const [a, b, d] = r, area = 4 * Math.PI * Math.pow((Math.pow(a * b, 1.6) + Math.pow(a * d, 1.6) + Math.pow(b * d, 1.6)) / 3, 1 / 1.6), N = area * (per || 4.5 / (L * L * .3));
    for (let i = 0; i < N; i++) {
      const y = 1 - 2 * (i + this.rnd()) / N; if (y < low) continue; const q = Math.sqrt(Math.max(0, 1 - y * y)), az = i * 2.39996 + this.rnd() * .3, n = [q * Math.cos(az), y, q * Math.sin(az)], k = 1 - depth * this.rnd() * this.rnd();
      const p = [c[0] + n[0] * a * k, c[1] + n[1] * b * k, c[2] + n[2] * d * k], t = dir ? dir(n, p) : unit(add(cross(n, [0, 1, 0]), [this.rnd() - .5, this.rnd() - .5, this.rnd() - .5], 1.1));
      this.stroke(p, t, L * (.65 + .7 * this.rnd()), { groups, rgb: colour(n, p), sway, ...rest });
    }
  }
  // A cone or cylinder about a vertical axis: radius r0 at y0, r1 at y1. dir(az, t) -> [around, up].
  drum(c, y0, y1, r0, r1, { L = .5, per = 0, colour, groups, dir = () => [0, 1], jitter = .25, wobble = 0, ...rest }) {
    const h = y1 - y0, slant = Math.hypot(h, r1 - r0), area = Math.PI * (r0 + r1) * slant, N = area * (per || 5.5 / (L * L * .3));
    for (let i = 0; i < N; i++) {
      let t = this.rnd(); if (this.rnd() * Math.max(r0, r1) > mix(r0, r1, t)) t = r0 > r1 ? 1 - Math.sqrt(1 - t) : Math.sqrt(t); const az = this.rnd() * 2 * Math.PI, R = mix(r0, r1, t) * (1 + wobble * (this.rnd() - .5)), ca = Math.cos(az), sa = Math.sin(az);
      const p = [c[0] + ca * R, y0 + h * t, c[2] + sa * R], up = unit([ca * (r1 - r0), h, sa * (r1 - r0)]), round = [-sa, 0, ca], n = unit(cross(round, up)).map((x) => x * (dot(cross(round, up), [ca, .01, sa]) < 0 ? -1 : 1)), th = this.#lean(dir(az, t), jitter);
      this.stroke(p, add(round.map((x) => x * Math.cos(th)), up, Math.sin(th)), L * (.7 + .6 * this.rnd()), { n, groups, rgb: colour(az, t, p, n), ...rest });
    }
  }
  // Something far away all the way round: hills, a wood, a town. r: distance. y0, y1: its foot and its top, numbers or functions of azimuth az (0 = straight into the picture, positive = right).
  // colour(az, t) gives rgb (t: 0 foot, 1 top), dir(az, t) -> [along, up]. skip(az, t) leaves holes. The part inside the painter's own view hides itself.
  band(r, y0, y1, { L = r * .05, per = 0, colour, groups, dir = () => [1, .3], skip = () => false, jitter = .3, at = [0, 0], ...rest }) {
    const v = (q, az) => (typeof q === 'function' ? q(az) : q), M = 720, round = (f) => { for (let i = 0; i < M; i++) { const az = i / M * 2 * Math.PI - Math.PI; f(v(y1, az) - v(y0, az)); } };
    let area = 0, high = 0; round((h) => { area += Math.max(0, h) * r * 2 * Math.PI / M; }); round((h) => { high = Math.max(high, h); });      // twice, as a world may roll dice for y1, and then every stroke after it depends on how often
    for (let i = 0, N = area * (per || 5.5 / (L * L * .3)), n = 0; n < N && i < N * 40; i++) {
      const az = (this.rnd() * 2 - 1) * Math.PI, a = v(y0, az), h = v(y1, az) - a; if (h <= 0 || this.rnd() * high > h) continue; n++; const t = this.rnd(); if (skip(az, t)) continue;
      const q = r * (1 + .03 * this.rnd()), p = [at[0] + Math.sin(az) * q, a + h * t, at[1] + Math.cos(az) * q], th = this.#lean(dir(az, t), jitter);
      this.stroke(p, [Math.cos(az) * Math.cos(th), Math.sin(th), -Math.sin(az) * Math.cos(th)], L * (.7 + .6 * this.rnd()), { groups, rgb: colour(az, t), ...rest });
    }
  }
  get data() { return new Float32Array(this.out); }
  get count() { return this.out.length / 16; }
}
