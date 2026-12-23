// James McNeill Whistler, Nocturne in Black and Gold: The Falling Rocket. The fireworks at Cremorne Gardens, and the river after them.
import { clamp, mix, ease, random, dims, inward, turnIn, breathe, textureInSteps } from '../../engine/gl.js';
import { laySky, layStrokes } from '../../engine/world.js';
import { SHORE, QUAY, STAGE, HEAD, RAMP, DECK, FIRES, TOWER, KIOSK, OLD, onDeck, onRamp, height, eye, terrain, inland } from './plan.js';
import { night, map, deck, blueSky, veils, dabs } from './paint.js';

const D = dims({ H: 2135, HOR: 1519, HW: 1.42, EYE: 3.5 }), at = (x, y, z) => [(x - 800) / D.F * z, D.EYE + (D.HOR - y) / D.F * z, z];   // picture -> world
const UP = 3.6, SLOTS = 4, noUniform = map.replace('uniform sampler2D uGround; ', '');                                              // a rocket climbs for UP seconds
const cy = Math.cos(OLD.yaw), sy = Math.sin(OLD.yaw), old = (x, y, z) => [OLD.x + cy * x + sy * z, y, OLD.z - sy * x + cy * z];        // in front of the second painting -> world

// ---------- the bridge of the second painting ----------
const PIERX = -1.34, PIERZ = 19.55, top = (x) => 12.7 - 1.2 * (Math.hypot(1, (x + 1.5) / 6) - 1), under = (x) => top(x) - 1.12 - .02 * Math.abs(x);
const TREES = [[-26, 16, 6.5], [-31, 27, 7.5], [-27, 38, 6.2], [-36, 45, 8], [-41, 10, 8], [-25, 3, 5.8], [-33, -6, 7.4], [-20, -13, 6], [-29, -20, 8], [-11, -19, 6.4], [-1, -22, 7], [15, -18.5, 5.8], [24, -20, 7.2], [35, -17, 6], [-44, 62, 8.5], [-36, 72, 8], [-24, 74, 9.5], [-13, 77, 8.6], [-47, 28, 8], [46, -24, 7]];

// In the blue every stroke is wiped off and laid again with one cut from the other nocturne. vUV and vG are the engine's own outputs.
const relay = `uniform vec4 uBlues; vec3 relay(float t, vec2 from, float seed, out bool blue) {
  blue = t > .5; vG *= smoothstep(0., .4, abs(t * 2. - 1.)); if (!blue) return vec3(0.); int j = int(from.x) + int(fract(seed * 91.73) * from.y); vec4 r = texelFetch(uTab, ivec2(j, 0), 0); vUV = r.xy + vec2(gl_VertexID & 1, seed < .5 ? gl_VertexID >> 1 : 1 - (gl_VertexID >> 1)) * r.zw; return max(texelFetch(uTab, ivec2(j, 1), 0).rgb, .03); }`;
const across = `vec3 across(vec3 X) { vec3 v = X - vec3(${OLD.x.toFixed(2)}, ${OLD.eye.toFixed(2)}, ${OLD.z.toFixed(2)}); return vec3(v.x * ${cy.toFixed(5)} - v.z * ${sy.toFixed(5)}, v.y, v.x * ${sy.toFixed(5)} + v.z * ${cy.toFixed(5)}); }   // seen from where he stood for the bridge
`;
// 0 where the second picture itself is showing, seen from its own spot: there the painter's strokes stand alone.
const spot = `${across}float spot(vec3 X, float h, float yk) {
  vec3 o = vec3(${OLD.x.toFixed(2)}, ${OLD.eye.toFixed(2)}, ${OLD.z.toFixed(2)}), l = across(X); if (uBlue < .35 || uMode == 0 || l.z < 3.) return 1.;
  vec2 q = vec2(l.x / l.z * 2265.5 / 1600. + .5, (1383. - l.y / l.z * 2265.5) / 2134.); float in_ = min(min(q.x, 1. - q.x) * 1600., min(q.y, 1. - q.y) * 2134. + (1. - yk) * 400.), away = distance(uP, o); if (q.y < 0. || q.y > 1. || in_ < 30. + mix(110., 260., yk) * h) return 1.;
  return max(1. - smoothstep(.35, .8, uBlue), l.z > 70. ? smoothstep(1.6, 6., away + (h - .5) * 2.) : smoothstep(.14, .44, away / length(l) + (h - .5) * .1)); }`;

