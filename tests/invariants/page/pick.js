// The real page with its own loop running: buttons are clicked, and nobody helps a world onto the card.
import { p, S, root, probe, wait, startTour, toHall } from '/_bugs/kit.js';

const el = (n) => document.getElementById(n), view = el('view'), LIMIT = 20000;
const until = async (yes) => { for (const end = performance.now() + LIMIT; !yes();) { if (performance.now() > end) return false; await wait(20); } return true; }, shown = () => S.world.ready && el('note').hidden && el('loading').hidden && !view.classList.contains('blink');
const button = (w) => [...document.querySelectorAll('#pictures button')][[...p.worlds.values()].indexOf(w)], far = (w) => { const [, z] = toHall(w, 0, 0), { Z0 } = root.plan; p.place(root, 0, z > Z0 / 2 ? Z0 + 4 : -1, 0); };      // the end of the hall that is farther from it
export default {
  says: 'a picture chosen from the list, while neither it nor the one it stands in is hung, is where you are a moment later; a guided walk ends at a picture that can\'t be had, and your feet are your own',
  // walk: Walk me in is pressed in the blink after choosing. gone: the world can't be had, and the walk goes there.
  cases: () => [{}, { walk: true }, { gone: true }],
  async check(w, { walk = false, gone = false }) {
    const faults = probe.errors.length, wrong = (what) => ({ what }), errors = () => probe.errors.length > faults && wrong(`${probe.errors.length - faults} errors on the page, first: ${probe.errors[faults]}`); let bad;
    try {
      if (gone) {
        await p.need(...w.parent === root ? [] : [w.parent.name]); w.free(); w.card = { is: 'failed', why: new Error('not to be had') }; far(w); startTour(w, { lead: true }); p.play(); const T = S.tour, end = T.length; S.tour.t = 0; let n = 0; while (S.tour && n++ < end * 12) p.step(.1);
        if (S.tour) bad = wrong(`after ${(n / 10).toFixed(0)} s of a walk of ${end.toFixed(0)} s it is still on`); else if (!await until(shown)) bad = wrong(`the visitor stands in ${S.world.name}, which isn't shown`); else { const a = [S.x, S.z]; for (const s of [-1, 1]) for (let i = 0; i < 10; i++) p.walk(Math.sin(S.yaw) * .05 * s, Math.cos(S.yaw) * .05 * s); if (S.world.failed) bad = wrong('the visitor stands in it all the same'); }
      } else {
        for (const v of p.worlds.values()) v.free(); far(w); p.play(); el('list').click(); button(w).click(); if (walk) { await wait(60); el('walk').click(); } await wait(400);
        const at = () => S.world === w.parent && Math.abs(Math.hypot(S.x - w.pose.x, S.z - w.pose.z)) < 5; if (!await until(shown)) bad = wrong(`the visitor stands in ${S.world.name}, which is ${S.world.ready ? '' : 'not '}ready, and it isn't shown`); else if (!at()) bad = wrong(`the visitor stands in ${S.world.name} (${S.x.toFixed(1)}, ${S.z.toFixed(1)}) and not before ${w.name}`);
        else if (S.tour) bad = wrong('a guided walk is on that nobody asked for'); else if (!await until(() => w.ready)) bad = wrong(`${w.name} is never hung: ${w.failed?.message ?? 'still waiting'}`); const n = p.scene.frame; await wait(120); if (!bad && !(p.scene.frame > n)) bad = wrong('the page no longer draws');
      }
    } finally { await p.still(); if (gone) w.card = { is: 'off' }; if (el('plan').open) el('plan').close(); }
    return errors() || bad || null;
  },
  simpler: () => [],
};
