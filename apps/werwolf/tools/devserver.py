#!/usr/bin/env python3
"""Entwicklungs-Server für midnox Werwolf: bildet die Endpunkte von Web.java nach,
damit tv.html und p.html im Desktop-Browser (und in automatischen Tests) laufen.
Aufruf: python3 tools/devserver.py [port]   →  http://127.0.0.1:8350/tv  und  /p
"""
import json, os, sys, threading, time
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
lock = threading.Condition()
evs, view, ver = [], {}, {}
state = {"pid": 1, "v": 1}
MIME = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css",
        ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
        ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".m4a": "audio/mp4", ".json": "application/json"}


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def send(self, code, ctype, body):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        b = self.rfile.read(n).decode("utf-8").strip() if n else ""
        return b or "null"

    def do_POST(self):
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if u.path.startswith("/join"):
            b = self.body()
            with lock:
                pid = state["pid"]; state["pid"] += 1
                evs.append('{"t":"join","pid":%d,"d":%s}' % (pid, b)); lock.notify_all()
            return self.send(200, "application/json", json.dumps({"pid": pid}).encode())
        if u.path.startswith("/ev"):
            b = self.body()
            with lock:
                evs.append('{"t":"ev","pid":%s,"d":%s}' % (q.get("pid", "0"), b)); lock.notify_all()
            return self.send(200, "application/json", b'{"ok":true}')
        if u.path.startswith("/push"):
            b = self.body(); to = q.get("to", "all")
            with lock:
                state["v"] += 1
                keys = list(view.keys()) if to == "all" else [int(to)]
                for k in keys:
                    view[k] = b; ver[k] = state["v"]
                lock.notify_all()
            return self.send(200, "application/json", b'{"ok":true}')
        self.send(404, "text/plain", b"nf")

    def do_GET(self):
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        p = u.path
        if p in ("/", "/tv"): return self.asset("tv.html")
        if p == "/p" or p.startswith("/p/"): return self.asset("p.html")
        if p.startswith("/tvpoll"):
            since = int(q.get("since", 0))
            with lock:
                lock.wait_for(lambda: len(evs) > since, timeout=25)
                out = '{"seq":%d,"evs":[%s]}' % (len(evs), ",".join(evs[since:]))
            return self.send(200, "application/json", out.encode())
        if p.startswith("/ppoll"):
            pid = int(q.get("pid", 0)); since = int(q.get("since", 0))
            with lock:
                if pid not in ver: ver[pid] = 0; view[pid] = "null"
                lock.wait_for(lambda: ver[pid] > since, timeout=25)
                out = '{"ver":%d,"view":%s}' % (ver[pid], view[pid])
            return self.send(200, "application/json", out.encode())
        if p.startswith("/reset"):
            with lock:
                evs.clear(); view.clear(); ver.clear(); lock.notify_all()
            return self.send(200, "application/json", b'{"ok":true}')
        if p.startswith("/info"):
            return self.send(200, "application/json", json.dumps({"ip": "127.0.0.1", "port": self.server.server_port}).encode())
        rel = p.lstrip("/")
        if rel and ".." not in rel: return self.asset(rel)
        self.send(404, "text/plain", b"nf")

    def asset(self, rel):
        f = os.path.join(ASSETS, rel)
        if not os.path.isfile(f): return self.send(404, "text/plain", b"nf")
        self.send(200, MIME.get(os.path.splitext(f)[1], "application/octet-stream"), open(f, "rb").read())


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8350
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
