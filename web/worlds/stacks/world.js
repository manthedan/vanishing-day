// Claude Monet, Wheatstacks. One field, two stacks, four of his canvases: the light and the year turn as you walk round them.
// Seasons: 0 late summer, 1 white frost at sunrise, 2 snow under a golden sky, 3 snow in violet haze, and round to 0 again.
import { clamp, mix, ease, random, breathe, textureInSteps } from '../../engine/gl.js';
import { emptyArray } from '../../engine/world.js';
const PI = Math.PI, TAU = 2 * PI, RH = 170, RT = 56, SKY_STROKES = 30000, EASEL = 1.15;            // EASEL: how far each standing canvas is from its painter's eye
const BL = [-11.6, 4.6], PLACES = new Float32Array([BL[0], -.16, BL[1], 1.2, -13.6, 0, 7.4, -1.95, -13.25, 0, 9.0, -1.75]);                       // Blanche; the canvases leaning in the grass, and the way they face
const CUTS = new Float32Array([.0039, .0029, .9766, .7478, .002, .7507, .498, .9919, .502, .7507, .998, .9912]), wrap = (a, m = TAU) => ((a % m) + m) % m, four = (f) => [0, 1, 2, 3].map(f);

// ---------- what every shader here knows ----------
const shared = (R) => `
const ivec2 FIELD[4] = ivec2[4](${four((i) => `ivec2(${R[`f${i}a`][0]}, ${R[`f${i}a`][1] + R[`f${i}b`][1] + R[`f${i}c`][1]})`)}), SHADE[4] = ivec2[4](${four((i) => `ivec2(${R['sh' + i]})`)}),
  STACK[4] = ivec2[4](${four((i) => `ivec2(${R['hay' + i][0]}, ${R['hay' + i][1] + R['lit' + i][1]})`)}), FAR_[4] = ivec2[4](${four((i) => `ivec2(${R['bk' + i]})`)}), SKY[4] = ivec2[4](${four((i) => `ivec2(${R['sky' + i]})`)});
uniform float uSeason, uGate[4];                                      // where in the year we are, 0..4; how far each canvas is showing
uniform vec4 uSA[4], uSB[4], uStack[2], uSun; uniform vec2 uMid; uniform vec3 uShade[4];           // painter's place: x, z, eye, F | cos, sin of the way they face, horizon, height. Stacks: x, z, widest, top. Sun: direction, 1 / steepness
uniform sampler2D uTab, uBare, uExtra, uProf;
const float PI = 3.14159265;
// The year turns stroke by stroke. Each has its own moment, tau; it goes round like a card, edge on half way.
int turn(float tau, out float w) { float k = floor(uSeason), u = clamp((uSeason - k - tau * .86) / .14, 0., 1.); w = abs(cos(PI * u)); return (int(k) + (u < .5 ? 0 : 1)) % 4; }
float moment(vec2 p, float seed) { return clamp(.5 * smoothstep(.18, .82, vnoise(p)) + .5 * seed, 0., 1.); }
vec2 local(int i, vec2 p) { vec2 v = p - uSA[i].xy; return vec2(v.x * uSB[i].x - v.y * uSB[i].y, v.x * uSB[i].y + v.y * uSB[i].x); }      // right of and ahead of the painter
vec2 inPicture(int i, vec3 X, vec2 l) { return vec2(800. + l.x / l.y * uSA[i].w, uSB[i].z - (X.y - uSA[i].z) / l.y * uSA[i].w); }
// Wet in wet: just before and after it turns, a stroke carries some of the other season's colour. Returns how much, and which.
float wet(int i, float tau, out int other) { int a = int(floor(uSeason)) % 4, b = (a + 1) % 4; float age = fract(uSeason) - tau * .86 - .07; other = i == a ? b : i == b ? a : i; return i == a ? smoothstep(-.4, 0., age) : 1. - smoothstep(0., .4, age); }
vec4 bareAt(int i, vec2 px) { return textureLod(uBare, (clamp(px / vec2(1600., uSB[i].w), .003, .997) + vec2(i & 1, i >> 1)) * .5, 0.); }
float inside(int i, vec2 px) { return bareAt(i, px).a * 510. - 160.; }                 // how deep inside a painted stack, in pixels; negative outside
float tri(float t) { return 1. - abs(mod(t + 1., 4.) - 2.); }
// The colour of the open field: the painter's where they painted it, folded over beyond the edges of the canvas.
vec3 fieldAt(int i, vec2 p) {
  p += (vec2(vnoise(p * .35 + 3.), vnoise(p * .35 + 40.)) - .5) * .8; vec2 l = local(i, p); float half_ = atan(790. / uSA[i].w), a = tri(atan(l.x, l.y) / half_) * half_, z = max(length(l) * cos(a), .3), H = uSB[i].w - 12., y = uSB[i].z + uSA[i].z / z * uSA[i].w;
  if (y > H) y = H - 150. * abs(fract((y - H) / 300. + .5) * 2. - 1.) ; return bareAt(i, vec2(800. + tan(a) * uSA[i].w, y)).rgb;
}
float cap(vec2 p, vec2 a, vec2 b, float ra, float rb) { vec2 d = b - a; float t = clamp(dot(p - a, d) / max(dot(d, d), 1e-4), 0., 1.); return distance(p, a + d * t) - mix(ra, rb, t); }
// Metres to the edge of the nearest shadow, negative inside.
float shadow(vec2 p) {
  float d = 1e3; vec2 away = -normalize(uSun.xz); for (int k = 0; k < 2; k++) { vec4 S = uStack[k]; vec2 e = S.xy + away * S.w * .36 * uSun.w, t = S.xy + away * S.w * .96 * uSun.w; d = min(d, min(cap(p, S.xy, e, S.z * .88, S.z), cap(p, e, t, S.z, S.z * .1))); } return d;
}
// How far the edge of each canvas frays into the wider country: not at all from the hall, nor when you stand at its easel.
float fray(int i) { return i > 0 ? smoothstep(.35, 2.2, distance(uP.xz, uSA[i].xy)) : uMode == 0 ? smoothstep(.0, .5, uP.z / K) : 1.; }
// The season of a stroke at X. Inside one of the pictures it goes with that picture.
int season(vec3 X, float tau, float seed, out float w) {
  int i = turn(tau, w); if (uMode == 0) return i;
  for (int j = 0; j < 4; j++) { if (uGate[j] <= 0.) continue; vec2 l = local(j, X.xz); if (l.y < 1.) continue; vec2 q = inPicture(j, X, l); if (min(min(q.x, 1600. - q.x), min(q.y, uSB[j].w - q.y) + 60.) < 20. + 130. * seed * fray(j)) continue; float k = clamp((uGate[j] * 1.15 - seed) / .15, 0., 1.); if (k > 0.) { w = k < 1. ? min(w, abs(cos(PI * k))) : 1.; if (k > .5) i = j; } }
  return i;
}
// How much of a stroke of ours may be seen at X: nothing where one of Monet's own canvases stands in its place. r: its half length. behind: 1 it may hide behind the painted stacks, 2 and it is far off.
float allowed(vec3 X, vec3 n, float r, float seed, int behind) {
  float o = 1.; bool heaven_ = distance(X, uP) > 225.;
  for (int i = 0; i < 4; i++) {
    if (uGate[i] <= 0.) continue; vec2 l = local(i, X.xz); if (l.y < (i == 0 ? ZC : 1.)) continue; vec3 Ei = vec3(uSA[i].x, uSA[i].z, uSA[i].y); vec2 q = inPicture(i, X, l); float H = uSB[i].w;
    vec2 e2 = min(q, vec2(1600., H) - q); if (min(e2.x, e2.y) < 0.) { if (uMode == 0) { float off = -min(e2.x, 0.) - min(e2.y, 0.); o = min(o, mix(smoothstep(.45, 1., off * l.y / (F * max(r, .1))), 1., smoothstep(.0, .4, uP.z / K))); } continue; }
    bool thatch = dot(n, n) > .2; float face = thatch ? dot(n, normalize(Ei - X)) : 1., sd = inside(i, q), px = r / l.y * uSA[i].w, off = distance(uP, Ei) * smoothstep(.55, 1., uT), far = off / distance(X, Ei), fr = fray(i);
    float v = smoothstep(.15, .5, far + (thatch ? .06 - .2 * clamp(-sd / 80., 0., 1.) + .05 * seed : (seed - .5) * .15));                       // a stack grows outward from its painted outline
    if (behind == 0 && !thatch && sd > 0.) v = smoothstep(.22, .44, far);                                                                        // the ground at its foot waits until the painted stack has gone
    if (fr > 0.) v = max(v, min(1., fr * 8.) * (1. - clamp((min(e2.x, i == 0 ? 1e4 : H - q.y + 20.) - (30. + (heaven_ ? 340. : 130.) * seed * (H - q.y < e2.x ? .35 : 1.)) * fr) / 14., 0., 1.)));
    if (behind > 0 || face < -.25) v = max(v, smoothstep(0., 6., sd - px - 3.));
    if (thatch) v = max(v, (face < .3 ? 1. : smoothstep(px + 10., px + 4., sd)) * smoothstep(-90., -60., sd) * smoothstep(.2, .7, off + (seed - .5) * .3));     // what sticks out beyond Monet's outline, and its far side, come as soon as you step aside
    if (behind > 1) v = max(v, smoothstep(-46., -36., sd + 16. * seed) * smoothstep(.2, .5, off + (seed - .5) * .4));
    o = min(o, max(v, 1. - smoothstep(0., .15, uGate[i] * 1.15 - seed)));
  }
  return o;
}
float wide(float h) { return h < .35 ? .88 + .10 * h / .35 : h < .37 ? 1. : clamp(1.02 * (1. - pow((h - .36) / .66, 1.12)), .05, 1.); }              // how wide a stack is at height h, 0 foot to 1 tip
float rise(float v) { return v < .375 ? v / .375 * .35 : .36 + (v - .375) / .625 * .64; }
vec3 stackCol(int i, int k, float az, float v) { return textureLod(uExtra, vec2(float(k) * 160. + clamp(fract(az / 6.2831853 + .5) * 160., .5, 159.5), 384. + float(i) * 64. + clamp(v * 64., .5, 63.5)) / vec2(1024., 640.), 0.).rgb; }
vec3 beltCol(int i, int b, float az, float t) { return textureLod(uExtra, vec2(fract(az / 6.2831853 + .5), (float(i * 96 + b * 48) + clamp(t * 48., .5, 47.5)) / 640.), 0.).rgb; }
vec2 belts(float az) { return texelFetch(uProf, ivec2(int(fract(az / 6.2831853 + .5) * 1023.9), 0), 0).xy; }          // how high hills and trees stand
`;
// Picking a stroke: a few of the season's own, and of those the nearest in colour; then tinted part of the way.
const brush = `
out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
int pick(ivec2 grp, vec3 want, ivec3 s, int tries) {
  int best = grp.x; float e = 1e9; vec3 h = hash3(s), k = hash3(s + 77);
  for (int j = 0; j < tries; j++) { float r = j < 3 ? h[j] : k[j - 3]; int n = grp.x + int(r * float(grp.y)); vec3 c = abs(texelFetch(uTab, ivec2(n, 1), 0).rgb - want); float d = c.r + c.g + c.b; if (d < e) { e = d; best = n; } } return best;
}
vec3 tintTo(vec3 want, vec3 own, float pull) { return clamp(mix(vec3(1.), want / max(own, .05), pull), .22, 1.75); }
`;
const start = `gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.;`, corner = `vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;`;
const fullScreen = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`;
const depthOf = `float depthOf(float z) { const float n = .05, f = 900.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }`;

// ---------- under the paint ----------
const ground0 = (D, sh, R) => [sh.common(D) + fullScreen, sh.common(D) + sh.rays + depthOf + shared(R) + `
uniform sampler2D uPaint, uSky; out vec4 o;
vec3 skyAt(int i, vec3 d) { float el = degrees(asin(clamp(d.y, -1., 1.))); return textureLod(uSky, vec2(atan(d.x, d.z) / 6.2831853 + .5, (float(i) + clamp((90. - el) / 96., .01, .99)) * .25), 0.).rgb; }
// The far country in dabs, for the chinks between the strokes.
vec3 dabs(int i, int b, float az, float y, float h, float R) { vec2 z = b == 0 ? vec2(4., 2.) : vec2(.42, .9), p = vec2(az * R, y); p += (vec2(vnoise(p / z * .9), vnoise(p / z * .9 + 31.)) - .5) * z * 1.6; vec2 c = floor(p / z); vec3 k = hash3(ivec3(c, i * 7 + b)); return beltCol(i, b, (c.x + .5 + (k.x - .5) * 2.) * z.x / R, clamp((c.y + .5 + k.y - .5) * z.y / h, 0., 1.)) * (.93 + .14 * k.z); }
vec3 dabsBelow(int i, vec2 p, float far) { vec2 z = vec2(.36, .2) * exp2(floor(log2(max(far, 5.) / 5.))); vec2 g = p + (vec2(vnoise(p / z * .9), vnoise(p / z * .9 + 31.)) - .5) * z * 1.6, c = floor(g / z); vec3 k = hash3(ivec3(c, i)); return fieldAt(i, (c + .5 + (k.xy - .5) * 1.6) * z) * (.92 + .16 * k.z); }
void main() {
  vec3 d = normalize(ray()); float w, seed = clamp(vnoise(d.xz * 60. + d.y * vec2(50., 90.)) * 1.5 - .25, 0., 1.); vec2 v = uP.xz - uMid, f = d.xz; float a = dot(f, f), b = dot(v, f), c0 = dot(v, v); vec3 c, X; float far = 1.;
  float kt = (-b + sqrt(max(b * b - a * (c0 - ${RT * RT}.), 0.))) / a, kh = (-b + sqrt(max(b * b - a * (c0 - ${RH * RH}.), 0.))) / a, kg = d.y < 0. ? -uP.y / d.y : 1e6;
  if (kg < kt) { X = uP + d * kg; int i = season(X, moment(X.xz * .22, seed), seed, w); c = mix(uShade[i], dabsBelow(i, X.xz, kg), smoothstep(-.2, .2, shadow(X.xz))) * .96; far = depthOf(75.); }
  else {
    X = uP + d * kt; float az = atan(X.x - uMid.x, X.z - uMid.y); int i = season(X, moment(vec2(az * 3., 7.), seed), seed, w); float h = belts(az).y * (1. - .16 * vnoise(vec2(az * 190., 3.)));
    if (X.y < h) { c = dabs(i, 1, az, X.y, h, ${RT}.); far = depthOf(75.); }
    else { X = uP + d * kh; az = atan(X.x - uMid.x, X.z - uMid.y); i = season(X, moment(vec2(az * 2., 17.), seed), seed, w); h = belts(az).x; if (X.y < h) { c = dabs(i, 0, az, X.y, h, ${RH}.); far = depthOf(200.); } else { X = uP + d * 230.; i = season(X, moment(d.xz * 1.6 + 5., seed), seed, w); c = skyAt(i, d); } }
  }
  if (allowed(X, vec3(0), 0., .5, 0) < .5) far = 1.;
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(q, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); { vec3 Y = uP + d * (E.y / max(uP.y, .1)) * kg; if (kg < 90. && uT > .6) { vec2 p = inPicture(0, X, local(0, X.xz)); if (p.y > IMG.y - 14. && p.x > 0. && p.x < 1600.) c = textureLod(uPaint, vec2(p.x, IMG.y - 14. - abs(p.y - IMG.y + 14.)) / IMG, 0.).rgb; } } if (uT < .99) far = 1.; }
  gl_FragDepth = far; o = vec4(c, 1.);
}`];
// The dark heart of each stack, so nothing shows through between the straws.
const heart = (D, sh, R) => [sh.common(D) + shared(R) + `
out vec3 vX; out vec2 vS; flat out int vK;
void main() {
  int cell = gl_VertexID / 6, c = gl_VertexID % 6; vec2 g = vec2(cell % 48, cell / 48) + vec2(c == 1 || c == 2 || c == 4, c == 2 || c == 4 || c == 5); vec4 S = uStack[gl_InstanceID]; float az = g.x / 48. * 6.2831853, h = g.y / 14.;
  float r = S.z * wide(h) * .93; vX = vec3(S.x + sin(az) * r, h * S.w * .97, S.y + cos(az) * r); vS = vec2(az, h); vK = gl_InstanceID; float s = uMode == 0 ? flatten(max(vX.z, .1)) : 1.; gl_Position = proj(toView(E + (vX - E) * s)); if (cut(vX)) gl_Position = vec4(2, 2, 2, 1);
}`, sh.common(D) + shared(R) + `
in vec3 vX; in vec2 vS; flat in int vK; out vec4 o;
void main() {
  float seed = vnoise(vec2(vS.x * 26. + 3. * vnoise(vS * 7.), vS.y * 15.)), w; if (allowed(vX, vec3(sin(vS.x), 0., cos(vS.x)), .12, seed, 1) < .5) discard; int i = season(vX, moment(vec2(vS.x * 1.5, vS.y * 4.), seed), seed, w);
  o = vec4(stackCol(i, vK, vS.x + (seed - .5) * .2, vS.y < .355 ? vS.y / .35 * .375 : .375 + (vS.y - .36) / .64 * .625) * (.66 + .4 * seed), 1.);
}`];

// ---------- the field ----------
const field = (D, sh, R) => [sh.common(D) + shared(R) + brush + `
uniform int uN, uLevel; uniform float uCell, uR0, uR1, uCov;
void main() {
  ${start}
  ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2; ivec3 me = ivec3(id, uLevel); vec3 h = hash3(me), k = hash3(me + ivec3(0, 0, 40)), e = hash3(me + ivec3(0, 0, 80));
  vec2 xz = (vec2(id) + h.xy) * uCell, to = xz - uP.xz; float d = length(to), high = max(uP.y - 1.6, 0.), dd = sqrt(d * d + high * high);
  if (d > uR1 || (uLevel > 0 && d < uR0 * .7) || (uMode == 0 && xz.y < ZC + .15) || cut(vec3(xz.x, 0., xz.y)) || distance(xz, uMid) > ${RT - .5}) return; if (d > 1.5 && dot(to / d, uFw.xz) < -.15) return;
  float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (e.x - .5) * uR0 * .12) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (e.x - .5) * uR1 * .06)); if (g < .01) return;
  float foot = 1e3; for (int j = 0; j < 2; j++) foot = min(foot, distance(xz, uStack[j].xy) - uStack[j].z * .88); if (foot < -.25) return;
  float w; int i = season(vec3(xz.x, 0., xz.y), moment(xz * .22, e.x), e.x, w); if (w < .06) return; bool snow = i > 1; int hide = 1; for (int j = 0; j < 2; j++) if (distance(xz, uStack[j].xy) < uStack[j].z * 1.7 && dot(xz - uStack[j].xy, uP.xz - uStack[j].xy) > 0.) hide = 0;
  float L = .33 * pow(max(dd, 1.2) / 4., .6) * (.65 + .75 * k.x), thin = 1., y = .015, pull = .62, heff = 1.35; vec3 want = fieldAt(i, xz); ivec2 grp = FIELD[i];
  want *= 1. + (vec3(k.y, e.z, h.z) - .5) * (i == 0 ? vec3(.24, .16, .26) : i == 1 ? vec3(.18, .14, .18) : vec3(.12, .10, .10));                                                                  // no two touches quite the same colour
  float th = (vnoise(xz * .11 + 60.) - .5) * 5. + (k.z - .5) * (snow || i == 1 ? .9 : 2.2); vec3 ax = vec3(cos(th), (i == 0 ? .30 : .10) * k.x * k.x, sin(th));
  float sd = shadow(xz) + (vnoise(xz * 1.7) - .5) * .5 + (k.y - .5) * .25;
  if (sd < 0.) { grp = SHADE[i]; want = uShade[i] * (.86 + .3 * vnoise(xz * .9 + 20.)) * mix(1., .86, smoothstep(0., -1.5, sd) * smoothstep(1.6, 0., foot)); if (e.z > .86) { grp = FIELD[i]; want = mix(want, fieldAt(i, xz), .4); } ax.y *= .3; }
  else if (sd < .28 && i != 1 && h.z < .5) want *= vec3(1.12, .98, .86);                                                             // a warm edge where light meets shadow
  float straw = smoothstep(1.7, .0, foot + (vnoise(xz * 2.3) - .5) * 1.2);                                                                 // loose straw about the foot of a stack
  if (e.y < straw * (i == 0 ? .75 : .5)) { grp = STACK[i]; want = mix(i == 0 ? vec3(.80, .52, .33) : i == 1 ? vec3(.72, .48, .36) : vec3(.58, .42, .30), want, .3) * (.8 + .4 * k.y) * (sd < 0. ? vec3(.72, .70, .92) : vec3(1.)); ax.y += .55 * k.y; L *= .8; thin = .6; y += .06 * k.y; }
  int n = pick(grp, want, me + ivec3(0, 0, 500), 5); vec4 r = texelFetch(uTab, ivec2(n, 0), 0), c = texelFetch(uTab, ivec2(n, 1), 0);
  float W = L * clamp(r.w / r.z * c.a, .15, .5) * thin, need = uCov * heff / (L * W * max(dd, .7)) * uCell * uCell; g *= smoothstep(0., .12, need - fract(e.z * 7.7) * .999 * step(need, 1.));
  vec3 X = vec3(xz.x, y, xz.y); g *= allowed(X, vec3(0), L * .5, e.y, hide); if (g < .01) return;
  vTint = tintTo(want, c.rgb, pull) * (.95 + .1 * e.x); vec3 vx = toView(X); if (vx.z < .12) return;
  vec2 a = vec2(dot(ax, uR), dot(ax, uU)) - vx.xy / max(vx.z, .1) * dot(ax, uFw); float al = length(a); a /= max(al, 1e-3); L *= clamp(al, .45, 1.4) * (.45 + .55 * w);
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; ${corner}
  gl_Position = projCard(C, (a * q.x * L * .5 + vec2(-a.y, a.x) * q.y * W * w * .5) * fl, 0.); if (toView(C).z < .12) gl_Position = vec4(2, 2, 2, 1);
  vUV = r.xy + (vec2(q.x, q.y * (k.y < .5 ? -1. : 1.)) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = e.y;
}`, sh.atlasFrag(D)];

// ---------- what stands in it: stacks, trees, hills, easels ----------
// a0: kind, two coordinates on its surface, rank. a1: length, thinness, seed, extra. a2, a3: place, colour, direction, for kinds that don't move.
const things = (D, sh, R) => [sh.common(D) + shared(R) + brush + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; uniform float uFull, uFig;
void main() {
  ${start}
  int kind = int(a0.x), i; float u = a0.y, v = a0.z, L = a1.x, seed = a1.z, w = 1., pull = .78, thin = a1.y, g = 1.; vec3 X, n = vec3(0), ax, want; ivec2 grp; ivec3 me = ivec3(gl_InstanceID, 5, 9); vec3 j = hash3(me); int behind = 1;
  if (kind < 2) {                                                     // on a stack: it is thatched downwards; the walls are a tangle
    vec4 S = uStack[kind]; bool fringe = a1.w > .5, roof = v > .375; float h = rise(v), r = S.z * wide(h) * (1. + .05 * (vnoise(vec2(u * 4., v * 9.)) - .5)); behind = 0; vec3 out_ = vec3(sin(u), 0., cos(u)), round_ = vec3(cos(u), 0., -sin(u)); vec3 up = roof ? normalize(vec3(-out_.x * S.z, S.w * .64, -out_.z * S.z)) : vec3(0, 1, 0); n = roof ? normalize(vec3(out_.x * S.w * .64, S.z, out_.z * S.w * .64)) : out_;
    X = vec3(S.x, h * S.w, S.y) + out_ * r; i = season(X, clamp(.35 * smoothstep(.18, .82, vnoise(vec2(u * 1.5, v * 4. + float(kind) * 9.))) + .65 * seed, 0., 1.), seed, w); float th = roof ? 1.5708 + (j.x - .5) * .9 : 1.5708 + (j.x - .5) * (i == 0 ? 2.6 : 1.7); want = stackCol(i, kind, u + (j.y - .5) * .12, v + (j.z - .5) * .03);
    if (fringe) { X = vec3(S.x, S.w * (.352 - .03 * j.y), S.y) + out_ * S.z * (1.0 + .02 * j.z); th = 1.5708 + (j.x - .5) * .7; want *= vec3(.80, .74, .78); }
    if (h > .93) { X.y += (j.y - .5) * .1; }
    ax = up * sin(th) + round_ * cos(th); grp = STACK[i]; pull = .92; want *= .92 + .16 * j.z;
    vec3 look = normalize(uP - X); float edge = 1. - smoothstep(.05, .34, abs(dot(look, n))), against = smoothstep(-.2, .5, dot(-look, normalize(uSun.xyz)));   // against the sun, a rim of fire
    if (j.y < edge * (i == 0 ? .85 : i == 1 ? .5 : .42) * against) { want = mix(want, i == 0 ? vec3(.93, .45, .27) : i == 1 ? vec3(.98, .55, .28) : vec3(.80, .52, .50), .8); thin *= .7; }
    if (i == 0 && want.r + want.g + want.b < 1.5) grp.y = ${R.hay0[1]};                                    // shaded straw is never cut from the burning rim
  } else if (kind < 4) {                                              // hills and trees, all the way round
    bool hill = kind == 2; float R_ = hill ? ${RH}. * (1. + .015 * seed) : ${RT}. + 3.5 * a1.w, az = u; vec2 hs = belts(az); behind = 2; float top = hill ? hs.x : hs.y * (1. - .1 * j.z);
    X = vec3(uMid.x + sin(az) * R_, top * v, uMid.y + cos(az) * R_); float tau = moment(vec2(az * (hill ? 2. : 3.), hill ? 17. : 7.), seed); i = season(X, tau, seed, w); int was; float dip = wet(i, tau, was); want = mix(beltCol(i, hill ? 0 : 1, az + (j.x - .5) * .008, v), beltCol(was, hill ? 0 : 1, az, v), .32 * dip) * (.95 + .1 * j.y); grp = FAR_[i]; pull = .85;
    float th = i == 3 ? 1.45 + (j.x - .5) * .5 : hill ? .35 + (j.x - .5) * 1.1 : 1.3 + (j.x - .5) * 1.6; ax = vec3(cos(az) * cos(th), sin(th), -sin(az) * cos(th)); if (v * top + L * .3 > top) L *= .7;
  } else { if (kind == 5 && seed > uFig * 1.05) return; X = a2.xyz; ax = a3.xyz; i = 0; want = vec3(.52, .38, .28) * a2.w; grp = STACK[2]; pull = .85; }
  if (w < .06 || cut(X) || (uMode == 0 && X.z < ZC + .1)) return; vec3 v0 = toView(X); if (v0.z < .12) return;
  if (kind < 2) { float keep = clamp(uFull / length(v0), .3, 1.); g = smoothstep(0., .12, keep * 1.12 - a0.w); L *= pow(keep, -.5); } if (g < .01) return;
  g *= allowed(X, n, L * .5, seed, behind); if (kind < 2 && a1.w > .5) g *= smoothstep(.6, 1., g); if (g < .01) return;
  int s = pick(grp, want, me + 300, kind < 4 ? 6 : 3); vec4 r = texelFetch(uTab, ivec2(s, 0), 0), c = texelFetch(uTab, ivec2(s, 1), 0); float W = L * clamp(r.w / r.z * c.a, .16, .5) * thin * w; L *= .45 + .55 * w; vTint = tintTo(want, c.rgb, pull);
  float gs = kind == 3 ? gust(X.xz) * .35 * smoothstep(.2, 1., uT) : 0., fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; ${corner}
  if (dot(n, n) < .25) {
    vec2 a = vec2(dot(ax, uR), dot(ax, uU)) - v0.xy / max(v0.z, .1) * dot(ax, uFw); float al = length(a); a = al > 1e-3 ? a / al : vec2(1., 0.); a = normalize(a + vec2(-a.y, a.x) * gs * .12);
    gl_Position = projCard(C, (a * q.x * L * clamp(al, .5, 1.2) * .5 + vec2(-a.y, a.x) * q.y * W * .5) * fl, seed * .04 * fl);
  } else {
    vec3 cr = normalize(cross(n, ax)), P = C + (ax * q.x * L * .5 + cr * q.y * W * .5) * fl, p = toView(P); if (p.z < .06) return;
    gl_Position = proj(p); vec4 b = proj(vec3(p.xy, max(p.z - (.015 + .05 * seed) * fl - .002 * p.z * seed, .055))); gl_Position.z = b.z / b.w * gl_Position.w;
  }
  vUV = r.xy + (q * vec2(1., seed < .5 ? -1. : 1.) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = seed;
}`, sh.atlasFrag(D)];

