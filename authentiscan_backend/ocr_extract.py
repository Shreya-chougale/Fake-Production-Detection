"""
OCR extraction + database comparison for the Fake Product Detection system.
Install:  pip install paddlepaddle paddleocr opencv-python
Check the PaddleOCR docs for your installed version (2.x and 3.x differ);
read_text() below handles both result formats.
"""
import os
import re
import time
import sqlite3
from datetime import datetime
from difflib import SequenceMatcher

import cv2
import easyocr

os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")  # faster start-up

_reader = None   


def get_ocr():
    global _reader

    if _reader is None:
        _reader = easyocr.Reader(['en'], gpu=False)

    return _reader

MIN_CONF = 0.45  # lines below this confidence are ignored


# ---------- 1. Preprocessing (OpenCV) ----------
def preprocess(path):
    img = cv2.imread(path)
    if img is None:
        raise ValueError(f"Cannot read image: {path}")
    h, w = img.shape[:2]
    if max(h, w) < 1000:                      # upscale small images
        img = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray = cv2.fastNlMeansDenoising(gray, h=10)

    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))  # boost contrast
    gray = clahe.apply(gray)

    gray = cv2.adaptiveThreshold(
        gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        11,
        2
    )

    return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)


# ---------- 2. Run OCR (works with PaddleOCR 2.x and 3.x) ----------
def read_text(img):
    """
    Returns a list of (text, confidence).
    Compatible with the rest of the project.
    """
    reader = get_ocr()

    results = reader.readtext(img)

    lines = []

    for result in results:
        _, text, conf = result

        text = text.strip()

        if text:
            lines.append((text, float(conf)))

    return lines


# ---------- 3. Field extraction ----------
DATE_FORMATS = ["%d/%m/%Y", "%d-%m-%Y", "%m/%Y", "%m-%Y", "%b %Y", "%B %Y",
                "%d/%m/%y", "%m/%y", "%b-%Y", "%b/%Y"]
DATE_RE = r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}[/-]\d{2,4}|[A-Za-z]{3,9}[ /-]\d{2,4})"
BATCH_RE = re.compile(r"(?:BATCH\s*(?:NO|NUMBER|#)?|B\.?\s*NO|LOT)\s*[:.\-]?\s*([A-Z0-9/\-]{3,})", re.I)
MFG_RE = re.compile(r"(?:MFG|MFD|MANUFACTURED|PROD(?:UCTION)?)\.?\s*(?:DATE)?\s*[:.\-]?\s*" + DATE_RE, re.I)
EXP_RE = re.compile(r"(?:EXP(?:IRY)?|USE\s*BEFORE|BEST\s*BEFORE)\.?\s*(?:DATE)?\s*[:.\-]?\s*" + DATE_RE, re.I)


def parse_date(s):
    s = s.strip().replace(".", "/")
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            continue
    return None


def extract_fields(lines, known_brands):
    text = " ".join(t for t, c in lines if c >= MIN_CONF)
    fields = {"brand": None, "batch": None, "mfg": None, "exp": None}

    m = BATCH_RE.search(text)
    if m:
        fields["batch"] = m.group(1).upper()
    m = MFG_RE.search(text)
    if m:
        fields["mfg"] = parse_date(m.group(1))
    m = EXP_RE.search(text)
    if m:
        fields["exp"] = parse_date(m.group(1))

    # brand: fuzzy match every OCR line against brands in the trusted database
    # ---------- Improved fuzzy brand matching ----------
    best = None
    best_score = 0.0

    for text, conf in lines:
        txt = re.sub(r"[^a-zA-Z0-9]", "", text.lower())

        if len(txt) < 3:
            continue

        for brand in known_brands:
            b = re.sub(r"[^a-zA-Z0-9]", "", brand.lower())

            # Exact contains
            if b in txt or txt in b:
                score = 1.0
            else:
                score = SequenceMatcher(None, txt, b).ratio()

            if score > best_score:
                best_score = score
                best = brand

    print("OCR Brand Score:", best_score)

    # Accept even if OCR made small mistakes
    if best_score >= 0.60:
        fields["brand"] = best

    return fields


# ---------- 4. Compare with trusted database ----------
def norm(s):
    # treat common OCR confusions as equal: O/0, I/1, S/5, B/8
    return (s or "").upper().translate(str.maketrans("OISB", "0158"))

DB_PATH = "catalog.db"     # Change if your database is in another folder


def get_connection():
    return sqlite3.connect(DB_PATH)


def get_known_brands():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT DISTINCT brand
        FROM products
        ORDER BY brand
    """)

    brands = [row[0] for row in cursor.fetchall()]

    conn.close()

    return brands


def get_product_record(brand):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
        SELECT
            brand,
            name,
            pack_size,
            manufacturer,
            shelf_life
        FROM products
        WHERE LOWER(brand)=LOWER(?)
        LIMIT 1
    """, (brand,))

    row = cursor.fetchone()

    conn.close()

    if row is None:
        return None

    return {
        "brand": row[0],
        "name": row[1],
        "pack_size": row[2],
        "manufacturer": row[3],
        "shelf_life": row[4]
    }


def compare(fields, record):
    """record = dict from the trusted_products view."""
    checks, why = {}, []

    checks["brand"] = fields["brand"] is not None and fields["brand"].lower() == record["brand"].lower()
    if not checks["brand"]:
        why.append("Brand text does not match the trusted record.")

    # Batch number: only check whether OCR detected one
    checks["batch"] = fields["batch"] is not None

    if not checks["batch"]:
        why.append("Batch number could not be read.")

    # Date validation only
    if fields["exp"] and fields["mfg"]:
        checks["dates"] = fields["exp"] > fields["mfg"]

        if not checks["dates"]:
            why.append("Expiry date is not after manufacturing date.")
    else:
        checks["dates"] = None
        why.append("Manufacturing or expiry date could not be read.")

    known = [v for v in checks.values() if v is not None]
    score = sum(known) / len(known) if known else 0.0   # 0..1 OCR match score
    return {"checks": checks, "ocr_match_score": round(score, 2), "reasons": why}


# ---------- 5. Full pipeline for one image ----------
def verify_image(path, known_brands, record):
    lines = read_text(preprocess(path))
    fields = extract_fields(lines, known_brands)
    result = compare(fields, record)
    result["extracted"] = fields
    result["raw_text"] = [t for t, c in lines]
    return result


if __name__ == "__main__":
    # Example trusted record (in the real system, fetch this from trusted_products
    # using the decoded barcode: SELECT brand, batch, exp FROM products WHERE barcode=%s)
    record = {"brand": "Simple", "batch": "AB12345", "exp": datetime(2027, 6, 1).date()}
    print(verify_image("product.jpg", ["Simple", "Dove", "Nivea"], record))
