// The thin wash under the strokes: big soft patches of colour for walls, roofs, hulls and masts, as she laid them in before the quick touches.
// The same patches, drawn upside down into a small picture, are what the water is painted from.
import { SEA, AIR } from './plan.js';
const f = (v) => (Number.isInteger(v) ? v + '.' : String(v));

export class Wash {
  constructor(rnd) { this.out = []; this.rnd = rnd; }
  // Four corners a b c d (a-b along the bottom). kind: 0 everywhere, 1 only in the water, 2 never in the water. mover: which moving thing it belongs to (0 = none).
  quad(a, b, c, d, rgb, { kind = 0, mover = this.mover | 0, rag = .12 } = {}) {
    const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    this.out.push(...a, rgb[0] / 255, ...b, rgb[1] / 255, ...c, rgb[2] / 255, ...d, mover * 8 + kind, w, h, rag, this.rnd());
  }
  face(o, u, v, rgb, opt) { const p = (s, t) => [0, 1, 2].map((k) => o[k] + u[k] * s + v[k] * t); this.quad(p(0, 0), p(1, 0), p(1, 1), p(0, 1), rgb, opt); }
  // A mast, a yard, a rope: from a to b, r thick. It always shows its broad side.
  rod(a, b, r, rgb, { kind = 0, mover = this.mover | 0 } = {}) { this.out.push(...a, rgb[0] / 255, ...b, rgb[1] / 255, r, r, 0, rgb[2] / 255, 0, 0, 0, mover * 8 + kind + 4, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), r * 2, 0, this.rnd()); }
  get data() { return new Float32Array(this.out); }
}
export const MOVERS = 40;
export const MOVE = `uniform vec4 uMv[${MOVERS * 3}];
vec3 place(int m, vec3 p) { if (m == 0) return p; vec4 q = vec4(p, 1.); return vec3(dot(uMv[m * 3], q), dot(uMv[m * 3 + 1], q), dot(uMv[m * 3 + 2], q)); }
vec3 swing(int m, vec3 d) { if (m == 0) return d; return vec3(dot(uMv[m * 3].xyz, d), dot(uMv[m * 3 + 1].xyz, d), dot(uMv[m * 3 + 2].xyz, d)); }
`;
export const GUARD = `
float guard(vec3 X, float reach, float seed, float lo, float hi) {
  vec3 v = X - E; vec2 q = onCanvas(X); float mv = moved(X);
  if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    float side = uMode > 0 ? 1. - clamp((min(q.x, 1. - q.x) * IMG.x - 30. - 130. * seed) / 14., 0., 1.) : 0.;
    return max(smoothstep(lo, hi, mv + (seed - .5) * .15), side);
  }
  if (uMode == 0 && v.z > ZC) { float o = max(max(-q.x, q.x - 1.) * IMG.x, max(-q.y, q.y - 1.) * IMG.y); return mix(smoothstep(.45, 1., o * v.z / (F * reach * .5)), 1., smoothstep(.1, 1.3, uP.z / K)); }
  return 1.;
}
`;
// How far round something you have walked: the angle, seen from it, between the painter and you.
export const TURNED = `float turned(vec3 X) { return (acos(clamp(dot(normalize(E - X), normalize(uP - X)), -1., 1.)) + .25 * smoothstep(.75, .35, distance(uP, X))) * smoothstep(.55, 1., uT); }
`;
export const DEPTH = `float depthOf(float z) { const float n = .05, f = 900.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }
// The flat ground counts as a little farther than it is, so that strokes standing on it are never cut off at the foot. h: height of the eye above it.
float sunk(float k, float h) { float a = max(h, .05) / k; return max(h, .05) / max(a - .022, a * .22); }
`;
const vs = (D, mirror) => `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; layout(location = 4) in vec4 a4;
${MOVE}
out vec3 vX; out vec2 vM; flat out vec2 vS; flat out vec3 vC; flat out vec2 vR;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vX = vec3(0); vM = vS = vR = vec2(0); vC = vec3(a0.w, a1.w, a2.w);
  int fl = int(a3.w + .5), m = fl >> 3, kind = fl & 3; bool rod = (fl & 4) > 0; if (kind == ${mirror ? 2 : 1}) return;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 X;
  if (rod) {
    X = place(m, mix(a0.xyz, a1.xyz, q.x)); vec3 way = swing(m, a1.xyz - a0.xyz), side = normalize(cross(way, X - uP)); float z = max(dot(X - uP, uFw), .2), least = ${mirror ? '1.5' : '.62'} * z / (uFoc.x * uRes.x * .5);
    X += side * (q.y * 2. - 1.) * max(a2.x, least); vR = vec2(-1., a4.w);
  } else { X = place(m, mix(mix(a0.xyz, a1.xyz, q.x), mix(a3.xyz, a2.xyz, q.x), q.y)); vR = vec2(a4.z, a4.w); }
  vX = X; vM = q * a4.xy; vS = a4.xy; vec3 C = X; if (uMode == 0) C = E + (X - E) * flatten(max(X.z, ZC * .5));
  vec3 v = toView(C); vec4 c = proj(v); if (v.z > .1) { vec4 b = proj(vec3(v.xy, v.z * 1.0025 + .02)); c.z = b.z / b.w * c.w; } gl_Position = c;
}`;
export const washMain = (D, sh) => [sh.common(D) + vs(D, false), sh.common(D) + GUARD + `
in vec3 vX; in vec2 vM; flat in vec2 vS; flat in vec3 vC; flat in vec2 vR; out vec4 o;
// One layer of flat dabs in the plane of the wash. Returns how light the uppermost one here is, and how warm.
vec2 dab(vec2 m, vec2 g, float s, int n) {
  vec2 k = m / g, best = vec2(-1., 0.); float top = -1., rag = vnoise(m * 9. / s + 3.) * .30 + vnoise(m * vec2(3., 26.) / s) * .22;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    ivec2 id = ivec2(floor(k)) + ivec2(i, j); vec3 h = hash3(ivec3(id, n)); if (h.z < top) continue; vec3 e = hash3(ivec3(id, n + 7)); vec2 q = m - (vec2(id) + .5 + (h.xy - .5) * .8) * g; float a = (e.x - .5) * .5 + (e.y < .38 ? 1.5708 : 0.); q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q;
    if (abs(q.x) < s * (.66 - rag * .5) && abs(q.y) < s * (.25 - rag * .16)) { top = h.z; best = vec2(fract(e.z * 7.7), fract(e.y * 9.1) * .5 + .5 * vnoise(vec2(q.x * 2., q.y * 22.) / s + e.xz * 50.)); }
  }
  return best;
}
void main() {
  if (cut(vX) || (uMode == 0 && vX.z < ZC + .05)) discard;
  float px = max(max(fwidth(vM.x), fwidth(vM.y)), 1e-4), s = exp2(ceil(log2(max(.42, 20. * px)))), n = vnoise(vec2(vM.x / s * 4., vM.y / s * 17.) + vR.y * 57.), n2 = vnoise(vM / (s * 3.) + vR.y * 31.);
  if (vR.x < 0.) { if (n > .93 && vS.y < .05) discard; } else { float e = min(min(vM.x, vS.x - vM.x), min(vM.y, vS.y - vM.y)); if (vR.x > 0. && e < max(vR.x, 3. * px) * (n * 1.3 - .35)) discard; }
  if (guard(vX, .5, .15 + .7 * n, .15, .5) < .5) discard;
  vec3 c = vC;
  if (vR.x < 0. || min(vS.x, vS.y) < s * .5) c *= .82 + .30 * vnoise(vec2(vM.x / max(vS.y, .02) * .35, vM.y / max(vS.y, .02) * 5.) + vR.y * 57.);
  else {
    vec2 a = dab(vM + vR.y * 40., vec2(.80, .40) * s, s, 11), b = dab(vM + vR.y * 40. + 7.3, vec2(.95, .52) * s, s * 1.2, 23), t = a.x >= 0. ? a : b; if (t.x < 0.) t = vec2(.35, n);
    c *= .87 + .17 * t.x + .09 * t.y; c = mix(c, vec3(.82, .76, .64), .16 * step(.80, t.x)); c = mix(c, vec3(.60, .61, .66), .10 * step(t.x, .14)); c *= .97 + .06 * n2;
  }
  o = vec4(c, 1.);
}`];
export const washMirror = (D, sh) => [sh.common(D) + vs(D, true), sh.common(D) + `
in vec3 vX; in vec2 vM; flat in vec2 vS; flat in vec3 vC; flat in vec2 vR; out vec4 o;
void main() { if (vX.y < ${f(SEA + .01)}) discard; float s = max(.4, 60. * fwidth(vM.x) + 60. * fwidth(vM.y)); o = vec4(vC * (.86 + .2 * vnoise(vM / vec2(s, s * .6) + vR.y * 57.)), 1.); }`];
export const skyMirror = (D, sh) => [sh.common(D) + `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`, sh.common(D) + sh.rays + AIR + `
out vec4 o;
void main() { vec3 d = normalize(ray()); d.y = abs(d.y); o = vec4(airAt(d), 1.); }`];
