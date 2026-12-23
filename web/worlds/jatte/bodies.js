// What stands on the ground: people and trunks cut from the painting and rounded, crowns of leaves, and what had to be built (more trunks, the landing stage).
import { dip, ball, leaf, bump, SUNDIR } from './paint.js';

// The sheet of figures, measured in its own full size even where a smaller one was loaded (phones).
const fig = `uniform sampler2D uExtra; vec4 fig(vec2 p, float lod) { vec2 s = vec2(textureSize(uExtra, 0)); float k = 4096. / s.x; return textureLod(uExtra, p / (s * k), max(lod - log2(k), 0.)); }
`;
const DOT = (D, sh) => sh.common(D) + `in vec2 vQ; in vec4 vC; out vec4 o; void main() { float r = length(vQ) + (vnoise(vQ * 2.2 + vC.w * 50.) - .5) * .4, a = clamp((.85 - r) / max(fwidth(r), .02) + .5, 0., 1.); if (a < .1) discard; o = vec4(clamp(vC.rgb, 0., 1.), a); }`;

// ---------- people ----------
export const people = (D, def, sh) => [sh.common(D) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1;      // place, depth | paint (x, y in the sheet), far side, metres to one pixel of the sheet
uniform vec4 uFrom, uTo; uniform vec3 uHow;                             // turned about this point by so much | put here at this size | mirrored, turn of hue, above this row no turn
out vec3 vP, vX; out vec2 vK; out float vNear;
void main() {
  vec3 p = a0.xyz - uFrom.xyz; p.x *= uHow.x; float c = cos(uFrom.w), s = sin(uFrom.w); vec3 X = uTo.xyz + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c) * uTo.w; vX = X; vP = vec3(a1.xy, a0.w); vK = vec2(a1.z, a1.w * uTo.w);
  float fl = uMode == 0 ? flatten(max(X.z, .1)) : 1.; vec3 C = E + (X - E) * fl, v = toView(C); gl_Position = proj(v); if (v.z > .06) { vec4 b = proj(vec3(v.xy, max(v.z * .990, .055))); gl_Position.z = b.z / b.w * gl_Position.w; } vNear = v.z;
}`, sh.common(D) + ball + fig + `
uniform vec3 uHow; in vec3 vP, vX; in vec2 vK; in float vNear; out vec4 o;
vec3 hue(vec3 c, float a) { const vec3 k = vec3(.57735); float s = sin(a), t = cos(a); return c * t + cross(k, c) * s + k * dot(k, c) * (1. - t); }
void main() {
  if (cut(vX) || (uMode == 0 && vX.z < ZC)) discard;
  vec2 ts = vec2(textureSize(uExtra, 0)), dx = dFdx(vP.xy), dy = dFdy(vP.xy); vec4 t = texture(uExtra, vP.xy * ts.x / 4096. / ts); float A = dot(dx, dx) + dot(dy, dy), B = abs(dx.x * dy.y - dx.y * dy.x), s1 = sqrt(.5 * (A + sqrt(max(A * A - 4. * B * B, 0.)))), s2 = B / max(s1, 1e-5);   // sheet pixels to one on the screen, along and across
  float px = distance(vX, uP) / (uFoc.x * uRes.x * .5) / vK.y, need = max(smoothstep(.70, .34, s2), smoothstep(.72, .45, s2 / max(s1, 1e-4))), w = max(fwidth(t.a), .05); vec2 in_ = vec2(0.);
  if (need > 0. || s2 < .88 * s1) {                                    // the outline itself is thin and mixed with grass: dip further in, and let nothing be cut out of the narrow side
    #define AT(x, y) fig(vP.xy + vec2(x, y), 3.4).a
    in_ = vec2(AT(12., 0.) - AT(-12., 0.), AT(0., 12.) - AT(0., -12.)); in_ = length(in_) > .10 ? normalize(in_) * 19. * need : vec2(0.); if (fig(vP.xy + in_, 1.5).a < .8) in_ *= .5; t.a = max(t.a, smoothstep(.88, .62, s2 / max(s1, 1e-4)) * max(smoothstep(.02, .10, fig(vP.xy, 4.6).a), smoothstep(.45, .25, s2 / max(s1, 1e-4))));
  }
  float a = t.a + (vnoise(vP.xy * .33) - .5) * .35 * need; a = clamp((a - .5) / w + .5, 0., 1.); if (a < .1) discard;
  vec3 c = t.rgb;
  if (need > 0.) {                                                     // too close, or seen along the canvas: it falls apart into dots
    float bl, s = sizeAt(max(6.8 * px, 5.), bl); vec3 m, r; float lod = log2(s); c = fig(vP.xy, lod).rgb; vec3 mean; float side = smoothstep(.62, .30, s2 / max(s1, 1e-4)); vec4 far_ = fig(vP.xy + in_ * (1. + .9 * vK.x), lod + 1.6 * side); c = mean = far_.a > .5 ? far_.rgb : fig(vP.xy + in_, lod).rgb; vec2 stir = vec2(26., 40.) * side;
    float k = ball(vP, s * 2., 1.12 * smoothstep(0., .5, bl), 5, m, r); if (k > 0.) { vec4 q = fig(m.xy + in_ + (r.yx - .5) * stir, lod - .6); if (q.a > .4) c = mix(c, mean + (q.rgb - mean) * 1.25, clamp(k / px, 0., 1.)); }
    k = ball(vP, s, 1.12 * (1. - smoothstep(.5, 1., bl)), 6, m, r); if (k > 0.) { vec4 q = fig(m.xy + in_ + (r.xy - .5) * stir, max(lod - 1.6, 0.)); if (q.a > .4) c = mix(c, mean + (q.rgb - mean) * 1.35, clamp(k / px, 0., 1.)); }
    c = mix(t.rgb, c, need);
  }
  if (vK.x > .5) {                                                     // the far side lies in shade: blue and violet among his colours
    vec3 m, r; float bl, s = sizeAt(max(6.5 * px, 9.), bl), k = ball(vP, s * (bl > .5 ? 2. : 1.), .92, 9, m, r); float l = dot(c, vec3(.3, .5, .2)); c *= vec3(.86, .88, .95); if (k > 0. && r.x < .42) c = mix(c, (r.y < .5 ? vec3(.30, .38, .72) : r.y < .8 ? vec3(.46, .36, .66) : vec3(.72, .45, .30)) * (.35 + 1.05 * l), .60 * (1. - .75 * smoothstep(.42, .78, l)) * clamp(k / px, 0., 1.));
  }
  if (uHow.y != 0. && vP.y > uHow.z) { c = clamp(hue(c, uHow.y), 0., 1.); c = mix(vec3(dot(c, vec3(.3, .5, .2))), c, .60); }
  c *= 1. + .035 * sin(uTime * .5 + hash3(ivec3(vP / 9.)).x * 60.) * uCalm; o = vec4(c, a);
}`];

// ---------- leaves ----------
export const leaves = (D, def, sh) => [sh.common(D) + `
layout(location = 0) in vec3 p; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; uniform float uShell; out vec3 vX, vN; out vec2 vT;
${bump}void main() {
  vec3 n = normalize(p / a2.xyz), X = a1.xyz + p * a2.xyz * (mix(.80, 1., uShell) + .17 * bump(p, a1.w + uShell * .13)); vX = X; vN = n; vT = vec2(a2.w, a1.w); if (cut(a1.xyz)) { gl_Position = vec4(2, 2, 2, 1); return; }
  float fl = uMode == 0 ? flatten(max(X.z, .1)) : 1.; gl_Position = proj(toView(E + (X - E) * fl)); if (uMode == 0 && X.z < ZC + .1) gl_Position = vec4(2, 2, 2, 1);
}`, sh.common(D) + dip + ball + leaf + `
uniform float uShell; in vec3 vX, vN; in vec2 vT; out vec4 o; const vec3 SUN = ${SUNDIR};
void main() {
  float dist = distance(vX, uP), px = dist / (uFoc.x * uRes.x * .5), bl, s = sizeAt(max(7.4 * px, .012), bl); vec3 V = (uP - vX) / dist, N = normalize(vN), g = normalize(cross(dFdx(vX), dFdy(vX))); float face = min(abs(dot(g, V)), abs(dot(N, V)) * 1.2 + .03), lit, k, fill = mix(1.18, .96, uShell) * smoothstep(mix(.04, .16, uShell), mix(.34, .52, uShell), face); if (dot(g, N) < 0.) g = -g; lit = .5 + .5 * dot(normalize(N + g * .8), SUN); lit = lit * mix(.62, 1.12, vT.x) + .04 * uShell - .20 * (1. - uShell);
  vec3 m, r, c = vec3(0); float a = 0.; if (face < .04) discard; float a2 = at2(); vec3 low = vX; float open = 0.;
  k = ball(vX, s * 2., fill * smoothstep(0., .5, bl), 31, m, r); if (k > 0.) { float h = step(.5, aloneLeaf(m, r.y, a2)); if (h > 0.) { c = leaf(m, r, lit, 1.4); a = clamp(k / px, 0., 1.); } }
  k = ball(vX, s, fill * (1. - smoothstep(.5, 1., bl)), 32, m, r); if (k > 0.) { float h = step(.5, aloneLeaf(m, r.y, a2)); if (h > 0.) { vec3 q = leaf(m, r, lit, .8); float b = clamp(k / px, 0., 1.); c = a > 0. ? mix(c, q, b) : q; a = max(a, b); } }
  if (a < .1) { if (uShell > .5 || face < .40) discard; vec3 h = hash3(ivec3(floor(vX / s))); if (aloneLeaf(vX, .5, a2) < .5) discard; c = mix(textureLod(uPaint, vec2(1430., 180.) / IMG, 6.).rgb * .92, textureLod(uExtra2, vec2(1440., 320.) / IMG2, 6.).rgb * .92, a2); a = 1.; }
  c *= 1. + .05 * sin(uTime * .45 + r.x * 70.) * uCalm; o = vec4(clamp(c, 0., 1.), a);
}`];

// Loose dots round the edge of every crown, against the sky.
export const FRINGE = [420, 200, 72];                                   // how many round a crown that is near, further, far
export const fringe = (D, def, sh) => [sh.common(D) + dip + leaf + bump + `
layout(location = 0) in vec4 a1; layout(location = 1) in vec4 a2; uniform ivec3 uMany; out vec2 vQ; out vec4 vC; const vec3 SUN = ${SUNDIR};
void main() {
  gl_Position = vec4(2, 2, 2, 1); vQ = vec2(0); vC = vec4(0); int i = gl_InstanceID % uMany.x + uMany.y; vec3 h = hash3(ivec3(i, int(a1.w * 997.), 5)), k = hash3(ivec3(i, int(a1.w * 997.), 6)); float y = 1. - 2. * (float(i) + h.x) / float(uMany.z), a = float(i) * 2.39996 + h.y; vec3 n = vec3(sqrt(max(1. - y * y, 0.)) * vec2(cos(a), sin(a)), y).xzy;
  float out_ = 1. + .17 * bump(n, a1.w + .13); vec3 X = a1.xyz + n * a2.xyz * (out_ - .07 + .20 * h.z * h.z), V = uP - X; float d = length(V), f = abs(dot(normalize(n / a2.xyz), V / d)); if (f > .52 || cut(X) || (uMode == 0 && X.z < ZC + .1)) return; if (aloneLeaf(X, k.x, at2()) < .5) return;
  float r = max(.0052 * d, .008) * (.7 + .6 * k.y) * smoothstep(.52, .34, f) * (uMany.z < 100 ? 1.25 : 1.), fl = uMode == 0 ? flatten(X.z) : 1., an = k.z * 6.28; vec2 ax = vec2(cos(an), sin(an)); vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float lit = (.5 + .5 * dot(n, SUN)) * mix(.62, 1.12, a2.w); vC = vec4(leaf(X, k, lit, 1.) * (1. + .05 * sin(uTime * .45 + h.x * 70.) * uCalm), h.x);
  gl_Position = projCard(E + (X - E) * fl, (ax * vQ.x * 1.15 + vec2(-ax.y, ax.x) * vQ.y * .8) * r * fl, .0);
}`, DOT(D, sh)];

// ---------- built things ----------
// kinds: 0 bark, 1 planks, 2 white wall, 3 tiles, 4 a rail
export const built = (D, def, sh) => [sh.common(D) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec3 vX, vN; out vec2 vT;   // place, kind | which way it faces, a random number
void main() { vec3 X = a0.xyz; vX = X; vN = a1.xyz; vT = vec2(a0.w, a1.w); float fl = uMode == 0 ? flatten(max(X.z, .1)) : 1.; gl_Position = proj(toView(E + (X - E) * fl)); if (uMode == 0 && X.z < ZC + .1) gl_Position = vec4(2, 2, 2, 1); }`,
sh.common(D) + dip + ball + fig + `
uniform vec4 uLit, uDim, uBark[14]; in vec3 vX, vN; in vec2 vT; out vec4 o; const vec3 SUN = ${SUNDIR};
vec3 dab(vec3 r, float lit, float lod) {
  float l = lit + (r.z - .5) * .5; int k = int(vT.x + .5); vec3 c, m;
  if (k == 0 || k == 4) { vec4 w = vT.y > 1.5 ? uBark[int(vT.y - 1.5)] : l > .5 ? uLit : uDim; vec2 u = w.xy + w.zw * r.xy; c = fig(u, lod).rgb; m = fig(u, 5.).rgb; }
  else { vec2 a, b; if (k == 1) { a = l > .42 ? vec2(150., 495.) : vec2(860., 640.); b = l > .42 ? vec2(560., 550.) : vec2(1000., 800.); } else if (k == 2) { a = vec2(20., 349.); b = vec2(200., 357.); } else { a = vec2(90., 292.); b = vec2(180., 303.); } vec2 u = mix(a, b, r.xy) / IMG2; c = textureLod(uExtra2, u, lod).rgb; m = textureLod(uExtra2, u, k == 2 ? 2.5 : 4.5).rgb; if (k == 2) { c = textureLod(uExtra2, u, min(lod, 2.5)).rgb * mix(.86, 1., clamp(l * 1.6, 0., 1.)); m *= mix(.90, 1., clamp(l * 1.6, 0., 1.)); } if (k == 1) { c *= .55 + .45 * lit; m *= .55 + .45 * lit; } }
  return m + (c - m) * 1.4;
}
void main() {
  if (cut(vX)) discard; float dist = distance(vX, uP), px = dist / (uFoc.x * uRes.x * .5), bl, s = sizeAt(max(6.8 * px, .009), bl), a2 = at2(); if (alone(vX, .5, a2) < .5) discard; vec3 N = normalize(vN), m, r; if (vT.x > .5 && dot(N, uP - vX) < 0.) N = -N; float lit = .5 + .5 * dot(N, SUN) + (vT.y > 1.5 ? 0. : vT.y - .5) * .3;
  vec3 c = dab(vec3(.5, .5, .5), lit, 5.); vec3 p = vX; if (vT.x < .5) p.y *= .55; float k = ball(p, s * 2., 1.15 * smoothstep(0., .5, bl), 41, m, r); if (k > 0.) c = mix(c, dab(r, lit, 1.6), clamp(k / px, 0., 1.)); k = ball(p, s, 1.15 * (1. - smoothstep(.5, 1., bl)), 42, m, r); if (k > 0.) c = mix(c, dab(r, lit, 1.), clamp(k / px, 0., 1.)); o = vec4(clamp(c, 0., 1.), 1.);
}`];

// ---------- things in the air: smoke, butterflies ----------
export const motes = (D, def, sh) => [sh.common(D) + `layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec2 vQ; out vec4 vC; void main() { vQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 X = a0.xyz; vC = a1; float fl = uMode == 0 ? flatten(max(X.z, .1)) : 1.; gl_Position = projCard(E + (X - E) * fl, vQ * vec2(a0.w, a0.w * .8) * fl, .05 * fl); if (toView(X).z < .1 || cut(X) || a0.w <= 0. || (uMode == 0 && X.z < ZC)) gl_Position = vec4(2, 2, 2, 1); }`,
DOT(D, sh)];
