// The shaders of the winter night. The land is a map of heights (uExtra: height, and how surely the painter could see the spot); its colour is a second map (uGround);
// uExtra2 is the picture with the trees taken away, and in its fourth channel the trees themselves.
const MAP = `
uniform sampler2D uExtra, uExtra2, uGround; uniform float uAur;       // uAur: how far the northern lights have come out, 0..1
vec2 mapUv(vec2 p) { return (p - vec2(-512., -400.)) / 1024.; }
float land(vec2 p) { vec2 e = max(abs(p - vec2(0., 112.)) - 510., 0.); float o = e.x + e.y; return textureLod(uExtra, mapUv(p), 0.).r - o * o / (o + 40.); }       // past the edge of the map it falls away
vec3 normal(vec2 p, float e) { return normalize(vec3(land(p - vec2(e, 0.)) - land(p + vec2(e, 0.)), 2. * e, land(p - vec2(0., e)) - land(p + vec2(0., e)))); }
// How far the painter's own paint may lie on the snow at X: all of it seen from his spot, none where he couldn't look or where it would have to be stretched.
float own(vec3 X, vec3 n) {
  if (X.z < ZC + .2) return 0.; vec2 q = onCanvas(X), m = min(q, 1. - q) * IMG; float s = min(m.x, m.y); if (s < 0.) return 0.;
  s = uMode == 0 ? 1. : smoothstep(6., 190., s); s *= smoothstep(.2, .7, textureLod(uExtra, mapUv(X.xz), 0.).g);
  vec3 a = X - E, b = X - uP; float da = length(a), db = length(b); a /= da; b /= db;
  float st = max(-dot(n, b), .01) / max(-dot(n, a), .01), mag = da / (F * 1.5) / (db * 2. / (uFoc.y * uRes.y));
  return s * smoothstep(3.8, 1.7, st) * smoothstep(.2, .06, 1. - dot(a, b)) * smoothstep(9., 4., mag);
}
float breath(vec2 p) { return sin(dot(p, vec2(.019, .012)) + uTime * .21 + 3. * vnoise(p * .012 + 7.)); }       // the light on the snow, as slow as breathing
vec3 shine(vec3 c, vec3 X, vec3 n, float far) {
  c *= 1. + (.014 + .045 * far) * breath(X.xz);
  float w = .55 + .45 * sin(X.x * .021 - uTime * .11 + 2. * vnoise(X.xz * .015)); return c + uAur * w * n.y * n.y * vec3(.004, .085, .050) * (.5 + 1.4 * c.g);
}
`;
const SKYBASE = `
// The sky is endlessly far: once the visitor has left the painter's spot it goes along with them.
vec3 skyBase() { return uMode == 0 ? E : mix(E, uP, smoothstep(4., 22., distance(uP, E))); }
`;
const VARY = 'out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;';

