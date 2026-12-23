// How the birch wood is drawn. Bark, moss, leaves, dusk between the trunks and gold are all cut from Klimt's own paint; these programs only decide where it goes.
import { PER, TREE, STEM } from './wood.js';
const f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
export const ROWS = 48;                                                 // heights in the table of trunk shapes

const lib = `
const float PER = ${f(PER)}; const vec2 TREE = vec2(${f(TREE[0])}, ${f(TREE[1])});
vec2 near2(vec2 v) { return v - PER * floor(v / PER + .5); }            // the wood joins up with itself
float pn(vec2 xz, float n) {                                            // soft noise that joins up too: n bumps across the whole wood
  vec2 p = xz / PER * n; ivec2 i = ivec2(floor(p)), m = ivec2(int(n)); vec2 u = fract(p); u = u * u * (3. - 2. * u);
  #define L(a, b) hash3(ivec3(((i + ivec2(a, b)) % m + m) % m, int(n))).x
  return mix(mix(L(0, 0), L(1, 0), u.x), mix(L(0, 1), L(1, 1), u.x), u.y);
}
uniform float uTurn, uShow;                                                    // which way the tree is facing, and how much of it has come out of the wood
vec3 onTree(vec3 p) { vec2 f = vec2(sin(uTurn), cos(uTurn)); return vec3(TREE.x - f.y * p.x + f.x * p.z, p.y, TREE.y + f.x * p.x + f.y * p.z); }
float treeDist(vec2 xz) { return length(near2(xz - TREE)); }
float goldAt(vec2 xz) { return exp(-max(treeDist(xz) + (pn(xz, 34.) - .5) * 5. - 9.5, 0.) / 7.5); }     // 1 in the clearing, one leaf in ten at 27 m, one in a hundred at 45
// Gold leaf: each touch of it lies at its own angle, and flashes when it happens to face you.
// Pieces smaller than a few pixels would glitter with every hair the head turns. So far off they are joined, two by two, one after another as you go. px: how much of a piece a pixel covers.
float whole(vec2 q, float px) { float l = max(log2(px * 4.), 0.), k = floor(l); return exp2(k + step(hash3(ivec3(floor(q / exp2(k)), 6)).x, fract(l))); }
vec3 gild(vec3 c, vec3 X, vec3 n, vec3 h, float k) { vec3 V = normalize(uP - X), L = vec3(.25, .9, -.35) + .55 * vec3(sin(dot(uP.xz, vec2(1.3, .8)) + h.z * 6.28), 0., cos(dot(uP.xz, vec2(-.7, 1.4)) + h.x * 6.28)), H = normalize(V + normalize(L)), m = normalize(n + (h - .5) * 1.25); float a = max(dot(m, H), 0.); return c * mix(1., .72 + .75 * a * a, k) + vec3(1., .84, .46) * pow(a, 26.) * k * .62; }
float guard(vec3 X, float seed) {                                       // keeps what is invented out of the painter's own view
  vec3 v = X - E; vec2 q = onCanvas(X); float mv = moved(X);
  if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { float side = uMode > 0 ? 1. - clamp((min(min(q.x, 1. - q.x), q.y) * IMG.x - 30. - 150. * seed) / 14., 0., 1.) : 0.; return max(smoothstep(.15, .45, mv + (seed - .5) * .15), side); }
  return 1.;
}
`;
const tiles = `
const vec2 FLOOR = vec2(1024., 2112.), GOLD = vec2(1024., 4160.), WOOD = vec2(2048., 1568.);
const vec2 SLANT = vec2(.8, 1.7); const vec4 CARPET = vec4(0., 16., 1024., 1024.), MEADOW = vec4(0., 1072., 1024., 1024.), DUST = vec4(0., 16., 1024., 1024.), ROBE = vec4(0., 1072., 1024., 1024.), OCHRE = vec4(0., 2112., 512., 2048.), STEMS = vec4(512., 2112., 512., 2048.), BOUGHS = vec4(16., 560., 992., 992.), LEAVES = vec4(1040., 560., 992., 992.);
vec3 tile(sampler2D s, vec2 size, vec4 b, vec2 uv, vec2 dx, vec2 dy) { return textureGrad(s, (b.xy + fract(uv) * b.zw) / size, dx * b.zw / size, dy * b.zw / size).rgb; }
// The same painted surface at two sizes, so that a leaf far away is still a touch of the brush. oct: how many times larger; n: noise that decides, touch by touch, which size shows.
vec3 mosaic(sampler2D s, vec2 size, vec4 b, vec2 uv, float oct, float n, vec2 dx, vec2 dy) { float o = floor(oct + (n - .5) * .7), k = exp2(-o); vec2 q = uv * k + o * vec2(.37, .61); return tile(s, size, b, q, dx * k, dy * k); }
// A flat stretch of leaves seen at a slant. Klimt does not foreshorten his leaves much: far ones are still touches of the brush, only smaller. So with distance the
// tile grows, and grows faster away from the viewer than across, and it lies square to the line of sight (in small steps, swapped touch by touch).
// g: metres on the plane; rel: the same, from the viewer; h: height of the eye above the plane.
vec3 spread(sampler2D s, vec2 size, vec4 b, vec2 g, vec2 rel, float h, float m, float n, float n2, vec2 gx, vec2 gy, vec2 fast, out vec2 uv) {
  float d = length(rel), a = floor(atan(rel.x, rel.y) / .19635 + .5 + (n2 - .5) * .7) * .19635, c = cos(a), z = sin(a); mat2 R = mat2(c, z, -z, c); vec2 oct = floor(max(fast * log2(max(d, .01) / (h * vec2(1.7, 1.25))), 0.) + (n - .5) * .8), k = exp2(-oct) / m; uv = R * g * k + oct * vec2(.37, .61) + a;
  return tile(s, size, b, uv, R * gx * k, R * gy * k);
}
`;
const pass = `void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }`;
const depthOf = `float depthOf(float z) { const float n = .05, f = 900.; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }`;

