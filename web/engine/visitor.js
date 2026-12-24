// The visitor: where they stand, how they move, what stops them, and the guided walks.
import { clamp, mix, ease, inward, outward } from './gl.js';
import { scene } from './scene.js';

export const S = { world: null, x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, tour: null, frozen: false };
export const on = { cross: () => {}, tour: () => {} };                  // main.js listens here

// ---------- places, whichever world they are in ----------
// The gallery's floor plan is the one map everything shares. These carry a spot out to it and back.
export function toHall(w, x, z, yaw = 0) { while (w.parent) { const K = w.D.K, q = outward(w.pose, [x / K, 0, z / K]); x = q[0]; z = q[2]; yaw += w.pose.yaw; w = w.parent; } return [x, z, yaw]; }
export function fromHall(w, x, z, yaw = 0) { if (!w.parent) return [x, z, yaw]; [x, z, yaw] = fromHall(w.parent, x, z, yaw); const K = w.D.K, q = inward(w.pose, [x, 0, z]); return [q[0] * K, q[2] * K, yaw - w.pose.yaw]; }
export const sizeOf = (w) => { let k = 1; while (w.parent) { k *= w.D.K; w = w.parent; } return k; };   // metres here per metre in the hall
const nearFrame = (x, z, { HW }) => .10 * Math.exp(-(((z - 3.2) / .5) ** 2)) * (Math.abs(x) < HW ? 1 : 0);   // a small step up, over the frame
export function eyeHeight() {
  const w = S.world, { x, z } = S; let y = w.height(x, z) + w.eye(x, z); if (w.parent) y += nearFrame(x / w.D.K, z / w.D.K, w.D.hung) * w.D.K; for (const c of w.kids) { const [a, , b] = inward(c.pose, [x, 0, z]); y += nearFrame(a, b, c.D.hung); } return y;
}
export function place(w, x, z, yaw = 0, pitch = 0) { const from = S.world; Object.assign(S, { world: w, x, z, yaw, pitch, vx: 0, vz: 0 }); S.y = eyeHeight(); if (from !== w) on.cross(w, from); }
export const front = (w, back = 0) => [w.parent, ...((q) => [q[0], q[2]])(outward(w.pose, [0, 0, -back])), w.pose.yaw];      // standing before a picture

function enter(c, [x, , z]) { const K = c.D.K, from = S.world; c.def.enter?.(); Object.assign(S, { world: c, x: x * K, z: z * K, y: (S.y - (c.pose.y || 0)) * K, yaw: S.yaw - c.pose.yaw }); [S.vx, S.vz] = turn(S.vx * K, S.vz * K, c.pose.yaw); on.cross(c, from); }
function leave(x, z) { const w = S.world, K = w.D.K, q = outward(w.pose, [x / K, 0, z / K]); Object.assign(S, { world: w.parent, x: q[0], z: q[2], y: S.y / K + (w.pose.y || 0), yaw: S.yaw + w.pose.yaw }); [S.vx, S.vz] = turn(S.vx / K, S.vz / K, -w.pose.yaw); on.cross(w.parent, w); }
const turn = (x, z, a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];

export function walk(dx, dz) {
  const w = S.world; let x = S.x + dx, z = S.z + dz; if (w.keep) [x, z] = w.keep(x, z); const kept = w.def.walk?.(x, z, S, w); if (kept) [x, z] = kept;
  for (const c of w.kids) {                                            // pictures hanging or standing here
    if (!c.hung) continue; const { HW } = c.D.hung, a = inward(c.pose, [S.x, 0, S.z]), b = inward(c.pose, [x, 0, z]); if (a[2] === b[2] || (a[2] - 3.2) * (b[2] - 3.2) > 0) continue;
    const at = mix(a[0], b[0], (3.2 - a[2]) / (b[2] - a[2])); if (Math.abs(at) > HW + .25) continue; if (Math.abs(at) < HW - .1 && b[2] > a[2] && c.ready) return enter(c, b);
    const q = outward(c.pose, [b[0], 0, a[2]]); x = q[0]; z = q[2];     // slide along the frame
  }
  if (w.parent) {
    const { K, ZC, HW } = w.D; if (S.z !== z && (S.z - ZC) * (z - ZC) <= 0) { const at = mix(S.x, x, (ZC - S.z) / (z - S.z)); if (Math.abs(at) < HW + .25 * K) { if (Math.abs(at) < HW - .1 * K && z < S.z) return leave(x, z); z = S.z; } }
  }
  S.x = x; S.z = z;
}

