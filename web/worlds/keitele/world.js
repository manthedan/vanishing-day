// Akseli Gallen-Kallela, Lake Keitele. Still silver water crossed by ribbons of wind, which are the wake of old Väinämöinen's boat.
// The water is the painting: a mirror picture of this world is drawn first, small, and every upright stroke of the lake takes its colour from it.
import { clamp, mix, ease, random, gl } from '../../engine/gl.js';
import { packTint } from '../../engine/brush.js';
const { abs, sin, cos, hypot, exp, PI, min, max, floor, atan2, sqrt } = Math, TAU = 2 * PI, f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
const STRETCH = 2.5, WIDE = .86;                                       // reflections are 2.5 times as long as the things (measured on the island); the mirror sees a little wider than the eye
const NEAR = [-48, 0, 96, 4], FAR = [-280, -10, 560, 16];              // ground.png: two maps of the ribbons. x0, z0, size, metres spanned by the distance
const SKERRIES = [[-30, 30, 3, 1.9], [30, 44, 2.6, 2.2], [62, 120, 7, 4], [-84, 150, 9, 5], [120, 250, 10, 6], [-40, 330, 8, 5]];

// ---------- the lie of the land: how far inland a point is (minus: out on the water), the same in GLSL and here ----------
const SHAPE = `
  vec2 c_ = abs(vec2(p.x, p.y - 240.) / vec2(272., 232.)); float s = (pow(c_.x * c_.x * c_.x + c_.y * c_.y * c_.y, 1. / 3.) - 1.) * 232. + 3.5 * sin(p.x * .045) + 1.6 * sin(p.x * .11 + (p.y - 10.) * .07);
  vec2 a_ = (p - vec2(-44., 12.)) / vec2(12., 16.), b_ = (p - vec2(52., 9.)) / vec2(14., 15.); s += 37. * exp(-dot(a_, a_)) + 34. * exp(-dot(b_, b_));`;
const ISLETS = `
  vec2 i_ = abs((p - vec2(23.5, 152.)) / vec2(17.8, 14.4)); s = max(s, (1. - pow(pow(i_.x, 3.2) + pow(i_.y, 3.2), .3125)) * 15.5 + .5 * sin(p.x * .55 + p.y * .2) + .35 * sin(p.y * .8 - p.x * .3));
  ${SKERRIES.map(([x, z, a, b]) => `s = max(s, (1. - length((p - vec2(${f(x)}, ${f(z)})) / vec2(${f(a)}, ${f(b)}))) * ${f(b)});`).join(' ')}`;
const RISE = `return s <= 0. ? 0. : .62 * smoothstep(0., 1.3, s) + 1.9 * smoothstep(1., 14., s) + .22 * sin(p.x * .7 + 1.) * sin(p.y * .9) * smoothstep(1., 4., s);`;
const lakeSide = (x, z) => { const a = abs(x / 272), b = abs((z - 240) / 232); return (Math.cbrt(a * a * a + b * b * b) - 1) * 232 + 3.5 * sin(x * .045) + 1.6 * sin(x * .11 + (z - 10) * .07) + 37 * exp(-(((x + 44) / 12) ** 2) - ((z - 12) / 16) ** 2) + 34 * exp(-(((x - 52) / 14) ** 2) - ((z - 9) / 15) ** 2); };
const isleSide = (x, z) => (1 - (abs((x - 23.5) / 17.8) ** 3.2 + abs((z - 152) / 14.4) ** 3.2) ** .3125) * 15.5 + .5 * sin(x * .55 + z * .2) + .35 * sin(z * .8 - x * .3);
const inland = (x, z) => { let s = max(lakeSide(x, z), isleSide(x, z)); for (const [a, b, c, d] of SKERRIES) s = max(s, (1 - hypot((x - a) / c, (z - b) / d)) * d); return s; };
const height = (x, z) => { const s = inland(x, z); return s <= 0 ? 0 : .62 * ease(0, 1.3, s) + 1.9 * ease(1, 14, s) + .22 * sin(x * .7 + 1) * sin(z * .9) * ease(1, 4, s); };
const wood = (x, z) => max(ease(66, 52, abs(x)) * ease(52, 36, z), ease(60, 44, abs(x)) * ease(428, 444, z));   // the two places where one may go ashore on the mainland

