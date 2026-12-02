"""SQLite layer. Two files:
  catalog.db   your product database, opened READ-ONLY (never modified)   -> DB_PATH
  app_data.db  the app's own tables (users, history, feedback ...), created automatically -> APP_DB_PATH"""
import os, pathlib, sqlite3, threading
try:
    from dotenv import load_dotenv
    load_dotenv()          # every script that uses the database reads .env
except ImportError:
    pass

_HERE = os.path.dirname(os.path.abspath(__file__))
_ready, _lock = set(), threading.Lock()


def _abs(p):
    return p if os.path.isabs(p) else os.path.join(_HERE, p)


def catalog_path():
    return _abs(os.getenv("DB_PATH", "catalog.db"))


def app_path():
    return _abs(os.getenv("APP_DB_PATH", "app_data.db"))


def _read(name):
    with open(os.path.join(_HERE, name), encoding="utf-8") as fh:
        return fh.read()


def _conn():
    cat, app = catalog_path(), app_path()
    if not os.path.exists(cat):
        raise FileNotFoundError(f"Database file not found: {cat} (put catalog.db next to main.py or set DB_PATH)")
    conn = sqlite3.connect(app, timeout=30, uri=True)
    conn.row_factory = lambda cur, row: {d[0]: row[i] for i, d in enumerate(cur.description)}
    conn.execute("ATTACH DATABASE ? AS cat", (pathlib.Path(cat).as_uri() + "?mode=ro",))   # read-only: catalog.db is never written
    with _lock:
        if app not in _ready:
            conn.executescript(_read("app_schema.sql")); conn.commit()
            _ready.add(app)
    conn.executescript(_read("app_views.sql"))
    return conn


def _sql(sql):
    return sql.replace("%s", "?")     # the rest of the code was written with MySQL-style placeholders


def query(sql, params=(), one=False):
    conn = _conn()
    try:
        rows = conn.execute(_sql(sql), tuple(params)).fetchall()
        return (rows[0] if rows else None) if one else rows
    finally:
        conn.close()


def execute(sql, params=()):
    conn = _conn()
    try:
        cur = conn.execute(_sql(sql), tuple(params))
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()
