// After hours: a game that lies hidden in the museum. It comes when somebody has walked into the wheat, and shows itself only to who walks to where the paths stop.
// This file keeps what has happened (save), stands beside whichever world the visitor is in (live), hears what they touch, and gives out the touches of paint they find.
// The rules are in logic.js, what each picture hides in puzzles.js, the hall at night in hall.js, the last world in last.js, every word in words.js.
import { canvas, gl, clamp, ease, inward, random } from '../engine/gl.js';
import { calm } from '../engine/world.js';
import { scene } from '../engine/scene.js';
import { S, on, stopTour } from '../engine/visitor.js';
import * as things from './things.js';
import { TOUCHES, ORDER, SAID, LABELS, NOTHING, MADE, STILL, ENDINGS } from './words.js';
import { puzzles } from './puzzles.js';
import { hall } from './hall.js';
import { Last } from './last.js';
import { book, page } from './book.js';

const KEY = 'after-hours', NEW = { v: 1, night: false, has: [], on: [], book: false, red: 'sea', leaves: [], seen: {}, box: 'train', open: false, letter: 'wheat', ends: [], asked: [], shut: false, read: 0 };
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.v === 1 ? { ...structuredClone(NEW), ...s } : structuredClone(NEW); } catch { return structuredClone(NEW); } };
const el = (tag, more = {}, ...kids) => { const e = Object.assign(document.createElement(tag), more); e.append(...kids); return e; };

export class Game {
  constructor(ctx) {
    Object.assign(this, ctx, { save: read(), live: new Map(), offers: [], clock: 0, calm, things, el, S, scene, rnd: random(Date.now() & 0xffff) });
    this.blank = new Last(this); this.build(); this.hear();
    const { cross, walk } = on; on.cross = (w, from) => { cross(w, from); this.cross(w, from); }; on.step = (dt) => this.step(dt); on.walk = (w, x, z) => this.walk(w, x, z, walk); scene.after = (w, V, level) => this.draw(w, V, level); scene.over = (w, V) => { const t = this.live.get(w); if (t?.over && things.ready()) { things.begin(w, V); t.over(V); things.end(); } };
    canvas.addEventListener('webglcontextlost', () => { things.forget(); this.live.clear(); this.offers = []; this.cloud = null; }); this.dress();
  }
  put() { try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch { /* then it lasts as long as the page */ } }
  has(id) { return this.save.has.includes(id); }
  // Once and for all: copied into the daybook, with a line about it.
  see(what, line) { if (this.save.seen[what]) return false; this.save.seen[what] = 1; this.put(); if (line) this.say(line); this.chime(2); this.news(); return true; }

  // ---------- the page: one line of text, a mark in the middle, the daybook, the tray before the canvas ----------
  build() {
    document.head.append(el('style', { textContent: page }));
    this.line = el('p', { id: 'aside', ariaLive: 'polite' }); this.mark = el('i', { id: 'mark', ariaHidden: 'true' }); this.tray = el('div', { id: 'tray', hidden: true }); this.fade = el('div', { id: 'fade', hidden: true });
    this.open = el('button', { id: 'daybook', type: 'button', textContent: 'Daybook', hidden: true }); this.open.addEventListener('click', () => this.read()); document.getElementById('list').addEventListener('click', () => this.lights()); document.getElementById('sound').after(this.open);
    this.dialog = el('dialog', { id: 'book' }); this.dialog.setAttribute('aria-label', 'Daybook'); this.dialog.addEventListener('click', (e) => { if (e.target === this.dialog) this.dialog.close(); }); document.body.append(this.mark, this.tray, this.line, this.dialog, this.fade);
    this.again = el('p', { id: 'lights', hidden: true }); document.getElementById('about').before(this.again);
  }
  say(text, long = 0) { clearTimeout(this.hush); this.line.textContent = text; this.line.classList.add('on'); this.hush = setTimeout(() => this.line.classList.remove('on'), long || 2600 + text.length * 60); this.said = text; }
  chime(n = 1, base = 392) { [0, 7, 12, 16, 19].slice(0, n).forEach((k, i) => this.sound.note(base * 2 ** (k / 12), 1.8, .06, i * .13)); }
  thud() { this.sound.note(92, .5, .14, 0, 'triangle'); this.sound.note(61, .7, .12, .03); }
  news() { this.open.classList.add('new'); }
  read() { this.open.classList.remove('new'); if (document.pointerLockElement) document.exitPointerLock(); this.letGo(); stopTour(); book(this); }

