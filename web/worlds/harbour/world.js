// Berthe Morisot, The Harbor at Lorient. A still harbour in morning light, her sister Edma in white on the parapet, thin masts and their reflections.
// The water is painted from what really stands above it, wherever you look from. Walk far enough, look back, and someone is painting where you came in.
import { clamp, mix, ease, breathe } from '../../engine/gl.js';
import { emptyArray } from '../../engine/world.js';
import { makePlan, keep, floor, MAP, MAPU, AIR, SEA, THICK, N } from './plan.js';
import { Wash, washMain, washMirror, skyMirror, MOVE, GUARD, TURNED, DEPTH, MOVERS } from './wash.js';
import { pool, touches, mirrorTarget } from './water.js';
import { town } from './town.js';
import { makeMoving, stepMoving, EASEL } from './moving.js';

let W = null;                                                              // this world, once it is laid out
const swap = (s, a, b) => { if (!s.includes(a)) console.warn('harbour: the engine changed, look at', a); return s.replace(a, b); };
const ROCKS = [21, 22, 23, 24, 25, 26, 27, 28, 29], F = 1600 * 3.2 / 3.6, HOR = 467;
const fromFrame = (x, z) => Math.hypot(Math.max(Math.abs(x) - .5, 0), z - 2);

// The bare ground between the strokes, and what grows or lies where.
const SOIL = `
// x: 0 grass and earth, 1 the sandy quay, 2 cobbles, 3 mud at the water
float kindOf(vec2 p, vec4 m, float r) {
  if (m.b > .3 && m.r < m.b * (.42 + .3 * r)) return 3.;
  if (p.x < -24. && p.y > -31.) return p.x < -44.6 + r * .8 || (p.y > 4.4 && p.y < 11.6 && p.x < -42.) ? 2. : 1.; if (p.y > 71. && p.x < 26. + 6. * r) return 1.; return 0.;
}
vec3 soil(vec2 p, vec4 m, float r) {
  float k = kindOf(p, m, r), a = vnoise(p * .55 + 3.), b = vnoise(p * .13 + 9.), c = vnoise(p * 2.3);
  if (k == 3.) return mix(p.x < -20. ? vec3(.62, .50, .33) : vec3(.50, .42, .27), vec3(.38, .33, .24), smoothstep(.45, .0, m.r / m.b) * .8 + .2 * a);
  if (k == 1.) return mix(vec3(.80, .71, .53), vec3(.70, .59, .42), a * .7 + .3 * smoothstep(.45, .7, b)) * (.95 + .1 * c);
  if (k == 2.) return mix(vec3(.74, .68, .57), vec3(.64, .59, .52), a) * (.95 + .1 * c);
  vec2 w = onWall(p); float path = smoothstep(1.5, .4, abs(w.y - THICK - 1.35 - .5 * a)) * step(w.x, 8.) * step(-60., w.x), dry = smoothstep(.40, .66, b * .6 + a * .4);
  float far = vnoise(p * .06 + 21.) * .6 + vnoise(p * .19 + 2.) * .4;
  vec3 g = mix(vec3(.57, .47, .29), vec3(.65, .55, .36), dry); g = mix(g, vec3(.60, .585, .30), .85 * smoothstep(.48, .62, far)); g = mix(g, vec3(.46, .39, .26), .5 * smoothstep(.52, .78, c * .4 + a * .6)); return mix(g, vec3(.56, .46, .32), .75 * path);
}
`;

