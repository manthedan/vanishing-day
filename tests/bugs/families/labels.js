// Bug 16: an empty credit line, a quotation nobody could find, a picture given to another painter.
import { p, probe, root } from '../kit.js';

const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' '), family = (who) => fold(who).split(' ').at(-1), text = (s) => typeof s === 'string' && s.trim() === s && s.length > 3;
const painters = () => new Map([...p.worlds.values()].map((w) => [family(w.def.about?.who ?? '?'), w.def.about?.who]));
const get = async (u) => { const r = await fetch(u); return r.ok ? r.text() : null; };
export default {
  says: 'every picture has a painter, title, date and credit; the label, the list and the credits say the same, and the notes and the first line of world.js agree',
  async check(w) {
    const a = w.def.about, wrong = []; if (!a) return { what: 'no label at all: `about` is missing' };
    for (const k of ['who', 'title', 'when', 'credit']) if (!text(a[k])) wrong.push(`\`about.${k}\` is ${JSON.stringify(a[k])}`); if (!Array.isArray(a.lines) || !a.lines.some(text) || a.lines.some((l) => typeof l !== 'string')) wrong.push(`\`about.lines\` is ${JSON.stringify(a.lines)}`); if (wrong.length) return { what: wrong.join('\n') };
    const head = (await get(`/${w.base}world.js`)).split('\n')[0], notes = await get(`/_notes/${w.name}/NOTES.md`), all = notes && fold(notes), said = [a.title, ...a.lines, a.credit].join(' '), names = painters(), me = family(a.who);
    // The painter: the same in world.js, in the first lines of the notes and on the label; and any other painter of this museum named on the label is there for a reason the notes know.
    if (!fold(head).startsWith('// ' + fold(a.who))) wrong.push(`the label says ${a.who}, world.js begins "${head.slice(0, 80)}"`);
    if (notes) { const top = all.slice(0, 500); if (!top.includes(me)) wrong.push(`the label says ${a.who}, NOTES.md begins "${notes.slice(0, 90).replaceAll('\n', ' ')}"`); }
    for (const [n, who] of names) if (n !== me && fold(said).split(/[^a-z-]+/).includes(n) && !(all ?? '').includes(n)) wrong.push(`the label speaks of ${who}, but the notes on this picture don't`);
    // The title and the year, too.
    const words = fold(a.title).split(/[^a-z]+/).filter((x) => x.length > 3), source = fold(head) + ' ' + (all ?? ''), missing = words.filter((x) => !source.includes(x)); if (missing.length > words.length / 3) wrong.push(`the title "${a.title}" is not in the notes or in world.js (${missing.join(', ')})`);
    if (all) for (const y of a.when.match(/\b1\d{3}\b/g) ?? []) if (!all.includes(y)) wrong.push(`the label says ${y}, the notes never do`);
    // What stands between quotation marks must be written down in the notes, with where it comes from.
    for (const [, q] of [...a.lines.join(' ').matchAll(/[“"]([^”"]{4,})[”"]/g)]) if (!(all ?? '').includes(fold(q))) wrong.push(`the label quotes "${q}", which is not in the notes`);
    // What the visitor gets to read. A long title may stand in two lines.
    const written = (t) => probe.words.has(t) || t === a.title && [...probe.words].some((p) => t.startsWith(p + ' ') && probe.words.has(t.slice(p.length + 1)));
    if (w.parent === root) for (const t of [a.who, a.title, a.when, ...a.lines.filter(Boolean)]) if (!written(t)) wrong.push(`not written on the wall: "${t}"`);
    const button = [...document.querySelectorAll('#pictures button')].filter((b) => b.querySelector('span').textContent === a.title); if (button.length !== 1 || !button[0].querySelector('small').textContent.startsWith(a.who)) wrong.push('the list of pictures has no line with this title and painter');
    if (![...document.querySelectorAll('#credits p')].some((q) => q.textContent === `${a.title} ${a.credit}`)) wrong.push('its credit is not among the credits');
    return wrong.length ? { what: wrong.join('\n') } : null;
  },
};