// ---------- guided walks ----------
// A world's tour is [seconds, x, z, yaw, pitch, world?] in its own metres (or the named world's). It may start in front of its picture and pass through other frames.
export function tourOf(w) { return (w.def.tour ?? [[0, 0, -4, 0, 0], [5, 0, 0, 0, 0], [8, 0, 0, 0, 0], [14, 0, 6, 0, 0], [22, 0, 12, .6, 0], [30, 0, 14, 2.6, 0], [38, 0, 15, 3.4, 0]].map(([t, x, z, a, p]) => [t, x * w.D.K, z * w.D.K, a, p])).map(([t, x, z, yaw, pitch, name]) => { const v = name ? scene.worlds.get(name) : w; return [t, ...toHall(v, x, z, yaw), pitch, v]; }); }
// The corners to go by so as not to walk through a bench on the way from one place in the hall to another.
function roundBenches([x0, z0], [x1, z1]) {
  const out = []; for (const [bx, bz] of [...scene.root.plan?.benches ?? []].sort((a, b) => Math.abs(a[1] - z0) - Math.abs(b[1] - z0))) {
    let hit = false; for (let i = 1; i < 60; i++) hit ||= Math.abs(mix(x0, x1, i / 60) - bx) < .78 && Math.abs(mix(z0, z1, i / 60) - bz) < 1.6; if (!hit) continue;
    const by = (s) => [[x0, z0], [x1, z1]].filter(([, z]) => (z - bz) * s < 1.5).map(([x]) => [bx + (x < bx ? -.7 : .7), bz + s * 1.6]), long = (c) => [...c, [x1, z1]].reduce(([d, x, z], [a, b]) => [d + Math.hypot(a - x, b - z), a, b], [0, x0, z0])[0], [a, b] = [by(1), by(-1)], way = long(a) < long(b) ? a : b;
    out.push(...way.filter(([x], i) => !i || x !== way[i - 1][0])); [x0, z0] = out.at(-1) ?? [x0, z0];
  }
  return out;
}
export function startTour(w, { lead = true } = {}) {
  const keys = tourOf(w), [hx, hz, ha] = toHall(S.world, S.x, S.z, S.yaw); w.reset(); const first = keys[0], way = [[hx, hz], ...(lead && !S.world.parent ? roundBenches([hx, hz], [first[1], first[2]]) : []), [first[1], first[2]]], far = way.map(([x, z], i) => (i ? Math.hypot(x - way[i - 1][0], z - way[i - 1][1]) : 0)), gap = far.reduce((a, b) => a + b), turnBy = Math.atan2(Math.sin(first[3] - ha), Math.cos(first[3] - ha)), t0 = lead ? clamp(gap / 1.6 + Math.abs(turnBy) * .8, .6, 9) : 0;
  let gone = 0; const all = lead ? [...way.slice(0, -1).map(([x, z], i) => { const k = (gone += far[i]) / (gap || 1); return [t0 * k, x, z, first[3] - turnBy * (1 - k), S.pitch * (1 - k), S.world]; }), ...keys.map(([t, ...r]) => [t + t0, ...r])] : keys;
  if (!lead) { const [, x, z, yaw, pitch] = keys[0], [lx, lz, la] = fromHall(w.parent, x, z, yaw); place(w.parent, lx, lz, la, pitch); } S.vx = S.vz = 0; S.tour = { world: w, keys: all, t: 0, length: all[all.length - 1][0], goals: [...new Set(keys.map((k) => k[5]))] }; on.tour(S.tour);
}
// Start a walk as soon as the world has said where it leads, unless the visitor has done something else meanwhile.
export async function askTour(w, o) { const mine = ++wish; await w.learn().catch(() => {}); if (mine === wish) startTour(w, o); }
let wish = 0; export function stopTour() { wish++; if (!S.tour) return; S.tour = null; S.yaw = Math.atan2(Math.sin(S.yaw), Math.cos(S.yaw)); on.tour(null); }
export function tourAt(keys, t) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++;
  const p = (k) => keys[clamp(k, 0, keys.length - 1)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), h = c[0] - b[0], u = clamp((t - b[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u;
  return [1, 2, 3, 4].map((k) => { const m0 = b === a ? 0 : (c[k] - a[k]) / (c[0] - a[0]) * h, m1 = d === c ? 0 : (d[k] - b[k]) / (d[0] - b[0]) * h; return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m1; });
}

// ---------- every frame ----------
// want: { x, z, turn, fast } from the keys, the mouse or a thumb.
export function move(dt, want) {
  if (S.tour) {
    const T = S.tour, next = T.goals.find((g) => !g.ready); let held = false; if (next && next !== S.world) { const [x, z] = fromHall(next.parent, ...toHall(S.world, S.x, S.z)), [a, , b] = inward(next.pose, [x, 0, z]); held = Math.abs(a) < 4 && b > -.2 && b < 3.2; } if (held && next.failed) return stopTour(); if (!held) T.t += dt;     // wait before a picture that is still being hung; one that can't be had is as far as this walk goes
    const [hx, hz, ha, pitch] = tourAt(T.keys, T.t), [x, z] = fromHall(S.world, hx, hz); walk(x - S.x, z - S.z); S.yaw = fromHall(S.world, hx, hz, ha)[2]; S.pitch = pitch; if (T.t > T.length) stopTour();
  } else {
    S.yaw += want.turn * dt * 1.5; const size = Math.max(1, S.world.eye(S.x, S.z) / 1.6), sp = (want.fast ? 4.6 : 2.1) * size / Math.max(1, Math.hypot(want.x, want.z)), k = 1 - Math.exp(-dt * 9), c = Math.cos(S.yaw), s = Math.sin(S.yaw);
    S.vx += ((want.x * c + want.z * s) * sp - S.vx) * k; S.vz += ((want.z * c - want.x * s) * sp - S.vz) * k; const v = Math.hypot(S.vx, S.vz);
    if (v > .004) for (let n = Math.ceil(v * dt / size / .01), i = 0; i < n; i++) walk(S.vx * dt / n, S.vz * dt / n);      // in steps of a centimetre at most: a frame that took long would carry the visitor through whatever is thinner than its one long step, and between two trees that are too close
  }
  S.y += (eyeHeight() - S.y) * (1 - Math.exp(-dt * 12)); const right = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)];
  for (const w of [scene.root, ...scene.worlds.values()]) if (w.ready && (w === S.world || w.seen >= scene.frame - 1)) w.step(dt, w === S.world ? { x: S.x, y: S.y, z: S.z, right } : null);
}
// The picture the visitor is standing before, if any.
export function facing() {
  let best = null, score = 0; for (const c of S.world?.kids ?? []) { if (!c.hung) continue; const [x, , z] = inward(c.pose, [S.x, 0, S.z]), d = Math.hypot(x, z - 3.2), look = ((-x) * Math.sin(S.yaw - c.pose.yaw) + (3.2 - z) * Math.cos(S.yaw - c.pose.yaw)) / Math.max(d, .1); if (z > 3.2 || d > 9.5 || look < .55) continue; const s = look / (1 + d * .25); if (s > score) { score = s; best = c; } } return best;
}
