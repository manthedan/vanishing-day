// Cézanne stood before his mountain twice. From each of the two places a line hangs in the air that isn't there from anywhere else; they cross in the valley.
import { E2 } from '../../worlds/victoire/land.js';
import { random } from '../../engine/gl.js';
import { SAID } from '../words.js';

export const CROSS = [-20, 78];
export function victoire(g, w) {
  const T = g.things, [cx, cz] = CROSS, high = (x, z) => w.height(x, z) + w.eye(x, z), first = [0, w.D.ZC + 1.3], own = [first, [E2.x, E2.z]].map(([x, z], i) => {
    const eye = [x, high(x, z), z], yaw = Math.atan2(cx - x, cz - z), far = Math.hypot(cx - x, cz - z), rnd = random(i + 60), u = [Math.sin(yaw), 0, Math.cos(yaw)], blue = () => { const k = .8 + .4 * rnd(); return [44 * k, 72 * k, 168 * k]; }, rows = [];
    for (let s = 9; s < far * 1.25; s += 1.15) { const p = [x + u[0] * s + (rnd() - .5) * .25, 0, z + u[2] * s + (rnd() - .5) * .25]; p[1] = w.height(p[0], p[2]) + .16; const e = 1, d = [u[0], (w.height(p[0] + u[0] * e, p[2] + u[2] * e) - w.height(p[0] - u[0] * e, p[2] - u[2] * e)) / (2 * e), u[2]]; rows.push(T.row(p, d, 1.0, .30, blue(), { n: [-d[1] * u[0], 1, -d[1] * u[2]], seed: rnd() })); }
    return { key: ['lineA', 'lineB'][i], stand: new T.Stand(eye, [x + u[0] * 30, eye[1] + 2, z + u[2] * 30]), ground: T.store(rows), air: T.store(T.aligned(eye, yaw, .06, .05, 40, 560, (c, a, b) => c.fillRect(a * .36, 0, a * .28, b), { n: 420, near: 8, far: 40, size: 3.2, asp: 3.4, seed: i + 7, colour: blue, dir: (R, U) => U, keep: (p) => p[1] > w.height(p[0], p[2]) + .1 })) };
  });
  let told = false; return {
    at: own.map((o) => o.stand.eye),
    step(dt, me) {
      if (g.has('weight')) return; for (const o of own) { const how = o.stand.step(dt, me, (p) => g.looks([p[0], me.y, p[2]])); if (how === 'there') g.see(o.key, SAID.seen[o.key]); if (how === 'near' && !told && !g.save.seen[o.key]) { told = true; g.say(SAID.nearly.line, 5000); } } if (!me) return;
      if (own.every((o) => g.save.seen[o.key]) && Math.hypot(me.x - cx, me.z - cz) < 2.6) { if (!g.offers.some((o) => o.id === 'weight')) g.thud(); g.offer('weight', w, [cx, w.height(cx, cz) + 1.2, cz]); }
    },
    draw(V) { if (g.has('weight') || !V.mode) return; for (const o of own) { T.daubs(o.air, { pose: o.stand.pose(V) }); if (g.save.seen[o.key]) T.daubs(o.ground, {}); } },
  };
}
