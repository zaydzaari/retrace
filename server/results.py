"""Tiny results service for the RETRACE Memory Challenge (Python stdlib only).

POST /api/challenge  {found, rank, seconds, details, questions, archive} -> appends one anonymous line
GET  /api/challenge  -> list of {found, rank, seconds}
No names, IPs or photos are stored. Runs behind nginx on 127.0.0.1:5310.
Self-check: python results.py --test
"""
import json, os, sys, time, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

FILE = os.environ.get("RESULTS_FILE", "/var/lib/retrace/challenge.jsonl")
PORT = int(os.environ.get("PORT", "5310"))
LIMIT_PER_HOUR = 60  # per client, kept in memory only
lock = threading.Lock()
hits: dict[str, list[float]] = {}


def clean(d):
    """Return a safe record or None. Trust boundary: everything is checked."""
    if not isinstance(d, dict) or not isinstance(d.get("found"), bool):
        return None
    def num(k, lo, hi):
        v = d.get(k)
        return v if isinstance(v, int) and not isinstance(v, bool) and lo <= v <= hi else None
    r = {"found": d["found"], "seconds": num("seconds", 0, 7200), "archive": num("archive", 1, 100000),
         "details": num("details", 0, 200), "questions": num("questions", 0, 50), "rank": num("rank", 1, 100000)}
    if r["seconds"] is None or r["archive"] is None or (r["found"] and r["rank"] is None):
        return None
    if r["rank"] is not None and r["rank"] > r["archive"]:  # a rank past the end of the archive is not a real round
        return None
    if not r["found"]:
        r["rank"] = None
    r["at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    return r


def read_all():
    if not os.path.exists(FILE):
        return []
    with open(FILE, encoding="utf-8") as f:
        rows = [json.loads(l) for l in f if l.strip()]
    return [{"found": r["found"], "rank": r["rank"], "seconds": r["seconds"]} for r in rows]


class H(BaseHTTPRequestHandler):
    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split("?")[0] != "/api/challenge":
            return self._send(404, {"error": "not found"})
        with lock:
            self._send(200, read_all())

    def do_POST(self):
        if self.path != "/api/challenge":
            return self._send(404, {"error": "not found"})
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > 4096:
            return self._send(413, {"error": "too large"})
        who = self.headers.get("X-Real-IP") or self.client_address[0]
        now = time.time()
        with lock:
            recent = [t for t in hits.get(who, []) if now - t < 3600]
            if len(recent) >= LIMIT_PER_HOUR:
                return self._send(429, {"error": "slow down"})
            hits[who] = recent + [now]
        try:
            rec = clean(json.loads(self.rfile.read(n)))
        except ValueError:
            rec = None
        if rec is None:
            return self._send(400, {"error": "bad record"})
        with lock:
            os.makedirs(os.path.dirname(FILE), exist_ok=True)
            with open(FILE, "a", encoding="utf-8") as f:
                f.write(json.dumps(rec) + "\n")
        self._send(201, {"ok": True})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    if "--test" in sys.argv:
        assert clean({"found": True, "rank": 3, "seconds": 40, "archive": 3212, "details": 4, "questions": 1})["rank"] == 3
        assert clean({"found": True, "seconds": 40, "archive": 3212}) is None          # found needs a rank
        assert clean({"found": False, "rank": 9, "seconds": 40, "archive": 3212})["rank"] is None
        assert clean({"found": "yes", "seconds": 1, "archive": 1}) is None
        assert clean({"found": True, "rank": 5000, "seconds": 9, "archive": 3381}) is None  # rank beyond the archive
        assert clean({"found": True, "rank": True, "seconds": 1, "archive": 1}) is None  # bool is not a number
        assert clean([1, 2]) is None
        print("self-check ok")
    else:
        ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
