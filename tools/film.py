"""Record a film of the museum. python3 tools/film.py out.mp4 cuts.json [fps]   (the page must be open: Q=full WORLD=film tools/look.sh open 1920 1080)
cuts.json: [["world", from, to], ...] in seconds of that world's guided walk; or ["world", from, to, [[t, x, z, yaw, pitch], ...]] with a path of its own in that world's metres."""
import http.server, json, os, subprocess, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out, cuts = sys.argv[1], json.load(open(sys.argv[2])); fps = int(sys.argv[3]) if len(sys.argv) > 3 else 30; PORT = 8792
ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
JS = """(async () => {
  const cuts = %s, fps = %d, p = portal, S = p.S, c = document.getElementById('view'), css = document.createElement('style'); css.textContent = '.foot,#thumb{display:none!important}'; document.head.append(css); S.frozen = true; p.quality.cells = 64; p.scene.scale = 1;
  const send = (path, body) => fetch('http://127.0.0.1:%d/' + path, { method: 'POST', body }), shoot = async () => { p.render(); const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', .95)); await send('f', b); };
  try { await p.still(); for (const [name, a, b, path] of cuts) {
    const w = p.worlds.get(name), own = w.def.tour; if (path) w.def.tour = path; for (const v of p.worlds.values()) if (v.ready && v !== w && v !== w.parent) v.free(); for (let q = w; q && q !== p.scene.root; q = q.parent) await p.need(q.name); for (const k of p.tourOf(w)) if (k[5] !== p.scene.root) await p.need(k[5].name);
    p.record(name); let t = 0; while (S.tour && t < b) { p.step(1 / fps); t += 1 / fps; if (t >= a) await shoot(); else if (t > a - 1) p.render(); else { p.scene.scale = .25; p.render(); p.scene.scale = 1; } } if (path) w.def.tour = own; await send('log', name + ' ' + t.toFixed(1));
  } await send('end', ''); } catch (e) { await send('log', 'FAILED ' + (e.stack || e)); await send('end', ''); }
})()""" % (json.dumps(cuts), fps, PORT)


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_OPTIONS(self): self.send_response(204); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Headers", "content-type"); self.end_headers()
    def do_GET(self): self.send_response(200); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Content-Type", "text/javascript"); self.end_headers(); self.wfile.write(JS.encode())
    def do_POST(self):
        b = self.rfile.read(int(self.headers["Content-Length"]))
        if self.path == "/f": ff.stdin.write(b)
        elif self.path == "/log": print(b.decode(), flush=True)
        self.send_response(204); self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers()
        if self.path == "/end": ff.stdin.close(); ff.wait(); print("saved", out, flush=True); os._exit(0)


print("now run: tools/look.sh eval \"import('http://127.0.0.1:%d/film.js');1\"" % PORT, flush=True); http.server.HTTPServer(("127.0.0.1", PORT), H).serve_forever()
