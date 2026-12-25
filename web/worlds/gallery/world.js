// The gallery: one long white hall under a skylight. Pictures hang low enough to step over the frame.
// The first hangs on the end wall you start in front of, the last on the far end wall, and the rest face each other down the sides.
import { gl, UNIT, texture, buffer, triangles, dims, inward, outward, clamp } from '../../engine/gl.js';
import { common } from '../../engine/shaders.js';
import { mesh } from '../../engine/frame.js';
import { eyes } from '../../engine/world.js';
import { va, r, nishing } from '../../brand/word.js';

export const X = 6.6, Z1 = 3.2, H = 4.6, BAY = 7.6, FIRST = -5.8, MAX = 24;
const D0 = dims({ H: 759, HOR: 318, HW: 2.4 });                        // only the eye height matters here
export function poses(n) {                                             // where the painter stands for each of n pictures
  const rows = Math.ceil(Math.max(0, n - 2) / 2), Z0 = rows ? FIRST - BAY * (rows - 1) - 5.4 : -8.4, list = [];
  for (let i = 0; i < n; i++) list.push(i === 0 ? { x: 0, z: 0, yaw: 0 } : i === n - 1 ? { x: 0, z: Z0 + 3.2, yaw: Math.PI } : { x: i % 2 ? -(X - 3.2) : X - 3.2, z: FIRST - BAY * ((i - 1) >> 1), yaw: i % 2 ? -Math.PI / 2 : Math.PI / 2 });
  return { list, Z0, rows };
}
const benches = (rows) => rows < 2 ? [[3.6, -2.6]] : Array.from({ length: Math.floor(rows / 2) }, (_, i) => [0, FIRST - BAY * (2 * i + .5)]);

