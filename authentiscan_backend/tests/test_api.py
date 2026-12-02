"""API tests with an in-memory fake database (no SQLite / Pyzbar / PaddleOCR / PyTorch needed)."""
import io, os, sys, types
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Stub pyzbar so tests run on machines without the ZBar library.
pz = types.ModuleType("pyzbar"); pzz = types.ModuleType("pyzbar.pyzbar"); pzz.decode = lambda img: []
sys.modules.update({"pyzbar": pz, "pyzbar.pyzbar": pzz})

import cv2, numpy as np, pytest
from fastapi.testclient import TestClient

os.environ["ADMIN_EMAILS"] = "admin@test.com"
import db, main, ratelimit
from risk_engine import assess


class FakeDB:
    def __init__(s):
        s.users, s.products, s.scans, s.vers, s.fb, s.n = [], [], [], [], [], 0

    def _id(s):
        s.n += 1
        return s.n

    def query(s, sql, params=(), one=False):
        q = " ".join(sql.split()).lower()
        if "from users where email" in q: rows = [u for u in s.users if u["email"] == params[0]]
        elif "count(*) as n from trusted_products" in q: rows = [{"n": len(s.products)}]
        elif "from trusted_products where barcode" in q: rows = [p for p in s.products if p["barcode"] == params[0]]
        elif "select distinct brand" in q: rows = [{"brand": b} for b in {p["brand"] for p in s.products}]
        elif "from code_scans" in q:
            mine = [x for x in s.scans if x[0] == params[0]]
            rows = [{"n": len(mine), "c": len({x[1] for x in mine})}]
        elif "from verifications where user_id" in q: rows = [v for v in reversed(s.vers) if v["user_id"] == params[0]]
        elif "from verifications where id" in q: rows = [v for v in s.vers if v["id"] == params[0]]
        elif "group by result" in q:
            rows = [{"result": r, "n": sum(v["result"] == r for v in s.vers)} for r in {v["result"] for v in s.vers}]
        elif "from feedback f join" in q:
            rows = [{"id": i + 1, "verification_id": f[0], "is_correct": f[1], "comment": f[2], "created_at": "now", "code": "x", "result": "y"} for i, f in enumerate(reversed(s.fb))]
        elif "from feedback" in q: rows = [{"n": sum(not f[1] for f in s.fb)}]
        elif "from trusted_products order by" in q: rows = list(reversed(s.products))
        else: raise AssertionError("Unhandled SQL: " + q)
        return (rows[0] if rows else None) if one else rows

    def execute(s, sql, params=()):
        q = " ".join(sql.split()).lower(); i = s._id()
        if q.startswith("insert into users"): s.users.append({"id": i, "email": params[0], "password_hash": params[1], "role": params[2]})
        elif q.startswith("insert into code_scans"): s.scans.append(params)
        elif q.startswith("insert into verifications"):
            s.vers.append({"id": i, "user_id": params[0], "code": params[1], "risk_score": params[8], "result": params[9],
                           "reasons": params[10], "created_at": "now"})
        elif q.startswith("insert into feedback"): s.fb.append(params)
        elif q.startswith("insert into trusted_products"):
            s.products.append({"id": i, "barcode": params[0], "brand": params[1], "product_name": params[2], "category": params[3],
                               "batch_no": params[4], "mfg_date": params[5], "exp_date": params[6]})
        elif q.startswith("delete from trusted_products"): s.products = [p for p in s.products if p["id"] != params[0]]
        else: raise AssertionError("Unhandled SQL: " + q)
        return i


@pytest.fixture
def client(monkeypatch):
    ratelimit.reset(); fake = FakeDB()
    monkeypatch.setattr(db, "query", fake.query); monkeypatch.setattr(db, "execute", fake.execute)
    monkeypatch.setattr(main, "DUP_SCANS", 3)
    monkeypatch.setattr(main, "run_ocr", lambda paths, record: (None, [], None))   # no OCR models in tests
    monkeypatch.setattr(main.cnn_module, "genuine_probability", lambda paths: 0.9)  # pretend a trained CNN says "looks genuine"
    fake.products.append({"id": 100, "barcode": "4006381333931", "brand": "Simple", "product_name": "Facial Wash", "category": "cosmetics", "batch_no": "AB1", "exp_date": None})
    return TestClient(main.app)


def png():
    ok, buf = cv2.imencode(".png", np.full((60, 60, 3), 200, np.uint8))
    return ("p.png", io.BytesIO(buf.tobytes()), "image/png")


def verify(c, code=None, headers=None):
    return c.post("/verify", files=[("images", png())], data={"barcode": code} if code else {}, headers=headers or {})


def test_risk_engine_bands():
    ok = {"image": None, "ocr": 0.9, "code": 1.0, "db": 1.0, "dup": 1.0}
    assert assess(ok, True, True, False)["result"] == "Likely Genuine"
    assert assess({**ok, "ocr": 0.2}, True, True, False)["result"] == "Potentially Suspicious"
    assert assess(ok, True, True, True)["result"] == "Potentially Suspicious"
    assert assess({k: None for k in ok}, False, False, False)["result"] == "Unable to Verify"


