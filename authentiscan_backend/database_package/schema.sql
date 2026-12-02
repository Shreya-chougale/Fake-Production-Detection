CREATE TABLE IF NOT EXISTS products(
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,            -- P1..P9 (same ids as the training data)
  brand TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  pack_size TEXT,
  manufacturer TEXT,                    -- only where printed on a label photo; NULL = unknown
  mrp_inr REAL,                         -- NULL = not available (fill in your price list)
  verified INTEGER NOT NULL DEFAULT 0,  -- 0 = name read from photos, please confirm; 1 = confirmed
  n_genuine_images INTEGER NOT NULL DEFAULT 0,   -- training-set stats
  n_fake_images INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS product_barcodes(      -- barcodes decoded (EAN-13/UPC-A, checksum-valid) from the training photos
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  barcode TEXT NOT NULL,                          -- 13 digits (UPC-A stored with a leading 0)
  genuine_images INTEGER NOT NULL DEFAULT 0,      -- photos in the GENUINE set where it was read
  fake_images INTEGER NOT NULL DEFAULT 0,         -- photos in the FAKE set where it was read
  status TEXT NOT NULL,                           -- see build notes: dummy_pattern / fake_only / both / genuine_repeated / genuine_single
  source TEXT NOT NULL DEFAULT 'decoded from photos',
  UNIQUE(product_id, barcode)
);
CREATE INDEX IF NOT EXISTS idx_barcode ON product_barcodes(barcode);
CREATE TABLE IF NOT EXISTS reference_images(      -- a few example photos per product for the UI
  id INTEGER PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK(label IN ('genuine','fake')),
  image BLOB NOT NULL                             -- JPEG, longest side 320 px
);
CREATE TABLE IF NOT EXISTS scans(                 -- one row per check made through the app (no image stored)
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  product_id INTEGER REFERENCES products(id),     -- NULL if the user did not say which product
  label TEXT NOT NULL CHECK(label IN ('fake','genuine')),
  p_fake REAL NOT NULL,
  threshold REAL NOT NULL,
  confidence TEXT NOT NULL CHECK(confidence IN ('clear','uncertain')),
  image_sha256 TEXT
);
CREATE INDEX IF NOT EXISTS idx_ref_product ON reference_images(product_id,label);
CREATE INDEX IF NOT EXISTS idx_scans_product ON scans(product_id,created_at);
CREATE VIEW IF NOT EXISTS v_scan_summary AS
  SELECT COALESCE(p.code,'unknown') AS product, COUNT(*) AS scans,
         SUM(s.label='fake') AS flagged_fake, SUM(s.confidence='uncertain') AS uncertain
  FROM scans s LEFT JOIN products p ON p.id=s.product_id GROUP BY 1 ORDER BY 1;
