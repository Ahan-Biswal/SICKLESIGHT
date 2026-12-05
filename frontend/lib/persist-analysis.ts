import { DiagnosticResponse } from "@/app/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface PersistParams {
  data: DiagnosticResponse;
  patientId: string;
  patientName?: string;
  age?: string;
  sex?: string;
  specimenId?: string;
  physician?: string;
  smearImageUrl?: string | null;
}

export async function uploadSmearToSupabase(file: File, patientId: string): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const safeId = (patientId || "SCAN").replace(/[^a-zA-Z0-9_-]/g, "_");
    const storagePath = `${safeId}_${Date.now()}_${cleanName}`;
    const { data, error } = await supabase.storage
      .from("smears")
      .upload(storagePath, file, { cacheControl: "3600", upsert: false });

    if (error || !data) return null;
    const { data: urlData } = supabase.storage.from("smears").getPublicUrl(data.path);
    return urlData.publicUrl;
  } catch {
    return null;
  }
}

export async function persistAnalysisToSupabase({
  data,
  patientId,
  patientName,
  age,
  sex,
  specimenId,
  physician,
  smearImageUrl,
}: PersistParams): Promise<void> {
  if (!isSupabaseConfigured || !data.success) return;

  const parsedAge = age ? Number.parseInt(age, 10) : NaN;
  const mlProb = data.diagnosis.ml_probability;

  try {
    // Only persist identifiable patient fields when backed by an authenticated Supabase session
    const { data: sessionData } = await supabase.auth.getSession();
    const isAuthenticated = Boolean(sessionData?.session?.user);

    await supabase.from("analyses").insert({
      patient_id: patientId.trim() || "UNKNOWN",
      patient_name: isAuthenticated ? (patientName?.trim() || null) : null,
      age: isAuthenticated && Number.isFinite(parsedAge) ? parsedAge : null,
      gender: isAuthenticated ? (sex?.trim() || null) : null,
      smear_image_url: smearImageUrl || null,
      diagnostic_result: data.diagnosis.is_positive ? "POSITIVE" : "NEGATIVE",
      calibrated_prob: mlProb != null ? mlProb / 100 : null,
      sickle_count: data.hematology_metrics.sickle_cell_count ?? 0,
      sickling_pct: data.hematology_metrics.sickling_index_pct ?? 0,
      normal_count: data.hematology_metrics.normal_rbc_count ?? 0,
      doublet_count:
        data.hematology_metrics.doublet_count ??
        data.morphological_findings?.rejected_doublet_pairs ??
        0,
      elliptocyte_count:
        data.hematology_metrics.elliptocyte_count ??
        data.morphological_findings?.rejected_elliptocytes ??
        0,
      resolution_um_px: data.calibration?.scale_um_per_px ?? null,
      report_html: null, // ponytail: avoid storing redundant ~220KB base64 HTML per row
      metadata: {
        status: data.diagnosis.status,
        severity_grade: data.diagnosis.severity_grade,
        screening_agreement: data.diagnosis.screening_agreement,
        biophysical_veto: data.diagnosis.biophysical_veto ?? null,
        recommendations: data.recommendations,
        specimen_id: specimenId || null,
        physician: physician || null,
      },
    });
  } catch {
    // Non-blocking persistence fallback
  }
}
