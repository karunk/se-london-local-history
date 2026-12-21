#!/usr/bin/env python3
"""Local web server for the site.

Like `python3 -m http.server`, but it rebuilds data/entries.json from
data/entries/*.json whenever the map asks for it, so pins saved in the
editor show up on reload. Problems with an entry are printed here and the
last good data/entries.json is served.

    python3 scripts/serve.py            # http://localhost:8000
"""
import functools
import http.server
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000


class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.split("?")[0] == "/data/entries.json":
            subprocess.run([sys.executable, str(ROOT / "scripts" / "build_index.py")], cwd=ROOT)
        super().do_GET()

    def end_headers(self):
        # Always revalidate, so edits show up on a normal reload.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as httpd:
        print(f"Serving {ROOT} at http://localhost:{PORT}/  (editor: http://localhost:{PORT}/admin/)")
        httpd.serve_forever()
