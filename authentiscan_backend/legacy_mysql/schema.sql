CREATE DATABASE IF NOT EXISTS authentiscan;
USE authentiscan;

CREATE TABLE products (            -- Trusted Product Database
  id INT AUTO_INCREMENT PRIMARY KEY,
  barcode VARCHAR(100) NOT NULL UNIQUE,
  brand VARCHAR(100) NOT NULL,
  product_name VARCHAR(200),
  category VARCHAR(50),            -- electronics, cosmetics, medicine, fashion, food
  batch_no VARCHAR(50),
  mfg_date DATE,
  exp_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE code_scans (          -- used for duplicate QR detection
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(255) NOT NULL,
  client_id VARCHAR(100) NOT NULL, -- IP or user id
  scanned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (code)
);

CREATE TABLE verifications (       -- verification history
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  code VARCHAR(255),
  product_id INT NULL,
  image_score FLOAT, ocr_score FLOAT, code_score FLOAT, db_score FLOAT, dup_score FLOAT,
  risk_score INT NOT NULL,
  result ENUM('Likely Genuine','Potentially Suspicious','Unable to Verify') NOT NULL,
  reasons JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE feedback (            -- continuous learning
  id INT AUTO_INCREMENT PRIMARY KEY,
  verification_id INT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  comment VARCHAR(500),
  used_for_training BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (verification_id) REFERENCES verifications(id)
);

-- Load your products with:  python load_products.py   (or run products.sql)
