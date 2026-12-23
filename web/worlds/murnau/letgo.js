// How things let go. Shader parts for Murnau: what a wall, a roof line, the sky and the forms of 1912 do as the visitor walks on.
// uFar: how far the visitor has come, 0 in the street, 1 on the hilltop. uNear: 1 when they stand where the hill ends. uStride: metres walked.
export const laws = `
uniform float uFar, uNear, uStride;
// How far a thing has let go, 0..1. s: its own place along the walk. Things further on let go completely, the street only half: from the hill you can still tell it is a village.
float loose(float s) { s = clamp(s, 0., 1.); float e = mix(1., .62, clamp(s / .65, 0., 1.)); return mix(.56, 1., smoothstep(0., .55, s)) * smoothstep(.12, e, uFar); }
float edge(float x) { return 99.6 + 1.1 * sin(x * .31 + 1.) + .5 * sin(x * .83); }                                   // here the hill ends
float turned(vec3 d) { float t = clamp(uFar * (.86 + .52 * d.z), 0., 1.), n = .7 * vnoise(d.xz * 3.1 + d.y * 3. + 20.) + .3 * vnoise(d.xz * 8. - d.y * 6. + 50.); return smoothstep(0., .35, (t - .1) / .72 * 1.35 - n); }   // how much of the sky this way has gone back to bare canvas
mat3 about(vec3 k, float a) { float c = cos(a), s = sin(a), t = 1. - c; return mat3(c + k.x * k.x * t, k.x * k.y * t + k.z * s, k.x * k.z * t - k.y * s, k.x * k.y * t - k.z * s, c + k.y * k.y * t, k.y * k.z * t + k.x * s, k.x * k.z * t + k.y * s, k.y * k.z * t - k.x * s, c + k.z * k.z * t); }
`;

// The same as the engine's: keeps invented strokes out of the painter's own view.
export const guard = `
float guard(vec3 X, float reach, float seed) {
  vec3 v = X - E; vec2 q = onCanvas(X); float mv = moved(X);
  if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { float side = over() * (1. - clamp((min(q.x, 1. - q.x) * IMG.x - 30. - 130. * seed) / 14., 0., 1.)); return max(smoothstep(.15, .5, mv + (seed - .5) * .15), side); }
  if (uMode == 0 && v.z > ZC) { float o = max(max(-q.x, q.x - 1.) * IMG.x, max(-q.y, q.y - 1.) * IMG.y); return mix(smoothstep(.45, 1., o * v.z / (F * reach * .5)), 1., smoothstep(.1, 1.3, uP.z / K)); }
  return 1.;
}
`;

// Behind the strokes: the sky turns into bare canvas, and past the edge of the hill there is only that, all the way down.
export const background = (D, def, sh) => {
  const [v, f] = sh.background(D, def), swap = (s, a, b) => { if (!s.includes(a)) throw new Error('background: ' + a); return s.replace(a, b); }; let g = f.replace(/vec3 skyAt\(vec3 d\)[^\n]*\n/, '');
  g = swap(g, 'void main() {', `uniform sampler2D uExtra2;
vec3 skyAt(vec3 d) {
  float el = asin(clamp(d.y, -1., 1.)), x = atan(d.x, d.z) / 6.2831853 + .5; vec3 a = textureLod(uSky, vec2(x, clamp((90. - degrees(el)) / 96., .004, .99) * .5), 0.).rgb, b = textureLod(uExtra2, vec2(x, clamp(.5 - el / 3.14159, .004, .996) * .5), 0.).rgb;
  float t = turned(d); if (d.y < 0.) t = mix(t, 1., smoothstep(-.02, -.2, d.y)); return mix(a * .82, b * .97, t);
}
void main() {
  float haze = 0.;`);
  g = swap(g, `if (p.y < terrain(p.xz) + 0.) break; k *= 1.16; }`, `if (p.y < terrain(p.xz) && p.z < edge(p.x)) break; k *= 1.16; if (d.y > 0. && p.y > 24.) k = 999.; } if (k <= REACH) { float a = k / 1.16; for (int i = 0; i < 6; i++) { float m = .5 * (a + k); vec3 p = uP + d * m; if (p.y < terrain(p.xz) && p.z < edge(p.x)) k = m; else a = m; } }`); g = swap(g, `if (d.y < .06)`, `if (d.y < .55)`); g = swap(g, 'c = tone(X);', 'c = tone(X); haze = smoothstep(80., 160., k) * max(turned(d), smoothstep(.12, .4, uFar)); c = mix(c, skyAt(normalize(vec3(d.x, max(d.y, .02), d.z))), haze);'); g = swap(g, 'gl_FragDepth = k > 0. &&', 'gl_FragDepth = k > 0. && haze < .5 &&');
  g = swap(g, `d.y < -.004 ? REACH : 0.`, `d.y < -.004 && uP.z + d.z * REACH < edge(uP.x + d.x * REACH) ? REACH : 0.`);
  return [v, g];
};

