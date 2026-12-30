"""
Sickle Cell Anemia (SCA) - Image Segmentation & Preprocessing Module (Production Robust)
----------------------------------------------------------------------------------------
Implements:
1. Field-of-View (FOV) circular microscope aperture detection & border suppression.
2. Median filtering for edge-preserving noise reduction.
3. Localized Adaptive Thresholding constrained strictly within the illuminated FOV.
4. Distance-Transform + Marker-Controlled Watershed cell clump splitting
   (peer-reviewed biomedical literature standard).
"""

import cv2
import numpy as np
from typing import Tuple, List, Dict, Any

DEFAULT_PROCESSING_SIZE = (1024, 1024)
DEFAULT_MAX_DIM = 1400

def detect_eyepiece_circle(gray: np.ndarray) -> Tuple[float, float, float] | None:
    """
    Detects a circular microscope eyepiece aperture in a grayscale image using:
    1. Smart corner guard (>= 2 dark outer corners of size min(w, h) // 18 with median < 110)
       plus bright central field guard (middle-third median >= 120) so full-frame digital
       smears are never mistakenly masked.
    2. 9x9 Gaussian blur + Otsu thresholding to isolate the illuminated field disk.
    3. Largest external contour covering 12%..85% of frame area.
    4. Minimum enclosing circle fit -> (cx, cy, r).
    """
    h, w = gray.shape[:2]
    cs = max(8, min(w, h) // 18)
    corners = (
        gray[0:cs, 0:cs],
        gray[0:cs, w - cs : w],
        gray[h - cs : h, 0:cs],
        gray[h - cs : h, w - cs : w],
    )
    dark_corners = sum(1 for c in corners if float(np.median(c)) < 110.0)
    center_med = float(np.median(gray[h // 3 : (2 * h) // 3, w // 3 : (2 * w) // 3]))
    if dark_corners < 2 or center_med < 120.0:
        return None

    blur = cv2.GaussianBlur(gray, (9, 9), 0)
    _, mask = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cnts:
        return None

    best = max(cnts, key=cv2.contourArea)
    area_frac = float(cv2.contourArea(best)) / float(w * h)
    if not (0.12 <= area_frac <= 0.85):
        return None

    (cx, cy), r = cv2.minEnclosingCircle(best)
    return (float(cx), float(cy), float(r))


def detect_field_of_view(img: np.ndarray, threshold_val: int = 30, inset_ratio: float = 0.88) -> np.ndarray:
    """
    Detects the circular microscope field of view (FOV) to suppress dark
    aperture borders, vignettes, lens distortion, and peripheral artifacts.
    When a circular eyepiece aperture is detected, applies a fitted circular mask
    shrunk inward by inset_ratio (default 0.88 = 12% safety margin from the bezel)
    to eliminate rim-distorted false positives while preserving ~57% more valid
    interior area than an inscribed square crop.
    Returns a binary mask (uint8, 0 or 255) of the valid smear area.
    """
    if len(img.shape) == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    else:
        gray = img.copy()

    h, w = gray.shape[:2]
    eyepiece = detect_eyepiece_circle(gray)
    if eyepiece is not None:
        cx, cy, r = eyepiece
        r_in = max(32, int(round(r * inset_ratio)))
        clean_fov = np.zeros((h, w), dtype=np.uint8)
        cv2.circle(clean_fov, (int(round(cx)), int(round(cy))), r_in, 255, -1)
        return clean_fov

    # Fallback for full-frame or non-circular dark-bordered smears
    if float(np.percentile(gray, 15)) < 85.0 and float(np.percentile(gray, 85)) > 140.0:
        otsu_thresh, _ = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        eff_thresh = max(threshold_val, int(otsu_thresh * 0.85))
        _, fov_raw = cv2.threshold(gray, eff_thresh, 255, cv2.THRESH_BINARY)
    else:
        _, fov_raw = cv2.threshold(gray, threshold_val, 255, cv2.THRESH_BINARY)

    # Morphological closure to bridge interior cells
    kernel_large = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))
    fov_mask = cv2.morphologyEx(fov_raw, cv2.MORPH_CLOSE, kernel_large, iterations=2)
    fov_mask = cv2.morphologyEx(fov_mask, cv2.MORPH_OPEN, kernel_large, iterations=1)

    # Keep largest contour (the microscope field)
    cnts, _ = cv2.findContours(fov_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if cnts:
        largest_c = max(cnts, key=cv2.contourArea)
        clean_fov = np.zeros_like(gray, dtype=np.uint8)
        cv2.drawContours(clean_fov, [largest_c], -1, 255, -1)
        # Erode margin so no edge contour touches the dark border
        kernel_erode = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))
        clean_fov = cv2.erode(clean_fov, kernel_erode, iterations=1)
        return clean_fov

    return fov_raw


def fill_cell_holes(binary_mask: np.ndarray, max_hole_area: int = 1500) -> np.ndarray:
    """
    Morphological hole-filling to heal internal central pallor cavities of biconcave RBCs.
    Grounded in Nurçin & Imanov (2021) selective hole filling methodology.
    """
    h, w = binary_mask.shape[:2]
    flood = binary_mask.copy()
    pad_mask = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(flood, pad_mask, (0, 0), 255)
    holes = cv2.bitwise_not(flood)
    cnts, _ = cv2.findContours(holes, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = binary_mask.copy()
    for c in cnts:
        if cv2.contourArea(c) <= max_hole_area:
            cv2.drawContours(filled, [c], -1, 255, -1)
    return filled


def _split_touching_contour(
    c: np.ndarray,
    median_single_area: float,
    min_area: int,
    max_area: int,
) -> List[np.ndarray]:
    """
    Splits touching/overlapping RBC clumps using Distance-Transform + Marker-Controlled
    Watershed on a local ROI. Single cells (1 distance peak) are returned untouched.
    """
    area = float(cv2.contourArea(c))
    if median_single_area <= 0 or area < 1.45 * median_single_area:
        return [c]

    bx, by, bw, bh = cv2.boundingRect(c)
    pad = 4
    rw, rh = bw + 2 * pad, bh + 2 * pad
    roi_mask = np.zeros((rh, rw), dtype=np.uint8)
    cv2.drawContours(roi_mask, [c - [bx - pad, by - pad]], -1, 255, -1)

    dist = cv2.distanceTransform(roi_mask, cv2.DIST_L2, 5)
    max_d = float(dist.max())
    if max_d < 4.5:
        return [c]

    single_diam = np.sqrt(4.0 * median_single_area / np.pi)
    k_size = max(7, int(0.65 * single_diam) | 1)
    k_nms = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k_size, k_size))
    local_max = (dist == cv2.dilate(dist, k_nms)) & (dist >= 0.45 * max_d) & (dist >= 4.0)

    num_peaks, peak_labels = cv2.connectedComponents(local_max.astype(np.uint8))
    if num_peaks - 1 < 2:
        return [c]

    # Build watershed markers: background = 1, peaks = 2..K+1, unknown = 0
    sure_bg = cv2.dilate(roi_mask, np.ones((3, 3), np.uint8), iterations=1)
    markers = np.zeros((rh, rw), dtype=np.int32)
    markers[sure_bg == 0] = 1
    markers[peak_labels > 0] = peak_labels[peak_labels > 0] + 1

    # Watershed on inverted distance transform (smooth, stain-independent relief)
    norm_dist = cv2.normalize(dist, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
    inv_relief = 255 - norm_dist
    relief_bgr = cv2.cvtColor(inv_relief, cv2.COLOR_GRAY2BGR)
    cv2.watershed(relief_bgr, markers)

    split_cnts: List[np.ndarray] = []
    for label_id in range(2, num_peaks + 1):
        comp_mask = ((markers == label_id) & (roi_mask > 0)).astype(np.uint8) * 255
        sub_cnts, _ = cv2.findContours(comp_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for sc in sub_cnts:
            sc_area = cv2.contourArea(sc)
            if min_area <= sc_area <= max_area:
                sc_shifted = sc + [bx - pad, by - pad]
                split_cnts.append(sc_shifted)

    return split_cnts if len(split_cnts) >= 2 else [c]


def extract_smear_contours(
    img: np.ndarray,
    max_dim: int = DEFAULT_MAX_DIM,
    min_area: int = 80,
    max_area: int = 50000,
    min_stain_contrast: float = 12.0,
) -> Dict[str, Any]:
    """
    Single shared segmentation pipeline used identically in training feature
    extraction and production inference to eliminate train-serve skew.

    Uses a wide-window adaptive threshold (blockSize=121, C=8) so large 1000x
    erythrocytes do not fragment into open membrane rings while suppressing
    sub-cellular background grain.
    """
    h, w = img.shape[:2]
    proc_img = img
    if max_dim > 0 and max(h, w) > max_dim:
        scale = max_dim / max(h, w)
        proc_img = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        h, w = proc_img.shape[:2]

    gray = cv2.cvtColor(proc_img, cv2.COLOR_BGR2GRAY) if proc_img.ndim == 3 else proc_img.copy()
    fov = detect_field_of_view(gray)
    k_fov = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    fov = cv2.erode(fov, k_fov, iterations=1)
    blurred = cv2.medianBlur(gray, 5)

    thresh = cv2.adaptiveThreshold(
        blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 121, 8
    )
    thresh = cv2.bitwise_and(thresh, thresh, mask=fov)
    thresh = fill_cell_holes(thresh, max_hole_area=12000)

    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, k3, iterations=1)

    cnts, hier = cv2.findContours(thresh, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_SIMPLE)
    fov_pixels = gray[fov > 0]
    bg_intensity = float(np.percentile(fov_pixels, 95)) if fov_pixels.size > 0 else 230.0
    mean_brightness = float(np.mean(fov_pixels)) if fov_pixels.size > 0 else float(np.mean(gray))

    valid_cnts: List[np.ndarray] = []
    stain_contrasts: List[float] = []
    for i, c in enumerate(cnts):
        # RETR_CCOMP sets parent == -1 for all foreground objects (including cells inside an outer vignette ring)
        if hier is not None and hier[0, i, 3] != -1:
            continue
        area = cv2.contourArea(c)
        if area < min_area or area > max_area:
            continue
        bx, by, bw, bh = cv2.boundingRect(c)
        if bx <= 2 or by <= 2 or (bx + bw) >= (w - 2) or (by + bh) >= (h - 2):
            continue

        # Local ROI mask avoids allocating a full-frame canvas per contour
        roi_mask = np.zeros((bh, bw), dtype=np.uint8)
        cv2.drawContours(roi_mask, [c - [bx, by]], -1, 255, -1)
        mean_c = cv2.mean(gray[by:by + bh, bx:bx + bw], mask=roi_mask)[0]
        contrast = bg_intensity - mean_c
        if contrast < min_stain_contrast:
            continue
        valid_cnts.append(c)
        stain_contrasts.append(float(contrast))

    mean_stain_contrast = float(np.mean(stain_contrasts)) if stain_contrasts else 0.0

    # 5. Split touching/overlapping RBC clumps via Distance-Transform + Watershed
    if len(valid_cnts) >= 5:
        areas = np.array([cv2.contourArea(c) for c in valid_cnts], dtype=np.float64)
        # Use 40th percentile as single-cell anchor so heavy clumping doesn't inflate median_single_area
        single_area_est = float(np.percentile(areas, 40))
        refined_cnts: List[np.ndarray] = []
        for c in valid_cnts:
            refined_cnts.extend(_split_touching_contour(c, single_area_est, min_area=min_area, max_area=max_area))
        valid_cnts = refined_cnts

    return {
        "image": proc_img,
        "gray": gray,
        "fov_mask": fov,
        "contours": valid_cnts,
        "bg_intensity": bg_intensity,
        "mean_brightness": mean_brightness,
        "mean_stain_contrast": mean_stain_contrast,
    }


def validate_smear_field(
    gray: np.ndarray,
    fov_mask: np.ndarray,
    contours: List[np.ndarray],
) -> Tuple[bool, str]:
    """
    Validate that the segmented field represents a peripheral blood smear monolayer
    rather than out-of-distribution uploads (e.g., notebook pages, handwritten notes,
    printed documents, UI boxes, or blank backgrounds).
    """
    if len(contours) == 0:
        return (
            False,
            "No red blood cells detected in smear field. Ensure image contains a valid microscopic monolayer.",
        )

    if len(contours) < 8:
        return (
            False,
            "Uploaded image does not contain enough red blood cell structures for analysis. Please upload a valid microscopic blood smear.",
        )

    h, w = gray.shape[:2]
    fov_inner = cv2.erode(fov_mask, np.ones((25, 25), np.uint8), iterations=2)
    if not np.any(fov_inner):
        fov_inner = fov_mask

    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 35, 110)
    edges[fov_inner == 0] = 0
    min_len = max(40, int(0.18 * min(h, w)))
    lines = cv2.HoughLinesP(
        edges,
        1,
        np.pi / 180,
        threshold=85,
        minLineLength=min_len,
        maxLineGap=12,
    )
    if lines is not None and len(lines) >= 12:
        return (
            False,
            "Uploaded image appears to contain straight document or notebook lines rather than a microscopic blood smear. Please upload a valid blood smear photograph.",
        )

    rect_ratios: List[float] = []
    circ_list: List[float] = []
    sol_list: List[float] = []
    round_rbc_count = 0
    for c in contours:
        area = cv2.contourArea(c)
        peri = cv2.arcLength(c, True)
        hull = cv2.convexHull(c)
        hull_area = cv2.contourArea(hull)
        solidity = (area / hull_area) if hull_area > 0 else 0.0
        circularity = (4.0 * np.pi * area / (peri * peri)) if peri > 0 else 0.0
        sol_list.append(solidity)
        circ_list.append(circularity)
        if circularity >= 0.70 and solidity >= 0.92:
            round_rbc_count += 1
        (_, _), (rw, rh), _ = cv2.minAreaRect(c)
        if rw * rh > 0:
            rect_ratios.append(area / (rw * rh))
    if rect_ratios and float(np.median(rect_ratios)) >= 0.88:
        return (
            False,
            "Detected geometric shapes inconsistent with a microscopic blood smear. Please upload a valid peripheral blood smear.",
        )

    fg_mask = np.zeros_like(gray)
    cv2.drawContours(fg_mask, contours, -1, 255, -1)
    fg_pixels = gray[fg_mask > 0]
    fov_px = max(int(np.count_nonzero(fov_mask)), 1)
    coverage = float(fg_pixels.size) / float(fov_px)
    fg_std = float(np.std(fg_pixels)) if fg_pixels.size > 0 else 0.0
    median_circ = float(np.median(circ_list)) if circ_list else 0.0
    median_sol = float(np.median(sol_list)) if sol_list else 0.0
    is_valid_sparse_smear = (
        (coverage >= 0.004)
        and (len(contours) >= 10)
        and ((median_circ >= 0.70 and median_sol >= 0.93) or round_rbc_count >= 14)
    )
    if not is_valid_sparse_smear and (coverage < 0.018 or (coverage < 0.035 and fg_std > 62.0)):
        return (
            False,
            "Uploaded image does not resemble a valid stained blood smear monolayer. Please upload a clear microscopic blood smear photograph.",
        )

    return True, ""


