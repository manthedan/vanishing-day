// Fifteen coats on a row of hooks, or only the hooks. Painted flat, as they hang flat against the wall.
import { random } from '../engine/gl.js';
import { dab } from './signs.js';

const CLOTH = [[58, 52, 48], [40, 46, 64], [84, 66, 48], [112, 106, 94], [48, 42, 54], [66, 74, 62], [134, 114, 84], [92, 44, 40]], STRAW = [206, 178, 112], FELT = [44, 40, 42], WOOD = [104, 72, 42];
// How much room a row takes, in metres, and where on it the hooks are, from the top.
export const WIDE = 5.9, HIGH = 1.7, HOOK = .34, PX = 300;
const tone = (c, k) => c.map((v) => Math.min(255, v * k));

export function row(x, worn) {
  const r = random(41), M = PX, line = (way, w, c, o = {}) => dab(x, way.map(([a, b]) => [a * M, b * M]), w * M, c, { rnd: r, dry: .1, ...o });
  line([[.03, HOOK - .02], [WIDE / 2, HOOK - .015], [WIDE - .03, HOOK - .02]], .085, WOOD, { hairs: 40, dry: .01 }); line([[.04, HOOK + .028], [WIDE - .04, HOOK + .028]], .012, tone(WOOD, .45), { dry: .01 });
  for (let i = 0; i < 15; i++) {
    const cx = .30 + i * (WIDE - .60) / 14; line([[cx, HOOK - .03], [cx + .012, HOOK + .02], [cx, HOOK + .045], [cx - .022, HOOK + .02]], .014, [168, 142, 84]); line([[cx, HOOK - .05], [cx, HOOK - .11]], .016, [168, 142, 84]); if (!worn) continue;
    const c = CLOTH[(i * 5 + (r() * 2 | 0)) % CLOTH.length], long = .82 + .32 * r(), lean = (r() - .5) * .05, top = HOOK + .03, sh = .145 + .02 * r(), dress = i % 5 === 2, half = (t) => (t < .10 ? .045 + (sh - .045) * Math.sqrt(t / .10) : dress && t > .42 ? .105 + .15 * (t - .42) / .58 : sh - .015 * Math.sin(3.1 * t) + .05 * t), at = (s, t) => [cx + lean * t + s * half(t), top + t * long];
    // the far sleeve, the body fold by fold, the near sleeve over it
    const sleeve = (s, k) => { const l = .56 + .05 * r(), a = [cx + s * sh * .86, top + .10], b = [cx + s * (sh + .055), top + .34], e = [cx + lean * .6 + s * (sh + .035 + .02 * r()), top + l]; line([a, b, e], .088, tone(c, k)); line([[a[0] + s * .022, a[1] + .03], [b[0] + s * .02, b[1]], [e[0] + s * .012, e[1] - .02]], .022, tone(c, k * 1.35)); line([[e[0] - .040, e[1] - .035], [e[0] + .040, e[1] - .030]], .016, tone(c, k * .55)); };
    sleeve(-1, .72); for (let j = 0; j < 9; j++) { const s = -.9 + 1.8 * j / 8; line([at(s, .02 + .03 * Math.abs(s)), at(s, .3), at(s * 1.02, .65), at(s * 1.03, .985 + .012 * Math.sin(j * 2.1 + i))], .052, tone(c, .82 + .30 * (.5 + .5 * Math.sin(j * 1.9 + i)))); }
    for (const s of [-.45, .18, .62]) line([at(s, .5), at(s * 1.1, .97)], .018, tone(c, .55)); sleeve(1, .92);
    // open in front, with the lining in it, a collar, buttons
    line([at(.02, .06), at(.05, .32), at(.03, .97)], .016, tone(c, .38)); if (!dress) { line([at(-.02, .035), at(.02, .20)], .055, tone(c, .40), { thin: .8 }); line([at(-.30, .02), at(-.42, .10), at(-.02, .27)], .036, tone(c, 1.30)); line([at(.30, .02), at(.46, .10), at(.08, .27)], .036, tone(c, 1.42)); for (const t of [.36, .47, .58]) line([at(.16, t), at(.20, t + .004)], .018, tone(c, 1.9), { hairs: 3 }); } else { line([at(-.5, .03), at(0, .09), at(.5, .03)], .034, [206, 200, 186]); line([at(-.8, .40), at(.8, .41)], .030, tone(c, .5)); }
    if (i === 6) { line([at(-.62, .60), at(-.18, .61)], .024, tone(c, .6)); for (const q of [-.50, -.42, -.34, -.26]) line([at(q, .60), at(q - .02, .545 + .03 * Math.abs(q + .38))], .017, [226, 214, 186], { hairs: 4 }); }        // one glove, looking out of a pocket
    const hat = r(); if (hat < .30) { const h = HOOK - .10; line([[cx - .075, h - .035], [cx, h - .085], [cx + .075, h - .035]], .085, STRAW); line([[cx - .085, h - .012], [cx + .085, h - .012]], .028, FELT); line([[cx - .165, h + .022], [cx, h + .008], [cx + .165, h + .024]], .030, tone(STRAW, 1.12)); } else if (hat < .52) { const h = HOOK - .09; line([[cx - .062, h - .03], [cx - .05, h - .10], [cx, h - .118], [cx + .05, h - .10], [cx + .062, h - .03]], .062, FELT); line([[cx - .045, h - .035], [cx, h - .070], [cx + .045, h - .035]], .070, FELT); line([[cx - .07, h - .012], [cx + .07, h - .012]], .020, [96, 40, 36]); line([[cx - .128, h + .016], [cx, h + .024], [cx + .128, h + .010]], .026, tone(FELT, 1.25)); }
    if (i % 6 === 4) { const u = cx + sh + .06; line([[u, top + .10], [u + .006, top + .82]], .040, [38, 40, 46], { thin: .8 }); line([[u - .035, top + .04], [u - .03, top + .005], [u, top], [u, top + .12]], .014, [150, 112, 66]); }
  }
}
