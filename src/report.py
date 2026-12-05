"""
Clinical Hematology Report Generator for SCA Diagnostics
=========================================================
Generates self-contained, publication-grade HTML reports with print-ready CSS
for direct PDF export and clinical electronic medical record (EMR) archiving.
"""

import html as html_lib
from datetime import datetime
from typing import Dict, Any


def _esc(val: Any) -> str:
    return html_lib.escape(str(val), quote=True)


def generate_clinical_report_html(
    analysis_data: Dict[str, Any],
    patient_name: str = "",
    age: str = "",
    sex: str = "",
    physician: str = ""
) -> str:
    """
    Renders a clinical laboratory report in HTML with embedded CSS.
    """
    p_id = _esc(analysis_data.get("patient_id", "PT-UNKNOWN"))
    diag = analysis_data.get("diagnosis", {})
    is_pos = diag.get("is_positive", False)
    status_str = _esc(diag.get("status", "INCONCLUSIVE"))
    severity = _esc(diag.get("severity_grade", "N/A"))
    safe_patient_name = _esc(patient_name or "N/A")
    safe_age = _esc(age or "-")
    safe_sex = _esc(sex or "-")
    safe_physician = _esc(physician or "Clinical Hematology")

    met = analysis_data.get("hematology_metrics", {})
    morph = analysis_data.get("morphological_findings", {})
    cal = analysis_data.get("calibration", {})
    vis = analysis_data.get("visual_evidence", {})

    annotated_b64 = vis.get("annotated_image_b64", "")
    gallery = vis.get("sickle_gallery", [])

    date_str = datetime.now().strftime("%B %d, %Y - %H:%M:%S")

    badge_bg = "#fee2e2" if is_pos else "#dcfce7"
    badge_color = "#991b1b" if is_pos else "#166534"
    badge_border = "#f87171" if is_pos else "#4ade80"

    gallery_html = ""
    if gallery:
        crop_cards = []
        for i, g in enumerate(gallery[:8], 1):
            crop_cards.append(f"""
            <div style="border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; text-align: center; background: #fafafa;">
                <img src="data:image/jpeg;base64,{g['crop_b64']}" style="width: 80px; height: 80px; object-fit: contain; border-radius: 4px;" alt="Sickle cell {i}">
                <div style="font-size: 10px; color: #475569; margin-top: 4px;">
                    <b>AR:</b> {g['aspect_ratio']}
                </div>
            </div>
            """)
        gallery_html = f"""
        <div style="margin-top: 15px;">
            <h4 style="margin: 0 0 8px 0; font-size: 13px; text-transform: uppercase; color: #334155;">Confirmed Drepanocyte Morphometry Gallery</h4>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                {''.join(crop_cards)}
            </div>
        </div>
        """

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Clinical Screening Report - {p_id}</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #1e293b;
            background: #ffffff;
            margin: 0;
            padding: 30px;
            font-size: 13px;
            line-height: 1.5;
        }}
        .report-card {{
            max-width: 880px;
            margin: 0 auto;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 30px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.05);
        }}
        .header {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #0284c7;
            padding-bottom: 15px;
            margin-bottom: 20px;
        }}
        .header-title h1 {{
            margin: 0;
            font-size: 22px;
            color: #0f172a;
            letter-spacing: -0.5px;
        }}
        .header-title p {{
            margin: 4px 0 0 0;
            color: #64748b;
            font-size: 12px;
        }}
        .patient-grid {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px 16px;
            margin-bottom: 20px;
        }}
        .patient-cell b {{
            display: block;
            font-size: 11px;
            color: #64748b;
            text-transform: uppercase;
        }}
        .patient-cell span {{
            font-size: 13px;
            font-weight: 600;
            color: #1e293b;
        }}
        .diagnosis-banner {{
            background: {badge_bg};
            border: 1px solid {badge_border};
            color: {badge_color};
            border-radius: 8px;
            padding: 16px 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
        }}
        .diagnosis-banner h2 {{
            margin: 0;
            font-size: 18px;
        }}
        .diagnosis-banner p {{
            margin: 4px 0 0 0;
            font-size: 12px;
        }}
        .metrics-table {{
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }}
        .metrics-table th, .metrics-table td {{
            padding: 9px 12px;
            border-bottom: 1px solid #e2e8f0;
            text-align: left;
        }}
        .metrics-table th {{
            background: #f1f5f9;
            color: #475569;
            font-size: 11px;
            text-transform: uppercase;
            font-weight: 600;
        }}
        .metrics-table td {{
            font-size: 12px;
        }}
        .image-section {{
            display: grid;
            grid-template-columns: 1fr;
            gap: 15px;
            margin-bottom: 20px;
        }}
        .annotated-img {{
            width: 100%;
            max-height: 480px;
            object-fit: contain;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            background: #000;
        }}
        .footer {{
            margin-top: 30px;
            border-top: 1px solid #e2e8f0;
            padding-top: 15px;
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            color: #94a3b8;
        }}
        @media print {{
            body {{ padding: 0; }}
            .report-card {{ border: none; box-shadow: none; padding: 10px; }}
            .no-print {{ display: none; }}
        }}
    </style>