// ---------- the sky ----------
const heaven = (D, sh, R) => [sh.common(D) + shared(R) + brush + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in float a2; uniform sampler2D uSky, uGround;   // direction, seed | length, thinness, two seeds
void main() {
  ${start}
  vec3 dir = a0.xyz; float seed = a0.w, w, tau = moment(dir.xz * 1.6 + 5., seed); vec3 far = uP + dir * 230.; int i = season(far, tau, seed, w); if (w < .06) return; float g = 1.;
  if (uMode > 0) g = allowed(far, vec3(0), 0., seed, 2); else { vec2 l = far.xz; if (dir.z < .1) return; vec3 at = E + dir * 230.; vec2 q = vec2(800. + at.x / at.z * F, HOR - (at.y - E.y) / at.z * F), e = min(q, vec2(IMG.x - q.x, 1e4)); g = 1. - clamp((min(e.x, e.y) - (30. + 340. * seed) * fray(0)) / 14., 0., 1.); }
  if (g < .01) return; float el = degrees(asin(clamp(dir.y, -1., 1.))), az = fract(atan(dir.x, dir.z) / 6.2831853 + .5), row = clamp((90. - el) / 96., 0., .999);
  vec3 want = texelFetch(uSky, ivec2(int(az * 1023.9), i * 256 + int(row * 256.)), 0).rgb; int was; float dip = wet(i, tau, was); want = mix(want, texelFetch(uSky, ivec2(int(az * 1023.9), was * 256 + int(row * 256.)), 0).rgb, .42 * dip); float th = texelFetch(uGround, ivec2(int(az * 511.9), i * 128 + int(row * 128.)), 0).r * PI; vec3 j = hash3(ivec3(gl_InstanceID, 2, 8)); want *= 1. + (j - .5) * vec3(.05, .035, .055) + .05 * smoothstep(.16, .02, abs(uSeason - floor(uSeason) - tau * .86 - .12));
  float ph = fract(uTime * mix(.022, .045, fract(seed * 7.7)) * uCalm + a1.w), fade = smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph)); th += (a1.z - .5) * .5;                         // repainted, slowly, without end
  int s = pick(SKY[i], want, ivec3(gl_InstanceID, 3, 1), 6); vec4 r = texelFetch(uTab, ivec2(s, 0), 0), c = texelFetch(uTab, ivec2(s, 1), 0); float L = a1.x * (.5 + .5 * w), W = a1.x * clamp(r.w / r.z * c.a, .17, .42) * a1.y * w; vTint = tintTo(want, c.rgb, .94);
  vec3 east = normalize(vec3(dir.z, 0., -dir.x)), north = cross(dir, east); if (north.y < 0.) north = -north; ${corner}
  vec2 ax = vec2(cos(th), sin(th)), off = ax * (q.x * L * .5 + (ph - .5) * L * .6) + vec2(-ax.y, ax.x) * q.y * W * .5; float fl = uMode == 0 ? flatten(max(dir.z * 400., .1)) : 1.; vec3 base = uMode == 0 ? E : uP, C = base + dir * 400. * fl, P = C + (east * off.x + north * off.y) * 400. * fl, a = toView(C); if (a.z < .1) return;
  gl_Position = proj(toView(P)); vec4 ac = proj(a); gl_Position.z = ac.z / ac.w * gl_Position.w; vUV = r.xy + (q * .5 + .5) * r.zw; vQ = q; vSeed = seed; vG = g * fade;
}`, sh.atlasFrag(D)];

// ---------- Monet's canvases ----------
// The one you came in by, drawn by the engine: only the strokes on and right behind a stack's outline (kind 12) go sooner, and the edge begins to fray as you step in.
const first = (D, def, sh, R) => { const [v, f] = sh.canvasStrokes(D, def), swap = (s, a, b) => { if (!s.includes(a)) console.warn('stacks: the engine changed', a); return s.replace(a, b); };
  return [swap(swap(swap(v, 'mix(1., fray, over())', 'mix(1., fray, uMode == 0 ? smoothstep(.0, .5, uP.z / K) : 1.)'), 'float g = sky ? 1. :', 'float g = sky ? 1. : a1.z == 12. ? 1. - smoothstep(.2, .5, distance(uP, E) * smoothstep(.55, 1., uT) + (h.x - .5) * .4) :'), 'else g *= mix(1., clamp((min(a0.x, IMG.x - a0.x) - 10. - 110. * h.z) / 14., 0., 1.), over());', 'else { float fr = uMode == 0 ? smoothstep(.0, .5, uP.z / K) : 1.; g *= mix(1., clamp((min(a0.x, IMG.x - a0.x) - (10. + 110. * h.z) * fr) / 14., 0., 1.), min(1., fr * 8.)); }'), f]; };
// The other three.
const canvases = (D, def, sh, R) => [sh.common(D) + shared(R) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec3 a1; uniform int uWhich; uniform vec4 uHide; uniform float uOpen, uNear;       // place, angle, length | width, depth, kind and layer
out vec2 vUV, vQ; out float vG, vSeed, vAsp, vField;
void main() {
  gl_Position = vec4(2, 2, 2, 1); ${corner} vec4 S = uSA[uWhich], T = uSB[uWhich]; vec2 p = a0.xy / 20.; float th = a0.z / 1e4, len = a0.w / 20., wid = a1.x / 20., z = a1.y / 100., kind = floor(a1.z / 16.), layer = a1.z - kind * 16.; bool sky = kind < 1.5;
  vec3 h = hash3(ivec3(gl_InstanceID, 3, 9 + uWhich)); float m = len * .6; if (z > uNear && uOpen > .1 + .8 * h.y && p.x > uHide.x - m && p.x < uHide.y + m && p.y > uHide.z - m && p.y < uHide.w + m) z = uNear * (.86 + .1 * (1. - exp((uNear - z) / 60.)));      // the way in stands in Monet's view: from his place, paint it over
  vec3 Ei = vec3(S.x, S.z, S.y), right = vec3(T.x, 0., -T.y), ahead = vec3(T.y, 0., T.x), X = Ei + right * (p.x - 800.) / S.w * z + vec3(0., (T.z - p.y) / S.w * z, 0.) + ahead * z;
  float off0 = distance(uP, Ei) / max(distance(X, Ei), 1.) + (h.x - .5) * .16, show = smoothstep(0., .15, uGate[uWhich] * 1.15 - h.y), fr = fray(uWhich), g = show * (sky ? 1. : kind == 12. ? 1. - smoothstep(.2, .5, distance(uP, Ei) + (h.x - .5) * .4) : 1. - (kind > 12.5 ? smoothstep(.10, .26, off0) : kind > 7.5 && kind < 9.5 ? smoothstep(.24, .52, off0) : smoothstep(.40, .74, off0))); vField = 0.;
  if (fr > 0.) { float e = clamp((min(p.x, 1600. - p.x) - (10. + (sky ? 330. : 110.) * h.z) * fr) / 14., 0., 1.) * (sky ? clamp((p.y - (20. + 130. * h.z) * fr) / 14., 0., 1.) : clamp((T.w - p.y - (6. + 46. * h.z) * fr) / 10., 0., 1.)); g *= mix(1., e, min(1., fr * 8.)); } if (g < .01 || cut(X)) return;
  vec2 dir = vec2(cos(th), -sin(th)), nrm = vec2(dir.y, -dir.x), off = dir * q.x * len * .5 + nrm * q.y * wid * .5 * mix(.3, 1., show); vUV = clamp((p + vec2(off.x, -off.y)) / vec2(1600., T.w), .005, .995);
  if (sky && layer > .5) { float ph = fract(uTime * mix(.03, .055, h.y) * uCalm + h.x); off += dir * (dir.x < 0. ? -1. : 1.) * (ph - .5) * len * .55; g *= smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph)); }
  vec3 W = X + (right * off.x + vec3(0., off.y, 0.)) / S.w * z, v = toView(W), a = toView(X); if (a.z < .06) return; gl_Position = proj(v); vec4 ac = proj(vec3(a.xy, a.z * (1. - .0006 * layer))); gl_Position.z = ac.z / ac.w * gl_Position.w;
  vQ = q; vG = g; vSeed = h.z; vAsp = len / wid;
}`, sh.canvasStrokes(D, def)[1].replaceAll('uPaint', 'uPic')];
// The same three as they stand on their easels. Come close and the canvas opens: what it shows is exactly what stands behind it.
const panels = (D, sh, R) => [sh.common(D) + shared(R) + `
uniform int uWhich; out vec2 vPx; out vec3 vX;
void main() { ${corner} vec4 S = uSA[uWhich], T = uSB[uWhich]; vPx = (q * .5 + .5) * vec2(1636., T.w + 36.) - 18.; vX = vec3(S.x, S.z, S.y) + (vec3(T.x, 0., -T.y) * (vPx.x - 800.) / S.w + vec3(0., (T.z - vPx.y) / S.w, 0.) + vec3(T.y, 0., T.x)) * ${EASEL}; gl_Position = cut(vX) || (uMode == 0 && vX.z < ZC + .1) ? vec4(2, 2, 2, 1) : proj(toView(vX)); }`, sh.common(D) + shared(R) + `
uniform int uWhich; uniform sampler2D uPic; uniform float uOpen; in vec2 vPx; in vec3 vX; out vec4 o;
void main() {
  vec4 T = uSB[uWhich]; vec2 e = min(vPx, vec2(1600., T.w) - vPx); float edge = min(e.x, e.y), n = vnoise(vPx * vec2(.012, .05) + 3.) * .75 + .25 * vnoise(vPx * vec2(.05, .2)); vec3 c; bool back = dot(uP - vX, vec3(T.y, 0., T.x)) > 0.;
  float o1 = over(); for (int i = 0; i < 4; i++) { if (i == uWhich || uGate[i] <= 0.) continue; vec2 l = local(i, vX.xz); if (l.y < 1.) continue; vec3 Ei = vec3(uSA[i].x, uSA[i].z, uSA[i].y); vec2 q = inPicture(i, vX, l); if (q.x < 0. || q.x > 1600.) continue; o1 = min(o1, max(smoothstep(.06, .24, distance(uP, Ei) / distance(vX, Ei)), 1. - uGate[i])); } if (o1 < n + .02) discard;
  if (edge > 0. && !back) { if (uOpen * 1.1 > n) discard; c = texture(uPic, vPx / vec2(1600., T.w)).rgb; }
  else { float s = vnoise(vPx * vec2(.02, .3)) * .6 + .4 * vnoise(vPx * vec2(.3, .02)); c = mix(vec3(.60, .50, .38), vec3(.78, .69, .54), s); if (back) { float bar = min(min(e.x, e.y), abs(vPx.x - 800.) - 0.); c *= edge < 70. || abs(vPx.x - 800.) < 40. ? vec3(.74, .60, .46) + .25 * s : vec3(.92); if (uOpen * 1.1 > n && edge > 0.) discard; } }
  o = vec4(c, 1.);
}`];