// ---------- floor, wall of trees and leaves overhead ----------
export const backdrop = (D, sh, far) => [sh.common(D) + pass, sh.common(D) + sh.rays + depthOf + lib + tiles + `
uniform sampler2D uPaint, uExtra2, uExtra3, uExtra4; out vec4 o;         // floor, gold, wood
void main() {
  vec2 uv_; vec3 d = normalize(ray()), c; float lh = length(d.xz), el = d.y / max(lh, 1e-3), az = atan(d.x, d.z);
  float D = treeDist(uP.xz), here = goldAt(uP.xz); vec2 to = -near2(uP.xz - TREE) / max(D, .1); float ang = acos(clamp(dot(d.xz / max(lh, 1e-3), to), -1., 1.));
  vec2 da = vec2(dFdx(az), dFdy(az)); if (abs(da.x) > 1.) da.x = 0.; if (abs(da.y) > 1.) da.y = 0.; vec2 de = vec2(dFdx(el), dFdy(el));
  float grain = vnoise(vec2(az * 60., el * 45.)), fine = vnoise(vec2(az * 210., el * 160.));
  // the wall of forest, far off
  vec2 wu = vec2(az / 6.2831853 * 7., (.212 - el) / .25), wx = vec2(da.x / 6.2831853 * 7., -de.x / .25), wy = vec2(da.y / 6.2831853 * 7., -de.y / .25); float vy = clamp(wu.y, .002, .998);
  vec3 wall = textureGrad(uExtra4, vec2(fract(wu.x), (16. + vy * 512.) / 1568.), wx * vec2(1., 512. / 1568.), wy * vec2(1., 512. / 1568.)).rgb * mix(.80, .96, grain);
  // boughs and leaves overhead
  float kc = (8.6 - uP.y) / max(d.y, .02); vec2 cp = uP.xz + d.xz * kc, cx = dFdx(cp), cy = dFdy(cp), cr = d.xz * kc; float cd = kc, cg = vnoise(cp * 6. / (1. + cd * .05)), ch = vnoise(cp * 2.3 / (1. + cd * .05) + 7.);
  vec3 dark = mix(spread(uExtra4, WOOD, BOUGHS, cp, cr, 8.6 - uP.y, 5.2, cg, ch, cx, cy, SLANT, uv_), spread(uExtra4, WOOD, LEAVES, cp + 1.7, cr, 8.6 - uP.y, 5.2, cg, ch, cx, cy, SLANT, uv_) * vec3(.52, .60, .56), .8), leaf = spread(uExtra4, WOOD, LEAVES, cp, cr, 8.6 - uP.y, 4.6, ch, cg, cx, cy, SLANT, uv_);
  float open = pn(cp, 61.) * .55 + pn(cp + 9., 173.) * .45, high = smoothstep(.1, .9, el);
  dark = pow(dark, vec3(1.25)) * mix(.80, 1.15, high); leaf = pow(leaf, vec3(1.15)) * mix(.80, 1.18, high); vec3 over = mix(dark, leaf, smoothstep(.38, .50, open + (dot(leaf, vec3(.4, .5, .1)) - .33) * 1.1 + (cg - .5) * .28 + (ch - .5) * .16 + high * .06));
  float sky = smoothstep(.75, .77, open + (cg - .5) * .30 + (ch - .5) * .22 + high * .055 - (dot(leaf, vec3(.4, .5, .1)) - .33) * .5); over = mix(over, mix(vec3(.80, .83, .84), vec3(.86, .85, .74), step(.5, ch)) * (.80 + .42 * dot(leaf, vec3(.4))), sky * smoothstep(.32, .62, el + (cg - .5) * .2));       // scraps of sky
  float up = smoothstep(.13, .205, el + (grain - .5) * .10 + (fine - .5) * .05); c = mix(wall, over, up);
  // towards the clearing all this turns to gold dust
  vec2 du = vec2(az / 6.2831853 * 7., -el * 1.35), dx = vec2(da.x / 6.2831853 * 7., -de.x * 1.35), dy = vec2(da.y / 6.2831853 * 7., -de.y * 1.35); vec2 pu = cp / 5.5, px = cx / 5.5, py = cy / 5.5;
  vec3 dust = mix(tile(uExtra3, GOLD, DUST, du, dx, dy), tile(uExtra3, GOLD, DUST, pu, px, py), smoothstep(.75, 1., el)); float bright = tile(uExtra3, GOLD, OCHRE, vec2(du.x * 3., du.y * .7), dx * vec2(3., .7), dy * vec2(3., .7)).g;
  float halo = exp(-pow(max(ang - .02, 0.) * D / 9., 2.)) * smoothstep(1.1, .15, el) * smoothstep(9., 15., D); vec3 fleck = hash3(ivec3(floor(vec2(az * 95., el * 80.)), 3));
  float crown = exp(-pow(length(vec2(ang * D / 6.2, (el * D - 3.4) / 4.8)), 2.6)); dust = dust * vec3(1.07, 1., .84) * mix(mix(1.48, 1.55, halo), .86, crown * smoothstep(6., 14., D)) + vec3(.26, .19, .06) * halo * bright * (1. - crown); dust = gild(dust, uP + d * 30., -d, fleck, smoothstep(.12, .3, dust.r));
  float seen = max(here * 1.5, smoothstep(50., 20., D) * exp(-pow(ang * D / 10.5, 2.)) * smoothstep(.45, .1, el)); c = mix(c, dust, smoothstep(.42, .58, seen + (grain - .5) * .55 + (fine - .5) * .3));
  // the floor of leaves
  if (d.y < 0.) {
    float k = uP.y / max(-d.y, .004); vec2 rel = d.xz * k, g = uP.xz + rel, gx = dFdx(g), gy = dFdy(g); float dist = length(rel), big_ = 1. + dist * .22, n = vnoise(g * 9. / big_), n2 = vnoise(g * 13. / big_ + 40.), patch_ = pn(g, 96.), broad = pn(g, 27.);
    vec3 lf = spread(uExtra2, FLOOR, CARPET, g, rel, uP.y, .84, n, n2, gx, gy, SLANT, uv_) * mix(vec3(1.), vec3(${far.map((v) => v.toFixed(3))}) * .95, smoothstep(5., 26., dist));
    lf *= mix(vec3(1.10, .97, .86), vec3(.96, 1.0, 1.05), smoothstep(.3, .75, patch_ * .55 + broad * .45)) * (.90 + .2 * patch_);
    float gd = max(goldAt(g), here * smoothstep(7., 16., dist)), near_ = smoothstep(12.5, 7., treeDist(g)); vec3 leafgold = spread(uExtra3, GOLD, DUST, g, rel, uP.y, 2.3, n, n2, gx, gy, SLANT, uv_) * vec3(1.42, 1.26, .95); leafgold = gild(leafgold, vec3(g.x, 0., g.y), vec3(0., 1., 0.), hash3(ivec3(floor(uv_ * 42.), 4)), .7);
    lf = mix(lf, leafgold, smoothstep(.47, .53, gd * 1.15 + (n - .5) * .8 + (n2 - .5) * .3 + (patch_ - .5) * .3 - .02));
    vec3 md = spread(uExtra2, FLOOR, MEADOW, g, rel, uP.y, 1.3, n, n2, gx, gy, SLANT, uv_) * 1.06;
    lf = mix(lf, md, smoothstep(.46, .54, near_ + (vnoise(g * 5.) - .5) * .55 + (patch_ - .5) * .3));
    float edge = smoothstep(-.047, -.034, el + (grain - .5) * .012); c = mix(lf, c, edge);
  }
  if (uMode == 0) { vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB)); c = mix(textureLod(uPaint, clamp(q, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT)); }
  gl_FragDepth = uMode > 0 || uT > .99 ? depthOf(56.) : 1.; o = vec4(c, 1.);
}`];