  // ---------- day and night ----------
  // Hang the hall for what it is now: the ordinary museum, the same after hours, the evening after the lamps were put out for good.
  dress() {
    this.closing = null; const { save: s, root, blank } = this, made = s.ends.includes('theirs'), night = s.night, extra = night || made, order = this.hung.filter((w) => w !== blank && this.W.has(w.name)); this.hours = night ? 'night' : 'day';
    if (extra) { const at = root.hung.includes(blank) ? -1 : order.length - 1; if (at >= 0) { order.splice(at, 0, blank); this.W.set(blank.name, blank); blank.hang(); root.hang(order); root.again(); } }
    else if (root.hung.includes(blank)) { this.W.delete(blank.name); blank.free(); root.hang(order); root.again(); }
    blank.def.about = s.letter === 'theirs' ? MADE : made ? { ...MADE, ...STILL } : NOTHING; root.night = night && !s.shut ? 1 : 0; root.def = night && !s.shut ? { light: [.40, .42, .55] } : {}; scene.shut = s.shut; const words = night && !s.shut ? LABELS : {}; root.relabel({ words, letter: s.letter === 'wheat' && !night && !this.met, whole: s.shut });
    document.body.classList.toggle('after', night); this.open.hidden = !night || !s.book; this.lights(); blank.paint(); for (const w of [...this.live.keys()]) this.drop(w); this.offers = []; this.tray.hidden = true;
  }
  // What was put into a world, taken out again, with what it has on the graphics card.
  drop(w) { const t = this.live.get(w); this.live.delete(w); if (t) things.empty(t.bag); }
  // In the list of paintings: the switch between the two museums. Nobody sees it before they have found the other one.
  lights() { const { night, letter } = this.save; this.again.hidden = !night && letter === 'wheat'; this.again.replaceChildren(night ? 'It is after hours. ' : 'It was after hours in here. ', el('button', { type: 'button', textContent: night ? 'Open the museum again' : 'Put the lamps out again', onclick: () => { document.getElementById('plan').close(); if (night) this.day(); else this.blink(() => { this.save.night = true; this.put(); this.before(this.hung[0]); this.dress(); }); } }));
    // The canvas in the empty bay stands in the list too, once it has been found.
    if (!this.save.ends.includes('theirs') && !(night && this.save.seen.bay)) return void this.entry?.remove(); const { who, title } = this.blank.def.about; this.entry ??= el('button', { type: 'button', onclick: () => { document.getElementById('plan').close(); this.blink(() => this.before(this.blank)); } });
    this.entry.replaceChildren(el('img', { src: this.blank.thumb.toDataURL('image/jpeg', .8), alt: '' }), el('span', { textContent: title }), el('small', { textContent: who })); document.getElementById('pictures').append(this.entry);
  }
  night() { if (this.save.night) return; this.save.night = true; this.put(); this.dress(); }
  day() { this.closing = null; this.blink(() => { this.dialog.close(); this.save.night = this.save.shut = false; this.put(); if (this.S.world !== this.root) this.before(this.outer(this.S.world)); this.dress(); }); }
  restart() { this.closing = null; this.blink(() => { this.dialog.close(); this.before(this.hung[0]); this.met = false; Object.assign(this.save, structuredClone(NEW)); this.put(); this.dress(); }); }
  // The three ways it can end. what: ours, theirs or free. First one sees it happen where one stands, for so many seconds; then comes the last page.
  finish(what, long) { if (this.closing || this.save.letter !== 'mine') return; this.closing = { what, long, t: 0, w: S.world, yaw: S.yaw, from: [S.x + Math.sin(S.yaw) * .9, S.y - .35, S.z + Math.cos(S.yaw) * .9] }; }
  close(dt) { const c = this.closing; if (!c || c.done) return; const was = c.t; c.t += dt; if (c.what !== 'free' && was < 1.5 && c.t >= 1.5) { this.thud(); this.chime(3, 262); } if (c.t < c.long && S.world === c.w) return; c.done = true; this.end(c.what); }
  end(what) {
    const s = this.save, { title, text } = ENDINGS[what]; if (!s.ends.includes(what)) s.ends.push(what); s.letter = what === 'ours' ? 'ours' : what === 'theirs' ? 'theirs' : 'free'; s.shut = what === 'ours'; s.night = what === 'ours'; this.put(); this.letGo(); stopTour(); this.dialog.close(); document.getElementById('plan').close(); if (document.pointerLockElement) document.exitPointerLock();
    this.fade.replaceChildren(el('div', {}, el('h2', { textContent: title }), ...text.map((t) => el('p', { textContent: t })), el('button', { type: 'button', textContent: 'Go on', onclick: () => { this.fade.classList.remove('on'); setTimeout(() => { this.fade.hidden = true; }, 900); setTimeout(() => this.say(ENDINGS[what].after, 9000), what === 'theirs' ? 3600 : 900); } }))); this.fade.hidden = false; requestAnimationFrame(() => this.fade.classList.add('on'));
    this.chime(5, what === 'ours' ? 196 : 294); this.ending = setTimeout(() => { this.before(what === 'theirs' ? this.blank : this.hung[0]); this.dress(); this.fade.querySelector('button').focus(); }, 1500);
  }
  // Take the letter down again, from our wall or from theirs: then nothing is over yet.
  undo(line = SAID.wipe) { const s = this.save; s.shut = false; s.night = true; s.letter = 'mine'; this.put(); this.dress(); this.say(line, 7000); this.thud(); }

