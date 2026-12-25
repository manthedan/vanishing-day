// What the game puts into the painted worlds and into the hall. Three kinds of thing, all drawn straight after the world they stand in,
// against its depth, so that wheat, walls and people can stand in front of them:
//   daubs   strokes of plain paint, each a row of 16 numbers: place, seed | direction, length | normal (0 0 0: it faces you), width | colour, how much of it is laid
//   sheets  a flat piece with a picture on it: paper, print, a cut-out letter. It can fold in the middle, like wings, or curl
//   solids  boxes with plain colours
import { gl, compile, texture, buffer, refill, cards, triangles, random, clamp, glaze, solid as solid_ } from '../engine/gl.js';
import { common, inputs, corner, bristles } from '../engine/shaders.js';
import { eyes } from '../engine/world.js';
import { mesh } from '../engine/frame.js';
import { vec } from '../engine/brush.js';
const { add, cross, unit, len } = vec;

// Where a thing of this world is when it is seen from the hall: flattened towards the canvas like everything else there.
const place = `uniform vec3 uE, uPale; uniform vec4 uPose; uniform float uShow;
vec3 stand(vec3 p) { float c = cos(uPose.w), s = sin(uPose.w); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + uPose.xyz; }   // uPose: where the thing stands, and which way it is turned
vec3 swing(vec3 p) { float c = cos(uPose.w), s = sin(uPose.w); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }
vec3 seen(vec3 X, out float fl) { fl = uMode == 0 ? flatten(max(X.z, .1)) : 1.; return uE + (X - uE) * fl; }`;
const daub = [common(null) + place + `
${inputs(4)}
uniform vec4 uSway; out vec2 vQ; out vec3 vC; out float vG, vSeed, vAsp;           // uSway: how far, how fast, and how much for every metre of height
void main() {
  vec2 q = ${corner}; vec3 X = a0.xyz; float seed = fract(a0.w), fl; X.x += sin(uTime * uSway.y + a0.w * 6.3 * uSway.w) * uSway.x * (uSway.z > 0. ? max(X.y, 0.) * uSway.z : 1.);
  X = stand(X); vec3 dir = swing(a1.xyz), n = swing(a2.xyz), C = seen(X, fl); float L = a1.w, W = a2.w; vG = a3.w * uShow; vSeed = seed; vAsp = L / max(W, 1e-4); vC = a3.rgb * uPale;
  vec3 v = toView(C); if (cut(X) || vG <= 0. || v.z < .08) { gl_Position = vec4(2, 2, 2, 1); return; }
  if (dot(n, n) < .01) {
    vec2 a = vec2(dot(dir, uR), dot(dir, uU)); float al = length(a); a = al > 1e-3 ? a / al : vec2(1., 0.);
    gl_Position = projCard(C, (a * q.x * L * clamp(al, .45, 1.) + vec2(-a.y, a.x) * q.y * W) * .5 * fl, (.01 + seed * .03) * fl);
  } else {
    vec3 P = C + (normalize(dir) * q.x * L + normalize(cross(n, dir)) * q.y * W) * .5 * fl, u = toView(P); gl_Position = proj(u); vec4 b = proj(vec3(u.xy, max(u.z - (.012 + .02 * seed) * fl - .0015 * u.z, .055))); gl_Position.z = b.z / b.w * gl_Position.w;
  }
  vQ = q;
}`, common(null) + `
in vec2 vQ; in vec3 vC; in float vG, vSeed, vAsp; out vec4 o; uniform float uRound;
void main() {
  ${bristles}; float m = min((1. - abs(vQ.x) - .16 * br) * vAsp, 1. - abs(vQ.y) - .24 * br2);
  if (uRound > .5) m = (1. - length(vQ) - .10 * vnoise(vQ * 3. + vSeed * 60.)) * 1.2; else m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.);
  float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard;
  float ridge = vnoise(vec2(vQ.y * 7. + vSeed * 40., vQ.x * vAsp * .5 + vSeed * 9.)) * .6 + vnoise(vec2(vQ.y * 19. + vSeed * 70., vQ.x * vAsp * .9)) * .4; o = vec4(vC * (.80 + .40 * ridge), a);
}`];
const sheet = [common(null) + place + `
uniform vec3 uA, uB; uniform vec2 uFold; out vec2 vUV; out vec3 vN;                // half its width and half its height, as directions; how far it is folded about the middle, and curled
void main() {
  int c = gl_VertexID; float x = (float(gl_InstanceID) + float(c >> 1)) / 16. * 2. - 1., y = float(c & 1) * 2. - 1.; vec3 A = uA, B = uB, n = normalize(cross(A, B)); float w = length(A), s = sign(x) * uFold.x, fl;
  vec3 p = A * x * (abs(uFold.x) > 0. ? cos(uFold.x) : 1.) + n * w * (abs(x) * sin(uFold.x) + uFold.y * (x * x - .33)) + B * y; vN = normalize(swing(n - A / w * s)); vec3 X = stand(p), C = seen(X, fl), v = toView(C); gl_Position = proj(v);
  if (v.z > .06) { vec4 b = proj(vec3(v.xy, max(v.z - .012 * fl - .001 * v.z, .055))); gl_Position.z = b.z / b.w * gl_Position.w; } if (cut(X)) gl_Position = vec4(2, 2, 2, 1);
  vUV = vec2(x * .5 + .5, .5 - y * .5);
}`, common(null) + `
uniform sampler2D uImg; uniform vec3 uPale; uniform float uShow, uLit; uniform vec2 uGlaze; in vec2 vUV; in vec3 vN; out vec4 o;       // uLit: how much the light from above models it. uGlaze: no paper but the shine on varnish, how strong and where
void main() { if (uGlaze.x > 0.) { float q = vUV.x + vUV.y * .7 - uGlaze.y; o = vec4(.95, .965, 1., uGlaze.x * (exp(-q * q * 60.) + .4 * exp(-pow((q - .24) * 26., 2.)))); return; }
  vec4 t = texture(uImg, vUV); float w = max(fwidth(t.a) * .7, .05), a = smoothstep(.45 - w, .45 + w, t.a) * uShow; if (a < .1) discard; o = vec4(t.rgb / max(t.a, .01) * uPale * mix(1., .72 + .28 * abs(vN.y) + .10 * vN.x, uLit), a); }`];
