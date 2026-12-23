// Seurat's hand, in GLSL. Every dot here is a small dab of his own paint, dipped out of the scans at the moment it is drawn.
import { terrainParts } from './plan.js';
export { terrainParts };
// Where to dip the brush. All rectangles are in pictures 1600 px wide.
export const dip = terrainParts + `
uniform sampler2D uPaint, uExtra2, uExtra4;                          // the empty island, the empty bank at Asnieres, the ground plan
float inside(vec2 q, vec2 lo, vec2 hi) { vec2 a = min(q - lo, hi - q); return min(a.x, a.y); }
vec2 seen1(vec3 X) { vec3 v = X - E; return v.z < .05 ? vec2(-9999.) : vec2(v.x / v.z * F + 800., HOR - v.y / v.z * F); }
vec2 seen2(vec3 X) { vec2 l = local2(X.xz); return l.y < .05 ? vec2(-9999.) : vec2(l.x / l.y * F2 + 800., HOR2 - (X.y - E2.y) / l.y * F2); }
bool in1(vec3 X, vec2 q) { return X.z > ZC && inside(q, vec2(15., 12.), vec2(1584., 1051.)) > (uMode == 0 ? 6. : 0.); }
bool in2(vec2 q) { return inside(q, vec2(3.), IMG2 - 3.) > 0.; }
float woodRow(float x) { return x < 1236. ? 0. : x < 1290. ? mix(222., 312., (x - 1236.) / 54.) : x < 1360. ? mix(312., 357., (x - 1290.) / 70.) : 357.; }
float at2() { return uMode > 0 ? 1. - smoothstep(.7, 3.2, distance(uP, E2)) : 0.; }                                     // 1 where the second picture lines up
float shadeAt(vec2 xz) { return step(.5, textureLod(uExtra4, (xz + vec2(32., 64.)) / vec2(96., 128.), 0.).r); }
float bank2(float y) { return y < 520. ? 390. + (y - 400.) * 1.8 : y < 700. ? 610. + (y - 520.) * 1.06 : y < 800. ? 800. + (y - 700.) * 2.5 : y < 850. ? 1050. + (y - 800.) * 3. : 1200. + (y - 850.) * 1.33; }   // where his bank meets the water, on his canvas
// Ground or water at X. h: three random numbers, all .5 for the mean. Gives the place to dip (0..1), and which picture. kind: 0 sun, 1 shade, 2 water, 3 sand.
vec3 dipGround(vec3 X, bool wet, vec3 h, out float kind) {
  vec2 j = h.xy - .5, q = seen1(X); float n1 = vnoise(X.xz * .31 + 3.), n2 = vnoise(X.xz * .23 + 40.), t = west(X.xz), a; bool far2 = t > (wet ? -5. + 6. * (h.z - .5) : -.6);
  if (far2) {
    vec2 p = seen2(X); kind = wet ? 2. : 0.;
    if (in2(p) && p.y > (wet ? 408. : 372.)) return vec3((p + j * vec2(26., 8.)) / IMG2, 1.);
    if (p.x > -9000.) { vec2 w = vec2(p.x < 0. ? -p.x : p.x > 1600. ? 3200. - p.x : p.x, p.y > IMG2.y ? 2. * IMG2.y - p.y : p.y) + j * vec2(110., 36.); w.x = 15. + abs(w.x - 15.); w.x = 1585. - abs(1585. - w.x); if (p.y > IMG2.y) w.y = 1045. - abs(1045. - w.y); float out_ = max(max(-p.x, p.x - 1600.), p.y - IMG2.y); if (out_ < 620. * fract(h.z * 7.77 + h.x) && w.y > (wet ? 430. : 378.) && w.y < 1046. && w.x > 14. && w.x < 1586. && !(w.x < 160. && w.y > 1005.) && (wet ? w.x > bank2(w.y) + 60. : w.x < bank2(w.y) - 60.)) return vec3(w / IMG2, 1.); }   // beside it the same colours go on
    if (wet) return vec3((vec2(mix(860., 1560., n1), mix(560., 860., n2)) + j * vec2(180., 60.)) / IMG2, 1.);
    float v = local2(X.xz).y;
    if (t < .30 + .5 * (h.z - .5)) { float x = mix(930., 1370., fract(n1 * 1.7 + h.x * .6)), y = x < 1050. ? 752. + (x - 900.) * .37 : x < 1200. ? 812. + (x - 1050.) * .33 : 864. + (x - 1200.) * .76; kind = 1.; return vec3((vec2(x - 10., y) + j * vec2(20., 16.)) / IMG2, 1.); }   // the torn edge of the turf
    float sh = smoothstep(.25, 1.1, t / max(smoothstep(9., 13., v) + smoothstep(-1., -5., v), .01) + (h.z - .5) * .7 + (n1 - .5)); if (sh < .5) { kind = 3.; return vec3((vec2(mix(150., 520., n1), mix(505., 545., n2)) + j * vec2(60., 18.)) / IMG2, 1.); }
    n2 = clamp(n2 + (h.z - .5) * .22, 0., 1.); return vec3(((n2 < .5 ? vec2(mix(420., 780., n1), mix(655., 745., n2 * 2.)) : vec2(mix(990., 1230., n1), mix(860., 1030., n2 * 2. - 1.))) + j * vec2(60., 30.)) / IMG2, 1.);
  }
  if (in1(X, q)) {
    bool reeds = q.x > 60. && q.x < 262. && q.y > 406. && q.y < 456. || q.x < 90. && q.y > 488. && q.y < 616.;      // his reeds stay behind on the canvas
    if (wet && h.z >= (reeds ? smoothstep(.0, .10, moved(X)) : smoothstep(.05, .30, moved(X))) && q.y > 231. && !(q.x > 255. && q.x < 452. && q.y < 250.)) { kind = 2.; return vec3((q + j * vec2(22., 7.)) / IMG, 0.); }
    if (!wet && h.z >= smoothstep(.35, 1., moved(X)) && q.y > woodRow(q.x) + 3.) { kind = shadeAt(X.xz); vec2 w = q + j * vec2(150., 26.); if (w.x > 20. && w.x < 1580. && w.y > woodRow(w.x) + 5. && w.y < 1046.) { float z = 1.6 * F / (w.y - HOR); vec2 g = vec2((w.x - 800.) / F * z, z); if (g.x > shore(z) + 1.4 && abs(shadeAt(g) - kind) < .5) q = w; else q += j * vec2(13., 9.); } return vec3(clamp(q, vec2(17., 230.), vec2(1583., 1049.)) / IMG, 0.); }
  }
  if (wet) { kind = 2.; float y = mix(250., 410., n2 * .7 + .3 * h.z); return vec3(clamp(vec2(mix(24., 300. - (y - 250.) * .3, n1), y) + j * vec2(70., 16.), vec2(18., 238.), vec2(300., 440.)) / IMG, 0.); }
  vec2 m = textureLod(uExtra4, (X.xz + vec2(32., 64.)) / vec2(96., 128.), 0.).rg; kind = step(.5, m.r + (h.z - .5) * .5);
  if (X.z > ZC + .3 && q.x > 800. && q.y > 372. && q.y < 1040.) { vec2 w = vec2(1572. - 190. * h.x, q.y + j.y * 12.); float z = 1.6 * F / (w.y - HOR); if (abs(shadeAt(vec2((w.x - 800.) / F * z, z)) - kind) < .5) return vec3(w / IMG, 0.); }
  if (m.g + (h.z - .5) * .7 > .55) { kind = 3.; return vec3((vec2(mix(40., 112., n1), 0.) + vec2(0., mix(655., 622., n1)) + j * vec2(20., 9.)) / IMG, 0.); }
  if (kind > .5) return vec3((n2 < .5 ? vec2(mix(640., 1090., n1), mix(722., 812., n2 * 2.)) : vec2(mix(90., 440., n1), mix(862., 930., n2 * 2. - 1.)) + 0.) / IMG + j * vec2(60., 30.) / IMG, 0.);
  n2 = clamp(n2 + (h.z - .5) * .22, 0., 1.); return vec3(((n2 < .5 ? vec2(mix(1100., 1560., n1), mix(552., 628., n2 * 2.)) : vec2(mix(190., 540., n1), mix(590., 675., n2 * 2. - 1.))) + j * vec2(50., 18.)) / IMG, 0.);
}
// Where the line of sight through X0 really meets the bank or the water.
vec3 hit(vec3 X0) {
  vec3 d = X0 - uP; if (d.y > -.001) return X0; float a = max(uP.y / -d.y, 0.), b = (uP.y - WATER) / -d.y; vec3 p = uP + d * a; float s = p.y - land(p.xz); if (s < .002) return p; float t0 = a, s0 = s;
  for (int i = 1; i <= 16; i++) { float t = mix(a, b, float(i) / 16.); p = uP + d * t; s = p.y - max(land(p.xz), WATER); if (s < .002) { for (int k = 0; k < 7; k++) { float m = (t0 + t) * .5; p = uP + d * m; if (p.y - max(land(p.xz), WATER) < .002) t = m; else t0 = m; } return uP + d * t; } t0 = t; s0 = s; } return p;
}
vec3 paintAt(vec3 uv, float lod) { return uv.z > .5 ? textureLod(uExtra2, uv.xy, lod).rgb : textureLod(uPaint, uv.xy, lod).rgb; }
// 0 where one of his two pictures is showing from its own spot: there his strokes stand alone.
float alone(vec3 X, float seed, float a2) {
  vec2 q = seen1(X); float g = 1., mv = moved(X); if (uMode > 0 && X.y < WATER + .01) mv += .25 * smoothstep(ZC + .2, ZC + 2.4, distance(uP, E));
  if (in1(X, q)) { float side = uMode > 0 ? 1. - clamp((min(q.x, 1600. - q.x) - 30. - 130. * seed) / 14., 0., 1.) : 0.; g = max(smoothstep(.03, .22, mv + (seed - .5) * .06), side); }
  if (a2 > 0.) { vec2 p = seen2(X); if (in2(p)) { float m = inside(p, vec2(0.), IMG2); g *= 1. - a2 * clamp((m - 14. - 250. * seed) / 14., 0., 1.); } }
  return g;
}
// The same for leaves, which take over sooner and also along the top of the canvas.
float aloneLeaf(vec3 X, float seed, float a2) {
  vec2 q = seen1(X); float g = 1., mv = moved(X); if (in1(X, q)) { float side = uMode > 0 ? 1. - clamp((min(min(q.x, 1600. - q.x), q.y + 14.) - 30. - 150. * seed) / 14., 0., 1.) : 0.; g = max(smoothstep(.02, .13, mv + (seed - .5) * .05), side); }
  if (a2 > 0.) { vec2 p = seen2(X); if (in2(p)) g *= 1. - a2 * clamp((min(p.x, 1600. - p.x) - 14. - 230. * seed * seed) / 14., 0., 1.); } return g;
}
`;
// Leaves catch the sun from the left; inside and below they are blue-green.
export const leaf = `
vec3 leaf(vec3 m, vec3 r, float lit, float lod) {
  vec2 q = seen1(m), u; bool his = in1(m, q) && (q.x > 612. && q.y < 184. || q.x > 262. && q.x < 540. && q.y < 178. || q.x > 1300. && q.y < 340.); lit += (vnoise(m.xz * 1.3 + m.y * .9) - .5) * .42 + (r.z - .5) * .26;
  if (his && r.z < .7 && moved(m) < .45) u = q + (r.xy - .5) * 30.;
  else if (lit > .62) u = r.x < .8 ? mix(vec2(285., 34.), vec2(540., 176.), r.yx * vec2(1., 1.25)) : mix(vec2(888., 34.), vec2(924., 108.), r.yx); else if (lit > .40) u = r.y < .5 ? mix(vec2(330., 120.), vec2(560., 186.), r.xz) : mix(vec2(640., 40.), vec2(900., 176.), r.xz); else u = r.y < .6 ? mix(vec2(1318., 60.), vec2(1560., 330.), r.xz) : mix(vec2(625., 70.), vec2(770., 178.), r.xz);
  u.y = clamp(u.y, 20., 1040.); u.x = clamp(u.x, 20., 1580.); vec3 c = textureLod(uPaint, u / IMG, lod).rgb, k = textureLod(uPaint, u / IMG, 5.5).rgb; c = k + (c - k) * 1.35; float two = at2(); if (fract(r.x * 17.3 + r.y * 5.7) < two) { u = lit > .55 ? (r.z < .6 ? mix(vec2(1330., 130.), vec2(1480., 250.), r.xy) : mix(vec2(120., 215.), vec2(250., 280.), r.xy)) : mix(vec2(1300., 265.), vec2(1585., 385.), r.xy); c = textureLod(uExtra2, u / IMG2, lod).rgb; k = textureLod(uExtra2, u / IMG2, 5.).rgb; return (k + (c - k) * 1.3) * mix(.88, 1.10, smoothstep(.2, .9, lit)); } return c * mix(.92, 1.16, smoothstep(.3, .9, lit)) * (lit > .62 ? vec3(1.06, 1.03, .92) : vec3(1.));
}
`;
export const bump = `float bump(vec3 q, float s) { return .5 * sin(dot(q, vec3(3.1, 1.7, 2.3)) + s * 40.) + .32 * sin(dot(q, vec3(-2.6, 4.3, 3.9)) + s * 71.) + .25 * sin(dot(q, vec3(6.3, -5.2, 4.1)) + s * 13.); }
`;
// Dots in space: a jittered grid of small balls, cut by whatever surface is being painted, the foremost of each cell's neighbours winning. s: size of a cell. ctr, rnd: the winner's middle and its random numbers.
export const ball = `
float ball(vec3 p, float s, float grow, int salt, out vec3 ctr, out vec3 rnd) {
  const mat3 R = mat3(.7071, .5, .5, -.7071, .5, .5, 0., -.7071, .7071); vec3 g = R * p / s; ivec3 b = ivec3(floor(g - .5)); float best = -1., cov = 0.; ctr = p; rnd = vec3(.5);
  for (int i = 0; i < 8; i++) {
    ivec3 id = b + ivec3(i & 1, (i >> 1) & 1, i >> 2); vec3 h = hash3(ivec3(id.x, id.y, id.z * 61 + salt)), c = vec3(id) + .24 + .52 * h, e = g - c; float r = (.44 + .26 * fract(h.x * 57.31)) * grow, d = length(e);
    if (d < r && h.z > best) { best = h.z; ctr = c * s * R; rnd = vec3(h.xy, fract(h.z * 91.7)); cov = (r - d) * s; }
  }
  return cov;                                                          // how far inside the dot, in the units of p: 0 = between dots
}
// The size of dot that looks right from here: his dots stay the same on the canvas, so they grow with distance. lo: cell size of the finer set; blend: 0 all fine .. 1 all coarse.
float sizeAt(float want, out float blend) { float l = log2(want), n = floor(l); blend = l - n; return exp2(n); }
`;
export const SUNDIR = 'normalize(vec3(-.80, .52, -.30))';
