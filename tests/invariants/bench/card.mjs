// One world and the graphics card: hung, given back, wanted again, broken, the card gone and back, at every step of being hung and in between, before the page itself gets its next turn. Nobody else is at work meanwhile.
import { Page, heldBy, settle, strays } from '../museum.mjs';
import { toys } from '../toys.mjs';

const TURNS = 24;                                                       // how many turns of waiting promises are looked into after every step: what a build does at its very end takes fewer
// Does something in the n-th turn of the promises that are waiting now.
const inTurn = (n, f) => { const go = () => (n-- ? Promise.resolve().then(go) : f()); go(); };
const lengths = new Map();
// fresh: nobody has asked for this world yet, so its files come and its strokes are laid while it is being hung. never: one of them that is never answered.
async function museum(kind, over, fresh, never, helper) { const t = toys([kind]); let still = false; const p = await new Page({ ...t, files: (url) => (still && url.endsWith(never) ? 'never' : t.files(url)), over, helper }).start(); await p.until(() => p.thing('body').names.has('ready')); p.S.frozen = true; await p.rest(); const w = [...p.worlds.values()][0]; w.free(); await settle(); if (fresh) { const n = new w.constructor(w.name, w.def); for (const k of ['learned', 'brought', 'loading', 'laid', 'here', 'files', 'on', 'read', 'all', 'scene', 'near', 'tab', 'canvasData', 'solidData', 'skyData', 'spriteData']) w[k] = n[k]; w.state = {}; still = !!never; } return [p, w]; }
// story: [[what, how many steps after the one before, how many turns into that step], ...]
export async function live({ kind, story, over, fresh, never, helper, hidden = false }) {
  const [p, w] = await museum(kind, over, fresh, never, helper), from = p.now; p.document.hidden = hidden; const asked = [], said = []; let want = 'off', breaks = false, when = 0;
  const own = w.def.build; w.def.build = async (...a) => { await own?.(...a); if (breaks) { breaks = false; throw new Error('broken'); } };
  const drop = () => { for (const q of asked) if (!q.over) q.dropped ??= p.now; };                     // nobody wants it any more
  const DO = { build: () => { const q = { over: false }; asked.push(q); w.build().then((v) => { q.over = true; q.v = v; q.at = when = p.now; }, (e) => { q.over = true; q.e = e.message; q.at = p.now; }); }, free: () => { drop(); w.free(); }, lose: () => { drop(); p.lose(); p.restore(); }, blink: () => { p.lose(); p.restore(0); }, breaks: () => { breaks = true; }, dead: () => p.become('dead'), mute: () => p.become('mute') };
  const NEXT = { build: () => (p.card.lost || w.small.card !== p.card.cards ? 'off' : 'ready'), free: () => 'off', lose: () => 'off', blink: () => 'off', breaks: () => want, dead: () => want, mute: () => want };      // what each leads to in the end. Nothing is hung on a card that has gone, nor on a new one before the page has put there what all share; and a build that breaks has failed, unless it was given up before
  const fault = (law, what) => ({ law, what: `${law}: ${what}` }), text = story.map(([e, n, k]) => `${n ? n + (k ? ` steps and ${k} turns` : ' steps') + ' later ' : k ? k + ' turns later ' : ''}${e}`).join(', ');
  for (const [what, steps, turns] of story) { for (let i = 1; i < steps; i++) await p.step(); const step = steps && p.step(); inTurn(turns, () => { want = NEXT[what](); DO[what](); said.push(what); }); await step; await settle(); }
  if (!(await p.rest(never ? 200000 : undefined))) return fault('what is under way comes to an end', text); if (said.length < story.length) return fault('what is under way comes to an end', 'the turns ran out');
  if (asked.some((q) => !q.over)) return fault('whoever asked for a world hears about it', `${text}: ${asked.filter((q) => !q.over).length} still wait`); if (w.building) return fault('what is under way comes to an end', `${text}: it is still being hung`);
  if (never) for (const q of asked) if (q.at - q.dropped > 5000) return fault('whoever asked for a world hears about it', `${text}: only ${(q.at - q.dropped) / 1000 | 0} seconds after it was given up`);      // not when the file that never comes is given up
  const failed = asked.some((q) => q.e), is = w.ready ? 'ready' : w.failed ? 'failed' : 'off', all = [...w.tex.map(([, t]) => t), ...Object.values(w.B).flatMap((b) => [b.b, b.a]), ...Object.values(w.P).map((q) => q.p)], held = [...heldBy(w)].filter((o) => !o.dead && o.card === p.card.cards), lost = strays(p);
  if (p.card.wrong.length || p.errors.length) return fault('no error, and nothing written into what isn\'t its own', `${text}: ${p.card.wrong[0] ?? p.errors[0]}`);
  if (is === 'ready' && (!all.length || all.some((o) => !o || o.dead || o.card !== p.card.cards))) return fault('a world that is ready has everything on the card', text); if (is !== 'ready' && held.length) return fault('a world that is not ready holds nothing on the card', `${text}: it is ${is}, and ${held.length} things are still there`);
  if (is !== want && !(is === 'failed' && failed)) return fault('the last word counts', `${text}: it is ${is} and should be ${want}`); if (lost.length) return fault('nothing is on the card that no world knows of', `${text}: ${lost.join(', ')}`);
  if (hidden && when - from > 9000) return fault('in a tab that nobody looks at a world gets ready all the same', `${text}: only after ${(when - from) / 1000 | 0} seconds`);      // timers come once a second there
  if (never) return null;
  // And it can be hung again, whatever became of it.
  breaks = false; DO.build(); await p.rest(); return w.ready && !w.failed ? null : fault('it can always be hung again', `${text}: ${asked.at(-1).e ?? 'it is not'}`);
}
async function length(kind, fresh) { const key = kind + !!fresh; if (!lengths.has(key)) { const [p, w] = await museum(kind, undefined, fresh); w.build(); let n = 0; while (!w.ready) { await p.step(); n++; } lengths.set(key, n + 1); } return lengths.get(key); }
export default {
  says: 'a world is on the graphics card, or it isn\'t, or it is on its way, never two of these: whatever is asked of it and whenever, the last word counts, everybody hears about it, and nothing stays behind',
  async *cases(r, all) {
    const one = (a) => a[r() * a.length | 0], E = ['build', 'free', 'lose'];
    for (const fresh of [false, true]) for (const kind of ['picky', 'lazy', 'plain']) {
      const n = await length(kind, fresh);
      // once, in every turn after every step; and then something else, now, or a little later
      for (const broken of fresh && !all ? [false] : [false, true]) for (let i = 0; i <= n; i++) for (let k = 0; k < TURNS; k += all || i >= n - 2 ? 1 : fresh ? 23 : 5) for (const e of [...E, 'blink']) for (const then of e === 'blink' ? [null, 'build'] : [null, ...E]) { const a = [...broken ? [['breaks', 0, 0]] : [], ['build', 0, 0], [e, i, k]]; if (!then) yield { kind, fresh, story: a }; else for (const [m, t] of all ? [[0, 0], [0, 1], [0, 7], [1, 0], [4, 3], [n, 0]] : [one([[0, 0], [0, 1], [0, 7]]), one([[1, 0], [4, 3], [n, 0]])]) yield { kind, fresh, story: [...a, [then, m, t]] }; }
      for (let i = 0; i < (all ? 20000 : 300); i++) yield { kind, fresh, story: Array.from({ length: 3 + r() * 6 | 0 }, () => [one([...E, 'build', 'blink', 'breaks', ...i % 9 ? [] : ['dead', 'mute']]), r() < .5 ? r() * 4 | 0 : r() * n | 0, r() * TURNS | 0]) };
      // a file that never comes holds up nobody who has gone, nor a new card
      if (fresh) for (const never of ['painting.jpg', 'scene.json', 'canvas.bin.json', 'world.js']) for (const e of ['free', 'lose']) for (const i of [0, 1, 4, 9, n]) yield { kind, fresh, never, story: [['build', 0, 0], [e, i, 0], ['build', 1, 0], [e, i, 3]] };
      for (const e of [null, 'free', 'lose']) yield { kind, fresh, hidden: true, story: [['build', 0, 0], ...e ? [[e, n >> 1, 0], ['build', 3, 0]] : []] };
      // and without its helper, or when that goes on the way, the page unpacks its pictures itself
      for (const helper of ['refused', 'dumb']) for (const e of [null, 'free', 'lose']) for (const i of e ? [1, n >> 1, n - 1] : [0]) yield { kind, fresh, helper, story: [['build', 0, 0], ...e ? [[e, i, 0]] : []] };
      for (const how of ['dead', 'mute']) for (let i = 0; i <= n; i++) for (const e of [null, 'free', 'lose']) yield { kind, fresh, story: [['build', 0, 0], [how, i, 0], ...e ? [[e, 1 + (r() * 9 | 0), 0]] : []] };
    }
  },
  check: live,
  simpler: (c) => [...c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })), ...c.story.flatMap(([e, n, k], i) => [[e, 0, k], [e, n >> 1, k], [e, n - 1, k], [e, n, 0], [e, n, k - 1]].filter(([, a, b]) => a >= 0 && b >= 0 && a + b < n + k).map((q) => ({ ...c, story: c.story.map((o, j) => (j === i ? q : o)) })))],
};