export const programs = (D, def, sh, R) => {
  const C = sh.common(D) + MAP, G = sh.palette(R), FAR_SKY = '780.';

  // ---------- between the strokes ----------
  const bg = [C + 'void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }', C + SKYBASE + sh.rays + `
uniform sampler2D uSky; out vec4 o;
float depthOf(float z) { const float n = .05, f = 900.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }
vec3 skyAt(vec3 d) { vec2 a = vec2(atan(d.x, d.z) / 6.2831853 + .5, (90. - degrees(asin(clamp(d.y, -1., 1.)))) / 96.); return textureLod(uSky, vec2(a.x, clamp(a.y, .004, .99) * .5), 0.).rgb; }
vec3 snow(vec3 X, vec3 d, float k) {
  vec3 n = normal(X.xz, clamp(k * .02, .7, 4.)); float w = own(X, n); vec3 c = textureLod(uGround, mapUv(X.xz), 0.).rgb * (.94 + .12 * vnoise(X.xz * .23));
  if (w > 0.) { float da = distance(X, E), lod = log2(max(k * 2. / (uFoc.y * uRes.y) / (da / (F * 1.5)), 1.)); c = mix(c, textureLod(uExtra2, onCanvas(X), lod).rgb, w); }
  return shine(c, X, n, 1. - w);
}
void main() {
  vec3 d = normalize(ray()), c; float k = uMode == 0 ? max((ZC - uP.z) / max(d.z, .001), .1) : .12, k0 = k, near = 1e9, kn = k, pix = 2. / (uFoc.y * uRes.y), ya = 1e3, yb = 1e3, ka = k; bool hit = false; int i = 0;
  if (uMode > 0 || uT > .3) for (; i < 150; i++) {
    vec3 p = uP + d * k; float y = p.y - land(p.xz); if (y < 0.) { hit = true; break; }
    if (yb < ya && yb <= y && yb < .06 * k0) {                                     // passed close over a ridge: look again just there
      float a = ka, b = k0, e = k, fa = ya, fb = yb, fe = y;
      for (int j = 0; j < 7; j++) {
        float s = (b - a) * (fb - fe), t = (b - e) * (fb - fa), m = b - .5 * ((b - a) * s - (b - e) * t) / (abs(s - t) < 1e-7 ? 1e-7 : s - t); if (!(m > a && m < e) || abs(m - b) < .004 * (e - a) || (j & 1) == 1) m = b - a > e - b ? mix(b, a, .4) : mix(b, e, .4);
        vec3 r = uP + d * m; float v = r.y - land(r.xz); if (v < 0.) { hit = true; k = m; k0 = a; break; } if (v < near * m) { near = v / m; kn = m; }
        if (v < fb) { if (m < b) { e = b; fe = fb; } else { a = b; fa = fb; } b = m; fb = v; } else if (m < b) { a = m; fa = v; } else { e = m; fe = v; }
      } if (hit) break; }
    if (y < near * k) { near = y / k; kn = k; } if (k > 700. || (p.y > 156. && d.y > 0.)) break; ka = k0; ya = yb; k0 = k; yb = y; k += max(y * .62, .012 + .042 * k);
  }
  if (!hit && i == 150 && yb < .02 * k) hit = true;
  if (hit) { float a = k0, b = k; for (int i = 0; i < 9; i++) { float m = (a + b) * .5; vec3 p = uP + d * m; if (p.y < land(p.xz)) b = m; else a = m; } k = b; c = snow(uP + d * k, d, k); }
  else { vec3 S = uP + d * ${FAR_SKY} - skyBase(); c = skyAt(normalize(S)); if (near < pix) c = mix(c, snow(uP + d * kn, d, kn), .85 * (1. - max(near, 0.) / pix)); }
  if (uMode == 0) {
    vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB));
    c = mix(textureLod(uExtra2, clamp(q, 0., 1.), uT * 4.).rgb, c, smoothstep(.6, 1., uT));
  }
  gl_FragDepth = hit && (uMode > 0 || uT > .99) ? depthOf(k * dot(d, uFw) * 1.004 + .03 * uK) : 1.; o = vec4(c, 1.);
}`];

  // ---------- snow, laid on stroke by stroke round the visitor ----------
  const lay = [C + G + `
uniform sampler2D uTab; uniform int uN, uLevel; uniform float uCell, uR0, uR1; ${VARY} out float vA;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = vA = 0.;
  ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2;
  vec3 h = hash3(ivec3(id, uLevel)), k = hash3(ivec3(id, uLevel + 40)), e = hash3(ivec3(id, uLevel + 80));
  vec2 xz = (vec2(id) + h.xy) * uCell, to = xz - uP.xz; float d = length(to);
  if (d > uR1 || (uLevel > 0 && d < uR0 * .7) || (uMode == 0 && xz.y < ZC + .15) || cut(vec3(xz.x, 0., xz.y))) return;
  if (d > 1.5 && dot(to / d, uFw.xz) < -.15) return; vec2 mu = abs(mapUv(xz) - .5); if (max(mu.x, mu.y) > .495) return;
  float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (e.x - .5) * uR0 * .12) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (e.x - .5) * uR1 * .06)); if (g < .02) return;
  vec3 X = vec3(xz.x, land(xz), xz.y), n = normal(xz, clamp(d * .03, .7, 6.)), b = X - uP; float dd = length(b); b /= dd; if (dot(n, b) > .03) return;
  g *= 1. - .97 * own(X, n); g *= mix(1., smoothstep(.01, .15, -dot(n, b)), smoothstep(15., 60., dd)); if (g < .03) return;       // none stands up like a hair on a far ridge
  float steep = smoothstep(.12, .34, length(n.xz) / n.y), tw = (vnoise(xz * .045) - .5) * 1.7 + (k.x - .5) * .3, sw = (k.y - .5) * .34 + (vnoise(xz * .02 + 9.) - .5) * .6;
  vec3 level = vec3(cos(tw), 0., sin(tw)), fall = normalize(vec3(n.x, -dot(n.xz, n.xz) / n.y, n.z) + 1e-5); level = normalize(level - n * dot(level, n)); fall = normalize(fall * cos(sw) + cross(n, fall) * sin(sw));
  float turn = .22 + .5 * e.y; vec3 ax = steep > turn ? fall : level, cr = normalize(cross(n, ax)), c = textureLod(uGround, mapUv(xz), 0.).rgb; bool hill = steep > turn;
  float L = .40 * pow(max(dd, 1.6) / 3., .70) * (.65 + .8 * k.z) * (hill ? .95 : 1.5), W = L * mix(.09, .19, e.z), a = .62;
  ivec2 grp = hill ? (c.g > .54 ? G_hatch_light : c.g > .40 ? G_hatch_mid : G_hatch_dark) : (c.g > .27 ? G_snow_blue : G_snow_teal);
  c *= .90 + .20 * vnoise(xz * .31 + 3.) * 1. + (h.z - .5) * .13;
  if (e.x < .13) { c = c * mix(1.10, 1.18, steep * smoothstep(400., 60., dd)) + vec3(.004, .012, .014); W *= .5; a = .55; if (hill) grp = G_hatch_light; }            // a few pale hairs of light
  else if (e.x > .87) { c *= mix(vec3(.80, .90, 1.03), vec3(.66, .84, 1.03), steep); W *= .7; a = .5; }                                                                   // and a few of deeper blue
  float ab = dot(ax, b), cb = dot(cr, b); L /= clamp(sqrt(1. - ab * ab), .4, 1.); W /= clamp(sqrt(max(1. - cb * cb, 0.)), .09, 1.);
  int st = grp.x + int(fract(k.z * 7.31 + e.z) * float(grp.y)); vec4 r = texelFetch(uTab, ivec2(st, 0), 0), m = texelFetch(uTab, ivec2(st, 1), 0);
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 P = X + (ax * q.x * L + cr * q.y * W) * .5 * smoothstep(0., .3, g), v = toView(E + (P - E) * fl); vec3 c0 = toView(E + (X - E) * fl);
  if (c0.z < .12) return; gl_Position = proj(v); vec4 z = proj(vec3(v.xy, max(v.z * .985 - (.05 + .12 * L) * fl, .051))); gl_Position.z = z.z / z.w * gl_Position.w;
  vTint = clamp(shine(c, X, n, 1.) / max(m.rgb, .03), .2, 3.4); vA = a * smoothstep(0., .5, g); vUV = r.xy + (vec2(q.x, k.y < .5 ? q.y : -q.y) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = e.y;
}`, sh.common(D) + `
uniform sampler2D uAtlas; in vec2 vUV, vQ; in vec3 vTint; in float vG, vSeed, vA; out vec4 o;
void main() {
  vec4 t = texture(uAtlas, vUV); vec2 px = vUV * vec2(textureSize(uAtlas, 0)); float mag = clamp(1.4 - length(dFdy(px)) - length(dFdx(px)) * .5, 0., 1.), br = vnoise(vec2(px.y * .9 + vSeed * 40., px.x * .035)) - .5;
  float a = smoothstep(.12, .85, t.a + br * .5 * mag) * smoothstep(1., .55, abs(vQ.x)) * vA; if (a < .01) discard; o = vec4(t.rgb * vTint * (1. + br * .16 * mag), a);
}`];

  // ---------- the painter's own strokes, each in its place ----------
  const strokes = [C + SKYBASE + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec2 vUV, vQ; out float vG, vSeed, vAsp;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float z = a1.y, len = a0.w, wid = a1.x; bool sky = a1.z < 1.5, ice = a1.z > 3.5 && a1.z < 4.5;
  vec3 X = E + vec3((a0.x - IMG.x * .5) / F * z, (HOR - a0.y) / F * z, z), h = hash3(ivec3(gl_InstanceID, 3, 9)); float g = 1., live = smoothstep(0., .9, uT); vec2 slide = vec2(0);
  if (ice) g = 1. - smoothstep(.08, .24, moved(X) + (h.x - .5) * .06); else if (!sky) g = 1. - smoothstep(.02, .06, moved(X) + (h.x - .5) * .015);
  if (uMode > 0 && a1.z > 4.5 && a1.z < 6.5) g *= 1. - smoothstep(.1, .8 + 1.4 * h.y, uP.z - ZC + abs(uP.x));       // they make way for new strokes as soon as you are in
  vec2 dir = vec2(cos(a0.z), -sin(a0.z)), nrm = vec2(dir.y, -dir.x), off = dir * q.x * len * .5 + nrm * q.y * wid * .5; vUV = (a0.xy + vec2(off.x, -off.y)) / IMG;
  if (sky) {
    float fray = clamp((min(a0.y, min(a0.x, IMG.x - a0.x)) - 30. - 220. * h.z) / 60., 0., 1.); float off_ = uMode == 0 ? 0. : smoothstep(1., 14., distance(uP, E)); g *= mix(1., fray, uMode == 0 ? smoothstep(.05, 1.3, uP.z / K) : 1.) * mix(1., smoothstep(9., 34., z - 800. + 10. * (h.z - .5)), off_);
    float ph = fract(uTime * mix(.02, .04, h.y) * uCalm + h.x), k = live * step(.5, a1.w); slide = dir * (ph - .5) * len * .4 * k; g *= mix(1., smoothstep(0., .2, ph) * (1. - smoothstep(.8, 1., ph)), k);
  } else if (uMode > 0) g *= clamp((min(a0.x, IMG.x - a0.x) - 10. - 300. * h.z) / 40., 0., 1.);
  off += slide; float s = flatten(z); vec3 base = sky ? skyBase() : E, Cc = base + (X - E) * s, W = Cc + vec3(off / F * z * s, 0.), v = toView(W), a = toView(Cc);
  gl_Position = proj(v); vec4 ac = proj(vec3(a.xy, a.z * (sky ? 1. : mix(1., ice ? .975 : .97 - .001 * a1.w, uT * s * s)))); if (a.z > .06) gl_Position.z = ac.z / ac.w * gl_Position.w;
  vQ = q; vG = g; vSeed = h.z; vAsp = len / wid; if (g < .01 || (!sky && cut(X)) || (uMode == 0 && z < ZC)) gl_Position = vec4(2, 2, 2, 1);
}`, C + `
uniform sampler2D uPaint; uniform float uSoft; in vec2 vUV, vQ; in float vG, vSeed, vAsp; out vec4 o;
void main() {
  if (vUV.x < .0005 || vUV.x > .9995 || vUV.y < .0005 || vUV.y > .9995) discard; float rim = uMode == 0 ? 1. : smoothstep(.0, .10, min(vUV.x, 1. - vUV.x) - .035 * vnoise(vUV * IMG * vec2(.02, .09)));       // once inside there is no edge of a canvas
  float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.)), ex = (1. - abs(vQ.x)) * vAsp - .55 * br, ey = 1. - abs(vQ.y) - .22 * br2, m = min(ex * 2., ey * 2.), a;
  if (uSoft > .5) a = smoothstep(0., .9, m) * min(vG, 1.) * .9; else { m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.); a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); } a *= rim; if (a < .02) discard;
  vec4 t = texture(uExtra2, vUV); vec3 p = texture(uPaint, vUV).rgb; o = vec4(mix(p, t.rgb, smoothstep(.0, .06, max(t.a, textureLod(uExtra2, vUV, 3.).a))), a);     // without the trees: they stand by themselves
}`];

  // ---------- the rest of the night sky ----------
  const dome = [C + SKYBASE + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in float a2; uniform sampler2D uTab; ${VARY}
void main() {
  vec3 dir = a0.xyz, east = normalize(vec3(dir.z, 0., -dir.x)), north = cross(dir, east); if (north.y < 0.) north = -north; float ph = fract(uTime * mix(.02, .04, fract(a1.w * 7.7)) * uCalm + a1.w);
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., ax = vec2(cos(a0.w), sin(a0.w)) * (cos(a0.w) < 0. ? -1. : 1.), off = ax * (q.x * a1.x * .5 + (ph - .5) * a1.x * .4) + vec2(-ax.y, ax.x) * q.y * a1.y * .5;
  vG = smoothstep(0., .25, ph) * (1. - smoothstep(.75, 1., ph)); float s = uMode == 0 ? flatten(max(dir.z * ${FAR_SKY}, .1)) : 1.; vec3 Cc = skyBase() + dir * ${FAR_SKY} * s, a = toView(Cc);
  gl_Position = proj(toView(Cc + (east * off.x + north * off.y) * ${FAR_SKY} * s)); vec4 r = texelFetch(uTab, ivec2(int(a1.z), 0), 0); vUV = r.xy + (q * .5 + .5) * r.zw; vQ = q; vSeed = a1.w;
  uint p = floatBitsToUint(a2); vTint = vec3(p & 255u, (p >> 8u) & 255u, (p >> 16u) & 255u) / 128.; if (a.z < .1 || vG < .01 || (uMode == 0 && dir.z < .1)) gl_Position = vec4(2, 2, 2, 1);
}`, sh.common(D) + `
uniform sampler2D uAtlas; in vec2 vUV, vQ; in vec3 vTint; in float vG, vSeed; out vec4 o;
void main() { vec4 t = texture(uAtlas, vUV); float a = smoothstep(.1, .8, t.a) * smoothstep(1., .5, abs(vQ.x)) * vG * .40; if (a < .01) discard; o = vec4(t.rgb * vTint, a); }`];

  const stars = [C + SKYBASE + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec2 vUV; out float vG;       // direction, size | which star, 0 painted 1 later, phase, brightness
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; bool his = a1.y < .5; vec3 dir = a0.xyz; float z = his ? ${FAR_SKY} : ${FAR_SKY}; vec3 X = E + dir * z; float s = uMode == 0 ? flatten(max(X.z, .1)) : 1.;
  vec3 east = his ? vec3(1, 0, 0) : normalize(vec3(dir.z, 0., -dir.x)), north = his ? vec3(0, 1, 0) : cross(dir, east), Cc = skyBase() + (X - E) * s; if (north.y < 0.) north = -north;
  float tw = sin(uTime * (.9 + a1.z) + a1.z * 40.) * sin(uTime * .37 + a1.z * 17.) * uCalm * smoothstep(.3, 1., uT), big = step(a1.x, .5) * step(a1.y, .5); vG = his ? 1. + tw * mix(.18, .10, big) : a1.w * smoothstep(a1.z * .6, a1.z * .6 + .4, uAur) * (1. + .3 * tw);
  float size = a0.w * (1. + big * .05 * tw); gl_Position = proj(toView(Cc + (east * q.x + north * q.y) * size / F * z * s)); if (!his) { vec4 r = gl_Position; }
  vUV = vec2((a1.x + .5 + q.x * .5 * .98) / 8., .5 - q.y * .5); if (toView(Cc).z < .1 || vG < .01 || (uMode == 0 && dir.z < .1)) gl_Position = vec4(2, 2, 2, 1);
}`, sh.common(D) + 'uniform sampler2D uExtra3; in vec2 vUV; in float vG; out vec4 o; void main() { o = vec4(texture(uExtra3, vUV).rgb * vG, 1.); }'];

  // ---------- northern lights: tall soft strokes, side by side, in three curtains that fold very slowly ----------
  const lights = [C + SKYBASE + `