// Houses, trees, fences, hills: every stroke belongs to a part (a wall, a roof, one shutter, one outline), and each part lets go in its own way.
// uExtra3, one column per part: 0 centre, place on the walk | 1 where it slips to, how late | 2 its own right, kind | 3 its own up, share that stays | 4 foot of the building, lean | 5 lean direction, turning, phase, rounding | 6 half width, half height, radius it rounds to, drift | 7 bend, stretch, thicker
export const thingsV = `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; layout(location = 4) in vec4 a4;
// place, rank | direction, length | normal (0 = faces the viewer), width | stroke and tint of 1908, stroke and tint of 1912 | place in the part, part, 1 = hidden from E + 2 x layer
uniform sampler2D uTab, uExtra3; uniform float uFull; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
vec4 P(int id, int k) { return texelFetch(uExtra3, ivec2(id, k), 0); }
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.;
  vec3 X = a0.xyz, n = a2.xyz, ax = a1.xyz; bool faces = dot(n, n) < .25; if (faces && (cut(X) || (uMode == 0 && X.z < ZC + .1))) return;
  int id = int(a4.z + .5); vec4 c = P(id, 0), u = P(id, 2); float kind = u.w, layer = floor(a4.w * .5), hid = a4.w - 2. * layer, d = distance(X, uP), l = loose(c.w), L = a1.w, W = a2.w, seed = fract(a0.w * 97.31 + a3.x * .137), sd2 = fract(seed * 57.13 + a0.w * 7.7);
  float keep = clamp(uFull * max(1., a1.w * 1.7) / d, kind == 1. ? .55 : .2, 1.), grow = pow(keep, -.5), g = smoothstep(0., .12, keep * 1.12 - a0.w); if (g < .01) return; L *= grow; W *= grow;
  if (hid < .5) g *= guard(X, L, seed);
  vec4 v = P(id, 3); if (v.w < 1.) { float gone = (1. - v.w) * smoothstep(.55, .98, l); g *= 1. - smoothstep(0., .1, gone * 1.12 - sd2); }
  if (g < .01) return;
  float T = uTime * uCalm; vec4 r5 = P(id, 5), r6 = P(id, 6);
  if (kind == 3.) {                                                    // smoke: puffs that climb, spread and are gone
    float ph = fract(T * .045 + a0.w); X += vec3(ph * ph * 1.6 + sin(ph * 7. + T * .3) * .22 * ph, ph * 3.4, ph * .6) + (a1.xyz) * .5 * ph; L *= .5 + 1.5 * ph; W *= .5 + 1.5 * ph; g *= smoothstep(0., .1, ph) * (1. - smoothstep(.6, 1., ph)); ax = normalize(vec3(sin(a0.w * 40.), cos(a0.w * 23.), .2));
  }
  if (kind == 4.) { float s = sin(T * 1.7 + a4.x * 3. + r5.z) * .6 + sin(T * 2.9 + a4.x * 5.) * .3; X += n * s * .16 * (r6.y - a4.y); ax = normalize(ax + n * s * .16); }     // washing on the line
  float big = 1.;
  if (l > .001) {
    vec4 slip = P(id, 1), b = P(id, 4), r7 = P(id, 7); vec3 U = u.xyz, V = v.xyz, N = cross(U, V), at = c.xyz, o = X - at; float ph = r5.z, w = mix(.13, .29, fract(ph * 3.7)), S = T * w + ph + uStride * .14;
    float t = smoothstep(.2 + .32 * slip.w, .7 + .3 * slip.w, l), z = dot(o, N); vec2 q = vec2(dot(o, U), dot(o, V));
    if (kind == 1.) {                                                  // a line: it stretches, bends, thickens and swings
      float k = q.x / r6.x, bend = r7.x * t; q.x *= 1. + r7.y * t; q.y += bend * (1. - k * k) + bend * .22 * sin(k * 4.6 + S * 2.) * (1. - k * k * .4); ax = normalize(U * dot(ax, U) * r6.x * (1. + r7.y * t) + V * (dot(ax, V) * r6.x + sign(dot(ax, U)) * bend * (-2. * k + 1.01 * cos(k * 4.6 + S * 2.))));
      L *= 1. + r7.y * t * 1.1; big = 1. + r7.z * t;
    } else if (kind == 2.) { o *= 1. + .25 * t; q = vec2(dot(o, U), dot(o, V)); z = dot(o, N) * (1. - .8 * t); big = 1. + .3 * t; }
    else {                                                             // a face: its corners round off until it is a loose patch of colour
      vec2 p = q / r6.xy; float m = max(abs(p.x), abs(p.y)), e = length(p), a = atan(p.y, p.x); vec2 disc = e > 0. ? p / e * m * r6.z * (1. + .17 * sin(a * 2. + ph) + .11 * sin(a * 3. - ph * 2. + S * .5)) : p; q = mix(q, disc, t * r5.w);
    }
    float turn = t * r5.y * (.55 * sin(S) + .3 * sin(S * .37 + 1.)); mat3 M = about(normalize(vec3(sin(ph * 5.), 1.7, cos(ph * 5.))), turn); vec3 side = M * (U * q.x + V * q.y + N * z); ax = M * ax; n = M * n;
    at += slip.xyz * t + t * r6.w * vec3(sin(S * 1.3), sin(S * 1.7 + 1.), cos(S)); vec3 to = at - uP; float near = length(to); at += to / max(near, .3) * t * 1.3 * (1. - smoothstep(1., 5., near)) * step(kind, 2.5) * step(near, 30.);     // it makes way for you
    X = at + side; float high = max(X.y - b.y, 0.), lean = b.w * smoothstep(0., .8, l) * (1. + mix(.12, .42, step(.5, b.w)) * sin(S * .8)) * (.35 + high * .13); X.x += cos(r5.x) * lean * high; X.z += sin(r5.x) * lean * high; ax = normalize(ax + vec3(cos(r5.x), 0., sin(r5.x)) * ax.y * lean * 1.5);   // and the house bows
  }
  float late = smoothstep(.28, .86, l), swap = step(mix(fract(r5.z * 7.13), sd2, .3), late * 1.02 - .01); int k = int(mix(a3.x, a3.z, swap) + .5); W *= big; if (kind == 1.) W = min(W, .02 + .045 * d); L *= 1. + .25 * swap;
  vec3 v0 = toView(X); if (v0.z < .12) return; if (l > .001 && dot(n, n) > .25) g *= mix(1., smoothstep(.08, .34, abs(dot(n, normalize(X - uP)))), smoothstep(.3, .7, l)); if (g < .01) return; vec4 r = texelFetch(uTab, ivec2(k, 0), 0); uint p = floatBitsToUint(swap > .5 ? a3.w : a3.y);
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; float far = 6e-5 * v0.z * v0.z, over = layer * (.05 + .0022 * v0.z + far);      // far: what the card can still tell apart grows with the square of the distance, so the steps between the strokes of one wall do too
  if (faces) {
    if (kind != 1.) { float close = min(1., .5 * length(v0) / max(L, .001)); L *= close; W *= close; }      // leaves in your face stay the size of a brush mark, as in the engine's solids
    vec2 a = vec2(dot(ax, uR), dot(ax, uU)) - v0.xy / max(v0.z, .1) * dot(ax, uFw); float al = length(a); a = al > 1e-3 ? a / al : vec2(1., 0.); vec2 off = (a * q.x * L * clamp(al, .5, 1.2) * .5 + vec2(-a.y, a.x) * q.y * W * .5) * fl; gl_Position = projCard(C, off, (seed * .04 + over) * fl);
  } else {
    vec3 cr = normalize(cross(n, ax)); if (!trim(X, ax * L * .5, cr * W * .5, q)) return; vec3 Q = C + (ax * q.x * L * .5 + cr * q.y * W * .5) * fl, w = toView(Q); if (w.z < .06) return;
    gl_Position = proj(w); vec4 b = proj(vec3(w.xy, max(w.z - (.012 + (.03 + far) * seed + over) * fl - .0015 * w.z * seed, .055))); gl_Position.z = b.z / b.w * gl_Position.w;
  }
  vUV = r.xy + (q * vec2(1., seed < .5 ? -1. : 1.) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = seed; vTint = vec3(p & 255u, (p >> 8u) & 255u, (p >> 16u) & 255u) / 128.;
}`;

