#!/usr/bin/env node
// Does every law notice when it is broken? For each one, a copy of a file from web/ in which what upholds the law has been taken out, and the law must fail, by its own name.
//
//   node tests/invariants/witness.mjs             all of them, most of an hour
//   node tests/invariants/witness.mjs desk loss   those of these families
//   node tests/invariants/witness.mjs --law sound those whose law has this in it
import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { run } from './pool.mjs';
import { pack } from './toys.mjs';

const HERE = import.meta.dirname, ROOT = path.join(HERE, '../..'), WORLD = 'engine/world.js', SCENE = 'engine/scene.js', VISITOR = 'engine/visitor.js', GL = 'engine/gl.js', MAIN = 'main.js';
// Numbers in the first bytes of a picture.
const taller = (more) => (b) => { b.writeUInt32LE(b.readUInt32LE(21) + (more << 14), 21); return b; }, json = (f) => (b) => { const s = JSON.parse(b); f(s); return Buffer.from(JSON.stringify(s)); };
// [family, the law, what is taken out: [file, text, what stands there instead] or [file, bytes => bytes], ..., where the page has to look (world, case)]
export const WITNESSES = [
  ['life', 'no error on the page', [MAIN, 'if (ready) { move(dt, want());', 'if (S.world.hung !== false) { move(dt, want());']],
  ['life', 'no frame uses what was given back', [MAIN, 'await Promise.all([...W.values()].map((w) => w.stop()));', 'for (const w of W.values()) w.stop();']],
  ['life', 'a world that is ready has everything on the card', [WORLD, 'this.#drop(); this.#forget(); return done', 'return done']],
  ['places', 'no more worlds on the card than the budget', [MAIN, 'slice(KEEP).forEach', 'slice(KEEP + 2).forEach'], [MAIN, 'order.slice(0, KEEP).find', 'order.slice(0, KEEP + 2).find']],
  ['life', 'the world you stand in is ready', [MAIN, 'if (w === S.world) return -2;', 'if (w === S.world) return 1e4;']],
  ['places', 'every picture that stands open before you is ready', [MAIN, '(d < 14 || i < 2)', '(d < .5 || i < 1)']],
  ['places', 'the world outside the one you stand in is ready', [MAIN, 'if (w === S.world.parent) return -1;', 'if (w === S.world.parent) return 1e4;']],
  ['life', 'every picture hangs', [SCENE, 'w.hung = true; } scene.root.build', 'w.hung = w.parent === scene.root; } scene.root.build']],
  ['life', 'every picture hangs', [SCENE, 'w.stop(); w.frame = buildFrame(w.D);', 'w.stop(); w.hung = false; if (w.small) continue; w.frame = buildFrame(w.D);']],
  ['life', 'no world is given up that could be had', [WORLD, 'if (gone()) end = OFF; ', '']],
  ['life', 'a world that is not ready holds nothing on the card', [WORLD, 'jobs[k].drop(); this.#clear(); }', 'jobs[k].drop(); }']],
  ['life', 'nothing is on the card that no world knows of', [WORLD, 'if (gone()) return gl.deleteTexture(t);', 'if (gone()) return;']],
  ['life', 'the picture is shown and nothing asks to wait', [MAIN, "'webglcontextrestored', () => { clearTimeout(waiting);", "'webglcontextrestored', () => {"]],
  ['life', 'the page goes on drawing', [MAIN, 'if (ready) { move(dt, want()); render(S); }', 'if (ready && card < 2) { move(dt, want()); render(S); }']],
  ['places', 'the museum comes to rest', [MAIN, 'order.slice(0, KEEP).find', 'order.find']],
  ['life', 'the museum comes to rest', [GL, "  const late = gl.getExtension(", "  const late = compile.late ??= gl.getExtension("], [GL, 'COMPLETION_STATUS_KHR) === false', 'COMPLETION_STATUS_KHR) !== true']],
  ['life', 'no error on the page', [SCENE, 'H.pos[2] > 3.2 && w.parent.ready;', 'H.pos[2] > 3.2;']],
  ['downloads', 'the museum comes to rest', [GL, 'wary ? 30000 : 60000', '3e9']],
  ['downloads', 'who only opens the page pays for one world', [MAIN, '(stirred || w === hung[0]) && ', '']],
  ['places', 'who only opens the page gets the picture before them', [MAIN, '(stirred || w === hung[0])', '(stirred || !i)']],
  ['places', 'every picture that stands open before you is ready', [MAIN, 'stirred ||= !!S.tour || stance() !== start; ', '']],
  ['downloads', 'a world whose files are there hangs', [GL, 'if (!again) throw e; }', 'throw e; }']],
  ['desk', 'a thumb moves you its own way', [MAIN, 'if (!e.detail) { go();', 'if (e.detail > 1) { go();']],
  ['desk', 'a thumb slid up hurries', [MAIN, 'from = Math.min(from, e.clientY + 60);', '']],
  ['desk', 'a thumb slid up hurries', [MAIN, "if (n === 'hold') thumbs.delete('fast'); ", '']],
  ['life', 'who has lost the card is told so', [MAIN, 'lost = true; clearTimeout(waiting); waiting = setTimeout(', 'lost = true; clearTimeout(waiting); waiting = (() => {})(']],
  ['desk', 'the visitor is somewhere', [VISITOR, 'Math.max(1, Math.hypot(want.x, want.z))', 'Math.hypot(want.x, want.z)']],
  ['desk', 'a guided walk never jumps', [MAIN, 'const before = (w, back = 4.1) => { stopTour();', 'const before = (w, back = 4.1) => {']],
  ['desk', 'the page shows whether a walk is on', [VISITOR, 'S.yaw = turned(S.yaw); on.tour(null); }', 'S.yaw = turned(S.yaw); }']],
  ['desk', 'you get where you chose to go', [MAIN, "$('plan').close(); blink(() => before(w)); }", "$('plan').close(); blink(() => before(outer(w))); }"]],
  ['desk', 'sound that is off cannot be heard', [MAIN, "setAttribute('aria-pressed', x); listen(); }", "setAttribute('aria-pressed', x); }"]],
  ['desk', 'sound that is on is as loud as the place you are in', [MAIN, 'stock(); caption(); listen(); }', 'stock(); caption(); }']],
  ['desk', 'after a guided walk you stand where it left you', [VISITOR, 'S.vx = S.vz = 0; S.tour = {', 'S.tour = {']],
  ['desk', 'every guided walk comes to an end', [VISITOR, 'if (held && next.failed) return stopTour();', '']],
  ['desk', 'nothing pressed, nothing moves', [MAIN, 'if (e.metaKey) keys.clear();', '']],
  ['desk', 'a key moves you', [MAIN, "e.altKey || $('plan').open)", "e.altKey || $('plan'))"]],
  ['card', 'whoever asked for a world hears about it', [WORLD, "this.card = { is: 'dropped', done }; quit(); }", "this.card = { is: 'dropped', done }; }"]],
  ['card', 'no error, and nothing written into what isn\'t its own', [WORLD, 'ahead.end(); me.quit(); await Promise.allSettled(tasks);', 'ahead.end(); me.quit();']],
  ['card', 'whoever asked for a world hears about it', [GL, 'late: setTimeout(dismiss, PATIENCE)', 'late: 0']],
  ['card', 'whoever asked for a world hears about it', [GL, 'for (const n of [...asked.keys()]) answer(n);', '']],
  ['life', 'no error on the page', [MAIN, 'if (S.world) open(); });', 'if (scene.root) open(); });']],
  ['life', 'no error on the page', [MAIN, 'catch (e) { if (!gl.isContextLost()) throw e; }', 'catch (e) { throw e; }']],
  ['downloads', 'who gets no museum is told so', [GL, "$('note').textContent = m; $('note').hidden = false;", '']],
  ['downloads', 'the page opens when any picture can be shown', [MAIN, "catch (e) { console.warn('not hung:', w.name, e);", "catch (e) { throw e;"]],
  ['downloads', 'everything whose picture can be shown is in the museum', [MAIN, 'W.delete(v.name); ', '']],
  ['downloads', 'everything whose picture can be shown is in the museum', [GL, 'if (!again) throw e; }', 'if (!again || window.early) throw e; }']],
  ['downloads', 'what index.html asked for is not asked for again', [GL, 'delete window.early[url]; return r;', 'delete window.early[url];']],
  ['downloads', 'nothing is on the card that no world knows of', [MAIN, ' takeDown(v);', '']],
  ['downloads', 'a world whose files are there hangs, whatever is wrong', [MAIN, '[...W.values()].filter((w) => !w.failed)', '[...W.values()].filter((w, i, all) => !all.some((v) => v.failed))']],
  ['downloads', "a world that lacks a file isn't shown as if it were whole", [WORLD, ': file)(this.base + f);', ": file)(this.base + f).catch((e) => { if (f.endsWith('.json')) throw e; });"]],
  ['downloads', "what can't be had is not asked for over and over", [WORLD, "catch (why) { end = { is: 'failed', why }; }", 'catch {}']],
  ['files', 'index.html asks beforehand for the code it takes to open', ['index.html', '<link rel="modulepreload" href="engine/frame.js">', '']],
  ['files', 'index.html asks beforehand for the first picture', ['index.html', "fetch('worlds/field/flat.jpg')", "fetch('worlds/sun/flat.jpg')"]],
  ['files', 'every file a world names is there', ['worlds/jatte/world.js', "figures: 'figures.webp'", "figures: 'figure.webp'"]],
  ['files', 'what a build wrote is packed', ['worlds/jatte/bathers.bin', () => Buffer.alloc(14)]],
  ['files', 'the picture has the shape of its frame', ['worlds/sun/flat.jpg', (b, file) => file('worlds/shower/flat.jpg')]],
  ['files', 'the frame in museum.js is the one the picture was measured in', ['museum.js', 'HOR: 358', 'HOR: 361']],
  ['files', 'the library of strokes has the size it says', ['worlds/sun/scene.json', json((s) => { s.atlas.size[0]++; })]],
  ['files', 'every stroke of the canvas lies in the picture, in front of the painter', ['worlds/shower/canvas.bin.json', () => Buffer.from(pack([[800, 800, 0, 90, 20, 0, 1, 1]]))]],
  ['files', 'every stroke of the canvas lies in the picture', ['worlds/shower/canvas.bin.json', () => Buffer.from(pack([[800, 800, 0, 90, 20, 900, 1, 1], [800, 800, 0, 90, 20, 900, 1, 0]]))]],
  ['files', 'the sky is twice half as high as it is wide', ['worlds/train/sky.webp', taller(1)]],
  ['files', 'no more than four pictures stand in a world', ['museum.js', "  field: [{ world: 'garden'", "  field: [...['sun', 'murnau', 'winter'].map((world, i) => ({ world, at: [40 + 9 * i, 40], yaw: 0 })), { world: 'garden'"]],
  ['files', 'packed numbers are whole', ['worlds/jatte/bathers.bin.json', (b) => Buffer.from(JSON.stringify(JSON.parse(b).slice(0, -4)))]],
  ['files', 'packed numbers are whole', ['worlds/shower/canvas.bin.json', () => Buffer.from(pack([[800, 800, 0, 90, 20, 900, 1, 1]], 8))]],
  ['files', 'a stroke on the page is the one that was written', [GL, 'c[o + 5] = z[i * 4 + 3] / 100', 'c[o + 5] = z[i * 4 + 3] / 101']],
  ['files', 'packed numbers come out as they went in', [GL, 'for (let i = j; i < all.length; i += row)', 'for (let i = 0; i < all.length; i += row)']],
  ['files', 'packed numbers come out as they went in', [GL, 't.slice(i, i + 65536)', 't.slice(i, i + 65532)']],
  ['files', 'a colour keeps its value on the way to the card', ['engine/brush.js', 'Math.round(g * 128)', 'Math.round(g * 127)']],
  ['files', 'putting rows in order loses none', [GL, '(a + same[a]++) * n', '(a + same[a]) * n']],
  ['files', 'what is left out was not the nearest', ['worlds/harbour/plan.js', 'T * 1.5', 'T * .5']],
  ['files', 'what is left out was not the nearest', ['worlds/jungle/grow.js', 'far = m + .55;', 'far = m;']],
  ['wiring', 'the card has nothing to complain about', [WORLD, 'gl.depthFunc(gl.LEQUAL); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);', 'gl.depthFunc(gl.LEQUALS); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);'], 'sun'],
  ['wiring', 'something is drawn with a program', [WORLD, 'gl.useProgram(P.p); P.tell({ ...eyes(V), uClip', 'gl.useProgram(null); P.tell({ ...eyes(V), uClip'], 'sun'],
  ['wiring', 'a whole number of marks is drawn', [WORLD, 'for (const b of bs) cards(b);', 'for (const b of bs) cards(b, b.n + .5);'], 'sun'],
  ['wiring', 'every number a shader asks for has been given to it', [WORLD, 'uCalm: calm, ', ''], 'murnau'],
  ['wiring', 'every picture a shader asks for is there', [WORLD, "[UNIT.uAtlas, 'atlas'], ", ''], 'sun', { at: [6, 0, 0, 0, 0] }],
  ['wiring', 'a world draws with no picture that another one left behind', [WORLD, "[UNIT.uAtlas, 'atlas'], ", "...this.name !== 'garden' ? [[UNIT.uAtlas, 'atlas']] : [], "], 'garden'],
  ['wiring', 'every number of a mark that a shader asks for is there', [WORLD, 'buffer(this.canvasData, [4, 4], true)', 'buffer(this.canvasData, [4], true)'], 'sun'],
  ['wiring', 'no more than one picture is open inside another', [SCENE, 'if (level === 0 && c.ready', 'if (level < 2 && c.ready'], [SCENE, 'if (level > 0) return;', 'if (level > 1) return;'], [SCENE, 'clip: [0, 0, 1, -c.D.ZC] }), ref + 1, 1);', 'clip: [0, 0, 1, -c.D.ZC] }), ref + 1, level + 1);'], 'garden'],
  ['wiring', 'every number that goes to the card is one', ['worlds/keitele/world.js', 'max(-1, 1 - 2 * (i + r()) / N)', '1 - 2 * (i + r()) / N'], 'keitele'],
  ['wiring', 'a world leaves the card as it found it', [WORLD, '// late: marks painted over his canvas\n    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);', '\n'], 'sun'],
  ['wiring', 'every picture that was opened in a frame is closed again', [SCENE, '    seal(c ?? w, H, ref);\n', ''], 'sun'],
  ['wiring', 'no two pictures of a world want the same slot', [WORLD, '[UNIT.uGround,', '[UNIT.uSky,'], 'field'],
  ['wiring', 'every picture has a slot that every card has', [GL, 'uTab: 6', 'uTab: 16'], 'sun'],
  ['across', 'a place moves by', [GL, 'rot(v, Math.cos(p.yaw), -Math.sin(p.yaw)); return [q[0] + p.x', 'rot(v, Math.cos(p.yaw), -Math.sin(p.yaw)); return [q[0] + p.x + 1e-6'], 'sun'],
  ['across', 'beside where it led', [VISITOR, 'world: c, x: x * K,', 'world: c, x: x * K + .001,'], 'sun'],
  ['across', 'inside you move', [VISITOR, 'turnIn(c.pose, [S.vx * K, 0, S.vz * K])', 'turnIn(c.pose, [S.vx, 0, S.vz])'], 'sun'],
  ['across', 'in and back out again', [VISITOR, 'y: S.y / K + (w.pose.y || 0)', 'y: S.y / K'], 'garden'],
  ['across', "the same step back doesn't lead out", [VISITOR, '(S.z - ZC) * (z - ZC) <= 0', '(S.z - ZC - .05) * (z - ZC - .05) <= 0'], 'sun'],
  ['across', "to the hall's map and back", [VISITOR, 'q[2] * K, yaw - w.pose.yaw]', 'q[2] * K, yaw]'], 'sun'],
  ['stride', 'one long frame carries you', [VISITOR, 'n = Math.ceil(v * dt / size / .01)', 'n = 1'], 'jatte'],
  ['stride', 'one long frame carries you', [VISITOR, 'n = Math.ceil(v * dt / size / .01)', 'n = Math.ceil(v * dt / size / .03)'], 'winter'],
  ['push', 'where nobody is let in from anywhere', ['worlds/murnau/world.js', 'if (inside(b, S.x, S.z, LEAN)) continue;', 'if (inside(b, S.x, S.z)) continue;'], ['worlds/murnau/world.js', '&& !inside(b, S.x, S.z, LEAN))', '&& !inside(b, S.x, S.z))'], 'murnau'],
  ['push', 'you are carried from', ['worlds/harbour/plan.js', 'part * (.03 /', '(.03 /'], 'harbour'],
  ['push', 'in over the frame and out again', ['worlds/harbour/plan.js', 'z > D.ZC ? Math.max(to, D.ZC + .001) : to', 'to'], 'harbour'],
  ['loss', 'errors on the page', [MAIN, 'if (S.frozen || lost || gl.isContextLost()) return;', 'if (S.frozen || lost) return;'], 'keitele', { inside: true, back: 0 }],
  ['loss', 'given up', [WORLD, 'if (gone()) end = OFF; ', ''], 'sun'],
  ['loss', 'is not as it was in the beginning', [WORLD, "[UNIT.uAtlas, 'atlas'], ", "...this.once ? [] : (this.once = true, [[UNIT.uAtlas, 'atlas']]), "], 'sun', { inside: true, back: 0 }],
  ['halfway', 'stay behind', [WORLD, 'free() { if (this.#drop()) this.#clear(); }', 'free() { this.#drop(); this.#clear(); }'], 'jatte', { at: .692 }],
  ['halfway', 'ready all the same', [WORLD, 'if (gone()) end = OFF; ', ''], [WORLD, 'if (this.card.done === me.done) this.card = end;', 'this.card = end;'], 'sun', { at: .5 }],
  ['pick', 'errors on the page', [MAIN, 'if (ready) { move(dt, want()); render(S); }', '{ move(dt, want()); render(S); }'], 'garden', {}],
  ['pick', 'and not before', [MAIN, 'const before = (w, back = 4.1) => { stopTour();', 'const before = (w, back = 4.1) => {'], 'sun', { walk: true }],
  ['pick', 'it is still on', [VISITOR, 'if (held && next.failed) return stopTour();', ''], 'sun', { gone: true }],
  ['pick', 'is never hung', [MAIN, "(d < 14 || i < 2)", "(d < .5 || i < 1)"], 'sun', {}],
  ['idle', 'it goes on', [MAIN, 'order.slice(0, KEEP).find', 'order.find'], null, { x: -1.5, z: -17.2 }],
  ['idle', 'every key is up', [MAIN, 'if (e.metaKey) keys.clear();', ''], null, { keys: 'cmd' }],
  ['idle', 'every key is up', [MAIN, 'keys.delete(e.code)', 'keys.delete(e.key)'], null, { keys: 'plain' }],
  ['unpacked', 'from the helper and', [GL, 'const HOW = ${JSON.stringify(HOW)}', 'const HOW = {}'], 'field', { file: 'atlas', how: 'refused', most: 0 }],
  ['unpacked', 'the page unpacked it itself', [GL, 'await help(blob, most) ?? ', ''], 'field', { file: 'atlas', how: 'refused', most: 0 }],
  ['stories', 'the cat sits with nobody', ['worlds/garden/cat.js', "if (d < 1.45 && c.does !== FLEEING)", 'if (d < 1.45 && c.does === GOING)'], 'garden', { story: 'the cat sits with nobody at its side', seed: 385801 }],
  ['stories', 'the cat flees when you are near', ['worlds/garden/cat.js', 'c.does === FLEEING && d > 3.4', 'c.does === FLEEING && d > 1.45'], 'garden', { story: 'the cat flees when you are near, until you are far', seed: 1 }],
  ['stories', 'the cat never gets stuck', ['worlds/garden/cat.js', 'else { c.does = GOING; next(me); }', 'else next(me);'], 'garden', { story: 'the cat never gets stuck', seed: 1 }],
  ['stories', 'lightning never comes at once', ['worlds/jungle/world.js', 't < .45 ? ease(0, .45, t)', 't < .1 ? ease(0, .1, t)'], 'jungle', { story: 'lightning never comes at once, nor for nobody' }],
  ['stories', 'nor for nobody: out after', ['worlds/jungle/world.js', '|| !seen)', ')'], 'jungle', { story: 'lightning never comes at once, nor for nobody' }],
  ['stories', 'every flash has a bolt', ['worlds/jungle/world.js', 'B.bolt.of !== s.storm', '!B.bolt.of'], 'jungle', { story: 'every flash has a bolt of its own, and ends' }],
  ['stories', 'no tiger lets you come close', ['worlds/jungle/world.js', "if (c.mode !== 'leap' && d <", "if (c.mode === 'sit' && d <"], 'jungle', { story: 'no tiger lets you come close', seed: 476354 }],
  ['stories', 'every visit has its sheets', ['worlds/ejiri/world.js', 'else { s.land = null; s.T', 'else { s.T'], 'ejiri', { story: 'every visit has its sheets', seed: 1 }],
  ['stories', 'what lies on the ground stays there', ['worlds/ejiri/world.js', 's.land === null && T > 2', '!(s.land >= 0) && T > 2'], 'ejiri', { story: 'what lies on the ground stays there', seed: 1 }],
  ['stories', 'the rower is put back whole', ['worlds/keitele/world.js', 's.solid = 1; s.hide = 0;', 's.solid = 1;'], 'keitele', { story: 'the rower is put back whole', seed: 1 }],
  ['sound', 'the last click counts', ['engine/sound.js', "await ask; if (this.is === ask) this.is = 'on';", "await ask; this.is = 'on';"]],
  ['sound', 'the button says what you hear', ['engine/sound.js', "if (this.is === ask) { this.is = 'off'; throw e; }", 'throw e;'], ['engine/sound.js', "if (this.is !== 'off') { this.is = 'off'; return false; }", "if (this.is === 'on') { this.is = 'off'; return true; }"]],
  ['card', 'the last word counts', [WORLD, 'if (this.card.done === me.done) this.card = end;', 'this.card = end;']],
  ['card', 'what is under way comes to an end', [WORLD, 'if (this.card.done === me.done) this.card = end;', 'if (this.card === me) this.card = end;']],
  ['card', 'a world that is not ready holds nothing on the card', [WORLD, 'jobs[k].drop(); this.#clear(); }', 'jobs[k].drop(); }']],
  ['card', 'nothing is on the card that no world knows of', [WORLD, "if (is === 'ready') return Promise.resolve(true); ", '']],
  ['life', 'no frame uses what was given back', [WORLD, 'this.#drop(); this.#forget(); return done', 'if (this.#drop()) this.#forget(); return done']],
  ['card', 'a world that is ready has everything on the card', [WORLD, 'this.#drop(); this.#forget(); return done', 'return done']],
  ['card', 'no error, and nothing written into what isn\'t its own', [WORLD, 'gl.deleteBuffer(this.B[k].b)', 'gl.deleteTexture(this.B[k].b)']],
  ['card', 'whoever asked for a world hears about it', [WORLD, "if (is === 'hanging') return done;", "if (is === 'hanging') return new Promise(() => {});"]],
  ['card', 'the last word counts', [WORLD, 'if (gone()) end = OFF; ', '']],
  ['card', 'in a tab that nobody looks at', [GL, 'turns.push(r); bell.port2.postMessage(0);', 'setTimeout(r);']],
  ['card', 'in a tab that nobody looks at', [GL, '!document.hidden && ', '']],
  ['card', 'nothing is on the card that no world knows of', [GL, ' gl.deleteSync(s);', '']],
  ['card', 'what is under way comes to an end', [GL, ' === gl.UNSIGNALED)', ' !== gl.SIGNALED)'], [GL, '!gl.isContextLost() && gl.getSync', 'gl.getSync']],
  ['card', 'it can always be hung again', [WORLD, "if (is === 'hanging') return done;", "if (is === 'hanging' || is === 'failed') return Promise.resolve(done);"]],
  ['stories', 'the painter works behind your back', ['worlds/harbour/moving.js', 'p.away = 0; }', '}'], 'harbour', { story: 'the painter works behind your back' }],
  ['stories', 'the painter works behind your back', ['worlds/harbour/moving.js', 'if (p.away > 1.1)', 'if (p.away > 1)'], 'harbour', { story: 'the painter works behind your back' }],
  ['stories', 'the painter is put back whole', ['worlds/harbour/world.js', 'w.state.painter = null;', 'if (w.state.painter) w.state.painter.strokes = 0;'], 'harbour', { story: 'the painter is put back whole' }],
];

