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

  const runAnalysis = async (forceAnalyze = false) => {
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
            {(result || qcFailure) && (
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

        {/* Preliminary QC Gate Banner (Two-Tier) */}
        {qcFailure && (
          <div
            className={`p-4 rounded-xl border text-xs space-y-3 no-print ${
              qcFailure.tier === "hard_fail"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                {qcFailure.tier === "hard_fail" ? (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span className="font-bold text-sm">
                  {qcFailure.tier === "hard_fail"
                    ? "Image Not Clear Enough — Please Try Another Photo"
                    : "Image Quality Notice — Best Results Need a Clearer Photo"}
                </span>
              </div>
              <span className="px-2 py-0.5 rounded font-semibold bg-white/80 border border-current/20 w-fit">
                Image Quality: {qcFailure.image_quality}
              </span>
            </div>

            <p className="leading-relaxed">{qcFailure.summary_message}</p>

            <ul className="space-y-1.5 list-disc pl-5">
              {qcFailure.issues.map((issue, idx) => (
                <li key={`${issue.parameter}-${idx}`}>
                  <span className="font-semibold">
                    {issue.label || issue.parameter.replace("_", " ")}:
                  </span>{" "}
                  {issue.message}
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold cursor-pointer"
              >
                Upload Improved Image
              </button>
              {qcFailure.can_override && (
                <button
                  type="button"
                  onClick={() => runAnalysis(true)}
                  disabled={isLoading}
                  className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  Proceed Anyway
                </button>
              )}
            </div>
          </div>
        )}

        {/* Single Smear Flow */}
        <div className="space-y-6">
            {/* 1. Normalized Specimen & Patient Intake Form */}
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold text-slate-900">Patient metadata and user input</h2>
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
                  onClick={() => runAnalysis(false)}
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
      </main>

      <footer className="w-full border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-xs text-slate-500 no-print">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="text-base font-mono text-left font-bold">Medical Screening Notice: SickleSight is a visual screening aid and does not replace a full medical diagnosis. Any positive or uncertain result should be reviewed by a qualified healthcare professional alongside standard blood tests (such as hemoglobin electrophoresis or HPLC).</span>
          <span></span>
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