// ---------- trunks ----------
// Half a drum turned towards the viewer, its outline taken from the trunk he drew, his bark wound round it.
export const trunks = (D, sh) => [sh.common(D) + lib + `
layout(location = 0) in vec2 m; layout(location = 1) in vec4 a0; layout(location = 2) in vec4 a1; layout(location = 3) in vec4 a2; layout(location = 4) in vec4 a3;
uniform sampler2D uSprites; uniform float uSee; out vec2 vT; out float vA, vR, vFade; out vec3 vX, vN; flat out vec4 vI; flat out vec3 vS;
vec2 shape(float h) { float y = clamp(h / 2.3, 0., 1.) * ${f(ROWS - 1)}; int i = min(int(y), ${ROWS - 2}), j = int(a1.x + .5); return mix(texelFetch(uSprites, ivec2(i, j), 0).rg, texelFetch(uSprites, ivec2(i + 1, j), 0).rg, y - float(i)); }
void main() {
  gl_Position = vec4(2, 2, 2, 1); vT = vec2(0); vA = vR = vFade = 0.; vX = vN = vec3(0); vI = vec4(a1.yz, a2.x, a2.w); vS = vec3(a1.w, a3.x, a3.y);
  vec2 at = uP.xz + near2(a0.xy - uP.xz); if (a1.w > .5) { at = a0.xy; if (moved(vec3(at.x, 1.2, at.y)) < .05) return; } float h = m.y < .74 ? m.y / .74 * 2.3 : 2.3 + (m.y - .74) / .26 * 8.4; h -= .04 * step(m.y, .001);
  vec2 s = shape(h); float waist = shape(1.1).y; if (a1.w < .5 || waist > .138) vI.w *= max(1., floor(waist * a0.z * 6.2832 * 800. / (a1.z * 4096.) + .5)); if (a1.w < .5) { float ex = max(s.y - waist, 0.); s.y = min(s.y, waist) + ex * min(1., waist * 1.25 / max(shape(0.).y - waist, .001)); s.x = mix(shape(.45).x, s.x, smoothstep(.0, .7, h)); } float top = max(h - 2.3, 0.), r = s.y * a0.z * (1. - .052 * top); r *= 1. + (vnoise(vec2(h * 7., a2.x * 90.)) - .5) * .07; if (a1.w < .5 && h < .5) r += (vnoise(vec2(h * 5. + 3., a2.x * 40.)) - .3) * .05 * (1. - h * 2.) * a3.y;
  vec2 f0 = vec2(sin(a0.w), cos(a0.w)), r0 = vec2(-f0.y, f0.x), c = at + r0 * s.x * a0.z + a2.yz * h; float ds = distance(uP.xz, at);
  vec2 v = normalize(uP.xz - c), v0 = normalize(uP.xz - at), rv = vec2(-v.y, v.x); float a = m.x * 1.62; vec2 n = v * cos(a) + rv * sin(a);
  vec3 P = vec3(c.x + n.x * r, h, c.y + n.y * r); if (cut(P) || (uMode == 0 && P.z < ZC + .05)) return;
  float th0 = atan(dot(v0, r0), dot(v0, f0)); vT = vec2(th0 + a + atan(dot(v, vec2(-v0.y, v0.x)), dot(v, v0)), h); vA = m.x * 1.62 / 1.5708; vR = r; vX = P; vN = vec3(n.x, 0., n.y); vFade = (1. - smoothstep(uSee * .72, uSee, ds + 4. * a2.x)) * (a3.z > .5 ? smoothstep(ZC + .3, ZC + 4.5, distance(uP, E) + a2.x * 1.2 - .6) : 1.); if (vFade < .02) return;
  float fl = uMode == 0 ? flatten(P.z) : 1.; vec3 w = toView(E + (P - E) * fl); gl_Position = proj(w); vec4 b = proj(vec3(w.xy, w.z + .035 * fl)); if (w.z > .06) gl_Position.z = b.z / b.w * gl_Position.w;
}`, sh.common(D) + lib + tiles + `
uniform sampler2D uExtra, uExtra3; in vec2 vT; in float vA, vR, vFade; in vec3 vX, vN; flat in vec4 vI; flat in vec3 vS; out vec4 o;
void main() {
  float h = vT.y, t = max(h - 2.3, 0.), e = abs(vA), u = vT.x / 6.2831853 * vI.w + .5, yy = h < 2.3 ? h : 1.15 + abs(mod(t, 2.3) - 1.15);
  float row = clamp(1. - yy / 2.3, .001, .999); vec2 g = vec2(vT.x / 6.2831853 * vI.y * abs(vI.w), h / 2.3), dx = dFdx(g), dy = dFdy(g); float px = vI.y * 4096.;
  vec3 c = textureGrad(uExtra, vec2(vI.x + clamp(fract(u) * px, .5, px - .5) / 4096., row), dx, dy).rgb;
  float near = clamp(1.5 - length(vec2(length(dx) * 4096., length(dy) * 2048.)), 0., 1.), br = vnoise(vec2(vT.x * vR * 60., h * 420.)) - .5, we = vnoise(vec2(vT.x * vR * 700., h * 700.)) - .5;
  c *= 1. + (br * .22 + we * .12) * near;                                 // close up, finer marks than the scan holds
  float rag = vnoise(vec2(h * 26., vI.z * 50. + sign(vA) * 9.)), rag2 = vnoise(vec2(h * 90., vI.z * 80. + sign(vA) * 5.)), rim = smoothstep(.80, .97, e + (rag - .5) * .10);
  c = mix(c, c * vec3(.52, .62, .60) + vec3(.0, .01, .02), rim * .75);     // his thin blue-green line down the edge
  c *= mix(vec3(1.), vec3(.46, .56, .48), smoothstep(3.6, 9., h) * (1. - .6 * vS.y)) * mix(vec3(1.), vec3(.90, .96, .94), smoothstep(12., 40., distance(uP.xz, vX.xz)));
  float a = 1., gold = vS.y;
  if (gold > .012 && vS.x < .5) {                                         // near the tree the bark gives way, patch by patch, to the cloak in The Kiss
    float turns = max(1., floor(vR * 6.2832 / .95 + .5)); vec2 q = vec2(vT.x / 6.2831853 * turns + vI.z * 7., -h / 1.05 + vI.z * 3.), qx = vec2(dFdx(vT.x) / 6.2831853 * turns, -dFdx(h) / 1.05), qy = vec2(dFdy(vT.x) / 6.2831853 * turns, -dFdy(h) / 1.05);
    float tall = abs(qy.y); vec2 fine = q * vec2(11., 13.); fine /= whole(fine, 13. * tall); vec2 cell = floor(vec2(fine.x, fine.y + .5 * mod(floor(fine.x), 2.))); vec3 hc = hash3(ivec3(cell, int(vI.z * 97.)));
    if (hc.x < smoothstep(.02, .85, gold) * 1.05) { vec3 k = tile(uExtra3, GOLD, ROBE, q, qx, qy); if (k.r < .22 && hc.y > .3) k = tile(uExtra3, GOLD, ROBE, q + vec2(.37, .23 + hc.z * .4), qx, qy); float y = smoothstep(.10, .34, k.r - k.b); k = gild(k, vX, vN, hash3(ivec3(floor(q * vec2(34., 40.) / whole(q * vec2(34., 40.), 40. * tall)), 5)), y); c = mix(k * 1.04, k * .42, rim * .8); }
  }
  float keep = vFade + (vnoise(vec2(vT.x * 4. + vI.z * 30., h * 6.)) - .5) * .6; keep = min(keep, 1. - smoothstep(7.4, 10.4, h + (vnoise(vec2(vT.x * 2.5, h * 4.)) - .5) * 5.));
  keep = min(keep, .3 + (h - .02) * 9. + (vnoise(vec2(vT.x * 6. + vI.z * 9., 1.)) - .5) * .9);
  float side = (1. - e) * 9. - rag2 * .5 * smoothstep(12., 2., length(uP - vX)) - .02; float m = min((keep - .3) * 6., side + .35); a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard;
  o = vec4(c, a);
}`];

