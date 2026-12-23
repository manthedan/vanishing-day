// What the eye rests on: the sky, the grass, the river, the far shore. All of it in separate dots.
import { dip, ball, terrainParts } from './paint.js';
export const TERRAIN = 'return 0.;';
const full = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`;

// ---------- sky ----------
export const sky = (D, def, sh) => [sh.common(D) + full, sh.common(D) + sh.rays + terrainParts + `
uniform sampler2D uPaint, uExtra2; out vec4 o; float a2;
vec3 skyDip(float el, float az, vec3 h) {                                        // cream over the water, blue higher up; every dot is one or the other
  if (h.y * .98 + .01 < a2) { float r = clamp(az - atan(T2.y, T2.x), -1.1, 1.1), y = HOR2 - tan(min(el, 1.3)) / cos(r) * F2, far = smoothstep(0., 900., max(abs(tan(r) * F2) - 800., -y)); vec2 p = vec2(mix(clamp(800. + tan(r) * F2, 480., 1160.) + (fract(h.x * 7.3) - .5) * 160., mix(400., 940., fract(h.x * 7.3)), far), y > 0. ? clamp(y + (h.z - .5) * 24., 14., 320.) : 14. + 80. * h.z * smoothstep(0., -260., y)) / IMG2; vec3 c = textureLod(uExtra2, p, 1.).rgb, m = textureLod(uExtra2, p, 5.).rgb; return m * mix(1.05, 1.03, far) + (c - m) * mix(1.1, 1.4, far) + (h.x - .5) * vec3(.05, .02, -.05) * mix(.4, 1., far); }
  float t = clamp(el * 2.7 + (h.z - .5) * .8, 0., 1.); vec2 p = t < .34 ? mix(vec2(104., 96.), vec2(206., 142.), h.xy) : t < .7 ? mix(vec2(20., 60.), vec2(150., 100.), h.xy) : mix(vec2(17., 15.), vec2(96., 46.), h.xy);
  vec3 c = textureLod(uPaint, p / IMG, 1.).rgb, m = textureLod(uPaint, p / IMG, 5.5).rgb; c = (m + (c - m) * .9) * 1.09; float u = smoothstep(.04, .8, el) * (.35 + 1.3 * h.x); c *= mix(vec3(1.02, 1., .97), vec3(.90, 1.01, 1.13), min(u, 1.)); float g = fract(h.x * 13.7 + h.y * 5.1); return h.x == .5 ? c : c + smoothstep(.1, .5, el) * (g < .13 ? vec3(.13, .08, -.04) : g < .24 ? vec3(.05, -.03, .06) : g < .30 ? vec3(-.06, .03, .02) : vec3(0.));
}
void main() {
  a2 = uMode > 0 ? 1. - smoothstep(.7, 3.2, distance(uP, E2)) : 0.; vec3 d = normalize(ray()); float el = asin(clamp(d.y, -1., 1.)), az = atan(d.x, d.z); const float S = .0088; vec3 c = skyDip(max(el, 0.), az, vec3(.5, .5, .5)); float best = -1.;
  if (el > -.03) for (int i = -1; i < 2; i++) {
    float r = floor(el / S) + float(i), n = max(3., floor(6.2831853 * cos((r + .5) * S) / S)), a = (az / 6.2831853 + .5) * n, k0 = floor(a);
    for (int j = -1; j < 2; j++) { float k = k0 + float(j); vec3 h = hash3(ivec3(int(mod(k, n)), int(r), 77)), g = hash3(ivec3(int(mod(k, n)), int(r), 78)); vec2 e = vec2(a - k - .2 - .6 * h.x, el / S - r - .2 - .6 * h.y); e = mat2(.94, .34, -.34, .94) * e; float q = length(e * vec2(.82, 1.25)), R = .52 + .22 * g.x; if (q < R && h.z > best) { best = h.z; c = mix(c, skyDip(max((r + .5) * S, 0.), ((k + .5) / n - .5) * 6.2831853, g) * (1. + .035 * sin(uTime * (.35 + g.y) + g.z * 60.) * uCalm), smoothstep(0., .16, R - q)); } }
  }
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(q, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); }
  o = vec4(c, 1.);
}`];

// ---------- the ground colour under the dots ----------
export const base = (D, def, sh) => [sh.common(D) + terrainParts + `
out vec3 vX; const int NA = 96;
void main() {
  int q = gl_VertexID / 6, c = gl_VertexID % 6; ivec2 k = ivec2(q % NA, q / NA) + ivec2(c == 1 || c == 2 || c == 4 ? 1 : 0, c == 2 || c == 4 || c == 5 ? 1 : 0);
  float r = k.y == 0 ? 0. : .35 * pow(1.145, float(k.y)), a = float(k.x) * 6.2831853 / float(NA); vec3 X = vec3(uP.x + r * cos(a), 0., uP.z + r * sin(a)); if (uMode == 0) X.z = max(X.z, ZC + .002); X.y = max(land(X.xz), WATER); vX = X;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 v = toView(E + (X - E) * fl); gl_Position = proj(v); vec4 b = proj(vec3(v.xy, v.z > .1 ? v.z * 1.10 + .9 : v.z)); gl_Position.z = v.z > .1 ? b.z / b.w * gl_Position.w : gl_Position.z;
}`, sh.common(D) + dip + ball + `
in vec3 vX; out vec4 o;
void main() {
  if (cut(vX)) discard; vec3 X = hit(vX); float k, y = land(X.xz); bool wet = y < WATER + .012; X.y = wet ? WATER : y; vec3 u = dipGround(X, wet, vec3(.5, .5, wet ? .02 : .5), k), c = paintAt(u, 5.);
  if (wet) c = mix(c, paintAt(dipGround(X, wet, vec3(.5, .5, 1.), k), 5.), smoothstep(.05, .30, moved(X)));
  else if (y < -.3) {                                                  // the banks are steep, so few of the lawn's dots fall on them: here they are painted on
    float px = distance(X, uP) / (uFoc.x * uRes.x * .5), bl, s = sizeAt(max(6.5 * px, .012), bl), q; vec3 m, r; for (int i = 0; i < 2; i++) { q = ball(X, i == 0 ? s * 2. : s, 1.15 * (i == 0 ? smoothstep(0., .5, bl) : 1. - smoothstep(.5, 1., bl)), 51 + i, m, r); if (q > 0.) { vec3 w = dipGround(vec3(m.x, y, m.z), false, r, k), a = paintAt(w, 1.2), b = paintAt(w, 5.); c = mix(c, b + (a - b) * 1.6, clamp(q / px, 0., 1.)); } } k = 0.; c *= mix(.93, 1.04, clamp((y - WATER) * 2., 0., 1.)); 
  }
  if (k == 1. && y > -.2) c += vec3(.024, .034, .036) * smoothstep(.15, .8, X.z < ZC ? 1. : moved(X)); o = vec4(c * (k == 0. ? .93 : .97), 1.);
}`];

// ---------- the dots on the ground and on the water ----------
export const ground = (D, def, sh) => [sh.common(D) + dip + `
uniform ivec4 uRect; uniform vec4 uRing; uniform int uSalt;              // which cells | size of a cell, from, to, height of the eye
out vec3 vUV; out vec2 vQ, vHalf; flat out vec4 vS;                    // flat: a dot's colour is drawn from vS.x, which must be the same number in every pixel and every frame
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vec3(0); vQ = vHalf = vec2(0); vS = vec4(0);
  ivec2 id = uRect.xy + ivec2(gl_InstanceID % uRect.z, gl_InstanceID / uRect.z); vec3 h = hash3(ivec3(id, uSalt)); vec2 xz = (vec2(id) + h.xy) * uRing.x, to = xz - uP.xz; float d = length(to);
  if (d > uRing.z || d < uRing.y * .72 || (uMode == 0 && xz.y < ZC + .12) || cut(vec3(xz.x, 0., xz.y))) return;
  vec3 k = hash3(ivec3(id, uSalt + 40)), e = hash3(ivec3(id, uSalt + 80));
  float g = (uRing.y > 0. ? smoothstep(uRing.y * .72, uRing.y * .97, d + (e.x - .5) * uRing.y * .1) : 1.) * (1. - smoothstep(uRing.z * .74, uRing.z * .98, d + (e.x - .5) * uRing.z * .06)); if (g < .02) return;
  float y = land(xz); bool wet = y < WATER; if (wet) y = WATER; vec3 X = vec3(xz.x, y, xz.y), v = toView(X); if (v.z < .1 || abs(v.x) * uFoc.x > v.z * 1.06 || abs(v.y) * uFoc.y > v.z * 1.1) return;
  float dd = distance(X, uP), a2 = at2(); g *= alone(X, e.y, a2); if (g < .02) return;
  if (wet || y < -.5) { vec3 w = X - uP; for (int i = 0; i < 8; i++) { vec3 p = uP + w * (.985 - .060 * float(i)); if (land(p.xz) > p.y + .03) return; } }        // hidden by the bank
  // the painter's own dip: glitter is a dot laid again somewhere else
  float beat = 1.; vec3 jit = vec3(k.xy, e.z);
  if (wet && k.z < .55) { float ph = uTime * mix(.05, .16, e.x) * uCalm + e.z * 7., n = floor(ph); beat = smoothstep(0., .22, fract(ph)) * (1. - smoothstep(.78, 1., fract(ph))); jit = hash3(ivec3(id + ivec2(int(n) * 7, int(n)), uSalt + 120)); }
  float kind; vUV = dipGround(X, wet, jit, kind); float L = (.0098 * pow(dd, .97) + .0012) * (.72 + .6 * k.y), W = L * mix(.42, .62, k.z); vec2 ax;
  if (kind == 2.) { L *= 1.75; W *= .92; ax = vec2(1., (k.x - .5) * .16); } else if (kind == 1.) { float a = 1.5708 + (k.x - .5) * 1.5; ax = vec2(cos(a), sin(a)); } else if (kind == 0.) { float a = (k.x - .5) * 2.1 + (k.y < .25 ? 1.2 : 0.); ax = vec2(cos(a), sin(a)); } else { float a = k.x * 6.283; ax = vec2(cos(a), sin(a)); L *= .85; }
  if (kind != 2. && dd < 9.) { float far = smoothstep(9., 4., dd); W *= 1. - .18 * far; }
  if (vUV.z > .5) { L *= 1. - .18 * a2; W *= 1. - .18 * a2; } vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float gs = sqrt(g) * beat, fl = uMode == 0 ? flatten(X.z) : 1.; vec2 off = (ax * vQ.x * L + vec2(-ax.y, ax.x) * vQ.y * W) * .62 * gs * fl;
  vec3 C = E + (X - E) * fl; gl_Position = projCard(C, off, (.02 + .02 * e.y + (kind == 2. ? 0. : L * .3)) * fl);
  vHalf = vec2(4.2, 2.4) / (vUV.z > .5 ? IMG2 : IMG); vS = vec4(e.y, kind, smoothstep(.15, .8, X.z < ZC ? 1. : moved(X)), a2);
}`, sh.common(D) + `uniform sampler2D uPaint, uExtra2; in vec3 vUV; in vec2 vQ, vHalf; flat in vec4 vS; out vec4 o;
void main() {
  float r = length(vQ) + (vnoise(vQ * 2.4 + vS.x * 61.) - .5) * .42, a = clamp((.86 - r) / max(fwidth(r), .02) + .5, 0., 1.); if (a < .1) discard;
  vec2 uv = vUV.xy + vQ * vHalf; vec3 c, m; if (vUV.z > .5) { c = texture(uExtra2, uv).rgb; m = textureLod(uExtra2, vUV.xy, 5.).rgb; } else { c = textureLod(uPaint, uv, 1.2).rgb; m = textureLod(uPaint, vUV.xy, 5.5).rgb; }
  float punch = vUV.z > .5 ? (vS.y == 3. ? 1.1 : mix(1.8, 1.25, vS.w)) : vS.y == 2. ? 1.5 : 1.6; c = m + (c - m) * punch; if (vUV.z > .5) { vec3 q = hash3(ivec3(int(vS.x * 9e5), 5, 5)); if (vS.y != 3.) c += (q.x < (vS.y == 2. ? .3 : .13) ? vec3(-.09, -.01, .12) : q.x < .55 ? vec3(.12, .03, -.08) : q.x < .8 ? vec3(.07, .08, -.05) : vec3(-.05, .05, -.03)) * (.45 + .75 * q.y) * (1. - .6 * vS.w); } else if (vS.y < 2.) {   // orange among the sunlit greens, blue and violet in the shade
    vec3 q = hash3(ivec3(int(vS.x * 9e5), 6, 5)); c += vS.z * (vS.y == 1. ? vec3(.032, .044, .044) + (q.x < .20 ? vec3(-.02, .04, .17) : q.x < .30 ? vec3(.08, .01, .15) : q.x < .37 ? vec3(.20, .09, -.02) : q.x < .5 ? vec3(.05, .11, -.01) : vec3(0.)) * (.5 + .7 * q.y) : (q.x < .09 ? vec3(.10, -.04, -.08) : q.x < .14 ? vec3(-.10, -.05, .12) : q.x < .26 ? vec3(-.08, .02, -.02) : q.x < .4 ? vec3(.09, .08, .0) : vec3(0.)) * (.5 + .8 * q.y)); }
  c *= 1. + (vS.y == 2. ? .09 : .05) * sin(uTime * (.4 + .9 * vS.x) + vS.x * 80.) * uCalm; o = vec4(clamp(c, 0., 1.), a);
}`];

// ---------- the other shore, all the way round ----------
export const ring = (D, def, sh) => [sh.common(D) + `out vec3 vX; void main() { int q = gl_VertexID / 6, c = gl_VertexID % 6; float a = (float(q) + (c == 1 || c == 2 || c == 4 ? 1. : 0.)) / 128. * 6.2831853, t = c == 2 || c == 4 || c == 5 ? 1. : 0.; vX = vec3(sin(a) * 410., mix(-1.4, 34., t), cos(a) * 410.); float fl = uMode == 0 ? flatten(max(vX.z, .1)) : 1.; gl_Position = proj(toView(E + (vX - E) * fl)); if (uMode == 0 && vX.z < 1.) gl_Position = vec4(2, 2, 2, 1); }`,
sh.common(D) + dip + `in vec3 vX; out vec4 o;
float wall(float a) { return 3.9 + .5 * step(.5, vnoise(vec2(a * 9., 1.))); }
float top(float a, out float what) {                                   // how high it reaches here, and with what: 1 leaves, 2 house
  float t = 4. + 8. * pow(vnoise(vec2(a * 11., 5.)), 1.4) + 4. * vnoise(vec2(a * 47., 9.)), id = floor(a * 44.), u = fract(a * 44.); vec3 h = hash3(ivec3(int(id), 3, 3)); what = 1.; if (vnoise(vec2(a * 63., 20.)) > .82) t += 6.;
  if (h.x < .34 && abs(u - .5) < .24 + .2 * h.y) { float b = 6. + 5. * h.z; if (b > t) { t = b; what = 2.; } } return t;
}
void main() {
  if (cut(vX)) discard; vec2 q = seen1(vX); if (in1(vX, q)) discard; float a2 = at2(); vec2 q2 = seen2(vX); if (a2 > .5 && in2(q2) && min(q2.x, 1600. - q2.x) > 16. + 190. * vnoise(vX.xz * .8 + vX.y)) discard;
  float a = atan(vX.x, vX.z), S = 2.5; vec2 p = vec2(a * 410., vX.y) / S; ivec2 b = ivec2(floor(p)); float best = -1.; vec3 c = vec3(0); float A = 0.;
  for (int i = 0; i < 9; i++) {
    ivec2 id = b + ivec2(i % 3, i / 3) - 1; vec3 h = hash3(ivec3(id, 21)), g = hash3(ivec3(id, 22)); vec2 m = vec2(id) + .2 + .6 * h.xy; float r = .56 + .24 * g.z, d = length(p - m); if (d > r || h.z < best) continue;
    float az = m.x * S / 410., y = m.y * S, w, t = top(az, w); vec2 u; if (y < wall(az)) u = mix(vec2(445., 203.), vec2(700., 225.), g.xy); else if (y > t) continue; else if (w > 1.5) u = y > t - 2.2 ? mix(vec2(180., 160.), vec2(214., 172.), g.xy) : mix(vec2(23., 172.), vec2(64., 194.), g.xy); else u = g.z < .6 ? mix(vec2(20., 150.), vec2(66., 176.), g.xy) : mix(vec2(74., 100.), vec2(96., 180.), g.xy);
    best = h.z; vec3 k = textureLod(uPaint, u / IMG, 1.).rgb, n = textureLod(uPaint, u / IMG, 5.).rgb; c = n + (k - n) * 1.3; if (fract(g.x * 31.7) < a2) { u = y < wall(az) ? mix(vec2(820., 352.), vec2(1240., 398.), g.xy) : mix(vec2(1290., 200.), vec2(1580., 380.), g.xy); c = textureLod(uExtra2, u / IMG2, 1.5).rgb; } A = clamp((r - d) / max(fwidth(p.x) , .001), 0., 1.);
  }
  if (best < 0.) { float w, t = top(a, w); if (vX.y > min(t, 40.) - 1.4) discard; c = textureLod(uPaint, (vX.y < wall(a) ? vec2(560., 213.) : vec2(43., 163.)) / IMG, 5.).rgb; A = 1.; } if (A < .1) discard; o = vec4(c, max(A, .6));
}`];
