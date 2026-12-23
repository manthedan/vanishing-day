// Whistler's own ways of painting, as shader programs: things you can see through (people, smoke), and dabs of thick gold (sparks, lamps, their reflections).
import { deckTest, KIOSK } from './plan.js';
const M0 = 'vec2(-64., -44.)';
// Shared by everything: how the fires and the rockets light the place, and the blue that comes when your eyes get used to the dark.
export const night = `
uniform float uBlue; uniform vec4 uGlow[6];                             // uBlue 0 = black and gold, 1 = blue and gold. uGlow: place, strength
float warmth(vec3 X, float seed) { float w = 0.; for (int i = 0; i < 6; i++) { vec3 v = uGlow[i].xyz - X; float r = i < 2 ? 60. : 240.; w += uGlow[i].w / (1. + dot(v, v) / r); } vec3 k = vec3(${KIOSK[0].toFixed(1)}, 4., ${KIOSK[1].toFixed(1)}) - X; if (X.z > 54. && X.x > -2. && X.x < 32.) { vec2 a = vec2(mod(X.x + 2.5, 7.) - 3.5, X.z - 59.15), b = vec2(mod(X.x - 1., 7.) - 3.5, X.z - 56.85); w += .75 * (exp(-dot(a, a) / 1.5) + exp(-dot(b, b) / 1.5)) * smoothstep(5., 1.5, abs(X.y - 1.6)); }   // the lamps of the landing stage
  return (w + 1.3 / (1. + dot(k, k) / 34.)) * (.72 + .56 * seed) * (1. - uBlue); }
float turned(float seed) { return smoothstep(seed * .7, seed * .7 + .3, uBlue); }   // the blue arrives stroke by stroke
`;
export const map = `uniform sampler2D uGround; vec3 mapAt(vec2 p) { vec2 q = (p - ${M0}) / 128.; vec3 m = textureLod(uGround, clamp(q, .002, .998), 0.).rgb; m.g *= smoothstep(.0, .03, min(min(q.x, 1. - q.x), min(q.y, 1. - q.y))); return m; }
float inland(vec2 p) { return mapAt(p).r * 16. - 8.; }`;
export const blueSky = `vec3 blueAt(float u) {                       // the evening behind the bridge, from the river up to the zenith, as the second painting has it
  vec3 c = mix(vec3(.355, .545, .575), vec3(.375, .568, .597), smoothstep(-.02, .1, u)); c = mix(c, vec3(.33, .514, .498), smoothstep(.12, .33, u)); c = mix(c, vec3(.262, .443, .44), smoothstep(.33, .53, u)); return mix(c, vec3(.20, .36, .37), smoothstep(.53, .95, u)); }
`;
export const deck = `bool onDeck(vec2 p) { return ${deckTest}; }`;

