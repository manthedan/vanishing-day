// The hall after hours: the daybook on its bench, coats on hooks, words in red on the walls, a cat before the picture where there is something to be found, and the blank canvas with its tray.
import { outward, mix, ease } from '../engine/gl.js';
import { FIRST, BAY, X, Z1, H } from '../worlds/gallery/world.js';
import { ORDER, TOUCHES, RED_WORDS, SAID } from './words.js';
import { laid } from './logic.js';
import { lettering, letter, scribble } from './signs.js';
import { swatch } from './book.js';
import { row, WIDE, HIGH, HOOK, PX } from './coats.js';

const RED = [186, 30, 22], u = [0, 1, 0];
// Where the r is missing on the first wall.
export const GAP = [-1.226, 3.51, Z1];
// A cat that sits, looking the way it is turned. Its eyes have the little light there is.
export const cat = (g, seed = 5) => {
  const T = g.things, fur = [78, 86, 108], dark = [46, 50, 68], pale = [158, 160, 170], rows = T.figure([
    [[0, .085, -.075], [0, .115, .01], .098, .098, dark, 1.5], [[0, .12, -.03], [0, .30, .055], .098, .058, fur, 1.8], [[0, .29, .055], [0, .355, .075], .050, .046, fur, 1.6], [[-.06, .06, .0], [-.075, .035, .085], .046, .024, fur, 1.4], [[.06, .06, .0], [.075, .035, .085], .046, .024, fur, 1.4],
    [[-.030, .24, .085], [-.032, .025, .105], .027, .020, fur, 2], [[.030, .24, .085], [.032, .025, .105], .027, .020, fur, 2], [[0, .27, .105], [0, .20, .10], .028, .018, pale, 2.4], [[-.032, .016, .125], [-.032, .016, .135], .019, .015, pale, 3], [[.032, .016, .125], [.032, .016, .135], .019, .015, pale, 3],
    [[0, .385, .085], [0, .387, .10], .062, .056, fur, 3], [[0, .365, .148], [0, .362, .152], .024, .018, pale, 3], [[-.040, .425, .085], [-.052, .480, .080], .024, .004, dark, 4], [[.040, .425, .085], [.052, .480, .080], .024, .004, dark, 4],
    [[.07, .035, -.13], [.17, .024, -.05], .024, .023, dark, 2], [[.17, .024, -.05], [.165, .022, .07], .023, .020, fur, 2], [[.165, .022, .07], [.09, .02, .145], .020, .011, dark, 2.4],
  ], { L: .046, W: .40, thick: 2.2, seed, loose: .10 }); for (const s of [-1, 1]) rows.push(T.row([s * .026, .394, .167], [1, .25 * s, 0], .032, .021, [226, 236, 128], { seed: .3 }), T.row([s * .026, .394, .173], [0, 1, 0], .017, .005, [24, 28, 34], { seed: .6 })); return T.store(rows);
};

