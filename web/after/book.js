// The daybook as a page, and what the game puts on the page: one line of text, a mark in the middle, the tray before the canvas.
import { TOUCHES, ORDER, RED, PAGES, LEAVES, PLAIN, ENDINGS } from './words.js';
import { pictures } from '../museum.js';
import { sign, red, leaf } from './signs.js';
import { arrows, dotSign, dance, iceMap } from './clues.js';

export const page = `
#aside { position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%); width: max-content; max-width: min(46ch, calc(100vw - 32px)); margin: 0; padding: 10px 16px; background: var(--shade); border-radius: 3px; font-size: 18px; font-style: italic; text-align: center; pointer-events: none; opacity: 0; transition: opacity .5s; z-index: 2; }
#aside.on { opacity: 1; }
#mark { position: fixed; left: 50%; top: 50%; width: 5px; height: 5px; margin: -2.5px 0 0 -2.5px; border-radius: 50%; background: rgba(247, 242, 228, .5); box-shadow: 0 0 2px rgba(0, 0, 0, .6); pointer-events: none; opacity: 0; transition: width .15s, height .15s, margin .15s, opacity .3s; }
.after.locked #mark { opacity: 1; } #mark.on { width: 22px; height: 22px; margin: -11px 0 0 -11px; background: none; border: 2px solid var(--ink); opacity: 1; } .touring #mark { display: none; }
.after #walk, .after .hint { display: none !important; } #daybook.new { border-color: var(--wheat); color: var(--wheat); }
#tray { position: fixed; left: 50%; bottom: 74px; transform: translateX(-50%); display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; width: max-content; max-width: min(720px, calc(100vw - 24px)); padding: 12px 14px; background: var(--shade); border-radius: 4px; z-index: 1; }
#tray p { margin: 0; width: 100%; text-align: center; color: var(--ink-soft); font-size: 15px; } #tray button { display: flex; align-items: center; gap: 8px; padding: 5px 12px 5px 6px; } #tray canvas { width: 32px; height: 32px; border-radius: 2px; }
body:not(.after) #aside { bottom: 158px; } #tray:not([hidden]) ~ #aside { bottom: 226px; }
#fade { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px; background: #14121a; opacity: 0; transition: opacity 1.2s; z-index: 5; overflow: auto; } #fade.on { opacity: 1; } #fade div { max-width: 52ch; font-size: 19px; line-height: 1.55; } #fade h2 { margin: 0 0 20px; font-size: 30px; font-weight: 600; } #fade p { margin: 0 0 16px; } #fade button { margin-top: 14px; }
#book { width: min(760px, calc(100vw - 24px)); padding: 0; background: #efe6cf; color: #33291d; font-size: 17px; line-height: 1.5; } #book .in { padding: 26px clamp(18px, 5vw, 46px) 34px; } #book h2 { font-size: 25px; } #book h3 { margin: 28px 0 6px; font-size: 19px; font-weight: 600; } #book .in > p, #book section p { margin: 0 0 10px; max-width: 62ch; }
#book button { color: #33291d; background: none; border-color: #b5a582; } #book button:hover { border-color: #33291d; } #book section { border-top: 1px solid #d2c4a0; margin-top: 26px; padding-top: 4px; }
#book .pocket { display: flex; flex-wrap: wrap; gap: 8px 18px; margin: 12px 0 0; padding: 0; list-style: none; } #book .pocket li { display: flex; align-items: center; gap: 8px; font-size: 16px; } #book .pocket canvas { width: 40px; height: 40px; }
#book .loose { margin: 16px 0; padding: 12px 18px 8px; background: #f8f2e2; box-shadow: 0 1px 4px rgba(60, 40, 10, .3); transform: rotate(-.5deg); } #book .loose:nth-of-type(even) { transform: rotate(.6deg); } #book .loose h3 { margin-top: 4px; }
#book figure { display: inline-block; margin: 12px 18px 6px 0; vertical-align: top; } #book figure canvas { display: block; width: 100%; max-width: 100%; } #book figcaption { margin-top: 6px; font-size: 15px; font-style: italic; color: #6b5a3c; }
#book .plain { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0; } #book .plain button { padding: 5px 12px; min-height: 36px; font-size: 15px; } #book .foot2 { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 26px; } #lights { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 24px 0 0; padding: 14px 16px; background: #e8dfc8; border-radius: 3px; font-size: 16px; } #lights button { color: #2a261f; background: none; border-color: #9c8f73; } #lights button:hover { border-color: #2a261f; }
@media (max-width: 560px) { #aside { font-size: 16px; bottom: 76px; } #tray { bottom: 72px; } #tray button { font-size: 14px; } }
@media (pointer: coarse) { #aside, body:not(.after) #aside, #tray:not([hidden]) ~ #aside { bottom: auto; top: 18px; } #tray { bottom: auto; top: 114px; } }`;

