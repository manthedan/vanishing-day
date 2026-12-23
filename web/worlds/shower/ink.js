// How this world is printed: flat colours with a contour of even width, the grain of the block, and the print itself wherever it can still be seen from where the visitor stands.
import { planGLSL } from './plan.js';
import { vanGLSL } from './vango.js';
export const SKY = 1, FAR = 2, WATER = 3, TIMBER = 4, RAIL = 5, DECK = 6;
const full = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`;

// ---------- shared by every pass ----------
export const ink = `
uniform sampler2D uExtra, uExtra2, uExtra3, uExtra4;                   // the print without rain and people; what each of its pixels shows, with rows of colours below; grain; Van Gogh's copy laid over the print
uniform float uOpen, uOpen2, uTurn; uniform vec3 uE2;                         // uOpen: how far the sky has opened up. uTurn: how far Van Gogh has got, 0..1. uE2: the far hill, where his picture is seen from
${planGLSL}${vanGLSL}
const vec3 LINE = vec3(.095, .095, .115);
vec3 ramp(int i, float t) { return texelFetch(uExtra2, ivec2(clamp(t, 0., 1.) * 1599., 2468 + 2 * i), 0).rgb; }                    // 0 sky, 1 water, 2 far shore; 3, 4, 5 the same as Van Gogh saw them
vec3 skyRow(float y) { return ramp(0, y / 860.); }
vec3 waterRow(float y) { return ramp(1, (y - 850.) / 1617.); }
float paler(float y) { return y - max(y - 2180., 0.) * .42 * uOpen; }                                                                // the near-black edge along the foot of the print is only there while you stand before it
// Grain that keeps its size on the paper, however near or far the thing is: neighbouring sizes are blended. p in metres, d: metres away.
float grain(vec2 p, float d, int ch) {
  float l = log2(max(d, .3) * uFoc.x * 0. + max(d, .3) * .066), o = floor(l); vec2 a = p * exp2(-o), b = p * exp2(-o - 1.); vec3 s = texture(uExtra3, a).rgb, t = texture(uExtra3, b * 1.0 + .37).rgb; float f = smoothstep(.3, .7, l - o);
  return mix(s[ch], t[ch], f) - .502;
}
float inside(vec2 q) { vec2 e = min(q, 1. - q) * IMG; return min(e.x, e.y); }                                                      // how far inside the picture's edge, in its own pixels
int label(vec2 q, int ch) { return int(texelFetch(uExtra2, ivec2(clamp(q, 0., .9999) * IMG), 0)[ch] * 7.97 + .5); }
// The print's own colour where it shows this thing, for as long as the visitor stands near the painter's place; otherwise the colour asked for.
vec3 his(vec2 q, float mv, float z, vec3 own, int lab, vec2 fade, float seed) {
  float e = inside(q); if (z < ZC || e < 0.) return own;
  bool shown = label(q, 0) == lab; if (!shown && uMode == 0) mv *= smoothstep(.1, 1.3, uP.z);         // what he left out, such as the steps down the hill, keeps to his colours until you are about to step in
  float k = shown ? 1. - smoothstep(fade.x, fade.y, mv + (seed - .5) * (fade.y - fade.x) * .5) : 1. - smoothstep(.012, .04, mv);
  k *= mix(1., smoothstep(0., 60., e - 90. * seed), smoothstep(.0, .02, mv));
  return k > 0. ? mix(own, texture(uExtra, q, -.7).rgb, k) : own;
}
// The same with his copy, seen from the far hill.
vec3 vans(vec3 X, vec3 own, int lab, vec2 fade, float seed) {
  vec3 Y = turned(X); if (Y.z < ZC) return own; vec2 q = onCanvas(Y); float e = inside(q); if (e < 0.) return own; float mv = moved2(X); fade *= .45;
  float k = label(q, 1) == lab ? 1. - smoothstep(fade.x, fade.y, mv + (seed - .5) * (fade.y - fade.x) * .5) : 1. - smoothstep(.012, .04, mv); k *= mix(1., smoothstep(0., 90., e - 180. * seed), smoothstep(.0, .02, mv));
  return k > 0. ? mix(own, texture(uExtra4, q, -.7).rgb, k) : own;
}
float waterAt(vec2 p) { return min(29.3 + 42.4 * pow(max(river(p).y + 33., 0.) / 33., 1.1) + 26. * smoothstep(34., 74., length(p)), max(length(p), 28.1)); }
vec3 vanWater(vec2 p) { float y = HOR + 12.5 * F / waterAt(2. * C2 - p); return mix(mix(mix(vec3(.35, .43, .42), vec3(.345, .44, .35), smoothstep(1000., 1400., y)), vec3(.25, .35, .30), smoothstep(1700., 2100., y)), vec3(.10, .17, .245), smoothstep(2080., 2360., y)); }
// Which stroke of the brush a point belongs to: a number for each, on a grid of long narrow cells with frayed ends. p in strokes: x along, y across.
float dab(vec2 p) { float j = floor(p.y + .35 * (vnoise(p * vec2(1.3, .5)) - .5)); return hash3(ivec3(int(floor(p.x + hash3(ivec3(int(j), 3, 8)).x * 7. + .5 * vnoise(p * vec2(1., 3.)))), int(j), 21)).x; }
float hairs(vec2 p) { return .88 + .24 * vnoise(p * vec2(1.7, 11.)); }                                                                  // the marks of the bristles along it
vec3 vanSky(float el) { float y = HOR - el * F / mix(1., 4., uOpen2); return ramp(3, clamp((y < -50. ? (-50. - y) * .6 : y) / 860., 0., .55 + .45 * step(0., y))); }                            // above the dark band along the top of his picture it grows light again
float pen(float px, float w) { return 1. - smoothstep(w - .55, w + .55, px); }                                                      // a line w pixels either side
float penSize(float d) { return clamp(.0058 * uFoc.y * uRes.y * .5 / d, .55, 2.3) * uRes.y / 900.; }
// How much of the woods along the quay is seen: they make way as the visitor comes ashore there, and the woods further inland show instead.
float inlandOf(vec2 p, float n) { float side = river(p).y > 0. ? 1. : -1.; return smoothstep(24., 40., 58. - side * river(uP.xz).y + (n - .5) * 8.); }
vec3 air(vec3 c, float d, float a, float b, float y) { return mix(c, ramp(2, clamp((3. - y) / 16., 0., 1.)), smoothstep(a, b, d)); }       // far things sink into the flat blue-grey of the other shore
`;
export const inkV = ink.replaceAll(', -.7).', ').');                      // for vertex shaders, which cannot ask for a sharper reading

// ---------- sky and water, all round ----------
export const background = (D, w, sh) => [sh.common(D, w.terrain) + full, sh.common(D, w.terrain) + sh.rays + ink + `
out vec4 o; float depthOf(float z) { const float n = ${sh.NEAR}, f = ${sh.FAR}.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }
// Drops on the water: thin rings that widen and go.
float rings(vec2 p, float d, float ppm) {
  float a = 0.; for (int l = 0; l < 2; l++) { float cell = l == 0 ? .8 : 1.7; vec2 g = p / cell + float(l) * 7.3; ivec2 i = ivec2(floor(g)); vec3 h = hash3(ivec3(i, l + 60)); float t = uTime * (.55 + .4 * h.z) + h.z * 9.; ivec2 j = i + ivec2(int(floor(t)) * 17, int(floor(t)) * 5); h = hash3(ivec3(j, l + 70)); t = fract(t);
    float R = cell * .36 * (.35 + .65 * h.z), r = R * sqrt(t); vec2 v = fract(g) * cell - vec2(R) - h.xy * (cell - 2. * R); float e = length(v), dr = max(length(vec2(dFdx(e), dFdy(e))), 1e-4);
    float k = pen(abs(e - r) / dr, .75 * uRes.y / 900.) * smoothstep(1., .55, t); k = max(k, pen(abs(e - r * .55) / dr, .6 * uRes.y / 900.) * smoothstep(.8, .3, t) * step(.4, h.x)); a = max(a, k * step(h.y, .42) * smoothstep(3., 8., R / dr) * smoothstep(.22, .4, vnoise(v * 5. / R + h.xy * 40.))); }
  return a;
}
void main() {
  vec3 d = ray(), O = uP, dir = d;
  if (uMode == 0) {                                                    // through the frame the world unfolds from the flat sheet: work out where this line of sight runs in the unfolded world
    vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); if (uT < .03) { o = vec4(texture(uExtra, q, -.7).rgb, 1.); gl_FragDepth = 1.; return; }
    if (uT < .999) { float zc = min(ZC * 1.5, ZC * (1. + .5 * uT / max(1. - uT, 1e-3))), z = zc * ZC * uT / (ZC - zc * (1. - uT)); vec3 C2_ = uP + d * (zc - uP.z) / d.z; O = Q; dir = E + (C2_ - E) * z / zc - Q; }
  }
  float k = dir.y < -1e-5 ? (WATER - O.y) / dir.y : -1.; vec3 X = O + dir * k, c; float dist = distance(X, uP); gl_FragDepth = 1.; vec2 res = uRes;
  if (k > 0. && dist < 1500.) {
    float mv = moved(X), r = river(X.xz).y, w = waterAt(X.xz);
    vec3 own = waterRow(paler(HOR + 12.5 * F / w)); float g = grain(X.xz, dist, 1); own *= 1. + g * .3; own = mix(own, ramp(2, .62), max(smoothstep(54., 60., abs(r)), smoothstep(355., 366., abs(river(X.xz).x)))); c = his(onCanvas(X), mv, X.z, own, ${WATER}, vec2(.10, .34), g * 3. + .5);
    vec2 to = X.xz - uP.xz; float rr = rings(X.xz, dist, 0.) * smoothstep(.0, .05, max(mv, uMode == 0 ? 0. : .02)) * smoothstep(60., 32., dist); c = mix(c, c * .60 + vec3(.0, .03, .07), rr * .7);
    if (uTurn > 0. && uMode > 0) { vec2 sp = X.xz * vec2(1.5, 5.) / exp2(floor(log2(1. + dist * .05))); float s = dab(sp), v = van(r, s * .8 + .2); if (v > 0.) { vec3 b = vanWater(X.xz) * (.84 + .28 * s) * hairs(sp); if (fract(s * 17.) > .8 && r < 20.) b = mix(b, vec3(.43, .51, .56), .7); b = mix(b, ramp(5, .6), max(smoothstep(54., 60., abs(r)), smoothstep(355., 366., abs(river(X.xz).x)))); c = mix(c, vans(X, b, ${WATER}, vec2(.10, .34), s), v); } }
    vec3 C = uMode == 0 ? E + (X - E) * flatten(X.z) : X; gl_FragDepth = depthOf(dot(C - uP, uFw));
  } else {
    vec3 n = normalize(dir); float el = n.y / max(length(n.xz), .02), y = HOR - el * F / mix(1., 5.2, uOpen); vec3 own = skyRow(max(y, 0.)); own *= mix(1., .82, smoothstep(0., -1500., y));
    vec2 a = vec2(atan(n.x, n.z) / 6.2831853 * 97., atan(el) / .0648); float up = smoothstep(1.35, .9, atan(el)); vec2 fl = n.xz / max(n.y, .3) * 7.; float g = mix(texture(uExtra3, fl).r, texture(uExtra3, a * vec2(1., -1.)).r, up) - .502; own *= 1. + g * .62;
    vec2 q = onCanvas(E + dir); float e = dir.z > 0. ? inside(q) : -1., s = e > 0. ? (1. - smoothstep(.0, .16, uOpen)) * (uMode == 0 ? 1. : smoothstep(0., mix(20., 260., smoothstep(0., .02, uOpen)), e - g * 60.)) : 0.; if (s > 0.) { if (label(q, 0) != ${SKY}) s *= 1. - smoothstep(.0, .02, uOpen + (uMode == 0 ? distance(uP, E) * .002 : 0.)); own = mix(own, texture(uExtra, q, -.7).rgb, s); }
    if (uTurn > 0. && uMode > 0) {
      float az = atan(n.x, n.z), ev = atan(el), s, v; vec2 sp = vec2(ev + az * .4, az * cos(ev) - ev * .4) * vec2(9., 60.); s = dab(sp); v = van(dot(normalize(n.xz + 1e-5), RM) * 50., s * .8 + .2);
      if (v > 0.) { vec3 b = vanSky(el); b = mix(b, b * vec3(.80, .86, .98), smoothstep(.5, 1.4, ev)) * (.88 + .2 * s) * hairs(sp); vec3 Y = vec3(-dir.x, dir.y, -dir.z); if (Y.z > 0.) { vec2 q2 = onCanvas(E + Y); float e2 = inside(q2); if (e2 > 0.) b = mix(b, texture(uExtra4, q2, -.7).rgb, (1. - smoothstep(.0, .16, uOpen2)) * smoothstep(0., mix(20., 260., smoothstep(0., .02, uOpen2)), e2 - s * 40.)); } own = mix(own, b, v); }
    }
    c = own;
  }
  o = vec4(c, 1.);
}`];

// ---------- everything built ----------
export const mesh = (D, w, sh) => [sh.common(D, w.terrain) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; uniform vec4 uMove; uniform vec3 uPin;             // uMove: shift, turn (cos, sin) about uPin.xy; uPin.z = 1 for things that move
out vec3 vX, vC; out vec4 vA; flat out vec3 vN; flat out vec2 vM;
void main() {
  vec3 X = a0.xyz, n = a2.xyz; float m = a0.w; vec4 A = a1; if (uPin.z > .5) { vec2 v = X.xz - uPin.xy; X.xz = uPin.xy + uMove.xy + vec2(v.x * uMove.z - v.y * uMove.w, v.x * uMove.w + v.y * uMove.z); n.xz = vec2(n.x * uMove.z - n.z * uMove.w, n.x * uMove.w + n.z * uMove.z); }
  if (m > 99.) { m -= 100.; vec3 side = normalize(cross(n, X - uP)); n = normalize(cross(side, n)); X += side * a1.x; A.x += a1.z * .5; }
  vec3 Y = X; if (uMode == 0) Y.z = max(Y.z, .3 * ZC); vec3 C = uMode == 0 ? E + (Y - E) * flatten(Y.z) : X;
  vX = X; vC = C; vA = A; vN = n; vM = vec2(m, a2.w); gl_Position = proj(toView(C));
}`, sh.common(D, w.terrain) + ink + `
uniform float uRaft; in vec3 vX, vC; in vec4 vA; flat in vec3 vN; flat in vec2 vM; out vec4 o;
const vec3 COL[16] = vec3[16](vec3(.935, .888, .70), vec3(.866, .585, .495), vec3(.31, .295, .30), vec3(.44, .47, .47), vec3(.45, .53, .42), vec3(.30, .33, .37), vec3(.84, .79, .64), vec3(.80, .77, .67), vec3(.17, .30, .27), vec3(.36, .29, .26), vec3(.80, .53, .44), vec3(.5), vec3(.925, .86, .66), vec3(.93, .89, .74), vec3(.42, .39, .37), vec3(.25, .39, .54));
const vec3 VCOL[16] = vec3[16](vec3(.79, .70, .46), vec3(.62, .43, .16), vec3(.36, .295, .325), vec3(.44, .43, .38), vec3(.34, .47, .27), vec3(.29, .30, .43), vec3(.76, .67, .44), vec3(.74, .66, .46), vec3(.13, .24, .20), vec3(.34, .26, .23), vec3(.50, .37, .22), vec3(.5), vec3(.73, .58, .29), vec3(.8, .7, .5), vec3(.4, .34, .33), vec3(.32, .40, .64));
uniform sampler2D uGround;
float lobes(float q) { return abs(sin(q * .21 + 2. * vnoise(vec2(q * .05, 3.)))) * 1.3 + vnoise(vec2(q * 1.1, 9.)) * .5 + vnoise(vec2(q * 3.3, 5.)) * .22; }
void main() {
  if (cut(vX) || (uMode == 0 && vX.z < ZC)) discard; int m = int(vM.x + .5); if (m == 10 && vnoise(vA.xy * vec2(30., 6.) + vM.y * 40.) > uRaft * 1.2 - .1) discard; float d = distance(vX, uP), S = uRes.y / 900., lw = penSize(d), al = 1.;
  vec2 fw = max(fwidth(vA.xy), vec2(1e-6)), px = min(vA.xy, vA.zw - vA.xy) / fw; float seed = vM.y; vec3 c = COL[m]; vec2 uv = vA.xy; int lab = 0; vec2 fade = vec2(.18, .42); float haze0 = 45., haze1 = 150., gr = 1., line = 0.;
  float wob = .62 + .75 * vnoise(vec2(uv.y * 2.3 + seed * 40., seed * 91. + step(vA.x, vA.z * .5) * 7.)), room = smoothstep(1.6, 4.5, min(vA.z / fw.x, vA.w / fw.y) / max(lw, .1) * .5);
  if (m == 0) {                                                        // the deck: planks laid across, a double seam along
    lab = ${DECK}; float s = uv.y - 10., v = uv.x, sm = s - MID, h = clamp(abs(sm) / 27., 0., 1.), off = -.02 + .95 * smoothstep(.02, .55, h) * (1. - smoothstep(.55, 1., h)), seam = WIDE * .5 - sign(sm) * off;
    float ps = s / .31, i = floor(ps + .5), r1 = abs(ps - i) / max(fwidth(ps), 1e-5); vec3 q = hash3(ivec3(int(i), v < seam ? 1 : 2, 44)); float a = v < seam ? 0. : seam, b = v < seam ? seam : WIDE, t = (v - a) / (b - a);
    float on = step(q.x * .55 - .1, t) * step(t, q.x * .55 + .28 + q.y * .5) * step(q.z, .82), dash = smoothstep(.30, .36, vnoise(vec2(v * 3.4 + q.x * 50., i))); line = pen(r1, lw * .72 * (.6 + .6 * vnoise(vec2(v * 5., i * 3.)))) * on * dash * smoothstep(.22, .10, fwidth(ps));
    float r2 = min(abs(v - seam + .05), abs(v - seam - .05)) / fw.x; line = max(line, pen(r2, lw * .8 * wob) * step(.16, vnoise(vec2(s * .8, step(v, seam) * 5.)))); px = vec2(1e3); fade = vec2(.2, .5); c *= mix(1., .955, smoothstep(.5, .72, vnoise(vec2(i * .7, 2.))) * .8);
  } else if (m == 1 || m == 12) { lab = ${RAIL}; if (m == 1) c *= vN.y > .7 ? 1.06 : abs(vN.y) > .7 ? .72 : 1.; }
  else if (m == 2 || m == 14) { lab = ${TIMBER}; fade = vec2(.05, .16); c *= vN.y > .7 ? 1.18 : vN.y < -.7 ? .82 : 1. + .07 * (vnoise(vec2(seed * 50., 1.)) * 2. - 1.); float k = uv.x / vA.z * 3. + seed * 9., i = floor(k), gx = abs(fract(k) - .5 - .25 * (vnoise(vec2(uv.y * .35, i + seed * 30.)) - .5)) / max(fwidth(k), 1e-5); line = pen(gx, lw * .55) * smoothstep(.56, .64, vnoise(vec2(uv.y * .9, i * 7. + seed * 60.))) * smoothstep(10., 26., vA.z / fw.x); haze0 = 60.; haze1 = 170.; }
  else if (m == 4) {                                                   // grass on the banks
    vec2 rv = uv; bool farSide = river(vX.xz).y > 0.; float g = vnoise(vX.xz * .22), steep = smoothstep(.97, .86, vN.y), low = smoothstep(-2., -8.5, vX.y); c = mix(vec3(.50, .57, .42), vec3(.33, .45, .41), low * .8); c = mix(c, vec3(.60, .63, .46), smoothstep(.62, .60, vN.y * .5 + g * .3) * .35 * (1. - low));
    float pd = pathAt(vX.xz) + (vnoise(vX.xz * 1.9) - .5) * .5, pw = 1.05, e = (pw - pd) / max(fwidth(pd), 1e-4); vec3 earth = vec3(.80, .745, .58) * mix(1., .93, vnoise(vX.xz * .7)); c = mix(c, earth, clamp(e + .5, 0., 1.) * smoothstep(-.9, -2.6, vX.y)); line = pen(abs(e), lw * .9 * wob) * step(.35, vnoise(vX.xz * 1.1 + 7.)) * smoothstep(-.9, -2.6, vX.y);
    px = vec2(1e3); haze0 = 35.; haze1 = 95.;
  } else if (m == 15) {                                                // the far shore, cut out of one sheet
    float top = vA.y + lobes(uv.x) * vA.w; float y = vX.y, e = (top - y) / max(fwidth(y), 1e-4); al = clamp(e + .5, 0., 1.); float sd = inlandOf(vX.xz, vnoise(vec2(uv.x * 1.3, y))); al *= seed > .7 ? 1. : seed > .4 ? sd : 1. - sd; if (al < .02) discard; c = ramp(2, clamp((3. - y) / 16., 0., 1.)); lab = ${FAR}; uv.y = y; px = vec2(1e3); haze0 = 1e4; haze1 = 2e4; fade = vec2(.3, .6); gr = .6;
  } else { if (m == 3) { c *= 1. + .1 * (vnoise(floor(vec2(uv.y * .8 + step(1., mod(uv.x, 1.6) / .8) * .5, uv.x / .8)) * 3.7) - .5); vec2 st = vec2(uv.y * .8 + step(.8, mod(uv.x, 1.6)) * .4, uv.x / .8), ff = abs(fract(st) - .5); line = max(pen((.5 - ff.x) / max(fwidth(st.x), 1e-5), lw * .7), pen((.5 - ff.y) / max(fwidth(st.y), 1e-5), lw * .8)) * smoothstep(.25, .1, fwidth(st.y)); px.x = 1e3; }
    if (m == 5) { float k = uv.x / .28; line = pen(abs(fract(k) - .5) / max(fwidth(k), 1e-5), lw * .6) * smoothstep(.3, .12, fwidth(k)); float k2 = uv.y / .42; line = max(line, pen(abs(fract(k2) - .5) / max(fwidth(k2), 1e-5), lw * .5) * smoothstep(.3, .12, fwidth(k2)) * step(.4, vnoise(uv * 3.))); }
    if (m == 6) { float k = uv.x / .9; line = pen(abs(fract(k) - .5) / max(fwidth(k), 1e-5), lw * .9); c = mix(c, vec3(.62, .60, .52), step(uv.y, .7) * .5); } haze0 = 40.; haze1 = 110.; if (m == 9) { haze0 = 25.; haze1 = 80.; } }
  float cont = pen(min(px.x, px.y), lw * wob) * room; line = max(line, cont) * (1. - smoothstep(haze0 * .7, haze1 * .8, d));
  float g = grain(m == 4 ? vX.xz : uv * vec2(1., 1.) + seed * 7.3, d, m == 15 ? 0 : m == 4 || m == 0 ? 1 : 2); c *= 1. + g * .30 * gr; c = mix(c, LINE, line * .94); c = air(c, d, haze0, haze1, vX.y);
  float z = m == 10 ? -1. : vX.z; c = his(onCanvas(vC), moved(vX), z, c, lab, fade, clamp(g * 3. + .5, 0., 1.));
  if (m == 11) { c = seed > .5 ? vec3(.42, .07, .07) * (.9 + .2 * vnoise(vX.xy * 40.)) : texture(uGround, vA.xy / vA.zw).rgb; o = vec4(his(onCanvas(vC), moved(vX), vX.z, c, 0, fade, .5), 1.); return; }
  if (uTurn > 0. && uMode > 0) {                                       // Van Gogh's ground colour, under his strokes
    vec2 sp = m == 15 ? vec2(uv.x * .22 + uv.y * .4, uv.y * .9 - uv.x * .12) : m == 4 ? vX.xz * vec2(1.6, 5.) : uv.yx * vec2(.8, 6.) + seed * 31.; float s = dab(sp), v = van(river(vX.xz).y, m == 15 ? s : s * .7 + .3);
    if (v > 0.) {
      vec3 b = m == 15 ? ramp(5, clamp((3. - vX.y) / 16., 0., 1.)) * vec3(.96, 1., 1.1) : VCOL[m]; if (m == 4) b = mix(b, vec3(.74, .65, .42), smoothstep(1.15, .95, pathAt(vX.xz)) * smoothstep(.1, -.5, vX.y)); if (m == 1) b *= vN.y > .7 ? 1.12 : 1.; if (m == 2) b = mix(b, s < .33 ? vec3(.50, .42, .28) : vec3(.25, .33, .32), step(abs(s - .5), .5) * step(.62, fract(s * 9.)) * .6);
      b *= (.86 + .28 * s) * mix(1., hairs(sp), smoothstep(90., 20., d)); b = mix(b, vec3(.22, .16, .14), cont * (m == 15 || m == 4 ? 0. : .6)); b = mix(b, ramp(5, clamp((3. - vX.y) / 16., 0., 1.)), smoothstep(60., 190., d) * .8); c = mix(c, vans(vX, b, lab, fade * 1.2, s), v);
    }
  }
  o = vec4(c, al);
}`];

