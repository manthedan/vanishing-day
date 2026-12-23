// How this world is printed. There are no brush dabs here: flat colours with grain in them, soft wiped edges, and lines of ink that keep their width on the paper however near you come.
const n3 = (c) => `vec3(${c.map((v) => v.toFixed(4)).join(', ')})`;
export const STONE = [14.5, 56.5], CLEAR = 3.2;

// Shared sums. P is the visitor's eye before the picture was squeezed flat for the wall; everything is worked out in the deep world and squeezed last.
const own = (S) => `
uniform vec4 uWind;                // strength, how far the wind has blown (m), 1 = awake, seconds since it woke
const vec3 PAPER = ${n3(S.paper)}, LIGHT = ${n3(S.light)}, DARK = ${n3(S.dark)}, INK = vec3(.235, .295, .40), SHEET = vec3(.955, .885, .745);
const float LINE = 1. / 1219.;     // one pixel of the print, as an angle
vec3 deepEye() { return E + (uP - E) * uT / (1. - uP.z * (1. - uT) / ZC); }
float shift(vec3 P, vec3 X) { return distance(P, E) / max(distance(X, E), .01) * (uMode == 0 ? smoothstep(0., .6, uP.z / uK) : 1.); }     // until you stand where he stood, everything keeps the colours he gave it
vec3 squash(vec3 X) { return E + (X - E) * flatten(X.z); }
vec4 stand(vec3 X) { return proj(toView(squash(X))); }
bool gone(vec3 X) { return cut(squash(X)) || (uMode == 0 && X.z < ZC); }
float stepIn(vec3 P) { return uMode > 0 ? 1. : smoothstep(.5, .95, P.z / ZC); }       // the crown keeps the shape he drew until the visitor is about to step over the frame
vec2 onSheet(vec3 X) { vec3 v = X - E; return vec2(v.x / v.z * F + 800., HOR - v.y / v.z * F); }
float outside(vec3 X) { if (X.z < ZC) return 1.; vec2 q = onSheet(X); return smoothstep(0., 60., max(max(-q.x, q.x - IMG.x), max(-q.y, q.y - IMG.y))); }
float pixel() { return 2. / (uFoc.y * uRes.y); }
// the ground plan repeats: mirrored to the sides and behind, and on for ever towards Fuji
vec2 fold(vec2 p) {
  if (p.y < -56.) p.y = -112. - p.y; if (p.y > 136.) { float n = ceil((p.y - 136.) / 64.); p += vec2(21.25, -64.) * n; }
  float x = mod(p.x + 90., 384.); p.x = (x > 192. ? 384. - x : x) - 90.; return (p + vec2(90., 56.)) / 192.;
}
float wave(vec2 p) { float a = .5 + .5 * sin(dot(p, vec2(.42, .17)) - uWind.y * .42 + 2.6 * vnoise(p * .12)); return a * a; }
float bendAt(vec2 p) { return uWind.x * (.22 + .78 * wave(p)) + uWind.x * .10 * sin(dot(p, vec2(2.3, 1.7)) + uWind.y * 1.9); }
vec3 treeSway(vec3 X) { float h = max(X.y - .5, 0.) / 6.; return vec3(1., -.12, .25) * (h * h * (.16 * bendAt(vec2(-1.6, 7.6)) + uWind.x * (.05 * sin(uWind.y * .8 + X.x) + .018 * sin(uWind.y * 3.1 + X.x * 3. + X.y * 2.)))); }
`;
const wall = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`;
const solidAlpha = `float edge(float a) { float w = max(fwidth(a) * .7, .05); return smoothstep(.45 - w, .45 + w, a); }`;

// ---------- paper, sky and ground ----------
export const background = (D, def, sh) => { const S = def.S, head = sh.common(D, def.terrain) + own(S); return [head + wall, head + sh.rays + `
float depthOf(float z) { const float n = ${sh.NEAR}, f = ${sh.FAR}.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }
uniform sampler2D uAtlas, uGround, uExtra; out vec4 o;               // the healed print, the ground plan, paper grain
const vec3 SKY[32] = vec3[32](${S.sky.map(n3).join(',')});
const vec2 STONE = vec2(${STONE.map((v) => v.toFixed(2))});
vec3 grainDir(vec3 d) {                                               // the paper itself, seen in every direction without a seam
  vec3 w = pow(abs(d), vec3(6.)); w /= w.x + w.y + w.z; const float s = 5.44; float l = max(log2(pixel() * s * 512.), 0.); vec3 c = vec3(0);
  if (w.z > .02) c += w.z * textureLod(uExtra, d.xy / abs(d.z) * s, l).rgb; if (w.x > .02) c += w.x * textureLod(uExtra, d.zy / abs(d.x) * s + .37, l).rgb; if (w.y > .02) c += w.y * textureLod(uExtra, d.xz / abs(d.y) * s + .71, l).rgb; return c - .5;
}
float bump(float x) { return exp(-x * x); }
vec3 heaven(vec3 d, vec3 P, float px) {
  float flat_ = max(length(d.xz), 1e-4), cz = d.z / flat_, v = d.y / (flat_ * .5 * (cz + .78 + sqrt((cz - .78) * (cz - .78) + .004))), az = atan(d.x, d.z), row = HOR - v * F * mix(1., .62, smoothstep(.55, 1.5, abs(az)));
  float i = clamp((row - 4.) / 496. * 31., 0., 30.999); vec3 c = mix(SKY[int(i)], SKY[int(i) + 1], fract(i)), bare = SKY[14] * 1.015; float up = max(-row, 0.), am = abs(az);
  c = mix(c, SKY[2], .5 * smoothstep(0., 40., up)); c = mix(c, bare, smoothstep(-25., 270., up)); c = mix(c, bare, .55 * smoothstep(190., 60., row) * smoothstep(.55, 1.4, am)); vec3 g = grainDir(d);
  float band = smoothstep(190., 20., row) * (1. - smoothstep(40., 270., up));                     // the wiped band at the top: the wood of the block shows in it
  c *= 1. + band * .5 * (.17 * (vnoise(vec2(am * 3.1, row * .23)) - .5) + .13 * (vnoise(vec2(am * 7.3 + 9., row * .55)) - .5) + .06 * (vnoise(vec2(am * 19., row * 1.1)) - .5)) * step(-row, 1400.);
  { vec2 q = d.xz / (1. + max(d.y, 0.)) - vec2(.07, .10); float r = length(q * vec2(1., .42)) + .035 * vnoise(q * 5.) + .012 * vnoise(q * 17.), f = r * 46., wt = vnoise(vec2(floor(f) * 3.7, atan(q.x, q.y) * 1.3)); f = abs(fract(f) - .5) * 2.; c *= 1. - (.02 + .07 * wt) * smoothstep(.80 - .35 * wt, 1., f) * smoothstep(.55, .85, d.y / length(d)); }   // straight up, the grain of the cherry wood
  c *= 1. + g.r * .13 + g.b * .05;
  float e = px * F, side = 1.;                                        // low hills to the left and behind, a strip of the bay with sails to the right
  float far = 50. * bump((az + 1.62) / .42) + 30. * bump((az + 1.12) / .20) + 40. * bump((az + 2.35) / .34) + 5. * vnoise(vec2(az * 26., 1.)) + 2. * vnoise(vec2(az * 90., 2.)) - 9., yy = HOR - row;
  c = mix(c, mix(vec3(.62, .74, .70), vec3(.36, .53, .58), smoothstep(.1, 1., yy / max(far, 1.))) * (1. + g.b * .35), smoothstep(-e, e, far - yy) * smoothstep(-2., 6., yy) * .9);
  float near = 31. * bump((az - 1.12) / .13) + 21. * bump((az - 1.33) / .16) + 3. * vnoise(vec2(az * 60., 5.)) + 1.5 * vnoise(vec2(az * 170., 6.)) - 5.;
  c = mix(c, mix(vec3(.30, .47, .57), vec3(.13, .29, .45), smoothstep(-.1, .9, yy / max(near, 1.))) * (1. + g.b * .5), smoothstep(-e, e, near - yy) * smoothstep(-1.5, 1.5, yy));
  float bay = smoothstep(1.55, 1.8, az) + (1. - smoothstep(-3.1, -2.75, az)); c = mix(c, mix(vec3(.24, .43, .55), PAPER, smoothstep(1., -26., yy)), bay * smoothstep(e, -e, yy) * .92 * (1. + g.b * .5));
  for (int k = 0; k < 6; k++) {
    float a = 1.95 + float(k) * .21 + .08 * sin(float(k) * 5.), S = 1.5 + .7 * sin(float(k) * 2.7); vec2 q = vec2((az - a) * F, yy + 1. + float(k % 3)) / S; float b = e / S;       // a square sail that bellies, on a hull with a raised stern
    float w = 5.2 - .10 * q.y + .9 * sin(q.y * .24), s = max(abs(q.x + .5 * sin(q.y * .2)) - w, max(2.4 - q.y, q.y - 17.)); c = mix(c, mix(SHEET, INK, smoothstep(-.9 - b, -.45, s)), smoothstep(b, -b, s) * .95);
    float hull = max(abs(q.x) - 8.5 - .5 * q.y, max(abs(q.y - .012 * q.x * q.x) - 1.1, q.y - 4.)); c = mix(c, INK, smoothstep(b, -b, hull) * .95);
  }
  vec2 q = vec2(d.x / d.z * F + 800., HOR - d.y / d.z * F);           // his own sky, always in the same direction, so Fuji never comes nearer
  if (d.z > .1) { float w = smoothstep(4., 150., min(q.x, IMG.x - q.x)) * smoothstep(-2., 14., q.y); if (w > 0.) c = mix(c, textureLod(uAtlas, clamp(q / IMG, .001, .999), log2(max(px * F * float(textureSize(uAtlas, 0).x) / 1600., 1.))).rgb, w); }
  return c;
}
void main() {
  vec3 d = normalize(ray()), P = deepEye(); float px = pixel(); if (uMode == 0) { vec3 Q = uP + d * ((ZC - uP.z) / d.z); d = normalize(Q - P); }
  float dep = 1.; vec3 c;
  if (d.y > -.0045) c = heaven(d, P, px);
  else {
    float flat_ = length(d.xz), slope = -d.y, k = (P.y - ${def.DYKE}) / slope, end = P.y / slope, sd; vec2 dh = d.xz / max(flat_, 1e-4);
    float r = k, H = max(P.y - ${def.DYKE}, .2), awake = 0.; vec3 X = P + d * k; vec2 C = X.xz - STONE;
    vec2 gx, gy; float along, across;
    #define FOOT(k) along = min(k * k * px / P.y, 12.); across = k * px; gx = dh * along / 192.; gy = vec2(dh.y, -dh.x) * across / 192.;
    FOOT(k) vec3 m = textureGrad(uGround, fold(X.xz), gx, gy).rgb; sd = m.r * 8. - 4.;
    #define CLEARING { float cl = length(X.xz - STONE) - ${CLEAR.toFixed(1)} - .25 * sin(atan(X.x - STONE.x, X.z - STONE.y) * 3.) ; if (cl < 4.) sd = min(sd, mix(4., cl, smoothstep(.15, .4, shift(P, X)))); }
    CLEARING
    if (sd > 0. && k < 120.) {                                        // down the bank to the marsh
      for (int i = 0; i < 18; i++) {
        float h = ${def.DYKE} * (1. - smoothstep(0., ${def.BANK}, sd)), gap = X.y - h; if (gap < .004) break;
        k += sd > ${def.BANK} ? (sd - ${def.BANK} + .02) / flat_ : gap / (slope + .56 * flat_); if (k > end) { k = end; X = P + d * k; break; }
        X = P + d * k; FOOT(k) m = textureGrad(uGround, fold(X.xz), gx, gy).rgb; sd = m.r * 8. - 4.; CLEARING
      }
      FOOT(k) m = textureGrad(uGround, fold(X.xz), gx, gy).rgb; sd = m.r * 8. - 4.; CLEARING
    } else if (sd > 0.) { k = end; X = P + d * k; }
    float mv = shift(P, X), e = max(.22, along * .7); vec2 grad = vec2(0);
    { vec3 X0 = X; float s0 = sd, s[4]; vec2 of[4] = vec2[4](vec2(e, 0.), vec2(-e, 0.), vec2(0., e), vec2(0., -e)); for (int i = 0; i < 4; i++) { X.xz = X0.xz + of[i]; sd = textureGrad(uGround, fold(X.xz), gx, gy).r * 8. - 4.; CLEARING s[i] = sd; } grad = vec2(s[0] - s[1], s[2] - s[3]) / (2. * e); X = X0; sd = s0; }
    float face = dot(grad, dh), view = smoothstep(.05, .32, max(mv, outside(X)));
    // grain lies on the ground near by, and in the paper far away
    float oct = log2(max(k, 1.) * .5), oi = floor(oct), of_ = smoothstep(.3, .7, oct - oi); vec2 guv = X.xz * .8; vec3 gw = mix(textureGrad(uExtra, guv * exp2(-oi), gx * 154. * exp2(-oi), gy * 154. * exp2(-oi)).rgb, textureGrad(uExtra, guv * exp2(-oi - 1.), gx * 77. * exp2(-oi), gy * 77. * exp2(-oi)).rgb, of_) - .5;
    vec3 g = mix(gw, grainDir(d), smoothstep(8., 26., k));
    float land = m.g, tone = m.b; float soft = smoothstep(-.02, 1.05, sd + g.b * .7);
    float tv = face > 0. ? mix(1., .30, smoothstep(.2, 3.8, sd)) : mix(.0, .30, smoothstep(.4, 3.8, sd)); tone = mix(tone, clamp(mix(tone, tv, .62), 0., 1.), view);
    land *= mix(1., mix(soft, 1., smoothstep(-.25, .35, face)), view); land = clamp(land + g.b * 2.6 * land * (1. - land), 0., 1.); tone = clamp(tone + g.b * .55 * tone + g.g * .16, 0., 1.1);
    c = PAPER * (1. + .05 * (1. - land)) + land * (LIGHT - PAPER) + land * tone * (DARK - LIGHT);
    float dist = distance(X, P), per = sqrt(pow(face * (r * r + H * H) / H, 2.) + pow(length(grad - dh * face) * r, 2.) + 1e-6), wide = LINE * mix(2.7, 1.5, smoothstep(12., 60., k)) * (.75 + .5 * vnoise(X.xz * 1.7)), a = sd / per; wide = max(wide, 1.15 * px);
    float edge = smoothstep(-.6 * px, .6 * px, sd / per) * (1. - smoothstep(wide - .6 * px, wide + .6 * px, a)) * smoothstep(.10, .32, face * (r * r + H * H) / H / per) * step(sd, 3.5);
    if (sd < 0.) c = PAPER * 1.045; c = mix(c, INK, edge * .93 * (1. - smoothstep(70., 130., k)));
    c *= 1. + g.r * .12 + g.g * .05;
    float z = X.z, wz = smoothstep(60., 110., z), keep = 1. - smoothstep(mix(.004, .035, wz), mix(.022, .11, wz), mv); vec2 q = onSheet(X);
    if (keep > 0. && z > ZC - .1) { vec2 t = q / IMG; float in_ = smoothstep(-1., 5., min(min(q.x, IMG.x - q.x), min(q.y, IMG.y - q.y))); c = mix(c, textureLod(uAtlas, clamp(t, .001, .999), log2(max(px * F * float(textureSize(uAtlas, 0).x) / 1600., 1.))).rgb, keep * in_); }
    float fog = smoothstep(80., 210., k); if (fog > 0.) c = mix(c, heaven(d, P, px), fog);
    vec3 v = squash(X) - uP; dep = depthOf(dot(v, uFw)); if (k > 300.) dep = 1.;
  }
  gl_FragDepth = dep; o = vec4(c, 1.);
}`]; };

export const programs = (D, def, sh) => {
  const S = def.S, head = sh.common(D, def.terrain) + own(S);
  // ---------- reeds: a blade is a bent ribbon with a line of ink along its edge ----------
  const blade = `
