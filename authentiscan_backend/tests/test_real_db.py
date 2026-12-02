"""Runs the API against a COPY of the real catalog.db (no mocks for the database)."""
import io, os, shutil, sys, types
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
pz = types.ModuleType("pyzbar"); pzz = types.ModuleType("pyzbar.pyzbar"); pzz.decode = lambda img: []
sys.modules.update({"pyzbar": pz, "pyzbar.pyzbar": pzz})

import cv2, numpy as np, pytest
from fastapi.testclient import TestClient

os.environ["ADMIN_EMAILS"] = "admin@test.com"
import db, main, ratelimit

ROOT = os.path.dirname(os.path.dirname(__file__))


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DB_PATH", os.path.join(ROOT, "catalog.db"))          # the REAL file, opened read-only
    monkeypatch.setenv("APP_DB_PATH", str(tmp_path / "app.db"))
    ratelimit.reset()
    monkeypatch.setattr(main, "run_ocr", lambda paths, record: (None, [], None))
    monkeypatch.setattr(main.cnn_module, "genuine_probability", lambda paths: 0.9)
    return TestClient(main.app)


def png():
    ok, buf = cv2.imencode(".png", np.full((60, 60, 3), 200, np.uint8))
    return ("p.png", io.BytesIO(buf.tobytes()), "image/png")


def verify(c, code, headers=None):
    return c.post("/verify", files=[("images", png())], data={"barcode": code}, headers=headers or {})


def test_health_sees_catalog(client):
    h = client.get("/health").json()
    assert h["database"]["connected"] is True and h["database"]["products"] == 66   # genuine_single 48 + repeated 3 + both 15


def test_genuine_barcode_found_and_fake_only_not(client):
    ok = verify(client, "8906087775645").json()           # genuine_repeated, Derma Co
    assert ok["record"]["brand"] == "The Derma Co" and ok["result"] == "Likely Genuine"
    fake = verify(client, "8909106088023").json()         # fake_only in the catalog
    assert fake["record"] is None and fake["result"] != "Likely Genuine"
    dummy = verify(client, "0000000000000").json()        # dummy_pattern
    assert dummy["record"] is None


def test_history_and_feedback_persist(client):
    t = client.post("/auth/register", json={"email": "a@b.com", "password": "secret1"}).json()["token"]
    h = {"Authorization": "Bearer " + t}
    vid = verify(client, "8906087775645", h).json()["verification_id"]
    rows = client.get("/history", headers=h).json()
    assert len(rows) == 1 and rows[0]["result"] == "Likely Genuine" and isinstance(rows[0]["reasons"], list)
    assert client.post("/feedback", json={"verification_id": vid, "is_correct": False, "comment": "x"}).json() == {"saved": True}


def test_admin_add_and_delete_product(client):
    admin = client.post("/auth/register", json={"email": "admin@test.com", "password": "secret1"}).json()["token"]
    ha = {"Authorization": "Bearer " + admin}
    p = {"barcode": "4006381333931", "brand": "Dove", "product_name": "Test Bar", "category": "soap", "batch_no": "B1", "exp_date": "2028-01-01"}
    pid = client.post("/products", json=p, headers=ha).json()["id"]
    assert client.post("/products", json=p, headers=ha).status_code == 409
    rec = verify(client, "4006381333931").json()["record"]
    assert rec["product_name"] == "Test Bar" and rec["batch_no"] == "B1" and rec["exp_date"] == "2028-01-01"
    assert any(x["id"] == pid for x in client.get("/products", headers=ha).json())
    client.delete(f"/products/{pid}", headers=ha)
    assert verify(client, "4006381333931").json()["record"] is None
    # removing a catalog barcode only hides it in app_data.db
    cid = db.query("SELECT id FROM trusted_products WHERE barcode=%s", ("8906087775645",), one=True)["id"]
    client.delete(f"/products/{cid}", headers=ha)
    assert verify(client, "8906087775645").json()["record"] is None


def test_catalog_file_never_modified(client):
    import hashlib
    path = os.path.join(ROOT, "catalog.db")
    before = hashlib.sha256(open(path, "rb").read()).hexdigest()
    admin = client.post("/auth/register", json={"email": "admin@test.com", "password": "secret1"}).json()["token"]
    client.post("/products", json={"barcode": "123", "brand": "X"}, headers={"Authorization": "Bearer " + admin})
    verify(client, "8906087775645"); client.get("/health")
    assert hashlib.sha256(open(path, "rb").read()).hexdigest() == before
    assert db.query("SELECT COUNT(*) n FROM cat.products", one=True)["n"] == 9
