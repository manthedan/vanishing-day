// A painted world: loads its files, keeps its buffers, and draws itself for any camera.
import { gl, canvas, UNIT, compile, texture, textureInSteps, buffer, refill, cards, triangles, file, numbers, strokes, unpack, Ahead, gate, json, pixelsInSteps, inOrder, dims, clamp, mix, random, breathe, caughtUp } from './gl.js';
import * as sh from './shaders.js';
import { Brush, looks, closest, tinted } from './brush.js';
let empty = null; canvas.addEventListener('webglcontextlost', () => { empty = null; });
export const emptyArray = () => empty ??= gl.createVertexArray();
export const hand = matchMedia('(pointer: coarse)').matches || /[?&]hand\b/.test(location.search);            // phones and tablets: smaller pictures on the graphics card, fewer worlds at once
export const quality = { cells: 64, cover: 15 }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;

// Sky strokes all hang at one distance. No card can tell which of them is nearer, and cards round differently, so they must never be compared:
// they are drawn without leaving their depth, and each simply lies on top of the ones before it. Land and things in front still hide them.
export function laySky(...bs) { gl.depthMask(false); for (const b of bs) cards(b); gl.depthMask(true); }
// Strokes of a canvas, sky and land mixed: first the sky, then the rest. u: the uniforms of a program made from canvasStrokes().
export function layStrokes(u, b) { if (!u.uPart) return cards(b); gl.uniform1i(u.uPart, 1); laySky(b); gl.uniform1i(u.uPart, 2); cards(b); }
// Where a camera stands and looks, as every shader wants to be told (uniforms in shaders.js).
export const eyes = (V) => ({ uP: V.pos, uR: V.r, uU: V.u, uFw: V.f, uFoc: V.foc, uRes: V.res, uK: V.k });
// Strokes on the ground round the visitor, for a program that finds its place by groundCell in shaders.js: a ring of cells out to R, M cells to a radius, and level by level rings twice as wide as the one before.
export const ring = (P, level, R, M, cell = R / M) => { const n = 2 * M + 2; P.tell({ uN: n, uLevel: level, uCell: cell, uR0: R / 2, uR1: R }); cards(null, n * n); };
export const rings = (P, levels = 7, R = 1.6, M = quality.cells) => { for (let l = 0; l < levels; l++, R *= 2) ring(P, l, R, M); };

// card: how much of a world is on the graphics card. Only one of these at a time, and what goes with it only then:
// off (nothing), hanging (on its way; done: when that ends), dropped (given up on its way: stops at its next pause and gives back what it made; done), ready (all of it), failed (nothing; why).
const OFF = { is: 'off' }, READY = { is: 'ready' };
// The two biggest pictures of a world. Only the card needs them, so nothing else waits until they have come.
const BIG = new Set(['paint', 'atlas']);

