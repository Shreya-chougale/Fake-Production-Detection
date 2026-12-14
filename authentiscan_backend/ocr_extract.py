"""
OCR extraction + database comparison for the Fake Product Detection system.
Install:  pip install easyocr opencv-python
Speed-optimised: every image is resized once and OCR'd once.
"""
import os
import re
import time
import sqlite3
from datetime import datetime
from difflib import SequenceMatcher
from functools import lru_cache

import cv2
import easyocr

try:
    import torch
    torch.set_num_threads(os.cpu_count() or 4)   # use all CPU cores
except Exception:
    pass

_reader = None

MAX_SIDE = 1100          # images are shrunk to this many pixels on the longest side
MIN_CONF = 0.30          # lines below this confidence are ignored


def get_ocr():
    global _reader

    if _reader is None:
        _reader = easyocr.Reader(['en'], gpu=False, verbose=False)

    return _reader


# ---------- 1. Preprocessing (OpenCV) ----------
def preprocess(path):
    img = cv2.imread(path)
    if img is None:
        raise ValueError(f"Cannot read image: {path}")

    h, w = img.shape[:2]
    if max(h, w) > MAX_SIDE:                  # shrink big phone photos (huge speed-up)
        s = MAX_SIDE / max(h, w)
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    elif max(h, w) < 700:                     # upscale only very small images
        img = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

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


# ---------- 2. Run OCR ----------
def read_text(img):
    """
    Returns a list of (text, confidence).
    Compatible with the rest of the project.
    """
    reader = get_ocr()

    results = reader.readtext(img, canvas_size=1280)

    lines = []

    for result in results:
        _, text, conf = result

        text = text.strip()

        if text:
            lines.append((text, float(conf)))

    return lines


@lru_cache(maxsize=32)
def _lines_cached(path):
    return tuple(read_text(preprocess(path)))


def lines_for(path):
    """OCR one image ONCE; repeated calls for the same file reuse the result."""
    return list(_lines_cached(path))


# ---------- 3. Field extraction ----------
DATE_FORMATS = ["%d/%m/%Y", "%d-%m-%Y", "%m/%Y", "%m-%Y", "%b %Y", "%B %Y",
                "%d/%m/%y", "%m/%y", "%b-%Y", "%b/%Y"]
DATE_RE = r"(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}[/-]\d{2,4}|[A-Za-z]{3,9}[ /-]\d{2,4})"
BATCH_RE = re.compile(r"(?:BATCH\s*(?:NO|NUMBER|#)?|B\.?\s*NO|LOT)\s*[:.\-]?\s*([A-Z0-9/\-]{3,})", re.I)
MFG_RE = re.compile(r"(?:MFG|MFD|MANUFACTURED|PROD(?:UCTION)?)\.?\s*(?:DATE)?\s*[:.\-]?\s*" + DATE_RE, re.I)
EXP_RE = re.compile(r"(?:EXP(?:IRY)?|USE\s*BEFORE|BEST\s*BEFORE)\.?\s*(?:DATE)?\s*[:.\-]?\s*" + DATE_RE, re.I)

PACK_RE = re.compile(
    r"(\d+(?:\.\d+)?\s?(?:ml|kg|gm|g|l)\b|pack\s*of\s*\d+)",
    re.I,
)

MANUFACTURER_RE = re.compile(
    r"(?:manufactured by|mfd\.?\s*by|marketed by)\s*:?\s*(.+)",
    re.I,
)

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
    fields = {
        "brand": None,
        "product_name": None,
        "pack_size": None,
        "manufacturer": None,
        "batch": None,
        "mfg": None,
        "exp": None,
    }

    m = PACK_RE.search(text)
    if m:
        fields["pack_size"] = m.group(1)

    for line, conf in lines:
        m = MANUFACTURER_RE.search(line)

        if m:
            fields["manufacturer"] = m.group(1).strip()
            break

    m = BATCH_RE.search(text)
    if m:
        fields["batch"] = m.group(1).upper()
    m = MFG_RE.search(text)
    if m:
        fields["mfg"] = parse_date(m.group(1))
    m = EXP_RE.search(text)
    if m:
        fields["exp"] = parse_date(m.group(1))

    # ---------- Fuzzy brand matching ----------
    best = None
    best_score = 0.0

    for line_text, conf in lines:
        txt = re.sub(r"[^a-zA-Z0-9]", "", line_text.lower())

        if len(txt) < 3:
            continue

        for brand in known_brands:
            b = re.sub(r"[^a-zA-Z0-9]", "", brand.lower())

            if not b:
                continue

            # Exact contains (a short fragment only counts if it is most of the brand)
            if b in txt or (txt in b and len(txt) / len(b) >= 0.7):
                score = 1.0
            else:
                score = SequenceMatcher(None, txt, b).ratio()

            if score > best_score:
                best_score = score
                best = brand

    print("OCR brand:", best, "score:", round(best_score, 2))

    # Accept even if OCR made small mistakes
    if best_score >= 0.60:
        fields["brand"] = best

    # Keep the OCR text inside fields so compare() can always see it,
    # even if the backend calls compare(fields, record) without `lines`.
    fields["_ocr_text"] = [t for t, c in lines]

    return fields