  // ---------- where the visitor is ----------
  cross(w, from) { if (w.name === 'field' && from === this.root && !this.met) { this.met = true; if (this.save.letter === 'wheat') this.root.relabel({ letter: false }); } this.live.get(from)?.leave?.(); if (w === this.root) this.drop(w); this.thing(w)?.enter?.(); this.tray.hidden = true; if (this.save.night) this.put(); }
  // What the game has put into world w; made when it is first needed.
  thing(w) {
    if (!w?.ready || (!this.save.night && w.name !== 'field' && w !== this.blank && !(w === this.root && this.save.ends.includes('theirs')))) return null; let t = this.live.get(w); if (t || !things.ready()) return t; const make = w === this.root ? hall : w === this.blank ? w.play : puzzles[w.name]; if (!make) return null;
    const bag = [], was = things.into(bag); try { t = make(this, w); } finally { things.into(was); } t.bag = bag; t.w = w; t.time = 0; t.spots ??= []; this.live.set(w, t); if (w === this.S.world) t.enter?.(); return t;
  }
  walk(w, x, z, plain) {
    if (!this.fade.hidden) return [S.x, S.z];                              // nobody walks about behind the last page
    if (scene.shut && w === this.root) for (const c of w.kids) { const a = inward(c.pose, [S.x, 0, S.z]), b = inward(c.pose, [x, 0, z]); if (a[2] < 2.95 && b[2] >= 2.95 && Math.abs(b[0]) < c.D.hung.HW + .2) { if (!this.told) { this.told = 1; this.say(SAID.shutPicture); } return [S.x, S.z]; } }
    const t = this.live.get(w), own = t?.walk?.(x, z, plain); return own === undefined ? plain(w, x, z) : own;
  }
  step(dt) {
    this.clock += dt; const w = S.world; if (!w.ready) return; this.thing(w); const right = [Math.cos(S.yaw), 0, -Math.sin(S.yaw)], me = { x: S.x, y: S.y, z: S.z, yaw: S.yaw, pitch: S.pitch, right };
    for (const [v, t] of this.live) if (v.ready && (v === w || v.seen >= scene.frame - 1)) { t.time = (t.time ?? 0) + dt; const was = things.into(t.bag); t.step?.(dt, v === w ? me : null); things.into(was); } else if (!v.ready) this.drop(v);
    for (const o of this.offers) { o.t += dt; if (o.w === w && o.t > .8 && Math.hypot(o.at[0] - S.x, o.at[2] - S.z) < 1.25 && Math.abs(o.at[1] - S.y) < 2.6) this.take(o); }
    this.close(dt); const spot = this.closing ? null : this.aim(document.pointerLockElement ? null : this.mouse); this.mark.classList.toggle('on', !!spot); canvas.style.cursor = spot && !document.pointerLockElement ? 'pointer' : '';
  }
  // How far the visitor looks away from a place: the cosine of the angle.
  looks(p) { const d = [p[0] - S.x, p[1] - S.y, p[2] - S.z], l = Math.hypot(...d) || 1; return (d[0] * Math.sin(S.yaw) * Math.cos(S.pitch) + d[1] * Math.sin(S.pitch) + d[2] * Math.cos(S.yaw) * Math.cos(S.pitch)) / l; }

