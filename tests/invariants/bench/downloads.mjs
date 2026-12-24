// The network at its worst: any file of any world missing, cut off, or very late, alone or several at once.
import { Page } from '../museum.mjs';
import { toys } from '../toys.mjs';
import { alive, broken, brokenAtRest } from '../laws.mjs';

const KINDS = ['picky', 'lazy', 'plain', 'lazy'], INNER = ['lazy', 'picky'], NAMES = [...KINDS.map((k, i) => k + i), ...INNER.map((k, i) => `in${k}${i}`)], OWN = { plain: [], picky: ['more.webp'], lazy: ['once.json'] };
const filesOf = (n) => ['world.js', 'flat.jpg', 'painting.jpg', 'canvas.bin.json', 'scene.json', ...OWN[n.replace(/^in|\d$/g, '')]];
// faults: { 'world/file': 'gone' | 'cut' | 'late' | 'torn' (it comes, but not all of it) }. early: index.html has asked for the first picture already, and it came ('there') or didn't ('cut').
async function visit({ faults, early, over, hand = false }) {
  const t = toys(KINDS, INNER), base = t.files, how = (n, f) => faults[`${n}/${f}`], defs = { ...t.defs }; for (const n of NAMES) if (['gone', 'cut'].includes(how(n, 'world.js'))) delete defs[n];
  const first = `worlds/${NAMES[0]}/flat.jpg`; let again = false; const p = new Page({ ...t, defs, hand, over, files: (url) => { if (url === first) again = true; const [, n, f] = url.split('/'), h = how(n, f); return h === 'gone' ? null : h === 'cut' ? 'cut' : h === 'late' ? { late: 9000, then: base(url) } : h === 'torn' && f.endsWith('.bin.json') ? base(url).slice(0, -9) + '"' : base(url); } }); p.broken = true; if (early) { const g = p.globals; p.globals = () => Object.assign(g.call(p), { early: { [first]: early === 'cut' ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve({ ok: true, blob: async () => ({ name: first }) }) } }); } await p.start();
  const fault = (law, what) => ({ law, what: `${law}: ${what}` }), check = () => { const b = broken(p); return b && fault(b.law, b.what); }, lost = (n, ...fs) => (fs.length ? fs : filesOf(n)).some((f) => ['gone', 'cut'].includes(how(n, f)) || how(n, f) === 'torn' && f.endsWith('.bin.json')), bare = (n) => lost(n, 'flat.jpg'), hall = NAMES.filter((n) => !n.startsWith('in') && !bare(n));
  // What can't even show its flat picture isn't in the museum at all, and neither is what stands inside it.
  const there = [...hall, ...bare(NAMES[0]) ? [] : NAMES.filter((n) => n.startsWith('in') && !bare(n))];
  await p.until(() => p.thing('body').names.has('ready') || !p.thing('note').hidden, 60000); if (!hall.length) return p.thing('note').hidden ? fault('who gets no museum is told so', 'nothing is said') : null;
  if (!p.thing('body').names.has('ready')) return fault('the page opens when any picture can be shown', p.errors[0] ?? 'it never got ready'); if (!(await p.rest(90000))) return fault('the museum comes to rest', 'not after it has opened'); const have = [...p.worlds.keys()]; if (have.sort().join() !== [...there].sort().join()) return fault('everything whose picture can be shown is in the museum, and nothing else', `it has ${have}, not ${there}`); if (early === 'there' && again) return fault('what index.html asked for is not asked for again', first);
  let b = check(); if (b) return b; for (const n of there) {                                       // go and stand before every single one
    p.pick(n); await p.pass(600); { const v = p.worlds.get(n); if (p.S.world === v.parent) p.visitor.place(...p.visitor.front(v, 1.5)); } if (!(await p.rest(90000))) return fault('the museum comes to rest', `not before ${n}`); await p.pass(11000); b = check(); if (b) return b; const w = p.worlds.get(n), cut = w.parent !== p.root && w.parent.failed;
    if (w.ready && lost(n)) return fault('a world that lacks a file isn\'t shown as if it were whole', n); if (!w.failed && lost(n) && !cut) return fault('what can\'t be had is not asked for over and over', `${n} was never given up`);
    if (!w.ready && !lost(n) && !cut) return fault('a world whose files are there hangs, whatever is wrong with the others', `${n} doesn't`); { const r = brokenAtRest(p); if (r) return fault(r.law, `before ${n}: ${r.what}`); }
  }
  const dead = await alive(p); return dead ? fault('the page goes on drawing', dead) : check();
}
const ALL = NAMES.flatMap((n) => filesOf(n).map((f) => `${n}/${f}`)), WAYS = ['gone', 'cut', 'late', 'torn'];
export default {
  says: 'whichever files are missing, cut off, torn or late: the other pictures hang, the page goes on, and who can\'t be shown anything is told so',
  *cases(r, all) {
    const one = (a) => a[r() * a.length | 0]; yield { faults: {} }; for (const early of ['there', 'cut']) yield { faults: {}, early }; for (const f of ALL) for (const w of WAYS) if (w !== 'torn' || f.endsWith('.bin.json')) yield { faults: { [f]: w } }; for (const f of ['world.js', 'flat.jpg']) yield { faults: Object.fromEntries(NAMES.map((n) => [`${n}/${f}`, 'gone'])) };
    for (let i = 0; i < (all ? 4000 : 150); i++) yield { faults: Object.fromEntries(Array.from({ length: 2 + r() * 6 | 0 }, () => [one(ALL), one(WAYS)])), hand: r() < .3 };
  },
  check: visit,
  simpler: (c) => [...Object.keys(c.faults).map((k) => ({ ...c, faults: Object.fromEntries(Object.entries(c.faults).filter(([q]) => q !== k)) })), ...c.hand ? [{ ...c, hand: false }] : []],
};