def test_known_code_is_likely_genuine(client):
    r = verify(client, "4006381333931")
    assert r.status_code == 200 and r.json()["result"] == "Likely Genuine"


def test_unknown_code_unable_to_verify(client):
    assert verify(client, "5012345678900").json()["result"] == "Unable to Verify"


def test_no_code_unable_to_verify(client):
    assert verify(client).json()["result"] == "Unable to Verify"


def test_duplicate_detection(client):
    results = [verify(client, "4006381333931").json()["result"] for _ in range(3)]
    assert results[:2] == ["Likely Genuine"] * 2 and results[2] == "Potentially Suspicious"


def test_rejects_bad_upload(client):
    r = client.post("/verify", files=[("images", ("x.txt", io.BytesIO(b"hi"), "text/plain"))])
    assert r.status_code == 400


def test_auth_history_feedback(client):
    assert client.get("/history").status_code == 401
    t = client.post("/auth/register", json={"email": "a@b.com", "password": "secret1"}).json()["token"]
    assert client.post("/auth/register", json={"email": "a@b.com", "password": "secret1"}).status_code == 409
    assert client.post("/auth/login", json={"email": "a@b.com", "password": "bad"}).status_code == 401
    h = {"Authorization": "Bearer " + t}
    vid = verify(client, "4006381333931", h).json()["verification_id"]
    assert len(client.get("/history", headers=h).json()) == 1
    assert client.post("/feedback", json={"verification_id": vid, "is_correct": False}).json() == {"saved": True}
    assert client.post("/feedback", json={"verification_id": 999, "is_correct": True}).status_code == 404


def test_admin_only_product_management(client):
    user = client.post("/auth/register", json={"email": "u@b.com", "password": "secret1"}).json()["token"]
    admin = client.post("/auth/register", json={"email": "admin@test.com", "password": "secret1"}).json()["token"]
    p = {"barcode": "123", "brand": "X"}
    assert client.post("/products", json=p, headers={"Authorization": "Bearer " + user}).status_code == 403
    ha = {"Authorization": "Bearer " + admin}
    pid = client.post("/products", json=p, headers=ha).json()["id"]
    assert client.post("/products", json=p, headers=ha).status_code == 409
    assert any(x["id"] == pid for x in client.get("/products", headers=ha).json())
    assert client.get("/stats", headers=ha).json()["total"] == 0
    client.delete(f"/products/{pid}", headers=ha)
    assert not any(x["id"] == pid for x in client.get("/products", headers=ha).json())


def test_verify_returns_record_and_feedback_list(client):
    admin = client.post("/auth/register", json={"email": "admin@test.com", "password": "secret1"}).json()["token"]
    ha = {"Authorization": "Bearer " + admin}
    body = verify(client, "4006381333931").json()
    assert body["record"]["brand"] == "Simple" and body["ocr"] is None
    client.post("/feedback", json={"verification_id": body["verification_id"], "is_correct": False, "comment": "wrong"})
    fb = client.get("/feedback", headers=ha).json()
    assert len(fb) == 1 and fb[0]["is_correct"] is False
    assert client.get("/feedback").status_code == 401


def test_health_reports_database(client):
    h = client.get("/health").json()
    assert h["database"] == {"connected": True, "products": 1}

def test_health_reports_database_down(client, monkeypatch):
    def boom(*a, **k): raise RuntimeError("cannot connect")
    monkeypatch.setattr(db, "query", boom)
    h = client.get("/health").json()
    assert h["database"]["connected"] is False and h["status"] == "degraded"


def test_valid_code_alone_is_not_enough(client, monkeypatch):
    monkeypatch.setattr(main.cnn_module, "genuine_probability", lambda paths: None)   # no CNN, no OCR
    body = verify(client, "4006381333931").json()
    assert body["result"] == "Unable to Verify" and any("code alone can be copied" in r for r in body["reasons"])


def test_cnn_says_fake_even_with_valid_code(client, monkeypatch):
    monkeypatch.setattr(main.cnn_module, "genuine_probability", lambda paths: 0.1)
    assert verify(client, "4006381333931").json()["result"] == "Potentially Suspicious"


def test_cnn_leaning_fake_is_suspicious(client, monkeypatch):
    monkeypatch.setattr(main.cnn_module, "genuine_probability", lambda paths: 0.45)   # below the 0.5 decision point
    assert verify(client, "4006381333931").json()["result"] == "Potentially Suspicious"


def test_login_is_rate_limited(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "auth", (3, 60))
    codes = [client.post("/auth/login", json={"email": "a@b.com", "password": "x"}).status_code for _ in range(4)]
    assert codes == [401, 401, 401, 429]


def test_verify_is_rate_limited(client, monkeypatch):
    monkeypatch.setitem(ratelimit.LIMITS, "verify", (2, 60))
    assert [verify(client, "4006381333931").status_code for _ in range(3)] == [200, 200, 429]


def test_oversized_image_rejected(client, monkeypatch):
    monkeypatch.setattr(main, "MAX_UPLOAD_BYTES", 10)
    assert verify(client, "4006381333931").status_code == 413