  // ---------- touching ----------
  // spots: { at: [x, y, z], r: how big, reach: from how far, hit(), when() }. Whatever lies nearest to the line of sight counts.
  spots(w) { return [...this.live.get(w)?.spots ?? [], ...this.offers.filter((o) => o.w === w && o.t > .8).map((o) => ({ at: o.at, r: .5, reach: 6, hit: () => this.take(o) }))]; }
  ray(p) {
    const asp = canvas.clientWidth / Math.max(1, canvas.clientHeight), half = asp > 1 ? Math.min(Math.tan(.7), Math.tan(.47) * asp) : Math.tan(.61) * Math.max(asp, .55), a = p ? (p[0] / canvas.clientWidth * 2 - 1) * half : 0, b = p ? (1 - p[1] / canvas.clientHeight * 2) * half / asp : 0;
    const cy = Math.cos(S.yaw), sy = Math.sin(S.yaw), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), d = [sy * cp + cy * a - sy * sp * b, sp + cp * b, cy * cp - sy * a - cy * sp * b], l = Math.hypot(...d); return d.map((v) => v / l);
  }
  aim(p, slack = 0) {
    if (!this.live.size && !this.offers.length) return null; const d = this.ray(p); let best = null, least = 1e9; for (const s of this.spots(S.world)) {
      if (s.when && !s.when()) continue; const v = [s.at[0] - S.x, s.at[1] - S.y, s.at[2] - S.z], l = Math.hypot(...v), k = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (l > (s.reach ?? 3.2) || (k <= 0 && l > 1)) continue; const off = Math.sqrt(Math.max(0, l * l - k * k)) - (s.r ?? .3) - slack * l; if (off < 0 && off < least) { least = off; best = s; } } return best;
  }
  touch(p, slack = .03) { if (S.tour || this.closing || S.frozen && !this.test || !this.fade.hidden || document.querySelector('dialog[open]')) return false; const s = this.aim(p, slack); if (!s) return false; s.hit(); return true; }
  hear() {
    let down = null; canvas.addEventListener('pointerdown', (e) => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), locked: !!document.pointerLockElement, turn: [S.yaw, S.pitch] }; });
    canvas.addEventListener('pointerup', (e) => { const d = down; down = null; if (!d || d.id !== e.pointerId || performance.now() - d.t > 420) return; const far = d.locked ? Math.hypot(S.yaw - d.turn[0], S.pitch - d.turn[1]) * 200 : Math.hypot(e.clientX - d.x, e.clientY - d.y); if (far < 12) this.touch(d.locked ? null : [d.x, d.y], e.pointerType === 'mouse' ? .02 : .05); });
    canvas.addEventListener('pointermove', (e) => { this.mouse = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; });
    addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]') || !this.fade.hidden) return; const k = e.key.toLowerCase(), own = document.activeElement?.tagName === 'BUTTON' && document.activeElement !== canvas; if (k === 'e' || (k === 'enter' && !own)) this.touch(null, .08); if (k === 'b' && this.save.night) this.read(); });
  }

  // ---------- the touches of paint ----------
  offer(id, w, at) { if (this.has(id) || this.offers.some((o) => o.id === id)) return; this.offers.push({ id, w, at, t: 0 }); this.chime(3); }
  take(o) {
    this.offers = this.offers.filter((v) => v !== o); if (o.got) return o.got(); if (this.has(o.id)) return; this.save.has.push(o.id); if (o.id === 'sound') this.save.box = 'open'; this.put(); this.chime(5); this.say(TOUCHES[o.id].got, 8000); this.news();
  }
  draw(w, V, level) {
    if (!things.ready()) return; const t = level < 1 || w === this.root || w === this.blank ? this.thing(w) : this.live.get(w), mine = this.offers.filter((o) => o.w === w); if (!t?.draw && !mine.length) return;
    if (V.t <= .3) return; things.begin(w, V); if (t?.draw) { const was = things.into(t.bag); t.draw(V); things.into(was); } for (const o of mine) this.float(o); things.end();
  }
  // A touch of paint waiting to be taken: a few strokes that turn about each other.
  // Somewhere the visitor can walk to, about d metres before them, breast high.
  ahead(d = 2.4) {
    const { x, z, yaw, world: w } = S; for (const a of [0, .4, -.4, .8, -.8, 1.3, -1.3, 2, -2, 3]) { const p = [x + Math.sin(yaw + a) * d, z + Math.cos(yaw + a) * d], q = w.def.walk?.(...p, S, w) ?? p; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .3) return [q[0], w.height(...q) + 1.3, q[1]]; } return [x, S.y - .3, z];
  }
  float(o) {
    const T = this.clock, r = random(o.id.length * 7 + o.id.charCodeAt(0)), rows = [], k = ease(0, 1.2, o.t), c = TOUCHES[o.id]?.colour ?? o.colour; for (let i = 0; i < 16; i++) { const a = i * 2.4 + T * (.5 + .3 * r()) * calm, h = (r() - .5) * .5, R = (.10 + .20 * r()) * (1 + 2 * (1 - k)), p = [o.at[0] + Math.cos(a) * R, o.at[1] + h * R * 2.4 + .05 * Math.sin(T * 1.3), o.at[2] + Math.sin(a) * R]; rows.push(things.row(p, [-Math.sin(a), h, Math.cos(a)], .30, .085, c[i % c.length], { seed: r(), laid: k })); }
    this.cloud ??= things.store([], 64); this.cloud.n = things.again(this.cloud, rows); things.daubs(this.cloud, {});
  }

  // Where there is still something to be found: that is where the cat sits. In the order in which one leads to the next.
  next() {
    const s = this.save, has = (k) => s.has.includes(k), all = ORDER.every(has);
    if (s.letter !== 'bird' && s.letter !== 'wheat') return []; if (s.open) return ['nothing'];
    const out = []; if (s.leaves.length < 4 && s.has.length < 7) out.push('ejiri'); if (!has('quiet')) out.push('keitele'); if (!has('light')) out.push(s.seen.rockets ? 'stacks' : 'rocket'); if (!has('gold') && s.leaves.includes('wood')) out.push('birches'); if (!has('weight')) out.push('victoire'); if (!has('fright')) out.push('jungle'); if (!has('door')) out.push(s.seen.sign ? 'field' : 'jatte'); if (!has('cold')) out.push('winter'); if (!has('road')) out.push('sun');
    if (!has('sound')) out.push(s.box === 'mine' ? 'murnau' : s.red === 'sea' ? 'harbour' : 'train'); if (all) out.push(...(s.seen.border ? [] : ['shower']), ...(s.red === 'sea' ? ['harbour'] : s.red === 'lamp' ? ['train'] : []), 'nothing'); return out;
  }
}
export async function begin(ctx) { const g = new Game(ctx); if (globalThis.portal) globalThis.portal.after = g; return g; }
