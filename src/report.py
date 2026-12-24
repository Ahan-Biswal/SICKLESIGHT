"""
Clinical Hematology Report Generator for SickleSight Diagnostics
=================================================================
Generates self-contained, print-ready 2-page A4 HTML diagnostic reports
styled after standard clinical molecular & hematology laboratory reports:
- Page 1: Lab masthead, 2-column patient header, ruled test results table
  with abnormal flagging, interpretation, clinical notes, sign-off block.
- Page 2: Repeated patient header, annotated blood smear overlay & legend,
  drepanocyte morphometry gallery, end-of-report marker & disclaimer bar.
"""

import html as html_lib
from datetime import datetime
from typing import Dict, Any, List


def _esc(val: Any) -> str:
    return html_lib.escape(str(val), quote=True)


def _logo_svg(size_w: int = 56, size_h: int = 42, opacity: float = 1.0) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48" '
        f'width="{size_w}" height="{size_h}" fill="none" style="flex-shrink:0;opacity:{opacity};">'
        '<path d="M4 22.5C12 10.5 22.2 6 32 6C41.8 6 52 10.5 60 22.5C51.6 15.8 42.2 12.6 32 12.6'
        'C21.8 12.6 12.4 15.8 4 22.5Z" fill="#0B2038"/>'
        '<circle cx="32" cy="24.2" r="7.4" fill="#0B2038"/>'
        '<path d="M6.2 26.8C13.8 38 22.8 42 32 42C41.2 42 50.2 38 58 26.8'
        'C50.0 32.8 41.2 35.6 32 35.6C22.8 35.6 14.0 32.8 6.2 26.8Z" fill="#A2102D"/>'
        '</svg>'
    )


def _metric_row(
    label: str,
    result_text: str,
    unit: str,
    ref_interval: str,
    method: str = "",
    abnormal: bool = False,
    normal_highlight: bool = False,
) -> str:
    method_html = f'<div class="method-note">Method : { _esc(method) }</div>' if method else ""
    if abnormal:
        res_cls = "res-val res-abnormal"
    elif normal_highlight:
        res_cls = "res-val res-normal"
    else:
        res_cls = "res-val"
    return (
        f'<tr>'
        f'<td class="col-param"><div class="param-name">{_esc(label)}</div>{method_html}</td>'
        f'<td class="{res_cls}">{_esc(result_text)}</td>'
        f'<td class="col-unit">{_esc(unit)}</td>'
        f'<td class="col-ref">{_esc(ref_interval)}</td>'
        f'</tr>'
    )


def _extract_morph_value(morph: Dict[str, Any], key: str) -> float:
    entry = morph.get(key)
    if isinstance(entry, dict):
        try:
            return float(entry.get("value", 0.0) or 0.0)
        except (TypeError, ValueError):
            return 0.0
    if entry is not None:
        try:
            return float(entry)
        except (TypeError, ValueError):
            return 0.0
    return 0.0


def _extract_morph_grade(morph: Dict[str, Any], key: str) -> str:
    entry = morph.get(key)
    if isinstance(entry, dict):
        return str(entry.get("grade") or "")
    return ""


