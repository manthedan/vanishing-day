import { $, canvas, gl, say, fail, clamp, inward, outward } from './engine/gl.js';
import { World, quality, hand } from './engine/world.js';
import { scene, render, prepare, rebuild, fetchThumb, fill, takeDown, openness } from './engine/scene.js';
import { S, on, move, place, walk, startTour, askTour, stopTour, facing, front, toHall, tourOf, eyeHeight } from './engine/visitor.js';
import { Gallery } from './worlds/gallery/world.js';
import { Sound } from './engine/sound.js';
import { programme, licences } from './music/programme.js';
import * as museum from './museum.js';

const ask = new URLSearchParams(location.search), only = ask.get('world')?.split(','), hall = only ?? museum.hall, inside = only ? {} : museum.inside;   // ?world=name hangs just that one, for working on it; &full never lowers the quality

// Browsers can take the graphics card away (at start-up, after sleep) and give it back a moment later. Wait for it, then rebuild.
let lost = true, waiting = 0, running = false, card = 0;                 // lost: there is no card to draw on, or not everything that all worlds share is on it yet. card: how many there have been
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; clearTimeout(waiting); waiting = setTimeout(() => say('The graphics card let go of the picture. Reload the page to hang it again.'), 6000); });
canvas.addEventListener('webglcontextrestored', () => { clearTimeout(waiting); if (S.world) open(); });            // before the first picture has come there is nothing to hang yet: the page opens by itself then

// ---------- hanging the pictures ----------
// To hang, a picture needs what museum.js says of it and its flat.jpg. Its world comes when you come near.
const W = scene.worlds, root = scene.root = new Gallery(), bar = (x) => { $('bar').style.transform = `scaleX(${x})`; }, hanging = (x) => bar(.1 + .8 * x);
for (const name of [...hall, ...Object.values(inside).flat().map((c) => c.world)]) { const known = museum.pictures[name]; if (known) W.set(name, new World(name, known, () => import(`./worlds/${name}/world.js`))); else say(`${name}: museum.js has no picture of that name.`); }
for (const [name, list] of Object.entries(inside)) for (const { world, at, yaw } of list) {
  const p = W.get(name), c = W.get(world); c.parent = p; p.kids.push(c); c.at = at; c.pose = { x: at[0] - 3.2 * Math.sin(yaw), z: at[1] - 3.2 * Math.cos(yaw), y: 0, yaw };      // y: once p has come, and knows how high its ground is there
}
try { if (!gl.isContextLost()) prepare(); } catch (e) { if (!gl.isContextLost()) throw e; }      // the card can go at any moment; then open() makes them again
const hung = hall.map((n) => W.get(n)).filter(Boolean), coming = new Set(W.values()), buttons = new Map(); let lines = 0;
// Fetch one picture. One that can't be had is left off the wall, and so is what stands inside it.
async function come(w) {
  coming.delete(w); try { await fetchThumb(w); if (!lost) fill(w); return true; } catch (e) { console.warn('not hung:', w.name, e); if (only) say(`${w.name}: ${e.message}`); for (const v of [...w.kids, w]) { v.card = { is: 'failed', why: e }; coming.delete(v); W.delete(v.name); buttons.get(v)?.remove(); takeDown(v); } if (w.parent === root) root.without(w); else if (w.parent) w.parent.kids = w.parent.kids.filter((v) => v !== w); return false; }
}
while (hung.length && !await come(hung[0])) hung.shift(); if (!hung.length) fail('The paintings didn’t load. Reload the page to try again.');
root.hang(hung); S.world = root;
// The others come after it, nearest first. While the files of the first world are on their way the line is for them, and only the pictures just beside you come too; then one at a time, and four once that world is ready.
function fetchRest(anyway = false) {
  const is = (...how) => [...W.values()].some((w) => how.some((h) => w[h])), here = anyway || is('here', 'failed'), most = is('ready', 'failed') ? 4 : 1; while (coming.size && lines < most) { const w = [...coming].reduce((a, b) => (distance(b) < distance(a) ? b : a)); if (!here && distance(w) > 8) return; lines++; come(w).then(() => { lines--; fetchRest(); }); }
}