out float vA, vB, vL; out vec3 vC, vK; out float vG;
void blade(vec3 root, vec2 mid, vec2 tip, vec2 ax, float body, vec3 P, float g, vec3 tint, float dark) {
  int i = gl_VertexID >> 1; float s = float(i) / float(uSeg), side = float(gl_VertexID & 1), len = length(tip);
  float b = bendAt(root.xz) * (.8 + .4 * hashOf); vec2 to = root.xz - P.xz; float dd = length(to), part = 1. - smoothstep(.25, 1.15, dd);
  vec3 p1 = vec3(ax.x * mid.x, mid.y, ax.y * mid.x), p2 = vec3(ax.x * tip.x, tip.y, ax.y * tip.x); p1 = 2. * p1 - p2 * .5;
  vec3 w = vec3(b * len * .62, -b * b * len * .30, b * len * .12) + vec3(to.x, -.25, to.y) / max(dd, .1) * part * len * .75; p2 += w; p1 += w * vec3(.32, .1, .32);
  p1 *= g; p2 *= g; vec3 X = root + 2. * s * (1. - s) * p1 + s * s * p2, T = 2. * (1. - 2. * s) * p1 + 2. * s * p2, V = X - P; float dist = length(V), px = pixel() * dist;
  vec3 N = normalize(cross(T + vec3(1e-4), V)); float want = LINE * mix(1., .55, smoothstep(5., 45., dist)) * dist, lw = max(want, .5 * px) * (1.15 - .75 * s * s), bw = body * len * g * sin(3.1416 * pow(clamp(s * .94 + .03, 0., 1.), .62)) ;
  float a = side < .5 ? -lw - px : max(bw, 0.) + lw + px; X += N * a; vA = a / px; vB = bw / px; vL = lw / px; vG = mix(1., min(1., want / (.5 * px)), step(vB, 1.)); vC = tint; vK = mix(vec3(.335, .395, .415), vec3(.265, .325, .375), dark) * mix(1., .93, smoothstep(8., 2., dist));
  gl_Position = g < .03 || gone(root) ? vec4(2., 2., 2., 1.) : stand(X);
}`;
  const bladeInk = head + `
