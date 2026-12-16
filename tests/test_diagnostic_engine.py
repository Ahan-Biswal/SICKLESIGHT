"""Unit and API contract tests for the SickleSight biophysical & diagnostic engine."""

import cv2
import numpy as np
from fastapi.testclient import TestClient

from backend.main import app
from src.cell_geometry import (
    analyze_cell_geometry,
    calibrate_smear_scale,
    compute_tip_curvatures,
)
from src.pipeline import SCADiagnosticPipeline
from src.report import generate_clinical_report_html


def _contour_from_mask(mask: np.ndarray) -> np.ndarray:
    cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    return max(cnts, key=cv2.contourArea)


def _draw_crescent(canvas: np.ndarray, center: tuple, scale: float = 1.0) -> None:
    """Draws a sharp-spiculed crescent drepanocyte onto a binary or BGR canvas."""
    cx, cy = center
    pts = np.array([
        [cx - 32 * scale, cy - 12 * scale],
        [cx - 10 * scale, cy - 2 * scale],
        [cx + 10 * scale, cy - 2 * scale],
        [cx + 32 * scale, cy - 12 * scale],
        [cx + 16 * scale, cy + 8 * scale],
        [cx, cy + 12 * scale],
        [cx - 16 * scale, cy + 8 * scale],
    ], dtype=np.int32)
    color = 255 if canvas.ndim == 2 else (95, 70, 120)
    cv2.fillPoly(canvas, [pts], color)


def test_calibration_and_fallback_flags():
    scale = 0.25  # 7.8 um / 0.25 = 31.2 px diameter -> r ~ 15.6 px
    discocytes = []
    for i in range(6):
        m = np.zeros((100, 100), dtype=np.uint8)
        cv2.circle(m, (50, 50), 16, 255, -1)
        discocytes.append(_contour_from_mask(m))

    cal_ok = calibrate_smear_scale(discocytes)
    assert cal_ok["used_fallback"] is False
    assert cal_ok["anchor_count"] == 6
    assert 0.22 <= cal_ok["scale_um_per_px"] <= 0.28

    cal_fb = calibrate_smear_scale(discocytes[:2])
    assert cal_fb["used_fallback"] is True
    assert cal_fb["anchor_count"] == 2
    assert cal_fb["scale_um_per_px"] == 0.250

    # Bimodal contamination: 15 tiny 10-px platelets/speckles must not hijack calibration
    speckles = []
    for _ in range(15):
        ms = np.zeros((40, 40), dtype=np.uint8)
        cv2.circle(ms, (20, 20), 5, 255, -1)
        speckles.append(_contour_from_mask(ms))
    cal_mixed = calibrate_smear_scale(discocytes + speckles)
    assert cal_mixed["used_fallback"] is False
    assert 0.22 <= cal_mixed["scale_um_per_px"] <= 0.28


def test_geometry_classifies_discocyte_elliptocyte_crescent_and_doublet():
    scale = 0.25

    # 1. Normal Discocyte
    m_norm = np.zeros((100, 100), dtype=np.uint8)
    cv2.circle(m_norm, (50, 50), 16, 255, -1)
    g_norm = analyze_cell_geometry(_contour_from_mask(m_norm), scale)
    assert g_norm["morphology"] == "NORMAL_DISCOCYTE"
    assert g_norm["is_sickle"] is False

    # 2. Blunt Elliptocyte (elongated, rounded poles)
    m_ell = np.zeros((140, 140), dtype=np.uint8)
    cv2.ellipse(m_ell, (70, 70), (28, 11), 0, 0, 360, 255, -1)
    g_ell = analyze_cell_geometry(_contour_from_mask(m_ell), scale)
    assert g_ell["morphology"] == "ELLIPTOCYTE"
    assert g_ell["is_sickle"] is False

    # 3. Crescent Drepanocyte (sharp spicules, 1 concavity)
    m_sickle = np.zeros((160, 160), dtype=np.uint8)
    _draw_crescent(m_sickle, (80, 80), scale=1.0)
    g_sickle = analyze_cell_geometry(_contour_from_mask(m_sickle), scale)
    assert g_sickle["morphology"] == "DREPANOCYTE"
    assert g_sickle["is_sickle"] is True
    assert g_sickle["r_tip_min_um"] <= 1.1

    # 4. Touching Cell Doublet (two overlapping circles -> bilateral pinched waist)
    m_dbl = np.zeros((160, 160), dtype=np.uint8)
    cv2.circle(m_dbl, (55, 80), 16, 255, -1)
    cv2.circle(m_dbl, (83, 80), 16, 255, -1)
    g_dbl = analyze_cell_geometry(_contour_from_mask(m_dbl), scale)
    assert g_dbl["morphology"] == "DOUBLET_TOUCHING"
    assert g_dbl["is_sickle"] is False


