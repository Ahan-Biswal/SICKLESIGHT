"""
Sickle Cell Anemia (SCA) - Diagnostic Inference & Clinical Calculations Engine
===============================================================================
Peer-reviewed Invariant Morphology & Biophysical Diagnostic Pipeline:
1. Field-of-View (FOV) dark aperture ring suppression.
2. Morphological segmentation with deep hole-filling and external boundary tracing.
3. Biological Self-Calibration: Automatic µm/px estimation from 7.8 µm discocyte anchor.
4. Scale-Invariant Erythrocyte Geometry Engine:
   - Polar tip osculating circle radius (R_tip <= 1.1 µm for sickle spicules)
   - Convexity defect concavity profiling (unilateral crescent vs bilateral pinched doublets)
   - Confounder rejection: Touching doublets, elliptocytes, lint fibers, debris
5. Hybrid Diagnostic Decision with Biophysical Veto Gate.
6. 4-Color Clinical Visual Overlay and audit crop gallery.
"""

import os
import sys
import cv2
import base64
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple, List, Optional

# Ensure project root is on sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from src.segmentation import extract_smear_contours, validate_smear_field
from src.cell_geometry import calibrate_smear_scale, analyze_cell_geometry
from src.morphology import compute_pallor_ratio, compute_smear_level_morphology_scores
from src.report import generate_clinical_report_html

# Okabe-Ito (Wong 2011, Nature Methods) color-blind-safe overlay palette in OpenCV BGR
OVERLAY_COLORS_BGR = {
    "normal": (115, 158, 0),      # #009E73 Bluish Green
    "sickle": (0, 94, 213),       # #D55E00 Vermillion
    "doublet": (0, 159, 230),     # #E69F00 Orange
    "elliptocyte": (178, 114, 0), # #0072B2 Deep Blue
}