// ---------- needles and grass: cards that face the visitor ----------
export const pads = (D, w, sh) => [sh.common(D, w.terrain) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec2 a1; out vec2 vQ; out vec3 vX, vC; out float vS, vA;
void main() {
  vec3 X = a0.xyz; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float fl = uMode == 0 ? flatten(max(X.z, .3 * ZC)) : 1.; vec3 C = E + (X - E) * fl; float gs = gust(X.xz) * .05 * a0.w;
  gl_Position = projCard(C, (q * vec2(a0.w, a1.x) * .62 + vec2(gs * (q.y + .3), 0.)) * fl, a1.y * .05 * fl); vQ = q * 1.24; vX = X; vec2 of = (q * vec2(a0.w, a1.x) * .62) * fl; vC = C + uR * of.x + uU * of.y; vS = a1.y * 61.; vA = a0.w / a1.x; vec3 v = toView(C); if (v.z < .3 || cut(X) || (uMode == 0 && X.z < ZC)) gl_Position = vec4(2., 2., 2., 1.);
}`, sh.common(D, w.terrain) + ink + `
in vec2 vQ; in vec3 vX, vC; in float vS, vA; out vec4 o;
void main() {
  float x = vQ.x * (1. + .1 * sin(vS * 3.)), t = 1. - x * x, d = distance(vX, uP), lw = penSize(d); if (t <= 0.) discard;
  float top = sqrt(t) * (.62 + .30 * abs(sin(x * 4.1 + vS)) + .16 * abs(sin(x * 9.7 + vS * 2.))), low = -.30 - .22 * abs(sin(x * 5.3 + vS * 1.7)) * sqrt(t), e = min(top - vQ.y, vQ.y - low), px = e / max(fwidth(vQ.y), 1e-5); float a = clamp(px + .5, 0., 1.); if (a < .1) discard;
  float h = (vQ.y - low) / max(top - low, .05), close = smoothstep(60., 14., d); vec3 c = mix(vec3(.13, .235, .235), vec3(.245, .39, .32), smoothstep(.15, .95, h)); c *= 1. + grain(vQ * vec2(vA, 1.) + vS, d, 1) * .5;
  float k = x * vA * 5.5 + vS + (vQ.y - low) * sin(vS + x * 3.) * .9, i = floor(k), nd = abs(fract(k) - .5) / max(fwidth(k), 1e-5), f = hash3(ivec3(int(i), int(vS * 9.), 5)).x; float needle = pen(nd, lw * .55) * step(h, .55 + .45 * f) * step(.12 + .5 * f * f, h) * smoothstep(.34, .16, fwidth(k));
  float line = max(needle * .8, pen(px, lw * 1.0) * close); c = mix(c, LINE, line * .9 * close); c = air(c, d, 26., 85., vX.y); c = his(onCanvas(vC), moved(vX), vX.z, c, 0, vec2(.1, .2), .5); if (uTurn > 0. && uMode > 0) { vec2 sp = vec2(vQ.x * vA + vQ.y * .5 * sin(vS), vQ.y - vQ.x * .25 * sin(vS * 2.)) * vec2(1.7, 6.) + vS; float s = dab(sp); c = mix(c, vans(vC, mix(vec3(.10, .20, .19), vec3(.27, .40, .22), clamp(h * .6 + s * .6 - .1, 0., 1.)) * (.72 + .56 * s) * hairs(sp), 0, vec2(.1, .2), .5), van(river(vX.xz).y, s)); } o = vec4(c, a);
}`];
export const grass = (D, w, sh) => [sh.common(D, w.terrain) + inkV + `
uniform int uN; out vec2 vQ; out vec3 vX; out float vS, vF;
void main() {                                                          // tufts on a grid that follows the visitor
  gl_Position = vec4(2., 2., 2., 1.); vQ = vec2(0.); vX = vec3(0.); vS = vF = 0.; if (uMode == 0) return; const float CELL = .55; ivec2 id = ivec2(floor(uP.xz / CELL)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2; vec3 h = hash3(ivec3(id, 3)), k = hash3(ivec3(id, 4)); vec2 p = (vec2(id) + h.xy) * CELL, r = river(p); if (r.y > 0.) r = -r;
  float d = distance(p, uP.xz); if (d > float(uN) * CELL * .5 || h.z > .30 + .55 * smoothstep(.35, .7, vnoise(p * .16)) || r.y > shoreAt(r.x) - .7) return; vec2 b = bridge(p); if (b.y > -1.2 && b.y < WIDE + 1.2 && abs(b.x - MID) < END + 3.5) return;
  if (pathAt(p) < 1.25) return; float g = smoothstep(float(uN) * CELL * .5, float(uN) * CELL * .32, d) * smoothstep(.5, 1.1, d); vec3 X = vec3(p.x, groundAt(p) + .085 * g, p.y); if (cut(X)) return; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; g *= 1. - van(river(p).y, k.z); if (g < .02) return; float s = (.07 + .10 * k.x) * g, gs = gust(p) * .25;
  gl_Position = projCard(X, vec2(q.x * s * 1.5 + gs * s * (q.y + 1.) * .5, q.y * s), .03); vQ = q; vX = X; vS = k.y * 50.; vF = d;
}`, sh.common(D, w.terrain) + ink + `
in vec2 vQ; in vec3 vX; in float vS, vF; out vec4 o;
void main() {                                                          // five or six blades, each one stroke of the knife
  float a = 0., lw = penSize(vF) * 1.15; for (int i = 0; i < 6; i++) { float f = float(i), h = fract(sin(vS + f * 7.1) * 43.7), lean = (f - 2.5) * .17 + (h - .5) * .14, t = vQ.y * .5 + .5, top = .55 + .42 * h; float x = lean * (.18 + t * t * 1.5) - vQ.x; float px = abs(x) / max(fwidth(vQ.x), 1e-5); a = max(a, pen(px, lw * (1.25 - t / top)) * step(t, top)); }
  if (a < .1) discard; vec3 c = mix(vec3(.13, .20, .17), vec3(.33, .45, .41), smoothstep(14., 30., vF)); o = vec4(c, a);
}`];

// ---------- paper puppets and slips ----------
export const puppets = (D, w, sh) => [sh.common(D, w.terrain) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec2 vUV; out vec3 vX; flat out vec3 vK;
void main() { vec3 X = a0.xyz, C = uMode == 0 ? E + (X - E) * flatten(max(X.z, .3 * ZC)) : X; vUV = a1.xy; vX = X; vK = vec3(a0.w, a1.zw); gl_Position = proj(toView(C)); if (cut(X) || (uMode == 0 && X.z < ZC)) gl_Position = vec4(2., 2., 2., 1.); }`, sh.common(D, w.terrain) + `
uniform sampler2D uSprites; in vec2 vUV; in vec3 vX; flat in vec3 vK; out vec4 o;                                                  // vK: how far taken over, 0 his 1 Van Gogh's 2 a slip, seed
void main() {
  vec4 t = texture(uSprites, vUV, -.5); float w = max(fwidth(t.a) * .7, .05), a = smoothstep(.45 - w, .45 + w, t.a), n = vnoise(vec2(vUV.x * 60. + vUV.y * 46., vUV.y * 150. - vUV.x * 60.) + vK.z * 40.) * .8 + .1; if (vK.y < .5 ? n < vK.x : vK.y < 1.5 ? n > vK.x : n < vK.x) discard; if (a < .1) discard;
  vec3 c = t.rgb; if (vK.y > 1.5 && gl_FrontFacing) c = vec3(.93, .895, .79) * (.94 + .08 * vnoise(vUV * 900.)); if (vK.y > .5 && vK.y < 1.5) { vec2 u = vUV * vec2(2048., 2160.); float k = floor(vnoise(u * .012 + vK.z * 9.) * 4.) * 1.1; vec2 a = vec2(sin(k), cos(k)); u = vec2(dot(u, a), dot(u, vec2(a.y, -a.x))); c *= .74 + .34 * vnoise(u * vec2(.05, .34)) + .18 * vnoise(u * vec2(.09, .9) + 5.); }                // his brush again: the scan is too coarse this close
  o = vec4(c, a);
}`];

// ---------- rain ----------
// The lines of the print itself, each hung at its own depth, so that they come apart as you step through them. Every few seconds each is drawn afresh from the top.
export const lines = (D, w, sh) => [sh.common(D, w.terrain) + inkV + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec3 vC; out vec4 vQ; flat out vec2 vG;                      // top, foot (picture) | width, depth, seed, strength
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), d = normalize(a0.zw - a0.xy), p = mix(a0.xy - d * 3., a0.zw + d * 3., q.y) + vec2(d.y, -d.x) * (q.x - .5) * (a1.x + 4.5); float z = a1.y;
  vec3 X = E + vec3((p.x - 800.) / F * z, (HOR - p.y) / F * z, z), C = uMode == 0 ? E + (X - E) * flatten(z) : X; vC = C; float near = uMode > 0 ? smoothstep(.12, .5, distance(uP, E)) : 0., px = a1.x * .5 * z / F * uFoc.y * uRes.y * .5 / max(distance(X, uP), .1); vQ = vec4((q.x - .5) * (a1.x + 4.5), q.y, a1.x, near); float go = fract(uTime * (.11 + .08 * fract(a1.z * 7.3)) + a1.z); vG = vec2(go * 14., a1.w);
  gl_Position = proj(toView(C)); if (cut(X) || (uMode > 0 && uOpen * 1.25 > a1.z + .02) || (uMode == 0 && z < ZC)) gl_Position = vec4(2., 2., 2., 1.);
}`, sh.common(D, w.terrain) + `
uniform sampler2D uSky; in vec3 vC; in vec4 vQ; flat in vec2 vG; out vec4 o;
void main() { float k = texture(uSky, onCanvas(vC), -.7).r, gap = step(vG.x, 1.6) * smoothstep(.0, .01, vQ.y - vG.x) * (1. - smoothstep(.40, .41, vQ.y - vG.x)); gap *= smoothstep(.0, .2, uT); float side = smoothstep(vQ.z * .5 + 2.2, vQ.z * .5 + .8, abs(vQ.x)); 
  if (vQ.w > 0.) { float f = max(fwidth(vQ.x), 1e-4), w = min(vQ.z * .3 / f, 1.05 * uRes.y / 900.), l = (1. - smoothstep(w - .5, w + .5, abs(vQ.x) / f)) * smoothstep(.10, .16, vnoise(vec2(vQ.y * 60., vG.y * 90. + vQ.z * 31.))); k = mix(k, 1. - l * min(.35 + vG.y * 1.3, .85), step(.5, vQ.w + (vnoise(vQ.yy * 9.) - .5) * .4)); side = mix(side, 1., vQ.w); }
  o = vec4(vec3(mix(1., k, side * (1. - gap))), 1.); }`];
// And the shower all round: long thin strokes in two slants, always as fine as a line can be, never blurred.
export const rain = (D, w, sh) => [sh.common(D, w.terrain) + inkV + `
uniform float uAmount; uniform vec4 uBox; uniform int uOf; out vec2 vQ; flat out vec4 vK; out float vPx; flat out float vV;             // uBox: size of the box that travels with the visitor, and the length of a stroke
void main() {
  vec3 h = hash3(ivec3(gl_InstanceID, uOf, 11)), k = hash3(ivec3(gl_InstanceID, uOf, 12)); vQ = vec2(0.); vK = vec4(0.); vPx = 1.; vV = 0.; gl_Position = vec4(2., 2., 2., 1.); if (k.x > uAmount) return;
  vec3 box = uBox.xyz, p = h * box; p.y -= uTime * (7. + 3. * k.y); p = mod(p - uP + box * .5, box) - box * .5; vec3 X = uP + p; float d = length(p), L = uBox.w * (.55 + .9 * k.z); vV = van(river(X.xz).y, fract(k.x * 77.)); L *= mix(1., .55, vV); if (vV > .5 && fract(k.x * 31.) > .62) return; bool grey = k.y > .55; float a = radians(grey ? 10.5 : 5.5) + (k.z - .5) * .025;
  vec3 r = normalize(vec3(uR.x, 0., uR.z)), T = X + vec3(0., L * .5, 0.) + r * sin(a) * L * .5, B = X - vec3(0., L * .5, 0.) - r * sin(a) * L * .5; vec2 b = bridge(X.xz); if (b.y > -.1 && b.y < WIDE + .1 && abs(b.x - MID) < END && X.y - L * .4 < -5.) { if (X.y < -9.) return; }
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 v0 = toView(T), v1 = toView(B); if (v0.z < .35 || v1.z < .35 || cut(X)) return; vec4 c0 = proj(v0), c1 = proj(v1); vec2 s0 = c0.xy / c0.w, s1 = c1.xy / c1.w, dir = (s1 - s0) * uRes; float len = max(length(dir), 1e-3); dir /= len;
  float wide = (grey ? .5 : .66) * (.8 + .5 * h.x) * uRes.y / 900. * mix(1.25, .8, smoothstep(3., 22., d)) * mix(1., 1.7, vV); vec4 c = mix(c0, c1, q.y); c.xy += vec2(dir.y, -dir.x) / uRes * 2. * (q.x * 2. - 1.) * (wide + 1.) * c.w; gl_Position = c;
  vQ = vec2((q.x * 2. - 1.) * (wide + 1.), q.y); vPx = wide; vK = vec4((grey ? .55 : .86) * smoothstep(.4, 1.6, d) * (1. - smoothstep(box.x * .30, box.x * .5, d)) * smoothstep(20., 60., len), k.z * 40., len, k.x);
}`, sh.common(D, w.terrain) + `
in vec2 vQ; flat in vec4 vK; in float vPx; flat in float vV; out vec4 o;
void main() {
  float ends = min(vQ.y, 1. - vQ.y) * vK.z, a = 1. - smoothstep(vPx - .5, vPx + .5, abs(vQ.x) + 1.2 * smoothstep(26., 0., ends) * vPx); a *= smoothstep(.13, .19, vnoise(vec2(vQ.y * vK.z * .02, vK.y)));                   // the block has not printed every bit of the line
  a *= mix(1., .55 + .45 * vnoise(vec2(vQ.y * 9., vQ.x * 2. + vK.y)), vV); o = vec4(mix(vec3(1.), mix(vec3(.16, .17, .21), vec3(.24, .36, .55), vV), a * vK.x), 1.);
}`];
