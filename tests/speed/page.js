// Runs in the page before the museum does: a clock that watches what the visitor sees, and what run.mjs asks for afterwards. It knows nothing about how the museum does it, so that old and new can be measured alike.
(() => {
  const speed = window.speed = { drawn: 0, walk: 0, gaps: [], long: [] }, now = () => performance.now(), $ = (id) => document.getElementById(id); let last = 0;
  const card = () => $('view').getContext('webgl2'), dot = new Uint8Array(4), finish = () => { const g = card(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, dot); };      // waits until the card has done all it was told
  const frame = () => {
    requestAnimationFrame(frame); const t = now(), d = t - last; last = t; if (speed.drawn) { speed.gaps.push(d); if (d > 20) speed.long.push([Math.round(t), Math.round(d)]); }
    // Drawn: the hall is on the screen, not only told to be. Walk: the picture you stand before lets you in.
    if (!speed.drawn && document.body?.classList.contains('ready')) { finish(); speed.drawn = now(); last = now(); }
    if (speed.drawn && !speed.walk && window.portal?.worlds.values().next().value.ready) speed.walk = now();
  }; requestAnimationFrame(frame);
  // Frames that took longer than 20 ms, and the time spent in them. A screen shows one every 16.7 ms.
  speed.smooth = (g) => { const s = [...g].sort((a, b) => a - b), late = s.filter((d) => d > 20), at = (q) => s[Math.min(s.length - 1, s.length * q | 0)] ?? 0; return { frames: s.length, median: at(.5), p99: at(.99), longest: s.at(-1) ?? 0, late: late.length, lateMs: late.reduce((a, b) => a + b, 0) }; };
  const wait = (ms = 0) => new Promise((r) => setTimeout(r, ms)), frames = () => new Promise(requestAnimationFrame);
  // One world from nothing to being hung, while the hall is drawn as always. Its files come over the wire (or out of the browser's own store).
  speed.world = async (name) => {
    const p = portal, w = p.worlds.get(name), v = new w.constructor(w.name, w.def); v.parent = w.parent; v.pose = w.pose; v.kids = w.kids; v.thumb = w.thumb; let on = true; const gaps = []; await wait(100); let t1 = now();
    (function draw() { const t = now(); gaps.push(t - t1); t1 = t; if (on) { requestAnimationFrame(draw); p.render(); } })(); gaps.length = 0;
    const t0 = now(); let laid = 0;      // where a world has bring(), its build() doesn't have to wait for load()
    const load = v.load().then(() => { laid = now() - t0; }); if (!v.bring) await load; await v.build(); await load; const ready = now() - t0; await frames(); on = false; if (!v.ready) throw new Error(`${name} never got ready`); v.free(); return { load: laid, build: ready - laid, ready, ...speed.smooth(gaps) };
  };
  // Down the hall at walking speed, while the worlds on both sides come and go.
  speed.stroll = async () => {
    const p = portal, S = p.S, z1 = Math.min(...p.scene.root.kids.map((k) => k.pose.z)), t0 = now(); speed.gaps.length = speed.long.length = 0; S.x = 1.3; const got = new Set();
    while (S.z > z1 + 1 && now() - t0 < 60000) { await frames(); S.yaw = Math.PI; S.x = 1.3; S.vz = -2.6; S.vx = 0; for (const w of p.worlds.values()) if (w.ready) got.add(w.name); }
    return { seconds: (now() - t0) / 1000, ...speed.smooth(speed.gaps), hung: got.size, list: speed.long.slice() };
  };
  // Nothing to do with getting ready: the first picture from one spot before it and one spot inside, over and over. What one costs, card and all.
  speed.still = async () => { const p = portal, w = p.worlds.values().next().value, out = []; for (const z of [1.5, 9]) { await p.pose(0, z, 0, 0, { world: w.name }); finish(); const t = now(); for (let i = 0; i < 60; i++) p.render(); finish(); out.push((now() - t) / 60); } return { before: out[0], inside: out[1] }; };
  speed.names = () => [...portal.worlds.keys()];
  speed.quiet = async () => { await portal.still(); await portal.only(); };
})();
