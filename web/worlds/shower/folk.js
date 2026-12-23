// The people on the bridge, the raftsman, and the title slips: cut out of the print (and out of Van Gogh's copy) like paper puppets, and moved.
import { clamp, mix, ease } from '../../engine/gl.js';
import * as P from './plan.js';
const F = 1600 * 3.2 / 1.29, HOR = 640, FLOAT = 8, MAXV = 1400, near = (a, b, r) => Math.exp(-r * b) * (a);
const deckAt = (x, y) => { const dx = (x - 800) / F, dy = (HOR - y) / F; for (let z = 12; z < 90; z += .01) { const [s, v] = P.bridge(dx * z, z); if (v > -.4 && v < P.WIDE + .4 && P.EYE + dy * z <= P.arch(s)) return { s, v, z }; } return { s: 0, v: 2, z: 28 }; };
const RUN = [-7.4, 2 * P.MID + 7.4], NAMES = ['women', 'man', 'two', 'mat'], PACE = [1.55, 2.05, 1.8, 1.95];
export const RAFT = (() => { const at = (x, y) => { const z = -(P.WATER - P.EYE) * F / (y - HOR); return [(x - 800) / F * z, z]; }, a = at(78, 1286), b = at(782, 1340); return { a, b, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], man: at(276, 1300) }; })();
const QH = P.river(...RAFT.c), AX = Math.atan2(RAFT.b[1] - RAFT.a[1], RAFT.b[0] - RAFT.a[0]), ALONG = Math.atan2(P.Q[1], P.Q[0]);

export function make(scene) {
  const people = NAMES.map((n, i) => {
    const part = (set, pre) => { const q = scene.folk[n][set], home = deckAt(...q.foot); return { k: home.z / F, foot: q.foot, body: scene.cuts[pre + n], legs: q.legs.map((l, j) => ({ ...l, cut: scene.cuts[pre + n + j] })) }; }, home = deckAt(...scene.folk[n].his.foot);
    return { i, way: scene.folk[n].his.way, home, s: home.s, v: home.v, off: 0, face: 1, thin: 1, step: 0, going: 0, his: part('his', ''), vans: part('vans', 'v_') };
  });
  return { people, raft: { t: 0, lean: 0, off: [0, 0], turn: 0 }, data: new Float32Array(MAXV * FLOAT), n: 0, out: false, last: null, taken: [0, 0] };
}
const between = (a, b, dt) => (Math.abs(b - a) <= dt ? b : a + Math.sign(b - a) * dt);

// me: the visitor, or null when nobody is inside. home: whether everyone should go back to where they stand in the picture.
export function step(f, dt, me, time, home) {
  dt = Math.min(dt, .1); const jump = me && f.last && Math.hypot(me.x - f.last[0], me.z - f.last[1]) > 3.5; f.last = me ? [me.x, me.z] : f.last; f.jump = jump || (me && !f.seen); f.seen = !!me;
  const mine = me ? P.bridge(me.x, me.z) : null;
  for (const p of f.people) {
    if (jump) { p.s = home ? p.home.s : RUN[0] + (((p.home.s + p.way * (9 + p.i * 13) - RUN[0]) % 68) + 68) % 68; p.thin = 1; p.v = p.home.v; p.face = 1; }
    let want = p.way, speed = PACE[p.i], hide = 0; const d = p.home.s - p.s;
    if (home) { if (Math.abs(d) < .03) { want = 0; p.s = p.home.s; } else if (Math.abs(d) < 15) { want = Math.sign(d); speed = Math.min(3.4, .5 + Math.abs(d) * 1.6); } else hide = 1; }
    if ((p.way > 0 && p.s > RUN[1]) || (p.way < 0 && p.s < RUN[0])) hide = 2;
    p.thin = between(p.thin, hide ? 0 : 1, dt * 2.6); if (hide && p.thin === 0) p.s = hide === 1 ? p.home.s - p.way * 7 : p.way > 0 ? RUN[0] + .2 : RUN[1] - .2;       // at the end of the road the paper is turned edge-on, and turned up again at the other
    p.going = between(p.going, want ? 1 : 0, dt * 3); p.s += want * speed * dt * p.going; p.face = between(p.face, want && want !== p.way ? -1 : 1, dt * 5);
    const beat = 2 * Math.PI, rate = 5.2 + speed * 2.2; if (want) p.step += dt * rate; else { const r = Math.ceil(p.step / beat - 1e-3) * beat; p.step = Math.min(r, p.step + dt * rate); if (p.step >= r - 1e-3) p.step = 0; }
    let side = 0; if (mine) { const a = Math.abs(mine[0] - p.s), b = mine[1] - (p.home.v + p.off), a2 = Math.abs(2 * P.MID - mine[0] - p.s), b2 = P.WIDE - mine[1] - (p.home.v + p.off), room = (x, y) => (x < 2.6 ? Math.max(0, 1.25 - Math.abs(y)) * ease(2.6, .8, x) * (y > 0 ? -1 : 1) : 0); side = room(a, b) + room(a2, b2); }
    if (p.going) for (const o of f.people) for (const twin of [0, 1]) {               // they step round one another, too
      if (o === p && !twin) continue; const ov = o.home.v + o.off, a = Math.abs((twin ? 2 * P.MID - o.s : o.s) - p.s), b = p.home.v + p.off - (twin ? P.WIDE - ov : ov); if (a < 5) side += Math.max(0, 1.3 - Math.abs(b)) * ease(5, 2, a) * p.going * (b > 0 || (b === 0 && p.i > o.i) ? 1 : -1);
    }
    p.off += (clamp(p.off + side, -(p.home.v - .7), P.WIDE - .7 - p.home.v) - p.off) * (1 - Math.exp(-3 * dt)) - (side ? 0 : p.off * (1 - Math.exp(-.8 * dt)));
  }
  const r = f.raft, PER = 2 * Math.PI / .027; if (jump) r.t = home ? 0 : 60; const push = .5 + .5 * Math.sin(time * .9); r.lean = r.t > 0 ? Math.sin(time * .9 - .5) : r.lean * Math.exp(-2 * dt);
  if (home) { const to = r.t > PER / 2 ? PER : 0; r.t = between(r.t, to, dt * 14); if (r.t >= PER) r.t = 0; } else r.t = (r.t + dt * (.45 + 1.1 * push)) % PER;
  const go = (1 - Math.cos(r.t * .027)) / 2; r.off = [P.Q[0] * -go * 62, P.Q[1] * -go * 62]; r.turn = (ALONG - AX) * ease(0, .22, go);
}
// Where a point of the raft at home is now.
export const afloat = (r, [x, z]) => { const c = Math.cos(r.turn), s = Math.sin(r.turn), a = x - RAFT.c[0], b = z - RAFT.c[1]; return [RAFT.c[0] + r.off[0] + a * c - b * s, RAFT.c[1] + r.off[1] + a * s + b * c]; };

