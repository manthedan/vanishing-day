// Paul Cézanne, Mont Sainte-Victoire. A mountain, a valley and a pine, built out of planes: small groups of parallel strokes, each group turning one way.
import { clamp, mix, ease, random, breathe, textureInSteps } from '../../engine/gl.js';
import { vec } from '../../engine/brush.js';
import { land, E2 } from './land.js';
import { grow } from './things.js';
const lie = land.toString().replace(/^[\s\S]*?=>/, '').replace(/\bz < 18\. \? \.16 : 1\./, 'z < 18. ? .16 : 1.'), g1 = (v) => (Number.isInteger(v) ? v + '.' : String(v));
const EY2 = land(E2.x, E2.z) + 1.6, SKY2 = [.54, .59, .54], X0 = -130, Z0 = -70, EXT = 260;

// Shared by several shaders. E2 is where Cézanne stood for the Courtauld picture, some fifty metres from where he stood for this one.
const spot = `
const vec3 P2 = vec3(${g1(E2.x)}, ${EY2.toFixed(4)}, ${g1(E2.z)}); const float C2 = ${Math.cos(E2.yaw).toFixed(6)}, S2 = ${Math.sin(E2.yaw).toFixed(6)}, F2 = ${g1(E2.F)}, HOR2 = ${g1(E2.HOR)}; const vec2 IMG2 = vec2(1600., ${g1(E2.H)});
float near2() { return uMode == 0 ? 0. : 1. - smoothstep(2.4, 10., distance(uP, P2)); }                       // 1 standing on his spot
float morph() { return uMode == 0 ? 0. : 1. - smoothstep(9., 37., distance(uP.xz, P2.xz)); }                   // 1904 -> 1887
vec3 in2(vec3 X) { vec3 v = X - P2; return vec3(v.x * C2 - v.z * S2, v.y, v.x * S2 + v.z * C2); }
float clear2(vec3 X, float seed) {                                                                            // 0 where the Courtauld picture's own strokes stand instead
  float n = near2(); if (n < .3) return 1.; vec3 l = in2(X); if (l.z < 1.) return 1.; vec2 q = vec2(l.x / l.z * F2 + 800., HOR2 - l.y / l.z * F2); vec2 e = min(q, IMG2 - q);
  return 1. - clamp((min(e.x, e.y) - 26. - 210. * seed) / 16., 0., 1.) * (1. - smoothstep(1., 2.2, distance(uP, P2) + (seed - .5) * .6));      // only right at the spot: a step aside, and the world shows through where his pine hid it
}
`;
const map = `
vec2 mapAt(vec2 xz) { vec2 m = (xz - vec2(${X0}., ${Z0}.)) / ${EXT}.; return .999 * (1. - abs(mod(m, 2.) - 1.)) + .0005; }   // ground.png: colours above, the road below (signed distance, direction); mirrored past its edge
vec3 landColour(vec2 xz) { vec2 m = mapAt(xz); return textureLod(uGround, vec2(m.x, clamp(m.y * .5, .001, .499)), 0.).rgb; }
`;