// ---------- single touches: leaves on the ground, leaves on the boughs ----------
// uKind 0: the floor. 1: boughs overhead. 2: sprays that hang lower down. They stand on a grid that follows the viewer, but each belongs to its place in the wood.
export const touches = (D, sh, R) => [sh.common(D) + sh.palette(R) + lib + `
uniform sampler2D uTab; uniform int uN, uLevel, uKind; uniform float uCell, uR0, uR1; uniform vec4 uStep[6]; out vec2 vUV, vQ; out vec3 vTint, vX, vH; out float vG, vSeed, vGold;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = vGold = 0.; vX = vH = vec3(0);
  ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2, per = ivec2(int(PER / uCell + .5)), wid = ((id % per) + per) % per; int L0 = uLevel + uKind * 20;
  vec3 h = hash3(ivec3(wid, L0)), k = hash3(ivec3(wid, L0 + 200)), e = hash3(ivec3(wid, L0 + 400)); vec2 xz = (vec2(id) + h.xy) * uCell, to = xz - uP.xz; float d = length(to);
  if (d > uR1 || (uLevel > 0 && d < uR0 * .7) || (uMode == 0 && xz.y < ZC + .1)) return; if (uKind == 0 && d > 1.4 && dot(to / d, uFw.xz) < -.1) return;
  float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (e.x - .5) * uR0 * .14) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (e.x - .5) * uR1 * .08)); if (g < .01) return;
  float gold = goldAt(xz), w = fract(h.z * 13.7 + e.y), y, len, tilt = (k.y - .5) * .75, thin = 1.; ivec2 grp; vec3 tint = vec3(1.); float patch_ = pn(xz, 96.) * .55 + pn(xz, 27.) * .45, lift = 0.;
  if (uKind == 0) {
    float td = treeDist(xz); if (k.z < smoothstep(11., 6.5, td + (patch_ - .5) * 3.) * .82) return;
    y = .012 + .02 * k.x; len = .054 * (.66 + .74 * k.x * k.x) * pow(max(d, 3.) / 3., .86); tint = mix(vec3(1.08, .98, .88), vec3(.97, 1.0, 1.05), smoothstep(.3, .75, patch_)) * (.86 + .28 * e.z);
    grp = w < .27 ? G_gold : w < .55 ? G_orange : w < .73 ? G_rust : w < .83 ? G_pale : w < .92 ? G_plum : w < .955 ? G_blue : G_olive; if (patch_ < .38 && w > .5 && w < .66) grp = G_gold; if (patch_ > .6 && w < .16) grp = G_plum;
    float p = gold * 1.02 + .004;
    if (h.z < p) {                                                        // a leaf of gold; further in, his ornaments
      float o = smoothstep(.13, .62, gold); vGold = 1.; if (e.y * 1.02 < o * .55 * smoothstep(30., 20., d)) { float q = fract(e.y * 71.3); grp = q < .20 ? G_rect : q < .38 ? G_eye : q < .52 ? G_tri : q < .78 ? G_swirl : G_bloom; len *= 1.15; tilt *= .5; vGold = q > .66 && q < .86 ? .9 : .25; } else grp = G_leafgold; tint = vec3(1.12, 1.06, .96); }
    for (int i = 0; i < 6 && d < 5.; i++) { vec4 s = uStep[i]; float a = s.z; if (a <= 0. || a > 1.7) continue; vec2 v = xz - s.xy; float r = length(v), reach = smoothstep(.75, .15, r) * step(e.x, .62); if (reach <= 0.) continue;
      float t = clamp(a / (.7 + .9 * k.z) , 0., 1.), up = 4. * t * (1. - t) * (.05 + .22 * h.z) * reach; lift += up; xz += (v / max(r, .05) * (.05 + .16 * k.x) + s.w * vec2(k.y - .5, e.z - .5) * .1) * reach * smoothstep(0., .5, t) * smoothstep(1.7, .9, a); tilt += up * 14. * (k.x - .5); thin *= 1. + 2.2 * up / .27; }
    y += lift;
  } else {
    float open = pn(xz, 61.) * .55 + pn(xz + 9., 173.) * .45; if (open > .70 + .1 * (e.x - .5)) return; if (e.z < smoothstep(.05, .5, gold)) return;
    y = 6.0 + 2.6 * k.x + 1.2 * (pn(xz, 61.) - .5); float d3 = length(vec2(d, y - uP.y)); len = .15 * (.75 + .5 * k.x) * pow(max(d3, 5.) / 5., .72); thin = 1.2; tilt = (k.y - .5) * 2.4; float q = open + (e.y - .5) * .34;
    grp = q < .34 ? G_dark : q < .44 ? G_leaf : q < .60 ? G_light : G_teal; if (w > .97) grp = G_gold; else if (w > .955) grp = G_rust; if (w < .03 + gold * 1.4 + goldAt(uP.xz) * 1.2) { grp = G_leafgold; vGold = 1.; } tint = vec3(mix(.78, 1.1, smoothstep(6., 8.4, y))); if (grp.x == G_dark.x) tint *= 1.1;
  }
  vec3 X = vec3(xz.x, y, xz.y); if (cut(X)) return; g *= guard(X, e.z); if (g < .01) return;
  ivec2 cell = ivec2(grp.x + int(fract(k.z * 7.31 + e.z) * float(grp.y)), 0); vec4 r = texelFetch(uTab, cell, 0), c = texelFetch(uTab, cell + ivec2(0, 1), 0); float asp = r.w / r.z * c.a, Ln = len, Wd = len * asp * thin; bool orn = grp.x >= G_rect.x;
  if (orn) { float a = sqrt(max(asp, .05)), lie = mix(.95, .55, smoothstep(2., 7., d)); Ln = len / a; Wd = len * lie * a; }                                    // an ornament keeps its own shape
  float sw = uKind == 0 ? 0. : gust(xz) * .22; tilt += sw; vec2 ax = vec2(cos(tilt), sin(tilt)), q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., off = ax * q.x * Ln * .5 + vec2(-ax.y, ax.x) * q.y * Wd * .5;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; if (toView(C).z < .12) return; gl_Position = projCard(C, off * fl, (uKind == 0 ? .02 + .05 * e.x : .1 * e.x) * fl);
  bool flip = !orn && k.z < .5; vUV = r.xy + (vec2(q.x, flip ? q.y : -q.y) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = e.y; vTint = tint; vX = X; vH = vec3(k.x, e.x, h.z * 3.1 - floor(h.z * 3.1));
}`, touchFrag(D, sh)];
const touchFrag = (D, sh) => sh.common(D) + lib + `
uniform sampler2D uAtlas; in vec2 vUV, vQ; in vec3 vTint, vX, vH; in float vG, vSeed, vGold; out vec4 o;
void main() {
  vec4 t = texture(uAtlas, vUV); vec2 px = vUV * vec2(textureSize(uAtlas, 0)); float mag = clamp(1.4 - length(dFdy(px)) - length(dFdx(px)) * .5, 0., 1.), br = vnoise(vec2(px.y * .9 + vSeed * 40., px.x * .035)) - .5, a = t.a + br * .25 * mag;
  a = min(a, (vG * 1.2 - (vQ.x * .5 + .5) - .14 * vnoise(vec2(vQ.y * 4. + vSeed * 60., 1.))) * 8.); float w = max(fwidth(a) * .7, .04); a = smoothstep(.45 - w, .45 + w, a); if (a < .1) discard;
  vec3 c = t.rgb * vTint * (1. + br * .16 * mag); if (vGold > 0.) c = gild(c, vX, vec3(0., 1., 0.), vH, vGold * smoothstep(.02, .2, t.r - t.b)); o = vec4(c, a);
}`;

