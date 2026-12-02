"""Runs the demo cases against a RUNNING server.
Usage: python smoke_test.py [server_url] [fake_photo.jpg]
Needs: pip install requests"""
import glob, sys
import requests

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
genuine_photo = sorted(glob.glob("data/raw_genuine/08_Dot_and_Key_Sunscreen/*.jpg"))[0]
fake_photo = sys.argv[2] if len(sys.argv) > 2 else (sorted(glob.glob("data/_review/possible_fake_or_wrong/*.jpg")) or [genuine_photo])[0]

print("HEALTH:", requests.get(BASE + "/health", timeout=30).json(), "\n")


def verify(photo, code):
    with open(photo, "rb") as f:
        r = requests.post(BASE + "/verify", files={"images": (photo.split("/")[-1], f, "image/jpeg")}, data={"barcode": code}, timeout=600)
    r.raise_for_status()
    return r.json()


cases = [
    ("1. Genuine product (real photo + its registered barcode)", genuine_photo, "8906147701706", "Likely Genuine"),
    ("2. Copied barcode on a FAKE (fake photo + a registered barcode)", fake_photo, "8906147701706", "Potentially Suspicious"),
    ("3. Unregistered product (code not in the database)", genuine_photo, "5012345678900", "Unable to Verify"),
]
for title, photo, code, expected in cases:
    d = verify(photo, code)
    ok = "OK " if d["result"] == expected else "DIFFERENT"
    print(f"{title}\n   expected: {expected}\n   got:      {d['result']} (risk {d['risk_score']})  [{ok}]")
    print("   scores:", d["scores"])
    print("   ocr:", (d.get("ocr") or {}).get("error") or "ran")
    print("   reasons:", d["reasons"], "\n")
print("Note: cases 1 and 2 need the trained CNN and/or PaddleOCR. Without them the system answers Unable to Verify on purpose,\nbecause a barcode alone can be copied onto a fake pack.")
