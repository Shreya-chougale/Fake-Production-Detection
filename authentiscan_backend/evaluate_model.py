# import torch
# from sklearn.metrics import classification_report, confusion_matrix
# from torch.utils.data import DataLoader
# from torchvision import datasets, transforms

# import cnn_module

# device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# # Load model
# model = cnn_module.build_model(pretrained=False)
# checkpoint = torch.load("model/fake_product_mobilenetv2.pt", map_location=device)

# print(type(checkpoint))

# if isinstance(checkpoint, dict):
#     print(checkpoint.keys())
# model.to(device)
# model.eval()

# transform = transforms.Compose([
#     transforms.Resize((cnn_module.IMG, cnn_module.IMG)),
#     transforms.ToTensor(),
#     transforms.Normalize(cnn_module.MEAN, cnn_module.STD)
# ])

# test_dataset = datasets.ImageFolder("data/test", transform=transform)
# test_loader = DataLoader(test_dataset, batch_size=16, shuffle=False)

# y_true = []
# y_pred = []

# with torch.no_grad():
#     for images, labels in test_loader:

#         images = images.to(device)

#         outputs = model(images)

#         predictions = (torch.sigmoid(outputs) >= 0.5).int().cpu().numpy().flatten()

#         y_true.extend(labels.numpy())
#         y_pred.extend(predictions)

# print("\nClassification Report\n")
# print(classification_report(
#     y_true,
#     y_pred,
#     target_names=test_dataset.classes
# ))

# print("\nConfusion Matrix\n")
# print(confusion_matrix(y_true, y_pred))



# import numpy as np
# import torch
# from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
# from torch.utils.data import DataLoader
# from torchvision import datasets

# import cnn_module

# device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# # 1) Load architecture + trained weights + the settings saved with the model
# model, info = cnn_module.load_model("model/fake_product_mobilenetv2.pt", device)
# print("Loaded model | threshold_fake =", round(info["threshold"], 3), "| classes:", info["class_to_idx"])

# # 2) Test data, preprocessed exactly like in training
# transform = cnn_module.make_transform(info)
# test_dataset = datasets.ImageFolder("data/test", transform=transform)
# assert test_dataset.class_to_idx == info["class_to_idx"], (test_dataset.class_to_idx, info["class_to_idx"])
# FAKE = info["class_to_idx"]["fake"]        # 0
# GENUINE = 1 - FAKE
# test_loader = DataLoader(test_dataset, batch_size=16, shuffle=False)

# # 3) Predict: softmax probability of "fake"
# y_true, p_fake = [], []
# with torch.no_grad():
#     for images, labels in test_loader:
#         probs = torch.softmax(model(images.to(device)), dim=1)     # (not sigmoid: the model has 2 outputs)
#         p_fake.extend(probs[:, FAKE].cpu().numpy().tolist())
#         y_true.extend(labels.numpy().tolist())

# y_true = np.array(y_true)
# p_fake = np.array(p_fake)


# def report(threshold, name):
#     y_pred = np.where(p_fake > threshold, FAKE, GENUINE)
#     print(f"\n=== {name} (threshold {threshold:.3f}) ===\n")
#     print(classification_report(y_true, y_pred, target_names=test_dataset.classes, zero_division=0))
#     print("Confusion matrix (rows = actual, columns = predicted; order:", test_dataset.classes, ")")
#     print(confusion_matrix(y_true, y_pred, labels=[0, 1]))


# report(0.5, "default 0.5")
# report(info["threshold"], "tuned threshold from the checkpoint")
# print("\nROC-AUC:", round(roc_auc_score((y_true == FAKE).astype(int), p_fake), 4))




import os
import numpy as np
import torch
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from torch.utils.data import DataLoader
from torchvision import datasets

import cnn_module

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ----------------------------
# Load model
# ----------------------------
MODEL_PATH = "model/fake_product_mobilenetv2.pt"

model, info = cnn_module.load_model(MODEL_PATH, device)

print(f"Loaded model: {MODEL_PATH}")
print("Threshold:", info["threshold"])
print("Classes:", info["class_to_idx"])

# ----------------------------
# Test dataset
# ----------------------------
transform = cnn_module.make_transform(info)

test_dataset = datasets.ImageFolder(
    "data/test",
    transform=transform
)

test_loader = DataLoader(
    test_dataset,
    batch_size=16,
    shuffle=False
)

FAKE = info["class_to_idx"]["fake"]
GENUINE = info["class_to_idx"]["genuine"]

image_paths = test_dataset.samples

# ----------------------------
# Prediction
# ----------------------------
y_true = []
p_fake = []

with torch.no_grad():
    for images, labels in test_loader:

        probs = torch.softmax(
            model(images.to(device)),
            dim=1
        )

        p_fake.extend(
            probs[:, FAKE].cpu().numpy()
        )

        y_true.extend(labels.numpy())

y_true = np.array(y_true)
p_fake = np.array(p_fake)

threshold = info["threshold"]

y_pred = np.where(
    p_fake > threshold,
    FAKE,
    GENUINE
)

# ----------------------------
# Metrics
# ----------------------------
print("\nClassification Report\n")

print(classification_report(
    y_true,
    y_pred,
    target_names=test_dataset.classes,
    zero_division=0
))

print("\nConfusion Matrix\n")

print(confusion_matrix(
    y_true,
    y_pred,
    labels=[FAKE, GENUINE]
))

print("\nROC-AUC:",
      round(
          roc_auc_score(
              (y_true == FAKE).astype(int),
              p_fake
          ),
          4
      )
)

# ----------------------------
# Wrong Predictions
# ----------------------------
print("\n" + "=" * 70)
print("WRONG PREDICTIONS")
print("=" * 70)

wrong = 0

for i in range(len(y_true)):

    if y_true[i] != y_pred[i]:

        wrong += 1

        img_path = image_paths[i][0]

        actual = test_dataset.classes[y_true[i]]
        predicted = test_dataset.classes[y_pred[i]]

        confidence = (
            p_fake[i]
            if predicted == "fake"
            else 1 - p_fake[i]
        )

        print(f"\nImage {wrong}")
        print(f"File       : {os.path.basename(img_path)}")
        print(f"Actual     : {actual}")
        print(f"Predicted  : {predicted}")
        print(f"Confidence : {confidence:.4f}")
        print("-" * 60)

print(f"\nTotal Wrong Predictions: {wrong}/{len(y_true)}")
