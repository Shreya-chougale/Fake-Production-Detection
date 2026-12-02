-- PostgreSQL version (schema + products). Reference images are only in catalog.db.

CREATE TABLE IF NOT EXISTS products(
  id SERIAL PRIMARY KEY,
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
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS product_barcodes(      -- barcodes decoded (EAN-13/UPC-A, checksum-valid) from the training photos
  id SERIAL PRIMARY KEY,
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
  id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK(label IN ('genuine','fake')),
  image BYTEA NOT NULL                             -- JPEG, longest side 320 px
);
CREATE TABLE IF NOT EXISTS scans(                 -- one row per check made through the app (no image stored)
  id SERIAL PRIMARY KEY,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  product_id INTEGER REFERENCES products(id),     -- NULL if the user did not say which product
  label TEXT NOT NULL CHECK(label IN ('fake','genuine')),
  p_fake DOUBLE PRECISION NOT NULL,
  threshold DOUBLE PRECISION NOT NULL,
  confidence TEXT NOT NULL CHECK(confidence IN ('clear','uncertain')),
  image_sha256 TEXT
);
CREATE INDEX IF NOT EXISTS idx_ref_product ON reference_images(product_id,label);
CREATE INDEX IF NOT EXISTS idx_scans_product ON scans(product_id,created_at);
CREATE VIEW IF NOT EXISTS v_scan_summary AS
  SELECT COALESCE(p.code,'unknown') AS product, COUNT(*) AS scans,
         SUM((s.label='fake')::int) AS flagged_fake, SUM((s.confidence='uncertain')::int) AS uncertain
  FROM scans s LEFT JOIN products p ON p.id=s.product_id GROUP BY 1 ORDER BY 1;

INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (1,'P1','Mamaearth','Rice Dewy Bright Face Wash','Face wash','100 ml','Honasa Consumer Ltd',0,70,70);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (2,'P2','Pilgrim','Advanced Hair Growth Serum (Redensyl, Anagain, Capilia)','Hair serum','30 ml',NULL,0,81,81);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (3,'P3','Cetaphil','Moisturising Cream & Lotion range','Moisturiser',NULL,'Galderma India Pvt. Ltd.',0,97,97);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (4,'P4','Simple','Refreshing Facial Wash','Face wash','50-150 ml',NULL,0,108,108);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (5,'P5','The Derma Co','Face Serum range (Vitamin C, Niacinamide, Kojic Acid)','Face serum','30 ml',NULL,0,67,67);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (6,'P6','NIVEA','Body Lotion range','Body lotion',NULL,'NIVEA India Pvt. Ltd. (Beiersdorf AG)',0,91,91);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (7,'P7','Dove','Shampoo & Conditioner range','Hair care',NULL,'Hindustan Unilever Limited',0,69,69);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (8,'P8','Dot & Key','Blueberry Hydrate Barrier Repair Sunscreen SPF 50+','Sunscreen',NULL,NULL,0,55,55);
INSERT INTO products(id,code,brand,name,category,pack_size,manufacturer,verified,n_genuine_images,n_fake_images) VALUES (9,'P9','Ghar Soaps','Magic Soap / Magic Bar (Saffron + Sandalwood)','Soap','100 g','Ghar Soaps Private Limited',0,47,47);
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (1,'0221222787887',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (1,'0411223229244',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (1,'7925143980121',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (1,'8906123567890',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (1,'9414119265358',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'0000000000000',0,2,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'0010056789125',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'0012345678905',0,1,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'0913312818570',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'3944320469161',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8901234567890',0,1,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8904482501579',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8904482502149',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8904482503603',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8905000004848',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8906120581509',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8906120589161',2,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (2,'8906145589887',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0000465201776',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302990242447',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302993889021',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302993914273',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302993917083',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302993917465',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302993917595',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0302993918080',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0329993012570',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0428876163214',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0477137274299',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'0946723456789',0,1,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'3020340013925',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'3499320012973',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'3499320013123',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'3499320017244',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'3499320017442',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'5012344678901',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'5020465202806',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'7204529700271',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'7640203241850',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8901234567890',0,1,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8904506600004',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8904506600080',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8906005274052',1,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8906005274083',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8906005274151',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8906005275196',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'8906005275226',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'9318637043316',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (3,'9318637044016',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'0021451103881',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'0121211112211',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'0211211287122',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'0784473647107',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'1547887287432',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'3959953428362',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'4074821759467',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'5010029020519',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'5011451103863',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'5011451103870',2,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'5908714581318',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'7403450541568',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8680589113524',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8859690400568',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8901012189184',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8901030954115',2,0,'genuine_repeated');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8901030979439',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8901111063989',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8906123456729',0,1,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8909106054165',2,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8909106061781',2,1,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8909106061798',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (4,'8909106088023',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'0769915190199',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'0904487311645',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'8904417311495',2,2,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'8904417313024',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'8906087773849',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'8906087775645',2,0,'genuine_repeated');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'8906087776604',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (5,'8906087778554',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'0072140022150',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'0636444700154',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'0942151444411',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'4005808198900',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'4005900009135',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'7019020282184',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'8904256001854',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (6,'8906123456712',0,1,'dummy_pattern');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'0011111610699',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'0612341678901',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'2145127030429',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'4800888154279',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'4800888154439',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8712561488297',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8886467049293',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030643323',2,0,'genuine_repeated');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030682278',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030703829',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030704314',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030704321',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030715075',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030719370',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8901030996146',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8909106035676',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8909106035720',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (7,'8909106035850',1,2,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (8,'0155109017067',0,1,'fake_only');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (8,'0761373009136',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (8,'0810095593741',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (8,'8906147700273',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (8,'8906147701706',2,5,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (9,'0761373009167',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (9,'0761373009174',2,4,'both');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (9,'0761373009181',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (9,'0761373009372',1,0,'genuine_single');
INSERT INTO product_barcodes(product_id,barcode,genuine_images,fake_images,status) VALUES (9,'8929991738544',1,0,'genuine_single');
SELECT setval(pg_get_serial_sequence('products','id'),(SELECT MAX(id) FROM products));
