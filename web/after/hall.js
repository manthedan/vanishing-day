// The hall after hours: the daybook on its bench, coats on hooks, words in red on the walls, a cat before the picture where there is something to be found, and the blank canvas with its tray.
import { gl, outward, random } from '../engine/gl.js';
import { FIRST, BAY, X, Z1, H } from '../worlds/gallery/world.js';
import { ORDER, TOUCHES, RED_WORDS, SAID } from './words.js';
import { laid } from './logic.js';
import { lettering, leaf, scribble, sign } from './signs.js';
import { swatch } from './book.js';

const RED = [186, 30, 22], u = [0, 1, 0];
// Where the r is missing on the first wall.
export const GAP = [-1.226, 3.51, Z1];
// A cat that sits, looking the way it is turned.
export const cat = (g, seed = 5) => { const T = g.things, fur = [46, 52, 66], dark = [30, 32, 44], pale = [140, 142, 150]; return T.store(T.figure([
  [[0, .10, -.02], [0, .30, .07], .115, .075, fur, 2], [[0, .09, -.08], [0, .12, .02], .125, .11, dark, 1.6], [[0, .36, .10], [0, .385, .13], .072, .062, fur, 2.4], [[-.045, .42, .10], [-.055, .475, .10], .026, .006, dark, 3], [[.045, .42, .10], [.055, .475, .10], .026, .006, dark, 3],
  [[-.045, .22, .10], [-.045, .03, .13], .034, .026, fur, 2], [[.045, .22, .10], [.045, .03, .13], .034, .026, fur, 2], [[0, .36, .185], [0, .355, .195], .022, .014, pale, 3], [[.10, .05, -.12], [.20, .035, .02], .030, .028, fur, 2], [[.20, .035, .02], [.13, .035, .16], .028, .016, dark, 2],
], { L: .085, W: .42, thick: 2.2, seed })); };