// ---------- the surprise ----------
// Blanche Hoschedé, who carried his canvases across the fields for him, at her own easel; and two more of his stacks leaning in the grass.
const figures = (D, sh) => [sh.common(D) + `
uniform vec4 uAt[3], uCut[3]; out vec2 vUV, vP; flat out int vK;                                                           // place, half width; for the canvases the way they face | where in the sheet
void main() {
  ${corner} int k = gl_InstanceID; vec4 A = uAt[k], c = uCut[k]; vec2 t = q * .5 + .5; vec3 X; vUV = vec2(mix(c.x, c.z, t.x), mix(c.w, c.y, t.y)); vP = q; vK = k;
  if (k == 0) { vec3 r = normalize(vec3(uR.x, 0., uR.z)); X = vec3(A.x, A.y, A.z) + r * q.x * A.w + vec3(0., t.y * 2. * A.w / .98, 0.); }
  else { float a = A.w; vec3 r = vec3(-cos(a), 0., sin(a)), up = normalize(vec3(-sin(a) * .28, 1., -cos(a) * .28)); X = vec3(A.x, .05, A.z) + r * q.x * .66 + up * t.y * .86 + up * A.y; }
  gl_Position = cut(X) ? vec4(2, 2, 2, 1) : proj(toView(X));
}`, sh.common(D) + `
uniform sampler2D uSprites; uniform float uFig; in vec2 vUV, vP; flat in int vK; out vec4 o;
void main() {
  vec4 t = texture(uSprites, vUV); float n = vnoise(vUV * vec2(26., 60.) + 9.) * .8 + .2 * vnoise(vUV * 200.); if (uFig * 1.1 < n) discard; vec3 c = t.rgb;
  if (vK > 0) { vec2 e = 1. - abs(vP); if (min(e.x, e.y * 1.3) < .03 || !gl_FrontFacing) c = mix(vec3(.62, .52, .40), vec3(.80, .71, .56), vnoise(vP * vec2(9., 90.))); o = vec4(c, 1.); return; }
  float w = max(fwidth(t.a) * .7, .05), a = smoothstep(.45 - w, .45 + w, t.a); if (a < .1) discard; o = vec4(c, a);
}`];
// What hangs in the air: dust over the stubble, glints on the frost, and in the last picture a little snow.
const air = (D, sh, R) => [sh.common(D) + shared(R) + brush + `
uniform float uQuiet;
void main() {
  ${start}
  ivec3 me = ivec3(gl_InstanceID, 21, 4); vec3 h = hash3(me), k = hash3(me + 50), box = vec3(15., 6., 15.); float w; int i = turn(h.z, w); if (i == 2 && k.x > .3 || i == 0 && k.x > .28) return; float t = uTime * uCalm; vec3 p = h * box;
  if (i > 1) p += vec3(.35 * t + .5 * sin(t * .5 + k.y * 6.), -(.45 + .25 * k.y) * t, .2 * t + .5 * cos(t * .4 + k.z * 6.)); else if (i == 0) p += vec3(.25 * t + .4 * sin(t * .3 + k.y * 6.), .15 * sin(t * .4 + k.z * 6.) * 3., .1 * t);
  vec3 X = vec3(uP.x, 0., uP.z) + vec3(mod(p.x - uP.x, box.x) - box.x * .5, mod(p.y, box.y), mod(p.z - uP.z, box.z) - box.z * .5); float g = 1., L = i > 1 ? .042 : .03; vec3 want = i > 1 ? vec3(.95, .93, .98) : vec3(.98, .86, .60);
  if (i == 1) { X.y = .03; g = pow(max(0., sin(t * (1. + 2. * k.x) + k.y * 6.28)), 6.); want = vec3(1., .94, .88); L = .07; if (shadow(X.xz) < 0.) return; } else if (i == 0) X.y = .2 + X.y * .45;
  if (uMode == 0) { if (X.z < ZC + .1) return; g *= over(); } vec3 v = toView(X); if (v.z < .7 || w < .1) return; for (int j = 0; j < 2; j++) if (distance(X.xz, uStack[j].xy) < uStack[j].z) return; float edge = length(X.xz - uP.xz); g *= (1. - smoothstep(5.5, 7.4, edge)) * smoothstep(1., 2.8, v.z) * (1. - uQuiet); if (g < .05) return; L *= .6 + .8 * k.z; if (i != 1) L *= g;
  int s = pick(i == 0 ? FIELD[0] : FIELD[3], want, me, 5); vec4 r = texelFetch(uTab, ivec2(s, 0), 0), c = texelFetch(uTab, ivec2(s, 1), 0); vTint = tintTo(want, c.rgb, .9); ${corner} float a = k.y * 6.28 + (i > 1 ? t * .6 * (k.x - .5) : 0.);
  gl_Position = projCard(X, (vec2(cos(a), sin(a)) * q.x * L + vec2(-sin(a), cos(a)) * q.y * L * .5) * .5, 0.); vUV = r.xy + (q * .5 + .5) * r.zw; vQ = q; vG = i == 1 ? g : 1.; vSeed = h.x;
}`, sh.atlasFrag(D)];

