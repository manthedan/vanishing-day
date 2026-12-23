// The sound button, on browsers that take their time to let a page be heard, or refuse: every order of clicks and answers there is, up to seven of them.
import { Page, settle } from '../museum.mjs';
import { toys } from '../toys.mjs';

// What every click and every answer leads to. yes and no answer the question that has waited longest (late: the newest one first). Only an answer to the question that is still open counts.
const NEXT = { off: { click: 'waking' }, waking: { click: 'off', yes: 'on', no: 'off' }, on: { click: 'off' } }, SAYS = { off: ['Sound off', 'Sound unavailable'], waking: ['Sound off', 'Sound unavailable'], on: ['Sound on'] };
const words = (n) => (n ? words(n - 1).flatMap((w) => ['click', 'yes', 'no'].map((e) => [...w, e])) : [[]]);
export async function press({ story, none = false, late = false, over }) {
  const p = await new Page({ ...toys(['plain']), over }).start(), b = p.thing('sound'); await p.until(() => p.thing('body').names.has('ready')); await p.pass(700); b.textContent = 'Sound off'; b.setAttribute('aria-pressed', false); p.asked = none ? 'none' : [];
  let is = 'off', open = null; const wrong = (law, what) => ({ law, what: `${law}: after ${story.join(', ')}${none ? ' without a loudspeaker' : ''}, ${what}` });
  const look = () => { const loud = p.audio[0]?.master.value ?? 0, on = b.attributes['aria-pressed'] === 'true', says = b.textContent; if (loud > 0 !== on || on !== (says === 'Sound on')) return wrong('the button says what you hear', `it plays at ${loud}, the button says ${says} and is ${on ? '' : 'not '}pressed`); };
  for (const e of story) {
    if (e === 'click') { p.click('sound'); is = none ? 'off' : NEXT[is].click; open = is === 'waking' ? p.asked.at(-1) : null; } else { const q = none ? null : late ? p.asked.pop() : p.asked.shift(); if (!q) continue; q[e](); if (q === open) { is = NEXT[is][e]; open = null; } }
    await settle(); await p.pass(50); const bad = look(); if (bad) return bad; if (!SAYS[is].includes(b.textContent)) return wrong('the last click counts', `it should be ${is}, and the button says ${b.textContent}`);
  }
  while (!none && p.asked.length) p.asked.shift().yes(); await p.pass(700); return look() ?? (p.errors[0] ? wrong('no error on the page', p.errors[0]) : null);
}
export default {
  says: 'the button says what you hear, and the last click counts, however long the browser takes to answer and whatever it says',
  *cases() { for (const how of [{}, { late: true }, { none: true }]) for (let n = 1; n <= (how.none ? 3 : 7); n++) for (const story of words(n)) if (story[0] === 'click') yield { story, ...how }; },
  check: press,
  simpler: (c) => c.story.map((_, i) => ({ ...c, story: c.story.filter((_, j) => j !== i) })).filter((c) => c.story[0] === 'click'),
};
