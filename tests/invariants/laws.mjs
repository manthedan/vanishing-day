// What must hold in the museum at any moment, and once it has come to rest. Each law says what is wrong, or nothing.
import { heldBy, strays } from './museum.mjs';

const here = (p) => p.worlds && !p.card.lost;
// Who has only opened the page still stands where it put them, to a hair. The pictures beside them, which they don't see, may wait until they move.
const still = (p) => { const { S } = p, first = p.root.kids[0]; if (S.world !== p.root || S.tour || !first) return null; const [, x, z] = p.visitor.front(first, 4.1); return S.x === x + .7 && S.z === z && S.yaw === -.075 && S.pitch === -.02 ? first : null; };
// After every single step.
export const always = {
  'no error on the page': (p) => p.errors[0],
  'no frame uses what was given back or belongs to an earlier card, and no build writes into what isn\'t its own': (p) => p.card.wrong[0],
  'a world that is ready has everything on the card': (p) => { if (!here(p)) return; for (const w of p.worlds.values()) if (w.ready && w.hung) for (const o of [...w.tex.map((t) => t?.[1]), ...Object.values(w.B).flatMap((b) => [b?.b, b?.a]), ...Object.values(w.P).map((q) => q?.p)]) if (o === undefined || o && (o.dead || o.card !== p.card.cards)) return `${w.name} is ready, but something of it is ${o ? 'gone' : 'missing'}`; },
  'no more worlds on the card than the budget and one': (p) => { if (!p.worlds) return; const n = [...p.worlds.values()].filter((w) => w.ready).length, most = (p.hand ? 3 : 5) + 1; if (n > most) return `${n} worlds are ready, at most ${most}`; },
};
// Once nothing is under way any more, with the graphics card there.
export const atRest = {
  'the world you stand in is ready': (p) => { const w = p.S.world; if (!w.ready) return `you stand in ${w.name}, which isn't ready`; },
  // openness is what the drawing itself goes by: above .021 a picture shows its depth, if it can.
  'every picture that stands open before you is ready': (p) => { const { S } = p, { inward } = p.gljs, first = still(p); for (const c of S.world.kids) { if (c.failed || !c.hung || first && c !== first) continue; const at = inward(c.pose, [S.x, 0, S.z]); if (at[2] < 3.2 && Math.abs(Math.hypot(at[0], at[2] - 3.2)) < 6 && p.engine.openness(at, c.D.hung) > .021 && !c.ready) return `${c.name} should be open, seen from (${S.x.toFixed(1)}, ${S.z.toFixed(1)})`; } },
  'the world outside the one you stand in is ready': (p) => { const w = p.S.world.parent; if (w && !w.ready && !w.failed) return `${w.name}, round ${p.S.world.name}, isn't ready`; },
  'every picture hangs': (p) => { for (const w of p.worlds.values()) if (!w.hung) return `${w.name} doesn't hang`; },
  'no world is given up that could be had': (p) => { if (!p.broken) for (const w of p.worlds.values()) if (w.failed) return `${w.name} was given up: ${w.failed.message ?? ''}`; },
  'a world that is not ready holds nothing on the card': (p) => { for (const w of p.worlds.values()) if (!w.ready) for (const o of heldBy(w)) if (!o.dead && o.card === p.card.cards) return `${w.name} isn't ready and still holds a ${o.kind}`; },
  'nothing is on the card that no world knows of': (p) => { const s = strays(p); if (s.length) return s.join(', '); },
  'the picture is shown and nothing asks to wait': (p) => { if (!p.thing('note').hidden) return `the page says: ${p.thing('note').textContent}`; if (!p.thing('loading').hidden) return 'the page says it is still loading'; if (p.view.names.has('blink')) return 'the picture is hidden'; },
};
// The page goes on drawing.
export async function alive(p) { const n = p.scene.frame; await p.pass(400); if (!(p.scene.frame > n)) return 'the page no longer draws'; }
export function broken(p) { for (const [law, f] of Object.entries(always)) { const what = f(p); if (what) return { law, what }; } return null; }
export function brokenAtRest(p) { for (const [law, f] of Object.entries(atRest)) { const what = f(p); if (what) return { law, what }; } return null; }
