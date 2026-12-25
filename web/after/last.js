// The picture that everybody painted: this hall, on Varnishing Day, at a quarter to seven. It is made on the spot, stroke by stroke, out of the pictures that hang in the real one:
// in front of each picture wall, floor and ceiling are painted the way its painter painted. Nothing is fetched for it.
import { canvas, gl, dims, texture, random, clamp, mix, ease, outward, breathe } from '../engine/gl.js';
import { World, hand as phone } from '../engine/world.js';
import { buildFrame } from '../engine/frame.js';
import { X, Z1, H, BAY, FIRST } from '../worlds/gallery/world.js';
import { va, nishing } from '../brand/word.js';
import * as T from './things.js';
import { NOTHING, ORDER, SAID, TOUCHES } from './words.js';
import { dab, sign, red, letter } from './signs.js';
import { Still } from './logic.js';

const NAME = { a: -2.62, b: 3.02, k: .0075 };                              // the name on the first wall in there: where it begins, how high, metres to a unit of its outlines
const FRAME = { H: 968, HOR: 442, HW: 1.9 }, W = 640;
// How each of them paints. L, W: a stroke's length and width in metres; way(p): which way it runs on the wall or the floor, as an angle; wild: how much it strays; hue(c, r): what becomes of the colour; dots: round ones.
const near = (c, r, k) => c.map((v) => v * (1 + (r() - .5) * k)), push = (c, d, k) => c.map((v, i) => mix(v, d[i], k)), lively = (c, k) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map((v) => m + (v - m) * k); };
const HANDS = {
  field: { L: .42, W: .10, way: (a, b) => .9 * Math.sin(a * 1.4) + .7 * Math.cos(b * 1.7), wild: .3, hue: (c, r) => push(lively(near(c, r, .30), 1.5), r() < .5 ? [236, 200, 60] : [40, 70, 150], .16) },
  stacks: { L: .26, W: .085, way: () => .15, wild: 1.0, hue: (c, r) => push(near(c, r, .16), [[250, 200, 170], [170, 160, 214], [250, 226, 160], [150, 186, 206]][r() * 4 | 0], .30) },
  harbour: { L: .50, W: .12, way: (a) => .6 + Math.sin(a * 2), wild: .9, hue: (c, r) => push(near(c, r, .12), [236, 238, 236], .30 * r()) },
  jatte: { L: .062, W: .062, dots: true, way: () => 0, wild: 3, hue: (c, r) => push(lively(c, 1.3), [[240, 150, 50], [50, 90, 190], [250, 220, 90], [90, 160, 70], [170, 60, 120]][r() * 5 | 0], .42 * r()) },
  victoire: { L: .30, W: .16, way: () => -.95, wild: .18, hue: (c, r) => push(near(c, r, .10), [[96, 130, 170], [150, 170, 120], [214, 170, 110]][r() * 3 | 0], .34) },
  train: { L: .75, W: .18, way: (a, b) => .5 + .35 * Math.sin(a + b * 2), wild: .45, hue: (c, r) => push(near(c, r, .12), r() < .7 ? [232, 206, 140] : [120, 110, 100], .42) },
  rocket: { L: .55, W: .15, way: () => .05, wild: .14, hue: (c, r) => (r() < .012 ? [255, 206, 90] : push(near(c, r, .16), [44, 60, 62], .66)) },
  shower: { L: 1.5, W: .10, way: () => 1.49, wild: .03, hue: (c, r) => (r() < .10 ? [70, 76, 90] : push(c.map((v) => Math.round(v / 42) * 42 + 8), [226, 214, 180], .2)) },
  ejiri: { L: .8, W: .15, way: () => .02, wild: .06, hue: (c, r) => push(c.map((v) => Math.round(v / 46) * 46 + 10), r() < .06 ? [24, 58, 110] : [222, 210, 170], .28) },
  birches: { L: .16, W: .10, way: (a) => (a * 1.7 % 1 > .5 ? 1.57 : .1), wild: .3, hue: (c, r) => push(near(c, r, .24), r() < .22 ? [226, 180, 62] : [120, 96, 62], .36) },
  keitele: { L: 1.2, W: .12, way: (a, b) => .10 * Math.sin(b * 7), wild: .06, hue: (c, r) => push(near(c, r, .08), [[204, 214, 220], [130, 156, 176]][r() * 2 | 0], .36) },
  jungle: { L: .55, W: .16, way: (a, b) => 1.1 + .7 * Math.sin(a * 2.3 + b), wild: .7, hue: (c, r) => push(near(c, r, .10), [[52, 96, 50], [96, 138, 62], [30, 62, 46]][r() * 3 | 0], .42) },
  winter: { L: .45, W: .15, way: (a, b) => .3 * Math.sin(a * 1.3) + .4 * b, wild: .1, hue: (c, r) => push(near(c, r, .06), [96, 134, 206], .46) },
  murnau: { L: .46, W: .24, way: (a, b) => Math.sin(a * 3) + b, wild: .8, hue: (c, r) => push(lively(c, 1.4), [[226, 80, 60], [60, 110, 200], [250, 210, 70], [90, 170, 110], [240, 150, 180]][r() * 5 | 0], .44) },
  sun: { L: .62, W: .11, way: (a, b) => Math.atan2(b - 1.6, a), wild: .08, hue: (c, r) => push(near(c, r, .10), [[252, 240, 170], [240, 160, 90], [150, 200, 210]][r() * 3 | 0], .40) },
};
const PLAIN = { L: .4, W: .12, way: () => .2, wild: .5, hue: (c, r) => near(c, r, .12) };
// Fifteen people: what they wear, how they stand. on: how high up their ladder. arm: where the hand with the brush is, up and out.
const COATS = {
  field: { coat: [60, 92, 150], legs: [70, 66, 60], hat: [226, 186, 70], hair: [198, 96, 44], brim: .20, on: .0, tall: 1.68 }, stacks: { coat: [226, 218, 196], legs: [206, 198, 176], hat: [214, 196, 150], hair: [222, 218, 210], beard: .30, brim: .17, on: .55, tall: 1.72 },
  harbour: { coat: [28, 28, 34], dress: true, legs: [28, 28, 34], hair: [58, 38, 28], on: 0, tall: 1.62 }, jatte: { coat: [52, 56, 74], legs: [50, 50, 60], hat: [32, 32, 38], hair: [48, 34, 26], beard: .10, top: true, on: .85, tall: 1.80 },
  victoire: { coat: [82, 74, 60], legs: [92, 84, 66], hat: [40, 38, 38], hair: [190, 184, 172], beard: .12, brim: .09, on: 0, tall: 1.74 }, train: { coat: [40, 34, 32], legs: [60, 56, 54], hat: [28, 26, 28], hair: [170, 160, 146], top: true, on: .55, tall: 1.60 },
  rocket: { coat: [24, 24, 28], legs: [24, 24, 28], hair: [34, 28, 28], lock: true, on: 0, tall: 1.66 }, shower: { coat: [60, 84, 120], dress: true, legs: [60, 84, 120], hair: [200, 176, 150], on: .3, tall: 1.58 },
  ejiri: { coat: [120, 128, 140], dress: true, legs: [120, 128, 140], hair: [222, 220, 214], on: 0, bent: true, tall: 1.56 }, birches: { coat: [44, 70, 140], dress: true, legs: [44, 70, 140], hair: [80, 60, 46], beard: .08, on: .55, tall: 1.74 },
  keitele: { coat: [92, 96, 88], legs: [70, 66, 60], hat: [80, 78, 72], hair: [70, 48, 34], brim: .10, on: 0, tall: 1.80 }, jungle: { coat: [38, 38, 44], legs: [38, 38, 44], hat: [26, 26, 32], hair: [120, 114, 108], beard: .08, brim: .12, on: .3, tall: 1.66 },
  winter: { coat: [54, 66, 92], legs: [46, 48, 58], hair: [116, 84, 54], on: .85, tall: 1.78 }, murnau: { coat: [46, 74, 74], legs: [60, 60, 66], hair: [70, 54, 44], beard: .05, on: 0, tall: 1.76 }, sun: { coat: [70, 62, 72], legs: [54, 52, 60], hair: [96, 80, 66], on: .85, tall: 1.80 },
};