const out = `gl_Position = vec4(2, 2, 2, 1); vUV = vec2(0); vTint = vec4(0); vRim = vec4(0);`;
const mix4 = `precision highp float; uniform sampler2D uExtra; in vec2 vUV; in vec4 vTint, vRim; out vec4 o;`;
// ---------- people and smoke: glazes, laid from the back to the front ----------
export const veils = (D, sh, terrain) => [sh.common(D, terrain) + night + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3;
// centre, seed | picture rect | width, height, opacity, kind (0 person, 1 smoke, 2 barge) | roll, light, shows in (0 both, 1 black, 2 blue), 1 = the painter's own
out vec2 vUV; out vec4 vTint, vRim; out vec3 vS;
void main() {
  ${out} vS = vec3(0);
  vec3 X = a0.xyz; if (cut(X) || (uMode == 0 && X.z < ZC + .1)) return; vec3 v = toView(X); if (v.z < .3) return;
  float al = a2.z * (a3.z < .5 ? 1. : a3.z < 1.5 ? 1. - uBlue : smoothstep(.35, 1., uBlue)), mv = moved(X), seed = a0.w;
  if (a3.w < .5) { vec2 q = onCanvas(X); bool seen = X.z > ZC && q.x > -.05 && q.x < 1.05 && q.y > -.05 && q.y < 1.05; if (seen) al *= smoothstep(.16, .42, mv + (seed - .5) * .1); if (uMode == 0) al *= smoothstep(.6, 1., uT) * (seen ? 1. : smoothstep(.1, 1.3, uP.z / K)); }
  al *= a2.w == 0. && a3.w < .5 ? smoothstep(.6, 3.2, v.z) : smoothstep(.5, 1.6, v.z - (a2.w == 1. ? a2.x * .22 : 0.)); if (al < .01) return;                       // it thins out as you walk through it
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1), off = (q - .5) * a2.xy; float c = cos(a3.x), s = sin(a3.x); off = mat2(c, s, -s, c) * off;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; gl_Position = projCard(C, off * fl, .25 * fl);
  vUV = mix(a1.xy, a1.zw, vec2(q.x, 1. - q.y)); vS = a2.w == 1. ? vec3(q - .5, seed) : vec3((q - .5) * a2.xy, seed); if (a2.w == 1. && a3.y > .2 && a3.y < .3) al *= smoothstep(3., 15., v.z);
  float w = warmth(X, seed) * a3.y, b = turned(seed); vec3 lit = vec3(1.) + w * vec3(.62, .44, .12);
  if (a2.w == 1.) vTint = vec4(mix(lit * mix(.66, 1., smoothstep(0., .6, w)), vec3(.95, 1.35, 1.55), b), al); else if (a2.w == 0.) vTint = vec4(mix((vec3(1.) + w * vec3(.28, .18, .04)) * (a3.w > .5 ? 1. : mix(.50, 1., smoothstep(.05, .7, w))), vec3(.55, 1.05, 1.35), b), al); else vTint = vec4(vec3(1.), al);
  if (a2.w == 0.) {                                                    // a warm edge on the side of the nearest light
    vec3 L = vec3(0.); for (int i = 0; i < 6; i++) { vec3 g = uGlow[i].xyz - X; L += normalize(g) * uGlow[i].w / (1. + dot(g, g) / 200.); }
    vec2 dir = vec2(dot(L, uR), -max(dot(L, uU), 0.)); float n = length(dir); vRim = vec4(dir / max(n, 1e-3) * (a1.zw - a1.xy) * vec2(.10, .05) * (a1.z < a1.x ? vec2(-1., 1.) : vec2(1.)), min(w * .55, .8) * (a3.w > .5 ? smoothstep(.2, .6, mv) : 1.), 1. - a3.w);
  }
}`, sh.common(D) + `
uniform sampler2D uExtra; uniform float uSolid; in vec2 vUV; in vec4 vTint, vRim; in vec3 vS; out vec4 o;
void main() {
  vec4 t = texture(uExtra, vUV); vec3 c = t.rgb * vTint.rgb; float a = vTint.a; if (vRim.z > 0.) { float in_ = textureLod(uExtra, vUV + vRim.xy, 3.5).a; c += vec3(.40, .29, .10) * smoothstep(.35, 1., t.a - in_) * vRim.z * (.5 + t.g * 4.); }
  if (vRim.w > .5) {                                                   // a figure is one sweep of a thin brush: where it thins, single hairs of paint give out
    float n = vnoise(vec2(vS.x * 24. + vS.z * 70., vS.y * 1.6 + vS.z * 30.)) * .6 + vnoise(vec2(vS.x * 70. + vS.z * 40., vS.y * 4. + 9.)) * .4; t.a = smoothstep(.06 + .30 * n, .50 + .34 * n, t.a) * .90 * smoothstep(.0, .4, a); a = mix(a, smoothstep(n * .95 - .12, n * .95 + .10, a), .55); c *= .74 + .55 * vnoise(vec2(vS.x * 17. + vS.z * 90., vS.y * 2.1));
  }
  else if (vS != vec3(0.)) a *= smoothstep(.0, .24, min(.5 - abs(vS.x), .5 - vS.y) + (vnoise(vS.xy * vec2(11., 5.) + vS.z * 50.) - .5) * .20);   // smoke has no straight edges
  o = vec4(c, t.a * a); if (o.a < .004 || (uSolid > .5 && (vRim.w < .5 || o.a < .5))) discard;
}`];

// ---------- gold: every spark and lamp, once in the air and once in the river ----------
export const dabs = (D, sh, terrain) => [sh.common(D, terrain) + map + deck + night + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3;
// place, seed | picture rect | width, height, kind, roll | kind 2: rocket, place in its chain x, y, z; kind 4: where it hangs in the chain (0 top .. 1)
// kinds: 0 lamp, 1 one of the painted sparks, 2 rocket, 3 falling close round you, 4 the last rocket behind the bridge, 5 lamp only seen in the blue
uniform float uFall, uLast, uEmber, uMirror; uniform vec4 uBurst[6], uShot[6];   // burst point, seconds since it left the ground | from x, z, size, how wild
out vec2 vUV; out vec4 vTint, vRim;
float drop(float t, float v) { return v * (t - 1.4 * (1. - exp(-t / 1.4))); }
void main() {
  ${out}
  vec3 X = a0.xyz; float seed = a0.w, s2 = fract(seed * 57.31), s3 = fract(seed * 191.7), size = 1., al = 1., roll = a2.w, heat = 1.; int kind = int(a2.z + .5);
  if (kind == 0) { size = .93 + .07 * sin(uTime * (.6 + s2) + seed * 40.); if (a3.y > .5) { X.y += .06 * sin(uTime * (1. + s3) + seed * 30.); al = (.8 + .2 * sin(uTime * (.7 + s3) + seed * 90.)) * (1. - smoothstep(.1, .6, uBlue)); } }
  else if (kind == 5) { al = turned(seed); }
  else if (kind == 1) {                                                // it hangs where he put it until somebody steps in; then it finishes its fall
    float t = max(uFall - .8 - 5.5 * seed, 0.), v = .9 + .9 * s2; X.y -= drop(t, v); X.x -= .22 * drop(t, .7) + .25 * sin(t * .8 + seed * 40.) * (1. - exp(-t)); X.z += .2 * sin(t * .6 + s3 * 40.) * (1. - exp(-t));
    roll += .5 * sin(t * (.5 + s3)) * (1. - exp(-t)); al = 1. - smoothstep(9. + 13. * s3, 13. + 13. * s3, t); size = mix(.55, 1., al) * mix(1., mix(.3, 1., smoothstep(5., 45., distance(X, uP))), smoothstep(.12, .45, moved(X)));
    if (a3.y > .5) al *= 1. - smoothstep(.12, .35, moved(X));         // flecks of grey, right only as part of the picture
  } else if (kind == 2) {
    vec4 b = uBurst[int(a3.x + .5)], g = uShot[int(a3.x + .5)]; float age = b.w; if (age < 0.) return; const float UP = 3.6;
    if (seed < .10) {                                                  // the climb: a thin chain of dabs, one behind the other
      float t = age - seed * 9.; if (t < 0. || t > UP) return; float q = t / UP; q = 1. - (1. - q) * (1. - q); X = mix(vec3(g.x, 1.6, g.y), b.xyz, vec3(q * q, q, q * q)); X.x += .35 * sin(t * 5. + seed * 6.) * (1. - q); size = .55 * (1. - seed * 5.); al = smoothstep(0., .4, t) * (1. - smoothstep(UP - .5, UP, t) * .8);
    } else {
      float t = age - UP - s2 * .5; if (t < 0.) return; vec3 o = a3.yzw * g.z; float w = g.w; if (w > .5) { float q = s3 * 2. - 1., az = seed * 400.; o = vec3(cos(az) * sqrt(1. - q * q), q * .8 + .1, sin(az) * sqrt(1. - q * q)) * g.z * (4. + 5. * s2); }
      X = b.xyz + o * (1. - exp(-t / (.9 + .09 * length(o)))); X.y -= drop(max(t - 1.2, 0.), .8 + .8 * s2); X.x -= .2 * t * (.5 + s3) + .22 * sin(t * .9 + seed * 60.); X.z += .22 * sin(t * .7 + s3 * 50.);
      float life = 7. + 11. * s3 * s3 + 3. * s2; al = smoothstep(0., .7, t) * (1. - smoothstep(life * .7, life, t)); size = mix(.5, 1., al) * mix(1., 1.35, w) * mix(.34, 1., smoothstep(10., 62., distance(X, uP))); roll += .4 * sin(t + seed * 30.);
    }
  } else if (kind == 3) {                                              // a few come down close enough to look at
    if (seed > uEmber) return; vec3 B = vec3(15., 8., 15.); X.y = 8. - mod(a0.y * 8. + uTime * (.34 + .2 * s2), 8.); X.xz = uP.xz + mod(a0.xz * 15. + vec2(-.12, .05) * uTime - uP.xz + 7.5, B.xz) - 7.5; X.x += .2 * sin(uTime * .7 + seed * 50.);
    X.y += terrain(uP.xz); al = smoothstep(0., .5, uEmber - seed) * smoothstep(8., 6.6, X.y) * smoothstep(7.4, 5.5, length(X.xz - uP.xz)) * smoothstep(.0, .5, X.y - max(terrain(X.xz), .0)); roll += .6 * sin(uTime * .5 + seed * 30.);
  } else if (kind == 4) {
    if (uLast < 0.) return; float t = uLast - 1.6 * a3.x; if (t < 0.) return; vec3 top = vec3(a3.y, a3.z, a3.w); X = mix(top, X, 1. - exp(-t / (.7 + 1.2 * a3.x))); float q = max(t - 9., 0.); X.y -= drop(q, .55 + .4 * s2) + .04 * t; al = smoothstep(0., .9, t) * (1. - smoothstep(9. + 8. * s3, 14. + 9. * s3, t)); size = mix(.6, 1., al);
  }
  if (kind >= 1 && kind <= 3) al *= 1. - smoothstep(.05, .6, uBlue); if (kind == 0 && X.y > 5.) al *= 1. - .9 * smoothstep(.1, .7, uBlue);
  if (al < .01 || X.y < .03 || cut(X) || (uMode == 0 && X.z < ZC + .1)) return;
  vec2 wh = a2.xy * size, q = vec2(gl_VertexID & 1, gl_VertexID >> 1), off; vec3 P = X; float bias = .3;
  if (uMirror > .5) {                                                  // the same dab in the river: where the eye meets the water on its way down to the mirrored spark
    if (kind == 3 && X.y > 3.) return; float k = uP.y / (uP.y + X.y); P = vec3(uP.xz + (X.xz - uP.xz) * k, 0.).xzy; if (inland(P.xz) > -.15 || onDeck(P.xz)) return;
    float d = length(P - uP); wh *= k; if (kind == 0 || kind == 5) wh = vec2(wh.x * .7, max(wh.y * 2.2, d * .012)); else wh = vec2(wh.x * 1.25, wh.y * .8);
    float r = sin(P.z * 2.3 + uTime * 1.1 + seed * 20.) * .6 + sin(P.x * 1.7 - uTime * .8) * .4; P.x += r * .05 * sqrt(d); al *= (.42 + .25 * r) * (kind == 1 ? smoothstep(3., 9., uFall) : smoothstep(.04, .16, moved(X) + (uMode == 1 && X.x > 40. ? 1. : 0.))); roll *= .3; bias = .5 + .03 * d; if (kind == 0 && uMode == 0) al = 0.; if (al < .02) return;
  } else if (kind == 3 || kind == 2) { if (uMode == 0) al *= smoothstep(.8, 1., uT); }
  if (kind == 0 && a3.x > .5) { vec2 p = onCanvas(X); if (p.x > 0. && p.x < 1. && p.y > 0. && p.y < 1.) al *= smoothstep(.2, .5, moved(X)); if (uMode == 0) al *= smoothstep(.7, 1., uT); if (al < .01) return; }
  vec3 v = toView(P); if (v.z < .25) return; off = (q - .5) * wh; float c = cos(roll), s = sin(roll); off = mat2(c, s, -s, c) * off; float mn = v.z * 1.1 / (uFoc.y * uRes.y), big = max(1., mn / max(wh.x, 1e-3)); if (big > 1.) { off *= big; al *= max(1. / big, .45); }
  float fl = uMode == 0 ? flatten(P.z) : 1.; gl_Position = projCard(E + (P - E) * fl, off * fl, bias * fl);
  vUV = mix(a1.xy, a1.zw, vec2(q.x, uMirror > .5 ? q.y : 1. - q.y)); vTint = vec4(kind == 1 || uMirror > .5 ? vec3(1.) : vec3(kind == 4 ? 1.25 : 1.06), al * (kind == 3 ? smoothstep(.8, 1.7, v.z) : smoothstep(.25, .6, v.z)));
}`, `#version 300 es
${mix4}
void main() { vec4 t = texture(uExtra, vUV); o = vec4(t.rgb * vTint.rgb, t.a * vTint.a); if (o.a < .01) discard; }`];
