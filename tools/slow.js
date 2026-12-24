// tools/look.sh slow: load and build a world (WORLD, from scratch) and list every frame over 50 ms with what held it up. Nothing listed is best; one or two up to 60 ms are fine.
(async () => {
  const { World } = await import('./engine/world.js'), { pictures } = await import('./museum.js'), name = 'NAME', w = new World(name, { ...pictures[name], ...(await import(`./worlds/${name}/world.js`)).default }), L = [];
  const o = new PerformanceObserver((l) => { for (const e of l.getEntries()) L.push(['frame of', Math.round(e.duration), 'ms:',
    ...e.scripts.filter((s) => s.duration > 8).map((s) => `${Math.round(s.duration)} ms from ${s.sourceFunctionName || s.invoker} (${s.sourceURL.split('/').slice(-2).join('/')})`)].join(' ')); }); o.observe({ type: 'long-animation-frame' });
  await new Promise((r) => setTimeout(r, 300)); let t = performance.now(); await w.load(); const a = performance.now() - t; await new Promise((r) => setTimeout(r, 200)); L.push('-- loaded in ' + Math.round(a) + ' ms, now building'); t = performance.now(); await w.build(); L.push('-- built in ' + Math.round(performance.now() - t) + ' ms'); await new Promise((r) => setTimeout(r, 300)); w.free(); o.disconnect(); return '\n' + L.join('\n');
})()
