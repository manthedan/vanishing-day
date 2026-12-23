// Rousseau's hand is the cut leaf: a flat shape with a sharp edge. Here each leaf, blade, twig and trunk is a ribbon: one piece cut from the painting, bent along a curve in space.
import { UNIT } from '../../engine/gl.js';
export const POOL = [-12.2, 33.4, 4.3], WATER = -.62, BOX = [-22, 22, -18, 62], N_WAKE = 3;      // the pool: x, z, radius; the hothouse: x0, x1, z0, z1
const n = (v) => (Number.isInteger(v) ? v + '.' : String(v));
export const TERRAIN = `float a = atan(p.y - ${n(POOL[1])}, p.x - ${n(POOL[0])}), q = length((p - vec2(${n(POOL[0])}, ${n(POOL[1])})) * vec2(1., 1.18)) - ${n(POOL[2])} * (1. + .10 * sin(a * 3. + 1.) + .06 * sin(a * 5.));
  float y = -.5 * smoothstep(3.6, 8.5, p.y) + .34 * smoothstep(5., 13., length(p)) * sin(p.x * .33 + 1.) * sin(p.y * .27 + .6);
  return mix(${n(WATER - .5)}, max(y, ${n(WATER)} + .07 + min(max(q, 0.), 1.5) * .16), smoothstep(-.55, .3, q)) * (1. - smoothstep(0., 4., p.y - ${n(BOX[3] - 1)})) - .5 * smoothstep(0., 4., p.y - ${n(BOX[3] - 1)});`;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const poolDist = (x, z) => { const a = Math.atan2(z - POOL[1], x - POOL[0]); return Math.hypot(x - POOL[0], (z - POOL[1]) * 1.18) - POOL[2] * (1 + .10 * Math.sin(a * 3 + 1) + .06 * Math.sin(a * 5)); };
export const height = (x, z) => {
  const q = poolDist(x, z), y = -.5 * sm(3.6, 8.5, z) + .34 * sm(5, 13, Math.hypot(x, z)) * Math.sin(x * .33 + 1) * Math.sin(z * .27 + .6), k = sm(-.55, .3, q), out = sm(0, 4, z - BOX[3] + 1);
  return ((WATER - .5) * (1 - k) + Math.max(y, WATER + .07 + Math.min(Math.max(q, 0), 1.5) * .16) * k) * (1 - out) - .5 * out;
};
export const pool = `float poolD(vec2 p) { float a = atan(p.y - ${n(POOL[1])}, p.x - ${n(POOL[0])}); return length((p - vec2(${n(POOL[0])}, ${n(POOL[1])})) * vec2(1., 1.18)) - ${n(POOL[2])} * (1. + .10 * sin(a * 3. + 1.) + .06 * sin(a * 5.)); }\n`;
// How far inside the hothouse the visitor is from the wall nearest to X: iron, glass and Paris show only from close by.
export const walls = `
const vec4 BOX = vec4(${BOX.map(n)});
float wallOf(vec3 X, vec3 P) {                                          // distance from P to the wall that X belongs to
  vec4 d = vec4(X.x - BOX.x, BOX.y - X.x, X.z - BOX.z, BOX.w - X.z), e = vec4(P.x - BOX.x, BOX.y - P.x, P.z - BOX.z, BOX.w - P.z); float m = min(min(d.x, d.y), min(d.z, d.w));
  if (m < -1.) return min(min(e.x, e.y), min(e.z, e.w));                 // out in the open: Paris shows at any wall
  return m == d.x ? e.x : m == d.y ? e.y : m == d.z ? e.z : e.w;
}
`;

