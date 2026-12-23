// How this world is painted. Munch covered a pale ground with thin washes and set separate marks on top: dashes along rings about the sun, bars along its rays,
// contour lines and hanging hatches on the rocks. The shaders here do the same from wherever you stand, because every mark asks where the sun is as you see it.
export const MAP = [-96, -84, 208], SEA = -9.6;
const f = (v) => (Number.isInteger(v) ? v + '.' : String(v)), full = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`, none = 'gl_Position = vec4(2, 2, 2, 1);';

// ---------- the sun, its heartbeat, and the white night ----------
export const light = (sun) => `
uniform vec3 uSun; uniform float uNight; uniform vec4 uBeat;             // where the sun is; 0 morning, 1 white night; three rings running outwards and their strength
const vec3 SUN0 = vec3(${sun.map(f).join(', ')});
float beat(float r) { vec3 d = r - uBeat.xyz; vec3 e = exp(-d * d / (.0009 + .0045 * r * r)); return (e.x + e.y + e.z) * uBeat.w * smoothstep(.02, .12, r); }
float gone(float seed) { return uMode == 0 ? 0. : smoothstep(17., 42., distance(uP, E) + (seed - .5) * 16.); }      // far from his window, the water is ours
float turned(float seed) { return smoothstep(0., .12, uNight * 1.12 - seed); }   // the night comes mark by mark
// The same colour on a northern summer night: light becomes lilac, shade becomes deep blue, and a little of the day's red and green stays.
vec3 nightly(vec3 c) {
  float l = dot(c, vec3(.30, .55, .15)); vec3 q = c - l;
  vec3 n = l < .5 ? mix(vec3(.055, .075, .19), vec3(.20, .27, .50), l * 2.) : mix(vec3(.20, .27, .50), vec3(.63, .66, .84), (l - .5) * 2.); return clamp(n + q * vec3(.46, .30, .32), 0., 1.);
}
vec3 dusk(vec3 c, float seed) { return mix(c, nightly(c), turned(seed)); }
vec3 duskLand(vec3 c, float seed) { return mix(c, nightly(c) * vec3(.80, .82, .90), turned(seed)); }
`;
export const land = `
uniform sampler2D uExtra;                                              // the coast from above: height, slope east, slope north, sunlight
const float SEA = ${f(SEA)};
vec2 mapAt(vec2 xz) { return (xz - vec2(${f(MAP[0])}, ${f(MAP[1])})) / ${f(MAP[2])}; }
vec4 landAt(vec2 xz) { return textureLod(uExtra, mapAt(xz), 0.); }
vec3 normalAt(vec4 t) { return normalize(vec3(-t.y, 1., -t.z)); }
`;

// ---------- the bare ground and the thin washes ----------
export const background = (D, sh, sun, near, far) => [sh.common(D) + full, sh.common(D) + sh.rays + light(sun) + land + `
uniform sampler2D uPaint, uSky, uExtra2, uExtra3; out vec4 o;
float depthOf(float z) { const float n = ${f(near)}, f = ${f(far)}; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }
vec3 skyAt(vec3 d) { return textureLod(uSky, vec2(atan(d.x, d.z) / 6.2831853 + .5, clamp((90. - degrees(asin(clamp(d.y, -1., 1.)))) / 96., .004, .99) * .5), 0.).rgb; }
void main() {
  vec3 d = normalize(ray()), c; float tSea = d.y < -1e-5 ? (SEA - uP.y) / d.y : 1e9, stop = min(tSea, 260.), t = .12, last = 0.; bool hit = false;
  if (d.y < .6) for (int i = 0; i < 80; i++) { vec3 p = uP + d * t; float g = p.y - landAt(p.xz).x; if (g < 0.) { hit = true; break; } last = t; if (t > stop || (d.y > 0. && p.y > 17.)) break; t += max(.05 + t * .007, g * .6); }
  if (hit) for (int i = 0; i < 6; i++) { float m = (last + t) * .5; vec3 p = uP + d * m; if (p.y < landAt(p.xz).x) t = m; else last = m; }
  if (hit && t > tSea) hit = false; bool sea = !hit && tSea < 1e8; if (sea) t = tSea;
  float r = acos(clamp(dot(d, uSun), -1., 1.)); vec3 X = uP + d * t, up = normalize(cross(uSun, cross(vec3(0., 1., 0.), uSun))), right = cross(up, uSun); float th = atan(dot(d, up), dot(d, right));
  float hair = vnoise(vec2(r * 260., th * 14.)) * .6 + vnoise(vec2(r * 700., th * 30.)) * .4 - .5;       // the bristles of a broad brush swung round the sun
  if (hit) {
    vec3 a = textureLod(uExtra2, mapAt(X.xz), 0.).rgb; float grain = vnoise(X.xz * 23.) - .5, dry = vnoise(vec2(X.x * 1.3 + X.y, X.z * 1.3)); c = a * (1. + .10 * hair * smoothstep(60., 10., t) + .05 * grain);
    c = mix(c, vec3(.88, .82, .77), smoothstep(.62, .8, dry + hair * .35) * .35);
  } else if (sea) {
    float road = exp(-pow(atan(d.x, d.z) - atan(uSun.x, uSun.z), 2.) / .012); vec3 pale = vec3(.885, .845, .815), teal = vec3(.60, .735, .735); float m = smoothstep(.35, .75, vnoise(vec2(r * 9., th * 3.)) + hair * .3 + .25 * smoothstep(.2, .6, r));
    c = mix(pale, teal, m * .75 * (1. - road)) * (1. + .05 * hair);
  } else c = skyAt(d) * (1. + .035 * hair);
  float when = .15 + .5 * vnoise(vec2(r * 30., th * 9.)); c = hit ? duskLand(c, when) : dusk(c, when);
  vec2 q = onCanvas(X); if ((hit || sea) && d.z > 0. && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)))) c = mix(textureLod(uPaint, q, 4.).rgb, c, max(max(smoothstep(.02, .16, moved(X)), step(.02, uNight)), sea ? gone(.5) : 0.));
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 w = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(w, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); }
  float mv = moved(X), z = dot(d, uFw) * t; gl_FragDepth = (hit || sea) && (uMode > 0 || uT > .99) ? depthOf(z * mix(1.10, 1.012, smoothstep(.05, .35, mv)) + mix(.8, .10, smoothstep(.05, .35, mv))) : 1.;
  o = vec4(c, 1.);
}`];

// ---------- his own canvas, cut into strokes ----------
export const canvas = (D, sh, sun) => [sh.common(D) + light(sun) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1;      // centre, angle, length | width, depth, kind, layer
uniform float uShow; uniform int uPart; out vec2 vUV, vQ; out float vG, vSeed, vAsp, vNight, vSky, vGlow, vCorner;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float z = a1.y, len = a0.w, wid = a1.x; bool sky = a1.z < 1.5, sea = a1.z > 5.5 && a1.z < 6.5;
  vec3 D0 = vec3((a0.x - IMG.x * .5) / F, (HOR - a0.y) / F, 1.), X = E + D0 * z, h = hash3(ivec3(gl_InstanceID, 3, 9)), dn = normalize(D0);
  float mv = moved(X), g = sky ? 1. : 1. - smoothstep(sea ? .10 : .13, sea ? .34 : .36, mv + (h.x - .5) * .10); if (sea) g *= 1. - gone(h.z); g *= smoothstep(0., .15, uShow * 1.15 - h.y);
  vec2 dir = vec2(cos(a0.z), -sin(a0.z)), nrm = vec2(dir.y, -dir.x), off = dir * q.x * len * .5 + nrm * q.y * wid * .5; vUV = (a0.xy + vec2(off.x, -off.y)) / IMG;
  vec2 e = min(a0.xy, vec2(IMG.x - a0.x, 1e4)); float fray = clamp((min(e.x, sky ? e.y : 1e4) - 14. - (sky ? 200. : 120.) * h.z) / 14., 0., 1.);
  g *= mix(1., fray, uMode == 0 ? smoothstep(.05, 1.3, uP.z / K) * float(sky) : 1.);
  float live = (uMode == 0 ? smoothstep(.15, 1.6, uP.z) : 1.) * uCalm, r = acos(clamp(dot(dn, SUN0), -1., 1.)), b = beat(r) * live; vec2 out_ = normalize(a0.xy - vec2(${f(sun[0] / sun[2] * D.F + 800)}, ${f(D.HOR - sun[1] / sun[2] * D.F)})) * vec2(1., -1.); vec2 slide = vec2(0); vGlow = 0.;
  if (sky || sea) {                                                    // the light breathes: each mark is laid, drifts a little way out from the sun, and is laid again
    float ph = fract(uTime * mix(.03, .06, h.y) * uCalm + h.x), k = step(.5, a1.w); slide = out_ * (ph - .5) * min(len * .34, 9.) * live * k * smoothstep(.05, .12, r); g *= mix(1., smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph)), k * live);
    slide += out_ * b * (3. + 13. * r) * step(.5, a1.w); off *= 1. + b * .16; vGlow = b;
  }
  vCorner = uMode == 0 ? smoothstep(.05, 1.3, uP.z / K) : 1.; vNight = turned(h.z); vSky = sky ? smoothstep(1., .35, r) * .5 + .4 : sea ? .45 : 0.; off += slide;
  float s = flatten(z); vec3 C = E + (X - E) * s; if (sky && uMode > 0) C += (uP - E) * smoothstep(7., 26., distance(uP, E)); float zz = z * s;       // the sky goes along with you
  vec3 W = C + vec3(off / F * zz, 0.); if (sea) { vec2 q2 = vec2(a0.x + off.x - IMG.x * .5, max(a0.y - off.y - HOR, 4.)); W = E + vec3(q2.x, -q2.y, F) * min((E.y - ${f(SEA)}) / q2.y, 700. / F) * s; }     // the water lies flat
  vec3 v = toView(W), a = toView(C); gl_Position = proj(v); vec4 ac = proj(vec3(a.xy, a.z * (1. - .0006 * a1.w))); if (sky) gl_Position.z = gl_Position.w * FARTHEST; else if (a.z > .06) gl_Position.z = ac.z / ac.w * gl_Position.w;
  vQ = q; vG = g; vSeed = h.z; vAsp = len / wid; if (g < .01 || (!sky && cut(X)) || (uMode == 0 && z < ZC) || uPart == (sky ? 2 : 1)) ${none}
}`, sh.common(D) + light(sun) + `
uniform sampler2D uPaint; in vec2 vUV, vQ; in float vG, vSeed, vAsp, vNight, vSky, vGlow, vCorner; out vec4 o;
void main() {
  if (vUV.x < .001 || vUV.x > .999 || vUV.y < .002 || vUV.y > .998) discard;
  float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.)), m = min((1. - abs(vQ.x)) * vAsp - .55 * br, 1. - abs(vQ.y) - .22 * br2) * 2.;
  m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.); float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard;
  vec3 c = texture(uPaint, vUV).rgb; c *= 1. + vCorner * (vec3(.03) + vec3(.22, .25, .30) * (vUV.x < .5 ? 1. : .7) * smoothstep(.55, 1.05, abs(vUV.x - .5) * 2.)); float l = dot(c, vec3(.33)); vec3 flat_ = vec3(.60, .585, .60) * (.90 + .16 * vSeed + .10 * br); c = mix(c, c + (c - l) * .55, vGlow);
  if (vNight > 0.) { float low = 1. - abs(vUV.y - ${f(D.HOR / D.H)}) * 2.6; vec3 n = nightly(mix(c, flat_ + .22 * max(low, 0.), vSky)); if (vSky == 0.) n *= vec3(.80, .82, .90); c = mix(c, n, vNight); }
  o = vec4(c, a);
}`];

