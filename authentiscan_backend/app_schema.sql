-- The app's OWN tables, stored in app_data.db (created automatically). catalog.db is never modified.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE TABLE IF NOT EXISTS code_scans (          -- used for duplicate QR detection
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  client_id TEXT NOT NULL,
  scanned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS idx_code_scans_code ON code_scans(code);
CREATE TABLE IF NOT EXISTS verifications (       -- product_id = id shown by the trusted_products view
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id),
  code TEXT,
  product_id INTEGER,
  image_score REAL, ocr_score REAL, code_score REAL, db_score REAL, dup_score REAL,
  risk_score INTEGER NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('Likely Genuine', 'Potentially Suspicious', 'Unable to Verify')),
  reasons TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  verification_id INTEGER NOT NULL REFERENCES verifications(id),
  is_correct INTEGER NOT NULL,
  comment TEXT,
  used_for_training INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE TABLE IF NOT EXISTS admin_products (      -- products added on the Admin page (instead of writing into catalog.db)
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  barcode TEXT NOT NULL UNIQUE,
  brand TEXT NOT NULL, product_name TEXT, category TEXT,
  batch_no TEXT, mfg_date TEXT, exp_date TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE TABLE IF NOT EXISTS hidden_barcodes (     -- catalog barcodes an admin removed from the trusted list
  barcode_id INTEGER PRIMARY KEY
);