const solid = [common(null) + place + `
layout(location = 0) in vec3 a0; layout(location = 1) in vec3 a1; layout(location = 2) in vec3 a2; out vec3 vN, vC, vX;
void main() { float fl; vec3 X = stand(a0); vX = a0; vN = swing(a1); vC = a2; gl_Position = cut(X) ? vec4(2, 2, 2, 1) : proj(toView(seen(X, fl))); }`, common(null) + `
uniform vec3 uPale; in vec3 vN, vC, vX; out vec4 o;
void main() { vec3 n = normalize(vN); vec2 p = abs(n.y) > .7 ? vX.xz : abs(n.x) > abs(n.z) ? vX.zy : vX.xy; float g = vnoise(p * vec2(6., 46.)) * .6 + vnoise(p * vec2(19., 7.)) * .4; o = vec4(vC * uPale * (.72 + .24 * max(n.y, 0.) + .16 * abs(n.x) + .06 * n.z) * (.86 + .28 * g), 1.); }`];

let P = null, at = null;                                               // the programs, and what they are told now
export const shaders = { daub, sheet, solid };
export function build() { P = Object.fromEntries(Object.entries(shaders).map(([k, t]) => [k, compile(t, 'after ' + k)])); }
export function ready() { if (!P) build(); if (Object.values(P).some((j) => j.busy?.())) return false; for (const k in P) if (P[k].done) P[k] = P[k].done(); return true; }
export const forget = () => { P = null; };

