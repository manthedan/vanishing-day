"""Run the page locally: python3 tools/serve.py [port], then open http://127.0.0.1:8791 (or your port)"""
import http.server, functools, os, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header("Cache-Control", "no-store"); super().end_headers()
    def log_message(self, *a): pass
web = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web")
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8791), functools.partial(H, directory=web)).serve_forever()
