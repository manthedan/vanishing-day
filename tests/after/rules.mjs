#!/usr/bin/env node
// The rules of after hours, without anything to look at: can every puzzle be solved from wherever somebody has got themselves, does nothing but the answer solve it, and is every clue there that it needs?
//   node tests/after/rules.mjs [--seed N]
import path from 'node:path';
const WEB = path.join(import.meta.dirname, '../../web/after/'), { Dial, Rounds, Wood, Stars, Still, laid, beside, along } = await import(WEB + 'logic.js'), words = await import(WEB + 'words.js');
const { ORDER, TOUCHES, LABELS, PAGES, LEAVES, PLAIN, SAID, ENDINGS, RED_WORDS } = words, TAU = 2 * Math.PI, at = process.argv.indexOf('--seed'), seed = at > 0 ? +process.argv[at + 1] : 1;
const random = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
let tried = 0, bad = 0; const law = (name, cases, check) => { const t = performance.now(); let n = 0; for (let i = 0; i < cases; i++) { n++; let what; try { what = check(random(seed * 100003 + i * 7919 + name.length), i); } catch (e) { what = e.stack; } if (what) { bad++; console.log(`FAIL ${name}, case ${i}: ${what}`); break; } } tried += n; if (n === cases) console.log(`ok   ${name.padEnd(66)} ${String(n).padStart(5)} tried ${((performance.now() - t) / 1000).toFixed(1).padStart(5)} s`); };

// ---------- the stacks ----------
const { readFileSync } = await import('node:fs'), clues = readFileSync(WEB + 'clues.js', 'utf8'), CODE = JSON.parse(clues.match(/CODE = (\[\[.*?\]\])/)[1]), TIMES = +clues.match(/TIMES = (\d+)/)[1], SEVEN = JSON.parse(clues.match(/SEVEN = (\[\[.*?\]\])/)[1].replace(/-?\./g, (m) => (m === '.' ? '0.' : '-0.')));
const DT = 1 / 30, seasonAt = (a) => { a = ((a % TAU) + TAU) % TAU; return Math.round(a / (TAU / 4)) % 4; };      // four lights, a quarter of the way round each
// Somebody walking round: v radians a second, for a while, with a hand that isn't steady.
const stroll = (d, me, v, secs, r) => { const out = []; for (let t = 0; t < secs; t += DT) { me.a += (v + (r() - .5) * .05) * DT; const w = d.step(me.a, seasonAt(me.a), DT); if (w) out.push(w); } return out; };
// Someone who has read the code: goes the way it says until the light is right, then turns, and stands still at the last.
const crack = (d, me, r, code = CODE) => { let out = []; code.forEach(([way, want], i) => { const v = way * (.15 + .25 * r()); let gone = 0; for (let t = 0; t < 90 && !(seasonAt(me.a) === want && gone > .7); t += DT) { gone += Math.abs(v) * DT; out.push(...stroll(d, me, v, DT, r)); } if (r() < .5) out.push(...stroll(d, me, 0, 2 * r(), () => .5)); if (i === code.length - 1) out.push(...stroll(d, me, 0, 3, () => .5)); }); return out; };
law('the stacks open to whoever knows the number, whatever they did before', 2000, (r) => { const d = new Dial(CODE), me = { a: r() * 9 - 4 }; for (let i = 0; i < r() * 12; i++) stroll(d, me, (r() - .5) * .8, r() * 5, r); if (d.n >= CODE.length) return null; let out = crack(d, me, r); if (!out.includes('open')) out = crack(d, me, r); return out.includes('open') ? null : `heard ${out}`; });
law('and to no other number', 1500, (r) => { const other = CODE.map(() => [r() < .5 ? -1 : 1, r() * 4 | 0]); for (let i = 1; i < 3; i++) other[i][0] = -other[i - 1][0]; if (other.every(([w, s], i) => w === CODE[i][0] && s === CODE[i][1])) return null; const d = new Dial(CODE), me = { a: r() * 6 }, out = crack(d, me, r, other); return out.includes('open') ? `opened to ${JSON.stringify(other)}` : null; });
law('standing about never shuts them again', 400, (r) => { const d = new Dial(CODE), me = { a: 0 }; for (let i = 0; i < 30; i++) { const out = [...stroll(d, me, (i % 2 ? 1 : 1) * .3, .3 + r(), r), ...stroll(d, me, 0, 3 * r(), () => .5)]; if (out.includes('slip')) return 'a slip without a turn'; } return null; });

// ---------- the church ----------
law('the church opens after three rounds, after any wandering before them', 2000, (r) => { const d = new Rounds(TIMES); let a = r() * 6, open = false; const go = (v, n) => { for (let i = 0; i < n; i++) { a += v; open ||= d.step(a, r() > .001) === 'open'; } }; for (let i = 0; i < r() * 9; i++) go((r() - .55) * .1, 60); go(.05, Math.ceil(TAU * (TIMES + 1.05) / .05)); return open && d.n === TIMES ? null : `after them it stands at ${d.n}`; });
law('and not the other way round, nor for pacing up and down', 800, (r) => { const d = new Rounds(TIMES); let a = 0; for (let i = 0; i < 3000; i++) { a += i % 400 < 200 ? .02 : -.02 - .01 * r(); if (d.step(a) === 'open') return 'opened'; } return null; });

