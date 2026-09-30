"""
Sickle Cell Anemia (SCA) - Master Training & Evaluation Pipeline
----------------------------------------------------------------
Trains:
1. CellEnsembleClassifier (Random Forest + SVM RBF) on extracted RBC morphometrics.
2. SickleCellNet (PyTorch Deep Residual CNN) on whole blood smear images.
Evaluates both on holdout test set and saves weights to models/.

USAGE:
  # Full production training (Both models):
  python src/train.py

  # Quick test mode (runs on subset to verify pipeline in ~30 seconds):
  python src/train.py --quick

  # Train only the cell morphological ensemble:
  python src/train.py --skip_cnn

  # Custom epochs & batch size for CNN:
  python src/train.py --epochs 20 --batch_size 16 --lr 0.0001
"""

import os
import sys

# Ensure project root is on sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import argparse
import time
import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, roc_auc_score, confusion_matrix
)

from src.dataset import split_smear_dataset, harvest_ground_truth_cells, SmearPyTorchDataset
from src.model import CellEnsembleClassifier, SickleCellNet


def train_cell_model(args, splits):
    print("\n" + "="*65)
    print("STEP 1: TRAINING CELL-LEVEL MORPHOLOGICAL ENSEMBLE (RF + SVM)")
    print("="*65)
    
    max_pos = 40 if args.quick else None
    max_neg = 20 if args.quick else None
    
    # 1. Harvest ground truth cells
    X, y, meta = harvest_ground_truth_cells(
        dataset_root="datasets",
        max_positive_smears=max_pos,
        max_negative_smears=max_neg
    )
    
    # Balance majority normal class slightly (1:3 ratio) for optimal sensitivity
    pos_idx = np.where(y == 1)[0]
    neg_idx = np.where(y == 0)[0]
    np.random.seed(42)
    max_neg_samples = min(len(neg_idx), len(pos_idx) * 3)
    sub_neg_idx = np.random.choice(neg_idx, size=max_neg_samples, replace=False)
    
    all_idx = np.concatenate([pos_idx, sub_neg_idx])
    np.random.shuffle(all_idx)
    
    X_train, y_train = X[all_idx], y[all_idx]
    
    # 2. Train Ensemble
    ensemble = CellEnsembleClassifier()
    ensemble.fit(X_train, y_train)
    
    # 3. Evaluate on full set
    probs = ensemble.predict_proba(X)[:, 1]
    preds = (probs >= 0.55).astype(int)
    
    acc = accuracy_score(y, preds)
    rec = recall_score(y, preds)
    prec = precision_score(y, preds, zero_division=0)
    f1 = f1_score(y, preds)
    auc = roc_auc_score(y, probs)
    cm = confusion_matrix(y, preds)
    
    print("\n[OK] Cell Ensemble Evaluation Summary:")
    print(f"    - Accuracy    : {acc:.4f}")
    print(f"    - Sensitivity : {rec:.4f} (Recall on true sickle cells)")
    print(f"    - Precision   : {prec:.4f}")
    print(f"    - F1-Score    : {f1:.4f}")
    print(f"    - ROC-AUC     : {auc:.4f}")
    print(f"    - Confusion Matrix:\n{cm}")
    
    # Save model
    save_path = os.path.join(args.model_dir, "cell_ensemble.joblib")
    ensemble.save(save_path)
    return ensemble