export function hall(g, w) {
  const T = g.things, { plan } = w, spots = [], night = g.save.night && !g.save.shut, words = [], blank = g.blank; let kitty = null, kits = null, black = null, coats = null, bench = null, cover = null, was = null, near = false;
  // Which way "right" is for whoever stands before this wall.
  const side = (s) => (s < 0 ? { a: [0, 0, 1], x: -X + .012 } : { a: [0, 0, -1], x: X - .012 });
  const word = (text, s, z, y, h) => { const wide = Math.round(text.length * 74 + 60), t = T.print(wide, 150, (x) => lettering(x, text, 24, 26, 92, 15, RED)), at = side(s); words.push({ t, a: at.a.map((v) => v * h * wide / 150 / 2), b: [0, h / 2, 0], pose: [at.x, y, z, 0] }); };
  // Between a picture and the next one on the same side, as large as there is room, one line under the other.
  const between = (text, s, r) => { const [a, b] = [0, 1].map((k) => w.hung[1 + 2 * (r + k) + (s > 0 ? 1 : 0)]?.D.hung.HW ?? 1.9), z0 = FIRST - BAY * r - a - .32, z1 = FIRST - BAY * (r + 1) + b + .32, rows = text.split('|'), h = Math.min(.62, (z0 - z1) * 150 / (Math.max(...rows.map((t) => t.length)) * 74 + 60)); rows.forEach((t, i) => word(t, s, (z0 + z1) / 2, 3.75 - h * .5 - i * h * .92, h)); };
  if (night) {
    const n = g.save.has.length; if (n >= 3) between(RED_WORDS[0], -1, 0); if (n >= 6) between(RED_WORDS[1], 1, 2); if (n >= 9) between(RED_WORDS[2], -1, 5); if (g.save.open) word(RED_WORDS[3], -1, .2, 2.7, .78);
    if (!g.save.book && plan.benches.length) {
      const [bx, bz] = plan.benches[0], y = .46, at = [bx, y + .06, bz + .55]; bench = T.boxes([[bx - .13, y, bz + .36, bx + .13, y + .035, bz + .74, [92, 40, 30]], [bx - .12, y + .006, bz + .37, bx + .12, y + .045, bz + .73, [232, 222, 194]]]);
      cover = { t: T.print(256, 380, (x) => { x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 256, 380); scribble(x, 26, 60, 200, 11, 27); }), a: [.115, 0, 0], b: [0, 0, .175], pose: [bx, y + .05, bz + .55, 0] };
      spots.push({ at, r: .4, reach: 3.4, when: () => !g.save.book, hit() { g.save.book = true; g.put(); g.open.hidden = false; g.read(); } });
    }
  }
  // Fifteen coats that nobody has come back for; and once they have, the hooks.
  if (g.save.night || g.save.ends.includes('theirs')) { const worn = g.save.night; coats = { t: T.print(WIDE * PX, HIGH * PX, (x) => row(x, worn)), a: [0, 0, -WIDE / 2], b: [0, HIGH / 2, 0], pose: [X - .025, 1.74 + HOOK - HIGH / 2, -.08, 0] }; spots.push({ at: [X - .1, 1.2, 0], r: 1.8, reach: 3, hit: () => g.say(worn ? SAID.coats : SAID.hooks) }); }
  spots.push({ at: GAP, r: .42, reach: 6.5, when: () => g.save.letter === 'mine' || (g.save.night && !g.save.shut && g.save.letter !== 'wheat'), hit() { if (g.save.letter === 'mine') g.finish('ours', 3.4); else g.say(SAID.nogap); } }, { at: GAP, r: .42, reach: 6.5, when: () => g.save.shut, hit: () => g.undo() });
  const c = blank.parent === w && w.hung.includes(blank) ? outward(blank.pose, [0, 1.5, 3.2]) : null; if (c) spots.push({ at: c, r: 1.2, reach: 4.2, when: () => night && !g.save.open, hit() { if (!g.save.has.length) return g.say('Bare canvas. Primed, and quite dry.'); tray(g, true); } });
  const seat = () => { const name = g.next()[0]; if (name === was) return; was = name; let v = name === 'nothing' ? blank : g.W.get(name); if (v) v = g.outer(v); kitty = v?.pose ? (() => { const [x, , z] = outward(v.pose, [name === 'nothing' ? -1.35 : 1.15, 0, 1.75]); return [x, 0, z, v.pose.yaw + Math.PI + .35]; })() : null; };
  return {
    spots, enter() { if (night && !g.save.seen.night) { g.save.seen.night = 1; g.put(); g.say(SAID.night, 7000); } was = null; },
    step(dt, me) {
      if (night) seat(); if (!me || !c || !night) return; const d = Math.hypot(me.x - c[0], me.z - c[2]); if (d < 4 && !g.save.seen.bay) { g.save.seen.bay = 1; g.put(); g.lights(); } const at = d < 3 && g.looks(c) > .6 && !g.save.open && g.save.has.length > 0; if (at !== near) { near = at; tray(g, near); }
    },
    // The shine of the varnish. It moves with whoever walks past.
    over(V) { for (const v of w.kids) { const { HW, YB, YT } = v.D.hung, c = Math.cos(v.pose.yaw), s = Math.sin(v.pose.yaw), p = outward(v.pose, [0, (YB + YT) / 2, 3.17]), past = (V.pos[0] - p[0]) * c - (V.pos[2] - p[2]) * s; T.shine([HW * c, 0, -HW * s], [0, (YT - YB) / 2, 0], [...p, 0], .55, .78 + .42 * Math.tanh(.35 * past / HW)); } },
    draw() {
      const cool = night ? [.80, .78, .90] : [1, 1, 1]; for (const v of words) T.paper(v.t, v.a, v.b, { pose: v.pose, pale: night ? [.95, .85, .85] : [1, 1, 1] }); if (coats) T.paper(coats.t, coats.a, coats.b, { pose: coats.pose, pale: cool }); if (bench && !g.save.book) { T.solids(bench, { pale: [.8, .78, .8] }); T.paper(cover.t, cover.a, cover.b, { pose: cover.pose, pale: [1.05, 1, .92] }); }
      if (g.closing?.what === 'ours') { black ??= T.print(256, 256, (x) => letter(x, 128, 232, 190, [30, 26, 30])); const { t, from } = g.closing, k = ease(0, 1.5, t), at = from.map((v, i) => mix(v, [GAP[0], GAP[1] + .015, GAP[2] - .03][i], k) + (i === 1 ? .5 * Math.sin(Math.PI * k) : 0)); T.paper(black, [.243, 0, 0], [0, .243, 0], { pose: [...at, 0], fold: .7 * Math.sin(t * 16) * (1 - k), pale: [.3, .3, .3] }); }
      if (night && kitty) { kits ??= cat(g); T.daubs(kits, { pose: kitty, pale: [1.15, 1.15, 1.25] }); }
    },
  };
}

