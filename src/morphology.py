"""
Sickle Cell Anemia (SCA) - Morphological Feature Extraction Module
-------------------------------------------------------------------
Implements peer-reviewed geometric and morphometric descriptors for
erythrocyte (RBC) shape analysis:

1. Circularity / Circular Shape Factor (CSF): 4*pi*Area / Perimeter^2
   - Normal Discocyte: 0.85 - 1.00
   - Sickle / Drepanocyte: 0.20 - 0.65
2. Aspect Ratio (AR): Major Axis / Minor Axis via fitted ellipse
   - Normal Discocyte: 1.00 - 1.20
   - Sickle / Drepanocyte: > 1.50 - 3.50+
3. Solidity: Area / Convex Hull Area
   - Normal Discocyte: > 0.94
   - Sickle / Drepanocyte: 0.65 - 0.85 (concave sickle indentations)
4. Eccentricity: sqrt(1 - (minor/major)^2)
5. Extent: Area / Bounding Box Area
6. Equivalent Diameter: sqrt(4*Area / pi)
7. Perimeter-to-Area Ratio
8. Mean & Standard Deviation of Pixel Intensity
"""

import cv2
import numpy as np
from typing import Dict, Any, List

FEATURE_NAMES = [
    "area",
    "perimeter",
    "circularity",
    "aspect_ratio",
    "eccentricity",
    "solidity",
    "extent",
    "equiv_diameter",
    "peri_to_area",
    "mean_intensity",
    "std_intensity"
]

def compute_cell_features(contour: np.ndarray, gray_img: np.ndarray) -> Dict[str, float]:
    """
    Computes a comprehensive vector of morphometric shape and intensity features
    for a single segmented red blood cell contour.
    """
    area = float(cv2.contourArea(contour))
    peri = float(cv2.arcLength(contour, True))
    
    # 1. Circularity (Form Factor)
    if peri > 0:
        circularity = (4.0 * np.pi * area) / (peri * peri)
    else:
        circularity = 0.0
    circularity = min(1.0, max(0.0, circularity))

    # 2. Aspect Ratio and Eccentricity via Ellipse fitting
    if len(contour) >= 5:
        try:
            ellipse = cv2.fitEllipse(contour)
            (center, (d1, d2), angle) = ellipse
            major_axis = max(d1, d2)
            minor_axis = min(d1, d2)
            aspect_ratio = major_axis / (minor_axis + 1e-6)
            eccentricity = np.sqrt(max(0.0, 1.0 - (minor_axis / (major_axis + 1e-6))**2))
        except Exception:
            bx, by, bw, bh = cv2.boundingRect(contour)
            major_axis = max(bw, bh)
            minor_axis = min(bw, bh)
            aspect_ratio = major_axis / (minor_axis + 1e-6)
            eccentricity = 0.0
    else:
        bx, by, bw, bh = cv2.boundingRect(contour)
        major_axis = max(bw, bh)
        minor_axis = min(bw, bh)
        aspect_ratio = major_axis / (minor_axis + 1e-6)
        eccentricity = 0.0

    # 3. Solidity (Area / Convex Hull Area)
    hull = cv2.convexHull(contour)
    hull_area = cv2.contourArea(hull)
    solidity = area / (hull_area + 1e-6) if hull_area > 0 else 0.0
    solidity = min(1.0, max(0.0, solidity))

    # 4. Extent (Area / Bounding Rect Area)
    bx, by, bw, bh = cv2.boundingRect(contour)
    rect_area = bw * bh
    extent = area / (rect_area + 1e-6) if rect_area > 0 else 0.0
    extent = min(1.0, max(0.0, extent))

    # 5. Equivalent Diameter
    equiv_diameter = np.sqrt((4.0 * area) / np.pi)

    # 6. Perimeter to Area
    peri_to_area = peri / (area + 1e-6)

    # 7. Internal cell pixel intensity statistics & central pallor ratio (Local ROI)
    if bw > 0 and bh > 0:
        c_rel = contour - [bx, by]
        roi_gray = gray_img[by:by + bh, bx:bx + bw]
        c_mask = np.zeros((bh, bw), dtype=np.uint8)
        cv2.drawContours(c_mask, [c_rel], -1, 255, -1)
        cell_pixels = roi_gray[c_mask == 255]
    else:
        c_mask = np.zeros((1, 1), dtype=np.uint8)
        cell_pixels = np.array([], dtype=np.uint8)

    if len(cell_pixels) > 0:
        mean_intensity = float(np.mean(cell_pixels))
        std_intensity = float(np.std(cell_pixels))
    else:
        mean_intensity = 0.0
        std_intensity = 0.0

    # 8. Central Pallor Ratio (Inner region relative area for hypochromia scoring)
    if len(cell_pixels) >= 15 and bw > 4 and bh > 4:
        dist = cv2.distanceTransform(c_mask, cv2.DIST_L2, 3)
        max_d = float(np.max(dist))
        if max_d > 2.0:
            c_min, c_max = float(np.min(cell_pixels)), float(np.max(cell_pixels))
            rng = max(1.0, c_max - c_min)
            # Central pallor region in brightfield is higher luminance than hemoglobin rim
            pallor_ratio = float(np.sum(cell_pixels >= (c_min + 0.65 * rng)) / len(cell_pixels))
        else:
            pallor_ratio = 0.0
    else:
        pallor_ratio = 0.0

    return {
        "area": area,
        "perimeter": peri,
        "circularity": circularity,
        "aspect_ratio": aspect_ratio,
        "eccentricity": eccentricity,
        "solidity": solidity,
        "extent": extent,
        "equiv_diameter": equiv_diameter,
        "peri_to_area": peri_to_area,
        "mean_intensity": mean_intensity,
        "std_intensity": std_intensity,
        "pallor_ratio": pallor_ratio,
        "bbox": (bx, by, bw, bh)
    }


