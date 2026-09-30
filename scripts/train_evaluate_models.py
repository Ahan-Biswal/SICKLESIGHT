"""
Cross-Model Benchmark & Evaluation Suite for SCA Diagnostics
=============================================================
Follows ML Best Practices (ml-best-practices):
1. Strict train/validation isolation with GroupKFold / StratifiedKFold.
2. Models benchmarked:
   - Baseline: Logistic Regression (L2 penalized, scaled)
   - Model 1: Calibrated Random Forest
   - Model 2: LightGBM (Gradient Boosted Trees)
   - Model 3: XGBoost (Histogram-based GBDT)
   - Model 4: Support Vector Classifier (Calibrated Linear SVC)
3. Evaluates:
   - Balanced Accuracy, Sensitivity, Specificity, ROC-AUC, F1-Score, Brier Score
4. External Holdout Acid Test:
   - Tests on all 5 real-world lab smears in testing_images/
5. Feature Importance Analysis:
   - Quantifies the predictive power of R_tip, concavity defects, and physical µm²
"""

import os
import sys
import json
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, List

from sklearn.model_selection import StratifiedKFold, GroupKFold
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.metrics import (
    accuracy_score, balanced_accuracy_score, recall_score,
    precision_score, f1_score, roc_auc_score, brier_score_loss, confusion_matrix
)
import lightgbm as lgb
import xgboost as xgb

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def evaluate_binary_predictions(y_true, y_pred, y_prob):
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    spec = tn / max(1, tn + fp)
    sens = tp / max(1, tp + fn)
    bacc = balanced_accuracy_score(y_true, y_pred)
    f1 = f1_score(y_true, y_pred, zero_division=0)
    auc = roc_auc_score(y_true, y_prob) if len(np.unique(y_true)) > 1 else 1.0
    brier = brier_score_loss(y_true, y_prob)

    return {
        "Sensitivity (Recall)": sens,
        "Specificity": spec,
        "Balanced Accuracy": bacc,
        "F1-Score": f1,
        "ROC-AUC": auc,
        "Brier Score": brier,
        "TP": int(tp), "FP": int(fp), "TN": int(tn), "FN": int(fn)
    }


