"""
Sickle Cell Anemia (SCA) - FastAPI Diagnostic REST API Backend
--------------------------------------------------------------
Provides high-performance endpoints for:
1. /api/analyze: Full diagnostic inference, morphometric calculations & visual overlays.
2. /api/analyze-base64: Base64 JSON payload diagnostic analysis.
3. /api/samples: Pre-loaded positive and negative reference blood smears for 1-click testing.
4. /api/health: System health & loaded models status.
"""

import os
import sys
import base64
import logging
from functools import lru_cache
import cv2
from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ponytail: cap OpenCV worker threads to avoid contention on fractional-vCPU hosts
cv2.setNumThreads(2)

# Ensure project root is on sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from src.pipeline import SCADiagnosticPipeline

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Sickle Cell Anemia (SCA) AI Diagnostic API",
    description="Automated hematology & erythrocyte morphology diagnostic engine",
    version="1.0.0"
)

# Configure CORS via ALLOWED_ORIGINS env var; default covers local dev & Vercel deploys
_raw_origins = os.environ.get(
    "ALLOWED_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000,https://sicklesight.vercel.app"
)
ALLOWED_ORIGINS = [o.strip() for o in _raw_origins.split(",") if o.strip()]
MAX_UPLOAD_BYTES = int(os.environ.get("MAX_UPLOAD_MB", "20")) * 1024 * 1024

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

# Initialize pipeline
pipeline = SCADiagnosticPipeline(model_dir=os.path.join(PROJECT_ROOT, "models"))


class Base64AnalyzeRequest(BaseModel):
    image_b64: str
    patient_id: Optional[str] = "PT-SCAN-01"
    patient_name: Optional[str] = ""
    age: Optional[str] = ""
    sex: Optional[str] = ""
    referring_physician: Optional[str] = ""
    force_analyze: bool = False


@app.get("/api/health")
def health_check():
    has_model = pipeline.classifier_artifact is not None
    m_name = pipeline.classifier_artifact.get("model_name", "Pure Biophysical Engine") if has_model else "Pure Biophysical Engine"
    return {
        "status": "healthy",
        "classifier_loaded": has_model,
        "model_name": m_name,
        "engine": "Invariant Biophysical & Self-Calibrating Geometry Engine",
        "device": str(pipeline.device)
    }


@app.post("/api/analyze")
def analyze_smear_upload(
    file: UploadFile = File(...),
    patient_id: Optional[str] = Form("PT-SCAN-01"),
    patient_name: Optional[str] = Form(""),
    age: Optional[str] = Form(""),
    sex: Optional[str] = Form(""),
    referring_physician: Optional[str] = Form(""),
    force_analyze: bool = Form(False),
):
    try:
        # Sync def runs in FastAPI's worker threadpool so OpenCV work doesn't block /api/health
        contents = file.file.read()
        if not contents:
            raise HTTPException(status_code=400, detail="Empty image uploaded.")
        if len(contents) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail=f"Image exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.")

        result = pipeline.analyze(
            contents,
            patient_id=patient_id,
            patient_name=patient_name or "",
            age=age or "",
            sex=sex or "",
            physician=referring_physician or "",
            include_original_b64=False,
            force_analyze=force_analyze,
        )
        if not result.get("success", False):
            if result.get("qc_passed") is False:
                return result
            raise HTTPException(status_code=422, detail=result.get("error", "Analysis failed."))

        return result
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception:
        logger.exception("Diagnostic upload processing error")
        raise HTTPException(status_code=500, detail="Internal diagnostic processing error.")


@app.post("/api/analyze-base64")
def analyze_smear_base64(payload: Base64AnalyzeRequest):
    try:
        data = payload.image_b64
        if "," in data:
            data = data.split(",")[1]
        img_bytes = base64.b64decode(data)
        if len(img_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail=f"Image exceeds {MAX_UPLOAD_BYTES // (1024 * 1024)} MB limit.")
        result = pipeline.analyze(
            img_bytes,
            patient_id=payload.patient_id,
            patient_name=payload.patient_name or "",
            age=payload.age or "",
            sex=payload.sex or "",
            physician=payload.referring_physician or "",
            force_analyze=payload.force_analyze,
        )
        if not result.get("success", False):
            if result.get("qc_passed") is False:
                return result
            raise HTTPException(status_code=422, detail=result.get("error", "Analysis failed."))

        return result
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception:
        logger.exception("Diagnostic base64 processing error")
        raise HTTPException(status_code=500, detail="Internal diagnostic processing error.")


