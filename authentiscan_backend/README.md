# AuthentiScan – AI-Based Fake Product Detection (full project)

Backend: FastAPI + SQLite (`catalog.db`) + Pyzbar + PaddleOCR + PyTorch. Frontend: React + Vite + Tailwind CSS + Framer Motion + Heroicons + Chart.js (shadcn-style components). The built site is in
`frontend/dist` and is served by the backend, so ONE command runs everything.

## Quick start
1. `pip install -r requirements.txt`  (Pyzbar needs ZBar: Ubuntu `sudo apt install libzbar0`, macOS `brew install zbar`)
2. Copy `.env.example` to `.env` and set `JWT_SECRET` and `ADMIN_EMAILS`. The database is already connected: `DB_PATH=catalog.db` (the SQLite file in this folder; no server to install).
   ```
   JWT_SECRET=<long random string>      ADMIN_EMAILS=you@example.com
   ```
3. `uvicorn main:app --reload` then open http://localhost:8000  (API docs: /docs, database check: /health)
4. Register on the site with the email listed in ADMIN_EMAILS -> an "Admin" menu appears. Add your genuine products there.

## How the database is connected
- `catalog.db` is your product database, exactly as you supplied it (9 products, 116 barcodes, 90 reference photos). The app opens it **read-only** and never changes it.
- The app keeps its own data (users, verification history, feedback, products added on the Admin page) in a separate file, `app_data.db`, created automatically on first start.
- **Which barcodes count as registered:** `genuine_single`, `genuine_repeated`, `both`, plus anything an admin adds. Barcodes seen only on fake photos (`fake_only`) or dummy patterns (`dummy_pattern`) are NOT registered. Change this in `app_views.sql`.
- Use another catalog with `DB_PATH=/path/to/file.db`; move the app data with `APP_DB_PATH`. To reset users and history, delete `app_data.db`.
- Optional: `python load_products.py` adds the barcodes from `products.csv` that are not yet trusted (into `app_data.db`).
- The old MySQL scripts are kept in `legacy_mysql/` for reference only.

## Your product database and photos (added from your Originalzip)
- `products.csv` / `products.sql`: 9 products, 35 barcode variants (one row per barcode). Load with `python load_products.py` or run `products.sql`.
- Batch / manufacturing / expiry dates are empty on purpose (they differ pack to pack). Fill them from the pack you hold:
  `UPDATE products SET batch_no='...', exp_date='YYYY-MM-DD' WHERE barcode='...';`
- Rows marked "(variant to confirm)" or `read_by_eye` must be checked against the real pack.
- `data/raw_genuine/<NN_product>/`: 364 cleaned genuine photos (resized to 1024 px, duplicates removed).
- `data/_review/`: 35 images set aside (duplicates, tiny/blurry, wrong brand, and 2 POSSIBLE FAKES). See `data/_review/REVIEW.csv`.
  Do not train these as genuine. The two possible fakes (Product 9) can go into a `fake` folder after you confirm.

## Results you should expect
- A valid, registered barcode **alone never gives "Likely Genuine"**: codes can be copied onto fake packs. The pack itself must also be checked (CNN image score and/or PaddleOCR label text). Without them the answer is "Unable to Verify".
- A CNN score below 0.5 counts as suspicious, even when the code is valid.
- `python smoke_test.py http://localhost:8000 path/to/a_fake_photo.jpg` runs three demo cases (genuine, copied barcode on a fake, unregistered product) and prints expected vs actual.
- Copy `.env.example` to `.env` and fill it in (database, JWT_SECRET, ADMIN_EMAILS). All scripts read it.

- `DATASET_SUMMARY.md`: dataset numbers and honest limitations to copy into the report.
- Limits: 30 verifications and 10 login attempts per minute per IP, 8 MB per image (change in `.env`). CORS defaults to this server and the Vite dev server only.

## Features
- Verify page: 3 image views, optional barcode, risk gauge, per-module scores, reasons, feedback buttons
- Modules: CNN image analysis (skipped until you train a model), PaddleOCR, Pyzbar + GS1 check digit, product-database comparison, duplicate QR detection
- Pages: Login/Sign Up, Home dashboard, Verify (drag-and-drop + camera), AI Analysis, Result (report download), My Activity (search/filter/CSV export), Analytics (charts), Profile
- Login / register (JWT), personal verification history
- Result page: summary, what-to-do-next box, label text vs registered record, print/PDF and report download; camera with framing guide and photo-quality warnings; compare two scans; English/Hindi/Kannada (have the Hindi and Kannada text reviewed by a native speaker)
- Admin page (admin emails only): products, statistics, feedback review

## Edit the frontend
```
cd frontend && npm install && npm run dev      # dev server on :5173 (talks to backend on :8000)
npm run build                                  # rebuild frontend/dist
```

## Tests (no PyTorch/OCR needed)
`pip install -r requirements-dev.txt && python -m pytest tests -q`   (includes tests that run the API against a copy of the real `catalog.db`)

## Train the CNN later (optional until you have data)
The cleaned real dataset is already connected: `data/{train,val,test}/{fake,genuine}/` (528 genuine + 528 real fake photos, balanced; file list in `data/manifest.csv`).
- **On Colab (recommended, GPU):** upload this project as a zip, open `fake_product_colab.ipynb`, Run all, then download `product_cnn.pt` into `model/`.
- **Locally:** `python train_cnn.py` -> saves `model/product_cnn.pt`.
- `make_fake_images.py` (synthetic fakes made from the genuine photos) is no longer needed. Only use it if you want extra synthetic fakes.
Until `model/product_cnn.pt` exists the system still works using the other four checks.

## Before deploying
- Set a strong JWT_SECRET and restrict CORS_ORIGINS. Use HTTPS.
- Tune DUP_CLIENTS / DUP_SCANS (a genuine code may be scanned by many shoppers) and the OCR regex patterns on real labels.

## Troubleshooting: "database not connected" or "no OCR output"
1. Start the server, then open **http://localhost:8000/health** (and **/health?deep=true** to also load the PaddleOCR models).
   - `database.connected: false` -> `catalog.db` is missing or DB_PATH is wrong (the error text says which file).
   - `database.products: 0` -> the file has no trusted barcodes; add products in the Admin page or run `python load_products.py`.
   - `paddleocr_installed: "missing..."` -> `pip install -r requirements.txt` (PaddleOCR 3.x also needs `paddlepaddle`).
   - `paddleocr_models_loaded: "failed..."` -> the first run downloads the models and needs internet.
   - `barcode_reader: "missing..."` -> install ZBar (Ubuntu `sudo apt install libzbar0`, macOS `brew install zbar`).
2. The result page now shows "OCR could not run: <reason>" if OCR fails, and "Text found: ..." when it works.
3. Test OCR alone: `python check_ocr.py photo.jpg`.
4. The hosted preview page on claude.ai runs on sample data; it is never connected to the database or PaddleOCR.
