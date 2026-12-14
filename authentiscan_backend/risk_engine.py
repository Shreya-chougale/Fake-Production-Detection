"""Combines module scores (each 0..1, 1 = looks genuine, None = unavailable) into a risk score."""
WEIGHTS = {"image": 0.30, "ocr": 0.20, "code": 0.15, "db": 0.20, "dup": 0.15}
LOW_RISK_MAX = 30          # risk <= 30  -> Likely Genuine
HARD_FAIL = {"image": 0.5}   # CNN score below 0.5 means "more likely fake than genuine"
DEFAULT_HARD_FAIL = 0.4      # any other check below this is a clear failure
MIN_COVERAGE = 0.50        # need at least 50% of the weight available to give a verdict

MSG = {
    "image": "Image analysis found visual differences from genuine packaging or logo.",
    "ocr": "Text on the label (brand, batch or dates) does not match the trusted record.",
    "code": "The barcode or QR code could not be confirmed as genuine.",
    "db": "The code was not found in the trusted product database.",
    "dup": "This code has been scanned by many different users, so it may be copied onto fake products.",
}


def assess(scores, code_found, record_found, dup_flagged, extra_reasons=None):
    avail = {k: v for k, v in scores.items() if v is not None}
    coverage = sum(WEIGHTS[k] for k in avail)
    risk = round(100 * (1 - sum(WEIGHTS[k] * v for k, v in avail.items()) / coverage)) if avail else 100
    reasons = [MSG[k] for k, v in avail.items() if v < 0.6]
    reasons += extra_reasons or []

    if dup_flagged:
        result, risk = "Potentially Suspicious", max(risk, 60)
    elif not code_found or not record_found or coverage < MIN_COVERAGE - 1e-9:
        result, risk = "Unable to Verify", max(risk, 70)       # high risk, per the architecture
        if not code_found:
            reasons.append("No QR/barcode could be read. Enter it manually or retake the photo.")
        elif not record_found:
            reasons.append("No trusted record exists for this code (unregistered product or copied code).")
        else:
            reasons.append("Too few checks were available for a reliable verdict.")
    elif any(v < HARD_FAIL.get(k, DEFAULT_HARD_FAIL) for k, v in avail.items()):                # one clear failure is enough
        severe = any(v < 0.2 for v in avail.values())     # a check that failed badly, not just narrowly
        result, risk = "Potentially Suspicious", max(risk, 60 if severe else LOW_RISK_MAX + 1)
    elif scores.get("image") is None and scores.get("ocr") is None:
        # A valid, registered code alone proves nothing: codes can be copied onto fake packs.
        result, risk = "Unable to Verify", max(risk, 70)
        reasons.append("The code is valid and registered, but the pack itself could not be checked (no image or label-text result), and a code alone can be copied.")
    elif risk <= LOW_RISK_MAX:
        result = "Likely Genuine"
        reasons.append("All available checks agree with the trusted record.")
    else:
        result, risk = "Potentially Suspicious", max(risk, LOW_RISK_MAX + 1)
    return {"risk_score": int(risk), "result": result, "reasons": list(dict.fromkeys(reasons))}
