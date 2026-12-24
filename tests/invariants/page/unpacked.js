// The helper that unpacks pictures beside the page, and the page doing it itself: with a helper, without one, and with one that is no good.
import { probe } from '/_bugs/kit.js';

const own = { Worker, createImageBitmap: createImageBitmap.bind(window), setTimeout: setTimeout.bind(window) }, g = probe.gl, text = (t) => URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
// What the page may find when it asks for a helper. mine: does the page unpack the pictures itself, then?
const HELPERS = {
  good: { mine: false }, refused: { mine: true, of: class { constructor() { throw new DOMException('no', 'SecurityError'); } } },
  dead: { mine: true, of: class extends Worker { constructor() { super(text('throw new Error("on purpose")')); this.addEventListener('error', (e) => e.preventDefault()); } } }, gone: { mine: true, of: class extends Worker { constructor() { super('/engine/there-is-no-such-file.js'); } } },
  dumb: { mine: true, of: class extends Worker { constructor() { super(text('onmessage = ({ data: [n] }) => postMessage([n])')); } } }, mute: { mine: true, of: class extends Worker { constructor() { super(text('onmessage = () => {}')); } } },
};
const engines = new Map();
// The engine once more, with another helper; the first picture brings that. Whoever is silent is given up after ten seconds, here after a fifth of one.
async function engine(how) { if (!engines.has(how)) engines.set(how, (async () => { window.Worker = HELPERS[how].of ?? own.Worker; try { const m = await import(`/engine/gl.js?${how}`); (await m.unpack(await (await fetch('/worlds/field/sky.webp')).blob())).close(); return m; } finally { window.Worker = own.Worker; } })()); return engines.get(how); }
// Every pixel, as the graphics card gets it.
function pixels(i) {
  const t = g.createTexture(), f = g.createFramebuffer(), d = new Uint8Array(i.width * i.height * 4), was = g.getParameter(g.FRAMEBUFFER_BINDING); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, i);
  g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); probe.own.readPixels.call(g, 0, 0, i.width, i.height, g.RGBA, g.UNSIGNED_BYTE, d); g.bindFramebuffer(g.FRAMEBUFFER, was); g.deleteFramebuffer(f); g.deleteTexture(t); return d;
}
export default {
  says: 'a picture unpacked by the helper is the same, to the last pixel, as when the page does it; and the page does it whenever the helper is not allowed, dies, can\'t, or keeps silent',
  // most: the longest side a phone wants; bigger pictures are halved until they fit
  cases: (w, r, all) => { const files = Object.keys(w.files).filter((k) => w.files[k] instanceof Blob), one = (a) => a[r() * a.length | 0], bad = Object.keys(HELPERS).slice(1); return files.flatMap((file) => (all ? bad.flatMap((how) => [0, 1600, 2048].map((most) => ({ file, how, most }))) : [{ file, how: one(bad), most: one([0, 1600, 2048]) }])); },
  async check(w, { file, how, most }) {
    const blob = w.files[file], got = {}; if (!(blob instanceof Blob)) return null;
    for (const h of ['good', how]) {
      window.setTimeout = (f, ms, ...a) => own.setTimeout(f, ms === 10000 && h !== 'good' ? 200 : ms, ...a); let asked = 0; window.createImageBitmap = (...a) => { asked++; return own.createImageBitmap(...a); };
      try { const m = await engine(h); asked = 0; const i = await m.unpack(blob, most); if (!!asked !== HELPERS[h].mine) return { what: `${file} with a helper that is ${h}: the page unpacked it ${asked ? 'itself' : 'not itself'}` }; got[h] = { w: i.width, h: i.height, d: pixels(i) }; i.close(); } finally { window.setTimeout = own.setTimeout; window.createImageBitmap = own.createImageBitmap; }
    }
    const a = got.good, b = got[how]; if (a.w !== b.w || a.h !== b.h) return { what: `${file}: ${a.w} x ${a.h} from the helper, ${b.w} x ${b.h} from the page` }; if (!a.d.some((x) => x)) return { what: `${file}: nothing in it` };
    const k = a.d.findIndex((x, i) => x !== b.d[i]); return k < 0 ? null : { what: `${file}: pixel ${(k / 4 | 0) % a.w}, ${k / 4 / a.w | 0} is ${a.d.slice(k & ~3, (k & ~3) + 4)} from the helper and ${b.d.slice(k & ~3, (k & ~3) + 4)} from the page` };
  },
  simpler: (c) => (c.most ? [{ ...c, most: 0 }] : []),
};