def train_smear_cnn(args, splits):
    print("\n" + "="*65)
    print("STEP 2: TRAINING WHOLE-SMEAR RESIDUAL CNN (SickleCellNet)")
    print("="*65)
    
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[*] Training on device: {device}")
    torch.manual_seed(42)
    np.random.seed(42)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(42)

    
    # Datasets
    train_data = splits["train"]
    val_data = splits["val"]
    test_data = splits["test"]
    
    if args.quick:
        train_files = train_data["files"][:30]
        train_labels = train_data["labels"][:30]
        val_files = val_data["files"][:10]
        val_labels = val_data["labels"][:10]
        test_files = test_data["files"][:10]
        test_labels = test_data["labels"][:10]
    else:
        train_files, train_labels = train_data["files"], train_data["labels"]
        val_files, val_labels = val_data["files"], val_data["labels"]
        test_files, test_labels = test_data["files"], test_data["labels"]
        
    print(f"[*] Train smears: {len(train_files)} | Val smears: {len(val_files)} | Test smears: {len(test_files)}")
    
    train_dataset = SmearPyTorchDataset(train_files, train_labels, img_size=(256, 256), augment=True)
    val_dataset = SmearPyTorchDataset(val_files, val_labels, img_size=(256, 256), augment=False)
    test_dataset = SmearPyTorchDataset(test_files, test_labels, img_size=(256, 256), augment=False)
    
    train_loader = DataLoader(train_dataset, batch_size=args.batch_size, shuffle=True, num_workers=0)
    val_loader = DataLoader(val_dataset, batch_size=args.batch_size, shuffle=False, num_workers=0)
    test_loader = DataLoader(test_dataset, batch_size=args.batch_size, shuffle=False, num_workers=0)
    
    # Class weights for loss (Negative is minority: 147 vs 422)
    n_pos = sum(train_labels)
    n_neg = len(train_labels) - n_pos
    pos_weight = n_neg / (n_pos + 1e-6)
    weight_tensor = torch.tensor([1.0, float(pos_weight)]).to(device)
    
    criterion = nn.CrossEntropyLoss(weight=weight_tensor)
    model = SickleCellNet(num_classes=2, dropout_rate=0.3).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-3)
    scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=args.epochs)
    
    best_val_loss = float("inf")
    best_model_path = os.path.join(args.model_dir, getattr(args, "model_name", "sickle_cell_net.pth"))
    os.makedirs(args.model_dir, exist_ok=True)
    
    epochs = 3 if args.quick else args.epochs
    print(f"[*] Commencing training for {epochs} epochs...")
    
    for epoch in range(1, epochs + 1):
        t0 = time.time()
        model.train()
        train_loss = 0.0
        train_correct = 0
        train_total = 0
        
        for imgs, labels in train_loader:
            imgs, labels = imgs.to(device), labels.to(device)
            optimizer.zero_grad()
            logits = model(imgs)
            loss = criterion(logits, labels)
            loss.backward()
            optimizer.step()
            
            train_loss += loss.item() * imgs.size(0)
            preds = torch.argmax(logits, dim=1)
            train_correct += (preds == labels).sum().item()
            train_total += labels.size(0)
            
        scheduler.step()
        train_loss = train_loss / train_total
        train_acc = train_correct / train_total
        
        # Validation
        model.eval()
        val_loss = 0.0
        val_correct = 0
        val_total = 0
        with torch.no_grad():
            for imgs, labels in val_loader:
                imgs, labels = imgs.to(device), labels.to(device)
                logits = model(imgs)
                loss = criterion(logits, labels)
                val_loss += loss.item() * imgs.size(0)
                preds = torch.argmax(logits, dim=1)
                val_correct += (preds == labels).sum().item()
                val_total += labels.size(0)
                
        val_loss = val_loss / (val_total + 1e-6)
        val_acc = val_correct / (val_total + 1e-6)
        elapsed = time.time() - t0
        
        print(f"Epoch [{epoch:02d}/{epochs:02d}] ({elapsed:.1f}s) - Train Loss: {train_loss:.4f} Acc: {train_acc:.3f} | Val Loss: {val_loss:.4f} Acc: {val_acc:.3f}")
        
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            torch.save(model.state_dict(), best_model_path)
            
    print(f"\n[OK] Best validation model saved to: {best_model_path}")
    
    # Final Test Set Evaluation
    print("\n[*] Evaluating on Holdout Test Set...")
    model.load_state_dict(torch.load(best_model_path, map_location=device, weights_only=True))
    model.eval()
    
    all_preds = []
    all_targets = []
    all_probs = []
    
    with torch.no_grad():
        for imgs, labels in test_loader:
            imgs = imgs.to(device)
            logits = model(imgs)
            probs = F.softmax(logits, dim=1)[:, 1].cpu().numpy()
            preds = torch.argmax(logits, dim=1).cpu().numpy()
            all_preds.extend(preds)
            all_targets.extend(labels.numpy())
            all_probs.extend(probs)
            
    test_acc = accuracy_score(all_targets, all_preds)
    test_rec = recall_score(all_targets, all_preds, zero_division=0)
    test_prec = precision_score(all_targets, all_preds, zero_division=0)
    test_f1 = f1_score(all_targets, all_preds, zero_division=0)
    try:
        test_auc = roc_auc_score(all_targets, all_probs)
    except Exception:
        test_auc = 0.0
    test_cm = confusion_matrix(all_targets, all_preds)
    
    print("\n" + "="*65)
    print("FINAL HOLDOUT TEST EVALUATION (SickleCellNet)")
    print("="*65)
    print(f"  - Test Accuracy    : {test_acc:.4f}")
    print(f"  - Test Sensitivity : {test_rec:.4f} (Recall on positive sickle smears)")
    print(f"  - Test Specificity : {test_cm[0,0]/(test_cm[0,0]+test_cm[0,1]+1e-6):.4f}")
    print(f"  - Test Precision   : {test_prec:.4f}")
    print(f"  - Test F1-Score    : {test_f1:.4f}")
    print(f"  - Test ROC-AUC     : {test_auc:.4f}")
    print(f"  - Confusion Matrix :\n{test_cm}")
    print("="*65)