export function hall(g, w) {
  const T = g.things, { plan } = w, spots = [], night = g.save.night && !g.save.shut, words = [], blank = g.blank; let kitty = null, coats = null, bench = null, cover = null, was = null, near = false;
  // Which way "right" is for whoever stands before this wall.
  const side = (s) => (s < 0 ? { a: [0, 0, 1], x: -X + .012 } : { a: [0, 0, -1], x: X - .012 });
  const word = (text, s, z, y, h) => { const wide = Math.round(text.length * 74 + 60), t = T.print(wide, 150, (x) => lettering(x, text, 24, 26, 92, 15, RED)), at = side(s); words.push({ t, a: at.a.map((v) => v * h * wide / 150 / 2), b: [0, h / 2, 0], pose: [at.x, y, z, 0] }); };
  if (night) {
    const n = g.save.has.length; if (n >= 3) word(RED_WORDS[0], -1, FIRST - BAY * .5, 3.05, .62); if (n >= 6) word(RED_WORDS[1], 1, FIRST - BAY * 2.5, 3.2, .66); if (n >= 9) word(RED_WORDS[2], -1, FIRST - BAY * 5.5, 3.25, .70); if (g.save.open) word(RED_WORDS[3], -1, .2, 2.7, .78);
    if (!g.save.book && plan.benches.length) {
      const [bx, bz] = plan.benches[0], y = .46, at = [bx, y + .06, bz + .55]; bench = T.boxes([[bx - .13, y, bz + .36, bx + .13, y + .035, bz + .74, [92, 40, 30]], [bx - .12, y + .006, bz + .37, bx + .12, y + .045, bz + .73, [232, 222, 194]]]);
      cover = { t: T.print(256, 380, (x) => { x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 256, 380); scribble(x, 26, 60, 200, 11, 27); }), a: [.115, 0, 0], b: [0, 0, .175], pose: [bx, y + .05, bz + .55, 0] };
      spots.push({ at, r: .4, reach: 3.4, when: () => !g.save.book, hit() { g.save.book = true; g.put(); g.open.hidden = false; g.read(); } });
    }
  }
  if (g.save.night) {                                                  // fifteen coats that nobody has come back for
    const r = random(15), parts = [], tones = [[54, 48, 44], [38, 44, 58], [74, 60, 46], [96, 92, 84], [44, 40, 52], [60, 66, 58], [120, 104, 78]]; for (let i = 0; i < 15; i++) { const z = 2.55 - i * .37, x = X - .13, c = tones[r() * tones.length | 0], l = .80 + .28 * r(), top = 1.72; parts.push([[x, top - .1, z], [x, top - l, z + (r() - .5) * .06], .10, .15, c, 1.1], [[x, top - .12, z - .11], [x + .02, top - .62, z - .16], .045, .04, c, .9], [[x, top - .12, z + .11], [x + .02, top - .62, z + .16], .045, .04, c, .9]); if (r() < .6) parts.push([[x + .02, top + .10, z], [x + .02, top + .16, z], .13, .08, tones[r() * 5 | 0], 1.2]); }
    parts.push([[X - .03, 1.74, 2.75], [X - .03, 1.74, -2.85], .022, .022, [96, 66, 38], 2.5]); coats = T.store(T.figure(parts, { L: .17, W: .34, thick: 2.2, seed: 8 }));
    spots.push({ at: [X - .1, 1.2, 0], r: 1.6, reach: 3, hit: () => g.say('Fifteen coats. There is still a glove in one of them.') });
  }
  spots.push({ at: GAP, r: .42, reach: 6.5, when: () => g.save.letter === 'mine' || (g.save.night && !g.save.shut && g.save.letter !== 'wheat'), hit() { if (g.save.letter === 'mine') g.end('ours'); else g.say(SAID.nogap); } }, { at: GAP, r: .42, reach: 6.5, when: () => g.save.shut, hit: () => g.undo() });
  const c = blank.parent === w && w.hung.includes(blank) ? outward(blank.pose, [0, 1.5, 3.2]) : null; if (c) spots.push({ at: c, r: 1.2, reach: 4.2, when: () => night && !g.save.open, hit() { if (!g.save.has.length) return g.say('Bare canvas. Primed, and quite dry.'); tray(g, true); } });
  const gloss = g.save.shut ? T.print(256, 256, (x) => { const l = x.createLinearGradient(40, 0, 210, 256); l.addColorStop(0, 'rgba(235,240,245,.0)'); l.addColorStop(.42, 'rgba(235,240,245,.0)'); l.addColorStop(.46, 'rgba(240,244,248,.95)'); l.addColorStop(.56, 'rgba(240,244,248,.95)'); l.addColorStop(.60, 'rgba(235,240,245,.0)'); x.fillStyle = l; x.fillRect(0, 0, 256, 256); }) : null;
  const seat = () => { const name = g.next()[0]; if (name === was) return; was = name; let v = name === 'nothing' ? blank : g.W.get(name); if (v) v = g.outer(v); kitty = v?.pose ? (() => { const [x, , z] = outward(v.pose, [name === 'nothing' ? -1.35 : 1.15, 0, 1.75]); return [x, 0, z, v.pose.yaw - .25]; })() : null; };
  return {
    spots, enter() { if (night && !g.save.seen.night) { g.save.seen.night = 1; g.put(); g.say(SAID.night, 7000); } was = null; },
    leave() { for (const v of words) gl.deleteTexture(v.t); if (cover) gl.deleteTexture(cover.t); if (gloss) gl.deleteTexture(gloss); },
    step(dt, me) {
      if (night) seat(); if (!me || !c || !night) return; const d = Math.hypot(me.x - c[0], me.z - c[2]), at = d < 3 && g.looks(c) > .6 && !g.save.open && g.save.has.length > 0; if (at !== near) { near = at; tray(g, near); }
    },
    draw() {
      const cool = night ? [.80, .78, .90] : [1, 1, 1]; for (const v of words) T.paper(v.t, v.a, v.b, { pose: v.pose, pale: night ? [.95, .85, .85] : [1, 1, 1] }); if (coats) T.daubs(coats, { pale: cool }); if (bench && !g.save.book) { T.solids(bench, { pale: [.8, .78, .8] }); T.paper(cover.t, cover.a, cover.b, { pose: cover.pose, pale: [1.05, 1, .92] }); }
      if (night && kitty) { kits ??= cat(g); T.daubs(kits, { pose: kitty, pale: [1.15, 1.15, 1.25] }); }
      if (gloss) for (const v of w.kids) { const { HW, YB, YT } = v.D.hung, y = (YB + YT) / 2, p = outward(v.pose, [0, y, 3.17]); T.paper(gloss, [HW * Math.cos(v.pose.yaw), 0, -HW * Math.sin(v.pose.yaw)], [0, (YT - YB) / 2, 0], { pose: [p[0], p[1], p[2], 0], show: .55 }); }
    },
  };
}
let kits = null; export const forget = () => { kits = null; };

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
export function fire(g) { const s = g.save; if (s.open || s.red !== 'mine' || laid(s.on, ORDER) !== 'right') return; s.red = 'on'; s.open = true; g.put(); g.tray.hidden = true; g.blank.paint(); g.say(SAID.gun, 8000); g.thud(); setTimeout(() => g.chime(5, 330), 400); g.news(); g.live.delete(g.root); }
