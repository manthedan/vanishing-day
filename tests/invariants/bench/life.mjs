// The life of the worlds: loaded, built, freed, the graphics card taken away and given back, at every single place where the page waits for something, while the visitor goes about.
import { Page, settle } from '../museum.mjs';
import { toys } from '../toys.mjs';
import { alive, broken, brokenAtRest } from '../laws.mjs';

// Two museums: a short one to try everything in, and one with more pictures than fit on the card and two inside the first.
const PLACES = { small: () => toys(['picky', 'lazy'], ['lazy']), large: () => toys(['lazy', 'picky', 'lazy', 'plain', 'picky', 'lazy', 'plain', 'picky'], ['picky', 'lazy']) };
// Choose from the list of pictures, once it is there.
const pick = (p, which) => { if (p.thing('pictures').children.length) p.pick(which([...p.worlds.values()]).name); };
export const EVENTS = {
  lose: (p) => p.lose(), restore: (p) => p.restore(), blink: (p) => { p.lose(); p.restore(0); },      // blink: it is back before any timer that was running has ended, so whoever was waiting for one never sees that it was gone
  back: (p) => p.click('back'), walk: (p) => p.click('walk'), list: (p) => p.click('list'),
  inner: (p) => pick(p, (l) => l.find((w) => w.parent !== p.root)), far: (p) => pick(p, (l) => l.filter((w) => w.parent === p.root).at(-1)), first: (p) => pick(p, (l) => l[0]),
  // Someone (a test, or whoever makes a recording) gives a world's memory back: the one being built, else the one before you.
  free: (p) => { const l = [...p.worlds?.values() ?? []]; (l.find((w) => w.building) ?? l.find((w) => w.ready))?.free(); },
  forward: (p) => { p.key('keydown', 'w'); }, stop: (p) => { p.key('keyup', 'w'); },
  // The visitor stands in the picture inside another one, before the way back out, and looks through it.
  within: (p) => { const w = [...p.worlds?.values() ?? []].find((w) => w.parent !== p.root); if (w?.ready) p.visitor.place(w, 0, w.D.ZC + 2, Math.PI, 0); },
  dead: (p) => p.become('dead'), mute: (p) => p.become('mute'),          // the helper that unpacks the pictures
};
// story: [[how many steps after the one before, event], ...]. at: the number of the call to the card during which it goes, if it does.
export async function tell({ place = 'small', story, nulls = false, hand = false, at = 0, over, until = null }) {
  const p = new Page({ ...PLACES[place](), nulls, hand, over }); p.card.loseAt = at; await p.start(); const fault = (b) => b && { what: `${b.law}: ${b.what}`, law: b.law, page: p };
  const step = async () => { await p.step(); return broken(p); };
  for (const [wait, what] of story) { for (let i = 0; i < wait; i++) { const b = await step(); if (b) return fault(b); } EVENTS[what](p); await settle(); const b = broken(p); if (b) return fault(b); }
  if (at) { for (let i = 0; i < 4000 && !p.card.lost; i++) { const b = await step(); if (b) return fault(b); } if (p.card.lost) { for (let i = 0; i < 6; i++) { const b = await step(); if (b) return fault(b); } p.restore(); } }
  if (!(await p.rest())) return fault(broken(p) ?? { law: 'the museum comes to rest', what: `still at work after a minute: ${p.card.made} things made and ${p.card.gone} given back` });
  if (p.card.lost) { await p.pass(7000); const b = broken(p); if (b) return fault(b); if (p.thing('note').hidden) return fault({ law: 'who has lost the card is told so', what: 'nothing is said' }); return null; }
  const b = broken(p) ?? brokenAtRest(p); if (b) return fault(b); const dead = await alive(p); if (dead) return fault({ law: 'the page goes on drawing', what: dead }); return fault(broken(p));
}
// How many steps the page takes to come to rest after a story.
const lengths = new Map(); async function length(place, story, hand = false) { const k = JSON.stringify([place, story, hand]); if (!lengths.has(k)) { const p = await new Page({ ...PLACES[place](), hand }).start(); for (const [n, e] of story) { for (let i = 0; i < n; i++) await p.step(); EVENTS[e](p); await settle(); } const from = p.steps; await p.rest(); lengths.set(k, p.steps - from - 30); } return lengths.get(k); }

