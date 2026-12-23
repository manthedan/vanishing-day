(async () => {
  const { keep, height, local2, shore, onDeck, shore2 } = await import('./worlds/jatte/plan.js'), w = portal.worlds.get('jatte'); await portal.need('jatte');
  const R = .2, key = (i, j) => i * 4096 + j, ok = (x, z) => { const [a, b] = keep(x, z, {}, w); return Math.hypot(a - x, b - z) < .02; };
  // flood: every free spot that can be reached in small steps from just inside the frame
  const free = new Set(), seen = new Set(); for (let i = -220; i < 130; i++) for (let j = -260; j < 380; j++) if (ok(i * R, j * R)) free.add(key(i + 1000, j + 1000));
  const q = [[0, 20]]; seen.add(key(1000, 1020)); while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a + 1000, j + b + 1000); if (free.has(k) && !seen.has(k)) { seen.add(k); q.push([i + a, j + b]); } } }
  const lost = [...free].filter((k) => !seen.has(k)).map((k) => [((Math.floor(k / 4096)) - 1000) * R, ((k % 4096) - 1000) * R].map((v) => +v.toFixed(1)));
  // random strolls: how far does one step ever throw you, does one end under water, does one get stuck
  let worst = 0, at = null, wet = 0, stuck = 0, n = 0, wetAt = null; const starts = [[0, 4], [2, -6], [-10, -8], [-20.5, -8], [1, 40], [7, 1], [-25, 0], [-3, 20]];
  for (let s = 0; s < 240; s++) { let [x, z] = starts[s % 8], a = Math.random() * 6.28, still = 0; [x, z] = keep(x, z, {}, w); for (let i = 0; i < 1200; i++) { a += (Math.random() - .5) * .5; const [u, v] = keep(x + Math.sin(a) * .05, z + Math.cos(a) * .05, {}, w), d = Math.hypot(u - x, v - z); if (d > worst) { worst = d; at = [x, z, u, v].map((q) => +q.toFixed(2)); } if (d < .004) { still++; a += 1; } n++; x = u; z = v; if (height(x, z) < -1.1) { wet++; wetAt = [x, z]; } } if (still > 600) stuck++; }
  return JSON.stringify({ free: free.size, reached: seen.size, lost: lost.length, someLost: lost.filter((_, i) => i % Math.ceil(lost.length / 14) === 0), worst: +worst.toFixed(3), at, wet, wetAt, stuck, n });
})()