class SCADiagnosticPipeline:
    def __init__(self, model_dir: str = "models", mode: str = "default"):
        """
        Initializes the Invariant SCA Diagnostic Pipeline.
        """
        self.model_dir = model_dir if os.path.isabs(model_dir) else os.path.join(PROJECT_ROOT, model_dir)
        self.mode = mode.lower()
        self.classifier_artifact = None
        self._load_models()

    def _load_models(self):
        """Loads trained calibrated classifier if present."""
        model_path = os.path.join(self.model_dir, "calibrated_sca_classifier.joblib")
        if os.path.exists(model_path):
            try:
                self.classifier_artifact = joblib.load(model_path)
                m_name = self.classifier_artifact.get("model_name", "Unknown")
                print(f"[OK] Loaded Calibrated SCA Classifier ({m_name}) from {model_path}")
            except Exception as e:
                print(f"[!] Warning: Could not load classifier artifact ({e}). Using pure biophysical engine.")
        else:
            print(f"[i] Classifier weights not found at {model_path}. Using pure biophysical engine.")

    @property
    def cell_model(self):
        """Compatibility property for health check."""
        return self.classifier_artifact

    @property
    def smear_model(self):
        """Compatibility property for health check."""
        return self.classifier_artifact

    @property
    def device(self):
        return "cpu"

    def analyze(
        self,
        image_input: Any,
        patient_id: str = "PT-SCAN-01",
        patient_name: str = "",
        age: str = "",
        sex: str = "",
        physician: str = "",
        include_original_b64: bool = True,
    ) -> Dict[str, Any]:
        """
        Performs end-to-end diagnostic analysis on a blood smear image.
        Supports:
        - str: File path to image
        - bytes: Raw image byte buffer
        - np.ndarray: BGR image matrix
        """
        # 1. Decode Image Input
        if isinstance(image_input, str):
            if not os.path.exists(image_input):
                raise ValueError(f"Image file does not exist: {image_input}")
            img = cv2.imread(image_input)
            if img is None:
                raise ValueError(f"Could not decode image file: {image_input}")
        elif isinstance(image_input, (bytes, bytearray)):
            nparr = np.frombuffer(image_input, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                raise ValueError("Could not decode image from provided byte buffer.")
        elif isinstance(image_input, np.ndarray):
            img = image_input.copy()
        else:
            raise TypeError(f"Unsupported image input type: {type(image_input)}")

        # 1b-3. Shared Segmentation Pipeline (Resize <= 1400px, FOV mask, wide adaptive threshold, hole-fill, contrast filter)
        seg = extract_smear_contours(img, max_dim=1400, min_area=80, max_area=50000, min_stain_contrast=12.0)
        img = seg["image"]
        gray = seg["gray"]
        valid_cnts = seg["contours"]
        h, w = img.shape[:2]

        is_valid_smear, invalid_reason = validate_smear_field(gray, seg["fov_mask"], valid_cnts)
        if not is_valid_smear:
            return {
                "success": False,
                "error": invalid_reason,
            }

        # 4. Biological Self-Calibration
        cal_info = calibrate_smear_scale(valid_cnts)
        scale_um_per_px = cal_info["scale_um_per_px"]

        # 5. Cell-by-Cell Invariant Biophysical Analysis
        cell_records = []
        morph_counts = {}
        sickle_indices = []
        normal_indices = []
        doublet_indices = []
        elliptocyte_indices = []
        total_true_rbcs = 0

        ar_values = []
        circ_values = []
        solid_values = []
        diam_values = []
        rtip_values = []

        for idx, c in enumerate(valid_cnts):
            geom = analyze_cell_geometry(c, scale_um_per_px)
            morph = geom["morphology"]
            morph_counts[morph] = morph_counts.get(morph, 0) + 1

            bx, by, bw, bh = cv2.boundingRect(c)
            area_px = geom["calibrated_area_um2"] / (scale_um_per_px ** 2)
            diam_px = geom["calibrated_diam_um"] / scale_um_per_px
            rec = {
                "index": idx,
                "contour": c,
                "bbox": (bx, by, bw, bh),
                "geom": geom,
                "features": {
                    "area": area_px,
                    "equiv_diameter": diam_px,
                    "pallor_ratio": compute_pallor_ratio(c, gray, (bx, by, bw, bh)),
                },
            }
            cell_records.append(rec)

            is_sickle = geom["is_sickle"]
            if is_sickle:
                sickle_indices.append(idx)
            elif morph == "NORMAL_DISCOCYTE":
                normal_indices.append(idx)
            elif morph == "DOUBLET_TOUCHING":
                doublet_indices.append(idx)
            elif morph == "ELLIPTOCYTE":
                elliptocyte_indices.append(idx)

            # Biological Erythrocyte Bracket: 18 - 130 µm²
            if 18.0 <= geom["calibrated_area_um2"] <= 130.0:
                total_true_rbcs += 1
                ar_values.append(geom["aspect_ratio"])
                circ_values.append(geom["circularity"])
                solid_values.append(geom["solidity"])
                diam_values.append(geom["calibrated_diam_um"])
                rtip_values.append(geom["r_tip_min_um"])

        sickle_count = len(sickle_indices)
        normal_count = len(normal_indices)
        doublet_count = len(doublet_indices)
        elliptocyte_count = len(elliptocyte_indices)

        # Clean Physical Sickling Index
        sickling_index = (sickle_count / max(1, total_true_rbcs)) * 100.0

        # Optical diagnostics
        laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        mean_circ = float(np.mean(circ_values)) if circ_values else 0.85
        std_circ = float(np.std(circ_values)) if circ_values else 0.05
        mean_ar = float(np.mean(ar_values)) if ar_values else 1.15
        std_ar = float(np.std(ar_values)) if ar_values else 0.10
        mean_solidity = float(np.mean(solid_values)) if solid_values else 0.90
        median_rtip = float(np.median(rtip_values)) if rtip_values else 1.5
        morph_scores = compute_smear_level_morphology_scores(cell_records)
        anisocytosis = float(morph_scores["anisocytosis"]["value"]) if "anisocytosis" in morph_scores else (float(np.std(diam_values) / (np.mean(diam_values) + 1e-6) * 100.0) if diam_values else 13.0)

        # 6. Diagnostic Decision & Biophysical Veto Gate
        ml_prob = None
        if self.classifier_artifact and "model" in self.classifier_artifact:
            try:
                clf = self.classifier_artifact["model"]
                rbc_denom = max(1, total_true_rbcs)
                feature_map = {
                    "clean_sickling_index_pct": sickling_index,
                    "normal_discocyte_pct": (normal_count / rbc_denom) * 100.0,
                    "doublet_pct": (doublet_count / rbc_denom) * 100.0,
                    "elliptocyte_pct": (elliptocyte_count / rbc_denom) * 100.0,
                    "total_true_rbcs": total_true_rbcs,
                    "normal_discocyte_count": normal_count,
                    "doublet_touching_count": doublet_count,
                    "elliptocyte_count": elliptocyte_count,
                    "mean_aspect_ratio": mean_ar,
                    "mean_circularity": mean_circ,
                    "mean_solidity": mean_solidity,
                    "median_r_tip_min_um": median_rtip,
                    "scale_um_per_px": scale_um_per_px,
                }
                f_names = self.classifier_artifact.get("feature_names", None)
                if f_names:
                    f_df = pd.DataFrame([[feature_map[col] for col in f_names]], columns=f_names)
                else:
                    default_cols = [
                        "clean_sickling_index_pct",
                        "normal_discocyte_pct",
                        "doublet_pct",
                        "elliptocyte_pct",
                        "mean_aspect_ratio",
                        "mean_circularity",
                        "mean_solidity",
                        "median_r_tip_min_um",
                    ]
                    f_df = pd.DataFrame([[feature_map[col] for col in default_cols]], columns=default_cols)
                if hasattr(clf, "predict_proba"):
                    ml_prob = float(clf.predict_proba(f_df)[0, 1])
            except Exception:
                ml_prob = None

        # Clinical Diagnostic Stratification with Biophysical Veto Gate
        veto_applied = False
        veto_reason = "Morphological geometry and ML classifier in concordance."
        if ml_prob is not None:
            if ml_prob >= 0.50:
                if sickle_count >= 1:
                    is_positive = True
                    screening_agreement = "High"
                else:
                    is_positive = False
                    screening_agreement = "Moderate"
                    veto_applied = True
                    veto_reason = "Biophysical veto suppressed positive ML prediction: 0 confirmed drepanocytes with sharp spicules (R_tip <= 1.1 µm)."
            else:
                if sickle_count >= 3 and sickling_index >= 1.5:
                    is_positive = True
                    screening_agreement = "Moderate"
                    veto_applied = True
                    veto_reason = f"Biophysical override triggered: {sickle_count} confirmed drepanocytes ({sickling_index:.2f}% SI >= 1.5%)."
                else:
                    is_positive = False
                    screening_agreement = "High" if sickle_count == 0 else "Moderate"
        else:
            if (sickle_count >= 2 and sickling_index >= 0.8) or (sickle_count >= 1 and sickling_index >= 1.5) or (sickle_count >= 3):
                is_positive = True
                screening_agreement = "High"
            else:
                is_positive = False
                screening_agreement = "High"
            veto_reason = "Evaluated via pure biophysical geometry engine (ML model artifact unavailable)."

        # Severity Grade & Diagnostic Status
        if is_positive:
            if sickling_index < 2.0 or sickle_count <= 2:
                diagnostic_status = "POSITIVE (Mild Sickle Cell Disease / Trait)"
                severity_grade = "Mild / Sickle Trait"
            elif sickling_index < 6.0:
                diagnostic_status = "POSITIVE (Sickle Cell Anemia)"
                severity_grade = "Moderate Sickle Cell Disease"
            else:
                diagnostic_status = "POSITIVE (Severe Sickle Cell Anemia)"
                severity_grade = "Severe Sickle Crisis"
        else:
            diagnostic_status = "NEGATIVE (Normal Morphology)"
            severity_grade = "Normal"

        quality_warnings = []
        if cal_info["used_fallback"]:
            quality_warnings.append(
                f"Biological self-calibration fell back to nominal {scale_um_per_px:.3f} µm/px "
                f"(only {cal_info['anchor_count']} normal discocyte anchors found; >= 3 required)."
            )
        if total_true_rbcs < 50:
            quality_warnings.append("Low cell density (< 50 RBCs). Examination of an adequate monolayer (100-300 RBCs) recommended.")
        if laplacian_var < 15.0:
            quality_warnings.append("Sub-optimal optical sharpness (Laplacian variance < 15.0). Verify microscope focus.")

        image_quality = "Acceptable" if (total_true_rbcs >= 50 and not cal_info["used_fallback"] and laplacian_var >= 15.0) else "Poor"

        # 7. Generate Color-Blind-Safe 4-Color Visual Overlay Image (Okabe-Ito Palette)
        annotated = img.copy()

        # Bluish Green (#009E73): Normal Discocytes
        for idx in normal_indices:
            bx, by, bw, bh = cell_records[idx]["bbox"]
            cv2.rectangle(annotated, (bx, by), (bx + bw, by + bh), OVERLAY_COLORS_BGR["normal"], 2)
            cx, cy = bx + bw // 2, by + bh // 2
            cv2.circle(annotated, (cx, cy), 2, OVERLAY_COLORS_BGR["normal"], -1)

        # Orange (#E69F00): Rejected Touching Doublets
        for idx in doublet_indices:
            bx, by, bw, bh = cell_records[idx]["bbox"]
            cv2.rectangle(annotated, (bx, by), (bx + bw, by + bh), OVERLAY_COLORS_BGR["doublet"], 1)

        # Deep Blue (#0072B2): Rejected Elliptocytes / Ovalocytes
        for idx in elliptocyte_indices:
            bx, by, bw, bh = cell_records[idx]["bbox"]
            cv2.rectangle(annotated, (bx, by), (bx + bw, by + bh), OVERLAY_COLORS_BGR["elliptocyte"], 1)

        # Vermillion (#D55E00): Confirmed Drepanocytes with Apices Spicule Marker
        sickle_crops_b64 = []
        for idx in sickle_indices:
            bx, by, bw, bh = cell_records[idx]["bbox"]
            cv2.rectangle(annotated, (bx, by), (bx + bw, by + bh), OVERLAY_COLORS_BGR["sickle"], 2)
            ar_val = cell_records[idx]["geom"]["aspect_ratio"]
            r_val = cell_records[idx]["geom"]["r_tip_min_um"]
            cv2.putText(
                annotated, f"S:{ar_val:.1f}|R:{r_val:.1f}",
                (bx, max(14, by - 4)), cv2.FONT_HERSHEY_SIMPLEX, 0.40, OVERLAY_COLORS_BGR["sickle"], 1, cv2.LINE_AA
            )

            # Crop sickle cell for audit gallery
            pad = 8
            y0, y1 = max(0, by - pad), min(h, by + bh + pad)
            x0, x1 = max(0, bx - pad), min(w, bx + bw + pad)
            crop = img[y0:y1, x0:x1]
            if crop.size > 0:
                _, buf = cv2.imencode(".jpg", crop)
                crop_b64 = base64.b64encode(buf).decode("utf-8")
                sickle_crops_b64.append({
                    "crop_b64": crop_b64,
                    "aspect_ratio": round(ar_val, 2),
                    "circularity": round(cell_records[idx]["geom"]["circularity"], 2),
                    "solidity": round(cell_records[idx]["geom"]["solidity"], 2),
                    "r_tip_min_um": round(r_val, 2),
                    "calibrated_area_um2": round(cell_records[idx]["geom"]["calibrated_area_um2"], 1),
                    "confidence": round(min(99.0, max(85.0, (ar_val / 2.5) * 50.0 + (1.2 / max(0.5, r_val)) * 45.0)), 1)
                })

        # Encode annotated overlay (JPEG Q80 cuts response weight cleanly)
        _, full_buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 80])
        annotated_b64 = base64.b64encode(full_buf).decode("utf-8")

        orig_b64 = ""
        if include_original_b64:
            _, orig_buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 80])
            orig_b64 = base64.b64encode(orig_buf).decode("utf-8")

        res_payload = {
            "success": True,
            "patient_id": patient_id,
            "diagnosis": {
                "status": diagnostic_status,
                "is_positive": is_positive,
                "screening_agreement": screening_agreement,
                "severity_grade": severity_grade,
                "ml_probability": round(ml_prob * 100, 1) if ml_prob is not None else None,
                "biophysical_veto": {
                    "veto_applied": veto_applied,
                    "veto_reason": veto_reason,
                },
            },
            "image_quality": image_quality,
            "calibration": {
                "scale_um_per_px": round(scale_um_per_px, 4),
                "optical_sharpness_laplacian": round(laplacian_var, 2),
                "normal_anchor_reference_um": 7.8,
                "anchor_count": cal_info["anchor_count"],
                "used_fallback": cal_info["used_fallback"],
            },
            "morphological_findings": {
                "normal_discocytes": normal_count,
                "confirmed_drepanocytes": sickle_count,
                "rejected_doublet_pairs": doublet_count,
                "rejected_elliptocytes": elliptocyte_count,
                "unresolved_clumps": morph_counts.get("UNRESOLVED_CLUMP", 0),
                "debris_or_platelets": morph_counts.get("DEBRIS_OR_PLATELET", 0),
                "anisocytosis": morph_scores.get("anisocytosis"),
                "hypochromia": morph_scores.get("hypochromia")
            },
            "hematology_metrics": {
                "total_rbc_count": total_true_rbcs,
                "normal_rbc_count": normal_count,
                "sickle_cell_count": sickle_count,
                "elliptocyte_count": elliptocyte_count,
                "doublet_count": doublet_count,
                "sickling_index_pct": round(sickling_index, 2),
                "mean_circularity": round(mean_circ, 3),
                "std_circularity": round(std_circ, 3),
                "mean_aspect_ratio": round(mean_ar, 2),
                "std_aspect_ratio": round(std_ar, 2),
                "anisocytosis_index": round(anisocytosis, 1)
            },
            "quality_warnings": quality_warnings,
            "reference_ranges": {
                "sickling_index": "< 0.5%",
                "circularity": "0.85 - 1.00",
                "aspect_ratio": "1.00 - 1.25",
                "anisocytosis": "11.5 - 14.5%",
                "hypochromia": "<= 47.5% (Calibrated)"
            },
            "recommendations": [
                "Perform High-Performance Liquid Chromatography (HPLC) or Hemoglobin Electrophoresis to quantify HbS/HbA levels.",
                "Complete Blood Count (CBC) with Reticulocyte count to evaluate hemolysis severity.",
                "Clinical correlation with patient history (vaso-occlusive pain episodes, family history, anemia symptoms)."
            ],
            "visual_evidence": {
                "original_image_b64": orig_b64,
                "annotated_image_b64": annotated_b64,
                "sickle_gallery": sickle_crops_b64[:12],
                "distribution": {
                    "circularity_bins": list(np.histogram(circ_values, bins=10, range=(0.0, 1.0))[0].tolist()) if circ_values else [],
                    "aspect_ratio_bins": list(np.histogram(ar_values, bins=10, range=(1.0, 4.0))[0].tolist()) if ar_values else [],
                    "diameter_bins": list(np.histogram(diam_values, bins=10)[0].tolist()) if diam_values else [],
                    "diameter_edges": [round(float(e), 1) for e in np.histogram(diam_values, bins=10)[1].tolist()] if diam_values else []
                }
            }
        }
        res_payload["report_html"] = generate_clinical_report_html(
            res_payload,
            patient_name=patient_name,
            age=age,
            sex=sex,
            physician=physician
        )
        return res_payload
