import os
import sqlite3
from collections import defaultdict

# -----------------------------
# CHANGE THESE IF NEEDED
# -----------------------------
DB_PATH = "catalog.db"          # or "database/catalog.db" if your DB is there
DATASET_PATH = "data"           # folder containing train/, val/, test/

# -----------------------------
# Count images
# -----------------------------
counts = defaultdict(lambda: {"genuine": 0, "fake": 0})

splits = ["train", "val", "test"]

for split in splits:
    split_path = os.path.join(DATASET_PATH, split)

    if not os.path.exists(split_path):
        continue

    for cls in ["genuine", "fake"]:

        class_path = os.path.join(split_path, cls)

        if not os.path.exists(class_path):
            continue

        for file in os.listdir(class_path):

            if not file.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
                continue

            # Example filename:
            # genuine_Product1_001.jpg
            # fake_Product4_006.jpg

            parts = file.split("_")

            if len(parts) < 2:
                continue

            product = parts[1]          # Product1

            counts[product][cls] += 1

# -----------------------------
# Update SQLite database
# -----------------------------
conn = sqlite3.connect(DB_PATH)
cursor = conn.cursor()

for product, value in sorted(counts.items()):

    product_number = product.replace("Product", "")
    code = f"P{product_number}"

    cursor.execute("""
        UPDATE products
        SET
            n_genuine_images=?,
            n_fake_images=?
        WHERE code=?
    """, (
        value["genuine"],
        value["fake"],
        code
    ))

    print(
        f"{code} -> Genuine: {value['genuine']}  Fake: {value['fake']}"
    )

conn.commit()
conn.close()

print("\nDatabase updated successfully.")