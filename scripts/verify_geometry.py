"""
Verification & Benchmark Test for Invariant Geometry & Confounder Engine
------------------------------------------------------------------------
Tests src/cell_geometry.py on:
1. Negative Normal Control (datasets/Negative/Clear/1.jpg)
2. Positive Patient Smear (datasets/Positive/Unlabelled/1.jpg)
3. 400x Real-World Lab Smear (testing_images/sample_01.jpeg)
"""

import os
import sys

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import cv2
import numpy as np
from src.segmentation import extract_smear_contours
from src.cell_geometry import calibrate_smear_scale, analyze_cell_geometry


def evaluate_smear(image_path: str, label: str):
    print(f"\n{'='*65}")
    print(f"  EVALUATING: {label}")
    print(f"  File: {image_path}")
    print(f"{'='*65}")

    img = cv2.imread(image_path)
    if img is None:
        print("[!] Error loading image.")
        return

    seg = extract_smear_contours(img, max_dim=1400, min_area=80, max_area=50000, min_stain_contrast=12.0)
    valid_cnts = seg["contours"]

    # 1. Biological Self-Calibration
    cal_info = calibrate_smear_scale(valid_cnts)
    scale_um_per_px = cal_info["scale_um_per_px"]
    print(f"--> Estimated Smear Scale: {scale_um_per_px:.4f} µm/pixel (anchors={cal_info['anchor_count']}, fallback={cal_info['used_fallback']})")
    print(f"--> Segmented Candidate Objects: {len(valid_cnts)}")

    # 2. Geometry & Confounder Classification
    morph_counts = {}
    sickle_count = 0
    total_rbcs = 0

    for c in valid_cnts:
        res = analyze_cell_geometry(c, scale_um_per_px)
        m = res["morphology"]
        morph_counts[m] = morph_counts.get(m, 0) + 1
        if res["is_sickle"]:
            sickle_count += 1
        # Biological erythrocyte size bracket: 18 - 130 um2
        if res["calibrated_area_um2"] >= 18.0 and res["calibrated_area_um2"] <= 130.0:
            total_rbcs += 1

    print("\n  MORPHOLOGY BREAKDOWN:")
    for k, v in sorted(morph_counts.items(), key=lambda x: -x[1]):
        pct = (v / len(valid_cnts)) * 100
        print(f"    - {k:<20}: {v:>4} cells ({pct:>5.1f}%)")

    sickling_index = (sickle_count / max(1, total_rbcs)) * 100
    is_pos = (sickle_count >= 2 and sickling_index >= 0.8) or (sickle_count >= 1 and sickling_index >= 1.5) or (sickle_count >= 3)
    diagnosis = "POSITIVE" if is_pos else "NEGATIVE"
    print(f"\n  DIAGNOSTIC SUMMARY:")
    print(f"    - Total True Erythrocytes: {total_rbcs}")
    print(f"    - Confirmed Sickle Cells:  {sickle_count}")
    print(f"    - Clean Sickling Index:    {sickling_index:.2f}%")
    print(f"    - Result:                  {diagnosis}\n")
    return {
        "label": label,
        "path": image_path,
        "scale_um_px": scale_um_per_px,
        "candidates": len(valid_cnts),
        "total_rbcs": total_rbcs,
        "sickle_count": sickle_count,
        "sickling_index": sickling_index,
        "diagnosis": diagnosis
    }


def main():
    print("\n" + "#"*70)
    print("  INVARIANT GEOMETRY & BIOPHYSICAL ENGINE: BENCHMARK SUITE")
    print("#"*70)

    # 1. Training reference controls
    evaluate_smear("datasets/Negative/Clear/1.jpg", "1000x Negative Normal Control")
    evaluate_smear("datasets/Positive/Unlabelled/1.jpg", "1000x Positive Sickle Smear")

    # 2. All 5 External Real-World Lab Smears (testing_images/)
    lab_smears = [
        ("testing_images/sample_01.jpeg", "Real-World Lab Smear 1", "NEGATIVE", "NEGATIVE"),
        ("testing_images/sample_02.jpeg", "Real-World Lab Smear 2", "NEGATIVE", "POSITIVE (False +)"),
        ("testing_images/sample_03.jpeg", "Real-World Lab Smear 3", "NEGATIVE", "POSITIVE (False +)"),
        ("testing_images/sample_04.jpeg", "Real-World Lab Smear 4", "NEGATIVE", "POSITIVE (False +)"),
        ("testing_images/sample_05.jpeg", "Real-World Lab Smear 5", "NEGATIVE", "NEGATIVE"),
    ]

    results = []
    for path, label, true_label, prev_pred in lab_smears:
        res = evaluate_smear(path, label)
        if res:
            res["true_label"] = true_label
            res["prev_pred"] = prev_pred
            results.append(res)

    print("\n" + "="*85)
    print("  EXTERNAL REAL-WORLD LAB HOLDOUT: ACCURACY COMPARISON SCOREBOARD")
    print("="*85)
    print(f"{'Patient / Image':<25} | {'Ground Truth':<12} | {'Old Model':<18} | {'New Engine':<12} | {'Sickle %':<8}")
    print("-" * 85)
    for r in results:
        p_name = os.path.basename(r['path']).replace('.jpeg', '')
        print(f"{p_name:<25} | {r['true_label']:<12} | {r['prev_pred']:<18} | {r['diagnosis']:<12} | {r['sickling_index']:>6.2f}%")
    print("="*85 + "\n")


if __name__ == "__main__":
    main()

