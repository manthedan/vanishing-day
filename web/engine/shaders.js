// Shader parts shared by every painted world. All work in the world's own metres: x right, y up, z into the picture.
// The painter's eye E is at (0, EYE, 0) and the canvas hangs at z = ZC, so seen from E the world lines up with the painting.
export const NEAR = .05, FAR = 900;

// ---------- pieces that several of the shaders below and in the worlds have word for word ----------
// A number the way GLSL writes it.
export const f = (v) => (Number.isInteger(v) ? v + '.' : String(v));
// A triangle over the whole screen.
export const full = 'void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 1., 1.); }';
// The first n inputs of a program: what buffer(data, [4, 4, ...]) hands it.
export const inputs = (n) => Array.from({ length: n }, (_, i) => `layout(location = ${i}) in vec4 a${i};`).join(' ');
// Which corner of a card this is, -1 to 1.
export const corner = 'vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.';
// For atlasFrag(), what it wants to be told, and the same with nothing to see yet.
export const toAtlas = 'out vec2 vUV, vQ; out vec3 vTint; out float vG, vSeed;', unlaid = 'gl_Position = vec4(2, 2, 2, 1); vUV = vQ = vec2(0); vTint = vec3(1); vG = vSeed = 0.;';
// How much of its depth a stroke at X has got, seen from here, and where it is then.
export const pushed = 'fl = uMode == 0 ? flatten(X.z) : 1.; vec3 C = E + (X - E) * fl';
// Something that comes and goes: how much of it is there. ph: where it is in its life, 0 to 1.
export const comesAndGoes = 'smoothstep(0., .12, ph) * (1. - smoothstep(.88, 1., ph))';
// The three colours in a number that packTint() in brush.js made.
export const tintOf = (p) => `vec3(${p} & 255u, (${p} >> 8u) & 255u, (${p} >> 16u) & 255u) / 128.`;
// Looking in from the hall: where the line of sight goes through the canvas, and from afar the painting itself instead of c.
export const through = 'vec3 Q = uP + d * (ZC - uP.z) / d.z; vec2 q = vec2(Q.x / (2. * HW) + .5, (YT - Q.y) / (YT - YB));', fromHall = 'c = mix(textureLod(uPaint, clamp(q, 0., 1.), uT * 5.).rgb, c, smoothstep(.6, 1., uT));';
// Strokes on a grid that follows the viewer: the cell this one is for, its nine random numbers, and how much of it this ring of the grid lays.
export const cell = 'ivec2 id = ivec2(floor(uP.xz / uCell)) + ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2;', dice = 'vec3 h = hash3(ivec3(id, uLevel)), k = hash3(ivec3(id, uLevel + 40)), e = hash3(ivec3(id, uLevel + 80));';
export const ring = 'float g = (uLevel > 0 ? smoothstep(uR0 * .72, uR0 * .95, d + (e.x - .5) * uR0 * .12) : 1.) * (1. - smoothstep(uR1 * .75, uR1 * .98, d + (e.x - .5) * uR1 * .06));';
// It has none here: another ring's part, before the canvas, or in a picture. Nor behind the viewer's back.
export const elsewhere = 'd > uR1 || (uLevel > 0 && d < uR0 * .7) || (uMode == 0 && xz.y < ZC + .15) || cut(vec3(xz.x, 0., xz.y))', behindYou = 'if (d > 1.5 && dot(to / d, uFw.xz) < -.15) return;';
// The mean colour of the stroke this one will be, and how a lay() gives it the colour col (pull: how nearly).
export const ownColour = 'texelFetch(uTab, ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 1), 0).rgb';
export const dye = `void dye(inout Lay s, vec3 col, vec3 k, vec3 e, float pull) { vec3 own = ${ownColour}; s.toward = col / max(own, .04); s.tint = pull; }`;
// A stroke cut out of the painting itself: the marks of the bristles at its ends and sides, how far it is laid, and its edge. m: how far inside the stroke, in widths.
export const bristles = 'float br = vnoise(vec2(vQ.y * 5. + vSeed * 90., vSeed * 31.)), br2 = vnoise(vec2(vQ.x * vAsp * 2.2 + vSeed * 50., vQ.y * 2. + vSeed * 77.))', soFar = 'm = min(m, (vG * 1.2 - (vQ.x * .5 + .5) - .16 * br) * vAsp * 2.);', edge = 'a = clamp(m / max(fwidth(m), .02) + .5, 0., 1.); if (a < .1) discard;';
// The same for a stroke out of the library. Close up, finer bristle marks (hairs, as strong as mag) than the scan holds; a: how solid it is here.
export const fromLibrary = 'vec4 t = texture(uAtlas, vUV); vec2 px = vUV * vec2(textureSize(uAtlas, 0)); float mag = clamp(1.4 - length(dFdy(px)) - length(dFdx(px)) * .5, 0., 1.)', hairs = 'vnoise(vec2(px.y * .9 + vSeed * 40., px.x * .035)) - .5';
export const libraryEdge = 'a = min(a, (vG * 1.2 - (vQ.x * .5 + .5) - .14 * vnoise(vec2(vQ.y * 4. + vSeed * 60., 1.))) * 8.);\n  float w = max(fwidth(a) * .7, .04); a = smoothstep(.45 - w, .45 + w, a); if (a < .1) discard;';
// And for a cut-out, t: what the picture has here.
export const cutEdge = 'float w = max(fwidth(t.a) * .7, .05), a = smoothstep(.45 - w, .45 + w, t.a);';
// The sky of sky.webp in the direction d.
export const skyAt = 'vec3 skyAt(vec3 d) { vec2 a = vec2(atan(d.x, d.z) / 6.2831853 + .5, (90. - degrees(asin(clamp(d.y, -1., 1.)))) / 96.); return textureLod(uSky, vec2(a.x, clamp(a.y, .004, .99) * .5), 0.).rgb; }';
// What the depth buffer holds for something z metres in front of the viewer.
export const depthOf = (near = f(NEAR), far = f(FAR)) => `float depthOf(float z) { const float n = ${near}, f = ${far}; z /= uK; return clamp(.5 + .5 * ((f + n) / (f - n) - 2. * f * n / (f - n) / max(z, n)), 0., 1.); }`;

