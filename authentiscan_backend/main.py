"""AuthentiScan FastAPI backend.  Run: uvicorn main:app --reload"""
from auth_fix import create_access_token, get_current_user
try:
    from dotenv import load_dotenv
    load_dotenv()          # reads the .env file next to main.py
except ImportError:
    pass
from auth_fix import create_access_token, get_current_user
import json, os, shutil, tempfile
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import secrets
from google.oauth2 import id_token
from google.auth.transport import requests as g_requests
import auth, barcode_module, cnn_module, db, ratelimit
from auth import optional_user, require_admin, require_user
from risk_engine import assess

DUP_CLIENTS = int(os.getenv("DUP_CLIENTS", 3))   # distinct clients scanning one code before it is flagged
DUP_SCANS = int(os.getenv("DUP_SCANS", 20))      # total scans before flagged
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", 8))   # per image
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

app = FastAPI(title="AuthentiScan API")
if auth.SECRET == "dev-secret-change-me" and os.getenv("APP_ENV") == "production":
    raise RuntimeError("Refusing to start: set a strong JWT_SECRET in .env when APP_ENV=production.")
if auth.SECRET == "dev-secret-change-me":
    print("WARNING: JWT_SECRET is not set. Set a long random value in .env before sharing this app.")
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:8000,http://localhost:5173").split(",")],
                   allow_methods=["*"], allow_headers=["*"])


# ---------- QR / barcode helpers ----------
def is_gtin_shape(code):
    """Normal product barcodes (EAN/UPC) are 8, 12, 13 or 14 digits and are the same on every unit."""
    return bool(code) and code.isdigit() and len(code) in (8, 12, 13, 14)


def ensure_qr_tables():
    """Creates the duplicate-scan log if it is missing (the product catalog itself is read-only)."""
    try:
        db.execute("""CREATE TABLE IF NOT EXISTS code_scans (
                          id INTEGER PRIMARY KEY AUTOINCREMENT,
                          code TEXT NOT NULL,
                          client_id TEXT,
                          created_at TEXT DEFAULT CURRENT_TIMESTAMP)""")
    except Exception as e:
        print("QR table check skipped:", repr(e))


ensure_qr_tables()


# Load the OCR model once at startup so the first upload is not slow
try:
    import ocr_extract
    ocr_extract.get_ocr()
except Exception as e:
    print("OCR warm-up skipped:", repr(e))


def run_ocr(paths, record):
    """Runs OCR on the photos."""
    try:
        print("\n========== OCR START ==========")
        print("Record:", record)
        # print("Images:", paths)

        import ocr_extract

        brands = [r["brand"] for r in db.query(
            "SELECT DISTINCT brand FROM products ORDER BY brand"
        )]

        if record is None:
            print("No trusted record found. Running OCR extraction only...")

            lines = [ln for p in paths for ln in ocr_extract.lines_for(p)]

            print("OCR Lines:", lines)

            ex = {
                k: (str(v) if v else None)
                for k, v in ocr_extract.extract_fields(lines, brands).items()
            }

            print("Extracted Fields:", ex)
            print("========== OCR END ==========\n")

            return None, [], {
                "extracted": ex,
                "checks": {},
                "text": [t for t, _ in lines][:15]
            }

        rec = dict(record)

        results = [ocr_extract.verify_image(p, brands, rec) for p in paths]

        for i, r in enumerate(results):
            print(f"Image {i}: score={r['ocr_match_score']} checks={r['checks']} extracted_brand={r['extracted']['brand']}")

        best = max(results, key=lambda r: r["ocr_match_score"])

        ex_best = best["extracted"]
        for r in results:
            for k, v in r["extracted"].items():
                if v and not ex_best.get(k):
                    ex_best[k] = v
        best["checks"]["batch"] = ex_best["batch"] is not None
        best["reasons"] = [
            x for x in best["reasons"]
            if not (ex_best["batch"] and "Batch" in x)
            and not (ex_best["mfg"] and ex_best["exp"] and "date" in x)
        ]

        print("Best OCR Score:", best["ocr_match_score"])
        print("Best OCR Reasons:", best["reasons"])

        ex = {
            k: (str(v) if v else None)
            for k, v in best["extracted"].items()
        }

        print("========== OCR END ==========\n")

        return (
            best["ocr_match_score"],
            best["reasons"],
            {
                "extracted": ex,
                "checks": best["checks"],
                "text": best["raw_text"][:15]
            }
        )

    except Exception as e:
        print("OCR error:", repr(e))
        return None, [], {"error": f"{type(e).__name__}: {str(e)[:160]}"}



