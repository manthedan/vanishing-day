// Bug 22: on a phone held upright, the round button you walk with lay over a corner of "Back to the gallery".
const SIZES = [[320, 568], [360, 640], [360, 800], [375, 667], [375, 812], [390, 844], [412, 915], [430, 932], [540, 720], [568, 320], [600, 960], [667, 375], [740, 360], [820, 1180], [844, 390], [844, 250], [932, 430], [1180, 820]], FONTS = ['', 'DejaVu Serif, serif'], LONG = 'Sudden Shower over Shin-Ohashi Bridge and Atake, Utagawa Hiroshige';     // the second font runs wide: a phone has other fonts than this machine
let page = null;
// The page without its programs, in a window of its own, for a finger instead of a mouse.
async function sheet() {
  if (page) return page; const d = new DOMParser().parseFromString(await (await fetch('/index.html')).text(), 'text/html'); for (const s of d.querySelectorAll('script')) s.remove();
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;left:0;top:0;border:0;visibility:hidden'; f.srcdoc = '<!DOCTYPE html>' + d.documentElement.outerHTML; await new Promise((ok) => { f.onload = ok; document.body.append(f); });
  let n = 0; for (const r of f.contentDocument.styleSheets[0].cssRules) if (r.media?.mediaText.includes('pointer: coarse')) { n++; r.media.mediaText = r.media.mediaText.replace(/\(pointer: coarse\)( and )?/, '') || 'all'; }
  if (!n) throw new Error('nothing in the page is meant for a finger'); return page = f;
}
export default {
  once: true,
  says: 'on every touch screen the buttons are whole, large enough for a finger and clear of each other, and the ones for walking stay where they are',
  cases: () => SIZES.flatMap(([w, h]) => FONTS.flatMap((_, font) => ['Turn sound off', 'Sound unavailable'].map((sound) => ({ w, h, font, sound })))),
  async check(_, { w, h, font, sound }) {
    const f = await sheet(), d = f.contentDocument, $ = (id) => d.getElementById(id), wrong = [], stood = {}; f.style.width = w + 'px'; f.style.height = h + 'px'; d.body.style.fontFamily = FONTS[font]; $('sound').textContent = sound; $('loading').hidden = true; $('faster').hidden = false; $('where').textContent = LONG;
    for (const where of ['', 'away']) {
      d.body.className = 'ready ' + where; const all = [...d.querySelectorAll('.foot > *, #thumb > *')].map((e) => [e.id || e.className, e.getBoundingClientRect(), e.tagName === 'BUTTON']).filter(([, r]) => r.width), at = where ? 'inside a painting' : 'in the hall';
      for (const n of ['hold', 'step']) { const r = all.find(([k]) => k === n)?.[1]; if (!r) { wrong.push(`${at} there is no ${n}`); continue; } const s = `${r.x} ${r.y}`; if (stood[n] && stood[n] !== s) wrong.push(`${n} moves when you step inside`); stood[n] = s; }
      for (const [n, r, button] of all) { if (r.left < 0 || r.top < 0 || r.right > w || r.bottom > h) wrong.push(`${at} ${n} runs off the screen`); if (button && Math.min(r.width, r.height) < 40) wrong.push(`${at} ${n} is ${r.width | 0} x ${r.height | 0}`); }
      for (const [i, [a, p]] of all.entries()) for (const [b, q] of all.slice(i + 1)) { const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > .5 && y > .5) wrong.push(`${at} ${b} covers ${x | 0} x ${y | 0} of ${a}`); }
    }
    return wrong.length ? { what: `${w} x ${h}: ` + [...new Set(wrong)].join('; ') } : null;
  },
};