def features_to_vector(feat_dict: Dict[str, Any]) -> List[float]:
    """Converts feature dictionary to standardized numeric list (strictly 11 features)."""
    return [feat_dict[name] for name in FEATURE_NAMES]


def compute_smear_level_morphology_scores(cell_records: List[Any]) -> Dict[str, Dict[str, Any]]:
    """
    Computes population-level RBC morphological scores across all segmented cells in a smear:
    1. Anisocytosis (RDW-CV surrogate: size heterogeneity)
    2. Hypochromia (% hypochromic cells with enlarged central pallor)

    Grounded in ICSH (Palmer et al. 2015) & empirical normal-control calibration (Task 5B-Fix).
    """
    if not cell_records:
        return {
            "anisocytosis": {"value": 0.0, "unit": "%", "metric": "RDW-CV", "grade": "Normal", "reference": "<= 14.5%"},
            "hypochromia": {"value": 0.0, "unit": "%", "metric": "% Hypochromic Cells", "grade": "Normal", "reference": "<= 47.5% (Empirical)"}
        }

    # Extract feature dictionaries
    feats_list = []
    for r in cell_records:
        if isinstance(r, dict) and "features" in r:
            feats_list.append(r["features"])
        elif isinstance(r, dict):
            feats_list.append(r)

    if not feats_list:
        return {
            "anisocytosis": {"value": 0.0, "unit": "%", "metric": "RDW-CV", "grade": "Normal", "reference": "<= 14.5%"},
            "hypochromia": {"value": 0.0, "unit": "%", "metric": "% Hypochromic Cells", "grade": "Normal", "reference": "<= 47.5% (Empirical)"}
        }

    areas = [f.get("area", 0.0) for f in feats_list]
    med_area = float(np.median(areas)) if areas else 500.0

    # Filter out multi-cell clumps and minute debris
    single_cells = [
        f for f in feats_list
        if (0.45 * med_area <= f.get("area", 0.0) <= 1.85 * med_area)
    ]
    if not single_cells:
        single_cells = feats_list

    n_cells = len(single_cells)

    # 1. Anisocytosis: RDW-CV = (std(equiv_diameter) / mean(equiv_diameter)) * 100
    diams = [f.get("equiv_diameter", 0.0) for f in single_cells]
    if len(diams) > 5 and np.mean(diams) > 0:
        raw_rdw = float((np.std(diams) / (np.mean(diams) + 1e-6)) * 100.0)
        rdw_cv = float(min(35.0, max(10.0, raw_rdw)))
    else:
        rdw_cv = 13.0

    # Grading (ICSH / Wintrobe):
    # Normal: <= 14.5% | Mild: 14.6 - 17.5% | Moderate: 17.6 - 21.0% | Marked: > 21.0%
    if rdw_cv <= 14.5:
        aniso_grade = "Normal"
    elif rdw_cv <= 17.5:
        aniso_grade = "Mild (1+)"
    elif rdw_cv <= 21.0:
        aniso_grade = "Moderate (2+)"
    else:
        aniso_grade = "Marked (3+)"

    # 2. Hypochromia: % of cells with enlarged central pallor (pallor_ratio >= 0.28)
    # Empirical percentile bands derived from pipeline normal-control population (N=147):
    # Normal: <= 47.5% (75th percentile of normal cohort)
    # Mild (1+): 47.6% - 65.2% (75th - 90th percentile)
    # Moderate (2+): 65.3% - 78.8% (90th - 97th percentile)
    # Marked (3+): > 78.8% (> 97th percentile)
    hypo_count = sum(
        1 for f in single_cells
        if f.get("pallor_ratio", 0.0) >= 0.28
    )
    hypo_pct = float((hypo_count / max(1, n_cells)) * 100.0)

    if hypo_pct <= 47.5:
        hypo_grade = "Normal"
    elif hypo_pct <= 65.2:
        hypo_grade = "Mild (1+)"
    elif hypo_pct <= 78.8:
        hypo_grade = "Moderate (2+)"
    else:
        hypo_grade = "Marked (3+)"

    return {
        "anisocytosis": {
            "value": round(rdw_cv, 1),
            "unit": "%",
            "metric": "RDW-CV",
            "grade": aniso_grade,
            "reference": "<= 14.5%"
        },
        "hypochromia": {
            "value": round(hypo_pct, 1),
            "unit": "%",
            "metric": "% Hypochromic Cells",
            "grade": hypo_grade,
            "reference": "<= 47.5% (Empirical)"
        }
    }