// Lay out every quad for this camera. taken(x, z): how far Van Gogh has got there, 0..1.
export function lay(f, V, taken, time, alive) {                                    // taken.raft: how much of the raft is wood and not yet, or no longer, a printed picture
  const d = f.data; let n = 0; const [ex, , ez] = V.pos;
  const put = (p, u, v, t, kind, seed) => { if (n >= MAXV) return; d.set([p[0], p[1], p[2], t, u, v, kind, seed], n++ * FLOAT); };
  const quad = (c, uv, t, kind, seed) => { const [a, b, e, g] = c; put(a, uv[0], uv[1], t, kind, seed); put(b, uv[2], uv[1], t, kind, seed); put(e, uv[2], uv[3], t, kind, seed); put(a, uv[0], uv[1], t, kind, seed); put(e, uv[2], uv[3], t, kind, seed); put(g, uv[0], uv[3], t, kind, seed); };
  // the plane a puppet stands in: parallel to the picture while seen from the painter's place, otherwise turned to the visitor
  const facing = (x, z, t) => { const dx = x - ex, dz = z - ez, L = Math.hypot(dx, dz) || 1, near = t > .5 ? Math.hypot(ex - 2 * P.C[0], ez - 2 * P.C[1]) : Math.hypot(ex, ez), k = ease(.5, 3, near), o = t > .5 ? -1 : 1, a = mix(o, dz / L, k), b = mix(0, -dx / L, k), m = Math.hypot(a, b) || 1; return [a / m, b / m, dx / L, dz / L]; };
  const puppet = (p, set, twin, t, kind) => {
    let s = p.s, v = p.home.v + p.off, head = p.way * p.face; if (twin) { s = 2 * P.MID - s; v = P.WIDE - v; head = -head; } const [x, z] = P.onBridge(s, v), y = Math.abs(s - P.MID) < P.END ? P.arch(s) : P.ground(x, z), [rx, rz, fx, fz] = facing(x, z, twin && kind ? 1 : 0), scr = head * (P.U[0] * rx + P.U[1] * rz), flip = clamp(scr * p.way * 6, -1, 1), w = (Math.abs(flip) < .8 ? .8 * Math.sign(flip || 1) : flip) * p.thin;
    if (Math.abs(w) < .02) return; const q = set, [X, Y] = q.foot, swing = q.legs.map((l, j) => { const amp = Math.abs(l.a) < .12 ? (j & 1 ? -.24 : .24) : l.a, c = Math.cos(p.step + (l.who || 0) * 1.9); return (amp * 1.15 * c * p.going + l.a * (1 - p.going)) - l.a; });
    let low = -1e9; q.legs.forEach((l, j) => { const a = l.a + swing[j]; low = Math.max(low, l.p[1] + l.r * Math.cos(a)); }); const rest = Math.max(...q.legs.map((l) => l.p[1] + l.r * Math.cos(l.a))), lift = low - rest, tilt = -.05 * p.going * Math.sin(p.step * 2) * .5;
    const at = (a, b, o) => { const u = (a - X) * q.k * w, h = (Y - b + lift) * q.k; return [x + rx * u - fx * o, y + h, z + rz * u - fz * o]; };
    q.legs.forEach((l, j) => { const [a, b, c, e, ...uv] = l.cut, cs = Math.cos(swing[j]), sn = Math.sin(swing[j]), turn = (u, h) => { const du = u - l.p[0], dh = h - l.p[1]; return at(l.p[0] + du * cs + dh * sn, l.p[1] - du * sn + dh * cs, .004 * j); }; quad([turn(a, b), turn(c, b), turn(c, e), turn(a, e)], uv, t, kind, .3 + j * .1); });
    const [a, b, c, e, ...uv] = q.body; quad([at(a, b, .05), at(c, b, .05), at(c, e, .05), at(a, e, .05)], uv, t, kind, .9);
  };
  for (const twin of [0, 1]) {
    for (const p of f.people) { const [x, z] = P.onBridge(twin ? 2 * P.MID - p.s : p.s, 2.7), t = taken(x, z, .15 + .2 * p.i); if (t < 1) puppet(p, p.his, twin, t, 0); if (t > 0) puppet(p, p.vans, twin, t, 1); }
    const r = f.raft, [mx, mz] = afloat(r, RAFT.man), [x, z] = twin ? P.turned(mx, mz) : [mx, mz], t = taken(x, z, .5);
    for (const kind of [0, 1]) { if (kind ? t <= 0 : t >= 1) continue; const cut = f.cuts[kind ? 'v_sailor' : 'sailor'], [X, Y] = kind ? [345, 1306] : [276, 1300], [rx, rz, fx, fz] = facing(x, z, twin && kind ? 1 : 0), k = RAFT.man[1] / F, a = r.lean * .09, cs = Math.cos(a), sn = Math.sin(a), way = Math.sign((twin ? -1 : 1) * (rx * P.Q[0] + rz * P.Q[1])) || 1, at = (u, h) => { const du = (u - X) * k * way, dh = (Y - h) * k; return [x + rx * (du * cs + dh * sn) - fx * .5, P.WATER + .28 * (1 - (twin ? kind * taken.raft2 : taken.raft)) + dh * cs - du * sn, z + rz * (du * cs + dh * sn) - fz * .5]; }, [x0, y0, x1, y1, ...uv] = cut; quad([at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], uv, t, kind, .4); }
  }
  for (const twin of [0, 1]) if (twin ? taken.raft2 > 0 : taken.raft > 0) {                                                          // the raft as printed, lying on the water: the picture's own pixels, for as long as the visitor stands at the frame
    const [x0, y0, x1, y1, u0, v0, u1, v1] = f.cuts[twin ? 'v_raft' : 'raft'], r = f.raft, NX = 6, NY = 5, at = (i, j) => { const x = mix(x0, x1, i / NX), y = mix(y0, y1, j / NY), z = -(P.WATER + .1 - P.EYE) * F / (y - HOR), c = afloat(r, [(x - 800) / F * z, z]), [a, b] = twin ? P.turned(...c) : c; return [a, P.WATER + .1, b]; };
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) quad([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], [mix(u0, u1, i / NX), mix(v0, v1, j / NY), mix(u0, u1, (i + 1) / NX), mix(v0, v1, (j + 1) / NY)], twin ? taken.raft2 : 1 - taken.raft, twin, .7);
  }
  // the three slips with the title and the signature, hung in the air where the print has them
  for (const [name, z, seed] of [['yellow', 30, 1], ['red', 29.8, 2.2], ['sign', 19.5, 4]]) {
    const [x0, y0, x1, y1, u0, v0, u1, v1] = f.cuts[name], N = 7, e = (x, y, t) => { const sway = (Math.sin(time * .8 + seed + t * 1.6) * .09 + Math.sin(time * 1.7 + seed * 3 + t * 3) * .03) * t * alive * z / 20, tw = Math.sin(time * .55 + seed * 2) * .10 * alive * (x === x0 ? -1 : 1) * t; return [(x - 800) / F * z + sway * .5, P.EYE + (HOR - y) / F * z, z + sway + tw]; };
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, y = (t) => mix(y0, y1, t), v = (t) => mix(v0, v1, t); quad([e(x0, y(a), a), e(x1, y(a), a), e(x1, y(b), b), e(x0, y(b), b)], [u0, v(a), u1, v(b)], taken((x0 - 800) / F * z, z, .3), 2, seed); }
  }
  f.n = n; return n;
}
export const LAYOUT = [4, 4], ROOM = MAXV * FLOAT;