// A shader text with some of its words changed, [what it says, what it shall say], ...: how a world makes one of the engine's its own. It must hear of it when the engine no longer says that.
export const swap = (text, ...pairs) => pairs.reduce((t, [old, own]) => { if (!t.includes(old)) throw new Error('the engine has changed: ' + old); return t.replace(old, () => own); }, text);

// D: frame dimensions. terrain: GLSL body of `float terrain(vec2 p)` where p is (x, z).
// With D = null the frame's size comes from a uniform instead, in hung metres: used for the frames and flat pictures.
export const common = (D, terrain = 'return 0.;') => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
${D ? `const vec3 E = vec3(0., ${f(D.EYE)}, 0.);
const float ZC = ${f(D.ZC)}, HW = ${f(D.HW)}, YB = ${f(D.YB)}, YT = ${f(D.YT)}, F = ${f(D.F)}, HOR = ${f(D.HOR)}, K = ${f(D.K)};
const vec2 IMG = vec2(${f(D.W)}, ${f(D.H)});` : `const vec3 E = vec3(0., 1.6, 0.);
uniform vec4 uD;
#define HW uD.x
#define YB uD.y
#define YT uD.z
#define ZC uD.w
const float F = 1000., HOR = 500., K = 1.; const vec2 IMG = vec2(1600., 1000.);`}
uniform float uK;                  // metres of this space per metre of the world the visitor stands in, so depths compare across frames
uniform vec3 uP, uR, uU, uFw;      // camera position, right, up, forward
uniform vec2 uFoc, uRes;
uniform vec4 uClip;                // strokes on the wrong side of this plane are left out: we are looking through a frame
uniform float uT, uTime, uCalm;    // uT: 0 = flat canvas on a wall, 1 = full depth
uniform int uMode;                 // 0 looking in from outside the frame, 1 inside this world
const float FARTHEST = .99999;     // where sky strokes hang, as a share of w: behind everything, and a safe step short of the end, where some cards round past it

