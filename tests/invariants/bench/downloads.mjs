// The network at its worst: any file of any world missing, cut off, or very late, alone or several at once.
import { Page } from '../museum.mjs';
import { toys } from '../toys.mjs';
import { alive, broken, brokenAtRest } from '../laws.mjs';

const KINDS = ['picky', 'lazy', 'plain', 'lazy'], INNER = ['lazy', 'picky'], NAMES = [...KINDS.map((k, i) => k + i), ...INNER.map((k, i) => `in${k}${i}`)], OWN = { plain: [], picky: ['more.webp'], lazy: ['once.json'] };
const filesOf = (n) => ['world.js', 'flat.jpg', 'painting.jpg', 'canvas.bin.json', 'scene.json', ...OWN[n.replace(/^in|\d$/g, '')]];
// faults: { 'world/file': 'gone' | 'cut' | 'late' | 'torn' (it comes, but not all of it) | 'off' (the line breaks after the first bytes) | 'never' | 'stuck' (nothing after the first bytes, and nobody says so) }; world.js is brought by the browser itself, so for that one 'never' and 'stuck' are the same; with ' once' after it, this happens the first time only. early: index.html has asked for the first picture already, and it came ('there') or didn't ('cut'). line: how much of each file comes in a thousandth of a second, on a line that is slow but never stops.
const BAD = ['gone', 'cut', 'off', 'never', 'stuck'], WAIT = 400000;                    // a line that says nothing is given up after a minute, and again after half a one
const WEIGHT = (f) => 1000 * (f === 'flat.jpg' ? 300 : /^(painting|strokes)/.test(f) ? 3700 : 500);
async function visit({ faults = {}, early, over, line, hand = false }) {
  const most = line ? 3e6 : WAIT, t = toys(KINDS, INNER), base = t.files, how = (n, f) => faults[`${n}/${f}`], defs = { ...t.defs }; for (const n of NAMES) { const h = how(n, 'world.js'), wait = (s) => `await new Promise(${s});\n${defs[n]}`; if (['never', 'stuck'].includes(h)) defs[n] = wait('() => {}'); else if (h === 'late') defs[n] = wait('(r) => setTimeout(r, 9000)'); else if (BAD.includes(h)) delete defs[n]; } const asks = new Map();
  const first = `worlds/${NAMES[0]}/flat.jpg`; let again = false; const p = new Page({ ...t, defs, hand, over, asks, files: (url) => { if (url === first) again = true; const [, n, f] = url.split('/'), [way, once] = how(n, f)?.split(' ') ?? [], h = once && asks.get(url) > 1 ? undefined : way; return h === 'gone' ? null : BAD.includes(h) ? h : h === 'late' ? { late: 9000, then: base(url) } : h === 'torn' && f.endsWith('.bin.json') ? base(url).slice(0, -9) + '"' : line ? { takes: WEIGHT(f) / line, size: WEIGHT(f), then: base(url) } : base(url); } }); p.broken = true; if (early) { const g = p.globals; p.globals = () => Object.assign(g.call(p), { early: { [first]: early === 'cut' ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve({ ok: true, ...p.body(first, 'picture') }) } }); } await p.start();
  const fault = (law, what) => ({ law, what: `${law}: ${what}` }), check = () => { const b = broken(p); return b && fault(b.law, b.what); }, lost = (n, ...fs) => (fs.length ? fs : filesOf(n)).some((f) => BAD.includes(how(n, f)) || how(n, f) === 'torn' && f.endsWith('.bin.json')), bare = (n) => lost(n, 'flat.jpg'), hall = NAMES.filter((n) => !n.startsWith('in') && !bare(n));
  // What can't even show its flat picture isn't in the museum at all, and neither is what stands inside it.
  const there = [...hall, ...bare(NAMES[0]) ? [] : NAMES.filter((n) => n.startsWith('in') && !bare(n))];
  await p.until(() => p.thing('body').names.has('ready') || !p.thing('note').hidden, most); if (!hall.length) return p.thing('note').hidden ? fault('who gets no museum is told so', 'nothing is said') : null;
  if (!p.thing('body').names.has('ready')) return fault('the page opens when any picture can be shown', p.errors[0] ?? 'it never got ready'); if (!(await p.rest(most))) return fault('the museum comes to rest', 'not after it has opened'); const have = [...p.worlds.keys()]; if (have.sort().join() !== [...there].sort().join()) return fault('everything whose picture can be shown is in the museum, and nothing else', `it has ${have}, not ${there}`); if (early === 'there' && again) return fault('what index.html asked for is not asked for again', first);
  { const paid = [...new Set([...asks.keys()].filter((u) => !/flat\.jpg$|world\.js$/.test(u)).map((u) => u.split('/')[1]))].filter((n) => p.worlds.get(n) && !p.worlds.get(n).failed); if (paid.length > 1) return fault('who only opens the page pays for one world', `the files of ${paid} came`); }
  let b = check(); if (b) return b; for (const n of there) {                                       // go and stand before every single one
    p.pick(n); await p.pass(600); { const v = p.worlds.get(n); if (p.S.world === v.parent) p.visitor.place(...p.visitor.front(v, 1.5)); } if (!(await p.rest(most))) return fault('the museum comes to rest', `not before ${n}`); await p.pass(11000); b = check(); if (b) return b; const w = p.worlds.get(n), cut = w.parent !== p.root && w.parent.failed;
    if (w.ready && lost(n)) return fault('a world that lacks a file isn\'t shown as if it were whole', n); if (!w.failed && lost(n) && !cut) return fault('what can\'t be had is not asked for over and over', `${n} was never given up`);
    if (!w.ready && !lost(n) && !cut) return fault('a world whose files are there hangs, whatever is wrong with the others', `${n} doesn't`); { const r = brokenAtRest(p); if (r) return fault(r.law, `before ${n}: ${r.what}`); }
  }
  if (line) for (const [url, n] of asks) if (n > 1) return fault('a slow line that goes on is not given up', `${url} was asked for ${n} times`);
  for (const [url, n] of asks) if (n > (how(...url.split('/').slice(1)) ? 2 : 1)) return fault('what can\'t be had is not asked for over and over', `${url}: ${n} times`);
  const dead = await alive(p); return dead ? fault('the page goes on drawing', dead) : check();
}
const ALL = NAMES.flatMap((n) => filesOf(n).map((f) => `${n}/${f}`)), WAYS = ['gone', 'cut', 'late', 'torn', 'off', 'never', 'stuck', 'cut once', 'off once', 'never once', 'stuck once'];
const can = (f, w) => (w === 'torn' ? f.endsWith('.bin.json') : !(w.endsWith('once') && f.endsWith('world.js')));      // world.js is brought by the browser itself
export default {
  says: 'whichever files are missing, cut off, torn or late: the other pictures hang, the page goes on, and who can\'t be shown anything is told so',
  *cases(r, all) {
    const one = (a) => a[r() * a.length | 0]; yield { faults: {} }; for (const early of ['there', 'cut']) yield { faults: {}, early }; for (const line of [20, 40, 100, 400]) yield { line }; for (const f of ALL) for (const w of WAYS) if (can(f, w)) yield { faults: { [f]: w } }; for (const f of ['world.js', 'flat.jpg']) for (const w of ['gone', 'never']) yield { faults: Object.fromEntries(NAMES.map((n) => [`${n}/${f}`, w])) };
    for (let i = 0; i < (all ? 4000 : 150); i++) yield { faults: Object.fromEntries(Array.from({ length: 2 + r() * 6 | 0 }, () => [one(ALL), one(WAYS)]).filter(([f, w]) => can(f, w))), hand: r() < .3 };
  },
  check: visit,
  simpler: (c) => [...Object.keys(c.faults ?? {}).map((k) => ({ ...c, faults: Object.fromEntries(Object.entries(c.faults).filter(([q]) => q !== k)) })), ...c.hand ? [{ ...c, hand: false }] : []],
};