// ---------- leaves coming down ----------
export const falling = (D, sh, R) => [sh.common(D) + sh.palette(R) + lib + `
uniform sampler2D uTab; out vec2 vUV, vQ; out vec3 vTint, vX, vH; out float vG, vSeed, vGold;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vec3 h = hash3(ivec3(gl_InstanceID, 5, 77)), k = hash3(ivec3(gl_InstanceID, 6, 78)); const float B = 17.; float speed = .42 + .3 * k.x, T = 9.5 / speed, cyc = (uTime * mix(1., uCalm, .6) + h.z * T * 7.) / T, n = floor(cyc), fall = fract(cyc) * 9.5; vec3 m = hash3(ivec3(gl_InstanceID, int(n), 79));
  float y = 7.6 - fall, ph = uTime * (1.1 + k.y) + h.x * 40., lie = step(y, .03); vec2 P = m.xy * B + (lie > .5 ? vec2(0) : vec2(sin(ph), cos(ph * .83 + 2.)) * .32) + vec2(.12, .05) * min(fall, 7.57); P = uP.xz + mod(P - uP.xz + B * .5, B) - B * .5;
  y = max(y, .03); vec3 X = vec3(P.x, y, P.y); float d = distance(X, uP), gold = goldAt(P); vG = smoothstep(0., .5, fall) * (1. - smoothstep(9.0, 9.5, fall)) * smoothstep(B * .5, B * .42, length(P - uP.xz)); if (vG < .01 || d < .5 || cut(X) || (uMode == 0 && (X.z < ZC + .3 || uT < .9))) return;
  vGold = 0.; ivec2 grp = m.z < .42 ? G_gold : m.z < .74 ? G_orange : m.z < .9 ? G_rust : G_pale; if (k.z < gold * 1.3 + .02) { grp = G_leafgold; vGold = 1.; }
  ivec2 cell = ivec2(grp.x + int(fract(m.z * 17.3) * float(grp.y)), 0); vec4 r = texelFetch(uTab, cell, 0), c = texelFetch(uTab, cell + ivec2(0, 1), 0);
  float turn = lie > .5 ? k.y - .5 : sin(ph * .9) * 1.1 + k.z * 6.28, open = lie > .5 ? .8 : .25 + .95 * abs(cos(uTime * (1.3 + 1.2 * k.x) + h.y * 30.)), L = .068 * (.8 + .5 * k.z) * max(1., d / 7.); vec2 ax = vec2(cos(turn), sin(turn)), q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., off = ax * q.x * L * .5 + vec2(-ax.y, ax.x) * q.y * L * r.w / r.z * c.a * .5 * 1.5 * open;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; if (toView(C).z < .15) return; gl_Position = projCard(C, off * fl, .06 * fl); vUV = r.xy + (vec2(q.x, -q.y) * .5 + .5) * r.zw; vQ = q; vSeed = h.x; vTint = vec3(1.05); vX = X; vH = vec3(fract(h.x + uTime * .37), fract(h.y + uTime * .29), k.z);
}`, touchFrag(D, sh)];