export default {
  about: {
    who: 'James McNeill Whistler', title: 'Nocturne in Black and Gold: The Falling Rocket', when: 'London, 1875',
    lines: ['Fireworks over the Thames at Cremorne Gardens.', 'A critic called it a pot of paint flung in the', 'public’s face. Whistler sued, and won a farthing.', '', 'Walk past the crowd, to the end of the landing stage.'],
    credit: 'Detroit Institute of Arts; Tate, London. Scans: Wikimedia Commons.',
  },
  frame: { H: 2135, HOR: 1519, HW: 1.42, EYE: 3.5 },
  files: { whole: 'whole.jpg', dabs: 'dabs.webp', paint2: 'bridge.jpg', canvas2: 'bridge.json' },
  height, eye, terrain, skyish: 0, lift: 0, reach: 112, sound: { wind: .35, water: .7 }, light: [.40, .43, .36],
  sky: { groups: ['sky_dark', 'sky_mid', 'sky_light'], layers: [[6000, 2.9], [16000, 2.1]], size: 1, keep: [900, 0], pull: .8, jitter: .22 },

  // ---------- the ground, the river, the planks ----------
  tone: night + noUniform + deck + blueSky + `vec3 tone(vec3 X) {
    vec3 m = mapAt(X.xz), c, b; float sd = m.r * 16. - 8.;
    if (onDeck(X.xz) && X.y < .72) { c = vec3(.040, .058, .046); b = vec3(.07, .15, .16); }           // the shadow under the planks
    else if (onDeck(X.xz)) { c = vec3(.105, .115, .078); b = vec3(.10, .19, .20); }
    else if (sd < 0.) { c = vec3(.125, .185, .145); b = mix(vec3(.21, .40, .44), blueAt(.02), smoothstep(20., 100., distance(X, uP))); }
    else { c = mix(vec3(.085, .115, .075), vec3(.35, .34, .18), m.g); b = mix(mix(vec3(.09, .19, .19), vec3(.20, .34, .34), m.g), blueAt(.02) * .84, 1. - exp(-distance(X, uP) / 45.)); }
    return mix(c * (1. + warmth(X, .5) * vec3(1.1, .75, .25)), b, turned(.5));
  }`,
  background: (D, def, sh) => { const [v, f] = sh.background(D, def); return [v, f.replace('uniform sampler2D uPaint', 'uniform sampler2D uExtra2, uPaint').replace('void main() {', across + 'void main() {').replace('smoothstep(.2, .8, moved(X))', 'max(uBlue, smoothstep(.10, .30, moved(X)))').replace('c = skyAt(d);', 'c = mix(skyAt(d), blueAt(d.y), uBlue);').replace('  if (uMode == 0) {', `  if (uMode > 0 && uBlue > .35) { vec3 l = across(uP + d * (k > 0. ? k : 300.)); vec2 q = vec2(l.x / l.z * 2265.5 / 1600. + .5, (1383. - l.y / l.z * 2265.5) / 2134.); float m = min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)); if (l.z > 1. && m > 0.) c = mix(c, textureLod(uExtra2, q, 4.).rgb, smoothstep(0., .1, m) * smoothstep(.35, .8, uBlue) * (1. - smoothstep(1.5, 6., distance(uP, vec3(${OLD.x.toFixed(2)}, ${OLD.eye.toFixed(2)}, ${OLD.z.toFixed(2)}))))); }
  if (uMode == 0) {`)]; },
  lay: night + noUniform + deck + spot + blueSky + `
  vec3 want(Lay s, vec3 k, vec3 e, vec3 c) { return c / max(texelFetch(uTab, ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 1), 0).rgb, .05); }   // the tint that makes this stroke exactly c
  void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec3 m = mapAt(xz); float sd = m.r * 16. - 8. + (e.y - .5) * .3, tb = turned(e.x); bool bl = tb > .5; s.g *= smoothstep(0., .4, abs(tb * 2. - 1.));   // wiped off, and laid again in blue
    vec2 to = xz - uP.xz; float far = length(to); vec2 dir = to / max(far, .01); vec3 lvl = vec3(dir.y, 0., -dir.x); float w = warmth(vec3(xz.x, 0., xz.y), e.z), n = vnoise(xz * vec2(.07, .21)) * .6 + vnoise(xz * vec2(.3, .9) + 9.) * .4;
    vec3 lit = vec3(1.) + w * vec3(.9, .62, .2); s.tint = .7;
    bool ramp = xz.x > ${RAMP[0].toFixed(2)} && xz.x < ${RAMP[2].toFixed(2)} && xz.y > ${RAMP[1].toFixed(2)} && xz.y < ${(RAMP[3]).toFixed(2)};
    if (onDeck(xz) || ramp) {                                          // planks
      float pl = floor(xz.y / .26); vec3 q = hash3(ivec3(int(pl), int(floor(xz.x / 3.4 + q_(pl))), 5)); s.xz.y = (pl + .5) * .26 + (e.z - .5) * .03; s.y += .015; s.ax = normalize(vec3(1., 0., (k.x - .5) * .03)); s.L = max(s.L * 1.8, .5); s.thin = min(.62, .9 / max(d, .9) + .3); s.heff = 1.5;
      s.grp = q.x < .5 ? G_water_dark : q.x < .82 ? G_black : G_sand_dark; s.shade = .62 + .5 * q.y; s.toward = vec3(1.12, 1., .80) * lit; if (q.x >= .82) s.shade *= .55;
      if (fract(xz.y / .26) > .86 && k.y < .6) { s.grp = G_black; s.xz.y = (pl + 1.) * .26; s.thin *= .35; s.shade = .5; s.bias = .02; }
      if (bl) { s.grp = q.x < .7 ? G_blue_dark : G_blue_deck; s.shade = .75 + .4 * q.y; s.toward = vec3(1.); }
      return;
    }
    if (sd < 0.) {                                                     // the river: level sweeps, one over the other
      s.y = 0.; s.ax = normalize(lvl + vec3(k.x - .5, 0., k.z - .5) * .10); s.L *= 2.3; s.thin = .60; s.heff = 1.6; s.xz += lvl.xz * sin(uTime * .22 + e.x * 6.28) * .05 * sqrt(far);
      float up = uP.y / length(vec2(far, uP.y)), az = atan(dir.x, dir.y), light = .30 + .42 * smoothstep(.02, .40, up) + (n - .5) * 1.15 - .30 * smoothstep(.25, -.2, az) * smoothstep(-2.6, -2., az) + (h.z - .5) * .26;
      s.grp = light < .30 ? G_water_dark : light < .58 ? G_water_mid : G_water_light; s.toward = lit;
      float col = 0.; for (int i = 0; i < 6; i++) {                    // under every light its broken column
        vec2 g = uGlow[i].xz - uP.xz; float gl = length(g); g /= max(gl, .1); if (dot(dir, g) < 0.) continue; float side = dot(vec2(dir.y, -dir.x), g), md = gl * uP.y / (uP.y + uGlow[i].y), al = log(far / max(md, .1));
        float wd = i < 2 ? .07 : .10; col += uGlow[i].w * exp(-side * side / (wd * wd)) * exp(-al * al / (al < 0. ? (i < 2 ? .9 : .28) : .10)); }
      col *= (1. - uBlue) * (.45 + .55 * sin(xz.y * 2.1 + sin(xz.x * 1.3) + uTime * .35 + e.x)); 
      if (k.z < col * .55) { s.grp = G_glare; s.L *= .45; s.thin = .42; s.bias = .1; s.shade = .82; } else { s.toward *= vec3(1.) + max(col, 0.) * vec3(.9, .62, .15); s.tint = .75; }
      float ph = fract(uTime * .05 * uCalm + e.z * 7.); if (k.y < .4) s.g *= smoothstep(0., .2, ph) * (1. - smoothstep(.8, 1., ph));
      if (bl) { s.g *= spot(vec3(xz.x, 0., xz.y), e.y, 1.); float t = smoothstep(.25, .75, n + (h.z - .5) * .16); vec3 l = across(vec3(xz.x, 0., xz.y)); float a = l.x / max(l.z, 1.), dk = .85 * smoothstep(-.10, -.26, a + (n - .5) * .12) * smoothstep(-1.5, -.7, a) * smoothstep(3., 9., l.z) * smoothstep(95., 60., l.z); s.grp = G_blue_water; s.L *= 1.25; s.toward = want(s, k, e, mix(mix(mix(vec3(.25, .43, .465), vec3(.315, .51, .545), t), blueAt(.02), smoothstep(12., 95., far)), vec3(.125, .33, .40) * (.85 + .4 * t), dk)); s.tint = .92; }
      return;
    }
    vec2 gr = vec2(mapAt(xz + vec2(.7, 0.)).r - mapAt(xz - vec2(.7, 0.)).r, mapAt(xz + vec2(0., .7)).r - mapAt(xz - vec2(0., .7)).r); vec3 along = length(gr) > .01 ? normalize(vec3(gr.y, 0., -gr.x)) : lvl; if (dot(along, lvl) < 0.) along = -along;
    float sandy = max(max(m.g, trodden(xz)), 1. - smoothstep(2.8, 3.3, distance(xz, vec2(${KIOSK})))), v = vnoise(xz * vec2(.22, .5) + 3.);
    if (sandy > .5 + (e.z - .5) * .45) {                               // sand: thin ochre dragged along the water's edge
      s.y += .01; s.ax = normalize(along + lvl * .6 + vec3(k.x - .5, 0., k.z - .5) * .22); s.L *= 1.9; s.thin = .66; s.heff = 1.6; float t = v + (h.z - .5) * .5 + m.b * .3 - .15 - .4 * smoothstep(.9, .0, sd);
      s.grp = t < .30 ? G_sand_dark : t < .68 ? G_sand : G_sand_light; s.toward = lit; s.shade = (.80 + .22 * smoothstep(.2, 1.6, sd)) * (1. + .22 * w); if (sd < .3 && k.y < .6) { s.grp = G_water_dark; s.toward = vec3(1.2, 1.1, .8); }
      if (bl) { s.grp = G_blue_water; s.toward = want(s, k, e, vec3(.27, .40, .40) * (.8 + .4 * v)); s.tint = .8; }
      return;
    }
    s.ax = normalize(mix(along, lvl, .5) + vec3(k.x - .5, (k.y - .3) * .5, k.z - .5) * .7); s.L *= 1.35; s.thin = .7; s.heff = 1.6; s.y += .03; float t = h.z + (v - .5) * .6;
    s.grp = t < .30 ? G_black : t < .74 ? G_tree : t < .93 ? G_water_dark : G_sand_dark; s.toward = vec3(1.02, 1.0, .74) * (.72 + .5 * v) * lit; if (t >= .93) s.shade = .45;
    if (e.y < .16 && d < 22.) { s.flat_ = false; s.phi = (k.x - .5) * 1.0; s.L *= .5; s.y += .07; s.thin = .6; s.sway = .6; }
    if (bl) { s.grp = far > 30. + 20. * e.z ? G_blue_water : G_blue_dark; s.toward = want(s, k, e, mix(vec3(.10, .20, .20) * (.7 + .7 * v), blueAt(.02) * .84, 1. - exp(-far / 45.))); s.tint = .9; }
  }`.replace('q_(pl)', 'fract(pl * .377)'),
  fade: `vec2 fadeOf(float kind) { return kind == 8. ? vec2(.30, .56) : kind == 7. ? vec2(.38, .66) : kind == 6. ? vec2(.32, .60) : kind == 9. ? vec2(.26, .52) : vec2(.30, .58); }`,
  skyTint: night + blueSky + relay + `uniform sampler2D uSky; vec3 skyTint(vec3 tint, vec3 dir, float seed) {
    bool bl; float tb = turned(seed); vec3 na = relay(tb, uBlues.xy, seed, bl); if (bl) return blueAt(dir.y) * (.972 + .056 * fract(seed * 7.1)) / na; vec3 avg = max(texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb, .04); float w = 0.; for (int i = 0; i < 6; i++) { vec3 g = normalize(uGlow[i].xyz - uP); w += uGlow[i].w * (i < 2 ? .5 : 1.) * exp(-(1. - dot(g, dir)) * (i < 2 ? 30. : 20.)); }
    vec3 mean = textureLod(uSky, vec2(atan(dir.x, dir.z) / 6.2831853 + .5, clamp((90. - degrees(asin(clamp(dir.y, -1., 1.)))) / 96., .004, .99) * .5), 0.).rgb;
    return mix(tint, mean / avg, .74) * (1. + min(w, .75) * (.6 + .6 * seed) * vec3(.62, .50, .22)); }`,
  solidTint: night + blueSky + relay + spot + `uniform vec3 uGroups;                    // first blue stroke of the library, first and last of the fire
  vec3 solidTint(vec3 tint, vec3 X, vec3 n, float seed) {
    vec3 avg = max(texelFetch(uTab, ivec2(int(a3.x), 1), 0).rgb, .03); float tb = turned(seed), d = distance(X, uP);
    if (a3.x >= uGroups.x) { vG *= smoothstep(.1, .9, tb) * spot(X, seed, 0.); if (vG < .02) gl_Position = vec4(2., 2., 2., 1.); return mix(tint, blueAt(.05) / avg, .9 * (1. - exp(-max(d - 21., 0.) / 60.))); }   // the bridge, out of the fog
    if (a3.x >= uGroups.y) { float f = .86 + .10 * sin(uTime * (.7 + seed) + seed * 60.); return mix(tint * f, vec3(.10, .19, .20) / avg, smoothstep(.1, .5, uBlue)); }
    bool bl; vec3 na = relay(tb, d > 45. ? uBlues.xy : uBlues.zw, seed, bl); if (bl) { vG *= spot(X, seed, 0.); vec3 c = mix(vec3(.085, .17, .175), vec3(.235, .44, .445), 1. - exp(-d / 40.)); if (X.y < .06) { vG *= smoothstep(80., 96., d); c = mix(vec3(.18, .38, .42), blueAt(.0), smoothstep(30., 100., d)); } return c * (.92 + .16 * seed) / na; }
    if (X.y < .06) vG *= smoothstep(80., 96., d);
    float face = 1.; if (dot(n, n) > .25) { vec3 l = vec3(0.); for (int i = 0; i < 6; i++) { vec3 g = uGlow[i].xyz - X; l += normalize(g) * uGlow[i].w / (1. + dot(g, g) / 200.); } face = .3 + .9 * max(dot(n, normalize(l + 1e-4)), 0.); }
    vec3 c = tint * (1. + warmth(X, seed) * face * vec3(1.7, 1.15, .42)); return mix(c, vec3(.15, .19, .145) / avg, .62 * (1. - exp(-d / 150.)));
  }`,

  *solids(b, w) {
    const rnd = b.rnd, near = (c, s) => { const k = 1 + (rnd() - .5) * s; return c.map((v) => v * k); };
    // trees: great soft masses, swept on upright
    const bark = [20, 26, 18], leaf = (n, p) => near(mix3([13, 21, 16], n[1] > .1 ? [34, 48, 34] : [22, 33, 24], clamp(.35 + n[1] * .6 + (rnd() - .5) * .5, 0, 1)), .3);
    for (const [x, z, r] of TREES) {
      const g = height(x, z), h = r * 1.35; for (let i = 0; i < 26; i++) b.stroke([x + (rnd() - .5) * .5, g + rnd() * h, z + (rnd() - .5) * .5], [(rnd() - .5) * .3, 1, 0], 1.7, { W: .34, groups: ['black', 'tree'], rgb: near(bark, .5) });
      for (const [dx, dy, dz, k] of [[0, 1.55, 0, 1], [-.62, 1.15, .25, .66], [.6, 1.2, -.2, .7], [.1, 2.15, .1, .62]]) b.blob([x + dx * r, g + dy * r, z + dz * r], [r * k, r * k * .86, r * k], { L: .44 * r, per: 3.9 / (.44 * .44 * r * r * .3), colour: leaf, groups: ['tree', 'black', 'sky_dark'], pull: .8, sway: .25, depth: .3, dir: (n) => [n[0] * .5 + (rnd() - .5) * .5, 1, n[2] * .5 + (rnd() - .5) * .5] }); yield;
    }
    // undergrowth closes the gardens off, under the trees
    const edge = [[92, -31], [70, -21], [47, -25], [30, -27], [12, -26], [-8, -27], [-26, -26], [-42, -18], [-50, 0], [-52, 24], [-50, 48], [-48, 70], [-30, 82], [-14, 83], [-14.5, 91], [-40, 91]];
    for (let i = 0; i + 1 < edge.length; i++) { const [[a, c], [e, f]] = [edge[i], edge[i + 1]], n = Math.hypot(e - a, f - c) * 9, W = a > 50 ? { W: 1.3, rank: .1 } : {}; for (let j = 0; j < n; j++) { const t = rnd(), k = rnd(), x = mix(a, e, t), z = mix(c, f, t), h = 6.5 + 2.5 * Math.sin(x * .4) * Math.sin(z * .3 + 1); b.stroke([x + (rnd() - .5) * 3, height(x, z) + h * k, z + (rnd() - .5) * 3], [(rnd() - .5) * .6, 1, (rnd() - .5) * .6], 2.4, { groups: ['tree', 'black'], rgb: near(mix3([12, 19, 14], [25, 36, 27], k), .3), pull: .8, ...W }); } } yield;
    // the far bank of the river: a slightly darker haze, with a line of roofs
    const roof = (az) => 2.4 + 1.0 * Math.sin(az * 31) + .8 * Math.sin(az * 77 + 1) + 1.7 * Math.max(0, Math.sin(az * 13 + 2)) ** 6;
    b.band(122, -.3, (az) => (az > -.62 && az < 1.9 ? roof(az) : 0), { L: 4.6, colour: (az, t) => near(mix3([21, 31, 25], [32, 44, 36], t), .22), groups: ['sky_dark', 'black', 'tree'], dir: () => [1, .1], jitter: .2 });
    for (let i = 0; i < 420; i++) { const az = -.62 + 2.6 * rnd(), r = 110 + 3 * rnd(); b.stroke([Math.sin(az) * r, .1 + .9 * rnd(), Math.cos(az) * r], [Math.cos(az), .02 * (rnd() - .5), -Math.sin(az)], 7, { W: .5, groups: ['water_dark', 'black', 'tree'], rgb: near([27, 38, 31], .3) }); }      // the foot of it, where bank and river run into each other
    for (let i = 0; i < 720; i++) { const az = -.6 + 2.56 * rnd(), r = 84 + 38 * Math.sqrt(rnd()); b.stroke([Math.sin(az) * r, 0, Math.cos(az) * r], [Math.cos(az), 0, -Math.sin(az)], 9, { W: 1.5, groups: ['water_dark', 'water_mid'], rgb: near([33, 47, 38], .25) }); } yield;
    // platform, landing stage and head: edges, piles, posts
    const wood = () => near([26, 32, 22], .5), side = (o, u, v, more = {}) => b.face(o, u, v, { L: 1, colour: wood, groups: ['black', 'water_dark', 'tree'], dir: () => [1, .02], jitter: .08, ...more });
    for (const [x0, z0, x1, z1] of [QUAY, STAGE, HEAD]) for (const [o, u, f] of [[[x0, 0, z0], [x1 - x0, 0, 0], 1], [[x0, 0, z1], [x1 - x0, 0, 0], 0], [[x0, 0, z0], [0, 0, z1 - z0], 0], [[x1, 0, z0], [0, 0, z1 - z0], 1]]) {
      const thin = x0 !== QUAY[0], y = thin ? DECK - .28 : -.1; side([o[0], y, o[2]], u, [0, DECK - y, 0], { flip: !!f }); if (thin) side([o[0] ? o[0] + (u[0] ? 0 : f ? -.4 : .4) : 0, 0, o[2] + (u[2] ? 0 : f ? .4 : -.4)], u, [0, y, 0], { L: 1.2, flip: !!f, colour: () => near([12, 18, 14], .5), inside: (q) => Math.min(q, 1 - q) * Math.hypot(...u) > .9 }); if (thin) side([o[0], y, o[2]], u, [0, DECK - y, 0], { flip: !f });
    }
    for (const [x0, z0, x1, z1] of [QUAY, STAGE, HEAD]) for (let z = z0 + .13; z < z1; z += .26) { const c = near(rnd() < .72 ? [24, 31, 22] : rnd() < .6 ? [36, 42, 28] : [50, 44, 26], .4); for (let x = x0 + .7 + rnd() * .5; x < x1 - .3; x += 1.25) b.stroke([x, DECK - .01, z], [1, 0, 0], 2, { n: [0, 1, 0], W: .34, groups: ['black', 'water_dark', 'tree'], rgb: near(c, .2), hidden: true }); }
    const post = (x, z, y0, y1, W, { firm, ...more } = {}) => { const l = y1 - y0 < 5 ? .5 : 1.15; for (let y = y0; y < y1; y += l * .7) for (let k = 0; k < 2; k++) b.stroke([x + (rnd() - .5) * W * .3, Math.min(y + l * .35, y1 - l * .49), z + (rnd() - .5) * W * .3], [(rnd() - .5) * .04, 1, 0], l, { W, groups: ['black', 'tree'], rgb: near([20, 26, 18], .4), ...(firm && { rank: rnd() * .2 }), ...more }); };     // firm: every stroke stays, however far off
    for (let x = STAGE[0] + 1; x < STAGE[2]; x += 3.4) for (const z of [STAGE[1] + .1, STAGE[3] - .1]) post(x, z, -.3, DECK, .24);
    for (const x of [HEAD[0] + .2, (HEAD[0] + HEAD[2]) / 2, HEAD[2] - .2]) for (const z of [HEAD[1] + .2, HEAD[3] - .2]) post(x, z, -.3, DECK + (x === HEAD[0] + .2 ? .9 : .12), .28);
    for (const [x, , z] of w.state.posts) post(x, z, DECK, w.state.lampY + .02, .11); yield;
    for (const [x0, x1] of [[RAMP[0], 1], [RAMP[2], 0]]) side([x0, 0, RAMP[1]], [0, 0, RAMP[3] - RAMP[1]], [0, DECK, 0], { flip: !!x1, inside: (s, t) => t < s + .1 });
    // the scaffold the rows of lamps hang on
    for (const [x, z] of TOWER) { post(x, z, DECK, 26, .3, { firm: 1 }); post(x, z + 2.4, DECK, 26, .26, { firm: 1 }); } const beam = (a, c, W = .2) => { const d = c.map((v, i) => v - a[i]), l = Math.hypot(...d), n = Math.ceil(l / 1.1); for (let i = 0; i < n * 2; i++) { const t = rnd(); b.stroke(a.map((v, j) => v + d[j] * t + (rnd() - .5) * .05), d, 1.6, { W, groups: ['black', 'tree'], rgb: near([20, 26, 18], .4), rank: rnd() * .22 }); } };
    for (const y of [4.6, 9.7, 11.7, 17.5, 22.2, 24.8]) { beam([TOWER[0][0], y, 62.4], [TOWER[3][0], y, 62.4]); beam([TOWER[0][0], y, 64.8], [TOWER[3][0], y, 64.8]); for (const [x, z] of TOWER) beam([x, y, z], [x, y, z + 2.4], .16); } for (let i = 0; i < 3; i++) for (const [a, c] of [[1.2, 9.7], [11.7, 22.2]]) beam([TOWER[i][0], a, 62.4], [TOWER[i + 1][0], c, 62.4], .14); yield;
    // the two fires, close to: thick level licks of cream and gold, thinning into orange
    for (const [i, [x, z]] of FIRES.entries()) for (let j = 0, W = i ? 2 : 6.4; j < (i ? 120 : 340); j++) { const a = rnd() * 2 - 1, h = rnd(); b.stroke([x + a * W, DECK + .03 + .28 * h * (1 - a * a), z + (rnd() - .5) * (i ? 1 : 1.3)], [1, (rnd() - .5) * .3, (rnd() - .5) * .3], .5 + .5 * rnd(), { W: .08 + .07 * rnd(), groups: ['glare'], rgb: near(h < .5 ? [150, 100, 38] : [92, 68, 34], .35), pull: .85, rank: rnd() * .5 }); } yield;
    // the pavilion: eight posts, two roofs of dark sweeps, a floor of trodden light
    { const [kx, kz] = KIOSK, ky = height(kx, kz), ring = (r, y, n, f) => { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; f(kx + Math.cos(a) * r, y, kz + Math.sin(a) * r, a); } }; ring(3, 0, 8, (x, y, z) => post(x, z, ky, ky + 3.3, .13)); ring(1.5, 0, 6, (x, y, z) => post(x, z, ky + 4.3, ky + 5.5, .1));
      for (const [r0, r1, y0, y1] of [[3.7, 1.4, 3.2, 4.5], [2.1, .05, 5.4, 7.6]]) b.drum([kx, 0, kz], ky + y0, ky + y1, r0, r1, { L: .9, W: .2, colour: (a, t) => near(mix3([58, 58, 34], [22, 30, 22], t), .4), groups: ['black', 'tree', 'sand_dark'], jitter: .12, hidden: true });
      ring(3, 0, 60, (x, y, z, a) => b.stroke([x, ky + .85 + .1 * (rnd() - .5), z], [-Math.sin(a), 0, Math.cos(a)], .5, { W: .08, groups: ['black', 'tree'], rgb: near([40, 44, 28], .4), hidden: true })); } yield;
    // ---------- Old Battersea Bridge, only there in the blue ----------
    const pier = [35, 59, 49], span = [30, 54, 47], fog = [92, 142, 147], hazy = (c, x) => mix3(c, fog, clamp((Math.abs(x) - 5) / 38, 0, .97)), O = (x, y, z) => old(x, y, z), dirO = (x, y, z) => { const p = old(x, y, z), q = old(0, 0, 0); return p.map((v, i) => v - q[i]); };
    const wall = (o, u, v, c, more) => b.face(O(...o), dirO(...u), v, { L: 2, W: .36, colour: () => near(c, .25), groups: ['blue_deck'], dir: () => [.03, 1], jitter: .05, hidden: true, ...more });
    for (const [x, k] of [[PIERX, 1], [-16.5, .96], [13.6, .97], [28.5, .9], [-32, .9]]) for (const [y0, y1, w0, w1] of [[-.3, 4.7, 2.9, 2.62], [4.7, 6.05, 2.5, 2.45], [6.05, 11.6, 2.3, 2.02]]) {
      const cap = Math.min(y1, under(x) + .3); if (cap <= y0) continue; const a = w0 / 2 * k, c = w1 / 2 * k, dz = 1.5; for (const f of [0, 1]) {
        b.face(O(x - a, y0, PIERZ + f * dz), dirO(2 * a, 0, 0), [0, cap - y0, 0], { L: 2, W: .34, colour: () => near(hazy(pier, x), .28), groups: ['blue_deck'], dir: () => [.03, 1], jitter: .05, hidden: true, flip: !f, inside: (s, t) => Math.abs(s - .5) * a < c * .5 * mix(a / c, 1, t) });
        wall([x + (f ? a : -a), y0, PIERZ], [0, 0, dz], [0, cap - y0, 0], hazy(pier, x), { flip: !f }); } }
    for (let x = -46.5; x < 46.5; x += 1.5) { const u0 = under(x), t0 = top(x), sl = top(x + 1.5) - t0, inside = () => rnd() > ease(25, 47, Math.abs(x));      // both ends are lost in the fog
      for (const f of [0, 1]) b.face(O(x, u0 + .06, PIERZ - .2 + f * 1.9), dirO(1.5, 0, 0).map((v, i) => (i === 1 ? sl : v)), [0, t0 - u0 - .12, 0], { L: 1.9, W: .36, colour: () => near(hazy(span, x), .25), groups: ['blue_deck'], dir: () => [1, .02], jitter: .05, hidden: true, flip: !f, inside });
      b.face(O(x, u0, PIERZ - .2), dirO(1.5, 0, 0).map((v, i) => (i === 1 ? sl : v)), dirO(0, 0, 1.9), { L: 1.7, W: .5, colour: () => near(hazy([22, 42, 38], x), .25), groups: ['blue_deck', 'blue_dark'], jitter: .1, hidden: true, flip: true, inside }); }
    for (const x of [-27, -21, -15.5, -13, -9.5, 9.7, 12, 16.5, 22, 26]) for (let k = 0; k < 7; k++) b.stroke(O(x + (rnd() - .5) * .5, top(x) + .1 + rnd() * .75, PIERZ + 1), [0, 1, 0], .8, { W: .34, groups: ['blue_deck', 'blue_dark'], rgb: near(hazy(span, x), .25), hidden: true });
  },

  // ---------- people, smoke, gold ----------
  async setup(w) {
    const P = w.scene.pieces, S = w.scene.atlas, s = w.state, rnd = random(11), pick = (l) => l[rnd() * l.length | 0]; s.bg = S.ranges.blue_sky[0]; s.blues = [...S.ranges.blue_sky, S.ranges.blue_dark[0], S.ranges.blue_dark[1] + S.ranges.blue_deck[1]]; s.glare = [S.ranges.glare[0], S.ranges.blue_sky[0]];
    const size = (q) => (q.uv[2] - q.uv[0]) * 2048 / ((q.uv[3] - q.uv[1]) * 2752), mid = ({ box: [a, b, c, d] }) => [(a + c) / 2, (b + d) / 2, c - a, d - b], F2 = 1600 * 3.2 / (2 * w.scene.old.HW);
    // people: his own three, then the crowd
    s.veils = P.person.map((q) => { const [x, y, pw, ph] = mid(q), z = (D.EYE - .12) * D.F / (q.box[3] - 6 - D.HOR), k = z / D.F; return { p: at(x, y, z), uv: q.uv, w: pw * k, h: ph * k, op: 1, kind: 0, own: 1, seed: rnd() }; });
    const person = (x, z, { i = rnd() * P.ghost.length | 0, ...more } = {}) => { const q = P.ghost[i], h = q.tall * (.96 + .08 * rnd()), [a, b, c, d] = q.uv, f = rnd() < .5; const v = { p: [x, 0, z], uv: f ? [c, b, a, d] : [a, b, c, d], w: h * size(q), h, op: .86 + .12 * rnd(), kind: 0, own: 0, seed: rnd(), foot: 1, ...more }; s.veils.push(v); return v; };
    const crowd = (x, z, n, r, more) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(), q = r * Math.sqrt((i + .3) / n); person(x + Math.cos(a) * q, z + Math.sin(a) * q * .7, more); } };
    s.mine = P.person.length; [[-6.2, 9.4, 3, 1.2], [-9.4, 14.5, 4, 1.8], [-7.2, 19.8, 3, 1.1], [-12.5, 21.4, 5, 2], [-9.6, 24.4, 2, .7], [-15.4, 27.6, 4, 1.6], [-19.8, 33, 5, 2], [-16.2, 38.6, 3, .8], [-20.6, 43.5, 5, 1.9], [-15.9, 46.6, 3, .7], [-23.6, 49.4, 5, 1.9], [6.6, 3.4, 4, 1.4], [11, .6, 3, 1.4], [17.6, -2.6, 4, 2], [-6.4, 2, 4, 1.6], [-11.6, 4, 5, 2.2], [-4.6, -4.4, 3, 1.3], [2.6, -9.6, 5, 1.6], [9.6, -10.4, 4, 1.5], [6, -14.4, 6, 1.9], [-14.5, -5, 4, 2.2], [26, -6.6, 3, 1.8]].forEach((c) => crowd(...c));
    [[-29.6, 56.7], [-27.9, 57.3], [-24.3, 56.1], [-23.4, 56.6], [-9.4, 55.9], [-8.3, 56.3], [2.4, 59], [9.2, 57.1], [16.8, 58.95], [17.6, 58.85], [23.6, 57.15], [31.2, 61.4], [31.9, 61.5]].forEach(([x, z]) => person(x, z));
    s.stroll = [[-8.4, 17, -13.8, 29], [-17.6, 30, -18.4, 46], [9, .4, 21, -5], [-9, 0, -19, 8]].map(([a, b, c, d]) => Object.assign(person(a, b, { i: pick([1, 4, 5]) }), { walk: [a, b, c, d], ph: rnd() * 60 }));
    const bq = P.barge[0], [bx, by, bw, bh] = mid(bq), bz = OLD.eye * F2 / (P.barge[0].box[3] - 6 - w.scene.old.HOR); s.veils.push({ p: old((bx - 800) / F2 * bz, OLD.eye + (w.scene.old.HOR - by) / F2 * bz, bz), uv: bq.uv, w: bw / F2 * bz, h: bh / F2 * bz, op: 1, kind: 2, own: 0, when: 2, seed: .5 });
    // smoke: rises from the fires and leans away to the left; in the blue, a low mist over the river
    const dull = P.smoke;
    for (let i = 0; i < 24; i++) { const f = FIRES[i % 2], h = 9 + 9 * rnd(), q = pick(dull); s.veils.push({ smoke: 1, f, dz: (rnd() - .3) * 9, off: (rnd() - .5) * 5, lean: 4 + 12 * rnd(), rise: 20 + 14 * rnd(), rate: 1 / (46 + 26 * rnd()), ph: i / 24 + rnd() * .03, w: h * Math.max(size(q), .7), h, uv: q.uv, p: [0, 0, 0], op0: .50, kind: 1, own: 0, when: 1, seed: rnd(), light: 1 }); }
    P.fire.forEach((q, i) => { const [x, y, pw, ph] = mid(q); for (const [z, k, dx, op, turn] of [[60, 1, 0, 1, 0], [61.6, .8, i ? .5 : 1.6, .7, 1], [58.9, .5, i ? -.4 : -2.4, .75, i]]) { const c = at(x, y, 60), h = ph / D.F * 60 * k, [a, b, e, f] = q.uv; s.veils.push({ glow: 1, p: [c[0] + dx, DECK - .1 + h * .36, z], uv: turn ? [e, b, a, f] : q.uv, w: pw / D.F * 60 * k, h, op0: op, ph: rnd() * 9, kind: 1, own: 0, when: 1, seed: rnd(), light: .25 }); } });
    for (let i = 0; i < 12; i++) { const q = pick(dull), h = 3 + 3 * rnd(), x = -26 + 52 * rnd(), z = 26 + 30 * rnd(); s.veils.push({ mist: 1, base: old(x, h * .3, z), p: old(x, h * .3, z), ph: rnd() * 9, uv: q.uv, w: h * 2.6, h, op0: .5, kind: 1, own: 0, when: 2, seed: rnd(), light: 0 }); }
    s.veilData = new Float32Array(s.veils.length * 16); await breathe();
    // gold
    const out = [], put = (p, seed, q, wd, h, kind, roll = 0, a3 = [0, 0, 0, 0]) => out.push(...p, seed, ...q.uv, wd, h, kind, roll, ...a3), gold = P.spark.filter(({ col: [r, g, b], box }) => r > 118 && r > b * 1.7 && box[2] - box[0] < 44), big = [...gold].sort((a, b) => b.paint - a.paint).slice(0, 60), any = P.spark.filter(({ box, col: [r, g, b] }) => box[2] - box[0] < 50 && r > 118 && r > b * 1.42 && Math.max((box[2] - box[0]) / (box[3] - box[1]), (box[3] - box[1]) / (box[2] - box[0])) < 3);
    const deep = (x, y, z) => (y > D.HOR + 4 ? Math.min(z, (D.EYE - .35) * D.F / (y - D.HOR)) : z);
    for (const q of P.spark) { const [x, y, pw, ph] = mid(q), z = deep(x, y, (y < 130 && pw > 24 ? 30 : x < 430 ? 60 : x < 760 ? 55 : 48) + (rnd() - .5) * 3), k = z / D.F; put(at(x, y, z), rnd(), q, pw * k, ph * k, 1, 0, [0, q.col[0] - q.col[2] < 26 && q.col[1] - q.col[2] < 26 ? 1 : 0, 0, 0]); }
    for (const q of P.row) { const [x, y, pw, ph] = mid(q), k = 62.1 / D.F; put(at(x, y, 62.1), rnd(), q, pw * k, ph * k, 0); }
    s.posts = []; s.lampY = 2.72; for (const q of P.lamp) { const [x, y, pw, ph] = mid(q), z = deep(x, y, 56.75), k = z / D.F, p = at(x, y, z); put(p, rnd(), q, pw * k, ph * k, 0); if (p[0] > STAGE[0] && p[1] > 1.6 && p[1] < 4) s.posts.push(p); }
    const glowing = big.filter(({ col: [r, g] }) => r > g * 1.12 && r > 150), lamp = (x, y, z, size = .26) => { const q = pick(glowing), a = (q.box[2] - q.box[0]) / (q.box[3] - q.box[1]); put([x, y, z], rnd(), q, size * Math.sqrt(a) * (.8 + .5 * rnd()), size / Math.sqrt(a) * (.8 + .5 * rnd()), 0, (rnd() - .5) * .5, [1, 0, 0, 0]); };
    const lantern = (x, y, z, S) => { for (let i = 0; i < 9; i++) { const q = pick(i < 5 ? glowing : gold.filter(({ box }) => box[2] - box[0] > 14)), a = i * 2.4, r = S * .30 * Math.sqrt(i / 9), k = S * (.62 - .035 * i) / Math.max(q.box[2] - q.box[0], q.box[3] - q.box[1]); put([x + Math.cos(a) * r, y + Math.sin(a) * r, z + (rnd() - .5) * .04], rnd(), q, (q.box[2] - q.box[0]) * k, (q.box[3] - q.box[1]) * k, 0, rnd() * 6, [1, 0, 0, 0]); } };
    for (let i = 0; i < 9; i++) { const x = 1 + 3.5 * i, z = i % 2 ? 56.85 : 59.15; s.posts.push([x, 2.7, z]); lantern(x, 2.74, z, .24); } for (const [x, z] of [[HEAD[0] + .2, HEAD[1] + .2], [HEAD[0] + .2, HEAD[3] - .2]]) lantern(x, 2.12, z, .2);
    { const [kx, kz] = KIOSK, ky = height(kx, kz); for (const [r, y, n, S] of [[3.7, 3.12, 30, .17], [3, 2.55, 16, .13], [2.1, 5.3, 18, .15], [.1, 7.75, 1, .3]]) for (let i = 0; i < n; i++) { const a = (i + rnd() * .2) / n * 2 * Math.PI; lamp(kx + Math.cos(a) * r, ky + y + .07 * Math.cos(a * 8), kz + Math.sin(a) * r, S * (1 + .5 * rnd())); } }
    const festoon = (a, c, y, n, sag = .9) => { for (let i = 0; i <= n; i++) { const t = i / n, x = mix(a[0], c[0], t), z = mix(a[1], c[1], t); lamp(x, Math.max(height(x, z), 1) + y - sag * 4 * t * (1 - t) + (rnd() - .5) * .1, z, .17 + .10 * rnd()); } };
    const line = [[-24, 6], [-20, -10], [-11, -16], [2, -18], [14, -14], [24, -17], [35, -14]]; for (let i = 0; i + 1 < line.length; i++) festoon(line[i], line[i + 1], 4.4, 16); festoon([-26, 18], [-24, 6], 4.6, 13); festoon([-27, 38], [-30, 27], 4.6, 12); festoon([-30, 27], [-26, 18], 4.6, 11); festoon([-33, 55.4], [-14, 55.4], 3.4, 22, .5);
    for (let i = 0; i < 70; i++) { const az = -.12 + 1.95 * (i < 44 ? Math.round(rnd() * 5) / 5 * .9 + .12 * rnd() * rnd() : rnd()), r = 119; lamp(Math.sin(az) * r, .8 + 3 * rnd() * rnd(), Math.cos(az) * r, .32 + .42 * rnd()); }   // lights across the river, some of them in clusters
    const knots = [...gold].filter(({ box: [a, b, c, d] }) => c - a > 9 && Math.max((c - a) / (d - b), (d - b) / (c - a)) < 3); for (const [i, [x, z]] of FIRES.entries()) for (let j = 0, W = i ? 2 : 6.2; j < (i ? 300 : 800); j++) {      // the heart of a fire: knots of his thickest gold, small and pale below, larger and redder where they come loose
      const a = rnd() * 2 - 1, h = rnd() ** 1.6, hi = (i ? 1.5 : 1.0) * (1 - a ** 4) * (.55 + .45 * Math.sin(a * (i ? 4 : 10) + 1.3 + i)), want = 1.2 + h * 1.5; let q = pick(knots); for (let t = 0; t < 5; t++) { const o = pick(knots), e = (v) => Math.abs(v.col[0] / Math.max(v.col[1], 1) - want); if (e(o) < e(q)) q = o; }
      const [, , pw, ph] = mid(q), k = (.12 + .16 * rnd() * (1 - .4 * h)) / Math.max(pw, ph); put([x + a * W, DECK + .05 + h * hi, z - .5 + (rnd() - .3) * .8], rnd(), q, pw * k * 1.25, ph * k, 0, 1.57 * (pw < ph) + (rnd() - .5) * .9, [1, 1, 0, 0]); }
    await breathe();
    // rockets: the painter's own two chains, let fall again and again
    const chain = (x0, x1) => { const c = any.filter((q) => { const [x, y] = mid(q); return x > x0 && x < x1 && y < 1290; }); const X = c.reduce((a, q) => a + mid(q)[0], 0) / c.length; return c.map((q) => { const [x, y] = mid(q); return { q, o: [(x - X) / D.F * 52, -y / D.F * 52 * .62] }; }); }, chains = [chain(440, 760), chain(760, 1500)];
    for (let i = 0; i < SLOTS; i++) { const c = chains[i % 2]; for (let j = 0; j < 190; j++) { const { q, o } = pick(c), [, , pw, ph] = mid(q), k = 52 / D.F * (1.05 + .5 * rnd()); put([0, 0, 0], .1 + .9 * rnd(), q, pw * k, ph * k, 2, (rnd() - .5) * .8, [i, o[0], o[1], (rnd() - .5) * 5]); } for (let j = 0; j < 22; j++) { const q = pick(gold); put([0, 0, 0], rnd() * .0999, q, .30, .42, 2, 0, [i, 0, 0, 0]); } }
    await breathe(); const flakes = any.filter(({ box: [a, b, c, d], col: [r, g, bl] }) => c - a > 15 && (r > 120 || rnd() < .08) && Math.max((c - a) / (d - b), (d - b) / (c - a)) < 2.2); for (let i = 0; i < 46; i++) { const q = pick(flakes), [, , pw, ph] = mid(q), k = .062 / Math.max(pw, ph) * (.7 + .8 * rnd()); put([rnd(), rnd(), rnd()], (i + .5) / 46, q, pw * k, ph * k, 3, rnd() * 6); }
    const L = P.last, sky = L.filter((q) => q.box[3] < 1120), tops = [old((1160 - 800) / F2 * 42, OLD.eye + 1383 / F2 * 42 + 3, 42), 0][0];
    for (const q of sky) { const [x, y, pw, ph] = mid(q), z = 42, k = z / F2; put(old((x - 800) * k, OLD.eye + (1383 - y) * k, z), rnd(), q, pw * k * 1.4, ph * k * 1.4, 4, 0, [clamp(y / 1050, 0, 1), ...tops]); }
    for (const q of L) { const [x, y, pw, ph] = mid(q); if (q.box[3] < 1120) continue; const z = y > 1390 ? Math.min(158, (OLD.eye - .06) * F2 / (y - 1383)) : 158, k = z / F2; put(old((x - 800) * k, Math.max(OLD.eye + (1383 - y) * k, .04 + ph * k * .5), z), rnd(), q, pw * k, ph * k, 5); }
    s.dabData = new Float32Array(out); s.glow = new Float32Array(24); s.burst = new Float32Array(24); s.shot = new Float32Array(24); this.reset(w);
  },
  reset(w) { Object.assign(w.state, { fall: 0, blue: 0, dark: 0, last: -1, ember: 0, pier: false, next: 9, n: 0, slots: Array.from({ length: SLOTS }, () => ({ age: -1 })), rnd: random(5) }); w.state.burst?.fill(-1); w.state.glow?.fill(0); },
  step(w, dt, me, calm) {
    const s = w.state, T = w.time, r = s.rnd; if (!me && !s.fall) { this.glow(w, calm); this.smoke(w, T, dt); return; } if (me) s.fall += dt;
    const far = me && me.x > 28.5 && Math.abs(me.z - OLD.z) < 5, busy = s.dark > 0; s.dark = clamp(s.dark + (far ? dt / 6.5 : -dt / 4.5), 0, 1); s.blue = ease(0, 1, s.dark); if (far && s.dark === 1) s.last = s.last < 0 ? 0 : s.last + dt > 52 ? 0 : s.last + dt; else if (s.dark < .5) s.last = -1; else if (s.last >= 0) s.last += dt;
    const pier = me && me.z > 54 && me.x > -14; if (pier && !s.pier) s.next = Math.min(s.next, 1); s.pier = pier; s.next -= me ? dt : 0;      // out on the landing stage they go up ahead of you, over the water
    if (s.next < 0 && !busy) { const q = s.slots.find((q) => q.age < 0); s.next = q ? (pier ? 6.5 + 4 * r() : 8 + 8 * r()) / Math.sqrt(calm) : 1; if (q) {
      const n = s.n++, river = pier || n % 3 !== 2, az = n % 2 ? .82 + .2 * r() : 1.12 + .18 * r(), l = 34 + 14 * r(), x = pier ? me.x + l * Math.sin(az) : river ? 6 + 36 * r() : -14 + 10 * r(), z = pier ? Math.max(me.z + l * Math.cos(az), 67) : river ? 68 + 26 * r() : 58;
      Object.assign(q, { age: 0, from: [x - 3 + 6 * r(), z], p: [x, pier ? 19 + 7 * r() : (river ? 23 : 32) + 11 * r(), z + (pier ? 0 : 8 * r() - 4)], size: .85 + .3 * r(), wild: n % 4 === 3 ? 1 : 0 }); } }
    for (const q of s.slots) if (q.age >= 0 && (q.age += dt) > 26) q.age = -1;
    const hot = s.slots.some((q) => q.age > UP + 5 && q.age < UP + 17) || (s.fall > 5 && s.fall < 20); s.ember += ((hot ? .95 : 0) * (1 - s.blue) - s.ember) * (1 - Math.exp(-dt * .35)); this.glow(w, calm); this.smoke(w, T, dt);
  },
  // Light comes and goes slowly, never as a flash.
  glow(w, calm) {
    const s = w.state, T = w.time, soft = mix(.45, 1, calm); FIRES.forEach(([x, z], i) => s.glow.set([x, 3, z, (1.05 + .12 * Math.sin(T * .8 + i * 2) + .08 * Math.sin(T * 1.7 + i)) * (i ? .8 : 1)], i * 4));
    s.slots.forEach((q, i) => { const t = q.age - UP; if (q.age < 0) { s.burst.set([0, 0, 0, -1], i * 4); s.glow[i * 4 + 11] = 0; return; } s.burst.set([...q.p, q.age], i * 4); s.shot.set([...q.from, q.size, q.wild], i * 4); s.glow.set([q.p[0] - .2 * t, Math.max(q.p[1] - 6 - 1.2 * Math.max(t, 0), 4), q.p[2], 1.15 * soft * ease(0, 2.2 / soft, t) * Math.exp(-Math.max(t - 3, 0) / 5.5) * ease(26 - UP, 18, t)], (i + 2) * 4); });
  },
  smoke(w, T, dt) {
    const s = w.state; for (const v of s.veils) {
      if (v.smoke) { const u = (v.ph + T * v.rate) % 1; v.p = [v.f[0] + v.off - v.lean * u * u - 2 * u, DECK + v.h * .3 + v.rise * u, v.f[1] + v.dz + 2]; v.op = v.op0 * ease(0, .16, u) * (1 - ease(.55, 1, u)); v.grow = .55 + .75 * u; }
      else if (v.glow) v.op = v.op0 * (.88 + .12 * Math.sin(T * .6 + v.ph)); else if (v.mist) { v.p = [v.base[0] + 2.5 * Math.sin(T * .05 + v.ph), v.base[1], v.base[2]]; v.op = v.op0; }
      else if (v.walk) { const [a, b, c, d] = v.walk, l = Math.hypot(c - a, d - b), u = ((T * .32 + v.ph) / l) % 2, t = u < 1 ? u : 2 - u; v.p[0] = mix(a, c, t); v.p[2] = mix(b, d, t); v.bob = .012 * Math.sin(T * 3.2 + v.ph); }
      if (v.foot) v.p[1] = height(v.p[0], v.p[2]) + v.h / 2 - .03 + (v.bob ?? 0);
    }
  },

  uniforms(u, w, V, gl) {
    const s = w.state; if (u.uBlue) gl.uniform1f(u.uBlue, s.blue); if (u['uGlow[0]']) gl.uniform4fv(u['uGlow[0]'], s.glow); if (u.uGroups) gl.uniform3f(u.uGroups, s.bg, ...s.glare); if (u.uBlues) gl.uniform4fv(u.uBlues, s.blues);
    if (u.uFall) gl.uniform1f(u.uFall, s.fall); if (u.uLast) gl.uniform1f(u.uLast, s.last); if (u.uEmber) gl.uniform1f(u.uEmber, s.ember); if (u['uBurst[0]']) gl.uniform4fv(u['uBurst[0]'], s.burst); if (u['uShot[0]']) gl.uniform4fv(u['uShot[0]'], s.shot);
  },
  programs: (D, def, sh, R) => {
    const [v, f] = sh.canvasStrokes(dims({ H: 2134, HOR: 1383, HW: 1.13, EYE: OLD.eye }), { skyish: 0, sway: 'float swayOf(float k, vec3 X) { return 0.; }', fade: `vec2 fadeOf(float kind) { return vec2(.4, .9); } float gone(float kind, vec3 X, float h) { float dd = distance(uP, E); return kind == 12. ? dd * .45 : kind == 8. || kind == 9. ? dd / (kind == 9. ? 4.5 : 7.) + (h - .5) * .35 : moved(X) * 1.7 + (h - .5) * .16; }` });
    // his own strokes, but the rockets light them too, and the sky among them gives way slowly as you walk in
    const [cv, cf] = sh.canvasStrokes(D, def), swap = (t, l) => l.reduce((a, [x, y]) => { if (!a.includes(x)) throw Error('rocket: ' + x); return a.replace(x, y); }, t);
    const mine = [swap(cv, [['uniform float uShow;', night + 'float fray(float h) { float t = smoothstep(.5, 9., distance(uP, E)); return mix(150., 640., t) * pow(h, mix(1., .42, t)); } uniform float uShow; out vec3 vWarm;'], ['float g = sky ? 1. :', 'float g = sky ? 1. - smoothstep(9., 30., (uMode > 0 ? distance(uP, E) : 0.) + (h.x - .5) * 16.) :'], ['- 24. - 130. * h.z', '- 24. - fray(h.z)'],
      ['else if (uMode > 0) g *= clamp(', 'else if (uMode > 0 || a1.z < 8.5) g *= mix(1., clamp('], ['* h.z) / 14., 0., 1.);\n  float live', '* h.z) / 14., 0., 1.), uMode > 0 ? 1. : smoothstep(.05, 1.3, uP.z / K));\n  float live'],
      ['min(a0.x, IMG.x - a0.x) - 10. - 110. * h.z', 'min(min(a0.x, IMG.x - a0.x), a1.z < 8.5 ? a0.y : 1e4) - 10. - (a1.z < 8.5 ? 1. : .55) * fray(h.z)'],
      ['1. - smoothstep(fd.x, fd.y, moved(X) + (h.x - .5) * .16);', '1. - smoothstep(h.x * .8, h.x * .8 + .2, (moved(X) + (a1.z == 6. ? .5 * smoothstep(1200., 800., a0.y) * smoothstep(7., 13., distance(uP, E)) : 0.) - fd.x) / (fd.y - fd.x));'],     // the dark mass on the left shrinks to trees
      ['  vQ = q; vG = g;', '  float w = 0.; for (int i = 2; i < 6; i++) { vec3 b = uGlow[i].xyz - uP; w += uGlow[i].w * exp(-(1. - dot(normalize(b), normalize(X - uP))) * 20.); } vWarm = 1. + min(w, .75) * (.5 + .5 * h.x) * vec3(.58, .50, .24);\n  vQ = q; vG = g;']]), swap(cf, [['in vec2 vUV, vQ;', 'in vec3 vWarm; in vec2 vUV, vQ;'], ['o = vec4(c, a);', 'o = vec4(c * vWarm, a);']])];
    // in the blue the sky is rubbed on upright, thin and calm
    const [kv, kf] = sh.skyStrokes(D, def), sky = [swap(kv, [['ax = vec2(cos(a0.w), sin(a0.w)) * (cos(a0.w) < 0. ? -1. : 1.);', 'ax; float an = turned(a1.w) > .5 ? 1.5 + (fract(a1.w * 37.3) - .5) * .34 : a0.w; ax = vec2(cos(an), sin(an)) * (cos(an) < 0. ? -1. : 1.);']]), kf];
    const [gv, gf] = sh.groundStrokes(D, def, R), ground = [swap(gv, [['.5 * (1. - blue)', '.5 * (1. - uBlue)']]), gf];              // nor may the first painting's colours show in the blue
    return { mine, sky, ground, veils: veils(D, sh, terrain), dabs: dabs(D, sh, terrain), old: [v.replace('moved(X) + (h.x - .5) * .16', 'gone(a1.z, X, h.x)').replace('(min(a0.x, IMG.x - a0.x) - 10. - 110. * h.z) / 14.', '(min(min(a0.x, IMG.x - a0.x), min(a0.y, IMG.y - a0.y)) - 8. - 330. * pow(h.z, .7)) / 14.'), f.replaceAll('uPaint', 'uExtra2')] };
  },
  async build(w, { gl, UNIT, buffer, unpack }) {
    const add = async (k, u) => { const i = await unpack(w.files[k]); await breathe(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const t = await textureInSteps(i); i.close?.(); return [u, t]; };
    w.tex.unshift(await add('whole', UNIT.uImg)); w.tex.push(await add('dabs', UNIT.uExtra), await add('paint2', UNIT.uExtra2));      // from afar the picture is shown whole, sparks and all
    const s = w.state; if (!s.old) { const q = w.files.canvas2, n = q.length / 8, d = new Float32Array(q.length), k = [.1, .1, .001, .1, .1, .01, 1, 1]; await breathe(1); const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => q[a * 8 + 7] - q[b * 8 + 7]); await breathe(1); for (let i = 0; i < n; i++) { for (let c = 0; c < 8; c++) d[i * 8 + c] = q[order[i] * 8 + c] * k[c]; if (!(i & 2047)) await breathe(); } s.old = d; w.files.canvas2 = null; }
    await breathe(1); w.B.old = buffer(s.old, [4, 4], true); await breathe(1); w.B.dabs = buffer(s.dabData, [4, 4, 4, 4], true); w.B.veils = buffer(s.veilData, [4, 4, 4, 4], true, gl.DYNAMIC_DRAW);
    w.P.sky2 = w.P.sky; delete w.P.sky; w.drawCanvas = () => {};       // this world draws them itself, in its own order
  },
  draw(w, V, gl) {
    const { P, B, state: s } = w, inst = (b) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); };
    if (s.blue < 1) { const u = w.use(P.mine, V); gl.uniform1f(u.uShow, 1 - s.blue); layStrokes(u, B.canvas); }
    if (V.t > .3) { w.use(P.sky2, V); laySky(B.sky); }
    if (s.blue > .3 && V.mode === 1) { const [a, b, c, d] = V.clip, n = turnIn(OLD, [a, b, c]), u = w.use(P.old, { ...V, pos: inward(OLD, V.pos), r: turnIn(OLD, V.r), u: turnIn(OLD, V.u), f: turnIn(OLD, V.f), clip: [...n, d + a * OLD.x + c * OLD.z] }); gl.uniform1f(u.uShow, ease(.3, 1, s.blue)); layStrokes(u, B.old); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const [px, , pz] = V.pos, f = V.f; for (const v of s.veils) v.d = (v.p[0] - px) * f[0] + (v.p[2] - pz) * f[2]; s.veils.sort((a, b) => b.d - a.d);
    s.veils.forEach((v, i) => { const g = v.grow ?? 1; s.veilData.set([v.p[0], v.p[1], v.p[2], v.seed, ...v.uv, v.w * g, v.h * g, v.op, v.kind, v.roll ?? 0, v.light ?? 1, v.when ?? 0, v.own], i * 16); });
    gl.bindBuffer(gl.ARRAY_BUFFER, B.veils.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.veilData);
    let u = w.use(P.dabs, V); gl.uniform1f(u.uMirror, 1); inst(B.dabs); u = w.use(P.veils, V); gl.uniform1f(u.uSolid, 0); inst(B.veils);
    gl.uniform1f(u.uSolid, 1); gl.colorMask(false, false, false, false); gl.depthMask(true); inst(B.veils); gl.depthMask(false); gl.colorMask(true, true, true, true); u = w.use(P.dabs, V); gl.uniform1f(u.uMirror, 0); inst(B.dabs);      // the figures leave their depth behind: no lamp shines through them
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  },

  // ---------- where you can go: the banks, the shore, the ramp, the planks ----------
  walk(x, z, S) {
    const was = height(S.x, S.z), stop = [...[[-24, 60.6], [-21, 60.4], [-18, 60.4], [-15, 60.4], [-12.8, 60.6], FIRES[1]].map(([a, b]) => [a, b, 2.4]), [...KIOSK, 3.5], ...TOWER.map(([a, b]) => [a, b, .5]), ...TREES.map(([a, b]) => [a, b, .8])];
    const ok = (a, b, free = false) => a > -42 && a < 44 && b > -24 && b < 65.6 && (onDeck(a, b, .22) || onRamp(a, b) || (!onDeck(a, b) && inland(a, b) > .25)) && (free || Math.abs(height(a, b) - was) < .4) && !stop.some(([c, d, r]) => { const q = Math.hypot(a - c, b - d); return q < r && q < Math.hypot(S.x - c, S.z - d); });
    if (ok(x, z) || !ok(S.x, S.z, true)) return [x, z]; if (ok(x, S.z)) return [x, S.z]; if (ok(S.x, z)) return [S.x, z]; return [S.x, S.z];
  },
  tour: [[0, 1.2, -9, -.08, .03], [4.5, .2, -3, -.01, .01], [7, 0, 0, 0, 0], [9.5, 0, 0, 0, 0], [13, -.3, 7, -.06, .02], [17, -2.4, 10.6, -.25, .12], [22, -5.4, 16, -.12, .22], [28, -9.8, 23, -.05, .28], [34, -14.2, 31.5, .35, .30], [40, -16.4, 40, .55, .16], [46, -18.6, 50, .1, .06], [50, -18.9, 55.6, .5, .1], [54, -14, 57.2, 1.4, .1], [60, -4, 58, 1.36, .12], [68, 9, 58, 1.12, .24], [76, 21, 58, 1.2, .16], [82, 30.5, 58, 1.2, .06], [87, 35.6, 58, .95, .1], [100, 35.6, 58, .95, .12]],
};
function mix3(a, b, t) { return a.map((v, i) => mix(v, b[i], t)); }