uniform int uEach; out vec2 vQ; out float vG, vSeed; out vec3 vLow, vTop;
vec3 toward(float az, float el) { return vec3(cos(el) * sin(az), sin(el), cos(el) * cos(az)); }
void main() {
  int c = gl_InstanceID / uEach; float fc = float(c), t = uTime * .05 * uCalm; vec3 h = hash3(ivec3(gl_InstanceID, 5, 77)); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float s = (float(gl_InstanceID % uEach) + h.x) / float(uEach) * 2. - 1.;
  float span = c == 0 ? 1.05 : c == 1 ? .80 : 1.5, mid = c == 0 ? -.02 : c == 1 ? .42 : -.5, low = c == 0 ? .30 : c == 1 ? .47 : .62;
  float az = mid + s * span + .11 * sin(s * 5.3 + t * 1.3 + fc * 2.) + .045 * sin(s * 14. - t * 1.9 + fc), el = low + .085 * sin(s * 3.1 + t * .8 + fc * 1.7) + .035 * sin(s * 10.5 - t * 1.5 + fc * 4.);
  float ray = vnoise(vec2(s * 9. * span - t * 1.1, fc * 9. + t * .25)), fine = vnoise(vec2(s * 46. * span + t * 1.7, fc * 5.)), len = (.20 + .34 * ray) * (.75 + .5 * h.y);
  vG = uAur * smoothstep(1., .72, abs(s)) * (.16 + 1.05 * ray * ray) * (.55 + .75 * fine) * (c == 0 ? 1. : c == 1 ? .62 : .5) * smoothstep(fc * .22, fc * .22 + .5, uAur);
  float wide = (.010 + .020 * h.z) * (.7 + .6 * span), up = q.y; vec3 a = toward(az, el - .02), b = toward(az + (h.y - .5) * .02, el + len), east = normalize(vec3(a.z, 0., -a.x)), dir = normalize(mix(a, b, up)) ;
  float sc = uMode == 0 ? flatten(max(dir.z * ${FAR_SKY}, .1)) : 1.; vec3 X = skyBase() + (dir + east * (q.x - .5) * 2. * wide * (1. - .35 * up)) * ${FAR_SKY} * sc; gl_Position = proj(toView(X));
  vLow = mix(vec3(.10, .72, .46), vec3(.06, .56, .62), smoothstep(.2, .8, vnoise(vec2(s * 3. + 4., fc + t * .3)))); vTop = mix(vec3(.10, .30, .72), vec3(.42, .20, .66), smoothstep(.25, .75, vnoise(vec2(s * 2.3 + 20., fc * 3.))));
  vQ = vec2(q.x * 2. - 1., up); vSeed = h.y; if (vG < .004 || toView(X).z < .1) gl_Position = vec4(2, 2, 2, 1);
}`, sh.common(D) + `
in vec2 vQ; in float vG, vSeed; in vec3 vLow, vTop; out vec4 o;
void main() {
  float u = vQ.y, hair = vnoise(vec2(vQ.x * 3.4 + vSeed * 60., u * 1.6 + vSeed * 9.)), foot = smoothstep(0., .10 + .08 * vSeed, u - .05 * hair), a = foot * pow(1. - u, 1.7) * (1. - vQ.x * vQ.x) * (.55 + .9 * hair) * vG * .155;
  o = vec4(mix(vLow, vTop, smoothstep(.05, .62, u)) * a * (1. + .5 * smoothstep(.22, .06, u)), 1.);
}`];

  // ---------- trees: every branch a stroke cut from the painter's own trees ----------
  const sticks = [C + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; uniform float uFull;
// one end and its thickness | the other end | where in the picture this paint comes from | its half width there, rank, kind (0 his branch, 1 more branches, 2 his needles, 3 more needles), seed
out vec2 vUV, vQ; out vec4 vK; out vec3 vAir; out float vG, vDark;            // vK: kind, seed, snow, length over width
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vK = vec4(0); vAir = vec3(0); vG = vDark = 0.; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 A = a0.xyz, B = a1.xyz, X = mix(A, B, a3.z > 1.5 ? 0. : q.x * .5 + .5), W; float r = mix(a0.w, a1.w, q.x * .5 + .5);
  if (cut(A) || (uMode == 0 && A.z < ZC + .05)) return; vec3 to = X - uP; float d = length(to), pix = d * 2. / (uFoc.y * uRes.y), keep = clamp(uFull / d, .12, 1.); vG = smoothstep(0., .12, keep * 1.12 - a3.y); if (vG < .02) return;
  vec3 fromE = X - E; bool his = a3.z < .5 || (a3.z > 1.5 && a3.z < 2.5), heap = a3.z > 4.5, dab = a3.z > 1.5 && a3.z < 3.5 || heap; float mv = his ? smoothstep(.10, .38, moved(X)) : 1.; if (a3.z > 1.5 && a3.z < 2.5 && a2.x > .5) vG *= 1. - smoothstep(.06, .30, moved(X)); if (a3.z > 3.5 && a3.z < 4.5) { vG *= smoothstep(.10, .30, moved(X)); if (vG < .02) return; } float half_, up = 0.;
  if (!dab) {
    vec3 ax = normalize(B - A), sd = cross(ax, to); float sl = length(sd); sd = sl > 1e-3 * d ? sd / sl : uR;
    if (his) { vec3 s0 = normalize(cross(ax, fromE)); float sc = length(s0.xy - fromE.xy / fromE.z * s0.z) * F / fromE.z; bool own_ = a3.z < .5; if (own_) { vG *= 1. - a2.z * smoothstep(.05, .25, moved(X)); if (vG < .02) return; } half_ = mix(r * 1.22 + .8, own_ ? mix(a2.x, a2.y, q.x * .5 + .5) : r * 1.22, mv) / sc; vUV = onCanvas(X + s0 * q.y * half_ + ax * q.x * half_ * .45); r = half_; }
    else { half_ = r; vec2 u = mix(a2.xy, a2.zw, q.x * .5 + .5), t = normalize(a2.zw - a2.xy + 1e-4); vUV = (u + vec2(-t.y, t.x) * q.y * a3.x) / IMG; }
    float wide = max(half_, .55 * pix); vG *= mix(1., half_ / wide, .55); W = X + sd * q.y * wide + ax * q.x * half_ * .45; up = sd.y; vK = vec4(a3.z, a3.w, mv * smoothstep(.45, .85, abs(sd.y)) * sign(sd.y), length(B - A) / max(half_, .001) * .5);
  } else {
    vec3 f = to / d, rt = normalize(cross(vec3(0, 1, 0), f)), u2 = cross(f, rt); float c = 1., s = 0.;
    if (his) { vec3 f0 = normalize(fromE), r0 = normalize(cross(vec3(0, 1, 0), f0)), u0 = cross(f0, r0); half_ = r * 1.22 / F * length(fromE); vUV = onCanvas(X + (r0 * q.x + u0 * q.y) * half_); }
    else { half_ = r * (heap ? 1. : min(pow(keep, -.42), 2.1)); float an = heap ? 0. : (a3.w - .5) * 1.5; c = cos(an); s = sin(an); vUV = (a2.xy + q * vec2(1., -1.) * a3.x) / IMG; }
    vec2 o2 = his ? q : mat2(c, s, -s, c) * (q * vec2(a1.w / max(a0.w, .001), 1.)); W = X + (rt * o2.x + u2 * o2.y) * max(half_, .55 * pix); vK = vec4(a3.z, a3.w, (a3.w > .62 ? 1. : 0.) * mv, 1.);
  }
  float fl = uMode == 0 ? flatten(max(W.z, .1)) : 1.; vec3 v = toView(E + (W - E) * fl); if (v.z < .07) return; gl_Position = proj(v); if (dab) { vec4 z = proj(vec3(v.xy, max(v.z - .06 * a3.w * fl, .06))); gl_Position.z = z.z / z.w * gl_Position.w; }
  vQ = q; vec2 g = X.xz; vAir = textureLod(uGround, mapUv(g), 0.).rgb; vG = min(vG, 1.); vDark = mv; if (!his || uMode > 0) vK.x += .1 * smoothstep(14., 110., d);
}`, C + `
uniform sampler2D uPaint; in vec2 vUV, vQ; in vec4 vK; in vec3 vAir; in float vG, vDark; out vec4 o;
void main() {
  float kind = floor(vK.x + .02), haze = fract(vK.x + .02) * 10. - .2, a; vec3 c = texture(uPaint, vUV).rgb; float lum = dot(c, vec3(.3, .45, .25)); bool his = kind < .5 || kind == 2.; if (kind > 4.5) { float n = vnoise(vec2(vQ.x * 3. + vK.y * 70., vQ.y * 2. + vK.y * 30.)), e = 1. - length(vec2(vQ.x, max(vQ.y, vQ.y * .9))) - .30 * n; a = clamp(e / max(fwidth(e), .03) + .3, 0., 1.) * vG; if (a < .08) discard; o = vec4(vAir * (.90 + .34 * smoothstep(-.3, .7, vQ.y) + .14 * (n - .5)) + uAur * vec3(0., .02, .012), a); return; }     // snow heaped against a trunk
  if (kind > 3.5) kind = 1.;
  c = mix(c, c * .22 + vec3(.018, .050, .088), smoothstep(.07, .20, lum) * .92 * vDark);       // seen from elsewhere, no scrap of his sky or snow stays on the wood
  if (kind < 1.5) {
    float n = vnoise(vec2(vQ.x * vK.w * 1.1 + vK.y * 70., vQ.y * 1.5 + vK.y * 30.)), e = 1. - abs(vQ.y) - (his ? .0 : .30) * n; a = clamp(e / max(fwidth(vQ.y) * 1.2, .02) + .4, 0., 1.); if (his) { float e2 = .80 - abs(vQ.y) - .22 * n; a = mix(a, clamp(e2 / max(fwidth(vQ.y) * 1.2, .02) + .4, 0., 1.), vDark); }
    float bark = vnoise(vec2(vQ.x * vK.w * 1.6 + vK.y * 50., vQ.y * 7. + vK.y * 90.)); c *= .84 + .32 * bark;
    float top = vQ.y * vK.z + .30 * (n - .5); vec3 snow = vAir * vec3(.7, 1.2, 1.25) + vec3(.06, .16, .22); c = mix(c, snow, smoothstep(.42, .72, top) * step(.01, abs(vK.z)) * .8);
  } else { float an = atan(vQ.y, vQ.x), l = length(vQ), fr = 9. + 5. * vK.y, n = vnoise(vec2(an * fr / 1.5708 + 40., vK.y * 60.)), n2 = vnoise(vec2(an * fr / 1.5708 + 90., l * 3. + vK.y * 60.)), e = 1. - l - .62 * n * n - .10 * n2; a = clamp(e / max(fwidth(l) * 1.4, .03) + .3, 0., 1.);     // a tuft: needles all round
    c *= .78 + .5 * n2; c = mix(c, vAir * vec3(.6, 1.1, 1.2) + vec3(.03, .08, .12), smoothstep(.15, .75, vQ.y + .9 * (n2 - .5)) * vK.z * .5); }
  if (his) { float m = texture(uExtra2, vUV).a; a *= mix(clamp((m - .42) * 2.6 + .5, 0., 1.), 1., vDark); }
  a *= vG; if (a < .08) discard; c = mix(c, vAir * 1.02 + vec3(.0, .015, .03), clamp(haze, 0., 1.) * .46); o = vec4(c + uAur * vec3(.0, .012, .008), a);
}`];

  // ---------- tracks in the snow ----------
  const tracks = [C + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec2 vQ, vP; out vec3 vC; out float vA, vKind, vSeed;       // from, to | half width, kind (0 ski, 1 foot, 2 pole), strength, seed
void main() {
  gl_Position = vec4(2, 2, 2, 1); vQ = vP = vec2(0); vC = vec3(0); vA = 0.; vKind = a1.y; vSeed = a1.w; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., A = a0.xy, B = a0.zw, t = normalize(B - A + 1e-5), s = vec2(-t.y, t.x), m = mix(A, B, .5); vec3 M = vec3(m.x, land(m), m.y);
  if (cut(M) || a1.z < .01 || (uMode == 0 && m.y < ZC + .1)) return; vec3 to = M - uP; float d = length(to), pix = d * 2. / (uFoc.y * uRes.y), gr = clamp(abs(to.y) / d, .05, 1.), need = .6 * pix / mix(1., gr, abs(dot(s, normalize(to.xz)))), hw = max(a1.x, need); vec2 oc = onCanvas(M); float side = 1.;
  if (M.z > ZC && oc.x > 0. && oc.x < 1. && oc.y < 1.) side = max(smoothstep(.12, .45, moved(M)), uMode > 0 ? 1. - smoothstep(10., 90., min(oc.x, 1. - oc.x) * IMG.x) : 0.); vA = a1.z * min(1., a1.x / hw * 1.2) * smoothstep(210., 120., d) * side * (a1.y > 1.5 ? smoothstep(42., 18., d) : 1.); if (vA < .01) return;
  vec2 p = mix(A, B, q.x * .5 + .5) + t * q.x * (a1.y < .5 ? hw * .12 : 0.) + s * q.y * hw; vec3 v = toView(vec3(p.x, land(p) + .012, p.y)); if (v.z < .07) return; gl_Position = proj(v); vec4 z = proj(vec3(v.xy, max(v.z * .982 - .06, .055))); gl_Position.z = z.z / z.w * gl_Position.w;
  vP = p; vQ = q; vC = shine(textureLod(uGround, mapUv(m), 0.).rgb, M, vec3(0, 1, 0), 1.);
}`, C + `
in vec2 vQ, vP; in vec3 vC; in float vA, vKind, vSeed; out vec4 o;
void main() {
  float n = vnoise(vec2(vQ.x * 3. + vSeed * 60., vQ.y * 4. + vSeed * 20.)) - .5, core, rim = 0.;
  if (vKind < .5) { n = vnoise(vP * 5.) + .5 * vnoise(vP * 17.) - .75; float m = vnoise(vP * vec2(38., 9.)) - .5; core = smoothstep(.74, .18, abs(vQ.y + .10 + .16 * n) + m * .30) * (.80 + .35 * n); rim = smoothstep(.34, .0, abs(vQ.y - .70 + .14 * n) + m * .3) * (.75 + .5 * n); }
  else if (vKind < 1.5) { vec2 p = vec2(vQ.x, vQ.y); float heel = length((p - vec2(-.55, 0.)) * vec2(2.5, 1.45)), sole = length((p - vec2(.32, .04)) * vec2(1.62, 1.12)); core = smoothstep(1.02, .52, min(heel, sole) + n * .35); rim = smoothstep(1.32, 1.02, min(heel, sole) + n * .4) * (1. - core) * smoothstep(-.4, .5, vQ.y); }
  else { float r = length(vQ); core = smoothstep(.55, .3, r + n * .2); rim = smoothstep(.95, .7, r) * (1. - core) * .5; }
  float a = max(core * (vKind > .5 && vKind < 1.5 ? .62 + .2 * n : .82), rim * .55) * vA; if (a < .01) discard; o = vec4(mix(vC * vec3(1.05, 1.32, 1.28) + vec3(.0, .015, .02), vC * vec3(.45, .60, .78), core), a);
}`];

  // ---------- powder snow, blown low over the ground ----------
  const drift = [C + `
out vec2 vQ; out vec3 vC; out float vA, vSeed;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vQ = vec2(0); vC = vec3(0); vA = vSeed = 0.; vec3 h = hash3(ivec3(gl_InstanceID, 1, 5)), k = hash3(ivec3(gl_InstanceID, 2, 5)); float box = gl_InstanceID % 3 == 0 ? 90. : 26.; vec2 wind = normalize(vec2(.93, -.36)), q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec2 p = h.xy * box + wind * uTime * uCalm * (.8 + 1.1 * h.z); p = uP.xz + mod(p - uP.xz, box) - box * .5; float d = distance(p, uP.xz), blow = smoothstep(.42, .75, vnoise(p * .06 - wind * uTime * .16 * uCalm)); if (blow < .02 || (uMode == 0 && p.y < ZC + .2) || cut(vec3(p.x, 0., p.y))) return;
  p += vec2(-wind.y, wind.x) * .25 * sin(uTime * .6 + h.z * 40.); vec3 X = vec3(p.x, land(p) + .03 + .42 * k.x * k.x, p.y), to = X - uP; vec2 oc = onCanvas(X); float seen = X.z > ZC && oc.x > 0. && oc.x < 1. && oc.y < 1. ? smoothstep(.12, .4, moved(X)) : 1.;
  float L = (.5 + 1.1 * k.y) * (box > 50. ? 2.6 : 1.), W = (.03 + .09 * k.z * k.z) * (box > 50. ? 3. : 1.); vA = .17 * blow * seen * smoothstep(box * .5, box * .36, d) * smoothstep(.8, 2.4, d); if (vA < .01) return;
  vec3 ax = vec3(wind.x, 0., wind.y), sd = normalize(cross(ax, to)), P = X + ax * q.x * L * .5 + sd * q.y * max(W, .0009 * d); vec3 v = toView(P); if (v.z < .1) return; gl_Position = proj(v); vQ = q; vSeed = k.y; vC = textureLod(uGround, mapUv(p), 0.).rgb * 1.5 + vec3(.05, .13, .17);
}`, sh.common(D) + `
in vec2 vQ; in vec3 vC; in float vA, vSeed; out vec4 o;
void main() { float n = vnoise(vec2(vQ.x * 4. + vSeed * 60. - uTime * .5, vQ.y * 2. + vSeed * 20.)), a = (1. - vQ.x * vQ.x) * (1. - vQ.y * vQ.y) * (.3 + n) * vA; if (a < .006) discard; o = vec4(vC, a); }`];
  return { bg, lay, strokes, dome, stars, lights, sticks, tracks, drift };
};
