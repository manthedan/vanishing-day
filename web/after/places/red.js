// Turner's red daub goes round: out of Morisot's harbour, onto the lantern by his own railway, and what the train then leaves behind goes up Kandinsky's hill.
import { ease, mix, random } from '../../engine/gl.js';
import { SEA, onWall } from '../../worlds/harbour/plan.js';
import { TX, RAIL } from '../../worlds/train/place.js';
import { HOME, MID } from '../../worlds/train/train.js';
import { dab, lettering } from '../signs.js';
import { RED, SAID } from '../words.js';

const ball = (T, r, L = .26) => T.store([...T.figure([[[0, 0, 0], [0, .02, 0], r, r * .94, RED.colour[0], 1.2], [[0, .1 * r, 0], [0, .3 * r, 0], r * .92, r * .7, RED.colour[1], .5]], { L, W: .42, seed: 1832, thick: 2.6 })]);

// A buoy that comes nearer, but never while somebody looks.
export const BUOY = [[-10, 47], [-3, 35], [1.8, 26.5], onWall(14.5, -4.3)];
export function harbour(g, w) {
  const T = g.things, here = [0, SEA + .3, 0], buoy = ball(T, .62, .34); let i = 0, seen = 0, off = 0, far = false;
  const set = () => { [here[0], here[2]] = BUOY[i]; }; set();
  return {
    get stage() { return i; },
    spots: [{ at: here, r: .9, reach: 8.5, when: () => g.save.red === 'sea' && i === BUOY.length - 1, hit() { g.save.red = 'mine'; g.put(); g.say(SAID.red, 8000); g.chime(3, 294); g.news(); } }],
    step(dt, me) {
      here[1] = SEA + .32 + .07 * Math.sin(this.time * 1.4); if (!me || g.save.red !== 'sea' || g.S.tour) return; const look = g.looks(here), d = Math.hypot(me.x - here[0], me.z - here[2]);
      if (look > .86 && d < 70) { off = 0; if ((seen += dt) > .35 && far) { far = false; g.say(SAID.buoy[i - 1], 4000); } return; } if (look > .5) { off = 0; return; }
      if (seen > .35 && i < BUOY.length - 1 && (off += dt) > 1.1) { i++; set(); seen = off = 0; far = true; g.sound.note(110, 1.2, .05); g.sound.note(660, .5, .02, .1); }
    },
    draw(V) { if (g.save.red !== 'sea' || !V.mode) return; T.daubs(buoy, { pose: [...here, .2 * Math.sin(this.time * .6)] }); },
  };
}

// The jetty's lantern, and a train that has never been shown a red light. On its last carriage, where the back wall is, a box.
const LAMP = [-27.2, -8.38, 33.7], STOP = 16.6 - HOME - 73;                                                            // how far along it has come when its last carriage stands beside the ramp
export function train(g, w) {
  const T = g.things, s = w.state, red = ball(T, .23, .16), glow = [], rnd = random(4), box = T.boxes([[-.48, 0, -.38, .48, .74, .38, [158, 118, 74]], [-.50, .05, -.40, .50, .15, .40, [112, 80, 48]], [-.50, .58, -.40, .50, .68, .40, [112, 80, 48]]]), at = [0, 0, 0]; let last = null, v = 0, slow = false, told = false;
  const label = T.print(320, 150, (x) => { x.fillStyle = '#e9dcba'; x.fillRect(0, 0, 320, 150); lettering(x, 'MURNAU', 22, 22, 60, 9, [36, 28, 26], { slip: .02 }); lettering(x, 'THIS SIDE UP', 26, 100, 26, 4, [150, 40, 30], { slip: .02 }); });
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = .3 + 2.6 * rnd() * rnd(); glow.push(T.row([LAMP[0] + Math.cos(a) * r, -10.42, LAMP[2] + Math.sin(a) * r * .8], [1, 0, .1], .34, .10, RED.colour[i % 3], { n: [0, 1, 0], seed: rnd(), laid: 1 - r / 3.4 })); } const pool = T.store(glow);
  const stands = () => s.phase === 'run' && v < .3 && Math.abs(s.dz - STOP) < .6;
  return {
    get stands() { return stands(); }, lamp: LAMP, box: at,
    spots: [{ at: LAMP, r: .55, reach: 6.5, hit() { const m = g.save; if (m.red === 'mine') { m.red = 'lamp'; g.say(SAID.lamp, 5000); g.chime(2, 220); } else if (m.red === 'lamp') { m.red = 'mine'; g.say(SAID.lampOff, 5000); g.chime(2, 330); } else return g.say(SAID.dark); g.put(); g.news(); } },
      { at, r: .75, reach: 5.6, when: () => g.save.box === 'train' && stands(), hit() { g.save.box = 'mine'; g.put(); g.say(SAID.box, 9000); g.thud(); g.news(); } }],
    leave() { last = null; v = 0; slow = told = false; },
    step(dt, me) {
      const lit = g.save.red === 'lamp'; if (s.phase !== 'run') { last = null; v = 0; slow = told = false; if (s.phase === 'gone' && lit) s.gone = Math.max(s.gone, 22); return; }
      if (last === null || Math.abs(s.dz - last) > 3) { last = s.dz; v = s.v; } const left = last - STOP; if (lit && left > -.4) { v = Math.min(s.v, Math.sqrt(5.4 * Math.max(0, left))); if (left < .04) v = 0; slow = true; if (me && !told && left < 60) { told = true; g.say(SAID.stops, 6000); g.sound.note(980, 2.6, .02, 0, 'sawtooth'); } } else if (slow) { v = Math.min(s.v, v + 1.6 * dt); if (v > 9) slow = false; } else v = s.v;
      s.dz = last - v * dt; s.v = v; last = s.dz; const z = HOME + s.dz + 72.6; at[0] = MID + TX * z; at[1] = RAIL + 2.1; at[2] = z;
    },
    draw(V) {
      if (g.save.red === 'lamp') { T.daubs(red, { pose: [...LAMP, 0] }); T.daubs(pool, {}); } if (g.save.box !== 'train' || s.phase === 'gone' || s.phase === 'home' || s.paint > .4) return;
      const z = HOME + s.dz + 72.6, pose = [MID + TX * z, RAIL + 1.74, z, Math.atan(TX)]; if (!V.mode) return; T.solids(box, { pose }); const [x0, y0, z0] = pose; T.paper(label, [0, 0, -.34], [0, .17, 0], { pose: [x0 - .50, y0 + .37, z0, pose[3]] }); T.paper(label, [-.36, 0, 0], [0, .17, 0], { pose: [x0, y0 + .37, z0 + .40, pose[3]] });
    },
  };
}

