// Nothing is touched, or something was and isn't any more: then nothing goes on by itself.
import { p, S, root, probe, wait, round } from '/_bugs/kit.js';

const all = () => [...p.worlds.values()], key = (type, code, key, more = {}) => dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, ...more })), QUIET = 1500, LIMIT = 40000;
// What really happens on a Mac: while Cmd is down no key is said to come up, and with Option down a key has another name.
const KEYS = { cmd: () => { key('keydown', 'KeyD', 'd'); key('keydown', 'MetaLeft', 'Meta', { metaKey: true }); key('keyup', 'MetaLeft', 'Meta'); }, option: () => { key('keydown', 'KeyW', 'w'); key('keydown', 'AltLeft', 'Alt', { altKey: true }); key('keyup', 'KeyW', '∑', { altKey: true }); key('keyup', 'AltLeft', 'Alt'); }, plain: () => { key('keydown', 'KeyW', 'w'); key('keyup', 'KeyW', 'w'); } };
export default {
  once: true,
  says: 'whoever stands still in the hall soon has their pictures hung, and then nothing more is hung or given back; and whoever has let go of every key stands still',
  cases: (w, r, many) => [...Object.keys(KEYS).map((keys) => ({ keys })), ...[[-1.5, -17.2], ...Array.from({ length: many ? 60 : 2 }, () => [round((r() * 2 - 1) * 6, 1), round(root.plan.Z0 + 1 + r() * (1.5 - root.plan.Z0), 1)])].map(([x, z]) => ({ x, z }))],
  async check(_, { keys, x = 0, z = 0 }) {
    const faults = probe.errors.length; let bad = null, n = 0; try {
      p.place(root, x, z); if (keys) { p.play(); await wait(200); KEYS[keys](); await wait(900); const a = [S.x, S.z]; await wait(300); const d = Math.hypot(S.x - a[0], S.z - a[1]); if (d > .002) bad = { what: `every key is up, and in .3 s the visitor still goes ${d.toFixed(2)} m` }; }
      else {
        p.play(); let last = performance.now(), had = null; const end = last + LIMIT; for (;;) { await wait(20); const now = all().map((w) => (w.building ? 'b' : w.ready ? 'r' : '-')).join(''); if (now !== had) { had = now; n++; last = performance.now(); } if (performance.now() - last > QUIET && !now.includes('b')) break; if (performance.now() > end) { bad = { what: `standing at (${x}, ${z}) for ${LIMIT / 1000} s: ${n} changes, and it goes on` }; break; } }
        if (!bad && !all().some((w) => w.ready)) bad = { what: 'nothing is hung' };
      }
    } finally { dispatchEvent(new Event('blur')); await p.still(); }
    return probe.errors.length > faults ? { what: `${probe.errors.length - faults} errors on the page, first: ${probe.errors[faults]}` } : bad;
  },
  simpler: () => [],
};
