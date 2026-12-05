"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useRef, useEffect } from "react";
import { BatchItem } from "@/app/types";
import { BatchCohortTriagePlot } from "@/components/studio/MorphometryCharts";

interface BatchScreeningWorkspaceProps {
  batchItems: BatchItem[];
  selectedBatchIds: string[];
  bulkPatientId: string;
  setBulkPatientId: (val: string) => void;
  bulkPatientName: string;
  setBulkPatientName: (val: string) => void;
  previewModalItem: BatchItem | null;
  setPreviewModalItem: React.Dispatch<React.SetStateAction<BatchItem | null>>;
  isBatchRunning: boolean;
  batchCompletedCount: number;
  batchFilter: "all" | "positive" | "negative" | "error";
  setBatchFilter: (f: "all" | "positive" | "negative" | "error") => void;
  onAddBatchFiles: (files: FileList | File[]) => void;
  onRunBatchAnalysis: () => void;
  onStopBatch: () => void;
  onExportCsv: () => void;
  onClearBatch: () => void;
  onToggleSelectAll: () => void;
  onToggleSelectItem: (id: string) => void;
  onUpdateBatchItem: (id: string, updates: Partial<BatchItem>) => void;
  onApplyBulkMetadata: (target: "selected" | "empty") => void;
  onInspectBatchItem: (item: BatchItem) => void;
  onRemoveBatchItem: (id: string) => void;
}