export const patch = (g, w, h, paint) => { const c = g.el('canvas', { width: w, height: h }); paint(c.getContext('2d'), w, h); return c; };
export const swatch = (g, id, s = 96) => patch(g, s, s, (x) => { leaf(x, s, s, [226, 216, 190], id.length); if (id === 'red') red(x, s / 2, s / 2, s * .36); else sign(x, id, s / 2, s / 2, s * .4); });
const CLUES = {
  rockets: [560, 170, arrows, 'Over the river, again and again.'], sign: [300, 300, dotSign, 'What the trees write, seen from the other bank.'],
  stars: [420, 300, iceMap, 'The seven, in the order in which they come out. As they stand in the sky.'], border: [420, 540, dance, 'The border on the far bank.'],
};
export function book(g) {
  const { save: s, el, dialog: D } = g, n = s.has.length, here = PAGES.filter((p) => (p.when ? s.seen[p.when] : n >= (p.has ?? 0))), box = el('div', { className: 'in' });
  const shut = el('button', { type: 'button', textContent: 'Close', onclick: () => D.close() }); box.append(el('div', { className: 'top' }, el('h2', { textContent: 'Daybook' }), shut));
  const pocket = el('section', {}, el('h3', { textContent: n || s.red === 'mine' || s.box === 'mine' || s.letter === 'mine' ? 'In your pocket' : 'Your pocket is empty' })), list = el('ul', { className: 'pocket' });
  for (const id of s.has) list.append(el('li', {}, swatch(g, id), TOUCHES[id].name)); if (s.red === 'mine') list.append(el('li', {}, swatch(g, 'red'), RED.name)); if (s.red === 'lamp') list.append(el('li', {}, swatch(g, 'red'), 'The red (it hangs on the lantern, in the rain)')); if (s.box === 'mine') list.append(el('li', { textContent: 'A box, nailed shut' })); if (s.letter === 'mine') list.append(el('li', { textContent: 'The letter r' })); if (list.children.length) pocket.append(list); if (n < 9) pocket.append(el('p', { textContent: `${n} of nine touches.` })); 
  for (const p of here) box.append(el('h3', { textContent: p.title }), ...p.text.map((t) => el('p', { textContent: t })));
  const loose = LEAVES.filter((l) => s.leaves.includes(l.id)); if (loose.length) box.append(el('section', {}, ...loose.map((l) => el('div', { className: 'loose' }, el('h3', { textContent: l.title }), ...l.text.map((t) => el('p', { textContent: t }))))));
  const seen = Object.keys(CLUES).filter((k) => s.seen[k]); if (seen.length || s.seen.first) { const c = el('section', {}, el('h3', { textContent: 'In your own hand' })); if (s.seen.first) c.append(el('p', { textContent: 'In the garden there is a spot where the whole picture falls into place. Look from where they looked.' })); for (const k of seen) { const [w, h, paint, text] = CLUES[k]; const f = el('figure', {}, patch(g, w * 2, h * 2, paint), el('figcaption', { textContent: text })); f.style.width = `min(${w * .75}px, 100%)`; c.append(f); } box.append(c); }
  box.append(pocket, plain(g)); if (s.ends.length) box.append(el('section', {}, el('h3', { textContent: 'How it has ended' }), ...s.ends.map((e) => el('p', { textContent: ENDINGS[e].title + '. ' + ENDINGS[e].after })), ...(s.ends.length < 3 ? [el('p', { textContent: 'There are three places for a letter.' })] : [])));
  let sure = 0; const wipe = el('button', { type: 'button', textContent: 'Wipe it all off and start again', onclick: () => { if (sure++) g.restart(); else wipe.textContent = 'Really? Everything you have found goes back.'; } }); box.append(el('div', { className: 'foot2' }, el('button', { type: 'button', textContent: 'Open the museum again', onclick: () => g.day() }), wipe));
  D.replaceChildren(box); if (!D.open) D.showModal(); D.scrollTop = 0; if (!s.read) { s.read = 1; g.put(); } s.read = here.length + loose.length; g.put();
}
// Whoever is stuck may ask him outright, one thing at a time.
function plain(g) {
  const { save: s, el } = g, open = ORDER.filter((k) => !s.has.includes(k)), more = [...(open.length ? [] : s.open ? [] : ['order']), ...(!open.length && s.red !== 'mine' && !s.open ? ['red'] : []), ...(s.open && s.letter === 'bird' ? ['letter'] : [])], said = el('div', { ariaLive: 'polite' }), show = (k) => said.append(el('p', { textContent: PLAIN[k] }));
  const name = (k) => TOUCHES[k] ? pictures[TOUCHES[k].from].about.title.replace(/ \(.*| in Black.*/, '') : { order: 'The order', red: 'The red', letter: 'The letter' }[k], ask = [...open, ...more]; if (!ask.length) return '';
  for (const k of ask) if (s.asked.includes(k)) show(k);
  const row = el('div', { className: 'plain' }, ...ask.filter((k) => !s.asked.includes(k)).map((k) => el('button', { type: 'button', textContent: name(k), onclick: (e) => { s.asked.push(k); g.put(); e.target.remove(); show(k); } })));
  return el('details', { open: s.asked.length > 0 && ask.some((k) => s.asked.includes(k)) }, el('summary', { textContent: 'Ask the Varnisher plainly' }), el('p', { textContent: 'He will tell you what to do, and then you cannot find it out any more.' }), row, said);
}
