-- Rebuilt on every connection (TEMP objects, nothing is written to catalog.db).
-- "Trusted" = barcode seen on a GENUINE photo, or added by an admin. fake_only / dummy_pattern barcodes are not trusted.
CREATE TEMP VIEW trusted_products AS
  SELECT b.id AS id, b.barcode AS barcode, p.brand AS brand, p.name AS product_name, p.category AS category,
         NULL AS batch_no, NULL AS mfg_date, NULL AS exp_date, p.created_at AS created_at
  FROM cat.product_barcodes b JOIN cat.products p ON p.id = b.product_id
  WHERE b.status IN ('genuine_single', 'genuine_repeated', 'both')
    AND b.id NOT IN (SELECT barcode_id FROM main.hidden_barcodes)
    AND b.barcode NOT IN (SELECT barcode FROM main.admin_products)
  UNION ALL
  SELECT 1000000 + a.id, a.barcode, a.brand, a.product_name, a.category, a.batch_no, a.mfg_date, a.exp_date, a.created_at
  FROM main.admin_products a;

CREATE TEMP TRIGGER trg_trusted_insert INSTEAD OF INSERT ON trusted_products
BEGIN
  INSERT OR REPLACE INTO admin_products(barcode, brand, product_name, category, batch_no, mfg_date, exp_date)
  VALUES (NEW.barcode, NEW.brand, NEW.product_name, NEW.category, NEW.batch_no, NEW.mfg_date, NEW.exp_date);
END;

CREATE TEMP TRIGGER trg_trusted_delete INSTEAD OF DELETE ON trusted_products
BEGIN
  DELETE FROM admin_products WHERE id = OLD.id - 1000000 AND OLD.id >= 1000000;
  INSERT OR IGNORE INTO hidden_barcodes(barcode_id) SELECT OLD.id WHERE OLD.id < 1000000;
END;
