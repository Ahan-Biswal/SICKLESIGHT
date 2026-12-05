"use client";

import React, { useState } from "react";
import { BatchItem, DistributionData } from "@/app/types";

interface HistogramChartProps {
  title: string;
  subtitle: string;
  bins: number[];
  labels: string[];
  getBarColor: (index: number) => string;
  showCurve?: boolean;
  cutoffIndex?: number;
  cutoffLabel?: string;
}

function HistogramChart({
  title,
  subtitle,
  bins,
  labels,
  getBarColor,
  showCurve = false,
  cutoffIndex,
  cutoffLabel,
}: HistogramChartProps) {
  const total = bins.reduce((a, b) => a + b, 0);
  const peakIdx = bins.reduce((best, val, idx, arr) => (val > arr[best] ? idx : best), 0);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (bins.length === 0 || total === 0) return null;

  const shownIdx = activeIdx !== null && activeIdx < bins.length ? activeIdx : peakIdx;
  const shownCount = bins[shownIdx] ?? 0;
  const shownPct = total > 0 ? ((shownCount / total) * 100).toFixed(1) : "0.0";
  const maxVal = Math.max(1, ...bins);

  const w = 320;
  const h = 112;
  const padL = 8;
  const padR = 8;
  const padT = 14;
  const padB = 20;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const step = plotW / bins.length;
  const barW = Math.max(8, step - 4);

  const points = bins.map((v, i) => {
    const x = padL + i * step + step / 2;
    const y = padT + plotH - (v / maxVal) * plotH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPath =
    points.length > 1
      ? `M ${padL + step / 2},${padT + plotH} L ${points.join(" L ")} L ${
          padL + (bins.length - 0.5) * step
        },${padT + plotH} Z`
      : "";

  return (
    <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-slate-900">{title}</h4>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
        </div>
        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-700 shrink-0 tabular-nums">
          {labels[shownIdx]}: <strong>{shownCount}</strong> ({shownPct}%)
        </span>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-32 select-none overflow-visible"
        role="img"
        aria-label={`${title} histogram`}
        onMouseLeave={() => setActiveIdx(null)}
      >
        {/* Subtle horizontal reference grid */}
        <line x1={padL} y1={padT + plotH * 0.5} x2={w - padR} y2={padT + plotH * 0.5} stroke="#e2e8f0" strokeDasharray="3 3" />
        <line x1={padL} y1={padT + plotH} x2={w - padR} y2={padT + plotH} stroke="#cbd5e1" />

        {showCurve && areaPath && (
          <>
            <path d={areaPath} fill="#0284c7" fillOpacity={0.12} />
            <polyline fill="none" stroke="#0284c7" strokeWidth="1.75" points={points.join(" ")} />
          </>
        )}

        {bins.map((val, i) => {
          const bh = Math.max(val > 0 ? 2 : 0, (val / maxVal) * plotH);
          const bx = padL + i * step + (step - barW) / 2;
          const by = padT + plotH - bh;
          const isSelected = i === shownIdx;
          return (
            <g
              key={i}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(i)}
              onClick={() => setActiveIdx(i === activeIdx ? null : i)}
            >
              {/* Full-height invisible hit target for easy touch tapping */}
              <rect x={padL + i * step} y={padT} width={step} height={plotH + padB} fill="transparent" />
              <rect
                x={bx}
                y={by}
                width={barW}
                height={bh}
                rx={2}
                fill={getBarColor(i)}
                fillOpacity={isSelected ? 1 : 0.8}
                stroke={isSelected ? "#0f172a" : "none"}
                strokeWidth={isSelected ? 1 : 0}
              >
                <title>{`${labels[i]}: ${val} cells`}</title>
              </rect>
            </g>
          );
        })}

        {cutoffIndex !== undefined && cutoffIndex > 0 && cutoffIndex < bins.length && (
          <g>
            <line
              x1={padL + cutoffIndex * step}
              y1={padT - 2}
              x2={padL + cutoffIndex * step}
              y2={padT + plotH}
              stroke="#D55E00"
              strokeWidth="1.25"
              strokeDasharray="3 2"
            />
            {cutoffLabel && (
              <text
                x={padL + cutoffIndex * step + 3}
                y={padT + 8}
                fontSize="8.5"
                fontWeight="600"
                fill="#D55E00"
              >
                {cutoffLabel}
              </text>
            )}
          </g>
        )}

        {/* Sparse x-axis labels (first, middle, last) to prevent crowding on phones */}
        <text x={padL + 2} y={h - 4} fontSize="9" fill="#64748b">
          {labels[0]}
        </text>
        <text x={w / 2} y={h - 4} textAnchor="middle" fontSize="9" fill="#64748b">
          {labels[Math.floor(labels.length / 2)]}
        </text>
        <text x={w - padR - 2} y={h - 4} textAnchor="end" fontSize="9" fill="#64748b">
          {labels[labels.length - 1]}
        </text>
      </svg>
    </div>
  );
}

export function MorphometryDistributionCharts({
  distribution,
  anisocytosisPct,
}: {
  distribution?: DistributionData;
  anisocytosisPct?: number;
}) {
  if (!distribution) return null;
  const { circularity_bins = [], aspect_ratio_bins = [], diameter_bins = [], diameter_edges = [] } =
    distribution;

  if (circularity_bins.length === 0 && aspect_ratio_bins.length === 0 && diameter_bins.length === 0) {
    return null;
  }

  const diamLabels = diameter_bins.map((_, i) =>
    diameter_edges.length > i + 1
      ? `${diameter_edges[i]}–${diameter_edges[i + 1]} µm`
      : `Bin ${i + 1}`
  );
  const circLabels = circularity_bins.map((_, i) => `${(i * 0.1).toFixed(1)}–${((i + 1) * 0.1).toFixed(1)}`);
  const arLabels = aspect_ratio_bins.map(
    (_, i) => `${(1.0 + i * 0.3).toFixed(1)}–${(1.3 + i * 0.3).toFixed(1)}`
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2.5">
        <h3 className="text-sm font-semibold text-slate-900">Erythrocyte Population Distributions</h3>
        <span className="text-xs text-slate-500">
          Hover or tap bars to inspect counts{anisocytosisPct != null ? ` • RDW-CV ${anisocytosisPct.toFixed(1)}%` : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <HistogramChart
          title="1. RBC Diameter Curve"
          subtitle="Calibrated size profile (µm)"
          bins={diameter_bins}
          labels={diamLabels}
          showCurve
          getBarColor={(i) => {
            const mid =
              diameter_edges.length > i + 1
                ? (diameter_edges[i] + diameter_edges[i + 1]) / 2
                : 7.8;
            return mid >= 6.0 && mid <= 9.0 ? "#009E73" : "#0284c7";
          }}
        />

        <HistogramChart
          title="2. Circularity (CSF)"
          subtitle="Round (0.8–1.0) vs Sickle (≤ 0.6)"
          bins={circularity_bins}
          labels={circLabels}
          cutoffIndex={6}
          cutoffLabel="≤0.6"
          getBarColor={(i) => (i < 6 ? "#D55E00" : i >= 8 ? "#009E73" : "#0284c7")}
        />

        <HistogramChart
          title="3. Aspect Ratio (AR)"
          subtitle="Normal (1.0–1.6) vs Elongated (≥ 1.9)"
          bins={aspect_ratio_bins}
          labels={arLabels}
          cutoffIndex={3}
          cutoffLabel="≥1.9"
          getBarColor={(i) => (i >= 3 ? "#D55E00" : i < 2 ? "#009E73" : "#0284c7")}
        />
      </div>
    </div>
  );
}

export function BatchCohortTriagePlot({
  items,
  onInspectItem,
}: {
  items: BatchItem[];
  onInspectItem: (item: BatchItem) => void;
}) {
  const completed = items
    .filter((i) => i.status === "completed" && i.result?.hematology_metrics)
    .sort(
      (a, b) =>
        (b.result?.hematology_metrics.sickling_index_pct || 0) -
        (a.result?.hematology_metrics.sickling_index_pct || 0)
    );

  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (completed.length === 0) return null;

  const activeItem = completed.find((it) => it.id === hoveredId) || completed[0];
  const maxSi = Math.max(
    3.0,
    ...completed.map((it) => it.result?.hematology_metrics.sickling_index_pct || 0)
  );
  const w = Math.max(360, completed.length * 46 + 48);
  const h = 132;
  const padL = 34;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const step = plotW / completed.length;
  const barW = Math.min(32, Math.max(12, step - 10));

  const yForSi = (si: number) => padT + plotH - (Math.min(si, maxSi) / maxSi) * plotH;
  const yBorder = yForSi(0.5);
  const yPos = yForSi(1.5);

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-4 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Batch Cohort Sickling Triage</h3>
          <p className="text-xs text-slate-500">
            Sorted by Sickling Index (%) &bull; Click or tap any bar to inspect smear
          </p>
        </div>
        <div className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 shrink-0 tabular-nums">
          <strong>{activeItem.patientId}</strong>:{" "}
          {activeItem.result?.hematology_metrics.sickling_index_pct}% SI &bull;{" "}
          {activeItem.result?.diagnosis.severity_grade}
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          style={{ minWidth: `${Math.min(w, 600)}px` }}
          className="w-full h-36 select-none"
          role="img"
          aria-label="Batch cohort sickling index chart"
        >
          {/* Reference threshold lines */}
          <line x1={padL} y1={yBorder} x2={w - padR} y2={yBorder} stroke="#E69F00" strokeDasharray="4 3" />
          <text x={padL - 4} y={yBorder + 3} textAnchor="end" fontSize="8.5" fill="#b45309">
            0.5%
          </text>

          <line x1={padL} y1={yPos} x2={w - padR} y2={yPos} stroke="#D55E00" strokeDasharray="4 3" />
          <text x={padL - 4} y={yPos + 3} textAnchor="end" fontSize="8.5" fontWeight="600" fill="#D55E00">
            1.5%
          </text>

          <line x1={padL} y1={padT + plotH} x2={w - padR} y2={padT + plotH} stroke="#cbd5e1" />

          {completed.map((it, i) => {
            const si = it.result?.hematology_metrics.sickling_index_pct || 0;
            const isPos = it.result?.diagnosis.is_positive;
            const yTop = yForSi(si);
            const bh = Math.max(si > 0 ? 3 : 1.5, padT + plotH - yTop);
            const bx = padL + i * step + (step - barW) / 2;
            const color = isPos || si >= 1.5 ? "#D55E00" : si >= 0.5 ? "#E69F00" : "#009E73";
            const isSelected = it.id === activeItem.id;

            return (
              <g
                key={it.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(it.id)}
                onClick={() => {
                  setHoveredId(it.id);
                  onInspectItem(it);
                }}
              >
                <rect x={padL + i * step} y={padT} width={step} height={plotH + padB} fill="transparent" />
                <rect
                  x={bx}
                  y={padT + plotH - bh}
                  width={barW}
                  height={bh}
                  rx={3}
                  fill={color}
                  fillOpacity={isSelected ? 1 : 0.85}
                  stroke={isSelected ? "#0f172a" : "none"}
                  strokeWidth={isSelected ? 1.2 : 0}
                >
                  <title>{`${it.patientId}: ${si}% SI (${it.result?.diagnosis.severity_grade})`}</title>
                </rect>
                <text
                  x={bx + barW / 2}
                  y={h - 8}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#475569"
                >
                  {it.patientId.length > 8 ? `${it.patientId.slice(0, 7)}…` : it.patientId}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
