"""OPTIONAL: add the barcodes in products.csv as extra trusted products.  Usage: python load_products.py [products.csv]
They go into app_data.db (catalog.db is never modified). Barcodes already trusted are skipped; safe to run again."""
import csv, sys
import db


def main(path="products.csv"):
    added = skipped = 0
    with open(path, encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            if db.query("SELECT id FROM trusted_products WHERE barcode=%s", (r["barcode"],), one=True):
                skipped += 1; continue
            bad = db.query("SELECT status FROM cat.product_barcodes WHERE barcode=%s AND status IN ('fake_only','dummy_pattern')", (r["barcode"],), one=True)
            if bad:
                print("WARNING: %s is marked %s in catalog.db; skipped" % (r["barcode"], bad["status"])); skipped += 1; continue
            db.execute("INSERT INTO trusted_products (barcode, brand, product_name, category, batch_no, mfg_date, exp_date) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                       (r["barcode"], r["brand"], r["product_name"], r["category"], r["batch_no"] or None, r["mfg_date"] or None, r["exp_date"] or None))
            added += 1
    print(added, "barcodes added,", skipped, "skipped")


if __name__ == "__main__":
    main(*sys.argv[1:2])
