"""QR / barcode decoding (Pyzbar) + GS1 check-digit validation."""
import cv2
from pyzbar.pyzbar import decode


def decode_codes(path):
    img = cv2.imread(path)
    if img is None:
        return []
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    variants = [img, gray, cv2.resize(gray, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC),
                cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]]
    found = {}
    for v in variants:
        for d in decode(v):
            found[d.data.decode("utf-8", "ignore")] = d.type
    return [{"value": k, "type": t} for k, t in found.items()]


def valid_gtin(code):
    """True/False for EAN-8/UPC-A/EAN-13/GTIN-14 check digit; None if not a GTIN (e.g. QR URL)."""
    if not code.isdigit() or len(code) not in (8, 12, 13, 14):
        return None
    digits = [int(c) for c in code]
    body, check = digits[:-1], digits[-1]
    total = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
    return (10 - total % 10) % 10 == check