def generate_clinical_report_html(
    analysis_data: Dict[str, Any],
    patient_name: str = "",
    age: str = "",
    sex: str = "",
    physician: str = "",
) -> str:
    """
    Renders a clinical laboratory report in HTML modeled after standard
    2-page A4 pathology reports, with embedded print-ready CSS.
    """
    p_id = _esc(analysis_data.get("patient_id", "PT-UNKNOWN"))
    diag = analysis_data.get("diagnosis", {}) or {}
    is_pos = bool(diag.get("is_positive", False))
    status_raw = str(diag.get("status", "INCONCLUSIVE"))
    status_str = _esc(status_raw)
    severity_raw = str(diag.get("severity_grade", "N/A"))
    severity = _esc(severity_raw)

    safe_patient_name = _esc(patient_name or "N/A")
    safe_age = _esc(age or "-")
    safe_sex = _esc(sex or "-")
    safe_physician = _esc(physician or "Clinical Hematology")
    image_quality = _esc(analysis_data.get("image_quality") or "Acceptable")

    met = analysis_data.get("hematology_metrics", {}) or {}
    morph = analysis_data.get("morphological_findings", {}) or {}
    cal = analysis_data.get("calibration", {}) or {}
    vis = analysis_data.get("visual_evidence", {}) or {}
    refs = analysis_data.get("reference_ranges", {}) or {}

    total_rbc = int(met.get("total_rbc_count", 0) or 0)
    sickle_count = int(met.get("sickle_cell_count", morph.get("confirmed_drepanocytes", 0)) or 0)
    normal_count = int(met.get("normal_rbc_count", morph.get("normal_discocytes", 0)) or 0)
    ellipto_count = int(met.get("elliptocyte_count", morph.get("rejected_elliptocytes", 0)) or 0)
    doublet_count = int(met.get("doublet_count", morph.get("rejected_doublet_pairs", 0)) or 0)

    sickling_index = float(met.get("sickling_index_pct", 0.0) or 0.0)
    mean_circ = float(met.get("mean_circularity", 0.0) or 0.0)
    std_circ = float(met.get("std_circularity", 0.0) or 0.0)
    mean_ar = float(met.get("mean_aspect_ratio", 0.0) or 0.0)
    std_ar = float(met.get("std_aspect_ratio", 0.0) or 0.0)
    aniso_val = _extract_morph_value(morph, "anisocytosis") or float(met.get("anisocytosis_index", 0.0) or 0.0)
    aniso_grade = _extract_morph_grade(morph, "anisocytosis")
    hypo_val = _extract_morph_value(morph, "hypochromia")
    hypo_grade = _extract_morph_grade(morph, "hypochromia")

    scale_um = cal.get("scale_um_per_px", 0.25)
    sharpness = cal.get("optical_sharpness_laplacian", 0.0)
    annotated_b64 = vis.get("annotated_image_b64", "")
    gallery = vis.get("sickle_gallery", []) or []

    now = datetime.now()
    date_str = now.strftime("%d-%b-%y %I:%M %p")

    ref_sickling = str(refs.get("sickling_index", "< 0.5%"))
    ref_circ = str(refs.get("circularity", "0.85 - 1.00"))
    ref_ar = str(refs.get("aspect_ratio", "1.00 - 1.25"))
    ref_aniso = str(refs.get("anisocytosis", "11.5 - 14.5%"))
    ref_hypo = str(refs.get("hypochromia", "<= 47.5%"))

    # Build primary & morphometric table rows
    primary_rows: List[str] = [
        _metric_row(
            "SCREENING IMPRESSION",
            status_raw,
            "-",
            "Negative",
            method="Calibrated Biophysical ML",
            abnormal=is_pos,
            normal_highlight=not is_pos,
        ),
        _metric_row(
            "SEVERITY GRADE",
            severity_raw,
            "-",
            "Normal",
            abnormal=is_pos,
            normal_highlight=not is_pos,
        ),
        _metric_row(
            "CLEAN SICKLING INDEX",
            f"{sickling_index:.2f}",
            "%",
            f"({ref_sickling})",
            method="Contour Tip Curvature",
            abnormal=sickling_index >= 1.5,
        ),
        _metric_row(
            "TOTAL ERYTHROCYTES ANALYZED",
            f"{total_rbc:,}",
            "cells/field",
            "50 - 500",
            method="Watershed Segmentation",
            abnormal=total_rbc < 50,
        ),
        _metric_row(
            "CONFIRMED SICKLE CELLS (DREPANOCYTES)",
            str(sickle_count),
            "cells",
            "0",
            abnormal=sickle_count > 0,
        ),
        _metric_row(
            "NORMAL DISCOCYTES",
            str(normal_count),
            "cells",
            "> 50% of field",
        ),
    ]

    morph_rows: List[str] = [
        _metric_row(
            "OVAL / ELLIPTICAL CELLS",
            str(ellipto_count),
            "cells",
            "< 5% of field",
            method="Blunt-pole exclusion filter",
        ),
        _metric_row(
            "TOUCHING CELL PAIRS",
            str(doublet_count),
            "pairs",
            "-",
            method="Excluded overlapping clusters",
        ),
        _metric_row(
            "MEAN CIRCULARITY (CSF)",
            f"{mean_circ:.3f} (±{std_circ:.3f})",
            "ratio",
            ref_circ,
            abnormal=0.0 < mean_circ < 0.85,
        ),
        _metric_row(
            "MEAN ASPECT RATIO (AR)",
            f"{mean_ar:.2f} (±{std_ar:.2f})",
            "ratio",
            ref_ar,
            abnormal=mean_ar > 1.25,
        ),
        _metric_row(
            "ANISOCYTOSIS (RDW-CV)",
            f"{aniso_val:.1f}",
            "%",
            ref_aniso,
            method=f"calculated ({aniso_grade})" if aniso_grade else "calculated",
            abnormal=aniso_val > 14.5,
        ),
    ]
    if "hypochromia" in morph and morph.get("hypochromia") is not None:
        morph_rows.append(
            _metric_row(
                "HYPOCHROMIA INDEX",
                f"{hypo_val:.1f}",
                "%",
                ref_hypo,
                method=f"calibrated ({hypo_grade})" if hypo_grade else "calibrated",
                abnormal=hypo_val > 47.5,
            )
        )

    # Quality warnings / recommendations
    quality_warnings = analysis_data.get("quality_warnings") or []
    warning_items = "".join(f"<li>{_esc(w)}</li>" for w in quality_warnings)
    warnings_block = (
        f'<div class="nb-block"><b>Sample Quality Notice:</b><ul>{warning_items}</ul></div>'
        if warning_items
        else ""
    )

    recs = analysis_data.get("recommendations") or [
        "Perform High-Performance Liquid Chromatography (HPLC) or Hemoglobin Electrophoresis to confirm HbS/HbA levels.",
        "Complete Blood Count (CBC) with Reticulocyte count to evaluate hemolysis severity.",
        "Correlate findings with patient history, family history, and clinical anemia presentation.",
    ]
    recs_html = "".join(f"<li>{_esc(r)}</li>" for r in recs)

    interpretation_lead = (
        "Automated peripheral blood smear morphometry flagged morphological features suggestive of "
        "sickled erythrocytes (drepanocytes). Screening results are non-confirmatory and must be "
        "validated alongside quantitative laboratory testing and clinical history."
        if is_pos
        else "Automated peripheral blood smear morphometry did not detect elevated sickle cell "
        "morphology above the screening threshold. If clinical suspicion remains high (e.g., family "
        "history, anemia, or pain crises), confirm with standard hemoglobin testing."
    )

    # Gallery HTML for Page 2
    gallery_html = ""
    if gallery:
        crop_cards = []
        for i, g in enumerate(gallery[:10], 1):
            crop_b64 = _esc(g.get("crop_b64", ""))
            ar_val = _esc(g.get("aspect_ratio", "-"))
            crop_cards.append(
                f'<div class="crop-card">'
                f'<img src="data:image/jpeg;base64,{crop_b64}" alt="Sickle cell {i}">'
                f'<div class="crop-meta">Cell #{i} &bull; AR: <b>{ar_val}</b></div>'
                f'</div>'
            )
        gallery_html = f"""
        <div class="gallery-section">
            <div class="subhead">Flagged Drepanocyte Morphometry Gallery ({len(gallery[:10])} shown)</div>
            <div class="crop-grid">{''.join(crop_cards)}</div>
        </div>
        """

    has_page_2 = bool(annotated_b64 or gallery_html)
    total_pages = 2 if has_page_2 else 1

    def _masthead() -> str:
        return f"""
        <div class="masthead">
            <div class="masthead-left">
                <div class="report-tag">Automated Screening Report</div>
                <div class="report-sub">Digital Hematology &amp; Erythrocyte Morphometry</div>
            </div>
            <div class="masthead-brand">
                {_logo_svg(54, 40)}
                <div class="brand-text">
                    <div class="brand-name"><span class="brand-crimson">SICKLE</span><span class="brand-navy">SIGHT</span></div>
                    <div class="brand-sub">Blood Smear Morphometry Laboratory</div>
                </div>
            </div>
        </div>
        """

    def _patient_band() -> str:
        return f"""
        <div class="patient-band">
            <div class="patient-col">
                <div class="p-row"><span class="p-key">Name</span><span class="p-colon">:</span><span class="p-val p-strong">{safe_patient_name}</span></div>
                <div class="p-row"><span class="p-key">Age/Gender</span><span class="p-colon">:</span><span class="p-val">{safe_age} / {safe_sex}</span></div>
                <div class="p-row"><span class="p-key">Specimen</span><span class="p-colon">:</span><span class="p-val">Peripheral Blood Smear</span></div>
                <div class="p-row"><span class="p-key">Refer By</span><span class="p-colon">:</span><span class="p-val">{safe_physician}</span></div>
            </div>
            <div class="patient-col">
                <div class="p-row"><span class="p-key">Reg. No.</span><span class="p-colon">:</span><span class="p-val p-strong">{p_id}</span></div>
                <div class="p-row"><span class="p-key">Reported On</span><span class="p-colon">:</span><span class="p-val">{date_str}</span></div>
                <div class="p-row"><span class="p-key">Image Quality</span><span class="p-colon">:</span><span class="p-val">{image_quality}</span></div>
                <div class="p-row"><span class="p-key">Optical Scale</span><span class="p-colon">:</span><span class="p-val">{_esc(scale_um)} &micro;m/px (Sharpness: {_esc(sharpness)})</span></div>
            </div>
        </div>
        """

    def _signoff_and_footer(page_num: int, is_last: bool) -> str:
        end_mark = '<div class="end-report">****End of the report****</div>' if is_last else ""
        bottom_label = "*THIS REPORT IS A VISUAL SCREENING AID AND NOT VALID FOR MEDICO-LEGAL PURPOSES*"
        return f"""
        {end_mark}
        <div class="signoff-wrap">
            <div class="signoff-box">
                <div class="sig-line"></div>
                <div class="sig-name">Pathologist / Laboratory Scientist</div>
                <div class="sig-cred">Review &amp; Confirmation Signature</div>
            </div>
        </div>
        <div class="lab-footer">
            <div class="footer-brand">
                <span class="footer-org">SICKLESIGHT</span>
                <span class="footer-note">Automated Invariant Biophysical &amp; Morphometric Microscopy Screening Engine</span>
            </div>
            <div class="footer-bar">
                <span class="footer-legal">{bottom_label}</span>
                <span class="footer-page">Page : {page_num} | {total_pages}</span>
            </div>
        </div>
        """

    page_2_html = ""
    if has_page_2:
        img_block = (
            f'<div class="evidence-img-wrap">'
            f'<img class="annotated-img" src="data:image/jpeg;base64,{annotated_b64}" alt="Annotated blood smear">'
            f'</div>'
            if annotated_b64
            else ""
        )
        page_2_html = f"""
        <div class="page page-break">
            <div class="watermark">{_logo_svg(320, 240, opacity=0.04)}</div>
            <div class="page-body">
                {_masthead()}
                {_patient_band()}
                <div class="table-header-strip">
                    <div class="strip-title">VISUAL EVIDENCE &amp; MORPHOMETRIC AUDIT</div>
                </div>
                <div class="legend-row">
                    <b>Overlay Legend:</b>
                    <span><i class="swatch" style="background:#009E73;"></i> Normal Discocytes</span>
                    <span><i class="swatch" style="background:#D55E00;"></i> Confirmed Drepanocytes</span>
                    <span><i class="swatch" style="background:#E69F00;"></i> Touching Doublets (Excluded)</span>
                    <span><i class="swatch" style="background:#0072B2;"></i> Elliptocytes / Ovalocytes</span>
                </div>
                {img_block}
                {gallery_html}
            </div>
            {_signoff_and_footer(2, is_last=True)}
        </div>
        """

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Clinical Screening Report - {p_id}</title>
    <style>
        @page {{
            size: A4;
            margin: 10mm 12mm;
        }}
        * {{
            box-sizing: border-box;
        }}
        body {{
            font-family: Georgia, "Times New Roman", Cambria, serif;
            color: #111827;
            background: #e5e7eb;
            margin: 0;
            padding: 20px;
            font-size: 11.5px;
            line-height: 1.42;
        }}
        .print-toolbar {{
            max-width: 794px;
            margin: 0 auto 12px auto;
            display: flex;
            justify-content: flex-end;
            gap: 8px;
        }}
        .print-btn {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            padding: 8px 16px;
            background: #A2102D;
            color: #ffffff;
            border: none;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
        }}
        .print-btn:hover {{
            background: #820c23;
        }}
        .page {{
            position: relative;
            max-width: 794px;
            min-height: 1080px;
            margin: 0 auto 20px auto;
            background: #ffffff;
            padding: 26px 32px 20px 32px;
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.12);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            overflow: hidden;
        }}
        .page-body {{
            position: relative;
            z-index: 1;
        }}
        .watermark {{
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            pointer-events: none;
            z-index: 0;
        }}
        .masthead {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 10px;
            margin-bottom: 10px;
            border-bottom: 1.5px solid #0B2038;
        }}
        .report-tag {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
            color: #0B2038;
        }}
        .report-sub {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 10px;
            color: #4b5563;
            margin-top: 2px;
        }}
        .masthead-brand {{
            display: flex;
            align-items: center;
            gap: 10px;
        }}
        .brand-text {{
            text-align: left;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }}
        .brand-name {{
            font-size: 19px;
            font-weight: 800;
            letter-spacing: 0.03em;
            line-height: 1.05;
        }}
        .brand-crimson {{
            color: #A2102D;
        }}
        .brand-navy {{
            color: #0B2038;
        }}
        .brand-sub {{
            font-size: 9.5px;
            font-weight: 600;
            color: #374151;
            margin-top: 2px;
        }}
        .patient-band {{
            display: grid;
            grid-template-columns: 1.15fr 1fr;
            gap: 24px;
            padding: 6px 0 10px 0;
            font-size: 11.5px;
        }}
        .p-row {{
            display: grid;
            grid-template-columns: 92px 10px 1fr;
            padding: 2px 0;
        }}
        .p-key {{
            font-weight: 700;
            color: #111827;
        }}
        .p-colon {{
            font-weight: 700;
        }}
        .p-val {{
            color: #1f2937;
        }}
        .p-strong {{
            font-weight: 700;
            color: #0B2038;
        }}
        .results-table {{
            width: 100%;
            border-collapse: collapse;
            margin-top: 2px;
        }}
        .results-table thead tr {{
            border-top: 1.5px solid #111827;
            border-bottom: 1.5px solid #111827;
        }}
        .results-table th {{
            padding: 6px 8px;
            text-align: left;
            font-size: 11.5px;
            font-weight: 700;
            color: #111827;
        }}
        .section-row td {{
            padding: 9px 8px 3px 8px;
        }}
        .section-title {{
            font-weight: 700;
            font-size: 11.5px;
            text-decoration: underline;
            color: #0B2038;
        }}
        .sample-type {{
            font-size: 10px;
            color: #374151;
            margin-top: 2px;
        }}
        .subsection-row td {{
            padding: 10px 8px 3px 8px;
            font-weight: 700;
            font-size: 11px;
            color: #0B2038;
            border-top: 1px dashed #d1d5db;
        }}
        .results-table tbody tr td {{
            padding: 4.5px 8px;
            vertical-align: top;
            border-bottom: 1px solid #f3f4f6;
        }}
        .col-param {{
            width: 44%;
        }}
        .param-name {{
            font-size: 11px;
            color: #111827;
        }}
        .method-note {{
            font-size: 9.5px;
            color: #4b5563;
            margin-top: 1px;
        }}
        .res-val {{
            width: 20%;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 11px;
            font-weight: 500;
            color: #111827;
        }}
        .res-abnormal {{
            color: #C81E32;
            font-weight: 700;
        }}
        .res-normal {{
            color: #0F766E;
            font-weight: 700;
        }}
        .col-unit {{
            width: 14%;
            font-size: 11px;
            color: #374151;
        }}
        .col-ref {{
            width: 22%;
            font-size: 11px;
            color: #1f2937;
        }}
        .interpretation-section {{
            margin-top: 16px;
            padding-top: 10px;
            border-top: 1px solid #d1d5db;
        }}
        .interp-title {{
            font-weight: 700;
            font-size: 11.5px;
            margin-bottom: 5px;
            color: #111827;
        }}
        .interp-text {{
            margin: 0 0 8px 0;
            text-indent: 22px;
            font-size: 11px;
            color: #1f2937;
            line-height: 1.5;
        }}
        .interp-list {{
            margin: 4px 0 10px 0;
            padding-left: 22px;
            font-size: 11px;
            color: #1f2937;
            line-height: 1.48;
        }}
        .interp-list li {{
            margin-bottom: 3px;
        }}
        .nb-block {{
            margin-top: 8px;
            padding: 7px 10px;
            background: #fef2f2;
            border-left: 3px solid #C81E32;
            font-size: 10.5px;
            color: #7f1d1d;
        }}
        .nb-block ul {{
            margin: 3px 0 0 0;
            padding-left: 18px;
        }}
        .table-header-strip {{
            border-top: 1.5px solid #111827;
            border-bottom: 1.5px solid #111827;
            padding: 6px 8px;
            margin-bottom: 10px;
        }}
        .strip-title {{
            font-size: 11.5px;
            font-weight: 700;
            color: #0B2038;
        }}
        .legend-row {{
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            align-items: center;
            font-size: 10.5px;
            color: #374151;
            margin-bottom: 10px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }}
        .swatch {{
            display: inline-block;
            width: 9px;
            height: 9px;
            border-radius: 2px;
            margin-right: 4px;
            vertical-align: middle;
        }}
        .evidence-img-wrap {{
            border: 1px solid #d1d5db;
            padding: 6px;
            background: #fafafa;
            text-align: center;
            margin-bottom: 14px;
        }}
        .annotated-img {{
            width: 100%;
            max-height: 460px;
            object-fit: contain;
            display: block;
            margin: 0 auto;
            background: #111827;
        }}
        .subhead {{
            font-weight: 700;
            font-size: 11px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            color: #0B2038;
            margin-bottom: 8px;
            border-bottom: 1px solid #e5e7eb;
            padding-bottom: 3px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }}
        .crop-grid {{
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 8px;
        }}
        .crop-card {{
            border: 1px solid #d1d5db;
            padding: 5px;
            text-align: center;
            background: #ffffff;
        }}
        .crop-card img {{
            width: 100%;
            height: 68px;
            object-fit: contain;
            background: #111827;
            display: block;
        }}
        .crop-meta {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 9.5px;
            color: #374151;
            margin-top: 4px;
        }}
        .end-report {{
            text-align: center;
            font-weight: 700;
            font-size: 11px;
            margin: 14px 0 8px 0;
            color: #111827;
        }}
        .signoff-wrap {{
            position: relative;
            z-index: 1;
            display: flex;
            justify-content: flex-end;
            margin-top: 18px;
            margin-bottom: 10px;
        }}
        .signoff-box {{
            text-align: center;
            width: 220px;
        }}
        .sig-line {{
            border-bottom: 1px solid #4b5563;
            height: 28px;
            margin-bottom: 5px;
        }}
        .sig-name {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 10.5px;
            font-weight: 700;
            color: #0B2038;
        }}
        .sig-cred {{
            font-size: 9.5px;
            color: #4b5563;
        }}
        .lab-footer {{
            position: relative;
            z-index: 1;
            border-top: 1px solid #d1d5db;
            padding-top: 6px;
        }}
        .footer-brand {{
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            margin-bottom: 4px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }}
        .footer-org {{
            font-size: 11px;
            font-weight: 800;
            color: #0B2038;
            letter-spacing: 0.04em;
        }}
        .footer-note {{
            font-size: 9.5px;
            color: #4b5563;
        }}
        .footer-bar {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-top: 2px solid #0B2038;
            padding-top: 4px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-size: 9px;
        }}
        .footer-legal {{
            font-weight: 700;
            color: #111827;
        }}
        .footer-page {{
            font-weight: 600;
            color: #374151;
        }}
        @media print {{
            body {{
                background: #ffffff;
                padding: 0;
            }}
            .no-print {{
                display: none !important;
            }}
            .page {{
                margin: 0;
                padding: 0;
                box-shadow: none;
                min-height: 270mm;
                max-width: none;
            }}
            .page-break {{
                page-break-before: always;
                break-before: page;
            }}
        }}
    </style>
