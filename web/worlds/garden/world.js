// Vincent van Gogh, Daubigny's Garden. A walled garden in Auvers: a round bed, lime trees, a long pink house, a black cat.
// Stand where he stood long enough, or come back there from the far end, and his first version of the picture lays itself over the garden.
import { clamp, mix, ease, random, textureInSteps } from '../../engine/gl.js';
import { plant } from './planting.js';
import { makeCat } from './cat.js';

const SPOT = { x: .1, z: 4.75, yaw: .262, eye: 2 };                       // where the first version lines up with the garden
// The garden's plan (ground.png, three squares on top of each other). 1: how far inside the bed, how far inside the sand walk, shade. 2: which way the brush went. 3: colour
const MAP = `
uniform float uCool;
vec2 mapAt(vec2 xz) { return (xz - vec2(-30., -20.)) / 72.; }
bool onMap(vec2 m) { return all(greaterThan(m, vec2(.004))) && all(lessThan(m, vec2(.996))); }
vec3 sheet(vec2 m, float i) { return textureLod(uGround, vec2(m.x, (m.y + i) / 3.), 0.).rgb; }
`;
// The cooler light of June: his greens go grey and silvery. Each stroke turns by itself, at its own moment.
const COOL = `
vec3 coolOf(vec3 c) { float l = dot(c, vec3(.32, .56, .12)), hot = smoothstep(.12, .45, c.r - max(c.g * .82, c.b)); vec3 t = mix(vec3(.25, .34, .28), vec3(.80, .84, .73), smoothstep(.02, .95, l)); return mix(c, t, .66 - .3 * hot + .24 * (1. - smoothstep(.08, .34, l)) * (1. - hot)); }
float turned(float seed) { return smoothstep(0., .14, uCool * 1.14 - seed); }
`;
const ROUND = 'kind == 10. || kind == 12. || (kind >= 19. && kind <= 23.) || kind == 26. || kind == 31. || kind == 32. || (kind >= 34. && kind <= 38.)';   // leafy things: his own strokes stay, and turn to face you

const near = (x, z) => Math.hypot(Math.max(Math.abs(x) - 2.6, 0), z - 4);
const height = (x, z) => 3.2 * ease(50, 112, Math.hypot(x - 1, z - 15));

// ---------- where a visitor (or a cat) can go ----------
function edges(poly) { return poly.map((a, i) => [a, poly[(i + 1) % poly.length]]); }
function place(poly, x, z) {                                              // inside?, and the nearest point on the edge
  let inside = false, best = 1e9, q = [x, z];
  for (const [[ax, az], [bx, bz]] of edges(poly)) {
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
    const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; q = [px, pz]; }
  }
  return [inside, best, q];
}
function keep(w, x, z, r = .3) {
  const P = w.scene.plan, posts = w.state.posts;
  for (let i = 0; i < 4; i++) {
    let hit = false;
    for (const [cx, cz, cr] of posts) { const d = Math.hypot(x - cx, z - cz), m = cr + r; if (d < m) { const k = m / Math.max(d, .01); x = cx + (x - cx) * k; z = cz + (z - cz) * k; hit = true; } }
    let [inn, d, q] = place(P.bed, x, z); if (inn || d < r * .5) { const s = (inn ? 1 : -1) / Math.max(d, .001), m = r * .5 + .002; x = q[0] + (q[0] - x) * s * m; z = q[1] + (q[1] - z) * s * m; hit = true; }
    [inn, d, q] = place(P.walk, x, z); if (!inn || d < r) { const s = (inn ? 1 : -1) / Math.max(d, .001), m = r + .002; x = q[0] + (x - q[0]) * s * m; z = q[1] + (z - q[1]) * s * m; hit = true; }
    if (!hit) break;
  }
  return [x, z];
}

