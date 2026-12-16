export interface BiophysicalVetoInfo {
  veto_applied: boolean;
  veto_reason: string;
}

export interface DiagnosisResult {
  status: string;
  is_positive: boolean;
  screening_agreement: string;
  severity_grade: string;
  ml_probability?: number | null;
  biophysical_veto?: BiophysicalVetoInfo;
}

export interface CalibrationInfo {
  scale_um_per_px: number;
  optical_sharpness_laplacian: number;
  normal_anchor_reference_um: number;
  anchor_count?: number;
  used_fallback?: boolean;
}

export interface MorphologyMetric {
  value: number;
  unit: string;
  metric: string;
  grade: string;
  reference: string;
}

export interface MorphologicalFindings {
  normal_discocytes?: number;
  confirmed_drepanocytes?: number;
  rejected_doublet_pairs?: number;
  rejected_elliptocytes?: number;
  unresolved_clumps?: number;
  debris_or_platelets?: number;
  anisocytosis?: MorphologyMetric;
  hypochromia?: MorphologyMetric;
}

export interface HematologyMetrics {
  total_rbc_count: number;
  normal_rbc_count: number;
  sickle_cell_count: number;
  elliptocyte_count?: number;
  doublet_count?: number;
  sickling_index_pct: number;
  mean_circularity: number;
  std_circularity: number;
  mean_aspect_ratio: number;
  std_aspect_ratio: number;
  anisocytosis_index: number;
}

export interface ReferenceRanges {
  sickling_index: string;
  circularity: string;
  aspect_ratio: string;
  anisocytosis: string;
  hypochromia?: string;
}

export interface SickleGalleryItem {
  crop_b64: string;
  aspect_ratio: number;
  circularity: number;
  solidity: number;
  r_tip_min_um?: number;
  calibrated_area_um2?: number;
  confidence: number;
}

export interface DistributionData {
  circularity_bins: number[];
  aspect_ratio_bins: number[];
  diameter_bins?: number[];
  diameter_edges?: number[];
}

export interface VisualEvidence {
  original_image_b64?: string;
  annotated_image_b64: string;
  sickle_gallery: SickleGalleryItem[];
  distribution: DistributionData;
}

export interface QCIssue {
  parameter: string;
  label?: string;
  severity: "hard" | "soft";
  observed: string;
  threshold: string;
  message: string;
}

export interface QCMetrics {
  sharpness_laplacian: number;
  mean_brightness: number;
  bg_intensity: number;
  stain_contrast: number;
  total_true_rbcs: number;
  anchor_count: number;
  clumping_ratio: number;
}

export interface QCResult {
  passed: boolean;
  tier: "pass" | "soft_fail" | "hard_fail";
  can_override: boolean;
  overridden?: boolean;
  image_quality: "Acceptable" | "Poor";
  summary_message: string;
  issues: QCIssue[];
  metrics: QCMetrics;
}

export interface DiagnosticResponse {
  success: boolean;
  qc_passed?: boolean;
  qc?: QCResult;
  patient_id: string;
  diagnosis: DiagnosisResult;
  image_quality?: string;
  calibration?: CalibrationInfo;
  hematology_metrics: HematologyMetrics;
  morphological_findings?: MorphologicalFindings;
  reference_ranges: ReferenceRanges;
  quality_warnings?: string[];
  recommendations: string[];
  visual_evidence: VisualEvidence;
  report_html?: string;
  report_pdf_b64?: string;
  error?: string;
}
