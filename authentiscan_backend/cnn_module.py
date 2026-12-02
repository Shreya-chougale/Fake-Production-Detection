"""Model helpers shared by evaluate_model.py and the backend.
Matches the training notebook (fake_product_colab.ipynb): MobileNetV2 with a 2-output head."""
import torch, torch.nn as nn, torch.nn.functional as F
MODEL_PATH = "model/fake_product_mobilenetv2.pt"
from torchvision import models, transforms
from PIL import Image

# Defaults (the checkpoint also stores these; load_model() returns the stored values)
IMG = 224
MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]


def build_model(pretrained=False):
    """Same architecture as the notebook: 2 outputs (fake, genuine), NOT 1 sigmoid output."""
    weights = models.MobileNet_V2_Weights.DEFAULT if pretrained else None
    m = models.mobilenet_v2(weights=weights)
    m.classifier = nn.Sequential(nn.Dropout(0.2), nn.Linear(m.classifier[1].in_features, 2))
    return m


def load_model(path, device="cpu"):
    """Build the model AND load the trained weights. Returns (model, info)."""
    ckpt = torch.load(path, map_location=device)          # if you get a weights_only error: add weights_only=False
    model = build_model(pretrained=False)
    model.load_state_dict(ckpt["state_dict"])              # <- the step that was missing
    model.to(device).eval()
    info = {
        "img": int(ckpt["img_size"]),
        "mean": ckpt["mean"],
        "std": ckpt["std"],
        "threshold": float(ckpt["threshold_fake"]),        # tuned on the validation set
        "class_to_idx": ckpt["class_to_idx"],              # {'fake': 0, 'genuine': 1}
    }
    return model, info


def make_transform(info=None):
    img = info["img"] if info else IMG
    mean = info["mean"] if info else MEAN
    std = info["std"] if info else STD
    return transforms.Compose([
        transforms.Resize((img, img)),
        transforms.ToTensor(),
        transforms.Normalize(mean, std),
    ])


@torch.no_grad()
def predict_pil(model, pil_image, info, device="cpu"):
    """Returns (label, p_fake) for one RGB PIL image."""
    x = make_transform(info)(pil_image.convert("RGB")).unsqueeze(0).to(device)
    probs = F.softmax(model(x), dim=1)[0]
    p_fake = probs[info["class_to_idx"]["fake"]].item()
    return ("fake" if p_fake > info["threshold"] else "genuine"), p_fake


from PIL import Image


def genuine_probability(paths):
    """
    Returns a value between 0 and 1 representing
    the average probability that the uploaded images are genuine.
    """

    device = "cuda" if torch.cuda.is_available() else "cpu"

    model, info = load_model(MODEL_PATH, device)

    genuine_probs = []

    for path in paths:
        try:
            img = Image.open(path).convert("RGB")

            label, p_fake = predict_pil(model, img, info, device)

            p_genuine = 1.0 - p_fake

            genuine_probs.append(p_genuine)

        except Exception as e:
            print(f"CNN Error ({path}): {e}")

    if not genuine_probs:
        return 0.0

    return sum(genuine_probs) / len(genuine_probs)