vec3 toView(vec3 X) { vec3 v = X - uP; return vec3(dot(v, uR), dot(v, uU), dot(v, uFw)); }
vec4 proj(vec3 v) {
  const float n = ${f(NEAR)}, f = ${f(FAR)};
  return vec4(v.xy * uFoc, (f + n) / (f - n) * v.z - 2. * f * n / (f - n) * uK, v.z);
}
// A card faces the viewer and has one depth, so nearer paint always lies over farther paint, as on a canvas.
vec4 projCard(vec3 anchor, vec2 off, float bias) {
  vec3 v = toView(anchor); vec4 c = proj(vec3(v.xy + off, v.z)); vec4 a = proj(vec3(v.xy, max(v.z - bias, .06)));
  c.z = a.z / a.w * c.w; return c;
}
bool cut(vec3 X) { return dot(uClip, vec4(X, 1.)) < 0.; }
// A flat mark that reaches through the plane of a frame is cut off there: left out because of where its middle lies, it would jump into view as you step over. a, b: half its length and width; q: the corner, -1 to 1.
bool trim(vec3 X, vec3 a, vec3 b, inout vec2 q) {
  float d = dot(uClip, vec4(X, 1.)), k = dot(uClip.xyz, a), m = dot(uClip.xyz, b); if (d >= abs(k) + abs(m)) return true; if (d <= -abs(k) - abs(m)) return false;
  if (abs(k) > abs(m)) { float t = clamp(-(d + m * q.y) / k, -1., 1.); q.x = k > 0. ? max(q.x, t) : min(q.x, t); } else { float t = clamp(-(d + k * q.x) / m, -1., 1.); q.y = m > 0. ? max(q.y, t) : min(q.y, t); } return true;
}
float flatten(float z) { return 1. / (z / ZC * (1. - uT) + uT); }
// How far the viewer has moved from E, as a share of the distance to X. 0 at E: there the painting's own strokes must stand alone.
float moved(vec3 X) { return distance(uP, E) / max(distance(X, E), .01) * smoothstep(.55, 1., uT); }
// 0 in the hall, 1 from well before the frame on. Whatever looks different inside changes with this, on the way there: with uMode alone it would change all at once, as you step over.
float over() { return uMode == 0 ? smoothstep(.05, 1.3, uP.z / K) : 1.; }
uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 hash3(ivec3 p) { return vec3(pcg(uvec3(p + 32768)) >> 8u) / 16777216.; }
float vnoise(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 u = fract(p); u = u * u * (3. - 2. * u);
  return mix(mix(hash3(ivec3(i, 7)).x, hash3(ivec3(i + ivec2(1, 0), 7)).x, u.x), mix(hash3(ivec3(i + ivec2(0, 1), 7)).x, hash3(ivec3(i + ivec2(1, 1), 7)).x, u.x), u.y);
}
float terrain(vec2 p) { ${terrain} }
float gust(vec2 p) {
  float a = sin(dot(p, vec2(.31, .16)) - uTime * 1.5 + 2.5 * vnoise(p * .11)), b = sin(dot(p, vec2(1.1, -.7)) - uTime * 2.9);
  return (a * .75 + b * .25) * (.55 + .9 * vnoise(p * .05 - uTime * .12)) * uCalm;
}
vec2 onCanvas(vec3 X) { vec3 v = X - E; return vec2(v.x / v.z * F + IMG.x * .5, HOR - v.y / v.z * F) / IMG; }   // where the painter would have painted X, 0..1
`;

export const rays = `
vec3 ray() { vec2 q = gl_FragCoord.xy / uRes * 2. - 1.; return uFw + uR * q.x / uFoc.x + uU * q.y / uFoc.y; }
bool inRect(vec3 d, float z) {
  float k = (z - uP.z) / d.z; vec2 q = (uP + d * k).xy;
  return k > 0. && abs(q.x) < HW && q.y > YB && q.y < YT;
}
`;

// What shows between the strokes. w.tone: GLSL `vec3 tone(vec3 X)`, the bare ground colour at X. w.lift: how high the crop stands above the terrain.
export const background = (D, w) => [common(D, w.terrain) + full, common(D, w.terrain) + rays + depthOf() + `
uniform sampler2D uPaint, uSky, uGround, uExtra; out vec4 o;
const float REACH = ${f(w.reach ?? 115)}; const int STEPS = ${Math.ceil(Math.log((w.reach ?? 115) / .4) / Math.log(1.16)) + 2};
${skyAt}
${w.tone}
void main() {
  vec3 d = normalize(ray()), c;
  float k = 0.; if (d.y < .06) { k = .4; for (int i = 0; i < STEPS; i++) { vec3 p = uP + d * k; if (p.y < terrain(p.xz) + ${f(w.lift ?? 0)}) break; k *= 1.16; } if (k > REACH) k = d.y < -.004 ? REACH : 0.; }
  if (k == 0.) c = skyAt(d);
  else {
    vec3 X = uP + d * k; c = tone(X); vec2 q = onCanvas(X);
    if (X.z > ZC - .2 && all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)))) { vec3 seen = textureLod(uPaint, q, 5.).rgb; c = mix(seen, c, max(smoothstep(.2, .8, moved(X)), smoothstep(.45, .65, seen.b / max(seen.r, .05)) * ${f(w.skyish ?? 1)} * smoothstep(.06, .14, moved(X)))); }
  }
  if (uMode == 0) {
    ${through}
    ${fromHall}
  }
  gl_FragDepth = k > 0. && (uMode > 0 || uT > .99) ? depthOf(REACH * 1.3) : 1.;
  o = vec4(c, 1.);
}`];

// Strokes lifted straight from the painting, each pushed back to its place in the world. Seen from E they rebuild the painting exactly.
// Kinds: 1 sky, 2 crop, 3 path, 4 grass, 5 bushes; 6 and up are the world's own.
// w.sway: GLSL `float swayOf(float kind, vec3 X)`. w.fade: GLSL `vec2 fadeOf(float kind)`, the range of moved() over which they give way to the world's own strokes.
export const canvasStrokes = (D, w) => [common(D, w.terrain) + `
${inputs(2)}   // centre, angle, length | width, depth, kind, layer
uniform int uPart; uniform float uShow; out vec2 vUV, vQ; out float vG, vSeed, vAsp, vField;      // uPart: 0 all of them, 1 only the sky, 2 all but the sky. See layStrokes().
${w.sway ?? 'float swayOf(float kind, vec3 X) { return kind == 2. || kind == 5. ? 1. : 0.; }'}
${w.fade ?? 'vec2 fadeOf(float kind) { return vec2(.40, .74); }'}
void main() {
  vec2 q = ${corner};
  float z = a1.y, len = a0.w, wid = a1.x; bool sky = a1.z < 1.5;
  vec3 X = E + vec3((a0.x - IMG.x * .5) / F * z, (HOR - a0.y) / F * z, z);
  vec3 h = hash3(ivec3(gl_InstanceID, 3, 9)); vec2 fd = fadeOf(a1.z);
  float g = sky ? 1. : 1. - smoothstep(fd.x, fd.y, moved(X) + (h.x - .5) * .16); vField = sky ? 0. : smoothstep(.06, .16, moved(X));
  g *= smoothstep(0., .15, uShow * 1.15 - h.y);
  vec2 dir = vec2(cos(a0.z), -sin(a0.z)), nrm = vec2(dir.y, -dir.x);
  vec2 off = dir * q.x * len * .5 + nrm * q.y * wid * .5;
  vUV = (a0.xy + vec2(off.x, -off.y)) / IMG;
  if (sky) {                                                          // as you go in, the edge of the canvas frays into the wider sky
    vec2 e = min(a0.xy, vec2(IMG.x - a0.x, 1e4)); float fray = clamp((min(e.x, e.y) - 24. - 130. * h.z) / 14., 0., 1.);
    g *= mix(1., fray, over());
  } else g *= mix(1., clamp((min(a0.x, IMG.x - a0.x) - 10. - 110. * h.z) / 14., 0., 1.), over());
  float live = smoothstep(.0, .9, uT), sway = 0.; vec2 slide = vec2(0);
  if (sky) {                                                          // the sky is slowly repainted, stroke by stroke
    float ph = fract(uTime * mix(.03, .055, h.y) * uCalm + h.x), k = step(.02, uT) * step(a1.w, 1.5);
    slide = dir * (dir.x < 0. ? -1. : 1.) * (ph - .5) * len * .55 * live * step(.5, a1.w);
    g *= mix(1., ${comesAndGoes}, live * step(.5, a1.w));
  } else { float sw = swayOf(a1.z, X); if (sw != 0.) { sway = gust(X.xz) * .13 * live * sw; slide = vec2(sway * len * .22, 0.); } }
  float cs = cos(sway), sn = sin(sway); off = mat2(cs, -sn, sn, cs) * off + slide;
  float s = flatten(z); vec3 C = E + (X - E) * s; float zz = z * s;
  vec3 W = C + vec3(off / F * zz, 0.);
  vec3 v = toView(W), a = toView(C); gl_Position = proj(v); vec4 ac = proj(vec3(a.xy, a.z * (1. - .0006 * a1.w)));
  if (sky) gl_Position.z = gl_Position.w * FARTHEST;                  // all alike, and drawn without leaving their depth: the order of painting alone decides which stroke lies on top, wherever you look
  else if (a.z > .06) gl_Position.z = ac.z / ac.w * gl_Position.w;
  vQ = q; vG = g; vSeed = h.z; vAsp = len / wid;
  if (g < .01 || cut(X) || (uMode == 0 && z < ZC)) gl_Position = vec4(2, 2, 2, 1);
  if (uPart == (sky ? 2 : 1)) gl_Position = vec4(2, 2, 2, 1);
}`, common(D) + `
uniform sampler2D uPaint; in vec2 vUV, vQ; in float vG, vSeed, vAsp, vField; out vec4 o;
void main() {
  if (vUV.x < .001 || vUV.x > .999 || vUV.y < .002 || vUV.y > .998) discard;
  ${bristles};
  float ex = (1. - abs(vQ.x)) * vAsp - .55 * br, ey = 1. - abs(vQ.y) - .22 * br2;
  float m = min(ex * 2., ey * 2.);
  ${soFar}
  float ${edge}
  vec3 c = texture(uPaint, vUV).rgb; ${w.skyish === 0 ? '' : 'if (vField > 0.) a *= 1. - vField * smoothstep(.85, 1.05, c.b / max(c.r, .05)) * step(.38, c.b); if (a < .1) discard;   // scraps of sky stay in the sky'}
  o = vec4(c, a);
}`];

// Draws one stroke from the library. Inputs: vUV in the atlas, vQ across the card (-1..1), vTint, vG = how much of the stroke is laid yet.
export const atlasFrag = (D) => common(D) + `
uniform sampler2D uAtlas; in vec2 vUV, vQ; in vec3 vTint; in float vG, vSeed; out vec4 o;
void main() {
  ${fromLibrary};
  float br = ${hairs};
  float a = t.a + br * .25 * mag;
  ${libraryEdge}
  o = vec4(t.rgb * vTint * (1. + br * .16 * mag), a);
}`;
// Every group of strokes in the library becomes a constant, G_<name> = (first, count).
export const palette = (R) => 'const ivec2 ' + Object.entries(R).map(([n, r]) => `G_${n} = ivec2(${r})`).join(', ') + ';\n';

// Keeps invented strokes out of the painter's own view. g is multiplied down where X falls inside the painting and the viewer still stands near E.
export const guard = (strip = '.1, 1.3') => `
float guard(vec3 X, float reach, float seed) {
  vec3 v = X - E; vec2 q = onCanvas(X); float mv = moved(X);
  if (v.z > ZC && q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) {
    float side = over() * (1. - clamp((min(q.x, 1. - q.x) * IMG.x - 30. - 130. * seed) / 14., 0., 1.));
    return max(smoothstep(.15, .5, mv + (seed - .5) * .15), side);
  }
  if (uMode == 0 && v.z > ZC) { float o = max(max(-q.x, q.x - 1.) * IMG.x, max(-q.y, q.y - 1.) * IMG.y); return mix(smoothstep(.45, 1., o * v.z / (F * reach * .5)), 1., smoothstep(${strip}, uP.z / K)); }
  return 1.;
}
`;

// The ground: strokes laid on a grid that follows the viewer. The world says what grows where, in w.lay:
//   void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s)
// xz: place, d: metres from the viewer, h k e: nine random numbers. h.xy place the stroke in its cell, so use h.z, k and e.
// w.strip: how far past his spot, in metres of the hall, the strokes along the edge of the canvas may come right up to it. Until then a strip of bare ground is seen there: come sooner where that has another colour than what he painted.
export const groundStrokes = (D, w, ranges) => [common(D, w.terrain) + palette(ranges) + guard(w.strip) + `
uniform sampler2D uTab, uGround, uPaint; uniform int uN, uLevel; uniform float uCell, uR0, uR1, uCov;
${toAtlas}
struct Lay {
  ivec2 grp;      // which strokes: a G_ constant
  float y;        // height of the stroke's centre
  float L;        // length in metres (a sensible default is filled in)
  float thin;     // width multiplier
  float heff;     // how much to lay: 1 = just covers flat ground, more for standing crops
  float shade;    // brightness
  float bias;     // metres nearer the eye than it really is, to lie on top
  float g;        // 0 = leave it out
  bool flat_;     // true: lies along ax, seen in perspective. false: stands, at screen angle phi from upright
  vec3 ax;        // direction in the world, for flat strokes
  float phi;      // lean for standing strokes, radians, 0 = upright
  float sway;     // how much the wind moves it
  float tint;     // 0 = the stroke's own colour, 1 = fully turned to the local colour
  vec3 toward;    // extra colour multiplier for the target colour
  vec2 xz;        // may be moved
};
uniform vec4 uDoor[4];                                                  // pictures standing in this world: where the canvas is (x, z), half its width, the way the painter faces
// 1 on the trodden patch in front of a picture that stands in this world, 0 elsewhere.
float trodden(vec2 xz) { float t = 0.; for (int i = 0; i < 4; i++) { vec4 q = uDoor[i]; if (q.z <= 0.) continue; float c = cos(q.w), s = sin(q.w); vec2 v = xz - q.xy, l = vec2(v.x * c - v.y * s, v.x * s + v.y * c); t = max(t, 1. - smoothstep(.75, 1.15, length(vec2(l.x / (q.z + .7), (l.y + 1.1) / 2.6)) + (vnoise(xz * 1.7) - .5) * .35)); } return t; }
${w.lay}
void main() {
  ${unlaid}
  ${cell}
  ${dice}
  vec2 xz = (vec2(id) + h.xy) * uCell, to = xz - uP.xz; float d = length(to), high = max(uP.y - terrain(xz) - 1.6, 0.), dd = sqrt(d * d + high * high);   // dd: distance for detail, when the eye is well above the ground
  if (${elsewhere}) return;
  ${behindYou}
  ${ring}
  if (g < .01) return;
  Lay s; s.grp = ivec2(0, 1); s.y = terrain(xz); s.L = .45 * pow(max(dd, 1.2) / 4., .55) * (.7 + .65 * k.x); s.thin = 1.; s.heff = 1.; s.shade = 1.; s.bias = 0.; s.g = 1.;
  s.flat_ = true; s.ax = vec3(1., 0., 0.); s.phi = 0.; s.sway = 0.; s.tint = .62; s.toward = vec3(1.); s.xz = xz;
  lay(xz, dd, h, k, e, s); g *= s.g; if (g < .01) return;
  ivec2 cell = ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 0);
  vec4 r = texelFetch(uTab, cell, 0), c = texelFetch(uTab, cell + ivec2(0, 1), 0);
  float L = s.L, W = L * clamp(r.w / r.z * c.a, .13, .5) * s.thin;
  float want = uCov * s.heff / (L * W * max(dd, .7)) * uCell * uCell; g *= smoothstep(0., .12, want - e.z * .999 * step(want, 1.));
  vec3 X = vec3(s.xz.x, s.y, s.xz.y); vec2 q = onCanvas(X);
  vec3 target = c.rgb * s.toward * (.86 + .28 * vnoise(xz * .05 + 30.));
  float seenOnly = guard(X, L, e.y);
  if (X.z > ZC && q.x > .0 && q.x < 1. && q.y > .0 && q.y < 1.) {
    vec3 seen = textureLod(uPaint, q, 5.).rgb; float blue = ${w.skyish === 0 ? '0.' : 'smoothstep(.42, .62, seen.b / max(seen.r, .05))'};
    target = mix(target, seen, .5 * (1. - blue));                     // take the painter's colour here, unless it is sky
    seenOnly = max(seenOnly, blue * smoothstep(.03, .1, moved(X) + (e.y - .5) * .04));
  }
  g *= seenOnly;
  if (g < .01) return;
  vTint = clamp(mix(vec3(1.), target / max(c.rgb, .05), s.tint), .55, 1.6) * s.shade * (.93 + .14 * e.x);
  vec2 a2; float al = 1.;
  if (s.flat_) {                                                      // the direction as it looks in perspective from here
    vec3 vx = toView(X); a2 = vec2(dot(s.ax, uR), dot(s.ax, uU)) - vx.xy / max(vx.z, .1) * dot(s.ax, uFw); al = length(a2); a2 /= max(al, 1e-3); al = clamp(al, .45, 1.5);
  } else a2 = vec2(sin(s.phi), cos(s.phi));
  L *= al; float gs = s.sway == 0. ? 0. : gust(xz) * s.sway; a2 = normalize(a2 + vec2(-a2.y, a2.x) * -gs * .10);
  float ${pushed};
  vec2 qv = ${corner};
  float flip = k.y < .5 ? -1. : 1.;
  vec2 off = (a2 * qv.x * L * .5 + vec2(-a2.y, a2.x) * qv.y * W * .5) * fl;
  off.x += gs * L * .10 * fl;
  gl_Position = projCard(C, off, s.bias * fl);
  if (toView(C).z < .12) gl_Position = vec4(2, 2, 2, 1);
  vUV = r.xy + (vec2(qv.x, qv.y * flip) * .5 + .5) * r.zw; vQ = qv; vG = g; vSeed = e.y;
}`, atlasFrag(D)];

// Things that stand up: trees, hedges, walls, roofs, stacks. Each stroke has a fixed place. See Brush in brush.js, which makes them.
export const solidStrokes = (D, w) => [common(D, w.terrain) + guard() + `
${inputs(4)}
// place, rank | direction, length | surface normal (0 = always faces the viewer), width | stroke, tint, sway, flags (1 = hidden from E, so needs no guard)
uniform sampler2D uTab; uniform float uFull; ${toAtlas}
${w.solidTint ?? 'vec3 solidTint(vec3 tint, vec3 X, vec3 n, float seed) { return tint; }'}
void main() {
  ${unlaid}
  vec3 X = a0.xyz; bool faces = dot(a2.xyz, a2.xyz) < .25; if (faces && (cut(X) || (uMode == 0 && X.z < ZC + .1))) return;
  vec3 v0 = toView(X); if (v0.z < .12) return;
  float d = length(v0), keep = clamp(uFull / d, .2, 1.), grow = pow(keep, -.5), g = smoothstep(0., .12, keep * 1.12 - a0.w); if (g < .01) return;   // far off: fewer, larger strokes
  float L = a1.w * grow, W = a2.w * grow, seed = fract(a0.w * 97.31 + a3.x * .137);
  if (a3.w < .5) g *= guard(X, L, seed); if (g < .01) return;
  vec4 r = texelFetch(uTab, ivec2(int(a3.x), 0), 0); uint p = floatBitsToUint(a3.y);
  vec2 q = ${corner};
  float gs = a3.z == 0. ? 0. : gust(X.xz) * a3.z * smoothstep(.2, 1., uT), ${pushed}, n = a2.xyz;
  if (faces) {
    float close = min(1., .5 * d / max(L, .001)); L *= close; W *= close;   // leaves in your face stay the size of a brush mark
    vec2 a = vec2(dot(a1.xyz, uR), dot(a1.xyz, uU)) - v0.xy / max(v0.z, .1) * dot(a1.xyz, uFw); float al = length(a); a = al > 1e-3 ? a / al : vec2(1., 0.);
    a = normalize(a + vec2(-a.y, a.x) * gs * .12); vec2 off = (a * q.x * L * clamp(al, .5, 1.2) * .5 + vec2(-a.y, a.x) * q.y * W * .5 + vec2(gs * .05, 0.)) * fl;
    gl_Position = projCard(C, off, seed * .04 * fl);
  } else {
    vec3 ax = a1.xyz, cr = normalize(cross(n, ax)); if (!trim(X, ax * L * .5, cr * W * .5, q)) return; vec3 P = C + (ax * q.x * L * .5 + cr * q.y * W * .5) * fl, v = toView(P);
    if (v.z < .06) return; gl_Position = proj(v); vec4 b = proj(vec3(v.xy, max(v.z - (.015 + .05 * seed) * fl - .002 * v.z * seed, .055))); gl_Position.z = b.z / b.w * gl_Position.w;
  }
  vUV = r.xy + (q * vec2(1., seed < .5 ? -1. : 1.) * .5 + .5) * r.zw; vQ = q; vG = g; vSeed = seed;
  vTint = solidTint(${tintOf('p')}, X, n, seed);
}`, atlasFrag(D)];

// The sky beyond the picture, out to the zenith and all the way round.
export const skyStrokes = (D, w) => [common(D, w.terrain) + `
${inputs(2)} layout(location = 2) in float a2;   // direction, angle | length, width, stroke, seed | tint
uniform sampler2D uTab; ${toAtlas}
${w.skyTint ?? 'vec3 skyTint(vec3 tint, vec3 dir, float seed) { return tint; }'}
void main() {
  vec3 dir = a0.xyz, east = normalize(vec3(dir.z, 0., -dir.x)), north = cross(dir, east); if (north.y < 0.) north = -north;
  float ph = fract(uTime * mix(.028, .05, fract(a1.w * 7.7)) * uCalm + a1.w);
  vec2 q = ${corner}, ax = vec2(cos(a0.w), sin(a0.w)) * (cos(a0.w) < 0. ? -1. : 1.);
  vec2 off = ax * (q.x * a1.x * .5 + (ph - .5) * a1.x * .6) + vec2(-ax.y, ax.x) * q.y * a1.y * .5;
  vG = ${comesAndGoes};
  vec3 X = E + dir * 400.; float s = uMode == 0 ? flatten(max(X.z, .1)) : 1.; vec3 base = uMode == 0 ? E : mix(E, vec3(uP.x, E.y, uP.z), smoothstep(${f((w.skyFollow?.[0] ?? 3.2) * D.K)}, ${f((w.skyFollow?.[1] ?? 12) * D.K)}, ${w.skyFollow ? 'length(uP.xz)' : 'uP.z'}));
  vec3 C = base + dir * 400. * s, W = C + (east * off.x + north * off.y) * 400. * s, a = toView(C);
  gl_Position = proj(toView(W)); gl_Position.z = gl_Position.w * FARTHEST;       // like the sky strokes of the canvas, which are drawn after these
  vec4 r = texelFetch(uTab, ivec2(int(a1.z), 0), 0);
  vUV = r.xy + (q * .5 + .5) * r.zw; vQ = q; vSeed = a1.w;
  uint p = floatBitsToUint(a2); vTint = skyTint(${tintOf('p')}, dir, a1.w);
  if (a.z < .1 || vG < .01 || (uMode == 0 && dir.z < .1)) gl_Position = vec4(2, 2, 2, 1);
}`, atlasFrag(D)];

// Cut-outs: crows, people, a cat. They bend in the middle, for wings.
export const sprites = (D, w) => [common(D, w.terrain) + `
${inputs(3)}    // centre, wing | width, height, roll, 1 = turns to face the viewer, 0 = flat to the canvas | picture rect
out vec2 vUV;
void main() {
  float x = float(gl_VertexID / 2) - 1., y = float(gl_VertexID & 1) * 2. - 1.;
  vec2 off = vec2(x * a1.x * .5 * (1. - .22 * abs(a0.w)), y * a1.y * .5 + abs(x) * a0.w * a1.x * .30);
  float c = cos(a1.z), s = sin(a1.z); off = mat2(c, s, -s, c) * off;
  float z = a0.z, k = uMode == 0 ? flatten(max(z, .1)) : 1.; vec3 C = E + (a0.xyz - E) * k;
  vec3 v = toView(C); vec2 o2 = off * k;
  if (a1.w > .5) gl_Position = projCard(C, o2, .3 * k); else { gl_Position = proj(toView(C + vec3(o2, 0.))); vec4 ac = proj(vec3(v.xy, v.z * .985)); gl_Position.z = ac.z / ac.w * gl_Position.w; }
  if (v.z < .15 || cut(a0.xyz)) gl_Position = vec4(2, 2, 2, 1);
  vUV = mix(a2.xy, a2.zw, vec2(x * .5 + .5, .5 - y * .5));
}`, common(D) + `
uniform sampler2D uSprites; in vec2 vUV; out vec4 o;
void main() { vec4 t = texture(uSprites, vUV); ${cutEdge} if (a < .1) discard; o = vec4(t.rgb, a); }`];

// ---------- the hole in the wall ----------
export const hole = [common(null) + full, common(null) + rays + depthOf() + `
uniform int uWipe; out vec4 o;                                        // uWipe: clear the depth inside the hole, for the world beyond
void main() {
  o = vec4(0., 0., 0., 1.); if (uWipe == 1) { gl_FragDepth = 1.; return; }
  vec3 d = ray(); if (!inRect(d, ZC)) discard; gl_FragDepth = depthOf(dot(d * (ZC - uP.z) / d.z, uFw));
}`];
// The painting as a plain picture, for when it is far away or seen through another frame.
export const flat = [common(null) + `
out vec2 vUV; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vUV = vec2(q.x, 1. - q.y); gl_Position = proj(toView(vec3(mix(-HW, HW, q.x), mix(YB, YT, q.y), ZC))); }`,
common(null) + `uniform sampler2D uImg; uniform vec4 uPlain; in vec2 vUV; out vec4 o; void main() { o = uPlain.a > 1. ? vec4(uPlain.rgb, 1.) : vec4(texture(uImg, vUV).rgb, uPlain.a); }`];
export const finish = [`#version 300 es
${full}`, `#version 300 es
precision highp float; uniform sampler2D uImg; uniform vec2 uOut; out vec4 o; void main() { o = vec4(texture(uImg, gl_FragCoord.xy / uOut).rgb, 1.); }`];
