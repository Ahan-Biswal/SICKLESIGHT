"""
Batch Invariant Morphometric Feature Extractor
================================================
Extracts self-calibrated physical morphometric features across:
1. Negative Normal Training Cohort (datasets/Negative/Clear/*.jpg) - 147 smears
2. Positive Patient Training Cohort (datasets/Positive/Unlabelled/*.jpg) - 422 smears
3. External Real-World Lab Holdout (testing_images/*.jpeg) - 5 smears

Produces:
- data/cell_morphometry_dataset.parquet (and .csv)  : ~200,000 cell-level vectors
- data/smear_morphometry_summary.parquet (and .csv) : 574 smear-level aggregate vectors
"""

import os
import sys
import glob
import time
import cv2
import numpy as np
import pandas as pd

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from src.segmentation import detect_field_of_view, fill_cell_holes
from src.cell_geometry import estimate_smear_scale, analyze_cell_geometry


def extract_single_smear(img_path: str, cohort: str, ground_truth: int, is_holdout: bool):
    """
    Extracts calibrated cell-level features and smear-level aggregates for one image.
    """
    img = cv2.imread(img_path)
    if img is None:
        return None, None

    h, w = img.shape[:2]
    fov = detect_field_of_view(img)
    k_fov = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    fov = cv2.erode(fov, k_fov, iterations=1)

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.medianBlur(gray, 5)

    thresh = cv2.adaptiveThreshold(
        blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 35, 4
    )
    thresh = cv2.bitwise_and(thresh, thresh, mask=fov)
    # Deep hole-filling to completely seal central pallor cavities
    thresh = fill_cell_holes(thresh, max_hole_area=8000)

    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, k3, iterations=1)

    cnts, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    valid_cnts = []
    for c in cnts:
        area = cv2.contourArea(c)
        if area < 40 or area > 50000:
            continue
        bx, by, bw, bh = cv2.boundingRect(c)
        if bx <= 2 or by <= 2 or (bx + bw) >= (w - 2) or (by + bh) >= (h - 2):
            continue
        valid_cnts.append(c)

    # 1. Biological Self-Calibration
    scale_um_per_px = estimate_smear_scale(valid_cnts)

    # 2. Smear Optical Diagnostics
    laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_intensity = float(np.mean(gray))

    smear_id = os.path.basename(img_path)
    cell_rows = []
    morph_counts = {}
    sickle_count = 0
    total_rbcs = 0

    ar_list = []
    circ_list = []
    solid_list = []
    rtip_list = []

    for cell_idx, c in enumerate(valid_cnts):
        res = analyze_cell_geometry(c, scale_um_per_px)
        morph = res["morphology"]
        morph_counts[morph] = morph_counts.get(morph, 0) + 1

        is_sickle = res["is_sickle"]
        if is_sickle:
            sickle_count += 1

        # Biological erythrocyte size bracket: 18 - 130 µm²
        is_true_rbc = (18.0 <= res["calibrated_area_um2"] <= 130.0)
        if is_true_rbc:
            total_rbcs += 1

        # Pixel intensity inside cell mask
        mask = np.zeros(gray.shape, dtype=np.uint8)
        cv2.drawContours(mask, [c], -1, 255, -1)
        mean_c_int = float(cv2.mean(gray, mask=mask)[0])

        ar_list.append(res["aspect_ratio"])
        circ_list.append(res["circularity"])
        solid_list.append(res["solidity"])
        rtip_list.append(res["r_tip_min_um"])

        cell_rows.append({
            "smear_id": smear_id,
            "smear_cohort": cohort,
            "ground_truth": ground_truth,
            "is_holdout": is_holdout,
            "cell_index": cell_idx,
            "scale_um_per_px": round(scale_um_per_px, 4),
            "calibrated_area_um2": round(res["calibrated_area_um2"], 2),
            "calibrated_diam_um": round(res["calibrated_diam_um"], 2),
            "major_axis_um": round(res["major_axis_um"], 2),
            "minor_axis_um": round(res["minor_axis_um"], 2),
            "diagonal_span_um": round(res["diagonal_span_um"], 2),
            "aspect_ratio": round(res["aspect_ratio"], 3),
            "circularity": round(res["circularity"], 3),
            "solidity": round(res["solidity"], 3),
            "r_tip_min_um": round(res["r_tip_min_um"], 3),
            "r_tip_max_um": round(res["r_tip_max_um"], 3),
            "concavity_defects": res["concavity_defects"],
            "max_concavity_depth_um": round(res["max_concavity_depth_um"], 3),
            "is_unilateral_crescent": int(res["is_unilateral_crescent"]),
            "cell_mean_intensity": round(mean_c_int, 1),
            "rule_morphology": morph,
            "is_rule_sickle": int(is_sickle),
            "is_true_rbc": int(is_true_rbc)
        })

    sickling_index = (sickle_count / max(1, total_rbcs)) * 100.0

    smear_row = {
        "smear_id": smear_id,
        "smear_cohort": cohort,
        "ground_truth": ground_truth,
        "is_holdout": is_holdout,
        "image_width": w,
        "image_height": h,
        "scale_um_per_px": round(scale_um_per_px, 4),
        "sharpness_laplacian": round(laplacian_var, 2),
        "mean_intensity": round(mean_intensity, 2),
        "total_segmented_candidates": len(valid_cnts),
        "total_true_rbcs": total_rbcs,
        "sickle_cell_count": sickle_count,
        "clean_sickling_index_pct": round(sickling_index, 2),
        "normal_discocyte_count": morph_counts.get("NORMAL_DISCOCYTE", 0),
        "doublet_touching_count": morph_counts.get("DOUBLET_TOUCHING", 0),
        "elliptocyte_count": morph_counts.get("ELLIPTOCYTE", 0),
        "unresolved_clump_count": morph_counts.get("UNRESOLVED_CLUMP", 0),
        "debris_or_platelet_count": morph_counts.get("DEBRIS_OR_PLATELET", 0),
        "lint_fiber_count": morph_counts.get("LINT_FIBER", 0),
        "mean_aspect_ratio": round(float(np.mean(ar_list)), 2) if ar_list else 0.0,
        "mean_circularity": round(float(np.mean(circ_list)), 3) if circ_list else 0.0,
        "mean_solidity": round(float(np.mean(solid_list)), 3) if solid_list else 0.0,
        "median_r_tip_min_um": round(float(np.median(rtip_list)), 3) if rtip_list else 0.0,
    }

    return cell_rows, smear_row