@app.get("/health")
def health(deep: bool = False):
    """Shows what is connected. Open /health in the browser; /health?deep=true also loads the OCR models."""
    out = {"status": "ok", "cnn_model_loaded": os.path.exists(cnn_module.MODEL_PATH),
           "security": {"jwt_secret_changed": auth.SECRET != "dev-secret-change-me", "admin_emails_set": bool(auth.ADMIN_EMAILS)}}
    try:
        out["database"] = {
    "connected": True,
    "products": db.query(
        "SELECT COUNT(*) AS n FROM products",
        one=True
    )["n"]
}
    except Exception as e:
        out["database"] = {"connected": False, "error": str(e)[:200]}; out["status"] = "degraded"
    for key, mod in (("barcode_reader", "pyzbar.pyzbar"), ("paddleocr_installed", "paddleocr")):
        try:
            __import__(mod); out[key] = True
        except Exception as e:
            out[key] = f"missing: {str(e)[:120]}"; out["status"] = "degraded"
    if deep:
        try:
            import ocr_extract; ocr_extract.get_ocr(); out["paddleocr_models_loaded"] = True
        except Exception as e:
            out["paddleocr_models_loaded"] = f"failed: {str(e)[:160]}"; out["status"] = "degraded"
    return out


@app.post("/verify", dependencies=[Depends(ratelimit.limit("verify"))])
async def verify(request: Request, images: list[UploadFile] = File(...), barcode: str | None = Form(None),
                 user=Depends(optional_user)):
    if not 1 <= len(images) <= 3:
        raise HTTPException(400, "Upload 1 to 3 images (front/back/side).")
    tmp, paths = tempfile.mkdtemp(), []
    try:
        for i, f in enumerate(images):
            ext = os.path.splitext(f.filename or "")[1].lower()
            if ext not in (".jpg", ".jpeg", ".png", ".webp"):
                raise HTTPException(400, "Only JPG, PNG or WEBP images are allowed.")
            p = os.path.join(tmp, f"{i}{ext}")
            size = 0
            with open(p, "wb") as out:
                while chunk := f.file.read(1024 * 1024):
                    size += len(chunk)
                    if size > MAX_UPLOAD_BYTES:
                        raise HTTPException(413, f"Image too large (maximum {MAX_UPLOAD_MB} MB each).")
                    out.write(chunk)
            paths.append(p)

        # 1. QR / barcode
        code = (barcode or "").strip()
        if not code:
            # read every photo (the code may be on any of them)
            all_codes = []
            for p in paths:
                all_codes += [c["value"] for c in barcode_module.decode_codes(p)]
            # prefer a valid product barcode for the database lookup; otherwise use the first code (e.g. a QR)
            code = next(
                (c for c in all_codes if is_gtin_shape(c) and barcode_module.valid_gtin(c)),
                all_codes[0] if all_codes else ""
            )
        # QR / serial codes are unique per item; EAN/UPC barcodes are the same on every unit
        serialized = bool(code) and not is_gtin_shape(code)
        # only EAN/UPC codes have a checksum to validate (a QR code is not a GTIN)
        gtin_ok = barcode_module.valid_gtin(code) if is_gtin_shape(code) else None
        code_score = None if gtin_ok is None else (1.0 if gtin_ok else 0.0)

        # 2. Database comparison
        record = None
        import ocr_extract
        db_score = 1.0 if record else 0.0

        # Barcode search: trusted barcodes of a product, then the barcode of a specific pack size (variant)
        if code:
            try:
                record = db.query("""
                    SELECT p.id, p.code, p.brand, p.name, p.category, p.pack_size, p.manufacturer
                    FROM product_barcodes b JOIN products p ON p.id = b.product_id
                    WHERE b.barcode = %s AND b.status IN ('genuine_single','genuine_repeated','both')
                    LIMIT 1
                """, (code,), one=True)
                variant = db.query("""
                    SELECT v.pack_size AS pack_size FROM product_variants v
                    WHERE v.barcode = %s LIMIT 1
                """, (code,), one=True)
                if record and variant and variant["pack_size"]:
                    record = dict(record)
                    record["pack_size"] = variant["pack_size"]       # exact pack size of this barcode
                if record is None and variant is not None:
                    record = db.query("""
                        SELECT p.id, p.code, p.brand, p.name, p.category, v.pack_size AS pack_size, p.manufacturer
                        FROM product_variants v JOIN products p ON p.code = v.product_code
                        WHERE v.barcode = %s LIMIT 1
                    """, (code,), one=True)
            except Exception as e:
                print("Barcode lookup skipped:", repr(e))
            if record:
                matched_by = "barcode"

        # OCR fallback search
        if record is None:
            import ocr_extract

            brands = [
                r["brand"]
                for r in db.query("SELECT DISTINCT brand FROM products ORDER BY brand")
            ]

            lines = []
            for p in paths:
                lines.extend(ocr_extract.lines_for(p))

            extracted = ocr_extract.extract_fields(lines, brands)
            if extracted["brand"]:
                from rapidfuzz import process

                match = process.extractOne(extracted["brand"], brands)
                if match and match[1] >= 80:
                    matched_brand = match[0]

                    print("OCR Brand:", extracted["brand"])
                    print("Matched Brand:", matched_brand)

                    candidates = db.query("""
                        SELECT id, code, brand, name, category, pack_size, manufacturer
                        FROM products
                        WHERE LOWER(brand)=LOWER(%s)
                    """, (matched_brand,))
                    if candidates:
                        record = max(
                            candidates,
                            key=lambda c: ocr_extract.word_coverage(c["name"], lines) or 0
                        )
                        matched_by = "ocr"
                        product_cov = ocr_extract.word_coverage(record["name"], lines) or 0

        if record is None:
            db_score = 0.0
        elif matched_by == "barcode":
            db_score = 1.0
        else:
            db_score = round(0.5 + 0.5 * (product_cov or 0), 2)

        # QR codes have no checksum, so score them by whether the value is registered
        if serialized:
            code_score = 1.0 if (record is not None and matched_by == "barcode") else 0.5

        # 3. Duplicate QR detection (only for QR / serial codes, never for normal EAN/UPC barcodes)
        dup_flagged, dup_score = False, None
        if code and serialized:
            client = request.client.host if request.client else "unknown"
            db.execute("INSERT INTO code_scans (code, client_id) VALUES (%s, %s)", (code, client))
            st = db.query("SELECT COUNT(*) n, COUNT(DISTINCT client_id) c FROM code_scans WHERE code=%s", (code,), one=True)
            dup_flagged = st["c"] >= DUP_CLIENTS or st["n"] >= DUP_SCANS
            dup_score = 0.0 if dup_flagged else 1.0

        # 4. OCR (needs a trusted record to compare with)
        ocr_score, ocr_reasons, ocr_details = run_ocr(paths, record)

        # 4b. Score the barcode by what the database knows about it
        ocr_reasons = list(ocr_reasons or [])
        if code and is_gtin_shape(code):
            try:
                row = db.query("SELECT status FROM product_barcodes WHERE barcode=%s ORDER BY genuine_images DESC LIMIT 1",
                               (code,), one=True)
            except Exception:
                row = None
            bc_status = row["status"] if row else None
            if not barcode_module.valid_gtin(code):
                code_score = 0.0
                ocr_reasons.append("The barcode number is not valid (check digit fails).")
            elif bc_status in ("genuine_single", "genuine_repeated"):
                code_score = 1.0
            elif bc_status == "both":
                code_score = 0.8                      # also seen on fake packs (fakes copy real barcodes)
                db_score = min(db_score, 0.8)         # a copied barcode should not give a full database match
            elif bc_status in ("fake_only", "dummy_pattern"):
                code_score = 0.0
                ocr_reasons.append("This barcode has only been seen on counterfeit or placeholder packs.")
            else:
                code_score = 0.6                      # valid format, but not in the database
        elif not code:
            ocr_reasons.append("No barcode could be read from the photos, so the barcode check was skipped.")

        # 5. CNN image analysis (None until you train a model)
        # image_score = cnn_module.genuine_probability(paths)
        try:
            image_score = cnn_module.genuine_probability(paths)
        except FileNotFoundError:
            image_score = 0.0
                # 5. CNN image analysis (None if the model is missing or fails)
       


        # 6. Risk score + explainable result
        scores = {"image": image_score, "ocr": ocr_score, "code": code_score, "db": db_score, "dup": dup_score}
        out = assess(
            scores,
            True,
            bool(record),
            dup_flagged,
            ocr_reasons
        )

        vid = db.execute(
            "INSERT INTO verifications (user_id, code, product_id, image_score, ocr_score, code_score, db_score, dup_score, risk_score, result, reasons)"
            " VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",
            (int(user["sub"]) if user else None, code or None, record["id"] if record else None, image_score, ocr_score, code_score, db_score, dup_score,
             out["risk_score"], out["result"], json.dumps(out["reasons"])))
        info = None if not record else {
            "brand": record["brand"],
            "product_name": record["name"],
            "category": record["category"],
            "barcode": record["code"],
            "pack_size": record["pack_size"],
            "manufacturer": record["manufacturer"]
        }
        print("\n========== VERIFY RESPONSE ==========")
        print("Code:", code)
        print("Scores:", scores)
        print("Result:", out)
        print("=====================================\n")

        return {
            "verification_id": vid,
            "code": code or None,
            "scores": scores,
            "record": info,
            "ocr": ocr_details,
            **out
        }
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