in float vA, vB, vL; in vec3 vC, vK; in float vG; out vec4 o;
void main() {
  float line = clamp(.5 + vL - abs(vA), 0., 1.), other = clamp(.5 + vL * .55 - abs(vA - vB), 0., 1.) * step(2.5, vB), body = clamp(vA + .5, 0., 1.) * clamp(vB - vA + .5, 0., 1.) * smoothstep(.8, 2.2, vB), ink = max(line, other), a = max(ink, body) * vG;
  if (a < .08) discard; o = vec4(mix(vC, vK, ink / max(max(ink, body), .01)), a);
}`;
  const cardHead = `
vec3 towards(vec3 X, vec3 P, float mv) { vec3 v = normalize(X - P); return normalize(mix(vec3(0., 0., 1.), v, smoothstep(.01, .35, mv))); }`;
  return {
    traced: [head + `layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; uniform int uSeg; uniform sampler2D uGround; float hashOf;` + blade + `
void main() {                                                         // the reeds he drew, each standing where its foot met the ground
  hashOf = hash3(ivec3(gl_InstanceID, 1, 2)).x; vec3 P = deepEye(); float mv = shift(P, a0.xyz), wz = smoothstep(60., 110., a0.z), h2 = hash3(ivec3(gl_InstanceID, 5, 2)).y;
  float lo = mix(.003, .03, wz), hi = mix(.016, .10, wz), g = smoothstep(0., .25, (mv - lo) / (hi - lo) - .75 * h2) * (1. - smoothstep(.45, .50, mv + .2 * h2)); vec3 m = textureLod(uGround, fold(a0.xz), 0.).rgb;
  blade(a0.xyz, a1.xy, a1.zw, vec2(1., 0.), .05 * smoothstep(.1, .3, mv), P, g, mix(LIGHT, DARK, clamp(m.b * .7 + .3 * hashOf, 0., 1.)), .3);
}`, bladeInk],
    sown: [head + `uniform int uSeg, uN; uniform float uCell, uSpan; uniform int uLevel; uniform sampler2D uGround, uTab; float hashOf;` + blade + `
