// The real museum, picture for picture where it hangs, with next to nothing painted: wherever a visitor stands, in the hall or in any world, and however they got there.
import { Page } from '../museum.mjs';
import { KINDS, files } from '../toys.mjs';
import { alive, broken, brokenAtRest } from '../laws.mjs';

// The real frames, from the real worlds. Only their first lines run here; their pictures need a browser.
let real = null; async function frames() { if (real) return real; const p = await new Page({ files }).start(); for (let i = 0; i < 2000 && !p.worlds?.size; i++) await p.step(); return real = [...p.worlds.values()].map((w) => [w.name, w.def.frame]); }
export async function museum(o = {}) { const defs = {}, kinds = Object.keys(KINDS); for (const [i, [n, f]] of (await frames()).entries()) defs[n] = KINDS[kinds[i % 3]](n).replace(/frame: \{.*?\}/, `frame: ${JSON.stringify(f)}`); return new Page({ defs, files, ...o }).start(); }

// story: [[world or null for the hall, x, z, how long you stay, in milliseconds], ...]
async function stand({ story, hand = false, over }) {
  const p = await museum({ hand, over }), fault = (law, what) => ({ law, what: `${law}: ${what}` }), check = () => { const b = broken(p); return b && fault(b.law, b.what); }; await p.until(() => p.thing('body').names.has('ready'));
  if (!story.length) { if (!(await p.rest())) return fault('the museum comes to rest', 'not after it has opened'); const has = [...p.worlds.values()].filter((w) => w.ready).map((w) => w.name).join(); return has === [...p.worlds.keys()][0] ? (() => { const r = brokenAtRest(p); return r ? fault(r.law, r.what) : check(); })() : fault('who only opens the page gets the picture before them', `and nothing else yet, but it is ${has || 'nothing'}`); }
  for (const [i, [name, x, z, ms]] of story.entries()) {
    const w = name ? p.worlds.get(name) : p.root, end = p.now + ms; p.visitor.place(w, x, z); while (i < story.length - 1 && p.now < end) { await p.step(); const b = check(); if (b) return b; }
  }
  if (!(await p.rest())) return fault('the museum comes to rest', 'worlds are hung and given back for ever'); const b = check() ?? (() => { const r = brokenAtRest(p); return r && fault(r.law, r.what); })(); if (b) return b;
  const dead = await alive(p); return dead ? fault('the page goes on drawing', dead) : check();
}
export default {
  says: 'wherever you stand, in the hall or in any world, the pictures that are open before you are hung, never more than fit, and then nothing more is hung or given back',
  async *cases(r, all) {
    const list = await frames(), names = list.map(([n]) => n), one = (a) => a[r() * a.length | 0], hall = () => [null, r() * 12.4 - 6.2, 2.9 - r() * 56, 0], near = (k) => ['field', [[-19, 19], [17, 12.9]][k][0] + r() * 16 - 8, [19, 12.9][k] + r() * 16 - 8, 0], size = (n) => (list.find(([m]) => m === n)[1].EYE ?? 1.6) / 1.6;
    const inside = () => { const n = one(names); return [n, (r() * 6 - 3) * size(n), (3.3 + r() * 30) * size(n), 0]; };
    const step = all ? .8 : 2.6; for (const hand of [false, true]) { yield { story: [], hand }; for (let x = -6.2; x <= 6.2; x += step) for (let z = 2.9; z > -53.5; z -= step) yield { story: [[null, +x.toFixed(2), +z.toFixed(2), 0]], hand }; for (const n of names) for (const d of [3.3, 9, 40]) yield { story: [[n, 0, +(d * size(n)).toFixed(2), 0]], hand }; }
    for (let i = 0; i < (all ? 6000 : 250); i++) { const story = Array.from({ length: 1 + r() * 5 | 0 }, () => { const s = r() < .5 ? hall() : r() < .5 ? near(r() * 2 | 0) : inside(); s[3] = one([0, 30, 200, 900, 4000]); return s.map((q) => (typeof q === 'number' ? +q.toFixed(2) : q)); }); yield { story, hand: r() < .4 }; }
  },
  check: stand,
  simpler: (c) => [...c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })).filter((c) => c.story.length), ...c.hand ? [{ ...c, hand: false }] : []],
};