// The dome: first the sky of 1908, then, stroke by stroke, the bare canvas of 1912. It lies on the far plane, so what is painted later lies on top: the later sky first, and in each the strokes in the order of s2, in which they come and go.
export const skyV = `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in float a2; uniform sampler2D uTab; uniform int uLate; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.; vec3 dir = a0.xyz; if (uMode == 0 && dir.z < .1) return;
  float t = turned(dir), s2 = fract(a1.w * 31.7), g; if (dir.y < 0.) t = mix(t, 1., smoothstep(-.02, -.2, dir.y)); g = uLate == 1 ? smoothstep(0., .1, t * 1.1 - s2) : 1. - smoothstep(0., .1, t * 1.1 - s2); if (g < .01) return;
  vec3 east = normalize(vec3(dir.z, 0., -dir.x) + vec3(1e-4, 0., 0.)), north = cross(dir, east); if (north.y < 0.) north = -north;
  float ph = fract(uTime * mix(.028, .05, fract(a1.w * 7.7)) * uCalm + a1.w); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., ax = vec2(cos(a0.w), sin(a0.w)) * (cos(a0.w) < 0. ? -1. : 1.);
  vec2 off = ax * (q.x * a1.x * .5 + (ph - .5) * a1.x * .5) + vec2(-ax.y, ax.x) * q.y * a1.y * .5; g *= smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph));
  vec3 X = E + dir * 400.; float s = uMode == 0 ? flatten(max(X.z, .1)) : 1.; vec3 base = uMode == 0 ? E : mix(E, uP, smoothstep(3.2, 12., length(uP.xz))), C = base + dir * 400. * s, a = toView(C); if (a.z < .1 || g < .01) return;
  gl_Position = proj(toView(C + (east * off.x + north * off.y) * 400. * s)); gl_Position.z = gl_Position.w * FARTHEST;
  vec4 r = texelFetch(uTab, ivec2(int(a1.z), 0), 0); vUV = r.xy + (q * .5 + .5) * r.zw; vQ = q; vSeed = a1.w; vG = g; uint p = floatBitsToUint(a2); vTint = vec3(p & 255u, (p >> 8u) & 255u, (p >> 16u) & 255u) / 128.;
}`;