function room(hung, { Z0, rows, list }) {
  const { v, quad, box } = mesh();
  const wall = (i, half) => {                                          // the stretch of wall that belongs to picture i. u, v = place on the wall from the picture's centre line
    const h = hung[i], p = list[i], P = (x, y, z = 3.2) => outward(p, [x, y, z]), n = [-Math.sin(p.yaw), 0, -Math.cos(p.yaw)];
    const part = (x0, y0, x1, y1) => x1 > x0 && y1 > y0 && quad(P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), n, 100 + i, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), [a, b] = half;
    if (!h) return part(-a, 0, b, H); const { HW, YB, YT } = h.D.hung; part(-a, 0, -HW, H); part(HW, 0, b, H); part(-HW, 0, HW, YB); part(-HW, YT, HW, H);
    const c = i % 4, r = i >> 2, uv = [[c / 4, (r + 1) / ROWS], [(c + 1) / 4, (r + 1) / ROWS], [(c + 1) / 4, r / ROWS], [c / 4, r / ROWS]]; quad(P(HW + .52, 1.2, 3.194), P(HW + 1.12, 1.2, 3.194), P(HW + 1.12, 1.62, 3.194), P(HW + .52, 1.62, 3.194), n, 200 + i, uv);
  };
  const n = hung.length; wall(0, [X, X]); if (n > 1) wall(n - 1, [X, X]); else quad([-X, 0, Z0], [X, 0, Z0], [X, H, Z0], [-X, H, Z0], [0, 0, 1], 0);
  for (const side of [-1, 1]) {
    let from = Z1; for (let r = 0; r < rows; r++) {
      const i = 1 + 2 * r + (side > 0 ? 1 : 0), zc = FIRST - BAY * r, next = r === rows - 1 ? Z0 : zc - BAY / 2;
      if (i < n - 1) wall(i, side < 0 ? [zc - next, from - zc] : [from - zc, zc - next]); else quad([side * X, 0, next], [side * X, 0, from], [side * X, H, from], [side * X, H, next], [-side, 0, 0], 0); from = next;
    }
    if (!rows) quad([side * X, 0, Z0], [side * X, 0, Z1], [side * X, H, Z1], [side * X, H, Z0], [-side, 0, 0], 0);
    box(side < 0 ? -X : X - .018, 0, Z0, side < 0 ? -X + .018 : X, .11, Z1, 4);
  }
  quad([-X, 0, Z0], [X, 0, Z0], [X, 0, Z1], [-X, 0, Z1], [0, 1, 0], 1); quad([-X, H, Z0], [X, H, Z0], [X, H, Z1], [-X, H, Z1], [0, -1, 0], 2);
  box(-X, 0, Z1 - .018, X, .11, Z1, 4); box(-X, 0, Z0, X, .11, Z0 + .018, 4);
  for (const [bx, bz] of benches(rows)) { box(bx - .3, .37, bz - 1.15, bx + .3, .46, bz + 1.15, 5); for (const d of [-.95, .87]) box(bx - .2, 0, bz + d, bx + .2, .37, bz + d + .08, 5); }
  return new Float32Array(v);
}
// One sheet of print: the labels, four to a row, and under them what stands in plain letters on the first wall: the name of the place, and a few lines about it.
// The name is Varnishing Day with the r gone in. It has left only its mark on the wall, and stands on the frame below, on its way like everybody else.
const W = 640, L = 448, ROWS = MAX / 4 + 1, UNDER = (ROWS - 1) * L, EM = 2.4, box = (...b) => `vec4(${b.map((v) => v.toFixed(1))})`;    // EM: pixels to a unit of the name's outlines
const NAME = box(0, UNDER, 1740, L), LETTER = box(1740, UNDER + 200, 180, L - 200), LINES = box(1920, UNDER, W, L);
const lines = ['Varnishing Day was the last day before', 'an exhibition opened. The painters came in', 'to varnish their pictures on the wall, and', 'some of them went on painting.', '', 'The r is already on its way in. After you:', 'every picture in this hall is a way in.'], ended = [...lines.slice(0, 5), 'They have stopped. The exhibition is open,', 'and every picture in this hall is finished.'];
// words: other lines for some of the labels, by name of the picture. letter: is the r still standing on the frame? whole: it is back in its place on the wall.
function labels(hung, { words = {}, letter = true, whole = false } = {}) {
  const c = document.createElement('canvas'); c.width = W * 4; c.height = L * ROWS; const x = c.getContext('2d'); x.fillStyle = '#f6f3ec'; x.fillRect(0, 0, c.width, c.height); x.textBaseline = 'alphabetic';
  hung.forEach((h, i) => {
    if (!h) return; const { who, title, when, lines } = { ...h.def.about, ...words[h.name] }, x0 = (i % 4) * W + 46, room = W - 80, wide = (t) => x.measureText(t).width, last = lines.lastIndexOf(''); let y = (i >> 2) * L + 78;
    const say = (t, font, col, step) => { x.font = font; x.fillStyle = col; x.fillText(t, x0, y, room); y += step; };
    say(who, '600 36px Georgia, serif', '#24211c', 58);
    x.font = 'italic 41px Georgia, serif'; if (wide(title) <= room * 1.05) say(title, x.font, '#24211c', 50); else {      // a long title stands in two lines, broken where it pauses, or else where they come out most alike
      const words = title.split(' '), cuts = words.slice(1).map((_, k) => [words.slice(0, k + 1).join(' '), words.slice(k + 1).join(' ')]), longest = (c) => Math.max(...c.map(wide)), [a, b] = cuts.find(([a, b]) => a.endsWith(':') || b[0] === '(') ?? cuts.reduce((p, c) => (longest(c) < longest(p) ? c : p));
      say(a, 'italic 36px Georgia, serif', '#24211c', 42); say(b, x.font, '#24211c', 46);
    }
    say(when, '25px Georgia, serif', '#57514a', 34); lines.forEach((t, k) => { if (t === '') y += 22; else say(t, '25px Georgia, serif', last > 0 && k > last ? '#24211c' : '#57514a', 34); });      // the way in, after the gap, in darker ink
  });
  const put = ({ d }, tone, X, Y, turn = 0, back = 0) => { x.setTransform(EM, 0, 0, EM, X, UNDER + Y); x.rotate(turn); x.translate(-back, 0); x.fillStyle = tone; x.fill(new Path2D(d)); x.resetTransform(); };
  x.fillStyle = '#fff'; x.fillRect(0, UNDER, c.width, L); put(va, '#000', 24, 300); put(r, whole ? '#000' : '#e2e2e2', 24, 300); put(nishing, '#000', 24, 300); if (letter) put(r, '#000', 1768, 430, .1, r.from);
  x.fillStyle = '#000'; x.font = '31px Georgia, serif'; (whole ? ended : lines).forEach((t, i) => x.fillText(t, 1932, UNDER + 60 + i * 46, W - 24));
  return c;
}
const shader = [common(null) + `
layout(location = 0) in vec3 a0; layout(location = 1) in vec3 a1; layout(location = 2) in vec3 a2;    // position | normal | material, u, v
out vec3 vX, vN; out vec2 vUV; flat out int vM, vI;
void main() { vX = a0; vN = a1; vUV = a2.yz; int m = int(a2.x + .5); vI = m % 100; vM = m >= 200 ? 6 : m >= 100 ? 7 : m; gl_Position = proj(toView(a0)); }`, common(null) + `
precision highp sampler2DArray;
uniform sampler2D uExtra; uniform sampler2DArray uPaint; uniform vec4 uPic[${MAX}]; uniform vec3 uGlow[${MAX}]; uniform vec3 uHall; uniform float uNight;    // half width, bottom, top, hung? | mean colour | back wall z, rows, count
in vec3 vX, vN; in vec2 vUV; flat in int vM, vI; out vec4 o;
const float X = ${X}, Z1 = ${Z1}, H = ${H}, BAY = ${BAY}, FIRST = ${FIRST};
vec3 picture(int i, vec2 p, float lod) { vec2 q = clamp(vec2(p.x / (2. * uPic[i].x) + .5, (uPic[i].z - p.y) / (uPic[i].z - uPic[i].y)), .01, .99); return textureLod(uPaint, vec3(q, float(i)), lod).rgb; }
float spot(float x, float y, vec4 Q) { return exp(-pow(length(vec2(x, y - 1.55) / vec2(Q.x * .75 + 1.7, 1.9)), 2.4)) * Q.w; }
int bayAt(float z, float side) { float r = clamp(floor((FIRST + BAY * .5 - z) / BAY), 0., max(uHall.y - 1., 0.)); int i = 1 + 2 * int(r) + (side > 0. ? 1 : 0); return uHall.y > .5 && i < int(uHall.z) - 1 ? i : -1; }
// How much ink is at p on the wall: b is a piece of the sheet (left, top, width, height in pixels), hung with its lower left corner at a, s metres to the pixel.
float ink(vec2 p, vec2 a, float s, vec4 b) { vec2 q = clamp((p - a) / s, vec2(1), b.zw - 1.); return 1. - texture(uExtra, vec2(b.x + q.x, b.y + b.w - q.y) / vec2(${W * 4}, ${L * ROWS})).r; }
float bayZ(int i) { return FIRST - BAY * float((i - 1) / 2); }
// After hours the lamps are out, and every picture lights the piece of the hall in front of it.
vec3 dim(vec3 c, vec3 X, vec3 n) {
  if (uNight <= 0.) return c; vec3 s = vec3(.075, .090, .145) * (.8 + .5 * max(n.y, 0.)); int last = int(uHall.z) - 1;
  for (int i = 0; i <= last; i++) { vec3 a = i == 0 ? vec3(0., 0., -1.) : i == last ? vec3(0., 0., 1.) : vec3(i % 2 == 1 ? 1. : -1., 0., 0.), m = i == 0 ? vec3(0., 1.6, Z1) : i == last ? vec3(0., 1.6, uHall.x) : vec3(-a.x * ${X}, 1.6, bayZ(i)), d = X - m; float f = dot(d, a); s += uGlow[i] * uPic[i].w * uPic[i].x * (.20 + .80 * smoothstep(0., 1.6, f)) * 1.15 / (1. + dot(d, d) * .55); }
  return mix(c, c * s, uNight);
}
void main() {
  vec3 V = normalize(uP - vX), n = normalize(vN), warm = vec3(1., .965, .905), col; if (dot(n, V) < 0.) n = -n;
  float Z0 = uHall.x, pool = 0.; vec4 P = vec4(0); int last = int(uHall.z) - 1;
  if (vM == 7) P = uPic[vI];
  if (vM == 7 && (vI == 0 || vI == last)) pool = spot(vUV.x, vX.y, P);
  else if ((vM == 7 || vM == 0) && abs(vN.x) > .5) { int s = vN.x > 0. ? 0 : 1; float r = floor((FIRST + BAY * .5 - vX.z) / BAY); for (int k = -1; k <= 1; k++) { int j = 1 + 2 * (int(r) + k) + s; if (j > 0 && j < last) pool = max(pool, spot(vX.z - bayZ(j), vX.y, uPic[j])); } }
  if (vM == 0 || vM == 7) {                                            // plaster walls, each picture in its pool of light
    col = vec3(.90, .885, .855) * (.72 + .38 * pool) * warm;
    float ao = min(min(vX.y, H - vX.y), max(min(X - abs(vX.x), 9.), min(Z1 - vX.z, vX.z - Z0))); col *= .88 + .12 * smoothstep(0., .9, ao);
    col *= .985 + .03 * vnoise(vX.xy * 40. + vX.z * 37.);
    if (P.w > 0.) { vec2 q = abs(vUV - vec2(0., (P.y + P.z) * .5 - .07)) - vec2(P.x + .17, (P.z - P.y) * .5 + .17); float s = length(max(q, 0.)) + min(max(q.x, q.y), 0.); col *= .62 + .38 * smoothstep(-.02, .26, s); }
    if (vM == 7 && vI == 0) { float k = .0025, m = max(ink(vUV, vec2(-2.15, P.z + .43), k, ${NAME}), max(ink(vUV, vec2(-1.22, P.z + .15), k, ${LETTER}), ink(vUV, vec2(-P.x - 2.45, 1.02), .0029, ${LINES}))); col = mix(col, vec3(.13, .12, .10), m * .93); } col = dim(col, vX, n);
  } else if (vM == 1) {                                                // oak floor, polished enough to hold a reflection
    vec2 p = vec2(vX.x / .19, vX.z); float row = floor(p.x), z = p.y / 1.9 + hash3(ivec3(int(row), 1, 1)).x * 3., id = floor(z); vec3 h = hash3(ivec3(int(row), int(id), 5));
    float grain = vnoise(vec2(vX.x * 95. + h.x * 80., vX.z * 5. + h.y * 50.)) * .6 + vnoise(vec2(vX.x * 26. + h.z * 60., vX.z * 1.6)) * .4;
    col = mix(vec3(.47, .33, .21), vec3(.63, .47, .31), h.x * .55 + grain * .45) * .80;
    float gx = min(fract(p.x), 1. - fract(p.x)) * .19, gz = min(fract(z), 1. - fract(z)) * 1.9, aa = length(uP - vX) * .0016; col *= .72 + .28 * smoothstep(.0008, .0024 + aa, min(gx, gz));
    col = dim(col, vX, vec3(0., 1., 0.)); vec3 R = reflect(-V, vec3(0, 1, 0)); float fr = .05 + .55 * pow(1. - max(V.y, 0.), 4.), tx = (X - sign(R.x) * vX.x) / max(abs(R.x), 1e-4), tz = (R.z > 0. ? Z1 - vX.z : vX.z - Z0) / max(abs(R.z), 1e-4), along = min(tx, tz); vec3 hit = vX + R * along;
    int i = tz < tx ? (R.z > 0. ? 0 : last) : bayAt(hit.z, R.x); if (tz < tx && R.z < 0. && last == 0) i = -1; vec2 at = tz < tx ? vec2(R.z > 0. ? hit.x : -hit.x, hit.y) : vec2(R.x > 0. ? bayZ(i) - hit.z : hit.z - bayZ(i), hit.y);
    vec3 wallR = vec3(.72, .70, .68) * (.5 + .5 * exp(-hit.y * .25)); wallR = mix(wallR, vec3(.80), smoothstep(H * .7, H * 1.9, hit.y)); wallR = dim(wallR, vec3(clamp(hit.x, -X, X), min(hit.y, H), clamp(hit.z, Z0, Z1)), vec3(0.)); col = mix(col, wallR, fr);
    if (i >= 0) { vec4 Q = uPic[i]; vec2 iq = vec2(Q.x, (Q.z - Q.y) * .5) - abs(at - vec2(0., (Q.z + Q.y) * .5)); float soft = .03 + along * .035, inside = smoothstep(-soft, soft, min(iq.x, iq.y)) * Q.w; if (inside > 0.) col = mix(col, picture(i, at + (h.xy - .5) * .05, clamp(along * .45 - 1., 0., 6.)), fr * inside); }
    float lit = uPic[0].w * exp(-pow(Z1 - vX.z, 2.) * .05 - vX.x * vX.x * .05); vec3 glow = uGlow[0] * lit;
    if (last > 0) { float b = exp(-pow(vX.z - Z0, 2.) * .05 - vX.x * vX.x * .05); lit += b; glow += uGlow[last] * b; }
    for (int s = -1; s <= 1; s += 2) { int j = bayAt(vX.z, float(s)); if (j > 0) { float a = X - float(s) * vX.x, b = exp(-a * a * .07 - pow(vX.z - bayZ(j), 2.) * .10); lit += b * .8; glow += uGlow[j] * b * .8; } }
    col *= mix(.74, 1., uNight) + (1. - uNight) * (.42 * min(lit, 1.2) + .30 * (glow - lit * .5)); col *= .55 + .45 * smoothstep(0., .5, min(min(Z1 - vX.z, vX.z - Z0), X - abs(vX.x)));
  } else if (vM == 2) {                                                // ceiling, with a long skylight
    vec2 g = vec2(abs(vX.x) - 1.7, abs(fract((vX.z - Z1 - .9) / 1.9) - .5) * 1.9); float in_ = smoothstep(.0, -.03, g.x) * step(Z0 + 1.2, vX.z) * step(vX.z, Z1 - 1.2);
    float bars = smoothstep(.93, .915, g.y) * smoothstep(.02, .035, abs(abs(vX.x) - .57)); col = mix(vec3(.80, .79, .77) * (.92 + .08 * smoothstep(2.6, 0., g.x)), mix(vec3(.70, .70, .69), vec3(.985, .985, .97), bars), in_); if (uNight > 0.) { vec2 s = vX.xz * 5.; vec3 h = hash3(ivec3(floor(s), 3)); float star = step(.93, h.z) * smoothstep(.16 * h.x + .03, 0., length(fract(s) - .2 - .6 * h.xy)); col = mix(col, mix(col * vec3(.10, .11, .16), mix(vec3(.035, .040, .05), vec3(.035, .050, .105) + star * vec3(.8, .85, .9) * h.x, bars), in_), uNight); }
  } else if (vM == 4) col = dim(vec3(.86, .85, .82) * (.78 + .2 * max(n.y, 0.)), vX, n);
  else if (vM == 5) { float dif = max(n.y, 0.); col = mix(vec3(.115, .095, .085), vec3(.25, .21, .19), dif) * (1. + .1 * vnoise(vX.xz * 60.)); col = dim(col, vX, n) + uNight * col * .12; }
  else col = texture(uExtra, vUV).rgb * mix(vec3(.99), vec3(.66, .61, .52), uNight);
  o = vec4(col, 1.);
}`];

