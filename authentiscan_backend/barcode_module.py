"""QR / barcode decoding (Pyzbar) + GS1 check-digit validation."""
import cv2
from pyzbar.pyzbar import decode

MAX_SIDE = 1600      # big phone photos are shrunk to this size (much faster)


def _variants(img):
    """Yield image versions lazily, so later (slower) ones are only built if needed."""
    h, w = img.shape[:2]
    if max(h, w) > MAX_SIDE:
        s = MAX_SIDE / max(h, w)
        img = cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    yield gray
    yield cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)
    yield cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    if max(gray.shape) < 1000:               # enlarge only small images
        yield cv2.resize(gray, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    yield cv2.rotate(gray, cv2.ROTATE_90_CLOCKWISE)
    yield cv2.rotate(gray, cv2.ROTATE_90_COUNTERCLOCKWISE)


def decode_codes(path):
    img = cv2.imread(path)
    if img is None:
        return []
    found = {}
    for v in _variants(img):
        for d in decode(v):
            value = d.data.decode("utf-8", "ignore").strip()
            if value:
                found[value] = d.type
        if found:                            # stop at the first version that works
            break
    if found:
        print("Barcode: found", found)
    return [{"value": k, "type": t} for k, t in found.items()]


def valid_gtin(code):
    """True/False for EAN-8/UPC-A/EAN-13/GTIN-14 check digit; None if not a GTIN (e.g. QR URL)."""
    if not code.isdigit() or len(code) not in (8, 12, 13, 14):
        return None
    digits = [int(c) for c in code]
    body, check = digits[:-1], digits[-1]
    total = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(reversed(body)))
    return (10 - total % 10) % 10 == check