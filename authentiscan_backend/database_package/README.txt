catalog.db  -  product database (SQLite), ready to attach
=========================================================
Contents (already inserted):
  products          9 rows    code P1-P9, brand, name, category, pack size, manufacturer, MRP (empty), verified flag, image counts
  product_barcodes  116 rows  barcodes decoded from the photos + genuine/fake sighting counts + status
  reference_images  90 rows   5 genuine + 5 fake example photos per product (JPEG BLOBs)
  scans             0 rows    empty log; the app adds a row per check
  v_scan_summary    view      scan totals per product

Attach it
---------
* With the fake-detector app: put catalog.db next to app.py (or set env DB_PATH=/path/to/catalog.db).
* Python:   import sqlite3; con = sqlite3.connect("catalog.db")
* SQLite shell:   sqlite3 main.db "ATTACH DATABASE 'catalog.db' AS cat;"  then  SELECT * FROM cat.products;
* Any DB tool: open catalog.db with DB Browser for SQLite.

Other databases
---------------
* schema.sql + seed.sql   -> same structure and rows for SQLite (no example photos)
* postgres.sql            -> PostgreSQL version (not tested)

Notes
-----
* Product names/pack sizes were read from photos: verified = 0 until you confirm them.
* manufacturer is filled only where printed on a readable label; mrp_inr is empty.
* A barcode never proves a product is genuine (fakes copy real barcodes).
