// J. M. W. Turner, Rain, Steam and Speed. A railway bridge over the Thames in a storm of paint, and a train that is really coming.
import { clamp, mix, ease, random, breathe, textureInSteps, texture as makeTexture } from '../../engine/gl.js';
import { Brush } from '../../engine/brush.js';
import * as at from './place.js';
import { patch, air, soften, cutout } from './paint.js';
import { quality } from '../../engine/world.js';
import { buildTrain, HOME, MID, LENGTH } from './train.js';
import { Weather, veilShader, rainShader, MOST } from './weather.js';
import { buildLand } from './build.js';
import { Sunset } from './sunset.js';
const { TX, WATER, RAIL, VIEW, SUNWARD } = at, SUN = [Math.sin(SUNWARD), 0, Math.cos(SUNWARD)];
let S0 = null, low = false, shake = 0;                                   // the visitor, whether they stand below the bridge, how much it trembles

const sound = { wind: .55, rain: .8, water: .5, leaves: 0 };
export default {
  about: {
    who: 'J. M. W. Turner', title: 'Rain, Steam and Speed', when: 'The Great Western Railway, 1844',
    lines: ['Oil on canvas. The National Gallery, London.', 'Brunel’s bridge at Maidenhead, five years old.', '', 'Mind the train. Then take the stairs down', 'to the river, and wait for the weather.'],
    credit: 'Scans: The National Gallery, London.',
  },
  frame: { H: 1195, HOR: 645, HW: 2.1, EYE: 2.4 }, skyish: 0, reach: 260, rings: 9, cover: 1, full: 20, lift: 0,
  files: { ground: null, sprites: 'sprites.webp', veils: 'veils.webp', engine: 'engine.webp', engineRows: 'engine.json', dusk: 'dusk.png', tem: 'temeraire.jpg', temRows: 'temeraire.png' },
  terrain: at.terrain, height: (x, z) => at.level(x, z, low), eye: (x, z) => at.eyeUp(x, z) + shake, sound, light: [1, .97, .88],
  sway: 'float swayOf(float kind, vec3 X) { return 0.; }', fade: 'vec2 fadeOf(float kind) { return kind == 7. ? vec2(.5, .9) : kind > 9.5 && kind < 13.5 ? vec2(.16, .42) : vec2(.24, .54); }',
  tone: at.land + `vec3 tone(vec3 X) {
    vec3 v = X - uP; float d = length(v); vec3 c = onBridge(X.xz) && uP.y > -1.2 ? vec3(.47, .39, .27) : vec3(.48, .40, .27); if (wet(X.xz) > 0. && !(onBridge(X.xz) && uP.y > -1.2)) { vec3 r = v / d; c = mix(skyAt(normalize(vec3(r.x, max(-r.y, .02) + .05, r.z))), vec3(.60, .54, .39), mix(.62, .3, smoothstep(6., 90., d)) * (1. - .8 * uOpen)) * 1.05; }
    return mix(c, skyAt(normalize(vec3(v.x, .06 * d * (1. - .8 * smoothstep(100., 240., d)), v.z))), max(.85 * (1. - exp(-d / 130.)), smoothstep(110., 235., d)));
  }`,
  background: (D, def, sh) => { const [v, f] = sh.background(D, def); return [v, patch(f, ['uniform sampler2D uPaint, uSky, uGround, uExtra;', 'uniform sampler2D uPaint, uSky, uGround, uExtra4; uniform float uOpen; uniform vec4 uSun;'],
    ['return textureLod(uSky, vec2(a.x, clamp(a.y, .004, .99) * .5), 0.).rgb;', 'a.y = clamp(a.y, .004, .985) * .5; vec3 c = textureLod(uSky, a, 0.).rgb; if (uOpen > 0.) { float q = dot(normalize(d.xz + 1e-5), uSun.xz); c = mix(c, textureLod(uExtra4, a, 0.).rgb, smoothstep(0., 1., uOpen * 2.7 - (1. - q) * .85) * mix(.72, 1., .5 + .5 * q)); } return c;'])]; },
  lay: at.land + `
  const float TX = ${TX};
  void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    float X = xz.x - TX * xz.y; bool foot = onBridge(xz), up = uP.y > -1.2; vec3 along = normalize(vec3(TX, 0., 1.)); s.own = .85; s.tint = .88;
    if (foot && up && h.z < .74) {                                       // ---- the railway: long drags down the line, sleepers under them, two rails, the shadow of the far wall
      if (X < 2.4 || X > 8.1) { s.g = 0.; return; }
      float shade = smoothstep(6.4, 8.1, X + (e.y - .5) * 1.4), n = vnoise(vec2(X * 1.4, xz.y * .11)), m = vnoise(vec2(X * .7, xz.y * .3) + 9.);
      vec3 c = mix(mix(vec3(.70, .62, .44), vec3(.56, .51, .42), n), vec3(.44, .32, .19), smoothstep(.42, .75, m) * .8); c = mix(c, vec3(.27, .17, .13), shade * .85) * (.9 + .2 * e.x);
      s.y = -2.18; s.heff = 2.6; s.L *= 2.1; s.thin = .8; s.ax = normalize(along + vec3((k.x - .5) * .22, 0., 0.)); s.grp = c.r > .52 ? G_track_light : c.r > .36 ? G_track_brown : G_wall;
      float r0 = abs(X - 5.45), r1 = abs(X - 7.72), r = min(r0, r1);
      if (r < .5 && k.z < .4 && d < 90.) { s.xz.x += (r0 < r1 ? 5.45 : 7.72) - X + (e.y - .5) * .05; bool glint = e.x < .38; c = glint ? vec3(.86, .80, .66) : vec3(.20, .14, .12); s.grp = glint ? G_track_light : G_wall; s.L *= .9; s.thin = glint ? .16 : .30; s.ax = along; s.bias = glint ? .16 : .12; s.y += .05; s.heff *= 1.2; }
      else if (X > 4.75 && k.z > .8 && d < 45.) { float zz = floor(xz.y / .82 + .5) * .82; s.xz = vec2(6.58 + TX * zz + (k.x - .5) * .5, zz + (e.y - .5) * .1); s.ax = normalize(vec3(1., 0., -TX)); s.L = 1.5 + k.y; s.thin = .5; c = mix(vec3(.33, .23, .15), vec3(.22, .15, .11), shade); s.grp = G_track_brown; s.bias = .05; s.g *= .85; }
      s.rgb = c; return;
    }
    if (foot && up) s.y = lowland(xz);
    float w = wet(xz); vec3 P = vec3(xz.x, s.y, xz.y), v = normalize(P - uP), right = normalize(vec3(uR.x, 0., uR.z));
    if (w > 0.) {                                                        // ---- the river: level drags of whatever stands above it
      float up2 = smoothstep(3., 12., uP.y + 11.6), wob = (k.x - .5) * mix(.2, .1, up2); vec3 r = normalize(vec3(v.x + wob * .4, max(-v.y, .015) + .03 + abs(wob) * .7, v.z)); vec3 c = skyTo(r); float up1 = r.y / length(r.xz), far = 0.; vec2 dir = normalize(r.xz);
      for (float q = 1.2; q < 130.; q *= 1.75) if (wet(xz + dir * q) < -.3) { far = q; break; }
      vec2 B = xz + dir * far; if (far > 0.) { float H = far * up1, top = 1.2 + 9. * vnoise(B * .06 + 4.) * smoothstep(-60., -20., B.x) * step(40., B.y); c = mix(c, mix(vec3(.55, .45, .23), vec3(.32, .26, .17), e.y), smoothstep(top, top * .45, H) * .8 * (1. - .75 * uOpen)); }
      float bx = 1.5 - (xz.x - TX * xz.y), bt = bx / (dir.x - TX * dir.y); if (bt > 0. && bt < 160. && uP.y < 0.) { float H = bt * up1, bz = xz.y + dir.y * bt; if (bz > -22. && bz < 60. && H < 11.1) { float pz = min(abs(bz - 4.2), abs(bz - 33.7)); float pier = 1. - smoothstep(2., 4., pz); c = mix(c, vec3(.37, .24, .16), max(pier, smoothstep(7.4, 8.6, H)) * .78); } }
      c = mix(c, vec3(.60, .54, .39), mix(.62, .3, smoothstep(6., 90., d)) * (1. - .8 * uOpen)) * (.95 + .10 * e.x); vec2 q = vec2(dot(xz, right.xz), dot(xz, vec2(-right.z, right.x))); float blue = vnoise(vec2(q.x * .05, q.y * .45) + vec2(uTime * .02, 2.));
      float deep = vnoise(vec2(q.x * .035 + 5., q.y * .22 - uTime * .015)), gold = vnoise(vec2(q.x * .11 + 9., q.y * .30)); c = mix(c, vec3(.43, .37, .24), smoothstep(.45, .85, deep) * .5 * (1. - .75 * uOpen)); c = mix(c, vec3(.80, .69, .42), smoothstep(.62, .85, gold) * .5 * (1. - uOpen)); c = mix(c, vec3(.50, .52, .58), smoothstep(.60, .82, blue) * .5 * (1. - .7 * uOpen)); c *= mix(vec3(1.), vec3(.80, .73, .62), uOpen); if (e.z > .965 && w > 1.) c = mix(c, vec3(1., .95, .80), .7);
      if (uOpen > 0.) { float az = atan(v.x, v.z) + 1.30 + .12 * (e.x - .5), lane = exp(-az * az * 11.), q1 = exp(-az * az * 1.6); c = mix(c, mix(vec3(.42, .43, .46), mix(vec3(.60, .47, .30), vec3(.86, .55, .22), lane * (.55 + .45 * k.y)), q1), uOpen * (.34 + .34 * lane) * (.6 + .5 * k.z)); }      // the low sun lays a lane of gold on the near water
      vec3 J = P - vec3(${VIEW[0]}., 0., ${VIEW[1]}); float ahead = dot(J, uSun.xyz), aside = dot(J, vec3(uSun.z, 0., -uSun.x));       // where the Temeraire's own water lies, this water makes room
      if (uOpen > 0. && ahead > 10.) s.g *= 1. - smoothstep(.25, .6, uOpen - .4 * e.x) * (1. - smoothstep(0., .14, abs(aside) / ahead + .1 * e.y - (aside > 0. ? .80 : .62))) * step(e.z, .93);
      float ph = fract(uTime * mix(.05, .12, k.x) * uCalm + k.y); s.xz += right.xz * (ph - .5) * 1.6 * smoothstep(0., 2., w); if (h.z < .5) s.g *= smoothstep(0., .2, ph) * (1. - smoothstep(.8, 1., ph));
      float l = dot(c, vec3(.3, .55, .15)); s.grp = c.b > c.r * .96 ? G_water_blue : l > .56 ? (c.r - c.b > .22 ? G_water_gold : G_water_light) : l > .40 ? G_water_gold : G_water_dark;
      s.ax = normalize(right + vec3(right.z, 0., -right.x) * (k.z - .5) * .16); s.L *= 2.7 + 1.4 * up2; s.thin = 1. + .35 * up2; s.heff = 3. + up2; s.y += .01 + .012 * h.z; s.rgb = c; s.shade = 1.02; return;
    }
    float bank = -w, bnk = s.y - lowland(xz), n = vnoise(xz * .09 + 3.), m = vnoise(xz * .4 + 11.);    // ---- the banks: scumbled gold, olive and brown, the towpath pale along the water
    vec3 c = mix(mix(vec3(.66, .56, .36), vec3(.50, .41, .26), smoothstep(.3, .7, n)), vec3(.37, .27, .18), smoothstep(.45, .85, m) * .8); c = mix(c, vec3(.74, .62, .43), smoothstep(14., 50., xz.x) * smoothstep(.35, .7, vnoise(xz * .035)) * .75); c = mix(c, vec3(.33, .25, .16), smoothstep(.3, 2.5, bnk) * .55);
    s.L *= 1.6; s.heff = 2.4; s.thin = 1.1; s.ax = normalize(right + vec3(0., .25, 0.) + vec3((k.x - .5) * 1.1, 0., (k.z - .5) * 1.1));
    float path = xz.y < 33. && xz.x > -29. && xz.x < 46. ? 1. - smoothstep(.7, 1.25, abs(bank - 2.6) + (e.y - .5) * .5) : 0.; if (xz.y > 60. && X < 4.) path = 1. - smoothstep(.6, 1.2, abs(xz.y - 65. + X * .35) + (e.y - .5) * .5) * step(-13., X);
    if (path > .5) { c = mix(vec3(.72, .64, .46), vec3(.56, .47, .33), m) * (.92 + .16 * e.x); s.grp = e.x < .7 ? G_track_light : G_track_brown; s.ax = normalize(vec3(right.x, 0., right.z) + vec3(k.x - .5, 0., k.z - .5) * .5); s.L *= 1.1; s.y += .02; s.rgb = c; return; }
    if (abs(X - 5.3) < 4.2 && bnk > 6.) { c = mix(vec3(.62, .54, .39), vec3(.36, .26, .17), smoothstep(.35, .7, m)); s.ax = along; s.L *= 1.4; s.grp = G_track_brown; float r = min(abs(X - 5.45), abs(X - 7.72)); if (r < .5 && k.z < .4) { s.xz.x += (abs(X - 5.45) < abs(X - 7.72) ? 5.45 : 7.72) - X; s.thin = .3; s.bias = .12; c = e.x < .4 ? vec3(.84, .78, .64) : vec3(.2, .14, .12); } s.rgb = c; s.y += .03; return; }
    float reed = 1. - smoothstep(.4, 1.6, bank), tall = step(mix(.93, .30, reed) - .22 * smoothstep(.45, .75, vnoise(xz * .33 + 5.)), h.z) * (1. - smoothstep(26., 60., d)); s.grp = m > .62 ? G_tree_dark : n < .5 ? G_field : G_bank; if (xz.x > 30. && n > .45) s.grp = e.x < .5 ? G_field_rose : G_field;
    if (tall > .5) { s.flat_ = false; s.phi = .28 + (k.x - .5) * 1.3; s.L *= .62 + .42 * reed * (.6 + .8 * k.z); s.thin = mix(.62, .34, reed); s.y += .10 + .34 * reed * k.y; s.sway = 1. + reed; s.grp = e.y < .55 ? G_tree_gold : G_tree_dark; c = e.y < .55 ? mix(c, vec3(.76, .64, .38), .38) : c * .80; }
    s.rgb = c * (.9 + .2 * e.x);
  }`,

  async setup(w) {
    S0 = null; low = false; const px = await w.pixels('sky'), dusk = await w.pixels('dusk'), s = w.state; s.weather = new Weather(w.scene, px, dusk); await breathe(1); s.sunset = await new Sunset().read(await w.pixels('temRows')); this.reset(w); await breathe(1);
    // the train: strokes of its own, drawn wherever the train is
    const b = new Brush(w.scene.atlas, { seed: 5 }); for (const _ of buildTrain(b)) await breathe(); s.trainData = b.data; await breathe(1); const m = new Brush(w.scene.atlas, { seed: 9 }); s.movers = buildMovers(m); s.moverBase = m.data; s.moverData = m.data; await breathe(1);
    // the train as Turner painted it
    const e = w.files.engineRows, c = s.cutout = new Float32Array(e.rows.length * 8); e.rows.forEach(([x, y, a, l, wd, z, k], i) => c.set([x, y, a, l, wd, z, 16, k], i * 8)); s.box = e.box;
    w.spriteData = new Float32Array(12);
    // veils, steam and rain are half transparent, so they go on last, over everything the engine draws
    if (!w.rainy) { w.rainy = true; const base = w.draw; w.draw = function (V) { base.call(this, V); drawAir(this, V); }; }
  },
  solids: (b, w) => buildLand(b, w),
  sky: { keep: [330, 130], layers: [[5200, 1.9], [13000, 1.25]], size: 1.15, pull: .8, jitter: .4 }, skyFollow: [6, 40],
  programs: (D, def, sh, R) => ({ ...soften(sh, D, def, R), cutout: cutout(sh, D, def), veil: veilShader(sh, D), rain: rainShader(sh, D, air), sunset: Sunset.shader(sh, D, air) }),
  async build(w, { gl, UNIT, texture, buffer, unpack, addTexture }) {
    const s = w.state, T = async (k, unit, o) => { const i = await unpack(w.files[k]); addTexture(unit, await textureInSteps(i, o)); i.close?.(); await breathe(1); };
    await T('veils', UNIT.uExtra); await T('engine', UNIT.uExtra2); await T('tem', UNIT.uExtra3); await T('dusk', UNIT.uExtra4, { mips: false, wrapX: gl.REPEAT });
    await breathe(1); w.B.train = buffer(s.trainData, [4, 4, 4, 4], true); w.B.movers = buffer(s.moverData, [4, 4, 4, 4], true, gl.DYNAMIC_DRAW); w.B.cutout = buffer(s.cutout, [4, 4], true); w.B.veil = buffer(new Float32Array(MOST * 12), [4, 4, 4], true, gl.DYNAMIC_DRAW); await breathe(1); w.B.sunset = buffer(s.sunset.data, [4, 4], true); await breathe(1);
    w.P.heaven = w.P.sky; w.B.heaven = w.B.sky; delete w.P.sky;                 // the storm is not laid by the engine but in drawAir, as half-transparent sweeps
    if (w.thumb) w.tex.unshift([UNIT.uImg, makeTexture(w.thumb)]);                    // painting.jpg has lost its train and its boat, so the closed picture in the hall is the untouched one
  },
  uniforms(u, w, V, gl) {
    const s = w.state; if (u.uOpen) gl.uniform1f(u.uOpen, V.mode ? s.open : 0); if (u.uSun) gl.uniform4f(u.uSun, ...SUN, 0); if (u.uFlash) gl.uniform1f(u.uFlash, V.mode ? s.flash : 0); if (u.uMove) gl.uniform3f(u.uMove, 0, 0, 0); 
    if (u.uFire) gl.uniform4f(u.uFire, MID + TX * (HOME + s.dz - 1.2), RAIL + 1.5, HOME + s.dz - 1.2, s.phase === 'home' ? 0 : s.fire);
  },
  draw(w, V, gl) {
    const s = w.state, inst = (b) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); };
    if (V.t > .3) {
      if (s.phase !== 'gone' && s.paint < 1) { const u = w.use(w.P.train, V); gl.uniform3f(u.uMove, TX * s.dz, 0, s.dz); gl.uniform1f(u.uFull, 40); gl.uniform1f(u.uLaid, 1 - s.paint); inst(w.B.train); }
      const u = w.use(w.P.solids, V); gl.uniform1f(u.uFull, 60); gl.bindBuffer(gl.ARRAY_BUFFER, w.B.movers.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.moverData); inst(w.B.movers);
    }
    if (s.first && s.phase !== 'gone' && s.paint > .01) { const u = w.use(w.P.cutout, V); gl.uniform1f(u.uShow, s.paint); gl.uniform3f(u.uMove, TX * s.dz, 0, s.dz); gl.uniform4fv(u.uBox, s.box); inst(w.B.cutout); }
  },

  reset(w) { const s = w.state; Object.assign(s, { phase: 'home', dz: 0, v: 0, first: true, paint: 1, inside: 0, away: 9, gone: 0, passed: 0, fire: 0, flash: 0, open: 0, waited: 0, since: 0, hare: { x: 0, z: 17, home: true }, t: 0 }); if (s.weather) s.weather.puffs = []; low = false; shake = 0; S0 = null; },
  enter() { low = false; },                                              // over the frame you come onto the bridge, whatever was last time
  walk(x, z, S, w) {
    S0 = S; const s = w.state; if (S.z < at.ZC - .01 && z < at.ZC - .01 && S.world !== w) return [x, z];
    const near = s.phase === 'run' && HOME + s.dz < S.z + 70 && HOME + s.dz + LENGTH > S.z - 6, inn = [Math.max(-71, Math.min(87, S.x)), S.z];
    if (S.z > at.Z1 || S.z < at.Z0) low = at.ground(S.x, S.z) < -6; else if (S.x > at.STAIR.x0 && S.x < at.STAIR.x1) { if (S.z > 27.4) low = true; else if (S.z > 26.5) low = false; }
    const here = at.level(S.x, S.z, low), ok = (a, b) => { const lo = b > at.Z1 || b < at.Z0 ? at.ground(a, b) < -6 : onEdge(a, b, low); return at.allowed(a, b, lo, near) && Math.abs(at.level(a, b, lo) - here) < 1.25 * Math.hypot(a - S.x, b - S.z) + .4; };
    if (!ok(S.x, S.z)) return [x, z].every(Number.isFinite) && at.allowed(x, z, low, near) ? [x, z] : home(S, x, z, low, near);       // put down somewhere odd: never hold them there
    if (ok(x, z)) return [x, z]; if (ok(x, S.z)) return [x, S.z]; if (ok(S.x, z)) return [S.x, z]; const L = Math.hypot(x - S.x, z - S.z), a = Math.atan2(z - S.z, x - S.x); for (const t of [.5, -.5, 1, -1]) { const p = [S.x + Math.cos(a + t) * L * .7, S.z + Math.sin(a + t) * L * .7]; if (ok(...p)) return p; } return inn;
  },
  step(w, dt, me, calm) {
    const s = w.state, wx = s.weather; s.t += dt; if (S0 && me) low = low; s.sound = sound;
    if (me) { s.inside += dt; s.away = 0; } else { s.away += dt; if (s.away > 1 && s.phase !== 'home' && s.inside) this.reset(w); }
    // ---- the train
    if (s.phase === 'home' && me && s.inside > .5) { s.phase = 'run'; s.v = 0; }
    if (s.phase === 'run') {
      const top = s.first ? 9.5 : 11.5; s.v = Math.min(top, s.v + dt * (s.first ? 3.4 : 9)); s.dz -= s.v * dt; const nose = HOME + s.dz; s.fire = (s.first ? ease(0, 6, -s.dz) : 1) * (.8 + .2 * Math.sin(s.t * 13) * Math.sin(s.t * 7.3));
      s.emit = (s.emit || 0) + s.v * dt; while (s.emit > .85) { s.emit -= .85; const z = nose + .6, x = MID + TX * z, j = () => Math.random() - .5; if (z > -70 && z < 280) { const soot = Math.random() < .5 ? .55 + .4 * Math.random() : 0; wx.puff([x + j() * .2, RAIL + 4.8, z + j() * .5], [j() * 1.2 - .5, (soot ? 4.6 : 3.6) + 1.6 * j(), -s.v * .55], 1.15 + .5 * Math.random(), 7 + 2.5 * Math.random(), soot ? .5 : 1, 1.6, soot); if (Math.random() < .3) wx.puff([x + (Math.random() < .5 ? -1.5 : 1.5), RAIL + .6, z + 1], [j() * 2 - 1.2, .8, -s.v * .5], .8, 2.6, .35); if (Math.random() < .34) wx.puff([x - 1.2, RAIL + 2.6 + j(), z + 4], [-.8 + j(), 1.1 + j(), -s.v * .3], 1.3, 8 + 3 * Math.random(), .25); } }
      if (nose + LENGTH < -75) { s.phase = 'gone'; s.gone = 0; s.passed++; s.first = false; }
    } else { s.fire = 0; if (s.phase === 'gone') { s.gone += dt; if (s.gone > 26) { s.phase = 'run'; s.dz = 215; s.v = 11; } } }
    // Turner's own engine rolls first; it is relaid, stroke by stroke, as a thing with sides when it comes near, or when you walk round it
    if (s.first) { const nose = HOME + s.dz, off = me ? Math.hypot(me.x, me.z) / Math.max(nose, 1) : 0; s.paint = Math.min(ease(9, 19, me ? nose - me.z : 30), 1 - ease(.3, .62, off - .12)); if (!me && s.phase === 'home') s.paint = 1; } else s.paint = 0;
    wx.step(dt * calm);
    // ---- gold and white, and a trembling underfoot
    const nose = HOME + s.dz, run = s.phase === 'run'; let hit = 0, tremble = 0; if (me && run) { const lat = Math.abs(me.x - TX * me.z - MID), along = me.z - nose; hit = Math.min(1, 1.35 * Math.exp(-(((along - 6) / 9) ** 2)) * (1 - ease(6, 24, lat))); tremble = (1 - ease(6, 26, lat)) * ease(-30, -2, along) * (1 - ease(LENGTH - 5, LENGTH + 25, along)); }
    s.flash += (hit - s.flash) * (1 - Math.exp(-dt * (hit > s.flash ? 4 : .75))); shake = calm * tremble * .016 * (Math.sin(s.t * 31) + .7 * Math.sin(s.t * 47 + 1));
    const loud = me && run ? Math.exp(-Math.abs(me.z - nose - 14) / 34) * (1 - ease(10, 70, Math.abs(me.x - MID))) : 0; sound.wind = .5 + 2.2 * loud; sound.leaves = 1.6 * loud; sound.rain = .85 * (1 - .92 * s.open); sound.water = me && me.y < -6 ? 1 : .4;
    // ---- wait on the bank, after it has passed, and the storm opens
    const bank = me && me.y < -7.5 && me.z < 34.5 && me.x < 0, spot = me ? Math.hypot(me.x - VIEW[0], me.z - VIEW[1]) : 99; if (bank && (s.passed || (run && nose < me.z - 30))) s.waited = Math.min(10, s.waited + dt * (spot < 14 ? 1 : .35)); else if (!bank) s.waited = Math.max(0, s.waited - dt);
    const want = s.waited > 3 ? 1 : 0; s.open = clamp(s.open + dt * (want ? 1 / 15 : bank ? 0 : -1 / 12), 0, 1); s.sunset.step(dt, s);
    s.movers(s, w, me, dt, calm);
    const [bx, by, bw, bh] = w.scene.boat, z = 14 * w.D.F / (by - w.D.HOR), k = Math.min(1, s.inside / 8), f = w.D.F, sx = bw / f * z, sy = bh / f * z; w.spriteData.set([(bx - 800) / f * z + k * (1.5 * Math.sin(s.t * .05)), (s.far ? -300 : WATER + sy / 2) + k * .05 * Math.sin(s.t * 1.1), z, 0, sx, sy, k * .04 * Math.sin(s.t * .8), 1, ...w.scene.sprites[0].uv]); w.updateSprites();
  },
  tour: [[0, .9, -6.2, -.075, -.02], [4, .1, -2.2, -.01, -.01], [7, 0, 0, 0, 0], [9, 0, 0, 0, 0], [12.5, .5, 5.6, .1, -.04], [15.5, 1.6, 7.2, .2, -.08], [19, 1.9, 7.4, .5, -.1], [22, 1.8, 7.5, 1.5, -.12], [25, 1.2, 7.4, 2.8, -.04], [29, -.1, 7.8, 5.6, -.1], [33, -.15, 12, 6.1, -.16], [41, -.15, 24.5, 5.9, -.06], [44, -.3, 28, 5.4, -.02], [46.5, -3, 27.6, 4.95, 0], [52, -12, 25.6, 4.75, .02], [57.5, -22, 21.6, 4.85, .02], [61, -27.6, 21.4, 4.9, .02], [64, -28, 26, 4.75, .03], [67.5, -28, 32.2, 4.6, .04], [78, -28, 32.4, 4.54, .05]],
};
const onEdge = (x, z, lo) => (x > at.STAIR.x0 && x < at.STAIR.x1 && z > 26.5 && z < 28.2 ? z > 27.4 : lo);
// Back to the nearest place where one can stand.
function home(S, x, z, lo, near) { for (let r = .3; r < 14; r += .35) for (let a = 0; a < 6.28; a += .5) { const p = [S.x + Math.cos(a) * r, S.z + Math.sin(a) * r], l = p[1] > at.Z1 || p[1] < at.Z0 ? at.ground(...p) < -6 : lo; if (at.allowed(...p, l, near)) { const k = Math.min(1, .3 / r); return [mix(S.x, p[0], k), mix(S.z, p[1], k)]; } } return [x, z]; }

