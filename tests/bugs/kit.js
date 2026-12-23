// What the properties are written with: seeded chance, places to stand, and pictures you can measure.
import { inward, outward } from '/engine/gl.js';
import { move, eyeHeight, startTour, stopTour, tourAt, toHall, fromHall } from '/engine/visitor.js';
export { inward, outward, move, eyeHeight, startTour, stopTour, tourAt, toHall, fromHall };
export const p = window.portal, probe = window.probe, S = p.S, root = p.scene.root, view = document.getElementById('view'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const say = (name, body) => fetch('/_bugs/say/' + name, { method: 'POST', body });
export const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms));

// ---------- chance, the same every time ----------
export const rand = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const seedOf = (...words) => { let h = 2166136261; for (const c of words.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const round = (x, n = 3) => +x.toFixed(n);

// ---------- places ----------
// Every world as it was when the page opened: chance, clocks, and whatever has moved.
export function fresh(time = 0) { Math.random = rand(1); for (const w of p.worlds.values()) { w.reset(); w.time = time; if (w.ready) w.step(0, null); } root.time = 0; }
// Stand before a picture: x to the right of its middle, z towards it, in hall metres. The painter's own place is (0, 0); the canvas is at z = 3.2.
export function before(w, x, z, yaw = 0, pitch = 0) { const q = outward(w.pose, [x, 0, z]); p.place(w.parent, q[0], q[2], yaw + w.pose.yaw, pitch); }
// Everything that must be on the card to draw a world and what is around it.
export function around(w) { const near = new Set([w, ...p.tourOf(w).map((k) => k[5]).filter((v) => v !== root)]); for (const v of [...near]) { for (let q = v.parent; q && q !== root; q = q.parent) near.add(q); for (const c of v.kids) near.add(c); } return [...near].map((v) => v.name); }

// ---------- pictures ----------
// Draw what the visitor sees now. c: the colours, 4 bytes a pixel, bottom row first. z: metres ahead of the visitor, when asked for (1e9 = nothing there).
export function see(far = false) {
  const g = probe.gl, w = view.width, h = view.height; probe.want = far; probe.z = null; p.render(); const c = new Uint8Array(view.width * view.height * 4); probe.own.bindFramebuffer.call(g, g.FRAMEBUFFER, null); probe.own.readPixels.call(g, 0, 0, view.width, view.height, g.RGBA, g.UNSIGNED_BYTE, c);
  const asp = view.width / view.height, half = asp > 1 ? Math.min(Math.tan(.7), Math.tan(.47) * asp) : Math.tan(.61) * Math.max(asp, .55), cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
  if (far && !probe.z) throw new Error('no distances came with the picture'); if (w !== view.width || h !== view.height) return see(far);
  return { w, h, c, z: probe.z, pos: [S.x, S.y, S.z], r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp], f: [sy * cp, sp, cy * cp], foc: [1 / half, asp / half] };
}
// The place in the visitor's world that a pixel shows.
export function placeOf(v, x, y, z = v.z[y * v.w + x]) { const a = ((x + .5) / v.w * 2 - 1) / v.foc[0] * z, b = ((y + .5) / v.h * 2 - 1) / v.foc[1] * z; return [0, 1, 2].map((i) => v.pos[i] + v.r[i] * a + v.u[i] * b + v.f[i] * z); }
// Where a place falls on the screen, in pixels, or null when it is behind the visitor.
export function pixelOf(v, X) { const d = X.map((q, i) => q - v.pos[i]), dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], z = dot(v.f); return z < .05 ? null : [(dot(v.r) / z * v.foc[0] * .5 + .5) * v.w, (dot(v.u) / z * v.foc[1] * .5 + .5) * v.h, z]; }
// Hand a picture to the person running the tests.
export async function keep(name, v) {
  const c = document.createElement('canvas'); c.width = v.w; c.height = v.h; const x = c.getContext('2d'), i = x.createImageData(v.w, v.h); for (let y = 0; y < v.h; y++) i.data.set(v.c.subarray((v.h - 1 - y) * v.w * 4, (v.h - y) * v.w * 4), y * v.w * 4); x.putImageData(i, 0, 0);
  await say(name + '.png', await new Promise((ok) => c.toBlob(ok, 'image/png')));
}
// How large to draw, in pixels.
export function size(w, h) { view.style.width = w + 'px'; view.style.height = h + 'px'; }
// How two views from the same spot differ, in patches of (2r + 1) x (2r + 1) blocks, worst first. Differences are averaged with their sign, so brush marks that shifted a little cancel out and a thing that came or went doesn't. rest: how much light and dark there is in the patch anyway, in the quieter of the two views.
export function patches(a, b, { cell = 14, r = 1, skip = null } = {}) {
  const W = a.w / cell | 0, H = a.h / cell | 0, N = W * H, s = new Float64Array(N * 3), l = new Float64Array(N * 2), q = new Float64Array(N * 2), n = new Float64Array(N), out = [];
  for (let y = 0; y < H * cell; y++) for (let x = 0; x < W * cell; x++) { const i = y * a.w + x; if (skip?.(i, x, y)) continue; const j = (y / cell | 0) * W + (x / cell | 0); n[j]++; let e = 0, f = 0; for (let k = 0; k < 3; k++) { const c = a.c[i * 4 + k], d = b.c[i * 4 + k]; s[j * 3 + k] += c - d; e += c; f += d; } e /= 3; f /= 3; l[j * 2] += e; l[j * 2 + 1] += f; q[j * 2] += e * e; q[j * 2 + 1] += f * f; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let m = 0; const d = [0, 0, 0], L = [0, 0], Q = [0, 0]; for (let v = Math.max(0, y - r); v <= Math.min(H - 1, y + r); v++) for (let u = Math.max(0, x - r); u <= Math.min(W - 1, x + r); u++) { const j = v * W + u; m += n[j]; for (let k = 0; k < 3; k++) d[k] += s[j * 3 + k]; for (let k = 0; k < 2; k++) { L[k] += l[j * 2 + k]; Q[k] += q[j * 2 + k]; } }
    if (m > cell * cell * (r + 1) ** 2) out.push({ d: Math.max(...d.map((q) => Math.abs(q / m))), rest: Math.sqrt(Math.max(0, Math.min(Q[0] / m - (L[0] / m) ** 2, Q[1] / m - (L[1] / m) ** 2))), x: x * cell, y: y * cell });
  }
  return out.sort((p, q) => q.d - p.d);
}
// Put a box round what went wrong, so that the picture shows it.
export function mark(v, list, cell = 14) { const c = v.c.slice(); for (const { x, y } of list) for (let q = 0; q < cell; q++) for (const [a, b] of [[x + q, y], [x + q, y + cell - 1], [x, y + q], [x + cell - 1, y + q]]) if (a >= 0 && b >= 0 && a < v.w && b < v.h) c.set([255, 0, 255], (b * v.w + a) * 4); return { ...v, c }; }