// The further up the hill, the more the world lets go of things. A box is a thing.
export function murnau(g, w) {
  const T = g.things, s = w.state, wood = [158, 118, 74], tones = [[214, 60, 54], [58, 92, 190], [250, 208, 60], [72, 140, 96], [150, 84, 160], [40, 36, 44]]; let told = 0;
  const side = (k) => T.print(128, 128, (x) => { const r = random(k + 3); for (let i = 0; i < 9; i++) { const v = 205 + 50 * r(); dab(x, [[-8, i * 15 + 4], [136, i * 15 + 4 + 5 * (r() - .5)]], 19, [v, v, v], { rnd: r }); } x.fillStyle = 'rgba(40,30,30,.5)'; for (let i = 1; i < 5; i++) x.fillRect(0, i * 26, 128, 2); if (k === 0) lettering(x, 'MURNAU', 11, 48, 21, 4, [40, 30, 30], { slip: .02 }); }), faces = [0, 1, 2, 3, 4, 5].map(side);
  return {
    enter() { if (g.save.box === 'mine' && !told) { told = 1; g.say(SAID.shut, 6000); } },
    step(dt, me) { if (!me || g.save.box !== 'mine' || g.has('sound')) return; const f = s.far ?? 0; if (f > .55 && told < 2) { told = 2; g.say(SAID.loose, 5000); } if (f > .84) g.offer('sound', w, g.ahead(2)); },
    draw(V) {
      if (!V.mode || g.save.box !== 'mine') return; const f = s.far ?? 0, k = ease(.30, .84, f), gone = ease(.84, .95, f); if (gone >= 1) return;
      // Carried before the breast, a little to the right; its six sides drift off as the hill lets go of them.
      const T0 = this.time, h = .19, a = .55 + .25 * k * Math.sin(T0 * .7), hor = [V.r[0], 0, V.r[2]], fw = [-hor[2], 0, hor[0]], X = hor.map((v, i) => v * Math.cos(a) + fw[i] * Math.sin(a)), Z = hor.map((v, i) => -v * Math.sin(a) + fw[i] * Math.cos(a)), Y = [0, 1, 0], c = V.pos.map((p, i) => p + V.f[i] * 1.15 + V.r[i] * .40 - V.u[i] * (.46 - .22 * k) + (i === 1 ? .012 * Math.sin(T0 * 2) : 0));
      const set = [[Z, -1, X, Y], [X, -1, Z, Y], [X, 1, Z, Y], [Y, 1, X, Z], [Z, 1, X, Y], [Y, -1, X, Z]]; set.forEach(([n, sg, A, B], i) => {
        const far = h + k * (.10 + .16 * i / 5) + gone * 1.2, wob = k * .5 * Math.sin(T0 * (.6 + .13 * i) + i), p = c.map((v, j) => v + n[j] * sg * far + Y[j] * k * .12 * Math.sin(T0 * .9 + i * 2)), sc = i === 0 ? 1 : -1, tone = wood.map((v, j) => mix(v, tones[i][j], k) / 230);
        T.paper(faces[i], A.map((v, j) => (v * Math.cos(wob) + n[j] * Math.sin(wob)) * h * (i === 0 || i === 3 ? 1 : sc)), B.map((v) => v * h), { pose: [...p, 0], pale: tone, show: 1 - gone });
      });
    },
  };
}