export class Gallery {
  constructor() { Object.assign(this, { name: 'gallery', ready: false, D: D0, def: {}, time: 0, kids: [], parent: null, shader, night: 0, print: {} }); }
  height() { return 0; }
  eye() { return 1.6; }
  // hung: worlds in hanging order, each with its frame size (D), its label (def.about) and, once it has come, its small picture (thumb, an image).
  hang(hung) { this.hung = this.kids = hung; this.plan = poses(hung.length); this.plan.benches = benches(this.plan.rows); hung.forEach((w, i) => { w.parent = this; w.pose = this.plan.list[i]; }); }
  // One that can't be had: where it would have hung, the wall is plain.
  without(w) { this.hung = this.hung.map((v) => (v === w ? null : v)); this.kids = this.hung.filter(Boolean); this.again(); }
  again() { if (this.ready && !gl.isContextLost()) { for (const t of [this.array, this.label]) gl.deleteTexture(t); gl.deleteBuffer(this.B.b); gl.deleteVertexArray(this.B.a); this.build(this.P); } }
  // Other words on the labels, or the letter r gone from the frame or back on the wall. See labels().
  relabel(print) { this.print = { ...this.print, ...print }; if (this.ready && !gl.isContextLost()) { gl.deleteTexture(this.label); this.label = texture(labels(this.hung, this.print)); } }
  build(P) {
    const n = this.hung.length, t = this.array = gl.createTexture(); this.P = P; this.B = buffer(room(this.hung, this.plan), [3, 3, 3], false); this.glow = new Float32Array(MAX * 3); this.pics = new Float32Array(MAX * 4);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 9, gl.RGBA8, 256, 256, n); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.fill(this.kids); this.label = texture(labels(this.hung, this.print)); return this.ready = true;
  }
  // What the floor shines with: these pictures, small, and the mean colour of each; a bare canvas for those that haven't come yet.
  fill(list) {
    if (!this.pad) { const c = document.createElement('canvas'); c.width = c.height = 256; this.pad = c.getContext('2d', { willReadFrequently: true }); this.pad.fillStyle = '#ccc3b0'; }
    const x = this.pad; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.array);
    for (const w of list) {
      const i = this.hung.indexOf(w); if (i < 0) continue; if (w.thumb) x.drawImage(w.thumb, 0, 0, 256, 256); else x.fillRect(0, 0, 256, 256);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, x.canvas); const d = x.getImageData(0, 0, 256, 256).data; let s = [0, 0, 0]; for (let k = 0; k < d.length; k += 64) for (let j = 0; j < 3; j++) s[j] += d[k + j]; this.glow.set(s.map((v) => v / (d.length / 64) / 255), i * 3); this.pics.set([w.D.hung.HW, w.D.hung.YB, w.D.hung.YT, 1], i * 4);
    }
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }
  draw(V) {
    const { p, tell } = this.P; gl.useProgram(p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.array); gl.activeTexture(gl.TEXTURE0 + UNIT.uExtra); gl.bindTexture(gl.TEXTURE_2D, this.label);
    tell({ ...eyes(V), uPic: this.pics, uGlow: this.glow, uHall: [this.plan.Z0, this.plan.rows, this.hung.length], uNight: this.night });
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthFunc(gl.LEQUAL); triangles(this.B);
  }
  step(dt) { this.time += dt; }
  // Keep the visitor inside the walls and off the benches; the way out is through a picture.
  keep(x, z) {
    const { Z0, benches } = this.plan, wall = .3;
    for (const [bx, bz] of benches) { const dx = x - bx, dz = z - bz, px = .55 - Math.abs(dx), pz = 1.4 - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) x += Math.sign(dx || 1) * px; else z += Math.sign(dz || 1) * pz; } }
    for (const w of this.kids) {                                       // in a doorway: stay between the sides of the frame
      const [lx, , lz] = inward(w.pose, [x, 0, z]), { HW } = w.D.hung; if (!w.ready || lz < 3.2 - wall || lz > 4 || Math.abs(lx) > HW + .5) continue;
      if (Math.abs(lx) < HW - .02) { const q = outward(w.pose, [clamp(lx, -HW + .15, HW - .15), 0, lz]); return [q[0], q[2]]; }
    }
    return [clamp(x, -X + wall, X - wall), clamp(z, Z0 + wall, Z1 - wall)];
  }
}
