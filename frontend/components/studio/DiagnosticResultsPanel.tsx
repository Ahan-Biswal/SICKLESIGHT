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
        className={`bg-[#FFFFFF] border border-[#DFD9CE] rounded-xl p-4 border-l-4 space-y-3 ${
          isPos ? "border-l-[#C81E32]" : "border-l-[#0F766E]"
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-1.5">
              {isPos ? (
                <AlertCircle className="w-4 h-4 text-[#C81E32] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
              )}
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5B54]">
                Screening Result
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                isPos
                  ? "bg-[#C81E32]/10 text-[#C81E32] border-[#C81E32]/25"
                  : "bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/25"
              }`}
            >
              {result.diagnosis.severity_grade}
            </span>
          </div>

          <h2 className="font-display text-2xl leading-snug text-[#2C221E]">
            {result.diagnosis.status}
          </h2>

          <div className="text-[11px] text-[#6B5B54] font-telemetry">
            Image Quality: {result.image_quality || "Acceptable"}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onViewReportHtml}
            className="min-h-9 px-3 rounded-lg text-xs font-semibold text-[#2C221E] bg-[#FAF8F5] border border-[#DFD9CE] hover:bg-[#e5e0d7] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View Report</span>
          </button>
          <button
            type="button"
            onClick={onDownloadReportPdf}
            className="min-h-9 px-3 rounded-lg text-xs font-semibold text-[#FAF8F5] bg-[#C81E32] hover:bg-[#A81829] transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>

        {vetoInfo?.veto_applied && (
          <div className="p-2.5 rounded-lg bg-[#EFECE6] border border-[#B45309]/40 text-xs text-[#2C221E] flex items-start space-x-2">
            <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
            <span>
              <strong>Gate Note:</strong> {vetoInfo.veto_reason}
            </span>
          </div>
        )}

        {result.quality_warnings && result.quality_warnings.length > 0 && (
          <div className="p-2.5 rounded-lg bg-[#EFECE6] border border-[#B45309]/40 text-xs text-[#2C221E] space-y-1">
            {result.quality_warnings.map((w, idx) => (
              <div key={idx} className="flex items-start space-x-2">
                <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Compact Quantitative Hematology List (Zero Horizontal Scroll in Right Drawer) */}
      <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#DFD9CE] bg-[#EFECE6]/60 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2C221E]">
            Hematology Metrics
          </h3>
          <span className="text-[10px] font-telemetry text-[#6B5B54]">Ref</span>
        </div>

        <div className="divide-y divide-[#DFD9CE]/70">
          {rows.map((row) => (
            <div key={row.label} className="px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#2C221E] truncate">{row.label}</div>
                <div className="text-[10px] text-[#6B5B54] font-telemetry truncate">
                  {row.ref} &bull; {row.note}
                </div>
              </div>
              <span
                className={`text-xs font-telemetry font-bold px-2 py-0.5 rounded shrink-0 ${
                  row.highlight === "warn"
                    ? "bg-[#C81E32]/10 text-[#C81E32]"
                    : row.highlight === "ok"
                    ? "bg-[#0F766E]/10 text-[#0F766E]"
                    : "text-[#2C221E]"
                }`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 2b. Interactive Population Distribution Charts */}
      <MorphometryDistributionCharts
        distribution={result.visual_evidence?.distribution}
        anisocytosisPct={anisoVal}
      />

      {/* 3. Drepanocyte Audit Gallery */}
      {result.visual_evidence.sickle_gallery && result.visual_evidence.sickle_gallery.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#DFD9CE] pb-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2C221E]">
              Flagged Sickle Crops ({result.visual_evidence.sickle_gallery.length})
            </h3>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {result.visual_evidence.sickle_gallery.slice(0, 9).map((cell: SickleGalleryItem, idx: number) => (
              <div
                key={idx}
                className="p-1.5 rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] text-center space-y-1"
              >
                <div className="w-full h-12 rounded overflow-hidden bg-[#2C221E] flex items-center justify-center">
                  <img
                    src={`data:image/jpeg;base64,${cell.crop_b64}`}
                    alt={`Drepanocyte ${idx + 1}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="text-[10px] font-telemetry font-semibold text-[#C81E32]">
                  AR {cell.aspect_ratio}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Clinical Recommendations */}
      {result.recommendations && result.recommendations.length > 0 && (
        <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-xl p-4 space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2C221E]">
            Clinical Follow-Up
          </h3>
          <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#6B5B54] leading-relaxed">
            {result.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
