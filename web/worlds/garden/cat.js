// The black cat that crosses his lawn. About 280 strokes hung on a few bones: it walks, trots off when you come too near, sits down, looks round, and goes home before you do.
import { clamp, mix, ease, random } from '../../engine/gl.js';
import { packTint } from '../../engine/brush.js';
const TAU = Math.PI * 2, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
const HOME = [-.78, 4.92, Math.PI / 2], WAIT = [-.95, 4.98], SPOTS = [[2.9, 5.6], [2.75, 7.6], [1.6, 11.6], [-.3, 12.6], [-2.3, 11.2], [-1.9, 8.6], [-2.9, 14.6], [-.6, 16.6], [-2.6, 18.8], [-6.2, 17.6], [-1.6, 23], [-5.4, 29.6], [.6, 32.5], [-1.5, 36.6], [6.6, 35.6], [-8, 35.4], [3.6, 1.8], [-3.4, 1.6], [2.2, -5.6], [-2.4, -5.2], [6.4, -4.2]];

// What it does, one thing at a time: going to its goal, sitting (wait: seconds yet), or fleeing to its goal. guided, whether that goal is home, goes with any of them.
const GOING = { is: 'going' }, FLEEING = { is: 'fleeing' }, sitting = (wait) => ({ is: 'sitting', wait });