def main():
    print("=" * 75)
    print("  BATCH INVARIANT MORPHOMETRY EXTRACTOR (SCA DATASET)")
    print("=" * 75)

    data_dir = os.path.join(PROJECT_ROOT, "data")
    os.makedirs(data_dir, exist_ok=True)

    neg_files = sorted(glob.glob(os.path.join(PROJECT_ROOT, "datasets", "Negative", "Clear", "*.jpg")))
    pos_files = sorted(glob.glob(os.path.join(PROJECT_ROOT, "datasets", "Positive", "Unlabelled", "*.jpg")))
    lab_files = sorted(glob.glob(os.path.join(PROJECT_ROOT, "testing_images", "*.jpeg")))

    print(f"  Negative Normal Smears : {len(neg_files):>4} files")
    print(f"  Positive Patient Smears: {len(pos_files):>4} files")
    print(f"  External Lab Holdout   : {len(lab_files):>4} files")
    print("=" * 75)

    all_cell_rows = []
    all_smear_rows = []

    tasks = []
    for f in neg_files:
        tasks.append((f, "Train_Negative_Normal", 0, False))
    for f in pos_files:
        tasks.append((f, "Train_Positive_Patient", 1, False))
    for f in lab_files:
        tasks.append((f, "External_Lab_Holdout", 0, True))

    total = len(tasks)
    t0 = time.time()

    for idx, (path, cohort, gt, holdout) in enumerate(tasks):
        cell_rows, smear_row = extract_single_smear(path, cohort, gt, holdout)
        if cell_rows and smear_row:
            all_cell_rows.extend(cell_rows)
            all_smear_rows.append(smear_row)

        if (idx + 1) % 25 == 0 or (idx + 1) == total:
            elapsed = time.time() - t0
            rate = (idx + 1) / max(0.1, elapsed)
            rem = (total - (idx + 1)) / max(0.1, rate)
            print(f"  Progress: [{idx+1:>3}/{total}] | Cells: {len(all_cell_rows):>7} | Rate: {rate:.1f} smears/sec | ETA: {rem:.0f}s")

    print("\n" + "=" * 75)
    print("  COMPILING & SAVING STANDARDIZED DATASETS")
    print("=" * 75)

    df_cells = pd.DataFrame(all_cell_rows)
    df_smears = pd.DataFrame(all_smear_rows)

    # Save Parquet (compressed, fast, typed)
    cell_pq = os.path.join(data_dir, "cell_morphometry_dataset.parquet")
    smear_pq = os.path.join(data_dir, "smear_morphometry_summary.parquet")
    df_cells.to_parquet(cell_pq, index=False, engine="pyarrow")
    df_smears.to_parquet(smear_pq, index=False, engine="pyarrow")

    # Save CSV companion
    cell_csv = os.path.join(data_dir, "cell_morphometry_dataset.csv")
    smear_csv = os.path.join(data_dir, "smear_morphometry_summary.csv")
    df_cells.to_csv(cell_csv, index=False)
    df_smears.to_csv(smear_csv, index=False)

    print(f"[OK] Saved {len(df_cells):,} total cells across {len(df_smears)} smears.")
    print(f"     -> {cell_pq} ({os.path.getsize(cell_pq) / 1024 / 1024:.2f} MB)")
    print(f"     -> {smear_pq} ({os.path.getsize(smear_pq) / 1024:.1f} KB)")
    print(f"[OK] Total extraction time: {time.time() - t0:.1f} seconds.")
    print("=" * 75 + "\n")


if __name__ == "__main__":
    main()