const { values: o, positionals: asked } = parseArgs({ allowPositionals: true, options: { law: { type: 'string', default: '' }, session: { type: 'string', default: 'museum-bugs' } } }), BENCH = (await readdir(path.join(HERE, 'bench'))).map((f) => f.slice(0, -4));
// The page, over the changed files: everything it had to say.
const page = (family, over, world, one) => new Promise((ok) => execFile('node', [path.join(ROOT, 'tests/bugs/run.mjs'), '--from', path.join(HERE, 'page'), family, '--over', over, '--pages', '1', '--session', o.session, ...world ? ['--world', world] : [], ...one ? ['--replay', JSON.stringify(one)] : []], (e, out, err) => ok(out + err)));
const list = WITNESSES.filter(([f, law]) => (!asked.length || asked.includes(f)) && law.includes(o.law)), still = []; for (const [family, law, ...rest] of list) {
  const edits = rest.filter(Array.isArray), [world, one] = rest.filter((q) => !Array.isArray(q)), over = await mkdtemp(path.join(os.tmpdir(), 'museum-witness-')), web = (f) => path.join(ROOT, 'web', f), done = new Map(), t = performance.now();
  try {
    for (const [f, from, to] of edits) { const b = done.get(f) ?? await readFile(web(f)).catch((e) => { if (typeof from === 'function') return null; throw e; }); if (typeof from === 'function') { done.set(f, await from(b, (g) => readFile(web(g)))); continue; } const s = b.toString(), n = s.split(from).length - 1; if (n !== 1) throw new Error(`${f} has ${n} times: ${from}`); done.set(f, Buffer.from(s.replace(from, () => to))); }
    for (const [f, b] of done) { await mkdir(path.dirname(path.join(over, f)), { recursive: true }); await writeFile(path.join(over, f), b); }
    let hit, also = []; if (BENCH.includes(family)) { const { failures } = await run(path.join(HERE, 'bench', family + '.mjs'), { over, small: false }); hit = failures.find((q) => q.law.startsWith(law)); if (hit) hit = `${hit.count} cases, ${hit.what}`; also = failures.map((q) => q.law); }
    else { const out = await page(family, over, world, one); also = out.split('\n').filter((l) => /^ {7}(?!again: |picture: )/.test(l)).map((l) => l.trim()); hit = also.find((l) => l.includes(law)); if (!also.length) also = [out.trim().split('\n').at(-1)]; }
    console.log(`${hit ? 'fails, as it should' : 'NOT NOTICED        '}  ${family.padEnd(9)} ${law}  (${((performance.now() - t) / 1000).toFixed(0)} s)\n       ${(hit ?? also.join('; ')).slice(0, 260)}`); if (!hit) still.push(`${family}: ${law}`);
  } catch (e) { console.log(`COULD NOT BE TRIED   ${family.padEnd(9)} ${law}\n       ${e.message}`); still.push(`${family}: ${law}`); } finally { await rm(over, { recursive: true }); }
}
console.log(`\n${list.length - still.length} of ${list.length} laws notice when they are broken${still.length ? '. Not: ' + still.join('; ') : ''}`); process.exit(still.length ? 1 : 0);
