// Henri Rousseau, Tiger in a Tropical Storm (Surprised!). A way through giant leaves in one wind and one rain, with a tiger who keeps moving on, and glass at the end of it.
import { clamp, mix, ease, random, breathe, UNIT, refill, cards, triangles, glaze, solid } from '../../engine/gl.js';
import { hand, laySky, layStrokes } from '../../engine/world.js';
import { packTint, vec } from '../../engine/brush.js';
import * as L from './leaves.js';
import { plant, house, chunks, pathDist } from './grow.js';
import { pictures } from '../../museum.js';

const [X0, X1, Z0, Z1] = L.BOX, MW = 208, MH = 352;                    // a small plan of the ground: how far from the way through, how far from the pool
const plan = `
vec2 planAt(vec2 xz) { return textureLod(uGround, (xz - vec2(${X0 - 4}., ${Z0 - 4}.)) / vec2(52., 88.), 0.).rg * 8. - 2.; }
bool beyond(vec2 p) { return p.x < ${X0}. || p.x > ${X1}. || p.y < ${Z0}. || p.y > ${Z1}.; }
`;
// Where the tiger turns up: x, z, mirrored, and a spot on the path from which he can be seen
export const LAIRS = [[4.9, 15.6, 1, 1.2, 12], [-7.2, 20.2, 0, -2.2, 20], [-3.6, 29.8, 1, -8, 27], [-14.0, 36.6, 0, -8.2, 31], [-1.4, 35.2, 1, -6.4, 35], [5.4, 40.4, 1, .4, 41.8], [9.4, 49.8, 1, 4.8, 47], [-.4, 51.4, 0, 4.4, 51.6]];
const wallDist = (x, z) => Math.min(x - X0, X1 - x, z - Z0, Z1 - z);