// Worlds load as you come near them, and the ones you left longest ago give their memory back.
let busy = null; const KEEP = hand ? 3 : 5; let stirred = false; const stance = () => [S.world.name, S.x, S.z, S.yaw, S.pitch].join();
function distance(w) { if (w === S.world) return -2; if (w === S.world.parent) return -1; if (w.parent === S.world) { const [x, , z] = inward(w.pose, [S.x, 0, S.z]); return Math.hypot(x, z - 3.2); } const [a, b] = toHall(w, 0, w.D.ZC), [c, d] = toHall(S.world, S.x, S.z); return 20 + Math.hypot(a - c, b - d); }
function stock() {
  const goals = S.tour?.goals ?? [], order = [...W.values()].filter((w) => !w.failed).map((w) => [distance(w) - (goals.includes(w) ? 30 : 0), w]).sort((a, b) => a[0] - b[0]);
  // Never hang what would be given back at once: standing still in the middle of the hall, more pictures are near than may stay.
  // And who has only opened the page gets the one picture they look at (12 MB in all, not 43): the others come once they turn, walk or are walked.
  stirred ||= !!S.tour || stance() !== start; const next = order.slice(0, KEEP).find(([d, w], i) => (stirred || w === hung[0]) && !w.ready && !w.building && w.thumb && (d < 14 || i < 2))?.[1];
  if (next && !busy) { next.load(next === S.world ? hanging : undefined).catch(() => {}); busy = next.build().catch(() => {}).finally(() => { busy = null; tock = 0; }); }
  // While one is being hung the line may be idle: the files of the next can come already. But the first world has everything to itself.
  else if (next && !coming.size && !lines && order.some(([, w]) => w.ready) && order.every(([, w]) => !w.brought || w.here)) next.bring().catch(() => {});
  order.filter(([, w]) => w.ready).slice(KEEP).forEach(([, w]) => w.free());
}

