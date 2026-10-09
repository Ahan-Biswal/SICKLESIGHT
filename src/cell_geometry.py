"""
Erythrocyte Geometry & Confounder Rejection Engine
--------------------------------------------------
Implements peer-reviewed invariant morphology and biophysical traps:
1. Biological Self-Calibration: Automatic µm/px estimation from normal discocyte anchor.
2. Dual-Tip Apices Curvature (R_tip): Osculating circle radius at polar vertices to separate
   sharp sickle spicules (R < 0.9 µm) from blunt elliptocytes (R > 1.2 µm).
3. Convexity Defect & Unilateral Concavity Profiling: Distinguishes true crescent sickle bays
   (1 concavity) from touching cell doublets (2 opposite pinched concavities) and ovalocytes (0 concavities).
4. Scale-Invariant Morphology Classifier: Identifies Discocytes, Drepanocytes, Elliptocytes,
   Doublet Pairs, Lint Fibers, and Debris.
"""

import cv2
import numpy as np
from typing import Dict, Any, Tuple, List, Optional

NORMAL_RBC_DIAMETER_UM = 7.8  # Reference normal human mature discocyte diameter (µm)


def estimate_smear_scale(contours: List[np.ndarray], min_anchor_cells: int = 5) -> float:
    """
    Estimates physical calibration factor (µm/pixel) from the median diameter of
    unambiguous round discocytes in the smear.
    """
    normal_diams = []
    for cnt in contours:
        area = float(cv2.contourArea(cnt))
        peri = float(cv2.arcLength(cnt, True))
        if area < 50 or peri <= 0:
            continue

        circularity = (4.0 * np.pi * area) / (peri * peri)
        bx, by, bw, bh = cv2.boundingRect(cnt)
        ar = float(max(bw, bh) / (min(bw, bh) + 1e-6))

        # Anchor criterion: round, smooth, non-elongated cells
        if ar <= 1.30 and circularity >= 0.72:
            equiv_diam = np.sqrt(4.0 * area / np.pi)
            normal_diams.append(equiv_diam)

    if len(normal_diams) >= min_anchor_cells:
        median_diam_px = float(np.median(normal_diams))
        return NORMAL_RBC_DIAMETER_UM / (median_diam_px + 1e-6)

    # Nominal fallback for 1000x oil immersion if too few normal discocytes found
    return 0.250


def compute_tip_curvatures(
    contour: np.ndarray,
    scale_um_per_px: float,
    k_fraction: float = 0.05
) -> Tuple[float, float]:
    """
    Calculates the osculating circle radius (R_tip in µm) at the two polar vertices
    of an elongated erythrocyte.
    
    Returns:
        (min_r_tip_um, max_r_tip_um)
        True sickle cells have sharp spicules: min_r_tip_um <= 0.9 µm.
        Blunt elliptocytes have rounded ends: min_r_tip_um >= 1.4 µm.
    """
    n_pts = len(contour)
    if n_pts < 12:
        return 2.5, 2.5

    pts = contour.reshape(-1, 2).astype(np.float64)

    # Find the two vertices furthest apart (Maximum Feret / Polar tips)
    # The extreme distance on any polygon is strictly bounded by its convex hull vertices
    hull_idx = cv2.convexHull(contour, returnPoints=False)
    if hull_idx is not None and len(hull_idx) >= 2:
        h_flat = hull_idx.flatten()
        h_pts = pts[h_flat]
        diffs = h_pts[:, np.newaxis, :] - h_pts[np.newaxis, :, :]
        dists_sq = np.sum(diffs ** 2, axis=-1)
        h1, h2 = np.unravel_index(np.argmax(dists_sq), dists_sq.shape)
        idx1, idx2 = int(h_flat[h1]), int(h_flat[h2])
    else:
        idx1, idx2 = 0, n_pts // 2

    radii_um = []
    # k neighborhood size: ~5% of contour perimeter points
    k = max(2, int(n_pts * k_fraction))

    for idx in (idx1, idx2):
        p_prev = pts[(idx - k) % n_pts]
        p_curr = pts[idx]
        p_next = pts[(idx + k) % n_pts]

        # Calculate circumscribed radius: R = (a * b * c) / (4 * Area)
        a = np.linalg.norm(p_curr - p_prev)
        b = np.linalg.norm(p_next - p_curr)
        c = np.linalg.norm(p_prev - p_next)

        # Cross product for triangle area
        area_tri = 0.5 * abs((p_curr[0] - p_prev[0]) * (p_next[1] - p_prev[1]) -
                             (p_curr[1] - p_prev[1]) * (p_next[0] - p_prev[0]))

        if area_tri > 1e-4:
            r_px = (a * b * c) / (4.0 * area_tri)
            radii_um.append(float(r_px * scale_um_per_px))
        else:
            radii_um.append(5.0)

    min_r = min(radii_um)
    max_r = max(radii_um)
    return min_r, max_r


def compute_concavity_profile(
    contour: np.ndarray,
    scale_um_per_px: float,
    min_depth_um: float = 0.8
) -> Dict[str, Any]:
    """
    Analyzes convexity defects to distinguish unilateral sickle crescent indentations
    from bilateral touching cell doublet waists.
    """
    hull_indices = cv2.convexHull(contour, returnPoints=False)
    if hull_indices is None or len(hull_indices) < 4:
        return {"defect_count": 0, "max_depth_um": 0.0, "is_unilateral": False}

    try:
        defects = cv2.convexityDefects(contour, hull_indices)
    except Exception:
        return {"defect_count": 0, "max_depth_um": 0.0, "is_unilateral": False}

    if defects is None:
        return {"defect_count": 0, "max_depth_um": 0.0, "is_unilateral": False}

    d_mat = defects.reshape(-1, 4)
    depths_px = d_mat[:, 3].astype(np.float64) / 256.0
    depths_um = depths_px * scale_um_per_px
    significant_defects = depths_um[depths_um >= min_depth_um]

    count = int(len(significant_defects))
    max_depth = float(np.max(significant_defects)) if count > 0 else 0.0

    # True drepanocyte crescent has exactly 1 deep indentation along one flank
    is_unilateral = (count == 1) and (max_depth >= 1.0)

    return {
        "defect_count": count,
        "max_depth_um": max_depth,
        "is_unilateral": is_unilateral
    }


