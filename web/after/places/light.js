// Whistler lets the number off over the river, and Monet's light is the lock it opens.
import { ease, random } from '../../engine/gl.js';
import { Dial } from '../logic.js';
import { CODE, FIRE } from '../clues.js';
import { SAID } from '../words.js';

const BASE = [5, 0, 98], TOP = 21, GAP = 4.6, LOOP = 21;                // where they go up, how high; a rocket every GAP seconds, then the dark, then again
export function rocket(g, w) {
  const T = g.things, buf = T.store([], 420), sky = [BASE[0], TOP, BASE[2]]; let t = 13, seen = [];
  return {
    step(dt, me) {
      const was = t; t += dt; if (t > LOOP) { t -= LOOP; seen = []; } const i = t / GAP | 0, u = t - i * GAP; if (i > 2 || !me) return; const at = (s) => was < i * GAP + s && t >= i * GAP + s; if (at(.05)) g.sound.note(620, 1.6, .018, 0, 'triangle'); if (at(2.2)) { g.sound.note(74, .6, .10, .15); }
      if (u > 2.8 && u < 4.2 && g.looks(sky) > .78) seen[i] = 1; if (seen[0] && seen[1] && seen[2]) g.see('rockets', SAID.seen.rockets);
    },
    draw(V) {
      const d = [BASE[0] - V.pos[0], BASE[2] - V.pos[2]], l = Math.hypot(...d), side = [d[1] / l, -d[0] / l], rows = [], to = (s, y, back = 0) => [BASE[0] + side[0] * s - d[0] / l * back, y, BASE[2] + side[1] * s - d[1] / l * back], way3 = (s, y) => [side[0] * s, y, side[1] * s];
      CODE.forEach(([way, season], i) => {
        const u = t - i * GAP, rnd = random(i + 11), c = () => { const g = .82 + .3 * rnd(); return FIRE[season].map((v) => Math.min(255, v * g)); }; if (u < 0 || u > 6.2) return; const v = u - 2.2;
        for (let j = 0; j < 12; j++) { const k = (u - j * .08) / 2.2; if (k > 0 && k < 1) rows.push(T.row(to(.25 * Math.sin(k * 14), TOP * (1 - (1 - k) ** 1.6)), [0, 1, 0], 1.5, .34, [255, 206, 140], { laid: 1 - j / 13, seed: rnd() })); }
        if (v <= 0) return; const out = 1 - ease(2.5, 3.9, v); for (let a = 0; a < 7; a++) { const s = way * (3.4 + 2.5 * a), up = 13 - 1.5 * a; for (let j = 0; j < 10; j++) { const q = v - j * .13; if (q <= 0) continue; rows.push(T.row(to(s * q + (rnd() - .5) * .5, TOP + up * q - 4.4 * q * q + (rnd() - .5) * .5), way3(s, up - 8.8 * q), 2.9 - .14 * j, .78 - .045 * j, c(), { laid: out * (1 - j / 12), seed: rnd() })); } }
        for (let j = 0; j < 14; j++) rows.push(T.row(to(way * 6 * Math.min(v, 2.4) * rnd() * 1.3, .08, 4 + j * 2.6), way3(1, 0), 3.4 * (.5 + rnd()), .34, c(), { laid: out * Math.min(1, v * 2) * (.9 - j * .04), seed: rnd() }));                       // in the river
      });
      if (rows.length) T.daubs(buf, { n: T.again(buf, rows) });
    },
  };
}
// Round one way, then round the other, and stop. What counts is the light they stand in when they turn.
export function stacks(g, w) {
  const { at, calm, phi, mid } = w.state, TAU = 2 * Math.PI, wrap = (a) => ((a % TAU) + TAU) % TAU; let dial = new Dial(CODE), said = 0;
  const season = (a) => { a = wrap(a); for (let k = 0; k < 4; k++) if (a <= at[k + 1]) return Math.round(k + Math.min(1, Math.max(0, (a - at[k] - calm[k]) / (at[k + 1] - calm[k + 1] - at[k] - calm[k])))) % 4; return 0; };
  return {
    enter() { dial = new Dial(CODE); }, get dial() { return dial; },
    step(dt, me) {
      if (!me || g.has('light') || g.S.tour) return; const r = Math.hypot(me.x - mid[0], me.z - mid[1]), a = phi[0] - Math.atan2(me.x - mid[0], me.z - mid[1]), what = dial.step(a, season(a), dt, r > 2 && r < 32);
      if (what === 'click') { g.say(SAID.click[dial.n - 1], 5000); g.thud(); } if (what === 'slip') { g.say(SAID.slip, 4000); g.sound.note(70, .9, .10); } if (what === 'no' && g.save.seen.rockets && g.clock - said > 8) { said = g.clock; g.say(SAID.no, 3000); g.sound.note(70, .5, .07); } if (what === 'open') { g.say(SAID.click[2], 5000); g.offer('light', w, g.ahead()); dial = new Dial(CODE); }
    },
  };
}
