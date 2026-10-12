export interface DiagnosisResult {
  status: string;
  is_positive: boolean;
  screening_agreement: string;
  severity_grade: string;
}

export interface MorphologyMetric {
  value: number;
  unit: string;
  metric: string;
  grade: string;
  reference: string;
}

export interface MorphologicalFindings {
  anisocytosis: MorphologyMetric;
  hypochromia: MorphologyMetric;
}

export interface HematologyMetrics {
  total_rbc_count: number;
  normal_rbc_count: number;
  sickle_cell_count: number;
  sickling_index_pct: number;
  mean_circularity: number;
  std_circularity: number;
  mean_aspect_ratio: number;
  std_aspect_ratio: number;
  anisocytosis_index: number;
  elliptocyte_count?: number;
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
  confidence: number;
}

export interface DistributionData {
  circularity_bins: number[];
  aspect_ratio_bins: number[];
  diameter_bins?: number[];
  diameter_edges?: number[];
}

export interface VisualEvidence {
  original_image_b64: string;
  annotated_image_b64: string;
  sickle_gallery: SickleGalleryItem[];
  distribution: DistributionData;
}

export interface DiagnosticResponse {
  success: boolean;
  patient_id: string;
  diagnosis: DiagnosisResult;
  image_quality?: string;
  calibration?: {
    scale_um_per_px: number;
    optical_sharpness_laplacian: number;
    normal_anchor_reference_um: number;
  };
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

export interface BatchItem {
  id: string;
  file: File;
  previewUrl: string;
  patientId: string;
  patientName?: string;
  status: "pending" | "processing" | "completed" | "error";
  result?: DiagnosticResponse;
  error?: string;
  durationMs?: number;
}