// Before the blank canvas: what is in your pocket, to be laid on.
export function tray(g, on) {
  const { save: s, tray: T, el } = g; T.hidden = !on || s.open; if (T.hidden) return; const rest = s.has.filter((k) => !s.on.includes(k)), full = s.on.length === ORDER.length, put = (id, name, hit) => el('button', { type: 'button', onclick: hit }, swatch(g, id, 64), name);
  T.replaceChildren(el('p', { textContent: full ? 'Nine touches.' : s.on.length ? `On the canvas: ${s.on.length} of nine. The first one lies at the bottom.` : 'The first one you lay on will lie at the bottom.' }));
  for (const id of rest) T.append(put(id, TOUCHES[id].name, () => lay(g, id))); if (full && s.red === 'mine') T.append(put('red', 'The red', () => fire(g))); if (s.on.length && !full) T.append(el('button', { type: 'button', textContent: 'Wipe them off', style: 'padding: 9px 14px', onclick() { s.on = []; g.put(); g.blank.paint(); g.thud(); tray(g, true); } }));
}
export function lay(g, id) {
  const s = g.save; if (s.on.includes(id) || !g.has(id) || g.blank.sliding) return; s.on.push(id); g.put(); g.chime(1, 262 * 2 ** (s.on.length / 12)); const how = laid(s.on, ORDER); if (how === 'wrong') { const all = s.on; s.on = []; g.put(); g.blank.slide(all); g.tray.hidden = true; setTimeout(() => { g.say(SAID.slides, 6000); g.thud(); }, 600); setTimeout(() => tray(g, g.S.world === g.root), 2600); return; }
  g.blank.paint(); if (how === 'right') { g.say(SAID.grey, 9000); g.chime(4, 220); } tray(g, true);
}
export function fire(g) { const s = g.save; if (s.open || s.red !== 'mine' || laid(s.on, ORDER) !== 'right') return; s.red = 'on'; s.open = true; g.put(); g.tray.hidden = true; g.blank.paint(); g.say(SAID.gun, 8000); g.thud(); setTimeout(() => g.chime(5, 330), 400); g.news(); g.drop(g.root); }
