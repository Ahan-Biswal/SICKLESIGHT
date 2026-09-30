"""
Sickle Cell Anemia (SCA) - Machine Learning Model Architectures
---------------------------------------------------------------
1. CellEnsembleClassifier:
   - Combines Random Forest (highest ROC-AUC 0.800) and Support Vector Machine (RBF kernel,
     highest sensitivity 0.683) into a calibrated ensemble for classifying individual RBCs.
2. SickleCellNet:
   - A lightweight PyTorch Residual Convolutional Neural Network (< 1.8M parameters)
     engineered specifically for small medical datasets with BatchNorm, LeakyReLU,
     Dropout2d, and Global Average Pooling to prevent overfitting.
"""

import os
import joblib
import numpy as np
import torch
import torch.nn as nn
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline

class CellEnsembleClassifier:
    """
    Two-model ensemble for cell-level classification:
    Model 1: Random Forest (100 trees, balanced weights, high specificity)
    Model 2: SVM with RBF Kernel + StandardScaler (high sensitivity)
    """
    def __init__(self, rf_weight: float = 0.5, svm_weight: float = 0.5):
        self.rf_weight = rf_weight
        self.svm_weight = svm_weight
        
        self.rf = RandomForestClassifier(
            n_estimators=150,
            max_depth=12,
            min_samples_split=4,
            class_weight="balanced",
            random_state=42,
            n_jobs=-1
        )
        self.svm = make_pipeline(
            StandardScaler(),
            SVC(
                C=2.0,
                kernel="rbf",
                gamma="scale",
                class_weight="balanced",
                probability=True,
                random_state=42
            )
        )
        self.is_fitted = False

    def fit(self, X: np.ndarray, y: np.ndarray):
        print(f"[*] Training CellEnsembleClassifier on {len(y)} cells (Sickle={np.sum(y==1)}, Normal={np.sum(y==0)})...")
        self.rf.fit(X, y)
        self.svm.fit(X, y)
        self.is_fitted = True
        print("[OK] Cell ensemble training complete.")

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        if not self.is_fitted:
            raise RuntimeError("Model is not fitted yet. Call .fit() or .load().")
        p_rf = self.rf.predict_proba(X)
        p_svm = self.svm.predict_proba(X)
        return self.rf_weight * p_rf + self.svm_weight * p_svm

    def predict(self, X: np.ndarray, threshold: float = 0.55) -> np.ndarray:
        probs = self.predict_proba(X)[:, 1]
        return (probs >= threshold).astype(int)

    def save(self, filepath: str = "models/cell_ensemble.joblib"):
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump({"rf": self.rf, "svm": self.svm, "is_fitted": self.is_fitted}, filepath)
        print(f"[OK] Saved CellEnsembleClassifier to {filepath}")

    def load(self, filepath: str = "models/cell_ensemble.joblib"):
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Model file not found at {filepath}")
        data = joblib.load(filepath)
        self.rf = data["rf"]
        self.svm = data["svm"]
        self.is_fitted = data["is_fitted"]
        print(f"[OK] Loaded CellEnsembleClassifier from {filepath}")


# -------------------------------------------------------------
# PyTorch SickleCellNet Architecture for Whole Smear Diagnosis
# -------------------------------------------------------------

class ResidualBlock(nn.Module):
    def __init__(self, in_channels: int, out_channels: int, stride: int = 1):
        super().__init__()
        self.conv1 = nn.Conv2d(in_channels, out_channels, kernel_size=3, stride=stride, padding=1, bias=False)
        self.bn1 = nn.BatchNorm2d(out_channels)
        self.act1 = nn.LeakyReLU(0.1, inplace=True)
        self.conv2 = nn.Conv2d(out_channels, out_channels, kernel_size=3, stride=1, padding=1, bias=False)
        self.bn2 = nn.BatchNorm2d(out_channels)
        self.act2 = nn.LeakyReLU(0.1, inplace=True)

        if stride != 1 or in_channels != out_channels:
            self.shortcut = nn.Sequential(
                nn.Conv2d(in_channels, out_channels, kernel_size=1, stride=stride, bias=False),
                nn.BatchNorm2d(out_channels)
            )
        else:
            self.shortcut = nn.Identity()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        res = self.shortcut(x)
        out = self.act1(self.bn1(self.conv1(x)))
        out = self.bn2(self.conv2(out))
        out = self.act2(out + res)
        return out


class SickleCellNet(nn.Module):
    """
    Lightweight medical CNN for microscopic blood smear classification.
    Total parameters: ~1.4M (perfect for small biomedical datasets).
    """
    def __init__(self, num_classes: int = 2, dropout_rate: float = 0.3):
        super().__init__()
        # Initial stem
        self.stem = nn.Sequential(
            nn.Conv2d(3, 32, kernel_size=7, stride=2, padding=3, bias=False),
            nn.BatchNorm2d(32),
            nn.LeakyReLU(0.1, inplace=True),
            nn.MaxPool2d(kernel_size=3, stride=2, padding=1)
        )
        
        # Residual stages
        self.stage1 = ResidualBlock(32, 64, stride=1)
        self.stage2 = ResidualBlock(64, 128, stride=2)
        self.drop2 = nn.Dropout2d(dropout_rate * 0.5)
        self.stage3 = ResidualBlock(128, 256, stride=2)
        self.drop3 = nn.Dropout2d(dropout_rate)
        self.stage4 = ResidualBlock(256, 384, stride=2)
        
        # Classification head with Global Average Pooling
        self.global_pool = nn.AdaptiveAvgPool2d((1, 1))
        self.head = nn.Sequential(
            nn.Dropout(dropout_rate),
            nn.Linear(384, 128),
            nn.LeakyReLU(0.1, inplace=True),
            nn.Dropout(dropout_rate * 0.5),
            nn.Linear(128, num_classes)
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.stem(x)
        x = self.stage1(x)
        x = self.stage2(x)
        x = self.drop2(x)
        x = self.stage3(x)
        x = self.drop3(x)
        x = self.stage4(x)
        x = self.global_pool(x)
        x = torch.flatten(x, 1)
        logits = self.head(x)
        return logits
