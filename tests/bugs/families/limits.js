// Bug 21: Klimt's gold is one picture of 1024 x 4160, and many phones take no picture over 4096. The card refused it, without a word, and there were black holes in the wood.
import { p, probe } from '../kit.js';

const TAKES = 4096;                                                    // the least that graphics cards in use take: Android before version 14
export default {
  late: true,
  says: `a graphics card that takes no picture over ${TAKES} pixels gets every picture of a world, small enough`,
  cases: () => [{ hand: 0 }],
  async check(w) {
    const g = probe.gl, G = WebGL2RenderingContext.prototype, ask = G.getParameter, seen = [], took = []; await p.only(); while (g.getError());      // what an earlier family left, such as one that took the card away
    G.getParameter = function (k) { return k === this.MAX_TEXTURE_SIZE ? TAKES : ask.call(this, k); }; const kept = {};
    for (const [k, at] of [['texStorage2D', (a) => [a[3], a[4]]], ['texImage2D', (a) => (a.length < 9 ? [a[5].width, a[5].height] : [a[3], a[4]])]]) { const f = kept[k] = G[k]; G[k] = function (...a) { const [x, y] = at(a); (Math.max(x, y) > TAKES ? seen : took).push(`${x} x ${y}`); return f.apply(this, a); }; }
    try { await p.need(w.name); } finally { Object.assign(G, kept); G.getParameter = ask; } const e = g.getError(); await p.only();
    if (took.length < 2) return { what: `only ${took.length} pictures were sent: is this looking in the right place?` };
    return seen.length ? { what: `sent although it is too large: ${seen.join(', ')}` } : e ? { what: `the card says error ${e}` } : null;
  },
};
