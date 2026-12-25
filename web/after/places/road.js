// Munch's sun, when it has gone down. The moon lays a road on the water, as wide as whoever stands at its end, and it always leads to the moon. A boat lies out there with its lamp lit.
import { random } from '../../engine/gl.js';
import { beside, along } from '../logic.js';
import { SAID } from '../words.js';

export const AZ = Math.atan2(-.04653, .99595), SHORE = 65.5, OUT = 62, FROM = [-13, SHORE], BOAT = [FROM[0] + Math.sin(AZ) * OUT, FROM[1] + Math.cos(AZ) * OUT];      // from where on the shore the boat lies right under the moon
const WIDE = 1.55, SEA = -9.6, sx = Math.sin(AZ), cz = Math.cos(AZ);
export function sun(g, w) {
  const T = g.things, S = g.S, s = w.state, buf = T.store([], 140), wood = [58, 52, 70]; let from = null, told = 0, wet = false, me_ = null;
  const boat = T.store(T.figure([[[-2.3, .60, 0], [0, .30, 0], .08, .50, wood, 1.2], [[0, .30, 0], [2.3, .66, 0], .50, .07, wood, 1.2], [[-2.1, .78, 0], [2.15, .82, 0], .07, .07, [120, 96, 84], 1.4], [[.3, .5, 0], [.3, 3.3, 0], .05, .04, [84, 66, 60], 2]], { L: .28, W: .30, seed: 4, thick: 2.6 })), lamp = T.store(T.figure([[[.3, 3.2, 0], [.3, 3.28, 0], .30, .27, [255, 226, 140], 1.4], [[.3, 3.22, 0], [.3, 3.26, 0], .52, .52, [250, 176, 76], .35]], { L: .26, W: .4, seed: 9 }));
  const back = () => { if (from) { S.x = from[0]; S.z = from[1]; S.vx = S.vz = 0; } from = null; wet = false; };
  return {
    get from() { return from; }, leave() { from = null; wet = false; me_ = null; },
    // Whoever walks straight for the moon from the water's edge at night is carried, as long as they stay on the light.
    walk(x, z, plain) {
      if (wet) return [S.x, S.z]; if (!from) { const q = plain(w, x, z) ?? [x, z], dx = x - S.x, dz = z - S.z, l = Math.hypot(dx, dz) || 1; if (s.night < .8 || S.z < SHORE - 3 || S.tour || w.height(S.x, S.z) > SEA + .6 || Math.hypot(q[0] - x, q[1] - z) < 1e-6 || (dx * sx + dz * cz) / l < .8) return q; from = [S.x, S.z]; if (told < 1) { told = 1; g.say(SAID.road, 4000); } g.sound.note(294, 2.4, .05); return [x, z]; }
      const a = along(from, AZ, x, z), b = beside(from, AZ, x, z); if (a < 0) { from = null; return plain(w, x, z) ?? [x, z]; }
      if (Math.abs(b) > WIDE || s.night < .5) { wet = true; g.say(SAID.sink, 5000); g.thud(); g.blink(back); setTimeout(back, 700); return [S.x, S.z]; }
      if (a > OUT + 16) { if (told < 2) { told = 2; g.say(SAID.far, 7000); } return [S.x, S.z]; } if (Math.hypot(x - BOAT[0], z - BOAT[1]) < 1.5) return [S.x, S.z]; return [x, z];
    },
    step(dt, me) { me_ = me; if (me && from && !g.has('road') && Math.hypot(me.x - BOAT[0], me.z - BOAT[1]) < 4.2) g.offer('road', w, [me.x + sx * 1.7, SEA + 1.5, me.z + cz * 1.7]); },
    draw(V) {
      const k = Math.min(1, Math.max(0, (s.night - .35) / .4)); if (!V.mode || k <= 0) return; const y = SEA + .05 * Math.sin(this.time * .9); T.daubs(boat, { pose: [BOAT[0], y, BOAT[1], AZ + .25], show: k }); T.daubs(lamp, { pose: [BOAT[0], y, BOAT[1], AZ + .25], show: k });
      if (!me_ || me_.z < 57 || s.night < .8) return; const o = from ?? [me_.x, me_.z], rows = [], z0 = Math.max(SHORE + .2, me_.z - 5); for (let j = 0, z = Math.ceil(z0 / .55) * .55; j < 130 && z < SHORE + OUT + 40; j++) { const i = Math.round(z / .55), r = random(i * 7 + 3), d = Math.max(0, z - me_.z), a = (z - o[1]) / cz, f = r() - .5, tw = .5 + .5 * Math.sin(this.time * (1.2 + 2 * r()) + i); rows.push(T.row([o[0] + a * sx + f * 2.1, SEA + .06, z], [1, 0, .05 * f], .9 + .7 * r(), .11 + .004 * d, r() < .3 ? [255, 252, 232] : [250, 226, 146], { n: [0, 1, 0], seed: r(), laid: (.35 + .65 * tw) * Math.min(1, 1.5 - d / 80) })); z += .55 * (1 + Math.floor(d / 14)); }
      if (rows.length) T.daubs(buf, { n: T.again(buf, rows) });
    },
  };
}
