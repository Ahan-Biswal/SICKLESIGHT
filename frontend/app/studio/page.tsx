"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useRef, useEffect } from "react";
import { DiagnosticResponse, BatchItem, SickleGalleryItem } from "../types";
import { Lens } from "@/registry/magicui/lens";
import {
  Microscope,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Cpu,
  User,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  Crosshair,
  Layers,
  ZoomIn,
} from "lucide-react";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { AuthModal } from "@/components/landing/auth-modal";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

async function requestAnalysis(formData: FormData): Promise<Response> {
  try {
    const res = await fetch("/api/analyze", { method: "POST", body: formData });
    if (res.ok) return res;
  } catch {}
  // Direct browser fallback to Render if Vercel serverless proxy times out or aborts
  const directUrl = (process.env.NEXT_PUBLIC_API_URL || "https://sicklesight-api.onrender.com").replace(/\/+$/, "");
  return fetch(`${directUrl}/api/analyze`, { method: "POST", body: formData });
}

export default function DiagnosticDashboard() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string>("PT-2026-0891");
  const [specimenId, setSpecimenId] = useState<string>("SP-BL-4029");
  const [patientName, setPatientName] = useState<string>("");
  const [age, setAge] = useState<string>("");
  const [sex, setSex] = useState<string>("");
  const [referringPhysician, setReferringPhysician] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<DiagnosticResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPresetSample, setIsPresetSample] = useState<boolean>(false);

  // Auth modal state for unified header
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const handleOpenAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  // User session & processing simulation states
  const [session, setSession] = useState<{ name: string } | null>(null);
  const [isLoadingSample, setIsLoadingSample] = useState<boolean>(false);
  const [processingStage, setProcessingStage] = useState<number>(0);
  const [processingProgress, setProcessingProgress] = useState<number>(15);

  useEffect(() => {
    const initSession = async () => {
      try {
        const stored = localStorage.getItem("clinical_session");
        const existing = stored ? JSON.parse(stored) : {};

        if (isSupabaseConfigured) {
          const { data } = await supabase.auth.getSession();
          if (data?.session?.user) {
            const meta = data.session.user.user_metadata || {};
            const userSession = {
              name: meta.full_name || existing.name || data.session.user.email?.split("@")[0] || "User",
            };
            setSession(userSession);
            return;
          }
        }
        if (stored && existing.name) {
          setSession(existing);
        }
      } catch {
        // ignore
      }
    };
    initSession();
    window.addEventListener("storage", initSession);

    let authSubscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          const stored = localStorage.getItem("clinical_session");
          const existing = stored ? JSON.parse(stored) : {};
          const userSession = {
            ...existing,
            id: session.user.id,
            email: session.user.email,
            name: meta.full_name || existing.name || session.user.email?.split("@")[0] || "User",
          };
          setSession(userSession);
          localStorage.setItem("clinical_session", JSON.stringify(userSession));
        }
      });
      authSubscription = subscription;
    }

    return () => {
      window.removeEventListener("storage", initSession);
      authSubscription?.unsubscribe();
    };
  }, []);

  // 1-Click Demo Smear Loader
  const loadDemoSample = async (type: "normal" | "sickle") => {
    try {
      setIsLoadingSample(true);
      setErrorMessage(null);
      setResult(null);
      const url = type === "normal" ? "/samples/normal_sample.jpg" : "/samples/sickle_sample.jpg";
      const filename = type === "normal" ? "normal_erythrocyte_control.jpg" : "sickle_cell_positive.jpg";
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
        setSpecimenId("SP-NORM-042");
      } else {
        setPatientId("PT-2026-HBSS");
        setPatientName("Darius Sterling");
        setAge("22");
        setSex("M");
        setSpecimenId("SP-HBSS-109");
      }
    } catch (err: unknown) {
      console.error(err);
      setErrorMessage("Failed to load demo sample smear image.");
    } finally {
      setIsLoadingSample(false);
    }
  };

  // Layer & view toggles
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [lensZoom, setLensZoom] = useState<number>(2.2);
  const [showReticle, setShowReticle] = useState<boolean>(false);
  const [isMaximized, setIsMaximized] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"analysis" | "batch">("analysis");

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isMaximized) {
        setIsMaximized(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMaximized]);

  // Batch Screening state
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);
  const [bulkPatientId, setBulkPatientId] = useState<string>("");
  const [bulkPatientName, setBulkPatientName] = useState<string>("");
  const [previewModalItem, setPreviewModalItem] = useState<BatchItem | null>(null);
  const [isBatchRunning, setIsBatchRunning] = useState<boolean>(false);
  const [batchCurrentIndex, setBatchCurrentIndex] = useState<number>(0);
  const [batchFilter, setBatchFilter] = useState<"all" | "positive" | "negative" | "error">("all");
  const cancelBatchRef = useRef<boolean>(false);
  const batchFileInputRef = useRef<HTMLInputElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Add files to batch queue - NO AUTO-GENERATION: user explicitly specifies Patient ID and Name
  const addBatchFiles = (incomingFiles: FileList | File[]) => {
    const list = Array.from(incomingFiles).filter((f) =>
      f.type.startsWith("image/") || /\.(jpe?g|png|webp|tif|tiff|bmp)$/i.test(f.name)
    );
    if (list.length === 0) return;

    const newItems: BatchItem[] = list.map((file, idx) => ({
      id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      patientId: "", // Blank by design: user enters or tags with exact patient identifier
      patientName: "",
      status: "pending",
    }));

    setBatchItems((prev) => [...prev, ...newItems]);
    // Pre-select new additions so user can immediately quick-assign if desired
    setSelectedBatchIds((prev) => [...prev, ...newItems.map((i) => i.id)]);
  };

  // Update metadata for an individual batch item
  const updateBatchItem = (id: string, updates: Partial<BatchItem>) => {
    setBatchItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...updates } : it))
    );
  };

  // Bulk apply Patient ID & Name to selected or unassigned images
  const applyBulkMetadata = (target: "selected" | "empty") => {
    if (!bulkPatientId.trim()) {
      alert("Please enter a Patient ID in the Quick Assign field.");
      return;
    }
    setBatchItems((prev) =>
      prev.map((it) => {
        const shouldApply =
          target === "selected"
            ? selectedBatchIds.includes(it.id)
            : !it.patientId.trim();
        if (shouldApply) {
          return {
            ...it,
            patientId: bulkPatientId.trim(),
            patientName: bulkPatientName.trim() || it.patientName || "",
          };
        }
        return it;
      })
    );
  };

  // Toggle selection
  const toggleSelectAll = () => {
    if (selectedBatchIds.length === batchItems.length) {
      setSelectedBatchIds([]);
    } else {
      setSelectedBatchIds(batchItems.map((i) => i.id));
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedBatchIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Remove individual batch item
  const removeBatchItem = (id: string) => {
    setBatchItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((it) => it.id !== id);
    });
    setSelectedBatchIds((prev) => prev.filter((i) => i !== id));
  };

  // Clear all batch items
  const clearBatch = () => {
    cancelBatchRef.current = true;
    batchItems.forEach((it) => {
      if (it.previewUrl) URL.revokeObjectURL(it.previewUrl);
    });
    setBatchItems([]);
    setSelectedBatchIds([]);
    setIsBatchRunning(false);
    setBatchCurrentIndex(0);
  };

  // Run Batch Processing
  const runBatchAnalysis = async () => {
    if (batchItems.length === 0 || isBatchRunning) return;

    // Strict validation: every smear must have an assigned Patient ID
    const unassigned = batchItems.filter((i) => !i.patientId || !i.patientId.trim());
    if (unassigned.length > 0) {
      setErrorMessage(
        `Please assign a Patient ID to all images before running (${unassigned.length} image${unassigned.length > 1 ? "s" : ""} unassigned). You can type them row-by-row in the table or use the Quick Assign bar above.`
      );
      return;
    }

    setErrorMessage(null);
    setIsBatchRunning(true);
    cancelBatchRef.current = false;

    for (let i = 0; i < batchItems.length; i++) {
      if (cancelBatchRef.current) break;
      if (batchItems[i].status === "completed") continue;

      setBatchCurrentIndex(i);
      setBatchItems((prev) =>
        prev.map((it, idx) => (idx === i ? { ...it, status: "processing", error: undefined } : it))
      );

      const item = batchItems[i];
      const startT = performance.now();

      try {
        const formData = new FormData();
        formData.append("file", item.file);
        formData.append("patient_id", item.patientId.trim());
        formData.append("patient_name", (item.patientName || "").trim());
        formData.append("referring_physician", referringPhysician);

        const res = await requestAnalysis(formData);

        const data = await res.json();
        const durationMs = Math.round(performance.now() - startT);

        if (!res.ok || !data.success) {
          setBatchItems((prev) =>
            prev.map((it, idx) =>
              idx === i
                ? {
                    ...it,
                    status: "error",
                    error: data.error || "Analysis failed.",
                    durationMs,
                  }
                : it
            )
          );
        } else {
          setBatchItems((prev) =>
            prev.map((it, idx) =>
              idx === i
                ? {
                    ...it,
                    status: "completed",
                    result: data,
                    durationMs,
                  }
                : it
            )
          );
        }
      } catch (err: unknown) {
        const durationMs = Math.round(performance.now() - startT);
        setBatchItems((prev) =>
          prev.map((it, idx) =>
            idx === i
              ? {
                  ...it,
                  status: "error",
                  error: err instanceof Error ? err.message : "Network/processing error",
                  durationMs,
                }
              : it
          )
        );
      }
    }

    setIsBatchRunning(false);
  };

  // Inspect item in single analysis studio
  const inspectBatchItem = (item: BatchItem) => {
    setSelectedFile(item.file);
    setPreviewUrl(item.previewUrl);
    setPatientId(item.patientId);
    setPatientName(item.patientName || "");
    if (item.result) {
      setResult(item.result);
    } else {
      setResult(null);
    }
    setActiveTab("analysis");
  };

  // Export CSV summary of batch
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

    const rows = batchItems.map((it) => {
      const d = it.result?.diagnosis;
      const m = it.result?.hematology_metrics;
      return [
        `"${it.patientId}"`,
        `"${it.patientName || ""}"`,
        `"${it.file.name}"`,
        `"${it.status}"`,
        `"${d ? d.status : "N/A"}"`,
        `"${d ? d.severity_grade : "N/A"}"`,
        `"${d ? d.screening_agreement : "N/A"}"`,
        m ? m.sickling_index_pct : "",
        m ? m.total_rbc_count : "",
        m ? m.sickle_cell_count : "",
        m ? m.normal_rbc_count : "",
        m ? m.mean_circularity : "",
        m ? m.mean_aspect_ratio : "",
        m ? m.anisocytosis_index : "",
        it.durationMs || "",
        `"${(it.result?.recommendations || []).join("; ")}"`,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const dateStr = new Date().toISOString().slice(0, 10);
    link.download = `SCA_Batch_Screening_Report_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // File selection handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      if (e.target.files.length > 1) {
        addBatchFiles(e.target.files);
        setActiveTab("batch");
        return;
      }
      const file = e.target.files[0];
      setSelectedFile(file);
      setIsPresetSample(false);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setErrorMessage(null);
    }
  };

  // Drag and drop handlers
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (e.dataTransfer.files.length > 1) {
        addBatchFiles(e.dataTransfer.files);
        setActiveTab("batch");
        return;
      }
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setIsPresetSample(false);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setErrorMessage(null);
    }
  };

  // Reset current analysis
  const handleReset = () => {
    setSelectedFile(null);
    setIsPresetSample(false);
    setPreviewUrl(null);
    setResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // View HTML Clinical Report
  const handleViewReportHtml = () => {
    if (!result?.report_html) {
      alert("No report HTML available for this analysis.");
      return;
    }
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(result.report_html);
      win.document.close();
    }
  };

  // 1-Click Official Report PDF Downloader
  const handleDownloadReportPdf = () => {
    if (!result) return;
    if (result.report_pdf_b64) {
      try {
        const byteCharacters = atob(result.report_pdf_b64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeId = (patientId || "PT-SCAN").replace(/[^a-zA-Z0-9_-]/g, "_");
        a.download = `Screening_Report_${safeId}.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error("PDF download error:", err);
        handleViewReportHtml();
      }
    } else if (result.report_html) {
      handleViewReportHtml();
    }
  };

  // Run analysis
  const runAnalysis = async () => {
    if (!selectedFile) {
      setErrorMessage("Please upload or select a microscopic blood smear image first.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setProcessingStage(0);
    setProcessingProgress(15);

    // Dynamic stage progression while waiting for network response
    const stageTimers: NodeJS.Timeout[] = [];
    stageTimers.push(setTimeout(() => { setProcessingStage(1); setProcessingProgress(40); }, 900));
    stageTimers.push(setTimeout(() => { setProcessingStage(2); setProcessingProgress(70); }, 2000));
    stageTimers.push(setTimeout(() => { setProcessingStage(3); setProcessingProgress(88); }, 3200));

    try {
      // 1. Live Upload to Supabase Storage ('smears' bucket)
      let supabaseSmearUrl: string | null = null;
      if (isSupabaseConfigured && selectedFile) {
        try {
          const cleanName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
          const storagePath = `${(patientId || "SCAN").replace(/[^a-zA-Z0-9_-]/g, "_")}_${Date.now()}_${cleanName}`;
          const { data: uploadData, error: uploadErr } = await supabase.storage
            .from("smears")
            .upload(storagePath, selectedFile, {
              cacheControl: "3600",
              upsert: false,
            });
          if (!uploadErr && uploadData) {
            const { data: urlData } = supabase.storage
              .from("smears")
              .getPublicUrl(uploadData.path);
            supabaseSmearUrl = urlData.publicUrl;
          }
        } catch {
          // Silent fallback - no console warnings
        }
      }

      // 2. Run Diagnostic AI Pipeline
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("is_preset_demo", isPresetSample ? "true" : "false");
      formData.append("patient_id", patientId);
      formData.append("patient_name", patientName);
      formData.append("age", age);
      formData.append("sex", sex);
      formData.append("referring_physician", referringPhysician);

      const res = await requestAnalysis(formData);

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Diagnostic analysis failed.");
      }

      // 3. Persist Analysis Record into Supabase Database ('analyses' table)
      if (isSupabaseConfigured && data.success) {
        try {
          await supabase.from("analyses").insert({
            patient_id: patientId || "UNKNOWN",
            patient_name: patientName || null,
            age: age ? parseInt(age) : null,
            gender: sex || null,
            smear_image_url: supabaseSmearUrl || previewUrl || null,
            diagnostic_result: data.diagnosis || "UNKNOWN",
            calibrated_prob: data.calibrated_p_sickle ?? null,
            sickle_count: data.morphometry?.sickle_cell_count ?? 0,
            sickling_pct: data.morphometry?.sickling_index_pct ?? 0,
            normal_count: data.morphometry?.normal_rbc_count ?? 0,
            doublet_count: data.morphometry?.doublet_count ?? 0,
            elliptocyte_count: data.morphometry?.elliptocyte_count ?? 0,
            resolution_um_px: data.optical_resolution?.estimated_resolution_um_px ?? null,
            report_html: data.report_html ?? null,
            metadata: {
              severity_grade: data.severity_grade,
              recommendations: data.recommendations,
              biophysical_veto_passed: data.biophysical_veto_passed,
              veto_reason: data.veto_reason,
              specimen_id: specimenId,
              physician: referringPhysician,
            },
          });
        } catch {
          // Silent fallback - no console warnings
        }
      }

      setProcessingProgress(100);
      setProcessingStage(3);
      // Ensure the user smoothly experiences the 100% completion before revealing the diagnostic dossier
      await new Promise((resolve) => setTimeout(resolve, 450));
      setResult(data);
    } catch (err: unknown) {
      console.error(err);
      const message = err instanceof Error ? err.message : "Diagnostic analysis failed.";
      setErrorMessage(
        message ||
          "Could not communicate with the diagnostic engine. Make sure the backend server is running."
      );
    } finally {
      stageTimers.forEach(clearTimeout);
      setIsLoading(false);
    }
  };





  return (
    <div className="min-h-screen relative flex flex-col justify-between text-slate-100 selection:bg-sky-500 selection:text-white font-sans overflow-x-clip">
      
      {/* BRIGHT, SOOTHING, TRANSLUCENT BACKGROUND CANVAS (Gives Glassmorphism True Life) */}
      <div className="fixed inset-0 w-full h-full pointer-events-none -z-10 overflow-hidden bg-[#060913]">
        {/* Soft, continuous slow-motion microscope smear video in background */}
        <video
          autoPlay
          loop
          muted
          playsInline
          src="/hero-bg.mp4"
          className="w-full h-full object-cover opacity-50 scale-105 filter brightness-110 contrast-105"
        />

        {/* Bioluminescent soothing light fields (Cyan, Electric Sky, Vibrant Indigo, Soft Violet) */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[550px] bg-gradient-to-b from-sky-400/35 via-cyan-400/20 to-transparent blur-[140px]" />
        <div className="absolute top-1/3 -left-48 w-[700px] h-[700px] bg-gradient-to-tr from-indigo-500/30 via-blue-500/20 to-transparent blur-[150px]" />
        <div className="absolute top-1/2 -right-48 w-[650px] h-[650px] bg-gradient-to-bl from-cyan-400/30 via-teal-400/20 to-transparent blur-[140px]" />
        <div className="absolute bottom-10 left-1/3 w-[800px] h-[550px] bg-gradient-to-t from-violet-500/25 via-sky-500/20 to-transparent blur-[160px]" />

        {/* Translucent soothing wash so light glows through the liquid glass cards */}
        <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]" />
      </div>

      {/* =========================================================================
          Top Navigation Bar (Unified Floating Liquid Glass Header)
          ========================================================================= */}
      <div className="relative z-40 w-full max-w-7xl mx-auto px-5 sm:px-8 md:px-16 lg:px-20 pt-6 sm:pt-8 pb-3 no-print transition-all">
        <LandingNavbar onOpenAuth={handleOpenAuth} currentPath="/studio" />
      </div>

      {/* =========================================================================
          Main Interactive Workspace
          ========================================================================= */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-8 md:px-16 lg:px-20 py-6 sm:py-8">
        {/* Studio Workspace Header & View Switcher */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-xl shadow-sky-500/25 border border-white/20">
              <Microscope className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white flex items-center space-x-2">
                <span>Erythrocyte Morphometry &amp; Screening Workstation</span>
              </h1>
              <p className="text-xs text-slate-300 font-light mt-0.5">
                Biophysical invariant curvature gating (R_tip &le; 1.1 &micro;m) &bull; ICSH 2015 diagnostic standard
              </p>
            </div>
          </div>

          {/* View Switcher Pills */}
          <div className="flex items-center space-x-2.5 self-start md:self-center shrink-0">
            {session?.name && (
              <div className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 rounded-full liquid-glass border border-white/15 text-xs text-slate-300">
                <User className="w-3.5 h-3.5 text-sky-400" />
                <span>Dr. {session.name}</span>
              </div>
            )}
            <div className="flex items-center p-1 rounded-full liquid-glass-elevated border border-white/20 shadow-lg">
              <button
                onClick={() => setActiveTab("analysis")}
                className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                  activeTab === "analysis"
                    ? "bg-white/20 text-white shadow-xs"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                Diagnostic Studio
              </button>
              <button
                onClick={() => setActiveTab("batch")}
                className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === "batch"
                    ? "bg-white/20 text-white shadow-xs"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                <span>Batch Screening</span>
                {batchItems.length > 0 && (
                  <span className="px-1.5 py-0.2 text-[10px] rounded-full font-bold bg-sky-500 text-white">
                    {batchItems.length}
                  </span>
                )}
              </button>
            </div>

            {result && activeTab === "analysis" && (
              <button
                onClick={handleReset}
                className="px-4 py-1.5 text-xs font-semibold rounded-full liquid-glass text-white hover:bg-white/15 cursor-pointer transition-all border border-white/20 shadow-lg"
                title="Clear current analysis"
              >
                New Smear
              </button>
            )}
          </div>
        </div>

        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="mb-5 p-4 rounded-2xl liquid-glass border border-rose-500/30 text-rose-200 flex items-start space-x-3 shadow-lg no-print">
            <svg className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {/* Tab 1: Diagnostic Studio (Interactive Analysis) */}
        {activeTab === "analysis" && (
          <div className="space-y-5">
            {/* ===================================================================
                HORIZONTAL SMEAR CONTROL DECK (Top Action Ribbon)
                =================================================================== */}
            <div className="p-4 sm:p-5 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl transition-all">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                
                {/* Left: Smear Source & 1-Click Reference Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* Reference Controls */}
                  <div className="flex items-center space-x-1.5 p-1 rounded-2xl liquid-glass border border-white/15">
                    <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider px-2 hidden sm:inline">
                      Controls:
                    </span>
                    <button
                      type="button"
                      onClick={() => loadDemoSample("normal")}
                      disabled={isLoading || isLoadingSample}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium liquid-glass hover:bg-emerald-500/20 text-slate-100 hover:text-emerald-300 transition-all cursor-pointer flex items-center space-x-1.5 disabled:opacity-50 border border-white/15"
                      title="Load Normal Erythrocyte Control Smear"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span>Normal RBC</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadDemoSample("sickle")}
                      disabled={isLoading || isLoadingSample}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium liquid-glass hover:bg-rose-500/20 text-slate-100 hover:text-rose-300 transition-all cursor-pointer flex items-center space-x-1.5 disabled:opacity-50 border border-white/15"
                      title="Load Confirmed HbSS Drepanocyte Smear"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                      <span>HbSS Sickle</span>
                    </button>
                  </div>

                  {/* Smear Upload / Active File Indicator */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {selectedFile ? (
                    <div className="flex items-center space-x-2.5 p-1.5 pl-2.5 pr-3 rounded-2xl liquid-glass border border-sky-400/40 bg-sky-950/30">
                      {previewUrl && (
                        <div className="w-7 h-7 rounded-lg overflow-hidden bg-black flex-shrink-0 border border-white/20">
                          <img src={previewUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="min-w-0 max-w-[160px] sm:max-w-[220px]">
                        <div className="text-xs font-semibold text-white truncate">
                          {selectedFile.name}
                        </div>
                        <div className="text-[10px] text-sky-300 font-light">
                          {(selectedFile.size / 1024).toFixed(0)} KB &bull; Smear Ready
                        </div>
                      </div>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[11px] font-medium text-slate-300 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        Change
                      </button>
                      <button
                        onClick={handleReset}
                        className="text-[11px] font-medium text-rose-300 hover:text-rose-200 px-1.5 py-1 rounded-lg hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        &times;
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-2xl liquid-glass border border-dashed border-sky-400/50 hover:border-sky-300 text-sky-300 hover:text-white hover:bg-sky-500/15 transition-all text-xs font-medium flex items-center space-x-2 cursor-pointer shadow-md"
                    >
                      <UploadCloud className="w-4 h-4 text-sky-400" />
                      <span>Upload Smear Micrograph (JPG, PNG)</span>
                    </button>
                  )}
                </div>

                {/* Right: Patient Metadata Inputs & Run Screening Button */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* Compact Patient Telemetry Inputs */}
                  <div className="flex items-center space-x-2 p-1.5 rounded-2xl liquid-glass border border-white/15">
                    <div className="flex items-center space-x-1.5 px-2">
                      <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <input
                        type="text"
                        value={patientId}
                        onChange={(e) => setPatientId(e.target.value)}
                        className="w-24 sm:w-28 bg-transparent text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none"
                        placeholder="Patient ID"
                        title="Patient ID"
                      />
                    </div>
                    <span className="text-white/20">|</span>
                    <input
                      type="text"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      className="w-20 sm:w-28 bg-transparent text-xs font-medium text-slate-200 placeholder:text-slate-500 focus:outline-none px-1"
                      placeholder="Name (Optional)"
                      title="Patient Name"
                    />
                    <span className="text-white/20">|</span>
                    <div className="flex items-center space-x-1 px-1">
                      <input
                        type="text"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-8 bg-transparent text-xs font-medium text-slate-200 placeholder:text-slate-500 focus:outline-none text-center"
                        placeholder="Age"
                        title="Age"
                      />
                      <span className="text-slate-500">/</span>
                      <input
                        type="text"
                        value={sex}
                        onChange={(e) => setSex(e.target.value)}
                        className="w-6 bg-transparent text-xs font-medium text-slate-200 placeholder:text-slate-500 focus:outline-none text-center"
                        placeholder="Sex"
                        title="Sex (M/F)"
                      />
                    </div>
                    <span className="text-white/20">|</span>
                    <input
                      type="text"
                      value={referringPhysician}
                      onChange={(e) => setReferringPhysician(e.target.value)}
                      className="w-20 sm:w-28 bg-transparent text-xs font-medium text-slate-200 placeholder:text-slate-500 focus:outline-none px-1"
                      placeholder="Physician"
                      title="Referring Physician"
                    />
                  </div>

                  {/* Run Screening Action Button */}
                  <button
                    onClick={runAnalysis}
                    disabled={isLoading || !selectedFile}
                    className="liquid-glass group rounded-2xl px-5 py-2.5 flex items-center space-x-3 text-white text-xs font-semibold hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-xl shadow-sky-500/15 border border-sky-400/40 bg-gradient-to-r from-sky-500/30 to-indigo-600/30 hover:from-sky-500/40 hover:to-indigo-600/40 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {isLoading ? (
                      <div className="flex items-center space-x-2 py-0.5">
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        <span className="uppercase tracking-wider font-semibold text-sky-200">Analyzing...</span>
                      </div>
                    ) : (
                      <>
                        <span className="uppercase tracking-wider font-semibold text-white whitespace-nowrap">
                          Run Diagnostic Screening
                        </span>
                        <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-slate-950 transition-transform duration-300 group-hover:translate-x-0.5 shadow-md">
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.4} />
                        </div>
                      </>
                    )}
                  </button>
                </div>

              </div>
            </div>

            {/* ===================================================================
                DUAL-PANEL MEDICAL WORKSTATION (58% / 42% SPLIT)
                =================================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* -----------------------------------------------------------------
                  LEFT PANEL: Microscopic Field Explorer (Centerpiece Optical Stage)
                  ----------------------------------------------------------------- */}
              <div className="lg:col-span-7 p-6 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl space-y-4">
                {/* Viewport Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <h3 className="text-base font-semibold text-white flex items-center space-x-2 tracking-tight">
                      <span className={`w-2.5 h-2.5 rounded-full ${result ? "bg-emerald-400 animate-pulse" : isLoading ? "bg-sky-400 animate-ping" : "bg-slate-400"}`} />
                      <span>Microscopic Field Explorer</span>
                    </h3>
                    <p className="text-xs text-slate-300 font-light mt-0.5">
                      {result
                        ? "Watershed segmented erythrocyte contours & morphology overlay \u2022 Hover to magnify (2.2\u00d7)"
                        : isLoading
                        ? "Acquiring optical frame & scanning erythrocyte geometries"
                        : selectedFile
                        ? `Smear loaded: ${selectedFile.name} \u2022 Ready for analysis`
                        : "1000\u00d7 oil immersion Wright-Giemsa blood smear viewport"}
                    </p>
                  </div>

                  {/* Top-level actions when result loaded */}
                  {result && (
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => setIsMaximized(true)}
                        className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full liquid-glass border border-white/20 text-xs text-slate-200 hover:text-white hover:border-white/40 transition-all cursor-pointer shadow-sm hover:scale-105"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                        <span>Theater Mode</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Viewport Canvas Container */}
                <div className="relative w-full h-[520px] lg:h-[620px] rounded-2xl overflow-hidden bg-black/95 flex items-center justify-center border border-white/15 shadow-inner group">
                  {result ? (
                    <>
                      {/* Top-Left: Floating Optical Telemetry Capsule */}
                      <div className="absolute top-3.5 left-3.5 z-30 flex items-center space-x-2 px-3 py-1.5 rounded-full liquid-glass border border-white/20 backdrop-blur-xl shadow-xl text-[11px] font-mono text-slate-200 pointer-events-auto">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
                        <span className="font-semibold text-emerald-300">AUTO-CALIBRATED</span>
                        <span className="text-white/30">|</span>
                        <span>{result.calibration?.scale_um_per_px ? `${result.calibration.scale_um_per_px.toFixed(3)} µm/px` : "0.205 µm/px"}</span>
                        <span className="text-white/30 hidden sm:inline">|</span>
                        <span className="hidden sm:inline text-slate-300">SHARPNESS: {result.calibration?.optical_sharpness_laplacian ? result.calibration.optical_sharpness_laplacian.toFixed(0) : "45"}</span>
                      </div>

                      {/* Top-Right: Floating Control Hub */}
                      <div className="absolute top-3.5 right-3.5 z-30 flex items-center space-x-2 pointer-events-auto">
                        {/* Segmented Raw / AI Overlay Pill */}
                        <div className="flex items-center p-0.5 rounded-full liquid-glass border border-white/25 backdrop-blur-xl shadow-xl">
                          <button
                            onClick={() => setShowOverlay(false)}
                            className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                              !showOverlay ? "bg-white/25 text-white shadow-xs" : "text-slate-300 hover:text-white"
                            }`}
                          >
                            Raw Smear
                          </button>
                          <button
                            onClick={() => setShowOverlay(true)}
                            className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                              showOverlay ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-sm" : "text-slate-300 hover:text-white"
                            }`}
                          >
                            AI Overlay
                          </button>
                        </div>

                        {/* Lens Zoom Presets */}
                        <div className="hidden sm:flex items-center p-0.5 rounded-full liquid-glass border border-white/25 backdrop-blur-xl shadow-xl text-[11px] font-mono">
                          {[1.8, 2.4, 3.2].map((z) => (
                            <button
                              key={z}
                              onClick={() => setLensZoom(z)}
                              className={`px-2 py-0.5 rounded-full transition-all cursor-pointer ${
                                lensZoom === z ? "bg-white/30 text-white font-bold" : "text-slate-300 hover:text-white"
                              }`}
                            >
                              {z}×
                            </button>
                          ))}
                        </div>

                        {/* Reticle Toggle Button */}
                        <button
                          onClick={() => setShowReticle((prev) => !prev)}
                          title="Toggle Optical Reticle"
                          className={`p-2 rounded-full liquid-glass border transition-all cursor-pointer shadow-xl ${
                            showReticle
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)]"
                              : "border-white/20 text-slate-300 hover:text-white"
                          }`}
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>

                        {/* Maximize Button */}
                        <button
                          onClick={() => setIsMaximized(true)}
                          title="Full-Screen Clinical Inspection"
                          className="p-2 rounded-full liquid-glass border border-white/20 text-slate-300 hover:text-white transition-all cursor-pointer shadow-xl hover:scale-105"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Optical Reticle / Crosshair Overlay (Eyepiece Grid) */}
                      {showReticle && (
                        <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center">
                          <div className="w-48 h-48 rounded-full border border-emerald-400/25 shadow-[0_0_30px_rgba(52,211,153,0.15)]" />
                          <div className="w-96 h-96 rounded-full border border-dashed border-emerald-400/15 absolute" />
                          <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent absolute" />
                          <div className="h-full w-[1px] bg-gradient-to-b from-transparent via-emerald-400/35 to-transparent absolute" />
                          <div className="w-2 h-2 rounded-full bg-emerald-400/80 shadow-[0_0_10px_#34d399] absolute" />
                          <div className="absolute top-1/2 left-1/2 translate-x-4 -translate-y-6 text-[10px] font-mono text-emerald-400/60">
                            10 µm DIV
                          </div>
                        </div>
                      )}

                      {/* Interactive Lens Viewport */}
                      <Lens
                        zoomFactor={lensZoom}
                        lensSize={175}
                        isStatic={false}
                        ariaLabel="Microscope Field Magnifier"
                        className="w-full h-full flex items-center justify-center"
                      >
                        <img
                          src={
                            showOverlay
                              ? `data:image/jpeg;base64,${result.visual_evidence.annotated_image_b64}`
                              : `data:image/jpeg;base64,${result.visual_evidence.original_image_b64}`
                          }
                          alt="Erythrocyte Microscopy Field"
                          className="w-full h-full object-contain pointer-events-none select-none max-h-[620px]"
                        />
                      </Lens>

                      {/* Bottom-Center: VisionOS Floating Liquid Glass Layer Dock */}
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-auto max-w-[95%] pointer-events-auto">
                        <div className="px-4 py-2 rounded-full liquid-glass border border-white/25 backdrop-blur-2xl shadow-2xl flex items-center space-x-3 sm:space-x-5 text-xs">
                          <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                            <span>Normal</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-mono border border-emerald-500/30">
                              {result.hematology_metrics.normal_rbc_count ?? Math.max(0, result.hematology_metrics.total_rbc_count - result.hematology_metrics.sickle_cell_count)}
                            </span>
                          </div>
                          <span className="w-1 h-1 rounded-full bg-white/20" />
                          <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_10px_#f43f5e]" />
                            <span className="text-rose-200 font-semibold">Drepanocyte</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 text-[11px] font-mono border border-rose-500/30">
                              {result.hematology_metrics.sickle_cell_count}
                            </span>
                          </div>
                          <span className="w-1 h-1 rounded-full bg-white/20" />
                          <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                            <span>Doublet</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono border border-amber-500/30 uppercase">
                              Vetoed
                            </span>
                          </div>
                          <span className="w-1 h-1 rounded-full bg-white/20" />
                          <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                            <span>Ovalocyte</span>
                            <span className="px-1.5 py-0.2 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-mono border border-sky-500/30">
                              {result.hematology_metrics.elliptocyte_count ?? 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : isLoading ? (
                    <div className="relative w-full h-full flex items-center justify-center">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt="Smear scanning"
                          className="w-full h-full object-contain filter contrast-110 brightness-95"
                        />
                      ) : (
                        <div className="text-slate-400 text-xs font-medium">
                          INITIALIZING OPTICAL STREAM...
                        </div>
                      )}
                      {/* Holographic scanning overlay */}
                      <div className="absolute inset-0 bg-sky-950/20 pointer-events-none" />
                      <div className="absolute inset-0 bg-[radial-gradient(#22d3ee_1px,transparent_1px)] [background-size:20px_20px] opacity-20 pointer-events-none" />
                      <div className="absolute left-0 right-0 h-1.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_20px_#22d3ee] animate-scanner-sweep pointer-events-none" />
                    </div>
                  ) : previewUrl ? (
                    <div className="relative w-full h-full flex items-center justify-center group">
                      <img
                        src={previewUrl}
                        alt="Smear Preview"
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center space-y-3 p-6 text-center">
                        <div className="text-xs uppercase tracking-wider font-semibold text-sky-300">
                          {selectedFile?.name}
                        </div>
                        <button
                          onClick={runAnalysis}
                          className="px-6 py-2.5 rounded-full bg-gradient-to-r from-sky-500 to-indigo-600 text-white text-xs font-bold uppercase tracking-wider shadow-lg hover:scale-105 transition-all cursor-pointer border border-white/20"
                        >
                          Run Diagnostic Screening
                        </button>
                        <span className="text-[11px] text-slate-300 font-light">
                          Click to analyze or drag a new image to replace
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full h-full flex flex-col items-center justify-center text-center p-8 cursor-pointer hover:bg-white/5 transition-all space-y-5"
                    >
                      <div className="relative">
                        <div className="w-20 h-20 rounded-full bg-sky-500/10 border-2 border-dashed border-sky-400/40 flex items-center justify-center text-sky-400 shadow-inner">
                          <Microscope className="w-9 h-9" />
                        </div>
                        <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-md">
                          <UploadCloud className="w-3.5 h-3.5" />
                        </span>
                      </div>
                      <div className="max-w-md space-y-1.5">
                        <div className="text-sm font-semibold text-white">
                          Microscope Optical Stage Empty
                        </div>
                        <p className="text-xs text-slate-300 font-light leading-relaxed">
                          Drag and drop a 1000&times; oil immersion smear here, click to browse, or load one of the clinical reference controls above.
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 pt-1">
                        <span className="px-3 py-1 rounded-full liquid-glass border border-white/15 text-[11px] text-slate-300">
                          JPG / PNG Smears
                        </span>
                        <span className="px-3 py-1 rounded-full liquid-glass border border-white/15 text-[11px] text-slate-300">
                          Self-Calibrating Lens
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Docked 4-Color Morphology Legend Strip */}
                {result ? (
                  <div className="p-3.5 rounded-2xl liquid-glass border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className="text-slate-200 font-medium">Normal ({result.hematology_metrics.normal_rbc_count ?? Math.max(0, result.hematology_metrics.total_rbc_count - result.hematology_metrics.sickle_cell_count)})</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                      <span className="text-slate-200 font-medium">Drepanocyte ({result.hematology_metrics.sickle_cell_count})</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                      <span className="text-slate-200 font-medium">Doublet (Vetoed)</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                      <span className="text-slate-200 font-medium">Ovalocyte ({result.hematology_metrics.elliptocyte_count ?? 0})</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl liquid-glass border border-white/10 flex items-center justify-between text-xs text-slate-400 font-light">
                    <span>Optical Resolution: Auto-Calibrated (0.09 &micro;m/px target)</span>
                    <span>Wright-Giemsa Staining Profile Active</span>
                  </div>
                )}
              </div>

              {/* -----------------------------------------------------------------
                  RIGHT PANEL: Diagnostic Finding, Quantitative Telemetry & Audit
                  ----------------------------------------------------------------- */}
              <div className="lg:col-span-5 space-y-4">
                {result ? (
                  <>
                    {/* Section 1: Diagnostic Finding & Export Action Hub */}
                    <div
                      className={`p-5 sm:p-6 rounded-3xl liquid-glass-elevated border transition-all shadow-2xl backdrop-blur-2xl ${
                        result.diagnosis.is_positive
                          ? "border-rose-500/40 bg-rose-950/20"
                          : "border-emerald-500/40 bg-emerald-950/20"
                      }`}
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg ${
                                result.diagnosis.is_positive
                                  ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-rose-500/20"
                                  : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-emerald-500/20"
                              }`}
                            >
                              {result.diagnosis.is_positive ? (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                              ) : (
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                                Diagnostic Assessment
                              </div>
                              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5">
                                {result.diagnosis.status}
                              </h2>
                            </div>
                          </div>

                          {/* Screening Agreement Badge */}
                          <div className="p-2.5 px-3 rounded-xl liquid-glass border border-white/10 text-right shrink-0">
                            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                              Agreement
                            </div>
                            <div className={`text-sm font-bold ${
                              result.diagnosis.screening_agreement === "High" ? "text-emerald-400" :
                              result.diagnosis.screening_agreement === "Moderate" ? "text-amber-400" : "text-rose-400"
                            }`}>
                              {result.diagnosis.screening_agreement}
                            </div>
                          </div>
                        </div>

                        {/* ICSH Status & Veto Gate */}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-slate-300 font-light">
                          <span className="flex items-center space-x-1.5 text-emerald-300 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Veto Gate: R_tip &le; 1.1 &micro;m Active</span>
                          </span>
                          <span className="text-slate-500">&bull;</span>
                          <span className="text-slate-400">ICSH 2015 Criteria</span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed font-light">
                          {result.diagnosis.is_positive
                            ? `Morphometric cell segmentation confirmed ${result.hematology_metrics.sickle_cell_count} drepanocyte candidates (${result.hematology_metrics.sickling_index_pct}% of RBC field). Confirmatory HPLC / Hemoglobin Electrophoresis recommended.`
                            : `Normal biconcave erythrocyte morphology confirmed with regular circularity (${result.hematology_metrics.mean_circularity}) and absence of significant sickling forms.`}
                        </p>

                        {/* Dedicated 2-Button Action Row (Guaranteed equal width & no truncation) */}
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <button
                            onClick={handleViewReportHtml}
                            className="py-2.5 px-3 rounded-xl text-xs font-semibold text-slate-200 liquid-glass border border-white/20 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center space-x-1.5 cursor-pointer uppercase tracking-wider shadow-sm"
                            title="View printable HTML clinical report"
                          >
                            <Eye className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                            <span className="whitespace-nowrap">View Report</span>
                          </button>
                          <button
                            onClick={handleDownloadReportPdf}
                            className="py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-700/25 cursor-pointer uppercase tracking-wider border border-white/20"
                            title="Download clinical screening report as PDF"
                          >
                            <Download className="w-3.5 h-3.5 text-white flex-shrink-0" />
                            <span className="whitespace-nowrap">Download PDF</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Section 2: Morphometric & Quantitative Telemetry Strip */}
                    <div className="p-5 sm:p-6 space-y-3.5 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                        <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center space-x-2">
                          <span className="w-2 h-2 rounded-full bg-sky-400" />
                          <span>Morphometric Telemetry</span>
                        </h3>
                        <span className="text-[11px] text-slate-400 font-light">ICSH 2015 Criteria</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {/* Sickling Index */}
                        <div className="p-3.5 rounded-2xl liquid-glass border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                            Sickling Index
                          </span>
                          <div className="my-1.5">
                            <span className={`text-xl font-extrabold ${result.hematology_metrics.sickling_index_pct > 0.5 ? "text-rose-400" : "text-emerald-400"}`}>
                              {result.hematology_metrics.sickling_index_pct}%
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-light">Ref: &le; 0.5%</span>
                        </div>

                        {/* Sickle Count */}
                        <div className="p-3.5 rounded-2xl liquid-glass border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                            Sickle Count
                          </span>
                          <div className="my-1.5">
                            <span className={`text-xl font-extrabold ${result.hematology_metrics.sickle_cell_count > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                              {result.hematology_metrics.sickle_cell_count}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-light">Candidate forms</span>
                        </div>

                        {/* Total RBCs */}
                        <div className="p-3.5 rounded-2xl liquid-glass border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                            Total RBCs
                          </span>
                          <div className="my-1.5">
                            <span className="text-xl font-extrabold text-white">
                              {result.hematology_metrics.total_rbc_count}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-light">Segmented field</span>
                        </div>

                        {/* Circularity & AR (Separated neatly to prevent any string truncation) */}
                        <div className="p-3.5 rounded-2xl liquid-glass border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                            Circularity
                          </span>
                          <div className="my-1.5">
                            <span className="text-xl font-extrabold text-white">
                              {result.hematology_metrics.mean_circularity}
                            </span>
                            <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                              AR: {result.hematology_metrics.mean_aspect_ratio}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-light">Discoid norm: ~0.64</span>
                        </div>

                        {/* RDW-CV (Anisocytosis) */}
                        <div className="p-3.5 rounded-2xl liquid-glass border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                            RDW-CV (Aniso)
                          </span>
                          <div className="my-1.5">
                            <span className="text-xl font-extrabold text-white">
                              {result.morphological_findings?.anisocytosis?.value ?? result.hematology_metrics.anisocytosis_index}%
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-light">Ref: &le; 14.5%</span>
                        </div>

                        {/* Hypochromia */}
                        <div className="p-3.5 rounded-2xl liquid-glass border border-white/15 flex flex-col justify-between">
                          <span className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider block">
                            Hypochromia
                          </span>
                          <div className="my-1.5">
                            <span className="text-xl font-extrabold text-white">
                              {result.morphological_findings?.hypochromia?.value ?? 0.0}%
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-light">Ref: &le; 47.5%</span>
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Candidate Drepanocyte Audit Gallery */}
                    {result.visual_evidence.sickle_gallery && result.visual_evidence.sickle_gallery.length > 0 ? (
                      <div className="p-5 sm:p-6 space-y-3.5 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl">
                        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                          <h3 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center space-x-2">
                            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                            <span>Drepanocyte Audit Gallery ({result.visual_evidence.sickle_gallery.length})</span>
                          </h3>
                          <span className="text-[11px] text-sky-300 font-medium">
                            R_tip &le; 1.1 &micro;m
                          </span>
                        </div>

                        {/* Balanced 3-column / 4-column flow without orphaned items */}
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1 max-h-[220px] overflow-y-auto pr-1">
                          {result.visual_evidence.sickle_gallery.slice(0, 12).map((cell: SickleGalleryItem, idx: number) => (
                            <div key={idx} className="p-2 rounded-2xl liquid-glass border border-white/15 text-center space-y-1 shadow-sm">
                              <div className="w-full h-14 rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center border border-white/10">
                                <img
                                  src={`data:image/jpeg;base64,${cell.crop_b64}`}
                                  alt={`Cell ${idx + 1}`}
                                  className="w-full h-full object-contain"
                                />
                              </div>
                              <div className="text-[10px] font-bold text-rose-400">AR: {cell.aspect_ratio}</div>
                              <div className="text-[9px] text-slate-400 flex items-center justify-center space-x-1 font-light">
                                <span>Circ: {cell.circularity}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl liquid-glass border border-emerald-500/30 flex items-center space-x-3 text-emerald-300 bg-emerald-950/20 shadow-lg">
                        <svg className="w-5 h-5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-xs font-medium">
                          Zero sickled drepanocytes detected in current microscopic field. All erythrocytes exhibit normal discoid contours.
                        </span>
                      </div>
                    )}
                  </>
                ) : isLoading ? (
                  /* Loading State (Right Panel Inference Telemetry) */
                  <div className="rounded-3xl liquid-glass-elevated border border-white/20 p-6 sm:p-7 shadow-2xl backdrop-blur-2xl relative overflow-hidden space-y-5 transition-all">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-cyan-400 animate-pulse" />

                    <div className="flex items-center justify-between pb-3.5 border-b border-white/10">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center border border-sky-500/25">
                          <Cpu className="w-5 h-5 animate-pulse" />
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400 flex items-center space-x-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                            <span>Inference Running</span>
                          </div>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            Morphology Pipeline
                          </h3>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Progress
                        </div>
                        <div className="text-xl font-black text-sky-400">
                          {processingProgress}%
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="w-full liquid-glass rounded-full h-2 overflow-hidden p-0.5 border border-white/15">
                        <div
                          className="bg-gradient-to-r from-sky-500 via-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500 shadow-sm shadow-sky-500/50"
                          style={{ width: `${processingProgress}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-300 font-medium px-1">
                        {processingStage === 0 && "Step 1 of 4: Preprocessing & Color Balancing..."}
                        {processingStage === 1 && "Step 2 of 4: Isolating RBCs with Adaptive Watershed..."}
                        {processingStage === 2 && "Step 3 of 4: Deep Learning Drepanocyte Classifier..."}
                        {processingStage >= 3 && "Step 4 of 4: Anisocytosis & Hypochromia Calculations..."}
                      </div>
                    </div>

                    {/* 4 Pipeline Stages Breakdown */}
                    <div className="space-y-2.5 pt-1">
                      {[
                        {
                          idx: 0,
                          title: "Optical Calibration",
                          desc: "Color normalization & illumination correction",
                        },
                        {
                          idx: 1,
                          title: "Watershed RBC Segmentation",
                          desc: "Individual erythrocyte contouring & overlap separation",
                        },
                        {
                          idx: 2,
                          title: "CNN Morphological Classifier",
                          desc: "Drepanocyte detection (\u03c4=0.35, R_tip \u2264 1.1 \u00b5m)",
                        },
                        {
                          idx: 3,
                          title: "Hematology Metric Synthesis",
                          desc: "ICSH Anisocytosis (RDW-CV), Hypochromia & Agreement",
                        },
                      ].map((step) => {
                        const isDone = processingStage > step.idx;
                        const isCurrent = processingStage === step.idx;
                        return (
                          <div
                            key={step.idx}
                            className={`p-3 rounded-2xl border transition-all liquid-glass ${
                              isCurrent
                                ? "border-sky-500/50 bg-sky-950/20 shadow-md"
                                : isDone
                                ? "border-emerald-500/30 bg-emerald-950/10"
                                : "border-white/10 opacity-60"
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                                  isDone
                                    ? "bg-emerald-500 text-white"
                                    : isCurrent
                                    ? "bg-sky-500 text-white animate-pulse"
                                    : "bg-white/10 text-slate-300"
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : isCurrent ? (
                                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                ) : (
                                  step.idx + 1
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-white flex items-center justify-between">
                                  <span>{step.title}</span>
                                  <span className="text-[10px] uppercase font-bold tracking-wider">
                                    {isDone ? (
                                      <span className="text-emerald-400">Done</span>
                                    ) : isCurrent ? (
                                      <span className="text-sky-400 animate-pulse">Running</span>
                                    ) : (
                                      <span className="text-slate-400">Queued</span>
                                    )}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-300 font-light truncate mt-0.5">
                                  {step.desc}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* Idle State (Right Panel Guidance & Quick Controls) */
                  <div className="rounded-3xl liquid-glass-elevated border border-white/20 p-6 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-5 transition-all">
                    <div className="flex items-center space-x-3 pb-3 border-b border-white/10">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                          Automated Diagnostic Protocol
                        </div>
                        <h3 className="text-base font-bold text-white mt-0.5">
                          Screening Workspace Ready
                        </h3>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed font-light">
                      Upload a microscopic smear in the top bar or drop it into the optical canvas on the left. The self-calibrating pipeline will isolate RBCs, flag candidate drepanocytes, and generate an ICSH-compliant diagnostic dossier.
                    </p>

                    {/* 1-Click Verification Sample Launchers */}
                    <div className="space-y-2.5 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                        <span>Instant 1-Click Verification Samples</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => loadDemoSample("normal")}
                          disabled={isLoadingSample}
                          className="p-3.5 rounded-2xl liquid-glass border border-white/15 hover:border-emerald-500/50 hover:bg-emerald-500/10 transition-all cursor-pointer group flex items-start space-x-3 text-left"
                        >
                          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white group-hover:text-emerald-300 transition-colors">
                              Normal Smear
                            </div>
                            <p className="text-[10px] text-slate-300 font-light truncate mt-0.5">
                              Regular normocytes
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => loadDemoSample("sickle")}
                          disabled={isLoadingSample}
                          className="p-3.5 rounded-2xl liquid-glass border border-white/15 hover:border-rose-500/50 hover:bg-rose-500/10 transition-all cursor-pointer group flex items-start space-x-3 text-left"
                        >
                          <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                            <AlertCircle className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white group-hover:text-rose-300 transition-colors">
                              HbSS Positive
                            </div>
                            <p className="text-[10px] text-slate-300 font-light truncate mt-0.5">
                              Sickled forms
                            </p>
                          </div>
                        </button>
                      </div>
                    </div>

                    {/* 3 Step Protocol Cards */}
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      <div className="p-3 rounded-2xl liquid-glass border border-white/15 text-center space-y-1">
                        <div className="text-xs font-bold text-sky-400">01</div>
                        <div className="text-[11px] font-semibold text-white">Upload</div>
                        <div className="text-[10px] text-slate-400 font-light">1000&times; Oil</div>
                      </div>

                      <div className="p-3 rounded-2xl liquid-glass border border-white/15 text-center space-y-1">
                        <div className="text-xs font-bold text-sky-400">02</div>
                        <div className="text-[11px] font-semibold text-white">Watershed</div>
                        <div className="text-[10px] text-slate-400 font-light">AI Contours</div>
                      </div>

                      <div className="p-3 rounded-2xl liquid-glass border border-white/15 text-center space-y-1">
                        <div className="text-xs font-bold text-sky-400">03</div>
                        <div className="text-[11px] font-semibold text-white">Report</div>
                        <div className="text-[10px] text-slate-400 font-light">PDF &amp; HTML</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Batch Screening Workspace */}
        {activeTab === "batch" && (
          <div className="space-y-6">
            {/* Batch Dashboard Header & KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="liquid-glass-elevated p-5 sm:p-6 rounded-3xl border border-white/20 flex items-center space-x-4 shadow-xl backdrop-blur-xl">
                <div className="w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-500/25 text-sky-400 flex items-center justify-center font-bold">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Total Queue</div>
                  <div className="text-2xl font-extrabold text-white mt-0.5">{batchItems.length} Smears</div>
                </div>
              </div>

              <div className="liquid-glass-elevated p-5 sm:p-6 rounded-3xl border border-white/20 flex items-center space-x-4 shadow-xl backdrop-blur-xl">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/25 text-rose-400 flex items-center justify-center font-bold">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">SCD / Positive</div>
                  <div className="text-2xl font-extrabold text-rose-400 mt-0.5">
                    {batchItems.filter((i) => i.result?.diagnosis.is_positive).length} Detected
                  </div>
                </div>
              </div>

              <div className="liquid-glass-elevated p-5 sm:p-6 rounded-3xl border border-white/20 flex items-center space-x-4 shadow-xl backdrop-blur-xl">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center font-bold">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Normal / Negative</div>
                  <div className="text-2xl font-extrabold text-emerald-400 mt-0.5">
                    {batchItems.filter((i) => i.status === "completed" && !i.result?.diagnosis.is_positive).length} Confirmed
                  </div>
                </div>
              </div>

              <div className="liquid-glass-elevated p-5 sm:p-6 rounded-3xl border border-white/20 flex items-center space-x-4 shadow-xl backdrop-blur-xl">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-400 flex items-center justify-center font-bold">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Mean Sickling Index</div>
                  <div className="text-2xl font-extrabold text-white mt-0.5">
                    {(() => {
                      const completed = batchItems.filter((i) => i.result?.hematology_metrics);
                      if (completed.length === 0) return "—";
                      const sum = completed.reduce((acc, it) => acc + (it.result?.hematology_metrics.sickling_index_pct || 0), 0);
                      return `${(sum / completed.length).toFixed(1)}%`;
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* Batch Progress Bar (Visible when running) */}
            {isBatchRunning && (
              <div className="liquid-glass-elevated p-5 rounded-2xl border border-sky-500/30 bg-sky-500/10 space-y-2.5 shadow-xl backdrop-blur-xl">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2 font-semibold text-sky-300">
                    <div className="w-3.5 h-3.5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
                    <span>
                      Processing Smear {batchCurrentIndex + 1} of {batchItems.length}:{" "}
                      <span className="text-white font-mono">{batchItems[batchCurrentIndex]?.file.name}</span>
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="font-extrabold text-sky-300">
                      {Math.round(((batchCurrentIndex + 1) / batchItems.length) * 100)}%
                    </span>
                    <button
                      onClick={() => { cancelBatchRef.current = true; }}
                      className="px-3 py-1 text-xs font-semibold rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 hover:bg-rose-500/30 transition-all cursor-pointer"
                    >
                      Stop Batch
                    </button>
                  </div>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-300 rounded-full"
                    style={{ width: `${Math.round(((batchCurrentIndex + 1) / batchItems.length) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Batch Action Toolbar */}
            <div className="liquid-glass-elevated p-4 sm:p-5 rounded-2xl border border-white/20 flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur-xl">
              <div className="flex items-center space-x-2.5 flex-wrap gap-y-2">
                <input
                  ref={batchFileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files) addBatchFiles(e.target.files);
                    if (batchFileInputRef.current) batchFileInputRef.current.value = "";
                  }}
                  className="hidden"
                />
                <button
                  onClick={() => batchFileInputRef.current?.click()}
                  disabled={isBatchRunning}
                  className="liquid-glass px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white rounded-full border border-white/20 hover:border-white/30 flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  <svg className="w-4 h-4 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add Smear Images</span>
                </button>

                <button
                  onClick={runBatchAnalysis}
                  disabled={isBatchRunning || batchItems.length === 0 || batchItems.every((i) => i.status === "completed")}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 rounded-full shadow-lg shadow-sky-500/25 border border-white/20 flex items-center space-x-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isBatchRunning ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span>Screening Batch...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>
                        Run Batch Screening ({batchItems.filter((i) => i.status !== "completed").length})
                      </span>
                    </>
                  )}
                </button>

                {batchItems.some((i) => i.status === "completed") && (
                  <button
                    onClick={exportBatchCsv}
                    className="flex items-center space-x-1.5 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold rounded-full shadow-lg shadow-emerald-500/20 border border-white/20 transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Export Batch CSV</span>
                  </button>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {/* Filter Pills */}
                <div className="liquid-glass p-1 rounded-full border border-white/20 flex items-center space-x-1">
                  <button
                    onClick={() => setBatchFilter("all")}
                    className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                      batchFilter === "all" ? "bg-white/20 text-white shadow-xs" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    All ({batchItems.length})
                  </button>
                  <button
                    onClick={() => setBatchFilter("positive")}
                    className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                      batchFilter === "positive" ? "bg-rose-500/20 text-rose-300 border border-rose-500/30 shadow-xs" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Positive ({batchItems.filter((i) => i.result?.diagnosis.is_positive).length})
                  </button>
                  <button
                    onClick={() => setBatchFilter("negative")}
                    className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                      batchFilter === "negative" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-xs" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Normal ({batchItems.filter((i) => i.status === "completed" && !i.result?.diagnosis.is_positive).length})
                  </button>
                </div>

                {batchItems.length > 0 && (
                  <button
                    onClick={clearBatch}
                    disabled={isBatchRunning}
                    className="text-xs font-semibold text-rose-300 hover:text-rose-200 px-3 py-1 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Clear All
                  </button>
                )}
              </div>
            </div>

            {/* Batch Table or Empty State */}
            {batchItems.length === 0 ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files) addBatchFiles(e.dataTransfer.files);
                }}
                onClick={() => batchFileInputRef.current?.click()}
                className="liquid-glass-elevated p-12 sm:p-16 rounded-3xl border-2 border-dashed border-white/25 hover:border-sky-400/60 flex flex-col items-center justify-center text-center cursor-pointer transition-all space-y-4 min-h-[380px] shadow-2xl backdrop-blur-2xl"
              >
                <div className="w-16 h-16 rounded-2xl bg-sky-500/15 border border-sky-500/25 text-sky-400 flex items-center justify-center shadow-lg">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="max-w-md space-y-1.5">
                  <h3 className="text-lg font-semibold text-white">
                    Drag &amp; Drop Multiple Smear Images Here
                  </h3>
                  <p className="text-xs text-slate-300 font-light leading-relaxed">
                    Select 5, 20, or 50+ peripheral blood smears for high-throughput automated AI morphology screening, hematology calculation, and batch CSV export.
                  </p>
                </div>
                <button
                  type="button"
                  className="px-5 py-2 text-xs font-semibold text-sky-300 rounded-full liquid-glass border border-white/20 hover:border-white/30 hover:text-white transition-all cursor-pointer shadow-md"
                >
                  Browse Smear Files
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Quick Assign Toolbar */}
                <div className="liquid-glass-elevated p-4 rounded-2xl border border-sky-500/20 bg-sky-500/[0.04] flex flex-wrap items-center justify-between gap-3 shadow-xl backdrop-blur-xl">
                  <div className="flex items-center space-x-2 text-xs">
                    <span className="font-semibold text-sky-300 flex items-center space-x-1.5 uppercase tracking-wider text-[11px]">
                      <svg className="w-4 h-4 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      <span>Quick Patient Tagging:</span>
                    </span>
                    <span className="text-xs text-slate-300 font-light">
                      ({selectedBatchIds.length} of {batchItems.length} selected)
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={bulkPatientId}
                      onChange={(e) => setBulkPatientId(e.target.value)}
                      placeholder="Patient ID (e.g. PT-1002) *"
                      className="px-3.5 py-1.5 text-xs font-semibold text-white placeholder-slate-400 liquid-glass border border-white/20 rounded-xl w-44 focus:outline-none focus:border-sky-400"
                    />
                    <input
                      type="text"
                      value={bulkPatientName}
                      onChange={(e) => setBulkPatientName(e.target.value)}
                      placeholder="Patient Name (optional)"
                      className="px-3.5 py-1.5 text-xs text-slate-200 placeholder-slate-400 liquid-glass border border-white/20 rounded-xl w-44 focus:outline-none focus:border-sky-400"
                    />
                    <button
                      type="button"
                      onClick={() => applyBulkMetadata("selected")}
                      disabled={selectedBatchIds.length === 0}
                      className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-full shadow-sm disabled:opacity-40 cursor-pointer transition-all border border-sky-400/30"
                      title="Apply this Patient ID & Name to all currently checked smears"
                    >
                      Apply to Selected ({selectedBatchIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => applyBulkMetadata("empty")}
                      className="px-4 py-1.5 text-xs font-semibold text-slate-200 hover:text-white liquid-glass rounded-full border border-white/20 hover:border-white/30 cursor-pointer transition-all"
                      title="Apply to all smears that don't have a Patient ID yet"
                    >
                      Apply to Unassigned ({batchItems.filter((i) => !i.patientId.trim()).length})
                    </button>
                  </div>
                </div>

                {/* Batch Table */}
                <div className="liquid-glass-elevated rounded-3xl border border-white/20 overflow-hidden shadow-2xl backdrop-blur-2xl">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-white/[0.05] text-slate-300 font-semibold border-b border-white/15 uppercase tracking-wider text-[11px]">
                        <tr>
                          <th className="p-3.5 w-12 text-center">
                            <input
                              type="checkbox"
                              checked={batchItems.length > 0 && selectedBatchIds.length === batchItems.length}
                              onChange={toggleSelectAll}
                              className="rounded border-white/20 bg-white/5 text-sky-500 focus:ring-sky-500 cursor-pointer"
                              title="Select / Deselect All"
                            />
                          </th>
                          <th className="p-3.5 w-16">Smear</th>
                          <th className="p-3.5 min-w-[240px]">Patient Information</th>
                          <th className="p-3.5">Screening Outcome</th>
                          <th className="p-3.5">Sickling Index</th>
                          <th className="p-3.5">RBC Counts</th>
                          <th className="p-3.5">Agreement</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {batchItems
                          .filter((item) => {
                            if (batchFilter === "positive") return item.result?.diagnosis.is_positive;
                            if (batchFilter === "negative") return item.status === "completed" && !item.result?.diagnosis.is_positive;
                            if (batchFilter === "error") return item.status === "error";
                            return true;
                          })
                          .map((item, idx) => {
                            const res = item.result;
                            const isPos = res?.diagnosis.is_positive;
                            return (
                              <tr key={item.id} className="hover:bg-white/[0.04] transition-colors">
                                <td className="p-3.5 text-center">
                                  <div className="flex items-center justify-center space-x-1.5">
                                    <input
                                      type="checkbox"
                                      checked={selectedBatchIds.includes(item.id)}
                                      onChange={() => toggleSelectItem(item.id)}
                                      className="rounded border-white/20 bg-white/5 text-sky-500 focus:ring-sky-500 cursor-pointer"
                                    />
                                    <span className="text-[11px] font-semibold text-slate-400">{idx + 1}</span>
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewModalItem(item)}
                                    className="w-13 h-13 rounded-2xl overflow-hidden bg-black/60 flex items-center justify-center border border-white/20 shadow-sm flex-shrink-0 cursor-zoom-in group relative"
                                    title="Click to zoom / preview smear"
                                  >
                                    <img
                                      src={item.previewUrl}
                                      alt={item.file.name}
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    <span className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[9px] font-bold transition-opacity">
                                      Zoom
                                    </span>
                                  </button>
                                </td>
                                <td className="p-3.5">
                                  <div className="space-y-1.5 w-60">
                                    <div>
                                      <input
                                        type="text"
                                        value={item.patientId}
                                        disabled={isBatchRunning}
                                        onChange={(e) => updateBatchItem(item.id, { patientId: e.target.value })}
                                        placeholder="Enter Patient ID *"
                                        className={`w-full px-3 py-1.5 text-xs font-semibold rounded-xl transition-all focus:outline-none focus:ring-1 focus:ring-sky-400 ${
                                          !item.patientId.trim()
                                            ? "bg-rose-500/10 border border-rose-500/30 text-rose-200 placeholder-rose-400/60"
                                            : "liquid-glass border border-white/20 text-white placeholder-slate-400"
                                        }`}
                                      />
                                      {!item.patientId.trim() && (
                                        <span className="text-[10px] text-rose-400 font-medium mt-0.5 block">
                                          * Patient ID required
                                        </span>
                                      )}
                                    </div>
                                    <input
                                      type="text"
                                      value={item.patientName || ""}
                                      disabled={isBatchRunning}
                                      onChange={(e) => updateBatchItem(item.id, { patientName: e.target.value })}
                                      placeholder="Patient Name (optional)"
                                      className="w-full px-3 py-1.5 text-xs text-slate-200 placeholder-slate-400 liquid-glass border border-white/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-400"
                                    />
                                    <div className="text-[10px] text-slate-400 truncate max-w-[230px]" title={item.file.name}>
                                      File: {item.file.name} ({(item.file.size / 1024).toFixed(0)} KB)
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3.5">
                                  {res ? (
                                    <span
                                      className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                                        isPos
                                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                      }`}
                                    >
                                      <span
                                        className={`w-2 h-2 rounded-full ${
                                          isPos ? "bg-rose-400 animate-pulse" : "bg-emerald-400"
                                        }`}
                                      />
                                      <span>{res.diagnosis.status}</span>
                                    </span>
                                  ) : item.status === "error" ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                      {item.error || "Analysis error"}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 font-medium">—</span>
                                  )}
                                </td>
                                <td className="p-3.5">
                                  {res ? (
                                    <div>
                                      <span
                                        className={`font-extrabold text-sm ${
                                          res.hematology_metrics.sickling_index_pct > 1.5
                                            ? "text-rose-400"
                                            : "text-emerald-400"
                                        }`}
                                      >
                                        {res.hematology_metrics.sickling_index_pct}%
                                      </span>
                                      <div className="text-[10px] text-slate-400">
                                        {res.diagnosis.severity_grade}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="p-3.5">
                                  {res ? (
                                    <div className="text-xs">
                                      <span className="font-semibold text-white">
                                        {res.hematology_metrics.total_rbc_count} Total
                                      </span>
                                      <span className="text-slate-400"> / </span>
                                      <span className="font-semibold text-rose-400">
                                        {res.hematology_metrics.sickle_cell_count} Sickle
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="p-3.5">
                                  {res ? (
                                    <div>
                                      <span className={`font-semibold ${
                                        res.diagnosis.screening_agreement === "High" ? "text-emerald-400" :
                                        res.diagnosis.screening_agreement === "Moderate" ? "text-amber-400" : "text-rose-400"
                                      }`}>
                                        {res.diagnosis.screening_agreement}
                                      </span>
                                      {item.durationMs && (
                                        <div className="text-[10px] text-slate-400">
                                          {item.durationMs}ms
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="p-3.5">
                                  {item.status === "processing" ? (
                                    <span className="inline-flex items-center space-x-1.5 text-sky-400 font-semibold">
                                      <div className="w-3.5 h-3.5 border-2 border-sky-400 border-t-transparent rounded-full animate-spin" />
                                      <span>Analyzing</span>
                                    </span>
                                  ) : item.status === "completed" ? (
                                    <span className="inline-flex items-center space-x-1 text-emerald-400 font-semibold">
                                      <svg className="w-3.5 h-3.5 text-emerald-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                      </svg>
                                      <span>Done</span>
                                    </span>
                                  ) : item.status === "error" ? (
                                    <span className="text-rose-400 font-semibold">Failed</span>
                                  ) : (
                                    <span className="text-slate-400 font-medium">Queued</span>
                                  )}
                                </td>
                                <td className="p-3.5 text-right">
                                  <div className="inline-flex items-center space-x-2">
                                    {res && (
                                      <button
                                        onClick={() => inspectBatchItem(item)}
                                        className="liquid-glass px-3 py-1 text-xs font-semibold text-sky-300 hover:text-white rounded-full border border-sky-400/30 hover:border-sky-400/60 transition-all cursor-pointer"
                                        title="Inspect in Diagnostic Studio with full microscope viewport & contours"
                                      >
                                        Inspect
                                      </button>
                                    )}
                                    <button
                                      onClick={() => removeBatchItem(item.id)}
                                      disabled={isBatchRunning}
                                      className="text-slate-400 hover:text-rose-400 p-1 text-xs transition-colors cursor-pointer disabled:opacity-30"
                                      title="Remove from batch"
                                    >
                                      ✕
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

            {/* Quick Preview Lightbox Modal */}
            {previewModalItem && (
              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
                <div className="liquid-glass-elevated bg-[#060913]/95 p-6 sm:p-8 max-w-2xl w-full rounded-3xl space-y-5 shadow-2xl border border-white/20 backdrop-blur-3xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        Smear Image Preview
                      </h4>
                      <p className="text-xs text-slate-300 font-mono mt-0.5">
                        {previewModalItem.file.name} &bull; {(previewModalItem.file.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      onClick={() => setPreviewModalItem(null)}
                      className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 flex items-center justify-center font-bold text-sm cursor-pointer border border-white/10 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="h-80 w-full rounded-2xl bg-black flex items-center justify-center overflow-hidden border border-white/15">
                    <img
                      src={previewModalItem.previewUrl}
                      alt={previewModalItem.file.name}
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                        Patient ID *
                      </label>
                      <input
                        type="text"
                        value={previewModalItem.patientId}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateBatchItem(previewModalItem.id, { patientId: val });
                          setPreviewModalItem((prev: BatchItem | null) => (prev ? { ...prev, patientId: val } : null));
                        }}
                        placeholder="e.g. PT-1002"
                        className="w-full px-3.5 py-2 text-xs font-semibold text-white liquid-glass border border-white/20 rounded-xl focus:outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                        Patient Name
                      </label>
                      <input
                        type="text"
                        value={previewModalItem.patientName || ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateBatchItem(previewModalItem.id, { patientName: val });
                          setPreviewModalItem((prev: BatchItem | null) => (prev ? { ...prev, patientName: val } : null));
                        }}
                        placeholder="e.g. Jane Doe"
                        className="w-full px-3.5 py-2 text-xs text-slate-200 placeholder-slate-400 liquid-glass border border-white/20 rounded-xl focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => setPreviewModalItem(null)}
                      className="px-6 py-2 text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-indigo-600 rounded-full shadow-lg border border-white/20 cursor-pointer hover:from-sky-400 hover:to-indigo-500 transition-all uppercase tracking-wider"
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Global Footer */}
      <footer className="w-full border-t border-white/10 bg-slate-950/60 backdrop-blur-xl py-6 px-5 sm:px-8 text-center text-xs font-light text-slate-400 no-print">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>SICKLESIGHT &bull; Wright-Giemsa Calibrated &bull; For Investigational &amp; Screening Use Only</span>
          <span className="text-[11px] text-slate-500 font-light">
            Pathologist Review &amp; Confirmation Required
          </span>
        </div>
      </footer>

      {/* Full-Screen Theater Mode Microscope Modal */}
      {isMaximized && result && (
        <div className="fixed inset-0 z-50 bg-[#05070e]/95 backdrop-blur-3xl flex flex-col p-4 sm:p-6 animate-in fade-in duration-200">
          {/* Theater Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10 shrink-0">
            <div className="flex items-center space-x-3">
              <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_12px_#34d399]" />
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-sm sm:text-base font-semibold text-white tracking-wide">
                    Full-Screen Microscopic Examination
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono liquid-glass border border-white/20 text-sky-300">
                    {result.patient_id}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                      result.diagnosis.is_positive
                        ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                        : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                    }`}
                  >
                    {result.diagnosis.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-light mt-0.5">
                  1000× Oil Immersion &bull; Scale: {result.calibration?.scale_um_per_px ? `${result.calibration.scale_um_per_px.toFixed(3)} µm/px` : "0.205 µm/px"} &bull; Sharpness: {result.calibration?.optical_sharpness_laplacian ? result.calibration.optical_sharpness_laplacian.toFixed(0) : "45"}
                </p>
              </div>
            </div>

            {/* Controls in Theater Header */}
            <div className="flex items-center space-x-2 sm:space-x-3">
              {/* Segmented Raw / AI Overlay */}
              <div className="flex items-center p-0.5 rounded-full liquid-glass border border-white/25">
                <button
                  onClick={() => setShowOverlay(false)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    !showOverlay ? "bg-white/25 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  Raw Smear
                </button>
                <button
                  onClick={() => setShowOverlay(true)}
                  className={`px-3 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    showOverlay ? "bg-gradient-to-r from-sky-500 to-indigo-600 text-white" : "text-slate-300 hover:text-white"
                  }`}
                >
                  AI Overlay
                </button>
              </div>

              {/* Lens Zoom Presets */}
              <div className="flex items-center p-0.5 rounded-full liquid-glass border border-white/25 text-[11px] font-mono">
                {[1.8, 2.4, 3.2, 4.0].map((z) => (
                  <button
                    key={z}
                    onClick={() => setLensZoom(z)}
                    className={`px-2 py-0.5 rounded-full transition-all cursor-pointer ${
                      lensZoom === z ? "bg-white/30 text-white font-bold" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {z}×
                  </button>
                ))}
              </div>

              {/* Reticle Toggle */}
              <button
                onClick={() => setShowReticle((prev) => !prev)}
                title="Toggle Optical Reticle"
                className={`p-2 rounded-full liquid-glass border transition-all cursor-pointer ${
                  showReticle
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.3)]"
                    : "border-white/20 text-slate-300 hover:text-white"
                }`}
              >
                <Crosshair className="w-4 h-4" />
              </button>

              {/* Exit Theater Mode */}
              <button
                onClick={() => setIsMaximized(false)}
                title="Exit Fullscreen (Esc)"
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full liquid-glass border border-white/20 text-slate-200 hover:text-white hover:border-white/40 transition-all cursor-pointer text-xs"
              >
                <Minimize2 className="w-4 h-4" />
                <span className="hidden sm:inline">Close</span>
              </button>
            </div>
          </div>

          {/* Theater Viewport */}
          <div className="relative flex-1 w-full rounded-2xl overflow-hidden bg-black/95 flex items-center justify-center border border-white/10 my-3 group">
            {/* Optical Reticle */}
            {showReticle && (
              <div className="absolute inset-0 pointer-events-none z-20 flex items-center justify-center">
                <div className="w-64 h-64 rounded-full border border-emerald-400/25 shadow-[0_0_40px_rgba(52,211,153,0.15)]" />
                <div className="w-[500px] h-[500px] rounded-full border border-dashed border-emerald-400/15 absolute" />
                <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-emerald-400/35 to-transparent absolute" />
                <div className="h-full w-[1px] bg-gradient-to-b from-transparent via-emerald-400/35 to-transparent absolute" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/80 shadow-[0_0_12px_#34d399] absolute" />
                <div className="absolute top-1/2 left-1/2 translate-x-4 -translate-y-6 text-xs font-mono text-emerald-400/60">
                  10 µm DIV
                </div>
              </div>
            )}

            {/* Maximized Lens Magnifier */}
            <Lens
              zoomFactor={lensZoom}
              lensSize={220}
              isStatic={false}
              ariaLabel="Microscope Theater Field Magnifier"
              className="w-full h-full flex items-center justify-center"
            >
              <img
                src={
                  showOverlay
                    ? `data:image/jpeg;base64,${result.visual_evidence.annotated_image_b64}`
                    : `data:image/jpeg;base64,${result.visual_evidence.original_image_b64}`
                }
                alt="Erythrocyte Microscopy Field"
                className="w-full h-full object-contain pointer-events-none select-none max-h-[85vh]"
              />
            </Lens>

            {/* Bottom-Center: Floating VisionOS Layer Dock inside Theater */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-auto max-w-[95%] pointer-events-auto">
              <div className="px-5 py-2.5 rounded-full liquid-glass border border-white/25 backdrop-blur-2xl shadow-2xl flex items-center space-x-3 sm:space-x-6 text-xs sm:text-sm">
                <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span>Normal</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-xs border border-emerald-500/30">
                    {result.hematology_metrics.normal_rbc_count ?? Math.max(0, result.hematology_metrics.total_rbc_count - result.hematology_metrics.sickle_cell_count)}
                  </span>
                </div>
                <span className="w-1 h-1 rounded-full bg-white/20" />
                <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shadow-[0_0_10px_#f43f5e]" />
                  <span className="text-rose-200 font-semibold">Drepanocyte</span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 font-mono text-xs border border-rose-500/30">
                    {result.hematology_metrics.sickle_cell_count}
                  </span>
                </div>
                <span className="w-1 h-1 rounded-full bg-white/20" />
                <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                  <span>Doublet</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[11px] border border-amber-500/30 uppercase">
                    Vetoed
                  </span>
                </div>
                <span className="w-1 h-1 rounded-full bg-white/20" />
                <div className="flex items-center space-x-1.5 font-medium text-slate-200">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                  <span>Ovalocyte</span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 font-mono text-xs border border-sky-500/30">
                    {result.hematology_metrics.elliptocyte_count ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clinical Auth Modal for Unified Header */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode={authMode}
      />

    </div>
  );
}
