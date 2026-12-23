// The water. First a pool of colour that covers it all, then her touches: long level dabs and short upright ones, each filled with one colour of whatever stands above that place.
import { MAPU as MAP } from './plan.js';
import { GUARD, DEPTH } from './wash.js';

// What the water makes of the colour it mirrors. X: where, r: the mirrored colour, up: how steeply you look down (0 level, 1 straight down).
const WET = `
vec3 wet(vec3 X, vec3 r, float up) {
  float see = mix(.96, .58, pow(clamp(up, 0., 1.), .7)), l = dot(r, vec3(.33)); vec3 body = vec3(.60, .60, .51) * (.88 + .22 * vnoise(X.xz * .09 + 4.));
  vec3 c = mix(body, r * vec3(.975, .97, .95), see); vec2 p = X.xz * vec2(.021, .05); float t = uTime * .016 * uCalm;
  float band = vnoise(p + vec2(t * 2., t)) * .6 + vnoise(p * 2.7 - vec2(t, t * 2.6)) * .4;                            // air passing over: the sheet goes blue where it is ruffled, cream where it lies still
  c = mix(c, vec3(.60, .71, .71) * (.38 + .80 * l), .62 * smoothstep(.52, .68, band)); c = mix(c, vec3(.88, .81, .68) * (.30 + .88 * l), .55 * smoothstep(.46, .26, band));
  return c;
}
// 1 inside the picture; in the hall it comes up as you step to the frame.
float living() { return uMode > 0 ? 1. : smoothstep(.2, 1.2, uP.z) * smoothstep(.9, 1., uT); }
// Her own water. Behind the parapet she could not see it: there the nearest she did see runs on. w: how much it has to say.
vec4 hers(vec3 X) {
  vec2 w = onWall(X.xz); float gap = max(0., w.y + 14.) * (1. - smoothstep(20., 31., w.x)) * step(w.y, .5); vec3 Y = vec3(X.x - gap * .819, X.y, X.z + gap * .574); if (Y.z < ZC) return vec4(0.);
  vec2 q = onCanvas(Y), e = clamp(q, vec2(.03, .56), vec2(.78, .975)); float off = length((q - e) * vec2(1., .6));
  return vec4(textureLod(uPaint, e, 4. + min(3.5, off * 9.)).rgb, exp(-gap * .11 - off * 4.5) * (1. - smoothstep(.10, .5, distance(uP, E) / distance(X, E))));
}
`;
export const pool = (D, sh) => [sh.common(D) + `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`, sh.common(D) + sh.rays + DEPTH + MAP + 'uniform sampler2D uPaint;' + WET + `
uniform sampler2D uExtra; out vec4 o;
void main() {
  vec3 d = normalize(ray()); if (d.y > -.0004) discard; float k = (SEA - uP.y) / d.y; if (k > 890.) discard; vec3 X = uP + d * k; if (cut(X) || (uMode == 0 && X.z < ZC)) discard; if (mapAt(X.xz).r > .12) discard;
  vec2 uv = gl_FragCoord.xy / uRes; float fade = 1. / (1. + k * .035), n1 = vnoise(X.xz * .55 + uTime * .10 * uCalm) - .5, n2 = vnoise(X.xz * 2.1 - uTime * .22 * uCalm) - .5, n3 = vnoise(X.xz * .12) - .5;
  float live = living(); vec3 c = vec3(.72, .73, .64); if (live > 0.) {                                           // the edges of what it mirrors come out as cut patches, not as a blur
    float s = exp2(floor(log2(max(k, 4.)) + .5)), a = vnoise(X.xz * 6. / s + uTime * .08 * uCalm + 11.), b = vnoise(X.xz * 17. / s - uTime * .15 * uCalm + 5.), q1 = floor(a * 7.) / 7. - .43, q2 = floor(b * 5.) / 5. - .4; c = mix(c, textureLod(uExtra, clamp(uv + vec2(q1 * .030 + q2 * .016, q1 * .055 + q2 * .038 + n3 * .02), .004, .996), 1.9).rgb * (1. + .05 * q1 + .05 * q2), live);
  }
  c = wet(X, c, -d.y) * (1. + n2 * .07 * fade); vec4 her = hers(X); c = mix(c, her.rgb, mix(.8, her.a, live));
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 e = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(e, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); }
  gl_FragDepth = uMode > 0 || uT > .99 ? depthOf(sunk(k, uP.y - SEA) * dot(d, uFw)) : 1.; o = vec4(c, 1.);
}`];
export const touches = (D, sh, R) => [sh.common(D) + sh.palette(R) + GUARD + MAP + 'uniform sampler2D uPaint;' + WET + `
uniform sampler2D uTab, uExtra; uniform int uN, uLevel; uniform float uCell, uR0, uR1, uCov; out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed; out vec2 vAsp;
vec3 at(vec2 uv, float l) { return textureLod(uExtra, clamp(uv, .003, .997), l).rgb; }
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.; vAsp = vec2(4., 0.);
  ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2; vec3 h = hash3(ivec3(id, uLevel + 300)), k = hash3(ivec3(id, uLevel + 340));
  float life = uTime * mix(.05, .085, h.x) * uCalm + h.y * 9., ph = fract(life); vec3 e = hash3(ivec3(id, uLevel + 400 + 16 * int(floor(life)))), e2 = hash3(ivec3(id.yx, uLevel + 401 + 16 * int(floor(life))));
  vec2 xz = (vec2(id) + e.xy) * uCell; vec3 X = vec3(xz.x, SEA, xz.y), to = X - uP; float d = length(to), up = -to.y / d; if (cut(X) || (uMode == 0 && X.z < ZC + .05)) return;
  float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (k.x - .5) * uR0 * .12) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (k.x - .5) * uR1 * .06)); if (g < .01) return;
  g *= smoothstep(0., .14, ph) * (1. - smoothstep(.86, 1., ph)); if (mapAt(xz).r > -.12) return;
  vec3 v = toView(X); if (v.z < .4) return; vec4 c0 = proj(v); vec2 uv = c0.xy / c0.w * .5 + .5; if (uv.x < -.12 || uv.x > 1.12 || uv.y < -.12 || uv.y > 1.05) return;
  bool tall = e.z < .36; float L = (tall ? .062 : .125) * d * (.55 + .95 * e2.x) * (.75 + .5 * up), W = L * (tall ? .13 : .17) * (.6 + .9 * e2.y * e2.y), dx = 0.;
  if (d > 60. && !tall) W *= .8;
  float want = uCell * uCell * uCov * max(up, .012) / (L * W) * (tall ? 1.6 : 1.); g *= smoothstep(0., .12, want - k.y * .999 * step(want, 1.)); if (g < .01) return;
  vec2 wob = vec2((e2.z - .5) * .008, (k.z - .5) * .05 + (e2.x - .5) * .03); vec3 r; float still = 1.;
  if (tall) {                                                            // an upright touch looks for something upright to answer to: a mast, the edge of a house, a hull
    float best = 0., px = 1. / float(textureSize(uExtra, 0).x), span = 1.7 * px; r = vec3(0.);
    for (int i = -5; i <= 5; i++) { vec2 q = uv + wob + vec2(float(i) * span, 0.); vec3 s = at(q, .3), a = at(q - vec2(5.5 * px, 0.), .8), b = at(q + vec2(5.5 * px, 0.), .8); float c = min(dot(a - s, vec3(.34)), dot(b - s, vec3(.34))) * (1. + .15 * e.z); if (c > best) { best = c; r = s; dx = float(i) * span; } }
    g *= smoothstep(.07, .15, best); if (g < .01) return; W = clamp(W, .0032 * d, .0062 * d); dx *= 2. / uFoc.x * v.z;
  } else r = at(uv + wob, 1.8);
  vec3 c = wet(X, r, up); vec4 her = hers(X); c = mix(c, her.rgb, her.a * .85); c *= 1. + (e2.x - .5) * .15; c = mix(c, c * vec3(1.05, .98, .95), step(.8, k.x)); c = mix(c, vec3(.93, .90, .80), .3 * step(.972, h.z) * smoothstep(.4, .7, dot(c, vec3(.33))) * smoothstep(120., 40., d));
  float lum = dot(c, vec3(.33)), cool = c.b - c.r; ivec2 grp = lum < .40 ? G_water_warm : cool > -.06 && e2.y > .35 ? G_water_blue : (lum > .58 ? G_water_light : (cool < -.14 ? G_water_warm : G_water_light));
  vec2 wl = onWall(xz); { float own = guard(X, L, k.z, .10, .36), unseen = wl.y < -11.5 || wl.x > 24. + wl.y ? 0. : uMode == 0 ? smoothstep(.8, 1., uT) : 1.; g *= max(own, unseen) * smoothstep(0., .2, living() * 1.2 - k.z); } if (g < .01) return;
  ivec2 cell = ivec2(grp.x + int(e2.z * float(grp.y)), 0); vec4 a = texelFetch(uTab, cell, 0), own = texelFetch(uTab, cell + ivec2(0, 1), 0);
  vTint = clamp(mix(vec3(1.), c / max(own.rgb, .05), .90), .3, 1.9); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  float sl = (e2.x - .5) * .10 + sin(uTime * .8 * uCalm + h.x * 6.28) * .015; vec2 ax = tall ? vec2(sl * 1.6, 1.) : vec2(1., sl), off = ax * q.x * L * .5 + vec2(-ax.y, ax.x) * q.y * W * .5; off.x += dx + (tall ? sin(uTime * 1.1 * uCalm + X.z * .4 + k.y * 6.28) * W * .5 : (ph - .5) * L * .22);
  gl_Position = projCard(X, off, .0); vUV = a.xy + (vec2(q.x, q.y * (h.z < .5 ? -1. : 1.)) * .5 + .5) * a.zw; vQ = q; vG = g; vSeed = k.y; vAsp = vec2(L / W, tall ? 0. : (h.x - .5) * 1.1);
}`, sh.common(D) + `
uniform sampler2D uAtlas; in vec2 vUV, vQ; in vec3 vTint; in float vG, vSeed; in vec2 vAsp; out vec4 o;
void main() {                                                            // a wet brush drawn once across: it thins out towards both ends and leaves a few bristle lines
  float x = vQ.x, y = vQ.y * 1.25 + vAsp.y * (x * x - .35), br = vnoise(vec2(y * 4. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(x * vAsp.x * .8 + vSeed * 50., y * 1.5 + vSeed * 77.)), dry = vnoise(vec2(x * vAsp.x * .35 + vSeed * 13., y * 6. + vSeed * 40.));
  float m = min((1. - abs(x) - .30 * br) * vAsp.x, 1. - abs(y) - .34 * br2 - .35 * x * x); m = min(m, (dry + .55 - .75 * abs(x)) * 1.4); m = min(m, (vG * 1.35 - (x * .5 + .5) - .3 * br) * vAsp.x);
  float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard; vec2 uv = vUV; o = vec4(mix(texture(uAtlas, uv).rgb, textureLod(uAtlas, uv, 3.).rgb, .35) * vTint, a);
}`];

// The small upside-down picture the water is painted from.
export function mirrorTarget(gl, w, h) {
  const t = gl.createTexture(), z = gl.createRenderbuffer(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); const levels = 1 + Math.floor(Math.log2(Math.max(w, h)));
  gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); const old = gl.getParameter(gl.FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); gl.bindFramebuffer(gl.FRAMEBUFFER, old);
  return { t, z, fb, w, h, free() { gl.deleteTexture(t); gl.deleteRenderbuffer(z); gl.deleteFramebuffer(fb); } };
}
