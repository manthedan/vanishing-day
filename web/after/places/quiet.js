// The rower on Lake Keitele keeps ahead of whoever follows. Whoever keeps their feet still, he comes to see.
import { clamp } from '../../engine/gl.js';
import { Still } from '../logic.js';
import { SAID } from '../words.js';

const FAR = 38, BY = 6.6;                                               // where he comes out of the lake again, and how near his boat comes: its bow is a good three metres long
export function keitele(g, w) {
  const s = w.state, still = new Still(), plain = s.at, wet = (x, z) => w.height(x, z) < .02; let is = 'away', at = null;
  s.at = (q) => (at ? [at.x, at.z, at.dx, at.dz] : plain(q));
  // The way he will come: from in front of the visitor if there is water all the way.
  const line = (me) => { for (const a of [0, .3, -.3, .6, -.6, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7, 3.14]) { const u = Math.sin(me.yaw + a), v = Math.cos(me.yaw + a); let ok = true; for (let r = 2; ok && r <= FAR + 5; r += 1.5) ok = wet(me.x + u * r, me.z + v * r); if (ok) return { x: me.x + u * FAR, z: me.z + v * FAR, dx: -u, dz: -v }; } return null; };
  const back = () => { is = 'going'; s.hide = 2.2; };
  return {
    leave() { is = 'away'; at = null; },
    step(dt, me) {
      if (is === 'going') { if (s.solid < .06) { is = 'away'; at = null; } return; } if (!me || g.has('quiet') || !s.crew) { if (is !== 'away') back(); return; }
      const moved = still.step(me.x, me.z, dt); if (is === 'here') { s.hide = 0; s.pace = 0; return; } if (moved) { if (is !== 'away') { if (is === 'coming') g.say(SAID.fled, 5000); back(); } return; }
      if (is === 'away') { if (still.t > 3 && wet(me.x, me.z) && line(me)) { is = 'leaving'; g.say(SAID.still, 5000); } return; }
      s.hide = 0; if (is === 'leaving') { s.solid = Math.max(0, s.solid - dt * .8); if (s.solid < .02) { at = line(me); is = at ? 'coming' : 'away'; if (at) { s.solid = 0; g.sound.note(196, 2.4, .05); g.say(SAID.rower, 5000); } } return; }
      const d = Math.hypot(me.x - at.x, me.z - at.z), v = clamp((d - BY) * .6, .25, 3.4) * Math.min(1, s.solid * 2); at.x += at.dx * v * dt; at.z += at.dz * v * dt; s.solid = Math.min(1, s.solid + dt * .12); s.pace = Math.min(1.6, v);
      if (d < BY + .15) { is = 'here'; g.offer('quiet', w, [me.x - at.dx * 1.7, 1.25, me.z - at.dz * 1.7]); }
    },
  };
}