// ---------- where in the year ----------
function lay(w) {
  const S = w.scene, [mx, mz] = S.middle, cv = S.canvases, st = w.state; st.mid = S.middle; st.phi = cv.map((c) => Math.atan2(c.x - mx, c.z - mz)); st.at = [...st.phi.map((p) => wrap(st.phi[0] - p)), TAU]; st.calm = [16, 15, 9, 9, 16].map((d) => d * PI / 180);
  const { D } = w, X = D.HW + .42, edge = [[-X, 0], [X, 0], [-X, D.YT + .45], [X, D.YT + .45]].map(([x, y]) => [x, y, D.ZC]);              // where the entrance frame falls in each of the other pictures
  st.hide = []; st.near = []; cv.forEach((c, i) => { const q = edge.map(([x, y, z]) => { const a = x - c.x, b = z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), l = a * sn + b * cs; return [800 + (a * cs - b * sn) / l * c.F, c.hor - (y - c.eye) / l * c.F, l]; }), at = (k) => q.map((v) => v[k]); st.hide[i] = [Math.min(...at(0)), Math.max(...at(0)), Math.min(...at(1)), Math.max(...at(1))]; st.near[i] = Math.min(...at(2)) - .4; });
  st.sun = [...cv.map((c) => [...c.sun]), [...cv[0].sun]]; for (let i = 1; i < 5; i++) while (st.sun[i][0] > st.sun[i - 1][0]) st.sun[i][0] -= TAU;
  st.A = new Float32Array(cv.flatMap((c) => [c.x, c.z, c.eye, c.F])); st.B = new Float32Array(cv.flatMap((c) => [Math.cos(c.yaw), Math.sin(c.yaw), c.hor, c.H])); st.shade = new Float32Array(S.shades.flat().map((v) => v / 255));
}
function yearAt(w, x, z) { const { at, calm, phi, mid } = w.state, a = wrap(phi[0] - Math.atan2(x - mid[0], z - mid[1])); for (let k = 0; k < 4; k++) if (a <= at[k + 1]) return k + clamp((a - at[k] - calm[k]) / (at[k + 1] - calm[k + 1] - at[k] - calm[k]), 0, 1); return 0; }
function stacksAt(w, s) { const cv = w.scene.canvases, k = Math.floor(s) % 4, t = s - Math.floor(s), u = t * t * (3 - 2 * t); return [0, 1].map((j) => cv[k].stacks[j].map((v, i) => mix(v, cv[(k + 1) % 4].stacks[j][i], u))); }
function now(w, V) {
  const st = w.state; if (st.V === V) return st; st.V = V; const s = st.year = V.mode === 0 ? 0 : wrap(st.s ?? yearAt(w, V.pos[0], V.pos[2]), 4), k = Math.floor(s) % 4, t = s - Math.floor(s);
  st.gate = new Float32Array(four((i) => { const d = Math.abs(s - i); return clamp(1.04 - 2.2 * Math.min(d, 4 - d), 0, 1); })); st.stacks = new Float32Array(stacksAt(w, s).flat()); st.open = w.scene.canvases.map((c, i) => i && V.mode ? st.gate[i] * ease(2.9, 1.2, Math.hypot(V.pos[0] - c.x, V.pos[2] - c.z)) : 0); st.figure = st.s === null ? +(V.mode === 1 && s > 3.12) : st.fig;
  const az = mix(st.sun[k][0], st.sun[k + 1][0], t), el = mix(st.sun[k][1], st.sun[k + 1][1], t); st.light = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el), 1 / Math.tan(el)]; return st;
}