export class Last extends World {
  constructor(g) {
    super('nothing', { frame: FRAME, about: NOTHING, whole: true, sound: { leaves: .12 }, height: () => 0, walk: (x, z, S) => this.floor(x, z, S), light: [1, .98, .94] });
    Object.assign(this, { g, small: null, frame: null, hung: false, files: { scene: {} } }); this.thumb = T.picture(W, Math.round(W * FRAME.H / 1600), () => {}); this.learned = Promise.resolve(); canvas.addEventListener('webglcontextlost', () => { this.hung = false; this.small = this.frame = null; });
  }
  // It hangs like the others, but until the red is on it nobody can go in.
  get building() { return !this.g.save.open || !!this.making; }
  hang() { if (this.hung || gl.isContextLost()) return; this.frame = buildFrame(this.D); this.hung = true; }
  get bay() { return this.pose.z; }
  // From the floor plan of the painted hall to this world's own metres: you come in out of the wall that the real picture hangs on.
  own(x, y, z) { return [z - this.bay, y, X - x + this.D.ZC]; }
  hall(x, z) { return [X - (z - this.D.ZC), x + this.bay]; }

  // ---------- the canvas itself, as it hangs in the real hall ----------
  paint(slip = 0, on = this.g.save.on) {
    const { open } = this.g.save, c = this.thumb, x = c.getContext('2d'), w = c.width, h = c.height, r = random(4); x.fillStyle = '#d9cfba'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = r() < .5 ? 'rgba(255,250,236,.10)' : 'rgba(120,104,80,.09)'; if (r() < .5) x.fillRect(r() * w, r() * h, 9, 1); else x.fillRect(r() * w, r() * h, 1, 9); }
    const whole = on.length === ORDER.length && !slip; x.save(); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    const lay = (n) => { x.translate(0, slip * slip * h * 1.15 * (1 + .12 * n)); };
    on.forEach((id, n) => { x.save(); lay(n); const c = TOUCHES[id].colour, q = random(n * 17 + 3), k = whole ? .74 : .12; for (let i = 0; i < 34; i++) { const a = q() * w, b = h * (.06 + .88 * q()), l = w * (.10 + .16 * q()), d = push(near(c[i % 3], q, .12), [134, 140, 142], k); x.globalAlpha = .9; dab(x, [[a - l / 2, b], [a, b + 8 * (q() - .5)], [a + l / 2, b + 10 * (q() - .5)]], 15 + 12 * q(), d, { rnd: q, dry: .3 }); } x.globalAlpha = 1; if (!whole) sign(x, id, w * (.12 + .095 * n), h * (n % 2 ? .34 : .66), 36); x.restore(); });
    if (whole) { const q = random(1832); for (let i = 0; i < 260; i++) { const b = h * q(), g = 116 + 60 * (1 - b / h) * (.6 + .4 * q()), l = w * (.08 + .2 * q()), a = q() * w; dab(x, [[a - l / 2, b], [a + l / 2, b + 5 * (q() - .5)]], 9 + 12 * q(), [g * .97, g, g * 1.02], { rnd: q, dry: .3 }); } if (open) red(x, w * .57, h * .63, 15); }
    x.restore(); this.show();
  }
  show() { if (!this.hung || gl.isContextLost()) return; if (this.small) gl.deleteTexture(this.small); this.small = texture(this.thumb); if (this.g.root.ready) this.g.root.fill([this]); }
  slide(on) { const t0 = performance.now(); this.sliding = true; const go = () => { const t = (performance.now() - t0) / 1500; if (t >= 1) { this.sliding = false; this.paint(); return; } this.paint(.02 + t, on); setTimeout(go, 50); }; go(); }

  // ---------- the painted hall ----------
  async load() { return this; }
  async bring() { /* there is nothing to fetch */ }
  async build() {
    if (this.card.is === 'ready') return true; if (!this.g.save.open) return false; if (this.making) return this.making; const card = this.card = { is: 'hanging' };
    return this.making = (async () => {
      try { while (!T.ready()) await new Promise((r) => setTimeout(r, 30)); const { strokes, dots } = await this.strokes(); if (this.card !== card || gl.isContextLost()) return false; this.B = { strokes: T.store(strokes), dots: T.store(dots), shell: this.shell(), people: this.people().map((rows) => T.store(rows)), wood: T.boxes(this.wood()) }; this.crow = T.print(256, 256, (x) => letter(x, 128, 232, 190, [30, 26, 30])); this.card = { is: 'ready' }; return true; } finally { this.making = null; }
    })();
  }
  free() { if (this.card.is === 'hanging') { this.card = { is: 'off' }; return; } if (this.card.is !== 'ready') return; this.card = { is: 'off' }; for (const b of Object.values(this.B).flat()) { gl.deleteBuffer(b.b); gl.deleteVertexArray(b.a); } gl.deleteTexture(this.crow); this.B = {}; }
  stop() { this.card = { is: 'off' }; this.B = {}; return this.making ?? undefined; }
  // Every picture's small copy, for reading colours off.
  copies() { const c = T.picture(128, 128, () => {}), x = c.getContext('2d', { willReadFrequently: true }), out = {}; for (const w of this.g.root.hung) if (w && w !== this && w.thumb) { x.drawImage(w.thumb, 0, 0, 128, 128); out[w.name] = x.getImageData(0, 0, 128, 128).data; } return out; }
  async strokes() {
    const { root } = this.g, { list, Z0, rows } = root.plan, hung = root.hung, own = (p) => this.own(...p), r = random(1903), px = this.copies(), strokes = [], dots = [], n = hung.length;
    // The name on the first wall, with its gap: which places on the wall are ink.
    const NW = 700, NH = 90, ink = T.picture(NW, NH, (x) => { x.translate(0, 74); x.fill(new Path2D(va.d)); x.fill(new Path2D(nishing.d)); }).getContext('2d').getImageData(0, 0, NW, NH).data, inked = (a, b) => { const i = (a - NAME.a) / NAME.k | 0, j = 74 - (b - NAME.b) / NAME.k | 0; return i >= 0 && i < NW && j >= 0 && j < NH && ink[(j * NW + i) * 4 + 3] > 120; };
    const lay = (p, nn, tang, up, hand, base, a, b, k = 1) => {
      const ang = hand.way(a, b) + (r() - .5) * 2 * hand.wild, c = Math.cos(ang), s = Math.sin(ang), dir = tang.map((v, i) => v * c + up[i] * s), col = hand.hue(base, r).map((v) => clamp(v, 0, 255)), L = hand.L * k * (.7 + .6 * r()), off = .012 * r(), q = own(p.map((v, i) => v + nn[i] * off)), turn = (v) => [v[2], v[1], -v[0]];
      (hand.dots ? dots : strokes).push(T.row(q, turn(dir), L, hand.W * k * (.75 + .5 * r()), col, { n: turn(nn), seed: r() }));
    };
    const bayOf = (z, side) => clamp(Math.floor((FIRST + BAY * .5 - z) / BAY), 0, rows - 1) * 2 + (side < 0 ? 1 : 2), handAt = (x, z) => { const i = z > FIRST + BAY * .5 + (r() - .5) * 2 ? 0 : z < Z0 + 2.4 + (r() - .5) * 2 ? n - 1 : bayOf(z + (r() - .5) * 2.4, x + (r() - .5) * 3), w = hung[Math.min(i, n - 1)]; return (w === this ? hung[(r() * (n - 1)) | 0]?.name : w?.name) ?? 'field'; };
    // One stretch of wall after another, with the picture on it. Round the way in and out, no stroke hangs into the opening.
    const wall = (i, a0, a1) => {
      const w = hung[i], pose = list[i], P = (a, b) => outward(pose, [a, b, 3.2]), nn = [-Math.sin(pose.yaw), 0, -Math.cos(pose.yaw)], tang = [Math.cos(pose.yaw), 0, -Math.sin(pose.yaw)], mine = w === this || !w, hand = mine ? null : HANDS[w.name] ?? PLAIN, d = w ? w.D.hung : null, pic = mine ? null : px[w.name], area = (a1 - a0) * H, dense = (h) => area * 2.6 / (h.L * h.W);
      const h0 = hand ?? PLAIN, count = Math.min(h0.dots ? 15000 : 9000, dense(h0)) * (phone ? .5 : 1); for (let j = 0; j < count; j++) {
        const a = mix(a0, a1, r()), b = H * r(), h = hand ?? HANDS[handAt(0, pose.z + 4 * (r() - .5))] ?? PLAIN, shade = .80 + .20 * ease(0, 1.2, b) - .10 * ease(3.4, H, b); let base = [226, 222, 212].map((v) => v * shade);
        if (d && Math.abs(a) < d.HW + .15 && b > d.YB - .15 && b < d.YT + .15) { if (Math.abs(a) < d.HW && b > d.YB && b < d.YT) continue; lay(P(a, b), nn, tang, [0, 1, 0], { ...h, L: .3, W: .10, way: () => (Math.abs(a) > d.HW ? 1.57 : 0), wild: .05, hue: (c) => near(c, r, .3) }, [140, 98, 52], a, b); continue; }
        if (i === 0 && inked(a, b)) continue; const free = mine && d ? Math.hypot(Math.max(0, Math.abs(a) - d.HW), Math.max(0, d.YB - b, b - d.YT)) : 9; lay(P(a, b), nn, tang, [0, 1, 0], free * 1.5 < h.L ? { ...h, L: free * 1.5 } : h, base, a, b);
      }
      if (i === 0) for (let j = 0; j < 9000; j++) { const a = NAME.a + 5.25 * r(), b = NAME.b - .10 + .72 * r(); if (inked(a, b)) lay(P(a, b), nn.map((v) => v * 1.5), tang, [0, 1, 0], { L: .075, W: .036, way: () => 1.3, wild: .6, hue: (c) => near(c, r, .5) }, [40, 36, 44], a, b); }
      if (!pic) return; const fine = Math.min(phone ? 1600 : 4200, 4 * d.HW * (d.YT - d.YB) * 5 / (h0.L * h0.W * .16)), left = w.name.charCodeAt(1) % 2; for (let j = 0; j < fine; j++) {      // the picture on it, not quite finished: towards one corner the canvas is still bare
        const s = r(), t = r(); if ((left ? s : 1 - s) + t * 1.2 > 1.78 + .24 * (r() - .5)) continue; const o = ((t * 127 | 0) * 128 + (s * 127 | 0)) * 4; lay(P((s * 2 - 1) * d.HW, mix(d.YT, d.YB, t)), nn, tang, [0, 1, 0], { ...h0, hue: (c, r) => near(c, r, .14) }, [pic[o], pic[o + 1], pic[o + 2]], s * 4, t * 3, .40);
      }
    };
    wall(0, -X, X); await breathe(); wall(n - 1, -X, X); await breathe();
    for (const side of [-1, 1]) { let from = Z1; for (let q = 0; q < rows; q++) { const i = 1 + 2 * q + (side > 0 ? 1 : 0), zc = FIRST - BAY * q, next = q === rows - 1 ? Z0 : zc - BAY / 2; if (i < n - 1) wall(i, ...(side < 0 ? [next - zc, from - zc].map((v) => v) : [zc - from, zc - next])); from = next; await breathe(); } }
    // The floor and the ceiling, by whoever happened to stand there.
    const long = Z1 - Z0; for (const [y, up, per] of [[0, 1, 2.2], [H, -1, 1.5]]) for (let j = 0, m = 2 * X * long * per / (phone ? .11 : .05); j < m; j++) {
      if (!(j & 1023)) await breathe(); const x = (r() * 2 - 1) * X, z = mix(Z0, Z1, r()), name = handAt(x, z), h = HANDS[name] ?? PLAIN; if (h.dots && r() < .2) { /* dots need company */ for (let k = 0; k < 5; k++) lay([x + (r() - .5) * .5, y, z + (r() - .5) * .5], [0, up, 0], [0, 0, 1], [1, 0, 0], h, up > 0 ? [168, 124, 82] : [222, 222, 216], x, z); }
      let base; if (up > 0) { const plank = Math.floor(x / .19), k = random(plank * 77 + Math.floor(z / 1.9 + plank * .37))(); base = [150, 106, 68].map((v) => v * (.82 + .36 * k)); const e = X - Math.abs(x); base = push(base, [236, 226, 200], .26 * Math.exp(-(((Math.abs(x) - 1.1) / 1.2) ** 2))); if (e < .5) base = base.map((v) => v * .8); } else { const sky = Math.abs(x) < 1.75 && z > Z0 + 1.2 && z < Z1 - 1.2; base = sky ? (Math.abs(((z % 1.9) + 1.9) % 1.9 - .95) > .88 ? [150, 150, 150] : [252, 226, 176]) : [214, 212, 206]; }
      lay([x, y, z], [0, up, 0], [0, 0, 1], [1, 0, 0], h.L > 1 ? { ...h, L: .7 } : h, base, z, x * .7);
    }
    return { strokes, dots };
  }
  // Under the strokes, so that no gap shows the void.
  shell() {
    const { Z0 } = this.g.root.plan, a = this.own(X, 0, Z0), b = this.own(-X, H, Z1), z0 = this.D.ZC + .002, [x0, x1, z1] = [a[0], b[0], b[2]], w = [250, 244, 230], t = .3, { HW, YB, YT } = this.D;
    return T.boxes([[x0 - t, -t, z0, x1 + t, 0, z1 + t, [190, 140, 94]], [x0 - t, H, z0, x1 + t, H + t, z1 + t, [252, 244, 226]], [x0 - t, 0, z0, x0, H, z1, w], [x1, 0, z0, x1 + t, H, z1, w], [x0, 0, z1, x1, H, z1 + t, w], [x0, 0, z0, -HW, H, z0 + .012, w], [HW, 0, z0, x1, H, z0 + .012, w], [-HW, 0, z0, HW, YB, z0 + .012, w], [-HW, YT, z0, HW, H, z0 + .012, w]]);
  }
  // Where everybody stands: a little beside the middle of their picture, half turned to it. Gives the painter's place in this world.
  spots() { const { hung, plan } = this.g.root; return this.seats ??= hung.map((w, i) => { if (!w || w === this || !COATS[w.name]) return null; const p = plan.list[i], d = w.D.hung, s = i % 2 ? -1 : 1, a = s * Math.min(.75, d.HW * .5), [x, , z] = outward(p, [a, 0, 2.42]), [hx, , hz] = this.own(x, 0, z); return { name: w.name, x: hx, z: hz, yaw: p.yaw + Math.PI / 2, side: s, ...COATS[w.name] }; }).filter(Boolean); }
  wood() { const out = [], { benches } = this.g.root.plan; for (const [bx, bz] of benches) { const [x, , z] = this.own(bx, 0, bz); out.push([x - 1.15, .37, z - .3, x + 1.15, .46, z + .3, [70, 50, 44]]); for (const d of [-.95, .87]) out.push([x + d, 0, z - .2, x + d + .08, .37, z + .2, [58, 42, 38]]); } return out; }
  // One after the other, each with the strokes shuffled, so that somebody can go by getting thinner.
  people() {
    return this.spots().map((m, i) => {
      const parts = [], fine = [];
      const c = Math.cos(m.yaw), s = Math.sin(m.yaw), at = (a, y, f) => [m.x + a * c + f * s, y, m.z - a * s + f * c], y0 = m.on, h = m.tall, b = m.bent ? .22 : 0, hip = y0 + h * .50, neck = y0 + h * .83 - b * .4, skin = [214, 170, 138], g = m.side;
      if (m.on) for (const k of [-1, 1]) { fine.push([at(k * .24, 0, .34), at(k * .17, m.on + .75, .16), .022, .02, [168, 122, 74], 1.6], [at(k * .24, 0, -.34), at(k * .17, m.on + .75, .12), .022, .02, [140, 98, 58], 1.4]); for (let q = 1; q <= Math.round(m.on / .28) + 1; q++) if (k > 0) fine.push([at(-.22, q * .28, .28 - q * .05), at(.22, q * .28, .28 - q * .05), .02, .02, [186, 140, 88], 1.6]); }
      if (m.dress) parts.push([at(0, y0 + .06, 0), at(0, hip + .1, b * .3), .24, .15, m.legs, 1.2]); else for (const k of [-1, 1]) parts.push([at(k * .10, y0 + .06, 0), at(k * .08, hip, 0), .062, .085, m.legs, 1.2]);
      parts.push([at(0, hip - .06, 0), at(0, neck - .07, b), .165, .155, m.coat, 1.3], [at(g * .20, neck - .10, b), at(g * .30, neck - .02, b + .26), .052, .046, m.coat, 1.2], [at(g * .30, neck - .02, b + .26), at(g * .24, neck + .14, b + .50), .044, .034, m.coat, 1.2], [at(-g * .20, neck - .10, b), at(-g * .27, neck - .36, b + .10), .052, .044, m.coat, 1.1], [at(-g * .27, neck - .36, b + .10), at(-g * .16, neck - .36, b + .30), .042, .032, m.coat, 1.1]);
      fine.push([at(g * .24, neck + .15, b + .53), at(g * .24, neck + .17, b + .55), .032, .028, skin, 2], [at(g * .24, neck + .14, b + .50), at(g * .20, neck + .24, b + .74), .008, .008, [120, 80, 46], 6], [at(-g * .16, neck - .36, b + .34), at(-g * .04, neck - .35, b + .36), .10, .10, [150, 104, 62], 1.6]); for (let q = 0; q < 5; q++) fine.push([at(-g * (.04 + .05 * q), neck - .27, b + .30 + .04 * (q % 2)), at(-g * (.05 + .05 * q), neck - .27, b + .31), .022, .022, [[220, 60, 40], [250, 220, 90], [60, 100, 190], [240, 240, 236], [70, 140, 80]][q], 2]);
      const hd = neck + .13; fine.push([at(0, hd - .02, b + .03), at(0, hd + .04, b + .03), .088, .082, skin, 1.6], [at(0, hd + .02, b - .02), at(0, hd + .07, b - .01), .098, .088, m.hair, 1.5]); if (m.beard) fine.push([at(0, hd - .05, b + .08), at(0, hd - .06 - m.beard, b + .10), .062, .035, m.hair, 1.8]); if (m.lock) fine.push([at(.02, hd + .11, b + .05), at(.03, hd + .17, b + .07), .02, .012, [240, 240, 240], 5]);
      if (m.dress && m.name === 'harbour') fine.push([at(0, hd + .10, b - .07), at(0, hd + .15, b - .09), .05, .045, m.hair, 2]); if (m.hat) { fine.push([at(0, hd + .085, b), at(0, hd + (m.top ? .30 : .15), b), .10, m.top ? .098 : .07, m.hat, 1.6]); const R = m.brim ?? .14; for (let q = 0; q < 10; q++) { const a = q * .628; fine.push([at(Math.cos(a) * .08, hd + .085, b + Math.sin(a) * .08), at(Math.cos(a) * (R + .06), hd + .075, b + Math.sin(a) * (R + .06)), .012, .010, m.hat, 3]); } }
      const rows = [...T.figure(parts, { L: .17, W: .34, thick: 2.3, seed: 21 + 2 * i, loose: .10 }), ...T.figure(fine, { L: .075, W: .36, thick: 2.2, seed: 22 + 2 * i, loose: .10 })], r = random(77 + i); for (let k = rows.length - 1; k > 0; k--) { const j = r() * (k + 1) | 0; [rows[k], rows[j]] = [rows[j], rows[k]]; } return rows;
    });
  }
  floor(x, z, S) {
    const { Z0, benches } = this.g.root.plan, a = this.own(X, 0, Z0)[0] + .35, b = this.own(X, 0, Z1)[0] - .35, z0 = this.D.ZC, far = z0 + 2 * X - .35, m = .25; x = clamp(x, a, b); z = Math.min(z, far); if (z < z0 + .35 && z > z0 - .2 && Math.abs(x) > this.D.HW - .2) z = Math.max(z, z0 + .35);
    for (const [bx, bz] of benches) { const [cx, , cz] = this.own(bx, 0, bz), dx = x - cx, dz = z - cz, px = 1.4 - Math.abs(dx), pz = .55 - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) x += Math.sign(dx || 1) * px; else z += Math.sign(dz || 1) * pz; } }
    for (const p of this.g.save.letter === 'theirs' ? [] : this.spots()) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), R = .30 + m; if (d < R) { x = p.x + dx / (d || 1) * R; z = p.z + dz / (d || 1) * R; } } return [x, z];
  }
  // When they have gone home it is evening in there. While the word is being made whole it gets there, and they go one by one.
  draw(V) {
    const { B } = this; if (!B.shell) return; const out = this.g.save.letter === 'theirs', c = this.g.closing, t = c?.what === 'theirs' ? c.t : 0, dusk = out ? 1 : ease(2.4, 6.2, t); T.begin(this, V, [1.03, 1, .95].map((v, i) => mix(v, [.62, .62, .82][i], dusk))); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthFunc(gl.LEQUAL); T.solids(B.shell); T.solids(B.wood); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); T.daubs(B.strokes); T.daubs(B.dots, { round: 1 }); if (!out) B.people.forEach((b, i) => { const gone = ease(1.9 + .2 * i, 2.8 + .2 * i, t); if (gone < 1) T.daubs(b, { n: Math.ceil(b.n * (1 - gone)) }); }); T.end();
  }
  step(dt) { this.time += dt; }
  reset() {}

  // ---------- what happens in there ----------
  play = (g) => {
    const seats = this.spots(), gone = () => g.save.letter === 'theirs', perches = this.g.root.hung.map((w, i) => { if (!w || w === this || !i) return null; const p = this.g.root.plan.list[i], [x, y, z] = outward(p, [-.55 * w.D.hung.HW, w.D.hung.YT + .38, 3.02]), q = this.own(x, y, z); q.yaw = p.yaw + Math.PI / 2; return q; }).filter(Boolean), still = new Still(), gap = this.own(NAME.a + NAME.k * 144, NAME.b + NAME.k * 26, Z1 - .03), spots = [], bird = { at: null, from: null, to: null, t: 1, near: 0 }; let last = -1, crowd = 0, flights = 0;
    // The first wall is met looking the other way in here: its right is this world's -z... own() turns the hall by a quarter.
    spots.push({ at: gap, r: .45, reach: 7, hit() { if (g.save.letter === 'mine') g.finish('theirs', 6.6); else if (gone()) g.undo(SAID.glove); else g.say(SAID.nogap); } });
    for (const s of seats) spots.push({ at: [s.x, s.on + s.tall * .75, s.z], r: .45, reach: 2.6, when: () => !gone(), hit() { crowd = (crowd + 1) % SAID.painter.length; g.say(s.name === 'harbour' ? SAID.painter[1] : SAID.painter[[0, 2, 3, 4][crowd % 4]]); } });
    const far = (p, me) => Math.hypot(p[0] - me.x, p[2] - me.z), fly = (to, time) => { bird.from = bird.at; bird.to = to; bird.t = 0; bird.time = time; }, pick = (me) => { const list = perches.map((p, i) => [i, far(p, me)]).filter(([i, d]) => i !== last && d > 6).sort((a, b) => a[1] - b[1]); return list[0]?.[0] ?? 0; };
    return {
      spots, enter() { if (!g.save.seen.inside) { g.see('inside', SAID.inside); } },
      step: (dt, me) => {
        if (!me || g.save.letter !== 'bird' || gone()) return; if (!bird.at) { last = pick(me); bird.at = [...perches[last]]; bird.yaw = perches[last].yaw; }
        const moved = still.step(me.x, me.z, dt); if (bird.t < 1) { bird.t = Math.min(1, bird.t + dt / bird.time); const k = ease(0, 1, bird.t); bird.at = bird.from.map((v, i) => mix(v, bird.to[i], k) + (i === 1 ? Math.sin(Math.PI * k) * bird.lift : 0)); if (bird.t < 1) return; bird.yaw = bird.near ? null : perches[last].yaw; }
        if (!bird.near) { const wall = perches[last].yaw, turn = Math.atan2(Math.sin(Math.atan2(bird.at[0] - me.x, bird.at[2] - me.z) - wall), Math.cos(Math.atan2(bird.at[0] - me.x, bird.at[2] - me.z) - wall)); bird.yaw += (wall + clamp(turn, -.95, .95) - bird.yaw) * Math.min(1, dt * 3); }      // it turns towards whoever comes, so that nobody sees it edge on
        const see = g.looks(bird.at), d = far(bird.at, me); if (bird.near) { if (moved || see > .55) { bird.near = 0; last = pick(me); bird.lift = .8; fly(perches[last], 1.4); g.say(SAID.startled[moved ? 0 : 1]); g.sound.note(180, .2, .05, 0, 'triangle'); return; } if (d < .9) { g.save.letter = 'mine'; g.put(); g.say(SAID.caught, 8000); g.chime(4, 262); g.news(); return; } if (still.t > 1.2) { const k = Math.min(1, 1.6 / d), to = [mix(bird.at[0], me.x, k), d < 2.2 ? me.y + .05 : .22, mix(bird.at[2], me.z, k)]; bird.lift = .16; still.t = .3; fly(to, .55); g.sound.note(900 + 200 * Math.random(), .05, .02, 0, 'triangle'); } return; }
        if (d < 4.2 && see > .5) { last = pick(me); bird.lift = 1; fly(perches[last], clamp(d / 5, 1, 2.6)); g.say(SAID.perch[Math.min(flights++, 2)]); g.sound.note(200, .2, .05, 0, 'triangle'); return; }
        if (still.t > 2.2 && see < .1 && d < 22) { bird.near = 1; bird.lift = .6; const a = Math.atan2(bird.at[0] - me.x, bird.at[2] - me.z); fly([me.x + Math.sin(a) * 3.6, .22, me.z + Math.cos(a) * 3.6], clamp(d / 6, .8, 2.4)); g.sound.note(1000, .06, .02, .8, 'triangle'); }
      },
      draw: () => {
        const c = g.closing; if (c?.what === 'theirs' && !gone()) { const k = ease(0, 1.5, c.t), at = c.from.map((v, i) => mix(v, [gap[0], gap[1] + .015, gap[2]][i], k) + (i === 1 ? .5 * Math.sin(Math.PI * k) : 0)); T.paper(this.crow, [0, 0, -.243], [0, .243, 0], { pose: [...at, 0], fold: .7 * Math.sin(c.t * 16) * (1 - k), lit: 0 }); }
        if (gone()) T.paper(this.crow, [0, 0, -.243], [0, .243, 0], { pose: [gap[0], gap[1] + .015, gap[2], 0], lit: 0 }); if (!bird.at || g.save.letter !== 'bird' || gone()) return; const air = bird.t < 1, flap = air ? .9 * Math.sin(this.time * 17) : .10 + (this.time % 4.5 < .85 ? .6 * Math.abs(Math.sin(this.time * 11)) : 0), yaw = air ? Math.atan2(bird.to[0] - bird.from[0], bird.to[2] - bird.from[2]) : bird.yaw ?? g.S.yaw; T.paper(this.crow, air ? [.22, 0, 0] : [.17, 0, 0], air ? [0, .05, .22] : [0, .21, 0], { fold: flap, pose: [...bird.at.slice(0, 3), yaw], lit: 0 }); },
      get bird() { return bird; },
    };
  };
}