// ---------- what the water knows ----------
const water = `
uniform sampler2D uGround, uExtra; uniform vec4 uCourse;                // how far the old man has rowed (0..1), length of his course in metres, -, -
float inland(vec2 p) {${SHAPE}${ISLETS} return s; }
vec2 drift(vec2 p) { float a = uTime * .045 * uCalm, m = min(.1 + .018 * length(p), 1.6); return m * vec2(sin(p.y * .13 + a * 2.1) + .5 * sin(p.x * .05 - a), .55 * sin(p.x * .07 + a * 1.7)); }
float ribbon(vec2 p, out vec2 dir) {                                   // metres inside a ribbon of wind (minus: outside), and the way it runs
  vec2 q = p + drift(p), u = clamp((q - vec2(${f(FAR[0])}, ${f(FAR[1])})) / ${f(FAR[2])}, .0006, .9994), n = (q - vec2(${f(NEAR[0])}, ${f(NEAR[1])})) / ${f(NEAR[2])};
  vec3 far = textureLod(uGround, vec2(u.x, (1. + u.y) / 3.), 0.).rgb, plan = textureLod(uGround, vec2(u.x, (2. + u.y) / 3.), 0.).rgb; float sd = (far.r * 2. - 1.) * ${f(FAR[3])}; vec2 t = far.gb;
  if (all(greaterThan(n, vec2(.004))) && all(lessThan(n, vec2(.996)))) { vec3 a = textureLod(uGround, vec2(n.x, n.y / 3.), 0.).rgb; sd = (a.r * 2. - 1.) * ${f(NEAR[3])}; t = a.gb; }
  float a = .5 * atan(t.y * 2. - 1., t.x * 2. - 1.); dir = vec2(cos(a), sin(a)); if (uCourse.x < 1.) sd = min(sd, (uCourse.x - plan.r) * uCourse.y * .22 - .2);
  float cat = (plan.g * 2. - 1.) * ${f(FAR[3])}; if (cat > sd) { sd = cat; dir = normalize(vec2(1., .04)); } return sd;
}
vec3 silver(vec3 m) { return mix(m, dot(m, vec3(.3, .55, .15)) * vec3(.985, 1., 1.035), .4) * mix(1., .87, smoothstep(.15, .7, m.g)); }     // water gives back a little less light than it gets, and greyer
vec3 mirrorAt(vec3 X, vec2 jit, float lod) { vec3 v = toView(X); return textureLod(uExtra, clamp(v.xy * uFoc * ${WIDE} / max(v.z, .05) * .5 + .5 + jit, .003, .997), lod).rgb; }
const vec3 WIND = vec3(.635, .652, .682);                               // the matt grey of ruffled water
`;
// Seen from the painter's spot his own strokes stand alone; mine take over as you move.
const mine = `
float mine(vec3 X, float L, float seed) {
  vec3 v = X - E; vec2 q = onCanvas(X); float mv = moved(X);
  if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { float side = (1. - clamp((min(q.x, 1. - q.x) * IMG.x - 20. - 230. * seed) / 14., 0., 1.)) * (uMode > 0 ? 1. : smoothstep(.03, .5, uP.z / K)); return max(smoothstep(.06, .19, mv + (seed - .5) * .1), side); }
  if (uMode == 0 && v.z > ZC) { float o = max(max(-q.x, q.x - 1.) * IMG.x, max(-q.y, q.y - 1.) * IMG.y); return mix(smoothstep(.45, 1., o * v.z / (F * L * .5)), 1., smoothstep(.1, 1.3, uP.z / K)); }
  return 1.;
}
`;
const depthOf = `float depthOf(float z) { const float n = .05, f = 900.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }
`;
const full = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`;
const skyAt = `vec3 skyAt(vec3 d) { vec2 a = vec2(atan(d.x, d.z) / 6.2831853 + .5, (90. - degrees(asin(clamp(d.y, -1., 1.)))) / 96.); return textureLod(uSky, vec2(a.x, clamp(a.y, .004, .99) * .5), 0.).rgb; }
`;

// ---------- under the strokes ----------
const background = (D, def, sh) => [sh.common(D, def.terrain) + full, sh.common(D, def.terrain) + sh.rays + depthOf + water + `
uniform sampler2D uPaint, uSky; out vec4 o;
${skyAt}
vec3 land(vec3 X, float s) { float n = vnoise(X.xz * .8), m = vnoise(X.xz * 2.7 + 9.); vec3 rock = mix(vec3(.46, .42, .42), vec3(.66, .60, .57), n), moss = mix(vec3(.17, .20, .17), vec3(.33, .35, .22), m); return mix(rock, moss, smoothstep(1., 3.4, s + (n - .5) * 3.) * (1. - .55 * smoothstep(8., 24., s))); }
void main() {
  vec3 d = normalize(ray()), c, X; float kw = d.y < -1e-4 ? -uP.y / d.y : 1e6, k = .4, s = 0.; bool hit = false; if (uP.y > 3. && d.y < 0.) k = max(k, (uP.y - 3.) / -d.y);
  float end = min(kw, 640.); if (d.y < .3 && end > k) { float st = pow(end / k, 1. / 30.); for (int i = 0; i < 30; i++) { X = uP + d * k; if (X.y < 3.) { s = inland(X.xz); if (s > 0. && X.y < terrain(X.xz)) { hit = true; break; } } k *= st; } }
  if (!hit && kw < 640.) { k = kw; X = uP + d * k; s = inland(X.xz); hit = s > 0.; }
  bool ground = hit || kw < 640.;
  if (!ground) c = skyAt(d);
  else {
    if (hit) c = land(X, s); else { vec2 t; float sd = ribbon(X.xz, t); c = mix(silver(textureLod(uExtra, clamp((gl_FragCoord.xy / uRes - .5) * ${WIDE} + .5, .003, .997), 2.).rgb), WIND, smoothstep(-.05, .05, sd)); }
    vec2 q = onCanvas(X); if (X.z > ZC - .2 && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)))) c = mix(textureLod(uPaint, q, 4.).rgb, c, max(smoothstep(.1, .3, moved(X)), 1. - smoothstep(30., 260., min(q.x, 1. - q.x) * IMG.x)));
  }
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(q, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); }
  gl_FragDepth = ground && (uMode > 0 || uT > .99) ? depthOf(880. * uK) : 1.; o = vec4(c, 1.);
}`];

// ---------- the lake: one grid of strokes round the viewer, near and far ----------
// Upright strokes where the water is still, each one colour out of the mirror; matt level dabs in the ribbons; thin level flecks close by and where somebody has just walked.
const lake = (D, def, sh, R) => [sh.common(D, def.terrain) + sh.palette(R) + water + mine + `
uniform sampler2D uTab, uPaint; uniform int uN, uLevel; uniform float uCell, uR0, uR1, uCov; uniform vec4 uStep[12], uBoat;
out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed; flat out float vKind;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = vKind = 0.;
  ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2;
  vec3 h = hash3(ivec3(id, uLevel)), k = hash3(ivec3(id, uLevel + 40)), e = hash3(ivec3(id, uLevel + 80));
  vec2 xz = (vec2(id) + h.xy) * uCell, to = xz - uP.xz; vec3 X = vec3(xz.x, 0., xz.y); float d = length(to), up = max(uP.y, .5), dd = sqrt(d * d + up * up);
  if (d > uR1 || (uLevel > 0 && d < uR0 * .7) || (uMode == 0 && xz.y < ZC + .15) || cut(X)) return;
  vec3 v = toView(X); if (v.z < .1 || abs(v.x) * uFoc.x > v.z * 1.15 + .3 || abs(v.y) * uFoc.y > v.z * 1.25 + .3) return;
  if (inland(xz) > .25) return;
  float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (e.x - .5) * uR0 * .12) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (e.x - .5) * uR1 * .06)); if (g < .01) return;
  vec2 dir; float sd = ribbon(xz, dir), slope = up / dd, stir = 0., ring = 0., bright = 0.; vec2 tang = vec2(1., 0.);
  if (uLevel < 6) for (int i = 0; i < 12; i++) {                       // rings spread from every step, and the mirror behind them heals
    vec4 st = uStep[i]; if (st.w <= 0.) continue; vec2 q = xz - st.xy; float r = length(q), fr = .3 + 11. * (1. - exp(-.5 * st.z)); if (r > fr * 1.3 + 1.) continue; float life = st.w * exp(-st.z * .42), wd = .20 + .11 * st.z, a = (r - fr) / wd, b = (r - fr * .55) / wd;
    float w = life * max(exp(-a * a), .8 * exp(-b * b)); if (w > ring) { ring = w; tang = vec2(-q.y, q.x) / max(r, .01); bright = (abs(a) < abs(b) ? a : b) > 0. ? 1. : -1.; } stir = max(stir, life * life * (1. - smoothstep(fr * .7, fr * 1.1 + .2, r)));
  }
  vec2 bq = xz - uBoat.xy; float astern = -dot(bq, uBoat.zw), beam = dot(bq, vec2(uBoat.w, -uBoat.z));
  if (astern > -1. && astern < 60.) { float a = (abs(beam) - .34 * astern - .3) / (.3 + .035 * astern), w = exp(-a * a) * (1. - astern / 60.); if (w > ring) { ring = w; tang = normalize(-uBoat.zw + vec2(uBoat.w, -uBoat.z) * sign(beam) * .34); bright = a > 0. ? 1. : -1.; } }
  float kind = 0., L, W, thick = 1.; vec2 a2; ivec2 grp; vec3 target; bool level_ = false; vec3 ax = vec3(1., 0., 0.);
  vec3 m = mirrorAt(X, vec2((e.x - .5) * .012, (k.y - .5) * .06), 1.); m = silver(m);
  float glide = vnoise(xz * vec2(.030, .016) + vec2(uTime * .05, -uTime * .03) * uCalm); m *= .95 + .14 * smoothstep(.45, .8, glide);   // light travels over the still water
  if (ring > .16 + .5 * e.z) { kind = 2.; L = dd * mix(.035, .07, k.x); W = dd * .0085; level_ = true; ax = vec3(tang.x, 0., tang.y); if (sd > 0.) m = WIND; target = bright > 0. ? mix(m, vec3(.93, .93, .89), .55 + .3 * ring) : m * mix(.85, sd > 0. ? .72 : .55, ring); thick = 1.7; }
  else if (sd > 0.) { kind = 1.; L = dd * mix(.05, .12, k.x); W = dd * mix(.011, .017, k.y); thick = 1.2; level_ = true; { vec2 rt = normalize(uR.xz); rt += dir * dot(dir, rt) * 1.4; ax = normalize(vec3(rt.x, 0., rt.y) + vec3(0., 0., (e.x - .5) * .16)); } target = WIND * (.93 + .16 * vnoise(xz * .35 + 4.)) * mix(vec3(1.), m / max(dot(m, vec3(.333)), .1), .3) + .05 * (e.y - .5); }
  else if (k.z < max(smoothstep(.20, .36, slope), stir * 1.3)) { kind = 2.; L = dd * mix(.035, .11, k.x * k.x); W = dd * mix(.007, .013, k.y); level_ = true; ax = vec3(1., 0., (e.x - .5) * .5); ax = normalize(uR * ax.x + vec3(uFw.x, 0., uFw.z) * ax.z); thick = .9;
    float lit = smoothstep(.62, .95, e.z) * .6; target = mix(m * (.86 + .22 * k.y), vec3(.86, .88, .87), lit); }
  else {
    L = dd * mix(.045, .088, k.x); W = dd * mix(.011, .016, k.y); L = min(L, 1.8 * slope * dd);
    if (L < W * 2.4) { level_ = true; L = dd * mix(.03, .06, k.x); W = dd * .007; ax = normalize(vec3(uR.x, 0., uR.z)); } target = m * (.96 + .08 * e.y);
  }
  float l = dot(target, vec3(.3, .55, .15)), blue = target.b - target.r;
  if (kind == 1.) grp = G_band; else if (kind == 2.) grp = l > .66 ? G_glint : l > .5 ? G_fleck : G_still_dark; else grp = l > .72 ? G_still_light : blue > .10 && l > .5 ? G_still_blue : l > .54 ? G_still_mid : G_still_dark;
  ivec2 cell = ivec2(grp.x + int(fract(k.z * 7.31 + e.z * 3.7) * float(grp.y)), 0); vec4 r = texelFetch(uTab, cell, 0), c = texelFetch(uTab, cell + ivec2(0, 1), 0);
  float want = uCov * thick * uCell * uCell * up / (dd * L * W); g *= smoothstep(0., .12, want - e.z * .999 * step(want, 1.)); if (g < .01) return;
  vec2 q = onCanvas(X); if (X.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) target = mix(target, textureLod(uPaint, q, 4.).rgb, .7 * (1. - smoothstep(.2, .6, moved(X))));
  g *= mine(X, L, e.y); if (uMode == 0) g *= smoothstep(.9, .99, uT); if (g < .01) return;
  vTint = clamp(target / max(c.rgb, .05), .35, 1.9);
  if (level_) { a2 = vec2(dot(ax, uR), dot(ax, uU)) - v.xy / max(v.z, .1) * dot(ax, uFw); float al = length(a2); a2 /= max(al, 1e-3); L *= clamp(al, .4, 1.); } else { float lean = (k.y - .5) * .07; a2 = vec2(sin(lean), cos(lean)); }
  vec2 qv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., off = a2 * qv.x * L * .5 + vec2(-a2.y, a2.x) * qv.y * W * .5;
  gl_Position = projCard(X, off, 0.); if (v.z < .3) gl_Position = vec4(2, 2, 2, 1);
  vUV = r.xy + (vec2(qv.x, qv.y * (h.z < .5 ? -1. : 1.)) * .5 + .5) * r.zw; vQ = qv; vG = g; vSeed = e.y; vKind = kind;
}`, sh.common(D, def.terrain) + sh.rays + depthOf + water + `
uniform sampler2D uAtlas; in vec2 vUV, vQ; in vec3 vTint; in float vG, vSeed; flat in float vKind; out vec4 o;
void main() {
  vec3 r = ray(); if (r.y > -1e-5) discard; float k = -uP.y / r.y; vec2 p = (uP + r * k).xz; if (uMode == 0 && p.y < ZC) discard;    // the paint lies on the water: past the shore, or past the edge of a ribbon, it stops
  vec4 t = texture(uAtlas, vUV); vec2 px = vUV * vec2(textureSize(uAtlas, 0)); float mag = clamp(1.4 - length(dFdy(px)) - length(dFdx(px)) * .5, 0., 1.), br = vnoise(vec2(px.y * .9 + vSeed * 40., px.x * .035)) - .5, a = t.a + br * .25 * mag;
  a = min(a, (vG * 1.2 - (vQ.x * .5 + .5) - .14 * vnoise(vec2(vQ.y * 4. + vSeed * 60., 1.))) * 8.); float w = max(fwidth(a) * .7, .04); a = smoothstep(.45 - w, .45 + w, a); if (a < .1) discard;
  if (inland(p) > .1) discard;
  if (vKind < 1.5) { vec2 dir; float sd = ribbon(p, dir) + (vSeed - .5) * min(.03 * k, 1.2); if ((vKind < .5) == (sd > 0.)) discard; }
  gl_FragDepth = uMode > 0 || uT > .99 ? depthOf(k * 1.004) : gl_FragCoord.z;
  o = vec4(t.rgb * vTint * (1. + br * .16 * mag), a);
}`];

// ---------- the mirror ----------
// The same world seen from under the surface, 2.5 times as long: the sky map, then hills, island, trees, boat. uR, uU, uFw are the flipped camera, so its rays need folding back.
const mirrorSky = (D, def, sh) => [sh.common(D) + full, sh.common(D) + sh.rays + `
uniform sampler2D uSky; out vec4 o;
${skyAt}
void main() { vec3 d = ray(); d.y /= ${f(STRETCH * STRETCH)}; d = normalize(d); d.y = max(d.y, .004); o = vec4(skyAt(d), 1.); gl_FragDepth = 1.; }`];
const mirrorFrame = (D, def, sh) => [sh.common(D) + `
out vec2 vP; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = vec2(mix(-HW - .55, HW + .55, q.x), mix(YB - .5, YT + .55, q.y)); gl_Position = proj(toView(vec3(vP, ZC))); }`, sh.common(D) + `
in vec2 vP; out vec4 o; void main() { bool hole = abs(vP.x) < HW && vP.y > YB && vP.y < YT; o = vec4(hole ? vec3(.60, .56, .50) : vec3(.42, .33, .18), 1.); }`];
// The engine's solids, but strokes close to your face give way, and the sides of the canvas are open to them already from the hall.
// Close by, every bough of the woods you can walk in is painted again in four finer strokes (gl_VertexID >> 2 counts them).
const solids = (D, def, sh) => { const [v, g] = sh.solidStrokes(D, def); return [v.replace('(gl_VertexID & 1, gl_VertexID >> 1)', '(gl_VertexID & 1, (gl_VertexID >> 1) & 1)')
  .replace('vec3 X = a0.xyz;', 'int copy = gl_VertexID >> 2; vec3 X = a0.xyz, hc = hash3(ivec3(gl_InstanceID, copy, 7)); float nr = a3.z > .1 ? 1. - smoothstep(4., 10., distance(X, uP)) : 0.; if (copy > 0) { if (nr <= 0.) return; X += (hc - .5) * a1.w * vec3(1.1, .9, 1.1); }')
  .replace('float L = a1.w * grow, W = a2.w * grow,', 'if (copy > 0) g *= smoothstep(0., .6, nr); float L = a1.w * grow * mix(1., .55, nr), W = a2.w * grow * mix(1., .5, nr),').replace('vTint = solidTint(', 'vTint = (copy > 0 ? .8 + .4 * hc.x : 1.) * solidTint(')
 .replace('float side = uMode > 0 ? 1. - clamp((min(q.x, 1. - q.x) * IMG.x - 30. - 130. * seed) / 14., 0., 1.) : 0.;', 'float side = (1. - clamp((min(q.x, 1. - q.x) * IMG.x - 20. - 200. * seed) / 14., 0., 1.)) * (uMode > 0 ? 1. : smoothstep(.03, .5, uP.z / K));').replace('if (g < .01) return;   // far off', 'g *= smoothstep(1., 1.9, d); if (g < .01) return;   // far off').replace(/vSeed = seed;(?![\s\S]*vSeed = seed;)/, 'vSeed = seed + (a3.z > .1 ? 2. : 0.);'), g.replace('float w = max(fwidth(a)', 'if (vSeed > 1.5) a = min(a, (mix(1., .12, smoothstep(-.3, 1., vQ.x)) * smoothstep(-1.1, -.55, vQ.x) - abs(vQ.y)) * 3. + .45);   // needles and leaves run to a point\n  float w = max(fwidth(a)')]; };
const mirrorSolids = (D, def, sh) => { const [v, g] = sh.solidStrokes(D, def); return [v.replace('if (a3.w < .5) g *= guard(X, L, seed); if (g < .01) return;', '').replaceAll('clamp(al, .5, 1.2)', 'clamp(al, .5, 3.)'), g]; };

function mirror(w, V) {
  const m = w.state.mirror; if (!m || !w.ready || V.t <= .5) return; const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), vp = gl.getParameter(gl.VIEWPORT), st = gl.isEnabled(gl.STENCIL_TEST), s = STRETCH, flip = (a) => [a[0], -s * a[1], a[2]], { P, B } = w;
  const M = { ...V, pos: [V.pos[0], -V.pos[1] / s, V.pos[2]], r: flip(V.r), u: flip(V.u), f: flip(V.f), foc: [V.foc[0] * WIDE, V.foc[1] * WIDE], res: [m.w, m.h], k: V.k * 2 }, strip = (b, n = 4) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, n, b.n); };
  w.bind(); gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.viewport(0, 0, m.w, m.h); gl.disable(gl.STENCIL_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.depthFunc(gl.ALWAYS); gl.bindVertexArray(m.none); w.use(P.mirrorSky, M); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LEQUAL);
  if (V.mode && V.pos[2] > w.D.ZC) { w.use(P.mirrorFrame, M); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  let u = w.use(P.mirrorSolids, M); gl.uniform1f(u.uFull, 26); strip(B.solids); if (w.state.boat.n) { gl.uniform1f(u.uFull, 1e4); gl.bindVertexArray(B.boat.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.state.boat.n); }
  u = w.use(P.canvas, M); gl.uniform1f(u.uShow, 1); strip(B.far);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vp); if (st) gl.enable(gl.STENCIL_TEST); gl.activeTexture(gl.TEXTURE0 + m.unit); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.generateMipmap(gl.TEXTURE_2D);
}

// ---------- rocks and trees ----------
const DARK = [30, 40, 46], BLUE = [44, 60, 84], OLIVE = [84, 92, 60], MOSS = [66, 76, 54], BARK = [150, 88, 58], GREY = [84, 78, 80], GRANITE = [134, 126, 126], PALE = [180, 174, 168], SHADE = [74, 76, 92], RUST = [126, 84, 62];
const lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), vary = (c, r, k = .12) => { const j = 1 + (r() - .5) * 2 * k; return c.map((v) => v * j); };
function rock(b, r, x, z, a, h, n = 60) {
  const y0 = height(x, z), turn = r() * PI, ca = cos(turn), sa = sin(turn), a2 = a * (.6 + .3 * r()), warm = r() * .8;
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + r()) / n * 1.1, q = sqrt(max(0, 1 - y * y)), t = i * 2.39996, flat = max(abs(cos(t)), abs(sin(t))) ** -.35, u = q * cos(t) * flat, v = q * sin(t) * flat, nn = [u * ca / a - v * sa / a2, y / h, u * sa / a + v * ca / a2], l = hypot(...nn), N = nn.map((c) => c / l), p = [x + (u * ca * a - v * sa * a2) * .96, y0 + y * h - .05, z + (u * sa * a + v * ca * a2) * .96];
    const lit = clamp(.5 + .6 * N[1] - .25 * N[0] - .18 * N[2], 0, 1), c = r() < .12 ? RUST : lit < .45 ? lerp(SHADE, GRANITE, lit / .45) : lerp(GRANITE, PALE, (lit - .45) / .55), along = [-N[2], (r() - .5) * .3, N[0]];
    b.stroke(p, hypot(along[0], along[2]) < .15 ? [ca, 0, sa] : along, a * (.38 + .32 * r()), { n: N, W: a * .29 * (.8 + .5 * r()), rank: r() * .55, groups: ['band', 'still_dark', 'still_light'], rgb: vary(lerp(c, [c[0] * 1.08, c[1] * .96, c[2] * .86], warm), r, .08), pull: .85 });
  }
}
function spruce(b, r, x, z, h, n, far = 0) {
  const y0 = height(x, z) - .1, R0 = h * (.17 + .05 * r()), tiers = 5 + r() * 3, blue = r(), o = (rgb, extra) => ({ groups: rgb === DARK || rgb === BLUE ? ['still_dark', 'hill'] : ['still_dark', 'band'], rgb: vary(rgb, r), pull: .92, sway: .12, ...(far ? { rank: r() * far } : {}), ...extra });
  for (let i = 0; i < n; i++) {
    const t = r() ** 1.35, tier = (t * tiers) % 1, R = R0 * (1 - t) ** .8 * (1.1 - .5 * tier), az = r() * TAU, q = R * (.35 + .65 * sqrt(r())), L = h * .15 * (1.05 - .6 * t) * (.7 + .6 * r()) * sqrt(90 / n), tip = q > R * .72 && r() < .5;
    b.stroke([x + cos(az) * q, y0 + h * (.07 + .9 * t), z + sin(az) * q], [cos(az) * .55, -.85, sin(az) * .55], L, o(tip ? lerp(OLIVE, MOSS, r()) : r() < .2 + .25 * blue ? BLUE : DARK, { W: L * (.17 + .08 * r()) }));
  }
  b.stroke([x, y0 + h * .97, z], [0, 1, 0], h * .13, o(DARK, { W: h * .022 })); b.stroke([x, y0 + h * .06, z], [0, 1, 0], h * .16, o(GREY, { W: h * .024, sway: 0, groups: ['still_dark'] }));
}
function fir(b, r, x, z, h, n = 11) {                                               // one of the wall of woods round the lake: a dark spire and a few hanging boughs
  const y0 = height(x, z) - .1, body = min(1, 9 / n), wide = h * (.15 + .06 * r()), o = (rgb, W, rank) => ({ groups: ['still_dark'], rgb: vary(rgb, r), pull: .92, sway: .12, W, rank }), base = lerp(DARK, r() < .5 ? BLUE : MOSS, r() * .7);
  for (let i = 0; i < 3; i++) b.stroke([x + (i - 1) * wide * .4, y0 + h * [.36, .5, .3][i], z + (r() - .5) * wide], [(r() - .5) * .05, 1, 0], h * [.72, 1, .6][i], o(lerp(base, DARK, r() * .6), wide * [.8, 1, .8][i] * body, 0));
  for (let i = 0; i < n; i++) { const t = (i + r()) / n, az = r() * TAU, q = wide * (1.02 - t) * .8; b.stroke([x + cos(az) * q, y0 + h * (.12 + .76 * t), z + sin(az) * q], [cos(az) * .6, -.8, sin(az) * .6], h * .17 * (1.15 - .6 * t) * (1.35 - .35 * body), o(r() < .35 ? lerp(OLIVE, MOSS, r()) : r() < .4 ? BLUE : DARK, h * .05 * (1.1 - .5 * t), .1 + .3 * r())); }
}
function pine(b, r, x, z, h, n, far = 0) {
  const y0 = height(x, z) - .1, lean = (r() - .5) * .16, la = r() * TAU, at = (t) => [x + cos(la) * lean * h * t * t, y0 + h * t, z + sin(la) * lean * h * t * t], base = h * (.42 + .16 * r()), o = (rgb, extra) => ({ rgb: vary(rgb, r), pull: .85, ...(far ? { rank: r() * far } : {}), ...extra }), m = max(5, n * .17 | 0), slim = m > 20 ? .72 : 1, side = m > 20 ? h * .013 : .035;
  for (let i = 0; i < m; i++) { const t = (i + r()) / m * .9, p = at(t); b.stroke([p[0] + (r() - .5) * 2 * side, p[1], p[2] + (r() - .5) * 2 * side], [cos(la) * lean * 2 * t, 1, sin(la) * lean * 2 * t], h * (m > 20 ? 2.9 : 1.5) / m * (.8 + .4 * r()), o(t < .28 ? lerp(GREY, BARK, r() * .5) : r() < .3 ? [186, 112, 70] : r() < .35 ? [92, 62, 56] : BARK, { groups: ['still_dark', 'band'], W: h * .021 * slim * (1.25 - .7 * t) * (.7 + .6 * r()) })); }
  const clumps = 5 + (r() * 3 | 0); for (let j = 0; j < clumps; j++) {
    const t = j / (clumps - 1), y = base / h + (1 - base / h) * (.1 + .86 * t), c = at(y), az = j * 2.4 + r(), out = h * .13 * (1 - .75 * t) * (.6 + .7 * r()), rad = h * (.16 - .06 * t) * (.8 + .4 * r()), q = [c[0] + cos(az) * out, c[1], c[2] + sin(az) * out], N = n * .89 / clumps;
    if (n > 60) b.stroke([(q[0] + c[0]) / 2, c[1] - rad * .2, (q[2] + c[2]) / 2], [q[0] - c[0], rad * .35, q[2] - c[2]], out * 1.3, o(BARK, { groups: ['band'], W: h * .008 }));
    for (let i = 0; i < N; i++) { const v = 1 - 2 * (i + r()) / N, s = sqrt(1 - v * v), a = i * 2.4 + r(), k = .55 + .45 * sqrt(r()), p = [q[0] + s * cos(a) * rad * k, q[1] + v * rad * .52 * k, q[2] + s * sin(a) * rad * k], L = rad * .66 * (.65 + .7 * r()) * sqrt(26 / N), c = v > .2 && r() < .6 ? lerp(OLIVE, [112, 112, 66], r()) : v < -.2 ? DARK : r() < .3 ? BLUE : lerp(DARK, MOSS, r()); b.stroke(p, [cos(a) * .5 + (r() - .5) * .5, .8, sin(a) * .5], L, o(c, { groups: c === DARK || c === BLUE ? ['still_dark', 'hill'] : ['still_dark', 'band'], W: L * .24, sway: .18, pull: .92 })); }
  }
}
function birch(b, r, x, z, h, n) {
  const y0 = height(x, z) - .1, lean = (r() - .5) * .14; for (let i = 0; i < 9; i++) { const t = (i + r()) / 9 * .92; b.stroke([x + lean * h * t, y0 + h * t, z], [lean, 1, 0], h * .15, { groups: ['still_light', 'glint'], rgb: r() < .2 ? [110, 108, 112] : vary([206, 204, 196], r), W: h * .02 * (1.2 - .8 * t), pull: .8 }); }
  for (let i = 0; i < n; i++) { const t = .32 + .68 * r(), az = r() * TAU, R = h * .17 * sin(clamp((t - .26) / .78, 0, 1) * PI) ** .7 * sqrt(r()) + .05, L = h * .07 * (.7 + .6 * r()); b.stroke([x + lean * h * t + cos(az) * R, y0 + h * t, z + sin(az) * R], [cos(az) * .3, -1, sin(az) * .3], L, { groups: ['leaf', 'still_dark'], rgb: vary(r() < .3 ? [142, 136, 72] : lerp(OLIVE, [118, 124, 76], r()), r), W: L * .34, sway: .5, pull: .85 }); }
}

// The sky's strokes: level, long and calm, small near the horizon as in his strip of sky, broad overhead.
async function paintSky(w) {
  const { w: W, h: H, d: px } = await w.pixels('sky'), half = H / 2, r = random(7), at = w.scene.atlas, out = [], group = (n) => Array.from({ length: at.ranges[n][1] }, (_, i) => at.ranges[n][0] + i), clouds = [...group('sky_cloud'), ...group('still_light')], blues = group('sky_blue');
  for (const [n, size, a, b] of [[5200, 1.35, -.02, .9995], [15500, .8, .05, .9995], [10500, .30, -.015, .20]]) for (let i = 0; i < n; i++) {
    const s = mix(a, b, (i + r()) / n), az = (i * 2.399963 + r() * .02) % TAU - PI, el = Math.asin(s), c = cos(el), ix = min(W - 1, (az / TAU + .5) * W | 0), iy = clamp((90 - el * 180 / PI) / 96 * half | 0, 0, half - 1), k = (iy * W + ix) * 4, m = ((iy + half) * W + ix) * 4, j = 1 + (r() - .5) * .12, col = [px[k] * j, px[k + 1] * j, px[k + 2] * j], list = col[2] > col[0] + 18 ? blues : clouds;
    let best = 1e9, pick = 0; for (let q = 0; q < 14; q++) { const t = list[r() * list.length | 0], S = at.strokes[t], e = abs(S[4] - col[0]) + abs(S[5] - col[1]) + abs(S[6] - col[2]) + max(0, 260 - S[2]) * .12; if (e < best) { best = e; pick = t; } }
    const S = at.strokes[pick], ang = .5 * atan2(px[m + 1] / 127.5 - 1, px[m] / 127.5 - 1) * mix(.2, 1, ease(.06, .5, el)) + (r() - .5) * .16, L = size * (.095 + .07 * r()) * mix(.62, 1.25, ease(.05, .7, el)); out.push(c * sin(az), s, c * cos(az), ang, L, L * clamp(S[3] / S[2], .15, .27), pick, r(), packTint(...[0, 1, 2].map((q) => clamp(mix(1, col[q] / S[4 + q], .92), .39, 1.72))));
  }
  w.skyData = new Float32Array(out);
}

export default {
  about: {
    who: 'Akseli Gallen-Kallela', title: 'Lake Keitele', when: 'Finland, 1905',
    lines: ['The grey ribbons on the water, the painter said,', 'are the wake of Väinämöinen, the old singer of', 'the Kalevala, who has just rowed past.', '', 'The water will hold you. Step over the frame', 'and follow the wake.'],
    credit: 'Scan: The National Gallery, London.',
  },
  frame: { H: 1241, HOR: 128, HW: 1.05, EYE: 5.2 },
  files: { lake: 'lake.json' },
  terrain: SHAPE + ISLETS + RISE, height, background,
  // The painter looked from a height; out on the lake you stay a little above it, ashore you stand on your feet.
  eye(x, z) { const s = inland(x, z), base = mix(2.8, 1.7, ease(-14, 0, s)), h = height(x, z), d = hypot(max(abs(x) - 3.4, 0), z - 10.4); return mix(5.2 - h, base, ease(0, 26, d)); },
  walk(x, z, S, w) {
    if (S.tour) return; const over = (x, z) => lakeSide(x, z) - mix(-9, 13, wood(x, z)); for (let i = 0; i < 4; i++) { const s = over(x, z); if (s <= 0) break; const e = .3, gx = (over(x + e, z) - s) / e, gz = (over(x, z + e) - s) / e, g = max(gx * gx + gz * gz, .4); x -= gx * s / g; z -= gz * s / g; }
    for (const [a, b, r] of w.state.stops ?? []) { const dx = x - a, dz = z - b, d = hypot(dx, dz); if (d < r) { const k = d > .01 ? r / d : 0; x = a + (k ? dx * k : r); z = b + dz * k; } } return [x, z];
  },
  skyish: 0, full: 34, rings: 7, sound: { wind: .3, water: 1 }, light: [1, .99, .96],
  sway: `float swayOf(float kind, vec3 X) { return kind == 8. ? .25 : 0.; }`,
  fade: `vec2 fadeOf(float kind) {                                      // the sides of the canvas fray as you come up to it, so that his lake runs on into mine
    float e = min(a0.x, IMG.x - a0.x) - abs(cos(a0.z)) * a0.w * .42, h1 = fract(a0.x * .1371 + a0.y * .2917), h2 = fract(a0.x * .0733 + a0.y * .531), t = uMode == 0 ? smoothstep(.03, .7, uP.z / K) : 1., gone = (1. - clamp((e - 6. - 150. * h1) / 14., 0., 1.)) * t;
    vec2 r = kind > 8.5 ? vec2(.10, .25) : vec2(.40, .74); return gone > .15 + .8 * h2 ? vec2(-2., -1.9) : r;
  }`,
  sky: false,
  skyTint: `vec3 skyTint(vec3 tint, vec3 dir, float seed) { int i = gl_InstanceID; float n = i < 5200 ? float(i % 11) : i < 20700 ? float(12 + i % 23) : float(36 + i % 19); gl_Position.z = gl_Position.w * (.9999995 - 2.4e-7 * n); return tint; }`,       // behind the hills, which stand farther off than the engine's sky; neighbours a hair apart, the smaller in front

  // the ground ashore: granite at the water's edge, then moss and needles
  lay: `float inland(vec2 p) {${SHAPE}${ISLETS} return s; }
  void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    s.grp = G_band; float in_ = inland(xz); if (in_ < .05) { s.g = 0.; return; } float n = vnoise(xz * .8), slab = 1. - smoothstep(1.2, 3.6, in_ + (n - .5) * 3.5 + (e.x - .5) * .8); vec2 q = vec2(.6, 0.); s.tint = 1.;
    vec3 a = vec3(1., terrain(xz + vec2(.5, 0.)) - terrain(xz - vec2(.5, 0.)), 0.); float th = vnoise(xz * .35) * 2. - 1.; s.y += .015; s.ax = normalize(vec3(cos(th), 0., sin(th)) + vec3(0., a.y, 0.)); s.heff = 2.; s.L *= 1.05;
    if (h.z < slab) { s.grp = G_band; s.thin = .8; float lit = vnoise(xz * 1.6 + 7.); s.toward = mix(vec3(.62, .55, .52), vec3(1.16, 1.03, .95), smoothstep(.25, .7, lit)); if (k.y < .10) { s.grp = G_still_dark; s.toward = vec3(1.22, .86, .66); } if (in_ < .35) s.toward *= .6; }
    else { float m = vnoise(xz * .5 + 3.); s.grp = k.y < .45 ? G_leaf : k.y < .8 ? G_still_dark : G_needle; s.toward = mix(vec3(.60, .70, .58), vec3(1.16, 1.14, .72), smoothstep(.3, .75, m)); if (k.y > .84 && m > .55) { s.grp = G_still_dark; s.toward = vec3(1., .78, .58); }
      if (k.x < .4 && d < 40.) { s.flat_ = false; s.phi = (e.x - .5) * 1.1; s.L *= .55; s.y += .06; s.sway = .4; } s.shade = mix(1., .84, smoothstep(5., 14., in_)); }
  }`,

  async setup(w) {
    await paintSky(w);
    const st = w.state, c = w.canvasData, L = w.files.lake, proto = Object.getPrototypeOf(w), D = w.D; Object.assign(st, { steps: new Float32Array(48), next: 0, gone: 0, last: null, boat: { n: 0 }, uBoat: [0, 1e4, 1, 0] });
    for (let i = 0; i < c.length; i += 8) if (c[i + 6] >= 9 && c[i + 6] < 12) { const z = c[i + 5], low = c[i + 1] + (abs(sin(c[i + 2])) * c[i + 3] + abs(cos(c[i + 2])) * c[i + 4]) / 2, foot = D.EYE * D.F / max(low - D.HOR, 1); if (z < 130 && foot < z) c[i + 7] += (1 - foot / z * .97) / .0006; }   // painted strokes stand upright on the water: let their feet lie over my strokes in front of them
    st.at = (s) => { const n = L.course.length - 1, q = clamp(s, 0, 1) * n, i = min(floor(q), n - 1), t = q - i, a = L.course[i], b = L.course[i + 1], h = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [mix(a[0], b[0], t), mix(a[1], b[1], t), (b[0] - a[0]) / h, (b[1] - a[1]) / h]; };
    if (!Object.hasOwn(w, 'draw')) w.draw = (V) => { mirror(w, V); proto.draw.call(w, V); }; this.reset(w);
  },
  *solids(b, w) {
    const r = random(5), stops = w.state.stops = [], clear = (x, z, d) => stops.every(([a, c]) => hypot(x - a, z - c) > d), tree = (kind, x, z, h, n) => { kind(b, r, x, z, h, n); stops.push([x, z, kind === spruce ? .85 : .42]); }, boulder = (x, z, a, h, n) => { rock(b, r, x, z, a, h, n); if (a > .7) stops.push([x, z, a * .85]); };
    // the island: pines, a few spruces, birches at its left end
    for (let i = 0, n = 0; i < 4000 && n < 56; i++) { const x = 23.5 + (r() * 2 - 1) * 17, z = 152 + (r() * 2 - 1) * 13.6, s = isleSide(x, z); if (s < 1.5 || !clear(x, z, 2.5) || abs(x - 20 - (z - 152) * .25) < 1.8) continue; const left = x < 11; tree(left && r() < .5 ? birch : r() < .72 ? pine : spruce, x, z, (left ? 5.6 : 6.7) + 2 * r(), left ? 170 : 295); n++; if (!(n & 7)) yield; }
    for (let i = 0; i < 46; i++) { const t = i / 46 * TAU + r() * .1, q = (abs(cos(t)) ** 3.2 + abs(sin(t)) ** 3.2) ** -.3125, x = 23.5 + cos(t) * q * 17.6, z = 152 + sin(t) * q * 14.2; boulder(x, z, .5 + r() * .9, .35 + r() * .5, 34); } yield;
    w.state.woods = [[0, b.data.length, 23.5, 152, 34]]; const mark = (x, z, d) => { const q = w.state.woods, l = q[q.length - 1]; q.push([l[1], b.data.length, x, z, d]); };
    // the near shore, right and left of the frame and behind it
    for (let i = 0, n = 0; i < 9000 && n < 64; i++) { const x = (r() * 2 - 1) * 70, z = -26 + r() * 54, s = lakeSide(x, z); if (s < 2.5 || s > 30 || !clear(x, z, 2.7) || (abs(x) < 5.5 && z > -9)) continue; tree(r() < .5 ? pine : r() < .82 ? spruce : birch, x, z, 8 + 5 * r(), abs(x) < 26 ? 260 : 110); n++; if (!(n & 7)) yield; }
    for (let i = 0, n = 0; i < 4000 && n < 40; i++) { const x = (r() * 2 - 1) * 62, z = -4 + r() * 32, s = lakeSide(x, z); if (s < -1.2 || s > 5 || hypot(x, z - 10) < 5 || !clear(x, z, 1.6)) continue; boulder(x, z, .5 + r() * r() * 1.8, .35 + r() * .8, 54); n++; } yield;
    mark(0, -2, 82);
    // the far landing
    for (let i = 0, n = 0; i < 4000 && n < 38; i++) { const x = (r() * 2 - 1) * 62, z = 455 + r() * 50, s = lakeSide(x, z); if (s < 2.5 || s > 26 || !clear(x, z, 2.8)) continue; tree(r() < .45 ? pine : r() < .8 ? spruce : birch, x, z, 8 + 5 * r(), 112); n++; if (!(n & 7)) yield; }
    for (let i = 0, n = 0; i < 3000 && n < 14; i++) { const x = (r() * 2 - 1) * 55, z = 455 + r() * 25, s = lakeSide(x, z); if (s < -1 || s > 4 || !clear(x, z, 1.6)) continue; boulder(x, z, .6 + r() * 1.3, .5 + r() * .6, 34); n++; } yield;
    mark(0, 470, 90);
    for (const [x, z, a, c] of SKERRIES) for (let i = 0; i < 70; i++) { const t = r() * TAU, q = sqrt(r()) * .98, px = x + cos(t) * a * q, pz = z + sin(t) * c * q; b.stroke([px, height(px, pz) + .03, pz], [1, 0, .1], a * (.22 + .2 * r()), { groups: ['band', 'still_dark'], rgb: vary(r() < .15 ? RUST : lerp(SHADE, PALE, clamp(1 - q * .8 + (r() - .5) * .5, 0, 1)), r), W: c * .07, pull: .85, rank: r() * .6 }); }
    // woods all round, right down to the water, a strip of red rock under them
    let gone = 0; const P = [0, 240]; for (let a = 0; a < TAU;) {
      const sx = sin(a), cz = cos(a); let lo = 100, hi = 420; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (lakeSide(P[0] + sx * m, P[1] + cz * m) > 0) hi = m; else lo = m; }
      const at = (q) => [P[0] + sx * (lo + q), P[1] + cz * (lo + q)], [x0, z0] = at(0), near = wood(x0, z0) > .3, wedge = z0 > 380 && abs(x0) < z0 * .328;
      for (let i = 0; i < 2; i++) { const [x, z] = at(.4 + i * .7); b.stroke([x + (r() - .5) * 2, .25 + i * .3, z + (r() - .5) * 2], [cz, 0, -sx], 2.6 + r() * 1.5, { groups: ['band', 'still_dark'], rgb: vary(lerp(RUST, GRANITE, r()), r, .2), W: .45 + .2 * r(), pull: .85, rank: r() * .3 }); }
      if (!near) { const [x, z] = at(3 + r() * 5), h = (7.5 + 6.5 * r()) * (1 + .22 * sin(a * 23) + .12 * sin(a * 61 + 1)); r() < .74 ? fir(b, r, x, z, h) : pine(b, r, x, z, h, 20, .3); }
      const [x, z] = at(12 + r() * 6), h = (10.5 + 5 * r()) * (1 + .18 * sin(a * 17 + 2) + .1 * sin(a * 47)); if (near) { spruce(b, r, x, z, h, 56, 1); const [u, v] = at(20 + r() * 7); fir(b, r, u, v, h * 1.15, abs(u) < 34 ? 22 : 9); } else fir(b, r, x, z, h * 1.08, 7); a += (near || wedge ? 2.9 : 2.6) / lo; if (!(++gone & 31)) yield;
    }
    // blue hills, two lines of them, as in the picture
    const hill = (k, az) => k * (17 + 9 * sin(az * 3 + 1.2) + 6 * sin(az * 7 + .4) + 3 * sin(az * 17)); for (const [R, k, y, c] of [[545, 1.2, 0, [58, 76, 104]], [505, .8, 0, [38, 50, 68]]]) b.band(R, 0, (az) => max(6, hill(k, az + (R > 520 ? 0 : 2.2)) * (1 - .8 * exp(-(((az + .5) / .5) ** 2))) + (R > 520 ? 16 : 27) * exp(-(((az + .62) / .42) ** 2)) + 8 * exp(-(((az - .5) / .4) ** 2))), { at: P, L: 7.5, per: .03, W: 2.2, rank: 0, jitter: .1, dir: () => [1, 0], colour: (az, t) => vary(lerp(c, [84, 104, 140], t * .35), r, .1), groups: ['hill'] }); yield;
    // the old man and his boat, in its own metres: forward, up, right
    const o = new b.constructor(w.scene.atlas, { seed: 9 }), put = (part, p, dir, L, W, rgb, groups = ['needle', 'still_dark']) => { o.stroke(p, dir, L, { groups, rgb: vary(rgb, r, .1), W, pull: .9, hidden: true }); parts.push(part); }, parts = [], HULL = [34, 38, 46];
    for (const side of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const t = (i + .5) / 9 * 2 - 1, bow = abs(t) ** 2.4, q = [t * 2.9, .06 + j * .14 + bow * (.18 + .12 * j), side * (.62 + .05 * j) * (1 - bow) ** .8]; put(0, q, [1, t * abs(t) * .5, -side * t * .35], .95, .17, j === 3 ? [112, 72, 54] : HULL, j === 3 ? ['rust'] : undefined); }
    for (const t of [-1, 1]) for (let i = 0; i < 3; i++) put(0, [t * (2.85 + .1 * i), .5 + .22 * i, 0], [t * .5, 1, 0], .5, .13, HULL);
    for (let i = 0; i < 26; i++) { const t = r(), a = r() * TAU; put(1, [cos(a) * .2 * (1.15 - .5 * t), .45 + t * .95, sin(a) * .3 * (1.1 - .45 * t)], [.05, 1, 0], .5, .15, r() < .4 ? [52, 62, 92] : [40, 42, 52]); }
    for (let i = 0; i < 5; i++) put(1, [(r() - .5) * .12, 1.62 + (r() - .5) * .14, (r() - .5) * .14], [.1, 1, 0], .24, .13, i < 2 ? [176, 140, 118] : [70, 62, 62], i < 2 ? ['band'] : ['still_dark']);
    for (let i = 0; i < 9; i++) put(1, [-.2 - .06 * r(), 1.46 - i * .055, (r() - .5) * .2], [-.12, 1, 0], .32, .085, [226, 226, 216], ['still_light', 'glint']);
    for (const side of [-1, 1]) { for (let i = 0; i < 3; i++) put(1, [-.18 - .12 * i, 1.12 - .1 * i, side * (.3 + .03 * i)], [-1, -.5, 0], .34, .11, [46, 50, 66]); for (let i = 0; i < 5; i++) put(side < 0 ? 2 : 3, [0, 0, i / 4], [0, 0, 1], .85, i > 3 ? .16 : .06, [126, 104, 86], ['rust', 'band']); }
    put(0, [1.5, .72, 0], [.3, .1, 1], .7, .2, [150, 104, 60], ['rust']); for (let i = 0; i < 170; i++) { const t = r() ** 1.5, u = (r() * 2 - 1) * (1 - .35 * t); put(4, [u * 15, .1 + 3.4 * t, r()], [1, (r() - .5) * .04, 0], (2.4 + 3 * r()) * (1 - .45 * abs(u)), .3 + .26 * r(), lerp(lerp([150, 160, 176], [204, 207, 202], r()), [92, 106, 120], clamp(.15 + .75 * t * t + .75 * u * u + (r() - .5) * .3, 0, .85)), ['still_light', 'still_mid', 'still_dark']); }   // a bank of haze that goes along behind him
    w.state.crew = { data: o.data, parts };
  },
  reset(w) { const s = w.state, L = w.files.lake; s.steps.fill(0); s.last = null; s.s = L.rest; s.shown = L.rest; s.solid = 1; s.fade = 0; s.beat = 0; s.pace = 0; },
  build(w, { UNIT, buffer, addTexture }) {
    const st = w.state, old = st.mirror, c = w.canvasData, far = []; if (old) { gl.deleteFramebuffer(old.fb); gl.deleteRenderbuffer(old.rb); }
    for (let i = 0; i < c.length; i += 8) if (c[i + 6] >= 6 && c[i + 6] <= 8) far.push(...c.subarray(i, i + 8)); w.B.far = buffer(new Float32Array(far), [4, 4], true); st.woods.forEach(([a, b], i) => { w.B['wood' + i] = buffer(w.solidData.subarray(a, b), [4, 4, 4, 4], true); }); w.B.boat = buffer(new Float32Array(st.crew.data.length), [4, 4, 4, 4], true, gl.DYNAMIC_DRAW);
    const tall = innerHeight > innerWidth, mw = tall ? 320 : 640, mh = tall ? 576 : 360, tex = gl.createTexture(), rb = gl.createRenderbuffer(), fb = gl.createFramebuffer(), was = gl.getParameter(gl.FRAMEBUFFER_BINDING); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.log2(max(mw, mh)) | 0, gl.RGBA8, mw, mh);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, mw, mh); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, was);
    addTexture(UNIT.uExtra, tex); st.mirror = { fb, rb, tex, w: mw, h: mh, unit: UNIT.uExtra, none: gl.createVertexArray() }; this.row(w, 0);
  },
  programs: (D, def, sh, R) => ({ solids: solids(D, def, sh), lake: lake(D, def, sh, R), mirrorSky: mirrorSky(D, def, sh), mirrorFrame: mirrorFrame(D, def, sh), mirrorSolids: mirrorSolids(D, def, sh) }),
  uniforms(u, w) { const s = w.state; if (u.uCourse) gl.uniform4f(u.uCourse, s.shown, w.files.lake.length, 0, 0); if (u['uStep[0]']) gl.uniform4fv(u['uStep[0]'], s.steps); if (u.uBoat) gl.uniform4fv(u.uBoat, s.uBoat); },
  draw(w, V) {
    if (V.t > .9) { const u = w.use(w.P.lake, V); gl.uniform1f(u.uCov, 4.8); gl.bindVertexArray(w.state.mirror.none); [410, 205, 102, 51, 25.6, 12.8, 6.4, 3.2].forEach((R, i) => { const M = [24, 28, 34, 44, 56, 68, 72, 60][i], n = 2 * M + 2; gl.uniform1i(u.uN, n); gl.uniform1i(u.uLevel, 7 - i); gl.uniform1f(u.uCell, R / M); gl.uniform1f(u.uR0, R / 2); gl.uniform1f(u.uR1, R); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n * n); }); }
    const near = V.mode ? w.state.woods.findIndex(([, , x, z, d]) => hypot(V.pos[0] - x, V.pos[2] - z) < d) : -1; if (near >= 0) { const u = w.use(w.P.solids, V), b = w.B['wood' + near]; gl.uniform1f(u.uFull, 1e4); gl.bindVertexArray(b.a); for (let c = 1; c < 4; c++) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 4 * c, 4, b.n); }
    if (V.t > .3 && w.state.boat.n) { const u = w.use(w.P.solids, V); gl.uniform1f(u.uFull, 1e4); gl.bindVertexArray(w.B.boat.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.state.boat.n); }
  },

  step(w, dt, me, calm) {
    const s = w.state, a = s.steps; for (let i = 0; i < 48; i += 4) if (a[i + 3] > 0 && (a[i + 2] += dt * mix(.5, 1, calm)) > 6) a[i + 3] = 0;
    if (me) {
      const l = s.last ??= { x: me.x, z: me.z, side: 1, wait: 0 }, go = hypot(me.x - l.x, me.z - l.z); l.wait += dt; const still = l.wait > 2.6 && go < .3;
      if (go > 1.6 || still) { if (inland(me.x, me.z) < 0 && go < 9) { l.side = -l.side; const q = still ? 0 : .4 * l.side, ahead = still ? 0 : 2 / go; a.set([me.x + me.right[0] * q + (me.x - l.x) * ahead, me.z + me.right[2] * q + (me.z - l.z) * ahead, 0, still ? .5 : 1], s.next * 4); s.next = (s.next + 1) % 12; } Object.assign(l, { x: me.x, z: me.z, wait: 0 }); }
    }
    this.row(w, dt, me, calm);
  },
  // Väinämöinen rows on ahead of whoever follows. Come too near and he is only strokes of the lake again; he is made of them farther along.
  row(w, dt, me, calm = 1) {
    const s = w.state, L = w.files.lake; if (!s.crew) return; let [x, z, dx, dz] = s.at(s.s), d = me ? hypot(me.x - x, me.z - z) : 1e3;
    if (s.hide > 0) { s.solid = max(0, s.solid - dt / 1.8); s.hide -= dt; if (s.hide <= 0) { let q = s.s; for (let i = 0; i < 400; i++) { q += .0025; if (q > 1) { q = L.join; s.shown = 1; } const [a, b] = s.at(q); if (!me || hypot(me.x - a, me.z - b) > 92) break; } s.s = q; s.shown = max(s.shown, q); } }
    else { s.solid = min(1, s.solid + dt / 5); if (d < 44) s.hide = 2.2; }
    const want = d > 170 ? 0 : d > 95 ? .9 : d > 60 ? 1.7 : 3.1; s.pace += (want - s.pace) * min(1, dt * .8); s.s += s.pace * dt / L.length; if (s.s > 1) { s.s = L.join; s.shown = 1; } s.shown = max(s.shown, s.s);
    s.beat += dt * (.35 + .5 * min(s.pace, 1.6)) * calm; [x, z, dx, dz] = s.at(s.s); const ph = s.beat * TAU / 1.7, pull = sin(ph), up = cos(ph), k = 1.4, rock = sin(ph) * .03; s.uBoat = [x - dx * 2.6 * k, z - dz * 2.6 * k, dx, dz]; if (s.solid < .5) s.uBoat[1] = 1e4;
    const { data, parts } = s.crew, out = s.out ??= new Float32Array(data.length), rx = dz, rz = -dx, hx = me ? (x - me.x) / max(d, 1) : dx, hz = me ? (z - me.z) / max(d, 1) : dz; let n = 0;
    for (let i = 0; i < parts.length; i++) {
      const j = i * 16; if (data[j + 3] > s.solid * 1.05) continue; let p = [data[j], data[j + 1], data[j + 2]], v = [data[j + 4], data[j + 5], data[j + 6]]; const part = parts[i];
      if (part > 3) { const far = 5 + 7 * p[2]; out.set(data.subarray(j, j + 16), n); out[n] = x + hx * far + hz * p[0]; out[n + 1] = p[1]; out[n + 2] = z + hz * far - hx * p[0]; out[n + 3] = 0; out[n + 4] = hz * v[0]; out[n + 5] = v[1]; out[n + 6] = -hx * v[0]; n += 16; continue; }
      if (part === 1) { const lean = -.16 + .24 * pull, y = p[1] - .45; p = [p[0] - lean * y, p[1] - .04 * y * abs(lean), p[2]]; v = [v[0] - lean * v[1], v[1], v[2]]; }
      if (part > 1) { const side = part === 2 ? -1 : 1, t = p[2], hand = [-.45 + .3 * pull, .98, side * .22], tip = [-.1 - 1.15 * pull, up > 0 ? .5 : -.12, side * 3]; p = hand.map((h, c) => mix(h, tip[c], t)); v = hand.map((h, c) => tip[c] - h); const l = hypot(...v); v = v.map((c) => c / l); }
      const y = p[1] * k + rock, f = p[0] * k, r = p[2] * k; out.set(data.subarray(j, j + 16), n); out[n] = x + dx * f + rx * r; out[n + 1] = y; out[n + 2] = z + dz * f + rz * r; out[n + 3] = 0; out[n + 4] = dx * v[0] + rx * v[2]; out[n + 5] = v[1]; out[n + 6] = dz * v[0] + rz * v[2]; out[n + 7] *= k; out[n + 11] *= k; n += 16;
    }
    s.boat.n = n / 16; if (w.B.boat && n) { gl.bindBuffer(gl.ARRAY_BUFFER, w.B.boat.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out, 0, n); }
  },

  tour: [[0, 0, -13, 0, 0], [4, 0, -4, 0, 0], [7, 0, 0, 0, 0], [9.5, 0, 0, 0, 0], [14, 0, 8, 0, 0], [19, .4, 18, .1, -.08], [24, 1.2, 27, .7, -.12], [28, 1.6, 33, 2.2, -.04], [32, 1.8, 37, 3.05, .02], [36, 2, 40, 3.9, 0], [41, 3, 48, 5.8, -.03], [47, 6, 64, 6.4, -.02], [57, 11, 98, 6.5, -.02], [66, 14.4, 128, 6.5, .03], [73, 17.7, 143, 6.55, .1], [80, 20.7, 155, 6.42, .05], [87, 23, 167, 6.3, 0], [93, 24, 170, 6.32, -.01]],
};