export class World {
  // def: the default export of worlds/<name>/world.js, see ENGINE.md; or only what museum.js says of it, and then more() fetches the rest.
  constructor(name, def, more = null) { Object.assign(this, { name, def, more, D: dims(def.frame), base: `worlds/${name}/`, kids: [], parent: null, pose: null, loading: null, card: OFF, time: 0, B: {}, P: {}, tex: [], state: {} }); }
  // All of def is there once this has come: until then a world can hang, but it doesn't know its own ground nor the walk through it.
  learn() { return this.learned ??= (async () => { if (this.more) this.def = (await this.more()).default; for (const c of this.kids) c.pose.y = this.height(...c.at); })(); }
  height(x, z) { return this.def.height?.(x, z) ?? 0; }
  // How high the visitor's eye is above the ground at (x, z): the painter's height at the frame, coming down to 1.6 further in.
  eye(x, z) { const { D, def } = this; if (def.eye) return def.eye(x, z); if (D.K === 1) return 1.6; const t = clamp((z - D.ZC) / (D.ZC * 2.5), 0, 1), u = z < D.ZC ? 0 : t * t * (3 - 2 * t); return mix(D.EYE, 1.6, u); }
  // Ask for its files, three at a time: first what the strokes are laid from, last the big pictures. on: a promise for each. all: for all of them. here: they have come.
  bring(tick = () => {}) {
    return this.brought ??= (async () => {
      await this.learn(); const F = { paint: 'painting.jpg', atlas: 'strokes.webp', sky: 'sky.webp', ground: 'ground.webp', canvas: 'canvas.bin', scene: 'scene.json', ...this.def.files }, late = ([k, f]) => (k === 'scene' ? 0 : /\.(bin|json)$/.test(f) ? 1 : BIG.has(k) ? 3 : 2);
      const list = Object.entries(F).filter(([, f]) => f).sort((a, b) => late(a) - late(b)), line = gate(3); let done = 0; this.files = {}; this.on = {}; this.read = new Set();
      for (const [k, f] of list) this.on[k] = line(async () => { this.files[k] = await (f.endsWith('.json') ? json : f.endsWith('.bin') ? numbers : file)(this.base + f); tick(++done / list.length); });
      this.all = Promise.all(Object.values(this.on)).then(() => { this.here = true; }); this.all.catch(() => {});
    })();
  }
  load(tick) {
    return this.loading ??= (async () => {
      await this.bring(tick); await Promise.all([this.on.scene, this.on.canvas]); await this.prepare(); await Promise.all(Object.keys(this.on).filter((k) => !BIG.has(k)).map((k) => this.on[k])); await this.def.setup?.(this);
      if (this.def.solids || this.scene.behind) { const b = this.brush = new Brush(this.scene.atlas, { hidden: (p, L) => this.hidden(p, L) }); await this.layBehind(b); const job = this.def.solids?.(b, this); if (job?.next) while (!job.next().done) await breathe(); this.solidData = b.data; this.brush = null; }
      await this.all; this.laid = true; return this;
    })().catch((e) => { console.error('world', this.name, e); throw e; });
  }
  // The pixels of one of this world's pictures, for reading in setup().
  async pixels(name) { this.read.add(name); await this.on[name]; const i = await unpack(this.files[name]), p = await pixelsInSteps(i); i.close?.(); return p; }
  async prepare() {
    const { D } = this, S = this.scene = this.files.scene, raw = this.files.canvas; this.canvasData = strokes(raw); await breathe();
    // nearest paint the painter saw in each direction, for deciding what was hidden from E
    const GW = 200, GH = Math.ceil(D.H / D.W * GW), near = new Float32Array(GW * GH), h = new Uint16Array(raw), b = new Uint8Array(raw), deep = new Uint32Array(raw); this.near = { GW, GH, z: near };
    for (let o = 0; o < h.length; o += 8) if (b[o * 2 + 11] === 1) {
      const z = b[o * 2 + 10] === 1 ? 1e4 : deep[o / 2 + 3] / 100, r = Math.min(Math.round(h[o + 3] / 10 / 16), 2), i0 = h[o] / 10 / D.W * GW | 0, j0 = h[o + 1] / 10 / D.H * GH | 0, i1 = Math.min(GW - 1, i0 + r), j1 = Math.min(GH - 1, j0 + r);
      for (let j = Math.max(0, j0 - r); j <= j1; j++) for (let i = Math.max(0, i0 - r); i <= i1; i++) if (z > near[j * GW + i]) near[j * GW + i] = z;
    }
    this.files.canvas = null; await breathe();
    if (S.atlas) { const [AW, AH] = S.atlas.size, t = this.tab = new Float32Array(512 * 2 * 4); if (S.atlas.strokes.length > 512) throw new Error('at most 512 strokes in a library'); S.atlas.strokes.forEach(([x, y, w, h, r, g2, b], i) => { t.set([(x + .5) / AW, (y + .5) / AH, (w - 1) / AW, (h - 1) / AH], i * 4); t.set([r / 255, g2 / 255, b / 255, AH / AW], (512 + i) * 4); }); }
    await this.on.sky; if (this.files.sky && this.def.sky !== false) this.skyData = await this.makeSky(this.def.sky ?? {});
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
  // Cover the sky with the painter's strokes: each is chosen for its colour and turned to follow the bands of cloud. Colours and directions come from sky.webp.
  async makeSky({ groups = Object.keys(this.scene.atlas.ranges).filter((n) => n.startsWith('sky')), layers = [[8000, 1.5], [24000, 1]], size = 1, keep = [170, 130], pull = .62, low = -.06, jitter = .35 }) {
    const { D } = this, { w, h, d: px } = await this.pixels('sky'), half = h / 2, rnd = random(7), at = this.scene.atlas, list = Uint16Array.from(groups.flatMap((n) => Array.from({ length: at.ranges[n][1] }, (_, i) => at.ranges[n][0] + i))), look = looks(at, (t) => (t[2] < 200 ? 26 : 0)), out = new Float64Array(layers.reduce((n, l) => n + l[0], 0) * 9); let o = 0;
    for (const [n, sz] of layers) for (let i = 0; i < n; i++) {
      if (!(i & 511)) await breathe();
      const s = mix(low, .9995, (i + rnd()) / n), az = (i * 2.399963 + rnd() * .02) % (2 * Math.PI) - Math.PI, el = Math.asin(s), c = Math.cos(el), X = c * Math.sin(az), Z = c * Math.cos(az);
      if (Z > .2) { const u = D.W / 2 + X / Z * D.F, v = D.HOR - s / Z * D.F; if (u > keep[0] && u < D.W - keep[0] && v > keep[1] && v < D.H) continue; }
      const ix = Math.min(w - 1, ((az / 2 / Math.PI + .5) * w) | 0), iy = clamp(((90 - el * 180 / Math.PI) / 96 * half) | 0, 0, half - 1), a = (iy * w + ix) * 4, b = ((iy + half) * w + ix) * 4;
      const jit = 1 + (rnd() - .5) * .42, r = px[a] * jit, g = px[a + 1] * jit, bl = px[a + 2] * (1 + (jit - 1) * .6), pick = closest(look, list, rnd, 12, r, g, bl);
      const t = at.strokes[pick], ang = .5 * Math.atan2(px[b + 1] / 127.5 - 1, px[b] / 127.5 - 1) + (rnd() - .5) * jitter, L = size * sz * (.075 + .055 * rnd()) * (.75 + .6 * clamp(el, 0, .7));
      out[o++] = X; out[o++] = s; out[o++] = Z; out[o++] = ang; out[o++] = L; out[o++] = L * clamp(t[3] / t[2], .16, .42); out[o++] = pick; out[o++] = rnd(); out[o++] = tinted(t, r, g, bl, pull);
    }
    return inOrder(out.subarray(0, o), random(11));                                    // shuffled, so that no pattern shows in how they overlap
  }
  get ready() { return this.card.is === 'ready'; }
  get building() { return !!this.card.done; }
  get failed() { return this.card.why; }
  // Load it and put everything on the graphics card, a piece at a time. True once the world is ready, false when it was given up on the way; then, or when it can't be built, nothing of it stays on the card.
  // One build at a time: when one was dropped and the world is wanted again, the next one waits for it to end, so that two never work on the same world.
  build() {
    const { is, done } = this.card; if (is === 'ready') return Promise.resolve(true); if (is === 'hanging') return done;
    const me = this.card = { is: 'hanging' }; me.over = new Promise((r) => { me.quit = r; }); return me.done = Promise.resolve(done).then(() => this.#build(me));
  }
  async #build(me) {
    const gone = () => this.card !== me || gl.isContextLost(), jobs = {}, ahead = new Ahead(hand ? 0 : 3); let end = OFF, tasks = [];
    try { if (!gone()) await this.#hang({ jobs, ahead, gone, over: me.over, tasks }); end = READY; } catch (why) { end = { is: 'failed', why }; }
    ahead.end(); me.quit(); await Promise.allSettled(tasks); if (gone()) end = OFF;                      // however it ended: dropped is dropped, even at the very end
    if (this.card.done === me.done) this.card = end;                       // not if the next build is waiting already
    if (end !== READY) { for (const k in jobs) jobs[k].drop(); this.#clear(); } if (end.why) throw end.why; return end === READY;
  }
  // While the strokes are being laid (load() has the main thread for that), the pictures are unpacked and put on the card and the shaders are compiled: none of these needs the others.
  async #hang({ jobs, ahead, gone, over, tasks }) {
    const wait = (p) => Promise.race([p, over]), laid = this.load(); laid.catch(() => {}); await wait(this.bring()); if (gone()) return; const { D, def, files, on } = this;
    const PICTURES = [[UNIT.uPaint, 'paint'], [UNIT.uAtlas, 'atlas'], [UNIT.uSprites, 'sprites'], [UNIT.uSky, 'sky', { mips: false, wrapX: gl.REPEAT }], [UNIT.uGround, 'ground', { mips: false }]].filter(([, k]) => on[k]), room = gate(hand ? 1 : 3), pen = gate(1);      // on a phone never more than one unpacked at a time, as they are big
    const put = async (u, i, o) => { if (gone()) return i.close?.(); await breathe(1); const t = await textureInSteps(i, o); i.close?.(); if (gone()) return gl.deleteTexture(t); this.tex.push([u, t]); return t; };
    const T = async (u, k, o) => { await wait(on[k]); if (gone()) return; await room(async () => { if (gone()) return; const i = await unpack(files[k], hand && BIG.has(k) ? 2048 : 0); await pen(() => put(u, i, o)); }); };
    tasks.push(...PICTURES.map((p) => T(...p))); for (const t of tasks) t.catch(() => {});
    const texts = (solids, sky, sprites) => {
      const R = files.scene.atlas?.ranges, text = { bg: def.background?.(D, def, sh) ?? sh.background(D, def), canvas: sh.canvasStrokes(D, def) };
      if (def.lay) text.ground = sh.groundStrokes(D, def, R); if (solids) text.solids = sh.solidStrokes(D, def); if (sky) text.sky = sh.skyStrokes(D, def); if (sprites) text.sprites = sh.sprites(D, def);
      return Object.assign(text, def.programs?.(D, def, sh, R));                      // a world may bring its own instead of one of these: compile only what will be used
    };
    // What the shaders will most likely say; once the strokes are laid it is certain, and what turned out differently is compiled again.
    await wait(on.scene); if (gone()) return; let text = {}; try { text = texts(def.solids || files.scene.behind, on.sky && def.sky !== false, on.sprites); } catch { /* it needs what setup() finds out */ } for (const k in text) { jobs[k] = compile(text[k], k); await caughtUp(); if (gone()) return; }
    await wait(laid); if (gone()) return; const own = Object.keys(def.files ?? {}).filter((k) => on[k] && !this.read.has(k) && !PICTURES.some((p) => p[1] === k) && /\.(jpg|webp)$/.test(def.files[k])); ahead.add(...own.map((k) => files[k]));
    const sure = texts(this.solidData?.length, this.skyData, this.spriteData); for (const k in jobs) if (!sure[k] || sure[k].join() !== text[k].join()) { jobs[k].drop(); delete jobs[k]; } for (const k in sure) jobs[k] ??= compile(sure[k], k);
    await Promise.all(tasks); if (gone()) return; this.tex = PICTURES.flatMap(([u]) => this.tex.filter((t) => t[0] === u)); if (this.tab) this.tex.push([UNIT.uTab, texture(this.tab, { data: [512, 2] })]);
    while (!gone() && Object.values(jobs).some((j) => j.busy())) await new Promise((r) => setTimeout(r, 12)); if (gone()) return;
    const P = {}; for (const k in jobs) { P[k] = jobs[k].done(); await caughtUp(); if (gone()) return; }
    const B = { canvas: buffer(this.canvasData, [4, 4], true) }; if (this.solidData?.length) B.solids = buffer(this.solidData, [4, 4, 4, 4], true); if (this.skyData) B.sky = buffer(this.skyData, [4, 4, 1], true); if (this.spriteData) B.sprites = buffer(this.spriteData, [4, 4, 4], true, gl.DYNAMIC_DRAW);
    // hang: another of the world's own pictures, by its name in files, into the slot of that name; most: its longest side; the rest as for texture(). Gives back the texture, or nothing when the world was given up meanwhile.
    this.P = P; this.B = B; await def.build?.(this, { gl, UNIT, texture, buffer, unpack: (blob, most) => ahead.take(blob, most), gone, addTexture: (u, t) => this.tex.push([u, t]), hang: async (slot, k, { most, ...o } = {}) => put(UNIT[slot], await ahead.take(files[k], most), o) });
  }
  // Nobody wants it there any more. True when all of it is, and can go now.
  #drop() { const { is, done, quit } = this.card; if (is === 'hanging') { this.card = { is: 'dropped', done }; quit(); } if (is === 'ready') this.card = OFF; return is === 'ready'; }
  // The card has gone, and whatever was on it, also what a build at work has made so far. Resolves once nothing works on this world any more.
  stop() { const { done } = this.card; this.#drop(); this.#forget(); return done; }
  // Give the card's memory back. load() has kept the files, so build() can hang it again quickly. While a build is at work, what it has made stays with it until it stops.
  free() { if (this.#drop()) this.#clear(); }
  #forget() { this.tex = []; this.B = {}; this.P = {}; }
  #clear() { this.def.free?.(this); for (const [, t] of this.tex) gl.deleteTexture(t); for (const k in this.B) { gl.deleteBuffer(this.B[k].b); gl.deleteVertexArray(this.B[k].a); } for (const k in this.P) if (this.P[k]) gl.deleteProgram(this.P[k].p); this.#forget(); }
  // Pictures standing in this world, for trodden() in the ground shader: canvas centre, half width, facing.
  doors() { const d = this.doorData ??= new Float32Array(16); d.fill(0); this.kids.slice(0, 4).forEach(({ pose: p, D }, i) => d.set([p.x + 3.2 * Math.sin(p.yaw), p.z + 3.2 * Math.cos(p.yaw), D.hung.HW, p.yaw], i * 4)); return d; }
  updateSprites() { if (this.B.sprites) refill(this.B.sprites, this.spriteData); }
  // Point a program at this camera, and tell it whatever else it should know. V: { pos, r, u, f, foc, t, mode, clip, res, k }.
  use({ p, u, tell }, V, more) {
    gl.useProgram(p); tell({ ...eyes(V), uClip: V.clip, uT: V.t, uTime: this.time, uCalm: calm, uMode: V.mode, ...this.def.uniforms?.(u, this, V, gl), ...more }); return u;
  }
  bind() { for (const [u, t] of this.tex) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); } }
  drawCanvas(V, show = 1) { layStrokes(this.use(this.P.canvas, V, { uShow: show }), this.B.canvas); }
  draw(V) {
    const { P, B, def } = this; this.bind();
    gl.depthFunc(gl.ALWAYS); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); this.use(P.bg, V); triangles();
    gl.depthFunc(gl.LEQUAL); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (P.sprites) { this.use(P.sprites, V); cards(B.sprites, B.sprites.n, 6); }
    if (P.ground && V.t > .3) { this.use(P.ground, V, { uCov: quality.cover * (def.cover ?? 1), uDoor: this.doors() }); rings(P.ground, def.rings); }
    if (P.solids && V.t > .3) { this.use(P.solids, V, { uFull: (def.full ?? 16) * quality.cells / 64 }); cards(B.solids); }
    def.draw?.(this, V, gl);
    if (P.sky && V.t > .3) { this.use(P.sky, V); laySky(B.sky); }          // before the canvas, whose own sky strokes lie on top of these
    this.drawCanvas(V, def.show?.(this) ?? 1); def.late?.(this, V, gl);     // late: marks painted over his canvas
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
  }
  // Called every frame while the world is in sight. me: { x, y, z, right } in this world's metres, or null when nobody is inside.
  step(dt, me) { this.time += dt; this.def.step?.(this, dt, me, calm); }
  reset() { this.time = 0; if (this.laid) this.def.reset?.(this); }           // nothing to put back before setup() has run
}