// What the painter's own strokes hide from where she stood, finely enough that a thin mast hides nothing.
async function screen(w) {
  const C = w.canvasData, G = 400, q = 4, H = Math.ceil(w.D.H / q), z = new Float32Array(G * H).fill(1e5), { F: f, W: wide, HOR: hor, EYE: eye, ZC } = w.D;
  for (let i = 0; i < C.length; i += 8) {
    if (!(i & 4095)) await breathe(); if (C[i + 4] < 7) continue; const x = C[i] / q, y = C[i + 1] / q, c = Math.cos(C[i + 2]), d = Math.sin(C[i + 2]), l = C[i + 3] * .46 / q, b = C[i + 4] * .42 / q, rx = Math.abs(c) * l + Math.abs(d) * b, ry = Math.abs(d) * l + Math.abs(c) * b, Z = C[i + 5];
    for (let j = Math.max(0, Math.ceil(y - ry - .5)); j <= Math.min(H - 1, y + ry - .5); j++) for (let k = Math.max(0, Math.ceil(x - rx - .5)); k <= Math.min(G - 1, x + rx - .5); k++) { const u = k + .5 - x, v = j + .5 - y; if (Math.abs(u * c + v * d) < l && Math.abs(v * c - u * d) < b && Z < z[j * G + k]) z[j * G + k] = Z; }
  }
  w.hidden = (p, L = .3) => {
    if (p[2] < ZC + .2) return true; const far0 = Math.min(2.24, Math.max(1, Math.sqrt(p[2] / 26))), r = Math.max(L * far0 * .56 / p[2] * f, 3), x = p[0] / p[2] * f + wide / 2, y = hor - (p[1] - eye) / p[2] * f, far = p[2] * .996 - .05; if (x + r < 0 || x - r > wide || y + r < 0 || y - r > w.D.H) return false;
    for (const s of [0, .5, 1]) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [.6, .6], [-.6, .6]]) { const i = (x + a * r * s) / q | 0, j = (y + b * r * s) / q | 0; if (i < 0 || j < 0 || i >= G || j >= H || z[j * G + i] > far) return false; }
    return true;
  };
}