def segment_red_blood_cells(
    img: np.ndarray,
    min_area: int = 100,
    max_area: int = 12000,
    use_watershed: bool = True
) -> Tuple[List[np.ndarray], np.ndarray, np.ndarray]:
    """
    Segments individual erythrocytes (RBCs) from a blood smear image.
    Uses FOV detection + CLAHE + Dual Thresholding (Adaptive + Otsu) +
    Morphological Hole-Filling (Central Pallor healing) +
    Regional Peak Distance-Transform Watershed clump splitting.

    Returns:
        valid_contours: List of OpenCV contours representing segmented RBCs.
        cell_mask: Binary mask of all segmented cells.
        fov_mask: Field-of-view mask.
    """
    h, w = img.shape[:2]
    if len(img.shape) == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        img_bgr = img
    else:
        gray = img.copy()
        img_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)

    # 1. Field-of-view masking
    fov_mask = detect_field_of_view(img)

    # 2. CLAHE Illumination & Contrast Equalization (Clinical microscopy standard)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    clahe_gray = clahe.apply(gray)
    enhanced_gray = cv2.addWeighted(clahe_gray, 0.70, gray, 0.30, 0)

    # 3. Median blur (edge-preserving, eliminates smear speckles)
    blurred = cv2.medianBlur(enhanced_gray, 5)

    # 4. Dual Localized Thresholding (Adaptive Gaussian + Guided Otsu within FOV)
    thresh_adapt = cv2.adaptiveThreshold(
        blurred, 255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        41, 5
    )

    fov_vals = blurred[fov_mask == 255]
    if len(fov_vals) > 0:
        otsu_val, _ = cv2.threshold(fov_vals, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        # Capture slightly fainter cellular cytoplasm
        _, thresh_otsu = cv2.threshold(blurred, otsu_val + 2, 255, cv2.THRESH_BINARY_INV)
        cells_binary = cv2.bitwise_or(thresh_adapt, thresh_otsu)
    else:
        cells_binary = thresh_adapt

    cells_binary = cv2.bitwise_and(cells_binary, cells_binary, mask=fov_mask)

    # 5. Selective Hole-Filling (Nurçin & Imanov 2021)
    # Seals biconcave erythrocyte central pallor so cells do not fragment into donut rings
    cells_binary = fill_cell_holes(cells_binary, max_hole_area=1500)

    # Morphological opening to remove tiny background debris
    k3 = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    cells_binary = cv2.morphologyEx(cells_binary, cv2.MORPH_OPEN, k3, iterations=1)

    if not use_watershed:
        cnts, _ = cv2.findContours(cells_binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        valid = [c for c in cnts if min_area <= cv2.contourArea(c) <= max_area]
        return valid, cells_binary, fov_mask

    # 6. Marker-controlled Distance Transform Watershed with Regional Maxima (Kadivar et al. 2026)
    dist_trans = cv2.distanceTransform(cells_binary, cv2.DIST_L2, 5)
    max_d = dist_trans.max()
    if max_d == 0:
        return [], np.zeros((h, w), dtype=np.uint8), fov_mask

    # Regional peak finding: Local dilation finds peaks without being suppressed by distant clumps
    peak_kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    local_max = cv2.dilate(dist_trans, peak_kernel)
    peaks = (dist_trans == local_max) & (dist_trans >= 3.0) & (cells_binary == 255)
    sure_fg = cv2.dilate(peaks.astype(np.uint8) * 255, k3, iterations=1)

    # Unknown boundary region
    sure_bg = cv2.dilate(cells_binary, k3, iterations=2)
    unknown = cv2.subtract(sure_bg, sure_fg)

    # Connected component labelling for watershed seeds
    _, markers = cv2.connectedComponents(sure_fg)
    markers = markers + 1
    markers[unknown == 255] = 0

    # Apply watershed
    markers = cv2.watershed(img_bgr, markers)

    # 7. Extract individual cell contours from watershed basins
    valid_contours = []
    cell_mask = np.zeros((h, w), dtype=np.uint8)

    unique_labels = np.unique(markers)
    for label in unique_labels:
        if label <= 1:
            continue  # Background (1) or watershed boundary (-1)
            
        region_mask = (markers == label).astype(np.uint8)
        cnts, _ = cv2.findContours(region_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        if not cnts:
            continue
            
        c = max(cnts, key=cv2.contourArea)
        area = cv2.contourArea(c)
        
        if min_area <= area <= max_area:
            bx, by, bw, bh = cv2.boundingRect(c)
            # Exclude border artifacts
            if bx > 2 and by > 2 and (bx + bw) < (w - 2) and (by + bh) < (h - 2):
                valid_contours.append(c)
                cv2.drawContours(cell_mask, [c], -1, 255, -1)

    return valid_contours, cell_mask, fov_mask
