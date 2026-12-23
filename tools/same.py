"""Does the museum still look and walk exactly the same?

  python3 tools/same.py take OUT [--root CHECKOUT] [--only field,hall,...] [--session NAME]
      Opens CHECKOUT/web in a real browser and walks every world's guided tour in fixed steps. Saves nine pictures per tour, the
      visitor's position at every step, where 200 blind walks end up, and views of the hall and of the pictures inside pictures.
  python3 tools/same.py compare A B
      Compares two such folders. Leaves with 1 if anything differs. B may hold fewer worlds than A (--only).

It only uses window.portal (still, only, place, walk, record, step, render, pose, tourOf, worlds, S), so keep that working. Needs Pillow and numpy to compare."""
import argparse, functools, glob, http.server, os, subprocess, sys, threading

PAGE = r"""(() => { (async () => {
  const send = (name, body) => fetch('/_same/' + name, { method: 'POST', body }), ONLY = '__ONLY__'.split(',').filter(Boolean), wants = (n) => !ONLY.length || ONLY.includes(n);
  const p = portal, S = p.S, root = p.scene.root, view = document.getElementById('view');
  const rand = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shoot = async (name) => { p.render(); const b = await new Promise((ok) => view.toBlob(ok, 'image/png')); await send(name + '.png', b); };
  const at = () => [S.world.name ?? 'hall', S.x, S.y, S.z, S.yaw, S.pitch].map((v) => typeof v === 'number' ? v.toFixed(7) : v).join(' ');
  const fresh = () => { Math.random = rand(1); for (const w of p.worlds.values()) w.reset(); };
  await p.still();
  for (const w of p.worlds.values()) {
    if (!wants(w.name)) continue;
    const near = new Set(p.tourOf(w).map((k) => k[5]).filter((v) => v !== root)); near.add(w); for (const v of [...near]) { for (let q = v.parent; q && q !== root; q = q.parent) near.add(q); for (const c of v.kids) near.add(c); }
    await p.only(...[...near].map((v) => v.name)); fresh();
    const secs = p.record(w.name), stops = [0, .08, .16, .3, .45, .6, .75, .9, .99].map((f) => Math.round(f * secs * 30)), log = []; let n = 0, k = 0;
    while (S.tour && n < 12000) { if (n === stops[k]) await shoot(w.name + '-' + k++); else if (n % 5 === 0) p.render(); p.step(1 / 30); log.push(at()); n++; }
    await shoot(w.name + '-end'); await send(w.name + '-tour.txt', log.join('\n'));
    fresh(); const r = rand(7), ends = [], { ZC, HW } = w.D;
    for (let i = 0; i < 200; i++) { p.place(w, (r() - .5) * HW * 8, ZC + .3 + r() ** 2 * ZC * 8, 0, 0); let a = r() * 6.2832; for (let j = 0; j < 60; j++) { p.walk(Math.sin(a) * .1, Math.cos(a) * .1); a += (r() - .5) * .3; } p.step(0); ends.push(at()); }
    await send(w.name + '-walks.txt', ends.join('\n'));
  }
  if (wants('hall')) {
    const names = [...p.worlds.values()].filter((w) => w.parent === root).map((w) => w.name); await p.only(names[0], names[1], names[2]); fresh();
    const zs = root.kids.map((c) => c.pose.z), lo = Math.min(...zs), hi = Math.max(...zs);
    for (let i = 0; i < 6; i++) { p.place(root, .8, hi + (lo - hi) * (i + .5) / 6, i % 2 ? 0 : Math.PI, 0); p.step(0); await shoot('hall-' + i); }
    for (let i = 0; i < 6; i++) { p.place(root, .8, hi + (lo - hi) * (i + .5) / 6, i % 2 ? 1.3 : -1.3, 0); p.step(0); await shoot('hall-' + (6 + i)); }
  }
  if (wants('inside')) for (const w of p.worlds.values()) if (w.parent !== root) {
    await p.only(w.parent.name, w.name); fresh();
    for (const [i, a] of [[0, [0, -4, 0, 0]], [1, [.4, 1, .2, 0]], [2, [0, w.D.ZC + 2 * w.D.K, Math.PI, 0]], [3, [1, w.D.ZC + 6 * w.D.K, 2.8, 0]]]) { await p.pose(...a, { world: w.name }); await shoot('inside-' + w.name + '-' + i); }
  }
  await send('done', 'ok');
})().catch((e) => fetch('/_same/failed', { method: 'POST', body: String(e.stack ?? e) })); return 'started'; })()"""

