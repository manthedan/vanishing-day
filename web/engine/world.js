// A painted world: loads its files, keeps its buffers, and draws itself for any camera.
import { gl, canvas, UNIT, compile, texture, textureInSteps, buffer, file, numbers, unpack, json, pixelsInSteps, inOrder, dims, clamp, mix, random, breathe } from './gl.js';
import * as sh from './shaders.js';
import { Brush, packTint } from './brush.js';
let empty = null; canvas.addEventListener('webglcontextlost', () => { empty = null; });
export const emptyArray = () => empty ??= gl.createVertexArray();
export const hand = matchMedia('(pointer: coarse)').matches || /[?&]hand\b/.test(location.search);            // phones and tablets: smaller pictures on the graphics card, fewer worlds at once
export const quality = { cells: 64, cover: 15 }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;

// Sky strokes all hang at one distance. No card can tell which of them is nearer, and cards round differently, so they must never be compared:
// they are drawn without leaving their depth, and each simply lies on top of the ones before it. Land and things in front still hide them.
const quads = (b) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); };
export function laySky(...bs) { gl.depthMask(false); bs.forEach(quads); gl.depthMask(true); }
// Strokes of a canvas, sky and land mixed: first the sky, then the rest. u: the uniforms of a program made from canvasStrokes().
export function layStrokes(u, b) { if (!u.uPart) return quads(b); gl.uniform1i(u.uPart, 1); laySky(b); gl.uniform1i(u.uPart, 2); quads(b); }

// card: how much of a world is on the graphics card. Only one of these at a time, and what goes with it only then:
// off (nothing), hanging (on its way; done: when that ends), dropped (given up on its way: stops at its next pause and gives back what it made; done), ready (all of it), failed (nothing; why).
const OFF = { is: 'off' }, READY = { is: 'ready' };

