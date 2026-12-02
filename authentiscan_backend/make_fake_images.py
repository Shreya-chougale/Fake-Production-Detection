"""
Builds a train/val/test dataset from genuine photos by creating SYNTHETIC counterfeits.
Input : data/raw_genuine/<product_name>/*.jpg   (several photos per product, different angles)
Output: data/{train,val,test}/{genuine,fake}/
Split is done BY PRODUCT so the test set contains products the model never saw.
Run:    python make_fake_images.py
"""
import glob, os, random, shutil, string
import cv2, numpy as np

random.seed(42); np.random.seed(42)
FAKES_PER_IMAGE = 2


def rand_box(img, frac=(0.1, 0.35)):
    h, w = img.shape[:2]
    bw, bh = int(w * random.uniform(*frac)), int(h * random.uniform(*frac))
    x, y = random.randint(0, max(0, w - bw)), random.randint(0, max(0, h - bh))
    return x, y, bw, bh


def blur_logo(img):
    x, y, w, h = rand_box(img); img[y:y+h, x:x+w] = cv2.GaussianBlur(img[y:y+h, x:x+w], (0, 0), random.uniform(3, 7)); return img

def hue_shift(img):
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(int)
    hsv[..., 0] = (hsv[..., 0] + random.randint(8, 25)) % 180
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)

def wrong_text(img):
    x, y, w, h = rand_box(img, (0.15, 0.4))
    cv2.rectangle(img, (x, y), (x+w, y+h), tuple(int(c) for c in img[y, x]), -1)
    txt = "".join(random.choices(string.ascii_uppercase + string.digits, k=8))
    cv2.putText(img, txt, (x+3, y+h//2), random.choice([cv2.FONT_HERSHEY_SIMPLEX, cv2.FONT_HERSHEY_TRIPLEX]),
                max(0.4, w/220), (30, 30, 30), 1, cv2.LINE_AA); return img

def low_quality(img):
    h, w = img.shape[:2]; f = random.uniform(0.25, 0.5)
    small = cv2.resize(img, (int(w*f), int(h*f))); img = cv2.resize(small, (w, h))
    _, enc = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, random.randint(15, 35)]); return cv2.imdecode(enc, 1)

def shift_patch(img):
    x, y, w, h = rand_box(img); patch = img[y:y+h, x:x+w].copy()
    nx, ny = random.randint(0, img.shape[1]-w), random.randint(0, img.shape[0]-h); img[ny:ny+h, nx:nx+w] = patch; return img

def color_cast(img):
    cast = np.array([random.randint(-30, 30) for _ in range(3)]); return np.clip(img.astype(int) + cast, 0, 255).astype(np.uint8)

OPS = [blur_logo, hue_shift, wrong_text, low_quality, shift_patch, color_cast]


def make_fake(img):
    img = img.copy()
    for op in random.sample(OPS, random.randint(1, 3)): img = op(img)
    return img


def main(src="data/raw_genuine", out="data"):
    groups = {}
    for p in glob.glob(f"{src}/**/*.*", recursive=True):
        if p.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            groups.setdefault(os.path.basename(os.path.dirname(p)), []).append(p)
    if not groups: raise SystemExit(f"No images found in {src}/<product>/")
    if len(groups) < 3:
        print("WARNING: fewer than 3 products, splitting by image. Test accuracy will be over-optimistic.")
        groups = {p: [p] for ps in groups.values() for p in ps}
    keys = list(groups); random.shuffle(keys)
    n = len(keys); cut = {"train": keys[:int(n*.7)], "val": keys[int(n*.7):int(n*.85)], "test": keys[int(n*.85):]}
    if not cut["test"] and n >= 3: cut["test"] = [cut["val"].pop()]
    for split, ks in cut.items():
        for cls in ("genuine", "fake"): os.makedirs(f"{out}/{split}/{cls}", exist_ok=True)
        for k in ks:
            for i, p in enumerate(groups[k]):
                img = cv2.imread(p)
                if img is None: continue
                name = f"{abs(hash(p)) % 10**8}_{i}"
                cv2.imwrite(f"{out}/{split}/genuine/{name}.jpg", img)
                for j in range(FAKES_PER_IMAGE): cv2.imwrite(f"{out}/{split}/fake/{name}_f{j}.jpg", make_fake(img))
        print(split, "products:", len(ks))

if __name__ == "__main__":
    main()