export default {
  whole: true,          // painting.jpg has had things lifted out of it, so across the hall show flat.jpg
  about: {
    who: 'Vincent van Gogh', title: "Daubigny's Garden", when: 'Auvers-sur-Oise, July 1890',
    lines: ['Oil on canvas, 56 × 101 cm. Private collection, on loan', 'to the Kunstmuseum Basel. The garden of a painter he admired.', '', 'Walk to the far end. Follow the cat home.', 'Then stand where he stood, and wait.'],
    credit: 'Scans: Wikimedia Commons; the first version, Van Gogh Museum, Amsterdam (Vincent van Gogh Foundation).',
  },
  frame: { H: 886, HOR: 308, HW: 2.04, EYE: 2 },
  files: { sprites: 'sprites.webp', study: 'study.json', studyPic: 'study.jpg' },
  height, skyish: 0, reach: 130, light: [1, .99, .92], sound: { wind: .45, leaves: .7 },
  eye: (x, z) => mix(2, 1.62, ease(1, 5.5, near(x, z))),
  walk: (x, z, S, w) => keep(w, x, z),
  terrain: 'return 3.2 * smoothstep(50., 112., length(p - vec2(1., 15.)));',
  sway: `float swayOf(float kind, vec3 X) { if (kind == 31. || kind == 22. || kind == 32. || kind == 26. || kind == 23.) return .8; if (kind == 17. || kind == 20. || kind == 21. || kind == 12.) return .55; if (kind == 10. || kind == 19. || kind == 29.) return .35; return 0.; }`,
  fade: `vec2 fadeOf(float kind) { if (${ROUND}) return vec2(5., 8.); if (kind == 13. || kind == 14. || kind == 15.) return vec2(.55, .85); if (kind == 4. || kind == 30. || kind == 40.) return vec2(.30, .62); if (kind == 24. || kind == 25.) return vec2(.7, 1.1); return vec2(.45, .8); }`,
  tone: MAP + COOL + `vec3 tone(vec3 X) {
    vec2 m = mapAt(X.xz); vec3 c = vec3(.34, .42, .14);
    if (onMap(m)) { vec3 A = sheet(m, 0.); c = sheet(m, 2.) * .82; c = mix(c, vec3(.30, .27, .36), smoothstep(-.05, .1, A.r * 8. - 4.)); c = mix(c, vec3(.62, .55, .40), smoothstep(-.1, .2, A.g * 8. - 4.)); }
    return mix(c, coolOf(c), uCool);
  }`,
  lay: MAP + COOL + `
  void dye(inout Lay s, vec3 col, vec3 k, vec3 e, float pull) { vec3 own = texelFetch(uTab, ivec2(s.grp.x + int(fract(k.z * 7.31 + e.z) * float(s.grp.y)), 1), 0).rgb; s.toward = col / max(own, .04); s.tint = pull; }
  void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec2 m = mapAt(xz); float n1 = vnoise(xz * .9 + 3.), n2 = vnoise(xz * .23 + 8.), gy = s.y; vec3 A = vec3(0.), col = mix(vec3(.40, .47, .15), vec3(.66, .66, .24), n2); float ang = 1.2 * vnoise(xz * .03) + .2;
    bool here = onMap(m); if (here) { A = sheet(m, 0.); vec3 B = sheet(m, 1.); col = sheet(m, 2.); ang = .5 * atan(B.g * 2. - 1., B.r * 2. - 1.); }
    float bed = here ? A.r * 8. - 4. : -4., sand = here ? A.g * 8. - 4. : -4., shade = here ? A.b : .2, ck = turned(e.x), lum = dot(col, vec3(.3, .59, .11));
    s.ax = normalize(vec3(cos(ang), 0., sin(ang)) + vec3(k.y - .5, 0., e.z - .5) * .32); s.y = gy + .012 + .02 * k.y; s.heff = 2.; s.thin = .74; s.L *= 1.2;
    if (bed + (e.y - .5) * .16 > .02) {                                 // the bed: turned earth, lilac where it catches the sky
      s.grp = h.z < .72 ? G_soil : G_blue; s.L *= .8; s.y = gy + .02 + .06 * k.y * smoothstep(0., .4, bed); vec3 c = mix(vec3(.47, .42, .62), vec3(.27, .27, .30), smoothstep(.25, .9, bed) * .8 + .2 * n1); if (ck > .5) c = coolOf(c); dye(s, c, k, e, .7); return;
    }
    if (sand + (e.y - .5) * .5 > 0.) {                                  // raked sand along the house
      s.grp = h.z < .6 ? G_cream : h.z < .85 ? G_pink : G_lawn_light; s.ax = normalize(vec3(1., 0., (k.y - .5) * .3 + .12 * sin(xz.x * .8))); s.L *= 1.1; s.thin = .6;
      vec3 c = mix(vec3(.86, .77, .56), vec3(.66, .58, .50), smoothstep(.2, .8, shade + (n1 - .5) * .6)); if (h.z > .85) c = vec3(.70, .70, .33); if (ck > .5) c = coolOf(c); dye(s, c, k, e, .75); return;
    }
    // grass: a green-yellow ground in long strokes, and on it separate dashes of cream, orange and blue-black, all running with the lawn
    float dash = h.z, some = .75 + .5 * n1; vec3 c = mix(col, vec3(.56, .66, .20), .30) * mix(.90, 1.08, k.y); float pull = .8;
    if (ck > .5) { s.grp = G_st_grass; s.thin = .8; c = coolOf(col * mix(.80, 1.02, k.y)); pull = .6; if (h.z < .6) { s.flat_ = false; s.phi = (k.y - .5) * .7 + .15; s.L *= .7; s.y = gy + s.L * .3; s.sway = .5; } }
    else if (dash < .13 * some * (1. - shade)) { s.grp = G_lawn_light; c = mix(col, vec3(.90, .87, .52), .65); s.bias = .05; s.L *= .62; s.thin = .62; s.y += .02; pull = .85; }
    else if (dash < .13 + .075 * some * (1. - .6 * shade)) { s.grp = G_lawn_red; pull = .15; s.bias = .05; s.L *= .55; s.thin = .5; s.y += .02; }
    else if (dash < .205 + .04 * some + .34 * shade) { s.grp = G_lawn_dark; c = mix(col * .5, vec3(.13, .20, .16), .4); s.thin = .5; s.L *= .72; s.bias = .03; }
    else if (dash < .52 + .3 * shade) { s.grp = G_lawn_green; c = mix(c, vec3(.36, .55, .18), .34 + .2 * n2); }
    else s.grp = G_lawn;
    dye(s, c, k, e, pull);
    float tuft = here ? smoothstep(-.5, -.05, bed) * .5 + .05 * step(.8, n1) : .1; if (e.z < tuft && d < 14.) { s.flat_ = false; s.phi = (k.y - .5) * 1.5; s.L *= .55; s.y = gy + s.L * .4; s.sway = .7; s.thin = .7; if (ck < .5) { s.grp = h.z < .5 ? G_lawn_green : G_plant; dye(s, c * .95, k, e, .6); } }   // longer grass round the bed
  }`,
  solidTint: `uniform float uCool;` + COOL + `vec3 solidTint(vec3 tint, vec3 X, vec3 n, float seed) { float k = turned(seed); if (k <= 0.) return tint; vec3 own = texelFetch(uTab, ivec2(int(a3.x), 1), 0).rgb; return mix(tint, min(coolOf(own * tint) / max(own, vec3(.03)), vec3(2.8)), k); }`,
  skyTint: `uniform float uCool;` + COOL + `vec3 skyTint(vec3 tint, vec3 dir, float seed) { float k = turned(seed); if (k <= 0.) return tint; vec3 own = texelFetch(uTab, ivec2(int(a1.z), 1), 0).rgb, c = own * tint; return mix(tint, mix(coolOf(c), vec3(.80, .86, .78), .35) / max(own, vec3(.03)), k); }`,
  sky: { size: .7, pull: .72, jitter: .22, layers: [[7000, 1.5], [24000, 1]] }, full: 20,

  programs(D, def, sh) {
    const [vs, fs] = sh.canvasStrokes(D, def), swap = (s, a, b) => { if (!s.includes(a)) console.warn('garden: the engine changed, look at', a); return s.replace(a, b); }, vec = (...v) => `vec${v.length}(${v.map((x) => x.toFixed(4)).join(', ')})`;
    const c = Math.cos(SPOT.yaw), s = Math.sin(SPOT.yaw);
    return {
      // leaves right before your eyes shrink away, so that you can walk through a crown
      solids: sh.solidStrokes(D, def).map((t, i) => (i ? t : swap(swap(t, 'float side = uMode > 0 ? 1.', 'float side = (uMode > 0 ? 1. : smoothstep(.1, 1.3, uP.z / K)) * (1.').replace('/ 14., 0., 1.) : 0.;', '/ 14., 0., 1.));'), 'float L = a1.w * grow, W = a2.w * grow,', (def.under ? `if (a0.w > 0. && gl_InstanceID < ${def.under}) { g *= 1. - smoothstep(1.5, 2.1, distance(E, X) / max(d, .05)); if (g < .01) return; }   // what lay behind his trees and people: only for eyes near his own (the cat has rank 0)\n  ` : '') + 'if (dot(a2.xyz, a2.xyz) < .25) { if (a1.w < .62 && a1.w > .19) grow *= mix(a1.w < .44 ? .36 : .5, 1., smoothstep(.5, 3.2, d)); g *= smoothstep(.35, .75, d - max(a1.w - .4, 0.) * .8); if (g < .01) return; } float L = a1.w * grow, W = a2.w * grow,'))),
      // his own strokes, but those that make up leaves and flowers turn towards the visitor, so that a bush keeps its paint as you walk round it
      canvas: [swap(swap(vs, '} else if (uMode > 0) g *= clamp(', '} else g *= mix(1., clamp(').replace('- 10. - 110. * h.z) / 14., 0., 1.);', '- 10. - 110. * h.z) / 14., 0., 1.), uMode > 0 ? 1. : a1.z == 4. || a1.z == 40. ? 0. : smoothstep(.1, 1.3, uP.z / K));'), 'vec3 W = C + vec3(off / F * zz, 0.);', `float kind = a1.z, face = ${ROUND} ? smoothstep(.12, .5, moved(X)) : 0.; vec3 W = C + mix(vec3(off, 0.), uR * off.x + uU * off.y, face) / F * zz;\n  if (kind > 1.5) { float mag = distance(E, X) / max(distance(uP, X), .05); g *= 1. - smoothstep(kind > 34. && kind < 39. ? 1.4 : kind == 31. ? 1.9 : 2.5, kind > 34. && kind < 39. ? 1.9 : kind == 31. ? 3. : 4., mag + (h.y - .5) * .7); }   // seen from much nearer than he stood, his strokes would blur: finer ones take over`),
        swap(swap(fs, 'uniform sampler2D uPaint;', 'uniform sampler2D uPaint; uniform float uCool;' + COOL), 'o = vec4(c, a);', 'o = vec4(mix(c, coolOf(c), turned(fract(vSeed * 7.31))), a);')],
      // the first version of the picture, stroke by stroke, in its own perspective. It lies over everything, whatever is nearer, but keeps its own depth.
      study: [sh.common(D, def.terrain) + `
layout(location = 0) in vec4 a0; layout(location = 1) in vec4 a1; uniform float uStudy; out vec2 vUV, vQ; out float vG, vSeed, vAsp, vField;
const vec3 E2 = ${vec(SPOT.x, SPOT.eye, SPOT.z)}, R2 = ${vec(c, 0, -s)}, F2 = ${vec(s, 0, c)}; uniform vec4 uLens;                  // focal length, horizon row, height, width
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float z = a1.y; vec3 h = hash3(ivec3(gl_InstanceID, 5, 2));
  vec3 X = E2 + ((a0.x - uLens.w * .5) / uLens.x * R2 + vec3(0., (uLens.y - a0.y) / uLens.x, 0.) + F2) * z;
  vec2 mid = (a0.xy - vec2(.5, .47) * uLens.wz) / uLens.w * 2.; float order = clamp(.72 * length(mid) + .42 * (h.x - .5) + .06, 0., 1.);
  float g = smoothstep(0., .1, uStudy * 1.1 - order), e = min(min(a0.x, uLens.w - a0.x), min(uLens.z - a0.y, a0.y)); e /= uLens.w; g *= clamp((e - .008 - (a0.y < uLens.z * .16 ? .04 : .15) * smoothstep(.3, .75, vnoise(a0.xy / uLens.w * (a0.y < uLens.z * .16 ? vec2(30., 9.) : vec2(9.)) + 3.)) - .05 * h.z) / .008, 0., 1.);
  float sway = a1.z == 31. || a1.z == 32. || a1.z == 20. || a1.z == 21. || a1.z == 17. ? gust(X.xz) * .1 : 0., cs = cos(sway), sn = sin(sway);
  vec2 dir = vec2(cos(a0.z), -sin(a0.z)), off = mat2(cs, -sn, sn, cs) * (dir * q.x * a0.w * .5 + vec2(dir.y, -dir.x) * q.y * a1.x * .5); vUV = (a0.xy + vec2(off.x, -off.y)) / uLens.wz;
  vec3 v = toView(X + (R2 * off.x + vec3(0., off.y, 0.)) / uLens.x * z), a = toView(X); gl_Position = proj(v);
  vec4 at = proj(vec3(0., 0., .07 + .5 * (1. - exp(-max(a.z, 0.) / 30.)) * (1. - .0006 * a1.w))); gl_Position.z = at.z / at.w * gl_Position.w;
  vQ = q; vG = g; vSeed = h.z; vAsp = a0.w / a1.x; vField = 0.; if (g < .01 || a.z < .15 || uMode == 0) gl_Position = vec4(2, 2, 2, 1);
}`, fs.replaceAll('uPaint', 'uExtra')],
    };
  },
  async build(w, { buffer, unpack, addTexture, UNIT, gl }) {
    const s = w.state; if (!s.rows) { const a = w.files.study; s.rows = new Float32Array(a.length * 8); a.forEach(([x, y, t, l, wd, z, k, layer], i) => s.rows.set([x / 10, y / 10, t / 1000, l / 10, wd / 10, z / 100, k, layer], i * 8)); w.files.study = null; }
    w.B.study = buffer(s.rows, [4, 4], true); w.B.cat = buffer(s.cat.data, [4, 4, 4, 4], true, gl.DYNAMIC_DRAW); const i = await unpack(w.files.studyPic); addTexture(UNIT.uExtra, await textureInSteps(i)); i.close?.();
  },
  uniforms(u, w, V, gl) { const s = w.state, inn = V.mode === 1; if (u.uCool) gl.uniform1f(u.uCool, inn ? s.cool : 0); if (u.uStudy) gl.uniform1f(u.uStudy, inn ? s.study : 0); if (u.uLens) { const q = w.scene.study; gl.uniform4f(u.uLens, q.F, q.hor, q.h, q.w); } },
  draw(w, V, gl) {
    const s = w.state; if (V.mode !== 1) return;
    if (s.here) { const u = w.use(w.P.solids, V); gl.uniform1f(u.uFull, 200); gl.bindBuffer(gl.ARRAY_BUFFER, w.B.cat.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.cat.data); gl.bindVertexArray(w.B.cat.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.cat.n); }
    if (s.study > .003) { w.use(w.P.study, V); gl.bindVertexArray(w.B.study.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.study.n); }
  },

  async setup(w) {
    const P = w.scene.plan, s = w.state, post = (q, r) => [q[0], q[2], r]; s.cool = s.study = 0;
    s.posts = [[P.snow[0], P.snow[2], .72], post(P.treeA, .1), post(P.treeB, .1), ...P.limes.map((q) => post(q, .16)), [-6.25, 18.7, .65], [-5.7, 18.7, .5], [-4.5, 17.8, .75], [-3.7, 17.7, .35], [-4.3, 22.4, .35], [-3.55, 23.7, .3]];
    s.px = await w.pixels('paint'); s.cat = makeCat(w.scene.atlas, (x, z, r) => keep(w, x, z, r));
    const [x0, y0, x1, y1] = w.scene.sprites[0].box, z = 4.72, k = z / w.D.F; s.pic = [((x0 + x1) / 2 - 800) * k, 2 + (308 - (y0 + y1) / 2) * k, z, 0, (x1 - x0) * k, (y1 - y0) * k, 0, 0, ...w.scene.sprites[0].uv]; w.spriteData = new Float32Array(s.pic);
  },
  *solids(b, w) { this.under = b.count; yield* plant(b, w); w.state.px = null; },
  reset(w) { const s = w.state; s.cool = s.study = s.stay = s.been = 0; s.open = s.here = false; s.cat.home(); w.spriteData.set(s.pic); w.updateSprites(); },
  step(w, dt, me, calm) {
    const s = w.state; if (s.here !== !!me) { s.here = !!me; if (!me) { s.cat.home(); s.cool = s.study = 0; } w.spriteData.set(s.pic); if (me) w.spriteData[4] = w.spriteData[5] = 0; w.updateSprites(); }   // from outside: the cat he painted. Inside: one that walks
    if (!me) return;
    const d = Math.hypot(me.x - SPOT.x, me.z - SPOT.z); s.been = Math.max(s.been || 0, near(me.x, me.z)); s.stay = d < 1 ? (s.stay || 0) + dt : 0; if (s.been > 11 || s.stay > 6) s.open = true;
    const go = (v, to, up, down) => v + clamp(to - v, -dt / down, dt / up); s.study = go(s.study, s.open ? 1 - ease(.55, 1.9, d) : 0, 3.2, 1.8); s.cool = go(s.cool, s.open ? 1 - ease(1.6, 8.5, d) : 0, 3.5, 3);
    s.cat.step(dt * calm ** .5, me, s.open, s.study);
  },

  // A guided walk: seconds, x, z, yaw, pitch.
  tour: [[0, 0.5, -5, -0.06, -0.02], [3.1, 0, -1.6, 0, -0.01], [5, 0, 0, 0, 0], [6.9, 0, 0, 0, 0], [10, -0.15, 4.2, -0.05, -0.06], [13.1, -1.15, 6.4, 0.5, -0.16], [16.6, -1.9, 9.6, 0.75, -0.1], [20, -1.2, 13.2, -0.25, -0.02], [23.9, -1.7, 16.6, -0.95, -0.03], [27.7, -2.2, 21, -0.35, 0.02], [32.3, -2.2, 29, 0.12, 0.1],
    [36.2, -0.6, 36, 0.75, 0.1], [40, 1.2, 37.6, 2.2, 0.04], [43.4, -0.9, 32.8, 3.2, 0], [45.6, -1.5, 29, 3.05, 0], [48.5, -0.9, 24, 3.05, -0.01], [52.7, -0.6, 17, 2.85, -0.03], [56.4, 1.0, 12.3, 2.75, -0.05], [59.9, 2.35, 7.9, 3.0, -0.08], [63.4, 1.7, 4.7, 4.9, -0.12], [66.6, 0.1, 4.72, 6.545, -0.25], [75, 0.1, 4.75, 6.545, -0.25]],
};
