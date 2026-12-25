// The museum without a browser: the real main.js, engine and hall from web/, run in node against a make-believe page, clock and graphics card.
// Nothing happens by itself here. Whatever the page is waiting for (a timer, a download, a picture being unpacked, the next frame) becomes a task, and step() runs exactly one of them, always in the same order. So a run is its list of outside events, and can be repeated.
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { inflateSync } from 'node:zlib';

export const ROOT = path.join(import.meta.dirname, '../..');
const sources = new Map(), source = (dirs, p) => { const key = dirs.join('|') + '|' + p; if (!sources.has(key)) sources.set(key, dirs.map((d) => { try { return readFileSync(path.join(d, p), 'utf8'); } catch { return null; } }).find((t) => t !== null) ?? (() => { throw new Error('no file ' + p); })()); return sources.get(key); };

// ---------- the graphics card ----------
// Knows every object made on it, which card it was made on (cards: how many there have been), and whether it was given back.
const KINDS = ['Texture', 'Buffer', 'Program', 'Shader', 'VertexArray', 'Framebuffer', 'Renderbuffer'];
const WRITES = ['texSubImage2D', 'texImage2D', 'texStorage2D', 'texSubImage3D', 'texStorage3D', 'texParameteri', 'texParameterf', 'generateMipmap', 'bufferData', 'bufferSubData', 'renderbufferStorage'];
// Who is at work: the build of a world, followed through all its pauses, or nobody in particular (a frame, the page itself).
export const who = new AsyncLocalStorage(); let builds = 0;
export function name(w) { const build = w.build; w.build = function () { return who.run(`build ${++builds} of ${w.name}`, () => build.call(w)); }; }
const NAMES = { ACTIVE_UNIFORMS: 'ACTIVE_UNIFORMS', LINK_STATUS: 'LINK_STATUS', TEXTURE0: 0, TEXTURE_2D: 'TEXTURE_2D', TEXTURE_2D_ARRAY: 'TEXTURE_2D_ARRAY' };
export class Card {
  live = new Set(); cards = 1; lost = false; calls = 0; made = 0; gone = 0; wrong = []; loseAt = 0; program = null; unit = 0; bound = new Map(); extras = new Set();
  // nulls: on a card that has gone, some browsers hand out null for a new object, others an object that does nothing.
  constructor({ nulls = false, onlost }) {
    this.nulls = nulls; this.onlost = onlost; const card = this;
    this.gl = new Proxy({}, { get(t, k) { if (typeof k !== 'string') return undefined; if (k in t) return t[k]; if (/^[A-Z]/.test(k)) return t[k] = k in NAMES ? NAMES[k] : /^TEXTURE\d+$/.test(k) ? +k.slice(7) : k; const f = card[k] ?? card.#plain(k); return t[k] = (...a) => { card.calls++; if (card.loseAt && card.calls === card.loseAt) card.lose(); return f.apply(card, a); }; } });
  }
  lose() { if (this.lost) return; this.lost = true; this.live.clear(); this.bound.clear(); this.onlost(); }
  giveBack() { this.lost = false; this.cards++; this.live.clear(); this.bound.clear(); this.extras.clear(); this.program = null; }
  #plain(k) {
    const made = k.match(/^create(\w+)$/)?.[1], gone = k.match(/^delete(\w+)$/)?.[1], bind = k.match(/^bind(\w+)$/)?.[1];
    if (KINDS.includes(made)) return () => { if (this.lost) return this.nulls ? null : { kind: made, card: -1 }; const o = { kind: made, card: this.cards, dead: false, by: who.getStore() }; this.live.add(o); this.made++; return o; };
    if (KINDS.includes(gone)) return (o) => { if (!o) return; if (o.kind !== gone) this.wrong.push(`${k} was given a ${o.kind}`); o.dead = true; this.gone++; this.live.delete(o); for (const [at, q] of this.bound) if (q === o) this.bound.delete(at); };
    if (bind === 'VertexArray') return (o) => { if (o) this.use(o, k); };
    // As on a real card: what can't be bound leaves in place what was bound before, and whatever is written next goes there.
    if (bind) return (at, o) => { if (this.lost) return; const slot = bind === 'Texture' ? `${at} ${this.unit}` : at; if (!o) this.bound.delete(slot); else if (this.use(o, k)) this.bound.set(slot, o); };
    if (WRITES.includes(k)) return (at) => { if (this.lost) return; const o = this.bound.get(/^tex|Mipmap/.test(k) ? `${at} ${this.unit}` : at), me = who.getStore(); if (o && me && o.by !== me) this.wrong.push(`${me} writes into a ${o.kind} of ${o.by ?? 'everybody'} (${k})`); };
    return () => undefined;
  }
  // Can it be used? In a frame it must be: drawing with something that was given back, or that was made on an earlier card, is a fault. A build that was overtaken may still try.
  use(o, how) { if (this.lost) return false; const bad = o.dead ? 'that was already given back' : o.card !== this.cards ? `from ${o.card < 0 ? 'a card that had gone' : 'an earlier card'}` : ''; if (bad && !who.getStore()) this.wrong.push(`${how}: a ${o.kind} ${bad}`); return !bad; }
  isContextLost() { return this.lost; }
  activeTexture(u) { this.unit = u; }
  useProgram(p) { if (p) this.use(p, 'useProgram'); this.program = p; }
  // A browser refuses these outright when they are given nothing.
  shaderSource(o) { if (!o) throw new TypeError("Failed to execute 'shaderSource': parameter 1 is not of type 'WebGLShader'"); }
  compileShader(o) { if (!o) throw new TypeError("Failed to execute 'compileShader': parameter 1 is not of type 'WebGLShader'"); }
  attachShader(p, o) { if (!p || !o) throw new TypeError("Failed to execute 'attachShader': parameter 1 is not of type 'WebGLProgram'"); }
  linkProgram(p) { if (!p) throw new TypeError("Failed to execute 'linkProgram': parameter 1 is not of type 'WebGLProgram'"); }
  // A mark in the line of what the card has been asked to do; it is reached the second time one looks. It is held like anything else, and has to be given back.
  fenceSync() { if (this.lost) return null; const o = { kind: 'Sync', card: this.cards, dead: false, by: who.getStore() }; this.live.add(o); return o; } deleteSync(o) { if (o) { o.dead = true; this.live.delete(o); } }
  getSyncParameter(o) { if (!o) throw new TypeError("Failed to execute 'getSyncParameter': parameter 1 is not of type 'WebGLSync'"); return this.lost || o.card !== this.cards ? null : (o.asked = (o.asked ?? 0) + 1) > 1 ? 'SIGNALED' : 'UNSIGNALED'; }
  // An extension belongs to the card it was asked of, as in Safari's engine: a new card knows nothing of it until it is asked again, and answers null.
  getExtension(n) { if (this.lost) return null; this.extras.add(n); return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 'COMPLETION' } : n === 'EXT_texture_filter_anisotropic' ? { TEXTURE_MAX_ANISOTROPY_EXT: 'ANISO' } : null; }
  // A program is ready the second time it is asked for.
  getProgramParameter(p, k) { if (!p) throw new TypeError("Failed to execute 'getProgramParameter': parameter 1 is not of type 'WebGLProgram'"); if (this.lost) return null; if (k === 'COMPLETION') return this.extras.has('KHR_parallel_shader_compile') ? (p.asked = (p.asked ?? 0) + 1) > 1 : null; return k === 'LINK_STATUS' ? true : 0; }
  getShaderInfoLog() { return ''; } getProgramInfoLog() { return ''; } getUniformLocation() { return this.lost ? null : {}; } getActiveUniform() { return this.lost ? null : { name: 'x' }; }
  getParameter(k) { return this.lost ? null : k === 'MAX_SAMPLES' ? 4 : null; } isTexture(o) { return !!o && !o.dead && !this.lost && o.card === this.cards; }
}

// ---------- the page ----------
class Thing {                                                          // anything in the page
  constructor(tag, page) { this.tag = tag; this.page = page; this.style = {}; this.on = {}; this.hidden = false; this.textContent = ''; this.open = false; this.children = []; this.names = new Set(); this.attributes = {}; const names = this.names; this.classList = { add: (n) => { names.add(n); }, remove: (n) => { names.delete(n); }, contains: (n) => names.has(n), toggle: (n, y = !names.has(n)) => { y ? names.add(n) : names.delete(n); return y; } }; this.clientWidth = 640; this.clientHeight = 360; this.width = 640; this.height = 360; }
  addEventListener(what, f, o) { (this.on[what] ??= []).push(f); }
  // An event reaches what listens here and then the window. It says what happened to it.
  fire(what, e = {}) { const ev = { type: what, target: this, key: '', code: '', pointerId: 1, pointerType: 'touch', clientX: 0, clientY: 0, prevented: false, preventDefault() { ev.prevented = true; }, ...e }; this.page.tap = ['click', 'pointerup', 'keydown'].includes(what); for (const f of [...this.on[what] ?? []]) this.page.guard(() => f(ev), what); this.page.tap = false; if (['pointerup', 'pointercancel'].includes(what)) this.letGo(ev.pointerId); return ev; }
  // Whoever has caught a finger hears of it until it lifts, or until the finger is taken away: then nobody says that it has lifted.
  setPointerCapture(id) { this.caught = id; } hasPointerCapture(id) { return this.caught === id; } letGo(id) { if (this.caught !== id) return; this.caught = null; this.fire('lostpointercapture', { pointerId: id }); }
  click() { this.fire('click'); }
  append(...c) { for (const o of c) if (o instanceof Thing) o.parent = this; this.children.push(...c); } remove() { this.parent.children = this.parent.children.filter((o) => o !== this); } setAttribute(k, v) { this.attributes[k] = String(v); } showModal() { this.open = true; } close() { this.open = false; }
  getContext(k) { return k === 'webgl2' ? this.page.card.gl : { fillRect() {}, fillText() {}, drawImage() {}, fill() {}, setTransform() {}, resetTransform() {}, rotate() {}, translate() {}, measureText: () => ({ width: 0 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(128) }) }; }
}
// What the page plays. value: where each volume is heading, at once. It may play as soon as it asks; with page.asked = [] it waits there for a yes or a no, and with 'none' there is nothing to play on.
// master: how loud the weather is. player, tune: the <audio> element with the music, and how loud that is.
class FakeAudio {
  sampleRate = 100; state = 'suspended'; #ran = 0; #from = 0; constructor(page) { this.page = page; }
  get currentTime() { return (this.#ran + (this.state === 'running' ? this.page.now - this.#from : 0)) / 1000; } #turn(state) { this.#ran = this.currentTime * 1000; this.#from = this.page.now; this.state = state; return Promise.resolve(); }
  createBuffer(c, n) { return { getChannelData: () => new Float32Array(n + 9001) }; } param() { return { value: 0, setTargetAtTime(v) { if (!Number.isFinite(v)) throw new TypeError(`Failed to execute 'setTargetAtTime': ${v} is not finite`); this.value = v; }, setValueAtTime(v) { this.value = v; } }; }
  node() { return { gain: this.param(), frequency: this.param(), Q: this.param(), connect(to) { this.to = to; }, start() {}, stop() {} }; } createBufferSource() { return this.node(); } createGain() { const g = this.node(); this.master ??= g.gain; return g; } createBiquadFilter() { return this.node(); }
  createOscillator() { this.blown = (this.blown ?? 0) + 1; return this.node(); } createMediaElementSource(el) { this.player = el; const n = this.node(); n.connect = (g) => { this.tune = g.gain; }; return n; }
  get destination() { return {}; } resume() { return this.state === 'running' ? Promise.resolve() : this.#turn('running'); } suspend() { return this.#turn('suspended'); }
}
// An <audio> element, as on a phone: the first time it only starts inside a tap. page.tune: how long, in seconds, whatever it is given lasts.
class FakePlayer extends Thing {
  #src; #at = 0; #from = 0; #end = 0; paused = true; #free = false; constructor(page, src) { super('audio', page); this.src = src; page.players.push(this); }
  get src() { return this.#src; } set src(s) { this.pause(); this.#src = s; this.#at = 0; } get duration() { return this.what ? this.page.tune : .1; } get what() { return this.#src?.name?.match(/music\/(.*)\.mp3$/)?.[1] ?? null; }
  get currentTime() { return Math.min(this.duration, this.#at + (this.paused ? 0 : (this.page.now - this.#from) / 1000)); } set currentTime(t) { this.#at = t; this.#from = this.page.now; this.#wait(); }
  play() { if (!this.#free && !this.page.tap) return Promise.reject(new Error('not now')); this.#free = true; if (this.paused) { this.paused = false; this.#from = this.page.now; if (this.#at >= this.duration) this.#at = 0; this.#wait(); } return Promise.resolve(); }
  pause() { if (this.paused) return; this.#at = this.currentTime; this.paused = true; this.#wait(); }
  #wait() { this.page.tasks = this.page.tasks.filter((t) => t.n + 1 !== this.#end); if (!this.paused) this.#end = this.page.later((this.duration - this.#at) * 1000, () => { this.pause(); this.fire('ended'); }, 'the music ends'); }
}

let sandbox = null, current = null;
const context = () => sandbox ??= vm.createContext({});
process.on('unhandledRejection', (e) => { if (current) current.errors.push('unhandled: ' + (e?.message ?? e)); else throw e; });
// Let every promise that can go on do so.
export const settle = () => new Promise((ok) => setImmediate(ok));

export class Page {
  now = 0; seq = 0; tasks = []; helpers = []; frame = null; errors = []; said = []; calm = 0; steps = 0; wrongs = [];
  // defs: { name: source text of a world.js }, or null for the worlds in web/. museum: { hall, inside, pictures }. files(url): what the server answers (null: there is no such file; 'cut': the line breaks; 'off': it breaks after the first bytes; 'never': nothing, ever; 'stuck': nothing after the first bytes; { late, then }: this, after so many milliseconds; { takes, size, then }: this, a little every second, for so many milliseconds). over: a folder whose files come before those in web/. programme: what is played where, instead of music/programme.js.
  constructor({ defs = null, museum = null, files, over = null, hand = false, nulls = false, search = '?full', tick = 50, eager = false, helper = '', hidden = false, asks = null, programme = null }) {
    Object.assign(this, { asks, programme, defs, museum, files, tick, dirs: [...over ? [path.resolve(over)] : [], path.join(ROOT, 'web')], over, hand, search, eager, helper }); this.hung = 0; this.clock = 0;
    this.card = new Card({ nulls, onlost: () => this.later(0, () => { this.told = this.view.fire('webglcontextlost').prevented; }, 'the page hears that the card has gone') });
    this.ids = {}; this.thing('note').hidden = true; this.view = this.thing('view'); this.view.id = 'view'; this.window = new Thing('window', this); this.document = new Thing('document', this); this.document.hidden = hidden; this.audio = []; this.players = []; this.held = new Set(); this.keyOf = {}; this.asleep = false; this.tune = 200; this.tap = false;
  }
  thing(id) { return this.ids[id] ??= new Thing(id, this); }
  guard(f, what) { try { return f(); } catch (e) { this.errors.push(`${what}: ${e.message}`); this.trace ??= e.stack; } }
  later(ms, run, what) { const t = { at: this.now + ms, n: this.seq++, run, what }; this.tasks.push(t); return t.n + 1; }
  globals() {
    const page = this, bitmap = (b) => new Promise((ok) => page.later(3, () => ok({ width: 64, height: 64, close() {} }), 'unpack ' + b?.name)), el = (t) => new Thing(t, page), hidden = () => page.document.hidden, loc = { search: this.search, hash: '' };
    // Asked for the time, the clock always says that a long while has passed, so that every place in the code that may pause does (eager: that none does).
    const performance = { now: () => (page.eager ? page.now : page.clock += 1000) };
    return { document: Object.assign(this.document, { getElementById: (id) => page.thing(id), createElement: el, body: this.thing('body'), pointerLockElement: null }), location: loc, matchMedia: (q) => ({ matches: q.includes('coarse') ? page.hand : false }), addEventListener: (w, f) => page.window.addEventListener(w, f), devicePixelRatio: 1, innerWidth: 640, innerHeight: 360, performance,
      requestAnimationFrame: (f) => { page.frame = { at: Math.max(page.now + page.tick, 0), run: f }; return 1; }, setTimeout: (f, ms = 0) => page.later(Math.max(hidden() ? 1000 : 1, ms), f, `timer ${ms}`), clearTimeout: (id) => { page.tasks = page.tasks.filter((t) => t.n + 1 !== id); },
      fetch: (url) => new Promise((ok, no) => { page.asks?.set(url, (page.asks.get(url) ?? 0) + 1); page.later(page.files(url)?.late ?? 5, () => { let f = page.files(url); const { takes, size } = f ?? {}; f = f?.then ?? f; if (f === 'never') return; if (f === 'cut') return no(new TypeError('Failed to fetch')); ok({ ok: f !== null, status: f === null ? 404 : 200, ...page.body(url, f, takes, size) }); }, 'download ' + url); }),
      TransformStream: class { constructor(o) { Object.assign(this, o); } }, AbortController: class { signal = {}; abort() { this.signal.onabort?.(); } },
      navigator: { vendor: '', mediaSession: { setActionHandler(k, f) { page.keyOf[k] = f; } } }, MediaMetadata: class { constructor(o) { Object.assign(this, o); } }, createImageBitmap: bitmap, MessageChannel: class { constructor() { this.port1 = {}; this.port2 = { postMessage: (data) => page.later(0, () => this.port1.onmessage({ data }), 'a message to itself') }; } }, Worker: this.worker(bitmap), Path2D: class {}, URL: class extends URL { static createObjectURL(b) { page.held.add(b); return b; } static revokeObjectURL(b) { page.held.delete(b); } }, Audio: class extends FakePlayer { constructor(src) { super(page, src); } }, AudioContext: class extends FakeAudio { constructor() { if (page.asked === 'none') throw new Error('no loudspeaker'); super(page); page.audio.push(this); } resume() { return page.asked ? new Promise((ok, no) => page.asked.push({ yes: () => super.resume().then(ok), no: () => no(new Error('not now')) })) : super.resume(); } }, URLSearchParams, structuredClone, Date: class extends Date { static now() { return page.now; } },
      // Numbers are unpacked by the browser: what goes through it comes out later, whole, or as a fault.
      Blob: class { constructor(parts) { this.parts = parts; } stream() { return { pipeThrough: ({ how }) => ({ how, parts: this.parts }) }; } }, DecompressionStream: class { constructor(how) { this.how = how; } },
      Response: class { constructor({ how, parts, take }) { if (take) for (const k of ['blob', 'json', 'text']) this[k] = () => take(k); else this.arrayBuffer = () => new Promise((ok, no) => page.later(1, () => { try { if (how !== 'deflate') throw new TypeError(`Unsupported compression format: '${how}'`); ok(new Uint8Array(inflateSync(Buffer.concat(parts))).buffer); } catch (e) { no(e); } }, 'unpack numbers')); } },
      console: { log() {}, warn: (...a) => page.said.push(a.map((x) => x?.message ?? x).join(' ')), error: (...a) => page.said.push(a.map((x) => x?.message ?? x).join(' ')) } };
  }
  // What comes of a file, in two pieces, or in one every second: whoever listens in hears them all.
  body(url, f, takes = 1, size = undefined) { const read = (transform) => (how) => new Promise((ok, no) => { const on = { enqueue() {} }; this.later(1, () => { transform('', on); if (f === 'off') return no(new TypeError('network error')); const end = this.now + takes, more = () => this.later(Math.min(1000, end - this.now), () => { transform('', on); if (this.now < end) return more(); ok(how === 'blob' ? { name: url, size } : how === 'json' ? structuredClone(f) : f); }, 'the rest of ' + url); if (f !== 'stuck') more(); }, 'the first of ' + url); }), take = read(() => {}); return { blob: () => take('blob'), json: () => take('json'), text: () => take('text'), body: { pipeThrough: ({ transform }) => ({ take: read(transform) }) } }; }
  // A helper of the page runs its own text, and hears and is heard a little later. helper: 'refused' (the page may have none), 'dumb' (can't unpack), or what become() has made of all of them.
  worker(bitmap) {
    const page = this; return class { constructor({ parts: [text] }) { if (page.helper === 'refused') throw new Error('no helpers here'); page.helpers.push(this); if (page.helper === 'dead') page.become('dead'); this.hear = new Function('createImageBitmap', 'postMessage', `let onmessage; ${text}; return onmessage;`)(page.helper === 'dumb' ? async () => { throw new Error('how?'); } : bitmap, (data) => page.later(1, () => { if (!this.gone && !['dead', 'mute'].includes(page.helper)) this.onmessage({ data }); }, 'the helper answers')); }
      postMessage(data) { page.later(1, () => { if (!this.gone) this.hear({ data }); }, 'the helper is asked'); } terminate() { this.gone = true; } };
  }
  // 'dead': it breaks off, and the page is told. 'mute': it doesn't answer any more, and nobody says so.
  become(how) { this.helper = how; if (how === 'dead') for (const h of this.helpers) this.later(1, () => { if (!h.gone) h.onerror({}); }, 'the helper dies'); }
  async start() {
    current = this; const c = context(); for (const k of Object.keys(c)) delete c[k]; Object.assign(c, this.globals()); c.window = c; c.globalThis = c; const made = new Map();
    const text = (p) => (p === 'museum.js' && this.museum ? `export const hall = ${JSON.stringify(this.museum.hall)}, inside = ${JSON.stringify(this.museum.inside ?? {})}, pictures = ${JSON.stringify(this.museum.pictures)};` : p === 'music/programme.js' && this.programme ? `export const licences = { free: 'https://free' }, programme = ${JSON.stringify(this.programme)};` : this.defs && /^worlds\/(?!gallery)/.test(p) ? this.defs[p.split('/')[1]] ?? (() => { throw new Error('no world ' + p); })() : source(this.dirs, p));
    const get = (p) => { if (!made.has(p)) made.set(p, new vm.SourceTextModule(text(p), { context: c, identifier: p, importModuleDynamically: async (s) => { const m = get(path.join(path.dirname(p), s)); if (m.status === 'unlinked') await m.link(link); if (m.status === 'linked') await m.evaluate(); return m; } })); return made.get(p); }, link = (s, from) => get(path.join(path.dirname(from.identifier), s));
    const main = get('main.js'); await main.link(link); this.done = main.evaluate(); this.done.catch((e) => { this.errors.push('main.js stopped: ' + e.message); }); await settle();
    this.modules = made; this.engine = made.get('engine/scene.js').namespace; this.visitor = made.get('engine/visitor.js').namespace; this.gljs = made.get('engine/gl.js').namespace; this.quality = made.get('engine/world.js').namespace.quality; return this;
  }
  get S() { return this.visitor.S; } get scene() { return this.engine?.scene; } get worlds() { return this.scene?.worlds; } get root() { return this.scene.root; }
  // Run the next thing the page is waiting for. asleep: nobody looks at it, and no frame comes. False when there is nothing at all.
  async step() {
    if (!this.named && this.worlds?.size) { this.named = true; for (const w of this.worlds.values()) name(w); }
    let t = null; for (const q of this.tasks) if (!t || q.at < t.at || q.at === t.at && q.n < t.n) t = q; this.steps++;
    if (this.frame && !this.asleep && (!t || this.frame.at < t.at)) { const f = this.frame; this.frame = null; this.now = Math.max(this.now, f.at); this.last = 'frame'; this.guard(() => f.run(this.now), 'frame'); await settle(); return true; }
    if (!t) return false; this.tasks.splice(this.tasks.indexOf(t), 1); this.now = Math.max(this.now, t.at); this.last = t.what; this.guard(t.run, t.what); await settle(); return true;
  }
  async until(yes, most = 20000) { const end = this.now + most; while (!yes()) { if (this.now > end || !(await this.step())) return false; } return true; }
  async pass(ms) { const end = this.now + ms; while (this.now < end && await this.step()); }
  // Wait until the museum has come to rest: nothing made or given back, nothing under way, for as long as it takes to look round five times. False when it never does.
  async rest(most = 60000) {
    const end = this.now + most; let from = this.now, was = ''; while (this.now < end) { if (!(await this.step())) return true; const is = `${this.card.made} ${this.card.gone} ${this.card.lost}`; if (is !== was || this.tasks.some((t) => t.what !== 'the music ends')) { was = is; from = this.now; } if (this.now - from > 1600) return true; } return false;
  }
  lose() { this.card.lose(); }
  // Only a page that asked for it gets the card back, and only once it has heard that it was gone.
  restore(ms = 1) { if (this.card.lost) this.later(ms, () => { if (!this.card.lost) return; if (!this.told) return this.restore(ms); this.card.giveBack(); this.told = false; this.view.fire('webglcontextrestored'); }, 'the card comes back'); }
  click(id) { return this.thing(id).fire('click'); }
  pick(name) { const b = this.thing('pictures').children[[...this.worlds.keys()].indexOf(name)]; return b.fire('click'); }
  key(what, key, o = {}) { return this.window.fire(what, { key, code: /^[a-z]$/i.test(key) ? 'Key' + key.toUpperCase() : key, ...o }); }
}

// ---------- what is on the card, and who holds it ----------
const isThing = (o) => o && typeof o === 'object' && KINDS.includes(o.kind) && 'card' in o;
export function heldBy(w) { const out = new Set(), look = (o, d) => { if (!o || typeof o !== 'object' || d < 0) return; if (isThing(o)) return void out.add(o); for (const v of Array.isArray(o) ? o : Object.values(o)) look(v, d - 1); }; for (const o of [w.tex, w.B, w.P, w.state, w.array, w.label]) look(o, 3); return out; }
// Everything on the card that no world knows about any more: only what all of them share may be left. (four programs, the picture being drawn, its copy, and one empty vertex array)
export const SHARED = { Program: 4, Framebuffer: 2, Renderbuffer: 2, Texture: 1, VertexArray: 1 };
export function strays(page) {
  const known = new Set(); for (const w of [page.root, ...page.worlds.values()]) { for (const o of heldBy(w)) known.add(o); for (const o of [w.small, ...Object.values(w.frame ?? {}).flatMap((m) => [m.a, m.b])]) if (o) known.add(o); }
  const n = {}; for (const o of page.card.live) if (!known.has(o)) n[o.kind] = (n[o.kind] ?? 0) + 1; return Object.entries(n).filter(([k, c]) => c > (SHARED[k] ?? 0)).map(([k, c]) => `${c - (SHARED[k] ?? 0)} ${k}`);
}
