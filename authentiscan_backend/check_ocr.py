"""Try PaddleOCR on one photo.  Usage: python check_ocr.py photo.jpg [barcode]
Prints the raw text it reads, the fields extracted (brand, batch, dates) and, if a barcode is given and the
database is reachable, how they compare with the trusted record.  Use it to tune the patterns in ocr_extract.py."""
import sys
import ocr_extract as ox

if len(sys.argv) < 2:
    sys.exit(__doc__)
lines = ox.read_text(ox.preprocess(sys.argv[1]))
print("RAW TEXT (confidence):")
for t, c in lines:
    print(f"  {c:.2f}  {t}")

brands, record = ["Simple", "Dove", "Nivea", "Cetaphil", "Mamaearth", "Pilgrim", "Dot & Key", "The Derma Co", "Ghar Soaps"], None
if len(sys.argv) > 2:
    try:
        import db
        brands = [r["brand"] for r in db.query("SELECT DISTINCT brand FROM trusted_products")]
        record = db.query("SELECT * FROM trusted_products WHERE barcode=%s", (sys.argv[2],), one=True)
    except Exception as e:
        print("(database not available:", e, ")")
fields = ox.extract_fields(lines, brands)
print("\nEXTRACTED:", fields)
if record:
    rec = {"brand": record["brand"], "batch": record["batch_no"], "exp": record["exp_date"]}
    print("COMPARISON:", ox.compare(fields, rec))