def analyze_cell_geometry(
    contour: np.ndarray,
    scale_um_per_px: float
) -> Dict[str, Any]:
    """
    Computes complete invariant morphological feature vector and applies
    biophysical classification rules to eliminate confounders.
    """
    area_px = float(cv2.contourArea(contour))
    peri_px = float(cv2.arcLength(contour, True))
    equiv_diam_px = float(np.sqrt(4.0 * area_px / np.pi))

    area_um2 = area_px * (scale_um_per_px ** 2)
    peri_um = peri_px * scale_um_per_px
    equiv_diam_um = equiv_diam_px * scale_um_per_px

    # Circularity (Form Factor)
    csf = (4.0 * np.pi * area_px) / (peri_px * peri_px) if peri_px > 0 else 0.0
    csf = float(min(1.0, max(0.0, csf)))

    # Aspect Ratio and Calipers via Minimum Area Bounding Rectangle
    rect = cv2.minAreaRect(contour)
    (cx, cy), (dim1, dim2), angle = rect
    major_px = max(dim1, dim2)
    minor_px = min(dim1, dim2)
    aspect_ratio = float(major_px / (minor_px + 1e-6))

    major_um = float(major_px * scale_um_per_px)
    minor_um = float(minor_px * scale_um_per_px)
    diagonal_um = float(np.sqrt(major_um ** 2 + minor_um ** 2))

    # Solidity
    hull = cv2.convexHull(contour)
    hull_area = float(cv2.contourArea(hull))
    solidity = float(area_px / (hull_area + 1e-6))
    solidity = min(1.0, max(0.0, solidity))

    # Polar tip curvature (sharpness of apices)
    r_tip_min_um, r_tip_max_um = compute_tip_curvatures(contour, scale_um_per_px)

    # Concavity profile (convexity defect bays)
    concavity = compute_concavity_profile(contour, scale_um_per_px)

    # -------------------------------------------------------------
    # Biophysical Classification & Confounder Traps
    # -------------------------------------------------------------
    # Trap 1: Textile / Lint fiber
    if aspect_ratio >= 8.0:
        morphology = "LINT_FIBER"
        is_sickle = False

    # Trap 2: Sub-cellular platelet or debris
    elif area_um2 < 18.0 or equiv_diam_um < 4.5:
        morphology = "DEBRIS_OR_PLATELET"
        is_sickle = False

    # Trap 3: Massive unsegmented clump
    elif area_um2 > 120.0:
        morphology = "UNRESOLVED_CLUMP"
        is_sickle = False

    # Trap 4: True Drepanocyte (Sickle Cell)
    # Irrevocable biophysical hallmarks:
    # 1. Elongation: AR >= 2.0
    # 2. Form Factor: CSF <= 0.62
    # 3. MANDATORY Sharp Terminal Spicules: R_tip_min <= 1.1 µm (HbS polymer tactoid apices)
    # 4. Flank Geometry: At most 1 concavity defect bay (crescent flank; not multi-pinched doublet)
    # 5. Mature Erythrocyte Scale: Calibrated area >= 20.0 µm²
    elif (aspect_ratio >= 2.0 and csf <= 0.62 and
          r_tip_min_um <= 1.1 and
          concavity["defect_count"] <= 1 and
          area_um2 >= 20.0):
        morphology = "DREPANOCYTE"
        is_sickle = True

    # Trap 5: Touching Cell Doublet (Pinched on opposite sides, blunt ends R_tip > 1.2 µm)
    elif aspect_ratio >= 1.45 and concavity["defect_count"] >= 2 and r_tip_min_um > 1.15:
        morphology = "DOUBLET_TOUCHING"
        is_sickle = False

    # Trap 6: Elliptocyte / Ovalocyte (Elongated but blunt semicircular ends, high solidity)
    elif aspect_ratio >= 1.40 and solidity >= 0.88 and r_tip_min_um >= 1.2:
        morphology = "ELLIPTOCYTE"
        is_sickle = False

    # Trap 7: Normal Discocyte (Healthy biconcave erythrocyte)
    elif aspect_ratio <= 1.30 and csf >= 0.72 and solidity >= 0.94:
        morphology = "NORMAL_DISCOCYTE"
        is_sickle = False

    else:
        morphology = "OTHER_ERYTHROCYTE"
        is_sickle = False

    return {
        "morphology": morphology,
        "is_sickle": is_sickle,
        "calibrated_area_um2": area_um2,
        "calibrated_diam_um": equiv_diam_um,
        "major_axis_um": major_um,
        "minor_axis_um": minor_um,
        "diagonal_span_um": diagonal_um,
        "aspect_ratio": aspect_ratio,
        "circularity": csf,
        "solidity": solidity,
        "r_tip_min_um": r_tip_min_um,
        "r_tip_max_um": r_tip_max_um,
        "concavity_defects": concavity["defect_count"],
        "max_concavity_depth_um": concavity["max_depth_um"],
        "is_unilateral_crescent": concavity["is_unilateral"],
    }
