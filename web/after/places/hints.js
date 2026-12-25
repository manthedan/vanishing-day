// Three pictures that only tell something: Hokusai's wind has the loose leaves of the daybook, Daubigny's garden shows how to look, and on the far bank of Hiroshige's river the order of the signs is being copied.
import { gl } from '../../engine/gl.js';
import { STONE } from '../../worlds/ejiri/print.js';
import { C, turned } from '../../worlds/shower/plan.js';
import { LEAVES, ORDER, SAID } from '../words.js';
import { leaf, scribble, sign, red } from '../signs.js';

export function ejiri(g, w) {
  const T = g.things, page = T.print(192, 272, (x, a, b) => { leaf(x, a, b, [250, 240, 210]); scribble(x, 24, 44, 140, 9, 24, [60, 50, 44]); }), at = LEAVES.map(() => [0, -9, 0]), turn = [0, 0, 0, 0], [sx, sz] = STONE; let t = 3;
  const left = () => LEAVES.length - g.save.leaves.length, take = () => { const n = g.save.leaves.length; if (n >= LEAVES.length) return; g.save.leaves.push(LEAVES[n].id); g.put(); g.say(SAID.leaf[n], 5000); g.chime(2, 440); g.news(); };
  return {
    spots: at.map((p, i) => ({ at: p, r: .42, reach: 6.5, when: () => i < left(), hit: take })),
    step(dt, me) {
      t += dt * (g.calm < 1 ? .6 : 1); at.forEach((p, i) => { const u = t * (.42 + .05 * i) + i * 1.9, R = 3.2 + 6.5 * (.5 + .5 * Math.sin(t * .23 + i * 1.7)); p[0] = sx + R * Math.cos(u) + .5 * Math.sin(t * 1.3 + i); p[2] = sz + R * .7 * Math.sin(u * 1.1) - 2.5; p[1] = w.height(p[0], p[2]) + 1.45 + .75 * Math.sin(t * .9 + i * 2.1); turn[i] = u * 1.7; });
      if (me && !g.S.tour) for (let i = 0; i < left(); i++) if (Math.hypot(at[i][0] - me.x, at[i][2] - me.z) < .8 && Math.abs(at[i][1] - me.y) < 1.2) return take();
    },
    draw() { for (let i = 0; i < left(); i++) { const q = turn[i], c = Math.cos(q * .8), s = Math.sin(q * .8); T.paper(page, [.21, .05 * s, 0], [0, .30 * (.6 + .4 * c), .22 * s], { curl: .34 * Math.sin(t * 5 + i * 2), pose: [...at[i], q], lit: .5 }); } },
  };
}
// Van Gogh's first garden lays itself over the second for whoever stands where he stood. The world does that; here it is only noted down.
export const garden = (g, w) => ({ step(dt, me) { if (me && w.state.study > .85) g.see('first', SAID.seen.first); } });

// The frame that Van Gogh is painting: signs all the way down its border, and nobody has read them but whoever is here now.
export function shower(g, w) {
  const T = g.things, { HW, YB, YT, ZC } = w.D, [x0, y0, x1, y1] = w.scene.border, W = 2 * HW / (x1 - x0), H = (YT - YB) / (y1 - y0), put = (u, v) => { const [x, z] = turned(-HW - x0 * W + u * W, ZC - .06); return [x, YT + y0 * H - v * H, z, 0]; };
  const all = [...ORDER, 'red'].map((id, i) => ({ pose: put(i < 5 ? (1 + x1) / 2 : x0 / 2, .15 + .175 * (i % 5)), t: T.print(112, 112, (x) => { x.fillStyle = '#f1e6c8'; x.fillRect(0, 0, 112, 112); if (id === 'red') red(x, 56, 56, 38); else sign(x, id, 56, 56, 42); }) })), stand = [2 * C[0], 0, 2 * C[1]], mid = put(.5, .5); let long = 0;
  return {
    stand, mid, step(dt, me) { long = me && T.standing(me, stand, 1.8, 3.2) > .95 && g.looks(mid) > .93 ? long + dt : 0; if (long > 1) g.see('border', SAID.seen.border); },
    draw(V) { if (!V.mode) return; for (const { t, pose } of all) T.paper(t, [-.118, 0, 0], [0, .118, 0], { pose }); },
    free() { for (const { t } of all) gl.deleteTexture(t); },
  };
}