export class World {
  // def: the default export of worlds/<name>/world.js, see ENGINE.md; or only what museum.js says of it, and then more() fetches the rest.
  constructor(name, def, more = null) { Object.assign(this, { name, def, more, D: dims(def.frame), base: `worlds/${name}/`, kids: [], parent: null, pose: null, loading: null, card: OFF, time: 0, B: {}, P: {}, tex: [], state: {} }); }
  // All of def is there once this has come: until then a world can hang, but it doesn't know its own ground nor the walk through it.
  learn() { return this.learned ??= (async () => { if (this.more) this.def = (await this.more()).default; for (const c of this.kids) c.pose.y = this.height(...c.at); })(); }
  height(x, z) { return this.def.height?.(x, z) ?? 0; }
  // How high the visitor's eye is above the ground at (x, z): the painter's height at the frame, coming down to 1.6 further in.
  eye(x, z) { const { D, def } = this; if (def.eye) return def.eye(x, z); if (D.K === 1) return 1.6; const t = clamp((z - D.ZC) / (D.ZC * 2.5), 0, 1), u = z < D.ZC ? 0 : t * t * (3 - 2 * t); return mix(D.EYE, 1.6, u); }
  load(tick = () => {}) {
    return this.loading ??= (async () => {
      await this.learn(); const F = { paint: 'painting.jpg', atlas: 'strokes.webp', sky: 'sky.png', ground: 'ground.png', canvas: 'canvas.json', scene: 'scene.json', ...this.def.files }, list = Object.entries(F).filter(([, f]) => f); let done = 0;
      this.files = Object.fromEntries(await Promise.all(list.map(async ([k, f]) => { const v = await (f.endsWith('.json') ? json : f.endsWith('.bin') ? numbers : file)(this.base + f); tick(++done / list.length); return [k, v]; })));
      await this.prepare(); await this.def.setup?.(this);
      if (this.def.solids || this.scene.behind) { const b = this.brush = new Brush(this.scene.atlas, { hidden: (p, L) => this.hidden(p, L) }); await this.layBehind(b); const job = this.def.solids?.(b, this); if (job?.next) while (!job.next().done) await breathe(); this.solidData = b.data; this.brush = null; }
      this.laid = true; return this;
    })().catch((e) => { this.card = { is: 'failed', why: e }; console.error('world', this.name, e); throw e; });
  }
  // The pixels of one of this world's pictures, for reading in setup().
  async pixels(name) { const i = await unpack(this.files[name]), p = await pixelsInSteps(i); i.close?.(); return p; }
  async prepare() {
    const { D } = this, S = this.scene = this.files.scene, rows = this.files.canvas; rows.sort((a, b) => a[7] - b[7]); const c = this.canvasData = new Float32Array(rows.length * 8);
    rows.forEach(([x, y, a, l, w, z, k, layer], i) => c.set([x / 10, y / 10, a / 1000, l / 10, w / 10, z / 100, k, layer], i * 8)); await breathe();
    // nearest paint the painter saw in each direction, for deciding what was hidden from E
    const GW = 200, GH = Math.ceil(D.H / D.W * GW), g = this.near = { GW, GH, z: new Float32Array(GW * GH).fill(0) };
    rows.forEach(([x, y, , l, , z, k, layer]) => { if (layer !== 1) return; const r = clamp(Math.round(l / 10 / 16), 0, 2), i0 = x / 10 / D.W * GW | 0, j0 = y / 10 / D.H * GH | 0; for (let j = Math.max(0, j0 - r); j <= Math.min(GH - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(GW - 1, i0 + r); i++) g.z[j * GW + i] = Math.max(g.z[j * GW + i], k === 1 ? 1e4 : z / 100); });
    this.files.canvas = null; await breathe();
    if (S.atlas) { const [AW, AH] = S.atlas.size, t = this.tab = new Float32Array(512 * 2 * 4); if (S.atlas.strokes.length > 512) throw new Error('at most 512 strokes in a library'); S.atlas.strokes.forEach(([x, y, w, h, r, g2, b], i) => { t.set([(x + .5) / AW, (y + .5) / AH, (w - 1) / AW, (h - 1) / AH], i * 4); t.set([r / 255, g2 / 255, b / 255, AH / AW], (512 + i) * 4); }); }
    if (this.files.sky && this.def.sky !== false) this.skyData = await this.makeSky(this.def.sky ?? {});
  }
  // paint.py's behind(): what is hidden behind the things in front, so that no hole opens when the visitor walks round them.
  async layBehind(b) {
    const { D } = this, { rows = [], groups = {} } = this.scene.behind ?? {}, all = Object.keys(this.scene.atlas?.ranges ?? {});
    for (const [i, [x, y, a, l, z, r, g, bl, kind]] of rows.entries()) { if (!(i & 511)) await breathe(); b.stroke([(x - D.W / 2) / D.F * z, D.EYE + (D.HOR - y) / D.F * z, z], [Math.cos(a), -Math.sin(a), 0], l / D.F * z, { rgb: [r, g, bl], groups: groups[kind] ?? all, pull: .85, hidden: true }); }
    delete this.scene.behind;
  }
  // Could the painter, at E, not have seen a stroke of length L at p? Then it may always be drawn: his own strokes cover it.
  hidden(p, L = .3) {
    const { D, near: g } = this, z = p[2]; if (z < D.ZC + .2) return true; const r = L * .6 / z * D.F, x = p[0] / z * D.F + D.W / 2, y = D.HOR - (p[1] - D.EYE) / z * D.F;
    if (x + r < 0 || x - r > D.W || y + r < 0 || y - r > D.H) return false;
    for (const [a, b] of [[0, 0], [-r, 0], [r, 0], [0, -r], [0, r]]) { const i = (x + a) / D.W * g.GW | 0, j = (y + b) / D.H * g.GH | 0; if (i < 0 || j < 0 || i >= g.GW || j >= g.GH) return false; if (g.z[j * g.GW + i] > z - .25) return false; }
    return true;
  }
  // Cover the sky with the painter's strokes: each is chosen for its colour and turned to follow the bands of cloud. Colours and directions come from sky.png.
  async makeSky({ groups = Object.keys(this.scene.atlas.ranges).filter((n) => n.startsWith('sky')), layers = [[8000, 1.5], [24000, 1]], size = 1, keep = [170, 130], pull = .62, low = -.06, jitter = .35 }) {
    const { D } = this, { w, h, d: px } = await this.pixels('sky'), half = h / 2, rnd = random(7), at = this.scene.atlas, list = groups.flatMap((n) => Array.from({ length: at.ranges[n][1] }, (_, i) => at.ranges[n][0] + i)), out = [];
    for (const [n, sz] of layers) for (let i = 0; i < n; i++) {
      if (!(i & 511)) await breathe();
      const s = mix(low, .9995, (i + rnd()) / n), az = (i * 2.399963 + rnd() * .02) % (2 * Math.PI) - Math.PI, el = Math.asin(s), d = [Math.cos(el) * Math.sin(az), s, Math.cos(el) * Math.cos(az)];
      if (d[2] > .2) { const u = D.W / 2 + d[0] / d[2] * D.F, v = D.HOR - s / d[2] * D.F; if (u > keep[0] && u < D.W - keep[0] && v > keep[1] && v < D.H) continue; }
      const ix = Math.min(w - 1, ((az / 2 / Math.PI + .5) * w) | 0), iy = clamp(((90 - el * 180 / Math.PI) / 96 * half) | 0, 0, half - 1), a = (iy * w + ix) * 4, b = ((iy + half) * w + ix) * 4;
      const jit = 1 + (rnd() - .5) * .42, col = [px[a] * jit, px[a + 1] * jit, px[a + 2] * (1 + (jit - 1) * .6)]; let best = 1e9, pick = 0;
      for (let k = 0; k < 12; k++) { const j = list[rnd() * list.length | 0], t = at.strokes[j], e = Math.abs(t[4] - col[0]) + Math.abs(t[5] - col[1]) + Math.abs(t[6] - col[2]) + (t[2] < 200 ? 26 : 0); if (e < best) { best = e; pick = j; } }
      const t = at.strokes[pick], ang = .5 * Math.atan2(px[b + 1] / 127.5 - 1, px[b] / 127.5 - 1) + (rnd() - .5) * jitter, L = size * sz * (.075 + .055 * rnd()) * (.75 + .6 * clamp(el, 0, .7)), Wd = L * clamp(t[3] / t[2], .16, .42);
      out.push(...d, ang, L, Wd, pick, rnd(), packTint(...[0, 1, 2].map((k) => clamp(mix(1, col[k] / Math.max(t[4 + k], 12), pull), .39, 1.72))));
    }
    return inOrder(out, random(11));                                    // shuffled, so that no pattern shows in how they overlap
  }
  get ready() { return this.card.is === 'ready'; }
  get building() { return !!this.card.done; }
  get failed() { return this.card.why; }
  // Put everything on the graphics card, a piece at a time. True once the world is ready, false when it was given up on the way; then, or when it can't be built, nothing of it stays on the card.
  // One build at a time: when one was dropped and the world is wanted again, the next one waits for it to end, so that two never work on the same world.
  build() {
    const { is, done } = this.card; if (is === 'ready') return Promise.resolve(true); if (is === 'hanging') return done;
    const me = this.card = { is: 'hanging' }; return me.done = Promise.resolve(done).then(() => this.#build(me));
  }
  async #build(me) {
    const gone = () => this.card !== me || gl.isContextLost(), jobs = {}; let end = OFF;
    try { if (!gone()) await this.#hang(jobs, gone); if (!gone()) end = READY; } catch (why) { if (!gone()) end = { is: 'failed', why }; }
    if (this.card.done === me.done) this.card = end;                       // not if the next build is waiting already
    if (end !== READY) { for (const k in jobs) jobs[k].drop(); this.#clear(); } if (end.why) throw end.why; return end === READY;
  }
  async #hang(jobs, gone) {
    const { D, def, files, scene } = this, R = scene.atlas?.ranges;
    const T = async (u, k, o) => { if (!files[k] || gone()) return; const i = await unpack(files[k], hand && (k === 'paint' || k === 'atlas') ? 2048 : 0); if (gone()) return; await breathe(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); const t = await textureInSteps(i, o); i.close?.(); if (gone()) return gl.deleteTexture(t); this.tex.push([u, t]); };
    const text = { bg: def.background?.(D, def, sh) ?? sh.background(D, def), canvas: sh.canvasStrokes(D, def) };
    if (def.lay) text.ground = sh.groundStrokes(D, def, R); if (this.solidData?.length) text.solids = sh.solidStrokes(D, def);
    if (this.skyData) text.sky = sh.skyStrokes(D, def); if (this.spriteData) text.sprites = sh.sprites(D, def);
    Object.assign(text, def.programs?.(D, def, sh, R));                      // a world may bring its own instead of one of these: compile only what will be used
    for (const k in text) jobs[k] = compile(text[k], k);
    await T(UNIT.uPaint, 'paint'); await T(UNIT.uAtlas, 'atlas'); await T(UNIT.uSprites, 'sprites'); await T(UNIT.uSky, 'sky', { mips: false, wrapX: gl.REPEAT }); await T(UNIT.uGround, 'ground', { mips: false }); if (gone()) return; if (this.tab) this.tex.push([UNIT.uTab, texture(this.tab, { data: [512, 2] })]);
    while (!gone() && Object.values(jobs).some((j) => j.busy())) await new Promise((r) => setTimeout(r, 12)); if (gone()) return;
    const P = {}; for (const k in jobs) P[k] = jobs[k].done(); await breathe(1); if (gone()) return;
    const B = { canvas: buffer(this.canvasData, [4, 4], true) }; if (this.solidData?.length) B.solids = buffer(this.solidData, [4, 4, 4, 4], true); if (this.skyData) B.sky = buffer(this.skyData, [4, 4, 1], true); if (this.spriteData) B.sprites = buffer(this.spriteData, [4, 4, 4], true, gl.DYNAMIC_DRAW);
    this.P = P; this.B = B; await def.build?.(this, { gl, UNIT, texture, buffer, unpack, gone, addTexture: (u, t) => this.tex.push([u, t]) });
  }
  // Nobody wants it there any more. True when all of it is, and can go now.
  #drop() { const { is, done } = this.card; if (is === 'hanging') this.card = { is: 'dropped', done }; if (is === 'ready') this.card = OFF; return is === 'ready'; }
  // The card has gone, and whatever was on it. Resolves once nothing works on this world any more.
  stop() { const { done } = this.card; if (this.#drop()) this.#forget(); return done; }
  // Give the card's memory back. load() has kept the files, so build() can hang it again quickly. While a build is at work, what it has made stays with it until it stops.
  free() { if (this.#drop()) this.#clear(); }
  #forget() { this.tex = []; this.B = {}; this.P = {}; }
  #clear() { this.def.free?.(this); for (const [, t] of this.tex) gl.deleteTexture(t); for (const k in this.B) { gl.deleteBuffer(this.B[k].b); gl.deleteVertexArray(this.B[k].a); } for (const k in this.P) if (this.P[k]) gl.deleteProgram(this.P[k].p); this.#forget(); }
  // Pictures standing in this world, for trodden() in the ground shader: canvas centre, half width, facing.
  doors() { const d = this.doorData ??= new Float32Array(16); d.fill(0); this.kids.slice(0, 4).forEach(({ pose: p, D }, i) => d.set([p.x + 3.2 * Math.sin(p.yaw), p.z + 3.2 * Math.cos(p.yaw), D.hung.HW, p.yaw], i * 4)); return d; }
  updateSprites() { if (this.B.sprites) { gl.bindBuffer(gl.ARRAY_BUFFER, this.B.sprites.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.spriteData); } }
  // Point a program at this camera. V: { pos, r, u, f, foc, t, mode, clip, res, k }.
  use({ p, u }, V) {
    gl.useProgram(p); gl.uniform3fv(u.uP, V.pos); gl.uniform3fv(u.uR, V.r); gl.uniform3fv(u.uU, V.u); gl.uniform3fv(u.uFw, V.f); gl.uniform2fv(u.uFoc, V.foc); gl.uniform2fv(u.uRes, V.res); gl.uniform1f(u.uK, V.k);
    gl.uniform4fv(u.uClip, V.clip); gl.uniform1f(u.uT, V.t); gl.uniform1f(u.uTime, this.time); gl.uniform1f(u.uCalm, calm); gl.uniform1i(u.uMode, V.mode); this.def.uniforms?.(u, this, V, gl); return u;
  }
  bind() { for (const [u, t] of this.tex) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); } }
  drawCanvas(V, show = 1) { const u = this.use(this.P.canvas, V); gl.uniform1f(u.uShow, show); layStrokes(u, this.B.canvas); }
  draw(V) {
    const { P, B, def } = this, inst = (b, n = 4) => { gl.bindVertexArray(b.a); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, n, b.n); }; this.bind();
    gl.depthFunc(gl.ALWAYS); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.bindVertexArray(emptyArray()); this.use(P.bg, V); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LEQUAL); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (P.sprites) { this.use(P.sprites, V); inst(B.sprites, 6); }
    if (P.ground && V.t > .3) {
      const u = this.use(P.ground, V), M = quality.cells; gl.bindVertexArray(emptyArray()); gl.uniform1i(u.uN, 2 * M + 2); gl.uniform1f(u.uCov, quality.cover * (def.cover ?? 1)); if (u['uDoor[0]']) gl.uniform4fv(u['uDoor[0]'], this.doors());
      for (let l = 0, R = 1.6; l < (def.rings ?? 7); l++, R *= 2) { gl.uniform1i(u.uLevel, l); gl.uniform1f(u.uCell, R / M); gl.uniform1f(u.uR0, R / 2); gl.uniform1f(u.uR1, R); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, (2 * M + 2) ** 2); }
    }
    if (P.solids && V.t > .3) { const u = this.use(P.solids, V); gl.uniform1f(u.uFull, (def.full ?? 16) * quality.cells / 64); inst(B.solids); }
    def.draw?.(this, V, gl);
    if (P.sky && V.t > .3) { this.use(P.sky, V); laySky(B.sky); }          // before the canvas, whose own sky strokes lie on top of these
    this.drawCanvas(V, def.show?.(this) ?? 1); def.late?.(this, V, gl);     // late: marks painted over his canvas
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  // Called every frame while the world is in sight. me: { x, y, z, right } in this world's metres, or null when nobody is inside.
  step(dt, me) { this.time += dt; this.def.step?.(this, dt, me, calm); }
  reset() { this.time = 0; if (this.laid) this.def.reset?.(this); }           // nothing to put back before setup() has run
}
