// Van Gogh's wheat. All its paths stop at the same place, and there stands a letter, until somebody comes too near.
import { mix } from '../../engine/gl.js';
import { letter } from '../signs.js';
import { SAID } from '../words.js';

const AT = [4.2, 71.5];
export function field(g, w) {
  const T = g.things, [x, z] = AT, y = w.height(x, z), print = (rgb) => T.print(256, 256, (c) => letter(c, 128, 236, 196, rgb)), black = print([28, 24, 26]), pale = print([244, 226, 130]), stands = () => ['wheat', 'free'].includes(g.save.letter); let t = -1, near = 9, told = false;
  const caw = () => { for (let i = 0; i < 3; i++) g.sound.note(430 - 40 * i, .22, .05, i * .26, 'sawtooth'); }, go = () => { if (t >= 0) return; t = 0; g.say(SAID.bird, 6000); caw(); };
  const gone = () => { t = -1; g.save.letter = 'bird'; g.put(); g.night(); };
  return {
    spots: [{ at: [x, y + .7, z], r: .8, reach: 7, when: () => t < 0 && stands(), hit: go }, { at: [x, y + .7, z], r: 4, reach: 10, when: () => g.save.letter === 'mine', hit() { g.finish('free', 4.2); caw(); } }],
    leave() { if (t >= 0) gone(); },
    step(dt, me) {
      if (t >= 0) { t += dt; if (t > 4.4) { gone(); if (me) g.say(SAID.gone, 7000); } return; } if (!me || g.S.tour || g.closing || !g.fade.hidden) return; near = Math.hypot(me.x - x, me.z - z);
      if (near < 2.3 && stands()) go(); if (near < 7 && g.save.letter === 'mine' && !told) { told = true; g.say(SAID.wheat); }
    },
    draw() {
      // Let go of: up from the visitor's hand, and away over the wheat.
      if (g.closing?.what === 'free') { const { t, long, from, yaw } = g.closing, k = Math.min(1, t / long), up = Math.min(1, t / .9), s = .3 + .45 * up, far = 52 * k ** 1.5; return T.paper(black, [s, 0, 0], [0, s * (1 - up) + .08, s * up], { pose: [from[0] + Math.sin(yaw) * far, from[1] + .8 * up + 7 * k ** 1.5, from[2] + Math.cos(yaw) * far, yaw], fold: .95 * Math.sin(t * 16) * up, lit: .4 }); }
      if (g.save.letter === 'mine') return T.paper(pale, [.8, 0, 0], [0, .8, 0], { pose: [x, y + .64, z, 0], show: .55 }); if (!stands()) return;
      if (t < 0) { const k = near < 7 ? .10 * Math.sin(this.time * 9) * Math.max(0, Math.sin(this.time * 1.7)) : 0; return T.paper(black, [.8, 0, 0], [0, .8, 0], { pose: [x, y + .64, z, 0], fold: k, lit: .4 }); }
      // Up it goes, over the visitor's head and back towards the hall.
      const k = Math.min(1, t / 4.4), up = Math.min(1, t / .8), p = [mix(x, 1, k * k), y + .64 + 1.6 * up + 15 * k ** 1.4, mix(z, 14, k ** 1.6)], s = 1 - .3 * up; T.paper(black, [.8 * s, 0, 0], [0, .8 * s * (1 - up) + .08, .8 * s * up], { pose: [...p, Math.PI * up + .2 * Math.sin(t * 2)], fold: .95 * Math.sin(t * 16) * up, lit: .4 });
    },
  };
}