// ---------- marks on the land and the water, laid round the visitor ----------
export const ground = (D, sh, sun, R) => [sh.common(D) + sh.palette(R) + light(sun) + land + `
uniform sampler2D uTab, uExtra2, uExtra3; uniform int uN, uLevel; uniform float uCell, uR0, uR1, uCov; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
float seenByHim(vec3 X, float seed, bool his) {                                  // his own strokes stand alone until you walk away from his spot
  vec3 v = X - E; vec2 q = onCanvas(X); if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { float side = uMode > 0 ? 1. - clamp((min(q.x, 1. - q.x) * IMG.x - 30. - 120. * seed) / 14., 0., 1.) : 0.; return max(his || uMode == 0 ? smoothstep(.05, .22, moved(X) + (seed - .5) * .10) : smoothstep(.004, .03, moved(X)), side); }
  if (uMode == 0 && v.z > ZC) return smoothstep(.1, 1.3, uP.z / K); return 1.;
}
void main() {
  ${none} vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.;
  ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2; vec3 h = hash3(ivec3(id, uLevel)), k = hash3(ivec3(id, uLevel + 40)), e = hash3(ivec3(id, uLevel + 80));
  vec2 xz = (vec2(id) + h.xy) * uCell, to = xz - uP.xz; float d = length(to); if (d > uR1 || (uLevel > 0 && d < uR0 * .7) || (uMode == 0 && xz.y < ZC + .15) || cut(vec3(xz.x, 0., xz.y))) return;
  if (d > 1.5 && dot(to / d, uFw.xz) < -.15) return;
  float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (e.x - .5) * uR0 * .12) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (e.x - .5) * uR1 * .06)); if (g < .01) return;
  vec4 T = landAt(xz); bool sea = T.x < SEA + .02; vec3 n = sea ? vec3(0., 1., 0.) : normalAt(T), X = vec3(xz.x, max(T.x, SEA), xz.y), v = X - uP; float dist = length(v); v /= dist; float nv = -dot(n, v); if (nv < mix(-.12, .015, smoothstep(6., 24., dist))) return; bool rim = false;
  float c0 = max(uCell, .035) * (.8 + .5 * dist / max(d, .6)), r = acos(clamp(dot(v, uSun), -1., 1.)), b = beat(r) * uCalm, slope = 1. - n.y;
  vec3 ring = cross(n, uSun - v * dot(v, uSun)), ray_ = cross(n, cross(uSun, v)); ring = length(ring) > .02 ? normalize(ring) : normalize(cross(n, uSun)); ray_ = length(ray_) > .02 ? normalize(ray_) : normalize(uSun - n * dot(n, uSun));
  vec3 cover = textureLod(uExtra2, mapAt(xz), 0.).rgb, plan = textureLod(uExtra3, mapAt(xz), 0.).rgb, want = cover, ax = ring; ivec2 grp; float L, W, bias = .0; vec2 qq = onCanvas(X); bool his = plan.b > .5;
  float zone = vnoise(xz * .16 + 11.), zone2 = vnoise(xz * .45 + 3.), lit = T.w; vec3 jit = vec3(1.) + (k - .5) * vec3(.10, .08, .10);
  if (sea) {                                                           // water: level lines, bluer towards the feet, gold on the sun's road; scumbles of turquoise at the sides
    float az = atan(to.x, to.y) - atan(uSun.x, uSun.z), road = exp(-az * az / .010), hump = sin(dot(xz, vec2(.31, 1.7)) - uTime * .8 * uCalm) * .5 + .5; vec3 across = normalize(vec3(uFw.z, 0., -uFw.x) + vec3(1., 0., 0.) * .8 * sign(uFw.z)); ax = normalize(cross(vec3(0., 1., 0.), vec3(uSun.x, 0., uSun.z)) + vec3(0., 0., (k.x - .5) * .10));
    float shore = 1. - smoothstep(.0, 1.6, SEA - T.x);
    if (h.z < .30) { grp = G_wash_sea; L = c0 * 6.; W = c0 * 1.5; want = mix(mix(vec3(.60, .74, .76), vec3(.80, .83, .82), zone), vec3(.93, .88, .80), road); bias = -.02; g *= step(k.y, .75); }
    else { L = c0 * mix(3.5, 8., k.y); W = c0 * mix(.35, .75, k.z); g *= step(e.y, mix(.36, .20, smoothstep(20., 110., d)) + .26 * hump * hump + .3 * shore); bias = .03; X.y += .02 + .03 * hump;
      if (e.z < road * .75) { grp = k.x < .72 ? G_yellow : G_white; want = k.x < .72 ? vec3(.86, .74, .26) : vec3(.97, .94, .86); L *= .7; W *= 1.4; } else if (e.z < .40) { grp = G_blue; want = vec3(.47, .63, .81); } else if (e.z < .66) { grp = G_teal; want = vec3(.47, .70, .70); } else if (e.z < .69 + shore * .18 + .05 * smoothstep(60., 10., d)) { grp = G_navy; want = vec3(.20, .31, .52); } else if (e.z < .9) { grp = G_white; want = vec3(.93, .91, .90); } else { grp = G_violet; want = vec3(.62, .60, .74); } }
  } else {
    vec2 fwd = to / max(d, .1); float step_ = max(1.2, dist * .07), beyond = (max(landAt(xz + fwd * step_).x, SEA) - uP.y) / (d + step_), here = (X.y - uP.y) / d; bool crest = here - beyond > .035 && d > 3. && nv < .42, green = plan.r > .5; rim = here - beyond > .02 && d > 6. && nv < .5;
    // Contours: the ground is ruled with arcs about the sun, fixed in the land, so they stay put as you walk. Every dash moves onto the nearest arc and takes that arc's colour.
    float wb = green ? 1.2 : 7.; vec2 wq = xz * .11 + 5.; float w0 = vnoise(wq); vec2 wg = vec2(vnoise(wq + vec2(.05, 0.)) - w0, vnoise(wq + vec2(0., .05)) - w0) * (.11 / .05);
    vec3 hub = E + SUN0 * (green ? 80. : 135.) - X; float rho = length(hub), gap = max(uCell, .035) * (green ? 5.2 : 3.1); hub = hub / rho - wb * vec3(wg.x, 0., wg.y); rho += wb * w0; vec3 t = hub - n * dot(n, hub); float tl = length(t); t /= max(tl, .05); float line = floor(rho / gap + .5); vec3 arc = normalize(cross(n, hub)), own = hash3(ivec3(int(line), uLevel, 5)); ring = arc;
    float along = dot(X, vec3(1., 0., .35)) / (gap * 9.) + own.x * 7.; vec3 patch_ = hash3(ivec3(int(line), int(floor(along)), 6 + uLevel));
    vec3 down = normalize(vec3(0., -1., 0.) + n * n.y + vec3(0., -1e-3, 0.)); float hatch = smoothstep(.10, .2, slope) * smoothstep(.42, .2, lit) * smoothstep(.50, .60, zone) * (1. - plan.r), dens = his ? .45 : 1.;
    if (plan.g > .22 && h.z < .62 && h.z > .30 && !crest) {              // a dark line where one rock meets the next
      vec2 q = mapAt(xz), o = vec2(1.6 / 832., 0.); vec2 gr = vec2(textureLod(uExtra3, q + o, 0.).g - textureLod(uExtra3, q - o, 0.).g, textureLod(uExtra3, q + o.yx, 0.).g - textureLod(uExtra3, q - o.yx, 0.).g); vec3 a = vec3(-gr.y, 0., gr.x); if (length(a) < .02) a = ring; ax = normalize(a - n * dot(a, n) + ring * (k.x - .5) * .15);
      grp = k.x < .5 ? G_navy : k.x < .75 ? G_black : G_earth; want = mix(vec3(.20, .20, .35), vec3(.44, .35, .46), k.y); L = c0 * mix(3., 5., k.y); W = c0 * mix(.18, .36, k.z); bias = .04; g *= step(e.y, plan.g * .75) * (his ? .35 : 1.);
    } else if (crest && h.z < .55) { grp = k.x < .55 ? G_navy : k.x < .8 ? G_black : G_earth; ax = normalize(cross(n, v)); L = c0 * 5.; W = c0 * .5; want = mix(vec3(.20, .20, .34), vec3(.36, .27, .36), k.y); bias = .05; g *= dens; }
    else if (h.z < .26) {                                              // the wash: broad, thin, a little uneven
      grp = green ? G_wash_green : lit < .22 ? G_wash_dark : G_wash_rock; L = c0 * mix(3., 5., k.y); W = c0 * mix(1., 1.6, k.z); ax = normalize(mix(ring, down, .3 * (k.x - .5))); want = cover * jit * (1. + .04 * (e.y - .5)); bias = -.03; if (e.z > .88 && !green) want = mix(want, vec3(.90, .84, .80), .55);      // here and there bare ground
    } else if (hatch > .5 && h.z < .52) { grp = k.x < .5 ? G_navy : k.x < .85 ? G_black : G_blue; ax = normalize(down + ring * (k.y - .5) * .12); L = c0 * mix(2.6, 4.6, k.y); W = c0 * .42; want = k.x < .85 ? vec3(.17, .18, .30) : vec3(.32, .42, .72); bias = .04; g *= his ? .4 : .9; }
    else if (h.z > .955 && !green && zone2 > .5) {                                   // a short dash of pure colour now and then
      g *= dens; L = c0 * mix(1.6, 2.8, k.y); W = c0 * mix(.42, .7, k.z); bias = .035; float w = fract(zone2 * 3. + k.x * .5); if (w < .34) { grp = G_red; want = vec3(.80, .33, .24); } else if (w < .62) { grp = G_yellow; want = vec3(.86, .74, .32); } else if (w < .82) { grp = G_teal; want = vec3(.26, .60, .53); } else { grp = G_blue; want = vec3(.33, .49, .80); }
    } else {
      float full_ = green ? .52 : mix(.80, .62, lit) * smoothstep(.28, .62, vnoise(xz * .21 + 31.) + .25 * (own.y - .5)); if (patch_.x > full_) return; g *= smoothstep(0., .2, dens * mix(.85, .40, smoothstep(.35, .8, zone2)) - e.y) * smoothstep(.02, .14, tl); if (g < .01) return;
      float move = clamp((rho - line * gap) / max(tl * tl, .06) * tl, -gap, gap); X += t * move; X.y = landAt(X.xz).x; vec3 v2 = X - uP; dist = length(v2); v = v2 / dist; ax = normalize(arc + t * (k.x - .5) * .22); bias = .03; float w = patch_.y; L = c0 * mix(3.2, 5.6, k.y); W = c0 * mix(.20, .46, patch_.z * patch_.z) * mix(.7, 1.35, k.z);
      if (green) { if (w < .30) { grp = G_red; want = vec3(.72, .42, .31); W *= 1.25; } else if (w < .46) { grp = G_earth; want = vec3(.60, .46, .28); } else if (w < .82) { grp = G_leaf; want = mix(vec3(.50, .55, .24), vec3(.40, .50, .28), k.z); } else if (w < .92) { grp = G_yellow; want = vec3(.84, .80, .42); } else { grp = G_teal; want = vec3(.38, .52, .42); } }
      else if (lit > .5) { if (w < .40) { grp = G_violet; want = mix(vec3(.60, .53, .62), vec3(.70, .62, .68), k.z); } else if (w < .62) { grp = G_earth; want = mix(vec3(.55, .39, .38), vec3(.68, .50, .42), k.z); } else if (w < .72) { grp = G_red; want = vec3(.76, .47, .37); } else if (w < .80) { grp = G_yellow; want = vec3(.82, .68, .42); } else if (w < .92) { grp = G_blue; want = mix(vec3(.44, .50, .68), vec3(.56, .62, .76), k.z); } else { grp = G_navy; want = vec3(.27, .29, .44); } }
      else { if (w < .34) { grp = G_violet; want = vec3(.46, .42, .57); } else if (w < .66) { grp = G_navy; want = vec3(.24, .29, .48); } else if (w < .84) { grp = G_blue; want = vec3(.36, .47, .72); } else { grp = G_earth; want = vec3(.42, .31, .36); } }
    }
    vec3 e1 = X + ax * L * .5, e2 = X - ax * L * .5; float off_ = max(abs(landAt(e1.xz).x - e1.y), abs(landAt(e2.xz).x - e2.y)) / L; L *= mix(1., .38, smoothstep(.035, .16, off_)); X.y += .01;   // short strokes where the rock turns
  }
  g *= max(seenByHim(X, e.y, his || sea), sea ? gone(e.y) : 0.); if (g < .01) return;
  ivec2 cell = ivec2(grp.x + int(fract(k.z * 7.31 + e.z * 3.7) * float(grp.y)), 0); vec4 rc = texelFetch(uTab, cell, 0), mean = texelFetch(uTab, cell + ivec2(0, 1), 0); float seed = fract(e.y * 7.7 + k.x);
  want = mix(want, want + (want - dot(want, vec3(.33))) * .7 + .06, b); L *= 1. + .45 * b; W *= 1. + .35 * b; W = max(W / clamp(nv, rim ? .8 : .28, 1.), dist * .0022); if (rim) L *= .7;
  if (!sea) { vec3 cw = normalize(cross(n, ax)) * W * .5, e3 = X + cw, e4 = X - cw; W *= mix(1., .35, smoothstep(.04, .20, max(abs(landAt(e3.xz).x - e3.y), abs(landAt(e4.xz).x - e4.y)) / W)); } want = sea ? dusk(want, seed) : duskLand(want, seed); if (sea && turned(seed) > .5) { float az = atan(to.x, to.y) - atan(uSun.x, uSun.z), m = exp(-az * az / .004); if (e.x < m) want = mix(vec3(.90, .77, .38), vec3(.97, .92, .70), k.y); }
  vTint = clamp(want / max(mean.rgb, .06), .06, 2.6);
  vec2 qv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 cr = normalize(cross(n, ax)); float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 P = E + (X - E) * fl + (ax * qv.x * L * .5 + cr * qv.y * W * .5) * fl, p = toView(P);
  vec3 ctr = toView(X); if (ctr.z < .12 || p.z < .06) return; gl_Position = proj(p); float lift = (.05 + bias + .012 * seed) * (1. + dist * .05) * fl; vec4 near = proj(vec3(p.xy, max(p.z - lift, .055))); gl_Position.z = near.z / near.w * gl_Position.w;
  vUV = rc.xy + (qv * vec2(k.y < .5 ? -1. : 1., seed < .5 ? -1. : 1.) * .5 + .5) * rc.zw; vQ = qv; vG = g; vSeed = seed;
}`, sh.atlasFrag(D)];

