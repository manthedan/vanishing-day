// Worlds inside worlds. Each picture hangs in a parent (the gallery, or another painted world) at a pose, and is drawn through its frame with the stencil buffer.
import { gl, canvas, compile, texture, file, unpack, inward, outward, turnIn, turnOut, ease, clamp } from './gl.js';
import { hole, flat, finish } from './shaders.js';
import { emptyArray } from './world.js';
import { buildFrame, frameShader, drawMesh } from './frame.js';

const NOCLIP = [0, 0, 0, 1], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const scene = { root: null, worlds: new Map(), frame: 0, scale: 1 };
const BARE = [.80, .765, .69, 2];                                     // a primed canvas: what hangs in a frame whose picture hasn't come yet
let P = null, target = null;

// ---------- the same camera, seen from another space ----------
const hungIn = (w, V) => ({ ...V, pos: inward(w.pose, V.pos), r: turnIn(w.pose, V.r), u: turnIn(w.pose, V.u), f: turnIn(w.pose, V.f) });       // parent -> hung metres
const grow = (H, K, more) => ({ ...H, pos: H.pos.map((x) => x * K), k: H.k * K, ...more });                                                     // hung metres -> the world's own
const hungOut = (w, V) => { const K = w.D.K; return { ...V, pos: V.pos.map((x) => x / K), k: V.k / K }; };                                         // the world's own -> hung metres
const parentOf = (w, H, more) => ({ ...H, pos: outward(w.pose, H.pos), r: turnOut(w.pose, H.r), u: turnOut(w.pose, H.u), f: turnOut(w.pose, H.f), ...more });
// How far the picture has opened: 0 a flat canvas, 1 the whole depth. It opens as you come close, in front of it.
export const openness = ([x, , z], { HW }) => Math.max(.02, ease(-2.7, -.25, z) * (1 - ease(HW + 1.6, HW + 3.4, Math.abs(x))));

function inSight(H, { HW, YB, YT }) {
  let l = 0, r = 0, b = 0, t = 0, back = 0; const pts = [[-HW - .2, Math.min(YB, .6) - 1.2], [HW + .2, Math.min(YB, .6) - 1.2], [HW + .2, YT + .2], [-HW - .2, YT + .2]];
  for (const [x, y] of pts) { const v = [x - H.pos[0], y - H.pos[1], 3.2 - H.pos[2]], z = dot(v, H.f), X = dot(v, H.r) * H.foc[0], Y = dot(v, H.u) * H.foc[1]; if (z < 0) back++; if (X < -z) l++; if (X > z) r++; if (Y < -z) b++; if (Y > z) t++; }
  return back < 4 && l < 4 && r < 4 && b < 4 && t < 4;
}

