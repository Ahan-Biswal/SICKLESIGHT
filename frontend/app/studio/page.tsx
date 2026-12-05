"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useRef, useEffect } from "react";
import { UploadCloud, ArrowRight, RotateCcw, Camera } from "lucide-react";
import { DiagnosticResponse, BatchItem } from "../types";
import { AuthModal } from "@/components/landing/auth-modal";
import { ClinicalNavbar } from "@/components/studio/ClinicalNavbar";
import { MicroscopeViewport } from "@/components/studio/MicroscopeViewport";
import { DiagnosticResultsPanel } from "@/components/studio/DiagnosticResultsPanel";
import { BatchScreeningWorkspace } from "@/components/studio/BatchScreeningWorkspace";
import { persistAnalysisToSupabase, uploadSmearToSupabase } from "@/lib/persist-analysis";

async function prepareSmearForUpload(file: File): Promise<File> {
  if (file.size <= 400 * 1024 || typeof createImageBitmap === "undefined") {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const maxSide = 1400; // matches backend max_dim=1400 so excess pixels never waste mobile bandwidth
    if (Math.max(bitmap.width, bitmap.height) <= maxSide && file.size <= 2.5 * 1024 * 1024) {
      bitmap.close();
      return file;
    }
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88)
    );
    if (!blob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "camera_smear";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

async function requestAnalysis(formData: FormData): Promise<Response> {
  try {
    const res = await fetch("/api/analyze", { method: "POST", body: formData });
    if (res.ok || (res.status >= 400 && res.status < 500)) {
      return res;
    }
  } catch {
    // Proxy failed; attempt direct backend call if configured
  }
  const directUrl = (
    process.env.NEXT_PUBLIC_API_URL || "https://sicklesight-api.onrender.com"
  ).replace(/\/+$/, "");
  return fetch(`${directUrl}/api/analyze`, { method: "POST", body: formData });
}

export default function DiagnosticDashboard() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string>("PT-2026-0891");
  const [patientName, setPatientName] = useState<string>("");
  const [age, setAge] = useState<string>("");
  const [sex, setSex] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<DiagnosticResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPresetSample, setIsPresetSample] = useState<boolean>(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const handleOpenAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const [isLoadingSample, setIsLoadingSample] = useState<boolean>(false);
  const [processingStage, setProcessingStage] = useState<number>(0);
  const [processingProgress, setProcessingProgress] = useState<number>(15);

  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"analysis" | "batch">("analysis");

  // Batch Screening state
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [bulkPatientId, setBulkPatientId] = useState<string>("");
  const [bulkPatientName, setBulkPatientName] = useState<string>("");
  const [previewModalItem, setPreviewModalItem] = useState<BatchItem | null>(null);
  const [isBatchRunning, setIsBatchRunning] = useState<boolean>(false);
  const [batchCompletedCount, setBatchCompletedCount] = useState<number>(0);
  const [batchFilter, setBatchFilter] = useState<"all" | "positive" | "negative" | "error">("all");
  const cancelBatchRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Wake Render cold-start container while user fills patient metadata
    fetch("/backend-api/health", { method: "GET" }).catch(() => {});
  }, []);

  const loadDemoSample = async (type: "normal" | "sickle") => {
    try {
      setIsLoadingSample(true);
      setErrorMessage(null);
      setResult(null);
      const url = type === "normal" ? "/samples/normal_sample.jpg" : "/samples/sickle_sample.jpg";
      const filename =
        type === "normal" ? "normal_erythrocyte_control.jpg" : "sickle_cell_positive.jpg";
      const res = await fetch(url);
      if (!res.ok) throw new Error("Could not load sample smear image");
      const blob = await res.blob();
      const file = new File([blob], filename, { type: "image/jpeg" });

      setSelectedFile(file);
      setIsPresetSample(true);
      if (previewUrl && !previewUrl.startsWith("/samples/")) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl(url);

      if (type === "normal") {
        setPatientId("PT-2026-NORM");
        setPatientName("Eleanor Vance");
        setAge("31");
        setSex("F");
      } else {
        setPatientId("PT-2026-HBSS");
        setPatientName("Darius Sterling");
        setAge("22");
        setSex("M");
      }
    } catch {
      setErrorMessage("Failed to load demo sample smear image.");
    } finally {
      setIsLoadingSample(false);
    }
  };

  const addBatchFiles = (incomingFiles: FileList | File[]) => {
    const list = Array.from(incomingFiles).filter(
      (f) => f.type.startsWith("image/") || /\.(jpe?g|png|webp|tif|tiff|bmp)$/i.test(f.name)
    );
    if (list.length === 0) return;

    const newItems: BatchItem[] = list.map((file, idx) => ({
      id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      patientId: "",
      patientName: "",
      status: "pending",
    }));

    setBatchItems((prev) => [...prev, ...newItems]);
    setSelectedBatchIds((prev) => [...prev, ...newItems.map((i) => i.id)]);
  };

  const updateBatchItem = (id: string, updates: Partial<BatchItem>) => {
    setBatchItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...updates } : it)));
  };

  const applyBulkMetadata = (target: "selected" | "empty") => {
    if (!bulkPatientId.trim()) {
      setErrorMessage("Please enter a Patient ID in the Quick Assign field.");
      return;
    }
    setErrorMessage(null);
    setBatchItems((prev) =>
      prev.map((it) => {
        const shouldApply =
          target === "selected" ? selectedBatchIds.includes(it.id) : !it.patientId.trim();
        if (!shouldApply) return it;
        return {
          ...it,
          patientId: bulkPatientId.trim(),
          patientName: bulkPatientName.trim() || it.patientName || "",
        };
      })
    );
  };

  const toggleSelectAll = () => {
    setSelectedBatchIds((prev) =>
      prev.length === batchItems.length ? [] : batchItems.map((i) => i.id)
    );
  };

  const toggleSelectItem = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const removeBatchItem = (id: string) => {
    setBatchItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.id !== id);
    });
    setSelectedBatchIds((prev) => prev.filter((i) => i !== id));
  };

  const clearBatch = () => {
    cancelBatchRef.current = true;
    batchItems.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    setBatchItems([]);
    setSelectedBatchIds([]);
    setIsBatchRunning(false);
    setBatchCompletedCount(0);
  };

  const runBatchAnalysis = async () => {
    const snapshot = [...batchItems];
    if (snapshot.length === 0 || isBatchRunning) return;

    const unassigned = snapshot.filter((i) => !i.patientId || !i.patientId.trim());
    if (unassigned.length > 0) {
      setErrorMessage(
        `Please assign a Patient ID to all images before running (${unassigned.length} image${
          unassigned.length > 1 ? "s" : ""
        } unassigned).`
      );
      return;
    }

    setErrorMessage(null);
    setIsBatchRunning(true);
    cancelBatchRef.current = false;

    const pendingItems = snapshot.filter((it) => it.status !== "completed");
    let finished = snapshot.length - pendingItems.length;
    setBatchCompletedCount(finished);

    const queue = [...pendingItems];
    const workerCount = Math.min(2, queue.length);

    const processNext = async () => {
      while (queue.length > 0 && !cancelBatchRef.current) {
        const item = queue.shift();
        if (!item) break;

        updateBatchItem(item.id, { status: "processing", error: undefined });
        const startT = performance.now();

        try {
          const uploadFile = await prepareSmearForUpload(item.file);
          const formData = new FormData();
          formData.append("file", uploadFile);
          formData.append("patient_id", item.patientId.trim());
          formData.append("patient_name", (item.patientName || "").trim());

          const res = await requestAnalysis(formData);
          const data: DiagnosticResponse = await res.json();
          const durationMs = Math.round(performance.now() - startT);

          if (!res.ok || !data.success) {
            updateBatchItem(item.id, {
              status: "error",
              error: data.error || "Analysis failed.",
              durationMs,
            });
          } else {
            updateBatchItem(item.id, {
              status: "completed",
              result: data,
              durationMs,
            });
            void persistAnalysisToSupabase({
              data,
              patientId: item.patientId,
              patientName: item.patientName,
            });
          }
        } catch (err: unknown) {
          const durationMs = Math.round(performance.now() - startT);
          updateBatchItem(item.id, {
            status: "error",
            error: err instanceof Error ? err.message : "Network/processing error",
            durationMs,
          });
        } finally {
          finished += 1;
          setBatchCompletedCount(finished);
        }
      }
    };

    await Promise.all(Array.from({ length: workerCount }, () => processNext()));
    setIsBatchRunning(false);
  };

  const inspectBatchItem = (item: BatchItem) => {
    setSelectedFile(item.file);
    setPreviewUrl(item.previewUrl);
    setPatientId(item.patientId);
    setPatientName(item.patientName || "");
    setResult(item.result ?? null);
    setActiveTab("analysis");
  };

  const exportBatchCsv = () => {
    if (batchItems.length === 0) return;
    const headers = [
      "Patient ID",
      "Patient Name",
      "File Name",
      "Status",
      "Diagnosis",
      "Severity Grade",
      "Screening Agreement",
      "Sickling Index (%)",
      "Total RBC Count",
      "Sickle Cell Count",
      "Normal RBC Count",
      "Mean Circularity",
      "Mean Aspect Ratio",
      "Anisocytosis Index (%)",
      "Processing Time (ms)",
      "Recommendations",
    ];

    const escapeCsv = (val: unknown) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = batchItems.map((it) => {
      const d = it.result?.diagnosis;
      const m = it.result?.hematology_metrics;
      return [
        escapeCsv(it.patientId),
        escapeCsv(it.patientName || ""),
        escapeCsv(it.file.name),
        escapeCsv(it.status),
        escapeCsv(d ? d.status : "N/A"),
        escapeCsv(d ? d.severity_grade : "N/A"),
        escapeCsv(d ? d.screening_agreement : "N/A"),
        m ? m.sickling_index_pct : "",
        m ? m.total_rbc_count : "",
        m ? m.sickle_cell_count : "",
        m ? m.normal_rbc_count : "",
        m ? m.mean_circularity : "",
        m ? m.mean_aspect_ratio : "",
        m ? m.anisocytosis_index : "",
        it.durationMs || "",
        escapeCsv((it.result?.recommendations || []).join("; ")),
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `SCA_Batch_Screening_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const setSingleSmearFile = (rawFile: File) => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(rawFile);
    setIsPresetSample(false);
    setPreviewUrl(URL.createObjectURL(rawFile));
    setResult(null);
    setErrorMessage(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (e.target.files.length > 1) {
        addBatchFiles(e.target.files);
        setActiveTab("batch");
        return;
      }
      setSingleSmearFile(e.target.files[0]);
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (e.dataTransfer.files.length > 1) {
        addBatchFiles(e.dataTransfer.files);
        setActiveTab("batch");
        return;
      }
      setSingleSmearFile(e.dataTransfer.files[0]);
    }
  };

  const handleReset = () => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setIsPresetSample(false);
    setPreviewUrl(null);
    setResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleViewReportHtml = () => {
    if (!result?.report_html) {
      setErrorMessage("No report HTML available for this analysis.");
      return;
    }
    const blob = new Blob([result.report_html], { type: "text/html;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank", "noopener,noreferrer");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  };

  const handleDownloadReportPdf = () => {
    if (!result) return;
    if (result.report_pdf_b64) {
      try {
        const byteCharacters = atob(result.report_pdf_b64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const blob = new Blob([new Uint8Array(byteNumbers)], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeId = (patientId || "PT-SCAN").replace(/[^a-zA-Z0-9_-]/g, "_");
        a.download = `Screening_Report_${safeId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return;
      } catch {
        // fall through to print iframe
      }
    }
    if (result.report_html) {
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.srcdoc = result.report_html;
      iframe.onload = () => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 2000);
      };
      document.body.appendChild(iframe);
    }
  };

  const runAnalysis = async () => {
    if (!selectedFile) {
      setErrorMessage("Please upload or select a microscopic blood smear image first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setProcessingStage(0);
    setProcessingProgress(15);

    const stageTimers: NodeJS.Timeout[] = [
      setTimeout(() => {
        setProcessingStage(1);
        setProcessingProgress(40);
      }, 900),
      setTimeout(() => {
        setProcessingStage(2);
        setProcessingProgress(70);
      }, 2000),
      setTimeout(() => {
        setProcessingStage(3);
        setProcessingProgress(88);
      }, 3200),
    ];

    try {
      const uploadFile = await prepareSmearForUpload(selectedFile);

      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("is_preset_demo", isPresetSample ? "true" : "false");
      formData.append("patient_id", patientId);
      formData.append("patient_name", patientName);
      formData.append("age", age);
      formData.append("sex", sex);

      const res = await requestAnalysis(formData);
      const data: DiagnosticResponse = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Diagnostic analysis failed.");
      }

      // Persist asynchronously after validation succeeds so rejected/OOD uploads never hit storage
      void (async () => {
        const smearUrl = isPresetSample
          ? previewUrl
          : (await uploadSmearToSupabase(uploadFile, patientId)) || null;
        await persistAnalysisToSupabase({
          data,
          patientId,
          patientName,
          age,
          sex,
          smearImageUrl: smearUrl,
        });
      })();

      setProcessingProgress(100);
      setProcessingStage(3);
      await new Promise((resolve) => setTimeout(resolve, 250));
      setResult(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Diagnostic analysis failed.";
      setErrorMessage(
        message || "Could not communicate with the diagnostic engine. Ensure the API server is running."
      );
    } finally {
      stageTimers.forEach(clearTimeout);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      <ClinicalNavbar onOpenAuth={handleOpenAuth} currentPath="/studio" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Page Header & Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Erythrocyte Screening Workstation
            </h1>
          </div>

          <div className="flex items-center space-x-2.5 self-start sm:self-center">
            <div className="inline-flex p-1 rounded-lg bg-slate-200/70 border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveTab("analysis")}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === "analysis"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Single Smear
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("batch")}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === "batch"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>Batch Screening</span>
                {batchItems.length > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] rounded bg-sky-600 text-white font-bold">
                    {batchItems.length}
                  </span>
                )}
              </button>
            </div>

            {result && activeTab === "analysis" && (
              <button
                type="button"
                onClick={handleReset}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 flex items-center space-x-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium no-print">
            {errorMessage}
          </div>
        )}

        {/* Tab 1: Normalized Single Smear Flow */}
        {activeTab === "analysis" && (
          <div className="space-y-6">
            {/* 1. Normalized Specimen & Patient Intake Form */}
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold text-slate-900">1. Specimen &amp; Patient Intake</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">Reference controls:</span>
                  <button
                    type="button"
                    onClick={() => loadDemoSample("normal")}
                    disabled={isLoading || isLoadingSample}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Normal Control
                  </button>
                  <button
                    type="button"
                    onClick={() => loadDemoSample("sickle")}
                    disabled={isLoading || isLoadingSample}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    HbSS Positive
                  </button>
                </div>
              </div>

              {/* Standard Labeled Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Patient ID
                  </label>
                  <input
                    type="text"
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    placeholder="PT-2026-0891"
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Patient Name
                  </label>
                  <input
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Age</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="-"
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sex</label>
                    <input
                      type="text"
                      value={sex}
                      onChange={(e) => setSex(e.target.value)}
                      placeholder="M/F"
                      className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>

              {/* Smear Upload & Run Row */}
              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="flex flex-wrap items-center gap-3 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50">
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt="Smear thumbnail"
                        className="w-8 h-8 rounded object-cover border border-slate-200"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate max-w-[200px]">
                        {selectedFile.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {(selectedFile.size / 1024).toFixed(0)} KB
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-medium text-sky-700 hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="md:hidden text-xs font-medium text-sky-700 hover:underline inline-flex items-center space-x-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Retake</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-lg border border-dashed border-slate-300 hover:border-sky-500 bg-slate-50 hover:bg-sky-50/40 text-xs font-medium text-slate-700 flex items-center space-x-2 cursor-pointer transition-colors w-fit"
                    >
                      <UploadCloud className="w-4 h-4 text-sky-600" />
                      <span>Upload Blood Smear Image (JPG, PNG)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="md:hidden px-4 py-2 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-sky-800 flex items-center space-x-2 cursor-pointer transition-colors w-fit"
                    >
                      <Camera className="w-4 h-4 text-sky-600" />
                      <span>Take Photo</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={runAnalysis}
                  disabled={isLoading || !selectedFile}
                  className="w-full sm:w-auto min-h-11 px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center justify-center space-x-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Analyzing Smear...</span>
                    </>
                  ) : (
                    <>
                      <span>Run Diagnostic Screening</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* 2. Loading Progress Card */}
            {isLoading && (
              <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">Running Screening Pipeline</span>
                  <span className="font-mono font-semibold text-sky-700">{processingProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-all duration-300"
                    style={{ width: `${processingProgress}%` }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1 text-xs">
                  {[
                    "FOV & Stain Segmentation",
                    "Biological Self-Calibration",
                    "Invariant Geometry & Veto",
                    "Hematology Synthesis",
                  ].map((label, idx) => (
                    <div
                      key={label}
                      className={`px-3 py-2 rounded-lg border text-xs ${
                        processingStage > idx
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800 font-medium"
                          : processingStage === idx
                          ? "bg-sky-50 border-sky-200 text-sky-800 font-semibold"
                          : "bg-slate-50 border-slate-200 text-slate-500"
                      }`}
                    >
                      {idx + 1}. {label}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* 3. Microscope Viewer & Normalized Results */}
            <section className="space-y-6">
              <MicroscopeViewport
                result={result}
                isLoading={isLoading}
                previewUrl={previewUrl}
                selectedFile={selectedFile}
                showOverlay={showOverlay}
                setShowOverlay={setShowOverlay}
                onDrop={handleDrop}
                onBrowseClick={() => fileInputRef.current?.click()}
                onCameraClick={() => cameraInputRef.current?.click()}
              />

              {result && (
                <DiagnosticResultsPanel
                  result={result}
                  onViewReportHtml={handleViewReportHtml}
                  onDownloadReportPdf={handleDownloadReportPdf}
                />
              )}
            </section>
          </div>
        )}

        {/* Tab 2: Batch Screening */}
        {activeTab === "batch" && (
          <BatchScreeningWorkspace
            batchItems={batchItems}
            selectedBatchIds={selectedBatchIds}
            bulkPatientId={bulkPatientId}
            setBulkPatientId={setBulkPatientId}
            bulkPatientName={bulkPatientName}
            setBulkPatientName={setBulkPatientName}
            previewModalItem={previewModalItem}
            setPreviewModalItem={setPreviewModalItem}
            isBatchRunning={isBatchRunning}
            batchCompletedCount={batchCompletedCount}
            batchFilter={batchFilter}
            setBatchFilter={setBatchFilter}
            onAddBatchFiles={addBatchFiles}
            onRunBatchAnalysis={runBatchAnalysis}
            onStopBatch={() => {
              cancelBatchRef.current = true;
            }}
            onExportCsv={exportBatchCsv}
            onClearBatch={clearBatch}
            onToggleSelectAll={toggleSelectAll}
            onToggleSelectItem={toggleSelectItem}
            onUpdateBatchItem={updateBatchItem}
            onApplyBulkMetadata={applyBulkMetadata}
            onInspectBatchItem={inspectBatchItem}
            onRemoveBatchItem={removeBatchItem}
          />
        )}
      </main>

      <footer className="w-full border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-xs text-slate-500 no-print">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SICKLESIGHT &bull; Automated Blood Smear Screening &bull; Investigational &amp; Screening Use Only</span>
          <span>Pathologist Review &amp; Confirmation Required</span>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode={authMode}
      />
    </div>
  );
}
