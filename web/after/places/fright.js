// Rousseau's tiger hears whoever comes, except while the storm flashes: then it hears nothing at all.
import { SAID } from '../words.js';

export function jungle(g, w) {
  const s = w.state; let deaf = 0, own = 9, sat = null, told = 0;
  return {
    get deaf() { return deaf; },
    step(dt, me) {
      const c = s.cat, was = sat; sat = { mode: c.mode, t: c.t, side: c.side, shake: s.shake }; if (!me || g.has('fright') || g.S.tour) return; told -= dt;
      if (s.storm.is === 'flash') { if (deaf <= 0) { g.sound.note(48, 2.6, .16, .5, 'triangle'); g.sound.note(39, 3, .14, .8); } deaf = .7; } else deaf -= dt;      // a moment longer than the light: it has shut its eyes
      if (g.calm < 1 && (own -= dt) < 0) { own = 15; deaf = 4.5; g.say('Thunder. Everything holds its breath.', 4500); }                                   // whoever asked for less movement gets no flashes
      const p = w.def.catAt(w), d = Math.hypot(p.x - me.x, p.z - me.z); if (c.mode === 'leap' && was?.mode !== 'leap') { if (deaf > 0) { Object.assign(c, { mode: was?.mode ?? 'sit', t: 1, side: was?.side }); s.shake = was?.shake ?? s.shake; sat.mode = c.mode; } else if (told < 0) { told = 12; g.say(SAID.leap, 3500); } }
      if (deaf > 0 && c.mode !== 'leap' && d < 2.4 && c.up > .4) { g.offer('fright', w, [p.x + (me.x - p.x) * .45, w.height(p.x, p.z) + 1.15, p.z + (me.z - p.z) * .45]); deaf = Math.max(deaf, 1.5); }
    },
  };
}
