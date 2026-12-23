// Turner's paint is soft: broad dry sweeps that run out into bristle marks, seldom an edge. The engine's own stroke programs are used, with these changes:
// the paint lies as thick as the atlas says (dry edges, no hard cut), far strokes take on the colour of the storm behind them, and things near the engine catch its fire.
export const patch = (s, ...pairs) => { for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error('train: the engine shader has changed near: ' + a.slice(0, 60)); s = s.replace(a, () => b); } return s; };
export const air = `
uniform sampler2D uSky, uExtra3, uExtra4; uniform float uOpen, uFlash; uniform vec4 uFire, uSun; out vec4 vHaze;
float opened(vec3 d) { if (uOpen <= 0.) return 0.; float c = dot(normalize(d.xz + 1e-5), uSun.xz); return smoothstep(0., 1., uOpen * 2.7 - (1. - c) * .85) * mix(.72, 1., .5 + .5 * c); }
vec3 skyTo(vec3 d) {
  vec2 a = vec2(atan(d.x, d.z) / 6.2831853 + .5, clamp((90. - degrees(asin(clamp(d.y, -1., 1.)))) / 96., .004, .985) * .5); vec3 c = textureLod(uSky, a, 0.).rgb;
  float o = opened(d); if (o > 0.) {
    vec3 e = textureLod(uExtra4, a, 0.).rgb; float fw = dot(d.xz, uSun.xz);       // Turner's own sunset, broadly, and its edges carried on round about
    if (fw > .05) { vec2 q = vec2(800. + 1024. * dot(d.xz, vec2(uSun.z, -uSun.x)) / fw, 885. - 1024. * d.y / fw) / vec2(1600., 1191.), k = clamp(q, vec2(.06), vec2(.94, .72)); e = mix(e, textureLod(uExtra3, k * vec2(1., .6667), 4.5).rgb * 1.08, exp(-2.6 * distance(q, k)) * smoothstep(.05, .4, fw)); }
    c = mix(c, e, o); } return c;
}
// The storm in front of X: patchy, thicker far off. As the train goes by everything drowns in gold and white for a moment.
vec4 hazeAt(vec3 X) {
  vec3 v = X - uP; float d = length(v), a = .8 * (1. - exp(-max(d - 7., 0.) / mix(48., 115., vnoise(X.xz * .021 + 3.)))) * mix(1., .72, uOpen); vec3 c = skyTo(normalize(vec3(v.x, max(v.y, .0) + d * .045, v.z)));
  float f = uFlash * smoothstep(1., 26., d); return vec4(mix(c, vec3(.98, .91, .70) * (.9 + .16 * vnoise(X.xz * .3 + X.y)), f * .85), max(a, f * .9));
}
vec3 fireOn(vec3 X) { vec3 v = X - uFire.xyz; return vec3(1.25, .55, .16) * uFire.w / (1. + .2 * dot(v, v)); }
`;
export const softFrag = (common) => common + `
uniform sampler2D uAtlas; uniform float uSoft; in vec2 vUV, vQ; in vec3 vTint; in float vG, vSeed; in vec4 vHaze; out vec4 o;
void main() {
  vec4 t = texture(uAtlas, vUV); vec2 px = vUV * vec2(textureSize(uAtlas, 0)); float mag = clamp(1.4 - length(dFdy(px)) - length(dFdx(px)) * .5, 0., 1.);
  float br = vnoise(vec2(px.y * .5 + vSeed * 40., px.x * .022)) - .5, gr = vnoise(px * .55 + vSeed * 70.) - .5, thin = 1. - abs(2. * t.a - 1.);
  float a = t.a + (br * .7 + gr * .5) * mag * thin; a = min(a, (vG * 1.25 - (vQ.x * .5 + .5) - .2 * vnoise(vec2(vQ.y * 5. + vSeed * 60., 1.))) * 5.);
  if (uSoft > 0.) { a = clamp(a, 0., 1.); a *= a * uSoft; if (a < .008) discard; } else { a += (hash3(ivec3(gl_FragCoord.xy, 3)).x - .5) * .3 * thin; if (a < .14) discard; }
  vec3 c = t.rgb * vTint * (1. + (br * .16 + gr * .1) * mag); float l = dot(c, vec3(.3, .55, .15));
  o = vec4(mix(c, vHaze.rgb * (.86 + .28 * clamp(l * 1.4, 0., 1.)), vHaze.a), a);
}`;
// The engine's ground, solid and sky programs, softened.
export const soften = (sh, D, def, R) => {
  const c = sh.common(D), frag = softFrag(c), [gv] = sh.groundStrokes(D, def, R), [sv] = sh.solidStrokes(D, def), [kv] = sh.skyStrokes(D, def), pre = c.length;
  const outs = 'out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;', glaze = 'uniform float uSoft; ';                 // uSoft > 0: the second coat. The same strokes once more, wider, thin as a glaze, so that neighbours run together. It lies a hair above the first: at the same depth, whether a stroke's own glaze shows would hang on how the card rounds
  const above = (s) => [s, 'if (uSoft > 0.) gl_Position.z -= 1e-6 * gl_Position.w; ' + s];
  const ground = patch(gv, ['uniform int uN, uLevel;', air + glaze + 'uniform int uN, uLevel;'], ['float seenOnly = guard(X, L, e.y);', 'float seenOnly = guard(X, L, e.y); if (X.z > ZC && uT > .5) { float o = max(max(-q.x, q.x - 1.), 0.), low = max(q.y - 1., 0.); if (o + low > 0. && q.y > .5) target = mix(target, textureLod(uPaint, clamp(q, .02, .98), 5.).rgb, .55 * exp(-4. * (o + low)) * (1. - smoothstep(.5, 1.1, moved(X)))); if (q.x > 0. && q.x < .5 && q.y > .5) seenOnly = max(seenOnly, 1. - clamp((q.x * IMG.x + 20. - 520. * e.y) / 14., 0., 1.)); }'],
    ['L *= al;', 'if (uSoft > 0.) { L *= 1.25; W *= 1.8; } L *= al;'], ['vec2 xz;        // may be moved', 'vec2 xz; vec3 rgb; float own;   // rgb: the colour wanted, own: how much it counts'], ['s.xz = xz;\n', 's.xz = xz; s.rgb = vec3(.6); s.own = 0.;\n'],
    ['vec3 target = c.rgb * s.toward * (.86 + .28 * vnoise(xz * .05 + 30.));', 'vec3 target = mix(c.rgb * s.toward, s.rgb, s.own) * (.92 + .16 * vnoise(xz * .06 + 30.));'],
    ['target = mix(target, seen, .5 * (1. - blue));', 'target = mix(target, seen, .35 * (1. - blue) * (1. - smoothstep(.3, .9, moved(X))));'], ['vec2 a2; float al = 1.;', 'vHaze = hazeAt(X); vTint *= 1. + fireOn(X); vec2 a2; float al = 1.;'], ['vTint = vec3(1); vG = vSeed = 0.;', 'vTint = vec3(1); vG = vSeed = 0.; vHaze = vec4(0);'], above('vUV = r.xy + (vec2(qv.x, qv.y * flip)'));
  const solid = (move) => patch(sv, ['uniform sampler2D uTab; uniform float uFull; ' + outs, 'uniform sampler2D uTab; uniform float uFull, uFree, uLaid; uniform vec3 uMove; ' + glaze + outs + air], ['float L = a1.w * grow, W = a2.w * grow,', 'if (uSoft > 0.) { if (a0.w > .62) return; grow *= 1.25; g *= smoothstep(3., 7., d); } float L = a1.w * grow, W = a2.w * grow * (uSoft > 0. ? 1.6 : 1.),'], ['vTint = vec3(1); vG = vSeed = 0.;', 'vTint = vec3(1); vG = vSeed = 0.; vHaze = vec4(0);'],
    ['vec3 X = a0.xyz; if', `vec3 X = a0.xyz${move ? ' + uMove' : ''}; if`], ['if (a3.w < .5) g *= guard(X, L, seed);', move ? 'g *= smoothstep(0., .15, uLaid * 1.15 - seed);' : 'if (a3.w < .5) g *= guard(X, L, seed);'], ['if (v.z < .06) return; gl_Position = proj(v);', 'gl_Position = proj(v);'], above('vUV = r.xy + (q * vec2(1., seed'), ['/ 128., X, n, seed);\n}', `/ 128., X, n, seed); vHaze = hazeAt(X); vTint *= 1. + fireOn(X)${move ? ' * .22' : ''};\n}`]);
  const sky = patch(kv, [outs, glaze + outs + air], ['vTint = skyTint(vec3(p & 255u, (p >> 8u) & 255u, (p >> 16u) & 255u) / 128., dir, a1.w);', `vTint = vec3(p & 255u, (p >> 8u) & 255u, (p >> 16u) & 255u) / 128.; vHaze = vec4(vec3(1., .94, .78), uFlash * .55); { vec3 want = textureLod(uSky, vec2(atan(dir.x, dir.z) / 6.2831853 + .5, clamp((90. - degrees(asin(clamp(dir.y, -1., 1.)))) / 96., .004, .985) * .5), 0.).rgb, own = texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb; vTint = mix(vTint, clamp(want / max(own, .05), .4, 1.8) * (.93 + .14 * fract(a1.w * 13.7)), .6); }
  float op = opened(dir); if (op > 0.) { vec3 want = skyTo(dir), own = texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb; vTint = mix(vTint, clamp(want / max(own, .05), .3, 1.9), op) * (.94 + .12 * a1.w); }`]);
  const [cv, cf] = sh.canvasStrokes(D, def), canvas = [patch(cv, ['uniform float uShow; out', air + 'uniform sampler2D uPaint; out vec3 vDusk; uniform float uShow; out'], ['g *= smoothstep(0., .15, uShow * 1.15 - h.y);', 'g *= smoothstep(0., .15, uShow * 1.15 - h.y); if (uMode == 1 && a1.y > 24. && a1.z > 9.5 && a1.z < 16.) g *= 1. - smoothstep(4., 8., distance(uP, E) + 2. * h.x);           // what is squeezed into the vanishing point goes first'], ['vQ = q; vG = g;', `vDusk = vec3(1.); { vec3 u = X - uP; vHaze = vec4(vec3(.98, .91, .70), uFlash * smoothstep(1., 26., length(u)) * .7); float op = sky && uMode == 1 ? opened(u) : 0.; if (op > 0.) vDusk = mix(vDusk, clamp(skyTo(normalize(u)) / max(textureLod(uPaint, a0.xy / IMG, 5.).rgb, .05), .4, 1.8), op); }
  vQ = q; vG = g;`], ['- 24. - 130. * h.z) / 14.', '- 14. - 290. * h.z) / 14.'], ['else if (uMode > 0) g *= clamp((min(a0.x, IMG.x - a0.x) - 10. - 110. * h.z) / 14., 0., 1.);', 'else g *= mix(1., clamp((min(a0.x, IMG.x - a0.x) - 10. - (a1.z == 8. || a1.z == 7. ? 460. : 150.) * h.z) / 14., 0., 1.), uMode == 0 ? smoothstep(.05, 1.3, uP.z / K) : 1.);']), patch(cf, ['in vec2 vUV, vQ;', 'in vec4 vHaze; in vec3 vDusk; in vec2 vUV, vQ;'], ['o = vec4(c, a);', 'o = vec4(mix(c * vDusk, vHaze.rgb, vHaze.a), a);'])];      // the river's left edge frays far into the picture
  return { canvas, ground: [ground, frag], solids: [solid(false), frag], train: [solid(true), frag], sky: [sky, frag] };
};
// Pieces of the painting itself that move: the engine as Turner painted it, sliding along its rails.
export const cutout = (sh, D, def) => { const [v, f] = sh.canvasStrokes(D, def); return [
  patch(v, ['uniform float uShow;', 'uniform float uShow; uniform vec3 uMove; uniform vec4 uBox;'], ['(HOR - a0.y) / F * z, z);', '(HOR - a0.y) / F * z, z) + uMove;'], ['vUV = (a0.xy + vec2(off.x, -off.y)) / IMG;', 'vUV = (a0.xy + vec2(off.x, -off.y) - uBox.xy) / (uBox.zw - uBox.xy);'], ['uMode == 0 && z < ZC)', 'uMode == 0 && X.z < ZC + .3)'], ['float s = flatten(z);', 'float s = flatten(max(X.z, .1));'], ['a.z * (1. - .0006 * a1.w)', 'a.z * (.90 - .0006 * a1.w)']),
  patch(f, ['uniform sampler2D uPaint;', 'uniform sampler2D uExtra2;'], ['texture(uPaint, vUV)', 'texture(uExtra2, vUV)'])]; };