// ---------- his own marks, lying in the world where he saw them ----------
export const his = (D, sh, sun) => [sh.common(D) + light(sun) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in float a3;   // place, length | direction, width | normal, stroke | colour
uniform sampler2D uTab; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
void main() {
  ${none} vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.; vec3 X = a0.xyz, h = hash3(ivec3(gl_InstanceID, 8, 2)); if (cut(X) || (uMode == 0 && X.z < ZC + .1)) return; vec3 v = X - uP; float d = length(v), g = smoothstep(.10, .26, moved(X) + (h.x - .5) * .08); if (g < .01 || toView(X).z < .12) return;
  uint pk = floatBitsToUint(a3); vec3 want = vec3(pk & 255u, (pk >> 8u) & 255u, (pk >> 16u) & 255u) / 255., n = a2.xyz, ax = normalize(a1.xyz - n * dot(a1.xyz, n)), cr = normalize(cross(n, ax)); float nv = abs(dot(n, v / d)), b = beat(acos(clamp(dot(v / d, uSun), -1., 1.))) * uCalm;
  want = duskLand(mix(want, want + (want - dot(want, vec3(.33))) * .7 + .06, b), h.y); float L = a0.w * (1. + .2 * b), W = max(a1.w * (1. + .3 * b) * mix(1., .8 / clamp(nv, .35, 1.), smoothstep(4., 14., d)), d * .0020), fl = uMode == 0 ? flatten(X.z) : 1.; vec2 qv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec3 p = toView(E + (X - E) * fl + (ax * qv.x * L + cr * qv.y * W) * .5 * fl); if (p.z < .06) return; gl_Position = proj(p); vec4 near = proj(vec3(p.xy, max(p.z - (.10 + .02 * h.z) * (1. + d * .05) * fl, .055))); gl_Position.z = near.z / near.w * gl_Position.w;
  vec4 rc = texelFetch(uTab, ivec2(int(a2.w), 0), 0), mean = texelFetch(uTab, ivec2(int(a2.w), 1), 0); vTint = clamp(want / max(mean.rgb, .06), .06, 2.6); vUV = rc.xy + (qv * vec2(h.x < .5 ? -1. : 1., h.y < .5 ? -1. : 1.) * .5 + .5) * rc.zw; vQ = qv; vG = g; vSeed = h.z;
}`, sh.atlasFrag(D)];

// ---------- the light: rings, rays, clouds, far mountains, the sun's road, the moon ----------
// a0: place (angle from the sun and way round it, or azimuth and elevation), turn, type. a1: length, width (radians), stroke, seed. a2: colour.
// types: 0 wash, 1 ring dash, 2 ray, 3 cloud, 4 far mountains, 5 moon, 6 the road on the water, 7 the open sea.
// All that hangs in the sky lies on the far plane, so the order of painting decides what is on top. All of it is painted after his canvas, whose edge it covers; uTurn 0: the day, 1: the night over it.
export const sky = (D, sh, sun) => [sh.common(D) + light(sun) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in float a2; uniform sampler2D uTab; uniform int uTurn; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
void main() {
  ${none} vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.; int type = int(a0.w); bool open_ = fract(a0.w) > .1; float seed = a1.w, g = 1., L = a1.x, W = a1.y, b = 0., ph = fract(uTime * mix(.02, .045, fract(seed * 7.7)) * uCalm + seed * 3.1), fade = smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph));
  uint pk = floatBitsToUint(a2); vec3 want = vec3(pk & 255u, (pk >> 8u) & 255u, (pk >> 16u) & 255u) / 255., d, ax; bool polar = type == 1 || type == 2 || type == 5, water = type == 7; float n = turned(seed);
  if (polar) {
    vec3 S = uSun, right = normalize(cross(vec3(0., 1., 0.), S)), up = cross(S, right); float r = a0.x, breathe = 0.;
    if (type != 5) { b = beat(r) * uCalm; r += (ph - .5) * (.02 + .02 * r) + b * .02; g *= fade; L *= (type == 2 ? 1. + .28 * sin(uTime * .55 * uCalm - r * 5.) : 1.) * (1. + .3 * b); W *= 1. + .35 * b; g *= mix(1., type == 2 ? .35 : .8, n * step(seed * .7 + .15, .6)); }
    else { float on = smoothstep(.30, .62, uNight - seed * .25); g *= on; }
    vec3 side = right * cos(a0.y) + up * sin(a0.y), rho = -sin(r) * S + cos(r) * side; d = cos(r) * S + sin(r) * side; vec3 tau = cross(d, rho); ax = rho * cos(a0.z) + tau * sin(a0.z);
  } else {
    float az = a0.x, el = a0.y; if (type == 6) az += atan(uSun.x, uSun.z) + .0035 * sin(uTime * .9 * uCalm + a0.y * 60. + seed * 6.); if (type == 0) { g *= fade; az += (ph - .5) * .03; } if (type == 3) az += .012 * sin(uTime * .05 + seed * 2.) + uTime * .0003;
    d = vec3(cos(el) * sin(az), sin(el), cos(el) * cos(az)); vec3 east = vec3(cos(az), 0., -sin(az)), north = cross(d, east); if (north.y < 0.) north = -north; ax = east * cos(a0.z) + north * sin(a0.z); b = beat(acos(clamp(dot(d, uSun), -1., 1.))) * uCalm * (type == 0 ? .3 : .7);
    if (type == 6) { g *= .55 + .45 * smoothstep(-.6, .4, sin(uTime * 1.3 * uCalm + seed * 40.)); g = mix(g, 1., n * .7); }
  }
  if (water) { g *= fade; }
  bool low = d.y < -.0015; if ((!low && (type == 5 || (type < 2 && n > .01)) ? 1 : 0) != uTurn) return; vec3 base = uMode == 0 ? E : uP; float far = 772.; if (low) far = min(${f(SEA)} / d.y + (-base.y) / d.y, 772.) - (type == 6 ? .25 : 0.); if (low && far < 0.) return;
  vec3 X = base + d * far; vec2 q = onCanvas(base == E ? X : E + d * 700.);                       // inside his picture his own strokes do it
  vec2 qs = vec2(d.x / d.z * F + IMG.x * .5, HOR - d.y / d.z * F); if (type != 5 && !open_ && d.z > 0. && qs.x > 0. && qs.x < IMG.x && qs.y > 0. && qs.y < IMG.y) {
    float edge = clamp((min(min(qs.x, IMG.x - qs.x), qs.y) - 14. - 200. * fract(seed * 5.3)) / 14., 0., 1.), keep = uMode == 0 ? 1. : edge; if (type == 0 || type == 1) keep *= 1. - n; g *= low ? max(1. - keep, max(smoothstep(.08, .30, moved(X) + (fract(seed * 9.1) - .5) * .08), gone(seed))) : 1. - keep; }
  else if (uMode == 0 && type != 5) g *= smoothstep(.05, 1.3, uP.z / K);
  if (g < .01 || (uMode == 0 && (d.z < .1 || (low && X.z < ZC)))) return;
  vec3 v0 = normalize(d), cr = normalize(cross(v0, ax)); vec2 qv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float s = uMode == 0 ? flatten(max(X.z, .1)) : 1.; vec3 C = uMode == 0 ? E + (X - E) * s : X, P = C + (ax * qv.x * L + cr * qv.y * W) * .5 * far * s;
  vec3 a = toView(C); if (a.z < .1) return; gl_Position = proj(toView(P)); vec4 ac = proj(vec3(a.xy, a.z - .08 - .05 * seed - a.z * .004)); gl_Position.z = low ? ac.z / ac.w * gl_Position.w : gl_Position.w * FARTHEST;
  if (type != 5) { want = mix(want, want + (want - dot(want, vec3(.33))) * .7 + .03, b); vec3 nn = type == 6 ? mix(vec3(.88, .74, .36), vec3(.98, .93, .72), fract(seed * 13.)) : nightly(mix(want, vec3(.58, .57, .60) + .16 * exp(-max(d.y, 0.) * 5.), type == 0 ? .35 : type == 4 ? .2 : .62)); if (type < 5) nn += vec3(.17, .09, .06) * exp(-max(d.y, 0.) * 6.) * (.6 + .6 * fract(seed * 17.)) - vec3(.05, .05, .02) * smoothstep(.2, .9, d.y); if (low && (type == 7 || type < 3 && type > 0)) nn = nightly(mix(want, vec3(.34, .46, .60), .55)); want = mix(want, nn, n); }
  vec4 rc = texelFetch(uTab, ivec2(int(a1.z), 0), 0), mean = texelFetch(uTab, ivec2(int(a1.z), 1), 0); vTint = clamp(want / max(mean.rgb, .06), .06, 2.6); vUV = rc.xy + (qv * vec2(1., seed < .5 ? -1. : 1.) * .5 + .5) * rc.zw; vQ = qv; vG = g; vSeed = seed;
}`, sh.atlasFrag(D)];