def take(a):
    out, over, said = os.path.abspath(a.out), threading.Event(), {}
    os.makedirs(out, exist_ok=True)
    class H(http.server.SimpleHTTPRequestHandler):
        def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
        def log_message(self, *_): pass
        def do_POST(self):
            name, body = os.path.basename(self.path), self.rfile.read(int(self.headers["Content-Length"]))
            if name in ("done", "failed"): said[name] = body.decode(); over.set()
            else: open(os.path.join(out, name), "wb").write(body)
            self.send_response(204); self.end_headers()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(H, directory=os.path.join(os.path.abspath(a.root), "web")))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    env = dict(os.environ, AGENT_BROWSER_SESSION=a.session, AGENT_BROWSER_ARGS="--no-sandbox,--use-gl=angle,--use-angle=vulkan,--enable-features=Vulkan,--ignore-gpu-blocklist")
    ab = lambda *c: subprocess.run(["agent-browser", *c], env=env, capture_output=True, text=True, timeout=120)
    try:
        for _ in range(3):
            ab("open", "about:blank"); ab("set", "viewport", "960", "540"); ab("open", f"http://127.0.0.1:{srv.server_port}/?full")
            r = ab("wait", "--fn", "document.body.classList.contains('ready')&&!!window.portal")
            if r.returncode == 0: break
        else: sys.exit("the page didn't open: " + r.stdout + r.stderr)
        r = ab("eval", PAGE.replace("__ONLY__", a.only))
        if "started" not in r.stdout: sys.exit("couldn't start: " + r.stdout + r.stderr)
        if not over.wait(a.limit): sys.exit("no end after %d s" % a.limit)
        if "failed" in said: sys.exit("FAILED " + said["failed"])
        print(len(os.listdir(out)), "files in", out)
    finally: ab("close"); srv.shutdown()

def compare(a):
    import numpy as np
    from PIL import Image
    names = sorted(os.path.basename(f) for f in glob.glob(os.path.join(a.b, "*.*"))); bad = 0
    if not names: sys.exit("nothing to compare in " + a.b)
    for n in names:
        A, B = os.path.join(a.a, n), os.path.join(a.b, n)
        if not os.path.exists(A): print("only in B:", n); bad += 1; continue
        x, y = open(A, "rb").read(), open(B, "rb").read()
        if x == y: continue
        if n.endswith(".png"):
            p, q = (np.asarray(Image.open(f).convert("RGB")).astype(int) for f in (A, B))
            if p.shape != q.shape: print(f"DIFFERENT {n}: size {p.shape} {q.shape}"); bad += 1; continue
            d = np.abs(p - q).max(2)
            if d.max() == 0: continue
            print(f"DIFFERENT {n}: {100 * (d > 0).mean():.3f}% of pixels, {100 * (d > 8).mean():.3f}% by more than 8, most {d.max()}")
        else:
            p, q = x.decode().split("\n"), y.decode().split("\n"); i = next((i for i, (u, v) in enumerate(zip(p, q)) if u != v), min(len(p), len(q)))
            print(f"DIFFERENT {n}: line {i} of {len(p)}/{len(q)}: {p[i] if i < len(p) else '-'} | {q[i] if i < len(q) else '-'}")
        bad += 1
    print(f"{len(names) - bad} of {len(names)} the same"); sys.exit(1 if bad else 0)

if __name__ == "__main__":
    P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); sub = P.add_subparsers(required=True)
    t = sub.add_parser("take"); t.add_argument("out"); t.add_argument("--root", default=os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); t.add_argument("--only", default=""); t.add_argument("--session", default="portal-same"); t.add_argument("--limit", type=int, default=1500); t.set_defaults(go=take)
    c = sub.add_parser("compare"); c.add_argument("a"); c.add_argument("b"); c.set_defaults(go=compare)
    a = P.parse_args(); a.go(a)
