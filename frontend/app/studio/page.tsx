"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useRef, useEffect } from "react";
import { UploadCloud, ArrowRight, RotateCcw, Camera, AlertTriangle, XCircle } from "lucide-react";
import { DiagnosticResponse, QCResult } from "../types";
import { AuthModal } from "@/components/landing/auth-modal";
import { ClinicalNavbar } from "@/components/studio/ClinicalNavbar";
import { MicroscopeViewport } from "@/components/studio/MicroscopeViewport";
import { DiagnosticResultsPanel } from "@/components/studio/DiagnosticResultsPanel";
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
  const [qcFailure, setQcFailure] = useState<QCResult | null>(null);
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
      setQcFailure(null);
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

  const setSingleSmearFile = (rawFile: File) => {
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(rawFile);
    setIsPresetSample(false);
    setPreviewUrl(URL.createObjectURL(rawFile));
    setResult(null);
    setQcFailure(null);
    setErrorMessage(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSingleSmearFile(e.target.files[0]);
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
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
    setQcFailure(null);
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

  const isMetadataComplete =
    patientId.trim().length > 0 &&
    patientName.trim().length > 0 &&
    age.trim().length > 0 &&
    sex.trim().length > 0;

  const runAnalysis = async (forceAnalyze = false) => {
    if (!isMetadataComplete) {
      setErrorMessage("Please fill in all mandatory patient fields (*) before running screening.");
      return;
    }
    if (!selectedFile) {
      setErrorMessage("Please upload or select a microscopic blood smear image first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setQcFailure(null);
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
      if (forceAnalyze) {
        formData.append("force_analyze", "true");
      }

      const res = await requestAnalysis(formData);
      const data: DiagnosticResponse = await res.json();
      if (!res.ok || !data.success) {
        if (data.qc_passed === false && data.qc) {
          setResult(null);
          setQcFailure(data.qc);
          return;
        }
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
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col bg-[#FAF8F5] text-[#2C221E] font-sans">
      <ClinicalNavbar onOpenAuth={handleOpenAuth} currentPath="/studio" />

      {/* Top Studio Context Bar */}
      <div className="w-full bg-[#FAF8F5] border-b border-[#DFD9CE] px-4 sm:px-6 h-12 flex items-center justify-between gap-3 shrink-0 no-print">
        <div className="flex items-center space-x-2 text-xs min-w-0">
          <span className="font-semibold text-[#2C221E] hidden sm:inline">Screening Studio</span>
          <span className="text-[#DFD9CE] hidden sm:inline">/</span>
          <span className="font-telemetry px-2 py-0.5 rounded bg-[#EFECE6] border border-[#DFD9CE] text-[#2C221E] truncate">
            {patientId || "PT-SCAN-01"}
          </span>
          {(result || qcFailure) && (
            <button
              type="button"
              onClick={handleReset}
              className="px-2 py-1 text-[11px] font-medium rounded-md border border-[#DFD9CE] bg-[#EFECE6] text-[#2C221E] hover:bg-[#e5e0d7] flex items-center space-x-1 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          <span className="text-[11px] text-[#6B5B54] hidden md:inline">Samples:</span>
          <button
            type="button"
            onClick={() => loadDemoSample("normal")}
            disabled={isLoading || isLoadingSample}
            className="min-h-8 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0F766E]/10 text-[#0F766E] border border-[#0F766E]/30 hover:bg-[#0F766E]/20 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            Normal Control
          </button>
          <button
            type="button"
            onClick={() => loadDemoSample("sickle")}
            disabled={isLoading || isLoadingSample}
            className="min-h-8 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#C81E32]/10 text-[#C81E32] border border-[#C81E32]/30 hover:bg-[#C81E32]/20 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            HbSS Positive
          </button>
        </div>
      </div>

      {/* Hidden File & Camera Inputs */}
      <input
        ref={fileInputRef}
        type="file"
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

      {/* Adaptive 3-Pane Console (Laptop) / Stacked Flow (Phone) */}
      <main
        className={`flex-1 lg:min-h-0 grid grid-cols-1 lg:grid-cols-[300px_1fr_380px] lg:pb-0 ${
          !result ? "pb-28" : "pb-6"
        }`}
      >
        {/* LEFT RAIL: Patient Metadata + Pinned CTA */}
        <aside className="order-2 lg:order-1 bg-[#EFECE6] border-t lg:border-t-0 lg:border-r border-[#DFD9CE] flex flex-col lg:min-h-0 lg:overflow-y-auto p-4 sm:p-5">
          <div className="space-y-4 flex-1">
            <div>
              <h2 className="font-display text-xl text-[#2C221E] leading-tight">
                Patient &amp; Specimen
              </h2>
              <p className="text-[11px] text-[#6B5B54] mt-0.5">
                All fields marked with <span className="text-[#C81E32] font-bold">*</span> are mandatory for the screening report.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#6B5B54] uppercase tracking-wider mb-1">
                  Patient ID <span className="text-[#C81E32]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  placeholder="PT-2026-0891"
                  className="w-full px-3 py-2 text-base sm:text-xs font-telemetry rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] text-[#2C221E] focus:outline-none focus:border-[#0891B2] focus:ring-1 focus:ring-[#0891B2]/30"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#6B5B54] uppercase tracking-wider mb-1">
                  Patient Name <span className="text-[#C81E32]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] text-[#2C221E] focus:outline-none focus:border-[#0891B2] focus:ring-1 focus:ring-[#0891B2]/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B5B54] uppercase tracking-wider mb-1">
                    Age <span className="text-[#C81E32]">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Years"
                    className="w-full px-3 py-2 text-base sm:text-xs font-telemetry rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] text-[#2C221E] focus:outline-none focus:border-[#0891B2] focus:ring-1 focus:ring-[#0891B2]/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#6B5B54] uppercase tracking-wider mb-1">
                    Sex <span className="text-[#C81E32]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    placeholder="M/F"
                    className="w-full px-3 py-2 text-base sm:text-xs rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] text-[#2C221E] focus:outline-none focus:border-[#0891B2] focus:ring-1 focus:ring-[#0891B2]/30"
                  />
                </div>
              </div>
            </div>

            {/* Active Specimen Card */}
            {selectedFile && (
              <div className="p-2.5 rounded-lg border border-[#DFD9CE] bg-[#FAF8F5] flex items-center gap-2.5">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Smear thumbnail"
                    className="w-10 h-10 rounded-md object-cover border border-[#DFD9CE] shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#2C221E] truncate">
                    {selectedFile.name}
                  </div>
                  <div className="text-[11px] font-telemetry text-[#6B5B54]">
                    {(selectedFile.size / 1024).toFixed(0)} KB
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-semibold text-[#0891B2] hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="lg:hidden text-[11px] font-semibold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    Retake
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-[11px] font-semibold text-[#C81E32] hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Pinned Primary Run Button */}
          <div className="hidden lg:block pt-4 mt-4 border-t border-[#DFD9CE]">
            {!isMetadataComplete && (
              <p className="text-[11px] text-[#C81E32] mb-2">
                Fill in all required fields (*) to continue.
              </p>
            )}
            <button
              type="button"
              onClick={() => runAnalysis(false)}
              disabled={isLoading || !selectedFile || !isMetadataComplete}
              className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-[#C81E32] hover:bg-[#A81829] text-[#FAF8F5] text-xs font-semibold flex items-center justify-center space-x-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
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
        </aside>

        {/* CENTER CANVAS: Microscope Viewer + QC / Progress + Notice */}
        <section className="order-1 lg:order-2 bg-[#FAF8F5] flex flex-col lg:min-h-0 lg:overflow-y-auto p-4 sm:p-5 gap-4">
          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-[#C81E32]/8 border border-[#C81E32]/25 text-[#2C221E] text-xs font-medium flex items-start space-x-2 no-print">
              <XCircle className="w-4 h-4 text-[#C81E32] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Preliminary Two-Tier QC Gate Banner */}
          {qcFailure && (
            <div
              className={`p-4 rounded-xl border text-xs space-y-2.5 no-print ${
                qcFailure.tier === "hard_fail"
                  ? "bg-[#C81E32]/8 border-[#C81E32]/30 text-[#2C221E]"
                  : "bg-[#EFECE6] border-[#B45309]/40 text-[#2C221E]"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  {qcFailure.tier === "hard_fail" ? (
                    <XCircle className="w-4 h-4 text-[#C81E32] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" />
                  )}
                  <span className="font-bold text-sm">
                    {qcFailure.tier === "hard_fail"
                      ? "Image Not Clear Enough — Please Try Another Photo"
                      : "Image Quality Notice — Clearer Photo Recommended"}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded font-telemetry text-[11px] font-semibold bg-[#FAF8F5] border border-[#DFD9CE] w-fit">
                  Quality: {qcFailure.image_quality}
                </span>
              </div>

              <p className="text-[#6B5B54] leading-relaxed">{qcFailure.summary_message}</p>

              <ul className="space-y-1 list-disc pl-5">
                {qcFailure.issues.map((issue, idx) => (
                  <li key={`${issue.parameter}-${idx}`}>
                    <span className="font-semibold text-[#2C221E]">
                      {issue.label || issue.parameter.replace("_", " ")}:
                    </span>{" "}
                    <span className="text-[#6B5B54]">{issue.message}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-lg bg-[#FAF8F5] border border-[#DFD9CE] hover:bg-[#e5e0d7] text-[#2C221E] font-semibold cursor-pointer"
                >
                  Upload Improved Image
                </button>
                {qcFailure.can_override && (
                  <button
                    type="button"
                    onClick={() => runAnalysis(true)}
                    disabled={isLoading}
                    className="px-3.5 py-2 rounded-lg bg-[#B45309] hover:bg-[#92400e] text-[#FAF8F5] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Proceed Anyway
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Loading Progress Strip */}
          {isLoading && (
            <div className="bg-[#EFECE6] border border-[#DFD9CE] rounded-xl p-4 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#2C221E]">Running Screening Pipeline</span>
                <span className="font-telemetry font-semibold text-[#0891B2]">{processingProgress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#DFD9CE] overflow-hidden">
                <div
                  className="h-full bg-[#0891B2] transition-all duration-300"
                  style={{ width: `${processingProgress}%` }}
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                {[
                  "FOV & Segmentation",
                  "Self-Calibration",
                  "Geometry Analysis",
                  "ML Synthesis",
                ].map((label, idx) => (
                  <div
                    key={label}
                    className={`px-2 py-1.5 rounded-md border truncate ${
                      processingStage > idx
                        ? "bg-[#0F766E]/10 border-[#0F766E]/30 text-[#0F766E] font-medium"
                        : processingStage === idx
                        ? "bg-[#0891B2]/10 border-[#0891B2]/30 text-[#0891B2] font-semibold"
                        : "bg-[#FAF8F5] border-[#DFD9CE] text-[#6B5B54]"
                    }`}
                  >
                    {idx + 1}. {label}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Microscope Viewer Stage */}
          <div className="flex-1 flex flex-col min-h-0">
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
          </div>

          {/* Persistent Slim Medical Notice Bar (Desktop center bottom) */}
          <div className="hidden lg:block px-3 py-2 rounded-lg bg-[#EFECE6] border border-[#DFD9CE] text-[11px] text-[#6B5B54] leading-snug shrink-0 no-print">
            <strong className="text-[#2C221E]">Medical Screening Notice:</strong> SickleSight is a visual screening aid and does not replace a medical diagnosis. Positive or uncertain results require review by a qualified healthcare professional alongside standard tests (HPLC / electrophoresis).
          </div>
        </section>

        {/* RIGHT DRAWER: Morphotriage Results */}
        <aside className="order-3 bg-[#EFECE6] border-t lg:border-t-0 lg:border-l border-[#DFD9CE] lg:min-h-0 lg:overflow-y-auto p-4 sm:p-5">
          {result ? (
            <DiagnosticResultsPanel
              result={result}
              onViewReportHtml={handleViewReportHtml}
              onDownloadReportPdf={handleDownloadReportPdf}
            />
          ) : (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center p-6 rounded-xl border border-dashed border-[#DFD9CE] bg-[#FAF8F5]/60 space-y-2">
              <div className="w-10 h-10 rounded-full bg-[#EFECE6] border border-[#DFD9CE] flex items-center justify-center text-[#0F766E] font-telemetry text-xs font-bold">
                AI
              </div>
              <h3 className="font-display text-lg text-[#2C221E]">Awaiting Screening</h3>
              <p className="text-xs text-[#6B5B54] max-w-[240px] leading-relaxed">
                Upload a blood smear or select a reference control, then click{" "}
                <strong className="text-[#2C221E]">Run Diagnostic Screening</strong> to inspect metrics and reports here.
              </p>
            </div>
          )}
        </aside>

        {/* Mobile Medical Screening Notice (Bottom of flow, after Results) */}
        <div className="order-4 lg:hidden px-4 pt-2 pb-4 no-print">
          <div className="px-3 py-2.5 rounded-lg bg-[#EFECE6] border border-[#DFD9CE] text-[11px] text-[#6B5B54] leading-snug">
            <strong className="text-[#2C221E]">Medical Screening Notice:</strong> SickleSight is a visual screening aid and does not replace a medical diagnosis. Positive or uncertain results require review by a qualified healthcare professional alongside standard tests (HPLC / electrophoresis).
          </div>
        </div>
      </main>

      {/* Phone Fixed Bottom Thumb Action Bar (hidden after results load to maximize reading space) */}
      {!result && (
        <div
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF8F5]/95 backdrop-blur border-t border-[#DFD9CE] p-3 no-print"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <button
            type="button"
            onClick={() => runAnalysis(false)}
            disabled={isLoading || !selectedFile || !isMetadataComplete}
            className="w-full min-h-12 px-5 rounded-xl bg-[#C81E32] hover:bg-[#A81829] text-[#FAF8F5] text-sm font-semibold flex items-center justify-center space-x-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-sm"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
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
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode={authMode}
      />
    </div>
  );
}