// ---------- cut-outs: bluebells, ferns, blossoms, eyes, the black bird ----------
export const cards = (D, sh) => [sh.common(D) + lib + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3; uniform float uSee; out vec2 vUV, vQ; out float vG, vSeed, vGold, vOwn; out vec3 vX;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vG = vSeed = vGold = vOwn = 0.; vX = vec3(0); vec2 at = a1.z > .5 ? a0.xz : uP.xz + near2(a0.xz - uP.xz); vec3 X = vec3(at.x, a0.y, at.y); if (a1.z > 1.5) { X = onTree(a0.xyz); at = X.xz; if (fract(a1.y * 7.7) > uShow) return; } float d = distance(uP.xz, at); if (d > uSee || cut(X) || (uMode == 0 && X.z < ZC + .05)) return;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float up = a3.w > .5 ? q.y * .5 : q.y * .5 + .5, sw = a3.y * gust(at) * .05 * up * a1.x * (a1.z > .5 && a1.z < 1.5 ? smoothstep(.02, .3, moved(X)) : 1.), c = cos(a1.w), s = sin(a1.w); vec2 off = mat2(c, s, -s, c) * vec2(q.x * a0.w, up * a1.x) + vec2(sw, 0.);
  float push = 0.; if (a3.y > .9 && a1.z < .5) push = smoothstep(.55, .2, d); off.x += push * .3 * up * a1.x; off.y *= 1. - .35 * push;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; if (toView(C).z < .2) return; gl_Position = projCard(C, off * fl, a3.z * fl + (a1.z > .5 && a1.z < 1.5 ? .02 * fl : 0.));
  vUV = mix(a2.xy, a2.zw, vec2(q.x * .5 + .5, .5 - q.y * .5)); vQ = q; vSeed = a1.y; vGold = a3.x; vX = X; vOwn = a1.z; vG = (a1.z > .5 ? 1. : guard(X, a1.y)) * (1. - smoothstep(uSee * .8, uSee, d));
}`, sh.common(D) + lib + `
uniform sampler2D uSky; in vec2 vUV, vQ; in float vG, vSeed, vGold, vOwn; in vec3 vX; out vec4 o;
void main() { vec4 t = texture(uSky, vUV); vec2 px = vUV * vec2(textureSize(uSky, 0)); float a = min(t.a, (vG * 1.3 - vnoise(vQ * 4. + vSeed * 50.)) * 6. + step(.999, vG)), w = max(fwidth(a) * .7, .05); a = smoothstep(.45 - w, .45 + w, a); if (a < .1) discard;
  vec3 c = t.rgb; if (vOwn < .5) c = min(c * mix(vec3(1.12), vec3(1.05, 1.15, 1.35), smoothstep(.0, .12, t.b - t.g)), 1.); if (vGold > 0.) c = gild(c, vX, normalize(uP - vX), hash3(ivec3(floor(px / 22.), int(vSeed * 99.))), vGold * smoothstep(.12, .3, t.r - t.b)); o = vec4(c, a); }`];

// ---------- the Tree of Life ----------
export const boughs = (D, sh) => [sh.common(D) + lib + `
layout(location = 0) in vec4 p0; layout(location = 1) in vec4 q0; layout(location = 2) in vec4 p1; layout(location = 3) in vec4 q1; layout(location = 4) in vec4 p2; layout(location = 5) in vec4 q2; layout(location = 6) in vec4 p3; layout(location = 7) in vec4 q3;
out vec3 vX, vPerp; out vec4 vU; flat out vec2 vS;                       // place, across | along, across (-1..1), width, distance | seed, tone
void main() {
  gl_Position = vec4(2, 2, 2, 1); vX = vPerp = vec3(0); vU = vec4(0); vS = vec2(0); if (q1.y != q2.y || q2.x <= q1.x || uMode == 0) return;
  vec3 P0 = onTree(p0.xyz), P1 = onTree(p1.xyz), P2 = onTree(p2.xyz), P3 = onTree(p3.xyz); bool b = (gl_VertexID >> 1) == 1; float y = float(gl_VertexID & 1) * 2. - 1.; vec4 P = b ? vec4(P2, p2.w) : vec4(P1, p1.w), Q = b ? q2 : q1; vec3 dir = b ? (q3.y == q2.y ? P3 - P1 : P2 - P1) : (q0.y == q1.y ? P2 - P0 : P2 - P1);
  vec3 v = toView(P.xyz), d = vec3(dot(dir, uR), dot(dir, uU), dot(dir, uFw)); if (v.z < .25) return; vec2 t = d.xy - v.xy / v.z * d.z; if (dot(t, t) < 1e-7) t = vec2(1., 0.); t = normalize(t); vec2 n = vec2(-t.y, t.x); float w = P.w * (1. + .06 * sin(Q.x * 9. + Q.y));
  gl_Position = projCard(P.xyz, n * y * w * .5, w * .3); vPerp = uR * n.x + uU * n.y; vX = P.xyz; vU = vec4(Q.x, y, w, length(v)); vS = q1.yz;
}`, sh.common(D) + lib + tiles + `
uniform sampler2D uExtra3; in vec3 vX, vPerp; in vec4 vU; flat in vec2 vS; out vec4 o;
void main() {
  float y = vU.y, e = abs(y), rag = vnoise(vec2(vU.x * 24., vS.x * 7. + sign(y) * 3.)), thin_ = clamp(fwidth(y) * 1.6, 0., .34), line = smoothstep(.76 - thin_, .84 - thin_ * .5, e + (rag - .5) * .1); vec2 uv = vec2((y * .5 + .5) * vU.z / .62 + vS.x * .37, vU.x / 2.4 + vS.x * .13), dx = vec2(dFdx(y) * .5 * vU.z / .62, dFdx(vU.x) / 2.4), dy = vec2(dFdy(y) * .5 * vU.z / .62, dFdy(vU.x) / 2.4);
  vec3 c = tile(uExtra3, GOLD, OCHRE, uv, dx, dy); c = c * mix(vec3(1.02, .93, .74), vec3(1.30, 1.16, .84), clamp(vS.y, 0., 1.)); vec3 V = normalize(uP - vX), n = normalize(V * sqrt(max(1. - y * y * .8, 0.)) + vPerp * y * .9);
  c = gild(c, vX, n, hash3(ivec3(floor(vec2(vU.x * 26., (y + 1.) * 3. + vS.x)), int(vS.x))), .95) * mix(1.06, .78, e * e); c = mix(c, vec3(.17, .12, .055), line * .88);
  float m = min((1. - e) * 10. - rag * .8, (uShow * 1.4 - .2 - vnoise(vec2(vU.x * 3., vS.x))) * 9. + step(.99, uShow) * 9.); float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard; o = vec4(c, a);
}`];
export const stem = (D, sh) => [sh.common(D) + lib + `
layout(location = 0) in vec2 m; out vec2 vT; out float vA, vR; out vec3 vX, vN; const vec2 C = vec2(${f(TREE[0])}, ${f(TREE[1])});
float rad(float h) { float r = ${f(STEM[0][1])}; ${STEM.slice(1).map(([h, r], i) => `r = mix(r, ${f(r)}, smoothstep(${f(STEM[i][0])}, ${f(h)}, h));`).join(' ')} return r; }
void main() {
  gl_Position = vec4(2, 2, 2, 1); vT = vec2(0); vA = vR = 0.; vX = vN = vec3(0); if (uMode == 0) return; float h = m.y * 4.78 - .03, r = rad(h) * (1. + .03 * sin(h * 5.) ); vec2 v = normalize(uP.xz - C), rv = vec2(-v.y, v.x); float a = m.x * 1.6; vec2 n = v * cos(a) + rv * sin(a); vec3 P = vec3(C.x + n.x * r, h, C.y + n.y * r); 
  float tv = atan(v.x, v.y) - uTurn; vT = vec2(tv + a, h); vA = m.x * 1.02; vR = r; vX = P; vN = vec3(n.x, 0., n.y); gl_Position = proj(toView(P));
}`, sh.common(D) + lib + tiles + `
uniform sampler2D uExtra3; in vec2 vT; in float vA, vR; in vec3 vX, vN; out vec4 o;
void main() {
  float th = vT.x / 3.14159265 + .5, f = abs(mod(th, 2.) - 1.), e = abs(vA), rag = vnoise(vec2(vT.y * 14., sign(vA) * 9.)); vec2 g = vec2(vT.x / 3.14159265, vT.y / 5.45), s = vec2(512., 2048.) / GOLD; vec2 uv = (vec2(512., 2112.) + vec2(clamp(f, .003, .997) * 512., clamp(1. - g.y, .002, .998) * 2048.)) / GOLD;
  vec3 c = textureGrad(uExtra3, uv, dFdx(g) * s, dFdy(g) * s).rgb; float gold = smoothstep(.16, .30, c.r - c.b) * step(c.b, .62); c = mix(c, c * vec3(1.12, 1.02, .82), gold); c = gild(c, vX, vN, hash3(ivec3(floor(vec2(vT.x * 11., vT.y * 13.)), 8)), gold * .95) * mix(1.05, .74, e * e); c = mix(c, vec3(.17, .12, .055), smoothstep(.93, .97, e + (rag - .5) * .03) * .85);
  float m = min((1. - e) * 12. - rag * .3, (uShow * 1.4 - .2 - vnoise(vec2(vT.x * 4., vT.y * 5.))) * 9. + step(.99, uShow) * 9.); float a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard; o = vec4(c, a);
}`];

// ---------- twigs, and the leaves that hang on them ----------
// Seven or eight thin boughs on every birch, up and out and then down. uKind 0: the wood itself, 1: the leaves.
export const TWIGS = 8, TWIG = 5, HANG = 13, FOOT = 22;
export const twigs = (D, sh, R) => [sh.common(D) + sh.palette(R) + lib + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; layout(location = 2) in vec4 a2; layout(location = 3) in vec4 a3;
uniform sampler2D uTab, uSprites; uniform int uKind; uniform float uSee; out vec2 vUV, vQ; out vec3 vTint, vX, vH; out float vG, vSeed, vGold;
void main() {
  gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = vGold = 0.; vX = vH = vec3(0); vec2 at = a1.w > .5 ? a0.xy : uP.xz + near2(a0.xy - uP.xz); float ds = distance(at, uP.xz), big = a3.y, gold = a3.x; if (ds > uSee || (uMode == 0 && at.y < ZC + 1.)) return;
  if (uKind == 2) {
    int seg = gl_VertexID / 6, c = gl_VertexID % 6; vec3 h = hash3(ivec3(int(a2.x * 8191.), seg, 51)), k = hash3(ivec3(int(a2.x * 8191.), seg, 52)); if ((big < .5 && seg > 5) || ds > 24. || gold > .6) return; vec2 v = normalize(uP.xz - at), rv = vec2(-v.y, v.x); float a = (h.x * 2. - 1.) * 1.7, r = (big > .5 ? texelFetch(uSprites, ivec2(1, int(a1.x + .5)), 0).g * a0.z * 1.05 : .03) + .16 * h.y * h.y; vec3 X = vec3(at.x + (v.x * cos(a) + rv.x * sin(a)) * r, .015 + .075 * k.x * (1. - h.y), at.y + (v.y * cos(a) + rv.y * sin(a)) * r);
    if (cut(X)) return; float g = guard(X, k.z) * (1. - smoothstep(18., 24., ds + k.y * 4.)); if (g < .01) return; ivec2 grp = k.y < .4 ? G_orange : k.y < .7 ? G_gold : k.y < .9 ? G_rust : G_pale; if (fract(k.x * 7.7) < gold * 1.4) { grp = G_leafgold; vGold = 1.; } ivec2 cell = ivec2(grp.x + int(fract(k.z * 7.31 + h.y) * float(grp.y)), 0); vec4 u = texelFetch(uTab, cell, 0), cc = texelFetch(uTab, cell + ivec2(0, 1), 0); float len = .056 * (.7 + .6 * k.z) * pow(max(ds, 3.) / 3., .8), Wd = len * u.w / u.z * cc.a * 1.2, tilt = (k.x - .5) * 1.2; vec2 ax = vec2(cos(tilt), sin(tilt)), q = vec2(c == 1 || c == 2 || c == 4 ? 1. : -1., c == 2 || c == 4 || c == 5 ? 1. : -1.);
    float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; if (toView(C).z < .15) return; gl_Position = projCard(C, (ax * q.x * len + vec2(-ax.y, ax.x) * q.y * Wd) * .5 * fl, .09 * fl); vUV = u.xy + (vec2(q.x, -q.y) * .5 + .5) * u.zw; vQ = q; vG = g; vSeed = k.y; vTint = vec3(.88 + .26 * k.z); vX = X; vH = vec3(k.x, h.x, h.z); return;
  }
  int per = uKind == 0 ? ${6 * TWIG} : ${6 * HANG}, b = gl_VertexID / per, r = gl_VertexID % per, seg = r / 6, c = r % 6; int sd = int(a2.x * 8191.); vec3 h = hash3(ivec3(sd, b, 31)), k = hash3(ivec3(sd, b * 64 + seg, 32)), e = hash3(ivec3(sd, b * 64 + seg, 33));
  if (big < .5 && b > 4) return; float hb = big > .5 ? mix(3.1, 9., (float(b) + h.x) / 8.) : mix(2.7, 6.6, (float(b) + h.x) / 5.), az = h.y * 6.2832 + float(b) * 2.4, L = (big > .5 ? 1.3 + 1.5 * h.z : .7 + .8 * h.z) * (1. - .4 * float(b) / 8.); vec2 dr = vec2(cos(az), sin(az)); float sw = gust(at + dr) * .05;
  vec2 q = vec2(c == 1 || c == 2 || c == 4 ? 1. : 0., c == 2 || c == 4 || c == 5 ? 1. : 0.);
  #define AT(t) vec3(at.x + a2.y * hb + dr.x * L * (t), hb + L * ((t) * (.75 + .3 * h.x) - (t) * (t) * .85) + sw * (t), at.y + a2.z * hb + dr.y * L * (t))
  if (uKind == 0) {
    float t0 = float(seg) / ${f(TWIG)}, t1 = float(seg + 1) / ${f(TWIG)}, t = mix(t0, t1, q.x), w = max((big > .5 ? .042 : .020) * (1. - .85 * t), ds * .0011); vec3 X = AT(t), dir = AT(t + .1) - AT(t - .1), v = toView(X); if (v.z < .2 || cut(X)) return;
    vec3 dv = vec3(dot(dir, uR), dot(dir, uU), dot(dir, uFw)); vec2 tn = dv.xy - v.xy / v.z * dv.z; tn = dot(tn, tn) < 1e-7 ? vec2(1., 0.) : normalize(tn); float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; gl_Position = projCard(C, vec2(-tn.y, tn.x) * (q.y - .5) * w * fl, 0.);
    vG = guard(X, h.z) * (1. - smoothstep(uSee * .7, uSee, ds + e.x * 4.)); vUV = vec2(t * L * 9., q.y); vQ = vec2(q.y * 2. - 1., t); vX = X; vSeed = h.x; vGold = gold; vTint = mix(vec3(.20, .19, .19), vec3(.42, .40, .38), h.z * .7); return;
  }
  float t = .16 + .9 * sqrt((float(seg) + k.x) / ${f(HANG)}); vec3 X = AT(t) + vec3((k.y - .5) * .5, -.34 * k.z * k.z + .07, (e.x - .5) * .5) * (big > .5 ? 1.15 : .75); float d = distance(X, uP); if (cut(X) || d < .7) return; if (ds > 16. && seg > ${HANG - 5}) return;
  float g = guard(X, e.z) * (1. - smoothstep(uSee * .7, uSee, ds + e.y * 4.)) * smoothstep(.7, 1.6, d); if (g < .01) return; float lit = k.x * .5 + pn(at, 61.) * .5 + (e.y - .5) * .5; ivec2 grp = lit < .20 ? G_dark : lit < .42 ? G_leaf : lit < .72 ? G_light : G_teal; float w = fract(e.x * 13.7 + k.z);
  if (w > .955) grp = G_gold; else if (w > .94) grp = G_orange; if (w < .012 + gold * 1.5 + goldAt(uP.xz) * 1.2) { grp = G_leafgold; vGold = 1.; }
  ivec2 cell = ivec2(grp.x + int(fract(k.z * 7.31 + e.z) * float(grp.y)), 0); vec4 u = texelFetch(uTab, cell, 0), cc = texelFetch(uTab, cell + ivec2(0, 1), 0); float len = .092 * (.75 + .5 * e.z) * pow(max(d, 3.) / 3., .62), Wd = len * u.w / u.z * cc.a * 1.35, tilt = -.35 + (k.y - .5) * 1.9 + gust(X.xz * 1.7) * .3; vec2 ax = vec2(cos(tilt), sin(tilt)); q = q * 2. - 1.;
  float fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl; if (toView(C).z < .2) return; gl_Position = projCard(C, (ax * q.x * len + vec2(-ax.y, ax.x) * q.y * Wd) * .5 * fl, .06 * e.x * fl); vUV = u.xy + (vec2(q.x, -q.y) * .5 + .5) * u.zw; vQ = q; vG = g; vSeed = e.y; vTint = vec3(.82 + .34 * e.z) * mix(1., .82, smoothstep(5., 9., hb)); vX = X; vH = vec3(k.x, e.x, fract(k.z * 5.));
}`, touchFrag(D, sh).replace('uniform sampler2D uAtlas;', 'uniform sampler2D uAtlas; uniform int uKind;').replace('void main() {', `void main() {
  if (uKind == 0) { float e = abs(vQ.x), a = min((1.2 - e - .5 * vnoise(vec2(vUV.x, vSeed * 40.))) * 4., (vG - vnoise(vec2(vUV.x * .7, vSeed * 90.)) * .9) * 9. + step(.99, vG) * 9.); a = clamp(a / max(fwidth(a), .05) + .5, 0., 1.); if (a < .1) discard; vec3 c = vTint * (.8 + .5 * vnoise(vec2(vUV.x * 3., vUV.y * 2. + vSeed * 9.))); o = vec4(mix(c, vec3(.62, .45, .14), smoothstep(.05, .3, vGold)), a); return; }`)];
