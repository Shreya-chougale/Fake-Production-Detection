"""Tiny in-memory rate limiter (per client IP). Fine for one server process; use a reverse proxy / Redis for more.
Behind a proxy, run uvicorn with --proxy-headers so the real client IP is used."""
import os, time
from collections import defaultdict, deque
from fastapi import HTTPException, Request

LIMITS = {"verify": (int(os.getenv("RATE_VERIFY", 30)), 60),   # (max calls, per seconds)
          "auth": (int(os.getenv("RATE_AUTH", 10)), 60)}
_hits = defaultdict(deque)


def reset():
    _hits.clear()


def limit(name):
    def dep(request: Request):
        ip = request.client.host if request.client else "unknown"
        n, window = LIMITS[name]
        q, now = _hits[(name, ip)], time.time()
        while q and now - q[0] > window:
            q.popleft()
        if len(q) >= n:
            raise HTTPException(429, f"Too many requests. Please wait up to {window} seconds and try again.")
        q.append(now)
    return dep