# ---------- 4. Compare with trusted database ----------
def norm(s):
    # Treat common OCR confusions as equal: O/0, I/1, S/5, B/8
    return (s or "").upper().translate(str.maketrans("OISB", "0158"))


def similarity(a, b):
    if not a or not b:
        return 0

    return SequenceMatcher(
        None,
        norm(a),
        norm(b)
    ).ratio()


def _clean(s):
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def word_coverage(target, lines):
    """Fraction of the words in `target` found (fuzzily) in the OCR text, or None."""
    words = [_clean(w) for w in (target or "").split() if len(_clean(w)) >= 3]
    if not words:
        return None

    ocr_words = [_clean(w) for t, _ in lines for w in t.split() if _clean(w)]

    hits = 0
    for w in words:
        if any(w == o or SequenceMatcher(None, w, o).ratio() >= 0.8 for o in ocr_words):
            hits += 1

    return hits / len(words)


def best_in_text(target, lines):
    """1.0 if `target` appears in the OCR text, else best line similarity."""
    if not target:
        return 0.0
    t = _clean(target)
    joined = _clean(" ".join(x for x, _ in lines))
    if t and t in joined:
        return 1.0
    return max((similarity(target, x) for x, _ in lines), default=0.0)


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
        marketed_by,
        ingredients,
        description,
        license_number,
        country_of_origin,
        best_before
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
        "marketed_by": row[4],
        "ingredients": row[5],
        "description": row[6],
        "license_number": row[7],
        "country": row[8],
        "best_before": row[9],
    }


def compare(fields, record, lines=None):
    """record = dict from the trusted products table."""
    # If the caller did not pass the OCR lines, use the ones stored in fields
    if not lines:
        lines = [(t, 1.0) for t in fields.get("_ocr_text", [])]

    scores = {
        "brand": similarity(fields["brand"], record.get("brand")),
        "product": 0.0,
        "pack": 0.0,
        "manufacturer": 0.0,
    }

    # Brand always counts. Product, pack and manufacturer only count if the
    # trusted record has that value, so missing DB data does not drag the score down.
    parts = [(0.35, scores["brand"])]

    prod = word_coverage(record.get("name"), lines)
    if prod is not None:
        scores["product"] = prod
        parts.append((0.30, prod))

    if record.get("pack_size"):
        if fields["pack_size"]:
            scores["pack"] = similarity(
                fields["pack_size"].replace(" ", ""),
                record["pack_size"].replace(" ", ""),
            )
            parts.append((0.20, scores["pack"]))
        # not read from label -> not counted (neither reward nor penalty)

    if record.get("manufacturer"):
        found = best_in_text(record["manufacturer"], lines)
        if fields["manufacturer"] or found >= 0.8:
            scores["manufacturer"] = found
            parts.append((0.15, found))

    checks, why = {}, []

    checks["brand"] = (
        fields["brand"] is not None
        and fields["brand"].lower() == (record.get("brand") or "").lower()
    )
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

    score = sum(w * s for w, s in parts) / sum(w for w, _ in parts)

    return {
        "checks": checks,
        "scores": scores,
        "ocr_match_score": round(score, 2),
        "reasons": why,
    }


# ---------- 5. Full pipeline for one image ----------
def verify_image(path, known_brands, record):
    lines = lines_for(path)          # one OCR pass per image (reused if already done)
    fields = extract_fields(lines, known_brands)
    result = compare(fields, record, lines)
    result["extracted"] = fields
    result["raw_text"] = [t for t, c in lines]
    return result


if __name__ == "__main__":
    record = {"brand": "Mamaearth", "name": "Rice Dewy Bright Face Wash",
              "pack_size": "100 ml", "manufacturer": "Honasa Consumer Ltd"}
    print(verify_image("product.jpg", ["Mamaearth", "Dove", "Nivea"], record))