export default {
  says: 'whatever the graphics card does and wherever the visitor goes meanwhile, everything comes to rest with the right worlds hung, nothing lost, nothing left behind and the page drawing',
  async *cases(r, all) {
    const gaps = all ? [1, 2, 3, 4, 5, 6, 8, 10, 13, 17, 22, 30, 60] : [1, 2, 4, 9, 25], one = (a) => a[r() * a.length | 0];
    // taken away once, at every step of: opening the page, going to the far end, going into a picture inside another one
    for (const nulls of [false, true]) for (const before of [[], [[90, 'far']], [[90, 'inner']], [[90, 'inner'], [60, 'back']], [[90, 'far'], [90, 'inner']], [[90, 'inner'], [400, 'within']]]) {
      const n = await length('small', before); for (let i = 0; i < n; i += all ? 1 : before.length || nulls ? 3 : 1) for (const g of all ? gaps : [one(gaps), one(gaps)]) yield { story: [...before, [i, 'lose'], [g, 'restore']], nulls };
    }
    for (const nulls of [false, true]) for (const before of [[], [[90, 'far']], [[90, 'inner'], [400, 'within']]]) { const n = await length('small', before); for (let i = 0; i < n; i++) yield { story: [...before, [i, 'blink']], nulls }; }
    { const n = await length('small', []); for (let i = 0; i < n; i++) for (const g of [1, 2, 3]) yield { story: [[i, 'blink'], [g, 'walk']] }; }      // and the visitor asks for something before what was being hung has come to its end
    // given back at every step of opening the page, and of going to the far end
    for (const before of [[], [[90, 'far']]]) { const n = await length('small', before); for (let i = 0; i < n; i += all ? 1 : 3) yield { story: [...before, [i, 'free']] }; }
    // given back when the visitor has gone into a picture meanwhile, so that nobody hangs it again. The helper keeps silent, so it is still being hung by then
    { const n = await length('large', []); for (let i = 0; i < n; i += all ? 1 : 3) yield { place: 'large', story: [[i, 'mute'], [0, 'inner'], [30, 'free']] }; }
    for (let i = 0; i < 40; i++) yield { story: [[i * 2, 'lose']], nulls: !!(i & 1) };
    // taken away in the middle of a step, at any call
    for (const nulls of [false, true]) for (let at = 1 + (r() * 9 | 0); at < 1500; at += all ? 1 : 13) yield { story: [], at, nulls };
    // anything at all
    const names = Object.keys(EVENTS).filter((e) => e !== 'restore' && e !== 'list');
    for (let i = 0; i < (all ? 40000 : 1200); i++) { const story = []; let gone = false; for (let k = 3 + r() * 6 | 0; k--;) { const e = gone && r() < .7 ? 'restore' : r() < .3 && !gone ? 'lose' : one(names); if (e === 'lose') gone = true; if (e === 'restore') gone = false; story.push([r() < .5 ? r() * 12 | 0 : r() * 90 | 0, e]); } if (gone) story.push([r() * 20 | 0, 'restore']); yield { place: r() < .5 ? 'small' : 'large', story, nulls: r() < .5, hand: r() < .3 }; }
  },
  check: tell,
  simpler: (c) => [...c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })), ...c.place === 'large' ? [{ ...c, place: 'small' }] : [], ...c.nulls ? [{ ...c, nulls: false }] : [], ...c.hand ? [{ ...c, hand: false }] : [], ...c.story.flatMap(([n, e], i) => [0, n >> 1, n - 1].filter((m) => m >= 0 && m < n).map((m) => ({ ...c, story: c.story.map((q, j) => (j === i ? [m, e] : q)) })))],
};
