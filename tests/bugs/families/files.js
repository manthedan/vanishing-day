// Bug 17: a hosted page serves some kinds of files to its owner only.
const SERVED = ['js', 'json', 'jpg', 'png', 'webp'];                   // what a hosted page hands to every visitor (and html and css). Numbers travel as text: x.bin.json
export default {
  says: 'a world only asks for its own files, of kinds that a hosted page hands to everybody, and gets every one of them',
  async check(w) {
    const all = performance.getEntriesByType('resource').map((e) => [new URL(e.name), e.responseStatus]).filter(([u]) => !u.pathname.startsWith('/_')), mine = all.filter(([u]) => u.pathname.startsWith(`/worlds/${w.name}/`)), wrong = [];
    if (mine.length < 4) wrong.push(`only ${mine.length} files asked for: is the list of requests full?`);
    for (const [u, s] of mine) { const kind = u.pathname.split('.').at(-1); if (!SERVED.includes(kind)) wrong.push(`${u.pathname}: a hosted page doesn't hand out .${kind} files`); if (s !== 200) wrong.push(`${u.pathname}: answered ${s}`); }
    for (const [u] of all) if (u.origin !== location.origin) wrong.push(`${u.href}: from another place on the web`);
    return wrong.length ? { what: wrong.join('\n') } : null;
  },
};