export default {
  about: {
    who: 'Claude Monet', title: 'Wheatstacks', when: 'Giverny, 1889–1891',
    lines: ['He kept several canvases going at once and changed', 'to the next as the light changed. Here the light', 'changes as you walk. Go round the stacks to the right,', 'and stop at each easel.'],
    credit: 'Hill-Stead Museum, Farmington (two); National Gallery of Scotland; Metropolitan Museum of Art; Getty Museum; National Gallery of Australia; Blanche from a painting in the Los Angeles County Museum of Art. Scans: Wikimedia Commons.',
  },
  frame: { H: 963, HOR: 549.647, HW: 2.10008, EYE: 2.2 },
  files: { sky: 'sky.jpg', sprites: 'figures.webp', ground: 'skydir.png', bare: 'bare.webp', maps: 'maps.webp', p1: 'frost.jpg', p2: 'gold.jpg', p3: 'violet.jpg', c1: 'frost.bin', c2: 'gold.bin', c3: 'violet.bin' },
  fade: 'vec2 fadeOf(float kind) { return kind == 13. ? vec2(.10, .26) : kind == 8. || kind == 9. ? vec2(.24, .52) : vec2(.40, .74); }', sky: false, skyish: 0, sway: 'float swayOf(float kind, vec3 X) { return kind == 7. ? .25 : 0.; }', sound: { wind: .5, leaves: .15 }, light: [1, .97, .92], full: 18,
  eye(x, z) { let d = 9; const st = this.state_; if (st) for (const [a, b] of st) d = Math.min(d, Math.hypot(x - a, z - b)); return mix(1.72, 2.2, ease(3.4, 6.4, d)) + .08 * ease(6, 1.5, Math.hypot(x - 9.76, z - 20.06)); },
  background: (D, def, sh) => ground0(D, sh, def.ranges),
  programs: (D, def, sh, R) => ({ canvas: first(D, def, sh, R), ground: field(D, sh, R), solids: things(D, sh, R), sky: heaven(D, sh, R), heart: heart(D, sh, R), canvases: canvases(D, def, sh, R), panels: panels(D, sh, R), figures: figures(D, sh), air: air(D, sh, R) }),
  async setup(w) {
    lay(w); const r = random(11), S = w.scene, st = w.state, out = []; w.def.ranges = S.atlas.ranges; w.def.state_ = S.canvases[0].stacks; st.s = null;
    const put = (kind, u, v, L, thin = 1, extra = 0, p = [0, 0, 0], shade = 1, dir = [0, 1, 0]) => out.push(kind, u, v, r(), L, thin, r(), extra, ...p, shade, ...dir, 0);
    for (const k of [0, 1]) {                                          // the stacks: strokes evenly over the slope, twice: broad ones below, small ones above
      const [, , R, top] = S.canvases[0].stacks[k], n = Math.round(R * R * 2100);
      for (let i = 0; i < n; i++) { if (!(i & 511)) await breathe(4); const v = r(), roof = v > .375, wide = roof ? 1 - (v - .375) / .625 : .94, big = i < n * .16; if (r() > Math.max(wide, .07) * (roof ? 1.12 : 1)) continue; put(k, r() * TAU, v, (roof ? .31 : .25) * (big ? 1.7 : .75 + .5 * r()) * (R / 2.7) * (v > .9 ? .6 : 1), 1); }
      for (let i = 0; i < 520; i++) put(k, r() * TAU, .38, .16 + .14 * r(), .8, 1);
    }
    for (let i = 0; i < 9000; i++) { if (!(i & 511)) await breathe(4); put(2, r() * TAU, Math.pow(r(), .9) * 1.0, 7 + 7 * r(), 1); }                                                    // hills
    for (let i = 0; i < 13000; i++) { if (!(i & 511)) await breathe(4); put(3, r() * TAU, r(), .9 + 1.0 * r(), 1.1, r()); }                                                          // trees
    const pole = (a, b, shade, kind = 4, step = .05, L = .16) => { const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), n = Math.ceil(l / step); for (let i = 0; i < n; i++) for (const m of [0, 1, 2]) { const t = (i + r()) / n; put(kind, 0, 0, L, .42, 1, a.map((v, j) => v + d[j] * t + (r() - .5) * .01), shade * (.8 + .45 * r()), d.map((v) => v / l)); } };
    for (const c of S.canvases.slice(1)) {                               // three easels
      await breathe(4);
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), at = (a, y, d) => [c.x + a * cs + d * sn, y, c.z - a * sn + d * cs], hw = 800 / c.F * EASEL, lo = c.eye - (c.H - c.hor) / c.F * EASEL, hi = c.eye + c.hor / c.F * EASEL;
      pole(at(-hw * .66, 0, EASEL - .1), at(-hw * .3, lo - .1, EASEL + .05), 1); pole(at(hw * .66, 0, EASEL - .1), at(hw * .3, lo - .1, EASEL + .05), 1); pole(at(0, 0, EASEL + 1.1), at(0, lo - .1, EASEL + .12), .75); for (const d of [0, .022, .044]) pole(at(-hw * .7, lo - .045 - d, EASEL - .02), at(hw * .7, lo - .045 - d, EASEL - .02), 1.2 - d * 9, 4, .05, .15);
    }
    await breathe(2); w.solidData = new Float32Array(out); await breathe(2); const sky = new Float32Array(SKY_STROKES * 9);
    for (let i = 0; i < SKY_STROKES; i++) { if (!(i & 1023)) await breathe(4); const s = mix(-.03, .9995, (i + r()) / SKY_STROKES), az = i * 2.399963 % TAU - PI, c = Math.sqrt(1 - s * s), big = r() < .25; sky.set([c * Math.sin(az), s, c * Math.cos(az), r(), (big ? .082 : .038 + .03 * r()) * (.85 + .4 * s), 1, r(), r(), 0], i * 9); } w.skyData = sky;
  },
  async build(w, { gl, UNIT, texture, unpack, addTexture }) {
    const F = w.files, small = matchMedia('(pointer: coarse)').matches ? 1600 : 0, up = async (u, f, o, most = 0) => { const i = await unpack(f, most); addTexture(u, await textureInSteps(i, o)); i.close?.(); };
    await up(UNIT.uExtra, F.maps, { mips: false }); await up(11, F.bare, { mips: false }); await up(UNIT.uExtra2, F.p1, {}, small); await up(UNIT.uExtra3, F.p2, {}, small); await up(UNIT.uExtra4, F.p3, {}, small);
    const p = new Float32Array(4096); for (let i = 0; i < 1024; i++) p.set([w.scene.hills[i], w.scene.trees[i], 0, 0], i * 4); addTexture(12, texture(p, { data: [1024, 1] }));
    for (const k of ['c1', 'c2', 'c3']) {
      const data = new Uint16Array(await F[k].arrayBuffer()), a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      for (const [i, n, off] of [[0, 4, 0], [1, 3, 8]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.UNSIGNED_SHORT, false, 14, off); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); w.B[k] = { a, b, n: data.length / 7 };
    }
  },
  uniforms(u, w, V, gl) {
    if (!u['uSA[0]'] && !u['uStack[0]']) return; const s = now(w, V), four4 = (n, v) => u[n] && gl.uniform4fv(u[n], v); four4('uSA[0]', s.A); four4('uSB[0]', s.B); four4('uStack[0]', s.stacks); four4('uSun', s.light); if (u.uSeason) gl.uniform1f(u.uSeason, s.year);
    if (u['uGate[0]']) gl.uniform1fv(u['uGate[0]'], s.gate); if (u.uMid) gl.uniform2fv(u.uMid, s.mid); if (u['uShade[0]']) gl.uniform3fv(u['uShade[0]'], s.shade); if (u.uBare) gl.uniform1i(u.uBare, 11); if (u.uProf) gl.uniform1i(u.uProf, 12); if (u.uFig) gl.uniform1f(u.uFig, s.figure);
  },
  show(w) { return w.state.gate?.[0] ?? 1; },
  draw(w, V, gl) {
    const { P, B, D } = w, s = now(w, V); if (V.t > .3) { w.use(P.heart, V); gl.bindVertexArray(emptyArray()); gl.drawArraysInstanced(gl.TRIANGLES, 0, 48 * 14 * 6, 2); } if (V.t < 1) return;       // from the hall: his easels and the dust, once you stand where he stood
    let u = V.mode && w.use(P.canvases, V); for (const i of [1, 2, 3]) if (V.mode && s.gate[i] > 0) { gl.uniform1i(u.uWhich, i); gl.uniform4fv(u.uHide, s.hide[i]); gl.uniform1f(u.uNear, s.near[i]); gl.uniform1f(u.uOpen, s.open[i]); gl.uniform1i(u.uPic, 7 + i); gl.bindVertexArray(B['c' + i].a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B['c' + i].n); }
    u = w.use(P.panels, V); gl.bindVertexArray(emptyArray()); for (const i of [1, 2, 3]) { const open = s.open[i]; gl.uniform1i(u.uWhich, i); gl.uniform1i(u.uPic, 7 + i); gl.uniform1f(u.uOpen, open); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (s.figure > 0) { u = w.use(P.figures, V); gl.uniform4fv(u['uAt[0]'], PLACES); gl.uniform4fv(u['uCut[0]'], CUTS); gl.uniform1f(u.uFig, s.figure); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 3); }
    u = w.use(P.air, V); gl.uniform1f(u.uQuiet, Math.max(...s.open)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 900);
  },
  reset(w) { w.def.state_ = w.scene.canvases[0].stacks; w.state.s = null; w.state.fig = 0; w.state.round = false; w.state.V = null; },
  step(w, dt, me) {
    const st = w.state; st.V = null; if (!me) { st.s = null; return; } const aim = yearAt(w, me.x, me.z); if (st.s === null) { st.s = aim; return; }
    if (Math.hypot(me.x - st.mid[0], me.z - st.mid[1]) < 1.5) return; const d = wrap(aim - st.s + 2, 4) - 2, go = d * (1 - Math.exp(-dt * 3)); st.s = wrap(st.s + clamp(go, -dt * .9, dt * .9), 4); w.def.state_ = stacksAt(w, st.s); if (st.s > 3.3) st.round = true; st.fig = clamp((st.fig ?? 0) + (st.round || st.s > 3.12 ? dt : -dt) * .6, 0, 1);
  },
  walk(x, z, S, w) {
    const push = (cx, cz, r) => { const d = Math.hypot(x - cx, z - cz); if (d < r) { const k = r / Math.max(d, .01); x = cx + (x - cx) * k; z = cz + (z - cz) * k; } };
    for (const [a, b, r] of w.def.state_ ?? []) push(a, b, r + 1.5); for (const c of w.scene.canvases.slice(1)) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); push(c.x + s * (EASEL + .25), c.z + k * (EASEL + .25), .72); }
    if (w.state.figure > .5) for (const [a, b, q] of [[BL[0], BL[1], 1], [PLACES[4], PLACES[6], .8], [PLACES[8], PLACES[10], .8]]) push(a, b, q);
    const [mx, mz] = w.scene.middle, d = Math.hypot(x - mx, z - mz), R = 30; if (d > R) { x = mx + (x - mx) / d * R; z = mz + (z - mz) / d * R; } return [x, z];
  },
  tour: [[0, .6, -5.6, -.09, 0], [4, .1, -2, -.01, 0], [6.5, 0, 0, 0, 0], [8.8, 0, 0, 0, 0], [12, .4, 5, .12, .03], [16, 6.7, 8.4, -.76, .05], [20, 9.7, 14.4, -1.62, .02], [23.6, 9.76, 20.06, -2.09, 0], [26.4, 9.76, 20.06, -2.09, 0],
    [31.5, 3.6, 27.6, -2.72, .02], [36.2, -5, 28.2, -3.2, .02], [40.4, -12.08, 24.33, -3.70, 0], [43.2, -12.08, 24.33, -3.70, 0], [46.4, -16.4, 20.6, -4.12, 0], [49.4, -17.68, 15.77, -4.62, 0], [52.2, -17.68, 15.77, -4.62, 0],
    [56.5, -17.2, 8.2, -5.0, 0], [61, -14.6, 1.6, -5.52, 0], [66, -14.3, 1.3, -5.56, 0]],
};
