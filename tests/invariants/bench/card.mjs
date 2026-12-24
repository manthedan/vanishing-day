// One world and the graphics card: hung, given back, wanted again, broken, the card gone and back, at every step of being hung and in between, before the page itself gets its next turn. Nobody else is at work meanwhile.
import { Page, heldBy, settle, strays } from '../museum.mjs';
import { toys } from '../toys.mjs';

const TURNS = 24;                                                       // how many turns of waiting promises are looked into after every step: what a build does at its very end takes fewer
// Does something in the n-th turn of the promises that are waiting now.
const inTurn = (n, f) => { const go = () => (n-- ? Promise.resolve().then(go) : f()); go(); };
const lengths = new Map();
async function museum(kind, over) { const p = await new Page({ ...toys([kind]), over }).start(); await p.until(() => p.thing('body').names.has('ready')); p.S.frozen = true; await p.rest(); const w = [...p.worlds.values()][0]; w.free(); await settle(); return [p, w]; }
// story: [[what, how many steps after the one before, how many turns into that step], ...]
export async function live({ kind, story, over }) {
  const [p, w] = await museum(kind, over), asked = [], said = []; let want = 'off', breaks = false;
  const own = w.def.build; w.def.build = async (...a) => { await own?.(...a); if (breaks) { breaks = false; throw new Error('broken'); } };
  const DO = { build: () => { const q = { over: false }; asked.push(q); w.build().then((v) => { q.over = true; q.v = v; }, (e) => { q.over = true; q.e = e.message; }); }, free: () => w.free(), lose: () => { p.lose(); p.restore(); }, breaks: () => { breaks = true; } };
  const NEXT = { build: () => (p.card.lost || w.small.card !== p.card.cards ? 'off' : 'ready'), free: () => 'off', lose: () => 'off', breaks: () => want };      // what each leads to in the end. Nothing is hung on a card that has gone, nor on a new one before the page has put there what all share; and a build that breaks has failed, unless it was given up before
  const fault = (law, what) => ({ law, what: `${law}: ${what}` }), text = story.map(([e, n, k]) => `${n ? n + (k ? ` steps and ${k} turns` : ' steps') + ' later ' : k ? k + ' turns later ' : ''}${e}`).join(', ');
  for (const [what, steps, turns] of story) { for (let i = 1; i < steps; i++) await p.step(); const step = steps && p.step(); inTurn(turns, () => { want = NEXT[what](); DO[what](); said.push(what); }); await step; await settle(); }
  if (!(await p.rest())) return fault('what is under way comes to an end', text); if (said.length < story.length) return fault('what is under way comes to an end', 'the turns ran out');
  if (asked.some((q) => !q.over)) return fault('whoever asked for a world hears about it', `${text}: ${asked.filter((q) => !q.over).length} still wait`); if (w.building) return fault('what is under way comes to an end', `${text}: it is still being hung`);
  const failed = asked.some((q) => q.e), is = w.ready ? 'ready' : w.failed ? 'failed' : 'off', all = [...w.tex.map(([, t]) => t), ...Object.values(w.B).flatMap((b) => [b.b, b.a]), ...Object.values(w.P).map((q) => q.p)], held = [...heldBy(w)].filter((o) => !o.dead && o.card === p.card.cards), lost = strays(p);
  if (p.card.wrong.length || p.errors.length) return fault('no error, and nothing written into what isn\'t its own', `${text}: ${p.card.wrong[0] ?? p.errors[0]}`);
  if (is === 'ready' && (!all.length || all.some((o) => !o || o.dead || o.card !== p.card.cards))) return fault('a world that is ready has everything on the card', text); if (is !== 'ready' && held.length) return fault('a world that is not ready holds nothing on the card', `${text}: it is ${is}, and ${held.length} things are still there`);
  if (is !== want && !(is === 'failed' && failed)) return fault('the last word counts', `${text}: it is ${is} and should be ${want}`); if (lost.length) return fault('nothing is on the card that no world knows of', `${text}: ${lost.join(', ')}`);
  // And it can be hung again, whatever became of it.
  breaks = false; DO.build(); await p.rest(); return w.ready && !w.failed ? null : fault('it can always be hung again', `${text}: ${asked.at(-1).e ?? 'it is not'}`);
}
async function length(kind) { if (!lengths.has(kind)) { const [p, w] = await museum(kind); w.build(); let n = 0; while (!w.ready) { await p.step(); n++; } lengths.set(kind, n + 1); } return lengths.get(kind); }
export default {
  says: 'a world is on the graphics card, or it isn\'t, or it is on its way, never two of these: whatever is asked of it and whenever, the last word counts, everybody hears about it, and nothing stays behind',
  async *cases(r, all) {
    const one = (a) => a[r() * a.length | 0], E = ['build', 'free', 'lose'];
    for (const kind of ['picky', 'lazy', 'plain']) {
      const n = await length(kind);
      // once, in every turn after every step; and then something else, now, or a little later
      for (const broken of [false, true]) for (let i = 0; i <= n; i++) for (let k = 0; k < TURNS; k += all || i >= n - 1 ? 1 : 5) for (const e of E) for (const then of [null, ...E]) { const a = [...broken ? [['breaks', 0, 0]] : [], ['build', 0, 0], [e, i, k]]; if (!then) yield { kind, story: a }; else for (const [m, t] of all ? [[0, 0], [0, 1], [0, 7], [1, 0], [4, 3], [n, 0]] : [one([[0, 0], [0, 1], [0, 7]]), one([[1, 0], [4, 3], [n, 0]])]) yield { kind, story: [...a, [then, m, t]] }; }
      for (let i = 0; i < (all ? 20000 : 300); i++) yield { kind, story: Array.from({ length: 3 + r() * 6 | 0 }, () => [one([...E, 'build', 'breaks']), r() < .5 ? r() * 4 | 0 : r() * n | 0, r() * TURNS | 0]) };
    }
  },
  check: live,
  simpler: (c) => [...c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })), ...c.story.flatMap(([e, n, k], i) => [[e, 0, k], [e, n >> 1, k], [e, n - 1, k], [e, n, 0], [e, n, k - 1]].filter(([, a, b]) => a >= 0 && b >= 0 && a + b < n + k).map((q) => ({ ...c, story: c.story.map((o, j) => (j === i ? q : o)) })))],
};
