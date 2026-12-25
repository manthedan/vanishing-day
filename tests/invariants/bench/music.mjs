// Music where you are and nowhere else: turned on and off, in and out of worlds, with the page out of sight, a call that takes the loudspeaker, and pieces that can't be had. As on a phone, where nothing starts by itself.
import { Page, settle } from '../museum.mjs';
import { toys } from '../toys.mjs';
import { broken } from '../laws.mjs';

const piece = (n) => ({ who: 'who', title: `music for ${n}`, when: 'then', by: 'by', licence: 'free', from: 'https://from', why: 'why' }), PIECES = Object.fromEntries(['gallery', 'plain0', 'plain1', 'plain3', 'inplain0'].map((n) => [n, piece(n)])), PLACES = ['gallery', 'plain0', 'plain1', 'plain2', 'inplain0', 'plain3'];       // plain2 has none
// How it is meant, in seconds: who comes into a place hears its piece after LATEST at most, is rid of the last one after GONE, and has QUIET after the end of one before it comes again.
const LATEST = 14, GONE = 5, QUIET = [55, 65], LEFT = [0, 6];
const DO = {
  sound: (p) => { p.click('sound'); }, go: (p, n) => { const w = p.worlds.get(PLACES[n]); if (w) p.visitor.place(w, 0, w.D.ZC + 2, Math.PI, 0); else p.visitor.place(p.root, 0, 0, 0, 0); },
  hide: (p) => { p.asleep = p.document.hidden = true; p.document.fire('visibilitychange'); }, show: (p) => { p.asleep = p.document.hidden = false; p.document.fire('visibilitychange'); },
  call: (p) => { p.audio[0]?.suspend(); p.players[0]?.pause(); }, tap: (p) => { p.window.fire('pointerup'); }, key: (p, n) => { p.keyOf[n ? 'play' : 'pause']?.(); },
  lose: (p) => { p.gone = true; }, find: (p) => { p.gone = false; }, wait: () => {},
};
export async function listen({ story, tune = 100, over }) {
  const t = toys(['plain', 'plain', 'plain', 'plain'], ['plain']), base = t.files; t.files = (url) => (url.startsWith('music/') && p.gone ? null : base(url));
  const p = new Page({ ...t, over, tick: 250, programme: PIECES }); p.tune = tune; await p.start(); await p.until(() => p.thing('body').names.has('ready')); await p.rest();
  let here = 'gallery', since = p.now, clear = p.now, ended = -1e9, was = null, wasAt = 0, changed = p.now, found = 0, before = p.now, called = false; const left = new Map(), fault = (law, what) => ({ law, what: `${law}: ${what}`, page: p });
  const is = () => p.thing('sound').textContent === 'Turn sound off', el = () => p.players[0], heard = () => (el()?.what && !el().paused && p.audio[0].tune.value > 0 && p.audio[0].state === 'running' ? el().what : null);
  // clear: since when nothing has stood in the way of the music that belongs here.
  const look = () => {
    const b = broken(p); if (b) return fault(b.law, b.what); if (p.players.length > 1 || p.audio.length > 1) return fault('one loudspeaker and one player do for a visit', `${p.audio.length} and ${p.players.length}`);
    const a = p.audio[0], now = p.now, place = p.S.world.name, plays = heard(), s = (t) => ((now - t) / 1000).toFixed(1); if (place !== here) { here = place; since = clear = now; ended = -1e9; }
    if (!is() || p.document.hidden || called || p.gone) clear = now; if (!a) return null; if (a.state !== 'running') ended += now - before; before = now;                    // the quiet is counted on the clock of the loudspeaker
    if (!is() && a.tune.value > 0) return fault('off is off for the music too', `${el().what} at ${a.tune.value}`);
    if (p.document.hidden && !el().paused) return fault('nothing is played to a page nobody sees', el().what ?? 'silence'); if (plays && plays !== here && now - since > 700) return fault('music belongs to its place', `${plays} still plays ${s(since)} s after you came to ${here}`);
    if (el().what && el().what !== here && now - clear > GONE * 1000) return fault('music belongs to its place', `${el().what} is still there ${s(clear)} s after you came to ${here}`);
    if (el().what !== was) {
      if (was && here === was && is()) ended = now; else if (was) left.set(was, wasAt); was = el().what; changed = now;
      if (was) { const from = left.get(was), at = el().currentTime, on = from !== undefined && tune - from > 21; if (on ? at > from - LEFT[0] + .3 || at < Math.max(0, from - LEFT[1]) : at > .6 && !(tune - from > 19)) return fault('whoever comes back hears it go on', `${was} begins at ${at.toFixed(1)} s, and was left at ${from?.toFixed(1)}`); left.delete(was); const l = p.thing('tune'); if (!l.names.has('on') || !l.textContent.includes(PIECES[was].title)) return fault('the page says what begins to play', `${was}, and it says ${l.textContent}`); if (now - ended < QUIET[0] * 1000 && !p.turned) return fault('after its end there is quiet', `${was} comes again after ${s(ended)} s`); p.turned = false; }
    }
    if (was) wasAt = el().currentTime; if (PIECES[here] && !plays && now - Math.max(clear, found) > LATEST * 1000 && now - ended > QUIET[1] * 1000) return fault('every place has its music', `${s(clear)} s in ${here}, and none is heard`);
    if (p.S.world !== p.root && is() && !p.document.hidden && now - since > 700 && Math.abs(a.master.value - (el().what === here ? .21 : .42)) > 1e-9 && now - Math.max(clear, changed) > 700) return fault('the weather makes room for the music, and only then', `it is at ${a.master.value} with ${el().what} playing`);
    const held = [...p.held].filter((f) => f?.name?.startsWith('music/')).length; if (held > 4) return fault('only the last few pieces are kept', `${held} are held`); return null;
  };
  for (const [what, n = 0] of story) {
    if (what === 'show' !== p.document.hidden && ['show', 'hide'].includes(what) || p.document.hidden && !['show', 'wait', 'lose', 'find', 'key'].includes(what)) continue;
    if (what === 'sound' || what === 'key') { const on = is(); DO[what](p, n); await settle(); await p.pass(300); if (is() !== on) { p.turned = is(); if (is()) ended = -1e9; } } else { DO[what](p, n); await settle(); }
    if (what === 'call' && is()) called = true; if (['tap', 'show', 'sound', 'key'].includes(what)) called = false; if (what === 'show') since = clear = p.now; if (what === 'find') found = p.now + 20000;           // what couldn't be had is asked for again after a while
    for (const end = p.now + (what === 'wait' ? n * 1000 : 0); ;) { const b = look(); if (b) return b; if (p.now >= end || !(await p.step())) break; }
    if (!is() && p.audio[0]) { const from = p.now; if (what === 'wait' && n > 2 && (!el().paused || p.audio[0].state === 'running')) return fault('off is off for the music too', `the player is ${el().paused ? 'still' : 'at work'} and the loudspeaker ${p.audio[0].state}, ${p.now - from} ms later`); }
  }
  return p.errors[0] ? fault('no error on the page', p.errors[0]) : null;
}
export default {
  says: 'every place has its own music, and only there: it comes soon, goes when you go, goes on when you come back, leaves you alone after its end, and off, hidden or out of reach it is silent',
  *cases(r, all) {
    const one = (a) => a[r() * a.length | 0], each = [['go', 0], ['go', 1], ['go', 3], ['go', 4], ['sound'], ['hide'], ['call'], ['lose'], ['key', 0], ['wait', 104]], undo = { hide: ['show'], call: ['tap'], lose: ['find'], key: ['key', 1], sound: ['sound'] };
    for (const at of [0, 1, 4]) for (const a of each) for (const b of each) for (const gap of all ? [0, 1, 4, 30] : [one([0, 1, 4, 30])]) yield { story: [['go', at], ['sound'], ['wait', 20], a, ['wait', gap], b, ['wait', gap], ...undo[b[0]] ? [undo[b[0]]] : [], ['wait', gap], ...undo[a[0]] ? [undo[a[0]]] : [], ['wait', 40]] };
    yield { story: [['sound'], ['wait', 300]] }; yield { story: [['sound'], ...[0, 1, 2, 4, 5, 0, 1, 2].flatMap((n) => [['go', n], ['wait', 20]])] }; yield { story: [['go', 1], ['sound'], ['wait', 400], ['go', 2], ['wait', 30], ['go', 1], ['wait', 200]], tune: 60 };
    const what = [() => ['sound'], () => ['go', r() * 6 | 0], () => ['go', r() * 6 | 0], () => ['go', r() * 6 | 0], () => ['hide'], () => ['show'], () => ['show'], () => ['call'], () => ['tap'], () => ['tap'], () => ['lose'], () => ['find'], () => ['find'], () => ['key', r() * 2 | 0]], waits = [0, .3, 1, 2, 3, 5, 9, 20, 40, 110];
    for (let i = 0; i < (all ? 5000 : 400); i++) yield { tune: one([30, 100, 200]), story: [['sound'], ...Array.from({ length: 3 + r() * 9 | 0 }, () => [one(what)(), ['wait', one(waits)]]).flat(), ['show'], ['tap'], ['wait', 30]] };
  },
  check: listen,
  simpler: (c) => [...c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })), ...c.story.flatMap(([e, n], i) => (e === 'wait' && n > 1 ? [{ ...c, story: c.story.map((q, j) => (j === i ? [e, Math.round(n / 2)] : q)) }] : []))],
};