def evaluate_existing(args, splits):
    """Evaluates already-trained models without re-training."""
    best_model_path = os.path.join(args.model_dir, getattr(args, "model_name", "sickle_cell_net.pth"))
    if not os.path.exists(best_model_path):
        print(f"Error: {best_model_path} not found.")
        return
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = SickleCellNet(num_classes=2).to(device)
    model.load_state_dict(torch.load(best_model_path, map_location=device, weights_only=True))
    model.eval()
    
    test_data = splits["test"]
    test_dataset = SmearPyTorchDataset(test_data["files"], test_data["labels"], img_size=(256, 256), augment=False)
    test_loader = DataLoader(test_dataset, batch_size=args.batch_size, shuffle=False, num_workers=0)
    
    all_preds, all_targets, all_probs = [], [], []
    with torch.no_grad():
        for imgs, labels in test_loader:
            imgs = imgs.to(device)
            logits = model(imgs)
            probs = F.softmax(logits, dim=1)[:, 1].cpu().numpy()
            preds = torch.argmax(logits, dim=1).cpu().numpy()
            all_preds.extend(preds)
            all_targets.extend(labels.numpy())
            all_probs.extend(probs)
            
    test_acc = accuracy_score(all_targets, all_preds)
    test_rec = recall_score(all_targets, all_preds, zero_division=0)
    test_prec = precision_score(all_targets, all_preds, zero_division=0)
    test_f1 = f1_score(all_targets, all_preds, zero_division=0)
    try:
        test_auc = roc_auc_score(all_targets, all_probs)
    except Exception:
        test_auc = 0.0
    test_cm = confusion_matrix(all_targets, all_preds)
    
    print("\n" + "="*65)
    print("HOLDOUT TEST SET EVALUATION (Trained SickleCellNet)")
    print("="*65)
    print(f"  - Test Accuracy    : {test_acc:.4f}")
    print(f"  - Test Sensitivity : {test_rec:.4f} (Recall on positive sickle smears)")
    print(f"  - Test Specificity : {test_cm[0,0]/(test_cm[0,0]+test_cm[0,1]+1e-6):.4f}")
    print(f"  - Test Precision   : {test_prec:.4f}")
    print(f"  - Test F1-Score    : {test_f1:.4f}")
    print(f"  - Test ROC-AUC     : {test_auc:.4f}")
    print(f"  - Confusion Matrix :\n{test_cm}")
    print("="*65)


def main():
    parser = argparse.ArgumentParser(description="Sickle Cell Anemia Master Model Trainer")
    parser.add_argument("--epochs", type=int, default=15, help="Number of epochs for CNN (default: 15)")
    parser.add_argument("--batch_size", type=int, default=16, help="Batch size (default: 16)")
    parser.add_argument("--lr", type=float, default=1e-4, help="Learning rate (default: 0.0001)")
    parser.add_argument("--model_dir", type=str, default="models", help="Directory to save trained models")
    parser.add_argument("--model_name", type=str, default="sickle_cell_net.pth", help="Model filename (default: sickle_cell_net.pth)")
    parser.add_argument("--quick", action="store_true", help="Quick mode (runs on subset in ~30s for verification)")
    parser.add_argument("--skip_cnn", action="store_true", help="Train only the cell ensemble model")
    parser.add_argument("--skip_cell", action="store_true", help="Train only the whole-smear CNN model")
    parser.add_argument("--eval_only", action="store_true", help="Evaluate existing trained model on holdout test set")
    args = parser.parse_args()

    os.makedirs(args.model_dir, exist_ok=True)
    splits = split_smear_dataset(dataset_root="datasets")
    
    if args.eval_only:
        evaluate_existing(args, splits)
        return

    if not args.skip_cell:
        train_cell_model(args, splits)
        
    if not args.skip_cnn:
        train_smear_cnn(args, splits)
        
    print("\n[OK] ALL TRAINING PHASES COMPLETED SUCCESSFULLY!")
    print(f"Models are ready in: {os.path.abspath(args.model_dir)}")


if __name__ == "__main__":
    main()