// ---------- drawing ----------
function use({ p, u }, H, d) {
  gl.useProgram(p); gl.uniform3fv(u.uP, H.pos); gl.uniform3fv(u.uR, H.r); gl.uniform3fv(u.uU, H.u); gl.uniform3fv(u.uFw, H.f); gl.uniform2fv(u.uFoc, H.foc); gl.uniform2fv(u.uRes, H.res); gl.uniform1f(u.uK, H.k); gl.uniform4f(u.uD, d.HW, d.YB, d.YT, d.ZC); return u;
}
const sample = (t) => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); };
function quad(w, H, alpha) {
  const u = use(P.flat, H, w.D.hung), t = w.ready && !w.def.whole ? w.tex[0][1] : w.small; if (t) sample(t); gl.uniform4f(u.uPlain, ...t ? [0, 0, 0, alpha] : BARE); gl.bindVertexArray(emptyArray());
  if (alpha < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.ALWAYS); gl.depthMask(false); }
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
}
function frameOf(w, H, parent, outdoors, back) {
  const u = use(P.frame, H, w.D.hung), [r, g, b] = parent?.def.light ?? [1, 1, 1]; gl.uniform4f(u.uLight, r, g, b, outdoors ? 1 : 0); drawMesh(w.frame.moulding); if (outdoors) drawMesh(w.frame.posts); if (back) drawMesh(back);
}
const only = (ref, op = gl.KEEP) => { gl.stencilFunc(gl.EQUAL, ref, 255); gl.stencilOp(gl.KEEP, gl.KEEP, op); };
// Cut a hole in what has been drawn so far, and make its inside endlessly deep again.
function open(w, H, ref) {
  const u = use(P.hole, H, w.D.hung), tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(emptyArray()); gl.colorMask(false, false, false, false);
  only(ref, gl.INCR); gl.uniform1i(u.uWipe, 0); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); tri();
  only(ref + 1); gl.uniform1i(u.uWipe, 1); gl.depthMask(true); gl.depthFunc(gl.ALWAYS); tri(); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL);
}
function seal(w, H, ref) {                                            // nothing drawn later may paint over it
  const u = use(P.hole, H, w.D.hung); gl.bindVertexArray(emptyArray()); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.depthFunc(gl.ALWAYS); only(ref + 1, gl.ZERO); gl.uniform1i(u.uWipe, 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
}
function paint(w, V, ref, level, skip) {
  only(ref); w.draw(V); w.seen = scene.frame; const doors = [], outdoors = w !== scene.root;
  for (const c of w.kids) {
    if (c === skip || !c.hung) continue; const mid = outward(c.pose, [0, 1.6, 3.2]); if (dot(V.clip, mid) + V.clip[3] < .05) continue;
    const H = hungIn(c, V); if (!inSight(H, c.D.hung)) continue; const front = H.pos[2] < 3.2; frameOf(c, H, w, outdoors, front ? null : c.frame.back); if (!front) continue;
    const t = openness(H.pos, c.D.hung); if (level === 0 && c.ready && t > .021) doors.push({ c, H, t, d: Math.hypot(H.pos[0], H.pos[2] - 3.2) }); else quad(c, H, 1);
  }
  if (level > 0) return;
  if (w.parent) { const H = hungOut(w, V), out = H.pos[2] > 3.2; if (inSight(H, w.D.hung)) { frameOf(w, H, w, true); if (out) doors.push({ H, d: Math.hypot(H.pos[0], H.pos[2] - 3.2) }); } }
  doors.sort((a, b) => a.d - b.d);
  for (const { c, H, t } of doors) {
    open(c ?? w, H, ref);
    if (c) { paint(c, grow(H, c.D.K, { mode: 0, t, clip: [0, 0, 1, -c.D.ZC] }), ref + 1, 1); only(ref + 1); if (t < .13) quad(c, H, .999 * (1 - ease(.02, .13, t))); }
    else { const n = turnOut(w.pose, [0, 0, -1]), at = outward(w.pose, [0, 1.6, 3.2]); paint(w.parent, parentOf(w, H, { clip: [...n, -dot(n, at)] }), ref + 1, 1, w); }
    seal(c ?? w, H, ref);
  }
}

function resize() {
  const { scale } = scene, d = Math.min(devicePixelRatio || 1, 2) * scale, w = Math.max(2, Math.round(canvas.clientWidth * d)), h = Math.max(2, Math.round(canvas.clientHeight * d));
  if (target && target.w === w && target.h === h) return;
  if (target) { gl.deleteFramebuffer(target.fb); gl.deleteFramebuffer(target.rf); gl.deleteRenderbuffer(target.c); gl.deleteRenderbuffer(target.z); gl.deleteTexture(target.t); }
  canvas.width = Math.round(w / scale); canvas.height = Math.round(h / scale);
  const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = (f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); return r; };
  const c = rb(gl.RGBA8), z = rb(gl.DEPTH24_STENCIL8), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, z);
  const t = gl.createTexture(), rf = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, rf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); target = { w, h, c, z, fb, t, rf };
}
// S: the visitor { world, x, y, z, yaw, pitch }.
export function render(S) {
  resize(); scene.frame++; const { w, h } = target, asp = w / h, half = asp > 1 ? Math.min(Math.tan(.7), Math.tan(.47) * asp) : Math.tan(.61) * Math.max(asp, .55), foc = [1 / half, asp / half];
  const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), V = { pos: [S.x, S.y, S.z], r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp], f: [sy * cp, sp, cy * cp], foc, res: [w, h], t: 1, mode: 1, k: 1, clip: NOCLIP };
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearDepth(1); gl.clearStencil(1); gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.STENCIL_TEST);
  paint(S.world, V, 1, 0);
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, target.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.rf); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_STENCIL_ATTACHMENT]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.bindVertexArray(emptyArray()); gl.useProgram(P.finish.p); sample(target.t); gl.uniform2f(P.finish.u.uOut, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---------- hanging ----------
// The small picture and the frame: enough to hang a painting before its world has loaded.
export async function fetchThumb(w) { w.thumb = await unpack(await file(w.base + 'flat.jpg')); }
function hangOne(w) { w.frame = buildFrame(w.D); w.small = w.thumb ? texture(w.thumb) : null; w.hung = true; }
// The picture of a world that hangs already has come.
export function fill(w) { w.small = texture(w.thumb); scene.root.fill([w]); }
// It will never come: nothing hangs there.
export function takeDown(w) { gl.deleteTexture(w.small); for (const m of Object.values(w.frame ?? {})) { gl.deleteBuffer(m.b); gl.deleteVertexArray(m.a); } w.small = w.frame = null; w.hung = false; }
// The card can read these while the first picture is on its way.
let jobs = null; canvas.addEventListener('webglcontextlost', () => { jobs = null; });
export const prepare = () => jobs ??= Object.entries({ hole, flat, frame: frameShader, finish, gallery: scene.root.shader }).map(([k, text]) => [k, compile(text, k)]);
// (Re)build what every frame shares. Worlds build themselves.
export function rebuild() {
  target = null; P = Object.fromEntries(prepare().map(([k, job]) => [k, job.done()])); jobs = null;
  for (const w of scene.worlds.values()) { w.stop(); w.hung = false; hangOne(w); } scene.root.build(P.gallery); return !gl.isContextLost();
}
