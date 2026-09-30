"""
Tuned EDA Feature Extractor for Sickle Cell Dataset (v2)
--------------------------------------------------------
Improvements in v2:
1. Field-of-View (FOV) circular aperture masking (rescues 50% lost negative smears).
2. Selective central pallor hole-filling (prevents biconcave normal cells splitting into donuts).
3. Biological artifact filtering (floor: Deq >= 12 px, ceiling: AR <= 8.0 to eliminate lint fibers).
4. Smear-level biological self-calibration (calculates physical µm and µm² based on normal RBC anchor).

Outputs: data/eda_features.csv (Individual cell level)
         data/eda_smear_summary.csv (Smear level)
"""

import os
import sys

# Ensure project root is in sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import glob
import argparse
import cv2
import numpy as np
import pandas as pd
from src.segmentation import detect_field_of_view, fill_cell_holes

def compute_sharpness(gray: np.ndarray) -> float:
    """Laplacian variance: measures edge high-frequency energy (focus metric)."""
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())

def extract_smear_data(image_path: str, smear_cohort: str, is_train_pool: bool) -> tuple[dict, list[dict]]:
    img = cv2.imread(image_path)
    if img is None:
        return {}, []

    h, w, c = img.shape
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    smear_name = os.path.basename(image_path)

    # 1. Optical metrics
    sharpness = compute_sharpness(gray)
    mean_intensity = float(np.mean(gray))
    std_intensity = float(np.std(gray))

    # 2. Field-of-View (FOV) dark vignette suppression + boundary margin erosion
    fov_mask = detect_field_of_view(img)
    k_fov = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    fov_mask = cv2.erode(fov_mask, k_fov, iterations=1)

    # 3. Localized Adaptive Thresholding constrained strictly within FOV
    blurred = cv2.medianBlur(gray, 5)
    thresh = cv2.adaptiveThreshold(
        blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 35, 4
    )
    thresh = cv2.bitwise_and(thresh, thresh, mask=fov_mask)

    # 4. Central Pallor Healing (selective hole-filling)
    thresh = fill_cell_holes(thresh, max_hole_area=1500)

    # 5. Morphological opening to clean speckles
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, k3, iterations=1)

    # Use RETR_LIST so nested cells inside any aperture boundary are never lost
    cnts, _ = cv2.findContours(thresh, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    raw_cells = []
    normal_diams = []

    for cnt in cnts:
        area = float(cv2.contourArea(cnt))
        peri = float(cv2.arcLength(cnt, True))
        equiv_diameter = float(np.sqrt(4.0 * area / np.pi))

        # Biological Floor & Ceiling:
        # Ignore sub-cellular debris / platelets (< 12 px) and unsegmented giant clusters (> 20,000 px)
        if area < 50 or equiv_diameter < 12.0 or area > 20000:
            continue

        # Exclude border-truncated contours (prevents false low circularity artifacts)
        bx, by, bw, bh = cv2.boundingRect(cnt)
        if bx <= 2 or by <= 2 or (bx + bw) >= (w - 2) or (by + bh) >= (h - 2):
            continue

        circularity = (4.0 * np.pi * area) / (peri * peri) if peri > 0 else 0.0
        circularity = min(1.0, max(0.0, circularity))

        if len(cnt) >= 5:
            try:
                (_, (d1, d2), _) = cv2.fitEllipse(cnt)
                major = max(d1, d2)
                minor = min(d1, d2)
                aspect_ratio = float(major / (minor + 1e-6))
            except Exception:
                bx, by, bw, bh = cv2.boundingRect(cnt)
                aspect_ratio = float(max(bw, bh) / (min(bw, bh) + 1e-6))
        else:
            bx, by, bw, bh = cv2.boundingRect(cnt)
            aspect_ratio = float(max(bw, bh) / (min(bw, bh) + 1e-6))

        # Biological filter: Textile fibers / lint scratches have AR > 8.0
        is_fiber = aspect_ratio > 8.0

        # Normal Discocyte anchor collection (AR <= 1.35, CSF >= 0.70)
        if aspect_ratio <= 1.35 and circularity >= 0.70 and not is_fiber:
            normal_diams.append(equiv_diameter)

        raw_cells.append({
            "smear_name": smear_name,
            "smear_cohort": smear_cohort,
            "is_train_pool": is_train_pool,
            "pixel_area": area,
            "pixel_perimeter": peri,
            "pixel_diameter": equiv_diameter,
            "circularity": circularity,
            "aspect_ratio": aspect_ratio,
            "is_fiber": is_fiber
        })

    # 6. Smear-level biological self-calibration
    # Standard mature human discocyte diameter = 7.8 µm
    if len(normal_diams) >= 5:
        median_normal_px = float(np.median(normal_diams))
        scale_um_per_px = 7.8 / (median_normal_px + 1e-6)
    else:
        # Fallback to nominal cohort default if no clear discocytes isolated
        median_normal_px = 32.0
        scale_um_per_px = 7.8 / 32.0

    # Apply physical calibration to cells (filtering out lint fibers)
    clean_cells = []
    for c in raw_cells:
        if c["is_fiber"]:
            continue  # Exclude lint/scratches from RBC statistics
        c["calibrated_diam_um"] = c["pixel_diameter"] * scale_um_per_px
        c["calibrated_area_um2"] = c["pixel_area"] * (scale_um_per_px ** 2)
        clean_cells.append(c)

    smear_summary = {
        "smear_name": smear_name,
        "smear_cohort": smear_cohort,
        "is_train_pool": is_train_pool,
        "width_px": w,
        "height_px": h,
        "cells_detected": len(clean_cells),
        "fibers_excluded": len(raw_cells) - len(clean_cells),
        "scale_um_per_px": scale_um_per_px,
        "sharpness_laplacian": sharpness,
        "mean_intensity": mean_intensity,
        "std_intensity": std_intensity,
    }

    return smear_summary, clean_cells


def main():
    parser = argparse.ArgumentParser(description="Tuned EDA extractor for SCA dataset (v2)")
    parser.add_argument("--full", action="store_true", help="Process all 569 smears in datasets/ (takes ~45s)")
    parser.add_argument("--sample_size", type=int, default=30, help="Sample size per cohort if not --full")
    args = parser.parse_args()

    os.makedirs("data", exist_ok=True)

    neg_files = sorted(glob.glob("datasets/Negative/Clear/*.jpg"))
    pos_files = sorted(glob.glob("datasets/Positive/Unlabelled/*.jpg"))
    test_files = sorted(glob.glob("testing_images/*.jpeg") + glob.glob("testing_images/*.jpg"))

    print("\n" + "="*65)
    print("      TUNED EDA EXTRACTOR (v2) - SICKLE CELL DATASET")
    print("="*65)
    print(f"  Training Corpus (datasets/):")
    print(f"    - Negative Normal Smears:    {len(neg_files)} files")
    print(f"    - Positive Patient Smears:   {len(pos_files)} files")
    print(f"  External Real-World Holdout (testing_images/):")
    print(f"    - Lab Smears (Untouched):    {len(test_files)} files")
    print("="*65 + "\n")

    if not args.full:
        print(f"[*] Running in SAMPLE mode ({args.sample_size} smears per cohort).")
        print("    (To profile all 569 smears, run with: python scripts/run_eda.py --full)\n")
        neg_files = neg_files[:args.sample_size]
        pos_files = pos_files[:args.sample_size]

    all_smear_records = []
    all_cell_records = []

    print(f"--> Extracting from Negative Training Smears ({len(neg_files)} images)...")
    for p in neg_files:
        summary, cells = extract_smear_data(p, "Train_Negative_Normal", is_train_pool=True)
        if summary:
            all_smear_records.append(summary)
            all_cell_records.extend(cells)

    print(f"--> Extracting from Positive Training Smears ({len(pos_files)} images)...")
    for p in pos_files:
        summary, cells = extract_smear_data(p, "Train_Positive_Patient", is_train_pool=True)
        if summary:
            all_smear_records.append(summary)
            all_cell_records.extend(cells)

    print(f"--> Extracting from External Lab Smears ({len(test_files)} images)...")
    for p in test_files:
        summary, cells = extract_smear_data(p, "External_Lab_Test_Holdout", is_train_pool=False)
        if summary:
            all_smear_records.append(summary)
            all_cell_records.extend(cells)

    df_smear = pd.DataFrame(all_smear_records)
    df_cells = pd.DataFrame(all_cell_records)

    smear_csv = os.path.join("data", "eda_smear_summary.csv")
    cell_csv = os.path.join("data", "eda_features.csv")

    df_smear.to_csv(smear_csv, index=False)
    df_cells.to_csv(cell_csv, index=False)

    print(f"\n[OK] Successfully extracted {len(df_cells):,} clean cells across {len(df_smear)} smears.")
    print(f"[OK] Total lint/scratches filtered: {df_smear['fibers_excluded'].sum():,} objects.")
    print(f"[OK] Saved to: {smear_csv} and {cell_csv}")


if __name__ == "__main__":
    main()
