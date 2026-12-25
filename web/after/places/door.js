// The Grande Jatte keeps the number, the church at Auvers the way in.
import { random } from '../../engine/gl.js';
import { TWO } from '../../worlds/jatte/plan.js';
import { Rounds } from '../logic.js';
import { TIMES, dotSign } from '../clues.js';
import { SAID } from '../words.js';

// Specks of colour hang over the river. From the bank where the bathers sit, and only from there, they are a sign.
export function jatte(g, w) {
  const T = g.things, eye = [TWO.x, TWO.y, TWO.z], yaw = 1.42, pitch = .185, aim = eye.map((v, i) => v + 16 * [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)][i]), tones = [[246, 126, 58], [255, 214, 110], [232, 70, 60], [255, 240, 206]]; let told = false, dots = null; const stand = new T.Stand(eye, aim, 1.8);
  return {
    step(dt, me) { const how = stand.step(dt, me, (p) => g.looks(p)); if (how === 'there') g.see('sign', SAID.seen.sign); if (how === 'near' && !told && !g.save.seen.sign) { told = true; g.say(SAID.nearly.sign, 5000); } },
    draw(V) { dots ??= T.store(T.aligned(eye, yaw, pitch, .50, 300, 300, (x, a, b) => dotSign(x, a, b, true), { n: 1300, near: 11, far: 25, size: 1.25, keep: (p) => p[1] > .12, colour: (a, b, r) => tones[r() * r() * 4 | 0] })); T.daubs(dots, { round: 1, pose: stand.pose(V) }); },
  };
}
// Round the church against the clock, as many times as the sign says. A ring of the rose lights up each time, and then the door he never painted.
export function church(g, w) {
  const T = g.things, { door: [D, e], rose: [R] } = w.scene, n = [e[2], 0, -e[0]], put = (c, x, y, k) => [c[0] + e[0] * x + n[0] * k, c[1] + y, c[2] + e[2] * x + n[2] * k], step_ = put(D, 0, 1.3, 1.5); let rounds = new Rounds(TIMES), t = 0;
  const rnd = random(12), rings = [.26, .60, .92].map((q) => T.store(Array.from({ length: 70 }, () => { const a = rnd() * 6.283, s = 1.18 * (q - .16 + .3 * rnd()), k = .85 + .3 * rnd(); return T.row(put(R, Math.cos(a) * s, Math.sin(a) * s, .30), [-e[0] * Math.sin(a), Math.cos(a), -e[2] * Math.sin(a)], .30, .10, [250, 204, 84].map((v) => Math.min(255, v * k)), { n, seed: rnd() }); })));
  const W = 1.0, H = 1.9, glow = []; for (let i = 0; i < 520; i++) { const x = (rnd() * 2 - 1) * W, y = rnd() * 3.55, top = Math.abs(x) >= W ? 0 : H + 2 * W * Math.sin(Math.acos(Math.min(1, (Math.abs(x) + W) / (2 * W)))); if (y > top - .15) continue; const m = Math.hypot(x, (y - 1.2) * .5), c = m < .5 ? [255, 244, 196] : m < .85 ? [252, 212, 110] : [226, 150, 58]; glow.push(T.row(put(D, x, y, .30), [e[0] * (rnd() - .5) * .4, 1, e[2] * (rnd() - .5) * .4], .5, .15, c, { n, seed: rnd() })); }
  for (let i = 0; i < 110; i++) { const x = (rnd() * 2 - 1) * 1.1, k = .4 + 4 * rnd() * rnd(), p = put(D, x * (1 + k * .25), 0, k); p[1] = w.height(p[0], p[2]) + .08; glow.push(T.row(p, [n[0], 0, n[2]], .5, .11, [250, 206, 104], { n: [0, 1, 0], seed: rnd() })); } const open = T.store(glow);
  return {
    leave() { rounds.last = null; if (g.has('door')) { rounds = new Rounds(TIMES); t = 0; } }, get rounds() { return rounds; },
    step(dt, me) {
      if (g.has('door')) { t = 9; return; } if (rounds.n === TIMES) { t += dt; if (t > 1.2 && me) g.offer('door', w, step_); return; } if (!me || g.S.tour) return; const what = rounds.step(Math.atan2(me.z - 32, me.x - 6)); if (!what) return;
      if (what === 'back') { g.say(SAID.unwound, 4500); g.sound.note(70, .9, .1); return; } g.say(SAID.round[rounds.n - 1], 6000); g.sound.note([196, 220, 262][rounds.n - 1], 3.2, .12); g.sound.note([392, 440, 524][rounds.n - 1], 2.4, .05); if (what === 'open') g.thud();
    },
    draw() { const k = g.has('door') ? TIMES : rounds.n; for (let i = 0; i < k; i++) T.daubs(rings[i], {}); if (k === TIMES && t > 0) T.daubs(open, { show: Math.min(1, t / 1.5) }); },
  };
}
