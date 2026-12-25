// Sohlberg's night: seven stars come out over the ice one after another, and the ice has them too, the wrong way round.
import { ease } from '../../engine/gl.js';
import { Stars } from '../logic.js';
import { SEVEN } from '../clues.js';
import { SAID } from '../words.js';

const BEAT = 1.15, LOOP = SEVEN.length * BEAT + 3.2, sky = ([u, v]) => { const a = u * .34, e = .45 + v * .33; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
export const ICE = SEVEN.map(([u, v]) => [14 + u * 8.5, 68.5 + (1 - v) * 21]);                                           // what stands high in the sky lies close by, as in any mirror
export function winter(g, w) {
  const T = g.things, buf = T.store([], 90), on = ICE.map(([x, z]) => w.height(x, z) + .05); let stars = new Stars(ICE), t = 0, seen = new Set(), told = false;
  return {
    enter() { stars = new Stars(ICE); }, get stars() { return stars; },
    step(dt, me) {
      t += dt; if (t > LOOP) { t -= LOOP; seen.clear(); } if (!me) return; const i = t / BEAT | 0;
      if (i < 7 && me.z > 40) { const d = sky(SEVEN[i]); if (g.looks([me.x + d[0] * 99, me.y + d[1] * 99, me.z + d[2] * 99]) > .76) seen.add(i); if (seen.size === 7) g.see('stars', SAID.seen.stars); }
      if (g.has('cold') || g.S.tour) return; const what = stars.step(me.x, me.z); if (!what) return; if (what === 'out') { g.say(SAID.iceOut, 5000); g.thud(); return; }
      g.sound.note(523 * 2 ** ([0, 2, 4, 7, 9, 12, 14][stars.n - 1] / 12), 2.2, .07); if (what === 'lit' && !told) { told = true; g.say(SAID.ice, 4000); } if (what === 'open') g.offer('cold', w, g.ahead());
    },
    draw(V) {
      const rows = [], near = 1 - ease(60, 110, Math.hypot(V.pos[0] - 14, V.pos[2] - 78)) * (V.mode ? 1 : 0), done = g.has('cold'); SEVEN.forEach((s, i) => {
        const a = t - i * BEAT, b = a < 0 ? 0 : (.34 + .66 * Math.exp(-a * 1.6)) * ease(0, .18, a) * (1 - ease(LOOP - 1.6, LOOP - .6, t)), d = sky(s), p = V.pos.map((v, j) => v + d[j] * 120); if (V.mode && b > .02) for (let k = 0; k < 4; k++) { const q = k * Math.PI / 4 + .1, l = (k % 2 ? 1.5 : 2.7) * (.55 + 1.3 * b); rows.push(T.row(p, V.r.map((v, j) => v * Math.cos(q) + V.u[j] * Math.sin(q)), l * 2, .62, k % 2 ? [214, 230, 255] : [255, 252, 236], { laid: Math.min(1, b * 2.4), seed: k * .2 })); }
        if (near <= 0) return; const lit = !done && i < stars.n, [x, z] = ICE[i]; for (let k = 0; k < 4; k++) { const q = k * Math.PI / 4 + .1, l = (k % 2 ? .75 : 1.3) * (lit ? 1.35 : 1); rows.push(T.row([x, on[i] + k * .004, z], [Math.cos(q), 0, Math.sin(q)], l, lit ? .22 : .14, lit ? [255, 250, 226] : [132, 184, 236], { n: [0, 1, 0], laid: near, seed: k * .2 })); }
      });
      if (rows.length) T.daubs(buf, { n: T.again(buf, rows) });
    },
  };
}