// The forms of Improvisation 26, cut out of the scan. uExtra4, one column per form: 0 centre, when it arrives | 1 how far it strays, 1 | 2 turning, phase | 3 its facing, 1 = a line 2 = the ground of the picture, 1 = belongs to the picture, how far it steps aside once the visitor is up there and the village should be seen
export const formsV = `
layout(location = 0) in vec4 b0; layout(location = 1) in vec4 b1; layout(location = 2) in vec4 b2; layout(location = 3) in vec4 b3;
// from the centre, u | half the stroke, v | half width, angle, form, layer | length and width in the scan, random, size
uniform sampler2D uExtra4; out vec2 vUV, vQ; out float vG, vSeed, vAsp;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vG = vSeed = 0.; vAsp = 1.; if (uMode == 0) return; int id = int(b2.z + .5);
  vec4 c = texelFetch(uExtra4, ivec2(id, 0), 0), dr = texelFetch(uExtra4, ivec2(id, 1), 0), tn = texelFetch(uExtra4, ivec2(id, 2), 0), k = texelFetch(uExtra4, ivec2(id, 3), 0);
  float rim = min(min(b0.w, 1. - b0.w) * 1600., 723. - abs(b1.w * 2892. - (b1.w > .5 ? 2169. : 723.))), ground = step(1.5, k.y), gather = ground > .5 ? 1. : uNear * k.z, freed = 1. - gather, g = ground > .5 ? smoothstep(0., .12, (uNear - .25) / .7 * 1.12 - b3.z) : smoothstep(0., .12, (uFar - c.w) / .15 * 1.12 - b3.z); g *= mix(1., clamp((rim - 8. - 130. * sqrt(fract(b3.z * 13.7))) / 16., 0., 1.), gather); if (g < .01) return;
  vec3 at = c.xyz + vec3(k.w, abs(k.w) * .45, 0.) * uNear, o = b0.xyz, A = b1.xyz, N = vec3(-sin(b2.y), -cos(b2.y), 0.) * b2.x;
  if (freed > .001) {
    float T = uTime * uCalm, S = T * mix(.10, .21, fract(tn.w * 1.9)) + tn.w + uStride * .16; at += dr.xyz * freed + freed * vec3(.5 * sin(S * 1.3), .45 * sin(S * 1.7 + 2.), .5 * cos(S * 1.1));
    vec3 to = at - uP; float d = length(to), face = atan(to.x, to.z) * .72; at += to / max(d, .3) * freed * 3.4 * (1. - smoothstep(2., 9., d));      // it makes way for you
    mat3 M = about(vec3(0., 1., 0.), freed * (face + tn.y * 1.6 * sin(S * .9))) * about(vec3(1., 0., 0.), freed * tn.x * .5 * sin(S * .7 + 1.)) * about(vec3(0., 0., 1.), freed * tn.z * .5 * sin(S * .55 + 2.)); o = M * o; A = M * A; N = M * N;
    float w = (k.y > .5 ? .05 : .02) * freed; o += normalize(o + 1e-3) * length(o) * w * sin(length(o) * 1.4 - S * 5.);
  }
  vec3 C = at + o, a = toView(C); if (a.z < .15) return; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  gl_Position = proj(toView(C + A * q.x + N * q.y)); vec4 ac = proj(vec3(a.xy, a.z * (1. - .0008 * b2.w))); gl_Position.z = ac.z / ac.w * gl_Position.w;
  vec2 dir = vec2(cos(b2.y), sin(b2.y)); vec2 off = dir * q.x * b3.x * .5 + vec2(-dir.y, dir.x) * q.y * b3.y * .5; vUV = vec2(b0.w, b1.w) + off / vec2(1600., 2892.); vQ = q; vG = g; vSeed = b3.z; vAsp = b3.x / b3.y;
}`;
export const formsF = `
uniform sampler2D uExtra; in vec2 vUV, vQ; in float vG, vSeed, vAsp; out vec4 o;
void main() {
  if (vUV.x < .001 || vUV.x > .999 || vUV.y < .001 || vUV.y > .999) discard;
  float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.)), m = min(((1. - abs(vQ.x)) * vAsp - .55 * br) * 2., (1. - abs(vQ.y) - .22 * br2) * 2.);
  m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.); float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard; o = vec4(texture(uExtra, vUV).rgb, a);
}`;
