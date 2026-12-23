// Bug 12: memory on the graphics card grew during a long visit.
import { p, S, probe, round, size, fresh, root } from '../kit.js';
import { live, until, fewer } from './lives.js';

const kinds = (a, b) => Object.keys(a).filter((k) => k !== 'objects' && k !== 'bytes' && a[k] !== b[k]).map((k) => `${b[k] - a[k] > 0 ? '+' : ''}${b[k] - a[k]} ${k}`).join(', ');
// The card with nothing on it but the hall.
async function empty() { size(480, 270); p.place(root, 0, 0); await until('the graphics card', () => !probe.gl.isContextLost()); await p.still(); await p.only(); await until('unfinished builds', () => ![...p.worlds.values()].some((w) => w.building)); p.render(); fresh(); return probe.count(); }
const MB = (n) => (n / 1e6).toFixed(1) + ' MB';
export default {
  says: 'when a world is freed, the graphics card holds exactly what it held before the world was built, also when it was freed or the card was lost half way',
  cases: (w, r) => [{ list: [['build'], ['look', 0], ['stay', 1]] }, { list: [['build', round(r() * 150, 0)], ['free'], ['build', round(r() * 150, 0)], r() < .3 ? ['lose', 20] : ['free'], ['build', round(r() * 80, 0)]] }],
  async check(w, { list }) {
    const a = await empty(); await live(w, list); await until('the build', () => !w.building && !probe.gl.isContextLost()); w.used = Math.max(w.used ?? 0, probe.count().bytes - a.bytes); if (S.world === w) p.place(root, 0, 0); w.free(); const b = await empty();
    return b.objects === a.objects && b.bytes === a.bytes ? null : { what: `${kinds(a, b) || 'nothing'} and ${MB(b.bytes - a.bytes)} stay behind on the graphics card` };
  },
  simpler: fewer,
  note: (w) => MB(w.used),
};
