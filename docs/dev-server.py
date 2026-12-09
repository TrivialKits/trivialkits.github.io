#!/usr/bin/env python3
"""Local review server. Serves the site and a fake counter, so nothing touches the real numbers.
Run from the repo root:  python3 docs/dev-server.py   then open http://localhost:8000/
Fake numbers live in memory and reset when you stop the server."""
import http.server, json, sys

STATS = {"files": 1284, "saved": 3435973837, "pdf": 900, "image": 384, "tasks": 57}

class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        self.send_response(204)
        for k, v in (("Access-Control-Allow-Origin", "*"), ("Access-Control-Allow-Headers", "*"), ("Access-Control-Allow-Methods", "GET,POST")):
            self.send_header(k, v)
        self.end_headers()
    def do_GET(self):
        if self.path.startswith("/__counter/stats"): return self._json(200, STATS)
        return super().do_GET()
    def do_POST(self):
        if not self.path.startswith("/__counter/count"): return self._json(404, {})
        n = int(self.headers.get("Content-Length") or 0)
        d = json.loads(self.rfile.read(n) or b"{}")
        STATS["tasks"] += 1
        if d.get("files"):
            STATS["files"] += d["files"]; STATS["saved"] += max(0, d.get("before", 0) - d.get("after", 0))
        return self._json(200, STATS)
    def log_message(self, *a): pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
print(f"Local site: http://localhost:{port}/  (fake counter)")
http.server.ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