// ---------- ribbons ----------
// a0 foot, rank | a1 first handle, half width | a2 second handle, cell | a3 tip, tint | a4: how far it bends in the wind, how much it turns to face you, flutter (below 0: the root of a bough), kind + taper
// kind: 0 held back from the painter's view until you move, 1 never seen by him, 2 cut out of this very spot in the painting, 3 iron, glass and Paris, 4 wood seen beyond the glass until Paris shows
export const ribbons = (D, w, sh) => [sh.common(D, w.terrain) + pool + walls + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; layout(location = 4) in vec4 a4;
uniform sampler2D uExtra2; uniform float uSeg, uKeep, uMirror, uShown; uniform vec4 uWake[${N_WAKE}], uTig; uniform vec2 uGale;
out vec2 vUV, vQ; out float vE; flat out float vZ; out vec4 vW; out vec3 vTint, vX; out float vG, vSeed, vFog;          // vW: across times width, and width: so a leaf that widens is not broken along the triangles
float show(vec3 A, vec3 B, vec3 C, float r, float seed) {               // as guard() in the engine, for something long
  float m = smoothstep(.15, .5, moved(B) + (seed - .5) * .15), inside = 0., side = 1.; vec3 P[3] = vec3[3](A, B, C);
  for (int i = 0; i < 3; i++) if (P[i].z > ZC) {
    vec2 q = onCanvas(P[i]) * IMG; float e = r / P[i].z * F * .8; if (q.x > -e && q.x < IMG.x + e && q.y > -e && q.y < IMG.y + e) inside = 1.;
    side = min(side, over() * (1. - clamp((min(q.x, IMG.x - q.x) - 30. - 130. * seed) / 14., 0., 1.)));
  }
  return inside > 0. ? max(m, side) : mix(smoothstep(.02, .2, m), 1., over());
}
vec3 p1, p2, p3; vec3 bez(float s) { float t = 1. - s; return a0.xyz * (t * t * t) + p1 * (3. * t * t * s) + p2 * (3. * t * s * s) + p3 * (s * s * s); }
// one wind for all: the whole plant bows, then each leaf shakes at its tip, and now and then a heavy drop knocks one down; and leaves make way for you, and close again after you
vec3 at(float s, float len, float ground, float gs, float blow, float seed, vec3 M, out float h) {
  vec3 X = bez(s); h = max(X.y - ground, 0.); float b = a4.x * h * h / (1. + .55 * h); X.x += b * blow; X.y -= b * blow * blow * .35; X.z += b * gs * .25 * uGale.y; if (a4.z <= 0.) return X;
  float ss = s * s * len * a4.z; X.y += ss * (.10 * sin(uTime * 2.6 + seed * 60.) * (.35 + abs(gs)) * uCalm - .55 * pow(max(sin(uTime * (.5 + seed) + seed * 300.), 0.), 60.) * uCalm); X.x += ss * (.07 * sin(uTime * 3.7 + seed * 41.) * uCalm + .16 * blow);
  float hh = smoothstep(0., .7, h) * (1. - smoothstep(2.6, 3.7, h)), all = 1e-4, most = 0.; vec2 mid = mix(M.xz, X.xz, .3), sum = vec2(0.);      // each leaf goes to one side as a whole
  for (int k = 0; k < ${N_WAKE}; k++) { vec2 to = mid - uWake[k].xy; float d = length(to) + .001, m = smoothstep(1.5, .15, d) * uWake[k].w * hh; sum += to / d * m; all += m; most = max(most, m); }
  X.xz += sum / all * most * .95; X.y -= most * .2 * h;
  vec2 to = X.xz - uTig.xy; float d = length(to) + .001, m = smoothstep(uTig.z, 0., d) * uTig.w; X.xz += to / d * m * .4 * hh + vec2(sin(uTime * 31. + seed * 50.), cos(uTime * 27. + seed * 80.)) * m * .06 * h; return X;
}
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vW = vec4(0, 1, 0, 0); vE = vZ = 0.; vTint = vec3(1); vX = vec3(0); vG = vSeed = vFog = 0.;
  p1 = a1.xyz; p2 = a2.xyz; p3 = a3.xyz; float slim = 1., edge = 1.;
  if (a4.w < 2. && a4.z > 0.) {                           // he never foreshortens a leaf: one that points at you swings round to lie flat, like stage scenery
    vec2 v0 = normalize(uP.xz - a0.xz + 1e-4), l0 = vec2(-v0.y, v0.x), hd = p3.xz - a0.xz + 1e-4; float R0 = length(hd), al = dot(hd, v0) / R0, la = dot(hd, l0) / R0; vec2 q = normalize(vec2(al, la * mix(1., 3.2, over())) + vec2(1e-4, 0.));
    float co = al * q.x + la * q.y, si = al * q.y - la * q.x; mat2 turn = mat2(v0, l0) * mat2(co, si, -si, co) * transpose(mat2(v0, l0)); p1.xz = a0.xz + turn * (p1.xz - a0.xz); p2.xz = a0.xz + turn * (p2.xz - a0.xz); p3.xz = a0.xz + turn * (p3.xz - a0.xz); float side = abs(q.y) + max(0., 1. - R0 / (abs(p3.y - a0.y) + .01)); slim = mix(1., mix(.45, 1., smoothstep(0., .5, side)), over()); edge = mix(1., smoothstep(.10, .26, side), over());
  }
  vec3 M = bez(.5); float seed = fract(a0.w * 97.31 + a2.w * .137), kind = floor(a4.w), taper = fract(a4.w), rank = a0.w;
  if (uMode == 0 && min(min(a0.z, a3.z), M.z) < ZC + .12) return; if (cut(M) && cut(a0.xyz) && cut(a3.xyz)) return;
  float g = 1., grow = 1., diss = 1., keep = uKeep; g *= smoothstep(0., .1, keep * 1.1 - rank); if (g < .01) return;
  float wide = pow(clamp(keep, .1, 1.), -.33);
  if (kind < .5) grow = show(a0.xyz, M, a3.xyz, a1.w, seed); else if (kind == 2.) diss = smoothstep(.07, .3, moved(M) + (seed - .5) * .06);
  else if (kind == 3.) grow = smoothstep(12.5, 7., wallOf(M, uP) + seed * 2.) * uShown; else if (kind == 4.) grow = smoothstep(6.5, 11., wallOf(M, uP) - seed * 2.);
  grow *= g; if (grow < .02 || diss < .02) return; if (kind == 2. && uMode == 0) diss *= step(.5, uT);
  float i = float(gl_VertexID >> 1) / uSeg, v = float(gl_VertexID & 1) * 2. - 1., s = i * grow; vec4 r = texelFetch(uExtra2, ivec2(int(a2.w), 0), 0);
  float len = distance(a0.xyz, a3.xyz) + .5 * distance(M, .5 * (a0.xyz + a3.xyz)), ground = terrain(a0.xz), gs = gust(a0.xz), blow = (uGale.x + gs * uGale.y) * smoothstep(.2, 1., uT);
  float h, e0 = max(s - .06, 0.), e1 = min(s + .06, 1.); vec3 Xa = at(e0, len, ground, gs, blow, seed, M, h), Xb = at(e1, len, ground, gs, blow, seed, M, h), X = at(s, len, ground, gs, blow, seed, M, h), T = Xb - Xa;
  if (uMirror > .5) { X.y = 2. * ${n(WATER)} - X.y; T.y = -T.y; X.x += .05 * sin(X.y * 5. + uTime * 1.7) + .02 * sin(X.y * 13. - uTime * 2.3); }
  vec3 toV = uP - X; T = normalize(T + vec3(0., 1e-4, 0.)); vec3 S = cross(toV, T); float sl = length(S); S = sl > 1e-4 ? S / sl : uR; float d0 = length(toV), by = smoothstep(9., 3.5, d0);
  vec3 c = toView(X), S1 = uR; float cz = max(c.z, .2), turned = 0.; if (uMirror < .5) { vec3 d1 = X - Xa, d2 = Xb - X; vec2 t1 = vec2(dot(d1, uR), dot(d1, uU)) * cz - c.xy * dot(d1, uFw), t2 = vec2(dot(d2, uR), dot(d2, uU)) * cz - c.xy * dot(d2, uFw); turned = 2. * atan(t1.x * t2.y - t1.y * t2.x, dot(t1, t2) + 1e-7) * cz / (length(t1 + t2) + 1e-5); }
  { vec2 q = vec2(dot(T, uR), dot(T, uU)) * cz - c.xy * dot(T, uFw); S1 = uR * -q.y + uU * q.x; } if (by > 0.) { float l = length(S1); if (l > 1e-4) S = normalize(mix(S, S1 / l * (dot(S1, S) < 0. ? -1. : 1.), by * smoothstep(.1, .5, c.z))); }      // close by: square to the leaf as it looks on the picture plane, or the paint on it would buckle
  float face = mix(a4.y, 1., by * step(kind, 2.5)); vec3 Nn = cross(p1 - a0.xyz, p3 - a0.xyz); float nl = length(Nn);
  if (nl > .004) { Nn /= nl; float q0 = dot(Nn, normalize(cross(toV, p1 - a0.xyz) + 1e-5)); if (q0 < 0.) Nn = -Nn; float q = dot(S, Nn); S = normalize(S + Nn * (abs(q) - q) * smoothstep(.55, .60, abs(q0)) + 1e-5); }      // a blade that arches towards you does not turn over at the top
  vec3 A = S;      // it never turns over, even where it bends towards you
  if (face < .99) { vec3 Hz = vec3(T.z, 0., -T.x); float hl = length(Hz); if (hl > .05) { Hz /= hl; A = normalize(Hz * dot(Hz, S) * (1. - face) + S * max(face, .1)); } }
  if (kind < 3. && a4.z > 0.) slim *= mix(.4, 1., max(smoothstep(.0, .6, sl / d0), smoothstep(.45, .2, s))); float hw = a1.w * slim * wide * mix(grow, 1., step(2.5, kind)) * (1. - taper * s) * (kind < 3. && a4.z > 0. ? mix(.22, 1., smoothstep(0., .15, i)) : a4.z < 0. ? smoothstep(-.02, .8, i) : 1.); hw = max(hw, 1e-4); vE = clamp(turned * hw * (dot(A, S1) > 0. ? -1. : 1.), -.8, .8); vZ = r.z / uSeg; X += A * v * hw; vW = vec4(v * hw, hw, r.y, r.w);
  vX = X; if (kind != 3. && X.y < terrain(X.xz) && uMirror < .5) X.y = mix(X.y, terrain(X.xz) + .01, .8);
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 W = E + (X - E) * fl, vw = toView(W); gl_Position = proj(vw);
  if (fl == 1. && kind != 3.) { vec4 c = proj(vec3(vw.xy, max(vw.z * (1. - .0012 * seed) , .055))); gl_Position.z = c.z / c.w * gl_Position.w; }
  vUV = vec2(r.x + i * r.z, r.y + (v * .5 + .5) * r.w); vQ = vec2(i, v); vSeed = seed; vG = diss * (kind == 3. ? 1. : mix(1., smoothstep(kind == 2. ? .55 : .34, kind == 2. ? .80 : .54, d0 + (seed - .5) * .1), over())) * (kind < 3. && a4.z > 0. ? mix(1., mix(1., smoothstep(.13, .24, sl / d0), smoothstep(2.6, 1.3, d0)) * mix(1., edge, smoothstep(4.5, 3., d0)), over()) : 1.);           // and a blade that points straight at your eye, or is just swinging past it, steps back
  uint p = floatBitsToUint(a3.w); vTint = vec3(p & 255u, (p >> 8u) & 255u, (p >> 16u) & 255u) / 128.;
  float low = kind == 2. || kind == 3. ? 1. : mix(.66, 1., smoothstep(-.05, 1.3, h)) * (a4.z > 0. ? mix(.82, 1., smoothstep(0., .3, i)) : 1.); vTint *= mix(1., low, mix(.7, 1., over()));
  vFog = kind == 3. ? 0. : smoothstep(7., 36., d0) * .64;
}`, sh.common(D, w.terrain) + pool + `
uniform sampler2D uExtra; uniform float uMirror; uniform vec3 uHaze; uniform float uSeg; in vec2 vUV, vQ; in float vE; flat in float vZ; in vec4 vW; in vec3 vTint, vX; in float vG, vSeed, vFog; out vec4 o;
void main() {
  float v = clamp(vW.x / vW.y, -1., 1.), k = fract(vQ.x * uSeg);      // where a wide leaf bends, its outer rim is longer than its inner one: two flat triangles would squeeze the paint into steps, this spreads it evenly again
  vec2 uv = vec2(vUV.x - min(k * (1. + v), (1. - k) * (1. - v)) * vE / (1. + v * vE) * vZ, vW.z + (v * .5 + .5) * vW.w); vec4 t = texture(uExtra, uv); vec2 px = uv * vec2(textureSize(uExtra, 0)); if (t.a < .2) discard;
  float mag = clamp(1.3 - length(dFdy(px)) - length(dFdx(px)) * .5, 0., 1.), br = vnoise(vec2(px.x * .05 + vSeed * 40., px.y * .8)) - .5;      // close up, finer bristle marks than the scan holds
  float a = t.a + br * .2 * mag, w = max(fwidth(a) * .7, .04); a = smoothstep(.45 - w, .45 + w, a);
  if (vG < .995) a *= smoothstep(-.12, .12, vG * 1.24 - .12 - vnoise(px * .16 + vSeed * 90.)); if (a < .1) discard;
  vec3 c = t.rgb * vTint * (1. + br * .14 * mag) * mix(.74, 1., smoothstep(.55, .97, textureLod(uExtra, uv, 2.5).a));
  if (uMirror > .5) { float k = (${n(WATER)} - uP.y) / (vX.y - uP.y); vec2 hit = mix(uP.xz, vX.xz, k); if (k < 0. || k > 1. || poolD(hit) > .02) discard; c = mix(c * .62, vec3(.05, .075, .065), .30); }
  o = vec4(mix(c, uHaze, vFog), a);
}`];

// ---------- the tiger ----------
// One card, bent: he breathes, his tail swings, and his pupil follows you.
export const tiger = (D, w, sh) => [sh.common(D, w.terrain) + `
uniform vec4 uCat, uCat2, uBox; uniform float uTilt; out vec2 vUV; out float vShade; const int NX = 24, NY = 8;   // foot x, y, z, how far he faces you | width, height, mirrored, risen | rect in the sheet
void main() {
  int cell = gl_VertexID / 6, k = gl_VertexID % 6; ivec2 c = ivec2(cell % NX, cell / NX) + ivec2[6](ivec2(0, 0), ivec2(1, 0), ivec2(0, 1), ivec2(0, 1), ivec2(1, 0), ivec2(1, 1))[k];
  vec2 q = vec2(c) / vec2(NX, NY), p = q; float live = smoothstep(.2, 1., uT);           // q: across and up
  float qx = uCat2.z > .5 ? 1. - q.x : q.x, tail = smoothstep(.30, .0, qx); p.y += live * (tail * tail * (.10 * sin(uTime * .9 - qx * 7.)) * uCalm + .012 * sin(uTime * 1.9) * smoothstep(.3, .5, qx) * smoothstep(.95, .6, qx) * smoothstep(.2, 1., q.y) * uCalm); p.x += live * tail * .010 * sin(uTime * 1.3) * uCalm;
  p.y += uTilt * (uCat2.z > .5 ? .5 - q.x : q.x - .5); p.y += live * .010 * sin(uTime * .63) * smoothstep(.72, .95, qx) * uCalm;
  vec3 V = uP - uCat.xyz; V.y = 0.; vec3 S = mix(vec3(1., 0., 0.), normalize(cross(normalize(V + vec3(0., 0., -1e-3)), vec3(0., 1., 0.))), uCat.w); S = normalize(S);
  vec3 X = uCat.xyz + S * ((p.x - .5) * uCat2.x) + vec3(0., (p.y - 1.) * uCat2.y + uCat2.y * uCat2.w, 0.);
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 W = E + (X - E) * fl; gl_Position = proj(toView(W)); if (cut(X) || (uMode == 0 && X.z < ZC) || uCat2.w < .01) gl_Position = vec4(2, 2, 2, 1);
  float u = uCat2.z > .5 ? 1. - q.x : q.x; vUV = mix(uBox.xy, uBox.zw, vec2(u, 1. - q.y)); vShade = 1.;
}`, sh.common(D, w.terrain) + `
uniform sampler2D uSprites; uniform vec4 uBox, uEye; uniform float uStare; in vec2 vUV; in float vShade; out vec4 o;
void main() {
  vec4 t = texture(uSprites, vUV); float w = max(fwidth(t.a) * .7, .05), a = smoothstep(.45 - w, .45 + w, t.a); if (a < .1) discard; vec3 c = t.rgb;
  vec2 q = (vUV - uEye.xy) * vec2(textureSize(uSprites, 0)) / 1.62;     // in picture units, from the middle of the eye
  if (uStare > 0. && abs(q.x) < 14. && abs(q.y) < 14.) {
    float iris = 1. - smoothstep(4.6, 5.4, length(q * vec2(1., 1.08))); vec2 p = q - uEye.zw * 1.9; float pupil = 1. - smoothstep(1.7, 2.3, length(p));
    vec3 ring = mix(vec3(.93, .80, .30), vec3(.80, .55, .12), smoothstep(2., 5., length(q))); vec3 e = mix(ring, vec3(.05, .05, .04), pupil); e = mix(e, vec3(1., .98, .86), 1. - smoothstep(.5, .95, length(q - vec2(-1.7, -2.))));
    c = mix(c, e, iris * uStare);
  }
  o = vec4(c, a);
}`];

// ---------- rain: thin slanted threads, near and far, wrapped round the visitor ----------
export const rain = (D, w, sh) => [sh.common(D, w.terrain) + pool + `
out float vA, vS; uniform float uWet; 
void main() {
  vec3 h = hash3(ivec3(gl_InstanceID, 5, 1)), k = hash3(ivec3(gl_InstanceID, 6, 2)); float shell = float(gl_InstanceID % 3), R = shell < 1. ? 4.5 : shell < 2. ? 11. : 26., hgt = R * 1.1;
  vec3 mid = uMode == 0 ? E + vec3(0., 0., ZC + R) : uP + uFw * R * .55; vec3 X = vec3(h.x * 2. * R, 0., h.y * 2. * R); X.xz = mod(X.xz - mid.xz + R, 2. * R) - R + mid.xz;
  float sp = mix(7., 9.5, k.x), y = fract(h.z - uTime * sp * mix(.35, 1., uCalm) / (2. * hgt)); X.y = (y * 2. - 1.) * hgt + mid.y;
  vec3 dir = normalize(vec3(uSlant(X.xz), -1., .05)); float L = mix(.35, .8, k.y) * (1. + shell * .55); 
  int id = gl_VertexID; float s = float(id >> 1), v = float(id & 1) * 2. - 1.; vec3 P = X + dir * (s - .5) * L;
  vA = .0; vS = s; gl_Position = vec4(2, 2, 2, 1); if (uMode == 0 && P.z < ZC + .1) return; if (cut(X) || P.y < terrain(P.xz)) return; 
  float fl = uMode == 0 ? flatten(P.z) : 1.; vec3 vw = toView(E + (P - E) * fl), vd = vec3(dot(dir, uR), dot(dir, uU), 0.); if (vw.z < .4) return; vec2 nn = normalize(vec2(-vd.y, vd.x) + 1e-5);
  float px = vw.z / (uFoc.y * uRes.y * .5), hw = max(.0016 * (1. + shell * .5), px * .55); vw.xy += nn * v * hw; gl_Position = proj(vw); vA = clamp(.0016 * (1. + shell * .5) / (px * .55), .35, 1.) * smoothstep(.4, 1.1, vw.z) * mix(.5, 1., k.z) * uWet;
}`.replace('uSlant(X.xz)', '.40 + .10 * gust(X.xz)'), sh.common(D) + `in float vA, vS; out vec4 o; uniform float uFlash; void main() { o = vec4(vec3(.80, .83, .79) + uFlash * .15, vA * .55 * sin(3.1416 * clamp(vS, 0., 1.))); }`];

// ---------- water, glass, lightning ----------
export const water = (D, w, sh) => [sh.common(D, w.terrain) + `
out vec3 vX; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vX = vec3(${n(POOL[0])} + q.x * 6.4, ${n(WATER)}, ${n(POOL[1])} + q.y * 6.4); gl_Position = proj(toView(vX)); if (uMode == 0) gl_Position = vec4(2, 2, 2, 1); }`, sh.common(D, w.terrain) + pool + `
in vec3 vX; out vec4 o; uniform float uFlash;
void main() {
  float q = poolD(vX.xz); if (q > .12) discard; vec3 v = normalize(vX - uP); float d = distance(vX, uP), fres = pow(1. - abs(v.y), 3.);
  float st = vnoise(vec2(vX.x * .9 + .3 * sin(uTime * .4), vX.z * 7. + uTime * .15)), st2 = vnoise(vec2(vX.x * 1.7 - uTime * .1, vX.z * 13.));       // flat strokes lying on the water
  vec3 c = mix(vec3(.035, .06, .05), vec3(.10, .15, .125), st2); float a = mix(.60, .16, fres) + .12 * smoothstep(.6, .8, st);
  float pale = smoothstep(.72, .80, st) * smoothstep(.45, .6, st2) * (.35 + .65 * fres); c = mix(c, vec3(.52, .58, .52), pale * .75); a = max(a, pale * .7);
  for (int k = 0; k < 3; k++) {                                        // rings where the drops fall
    vec2 g = vX.xz * (1.4 + float(k) * .5) + float(k) * 7.3; ivec2 id = ivec2(floor(g)); vec3 h = hash3(ivec3(id, k + int(floor(uTime * .9 * mix(.4, 1., uCalm) + hash3(ivec3(id, k + 9)).x)) * 3)); float t = fract(uTime * .9 * mix(.4, 1., uCalm) + hash3(ivec3(id, k + 9)).x), r = distance(fract(g), .3 + .4 * h.xy);
    float ring = smoothstep(.055, .015, abs(r - t * .3)) * (1. - t) * step(.62, h.z); c = mix(c, vec3(.66, .71, .65), ring * .8); a = max(a, ring * .75 * smoothstep(14., 4., d));
  }
  float rim = smoothstep(-.10, .02, q + .05 * st); c = mix(c, vec3(.05, .07, .04), rim); a = mix(a, .85, rim); o = vec4(c + uFlash * .05, a * smoothstep(.12, .0, q));
}`];
export const glass = (D, w, sh) => [sh.common(D, w.terrain) + walls + `
out vec3 vX; out vec2 vP; out float vA; uniform float uShown;            // four walls: each a sheet of panes
void main() {
  int k = gl_InstanceID; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float y = mix(-1.2, 5.2, q.y); vec3 X = k < 2 ? vec3(k == 0 ? BOX.x : BOX.y, y, mix(BOX.z, BOX.w, q.x)) : vec3(mix(BOX.x, BOX.y, q.x), y, k == 2 ? BOX.z : BOX.w);
  vX = X; vP = vec2(k < 2 ? X.z : X.x, y); vA = 1.; gl_Position = proj(toView(X)); if (uMode == 0) gl_Position = vec4(2, 2, 2, 1);
}`, sh.common(D, w.terrain) + walls + `
in vec3 vX; in vec2 vP; in float vA; out vec4 o; uniform float uShown, uFlash;
float drip(vec2 p, float n, float sp) {                                 // a drop running down, and the wet track it leaves
  float i = floor(p.x * n), f = fract(p.x * n) - .5; vec3 h = hash3(ivec3(int(i), int(n), 3)); float wob = (vnoise(vec2(p.y * 3. + h.x * 40., i)) - .5) * .5, y = p.y + uTime * sp * mix(.3, 1., uCalm) * mix(.5, 1.5, h.y) + h.z * 9.; float c = fract(y * .28) / .28; 
  float w = smoothstep(.20, .05, abs(f - wob)); return w * (smoothstep(.0, .02, c) * smoothstep(1.7, .0, c) * .38 + smoothstep(.10, .03, abs(c - .05)) * .9);
}
void main() {
  float d = distance(vX, uP), show = smoothstep(12.5, 7., wallOf(vX, uP)) * uShown; if (show < .01) discard;
  float a = .10, m = 0.; m += drip(vP, 9., .55) + .8 * drip(vP + 3.7, 16., .8) + .5 * drip(vP + 9.1, 31., .35); m *= smoothstep(11., 3., d);
  float mist = vnoise(vP * vec2(1.2, .7)) * vnoise(vP * vec2(4., 2.) + 9.); a += .32 * smoothstep(.25, .6, mist) * smoothstep(3.2, -.8, vP.y - 1.) + .22 * m;
  float streak = smoothstep(.62, .75, vnoise(vec2((vP.x + vP.y * .35) * 3.3, vP.y * .35 + 4.))); a += streak * .13;
  o = vec4(mix(vec3(.60, .66, .62), vec3(.90, .93, .89), clamp(m + streak * .5, 0., 1.)) + uFlash * .05, clamp(a, 0., .75) * show);
}`];
export const bolt = (D, w, sh) => [sh.common(D) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out float vV; void main() { vec3 A = toView(uP + a0.xyz * 300.), B = toView(uP + a1.xyz * 300.); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), dd = normalize(B.xy - A.xy + 1e-5); vec3 X = mix(A, B, q.x); X.xy += vec2(-dd.y, dd.x) * (q.y * 2. - 1.) * mix(a0.w, a1.w, q.x) * 300. + dd * (q.x * 2. - 1.) * a0.w * 150.; vV = q.y * 2. - 1.; gl_Position = proj(X); if (min(A.z, B.z) < 1. || uMode == 0) gl_Position = vec4(2, 2, 2, 1); }`,
sh.common(D) + `in float vV; out vec4 o; uniform float uFlash; void main() { o = vec4(vec3(.93, .92, .84), smoothstep(1., .55, abs(vV)) * min(uFlash * 1.6, 1.)); }`];
export const veil = [`#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`, `#version 300 es
precision highp float; uniform float uFlash; out vec4 o; void main() { o = vec4(vec3(1., 1., .93) * uFlash, 1.); }`];
export { UNIT };