class Credentials(BaseModel):
    email: str
    password: str


@app.post("/auth/register", dependencies=[Depends(ratelimit.limit("auth"))])
def register(c: Credentials):
    email = c.email.strip().lower()
    if "@" not in email or len(c.password) < 6:
        raise HTTPException(400, "Enter a valid email and a password of at least 6 characters.")
    if db.query("SELECT id FROM users WHERE email=%s", (email,), one=True):
        raise HTTPException(409, "This email is already registered.")
    role = "admin" if email in auth.ADMIN_EMAILS else "user"
    uid = db.execute("INSERT INTO users (email, password_hash, role) VALUES (%s,%s,%s)",
                     (email, auth.hash_password(c.password), role))
    user = {"id": uid, "email": email, "role": role}
    return {"token": auth.make_token(user), "user": user}


@app.post("/auth/login", dependencies=[Depends(ratelimit.limit("auth"))])
def login(c: Credentials):
    email = c.email.strip().lower()
    u = db.query("SELECT * FROM users WHERE email=%s", (email,), one=True)
    if not u or not auth.check_password(c.password, u["password_hash"]):
        raise HTTPException(401, "Wrong email or password.")
    user = {"id": u["id"], "email": u["email"], "role": u["role"]}
    return {"token": auth.make_token(user), "user": user}


GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")


class GoogleToken(BaseModel):
    credential: str


@app.post("/auth/google", dependencies=[Depends(ratelimit.limit("auth"))])
def google_login(body: GoogleToken):
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(500, "Google sign-in is not configured (GOOGLE_CLIENT_ID missing in .env).")
    try:
        info = id_token.verify_oauth2_token(body.credential, g_requests.Request(), GOOGLE_CLIENT_ID, clock_skew_in_seconds=10)
    except ValueError as e:
        print("GOOGLE ERROR:", e)
        raise HTTPException(401, "Invalid Google sign-in. Please try again.")
        
    if not info.get("email_verified") or not info.get("email"):
        raise HTTPException(401, "Your Google email is not verified.")
    email = info["email"].strip().lower()
    u = db.query("SELECT * FROM users WHERE email=%s", (email,), one=True)
    if u:
        user = {"id": u["id"], "email": u["email"], "role": u["role"]}
    else:
        role = "admin" if email in auth.ADMIN_EMAILS else "user"
        uid = db.execute("INSERT INTO users (email, password_hash, role) VALUES (%s,%s,%s)",
                         (email, auth.hash_password(secrets.token_urlsafe(32)), role))
        user = {"id": uid, "email": email, "role": role}
    return {"token": auth.make_token(user), "user": user}


