"""OCR parsing tests that need no PaddleOCR models (the engine is faked)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from datetime import date
import numpy as np
import ocr_extract as ox

BRANDS = ["Simple", "Dot & Key", "Dove"]


class Fake3x:   # PaddleOCR 3.x style result
    def predict(self, img): return [{"res": {"rec_texts": ["DOT & KEY", "Batch No: BRZE2973", "MFG 10/2025"], "rec_scores": [0.97, 0.9, 0.88]}}]

class Fake2x:   # PaddleOCR 2.x style result
    def ocr(self, img, cls=True): return [[[[[0, 0]], ("DOT & KEY", 0.97)], [[[0, 1]], ("Batch No: BRZE2973", 0.9)]]]


def test_reads_both_paddle_formats(monkeypatch):
    img = np.zeros((10, 10, 3), np.uint8)
    monkeypatch.setattr(ox, "get_ocr", lambda: Fake3x()); assert ox.read_text(img)[0] == ("DOT & KEY", 0.97)
    monkeypatch.setattr(ox, "get_ocr", lambda: Fake2x()); assert ox.read_text(img)[1][0] == "Batch No: BRZE2973"


def test_extract_fields():
    lines = [("DOT & KEY", .97), ("BATCH NO: BRZE2973", .9), ("MFG DATE: 10/2025", .9), ("EXP: 09/2027", .9), ("noise", .2)]
    f = ox.extract_fields(lines, BRANDS)
    assert f["brand"] == "Dot & Key" and f["batch"] == "BRZE2973"
    assert f["mfg"] == date(2025, 10, 1) and f["exp"] == date(2027, 9, 1)


def test_compare_skips_missing_record_fields_and_catches_mismatch():
    f = {"brand": "Dot & Key", "batch": "BRZE2973", "mfg": None, "exp": None}
    assert ox.compare(f, {"brand": "Dot & Key", "batch": None, "exp": None})["ocr_match_score"] == 1.0   # no batch on file: not penalised
    assert ox.compare(f, {"brand": "Dot & Key", "batch": "ZZZZ999", "exp": None})["ocr_match_score"] < 1.0
    assert ox.compare({**f, "brand": None}, {"brand": "Dot & Key", "batch": None, "exp": None})["ocr_match_score"] == 0.0


def test_ocr_confusions_and_impossible_dates():
    f = {"brand": "Dove", "batch": "B0X1", "mfg": date(2026, 5, 1), "exp": date(2025, 1, 1)}
    r = ox.compare(f, {"brand": "Dove", "batch": "BOXI", "exp": None})
    assert r["checks"]["batch"] is True and r["checks"]["dates"] is False   # O/0 and I/1 treated as equal


def test_failed_ocr_startup_is_remembered(monkeypatch):
    import sys, types
    calls = []
    class Boom:
        def __init__(self, **kw): calls.append(1); raise OSError("no internet")
    fake = types.ModuleType("paddleocr"); fake.PaddleOCR = Boom
    monkeypatch.setitem(sys.modules, "paddleocr", fake)
    monkeypatch.setattr(ox, "_ocr", None); monkeypatch.setattr(ox, "_fail", None)
    import pytest
    with pytest.raises(OSError): ox.get_ocr()
    with pytest.raises(RuntimeError, match="retry in"): ox.get_ocr()    # fails fast, no second download attempt
    assert len(calls) == 1