</head>
<body>
    <div class="print-toolbar no-print">
        <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>

    <div class="page">
        <div class="watermark">{_logo_svg(320, 240, opacity=0.04)}</div>
        <div class="page-body">
            {_masthead()}
            {_patient_band()}

            <table class="results-table">
                <thead>
                    <tr>
                        <th>Test Particular</th>
                        <th>Result</th>
                        <th>Unit</th>
                        <th>Biological Reference Interval</th>
                    </tr>
                </thead>
                <tbody>
                    <tr class="section-row">
                        <td colspan="4">
                            <div class="section-title">PERIPHERAL BLOOD SMEAR SCREENING (SCA)</div>
                            <div class="sample-type">Sample Type: WHOLE BLOOD MONOLAYER</div>
                        </td>
                    </tr>
                    {''.join(primary_rows)}
                    <tr class="subsection-row">
                        <td colspan="4">Morphometric Indices</td>
                    </tr>
                    {''.join(morph_rows)}
                </tbody>
            </table>

            <div class="interpretation-section">
                <div class="interp-title">Interpretation:</div>
                <p class="interp-text">{_esc(interpretation_lead)}</p>
                {warnings_block}
                <div class="interp-title" style="margin-top:8px;">Recommended Follow-Up:</div>
                <ol class="interp-list">{recs_html}</ol>
            </div>
        </div>
        {_signoff_and_footer(1, is_last=not has_page_2)}
    </div>

    {page_2_html}
</body>
</html>"""
    return html