// ---------- the wood ----------
law('the wood is gold after five right ones, however wrong it went before', 1500, (r) => {
  const w = new Wood(r, ['a', 'b', 'c']); let n = 0; const stretch = (right) => { const way = r() * TAU; let back = false; for (let i = 0; i < 4000; i++) { if (w.odd && right) back = true; if (!w.odd && !right && w.way && Math.hypot(w.x, w.z) > 9) back = true; const a = way + (back ? Math.PI : 0) + (r() - .5) * .3, out = w.step(.2 * Math.sin(a), .2 * Math.cos(a)); if (out) return out; } return 'never ends'; };
  for (let i = 0; i < r() * 14 && w.n < 5; i++) stretch(r() < .6); for (n = 0; w.n < 5 && n < 6; n++) { const out = stretch(true); if (!['gold', 'open'].includes(out)) return `did it right and heard ${out}`; } return w.n === 5 ? null : 'not five after five right ones';
});
law('there is never more than three of a kind in a row', 300, (r) => { const w = new Wood(r, ['a', 'b']); let was = null, run = 0; for (let i = 0; i < 60; i++) { w.n = 0; w.start(); w.step(3, 0); const odd = !!w.odd; run = odd === was ? run + 1 : 1; was = odd; if (run > 3) return `${run} in a row`; } return null; });

// ---------- the ice ----------
const ICE = SEVEN.map(([u, v]) => [14 + u * 8.5, 68.5 + (1 - v) * 21]), off = ([x0, z0], [x1, z1], [u, v]) => { const dx = x1 - x0, dz = z1 - z0, t = Math.min(1, Math.max(0, ((u - x0) * dx + (v - z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(x0 + dx * t - u, z0 + dz * t - v); };
law('no two stars lie so close that one foot could touch both', 1, () => { for (let i = 0; i < 7; i++) for (let j = 0; j < i; j++) if (Math.hypot(ICE[i][0] - ICE[j][0], ICE[i][1] - ICE[j][1]) < 3) return `${i + 1} and ${j + 1}`; return null; });
law('seven steps in their order light them all, whatever was trodden on before', 1000, (r) => { const s = new Stars(ICE); for (let i = 0; i < r() * 20; i++) { s.step(...ICE[r() * 7 | 0]); s.step(0, 0); } if (s.n === 7) return null; s.step(0, 0); let out = null; for (const p of ICE) { out = s.step(...p); s.step(0, 0); } return out === 'open' ? null : `ended with ${out}`; });
law('and only in that order', 600, (r) => { const s = new Stars(ICE), some = [...ICE.keys()].sort(() => r() - .5); if (some.every((v, i) => v === i)) return null; let out = null; for (const i of some) { out = s.step(...ICE[i]); s.step(0, 0); } return out === 'open' ? `opened to ${some}` : null; });

// ---------- the canvas, the moon, the lake ----------
law('the canvas takes the nine in one order', 2000, (r, i) => { const on = [...ORDER]; if (i) on.sort(() => r() - .5); const same = on.every((k, j) => k === ORDER[j]); if (laid(on, ORDER) !== (same ? 'right' : 'wrong')) return on.join(); return laid(on.slice(0, 8), ORDER) === 'more' ? null : 'eight are enough'; });
law('beside and along the road are metres', 500, (r) => { const az = r() * 6, from = [r() * 9, r() * 9], a = r() * 50, b = (r() - .5) * 9, x = from[0] + a * Math.sin(az) + b * Math.cos(az), z = from[1] + a * Math.cos(az) - b * Math.sin(az); return Math.abs(along(from, az, x, z) - a) < 1e-9 && Math.abs(beside(from, az, x, z) - b) < 1e-9 ? null : 'not so'; });
law('whoever stands still is still; a step undoes it', 200, (r) => { const s = new Still(); for (let i = 0; i < 100; i++) s.step(1, 2, DT); if (s.t < 3) return 'not still after three seconds'; s.step(1.05, 2, DT); return s.t === 0 ? null : 'a step was not heard'; });

// ---------- the words ----------
law('every touch has a name, a colour, a painter who made it, a hint in plain words', 1, () => { for (const id of ORDER) { const t = TOUCHES[id]; if (!t.name || t.colour.length !== 3 || !t.got || !(LABELS[t.from] || t.from === 'church') || !PLAIN[id]) return id; } return ORDER.length === 9 && LEAVES.length === SAID.leaf.length ? null : 'nine touches, four leaves'; });
law('what was scribbled over the labels fits on them', 1, () => { for (const [k, { lines }] of Object.entries(LABELS)) { if (lines.length > 6) return `${k}: ${lines.length} lines`; for (const l of lines) if (l.length > 54) return `${k}: “${l}” is ${l.length} long`; } return null; });
law('the number in the code is the number on the lawn is the number in the words', 1, () => (TIMES === 3 && SAID.round.length === TIMES && /three times/.test(PLAIN.door) && SAID.click.length === CODE.length && SAID.wood.length === 5 && SEVEN.length === 7 ? null : 'they differ'));
law('every page of the daybook can be reached', 1, () => { for (const p of PAGES) if ((p.has ?? 0) > 9 || (p.when && !SAID[p.when])) return p.title; return ['ours', 'theirs', 'free'].every((k) => ENDINGS[k].title && ENDINGS[k].text.length > 2) && RED_WORDS.length === 4 ? null : 'three endings'; });
console.log(`\n${bad ? `${bad} broken` : 'all hold'}, ${tried} cases`); process.exit(bad ? 1 : 0);