// From here on what is drawn stands in world w, seen by camera V, in light pale.
export function begin(w, V, pale = [1, 1, 1]) { const D = w.D; at = { ...eyes(V), uClip: V.clip, uT: V.t, uTime: w.time, uCalm: 1, uMode: V.mode, uD: [D.HW, D.YB, D.YT, D.ZC], uE: [0, D.EYE, 0], uPale: pale, uPose: [0, 0, 0, 0], uShow: 1 }; gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
export const end = () => gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
const use = (p, more) => { gl.useProgram(p.p); p.tell({ ...at, ...more }); };
const tinted = ({ pale, pose, show }) => ({ ...(pale && { uPale: pale.map((v, i) => v * at.uPale[i]) }), ...(pose && { uPose: pose }), ...(show !== undefined && { uShow: show }) });
export function daubs(b, { n = b.n, round = 0, sway = [0, 0, 0, 0], ...o } = {}) { if (!n) return; use(P.daub, { uRound: round, uSway: sway, ...tinted(o) }); cards(b, n); }
export function paper(t, a, b, { fold = 0, curl = 0, lit = 0, ...o } = {}) { use(P.sheet, { uA: a, uB: b, uFold: [fold, curl], uLit: lit, uGlaze: [0, 0], ...tinted(o) }); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); cards(null, 16); }
// The shine on a varnished picture. It lies over what is there, softly: the only thing here that is mixed with what is behind it.
export function shine(a, b, pose, strong, where) { glaze(); gl.depthFunc(gl.LEQUAL); use(P.sheet, { uA: a, uB: b, uFold: [0, 0], uLit: 0, uGlaze: [strong, where], uPose: pose }); cards(null, 16); solid_(); }
export function solids(b, o = {}) { use(P.solid, tinted(o)); triangles(b); }

// ---------- making them ----------
export const row = (p, dir, L, W, rgb, { n = [0, 0, 0], seed = Math.random(), laid = 1 } = {}) => [...p, seed, ...dir, L, ...n, W, ...rgb.map((v) => v / 255), laid];
// Whatever is made for one place goes into its bag, so that all of it can be taken off the graphics card again with the place. into(bag) gives back the bag that was open before.
let bag = null; export const into = (b) => { const was = bag; bag = b; return was; }; const keep = (v) => { bag?.push(v); return v; };
export const empty = (b) => { for (const v of b.splice(0)) if (v.b) drop(v); else gl.deleteTexture(v); };
export const store = (rows, room = 0) => { const d = new Float32Array(room ? room * 16 : rows.flat()); if (room) d.set(rows.flat()); return keep(Object.assign(buffer(d, [4, 4, 4, 4], true, room ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW), { data: d })); };
export const again = (b, rows) => { const d = rows.flat(); refill(b, new Float32Array(d)); return d.length / 16; };
export const drop = (b) => { if (b) { gl.deleteBuffer(b.b); gl.deleteVertexArray(b.a); } };
// boxes: [x0, y0, z0, x1, y1, z1, [r, g, b]]
export function boxes(list) { const { v, box } = mesh(); for (const [i, b] of list.entries()) box(...b.slice(0, 6), i); const out = []; for (let i = 0; i < v.length; i += 9) out.push(...v.slice(i, i + 6), ...list[v[i + 6]][6].map((c) => c / 255)); return keep(buffer(new Float32Array(out), [3, 3, 3], false)); }
// A picture drawn by hand: paint(x, w, h) gets a 2D context.
export function picture(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; }
export const print = (w, h, paint) => keep(texture(picture(w, h, paint)));