@app.get("/history")
def history(limit: int = 20, user=Depends(require_user)):
    rows = db.query("SELECT id, code, risk_score, result, reasons, created_at FROM verifications"
                    " WHERE user_id=%s ORDER BY id DESC LIMIT %s", (int(user["sub"]), min(limit, 100)))
    for r in rows:
        r["reasons"] = json.loads(r["reasons"]) if r["reasons"] else []
    return rows


class Feedback(BaseModel):
    verification_id: int
    is_correct: bool
    comment: str | None = None


@app.post("/feedback")
def feedback(f: Feedback):
    if not db.query("SELECT id FROM verifications WHERE id=%s", (f.verification_id,), one=True):
        raise HTTPException(404, "Unknown verification.")
    db.execute("INSERT INTO feedback (verification_id, is_correct, comment) VALUES (%s,%s,%s)",
               (f.verification_id, f.is_correct, f.comment))
    return {"saved": True}


@app.get("/feedback")
def list_feedback(_=Depends(require_admin)):
    rows = db.query("SELECT f.id, f.verification_id, f.is_correct, f.comment, f.created_at, v.code, v.result "
                    "FROM feedback f JOIN verifications v ON v.id=f.verification_id ORDER BY f.id DESC LIMIT 50")
    for r in rows:
        r["is_correct"] = bool(r["is_correct"])      # SQLite stores 0/1
    return rows


# ---------------- Admin: trusted product database ----------------
class Product(BaseModel):
    barcode: str
    brand: str
    product_name: str | None = None
    category: str | None = None
    batch_no: str | None = None
    mfg_date: str | None = None   # YYYY-MM-DD
    exp_date: str | None = None


@app.get("/products")
def list_products(_=Depends(require_admin)):
    return db.query("""
SELECT
    id,
    code AS product_code,
    brand,
    name AS product_name,
    category,
    n_genuine_images,
    n_fake_images
FROM products
ORDER BY id
""")


@app.post("/products")
def add_product(_=Depends(require_admin)):
    raise HTTPException(
        status_code=501,
        detail="Adding products through API is disabled. Update catalog.db directly."
    )

@app.delete("/products/{pid}")
def delete_product(pid: int, _=Depends(require_admin)):
    raise HTTPException(
        status_code=501,
        detail="Delete products directly from catalog.db."
    )


@app.get("/stats")
def stats(_=Depends(require_admin)):
    by = {r["result"]: r["n"] for r in db.query("SELECT result, COUNT(*) AS n FROM verifications GROUP BY result")}
    wrong = db.query("SELECT COUNT(*) AS n FROM feedback WHERE is_correct=0", one=True)["n"]
    return {"total": sum(by.values()), "by_result": by, "negative_feedback": wrong}


# Serve the built React site (frontend/dist) from the same server, if present.
if os.path.isdir("frontend/dist"):
    app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="site")