def test_tip_curvature_rotation_invariance():
    scale = 0.25
    m_base = np.zeros((180, 180), dtype=np.uint8)
    _draw_crescent(m_base, (90, 90), scale=1.1)
    r_min_0, _ = compute_tip_curvatures(_contour_from_mask(m_base), scale)

    rot_mat = cv2.getRotationMatrix2D((90, 90), 37.0, 1.0)
    m_rot = cv2.warpAffine(m_base, rot_mat, (180, 180), flags=cv2.INTER_NEAREST)
    r_min_37, _ = compute_tip_curvatures(_contour_from_mask(m_rot), scale)

    assert abs(r_min_0 - r_min_37) < 0.35


def test_pipeline_and_report_html_escaping():
    # Synthetic brightfield smear with 12 discocytes + 3 crescents
    smear = np.full((520, 520, 3), 235, dtype=np.uint8)
    for idx in range(12):
        row, col = divmod(idx, 4)
        cv2.circle(smear, (80 + col * 110, 80 + row * 110), 16, (120, 90, 150), -1)
    for idx in range(3):
        _draw_crescent(smear, (100 + idx * 140, 440), scale=1.0)

    pipeline = SCADiagnosticPipeline()
    res = pipeline.analyze(
        smear,
        patient_id='<script>alert("id")</script>',
        patient_name='<img src=x onerror=alert(1)>',
        physician='Dr. "Test" & Co',
        force_analyze=True,
    )

    assert res["success"] is True
    assert res["calibration"]["anchor_count"] >= 5
    assert "biophysical_veto" in res["diagnosis"]
    assert "elliptocyte_count" in res["hematology_metrics"]
    assert "<script>" not in res["report_html"]
    assert "onerror=alert(1)" in res["report_html"] and "<img src=x" not in res["report_html"]


