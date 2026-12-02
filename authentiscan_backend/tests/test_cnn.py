"""PyTorch scoring module. Skipped automatically if torch is not installed."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
import numpy as np, pytest

torch = pytest.importorskip("torch")
pytest.importorskip("torchvision")
from PIL import Image
import cnn_module


def img(tmp_path, name="a.jpg"):
    p = tmp_path / name
    Image.fromarray(np.full((50, 70, 3), 120, np.uint8)).save(p)
    return str(p)


def test_no_model_returns_none(tmp_path, monkeypatch):
    monkeypatch.setattr(cnn_module, "MODEL_PATH", str(tmp_path / "missing.pt")); monkeypatch.setattr(cnn_module, "_model", None)
    assert cnn_module.genuine_probability([img(tmp_path)]) is None


def test_saved_model_gives_probability(tmp_path, monkeypatch):
    path = tmp_path / "m.pt"
    torch.save({"model": cnn_module.build_model(False).state_dict(), "classes": ["fake", "genuine"]}, path)
    monkeypatch.setattr(cnn_module, "MODEL_PATH", str(path)); monkeypatch.setattr(cnn_module, "_model", None)
    p = cnn_module.genuine_probability([img(tmp_path, "a.jpg"), img(tmp_path, "b.jpg")])
    assert 0.0 <= p <= 1.0
