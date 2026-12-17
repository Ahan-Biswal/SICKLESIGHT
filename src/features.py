"""
RedTell-Style Scale- & Stain-Invariant Smear Feature Extractor
=============================================================
Extracts ~44 scale-, rotation-, and illumination-invariant morphological and
normalized intensity features per smear, plus a 64-bit DCT perceptual hash
(pHash) for near-duplicate-safe cross-validation grouping.
"""

import cv2
import numpy as np
from typing import Dict, Any, List, Optional

from src.segmentation import extract_smear_contours
from src.cell_geometry import calibrate_smear_scale, analyze_cell_geometry
from src.morphology import compute_pallor_ratio


def compute_phash(gray: np.ndarray) -> str:
    """Computes a 64-bit DCT perceptual hash for near-duplicate smear grouping."""
    resized = cv2.resize(gray, (32, 32), interpolation=cv2.INTER_AREA).astype(np.float32)
    dct = cv2.dct(resized)
    low_freq = dct[:8, :8].flatten()
    # Exclude DC component [0] when computing median threshold
    med = float(np.median(low_freq[1:]))
    bits = "".join("1" if v > med else "0" for v in low_freq)
    return f"{int(bits, 2):016x}"


def phash_hamming(h1: str, h2: str) -> int:
    """Hamming distance between two 16-char hex perceptual hashes."""
    return (int(h1, 16) ^ int(h2, 16)).bit_count()


def _safe_stats(vals: List[float], default: float = 0.0) -> Dict[str, float]:
    if not vals:
        return {"mean": default, "std": 0.0, "p10": default, "p50": default, "p90": default}
    arr = np.asarray(vals, dtype=np.float64)
    return {
        "mean": float(np.mean(arr)),
        "std": float(np.std(arr)),
        "p10": float(np.percentile(arr, 10)),
        "p50": float(np.percentile(arr, 50)),
        "p90": float(np.percentile(arr, 90)),
    }