void main() {                                                         // and more of them, everywhere he did not look
  gl_Position = vec4(2., 2., 2., 1.); vec3 P = deepEye(); ivec2 id = ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2 + ivec2(floor(P.xz / uCell)); vec3 h = hash3(ivec3(id, uLevel)), k = hash3(ivec3(id, uLevel + 40));
  vec2 at = (vec2(id) + h.xy) * uCell, to = at - P.xz; float d = length(to), g = 1. - smoothstep(.66, 1., d / uSpan + (h.z - .5) * .3); if (g < .03) return;
  vec3 vw = vec3(dot(vec3(to.x, 0., to.y), uR), 0., dot(vec3(to.x, -1.2, to.y), uFw)); if (d > 3. && vw.z < -1.5) return; if (d > 4. && abs(vw.x) > (vw.z + 2.) / uFoc.x * 1.25 + 2.) return;
  vec3 m = textureLod(uGround, fold(at), 0.).rgb; float sd = m.r * 8. - 4., cl = length(at - vec2(${STONE.map((v) => v.toFixed(2))})) - ${CLEAR.toFixed(1)}; sd = min(sd, cl);
  float bed = smoothstep(.12, .75, m.g) * smoothstep(.05, .45, sd + (k.x - .5) * .3); if (k.y > bed * (.42 + .58 * smoothstep(.2, .55, vnoise(at * vec2(.32, .55) + 3.)))) return;
  float y = ${def.DYKE} * (1. - smoothstep(0., ${def.BANK}, sd)); vec3 X = vec3(at.x, y, at.y); float mv = shift(P, X), see = max(outside(X), smoothstep(.12 + .1 * k.z, .30 + .16 * k.z, mv)); if (see < .02) return; g *= see;
  vec4 f = texelFetch(uTab, ivec2(int(h.z * 127.99), 0), 0); hashOf = k.x; float len = mix(.55, 1.5, k.z * k.z * .7 + .3 * k.x) * mix(.55, 1., smoothstep(.2, 1.6, sd)) * mix(.8, 1.12, vnoise(at * .23)) * (1. + .9 * smoothstep(35., 110., d)); float phi = (k.x - .5) * 1.9; if (k.y * 7. - floor(k.y * 7.) < .16) phi += 3.1416;
  float dk = clamp(m.b * .75 + (h.x - .5) * .7, 0., 1.);
  blade(X, vec2(f.x, f.y) * len, vec2(f.z, 1.) * len, vec2(cos(phi), sin(phi)), mix(.034, .058, h.y) * (1. - smoothstep(9., 26., d)), P, g, mix(LIGHT * mix(vec3(1.), vec3(1.06, 1.02, .9), step(.8, h.x)), DARK, dk), dk);
}`, bladeInk],
    // ---------- cut-outs: people, bushes, tufts of leaves, and what is in the air before the wind wakes ----------
    cards: [head + cardHead + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3;   // place, kind | half width, half height, phase, turned | picture rect | seen between these shifts: in from, in to, out from, out to
out vec2 vUV; out float vG; flat out vec4 vR; flat out vec2 vW; out vec2 vQ;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 X = a0.xyz, P = deepEye(); float kind = a0.w, mv = shift(P, X), flip = 1.; vec3 v = towards(X, P, mv);
  float g = smoothstep(a3.x, a3.y + 1e-4, mv) * (1. - smoothstep(a3.z, a3.w, mv)); if (kind > 1.5 && kind < 2.5) g = a3.x > 0. ? g * stepIn(P) : mix(1., g, stepIn(P)); vec3 r, u = vec3(0., 1., 0.);
  if (kind < 1.5 || kind > 3.5) v = normalize(vec3(v.x, 0., v.z)); r = normalize(vec3(v.z, 0., -v.x)); if (kind > 1.5 && kind < 3.5) u = cross(v, r);
  vec2 off = q * a1.xy; vec3 more = vec3(0);
  if (kind < 1.5) { float c = v.z; flip = c > 0. ? smoothstep(0., .13, c) : -smoothstep(0., .13, -c); off.x *= flip; off.x += (q.y + 1.) * a1.y * uWind.x * (.022 * sin(uWind.y * .6 + a1.z) + .010 * sin(uWind.y * 1.7 + a1.z * 3.)) * sign(flip); }
  else if (kind < 2.5) { more = treeSway(X); float w = uWind.x * (.10 * sin(uWind.y * 1.3 + a1.z) + .06 * sin(uWind.y * 3.7 + a1.z * 2.)); off = mat2(cos(w), sin(w), -sin(w), cos(w)) * off; }
  else if (kind < 3.5) { g *= 1. - smoothstep(.0, .35, uWind.w); }
  else if (kind < 4.5) { off.x += (q.y + 1.) * a1.y * bendAt(X.xz) * .12 * (dot(r, vec3(1., 0., 0.))); }
  vec3 W = X + r * off.x + u * off.y + more; gl_Position = g < .01 || gone(X) ? vec4(2., 2., 2., 1.) : stand(W);
  vec2 t = vec2(q.x, -q.y) * .5 + .5; vUV = mix(a2.xy, a2.zw, t); vG = g; vR = a2; vW = vec2(kind < 1.5 ? uWind.x * smoothstep(.02, .1, mv) : 0., a1.z); vQ = q;
}`, head + solidAlpha + `
uniform sampler2D uSprites; in vec2 vUV; in float vG; flat in vec4 vR; flat in vec2 vW; in vec2 vQ; out vec4 o;
void main() {
  vec2 t = vUV; if (vW.x > 0.) { float k = smoothstep(.1, 1., vQ.x) * smoothstep(-.9, -.1, vQ.y); t += vW.x * k * vec2(.0011, .0016) * vec2(sin(vQ.y * 13. + uWind.y * 2.6 + vW.y), sin(vQ.x * 11. - uWind.y * 3.3 + vW.y)); }
  vec4 c = texture(uSprites, clamp(t, vR.xy, vR.zw)); float a = edge(c.a) * vG; if (a < .08) discard; o = vec4(c.rgb, a);
}`],
    limbs: [head + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; out vec2 vUV; out float vG;     // place, half width | direction, side | picture, shown from this shift
void main() {
  vec3 P = deepEye(), X = a0.xyz, N = normalize(cross(a1.xyz, X - P)); float mv = shift(P, X); vG = a2.z > 0. ? smoothstep(a2.z, a2.z + .15, mv) * stepIn(P) : 1.;
  gl_Position = vG < .02 || gone(X) ? vec4(2., 2., 2., 1.) : stand(X + N * a0.w * a1.w + treeSway(X)); vUV = a2.xy;
}`, head + solidAlpha + `uniform sampler2D uSprites; in vec2 vUV; in float vG; out vec4 o; void main() { vec4 c = texture(uSprites, vUV); float a = edge(c.a) * vG; if (a < .08) discard; o = vec4(c.rgb, a); }`],
    // ---------- the little shrine and the milestone: flat faces with inked edges ----------
    built: [head + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; out vec4 vF; out vec3 vC; out float vG, vN; flat out float vL;
void main() { vec3 P = deepEye(); float mv = shift(P, a3.xyz); vG = smoothstep(a3.w, a3.w + .025, mv); vF = a1; vC = a2.rgb; vN = a2.w; vec3 X = a0.xyz; vL = distance(X, P); gl_Position = vG < .02 || gone(X) ? vec4(2., 2., 2., 1.) : stand(X); }`, head + `
uniform sampler2D uExtra, uSprites; in vec4 vF; in vec3 vC; in float vG, vN; flat in float vL; out vec4 o;
void main() {
  vec2 f = vF.xy, s = vF.zw, w = fwidth(f) + 1e-5; vec2 e = min(f, s - f) / w; float px = pixel(), line = LINE * 1.35 / px * (.8 + .5 * vnoise(f * 9. + s * 31.)), ink = 1. - smoothstep(line - .5, line + .5, min(e.x, e.y)); vec3 g = texture(uExtra, f * 1.9 + s).rgb - .5;
  vec3 c = vC * (1. + g.b * .24 + g.r * .10);
  if (vN > .5) {                                                      // the name of the place, from his own title: Suruga, Ejiri
    vec2 q = vec2((f.x / s.x - .5) / .40 + .5, (1. - f.y / s.y - .045) / .45); if (q.y > 0. && q.y < 1. && q.x > 0. && q.x < 1.) ink = max(ink, smoothstep(.3, .7, texture(uSprites, mix(vec2(${S.glyph.slice(0, 2)}), vec2(${S.glyph.slice(2)}), q)).a) * .9);
  }
  if (vG < .05) discard; o = vec4(mix(c, INK * .9, ink), vG);
}`],
    // ---------- sheets of paper in the air ----------
    sheets: [head + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; out vec2 vQ; out vec3 vN, vX; flat out vec4 vI;       // place, size | turn | bend, twist, picture (or -1), here
vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 leaf(vec2 p) { float a = p.x * .8 + p.y * .6, b = p.x * -.55 + p.y * .85; return vec3(p.x, p.y, a2.x * (a * a - .35) + a2.y * a * b + a2.x * .35 * sin(b * 4. + a2.y * 5.)); }
void main() {
  int c = gl_VertexID / 6, i = gl_VertexID % 6; vec2 p = (vec2(c % 8, c / 8) + vec2(i == 1 || i == 3 || i == 4, i == 2 || i == 3 || i == 5)) / vec2(8., 4.) * 2. - 1.; vQ = p; p *= vec2(1., a2.z < 0. ? .72 : .672); const float h = .05;
  vec3 a = leaf(p), n = normalize(cross(leaf(p + vec2(h, 0.)) - a, leaf(p + vec2(0., h)) - a)), X = a0.xyz + turn(a1, a) * a0.w; vN = turn(a1, n); vX = X; vI = a2; gl_Position = a2.w < .02 || gone(a0.xyz) ? vec4(2., 2., 2., 1.) : stand(X);
}`, head + `
uniform sampler2D uExtra, uExtra4; in vec2 vQ; in vec3 vN, vX; flat in vec4 vI; out vec4 o;
void main() {
  vec3 P = deepEye(), n = normalize(vN), v = normalize(vX - P); bool back = dot(n, v) < 0.; if (!back) n = -n; vec2 e = (1. - abs(vQ)) / (fwidth(vQ) + 1e-5); float px = pixel(), d = distance(vX, P), line = max(LINE * mix(1.35, .8, smoothstep(10., 60., d)), min(.0115 / d, .0036) * (.62 + .7 * smoothstep(-1., 1., sin(vQ.x * 2.3 + vI.x * 9.) + .6 * sin(vQ.y * 2.9 + vI.y * 7.)))) / px, ink = 1. - smoothstep(line - .5, line + .5, min(e.x, e.y));
  float lit = dot(n, normalize(vec3(-.45, .8, -.4))); vec3 g = texture(uExtra, vQ * .6 + vI.x).rgb - .5, c = SHEET * (1. + g.r * .10); c = mix(c, vec3(.80, .80, .70), smoothstep(.06, .0, lit) * .55);
  if (vI.z > -.5 && !back) { float k = vI.z; vec2 t = vec2(vQ.x, -vQ.y) * .5 + .5; vec2 b = (t - .5) * 1.075 + .5; vec2 fw = fwidth(b) + 1e-5, in_ = clamp(b / fw + .5, 0., 1.) * clamp((1. - b) / fw + .5, 0., 1.); vec2 uv = (clamp(b, .004, .996) + vec2(mod(k, 4.), floor(k / 4.))) / vec2(4., 2.); vec2 dx = dFdx(t), dy = dFdy(t); vec3 pic = textureGrad(uExtra4, uv, dx / vec2(4., 2.), dy / vec2(4., 2.)).rgb; c = mix(c, pic, in_.x * in_.y); }
  if (vI.w < .05) discard; o = vec4(mix(c, INK, ink * .95), min(vI.w, 1.));
}`],
    // ---------- leaves going by ----------
    leaves: [head + `
uniform vec4 uLeaf[18]; out vec2 vUV; out float vG;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 h = hash3(ivec3(gl_InstanceID, 11, 3)), k = hash3(ivec3(gl_InstanceID, 12, 3)), P = deepEye(), B = vec3(26., 6.5, 26.);
  vec3 X = h * B + vec3(1., 0., .2) * uWind.y * (.8 + .5 * k.x) * 1.5 + vec3(0., .7 * sin(uWind.y * .5 + k.y * 6.3), .8 * sin(uWind.y * .3 + k.z * 6.3)); vec3 c = vec3(P.x, 3.6, P.z + 3.); X = mod(X - c + B * .5, B) + c - B * .5;
  vec3 ed = min(X - c + B * .5, c + B * .5 - X); float d = distance(X, P); vG = smoothstep(0., 1.5, min(ed.x, ed.z)) * smoothstep(0., .5, ed.y) * smoothstep(1., 3.5, uWind.w); float near = smoothstep(1.2, 2.6, d); if (k.y > .35 + .65 * exp(-dot(X.xz - vec2(0., 8.), X.xz - vec2(0., 8.)) / 700.)) vG = 0.;
  float a = uWind.y * (1.2 + k.z * 2.) + k.x * 6.3, b = uWind.y * .9 + h.y * 6.3; vec3 v = normalize(X - P), r = normalize(vec3(v.z, 0., -v.x)), u = cross(v, r); vec2 o = q * near * vec2(.040, .028) * (.7 + .7 * k.x); o.x *= .35 + .65 * abs(cos(b)); o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o;
  vec4 R = uLeaf[gl_InstanceID % 18]; vUV = mix(R.xy, R.zw, q * .5 + .5); gl_Position = vG < .02 || gone(X) ? vec4(2., 2., 2., 1.) : stand(X + r * o.x + u * o.y);
}`, head + solidAlpha + `uniform sampler2D uSprites; in vec2 vUV; in float vG; out vec4 o; void main() { vec4 c = texture(uSprites, vUV); float a = edge(c.a) * vG; if (a < .08) discard; o = vec4(c.rgb, a); }`],
    // ---------- the hat that never lands ----------
    hat: [head + `