def _make_thumbnail_b64(img_path: str) -> Optional[str]:
    if not os.path.exists(img_path):
        return None
    im = cv2.imread(img_path)
    if im is None:
        return None
    im_thumb = cv2.resize(im, (300, 300))
    _, buf = cv2.imencode(".jpg", im_thumb, [cv2.IMWRITE_JPEG_QUALITY, 80])
    return base64.b64encode(buf).decode("utf-8")


def _resolve_sample_path(rel_primary: str, rel_fallback: str) -> str:
    primary = os.path.join(PROJECT_ROOT, rel_primary)
    if os.path.exists(primary):
        return primary
    return os.path.join(PROJECT_ROOT, rel_fallback)


@lru_cache(maxsize=1)
def _cached_samples():
    samples_config = [
        ("sample-lab-01.jpeg", "testing_images/sample_01.jpeg", "negative", "400x Lab Smear (Sample 01 - Negative)",
         "Real-world clinical smear captured at 400x dry magnification (Clinically Negative)"),
        ("sample-lab-02.jpeg", "testing_images/sample_02.jpeg", "negative", "400x Lab Smear (Sample 02 - Stress Controls)",
         "Real-world smear containing benign ovalocytes/shear-stretched cells (Clinically Negative)"),
        ("sample-neg-2.jpg", _resolve_sample_path("testing_images/preset_neg_2.jpg", "datasets/Negative/Clear/2.jpg"), "negative", "1000x Negative Control (2.jpg)",
         "Normal healthy biconcave discocytes photographed under 1000x oil immersion"),
        ("sample-pos-1.jpg", _resolve_sample_path("testing_images/preset_pos_1.jpg", "datasets/Positive/Unlabelled/1.jpg"), "positive", "1000x Positive Sickle Patient (1.jpg)",
         "Patient smear exhibiting classic elongated drepanocytes with sharp spicules"),
    ]
    samples = []
    for sid, path, stype, sname, sdesc in samples_config:
        full_path = path if os.path.isabs(path) else os.path.join(PROJECT_ROOT, path)
        b64 = _make_thumbnail_b64(full_path)
        if b64:
            samples.append({
                "id": sid,
                "name": sname,
                "type": stype,
                "description": sdesc,
                "thumbnail_b64": b64,
            })
    return tuple(samples)


@app.get("/api/samples")
def get_sample_images():
    """
    Returns curated sample smears (Positive and Negative) with cached base64 thumbnails
    so users can test the diagnostic dashboard instantly with 1 click.
    """
    return {"samples": list(_cached_samples())}


@app.get("/api/analyze-sample/{sample_id}")
def analyze_preset_sample(sample_id: str):
    """Analyzes a preset sample directly by ID."""
    path_map = {
        "sample-lab-01.jpeg": os.path.join(PROJECT_ROOT, "testing_images", "sample_01.jpeg"),
        "sample-lab-02.jpeg": os.path.join(PROJECT_ROOT, "testing_images", "sample_02.jpeg"),
        "sample-neg-2.jpg": _resolve_sample_path("testing_images/preset_neg_2.jpg", "datasets/Negative/Clear/2.jpg"),
        "sample-pos-1.jpg": _resolve_sample_path("testing_images/preset_pos_1.jpg", "datasets/Positive/Unlabelled/1.jpg"),
    }
    
    p = path_map.get(sample_id)
    if not p or not os.path.exists(p):
        raise HTTPException(status_code=404, detail="Sample not found.")
        
    pid = f"PRESET-{sample_id.upper()}"
    result = pipeline.analyze(p, patient_id=pid)
    if not result.get("success", False):
        raise HTTPException(status_code=422, detail=result.get("error", "Analysis failed."))
    return result


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
