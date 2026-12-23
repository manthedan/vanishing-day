// The browser takes the graphics card away in the middle of hanging a real world, at any call, and gives it back: with the museum running, and nobody helping.
import { p, S, probe, before, around, round, wait } from '/_bugs/kit.js';
import { views, unlike } from '/_bugs/families/lives.js';

const G = WebGL2RenderingContext.prototype, view = document.getElementById('view'), el = (n) => document.getElementById(n), LIMIT = 20000;
export const MAKES = Object.keys(probe.own).filter((k) => /^(create|tex|buffer|shaderSource|compile|attach|link|getProgram|getShader|getUniformLocation|vertexAttrib|enableVertex|generate|framebuffer|renderbuffer)/.test(k)), calls = new Map(), old = new Map();
// Counts what is asked of the card to put a world on it; at the n-th time the card goes, and comes back `back` milliseconds after the page has heard of it.
function lose(w, at, back) {
  const now = MAKES.map((k) => [k, G[k]]), x = probe.own.getExtension.call(probe.gl, 'WEBGL_lose_context'), t = { n: 0, lost: 0, end() { for (const [k, f] of now) G[k] = f; view.removeEventListener('webglcontextlost', again); } }, again = () => setTimeout(() => x.restoreContext(), back);
  t.go = () => { t.lost++; x.loseContext(); }; view.addEventListener('webglcontextlost', again); for (const [k, f] of now) G[k] = function (...a) { if (w.building && t.n++ === at && !t.lost) t.go(); return f.apply(this, a); }; return t;
}
const rests = (w) => !probe.gl.isContextLost() && S.world.ready && w.ready && el('note').hidden && el('loading').hidden && !view.classList.contains('blink');
async function rest(w) { for (const end = performance.now() + LIMIT; !rests(w);) { if (w.failed || performance.now() > end) return `${w.name} is ${w.failed ? 'given up: ' + (w.failed.message ?? '') : w.ready ? 'ready' : 'not ready'}, the visitor stands in ${S.world.name}, which is ${S.world.ready ? '' : 'not '}ready; the page says: ${el('note').hidden ? el('loading').hidden ? 'nothing' : 'loading' : el('note').textContent}`; await wait(20); } }
export default {
  says: 'the graphics card goes at any moment while a world is being hung, or while you stand in it, and comes back: the world hangs again by itself, looks as before, and nothing goes wrong on the way',
  async first(w) { old.set(w, views(w)); w.free(); const t = lose(w, -1, 0); try { await w.build(); calls.set(w, t.n); } finally { t.end(); } },
  // at: how far the build has come, 0 to 1; inside: the visitor stands in the world, which is ready, when the card goes. back: milliseconds until it comes back.
  cases: (w, r, all) => [{ inside: true, back: round(r() * 400, 0) }, ...Array.from({ length: all ? 40 : 2 }, (_, i, n = all ? 40 : 2) => ({ at: round((i + r()) / n), back: r() < .6 ? 0 : round(r() * 300, 0) }))],
  async check(w, { at = 0, back = 0, inside = false }) {
    const faults = probe.errors.length, n = Math.min(calls.get(w) - 1, Math.floor(at * calls.get(w))); if (inside) p.place(w, 0, w.D.ZC * 1.4); else { w.free(); before(w, 0, -1); }
    const t = lose(w, inside ? -1 : n, back); let what; try { p.play(); if (inside) { await wait(60); t.go(); await wait(back + 60); } what = await rest(w); if (!what && !t.lost) what = 'the card never went: the test is wrong'; const f = p.scene.frame; await wait(120); if (!what && !(p.scene.frame > f)) what = 'the page no longer draws'; } finally { t.end(); await p.still(); }
    const where = inside ? `lost inside ${w.name}` : `lost at call ${n} of ${calls.get(w)}`; if (probe.errors.length > faults) return { what: `${where}: ${probe.errors.length - faults} errors on the page, first: ${probe.errors[faults]}` }; if (what) return { what: `${where}: ${what}` }; if (inside && S.world !== w) return { what: `${where}: the visitor stands in ${S.world.name}` };
    await p.only(...around(w)); const b = unlike(views(w), old.get(w)); return b && { ...b, what: `${where}: ${b.what}` };
  },
  simpler: ({ at, back, inside }) => (back ? [{ at, back: 0, inside }] : []),
  note: (w) => `${calls.get(w)} calls`,
};