uniform vec4 uHat, uHatQ; out vec3 vL, vX; out vec3 vN; vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main() { int i = gl_VertexID / 3, c = gl_VertexID % 3; float a = float(i + (c == 2 ? 1 : 0)) / 40. * 6.28318; vec3 p = c == 0 ? vec3(0., .19, 0.) : vec3(cos(a) * .30, 0., sin(a) * .30); vL = p; vec3 n = normalize(vec3(cos(a), 1.5, sin(a))); vN = turn(uHatQ, n); vec3 X = uHat.xyz + turn(uHatQ, p); vX = X; gl_Position = uHat.w < .02 || gone(uHat.xyz) ? vec4(2., 2., 2., 1.) : stand(X); }`, head + `
uniform vec4 uHat; uniform sampler2D uExtra; in vec3 vL, vX, vN; out vec4 o;
void main() {
  float r = length(vL.xz) / .30, a = atan(vL.z, vL.x) / 6.28318 * 22.; vec3 P = deepEye(); bool in_ = dot(vN, vX - P) > 0.; float d = distance(vX, P), px = pixel() * d, line = max(LINE * 1.2 * d, .5 * px);
  float w = abs(fract(a) - .5) * 2., far = clamp(.016 / px, 0., 1.), ink = max(1. - smoothstep(line - px * .5, line + px * .5, (1. - r) * .32), smoothstep(1. - .22 / max(r, .3), 1., w) * .55 * smoothstep(.25, .8, r) * far);
  vec3 g = texture(uExtra, vL.xz * 2.).rgb - .5, hot = vec3(.905, .58, .40), pale = vec3(.955, .83, .66), c = mix(hot, pale, mix(.35, smoothstep(.35, .65, abs(w - .45) * 2.), far * smoothstep(.1, .3, r)) * .8); c = mix(c, c * vec3(.86, .87, .88), in_ ? .8 : 0.) * (1. + g.b * .2); o = vec4(mix(c, INK, ink), uHat.w); if (uHat.w < .05) discard;
}`],
  };
};