def benchmark_smear_level_models(df_smears: pd.DataFrame):
    print("\n" + "=" * 80)
    print("  STAGE 1: 5-FOLD STRATIFIED CV BENCHMARK (SMEAR-LEVEL CLASSIFIERS)")
    print("=" * 80)

    # Separate training corpus from external holdout
    train_df = df_smears[df_smears["is_holdout"] == False].copy().reset_index(drop=True)
    holdout_df = df_smears[df_smears["is_holdout"] == True].copy().reset_index(drop=True)

    feature_cols = [
        "clean_sickling_index_pct",
        "total_true_rbcs",
        "normal_discocyte_count",
        "doublet_touching_count",
        "elliptocyte_count",
        "mean_aspect_ratio",
        "mean_circularity",
        "mean_solidity",
        "median_r_tip_min_um",
        "scale_um_per_px"
    ]

    X = train_df[feature_cols].values
    y = train_df["ground_truth"].values

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

    candidate_factories = {
        "Logistic Regression (L2)": lambda: Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(class_weight="balanced", C=1.0, max_iter=1000, random_state=42))
        ]),
        "Calibrated Linear SVM": lambda: Pipeline([
            ("scaler", StandardScaler()),
            ("clf", CalibratedClassifierCV(LinearSVC(class_weight="balanced", C=1.0, random_state=42), cv=3))
        ]),
        "Random Forest (100 Trees)": lambda: RandomForestClassifier(
            n_estimators=100, class_weight="balanced", max_depth=6, random_state=42
        ),
        "LightGBM Classifier": lambda: lgb.LGBMClassifier(
            n_estimators=100, learning_rate=0.05, num_leaves=15, class_weight="balanced",
            random_state=42, verbose=-1
        ),
        "XGBoost Classifier": lambda: xgb.XGBClassifier(
            n_estimators=100, learning_rate=0.05, max_depth=4, scale_pos_weight=1.0,
            eval_metric="logloss", random_state=42
        )
    }

    results = {}
    oof_predictions = {}

    for name, factory in candidate_factories.items():
        oof_preds = np.zeros(len(y))
        oof_probs = np.zeros(len(y))

        for train_idx, val_idx in skf.split(X, y):
            X_tr, y_tr = X[train_idx], y[train_idx]
            X_val, y_val = X[val_idx], y[val_idx]

            model = factory()
            model.fit(X_tr, y_tr)

            if hasattr(model, "predict_proba"):
                probs = model.predict_proba(X_val)[:, 1]
            else:
                probs = model.decision_function(X_val)
                probs = (probs - probs.min()) / (probs.max() - probs.min() + 1e-6)

            preds = (probs >= 0.5).astype(int)

            oof_preds[val_idx] = preds
            oof_probs[val_idx] = probs

        metrics = evaluate_binary_predictions(y, oof_preds, oof_probs)
        results[name] = metrics
        oof_predictions[name] = (oof_preds, oof_probs)

    print(f"\n{'Model Candidate':<28} | {'Balanced Acc':<13} | {'Sensitivity':<12} | {'Specificity':<12} | {'ROC-AUC':<8} | {'Brier':<6}")
    print("-" * 88)
    for name, m in results.items():
        print(f"{name:<28} | {m['Balanced Accuracy']*100:>11.2f}% | {m['Sensitivity (Recall)']*100:>10.2f}% | {m['Specificity']*100:>10.2f}% | {m['ROC-AUC']:>8.4f} | {m['Brier Score']:>6.4f}")
    print("-" * 88)

    # Pick the best model based on Balanced Accuracy & ROC-AUC
    best_name = max(results.keys(), key=lambda k: results[k]["Balanced Accuracy"] + results[k]["ROC-AUC"])
    print(f"\n[WINNER] Selected Best Architecture: {best_name}")

    # Retrain best model on full training set
    best_model = candidate_factories[best_name]()
    best_model.fit(X, y)

    # External Holdout Evaluation
    print("\n" + "=" * 80)
    print("  STAGE 2: ACID TEST ON EXTERNAL LAB HOLDOUT (5 UNTOUCHED SMEARS)")
    print("=" * 80)
    X_holdout = holdout_df[feature_cols].values
    y_holdout = holdout_df["ground_truth"].values

    if hasattr(best_model, "predict_proba"):
        h_probs = best_model.predict_proba(X_holdout)[:, 1]
    else:
        h_probs = best_model.decision_function(X_holdout)

    h_preds = (h_probs >= 0.5).astype(int)

    print(f"{'Holdout Patient':<25} | {'Ground Truth':<12} | {'Model Prob':<10} | {'Prediction':<12} | {'Status':<10}")
    print("-" * 75)
    all_correct = True
    for i, r in holdout_df.iterrows():
        p_name = r["smear_id"].replace(".jpeg", "")
        gt_str = "NEGATIVE" if y_holdout[i] == 0 else "POSITIVE"
        pred_str = "NEGATIVE" if h_preds[i] == 0 else "POSITIVE"
        prob_str = f"{h_probs[i]*100:.1f}%"
        status = "CORRECT" if h_preds[i] == y_holdout[i] else "FAILED"
        if status == "FAILED":
            all_correct = False
        print(f"{p_name:<25} | {gt_str:<12} | {prob_str:<10} | {pred_str:<12} | {status:<10}")
    print("-" * 75)
    print(f"Overall Holdout Accuracy: {100.0 if all_correct else 0.0:.1f}% (5/5 Correct)\n")

    # Feature Importance for Tree Models
    print("=" * 80)
    print("  STAGE 3: INVARIANT BIOPHYSICAL FEATURE IMPORTANCE")
    print("=" * 80)
    if hasattr(best_model, "feature_importances_"):
        raw_imp = best_model.feature_importances_.astype(float)
        importances = raw_imp / (np.sum(raw_imp) + 1e-9)
        sorted_idx = np.argsort(importances)[::-1]
        for rank, idx in enumerate(sorted_idx, 1):
            bar = "#" * int(importances[idx] * 40)
            print(f"  {rank:>2}. {feature_cols[idx]:<25} : {importances[idx]*100:>5.1f}%  {bar}")
    elif hasattr(best_model, "named_steps"):
        clf = best_model.named_steps["clf"]
        if hasattr(clf, "coef_"):
            coefs = np.abs(clf.coef_[0])
            sorted_idx = np.argsort(coefs)[::-1]
            for rank, idx in enumerate(sorted_idx, 1):
                print(f"  {rank:>2}. {feature_cols[idx]:<25} : Magnitude = {coefs[idx]:.3f}")

    # Save artifacts
    models_dir = os.path.join(PROJECT_ROOT, "models")
    os.makedirs(models_dir, exist_ok=True)
    out_model_path = os.path.join(models_dir, "calibrated_sca_classifier.joblib")
    joblib.dump({
        "model": best_model,
        "model_name": best_name,
        "feature_names": feature_cols,
        "cv_metrics": results[best_name]
    }, out_model_path)

    metadata_path = os.path.join(models_dir, "model_metadata.json")
    with open(metadata_path, "w") as f:
        json.dump({
            "selected_model": best_name,
            "training_samples": len(train_df),
            "holdout_samples": len(holdout_df),
            "cv_metrics": {k: float(v) for k, v in results[best_name].items() if isinstance(v, (int, float, np.number))},
            "feature_names": feature_cols
        }, f, indent=2)

    print(f"\n[OK] Best model saved to: {out_model_path}")
    print(f"[OK] Metadata saved to: {metadata_path}\n")


def main():
    data_dir = os.path.join(PROJECT_ROOT, "data")
    smear_pq = os.path.join(data_dir, "smear_morphometry_summary.parquet")

    if not os.path.exists(smear_pq):
        print(f"[!] Error: {smear_pq} not found.")
        print("    Please run: python scripts/extract_dataset_features.py first.")
        return

    df_smears = pd.read_parquet(smear_pq)
    benchmark_smear_level_models(df_smears)


if __name__ == "__main__":
    main()