// ---------- controls ----------
const keys = new Map(), sound = new Sound(); const thumbs = new Set(); let drag = null;
const turn = (dx, dy, k) => { S.yaw += dx * k; S.pitch = clamp(S.pitch - dy * k, -1.2, 1.35); };
// keys: which are down, by their place on the keyboard, and what each said it was when it went down. With Option held a key says something else when it comes up; and while Cmd is held a Mac doesn't tell us that a key came up at all, so then none counts as down.
addEventListener('keydown', (e) => { if (e.metaKey) keys.clear(); if (e.ctrlKey || e.metaKey || e.altKey || $('plan').open) return; const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { if (k !== 'shift') { stopTour(); e.preventDefault(); } keys.set(e.code, k); } });
// Lets go of everything that is held down: when the page loses the keyboard, when the list opens and when a guided walk begins. Otherwise you would walk on under the list, or once the walk is over.
const letGo = () => { keys.clear(); thumbs.clear(); fingers.clear(); feel(); };
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', letGo);
canvas.addEventListener('pointerdown', (e) => {
  stopTour(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId);
  if (e.pointerType === 'mouse' && !document.pointerLockElement && canvas.requestPointerLock) { try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* dragging still works */ } }
});
canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas) turn(e.movementX, e.movementY, .0022);
  else if (drag && e.pointerId === drag.id) { turn(-(e.clientX - drag.x), -(e.clientY - drag.y), .0045); drag.x = e.clientX; drag.y = e.clientY; }
});
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { if (e.pointerId === drag?.id) drag = null; });
document.addEventListener('pointerlockchange', () => document.body.classList.toggle('locked', document.pointerLockElement === canvas));
// thumbs: which of the two round buttons are held down, forward and back; and 'fast' while the thumb on the first has slid up, which hurries as Shift does.
// The place it is measured from comes along behind the thumb, so that the way back down is always short. Until somebody has hurried, the page says how.
// fingers: which finger holds each of them. A second one on the same button changes nothing.
const fingers = new Map(); let from = 0, known = false; const feel = () => { const fast = thumbs.has('fast'); known ||= fast; $('thumb').classList.toggle('fast', fast); $('faster').hidden = known || !thumbs.has('hold'); };
$('hold').addEventListener('pointermove', (e) => { if (e.pointerId !== fingers.get('hold')) return; const up = from - e.clientY; if (up > 40) { thumbs.add('fast'); from = Math.min(from, e.clientY + 60); } else if (up < 24) thumbs.delete('fast'); feel(); });
// Without a finger (a keyboard, a switch, a screen reader) there is only a click: that is a stride, and Enter held down walks on.
for (const n of ['hold', 'step']) {
  const b = $(n); let end = 0; const go = () => { stopTour(); thumbs.add(n); clearTimeout(end); };
  b.addEventListener('pointerdown', (e) => { if (fingers.has(n) && b.hasPointerCapture(fingers.get(n))) return; fingers.set(n, e.pointerId); if (n === 'hold') from = e.clientY; go(); feel(); b.setPointerCapture(e.pointerId); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, (e) => { if (e.pointerId !== fingers.get(n)) return; fingers.delete(n); thumbs.delete(n); if (n === 'hold') thumbs.delete('fast'); feel(); });
  b.addEventListener('click', (e) => { if (!e.detail) { go(); end = setTimeout(() => thumbs.delete(n), 600); } }); b.addEventListener('contextmenu', (e) => e.preventDefault());
}
const want = () => { const down = new Set(keys.values()), k = (...n) => n.some((x) => down.has(x)); return { z: k('w', 'arrowup') - k('s', 'arrowdown') + thumbs.has('hold') - thumbs.has('step'), x: k('d') - k('a'), turn: k('arrowright') - k('arrowleft'), fast: k('shift') || thumbs.has('fast') }; };

// A blink between places, so that jumping across the building doesn't look like a fault.
let blinking = false; function blink(then) { if (blinking) return; blinking = true; canvas.classList.add('blink'); setTimeout(() => { blinking = false; then(); }, 260); }
const before = (w, back = 4.1) => { stopTour(); const [p, x, z, yaw] = front(w, back); place(p, x, z, yaw, -.02); };
const outer = (w) => { while (w.parent && w.parent !== root) w = w.parent; return w; };
let last = hung[0];                                                    // the picture the visitor was with most recently
$('walk').addEventListener('click', () => { if (S.tour) return stopTour(); if (S.world === root) askTour(facing() ?? last); else { const w = outer(S.world); blink(() => { if (!$('plan').open) askTour(w, { lead: false }); }); } });
$('back').addEventListener('click', () => { const w = outer(S.world); if (w === root) return; blink(() => { stopTour(); for (const v of W.values()) v.reset(); before(w); }); });
$('sound').addEventListener('click', async () => { try { const x = await sound.toggle(); $('sound').textContent = x ? 'Turn sound off' : 'Turn sound on'; listen(); } catch { $('sound').textContent = 'Sound unavailable'; } });
document.addEventListener('visibilitychange', () => sound.wake()); for (const t of ['pointerup', 'keydown']) addEventListener(t, () => sound.wake());
// The pause key of a keyboard, a headphone or a locked phone does what the button does. And whenever a piece begins, a small label says for a while what it is.
for (const [k, on] of [['play', true], ['pause', false]]) navigator.mediaSession?.setActionHandler(k, () => { if (on && document.hidden) return; if ((sound.is !== 'off') !== on) $('sound').click(); else sound.wake(); });
let read = 0; sound.music.began = (p) => { $('tune').textContent = `${p.who}, ${p.title}, ${p.when}`; $('tune').classList.add('on'); clearTimeout(read); read = setTimeout(() => $('tune').classList.remove('on'), 9000); };
$('list').addEventListener('click', () => { stopTour(); letGo(); $('plan').showModal(); });
$('plan').addEventListener('click', (e) => { if (e.target === $('plan')) $('plan').close(); });
for (const w of W.values()) {
  const b = document.createElement('button'), i = document.createElement('img'), t = document.createElement('span'), a = document.createElement('small'); b.type = 'button'; i.src = w.base + 'flat.jpg'; i.alt = ''; i.loading = 'lazy'; t.textContent = w.def.about.title; a.textContent = w.parent === root ? w.def.about.who : `${w.def.about.who}. Inside ${w.parent.def.about.title}`; b.append(i, t, a); $('pictures').append(b); buttons.set(w, b);
  b.addEventListener('click', () => { $('plan').close(); blink(() => before(w)); });
}
$('list').hidden = W.size < 2; 
for (const { def: { about } } of W.values()) if (about.credit) { const p = document.createElement('p'), t = document.createElement('i'); t.textContent = about.title; p.append(t, ' ', about.credit); $('credits').append(p); }
for (const [n, m] of Object.entries(programme)) { const p = document.createElement('p'), t = document.createElement('i'), link = (text, to) => { const a = document.createElement('a'); a.textContent = text; a.href = to; a.target = '_blank'; a.rel = 'noopener'; return a; }; t.textContent = W.get(n)?.def.about.title ?? 'The hall'; p.append(t, ` ${m.who}, ${m.title} (${m.when}). ${m.why} Played by `, link(m.by, m.from), ', ', link(m.licence, licences[m.licence]), '.'); $('tunes').append(p); }

// There is more in the wheat than wheat. What it is stays where it is until somebody has walked in there, or has been before. ?day keeps it away, for tests that compare one visit with the next.
let after = null; const later = () => { if (only || after || ask.has('day')) return; after = import('./after/game.js').then((m) => m.begin({ root, W, hung, blink, before, outer, sound, letGo, buttons })).catch((e) => { console.warn('after hours:', e); after = null; }); };
on.cross = (w) => { document.body.classList.toggle('away', w !== root); if (w.name === 'field') later(); };
on.tour = (t) => { if (t) letGo(); document.body.classList.toggle('touring', !!t); $('walk').textContent = t ? 'Stop' : 'Walk me in'; };
function caption() { const w = S.world === root ? facing() : S.world; if (w) last = outer(w); const a = w?.def.about, text = a ? `${a.title}, ${a.who}` : ''; if ($('where').textContent !== text) $('where').textContent = text; }

// ---------- the loop ----------
function listen() {
  const w = S.world === root ? facing() : S.world; let near = 1; if (S.world === root && w) near = .22 * openness(inward(w.pose, [S.x, 0, S.z]), w.D.hung); sound.play(S.world.name, w?.def.sound, w ? near : 0, w?.time ?? 0);
}
let then = 0, slow = 0, tock = 0;
// You can only walk in, and look at, a world that is ready. Until it is (chosen from the list from far away, or the card has just come back) the picture stays hidden; if it can't be had, you are back before its picture in the hall.
let shown = true; function show(dt) {
  if (S.world.failed) before(outer(S.world)); const ready = S.world.ready; if (ready && !shown) S.y = eyeHeight(); shown = ready; canvas.classList.toggle('blink', blinking || !ready); $('loading').hidden = ready || blinking; if (ready) { move(dt, want()); render(S); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - then) / 1000; then = now; if (S.frozen || lost || gl.isContextLost()) return;      // the page is told that the card has gone a moment after it went
  show(Math.min(raw, .05)); if (now > tock) { tock = now + 300; fetchRest(); stock(); caption(); listen(); }
  // Slower machines get fewer pixels, then fewer strokes: every second or so spent below 27 frames a second takes one step down. Time spent hanging a new world doesn't count.
  slow = busy || ask.has('full') ? 0 : raw > 1 / 27 ? slow + Math.min(raw, .4) : Math.max(0, slow - raw * 2);
  if (slow > 1.1) { slow = 0; if (scene.scale > .5) scene.scale = Math.max(.5, scene.scale * .8); else if (quality.cells > 32) quality.cells -= 16; }
}
// Everything all worlds share goes on the card here: when the page opens, and again whenever the card comes back. Then stock() hangs the worlds.
// Nothing touches a new card before everything that was being built for the last one has come to its end: it would write into the wrong pictures.
async function open() {
  const mine = ++card; try {
    await Promise.all([...W.values()].map((w) => w.stop())); if (mine !== card || gl.isContextLost() || !rebuild()) return; lost = false;
  } catch (e) { if (gl.isContextLost()) return; say('Part of the painting didn’t load. Reload the page to try again.'); throw e; }   // opens again when the card comes back
  $('loading').hidden = $('note').hidden = true; document.body.classList.add('ready'); if (running) return;
  running = true; show(0); caption(); fetchRest(); stock(); requestAnimationFrame((t) => { then = t; frame(t); });
}
const [p0, x0, z0] = front(hung[0], 4.1); place(p0, x0 + .7, z0, -.075, -.02); on.cross(root); const start = stance();
const named = W.get(location.hash.slice(1)); if (named) before(named);
await open(); try { if (localStorage.getItem('after-hours')) later(); } catch { /* a browser that keeps nothing */ }

// For checking the picture from fixed spots, and for recording. Everything that is asked for here first waits until all pictures hang and all worlds know themselves.
const all = async () => { while (coming.size || lines) { fetchRest(true); await new Promise((r) => setTimeout(r, 20)); } await Promise.allSettled([...W.values()].map((w) => w.learn())); };
window.portal = {
  S, scene, quality, worlds: W, place, walk, tourOf, step: (dt) => move(dt, { x: 0, z: 0, turn: 0 }), render: () => render(S),
  // Wait until a world (and everything around it) can be drawn.
  async need(...names) { await all(); for (const n of names) { const w = W.get(n); if (!w) throw new Error('no world ' + n); await w.build(); } return true; },
  // Stop the clock and let whatever is being hung finish; keep just these worlds on the graphics card.
  async still() { S.frozen = true; stopTour(); await all(); while (busy) await busy; }, async only(...names) { for (const w of W.values()) if (!names.includes(w.name)) w.free(); return this.need(...names); },
  // Stand at (x, z) in a world's own metres, facing yaw (0 = into the picture, positive = to the right), and draw one still frame.
  // z up to the canvas plane counts as outside, looking in; pass { away: true } to stand behind the frame, inside the world.
  async pose(x, z, yaw = 0, pitch = 0, { world = hung[0].name, away, time = 20, steps = 0 } = {}) {
    S.frozen = true; stopTour(); await all(); const w = W.get(world); await this.need(world); for (let p = w.parent; p && p !== root; p = p.parent) await this.need(p.name); const { K, ZC } = w.D, inn = away ?? z > ZC;
    if (inn) place(w, x, z, yaw, pitch); else { const [px, , pz] = outward(w.pose, [x / K, 0, z / K]); place(w.parent, px, pz, yaw + w.pose.yaw, pitch); }
    for (const v of W.values()) { v.reset(); v.time = time; } render(S); for (const v of W.values()) if (v.ready) v.step(0, null); for (let i = 0; i < steps * 10; i++) this.step(.1); render(S); return true;
  },
  record(world = hung[0].name) { S.frozen = true; startTour(W.get(world), { lead: false }); return S.tour.length; }, play() { S.frozen = false; },
};