// Somebody or something made of loose strokes: parts are [a, b, ra, rb, rgb], a limb from a to b that is ra thick at one end and rb at the other. The strokes lie along it, all the way round, thick of them one over the other.
export function figure(parts, { L = .12, W = .4, seed = 3, thick = 2.4, loose = .14 } = {}) {
  const r = random(seed), out = []; for (const [a, b, ra, rb, rgb, more = 1] of parts) {
    const ax = add(b, a, -1), l = len(ax), u = unit(l > 1e-4 ? ax : [0, 1, 0]), s = unit(cross(u, Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(u, s), n = Math.max(5, 3.14 * (l + ra + rb) * (ra + rb) * thick / (L * L * W) * more | 0);
    for (let i = 0; i < n; i++) { const k = r() * (l + ra + rb) - ra, h = clamp(k / (l || 1), 0, 1), R = (ra + (rb - ra) * h) * Math.sqrt(Math.max(.05, 1 - (k < 0 ? (k / (ra || 1)) ** 2 : k > l ? ((k - l) / (rb || 1)) ** 2 : 0))), q = r() * 6.283, c = Math.cos(q), d = Math.sin(q), nn = s.map((v, j) => v * c + t[j] * d), p = a.map((v, j) => v + u[j] * k + nn[j] * R * .92), g = .78 + .30 * r() + .16 * nn[1];
      out.push(row(p, u.map((v, j) => v + (r() - .5) * loose * 3 + s[j] * (r() - .5) * .3), L * (.7 + .7 * r()), L * W * (.7 + .6 * r()), rgb.map((v) => clamp(v * g + (r() - .5) * 14, 0, 255)), { n: i % 3 ? nn : [0, 0, 0], seed: r() })); }
  } return out;
}

// "Stand where he stood": dots or strokes that lie at all sorts of depths and only from one spot come together to what paint(x, w, h) has drawn, black on nothing. eye: that spot, yaw, pitch: where to look. wide: how wide the drawing seems from there, in radians.
export function aligned(eye, yaw, pitch, wide, w, h, paint, { n = 900, near = 5, far = 16, size = 1, seed = 5, colour = () => [200, 40, 30], keep = () => true, asp = 1, dir = null } = {}) {
  const c = picture(w, h, paint), d = c.getContext('2d').getImageData(0, 0, w, h).data, r = random(seed), on = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 128) on.push([i, j]);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), R = [cy, 0, -sy], U = [-sy * sp, cp, -cy * sp], F = [sy * cp, sp, cy * cp], k = Math.tan(wide / 2) * 2 / w, out = [], step = on.length / n;
  for (let i = 0; i < n; i++) for (let t = 0; t < 12; t++) {
    const [a, b] = on[Math.min(on.length - 1, (i + r()) * step | 0)], x = (a + r() - w / 2) * k, y = (h / 2 - b - r()) * k, z = 1 / (1 / near + (1 / far - 1 / near) * r()), p = eye.map((v, j) => v + (F[j] + R[j] * x + U[j] * y) * z); if (!keep(p)) continue;
    const L = size * k * z * 3.2; out.push(row(p, dir ? dir(R, U, r) : R, L * asp, L, colour(a / w, b / h, r), { seed: r() })); break;
  } return out;
}
// The same for whoever stands only nearly there: within r metres of the spot, and looking that way, the loose pieces come together as seen from where the visitor is.
// step gives back 'there' once they have, and 'near' when somebody has been looking at them for a while from close by.
export class Stand {
  constructor(eye, aim, r = 1.5) { Object.assign(this, { eye, aim, r, k: 0, long: 0, near: 0 }); }
  step(dt, me, looks) { const d = me ? Math.hypot(me.x - this.eye[0], me.z - this.eye[2]) : 99, sees = !!me && looks(this.aim) > .9, on = sees && d < this.r; this.k = clamp(this.k + (on ? dt / .9 : -dt / .6), 0, 1); this.long = on ? this.long + dt : 0; this.near = sees && !on && d < 9 ? this.near + dt : 0; return this.long > 1.2 ? 'there' : this.near > 3 ? 'near' : null; }
  pose(V) { const k = V.mode ? this.k * this.k * (3 - 2 * this.k) : 0; return [...this.eye.map((v, i) => (V.pos[i] - v) * k), 0]; }
}
// 0..1: how nearly somebody at p stands in that spot; 1 within `inner` metres, 0 from `outer` on.
export const standing = (p, eye, inner = .5, outer = 2.5) => clamp((outer - Math.hypot(p.x - eye[0], p.z - eye[2])) / (outer - inner), 0, 1);