export function BatchScreeningWorkspace({
  batchItems,
  selectedBatchIds,
  bulkPatientId,
  setBulkPatientId,
  bulkPatientName,
  setBulkPatientName,
  previewModalItem,
  setPreviewModalItem,
  isBatchRunning,
  batchCompletedCount,
  batchFilter,
  setBatchFilter,
  onAddBatchFiles,
  onRunBatchAnalysis,
  onStopBatch,
  onExportCsv,
  onClearBatch,
  onToggleSelectAll,
  onToggleSelectItem,
  onUpdateBatchItem,
  onApplyBulkMetadata,
  onInspectBatchItem,
  onRemoveBatchItem,
}: BatchScreeningWorkspaceProps) {
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!previewModalItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewModalItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewModalItem, setPreviewModalItem]);

  const filteredItems = batchItems.filter((item) => {
    if (batchFilter === "positive") return item.result?.diagnosis.is_positive;
    if (batchFilter === "negative")
      return item.status === "completed" && !item.result?.diagnosis.is_positive;
    if (batchFilter === "error") return item.status === "error";
    return true;
  });

  const completedWithMetrics = batchItems.filter((i) => i.result?.hematology_metrics);
  const meanSicklingIndex =
    completedWithMetrics.length === 0
      ? "\u2014"
      : `${(
          completedWithMetrics.reduce(
            (acc, it) => acc + (it.result?.hematology_metrics.sickling_index_pct || 0),
            0
          ) / completedWithMetrics.length
        ).toFixed(1)}%`;

  const progressPct =
    batchItems.length > 0 ? Math.round((batchCompletedCount / batchItems.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Total Queue</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{batchItems.length}</div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Positive (SCD)</div>
          <div className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
            {batchItems.filter((i) => i.result?.diagnosis.is_positive).length}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Negative (Normal)</div>
          <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {batchItems.filter((i) => i.status === "completed" && !i.result?.diagnosis.is_positive).length}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">Mean Sickling Index</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">{meanSicklingIndex}</div>
        </div>
      </div>

      {/* Batch Cohort Sickling Triage Plot (#4) */}
      <BatchCohortTriagePlot items={batchItems} onInspectItem={onInspectBatchItem} />

      {/* Progress Bar */}
      {isBatchRunning && (
        <div className="bg-white border border-sky-200 rounded-xl p-4 space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">
              Screening {batchCompletedCount} of {batchItems.length} smears...
            </span>
            <div className="flex items-center space-x-3">
              <span className="font-mono font-semibold text-sky-700">{progressPct}%</span>
              <button
                type="button"
                onClick={onStopBatch}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Stop
              </button>
            </div>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-sky-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={batchFileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              if (e.target.files) onAddBatchFiles(e.target.files);
              if (batchFileInputRef.current) batchFileInputRef.current.value = "";
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => batchFileInputRef.current?.click()}
            disabled={isBatchRunning}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            + Add Smear Images
          </button>

          <button
            type="button"
            onClick={onRunBatchAnalysis}
            disabled={
              isBatchRunning ||
              batchItems.length === 0 ||
              batchItems.every((i) => i.status === "completed")
            }
            className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isBatchRunning
              ? "Screening Batch..."
              : `Run Batch Screening (${batchItems.filter((i) => i.status !== "completed").length})`}
          </button>

          {batchItems.some((i) => i.status === "completed") && (
            <button
              type="button"
              onClick={onExportCsv}
              className="px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
            >
              Export CSV
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setBatchFilter("all")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                batchFilter === "all" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
              }`}
            >
              All ({batchItems.length})
            </button>
            <button
              type="button"
              onClick={() => setBatchFilter("positive")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                batchFilter === "positive" ? "bg-white text-rose-700 shadow-xs" : "text-slate-600"
              }`}
            >
              Positive ({batchItems.filter((i) => i.result?.diagnosis.is_positive).length})
            </button>
            <button
              type="button"
              onClick={() => setBatchFilter("negative")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                batchFilter === "negative"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Normal (
              {batchItems.filter((i) => i.status === "completed" && !i.result?.diagnosis.is_positive).length}
              )
            </button>
          </div>

          {batchItems.length > 0 && (
            <button
              type="button"
              onClick={onClearBatch}
              disabled={isBatchRunning}
              className="text-xs font-medium text-rose-600 hover:text-rose-700 px-2 py-1 cursor-pointer disabled:opacity-50"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Queue Empty State or Table */}
      {batchItems.length === 0 ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files) onAddBatchFiles(e.dataTransfer.files);
          }}
          onClick={() => batchFileInputRef.current?.click()}
          className="bg-white border-2 border-dashed border-slate-300 hover:border-sky-400 rounded-xl p-12 text-center cursor-pointer transition-colors space-y-2"
        >
          <div className="text-sm font-semibold text-slate-800">
            Drop multiple blood smear images here, or click to browse
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Queue multiple peripheral blood smears for automated screening, Patient ID assignment, and
            CSV summary export.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick Patient Tagging */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Quick Patient Tagging</span> (
              {selectedBatchIds.length} of {batchItems.length} selected)
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={bulkPatientId}
                onChange={(e) => setBulkPatientId(e.target.value)}
                placeholder="Patient ID *"
                className="px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 w-full sm:w-40 focus:outline-none focus:border-sky-500"
              />
              <input
                type="text"
                value={bulkPatientName}
                onChange={(e) => setBulkPatientName(e.target.value)}
                placeholder="Patient Name (optional)"
                className="px-3 py-1.5 text-base sm:text-xs border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 w-full sm:w-44 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => onApplyBulkMetadata("selected")}
                disabled={selectedBatchIds.length === 0}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Apply to Selected ({selectedBatchIds.length})
              </button>
              <button
                type="button"
                onClick={() => onApplyBulkMetadata("empty")}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Apply to Unassigned ({batchItems.filter((i) => !i.patientId.trim()).length})
              </button>
            </div>
          </div>

          {/* Mobile Batch Cards (< md) */}
          <div className="md:hidden space-y-3">
            {filteredItems.map((item, idx) => {
              const res = item.result;
              const isPos = res?.diagnosis.is_positive;
              return (
                <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={selectedBatchIds.includes(item.id)}
                        onChange={() => onToggleSelectItem(item.id)}
                        aria-label={`Select item ${idx + 1}`}
                        className="w-4 h-4 rounded border-slate-300 shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => setPreviewModalItem(item)}
                        className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0 cursor-zoom-in"
                      >
                        <img src={item.previewUrl} alt={item.file.name} className="w-full h-full object-cover" />
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 truncate">{item.file.name}</div>
                        <div className="text-[11px] text-slate-500">{(item.file.size / 1024).toFixed(0)} KB</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBatchItem(item.id)}
                      disabled={isBatchRunning}
                      aria-label="Remove smear"
                      className="min-w-9 min-h-9 rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer disabled:opacity-30"
                    >
                      &times;
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <input
                      type="text"
                      value={item.patientId}
                      disabled={isBatchRunning}
                      onChange={(e) => onUpdateBatchItem(item.id, { patientId: e.target.value })}
                      placeholder="Patient ID *"
                      className={`w-full px-2.5 py-1.5 text-base rounded-md border focus:outline-none focus:border-sky-500 ${
                        !item.patientId.trim()
                          ? "border-rose-300 bg-rose-50/50 text-slate-900"
                          : "border-slate-300 bg-white text-slate-900"
                      }`}
                    />
                    <input
                      type="text"
                      value={item.patientName || ""}
                      disabled={isBatchRunning}
                      onChange={(e) => onUpdateBatchItem(item.id, { patientName: e.target.value })}
                      placeholder="Patient Name (optional)"
                      className="w-full px-2.5 py-1.5 text-base border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-xs">
                    {res ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold border ${
                            isPos
                              ? "bg-rose-50 text-rose-800 border-rose-200"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200"
                          }`}
                        >
                          {res.diagnosis.severity_grade}
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          {res.hematology_metrics.sickling_index_pct}% SI
                        </span>
                      </div>
                    ) : item.status === "error" ? (
                      <span className="text-rose-700 font-medium">{item.error || "Failed"}</span>
                    ) : (
                      <span className="text-slate-500">
                        {item.status === "processing" ? "Analyzing..." : "Queued"}
                      </span>
                    )}
                    {res && (
                      <button
                        type="button"
                        onClick={() => onInspectBatchItem(item)}
                        className="px-3 py-1.5 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-md cursor-pointer"
                      >
                        Inspect
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Batch Queue Table (md+) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={batchItems.length > 0 && selectedBatchIds.length === batchItems.length}
                        onChange={onToggleSelectAll}
                        className="rounded border-slate-300 cursor-pointer"
                        title="Select / Deselect All"
                      />
                    </th>
                    <th className="p-3 w-16">Smear</th>
                    <th className="p-3 min-w-[220px]">Patient Information</th>
                    <th className="p-3">Screening Outcome</th>
                    <th className="p-3">Sickling Index</th>
                    <th className="p-3">RBC Counts</th>
                    <th className="p-3">Concordance</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item, idx) => {
                      const res = item.result;
                      const isPos = res?.diagnosis.is_positive;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              <input
                                type="checkbox"
                                checked={selectedBatchIds.includes(item.id)}
                                onChange={() => onToggleSelectItem(item.id)}
                                className="rounded border-slate-300 cursor-pointer"
                              />
                              <span className="text-[11px] text-slate-500">{idx + 1}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => setPreviewModalItem(item)}
                              className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 cursor-zoom-in block"
                              title="Preview smear"
                            >
                              <img
                                src={item.previewUrl}
                                alt={item.file.name}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          </td>
                          <td className="p-3">
                            <div className="space-y-1.5 w-56">
                              <input
                                type="text"
                                value={item.patientId}
                                disabled={isBatchRunning}
                                onChange={(e) => onUpdateBatchItem(item.id, { patientId: e.target.value })}
                                placeholder="Patient ID *"
                                className={`w-full px-2.5 py-1 text-xs rounded-md border focus:outline-none focus:border-sky-500 ${
                                  !item.patientId.trim()
                                    ? "border-rose-300 bg-rose-50/50 text-slate-900"
                                    : "border-slate-300 bg-white text-slate-900"
                                }`}
                              />
                              <input
                                type="text"
                                value={item.patientName || ""}
                                disabled={isBatchRunning}
                                onChange={(e) =>
                                  onUpdateBatchItem(item.id, { patientName: e.target.value })
                                }
                                placeholder="Patient Name (optional)"
                                className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:border-sky-500"
                              />
                              <div className="text-[10px] text-slate-400 truncate" title={item.file.name}>
                                {item.file.name} ({(item.file.size / 1024).toFixed(0)} KB)
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            {res ? (
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold border ${
                                  isPos
                                    ? "bg-rose-50 text-rose-800 border-rose-200"
                                    : "bg-emerald-50 text-emerald-800 border-emerald-200"
                                }`}
                              >
                                {res.diagnosis.status}
                              </span>
                            ) : item.status === "error" ? (
                              <span className="text-xs text-rose-700 font-medium">
                                {item.error || "Analysis error"}
                              </span>
                            ) : (
                              <span className="text-slate-400">&mdash;</span>
                            )}
                          </td>
                          <td className="p-3 font-mono">
                            {res ? (
                              <div>
                                <span
                                  className={`font-bold ${
                                    res.hematology_metrics.sickling_index_pct >= 1.5
                                      ? "text-rose-700"
                                      : "text-emerald-700"
                                  }`}
                                >
                                  {res.hematology_metrics.sickling_index_pct}%
                                </span>
                                <div className="text-[10px] font-sans text-slate-500">
                                  {res.diagnosis.severity_grade}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-400">&mdash;</span>
                            )}
                          </td>
                          <td className="p-3 font-mono">
                            {res ? (
                              <span>
                                {res.hematology_metrics.total_rbc_count} /{" "}
                                <strong className="text-rose-700">
                                  {res.hematology_metrics.sickle_cell_count}
                                </strong>
                              </span>
                            ) : (
                              <span className="text-slate-400">&mdash;</span>
                            )}
                          </td>
                          <td className="p-3">
                            {res ? (
                              <div>
                                <span className="font-medium text-slate-800">
                                  {res.diagnosis.screening_agreement}
                                </span>
                                {item.durationMs && (
                                  <div className="text-[10px] font-mono text-slate-400">
                                    {item.durationMs}ms
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">&mdash;</span>
                            )}
                          </td>
                          <td className="p-3">
                            {item.status === "processing" ? (
                              <span className="text-sky-700 font-medium">Analyzing...</span>
                            ) : item.status === "completed" ? (
                              <span className="text-emerald-700 font-medium">Done</span>
                            ) : item.status === "error" ? (
                              <span className="text-rose-700 font-medium">Failed</span>
                            ) : (
                              <span className="text-slate-500">Queued</span>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center space-x-2">
                              {res && (
                                <button
                                  type="button"
                                  onClick={() => onInspectBatchItem(item)}
                                  className="px-2.5 py-1 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md cursor-pointer"
                                >
                                  Inspect
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onRemoveBatchItem(item.id)}
                                disabled={isBatchRunning}
                                className="text-slate-400 hover:text-rose-600 p-1 text-sm cursor-pointer disabled:opacity-30"
                                title="Remove"
                              >
                                &times;
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 p-6 max-w-2xl w-full rounded-xl space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-sm font-semibold text-slate-900">Smear Image Preview</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  {previewModalItem.file.name} &bull; {(previewModalItem.file.size / 1024).toFixed(0)} KB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalItem(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="h-80 w-full rounded-lg bg-slate-950 flex items-center justify-center overflow-hidden">
              <img
                src={previewModalItem.previewUrl}
                alt={previewModalItem.file.name}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Patient ID *</label>
                <input
                  type="text"
                  value={previewModalItem.patientId}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateBatchItem(previewModalItem.id, { patientId: val });
                    setPreviewModalItem((prev) => (prev ? { ...prev, patientId: val } : null));
                  }}
                  placeholder="e.g. PT-1002"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Patient Name</label>
                <input
                  type="text"
                  value={previewModalItem.patientName || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateBatchItem(previewModalItem.id, { patientName: val });
                    setPreviewModalItem((prev) => (prev ? { ...prev, patientName: val } : null));
                  }}
                  placeholder="e.g. Jane Doe"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setPreviewModalItem(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
