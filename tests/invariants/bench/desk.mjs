// Everything a visitor can press, in any order and at any moment: keys, mouse, thumb, the list, the walks, the sound; on a keyboard that behaves like the ones people have.
import { Page, settle } from '../museum.mjs';
import { toys } from '../toys.mjs';
import { alive, broken, brokenAtRest } from '../laws.mjs';

const STRIDE = 700, THUMBS = ['hold', 'step'], MOVES = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'], ODD = { w: '∑', a: 'å', s: 'ß', d: '∂' };
// The keyboard, as it is on a Mac. held: what is really pressed down. Pressing Option changes which letter a key says it is; and while Cmd is down, nobody is told that another key was let go.
class Keyboard {
  held = new Set(); thumbs = []; stride = 0; touches = 1; constructor(p) { this.p = p; }
  say(what, k) { const h = this.held, alt = h.has('Alt'), key = alt && ODD[k] ? ODD[k] : h.has('Shift') && k.length === 1 ? k.toUpperCase() : k; this.p.key(what, key, { code: k.length === 1 ? 'Key' + k.toUpperCase() : k, metaKey: h.has('Meta'), altKey: alt, shiftKey: h.has('Shift') }); }
  down(k) { this.held.add(k); this.say('keydown', k); }
  up(k) { if (!this.held.delete(k)) return; if (k !== 'Meta' && this.held.has('Meta')) return; this.say('keyup', k); }
  // Another window comes to the front: this page is told that it has lost the keyboard, and nothing more.
  away() { this.held.clear(); this.p.window.fire('blur'); }
}
const pictures = (p) => p.thing('pictures').children.length;
const DO = {
  wait: async (p, k, n) => { for (const end = p.now + n; p.now < end;) { const { tour } = p.S, a = hall(p); if (!(await p.step())) return; const b = hall(p), d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (tour && p.S.tour === tour && d > .4) p.jumped = d; } }, down: (p, k, n) => k.down(n), up: (p, k, n) => k.up(n), away: (p, k) => k.away(),
  press: (p, k) => { p.view.fire('pointerdown'); k.finger = true; }, drag: (p, k, n) => { if (k.finger) p.view.fire('pointermove', { clientX: n, clientY: n / 2 }); }, lift: (p, k) => { p.view.fire('pointerup'); k.finger = false; },
  // two round buttons, 0: forward, 1: back. Fingers can be on each, several on one too, and the one that lifts is the one that came last. It lifts (0), or the phone takes it for something else (1), or the button is only told that it has lost it (2).
  hold: (p, k, n = 0) => { const b = THUMBS[n], pointerId = ++k.touches; k.thumbs.push([b, pointerId]); p.thing(b).fire('pointerdown', { pointerId }); }, release: (p, k, n) => { const [b, pointerId] = k.thumbs.pop() ?? ['hold', 1]; if (n === 2) return p.thing(b).letGo(pointerId); p.thing(b).fire(n ? 'pointercancel' : 'pointerup', { pointerId }); if (!n) p.thing(b).fire('click', { detail: 1 }); },
  slide: (p, k, n) => { const on = k.thumbs.findLast(([b]) => b === 'hold'); if (on) p.thing('hold').fire('pointermove', { pointerId: on[1], clientY: -n }); },      // the thumb on the first slides up or back down
  // the same buttons without a finger: a keyboard, a switch or a screen reader only clicks
  tap: (p, k, n) => { p.thing(THUMBS[n]).fire('click', { detail: 0 }); k.stride = p.now + STRIDE; },
  walk: (p) => { p.click('walk'); }, back: (p) => { p.click('back'); }, list: (p) => { p.click('list'); }, shut: (p) => { p.thing('plan').close(); }, sound: (p) => { p.click('sound'); }, pick: (p, k, n) => { if (pictures(p)) p.pick([...p.worlds.keys()][n % p.worlds.size]); },
  lose: (p) => p.lose(), restore: (p) => p.restore(),
};
const hall = (p) => p.visitor.toHall(p.S.world, p.S.x, p.S.z), loud = (p) => p.audio[0]?.master.value ?? 0;
// At any moment.
const desk = {
  'the visitor is somewhere': (p) => { const { S } = p; for (const k of ['x', 'y', 'z', 'yaw', 'pitch', 'vx', 'vz']) if (!Number.isFinite(S[k])) return `${k} is ${S[k]}`; },
  'a guided walk never jumps': (p) => { if (p.jumped) return `${p.jumped.toFixed(1)} m between two frames`; },
  'the page shows whether a walk is on, and where you are': (p) => { if (!p.running) return; const t = !!p.S.tour, b = p.thing('body').names; if (b.has('touring') !== t || (p.thing('walk').textContent === 'Stop') !== t) return `a walk is ${t ? '' : 'not '}on, and the button says ${p.thing('walk').textContent}`; if (b.has('away') !== (p.S.world !== p.root)) return `you are in ${p.S.world.name}, and the page thinks otherwise`; },
};
export async function use({ story, over, hand = false, bad = null }) {
  const t = toys(['lazy', 'picky', 'plain'], ['plain']), base = t.files; if (bad !== null) t.files = (url) => (url.includes(bad) && !url.endsWith('flat.jpg') ? 'cut' : base(url));
  const p = await new Page({ ...t, over, hand }).start(), k = new Keyboard(p), fault = (law, what) => ({ law, what: `${law}: ${what}`, page: p }), check = () => { const b = broken(p); if (b) return fault(b.law, b.what); for (const [law, f] of Object.entries(desk)) { const what = f(p); if (what) return fault(law, what); } return null; };
  await p.until(() => p.thing('body').names.has('ready')); p.running = true; p.broken = bad !== null; let chosen = null, sound = false, since = 0, blink = -1000;                 // blink: when the last one began. While it lasts, a quarter of a second, nothing else can be chosen
  for (const [what, n] of story) {
    const plan = p.thing('plan').open; if (plan && ['walk', 'back', 'list', 'press', 'hold', 'tap', 'sound'].includes(what) || !plan && ['pick', 'shut'].includes(what)) continue;      // the open list covers everything else
    const was = p.S.tour, inside = p.S.world !== p.root; await DO[what](p, k, n); await settle(); if (p.thing('plan').open || p.S.tour && p.S.tour !== was) k.thumbs = [];      // when the list opens or a walk begins, the fingers on the buttons don't count any more
    if (what === 'list') { await p.pass(700); const { x, z } = p.S; await p.pass(700); const d = Math.hypot(p.S.x - x, p.S.z - z); if (p.thing('plan').open && d > .02) return fault('under the open list you stand still', `${d.toFixed(2)} m further on`); }
    if (what === 'sound') { sound = !sound; since = p.now; } const b = check(); if (b) return b;
    const busy = p.now - blink < 260; if (!busy && (what === 'pick' || what === 'back' && inside || what === 'walk' && inside && !was)) blink = p.now;
    if (what === 'pick' && busy) continue; if (what === 'pick') { chosen = [...p.worlds.values()][n % p.worlds.size]; since = p.now; } else if (what !== 'wait' && what !== 'sound') chosen = null;
    // where you asked to be is where you are, and nobody leads you on
    if (what === 'wait' && chosen && !p.card.lost && p.now - since > 700 && n > 700 && chosen.parent.ready && since > k.stride && !k.held.size && !k.thumbs.length) { const { S } = p, [w, x, z] = p.visitor.front(chosen, 4.1), d = Math.hypot(S.x - x, S.z - z); if (S.tour || S.world !== w || d > .5) return fault('you get where you chose to go', `chose ${chosen.name}, and ${S.tour ? 'a guided walk is on' : `stand ${d.toFixed(1)} m from it, in ${S.world.name}`}`); }
    if (what === 'sound') { await p.pass(p.card.lost ? 100 : 700); if (!sound && loud(p) > 0) return fault('sound that is off cannot be heard', `it plays at ${loud(p)}`); }
    if (was && !p.S.tour && p.now - blink > 300 && what !== 'back' && what !== 'pick' && what !== 'lose' && p.now > k.stride && !k.held.size && !k.thumbs.length) { const a = hall(p); await p.pass(1500); const c = hall(p), d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (!p.S.tour && d > .02) return fault('after a guided walk you stand where it left you', `${d.toFixed(2)} m further on`); }
  }
  // Hands off, and the card back: everything comes to rest.
  if (p.card.lost) p.restore(); p.thing('plan').close(); for (const q of [...k.held].reverse()) k.up(q); while (k.thumbs.length) DO.release(p, k); if (k.finger) DO.lift(p, k); await p.pass(320); const T = p.S.tour;            // 320: a blink that is still on ends, and what it was for begins
  if (T) { const len = (T.length - T.t) * 1000; let at = p.now; const ok = await p.until(() => { const b = check(); if (b) at = b; return at?.law || !p.S.tour; }, len + 30000); if (at?.law) return at; if (!ok) return fault('every guided walk comes to an end', `still going ${((p.now - at) / 1000).toFixed(0)} s later, with ${(len / 1000).toFixed(0)} s left to go then`); }
  if (!(await p.rest())) return fault('the museum comes to rest', 'still at work after a minute'); await p.pass(2500); const a = [p.S.x, p.S.z, p.S.yaw]; await p.pass(1000); const m = Math.hypot(p.S.x - a[0], p.S.z - a[1]) + Math.abs(p.S.yaw - a[2]); if (m > .01) return fault('nothing pressed, nothing moves', `you still move, ${m.toFixed(2)} in a second`);
  const b = check() ?? (() => { const r = brokenAtRest(p); return r && fault(r.law, r.what); })(); if (b) return b;
  // And the visitor can go on: a key moves them.
  const from = [p.S.x, p.S.z]; k.down('s'); await p.pass(1200); k.up('s'); const far = Math.hypot(p.S.x - from[0], p.S.z - from[1]), side = [p.S.x, p.S.z]; if (far < .05) { k.down('w'); await p.pass(1200); k.up('w'); if (Math.hypot(p.S.x - side[0], p.S.z - side[1]) < .05) return fault('a key moves you', 'neither back nor forward'); }
  // So does a thumb, and each button only its own way.
  for (const finger of [true, false]) { let went = 0; for (const [b, way] of [['step', -1], ['hold', 1]]) { const { x, z, yaw, world } = p.S; if (finger) p.thing(b).fire('pointerdown'); else p.thing(b).fire('click', { detail: 0 }); await p.pass(700); if (finger) p.thing(b).fire('pointerup'); await p.pass(700); if (p.S.world !== world) { went = 1; continue; } const d = ((p.S.x - x) * Math.sin(yaw) + (p.S.z - z) * Math.cos(yaw)) * way; if (d < -.05) return fault('a thumb moves you its own way', `${b} took you ${(-d).toFixed(2)} m the other way`); went = Math.max(went, d); } if (went < .05) return fault('a thumb moves you its own way', `neither back nor forward${finger ? '' : ', without a finger'}`); }
  // And a thumb that slides up hurries, however far it slides, until it comes a little way back or lets go.
  { const law = 'a thumb slid up hurries', b = p.thing('hold'), lit = () => p.thing('thumb').names.has('fast'), pace = async (y) => { if (y !== undefined) b.fire('pointermove', { clientY: y }); await p.pass(700); return Math.hypot(p.S.vx, p.S.vz); }, { world } = p.S; if (lit()) return fault(law, 'it hurries with no thumb on it');
    b.fire('pointerdown', { clientY: 300 }); const v = [await pace(), await pace(290), await pace(250), await pace(100), await pace(145), await pace(90)], on = lit(); b.fire('pointerup'); await p.pass(700); const end = Math.hypot(p.S.vx, p.S.vz);
    if (p.S.world === world && (!on || ![0, 0, 1, 1, 0, 1].every((f, i) => (v[i] > v[0] * 1.6) === !!f))) return fault(law, `at ${v.map((x) => x.toFixed(1)).join(', ')} m a second: held, a little up, up, far up, a little back, up again`); if (lit() || end > .05) return fault(law, 'and goes on when it is let go'); }
  // One finger holds a button, whatever a second one on it does; and a finger that is taken away has let go.
  { const law = 'one finger holds a button', b = p.thing('hold'), { world } = p.S, at = async (what, pointerId, clientY = 300) => { if (what === 'taken') b.letGo(pointerId); else b.fire(what, { pointerId, clientY }); await p.pass(700); return Math.hypot(p.S.vx, p.S.vz); };
    const v = [await at('pointerdown', 21), await at('pointerdown', 22, 100), await at('pointermove', 22, 0), await at('pointerup', 22), await at('pointermove', 21, 200), await at('taken', 21), await at('pointerdown', 23), await at('pointerup', 23)];
    if (p.S.world === world && v[0] > .5 && ![1, 1, 1, 1, 2, 0, 1, 0].every((f, i) => (f === 0 ? v[i] < .05 : f === 2 ? v[i] > v[0] * 1.6 : Math.abs(v[i] - v[0]) < v[0] * .2))) return fault(law, `at ${v.map((x) => x.toFixed(1)).join(', ')} m a second: held, a second finger comes, slides up, lifts; the first slides up, is taken away; another one comes, and lifts`); }
  if (sound) { await p.pass(1500); const w = p.S.world === p.root ? p.visitor.facing() : p.S.world; const now = loud(p), law = 'sound that is on is as loud as the place you are in'; if (w && now <= 0) return fault(law, `silent before ${w.name}`); for (const _ of [0, 1]) { p.click('sound'); await settle(); } if (Math.abs(loud(p) - now) > 1e-9) return fault(law, `${now.toFixed(3)}, and ${loud(p).toFixed(3)} after it was switched off and on again`); }
  const dead = await alive(p); return dead ? fault('the page goes on drawing', dead) : check();
}
export default {
  says: 'whatever is pressed, in any order: you go where you asked, every guided walk ends and gives you back your feet, nothing sticks, and off is off',
  *cases(r, all) {
    const one = (a) => a[r() * a.length | 0], mod = ['Meta', 'Alt', 'Shift'], what = [() => ['wait', one([30, 200, 300, 900, 3000, 20000])], () => ['wait', one([100, 900])], () => ['down', one(MOVES)], () => ['down', one(MOVES)], () => ['up', one(MOVES)], () => ['up', one(MOVES)], () => ['down', one(mod)], () => ['up', one(mod)], () => ['away'], () => ['press'], () => ['drag', r() * 400 | 0], () => ['lift'], () => ['hold', r() * 2 | 0], () => ['release', one([0, 0, 0, 1, 2])], () => ['slide', one([0, 30, 50, 200])], () => ['tap', r() * 2 | 0], () => ['walk'], () => ['walk'], () => ['back'], () => ['list'], () => ['list'], () => ['pick', r() * 4 | 0], () => ['pick', r() * 4 | 0], () => ['shut'], () => ['sound'], () => ['lose'], () => ['restore']];
    // every two things after one another, at three distances in time, with a walk on or not
    const each = [['down', 'w'], ['up', 'w'], ['away'], ['press'], ['hold', 0], ['hold', 1], ['release'], ['tap', 0], ['tap', 1], ['walk'], ['back'], ['list'], ['pick', 0], ['pick', 1], ['pick', 3], ['shut'], ['sound'], ['lose'], ['restore']];
    for (const start of [[], [['walk'], ['wait', 3000]], [['walk'], ['wait', 20000]], [['down', 'w'], ['wait', 900]], [['list'], ['pick', 3], ['wait', 2000]]]) for (const a of each) for (const b of each) for (const gap of all ? [0, 100, 300, 1500] : [one([0, 100, 300, 1500])]) yield { story: [...start, ...a[0] === 'pick' ? [['list']] : [], a, ['wait', gap], ...b[0] === 'pick' ? [['list']] : [], b, ['wait', 1500]] };
    // the sound is switched on while you look at no picture, or at the end of a walk through one, and then you go to another
    for (const way of [[['down', 'ArrowLeft'], ['wait', 900], ['up', 'ArrowLeft']], [['down', 's'], ['wait', 900], ['up', 's']], [['walk'], ['wait', 20000]]]) for (const n of [0, 1, 2, 3]) yield { story: [...way, ['sound'], ['wait', 900], ['list'], ['pick', n], ['wait', 1500]] };
    for (const bad of ['lazy0', 'picky1', 'plain2', 'inplain0']) for (const n of [0, 1, 2, 3]) for (const w of [0, 1]) if (bad !== 'lazy0') yield { bad, story: [['list'], ['pick', n], ['wait', 1500], ...w ? [['walk']] : [], ['wait', 900]] };
    for (let i = 0; i < (all ? 20000 : 1500); i++) yield { story: Array.from({ length: 3 + r() * 14 | 0 }, () => one(what)()), hand: r() < .2, ...r() < .1 ? { bad: 'picky1' } : {} };
  },
  check: use,
  simpler: (c) => [...c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })), ...c.bad ? [{ ...c, bad: null }] : [], ...c.hand ? [{ ...c, hand: false }] : [], ...c.story.flatMap(([e, n], i) => (typeof n === 'number' && n > 1 ? [{ ...c, story: c.story.map((q, j) => (j === i ? [e, n >> 1] : q)) }] : []))],
};
