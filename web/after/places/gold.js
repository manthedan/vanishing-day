// Klimt's wood has no far side. On, as long as there is nothing but birches; back, when something stands there that he never let in.
import { random } from '../../engine/gl.js';
import { wrap, TREE } from '../../worlds/birches/wood.js';
import { Wood } from '../logic.js';
import { SAID } from '../words.js';

// Things out of the other pictures: [from, to, how thick there, and there, colour, how many strokes]
const wood = [96, 70, 48], STRAY = {
  stack: [[[0, .1, 0], [0, .8, 0], .72, .80, [204, 150, 96]], [[0, .8, 0], [0, 1.75, 0], .95, .08, [222, 146, 92]]],
  parasol: [[[0, 0, 0], [.1, 1.9, 0], .025, .02, wood, 2], [[.09, 1.62, 0], [.1, 1.98, 0], .78, .12, [206, 74, 52]]],
  chair: [...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => [[x, 0, z], [x * .95, z > 0 ? 1.02 : .48, z], .028, .026, [232, 184, 62], 1.6]), [[-.2, .48, 0], [.2, .48, 0], .13, .13, [214, 158, 70]], [[-.2, .72, .2], [.2, .72, .2], .03, .03, [232, 184, 62], 2], [[-.2, .94, .2], [.2, .94, .2], .03, .03, [232, 184, 62], 2]],
  easel: [[[-.36, 0, 0], [0, 1.95, 0], .03, .02, wood, 1.6], [[.36, 0, 0], [0, 1.95, 0], .03, .02, wood, 1.6], [[0, 0, .6], [0, 1.9, .02], .03, .02, wood, 1.6], ...[.95, 1.12, 1.29, 1.46].map((y) => [[-.36, y, -.06], [.36, y, -.06], .09, .09, [238, 232, 216], 1.2])],
  boat: [[[-1.15, .34, 0], [0, .24, 0], .10, .30, [58, 84, 126]], [[0, .24, 0], [1.2, .38, 0], .30, .08, [58, 84, 126]], [[.1, .4, 0], [.1, 2.3, 0], .03, .02, wood, 2], [[.45, .75, 0], [.2, 2.1, 0], .34, .05, [238, 226, 200]]],
  lady: [[[0, 0, 0], [0, 1.0, .03], .36, .17, [92, 66, 122]], [[0, 1.0, 0], [0, 1.36, 0], .16, .13, [62, 56, 92]], [[0, 1.52, 0], [0, 1.58, 0], .09, .08, [230, 180, 146]], [[0, 1.64, 0], [0, 1.74, 0], .13, .07, [58, 44, 60]], [[0, .92, .24], [0, .84, .34], .20, .16, [92, 66, 122]]],
  lamp: [[[0, 0, 0], [0, 2.1, 0], .05, .035, [44, 48, 52], 1.6], [[0, 2.18, 0], [0, 2.4, 0], .15, .13, [255, 226, 130], 1.4], [[0, 2.5, 0], [0, 2.56, 0], .17, .05, [44, 48, 52]]],
  hat: [[[0, .04, 0], [.06, .30, 0], .42, .05, [226, 206, 150]], [[-.1, .02, .1], [.3, .05, .3], .05, .04, [80, 110, 160]]],
};
export function birches(g, w) {
  const T = g.things, { list } = w.state.trees, kits = {}, rnd = random(Date.now() & 0xffff); let rule, last = null, gold = [], me_ = null, told = false;
  const fresh = () => { rule = new Wood(rnd, Object.keys(STRAY)); last = null; };
  // As many golden trunks as it was right so far, always close by: they are the count.
  const gild = () => {
    for (const t of gold) T.drop(t.b); gold = []; if (!me_ || !rule.n) return; const fx = Math.sin(me_.yaw), fz = Math.cos(me_.yaw);
    gold = list.filter((t) => t.big && !t.veil).map((t) => { const x = wrap(t.x - me_.x), z = wrap(t.z - me_.z), d = Math.hypot(x, z); return { t, d: d + ((x * fx + z * fz) / (d || 1) < .4 ? 20 : 0) + (d < 1.6 ? 9 : 0) }; }).sort((a, b) => a.d - b.d).slice(0, rule.n).map(({ t }) => { const r = random(t.x * 91 + t.z | 0), rows = []; for (let i = 0; i < 190; i++) { const a = r() * 6.283, y = .05 + r() * 5.6, R = t.r * (1.22 - .03 * y) + .03, n = [Math.cos(a), 0, Math.sin(a)], k = .8 + .35 * r(); rows.push(T.row([n[0] * R + t.lean[0] * y, y, n[2] * R + t.lean[1] * y], [t.lean[0], 1, t.lean[1]], .42 + .3 * r(), .085, (r() < .3 ? [250, 226, 140] : [216, 164, 44]).map((v) => Math.min(255, v * k)), { n, seed: r() })); } return { t, b: T.store(rows) }; });
  };
  fresh(); return {
    get rule() { return rule; }, enter() { fresh(); gild(); }, leave() { me_ = null; },
    step(dt, me) {
      if (!me) return; me_ = me; if (g.has('gold') || g.S.tour) { last = null; return; } const d = last ? [wrap(me.x - last[0]), wrap(me.z - last[1])] : [0, 0]; last = [me.x, me.z]; if (Math.hypot(...d) > 4) return; if (!told && Math.hypot(wrap(me.x - TREE[0]), wrap(me.z - TREE[1])) < 9) { told = true; g.say(SAID.glade, 8000); } const what = rule.step(...d);
      if (what === 'gold' || what === 'open') { gild(); g.say(SAID.wood[rule.n - 1], 4500); g.chime(rule.n, 330); } if (what === 'out') { gild(); g.say(SAID.woodOut, 4500); g.thud(); } if (what === 'wrong') g.sound.note(66, .9, .10);
      if (what === 'open') g.offer('gold', w, g.ahead()); if (gold.length && !what && gold.every(({ t }) => Math.hypot(wrap(t.x - me.x), wrap(t.z - me.z)) > 24)) gild();
    },
    draw(V) {
      if (!V.mode || !me_) return; for (const { t, b } of gold) T.daubs(b, { pose: [V.pos[0] + wrap(t.x - V.pos[0]), 0, V.pos[2] + wrap(t.z - V.pos[2]), 0] });
      const o = rule.odd; if (o && last) { const x = last[0] + o.x - rule.x, z = last[1] + o.z - rule.z; T.daubs(kits[o.kind] ??= T.store(T.figure(STRAY[o.kind], { L: .16, W: .34, seed: 6, thick: 2.6 })), { pose: [x, w.height(x, z), z, .6] }); }
    },
  };
}
