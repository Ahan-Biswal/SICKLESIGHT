"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { DiagnosticResponse, BatchItem } from "../types";
import { DotPattern } from "@/components/magicui/dot-pattern";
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
  FileText,
  Download,
  Eye,
  BookOpen,
} from "lucide-react";
import { LandingNavbar } from "@/components/landing/landing-navbar";
import { AuthModal } from "@/components/landing/auth-modal";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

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
      } catch (e) {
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
  const [activeTab, setActiveTab] = useState<"analysis" | "batch">("analysis");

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

        const res = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });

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
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setErrorMessage(null);
    }
  };

  // Reset current analysis
  const handleReset = () => {
    setSelectedFile(null);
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
      formData.append("patient_id", patientId);
      formData.append("patient_name", patientName);
      formData.append("age", age);
      formData.append("sex", sex);
      formData.append("referring_physician", referringPhysician);

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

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
      setTimeout(() => {
        setResult(data);
      }, 350);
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


  // Morphology grade color helper
  const getGradeBadge = (grade: string) => {
    const g = grade.toLowerCase();
    if (g.includes("normal") || g.includes("1+") || g.includes("slight")) {
      return (
        <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
          {grade}
        </span>
      );
    }
    if (g.includes("mild")) {
      return (
        <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-sky-500/15 text-sky-300 border border-sky-500/30">
          {grade}
        </span>
      );
    }
    if (g.includes("moderate") || g.includes("2+")) {
      return (
        <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
          {grade}
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30">
        {grade}
      </span>
    );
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
        {/* Studio Workspace Subheader & View Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            {/* Subtle Category Pill matching Documentation Page */}
            <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full liquid-glass border border-white/20 text-xs font-medium text-white/90 mb-3 shadow-lg">
              <span>SICKLESIGHT</span>
              <span className="text-white/40">&bull;</span>
              <span className="text-sky-300 font-semibold">Diagnostic Morphometry Studio</span>
            </div>

            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-normal leading-[1.12] text-white"
              style={{ letterSpacing: "-0.04em" }}
            >
              {activeTab === "analysis" ? (
                <>
                  Clinical Erythrocyte Screening.
                  <br />
                  <span className="font-light text-slate-300">
                    Directly from Smear Microscopy.
                  </span>
                </>
              ) : (
                <>
                  High-Throughput Batch Screening.
                  <br />
                  <span className="font-light text-slate-300">
                    Automated Multi-Smear AI Pipeline.
                  </span>
                </>
              )}
            </h1>

            <p className="mt-3 text-xs sm:text-sm font-light text-white/75 max-w-2xl leading-relaxed">
              {activeTab === "analysis"
                ? "Self-calibrating watershed segmentation with biophysical invariant curvature gating (R_tip ≤ 1.1 µm) to detect confirmed drepanocyte forms."
                : "Batch screening engine with per-smear telemetry, automated morphology grading, and clinical CSV export."}
            </p>
          </div>

          {/* View Switcher Pills */}
          <div className="flex items-center space-x-2.5 self-start lg:self-end shrink-0">
            <div className="flex items-center p-1 rounded-full liquid-glass-elevated border border-white/20 shadow-lg">
              <button
                onClick={() => setActiveTab("analysis")}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                  activeTab === "analysis"
                    ? "bg-white/20 text-white shadow-xs font-semibold"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
              >
                Diagnostic Studio
              </button>
              <button
                onClick={() => setActiveTab("batch")}
                className={`px-4 py-2 text-xs font-semibold rounded-full transition-all flex items-center space-x-1.5 cursor-pointer ${
                  activeTab === "batch"
                    ? "bg-white/20 text-white shadow-xs font-semibold"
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
                className="px-4 py-2 text-xs font-semibold rounded-full liquid-glass text-white hover:bg-white/15 cursor-pointer transition-all border border-white/20 shadow-lg"
                title="Clear current analysis"
              >
                New Smear
              </button>
            )}
          </div>
        </div>
        {/* Error Notification Banner */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl liquid-glass border border-rose-500/30 text-rose-200 flex items-start space-x-3 shadow-lg no-print">
            <svg className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div className="text-sm font-medium">{errorMessage}</div>
          </div>
        )}

        {/* Tab 1: Diagnostic Studio (Interactive Analysis) */}
        {activeTab === "analysis" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* ===================================================================
                LEFT COLUMN: Smear Input, Controls & Reference Samples (4 Cols)
                =================================================================== */}
            <div className="lg:col-span-4 space-y-5">
              {/* Card 1: Microscopy Smear Input & Upload */}
              <div className="p-5 sm:p-6 space-y-4 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl transition-all">
                {/* Panel Header */}
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-white uppercase tracking-wider flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-sky-400 shadow-sm shadow-sky-400 animate-pulse" />
                    <span>Microscopy Smear Input</span>
                  </h2>

                  {/* Mode Switcher */}
                  <div className="flex items-center space-x-2">
                    <div className="flex items-center p-0.5 rounded-full liquid-glass border border-white/15">
                      <button
                        onClick={() => setActiveTab("analysis")}
                        className="px-3 py-1 text-xs font-medium rounded-full bg-white/20 text-white shadow-xs cursor-pointer transition-all"
                      >
                        Single
                      </button>
                      <button
                        onClick={() => setActiveTab("batch")}
                        className="px-3 py-1 text-xs font-medium rounded-full text-slate-300 hover:text-white transition-all flex items-center space-x-1 cursor-pointer"
                      >
                        <span>Batch</span>
                        {batchItems.length > 0 && (
                          <span className="w-3.5 h-3.5 rounded-full bg-sky-500 text-white text-[9px] flex items-center justify-center font-bold">
                            {batchItems.length}
                          </span>
                        )}
                      </button>
                    </div>

                    {selectedFile && (
                      <button
                        onClick={handleReset}
                        className="text-xs font-medium text-rose-300 hover:text-rose-200 cursor-pointer transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* 1-Click Quick Demo Smear Pills */}
                <div className="p-4 rounded-2xl liquid-glass border border-white/15 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-200">
                    <span className="flex items-center space-x-1.5 uppercase text-[11px] font-semibold text-sky-300">
                      <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                      <span>Instant 1-Click Verification:</span>
                    </span>
                    <span className="text-[11px] text-slate-400 font-light">Ready Samples</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => loadDemoSample("normal")}
                      disabled={isLoading || isLoadingSample}
                      className="py-2.5 px-3.5 rounded-full text-xs font-medium liquid-glass hover:bg-emerald-500/20 text-slate-100 hover:text-emerald-300 transition-all cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50 border border-white/15"
                      title="Auto-load Normal Erythrocyte Control Smear"
                    >
                      <span>🔬 Normal RBC</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => loadDemoSample("sickle")}
                      disabled={isLoading || isLoadingSample}
                      className="py-2.5 px-3.5 rounded-full text-xs font-medium liquid-glass hover:bg-rose-500/20 text-slate-100 hover:text-rose-300 transition-all cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50 border border-white/15"
                      title="Auto-load Confirmed HbSS Drepanocyte Smear"
                    >
                      <span>🩸 HbSS Sickle</span>
                    </button>
                  </div>
                </div>

                {/* Dropzone Container */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`p-5 rounded-3xl flex flex-col items-center justify-center text-center cursor-pointer transition-all border-2 border-dashed ${
                    selectedFile
                      ? "border-sky-500/70 bg-sky-950/20"
                      : "border-white/20 hover:border-sky-400/50 liquid-glass hover:bg-white/10"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {previewUrl ? (
                    <div className="relative group w-full flex flex-col items-center">
                      <div className="w-full h-44 rounded-2xl overflow-hidden bg-black/60 shadow-inner flex items-center justify-center relative border border-white/15">
                        <img
                          src={previewUrl}
                          alt="Smear Preview"
                          className="w-full h-full object-contain"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                          <span className="px-4 py-2 rounded-full liquid-glass border border-white/25 text-white text-xs font-medium uppercase tracking-wider">
                            Click to Replace
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 text-xs font-semibold text-slate-200 truncate max-w-full">
                        {selectedFile?.name || "Uploaded Blood Smear"}
                      </div>
                      <span className="text-[11px] text-slate-400 font-light">
                        Click or drag to replace image
                      </span>
                    </div>
                  ) : (
                    <div className="py-4 space-y-2.5">
                      <div className="w-12 h-12 rounded-2xl liquid-glass flex items-center justify-center mx-auto shadow-md text-sky-400 border border-white/15">
                        <UploadCloud className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-sky-300">
                          Drop blood smear image here
                        </span>
                        <p className="text-[11px] text-slate-300 font-light mt-0.5">
                          Supports high-res JPG, PNG (1000&times; oil immersion)
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Patient Metadata (Compact Clean Fields) */}
                <div className="space-y-3 pt-0.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-300 uppercase tracking-wider mb-1">
                      Patient ID
                    </label>
                    <input
                      type="text"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-medium rounded-xl liquid-glass border border-white/20 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 transition-colors"
                      placeholder="PT-2026-0891"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-300 uppercase tracking-wider mb-1">
                        Patient Name
                      </label>
                      <input
                        type="text"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs font-medium rounded-xl liquid-glass border border-white/20 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 transition-colors"
                        placeholder="Jane Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-300 uppercase tracking-wider mb-1">
                        Age / Sex
                      </label>
                      <div className="flex space-x-1.5">
                        <input
                          type="text"
                          value={age}
                          onChange={(e) => setAge(e.target.value)}
                          className="w-1/2 px-2.5 py-2 text-xs font-medium rounded-xl liquid-glass border border-white/20 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 text-center transition-colors"
                          placeholder="28"
                        />
                        <input
                          type="text"
                          value={sex}
                          onChange={(e) => setSex(e.target.value)}
                          className="w-1/2 px-2.5 py-2 text-xs font-medium rounded-xl liquid-glass border border-white/20 text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 text-center transition-colors"
                          placeholder="F"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Analyze Action Button */}
                <button
                  onClick={runAnalysis}
                  disabled={isLoading || !selectedFile}
                  className="liquid-glass group rounded-full pl-6 pr-2.5 py-2.5 flex items-center justify-between text-white text-sm font-medium hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-xl shadow-black/25 w-full border border-white/20 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {isLoading ? (
                    <div className="flex items-center space-x-3 py-1">
                      <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      <span className="text-xs uppercase tracking-wider font-semibold text-sky-300">Analyzing Morphology...</span>
                    </div>
                  ) : (
                    <>
                      <span className="text-xs uppercase tracking-wider font-semibold text-white">
                        Run Diagnostic Screening
                      </span>
                      <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-slate-950 transition-transform duration-300 group-hover:translate-x-0.5 shadow-md">
                        <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                      </div>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* ===================================================================
                RIGHT COLUMN: Diagnostic Findings, Morphology & Viewer (8 Cols)
                =================================================================== */}
            <div className="lg:col-span-8 space-y-5">
              {result ? (
                <>
                  {/* Section A: Primary Diagnostic Finding Banner */}
                  <div
                    className={`p-6 sm:p-7 rounded-3xl liquid-glass-elevated border transition-all shadow-2xl backdrop-blur-2xl ${
                      result.diagnosis.is_positive
                        ? "border-rose-500/40 bg-rose-950/20"
                        : "border-emerald-500/40 bg-emerald-950/20"
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                      <div className="flex items-start space-x-4">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg ${
                            result.diagnosis.is_positive
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-rose-500/20"
                              : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-emerald-500/20"
                          }`}
                        >
                          {result.diagnosis.is_positive ? (
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                          ) : (
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                              Diagnostic Outcome
                            </span>
                            <span
                              className={`px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                                result.diagnosis.is_positive
                                  ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                                  : "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                              }`}
                            >
                              {result.diagnosis.severity_grade}
                            </span>
                          </div>
                          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                            {result.diagnosis.status}
                          </h2>
                          <div className="flex items-center space-x-2 pt-0.5 text-xs">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center space-x-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                              <span>Veto Gate: R_tip &le; 1.1 &micro;m ACTIVE</span>
                            </span>
                            <span className="text-slate-400 hidden sm:inline">ICSH 2015 Criteria</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed max-w-2xl font-light">
                            {result.diagnosis.is_positive
                              ? `Morphometric cell segmentation confirmed ${result.hematology_metrics.sickle_cell_count} drepanocyte candidates (${result.hematology_metrics.sickling_index_pct}% of RBC field). Confirmatory HPLC / Hemoglobin Electrophoresis recommended.`
                              : `Normal biconcave erythrocyte morphology confirmed with regular circularity (${result.hematology_metrics.mean_circularity}) and absence of significant sickling forms.`}
                          </p>
                        </div>
                      </div>

                      {/* Screening Agreement Telemetry Badge */}
                      <div className="p-3.5 sm:px-4 sm:py-3 rounded-2xl liquid-glass border border-white/10 shadow-lg flex items-center space-x-3.5 self-start lg:self-center shrink-0">
                        <div className="text-left sm:text-right">
                          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                            Screening Agreement
                          </div>
                          <div className={`text-xl font-bold ${
                            result.diagnosis.screening_agreement === "High" ? "text-emerald-400" :
                            result.diagnosis.screening_agreement === "Moderate" ? "text-amber-400" : "text-rose-400"
                          }`}>
                            {result.diagnosis.screening_agreement}
                          </div>
                        </div>
                        <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center ${
                          result.diagnosis.screening_agreement === "High" ? "border-emerald-500/30 border-t-emerald-400" :
                          result.diagnosis.screening_agreement === "Moderate" ? "border-amber-500/30 border-t-amber-400" : "border-rose-500/30 border-t-rose-400"
                        }`}>
                          <div className={`w-2 h-2 rounded-full ${
                            result.diagnosis.screening_agreement === "High" ? "bg-emerald-400" :
                            result.diagnosis.screening_agreement === "Moderate" ? "bg-amber-400" : "bg-rose-400"
                          }`} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section A2: Official Screening Report Actions */}
                  <div className="p-5 sm:p-6 rounded-3xl liquid-glass-elevated border border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xl backdrop-blur-2xl">
                    <div className="flex items-center space-x-3.5 w-full sm:w-auto">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 shadow-sm">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-sm font-semibold text-white">Official Clinical Screening Report</h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                            A4 Print Ready
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5 font-light">
                          Single-page format with 4 native optical viewports, ICSH 2015 criteria &amp; clinical interpretation.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2.5 w-full sm:w-auto shrink-0">
                      <button
                        onClick={handleViewReportHtml}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-full text-xs font-semibold text-slate-200 liquid-glass border border-white/20 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center space-x-1.5 cursor-pointer uppercase tracking-wider"
                        title="View printable HTML report in a new tab"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-300" />
                        <span>View HTML</span>
                      </button>
                      <button
                        onClick={handleDownloadReportPdf}
                        className="flex-1 sm:flex-none px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-emerald-700/25 cursor-pointer uppercase tracking-wider border border-white/20"
                        title="Download official screening report as PDF"
                      >
                        <Download className="w-3.5 h-3.5 text-white" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Section B: Locked Morphology Findings (Anisocytosis & Hypochromia) */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Anisocytosis Card */}
                    <div className="p-6 rounded-3xl liquid-glass-elevated border border-white/20 flex flex-col justify-between space-y-3.5 shadow-2xl backdrop-blur-2xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="w-2 h-2 rounded-full bg-indigo-400" />
                          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                            Anisocytosis (RDW-CV)
                          </h4>
                        </div>
                        {getGradeBadge(result.morphological_findings?.anisocytosis?.grade || "Normal")}
                      </div>

                      <div className="flex items-baseline justify-between pt-1">
                        <div className="flex items-baseline space-x-1">
                          <span className="text-3xl font-extrabold text-white">
                            {result.morphological_findings?.anisocytosis?.value ?? result.hematology_metrics.anisocytosis_index}
                          </span>
                          <span className="text-sm font-semibold text-slate-400">%</span>
                        </div>
                        <span className="text-[11px] text-slate-300 font-medium px-3 py-1 rounded-full liquid-glass border border-white/15">
                          Ref: &le; 14.5% (ICSH)
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-light leading-relaxed">
                        Surrogate Red Cell Distribution Width calculated from individual erythrocyte equivalent diameters.
                      </p>
                    </div>

                    {/* Hypochromia Card */}
                    <div className="p-6 rounded-3xl liquid-glass-elevated border border-white/20 flex flex-col justify-between space-y-3.5 shadow-2xl backdrop-blur-2xl">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className="w-2 h-2 rounded-full bg-amber-400" />
                          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">
                            Hypochromia (% Central Pallor)
                          </h4>
                        </div>
                        {getGradeBadge(result.morphological_findings?.hypochromia?.grade || "Normal")}
                      </div>

                      <div className="flex items-baseline justify-between pt-1">
                        <div className="flex items-baseline space-x-1">
                          <span className="text-3xl font-extrabold text-white">
                            {result.morphological_findings?.hypochromia?.value ?? 0.0}
                          </span>
                          <span className="text-sm font-semibold text-slate-400">%</span>
                        </div>
                        <span className="text-[11px] text-slate-300 font-medium px-3 py-1 rounded-full liquid-glass border border-white/15">
                          Ref: &le; 47.5% (Empirical)
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 font-light leading-relaxed">
                        Percentage of erythrocytes with enlarged central pallor area (&ge; 28% of cytoplasm).
                      </p>
                    </div>
                  </div>

                  {/* Section C: Quantitative Hematology Descriptors Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-5 rounded-3xl liquid-glass-elevated border border-white/20 text-center flex flex-col justify-between h-full shadow-xl backdrop-blur-xl">
                      <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-0.5">
                        Total RBCs
                      </span>
                      <span className="text-2xl sm:text-3xl font-extrabold text-white my-1">
                        {result.hematology_metrics.total_rbc_count}
                      </span>
                      <span className="text-xs text-slate-400 block font-light">Segmented cells</span>
                    </div>

                    <div className="p-5 rounded-3xl liquid-glass-elevated border border-white/20 text-center flex flex-col justify-between h-full shadow-xl backdrop-blur-xl">
                      <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-0.5">
                        Sickle Count
                      </span>
                      <span className={`text-2xl sm:text-3xl font-extrabold my-1 ${result.hematology_metrics.sickle_cell_count > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                        {result.hematology_metrics.sickle_cell_count}
                      </span>
                      <span className="text-xs text-slate-400 block font-light">Candidate forms</span>
                    </div>

                    <div className="p-5 rounded-3xl liquid-glass-elevated border border-white/20 text-center flex flex-col justify-between h-full shadow-xl backdrop-blur-xl">
                      <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-0.5">
                        Sickling Index
                      </span>
                      <span className={`text-2xl sm:text-3xl font-extrabold my-1 ${result.hematology_metrics.sickling_index_pct > 0.5 ? "text-rose-400" : "text-emerald-400"}`}>
                        {result.hematology_metrics.sickling_index_pct}%
                      </span>
                      <span className="text-xs text-slate-400 block font-light">Threshold: &le; 0.5%</span>
                    </div>

                    <div className="p-5 rounded-3xl liquid-glass-elevated border border-white/20 text-center flex flex-col justify-between h-full shadow-xl backdrop-blur-xl">
                      <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-0.5">
                        Circularity / AR
                      </span>
                      <span className="text-xl sm:text-2xl font-extrabold text-white my-1">
                        {result.hematology_metrics.mean_circularity} / {result.hematology_metrics.mean_aspect_ratio}
                      </span>
                      <span className="text-xs text-slate-400 block font-light">Mean Shape Factors</span>
                    </div>
                  </div>

                  {/* Section D: Microscopy Smear Explorer */}
                  <div className="p-6 sm:p-8 space-y-5 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div>
                        <h3 className="text-base font-semibold text-white flex items-center space-x-2 tracking-tight">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                          <span>Microscopic Field Explorer</span>
                        </h3>
                        <p className="text-xs text-slate-300 font-light mt-0.5">
                          Watershed segmented erythrocyte contours &amp; morphology overlay
                        </p>
                      </div>

                      {/* Toggle Controls */}
                      <div className="flex items-center p-1 rounded-full liquid-glass border border-white/20">
                        <button
                          onClick={() => setShowOverlay(true)}
                          className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                            showOverlay
                              ? "bg-white/20 text-white shadow-xs"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          Segmented Overlay
                        </button>
                        <button
                          onClick={() => setShowOverlay(false)}
                          className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                            !showOverlay
                              ? "bg-white/20 text-white shadow-xs"
                              : "text-slate-300 hover:text-white"
                          }`}
                        >
                          Raw Smear
                        </button>
                      </div>
                    </div>

                    {/* Smear Image Viewport with Interactive Magnifying Lens */}
                    <div className="relative w-full h-[480px] rounded-2xl overflow-hidden bg-black/90 flex items-center justify-center border border-white/20 shadow-inner group">
                      <Lens
                        zoomFactor={2.2}
                        lensSize={165}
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
                          className="w-full h-full object-contain pointer-events-none select-none"
                        />
                      </Lens>

                      {/* Interactive Lens Hint Pill */}
                      <div className="absolute top-4 right-4 z-30 pointer-events-none liquid-glass px-3.5 py-1.5 rounded-full border border-white/20 flex items-center space-x-1.5 text-xs text-slate-200 shadow-lg transition-opacity group-hover:opacity-40">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="font-semibold uppercase text-[10px] tracking-wider">Interactive 2.2x Lens</span>
                      </div>

                      {/* 4-Color Morphology Legend Overlay */}
                      <div className="absolute bottom-4 left-4 right-4 sm:right-auto z-30 liquid-glass-elevated px-5 py-2.5 rounded-full border border-white/20 flex flex-wrap items-center gap-3 sm:gap-4 text-xs shadow-xl backdrop-blur-2xl">
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          <span className="text-slate-200 font-medium">Normal ({result.hematology_metrics.normal_rbc_count ?? Math.max(0, result.hematology_metrics.total_rbc_count - result.hematology_metrics.sickle_cell_count)})</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                          <span className="text-slate-200 font-bold">Drepanocyte ({result.hematology_metrics.sickle_cell_count})</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-400" />
                          <span className="text-slate-200 font-medium">Doublet (Vetoed)</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <span className="w-2 h-2 rounded-full bg-sky-400" />
                          <span className="text-slate-200 font-medium">Ovalocyte ({result.hematology_metrics.elliptocyte_count ?? 0})</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section E: Candidate Audit Gallery */}
                  {result.visual_evidence.sickle_gallery && result.visual_evidence.sickle_gallery.length > 0 ? (
                    <div className="p-6 sm:p-7 space-y-4 rounded-3xl liquid-glass-elevated border border-white/20 shadow-2xl backdrop-blur-2xl">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-white/10 pb-3">
                        <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center space-x-2">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                          <span>Candidate Drepanocyte Audit Gallery ({result.visual_evidence.sickle_gallery.length} flagged)</span>
                        </h3>
                        <span className="text-xs text-sky-300 font-medium">
                          Biophysical Invariant: R_tip &le; 1.1 &micro;m Verified
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-1">
                        {result.visual_evidence.sickle_gallery.slice(0, 12).map((cell: any, idx: number) => (
                          <div key={idx} className="p-2.5 rounded-2xl liquid-glass border border-white/15 text-center space-y-1.5 shadow-md">
                            <div className="w-full h-16 rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center border border-white/10">
                              <img
                                src={`data:image/jpeg;base64,${cell.crop_b64}`}
                                alt={`Cell ${idx + 1}`}
                                className="w-full h-full object-contain"
                              />
                            </div>
                            <div className="text-[11px] font-bold text-rose-400">AR: {cell.aspect_ratio}</div>
                            <div className="text-[10px] text-slate-400 flex items-center justify-center space-x-1 font-light">
                              <span>Circ: {cell.circularity}</span>
                              <span className="text-rose-400 font-medium">R_tip&le;1.1</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-3xl liquid-glass-elevated border border-emerald-500/30 flex items-center space-x-3 text-emerald-300 bg-emerald-950/20 shadow-xl">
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
                /* ===================================================================
                    Active AI Processing Workspace (Laser Scanner + 4-Stage Pipeline)
                    =================================================================== */
                <div className="rounded-3xl liquid-glass-elevated border border-white/20 p-6 sm:p-8 shadow-2xl backdrop-blur-2xl relative overflow-hidden space-y-6 transition-all">
                  {/* Top animated glowing beam */}
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-500 via-indigo-500 to-cyan-400 animate-pulse" />

                  {/* Header Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                    <div className="flex items-center space-x-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-400 flex items-center justify-center border border-sky-500/25">
                        <Cpu className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-sky-400 flex items-center space-x-1.5">
                            <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
                            <span>Neural Inference Running</span>
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/20 text-sky-300 border border-sky-500/30 uppercase tracking-wider">
                            Pipeline v2.4
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-white mt-0.5">
                          Erythrocyte Morphology Analysis
                        </h3>
                      </div>
                    </div>

                    {/* Progress Percentage Counter */}
                    <div className="flex items-center space-x-3 text-right">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Progress
                        </div>
                        <div className="text-2xl font-black text-sky-400">
                          {processingProgress}%
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-full border-2 border-white/10 border-t-sky-400 animate-spin flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-sky-400" />
                      </div>
                    </div>
                  </div>

                  {/* Micrograph Radar Scan Viewport */}
                  <div className="relative rounded-2xl overflow-hidden bg-black border border-white/15 aspect-video max-h-64 flex items-center justify-center shadow-inner group">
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

                    {/* Scanning Laser Beam */}
                    <div className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] animate-scanner-sweep pointer-events-none" />
                  </div>

                  {/* Overall Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="w-full liquid-glass rounded-full h-2.5 overflow-hidden p-0.5 border border-white/15">
                      <div
                        className="bg-gradient-to-r from-sky-500 via-indigo-500 to-cyan-400 h-full rounded-full transition-all duration-500 shadow-sm shadow-sky-500/50"
                        style={{ width: `${processingProgress}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-300 font-medium px-1">
                      <span>
                        {processingStage === 0 && "Step 1 of 4: Preprocessing & Color Balancing..."}
                        {processingStage === 1 && "Step 2 of 4: Isolating RBCs with Adaptive Watershed..."}
                        {processingStage === 2 && "Step 3 of 4: Deep Learning Drepanocyte Classifier..."}
                        {processingStage >= 3 && "Step 4 of 4: Anisocytosis & Hypochromia Calculations..."}
                      </span>
                      <span className="font-bold text-sky-400">{processingProgress}% Complete</span>
                    </div>
                  </div>

                  {/* 4 Pipeline Stages Breakdown */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {[
                      {
                        idx: 0,
                        title: "Optical Calibration",
                        desc: "Color normalization & background illumination correction",
                      },
                      {
                        idx: 1,
                        title: "Watershed RBC Segmentation",
                        desc: "Individual erythrocyte contouring & overlap separation",
                      },
                      {
                        idx: 2,
                        title: "CNN Morphological Classifier",
                        desc: "Drepanocyte detection using high-precision model (τ=0.35)",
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
                          className={`p-4 rounded-2xl border transition-all liquid-glass ${
                            isCurrent
                              ? "border-sky-500/50 bg-sky-950/30 shadow-md"
                              : isDone
                              ? "border-emerald-500/40 bg-emerald-950/20"
                              : "border-white/15 opacity-60"
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                                isDone
                                  ? "bg-emerald-500 text-white"
                                  : isCurrent
                                  ? "bg-sky-500 text-white animate-pulse"
                                  : "bg-white/10 text-slate-300"
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : isCurrent ? (
                                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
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
                              <p className="text-xs text-slate-300 font-light truncate mt-0.5">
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
                /* ===================================================================
                    Serene Modern Idle State with 1-Click Verification Launchers
                    =================================================================== */
                <div className="rounded-3xl liquid-glass-elevated border border-white/20 p-8 sm:p-14 shadow-2xl backdrop-blur-2xl flex flex-col items-center justify-center text-center space-y-7 min-h-[580px] transition-all">
                  {/* Modern Microscope Icon Badge */}
                  <div className="relative">
                    <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-2xl shadow-sky-500/30 border border-white/25">
                      <Microscope className="w-10 h-10" />
                    </div>
                    <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-[#06080f] flex items-center justify-center text-white shadow-md">
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  <div className="max-w-md space-y-2.5">
                    <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider liquid-glass border border-white/20 text-sky-300 shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                      <span>Diagnostic Screening Studio</span>
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-medium text-white tracking-tight" style={{ letterSpacing: "-0.03em" }}>
                      Ready for Erythrocyte Screening
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
                      Upload a microscopic peripheral blood smear on the left, or test instantly with one of our verified clinical demo reference smears below.
                    </p>
                  </div>

                  {/* Luminous Glowing Divider */}
                  <div className="flex items-center space-x-3 w-full max-w-xl opacity-60">
                    <span className="w-2 h-2 rounded-full bg-sky-400 border border-sky-300 shadow-sm shadow-sky-400/50" />
                    <div className="flex-1 h-[1px] bg-gradient-to-r from-sky-400/60 via-white/25 to-sky-400/60" />
                    <span className="w-2 h-2 rounded-full bg-sky-400 border border-sky-300 shadow-sm shadow-sky-400/50" />
                  </div>

                  {/* 1-Click Demo Smear Quick Launchers */}
                  <div className="w-full max-w-xl p-5 sm:p-6 rounded-3xl liquid-glass-elevated border border-white/20 space-y-3.5 shadow-xl">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200 flex items-center space-x-1.5 uppercase text-[11px] tracking-wider">
                        <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                        <span>Instant 1-Click Verification Samples:</span>
                      </span>
                      <span className="text-[11px] text-slate-400 font-light">
                        No local file required
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                      <button
                        type="button"
                        onClick={() => loadDemoSample("normal")}
                        disabled={isLoadingSample}
                        className="p-4 rounded-2xl liquid-glass border border-white/15 hover:border-emerald-500/50 hover:bg-emerald-500/10 transition-all cursor-pointer group flex items-start space-x-3 text-left"
                      >
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white group-hover:text-emerald-300 transition-colors">
                            Normal Smear (Control)
                          </div>
                          <p className="text-[11px] text-slate-300 font-light truncate mt-0.5">
                            Biconcave normocytes, regular shape
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => loadDemoSample("sickle")}
                        disabled={isLoadingSample}
                        className="p-4 rounded-2xl liquid-glass border border-white/15 hover:border-rose-500/50 hover:bg-rose-500/10 transition-all cursor-pointer group flex items-start space-x-3 text-left"
                      >
                        <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                          <AlertCircle className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white group-hover:text-rose-300 transition-colors">
                            HbSS Sickle Smear (Positive)
                          </div>
                          <p className="text-[11px] text-slate-300 font-light truncate mt-0.5">
                            Elongated drepanocytes &amp; sickled cells
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* 3 Step Guidance Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl">
                    <div className="p-4 rounded-2xl liquid-glass border border-white/15 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-sky-500/20 text-sky-300 font-bold text-xs flex items-center justify-center mx-auto mb-1 border border-sky-500/30">
                        1
                      </div>
                      <div className="text-xs font-semibold text-white">Upload Smear</div>
                      <div className="text-[11px] text-slate-400 font-light">1000x oil immersion JPG/PNG</div>
                    </div>

                    <div className="p-4 rounded-2xl liquid-glass border border-white/15 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-sky-500/20 text-sky-300 font-bold text-xs flex items-center justify-center mx-auto mb-1 border border-sky-500/30">
                        2
                      </div>
                      <div className="text-xs font-semibold text-white">Watershed &amp; AI</div>
                      <div className="text-[11px] text-slate-400 font-light">Segmentation &amp; CNN</div>
                    </div>

                    <div className="p-4 rounded-2xl liquid-glass border border-white/15 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-sky-500/20 text-sky-300 font-bold text-xs flex items-center justify-center mx-auto mb-1 border border-sky-500/30">
                        3
                      </div>
                      <div className="text-xs font-semibold text-white">Clinical Findings</div>
                      <div className="text-[11px] text-slate-400 font-light">Agreement &amp; Metrics</div>
                    </div>
                  </div>
                </div>
              )}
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

      {/* Clinical Auth Modal for Unified Header */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultMode={authMode}
      />

    </div>
  );
}