export function makeCat(atlas, keep) {
  const rnd = random(77), R = atlas.ranges, from = (n) => R[n][0] + (rnd() * R[n][1] | 0), S = [];
  const add = (bone, t, a, r, L, W, rgb, grp = rnd() < .6 ? 'yew' : 'bush_dark', along = 1) => { const i = from(R[grp] ? grp : 'bush_dark'), c = atlas.strokes[i]; S.push({ bone, t, a, r, L, W, along, i, rank: rnd(), tint: packTint(...rgb.map((v, k) => v / Math.max(c[4 + k], 12))) }); };
  const fur = (a) => { const up = Math.sin(a), k = rnd(); return up > .55 && k < .4 ? [74, 86, 108] : k < .22 ? [46, 48, 58] : [17, 19, 25]; };
  const coat = (bone, n, r, L, W) => { for (let i = 0; i < n; i++) { const a = rnd() * TAU; add(bone, (i + rnd()) / n, a, r * (.55 + .45 * rnd()), L, W, fur(a)); } };
  coat('body', 104, 1, .09, .04); coat('neck', 22, 1, .07, .034); coat('head', 34, 1, .042, .026);
  for (const s of ['tail0', 'tail1', 'tail2', 'tail3']) coat(s, 8, 1, .085, .028); for (const s of ['fl', 'fr', 'bl', 'br']) { coat(s + '0', s[0] === 'b' ? 12 : 7, 1, s[0] === 'b' ? .085 : .075, s[0] === 'b' ? .042 : .03); coat(s + '1', 7, 1, .075, .026); }
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) add('ear' + s, .2 + .3 * i, 0, 0, .042 - .008 * i, .032 - .009 * i, [20, 22, 28]); add('ear' + s, .4, 0, 0, .03, .011, [98, 84, 88]); add('eye' + s, .5, 0, 0, .017, .013, [196, 206, 96], 'lawn_light'); }
  const shade = 9; for (let i = 0; i < shade; i++) add('shadow', rnd(), rnd() * TAU, rnd(), .24, .07, [44, 62, 46], 'lawn_dark');
  const data = new Float32Array(S.length * 16), c = { data, at: [...HOME], v: 0, step: 0, sit: 0, does: GOING, goal: null, look: 0, wag: 0, stuck: 0, guided: false };

  // ---------- where the bones are ----------
  function pose() {
    const [x, z, h] = c.at, fx = Math.sin(h), fz = Math.cos(h), sit = c.sit, ph = c.step, run = clamp(c.v / 1.6, 0, 1), go = clamp(c.v / .35, 0, 1) * (1 - sit), W = (f, y, s) => [x + fx * f + fz * s, y, z + fz * f - fx * s], bob = .008 * Math.sin(ph * 2) * go, B = {};
    const hip = [mix(-.135, -.10, sit), mix(.235 + bob, .105, sit), .012 * Math.sin(ph) * go], sh = [mix(.135, .075, sit), mix(.228 - bob, .262, sit), -.012 * Math.sin(ph) * go], nod = .012 * Math.sin(ph * 2 + 1) * go, head = [mix(.262, .115, sit), mix(.292 + nod, .392, sit), 0], ly = c.look * .9, hx = Math.cos(ly), hs = Math.sin(ly);
    B.body = [W(...hip), W(...sh), mix(.074, .084, sit), mix(.066, .062, sit)]; B.neck = [W(...sh), W(head[0] - .015, head[1], 0), .055, .042]; const face = (f, y, s) => W(head[0] + f * hx - s * hs, head[1] + y, f * hs + s * hx); B.head = [face(-.035, 0, 0), face(.052, -.008, 0), .046, .03];
    for (const s of [-1, 1]) { B['ear' + s] = [face(-.004, .030, s * .025), face(-.010, .066, s * .034), 0, 0]; B['eye' + s] = [face(.05, .012, s * .017), face(.052, .016, s * .024), 0, 0]; }
    const legs = [['fl', sh, .03, 0], ['fr', sh, -.03, .5], ['bl', hip, .036, .75], ['br', hip, -.036, .25]];
    for (const [n, [f, y, s0], s, o] of legs) { const hind = n[0] === 'b', p = ph + o * TAU, reach = mix(.055, .10, run) * go, foot = [f + (hind ? -.01 : .012) + Math.sin(p) * reach, Math.max(0, Math.cos(p)) * mix(.03, .06, run) * go + .012, s], top = [f, y - .02, s0 + s], knee = [mix(top[0], foot[0], .5) + (hind ? -.035 : .012), mix(top[1], foot[1], .48), s];
      const sf = hind ? [[-.04, .10, s * 1.7], [.045, .03, s * 1.9], [.10, .014, s * 1.7]] : [[sh[0], sh[1] - .03, s], [.085, .13, s], [.098, .012, s * .9]], q = [top, knee, foot].map((v, i) => lerp(v, sf[i], sit)); B[n + '0'] = [W(...q[0]), W(...q[1]), hind ? .04 : .022, hind ? .026 : .015]; B[n + '1'] = [W(...q[1]), W(...q[2]), hind ? .018 : .013, .012]; }
    let p = [hip[0] - .05, hip[1] + .02, 0]; const w1 = Math.sin(c.wag) * .5 + Math.sin(c.wag * .37) * .5; for (let i = 0; i < 4; i++) { const k = (i + 1) / 4, a = mix(-.12 + .16 * i + .12 * w1, 0, sit), q = sit > .5 ? [-.13 + .10 * k * k + .02 * i, .02 + .006 * i, (.06 + .10 * Math.sin(k * 2.4)) * (1 + .25 * w1)] : [p[0] - .085 * Math.cos(a), p[1] + .085 * Math.sin(a), .045 * w1 * k], e = lerp([p[0] - .085 * Math.cos(a), p[1] + .085 * Math.sin(a), .045 * w1 * k], [-.13 + .11 * k * k, .022, (.05 + .11 * Math.sin(k * 2.4)) * (1 + .2 * w1)], sit); B['tail' + i] = [W(...p), W(...e), .017 - .002 * i, .015 - .002 * i]; p = e; }
    B.shadow = [W(-.17, .015, .05), W(.2, .015, .05), .1, .09];
    S.forEach((s, i) => {
      const [a, b, r0, r1] = B[s.bone], d = b.map((v, k) => v - a[k]), l = Math.hypot(...d) || 1, u = d.map((v) => v / l), sx = Math.abs(u[1]) > .9 ? [1, 0, 0] : [u[2], 0, -u[0]], sl = Math.hypot(...sx), r = mix(r0, r1, s.t) * s.r * (s.bone === 'body' ? .72 + .4 * Math.sin(Math.PI * clamp(s.t, .02, .98)) : s.bone === 'head' ? .7 + .42 * Math.sin(Math.PI * clamp(s.t, .1, .9)) : 1), ca = Math.cos(s.a) * r / sl, sa = Math.sin(s.a) * r, up = [u[1] * sx[2], u[2] * sx[0] - u[0] * sx[2], -u[1] * sx[0]].map((v) => v / sl * (Math.abs(u[1]) > .9 ? 1 : -1)), flat = s.bone === 'shadow';
      const y = flat ? .016 : 0, P = [a[0] + d[0] * s.t + sx[0] * ca + (flat ? 0 : up[0] * sa), flat ? y : .022 + .022 * sit + Math.max(.006, a[1] + d[1] * s.t + sx[1] * ca + Math.abs(up[1]) * sa), a[2] + d[2] * s.t + sx[2] * ca + (flat ? 0 : up[2] * sa)];
      data.set([...P, 0, ...u, s.L, 0, flat ? 1 : 0, 0, s.W, s.i, s.tint, 0, 1], i * 16);
    });
  }
  // ---------- what it wants ----------
  c.home = () => { Object.assign(c, { at: [...HOME], v: .4, step: 0, wag: 0, sit: 0, does: GOING, goal: [...SPOTS[0]], look: 0, stuck: 0, guided: false, seen: 0 }); pose(); };
  c.advance = (dt, me, open) => {
    c.wag += dt * 2.1; c.seen += dt; let [x, z, h] = c.at; const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz) || .01;
    if (d < 1.45 && c.does !== FLEEING) { c.does = FLEEING; c.stuck = 0; let best = -9; for (const q of SPOTS) { const ex = q[0] - x, ez = q[1] - z, l = Math.hypot(ex, ez); if (l < 1.8 || l > 9) continue; const s = (ex * dx + ez * dz) / (l * d) - .05 * l + .2 * rnd(); if (s > best) { best = s; c.goal = q; } } }
    if (c.does === FLEEING && d > 3.4) c.does = GOING;
    const home = open && Math.hypot(me.x - .1, me.z - 4.75) > 2.2; if (home && !c.guided && c.does !== FLEEING) { c.guided = true; c.goal = WAIT; c.does = GOING; } if (!open) c.guided = false;
    const { wait } = c.does, sits = wait > 0; if (sits) { const left = d < 2 ? Math.min(wait - dt, 1.4) : wait - dt; if (left > 0) c.does = sitting(left); else { c.does = GOING; next(me); } }
    else {
      const gx = c.goal[0] - x, gz = c.goal[1] - z, gd = Math.hypot(gx, gz); let bend = turn(Math.atan2(gx, gz) - h); const fast = c.does === FLEEING ? 1.75 : c.guided && gd > 7 ? 1.25 : .52, sp = fast * (c.sit > .25 ? 0 : 1) * (Math.abs(bend) > 1.2 ? .45 : 1); c.v += (sp - c.v) * (1 - Math.exp(-dt * 5)); h += clamp(bend, -dt * 3, dt * 3) * (c.sit > .4 ? 0 : 1);
      const [nx, nz] = keep(x + Math.sin(h) * c.v * dt, z + Math.cos(h) * c.v * dt, .1), went = Math.hypot(nx - x, nz - z); if (went < c.v * dt * .55 && c.sit < .2) { c.stuck += dt; h += dt * 2.4 * (c.stuck % 3 < 1.5 ? 1 : -1); } else c.stuck = Math.max(0, c.stuck - dt * .5); x = nx; z = nz; c.step += went * TAU / mix(.27, .5, clamp(c.v / 1.6, 0, 1));
      if (gd < .3 || c.stuck > 4) { c.stuck = 0; if (c.does === FLEEING) next(me); else c.does = sitting(c.guided ? 9 : 4 + 6 * rnd()); }
    }
    if (sits) c.v *= Math.exp(-dt * 7); c.sit += clamp(sits - c.sit, -dt * 2.2, dt * 1.7); if (c.sit > .5) { const to = Math.atan2(-dx, -dz), off = turn(to - h); if (Math.abs(off) > 1.2) h += clamp(off, -dt * .5, dt * .5); }
    const to = d < 9 ? clamp(turn(Math.atan2(-dx, -dz) - h), -1.15, 1.15) * (c.sit > .4 || Math.sin(c.seen * .6) > .6 ? 1 : 0) : 0; c.look += (to - c.look) * (1 - Math.exp(-dt * 4)); c.at = [x, z, h];
  };
  const next = (me) => { if (c.guided && Math.hypot(c.at[0] - WAIT[0], c.at[1] - WAIT[1]) > .6) { c.goal = WAIT; return; } if (c.guided) { c.does = sitting(8); return; } const list = SPOTS.filter((q) => { const m = Math.hypot(q[0] - me.x, q[1] - me.z), l = Math.hypot(q[0] - c.at[0], q[1] - c.at[1]); return m > 2.6 && m < 9 && l > 1.5 && l < 12; }); c.goal = list.length ? list[rnd() * list.length | 0] : SPOTS[rnd() * SPOTS.length | 0]; };
  c.home();
  return { data, home: c.home, get at() { return c.at; }, step: (dt, me, open) => { for (let t = Math.min(dt, .1); t > 1e-4; t -= .034) c.advance(Math.min(t, .034), me, open); pose(); }, inner: c };
}