export default {
  about: {
    who: 'Berthe Morisot', title: 'The Harbor at Lorient', when: 'Lorient, summer 1869',
    lines: ['Oil on canvas, 43.5 × 73 cm. National Gallery of Art,', 'Washington. The woman in white is her sister Edma.', '', 'Follow the parapet, cross the plank bridge,', 'then look back at where you came in. And look again.'],
    credit: 'Scan: National Gallery of Art, Washington (Ailsa Mellon Bruce Collection), public domain.',
  },
  frame: { H: 937, HOR, HW: 1.8, EYE: 1 },
  files: { ground: null }, skyish: 0, light: [1, .985, .95], sound: { wind: .35, water: .8 }, full: 26, cover: 1,
  height: (x, z) => (W ? floor(W, x, z) : 0),
  eye: (x, z) => { const t = ease(.5, 3.4, fromFrame(x, z)), y = W ? floor(W, x, z) : 0; return mix(1 - y, 1.6, t); },
  walk: (x, z, S, w) => (w.state.plan ? keep(w, x, z, S) : [x, z]),
  tone: 'vec3 tone(vec3 X) { return vec3(.6, .55, .4); }',
  sway: 'float swayOf(float kind, vec3 X) { return kind == 10. ? .12 : 0.; }',
  fade: `vec2 fadeOf(float kind) { if (kind == 3.) return vec2(.12, .34); if (kind == 7. || kind == 8.) return vec2(.46, .72); if (kind == 6.) return vec2(.36, .66); return vec2(.38, .70); }`,
  sky: { size: 1.02, pull: .74, jitter: .16, layers: [[7000, 1.55], [21000, 1.05]] }, skyFollow: [3.2, 12],

  // her sky is thin and even: each stroke is drawn most of the way to the colour of the air around it
  skyTint: AIR + `vec3 skyTint(vec3 tint, vec3 dir, float seed) { 
    if (dir.z > .2) {                                                      // over her own sky they only come as you walk away from the frame
      vec2 q = vec2(dir.x / dir.z * F / IMG.x + .5, (YT - E.y - dir.y / dir.z * ZC) / (YT - YB)); if (q.x > .004 && q.x < .996 && q.y > .004 && q.y < 1.) vG *= smoothstep(0., .25, (uMode == 0 ? 0. : smoothstep(.2, 4., distance(uP.xz, vec2(0., 2.)))) * 1.3 - fract(seed * 13.7) - .04);
    }
    vec3 air = airAt(dir) * (.975 + .05 * fract(seed * 41.3)), own = texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb; return mix(tint, air / max(own, vec3(.05)), .93); }`,

  background: (D, def, sh) => [sh.common(D) + `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`, sh.common(D) + sh.rays + DEPTH + MAPU + `const float THICK = ${THICK};` + AIR + SOIL + `
uniform sampler2D uPaint; out vec4 o;
void main() {
  vec3 d = normalize(ray()), c = airAt(d); float k = 0.; vec4 m;
  if (d.y < .03) {
    float a = .3, b = .3; for (int i = 0; i < 58; i++) { vec3 p = uP + d * b; if (p.y < landH(mapAt(p.xz))) { k = b; break; } a = b; b *= 1.13; if (b > 460.) break; }
    if (k > 0.) { for (int i = 0; i < 6; i++) { float h = (a + b) * .5; vec3 p = uP + d * h; if (p.y < landH(mapAt(p.xz))) b = h; else a = h; } k = b; m = mapAt((uP + d * k).xz); if (m.r < .3 && uP.y + d.y * k < SEA + .2 && mapAt((uP + d * (SEA - uP.y) / d.y).xz).r <= .12) k = 0.; }
  }
  if (k > 0.) {
    vec3 X = uP + d * k; c = soil(X.xz, m, .5); bool wall = m.b < .3 && m.r < .5 && X.y < m.g - .15; if (wall) c = mix(vec3(.62, .52, .36), vec3(.40, .35, .25), smoothstep(-2.4, -2.9, X.y)); c *= .84 + .2 * vnoise(X.xz * vec2(1.3, 3.1));
    vec2 q = onCanvas(X); if (X.z > ZC - .2 && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)))) c = mix(textureLod(uPaint, q, 5.).rgb, c, wall || m.b > .3 && m.r < m.b ? 1. : smoothstep(.02, uMode > 0 ? .06 : .2, moved(X)));
  }
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(q, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); }
  gl_FragDepth = k > 0. && (uMode > 0 || uT > .99) ? depthOf(sunk(k, uP.y - (uP + d * k).y) * dot(d, uFw)) : 1.; o = vec4(c, 1.);
}`],

  lay: MAP + `const float THICK = ${THICK};` + SOIL + `
  void dye(inout Lay s, vec3 col, vec3 k, vec3 e, float pull) { vec3 own = texelFetch(uTab, ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 1), 0).rgb; s.toward = col / max(own, .04); s.tint = pull; }
  void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec4 m = mapAt(xz); s.grp = G_earth; if (m.r < .10) { s.g = 0.; return; } vec2 w = onWall(xz); if (w.y > -.4 && w.y < THICK + .05 && w.x > -46. && w.x < .4) { s.g = 0.; return; }
    if (xz.x < -28. && xz.x > -31. && xz.y > 23. && xz.y < 25.2) { s.g = 0.; return; }
    float t = kindOf(xz, m, h.z), n1 = vnoise(xz * .9 + 3.), n2 = vnoise(xz * .23 + 8.); vec3 c = soil(xz, m, h.z) * (.95 + .10 * k.y); s.y = landH(m) + .012 + .02 * k.y; s.heff = 1.9; s.thin = .8;
    vec2 g = vec2(mapAt(xz + vec2(1., 0.)).r - mapAt(xz - vec2(1., 0.)).r, mapAt(xz + vec2(0., 1.)).r - mapAt(xz - vec2(0., 1.)).r); vec2 shoreDir = length(g) > .3 ? normalize(vec2(-g.y, g.x)) : vec2(1., 0.);
    if (m.b < .3 && m.r < .62) { s.grp = h.z < .6 ? G_ochre : G_stone; s.ax = vec3(shoreDir.x, 0., shoreDir.y); s.L *= .9; s.thin = .7; dye(s, mix(vec3(.84, .75, .57), vec3(.70, .60, .44), k.y * .8), k, e, .85); return; }    // coping stones
    if (t == 3.) { s.grp = h.z < .55 ? G_earth : xz.x < -20. ? G_ochre : G_grass; s.ax = normalize(vec3(shoreDir.x, 0., shoreDir.y) + vec3(k.y - .5, 0., e.z - .5) * .4); s.L *= 1.15; dye(s, c, k, e, .8); return; }
    if (t == 1.) {                                                        // the promenade: long level touches of ochre and cream, a rosy one now and then
      s.grp = h.z < .74 ? G_ochre : h.z < .88 ? G_dress : G_warm; s.ax = normalize(vec3(.35, 0., 1.) + vec3(k.y - .5, 0., e.z - .5) * .45); s.L *= 1.9; s.thin = .6; if (h.z > .74) c = mix(c, h.z < .88 ? vec3(.87, .81, .66) : vec3(.77, .63, .50), .5); if (e.y > .95) c *= .84; dye(s, c, k, e, .95); return;
    }
    if (t == 2.) { s.grp = h.z < .6 ? G_stone : h.z < .85 ? G_dress : G_ochre; float a = k.y * 6.28; s.ax = vec3(cos(a), 0., sin(a)); s.ax = normalize(s.ax * .8 + vec3(0., 0., 1.)); s.L *= 1.25; s.thin = .8; s.heff = 2.3; if (e.y > .88) c *= 1.08; if (e.y < .10) c *= .88; dye(s, c, k, e, .95); return; }
    // grass and earth, scrubbed on in broad flat touches, yellow-green over brown
    float green = smoothstep(.02, .10, c.g / c.r - .86); s.grp = h.z < .45 * green ? G_grass : h.z < .62 ? G_stone : G_ochre; float a = 1.1 + 2.4 * (n2 - .5) + (k.y - .5) * .35; s.ax = vec3(cos(a), 0., sin(a)); s.L *= 2.6; s.heff = 2.3; s.thin = .42; dye(s, c * (.97 + .05 * k.y), k, e, .97);
    if (e.z < .012 + .02 * green && d < 14. && w.y > 1.) { s.flat_ = false; s.phi = (k.y - .5) * 1.5; s.L *= .26; s.y += s.L * .3; s.sway = .7; s.thin = .8; s.grp = G_grass; dye(s, mix(c, vec3(.60, .56, .30), .5), k, e, .85); }
  }`,

  programs(D, def, sh, R) {
    const [vs, fs] = sh.canvasStrokes(D, def), [sv, sf] = sh.solidStrokes(D, def);
    let c = swap(vs, 'uniform float uShow;', 'uniform vec4 uRock[9]; uniform float uShow;');
    c = swap(c, 'vec3 h = hash3(ivec3(gl_InstanceID, 3, 9));', `float roll = 0.; int boat = int(a1.z) - 21; if (boat >= 0 && boat < 9) { vec4 r = uRock[boat]; roll = r.y * smoothstep(.5, 1., uT); vec2 p = X.xy - vec2(r.x, ${SEA}.); X.xy = vec2(r.x, ${SEA}. + r.z * smoothstep(.5, 1., uT)) + p + vec2(-p.y, p.x) * roll; }   // her boats rock at their moorings
  vec3 h = hash3(ivec3(gl_InstanceID, 3, 9));`);
    c = swap(c, 'g *= smoothstep(0., .15, uShow * 1.15 - h.y);', `if (a1.z == 7. || a1.z == 8.) g = 1. - smoothstep(-.08, .08, turned(X) + (h.x - .5) * .2 - .56); g *= smoothstep(0., .15, uShow * 1.15 - h.y);`); c = swap(c, 'void main() {', TURNED + 'void main() {');
    c = swap(c, 'float cs = cos(sway)', 'if (a1.z == 3.) { float off = -13. - 7. * h.y * h.y - dot(X.xz - vec2(1.364, 4.), vec2(.819, -.574)); g *= mix(1., smoothstep(-.6, .6, off), smoothstep(.01, .06, moved(X)) * (1. - smoothstep(22., 32., dot(X.xz - vec2(1.364, 4.), vec2(.574, .819))))); } if (a1.z == 3.) slide = vec2(sin(uTime * .8 * uCalm + X.z * .21 + h.x * 5.) * len * .045, 0.) * live; sway -= roll; float cs = cos(sway)');
    // the same strokes as the engine's solids, but every one belongs to a thing that moves
    let m = swap(sv, 'uniform sampler2D uTab; uniform float uFull;', MOVE + GUARD.replace('float guard(', 'float guard2(') + TURNED + GUARD.replace('float guard(', 'float guard3(').replace('moved(X)', 'turned(X)') + 'uniform sampler2D uTab; uniform float uFull;'), cut = m.indexOf('void main() {'), head = m.slice(0, cut), body = m.slice(cut);
    body = swap(body, 'vec3 X = a0.xyz; if (cut(X)', `int mv = int(a3.w * .5 + .01); vec3 X = place(mv, a0.xyz); vec4 A1 = vec4(swing(mv, a1.xyz), a1.w), A2 = vec4(swing(mv, a2.xyz), a2.w); if (X.y < -900.) return; if (mv > 1 && dot(A2.xyz, A2.xyz) > .25 && dot(A2.xyz, uP - X) < 0.) return; if (cut(X)`);
    body = swap(body, 'if (a3.w < .5) g *= guard(X, L, seed);', 'if (mod(a3.w, 2.) < .5) g *= mv == 1 || mv == 2 ? guard3(X, L, seed, .40, .56) : guard2(X, L, seed, .15, .5);').replaceAll('a1.', 'A1.').replaceAll('a2.', 'A2.').replaceAll('swing(mv, A1.', 'swing(mv, a1.').replaceAll('swing(mv, A2.', 'swing(mv, a2.').replaceAll(', A1.w), A2 = vec4', ', a1.w), A2 = vec4').replace(', A2.w); if (X.y', ', a2.w); if (X.y');
    body = swap(body, 'vTint = solidTint(', 'if (mv == 2) { float s = max(0., dot(normalize(A2.xyz), vec3(-.451, .621, -.641))); vSeed = seed; } vTint = (mv == 2 ? .80 + .30 * max(0., dot(normalize(A2.xyz), vec3(-.451, .621, -.641))) : 1.) * solidTint(');
    const [gv, gf] = sh.groundStrokes(D, def, R), soft = swap(gf, 'o = vec4(t.rgb', 't.rgb = mix(t.rgb, textureLod(uAtlas, vUV, 4.).rgb, .8); o = vec4(t.rgb');
    return {
      canvas: [c, fs], ground: [gv, soft], movers: [head + body, sf], washMain: washMain(D, sh), washMirror: washMirror(D, sh), skyMirror: skyMirror(D, sh), pool: pool(D, sh), touches: touches(D, sh, R),
      // the picture on her easel: this one, stroke by stroke
      easel: [sh.common(D) + `layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1;    // place on the picture, angle, length | width, number, shape, 1 = Edma herself
uniform vec2 uCount; out vec2 vUV, vQ; out float vG, vSeed, vAsp; flat out float vHer;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., dir = vec2(cos(a0.z), sin(a0.z)), off = dir * q.x * a0.w * .5 + vec2(-dir.y, dir.x) * q.y * a1.x * .5; vec2 at = a0.xy + off; vG = a1.y < uCount.x ? 1. : a1.y < uCount.x + 1. ? uCount.y : 0.; vUV = at / IMG; vQ = q; vSeed = a1.z; vHer = a1.w; vAsp = a0.w / a1.x;
  vec3 up = vec3(0., ${Math.cos(EASEL.tilt).toFixed(5)}, ${Math.sin(EASEL.tilt).toFixed(5)}), n = vec3(0., -up.z, up.y), X = vec3(${EASEL.c.join(', ')}) + vec3(1., 0., 0.) * (at.x / IMG.x - .5) * ${EASEL.w} + up * (.5 - at.y / IMG.y) * ${EASEL.h} - n * (.008 + .006 * a1.y / 1600.);
  vec3 v = toView(X); gl_Position = proj(v); if (vG < .01 || v.z < .08 || dot(-n, uP - X) < 0. || cut(X)) gl_Position = vec4(2, 2, 2, 1); else { vec4 b = proj(vec3(v.xy, max(v.z - .07, .055))); gl_Position.z = b.z / b.w * gl_Position.w; }
}`, sh.common(D) + `uniform sampler2D uPaint; in vec2 vUV, vQ; in float vG, vSeed, vAsp; flat in float vHer; out vec4 o;
float limb(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t) - mix(r0, r1, t); }
void main() {
  if (any(lessThan(vUV, vec2(.004))) || any(greaterThan(vUV, vec2(.996)))) discard; float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.));
  float m = min((1. - abs(vQ.x)) * vAsp - .7 * br, 1. - abs(vQ.y) - .35 * br2); m = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp); float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard;
  vec3 c = textureLod(uPaint, vUV, 2.5).rgb * (.94 + .12 * br2);
  if (vHer < .5) {                                                       // where Edma will sit there is only primed canvas yet, and a few lines of the brush to place her
    vec2 p = vUV * IMG; float s = min(min(min(limb(p, vec2(1355, 385), vec2(1357, 428), 42., 30.), limb(p, vec2(1435, 378), vec2(1482, 470), 62., 46.)), min(limb(p, vec2(1330, 484), vec2(1408, 502), 44., 44.), limb(p, vec2(1365, 505), vec2(1372, 600), 58., 62.))), min(min(limb(p, vec2(1312, 520), vec2(1292, 640), 24., 15.), limb(p, vec2(1380, 610), vec2(1508, 750), 68., 72.)), limb(p, vec2(1440, 770), vec2(1572, 800), 34., 22.)));
    s += (vnoise(p * .06) - .5) * 16.; if (s < 0.) c = mix(vec3(.77, .68, .53) * (.95 + .08 * vnoise(p * vec2(.05, .4)) + .04 * vnoise(p * .9)), vec3(.40, .34, .31), .8 * smoothstep(9., 6., -s) * smoothstep(.30, .5, vnoise(p * .035 + 9.)));
  }
  o = vec4(c, a);
}`],
    };
  },

  async setup(w) {
    const s = w.state; W = w; s.solid = []; s.plan = await makePlan(w.scene); s.wash = new Wash(((q) => () => (q = (q * 16807) % 2147483647) / 2147483647)(7)); s.behind = w.scene.behind; delete w.scene.behind; await screen(w); await makeMoving(w, s.wash);
    const solid = s.solid; solid.push({ x: 1.72, z: 3.72, r: .52 }, { x: -.1, z: .3, r: .74, when: (q) => q.come });
    // her canvas: a few hundred broad touches first, then the finer ones, Edma last of all
    const C = w.canvasData, rnd = ((q) => () => (q = (q * 16807) % 2147483647) / 2147483647)(31), list = [], order = (k) => (k === 1 ? 0 : k === 19 || k === 20 ? 1 : k === 11 || k === 9 || k === 17 || k === 15 ? 1.6 : k === 10 ? 2 : k === 3 ? 1.2 : k === 4 ? 2.4 : k === 6 ? 2.8 : k >= 21 ? 3.4 : k === 8 ? 5 : k === 7 ? 4.6 : 3);
    for (let i = 0; i < C.length / 8; i++) { if (!(i & 2047)) await breathe(); const o = i * 8, k = C[o + 6], p = k === 1 ? .008 : k === 3 ? .012 : k === 7 || k === 8 ? .075 : k >= 21 ? .075 : k === 10 || k === 11 ? .05 : k === 4 || k === 6 ? .022 : .05; if (rnd() > p) continue; const g = (k === 1 || k === 3 ? .62 : k === 7 || k === 8 ? .56 : k >= 21 ? .42 : .55) / Math.sqrt(p); const her = k === 7 || k === 8; list.push([her ? 4.6 + (k === 7 && C[o + 1] < 405 ? .3 + .3 * rnd() : .9 * (1 - Math.min(1, C[o + 3] * C[o + 4] / 900)) + .12 * rnd()) : order(k) + rnd() * .9, C[o], C[o + 1], -C[o + 2] * -1, C[o + 3] * g * (k >= 21 ? 1.2 : 1), C[o + 4] * g * (k >= 21 ? .5 : 1), her ? 1 : 0]); }
    list.sort((a, b) => a[0] - b[0]); s.easel = new Float32Array(list.length * 8); list.forEach(([, x, y, a, l, wd, her], i) => s.easel.set([x, y, a, Math.min(l, 260), Math.min(wd, 80), i, rnd(), her], i * 8)); s.easel0 = list.findIndex((r) => r[6]) + 3; s.easelMax = list.length - s.easel0; s.easelAt = (n) => { const i = Math.min(s.easel0 + n - 1, list.length - 1) * 8; return [s.easel[i] / 1600, s.easel[i + 1] / 937]; };
  },
  *solids(b, w) {
    // what stands hidden behind boats, roofs and Edma. The engine draws far strokes fewer and larger; these are made to come out at just the size they were given
    const { rows, groups } = w.state.behind, { D } = w; for (const [i, [x, y, a, l, z, r, g, bl, kind]] of rows.entries()) { if (!(i & 255)) yield; const keep = clamp(26 / z, .2, 1); b.stroke([(x - D.W / 2) / D.F * z, D.EYE + (D.HOR - y) / D.F * z, z], [Math.cos(a), -Math.sin(a), 0], l / D.F * z * Math.sqrt(keep), { rgb: [r, g, bl], groups: groups[kind], pull: .85, hidden: true, rank: b.rnd() * keep * .95 }); }
    yield* town(b, w.state.wash, w);
  },
  async build(w, { buffer, gl, UNIT, addTexture }) {
    const s = w.state, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, s.plan.map); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); addTexture(UNIT.uGround, t);
    w.B.movers = buffer(s.moverData, [4, 4, 4, 4], true); w.B.wash = buffer(s.washData ??= s.wash.data, [4, 4, 4, 4, 4], true); w.B.easel = buffer(s.easel, [4, 4], true);
  },
  free({ state: s }) { s.mirror?.free(); s.mirror = null; },
  uniforms(u, w, V, gl) {
    const s = w.state; if (u['uMv[0]']) gl.uniform4fv(u['uMv[0]'], s.mv); if (u['uRock[0]']) { const r = s.rock ??= new Float32Array(36); for (const b of s.boats) if (b.kind) { const i = b.kind - 21; r[i * 4] = b.at[0]; r[i * 4 + 1] = b.a ?? 0; r[i * 4 + 2] = b.y ?? 0; } gl.uniform4fv(u['uRock[0]'], r); }
  },
  draw(w, V, gl) {
    const s = w.state, { P, B } = w, inst = (b, n = b.n) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }, tri = (p) => { gl.bindVertexArray(emptyArray()); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const live = V.mode === 1 || (V.t > .9 && V.pos[2] > .2);               // in the picture, or at its sill
    if (live) {                                                            // first the world upside down, small
      const mw = Math.min(800, Math.max(320, Math.round(V.res[0] * .5))), mh = Math.max(2, Math.round(mw * V.res[1] / V.res[0])); if (!s.mirror || s.mirror.w !== mw || s.mirror.h !== mh || !gl.isTexture(s.mirror.t)) { s.mirror?.free(); s.mirror = mirrorTarget(gl, mw, mh); }
      const fb = gl.getParameter(gl.FRAMEBUFFER_BINDING), down = (v) => [v[0], -v[1], v[2]], M = { ...V, mode: 1, pos: [V.pos[0], 2 * SEA - V.pos[1], V.pos[2]], r: down(V.r), u: down(V.u), f: down(V.f), res: [mw, mh], clip: [0, 0, 0, 1] };
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.mirror.fb); gl.viewport(0, 0, mw, mh); gl.disable(gl.STENCIL_TEST); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.ALWAYS); w.use(P.skyMirror, M); tri(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthFunc(gl.LEQUAL); w.use(P.washMirror, M); inst(B.wash);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, V.res[0], V.res[1]); gl.enable(gl.STENCIL_TEST); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, s.mirror.t); gl.generateMipmap(gl.TEXTURE_2D);
    }
    if (V.t <= .3) return;
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); w.use(P.pool, V); tri(); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); w.use(P.washMain, V); inst(B.wash);
    if (live) { const u = w.use(P.touches, V), C = 34; gl.bindVertexArray(emptyArray()); gl.uniform1i(u.uN, 2 * C + 2); gl.uniform1f(u.uCov, 7.5); for (let l = 0, R = 8; l < 7; l++, R *= 2) { gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uCell, R / C); gl.uniform1f(u.uR0, R / 2); gl.uniform1f(u.uR1, R); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (2 * C + 2) ** 2); } }
    { const u = w.use(P.movers, V); gl.uniform1f(u.uFull, 26); inst(B.movers); }
    if (V.mode === 1 && s.come && Math.hypot(V.pos[0], V.pos[2]) < 60) { const u = w.use(P.easel, V), g = s.grow ?? 1, n = s.strokes ?? 0; gl.uniform2f(u.uCount, s.easel0 + n - (g < 1 ? 1 : 0), g < 1 ? ease(0, 1, g) : 0); inst(B.easel, Math.min(B.easel.n, s.easel0 + n + 1)); }
  },
  reset(w) { const s = w.state; s.come = s.look = false; s.strokes = 0; s.grow = 1; s.off = 9; s.was = 0; },
  step(w, dt, me, calm) { stepMoving(w, dt, me, calm); },

  // in past Edma, round the frame, along the parapet, onto the bridge; there a look back; over to the town and its quay
  tour: [[0, .3, -2.56, -.06, 0], [3.4, 0, 0, 0, 0], [5.3, 0, 0, 0, 0], [8.2, .52, 1.95, .05, -.01], [10.6, .98, 2.6, .28, -.07], [13.6, 2.15, 2.35, -.35, -.1], [16.4, 2.95, 2.45, -.92, -.08], [19.4, 2.5, 1.1, -1.35, -.02], [22.6, .85, -.5, -1.9, 0], [27, -2.2, -3.9, -2.25, 0], [32, -5.9, -8.7, -2.0, .02], [34.8, -8.1, -10.55, -1.25, .02], [37.4, -10.5, -9.05, -.8, .01], [39.6, -11.9, -8.07, .0, -.02], [42.4, -12.7, -7.51, .74, -.05], [45.6, -13.0, -7.3, .76, -.05], [49.4, -15.8, -5.34, -.5, .01], [56, -23.6, .13, -.98, .05], [61.4, -30.4, 4.87, -.7, .05], [65, -32.7, 8, -.05, .01], [69, -32.0, 10.2, .46, -.03], [71.5, -31.8, 10.7, .52, -.04]],
};