def extract_smear_features_from_contours(
    gray: np.ndarray,
    fov_mask: np.ndarray,
    contours: List[np.ndarray],
    bg_intensity: float,
) -> Optional[Dict[str, float]]:
    """
    Computes the expanded RedTell-style invariant feature dictionary from
    pre-segmented contours. Shared by both training and live inference.
    """
    if len(contours) < 3:
        return None

    cal_info = calibrate_smear_scale(contours)
    scale_um_per_px = cal_info["scale_um_per_px"]

    fov_px = gray[fov_mask > 0]
    bg_thresh = float(np.percentile(fov_px, 60)) if fov_px.size > 0 else bg_intensity * 0.9
    bg_only = fov_px[fov_px >= bg_thresh] if fov_px.size > 0 else np.array([bg_intensity])
    bg_std = float(np.std(bg_only)) if bg_only.size > 0 else 10.0

    morph_counts: Dict[str, int] = {}
    true_rbcs = 0
    sickle_count = 0

    ar_vals, circ_vals, sol_vals = [], [], []
    ecc_vals, conv_vals, ext_vals = [], [], []
    rtip_min_vals, rtip_ratio_vals, conc_depth_vals = [], [], []
    area_vals, diam_vals = [], []
    pallor_vals, stain_vals, int_cv_vals = [], [], []
    hu_vals: List[List[float]] = [[], [], [], []]

    sharp_tip_count = 0
    high_ar_count = 0
    unilateral_conc_count = 0
    microcyte_count = 0
    macrocyte_count = 0

    for c in contours:
        geom = analyze_cell_geometry(c, scale_um_per_px)
        morph = geom["morphology"]
        morph_counts[morph] = morph_counts.get(morph, 0) + 1
        if geom["is_sickle"]:
            sickle_count += 1

        if not (18.0 <= geom["calibrated_area_um2"] <= 130.0):
            continue

        true_rbcs += 1
        bx, by, bw, bh = cv2.boundingRect(c)
        area_px = float(cv2.contourArea(c))
        peri_px = float(cv2.arcLength(c, True))
        hull = cv2.convexHull(c)
        hull_peri = float(cv2.arcLength(hull, True))

        convexity = min(1.0, hull_peri / (peri_px + 1e-6))
        extent = min(1.0, area_px / (float(bw * bh) + 1e-6))

        eccentricity = 0.0
        if len(c) >= 5:
            try:
                (_, _), (ma, MA), _ = cv2.fitEllipse(c)
                if MA > 0 and MA >= ma:
                    eccentricity = float(np.sqrt(max(0.0, 1.0 - (ma / MA) ** 2)))
            except Exception:
                eccentricity = 0.0

        # Log-scaled rotation/scale-invariant Hu moments (1..4)
        moments = cv2.moments(c)
        hu = cv2.HuMoments(moments).flatten()
        for idx_h in range(4):
            val = hu[idx_h]
            hu_vals[idx_h].append(float(-np.sign(val) * np.log10(abs(val) + 1e-12)))

        # Normalized stain intensity & internal texture CV
        roi_mask = np.zeros((bh, bw), dtype=np.uint8)
        cv2.drawContours(roi_mask, [c - [bx, by]], -1, 255, -1)
        roi_gray = gray[by:by + bh, bx:bx + bw]
        mean_c, std_c = cv2.meanStdDev(roi_gray, mask=roi_mask)
        cell_mean = float(mean_c[0, 0])
        cell_std = float(std_c[0, 0])
        rel_stain = (bg_intensity - cell_mean) / (bg_std + 5.0)
        int_cv = cell_std / (cell_mean + 5.0)

        pallor = compute_pallor_ratio(c, gray, (bx, by, bw, bh))

        ar_vals.append(geom["aspect_ratio"])
        circ_vals.append(geom["circularity"])
        sol_vals.append(geom["solidity"])
        ecc_vals.append(eccentricity)
        conv_vals.append(convexity)
        ext_vals.append(extent)
        rtip_min_vals.append(geom["r_tip_min_um"])
        rtip_ratio_vals.append(geom["r_tip_max_um"] / max(0.1, geom["r_tip_min_um"]))
        conc_depth_vals.append(geom["max_concavity_depth_um"])
        area_vals.append(geom["calibrated_area_um2"])
        diam_vals.append(geom["calibrated_diam_um"])
        pallor_vals.append(pallor)
        stain_vals.append(rel_stain)
        int_cv_vals.append(int_cv)

        if geom["r_tip_min_um"] <= 1.1:
            sharp_tip_count += 1
        if geom["aspect_ratio"] >= 1.8:
            high_ar_count += 1
        if geom["concavity_defects"] == 1:
            unilateral_conc_count += 1
        if geom["calibrated_area_um2"] < 28.0:
            microcyte_count += 1
        elif geom["calibrated_area_um2"] > 68.0:
            macrocyte_count += 1

    if true_rbcs == 0:
        return None

    denom = float(max(1, true_rbcs))
    total_cnts = float(max(1, len(contours)))

    s_ar = _safe_stats(ar_vals, 1.15)
    s_circ = _safe_stats(circ_vals, 0.85)
    s_sol = _safe_stats(sol_vals, 0.92)
    s_ecc = _safe_stats(ecc_vals, 0.45)
    s_conv = _safe_stats(conv_vals, 0.95)
    s_ext = _safe_stats(ext_vals, 0.72)
    s_rtip = _safe_stats(rtip_min_vals, 1.5)
    s_rrat = _safe_stats(rtip_ratio_vals, 1.2)
    s_conc = _safe_stats(conc_depth_vals, 0.0)
    s_area = _safe_stats(area_vals, 47.8)
    s_diam = _safe_stats(diam_vals, 7.8)
    s_pall = _safe_stats(pallor_vals, 0.35)
    s_stain = _safe_stats(stain_vals, 3.0)
    s_icv = _safe_stats(int_cv_vals, 0.15)

    rdw_cv = (s_diam["std"] / (s_diam["mean"] + 1e-6)) * 100.0

    return {
        # Original 8 baseline features (exact compatibility)
        "clean_sickling_index_pct": (sickle_count / denom) * 100.0,
        "normal_discocyte_pct": (morph_counts.get("NORMAL_DISCOCYTE", 0) / denom) * 100.0,
        "doublet_pct": (morph_counts.get("DOUBLET_TOUCHING", 0) / denom) * 100.0,
        "elliptocyte_pct": (morph_counts.get("ELLIPTOCYTE", 0) / denom) * 100.0,
        "mean_aspect_ratio": s_ar["mean"],
        "mean_circularity": s_circ["mean"],
        "mean_solidity": s_sol["mean"],
        "median_r_tip_min_um": s_rtip["p50"],
        # Expanded RedTell-style invariant features
        "clump_pct": (morph_counts.get("UNRESOLVED_CLUMP", 0) / total_cnts) * 100.0,
        "debris_pct": (morph_counts.get("DEBRIS_OR_PLATELET", 0) / total_cnts) * 100.0,
        "microcyte_pct": (microcyte_count / denom) * 100.0,
        "macrocyte_pct": (macrocyte_count / denom) * 100.0,
        "sharp_tip_pct": (sharp_tip_count / denom) * 100.0,
        "high_ar_pct": (high_ar_count / denom) * 100.0,
        "unilateral_concave_pct": (unilateral_conc_count / denom) * 100.0,
        "std_aspect_ratio": s_ar["std"],
        "p90_aspect_ratio": s_ar["p90"],
        "std_circularity": s_circ["std"],
        "p10_circularity": s_circ["p10"],
        "std_solidity": s_sol["std"],
        "p10_solidity": s_sol["p10"],
        "mean_eccentricity": s_ecc["mean"],
        "std_eccentricity": s_ecc["std"],
        "p90_eccentricity": s_ecc["p90"],
        "mean_convexity": s_conv["mean"],
        "p10_convexity": s_conv["p10"],
        "mean_extent": s_ext["mean"],
        "std_extent": s_ext["std"],
        "mean_r_tip_min_um": s_rtip["mean"],
        "std_r_tip_min_um": s_rtip["std"],
        "p10_r_tip_min_um": s_rtip["p10"],
        "mean_r_tip_ratio": s_rrat["mean"],
        "p90_r_tip_ratio": s_rrat["p90"],
        "mean_concavity_depth_um": s_conc["mean"],
        "p90_concavity_depth_um": s_conc["p90"],
        "mean_area_um2": s_area["mean"],
        "std_area_um2": s_area["std"],
        "anisocytosis_rdw_cv": rdw_cv,
        "mean_pallor_ratio": s_pall["mean"],
        "std_pallor_ratio": s_pall["std"],
        "mean_rel_stain_contrast": s_stain["mean"],
        "std_rel_stain_contrast": s_stain["std"],
        "mean_cell_intensity_cv": s_icv["mean"],
        "hu_1_mean": float(np.mean(hu_vals[0])) if hu_vals[0] else 0.0,
        "hu_2_mean": float(np.mean(hu_vals[1])) if hu_vals[1] else 0.0,
        "hu_3_mean": float(np.mean(hu_vals[2])) if hu_vals[2] else 0.0,
        "hu_4_mean": float(np.mean(hu_vals[3])) if hu_vals[3] else 0.0,
    }


def extract_smear_features(img_bgr: np.ndarray) -> Optional[Dict[str, Any]]:
    """End-to-end feature extraction from a BGR smear image."""
    seg = extract_smear_contours(img_bgr, max_dim=1400, min_area=80, max_area=50000, min_stain_contrast=12.0)
    feats = extract_smear_features_from_contours(
        gray=seg["gray"],
        fov_mask=seg["fov_mask"],
        contours=seg["contours"],
        bg_intensity=seg["bg_intensity"],
    )
    if feats is None:
        return None
    feats["phash"] = compute_phash(seg["gray"])
    return feats
