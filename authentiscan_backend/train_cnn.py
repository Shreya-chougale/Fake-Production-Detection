"""
Train the counterfeit-detection CNN (PyTorch, MobileNetV2 transfer learning).
Expects data/{train,val,test}/{fake,genuine}/  (create with make_fake_images.py or your own real fakes).
Run: python train_cnn.py        -> saves model/product_cnn.pt  (output = P(genuine))
"""
import copy, os
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms as T

import cnn_module

BATCH, EPOCHS, PATIENCE = 16, 25, 5
dev = torch.device("cuda" if torch.cuda.is_available() else "cpu")
norm = [T.ToTensor(), T.Normalize(cnn_module.MEAN, cnn_module.STD)]
size = (cnn_module.IMG, cnn_module.IMG)

# No horizontal flip: mirrored text/logos never occur on real packaging.
aug = T.Compose([
    T.Resize(size),

    T.RandomRotation(10),

    T.RandomAffine(
        degrees=8,
        translate=(0.05, 0.05),
        scale=(0.9, 1.1)
    ),

    T.ColorJitter(
        brightness=0.15,
        contrast=0.15,
        saturation=0.10
    ),

    T.RandomPerspective(
        distortion_scale=0.15,
        p=0.25
    )

] + norm)
plain = T.Compose([T.Resize(size)] + norm)


def load(split, train):
    ds = datasets.ImageFolder(f"data/{split}", transform=aug if train else plain)
    assert ds.classes == ["fake", "genuine"], f"Unexpected classes: {ds.classes}"     # genuine = 1
    return DataLoader(ds, batch_size=BATCH, shuffle=train, num_workers=0)


train, val, test = load("train", True), load("val", False), load("test", False)
model = cnn_module.build_model(pretrained=True).to(dev)
loss_fn = nn.BCEWithLogitsLoss()


def set_mode(training):
    model.train(training)
    model.features.eval()          # keep BatchNorm statistics of the pretrained backbone fixed


def run(loader, opt=None):
    set_mode(opt is not None)
    tot_loss, tp, fp, fn, tn = 0.0, 0, 0, 0, 0
    with torch.set_grad_enabled(opt is not None):
        for x, y in loader:
            x, y = x.to(dev), y.float().unsqueeze(1).to(dev)
            out = model(x)
            loss = loss_fn(out, y)
            if opt:
                opt.zero_grad(); loss.backward(); opt.step()
            tot_loss += loss.item() * len(x)
            pred = (torch.sigmoid(out) >= 0.5).float()
            tp += ((pred == 1) & (y == 1)).sum().item(); fp += ((pred == 1) & (y == 0)).sum().item()
            fn += ((pred == 0) & (y == 1)).sum().item(); tn += ((pred == 0) & (y == 0)).sum().item()
    n = tp + fp + fn + tn
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0

    f1 = (
        2 * precision * recall / (precision + recall)
        if precision + recall else 0.0
    )

    return {
        "loss": tot_loss / n,
        "accuracy": (tp + tn) / n,
        "precision": precision,
        "recall": recall,
        "f1": f1
    }


def fit(params, lr, tag):
    opt = torch.optim.Adam(params, lr=lr)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
    opt,
    mode="min",
    factor=0.5,
    patience=2
)
    best, best_state, bad = float("inf"), None, 0
    for ep in range(1, EPOCHS + 1):
        tr, va = run(train, opt), run(val)
        scheduler.step(va["loss"])
        print(f"[{tag}] epoch {ep}: train loss {tr['loss']:.4f} acc {tr['accuracy']:.3f} | val loss {va['loss']:.4f} acc {va['accuracy']:.3f}")
        if va["loss"] < best:
            best, best_state, bad = va["loss"], copy.deepcopy(model.state_dict()), 0
        else:
            bad += 1
            if bad >= PATIENCE:
                break
    model.load_state_dict(best_state)       # restore best weights


for p in model.features.parameters():       # phase 1: train only the new head
    p.requires_grad = False
fit(model.classifier.parameters(), 1e-3, "head")

for p in model.features[-8:].parameters():  # phase 2: fine-tune the top layers
    p.requires_grad = True
fit([p for p in model.parameters() if p.requires_grad], 1e-4, "fine-tune")

res = run(test)
print("TEST RESULTS:", {k: round(v, 4) for k, v in res.items()})
os.makedirs("model", exist_ok=True)
torch.save({"model": model.state_dict(), "classes": ["fake", "genuine"]}, "model/product_cnn.pt")
print("Saved model/product_cnn.pt")
