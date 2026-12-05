"use client";
/* eslint-disable @next/next/no-img-element */

import React from "react";
import { Eye, Download, AlertTriangle, CheckCircle2, AlertCircle } from "lucide-react";
import { DiagnosticResponse, SickleGalleryItem } from "@/app/types";
import { MorphometryDistributionCharts } from "@/components/studio/MorphometryCharts";

interface DiagnosticResultsPanelProps {
  result: DiagnosticResponse;
  onViewReportHtml: () => void;
  onDownloadReportPdf: () => void;
}

export function DiagnosticResultsPanel({
  result,
  onViewReportHtml,
  onDownloadReportPdf,
}: DiagnosticResultsPanelProps) {
  const isPos = result.diagnosis.is_positive;
  const met = result.hematology_metrics;
  const morph = result.morphological_findings;
  const cal = result.calibration;
  const vetoInfo = result.diagnosis.biophysical_veto;

  const normalCount = met.normal_rbc_count ?? 0;
  const sickleCount = met.sickle_cell_count ?? 0;
  const elliptoCount = met.elliptocyte_count ?? morph?.rejected_elliptocytes ?? 0;
  const doubletCount = met.doublet_count ?? morph?.rejected_doublet_pairs ?? 0;
  const anisoVal = Number(morph?.anisocytosis?.value ?? met.anisocytosis_index ?? 0);
  const hypoVal = Number(morph?.hypochromia?.value ?? 0);

  const refs = result.reference_ranges;

  const rows = [
    {
      label: "Sickling Index",
      value: `${met.sickling_index_pct}%`,
      ref: refs?.sickling_index || "< 0.5%",
      note:
        met.sickling_index_pct >= 1.5
          ? "Elevated (>= 1.5% gate)"
          : met.sickling_index_pct >= 0.5
          ? "Borderline (< 1.5% gate)"
          : "Normal",
      highlight: met.sickling_index_pct >= 1.5 ? "warn" : met.sickling_index_pct >= 0.5 ? "neutral" : "ok",
    },
    {
      label: "Total Erythrocytes Analyzed",
      value: met.total_rbc_count.toLocaleString(),
      ref: "50 - 500 / field",
      note: met.total_rbc_count < 50 ? "Low density" : "Adequate",
      highlight: met.total_rbc_count < 50 ? "warn" : "neutral",
    },
    {
      label: "Confirmed Sickle Cells",
      value: String(sickleCount),
      ref: "0 cells",
      note: sickleCount > 0 ? "Pointed crescent shape" : "None detected",
      highlight: sickleCount > 0 ? "warn" : "ok",
    },
    {
      label: "Normal Red Blood Cells",
      value: String(normalCount),
      ref: "> 50% of field",
      note: "Healthy round cells",
      highlight: "neutral",
    },
    {
      label: "Oval / Elliptical Cells",
      value: String(elliptoCount),
      ref: "< 5%",
      note: "Smooth rounded ends",
      highlight: "neutral",
    },
    {
      label: "Touching Cell Pairs",
      value: String(doubletCount),
      ref: "-",
      note: "Excluded overlapping cells",
      highlight: "neutral",
    },
    {
      label: "Mean Circularity (CSF)",
      value: `${met.mean_circularity} (\u00b1${met.std_circularity})`,
      ref: refs?.circularity || "0.85 - 1.00",
      note: "Form factor",
      highlight: "neutral",
    },
    {
      label: "Mean Aspect Ratio",
      value: `${met.mean_aspect_ratio} (\u00b1${met.std_aspect_ratio})`,
      ref: refs?.aspect_ratio || "1.00 - 1.25",
      note: "Elongation ratio",
      highlight: "neutral",
    },
    {
      label: "Anisocytosis (RDW-CV)",
      value: `${anisoVal.toFixed(1)}%`,
      ref: refs?.anisocytosis || "11.5 - 14.5%",
      note: morph?.anisocytosis?.grade || (anisoVal > 14.5 ? "Elevated" : "Normal"),
      highlight: anisoVal > 14.5 ? "warn" : "ok",
    },
    {
      label: "Hypochromia Index",
      value: `${hypoVal.toFixed(1)}%`,
      ref: refs?.hypochromia || "<= 47.5% (Calibrated)",
      note: morph?.hypochromia?.grade || (hypoVal > 47.5 ? "Elevated" : "Normal"),
      highlight: hypoVal > 47.5 ? "warn" : "ok",
    },
    {
      label: "Optical Calibration Scale",
      value: cal ? `${cal.scale_um_per_px} \u00b5m/px` : "0.2500 \u00b5m/px",
      ref: "Auto-scaled",
      note: cal
        ? cal.used_fallback
          ? "Nominal fallback scale"
          : "Zoom calibrated"
        : "Zoom calibrated",
      highlight: cal?.used_fallback ? "warn" : "neutral",
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Primary Diagnostic Finding Card */}
      <div
        className={`bg-white border border-slate-200 rounded-xl shadow-xs p-5 border-l-4 ${
          isPos ? "border-l-rose-600" : "border-l-emerald-600"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2">
              {isPos ? (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              )}
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Screening Assessment
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                  isPos
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                {result.diagnosis.severity_grade}
              </span>
            </div>

            <h2 className="text-xl font-bold text-slate-900">{result.diagnosis.status}</h2>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              <span>
                Concordance:{" "}
                <strong className="text-slate-900">{result.diagnosis.screening_agreement}</strong>
              </span>
              <span className="text-slate-300">&bull;</span>
              <span>Image Quality: {result.image_quality || "Acceptable"}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onViewReportHtml}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Report</span>
            </button>
            <button
              type="button"
              onClick={onDownloadReportPdf}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {vetoInfo?.veto_applied && (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Biophysical Veto Gate:</strong> {vetoInfo.veto_reason}
            </span>
          </div>
        )}

        {result.quality_warnings && result.quality_warnings.length > 0 && (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            {result.quality_warnings.map((w, idx) => (
              <div key={idx} className="flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Normalized Quantitative Hematology Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Quantitative Hematology Metrics</h3>
          <span className="text-xs text-slate-500">Summary Table</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Parameter</th>
                <th className="px-4 py-2.5 font-semibold">Observed</th>
                <th className="px-4 py-2.5 font-semibold">Reference</th>
                <th className="px-4 py-2.5 font-semibold">Interpretation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-medium text-slate-800">{row.label}</td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-900 tabular-nums">
                    {row.value}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-slate-500">{row.ref}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                        row.highlight === "warn"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : row.highlight === "ok"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "text-slate-600"
                      }`}
                    >
                      {row.note}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2b. Interactive Population Distribution Charts (#1 & #2) */}
      <MorphometryDistributionCharts
        distribution={result.visual_evidence?.distribution}
        anisocytosisPct={anisoVal}
      />

      {/* 3. Drepanocyte Audit Gallery */}
      {result.visual_evidence.sickle_gallery && result.visual_evidence.sickle_gallery.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Flagged Sickle Cell Crops ({result.visual_evidence.sickle_gallery.length})
            </h3>
            <span className="text-xs text-slate-500">Individual cell previews</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {result.visual_evidence.sickle_gallery.slice(0, 12).map((cell: SickleGalleryItem, idx: number) => (
              <div
                key={idx}
                className="p-2 rounded-lg border border-slate-200 bg-slate-50 text-center space-y-1"
              >
                <div className="w-full h-14 rounded overflow-hidden bg-slate-900 flex items-center justify-center">
                  <img
                    src={`data:image/jpeg;base64,${cell.crop_b64}`}
                    alt={`Drepanocyte ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-[11px] font-mono font-semibold text-rose-700">
                  AR {cell.aspect_ratio}
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  CSF {cell.circularity}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Clinical Recommendations */}
      {result.recommendations && result.recommendations.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">Clinical Follow-Up</h3>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 leading-relaxed">
            {result.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