export default {
  ...pictures.jungle,
  files: { ground: null, sprites: 'sprites.webp', leaves: 'leaves.webp', paris: 'paris.webp' },
  terrain: L.TERRAIN, height: L.height, skyish: 0, lift: 0, reach: 90, sky: false,
  sound: { wind: .8, leaves: .9, rain: 1, water: 0 }, light: [.86, .92, .84],
  sway: `float swayOf(float kind, vec3 X) { return kind == 19. || kind == 21. || kind == 22. || kind == 23. || kind == 24. ? .30 : kind == 10. ? .5 : 0.; }`,
  fade: `vec2 fadeOf(float kind) { return kind > 21.5 ? vec2(.22, .5) : kind == 4. ? vec2(.35, .65) : vec2(.40, .74); }`,
  tone: plan + `vec3 tone(vec3 X) {
    vec2 m = planAt(X.xz); if (beyond(X.xz) || (X.z > 57.6 && m.x < .9)) return vec3(.42, .385, .30); if (m.y < -.1) { vec3 r = normalize(X - uP); return skyAt(vec3(r.x, abs(r.y), r.z)) * .55; }
    return mix(vec3(.27, .27, .13), vec3(.13, .16, .08), smoothstep(-.3, 1., m.x));
  }`,
  lay: plan + L.walls + `void lay(vec2 xz, float d, vec3 h, vec3 k, vec3 e, inout Lay s) {
    vec2 m = planAt(xz); float gy = s.y, n = vnoise(xz * .7 + 3.); s.tint = .5;
    float out_ = beyond(xz) ? 1. : smoothstep(57.2, 58.4, xz.y + (e.y - .5) * 1.2) * smoothstep(1.4, .5, m.x + (e.x - .5));
    if (out_ > .5) {                                                   // sand and wet gravel, outside the glass and just inside it
      float w = beyond(xz) ? wallOf(vec3(xz.x, 0., xz.y), uP) : 0.; s.flat_ = true; s.ax = normalize(vec3(1., 0., .3 * (k.x - .5))); s.L *= 1.9; s.thin = .6; s.heff = 2.; s.y = gy + .012; s.grp = G_earth; s.tint = 1.; s.toward = mix(vec3(1.72, 1.62, 1.42), vec3(1.42, 1.38, 1.26), n) * mix(.92, 1.1, k.y); if (w > 11.) { s.grp = G_grass_mid; s.toward = vec3(1.); s.tint = .4; } return;
    }
    if (m.y < -.06) { s.g = 0.; return; }                               // the pool has its own surface
    float way = smoothstep(.35, -.25, m.x + (e.y - .5) * .35), wet = smoothstep(.9, .1, m.y); s.flat_ = false; s.sway = 1.; s.phi = .38 + (e.x - .5) * .7;
    if (way > .5) {                                                    // trodden: earth and flattened pale grass
      s.flat_ = true; s.ax = normalize(vec3(k.x - .5, .10, .7)); s.L *= 1.3; s.heff = 1.7; s.y = gy + .015; s.sway = 0.; s.thin = .42; s.grp = h.z < .22 + .5 * smoothstep(.45, .7, n) ? G_earth : h.z < .72 ? G_grass_mid : G_grass_pale; s.shade = .92;
      if (k.y > .72) { s.flat_ = false; s.y = gy + .07; s.L *= 1.; s.thin = .28; s.phi = (e.x - .5) * 1.2; s.grp = G_grass_pale; s.shade = 1.; }
    } else {                                                           // thin standing blades, darker down among them
      float up = 1. - k.y * k.y; s.heff = 2.1; s.L *= 1.75; s.thin = .30; s.y = gy + max(.34 * up, .05); s.grp = h.z < .42 ? G_grass_dark : h.z < .84 - .3 * n ? G_grass_mid : G_grass_pale; s.shade = mix(.62, 1., up) * mix(1., .75, wet); s.bias = -.1;
      if (m.x > 3.5 && h.z < .3) s.grp = G_dark;
    }
    s.toward = mix(vec3(1.02, 1., .92), vec3(.86, .98, .9), n);
  }`,

  async setup(w) {
    const { D } = w, s = w.state, box = w.scene.tiger.box, z = w.scene.tiger.z;
    w.mySky = await w.makeSky({ groups: ['sky'], layers: [[7000, 2.2], [20000, 1.5]], keep: [900, 0], low: -.06, jitter: .24 }); await this.calmSky(w);
    const G = await plant(w, LAIRS); await breathe(); w.beds = await chunks(G.out); s.trunks = G.trunks; s.count = G.out.length; await breathe(); const H = house(w); w.iron = (await chunks(H.leafy, 1000))[0]; w.city = (await chunks(H.paris, 1000))[0];
    s.homeAt = { x: ((box[0] + box[2]) / 2 - 800) / D.F * z, z, y: D.EYE + (D.HOR - box[3]) / D.F * z, w: (box[2] - box[0]) / D.F * z, h: (box[3] - box[1]) / D.F * z };
    const px = new Uint8ClampedArray(MW * MH * 4), code = (v) => clamp((v + 2) / 8, 0, 1) * 255; for (let j = 0; j < MH; j++) { if (!(j & 3)) await breathe(); for (let i = 0; i < MW; i++) { const x = X0 - 4 + (i + .5) / MW * 52, zz = Z0 - 4 + (j + .5) / MH * 88; px.set([code(pathDist(x, zz)), code(L.poolDist(x, zz)), 0, 255], (j * MW + i) * 4); } } w.plan = new ImageData(px, MW, MH);
    this.reset(w);
  },
  // his sky is one even wash: every stroke brought to the colour it stands for
  async calmSky(w) {
    const { w: W, h, d } = await w.pixels('sky'), at = w.scene.atlas.strokes, r = random(12), a = w.mySky, half = h / 2;
    for (let i = 0; i < a.length; i += 9) { if (!(i % 9216)) await breathe(); const el = Math.asin(a[i + 1]), az = Math.atan2(a[i], a[i + 2]), q = ((clamp(((90 - el * 57.2958) / 96 * half) | 0, 0, half - 1)) * W + Math.min(W - 1, ((az / 6.28319 + .5) * W) | 0)) * 4, t = at[a[i + 6]], k = 1 + (r() - .5) * .13; a[i + 8] = packTint(...[0, 1, 2].map((c) => clamp(d[q + c] * k / Math.max(t[4 + c], 12), .39, 1.9))); }
  },
  reset(w) { const s = w.state; Object.assign(s, { wake: [[0, -9], [0, -9], [0, -9]], cat: { at: -1, up: 1, face: 0, dx: 0, mode: 'sit', t: 0 }, shake: [0, 0, 1, 0], storm: { is: 'calm', until: 11 }, r: random(4), hush: 0 }); },

  programs: (D, def, sh) => { const common = sh.common(D, def.terrain), plain = sh.common(D); return { leaves: L.ribbons(common), tiger: L.tiger(common), rain: L.rain(common, plain), water: L.water(common), glass: L.glass(common), bolt: L.bolt(plain), veil: L.veil, storm: sh.skyStrokes(D, def) }; },
  async build(w, { gl, texture, buffer, addTexture, hang }) {
    const table = ({ size: [W, H] }, cells) => texture(new Float32Array(cells.flatMap(([x, y, cw, ch]) => [x / W, y / H, cw / W, ch / H])), { data: [cells.length, 1] }), most = hand ? 2048 : 0, { B, scene: { leaves, paris } } = w, lay = (rows) => buffer(rows.d, [4, 4, 4, 4, 4], true);
    await hang('uExtra', 'leaves', { most }); addTexture(UNIT.uExtra2, table(leaves, [...leaves.cells, ...leaves.cells.map(([x, y, cw, ch]) => [x + cw, y, -cw, ch])])); await hang('uExtra3', 'paris', { most }); addTexture(UNIT.uExtra4, table(paris, Object.values(paris.cells))); addTexture(UNIT.uGround, texture(w.plan, { mips: false }));
    if (w.thumb) w.tex.unshift([UNIT.uImg, texture(w.thumb)]);          // from across the hall: the painting as it is, tiger and all
    w.beds.forEach((c, i) => { B['bed' + i] = lay(c); }); B.iron = lay(w.iron); B.city = lay(w.city); B.storm = buffer(w.mySky, [4, 4, 1], true);
    B.paint = B.canvas; B.canvas = { ...buffer(new Float32Array(8), [4, 4], true), n: 0 }; B.bolt = buffer(new Float32Array(48 * 8), [4, 4], true, gl.DYNAMIC_DRAW);
  },

  step(w, dt, me, calm) {
    const s = w.state, c = s.cat; dt = Math.min(dt, .1);
    if (me) {                                                          // the leaves you have just pushed aside swing back a moment later
      s.wake[0] = [me.x, me.z]; for (const [i, k] of [[1, 2.2], [2, .9]]) { const q = s.wake[i], f = 1 - Math.exp(-dt * k); if (Math.hypot(q[0] - me.x, q[1] - me.z) > 6) s.wake[i] = [me.x, me.z]; else { q[0] += (me.x - q[0]) * f; q[1] += (me.z - q[1]) * f; } }
      s.hush = ease(14, 4.5, 0) + ease(0, 1, clamp((11 - wallDist(me.x, me.z)) / 7, 0, 1));
    } else s.hush = 0;
    // the storm: one slow, soft flush of light now and then, never for those who asked for less movement. It is calm (until when), or there is a flash (t: for how long, az: where you were looking when it came)
    const seen = calm >= 1 && me; if (seen && s.storm.is === 'calm' && w.time > s.storm.until) s.storm = { is: 'flash', t: 0, az: Math.atan2(me.right[2], me.right[0]) };
    if (s.storm.is === 'flash' && ((s.storm.t += dt) > 3.2 || !seen)) s.storm = { is: 'calm', until: w.time + 9 + s.r() * 11 };      // who leaves during a flash has seen it out
    // the tiger
    s.shake[3] = Math.max(0, s.shake[3] - dt * .55); if (!me) return; const p = this.catAt(w), d = Math.hypot(p.x - me.x, p.z - me.z), ahead = (q) => (q[0] - me.x) * -me.right[2] + (q[1] - me.z) * me.right[0]; c.t += dt;
    if (c.mode === 'sit') c.up = Math.min(1, c.up + dt * .45);
    if (c.mode !== 'leap' && d < (c.at < 0 ? 2.5 : 3.7) && c.up > .4) { c.mode = 'leap'; c.t = 0; c.side = c.at < 0 ? -1 : LAIRS[c.at][2] ? -1 : 1; s.shake = [p.x, p.z, 2.6, 1]; }
    else if (c.mode === 'sit') { if ((d > 21 || (d > 12 && ahead([p.x, p.z]) < -4)) && c.t > 5) { c.mode = 'gone'; c.t = 1; } }
    else if (c.mode === 'leap') { c.up = 1 - ease(0, .5, c.t); c.dx = c.side * 1.5 * ease(0, .5, c.t); if (c.t > .5) { c.mode = 'gone'; c.t = 0; } }
    // he turns up where you will come by next: every place has a spot on the way from which he shows
    else if (c.t > 2.6) { const list = LAIRS.map((q, i) => [i, Math.hypot(q[0] - me.x, q[1] - me.z), 0, Math.hypot(q[3] - me.x, q[4] - me.z) + (ahead(q) < 2 ? 4 : 0)]).filter(([i, e, , v]) => i !== c.at && e > 7.5 && e < 19 && v < 11).sort((a, b) => a[3] - b[3]); if (list.length) { c.at = list[0][0]; c.up = 0; c.dx = 0; c.mode = 'sit'; } c.t = 0; }
  },
  glow({ state: { storm: { is, t } } }) { return is === 'calm' ? 0 : t < .45 ? ease(0, .45, t) : Math.exp(-(t - .45) * 2.1); },
  catAt(w) { const { cat: c, homeAt: h } = w.state; if (c.at < 0) return { ...h, x: h.x, flip: 0, home: true }; const [x, z, flip] = LAIRS[c.at]; return { x, z, y: L.height(x, z) + .30, w: h.w, h: h.h, flip }; },

  draw(w, V, gl) {
    const { P, B, state: s, D } = w, { sub, dot } = vec, open = V.t > .25, inside = V.mode === 1, [px, py, pz] = V.pos, glow = this.glow(w), flash = inside ? glow : 0;
    const cx = V.foc[0], cy = V.foc[1], ax = 1 / Math.hypot(1, cx), ay = 1 / Math.hypot(1, cy);
    const sees = (m, r) => { const v = sub(m, V.pos), z = dot(v, V.f); return z > -r && Math.abs(dot(v, V.r)) * cx * ax - z * ax < r && Math.abs(dot(v, V.u)) * cy * ay - z * ay < r; };
    const calmK = 1 - .75 * s.hush, g = Math.sin(w.time * .37) * .5 + Math.sin(w.time * .23 + 2) * .5, wake = s.wake.flatMap((q, i) => [...q, 0, inside ? 1 - i * .25 : 0]);
    // Ribbons cut from the leaves, or from the sheet of Paris
    const leaves = (mirror, paris) => w.use(P.leaves, V, { uWake: wake, uTig: s.shake, uGale: [(.55 + .35 * g) * calmK, (.75 + .25 * g) * calmK], uMirror: mirror ? 1 : 0, uShown: 1, uHaze: [.43, .47, .42].map((v) => v * (1 + glow * .3)), uExtra: paris ? UNIT.uExtra3 : UNIT.uExtra, uExtra2: paris ? UNIT.uExtra4 : UNIT.uExtra2 });
    const beds = (mirror) => {
      leaves(mirror); const list = []; w.beds.forEach(({ mid: [x, y, z], rad }, i) => {
        const m = [x, mirror ? 2 * L.WATER - y : y, z]; if ((!inside && z + rad < D.ZC) || (mirror && Math.hypot(x - L.POOL[0], z - L.POOL[1]) > 13) || !sees(m, rad)) return; list.push([Math.max(.5, Math.hypot(...sub(m, V.pos)) - rad * .8), i]);
      });
      for (const [d, i] of list.sort((a, b) => a[0] - b[0])) { const { ranks } = w.beds[i], keep = clamp(15 / d, .24, 1) * (mirror ? .55 : 1) * (hand ? .6 : 1); let a = 0, b = ranks.length; while (a < b) { const m = a + b >> 1; if (ranks[m] < keep * 1.1) a = m + 1; else b = m; } const seg = d < 2.5 ? 24 : d < 5 ? 16 : d < 11 ? 9 : 4; P.leaves.tell({ uKeep: keep, uSeg: seg }); cards(B['bed' + i], a, seg * 2 + 2); }
    };
    const indoors = inside && wallDist(px, pz) < 13.5, nearPool = inside && Math.hypot(px - L.POOL[0], pz - L.POOL[1]) < 24 && sees([L.POOL[0], L.WATER, L.POOL[1]], 5.5);
    if (open) {
      beds(false);
      if (indoors) { leaves(false); P.leaves.tell({ uKeep: 1, uSeg: 5 }); cards(B.iron, B.iron.n, 12); leaves(false, true); P.leaves.tell({ uSeg: 1 }); cards(B.city); }
      if (nearPool) beds(true);
    }
    { // the tiger is in the picture even while it hangs flat on the wall
      const c = s.cat, h = this.catAt(w), { uv, box } = w.scene.sprites[0], e = w.scene.tiger.eye, mv = clamp(Math.hypot(px, py - D.EYE, pz) / D.ZC, 0, 1.5) * (V.t > .9 ? 1 : 0), face = h.home ? ease(.25, 1.2, mv) * .85 : 1;
      const eye = [0, 1].map((k) => mix(uv[k], uv[k + 2], (e[k] - box[k]) / (box[k + 2] - box[k]))), dx = px - h.x, dy = py - (h.y + .5), dz = pz - h.z, dl = Math.hypot(dx, dy, dz) || 1, side = Math.sign(-dz) * dx / dl * (1 - face) + dot([dx, 0, dz], V.r) / dl;
      w.use(P.tiger, V, { uCat: [h.x + c.dx, h.y, h.z, face], uCat2: [h.w, h.h, h.flip ? 1 : 0, c.up], uBox: uv, uEye: [...eye, clamp(side * (h.flip ? -1 : 1), -1, 1), clamp(-dy / dl * 1.4, -1, 1)], uTilt: h.home ? 0 : .30, uStare: ease(.3, .8, mv) }); triangles(null, 24 * 8 * 6);
    }
    { const k = inside ? 1 - ease(12, 18, pz) : 1, u = w.use(P.canvas, V, { uShow: k }); if (k > .01) layStrokes(u, B.paint); }
    if (V.t > .3) { w.use(P.storm, V); laySky(B.storm); }
    if (!open) return;
    glaze();
    if (flash > .01) { if (B.bolt.of !== s.storm) this.strike(w); w.use(P.bolt, V, { uFlash: flash }); cards(B.bolt); }
    if (nearPool) { w.use(P.water, V, { uFlash: flash }); cards(null, 1); }
    if (indoors) { w.use(P.glass, V, { uShown: 1, uFlash: flash }); cards(null, 4); }
    w.use(P.rain, V, { uWet: ease(.3, .9, V.t) * (1 - s.hush * (inside ? 1 : 0)), uFlash: flash }); cards(null, hand ? 900 : 2100);
    if (flash > .01) { gl.useProgram(P.veil.p); gl.disable(gl.DEPTH_TEST); for (const [under, k] of [[gl.DST_COLOR, .42], [gl.ONE, .05]]) { gl.blendFunc(under, gl.ONE); P.veil.tell({ uFlash: flash * k }); triangles(); } gl.enable(gl.DEPTH_TEST); }
    solid();
  },
  // A thin zigzag, as he drew it: a few long straight strokes with small spurs
  strike({ state: s, B: { bolt } }) {
    const r = s.r, d = new Float32Array(48 * 8); let n = 0, az = -s.storm.az + (r() - .5) * .9, el = 1.05; const seg = (a, b, k, m) => { if (n < 48) d.set([...vec.aim(...a), k, ...vec.aim(...b), m], n++ * 8); };
    for (let i = 0; i < 9; i++) { const q = [az + (r() - .42) * .16, el - .05 - r() * .09], k = .0022 * (1 - i / 11); seg([az, el], q, k, k * .9); if (r() < .55) { const e = [q[0] + (r() - .5) * .3, q[1] - .03 - r() * .06]; seg(q, e, k * .6, k * .4); seg(e, [e[0] + (r() - .5) * .16, e[1] - .05], k * .4, k * .1); } [az, el] = q; }
    refill(bolt, d); bolt.of = s.storm;
  },

  // Trunks, water and glass stop you; leaves never do.
  walk(x, z, S, w) {
    for (let k = 0; k < 2; k++) {
      for (const [a, b, r] of w.state.trunks) { const dx = x - a, dz = z - b, dd = dx * dx + dz * dz; if (dd < r * r) { const d = Math.sqrt(dd); x = a + (d ? dx / d : 1) * r; z = b + (d ? dz / d : 0) * r; } }
      const q = L.poolDist(x, z); if (q < .28) { const dx = x - L.POOL[0], dz = z - L.POOL[1], d = Math.hypot(dx, dz) || 1; x += dx / d * (.28 - q); z += dz / d * (.28 - q); }
      x = clamp(x, X0 + .8, X1 - .8); z = clamp(z, Z0 + .8, Z1 - .8);
    }
    return [x, z];
  },
  tour: [[0, .5, -4.1, -.05, 0], [4, .1, -1.4, 0, 0], [7, 0, 0, 0, 0], [9, 0, 0, 0, 0], [12, .05, 2.9, -.3, -.08], [14.5, .2, 4.1, -.62, -.12],          // he springs away
    [17.2, .7, 6.3, -1.6, -.04], [19.8, 1.1, 8.2, -2.8, 0], [21.8, 1.25, 9.4, -3.0, 0], [24.8, 1.3, 11.2, -4.5, 0], [27.4, 1.2, 12.5, -5.45, -.04], [29.2, 1.0, 13.7, -5.4, -.04],          // the way back; and there he is again
    [32.6, -.5, 17.4, -6.65, 0], [35.8, -3.1, 21.1, -6.95, 0], [39, -6.1, 24.7, -6.95, 0], [41.9, -8.3, 28.2, -7.0, -.05], [44.1, -8.4, 30.2, -7.05, -.1], [46.4, -7.9, 31.5, -6.95, -.08],          // the pool
    [49.3, -6.6, 34.9, -5.95, 0], [52.2, -4.4, 38.5, -5.6, 0], [55.3, -.8, 41.0, -5.4, .02], [58.5, 2.9, 44.0, -5.55, .15], [61.2, 4.6, 46.9, -6.1, .5], [63.3, 4.75, 48.6, -6.3, .5],          // the sky breaks open
    [66.3, 4.0, 52.2, -6.6, .04], [69.3, 1.9, 56.1, -6.75, 0], [72.2, 1.0, 58.3, -6.33, -.04], [75, 1.0, 58.4, -6.33, -.1]],          // the last leaves, and what is behind them
};