export default {
  about: {
    who: 'Paul Cézanne', title: 'Mont Sainte-Victoire', when: 'near Aix-en-Provence, about 1904',
    lines: ['Oil on canvas. The Cleveland Museum of Art.', 'He painted this mountain more than sixty times.', '', 'Go down through the trees to the valley, or', 'follow the bank to the left and find his pine.'],
    credit: 'Scans: The Cleveland Museum of Art; The Courtauld, London.',
  },
  frame: { H: 1274, HOR: 800, HW: 1.7, EYE: 2.4 },
  files: { mount: 'mount.bin', view2: 'view2.bin', courtauld: 'courtauld.jpg' },
  height: land, strip: '.02, .35', terrain: `float x = p.x, z = p.y; return ${lie};`,
  reach: 380, rings: 8, cover: 1, skyish: 0, full: 44,
  sound: { wind: .5, leaves: .25 }, light: [1, .97, .9], sky: false,
  sway: `float swayOf(float kind, vec3 X) { return kind == 9. ? .45 : kind >= 10. && kind < 14. ? .22 : 0.; }`,
  fade: spot + `vec2 fadeOf(float kind) { return kind == 8. ? mix(vec2(.34, .62), vec2(-.6, -.35), morph()) : vec2(.36, .66); }`,
  tone: map + `vec3 tone(vec3 X) {                                                 // the first, thin lay-in: broad rubbed patches, bare canvas here and there
    float d = distance(X, uP); vec2 p = mat2(.88, .48, -.48, .88) * X.xz * .9; p += .5 * vec2(vnoise(p * 1.3), vnoise(p * 1.3 + 40.)); vec3 r = hash3(ivec3(ivec2(floor(p * vec2(1., 2.2))), 77)); r = mix(r, vec3(.5), smoothstep(30., 90., d)); vec3 c = landColour(X.xz); float l = dot(c, vec3(.3, .6, .1)); c = mix(c, vec3(1.06, 1., .92) * l, .45 * step(c.r, c.b)) * (.78 + .22 * r.x);
    float a = r.y < .6 ? .5 : 1.25; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * X.xz; float hair = vnoise(q * vec2(3., 26.)) * .6 + vnoise(q * vec2(9., 70.)) * .4; c *= 1. + (hair - .5) * .3 * (1. - smoothstep(5., 26., d)); return mix(c, vec3(.80, .74, .62) * (.9 + .2 * hair), .3 * smoothstep(.55, .62, vnoise(X.xz * .8) * .8 + hair * .2)); }`,

  // ---------- the ground: plots of parallel patches. Each plot has one direction and one colour, and its strokes shift the colour in steps ----------
  lay: spot + map + `void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    float cs = 1.05 * pow(1.66, float(uLevel)); vec2 p = mat2(.88, .48, -.48, .88) * xz / cs; p += .35 * vec2(vnoise(p * .8), vnoise(p * .8 + 40.)); ivec2 id = ivec2(floor(p)); vec2 f = fract(p) - .5; vec3 c = hash3(ivec3(id, uLevel + 300));
    vec2 mid = xz - (mat2(.88, -.48, .48, .88) * f) * cs * .8; vec3 want = landColour(mid); vec2 m = mapAt(xz); vec3 R = textureLod(uGround, vec2(m.x, clamp(m.y * .5 + .5, .501, .999)), 0.).rgb;
    float l0 = dot(want, vec3(.3, .6, .1)); want = mix(want, vec3(1.10, 1., .93) * l0, .7 * smoothstep(-.02, .06, want.b - want.r) * (1. - smoothstep(58., 70., xz.y))); float sd = (R.r - .5) * 16. + (e.y - .5) * .3, valley = smoothstep(58., 70., xz.y), green = smoothstep(-.02, .05, want.g - want.r), lum = dot(want, vec3(.3, .6, .1)); vec2 way = normalize(R.gb * 2. - 1. + 1e-4);
    float an = c.x < .42 ? .5 : c.x < .75 ? 1.15 : -.55; an += (c.y - .5) * .5; float across = dot(f, vec2(-sin(an), cos(an))), st = floor((across + .5) * 4.) / 4. - .375;
    s.L *= mix(1.75, 1.55, valley); s.thin = 1.28; s.heff = mix(2.3, 1.7, smoothstep(2., 5., d)) * max(1., .85 * (uP.y - s.y) / 1.6); s.tint = .85; { vec2 gr = vec2(terrain(xz + vec2(.5, 0.)) - terrain(xz - vec2(.5, 0.)), terrain(xz + vec2(0., .5)) - terrain(xz - vec2(0., .5))); vec3 to = uP - vec3(xz.x, s.y, xz.y); float face = clamp(dot(normalize(vec3(-gr.x, 1., -gr.y)), to) / max(to.y, .35), 1., 4.); s.heff *= face; s.L *= pow(face, .25); }      // a slope that faces you shows more ground
    s.bias = .02 * float(uLevel);
    s.ax = normalize(vec3(cos(an) + (k.x - .5) * .2, 0., sin(an) + (k.y - .5) * .2)); if (c.z < .26 && valley < .5 && lum > .34) { s.flat_ = false; s.phi = (c.x < .6 ? 1.12 : 1.42) + (k.y - .5) * .2; }
    if (valley > .5) { s.ax = normalize(vec3(1., 0., -.16 + (c.x - .5) * .5)); s.thin = 1.05; }
    float raised = green * (1. - valley) * smoothstep(1.5, 3., sd);
    if (raised > .3) { s.flat_ = false; s.phi = (c.x < .7 ? .45 : -.4) + (k.y - .5) * .3; s.y += (.05 + .3 * k.x * k.x) * raised; s.sway = .25; }
    if (green > .5) s.grp = valley > .5 && uLevel > 1 && h.z < .7 ? G_field_green : lum < .28 ? G_green_dark : lum < .42 ? (h.z < .6 ? G_green_mid : G_earth_green) : (h.z < .5 ? G_green_light : G_earth_green);
    else if (want.b > want.r * .98) s.grp = h.z < .6 || uLevel < 3 ? G_earth_blue : G_mount_blue;
    else if (lum > .60) s.grp = valley > .5 && uLevel > 1 && h.z < .6 ? G_field_ochre : G_earth_light;
    else if (want.r - want.g > .17 && lum < .46) s.grp = G_earth_red;
    else s.grp = valley > .5 && uLevel > 1 && h.z < .5 ? G_field_ochre : G_earth_orange;
    want *= 1. + st * .30 + (c.z - .5) * .12; want += vec3(1., .1, -1.) * st * .07;
    if (sd < 0.) { s.flat_ = true; s.ax = normalize(vec3(way.x, 0., way.y) + vec3(k.x - .5, 0., k.y - .5) * .3); s.L *= .9; s.y += .01; s.bias += .03; s.grp = h.z < .75 ? G_earth_light : G_earth_orange; s.sway = 0.; if (sd > -.3 && k.z < .3) { s.grp = G_earth_blue; want *= .75; s.thin = .7; } }
    float worn = trodden(xz); if (worn > .5) { s.flat_ = true; s.grp = G_earth_light; s.sway = 0.; }
    ivec2 me = ivec2(0); vec4 mr, mc; float best = -9.;                 // of four strokes the one nearest in colour, and near by the one with paint enough to be looked at closely
    for (int i = 0; i < 4; i++) { ivec2 m1 = ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z + float(i) * .377) * float(s.grp.y)), 0); vec4 r1 = texelFetch(uTab, m1, 0), c1 = texelFetch(uTab, m1 + ivec2(0, 1), 0); float sc = -length(c1.rgb - want) + 1.3 * min(r1.w * 66., 1.) * (1. - smoothstep(6., 16., d)); if (sc > best) { best = sc; me = m1; mr = r1; mc = c1; } } s.grp = ivec2(me.x, 1);
    float asp = clamp(mr.w / mr.z * mc.a, .13, .5); s.thin = max(asp * s.thin, valley > .5 ? .2 : .40) / asp;     // broad patches, however thin the stroke was
    vec3 own = mc.rgb, X = vec3(xz.x, s.y, xz.y); float nz = .86 + .28 * vnoise(xz * .05 + 30.); s.toward = want / max(own, .05) / nz;
    s.g *= clear2(X, e.x);
  }`,
  solidTint: spot + `vec3 solidTint(vec3 tint, vec3 X, vec3 n, float seed) { float c = clear2(X, seed); vG *= c; if (c < .02) gl_Position = vec4(2, 2, 2, 1); return tint; }`,
  skyTint: spot + `uniform vec3 uSkyA, uSkyB; out vec3 vOwn; vec3 skyTint(vec3 tint, vec3 dir, float seed) {   // towards the greyer, warmer sky of the Courtauld picture
    float m = smoothstep(0., 1., morph() * 1.5 - .5 * fract(seed * 5.3)); vOwn = texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb; vec3 c = vOwn * tint; float k = dot(c, vec3(.3, .6, .1)) / dot(uSkyA, vec3(.3, .6, .1)); return mix(c, uSkyB * mix(1., k, .8) + (c - uSkyA * k) * .3, m);
  }`,

  programs(D, def, sh, R) {
    const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('the engine has changed: ' + a); return s.replace(a, b); }, ground = sh.groundStrokes(D, def, R);
    ground[0] = swap(ground[0], 'float seenOnly = guard(X, L, e.y);', 'float seenOnly = max(guard(X, L, e.y), X.z > 30. ? smoothstep(.03, .10, moved(X) + (e.y - .5) * .04) : 0.);');      // he could not see the valley from up here, so it need not wait
    const plain = [swap(sh.atlasFrag(D), 'in vec3 vTint;', 'in vec3 vTint, vOwn;')].map((s) => swap(s, 'o = vec4(t.rgb * vTint * (1. + br * .16 * mag), a);', 'float k = dot(t.rgb, vec3(.3, .6, .1)) / max(dot(vOwn, vec3(.3, .6, .1)), .02); o = vec4(max(vTint * k + (t.rgb - vOwn * k) * .55, 0.) * (1. + br * .16 * mag), a);'))[0];   // for strokes that change colour a good deal: the new colour, with the old stroke's lights and hairs
    ground[0] = swap(ground[0], 'target = mix(target, seen, .5 * (1. - blue));', '');                                    // and the map already has his colours

    const sky = sh.skyStrokes(D, def), common = sh.common(D, def.terrain), frag = sh.atlasFrag(D), off = 'gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.;', corner = 'vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;';
    const guard = `float held(vec3 X, float seed, float span) {                                                  // stay out of the painter's own view until somebody is inside
      vec2 q = onCanvas(X); if (X.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) return uMode == 0 ? 0. : smoothstep(0., 1., (uP.z - ZC) / 3. - seed * .6 + abs(uP.x) * .2);
      if (uMode == 0) { float o = max(max(-q.x, q.x - 1.) * IMG.x, max(-q.y, q.y - 1.) * IMG.y); return X.z < ZC + .5 ? 0. : mix(smoothstep(.45, 1., o * X.z / (F * span * .5)), 1., smoothstep(.1, 1.3, uP.z / K)); } return 1.; }`;
    const cv = sh.canvasStrokes(D, def);
    cv[0] = swap(swap(cv[0], 'uniform float uShow;', 'uniform float uShow; out vec3 vLook;'), 'vQ = q; vG = g; vSeed = h.z;', `vLook = vec3(1.);
  if (a1.z == 8. && uMode > 0) {                                      // the mountain is looked at again: each plane of it turns a little warmer or cooler as you move
    vec2 p = mat2(.9, .43, -.43, .9) * a0.xy / vec2(92., 60.); float ph = hash3(ivec3(ivec2(floor(p + .3 * h.xy)), 91)).x * 6.283, da = atan(X.x - uP.x, X.z - uP.z) - atan(X.x - E.x, X.z - E.z), turn = sin(da * 11. + distance(uP, E) * .035 + ph) - sin(ph);
    turn += .3 * sin(uTime * .13 * uCalm + ph) * smoothstep(.01, .05, moved(X)); vLook = (1. + vec3(.075, .012, -.065) * turn) * (1. + .03 * turn);
  }
  vQ = q; vG = g; vSeed = h.z;`); cv[1] = swap(swap(cv[1], 'vAsp, vField;', 'vAsp, vField; in vec3 vLook;'), 'o = vec4(c, a);', 'o = vec4(c * vLook, a);');
    return {
      ground, canvas: [swap(cv[0], 'float g = sky ? 1. :', 'float g = sky ? 1. - smoothstep(0., .25, morph() * 1.6 - .1 - h.x) :'), cv[1]],      // his blue sky of 1904 makes way as you come to the other one
      sky: [sky[0].replaceAll('400.', '820.').replace('(ph - .5) * a1.x * .6', '(ph - .5) * a1.x * .3'), plain],
      // The mountain. Every stroke knows its place in both pictures, and passes from one to the other as you walk between the two spots.
      mount: [common + spot + guard + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; layout(location = 4) in vec4 a4; layout(location = 5) in vec4 a5; layout(location = 6) in vec4 a6; layout(location = 7) in vec4 a7;
uniform sampler2D uTab; out vec2 vUV, vQ; out vec3 vTint, vOwn; out float vG, vSeed;
void main() { ${off} ${corner} vOwn = vec3(1);
  float fh = a4.w, seed = a0.w, m = morph(); m = smoothstep(0., 1., clamp(m * 1.7 - .7 * fh, 0., 1.)); bool line = a5.w > .5;
  vec3 X = mix(a0.xyz, a1.xyz, m); if (cut(X)) return; vec3 ax = normalize(mix(a2.xyz, a3.xyz, m)), n = mix(a4.xyz, a5.xyz, m), v0 = toView(X); if (v0.z < 1.) return;
  float g = held(X, seed, a2.w); g *= clear2(X, seed); if (g < .01) return;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; float turn = 0.;
  if (line) { vec2 a = vec2(dot(ax, uR), dot(ax, uU)) - v0.xy / v0.z * dot(ax, uFw); a = normalize(a); vec2 o = (a * q.x * a2.w * .5 + vec2(-a.y, a.x) * q.y * a3.w * .5) * fl; gl_Position = projCard(C, o, -4. * fl); }
  else {
    n = normalize(n); vec3 n0 = n, eye = normalize(uP - X); if (dot(n, eye) < 0.) n = -n; n = normalize(n * .55 + eye); ax = normalize(ax - n * dot(ax, n)); vec3 cr = normalize(cross(n, ax)), P = C + (ax * q.x * a2.w * .5 + cr * q.y * a3.w * .5) * fl, v = toView(P); if (v.z < .5) return;
    gl_Position = proj(v); vec4 b = proj(vec3(v.xy, v.z * 1.05 + (seed - .5) * 3. * fl)); gl_Position.z = b.z / b.w * gl_Position.w;
    vec3 T = normalize(cross(vec3(0., 1., 0.), n0)); float da = asin(clamp(dot(normalize(uP - X), T), -1., 1.)) - asin(clamp(dot(normalize(mix(E, P2, m) - X), T), -1., 1.)); turn = sin(da * 11. + fh * 6.283) - sin(fh * 6.283);   // a plane changes colour as you go round it, as if he were looking again
  }
  vec4 r = texelFetch(uTab, ivec2(int(a1.w), 0), 0); vec3 own = texelFetch(uTab, ivec2(int(a1.w), 1), 0).rgb, want = mix(a6.rgb, a7.rgb * vec3(1.15, 1.07, 1.), m);
  float slow = sin(uTime * .11 * uCalm + fh * 6.283 + seed * .5); want *= 1. + vec3(.10, .01, -.10) * (turn + .22 * slow); want *= 1. + .05 * turn;
  vTint = mix(own, want, .92); vOwn = own; vUV = r.xy + (q * vec2(1., fract(seed * 7.) < .5 ? -1. : 1.) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = seed;
}`, plain],
      // Contour lines. Each egg of leaves is outlined where it turns away from the eye, wherever the eye is: broken off, and drawn again.
      line: [common + spot + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2;   // middle, angle | half sizes, stroke | length, width, seed, wind
uniform sampler2D uTab; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;
void main() { ${off} ${corner}
  if (uMode == 0) return; q.x = float(gl_VertexID >> 1) / 4. - 1.; q.y = float(gl_VertexID & 1) * 2. - 1.;
  vec3 S = (uP - a0.xyz) / a1.xyz; float s2 = dot(S, S); if (s2 < 1.6) return; vec3 u = normalize(cross(vec3(0., 1., 0.), S)), v = normalize(cross(S, u)); float size = (a1.x + a1.y) * .5, th = a0.w + q.x * a2.x * .5 / size, h = sqrt(1. - 1. / s2) * (mix(.86, 1.02, a2.z) + (fract(a2.z * 31.) - .5) * .09 * q.x);
  vec3 n = S / s2 + h * (cos(th) * u + sin(th) * v), t = (cos(th) * v - sin(th) * u) * a1.xyz, X = a0.xyz + n * a1.xyz; vec3 vw = toView(X); if (vw.z < .3 || cut(a0.xyz)) return;
  float g = smoothstep(.2, .55, moved(a0.xyz) + (a2.z - .5) * .15) * clear2(a0.xyz, a2.z) * smoothstep(1.6, 2.6, s2); if (a0.z < ZC) g = 1.; if (g < .01) return;
  vec2 a = vec2(dot(t, uR), dot(t, uU)) - vw.xy / vw.z * dot(t, uFw); a /= max(length(a), 1e-4);
  gl_Position = projCard(X, vec2(-a.y, a.x) * q.y * a2.y * .5 + vec2(gust(a0.xz) * a2.w * .02, 0.), .25);
  vec4 r = texelFetch(uTab, ivec2(int(a1.w), 0), 0); vec3 own = texelFetch(uTab, ivec2(int(a1.w), 1), 0).rgb; vTint = clamp(mix(vec3(.09, .11, .13), vec3(.12, .18, .25), fract(a2.z * 13.)) / max(own, .05), .4, 1.6);
  vUV = r.xy + (q * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = a2.z;
}`, frag],
      // The Courtauld picture, stroke by stroke, laid while you come up to the place he painted it from.
      view2: [common + spot + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; out vec2 vUV, vQ; out float vG, vSeed, vAsp;
void main() { ${corner} gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vG = vSeed = vAsp = 0.;
  vec3 h = hash3(ivec3(gl_InstanceID, 5, 17)); float n = near2(), z = a1.y, kind = mod(a1.z, 100.), late = kind == 1. ? .0 : kind == 8. ? .08 : kind == 3. ? .2 : .32; if (kind == 1. || kind == 8.) late += .27 * (1. - smoothstep(50., 130., abs(a0.x - mix(60., 200., a0.y / 1156.)) - 110. * h.x));      // beside the trunk, only when it stands where he saw it
  float g = smoothstep(0., .22, n * 1.25 - late - .68 * h.y); if (a1.z > 99.) g *= 1. - smoothstep(.9, 2.1, distance(uP, P2) + (h.x - .5) * .6); if (g < .01) return; vec2 e = min(a0.xy, IMG2 - a0.xy); g *= clamp((min(e.x, e.y) - 6. - .5 * a0.w - 200. * h.z) / 16., 0., 1.); if (g < .01) return;
  vec2 dir = vec2(cos(a0.z), -sin(a0.z)), o = dir * q.x * a0.w * .5 + vec2(dir.y, -dir.x) * q.y * a1.x * .5; vUV = (a0.xy + vec2(o.x, -o.y)) / IMG2;
  float sw = (kind == 9. ? 1. : kind == 10. ? .6 : 0.); if (sw > 0.) { float gs = gust(a0.xy * .012) * .085 * sw; o = mat2(cos(gs), -sin(gs), sin(gs), cos(gs)) * o + vec2(gs * a0.w * .25, 0.); }
  vec3 l = vec3((a0.x - 800.) / F2, (HOR2 - a0.y) / F2, 1.) * z, w = l + vec3(o / F2 * z, 0.); vec3 C = P2 + vec3(l.x * C2 + l.z * S2, l.y, -l.x * S2 + l.z * C2), W = P2 + vec3(w.x * C2 + w.z * S2, w.y, -w.x * S2 + w.z * C2);
  vec3 v = toView(W), a = toView(C); if (a.z < .2) return; gl_Position = proj(v); vec4 ac = proj(vec3(a.xy, a.z * (.88 - .0006 * a1.w))); gl_Position.z = ac.z / ac.w * gl_Position.w; vQ = q; vG = g; vSeed = h.z; vAsp = a0.w / a1.x;
}`, sh.common(D) + `
uniform sampler2D uExtra; in vec2 vUV, vQ; in float vG, vSeed, vAsp; out vec4 o;
void main() { if (vUV.x < .002 || vUV.x > .998 || vUV.y < .003 || vUV.y > .997) discard;
  float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.)), m = min(((1. - abs(vQ.x)) * vAsp - .55 * br) * 2., (1. - abs(vQ.y) - .22 * br2) * 2.);
  m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.); float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard; o = vec4(texture(uExtra, vUV).rgb, a); }`],
    };
  },
  async setup(w) {
    const at = w.scene.atlas, R = at.ranges;
    {                                                                   // the mountain's strokes, unpacked
      const d = new DataView(await w.files.mount.arrayBuffer()), n = d.byteLength / 36, o = w.state.mount = new Float32Array(n * 32), r = random(3), s = (i) => (d.getUint8(i) - 128) / 127;
      for (let i = 0; i < n; i++) { if (!(i & 255)) await breathe(); const b = i * 36, p = (k) => d.getInt16(b + k * 2, true) / 50, q = b + 12, fl = d.getUint8(q + 19), L = d.getUint16(b + 34, true) / 100; o.set([p(0), p(1), p(2), r(), p(3), p(4), p(5), d.getUint16(b + 32, true), s(q), s(q + 1), s(q + 2), L, s(q + 3), s(q + 4), s(q + 5), (fl >> 1) / 8, s(q + 6), s(q + 7), s(q + 8), d.getUint8(q + 18) / 255, s(q + 9), s(q + 10), s(q + 11), fl & 1, d.getUint8(q + 12) / 255, d.getUint8(q + 13) / 255, d.getUint8(q + 14) / 255, 0, d.getUint8(q + 15) / 255, d.getUint8(q + 16) / 255, d.getUint8(q + 17) / 255, 0], i * 32); }
    }
    await breathe();
    { const u = new Uint16Array(await w.files.view2.arrayBuffer()), o = w.state.view2 = new Float32Array(u.length); for (let i = 0; i < u.length; i += 8) { if (!(i & 8191)) await breathe(); o.set([u[i] / 10, u[i + 1] / 10, u[i + 2] / 1000, u[i + 3] / 10, u[i + 4] / 10, u[i + 5] / 100, u[i + 6], u[i + 7]], i); } }
    // The sky: groups of parallel strokes over the whole dome, each group one colour of the painter's sky, shifting in steps.
    const { w: W, h: H, d: px } = await w.pixels('sky'), half = H / 2, rnd = random(9), list = ['sky_blue', 'sky_teal', 'sky_green'].flatMap((n) => Array.from({ length: R[n][1] }, (_, i) => R[n][0] + i)), out = []; const { packTint } = await import('../../engine/brush.js');
    for (const [N, L, Wd, m] of [[620, .20, .078, 8], [1500, .118, .044, 8]]) for (let i = 0; i < N; i++) {
      if (!(i & 63)) await breathe(); const s = mix(-.05, .9995, (i + rnd()) / N), az = (i * 2.399963 + rnd() * .2) % (2 * Math.PI) - Math.PI, el = Math.asin(s), d = [Math.cos(el) * Math.sin(az), s, Math.cos(el) * Math.cos(az)], east = vec.unit([d[2], 0, -d[0]]); let north = vec.cross(d, east); if (north[1] < 0) north = north.map((v) => -v);
      const ix = Math.min(W - 1, ((az / 2 / Math.PI + .5) * W) | 0), iy = clamp(((90 - el * 180 / Math.PI) / 96 * half) | 0, 0, half - 1), a = (iy * W + ix) * 4, b = ((iy + half) * W + ix) * 4, own = .5 * Math.atan2(px[b + 1] / 127.5 - 1, px[b] / 127.5 - 1), th = mix(own, rnd() < .7 ? 1.0 : 2.2, .45) + (rnd() - .5) * .5, ca = Math.cos(th), sa = Math.sin(th), j0 = 1 + (rnd() - .5) * .2, tw = rnd(), turn = tw < .16 ? [1.35, 1.03, .92] : tw < .30 ? [1.4, .97, 1.02] : tw < .42 ? [.8, .92, 1] : [1, 1, 1], way = rnd() < .5 ? -1 : 1;
      for (let j = 0; j < m; j++) {
        const u = ((j >> 1) - (m / 2 - 1) / 2) * Wd * .82, v = ((j & 1) - .5) * L * .8 + (rnd() - .5) * L * .4, e = ca * v - sa * u, n = sa * v + ca * u, q = vec.unit([0, 1, 2].map((k) => d[k] + east[k] * e + north[k] * n)), st = way * ((j >> 1) / (m / 2 - 1) - .5), f = j0 * (1 + st * .17), col = [px[a] * f * turn[0] + st * 9, px[a + 1] * f * turn[1], px[a + 2] * f * turn[2] - st * 7]; let best = 1e9, pick = 0;
        for (let k = 0; k < 9; k++) { const c = list[rnd() * list.length | 0], t = at.strokes[c], er = Math.abs(t[4] - col[0]) + Math.abs(t[5] - col[1]) + Math.abs(t[6] - col[2]) + rnd() * 14; if (er < best) { best = er; pick = c; } }
        const t = at.strokes[pick]; out.push(...q, th + (rnd() - .5) * .14, L * (.75 + .5 * rnd()), Wd * (.85 + .4 * rnd()), pick, rnd(), packTint(...[0, 1, 2].map((k) => clamp(mix(1, col[k] / Math.max(t[4 + k], 12), .8), .4, 1.7))));
      }
    }
    w.skyData = new Float32Array(out);
  },
  *solids(b, w) { yield* grow(b, w); },
  async build(w, { buffer, UNIT, unpack, addTexture }) {
    w.B.mount = buffer(w.state.mount, [4, 4, 4, 4, 4, 4, 4, 4], true); await breathe(1); w.B.line = buffer(new Float32Array(w.state.lines), [4, 4, 4], true); w.B.view2 = buffer(w.state.view2, [4, 4], true);
    const i = await unpack(w.files.courtauld, matchMedia('(pointer: coarse)').matches ? 1600 : 0); await breathe(1); addTexture(UNIT.uExtra, await textureInSteps(i)); i.close?.();
  },
  uniforms(u, w, V, gl) { if (u.uSkyB) { gl.uniform3fv(u.uSkyA, w.scene.skyA); gl.uniform3fv(u.uSkyB, SKY2); } },
  draw(w, V, gl) {
    if (V.t <= .3) return; const inst = (n, b) => { w.use(w.P[n], V); gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); }; inst('mount', w.B.mount);
    if (V.mode) { w.use(w.P.line, V); gl.bindVertexArray(w.B.line.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, w.B.line.n); if (Math.hypot(V.pos[0] - E2.x, V.pos[2] - E2.z) < 11) inst('view2', w.B.view2); }
  },
  // Nobody walks through a trunk, a wall or a tree, or off the edge of the picture.
  walk(x, z, S, w) {
    for (const [cx, cz, r] of w.state.blocks ?? []) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (d < r) { const k = d > 1e-3 ? r / d : 1; x = d > 1e-3 ? cx + dx * k : cx + r; z = cz + dz * k; } }
    for (const [cx, cz, a, hw, hd] of w.state.boxes ?? []) { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dz = z - cz; let u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < hw && Math.abs(v) < hd) { if (hw - Math.abs(u) < hd - Math.abs(v)) u = Math.sign(u || 1) * hw; else v = Math.sign(v || 1) * hd; x = cx + u * c + v * s; z = cz - u * s + v * c; } }
    return [clamp(x, -88, 88), clamp(z, -52, 139)];
  },
  tour: [[0, .8, -6.1, -.09, 0], [4, .2, -2, -.02, 0], [7, 0, 0, 0, 0], [9.5, 0, 0, 0, 0], [13.5, .1, 5.2, 0, 0], [16, 0, 7.4, -.35, .02], [19.5, -3, 9.6, -.9, .03], [23, -6.2, 12, -1.2, .02], [28, -10, 15, -3.95, -.02], [29.5, -10.6, 15.3, -3.95, -.02], [34.5, -15, 17.1, -1.0, .02],
    [40.5, -24, 19, -.35, 0], [47, -34, 19, .02, .01], [53, -42.6, 17.8, .10, .01], [56, -46, 18, .15, 0], [64, -46, 18, .15, 0]],
};