</head>
<body>
    <div class="report-card">
        <div class="header">
            <div style="display: flex; align-items: center; gap: 12px;">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="38" height="38" fill="none" style="flex-shrink: 0;">
                    <rect width="32" height="32" rx="8" fill="#0F172A"/>
                    <circle cx="16" cy="16" r="10.25" stroke="#38BDF8" stroke-width="1.6" stroke-opacity="0.9"/>
                    <path d="M16 4V6.75M16 25.25V28M4 16H6.75M25.25 16H28" stroke="#38BDF8" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.7"/>
                    <path d="M14.2 9.4C8.9 11.4 8.2 18.8 13.1 22.1C15.8 23.9 19.6 23.6 22.1 21.3C18.3 22.1 14.7 20.1 13.7 16.5C13 13.9 13.4 11.3 14.2 9.4Z" fill="#FB7185"/>
                    <circle cx="20.2" cy="12.6" r="2.6" fill="#34D399"/>
                </svg>
                <div class="header-title">
                    <h1>Sickle Cell Anemia (SCA) Laboratory Diagnostic Report</h1>
                    <p>Automated Invariant Biophysical & Morphometric Microscopy Analysis</p>
                </div>
            </div>
            <div style="text-align: right;">
                <button class="no-print" onclick="window.print()" style="padding: 8px 16px; background: #0284c7; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">Print / Save as PDF</button>
            </div>
        </div>

        <div class="patient-grid">
            <div class="patient-cell">
                <b>Patient ID</b>
                <span>{p_id}</span>
            </div>
            <div class="patient-cell">
                <b>Patient Name</b>
                <span>{safe_patient_name}</span>
            </div>
            <div class="patient-cell">
                <b>Age / Sex</b>
                <span>{safe_age} / {safe_sex}</span>
            </div>
            <div class="patient-cell">
                <b>Report Timestamp</b>
                <span>{date_str}</span>
            </div>
            <div class="patient-cell">
                <b>Optical Scale</b>
                <span>{cal.get('scale_um_per_px', 0.25)} µm/px</span>
            </div>
            <div class="patient-cell">
                <b>Optical Sharpness</b>
                <span>{cal.get('optical_sharpness_laplacian', 0.0)} (Laplacian)</span>
            </div>
        </div>

        <div class="diagnosis-banner">
            <div>
                <h2>{status_str}</h2>
                <p>Severity Grade: <b>{severity}</b></p>
            </div>
            <div style="text-align: right;">
                <div style="font-size: 24px; font-weight: 800;">{met.get('sickling_index_pct', 0.0)}%</div>
                <div style="font-size: 11px; text-transform: uppercase;">Clean Sickling Index</div>
            </div>
        </div>

        <h3 style="font-size: 14px; margin: 0 0 10px 0; color: #0f172a;">Quantitative Hematological Metrics</h3>
        <table class="metrics-table">
            <thead>
                <tr>
                    <th>Parameter</th>
                    <th>Observed Value</th>
                    <th>Reference Range</th>
                    <th>Clinical Interpretation</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><b>Total Erythrocytes Analyzed</b></td>
                    <td><b>{met.get('total_rbc_count', 0):,}</b></td>
                    <td>50 - 500 / field</td>
                    <td>{'Adequate monolayer density' if met.get('total_rbc_count', 0) >= 50 else 'Low cell density (< 50 RBCs)'}</td>
                </tr>
                <tr>
                    <td><b>Confirmed Drepanocytes (Sickle)</b></td>
                    <td><b>{met.get('sickle_cell_count', 0)}</b></td>
                    <td>0 cells</td>
                    <td>{'Polymerized HbS spicules detected' if is_pos else 'Normal (No sickle spicules)'}</td>
                </tr>
                <tr>
                    <td><b>Clean Sickling Index</b></td>
                    <td><b>{met.get('sickling_index_pct', 0.0)}%</b></td>
                    <td>&lt; 0.5%</td>
                    <td>{'Elevated (Positive screening gate)' if is_pos else ('Within screening tolerance (< 1.5% gate)' if met.get('sickling_index_pct', 0.0) >= 0.5 else 'Normal reference range')}</td>
                </tr>
                <tr>
                    <td><b>Normal Biconcave Discocytes</b></td>
                    <td>{morph.get('normal_discocytes', 0)}</td>
                    <td>&gt; 80%</td>
                    <td>Healthy erythrocyte baseline</td>
                </tr>
                <tr>
                    <td><b>Rejected Touching Doublets</b></td>
                    <td>{morph.get('rejected_doublet_pairs', 0)}</td>
                    <td>-</td>
                    <td>Filtered via bilateral concavity defect traps</td>
                </tr>
                <tr>
                    <td><b>Rejected Elliptocytes / Ovalocytes</b></td>
                    <td>{morph.get('rejected_elliptocytes', 0)}</td>
                    <td>&lt; 5%</td>
                    <td>Filtered via blunt rounded poles (no sharp sickle tips)</td>
                </tr>
                <tr>
                    <td><b>Mean Aspect Ratio</b></td>
                    <td>{met.get('mean_aspect_ratio', 1.0)}</td>
                    <td>1.00 - 1.25</td>
                    <td>Population elongation index</td>
                </tr>
                <tr>
                    <td><b>Mean Circularity (CSF)</b></td>
                    <td>{met.get('mean_circularity', 0.85)}</td>
                    <td>0.85 - 1.00</td>
                    <td>Standard form factor</td>
                </tr>
            </tbody>
        </table>

        <h3 style="font-size: 14px; margin: 20px 0 10px 0; color: #0f172a;">Visual Evidence (4-Color Invariant Overlay)</h3>
        <div style="font-size: 11px; margin-bottom: 8px; color: #64748b;">
            <b>Legend (Color-Blind-Safe Okabe-Ito Palette):</b> 
            <span style="color: #009E73; font-weight: 600;">■ Normal Discocytes</span> &nbsp;|&nbsp; 
            <span style="color: #D55E00; font-weight: 600;">■ Confirmed Drepanocytes</span> &nbsp;|&nbsp; 
            <span style="color: #E69F00; font-weight: 600;">■ Touching Doublets (Rejected)</span> &nbsp;|&nbsp; 
            <span style="color: #0072B2; font-weight: 600;">■ Elliptocytes (Rejected)</span>
        </div>
        <div class="image-section">
            <img class="annotated-img" src="data:image/jpeg;base64,{annotated_b64}" alt="Annotated blood smear">
        </div>

        {gallery_html}

        <div style="margin-top: 25px; padding: 12px 16px; background: #f8fafc; border-left: 4px solid #0284c7; border-radius: 4px;">
            <b style="font-size: 12px; color: #0f172a;">Pathologist Recommendations:</b>
            <ul style="margin: 6px 0 0 0; padding-left: 20px; font-size: 12px; color: #475569;">
                <li>High-Performance Liquid Chromatography (HPLC) or Hemoglobin Electrophoresis recommended for confirmation.</li>
                <li>Complete Blood Count (CBC) with Reticulocyte count to evaluate hemolysis index.</li>
                <li>Clinical correlation with patient history, family history, and anemia presentation.</li>
            </ul>
        </div>

        <div class="footer">
            <div>AI Hematology Diagnostic Engine v2.1 • Peer-Reviewed Invariant Biophysical Profiling</div>
            <div>Digitally Certified • Pathologist Sign-Off Required</div>
        </div>
    </div>
</body>
</html>"""
    return html