function drawAir(w, V) {
  const s = w.state, { gl } = drawAir, inside = V.mode === 1; if (V.t < .6 || !w.P.veil) return;
  const air = inside ? 1 : ease(.3, 3.1, V.pos[2] / w.D.K);              // from his spot to the frame the weather comes up, so that stepping over changes nothing
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
  if (w.P.heaven && V.t > .6) { const u = w.use(w.P.heaven, V); gl.uniform1f(u.uSoft, .9); gl.bindVertexArray(w.B.heaven.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.heaven.n); }
  if (inside && s.open > .001) { const u = w.use(w.P.sunset, V); s.sunset.uniforms(u, gl, s); gl.bindVertexArray(w.B.sunset.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.sunset.n); }
  if (V.t > .6) {                                                       // the second coat
    let u = w.use(w.P.ground, V); const M = quality.cells; gl.bindVertexArray(emptyArray()); gl.uniform1i(u.uN, 2 * M + 2); gl.uniform1f(u.uCov, quality.cover * .42); gl.uniform1f(u.uSoft, .5);
    for (let l = 0, R = 1.6; l < 9; l++, R *= 2) { gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uCell, R / M); gl.uniform1f(u.uR0, R / 2); gl.uniform1f(u.uR1, R); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (2 * M + 2) ** 2); }
    u = w.use(w.P.solids, V); gl.uniform1f(u.uFull, 14); gl.uniform1f(u.uSoft, .42); gl.bindVertexArray(w.B.solids.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.solids.n);
    if (s.phase !== 'gone' && s.paint < 1) { u = w.use(w.P.train, V); gl.uniform3f(u.uMove, TX * s.dz, 0, s.dz); gl.uniform1f(u.uFull, 20); gl.uniform1f(u.uLaid, 1 - s.paint); gl.uniform1f(u.uSoft, .4); gl.bindVertexArray(w.B.train.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.B.train.n); }
    for (const k of ['ground', 'solids', 'train']) { gl.useProgram(w.P[k].p); gl.uniform1f(w.P[k].u.uSoft, 0); }
  }
  const n = s.weather.gather(V, w.time, { flash: s.flash, open: s.open, sun: SUNWARD, air, height: (x, z) => at.ground(x, z), fire: s.phase === 'run' ? [MID + TX * (HOME + s.dz), RAIL + 1.7, HOME + s.dz, s.fire] : null });
  if (n) { w.use(w.P.veil, V); gl.bindVertexArray(w.B.veil.a); gl.bindBuffer(gl.ARRAY_BUFFER, w.B.veil.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.weather.data, 0, n * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  if (s.open < .97) { w.use(w.P.rain, V); gl.bindVertexArray(w.B.veil.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(720 * (1 - .9 * s.open))); }
  gl.disable(gl.BLEND); gl.depthMask(true);
}
import { gl } from '../../engine/gl.js'; import { emptyArray } from '../../engine/world.js'; drawAir.gl = gl;

// ---------- small lives: the hare, the dancers on the far bank, the ploughman ----------
function buildMovers(b) {
  const r = b.rnd, parts = [], add = (name, fn) => { const a = b.out.length / 16; fn((p, d, L, rgb, groups, W = 0) => b.stroke(p, d, L, { W, rgb, groups, hidden: false, pull: .92 })); parts.push({ name, a, z: b.out.length / 16 }); };
  const fur = [104, 74, 48], lit = [158, 120, 78], dusk = [44, 30, 24], mix = (a, b, t) => a + (b - a) * t;
  add('hare', (s) => {                                                  // f forward (z), u up (y), metres
    const g = ['bank', 'track_brown'], back = (f) => .27 + .07 * Math.cos((f + .12) * 7);
    for (let i = 0; i < 34; i++) { const f = -.27 + .52 * r(), t = r(), u = mix(.15, back(f), t); s([(r() - .5) * .14 * (1.2 - t), u, f], [(r() - .5) * .3, .25 - .9 * f * (r() < .7), 1], .17 + .12 * r(), t > .7 ? (r() < .6 ? lit : fur) : t < .14 && r() < .5 ? [176, 150, 114] : r() < .3 ? [78, 54, 38] : fur, g, .095); }
    for (let i = 0; i < 9; i++) s([(r() - .5) * .05, .33 + .05 * r(), .27 + .13 * r()], [0, .1 - .3 * r(), 1], .14, i % 3 ? fur : lit, g, .08); for (let i = 0; i < 7; i++) s([(r() - .5) * .07, .27 + .013 * i, .17 + .02 * i], [0, .7, 1], .17, i % 3 ? fur : lit, g, .085); s([.03, .37, .36], [0, 0, 1], .035, [24, 18, 16], ['face'], .03);
    for (const x of [-.035, .03]) { s([x, .46, .2], [x, .62, -.75], .25, fur, g, .05); s([x, .535, .11], [x, .62, -.75], .07, dusk, ['face'], .045); } for (let i = 0; i < 3; i++) s([(r() - .5) * .03, .28 + .03 * i, -.3], [0, 1, -.5], .09, [236, 226, 204], ['track_light'], .05);
    for (const [x, f] of [[-.05, .17], [.05, .19], [-.06, -.16], [.06, -.14]]) s([x, .1, f], [0, 1, .2], .22, fur, g, .042);
  });
  const dress = [[226, 206, 184], [214, 170, 150], [232, 220, 196], [200, 150, 130], [220, 200, 150], [186, 170, 176], [224, 190, 170]];
  for (let i = 0; i < 7; i++) add('dancer' + i, (s) => { for (let j = 0; j < 11; j++) { const f = (j % 6 - 2.5) / 2.5, k = j < 6 ? .62 : .82, tone = .84 + .2 * r(); s([f * (j < 6 ? .21 : .13), k, (r() - .5) * .3], [f * -.42, 1, 0], j < 6 ? .84 : .5, dress[i].map((v) => v * tone), ['sky_light', 'field_rose'], .13); }                   // a skirt that swings out, a bodice, a head with its hair, and arms held up to the next one's
    for (let j = 0; j < 4; j++) s([(j - 1.5) * .06, 1.2, .02 * j], [(j - 1.5) * .12, 1, 0], .42, dress[i], ['sky_light', 'field_rose'], .1); s([0, 1.5, 0], [.1, 1, 0], .2, [206, 160, 126], ['field_rose'], .13); for (const f of [-1, 0, 1]) s([f * .05, 1.59 - .03 * f * f, -.02], [1, f * -.7, 0], .15, [92, 64, 44], ['bank'], .07);
    for (const x of [-1, 1]) { s([x * .2, 1.38, 0], [x, .28, 0], .28, [214, 176, 146], ['field_rose'], .07); s([x * .4, 1.52, 0], [x, .85, 0], .3, [206, 164, 134], ['field_rose'], .06); } });
  add('plough', (s) => {
    for (const x0 of [0, 2.1]) { for (let i = 0; i < 12; i++) s([x0 + (r() - .5) * 1.4, 1.15 + (r() - .5) * .4, (r() - .5) * .3], [1, (r() - .5) * .3, 0], .7, i % 3 ? [86, 58, 42] : [120, 88, 62], ['face', 'bank'], .3); for (const k of [-.6, -.45, .5, .65]) s([x0 + k, .5, 0], [.12, 1, 0], .95, [70, 48, 36], ['face'], .14); for (let i = 0; i < 3; i++) s([x0 + .95 + .1 * i, 1.5 + .12 * i, 0], [.7, 1, 0], .5, [86, 58, 42], ['face'], .2); }
    for (let i = 0; i < 6; i++) s([-2.4 + (r() - .5) * .2, .3 + 1.1 * r(), 0], [.1, 1, 0], .55, i % 2 ? [196, 176, 140] : [70, 62, 60], ['bank', 'face'], .22); s([-2.35, 1.62, 0], [.3, 1, 0], .22, [190, 140, 110], ['field_rose'], .18); s([-1.6, .7, 0], [1, -.2, 0], 1.5, [70, 52, 40], ['face'], .08);
  });
  add('boat', (s) => {                                                  // a punt with two people fishing in the rain; a: along it
    for (let i = 0; i < 44; i++) { const a = (r() * 2 - 1) * 2.5, e = Math.abs(a) / 2.5; s([a, .16 + .34 * r() + .3 * e ** 3, (r() < .5 ? -1 : 1) * .55 * (1 - e ** 3)], [1, .5 * e * e * Math.sign(a), 0], .9 + .4 * r(), r() < .3 ? [196, 168, 110] : r() < .5 ? [92, 72, 48] : [134, 108, 66], ['bank', 'track_brown'], .16); }
    for (const [x, coat] of [[-.7, [66, 58, 50]], [.9, [150, 130, 96]]]) { for (let i = 0; i < 8; i++) s([x + (r() - .5) * .3, .6 + .7 * r(), (r() - .5) * .2], [(r() - .5) * .5, 1, 0], .5, i % 3 ? coat : [104, 84, 60], ['face', 'bank'], .2); s([x, 1.5, 0], [.2, 1, 0], .24, [196, 150, 118], ['field_rose'], .18); s([x, 1.63, 0], [1, .1, 0], .36, [58, 46, 38], ['face'], .1); } s([2.1, 1.75, 0], [1, .42, 0], 2.8, [96, 74, 50], ['bank'], .05);
  });
  const REST = [[-21.5, 20.5], [-15, 12], [-9.5, 16.5], [-24, 12.5]];
  return (s, w, me, dt, calm) => {
    const base = s.moverBase, out = s.moverData, put = (name, x, y, z, yaw, { pitch = 0, lift = 0, size = 1, hide = false, bend = null } = {}) => {
      const p = parts.find((q) => q.name === name), c = Math.cos(yaw), n = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      for (let i = p.a; i < p.z; i++) { const o = i * 16; let [a, u, f] = [base[o], base[o + 1], base[o + 2]], [da, du, df] = [base[o + 4], base[o + 5], base[o + 6]]; if (bend) [a, u, f, da, du, df] = bend(i - p.a, a, u, f, da, du, df); const u2 = u * cp + f * sp, f2 = f * cp - u * sp, d2 = du * cp + df * sp, e2 = df * cp - du * sp;
        out[o] = x + (a * c + f2 * n) * size; out[o + 1] = hide ? -300 : y + (u2 + lift) * size; out[o + 2] = z + (f2 * c - a * n) * size; out[o + 4] = da * c + e2 * n; out[o + 5] = d2; out[o + 6] = e2 * c - da * n; out[o + 15] = 0; }
    };
    if (out === base) { s.moverData = base.slice(); return; }
    // the hare: ahead of the engine while it is on the rails; afterwards on the bank, getting its breath back
    const H = s.hare, nose = HOME + s.dz;
    if (H.home) { H.x = MID - .5 + TX * H.z; const run = s.phase === 'run'; H.z = Math.min(H.z, 17) - (run ? Math.max(s.v, ease(0, .8, s.inside) * 5) * dt * (nose - H.z < 13 ? 1.5 : 1.02) : 0); const ph = s.t * 15; put('hare', H.x + (run ? .35 * Math.sin(s.t * 1.7) : 0), RAIL + .16, H.z, Math.PI + TX, { size: 1.5, lift: run ? .12 * Math.max(0, Math.sin(ph)) : 0, pitch: run ? .22 * Math.cos(ph) : 0, bend: run ? gallop(ph) : null }); if (H.z < -40) { H.home = false; H.i = 0; [H.x, H.z] = REST[0]; H.yaw = SUNWARD; H.k = 1; } }
    else {
      const goal = REST[H.i], dx = goal[0] - H.x, dz = goal[1] - H.z, d = Math.hypot(dx, dz), y = () => at.ground(H.x, H.z) + .16; if (me && me.y < -6 && d < .3 && Math.hypot(me.x - H.x, me.z - H.z) < 3.4) H.i = (H.i + 1) % REST.length;
      if (d > .3) { const v = 6.5 * dt; H.x += dx / d * Math.min(v, d); H.z += dz / d * Math.min(v, d); H.yaw = Math.atan2(dx, dz); const ph = s.t * 14; put('hare', H.x, y(), H.z, H.yaw, { size: 1.25, lift: .14 * Math.max(0, Math.sin(ph)), pitch: .22 * Math.cos(ph), bend: gallop(ph) }); } else put('hare', H.x, y(), H.z, H.yaw, { size: 1.25, pitch: .35 + .04 * Math.sin(s.t * 1.3) });
    }
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + s.t * .35 * calm * Math.min(1, s.inside), x = -17 + 2.6 * Math.cos(a), z = 72.5 + 1.7 * Math.sin(a); put('dancer' + i, x, at.ground(x, z), z, -a, { lift: .12 * Math.abs(Math.sin(s.t * 3.2 + i)), pitch: .07 * Math.sin(s.t * 2.1 + i * 2), size: 1.02 }); }
    s.far = !!me && Math.hypot(me.x, me.z) > 11; put('boat', -24.6 + 1.5 * Math.sin(s.t * .05), WATER, 52, .25 + .1 * Math.sin(s.t * .11), { hide: !s.far, pitch: .03 * Math.sin(s.t * .9), lift: .04 * Math.sin(s.t * 1.1) });
    const f = 13 * Math.sin(s.t * .035), x = 59 + f, z = 101; put('plough', x, at.ground(x, z), z, Math.cos(s.t * .035) > 0 ? 0 : Math.PI, {});
  };
}
const gallop = (ph) => (i, a, u, f, da, du, df) => { if (i < 58) return [a, u, f * (1 + .12 * Math.sin(ph)), da, du, df]; const front = f > 0, q = Math.sin(ph + (front ? 0 : 2.4)) * .95; return [a, .19 - .1 * Math.cos(q), f + .16 * Math.sin(q) * (front ? 1 : -1), da, -Math.cos(q), Math.sin(q) * (front ? 1 : -1)]; };