def test_vignette_ring_does_not_hide_interior_cells():
    """Soft aperture rings must not swallow interior erythrocytes under contour tracing."""
    from src.segmentation import extract_smear_contours

    smear = np.full((520, 520, 3), 235, dtype=np.uint8)
    # Draw a subtle dark border ring (intensity 110 > FOV threshold 30) enclosing interior cells
    cv2.rectangle(smear, (18, 18), (502, 502), (110, 110, 110), 10)
    for idx in range(6):
        cv2.circle(smear, (110 + (idx % 3) * 140, 160 + (idx // 3) * 180), 16, (120, 90, 150), -1)

    seg = extract_smear_contours(smear, max_dim=1400, min_area=80, max_area=50000)
    assert len(seg["contours"]) == 6


def test_report_html_escapes_fields():
    html = generate_clinical_report_html(
        {"patient_id": "<script>xss</script>", "diagnosis": {"status": "NEGATIVE", "is_positive": False}},
        patient_name="<b>Alice</b>",
        physician="Dr. O'Neil",
    )
    assert "<script>xss</script>" not in html
    assert "&lt;script&gt;xss&lt;/script&gt;" in html
    assert "&lt;b&gt;Alice&lt;/b&gt;" in html


def test_fastapi_endpoints():
    client = TestClient(app)
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    bad_upload = client.post(
        "/api/analyze",
        files={"file": ("corrupt.jpg", b"not-an-image", "image/jpeg")},
    )
    assert bad_upload.status_code == 422

    empty_upload = client.post(
        "/api/analyze",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert empty_upload.status_code == 400

    samples = client.get("/api/samples")
    assert samples.status_code == 200
    for item in samples.json().get("samples", []):
        assert "file_path" not in item

    smear = np.full((520, 520, 3), 235, dtype=np.uint8)
    for idx in range(12):
        cv2.circle(smear, (80 + (idx % 4) * 110, 80 + (idx // 4) * 110), 16, (120, 90, 150), -1)
    ok, enc = cv2.imencode(".jpg", smear)
    assert ok
    # Without force_analyze, 12 RBCs triggers the two-tier soft QC gate
    soft_qc_upload = client.post(
        "/api/analyze",
        files={"file": ("smear.jpg", enc.tobytes(), "image/jpeg")},
    )
    assert soft_qc_upload.status_code == 200
    soft_body = soft_qc_upload.json()
    assert soft_body["success"] is False
    assert soft_body["qc_passed"] is False
    assert soft_body["qc"]["tier"] == "soft_fail"
    assert soft_body["qc"]["can_override"] is True
    assert soft_body["image_quality"] == "Poor"

    # With force_analyze=true, borderline smear proceeds to full diagnostic output
    valid_upload = client.post(
        "/api/analyze",
        files={"file": ("smear.jpg", enc.tobytes(), "image/jpeg")},
        data={"force_analyze": "true"},
    )
    assert valid_upload.status_code == 200
    assert valid_upload.json()["visual_evidence"]["original_image_b64"] == ""


def test_rejects_non_smear_notebook_and_ood_images():
    """Notebook pages, handwritten notes, rectangles, and blank photos must be rejected cleanly."""
    pipeline = SCADiagnosticPipeline()

    # 1. Ruled notebook page with handwritten-style script (tilted 10 deg)
    ruled = np.full((900, 1200, 3), (235, 232, 224), dtype=np.uint8)
    for y in range(90, 880, 48):
        cv2.line(ruled, (30, y), (1170, y), (195, 185, 178), 2)
    cv2.line(ruled, (150, 20), (150, 880), (170, 170, 215), 2)
    for y in range(84, 860, 48):
        cv2.putText(
            ruled,
            "HbS notes: check smear morphology 100x",
            (170, y),
            cv2.FONT_HERSHEY_SCRIPT_SIMPLEX,
            0.85,
            (85, 45, 30),
            2,
        )
    rot_m = cv2.getRotationMatrix2D((600, 450), 10, 1.0)
    ruled_tilted = cv2.warpAffine(ruled, rot_m, (1200, 900), borderValue=(230, 228, 220))
    res_ruled = pipeline.analyze(ruled_tilted)
    assert res_ruled["success"] is False

    # FastAPI /api/analyze must reject notebook upload with HTTP 422
    ok, enc = cv2.imencode(".jpg", ruled_tilted)
    assert ok
    client = TestClient(app)
    resp = client.post(
        "/api/analyze",
        files={"file": ("notebook.jpg", enc.tobytes(), "image/jpeg")},
    )
    assert resp.status_code == 422

    # 2. Unruled blank paper with dense handwritten-style notes & loops
    unruled_dense = np.full((900, 1200, 3), (240, 238, 232), dtype=np.uint8)
    for y in range(100, 840, 62):
        cv2.putText(
            unruled_dense,
            "Lab notebook: patient sample test 0 8 o a b d p e g",
            (70, y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.85,
            (60, 38, 24),
            2,
        )
    assert pipeline.analyze(unruled_dense)["success"] is False

    # 3. Unruled sparse handwritten loops
    unruled_sparse = np.full((900, 1200, 3), (242, 240, 236), dtype=np.uint8)
    for idx, word in enumerate(["good", "book", "pool", "loop", "blood", "page", "note", "drop"]):
        cv2.putText(
            unruled_sparse,
            word,
            (90 + (idx % 4) * 270, 200 + (idx // 4) * 320),
            cv2.FONT_HERSHEY_SIMPLEX,
            2.0,
            (55, 35, 25),
            3,
        )
    rot_sparse = cv2.getRotationMatrix2D((600, 450), -17, 1.0)
    unruled_sparse = cv2.warpAffine(unruled_sparse, rot_sparse, (1200, 900), borderValue=(242, 240, 236))
    assert pipeline.analyze(unruled_sparse)["success"] is False

    # 4. Rectangular UI/table elements
    rects = np.full((900, 1200, 3), (235, 238, 242), dtype=np.uint8)
    rng = np.random.default_rng(7)
    for _ in range(30):
        x, y = int(rng.integers(50, 1050)), int(rng.integers(50, 800))
        cv2.rectangle(rects, (x, y), (x + 60, y + 40), (90, 90, 90), -1)
    assert pipeline.analyze(rects)["success"] is False

    # 5. Blank paper / wall
    blank = np.full((600, 800, 3), 235, dtype=np.uint8)
    assert pipeline.analyze(blank)["success"] is False


def test_report_omits_stripped_clinical_labels():
    html = generate_clinical_report_html(
        {
            "patient_id": "P-01",
            "calibration": {"scale_um_per_px": 0.14},
            "diagnosis": {"status": "NEGATIVE", "is_positive": False},
            "cell_gallery": [{"crop_b64": "", "aspect_ratio": 1.1, "r_tip_min_um": 3.5}],
        },
        patient_name="Jane Doe",
        physician="Dr. Smith",
    )
    assert "Referring Physician" not in html
    assert "7.8" not in html
    assert "R<sub>tip</sub>" not in html


def test_two_tier_qc_gate_all_factors():
    from src.pipeline import evaluate_image_qc

    # 1. All 6 parameters pass -> Acceptable
    ok = evaluate_image_qc(
        laplacian_var=42.0,
        mean_brightness=210.0,
        bg_intensity=235.0,
        mean_stain_contrast=65.0,
        total_true_rbcs=120,
        anchor_count=45,
        used_fallback=False,
        scale_um_per_px=0.25,
        unresolved_clumps=3,
        total_contours=125,
    )
    assert ok["passed"] is True
    assert ok["tier"] == "pass"
    assert ok["can_override"] is False
    assert ok["image_quality"] == "Acceptable"
    assert ok["issues"] == []

    # 2. Borderline exposure + low stain contrast + elevated clumping -> soft_fail (Poor, overridable)
    soft = evaluate_image_qc(
        laplacian_var=20.0,
        mean_brightness=60.0,
        bg_intensity=90.0,
        mean_stain_contrast=20.0,
        total_true_rbcs=80,
        anchor_count=10,
        used_fallback=False,
        scale_um_per_px=0.25,
        unresolved_clumps=30,
        total_contours=100,
    )
    assert soft["passed"] is False
    assert soft["tier"] == "soft_fail"
    assert soft["can_override"] is True
    assert soft["image_quality"] == "Poor"
    params = {i["parameter"] for i in soft["issues"]}
    assert {"exposure", "stain_contrast", "clumping_ratio"}.issubset(params)

    # 3. Severe blur or extreme clumping -> hard_fail (Poor, not overridable)
    hard = evaluate_image_qc(
        laplacian_var=4.2,
        mean_brightness=210.0,
        bg_intensity=235.0,
        mean_stain_contrast=50.0,
        total_true_rbcs=80,
        anchor_count=10,
        used_fallback=False,
        scale_um_per_px=0.25,
        unresolved_clumps=60,
        total_contours=100,
    )
    assert hard["passed"] is False
    assert hard["tier"] == "hard_fail"
    assert hard["can_override"] is False
    assert hard["image_quality"] == "Poor"
    hard_params = {i["parameter"] for i in hard["issues"]}
    assert {"focus", "clumping_ratio"}.issubset(hard_params)
