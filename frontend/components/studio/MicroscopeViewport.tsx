"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState } from "react";
import { Microscope, UploadCloud, Camera } from "lucide-react";
import { Lens } from "@/registry/magicui/lens";
import { DiagnosticResponse } from "@/app/types";

interface MicroscopeViewportProps {
  result: DiagnosticResponse | null;
  isLoading: boolean;
  previewUrl: string | null;
  selectedFile: File | null;
  showOverlay: boolean;
  setShowOverlay: (show: boolean) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  onBrowseClick: () => void;
  onCameraClick?: () => void;
}

export function MicroscopeViewport({
  result,
  isLoading,
  previewUrl,
  selectedFile,
  showOverlay,
  setShowOverlay,
  onDrop,
  onBrowseClick,
  onCameraClick,
}: MicroscopeViewportProps) {
  const [tapZoom, setTapZoom] = useState<1 | 2 | 3>(1);
  const rawImageSrc =
    previewUrl ||
    (result?.visual_evidence.original_image_b64
      ? `data:image/jpeg;base64,${result.visual_evidence.original_image_b64}`
      : "");
  const annotatedImageSrc = result
    ? `data:image/jpeg;base64,${result.visual_evidence.annotated_image_b64}`
    : "";
  const activeImageSrc = showOverlay ? annotatedImageSrc : rawImageSrc || annotatedImageSrc;

  const normalCount =
    result?.hematology_metrics.normal_rbc_count ??
    Math.max(
      0,
      (result?.hematology_metrics.total_rbc_count ?? 0) -
        (result?.hematology_metrics.sickle_cell_count ?? 0)
    );
  const elliptoCount =
    result?.hematology_metrics.elliptocyte_count ??
    result?.morphological_findings?.rejected_elliptocytes ??
    0;
  const doubletCount =
    result?.hematology_metrics.doublet_count ??
    result?.morphological_findings?.rejected_doublet_pairs;

  return (
    <div className="bg-[#FFFFFF] border border-[#DFD9CE] rounded-xl overflow-hidden flex flex-col flex-1 min-h-0">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#DFD9CE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#EFECE6]/70 shrink-0">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#2C221E]">Microscopic Field Viewer</h3>
          <p className="text-[11px] text-[#6B5B54] truncate">
            {result ? (
              <>
                <span className="hidden lg:inline">Hover or use zoom controls to inspect cells</span>
                <span className="lg:hidden">Tap zoom controls to inspect cells</span>
              </>
            ) : isLoading ? (
              "Processing blood smear image..."
            ) : selectedFile ? (
              `${selectedFile.name} \u2022 Ready for screening`
            ) : (
              "Upload or select a control smear"
            )}
          </p>
        </div>

        {result && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF8F5] border border-[#DFD9CE]">
              {([1, 2, 3] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setTapZoom(z)}
                  aria-label={`Set magnification ${z}x`}
                  className={`min-h-7 px-2.5 py-0.5 text-xs font-telemetry rounded-md transition-colors cursor-pointer ${
                    tapZoom === z
                      ? "bg-[#0891B2] text-[#FAF8F5] font-semibold"
                      : "text-[#6B5B54] hover:text-[#2C221E]"
                  }`}
                >
                  {z}&times;
                </button>
              ))}
            </div>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#FAF8F5] border border-[#DFD9CE]">
              <button
                type="button"
                onClick={() => setShowOverlay(true)}
                className={`min-h-7 px-2.5 py-0.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  showOverlay
                    ? "bg-[#2C221E] text-[#FAF8F5]"
                    : "text-[#6B5B54] hover:text-[#2C221E]"
                }`}
              >
                Overlay
              </button>
              <button
                type="button"
                onClick={() => setShowOverlay(false)}
                className={`min-h-7 px-2.5 py-0.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  !showOverlay
                    ? "bg-[#2C221E] text-[#FAF8F5]"
                    : "text-[#6B5B54] hover:text-[#2C221E]"
                }`}
              >
                Raw
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Optical Canvas */}
      <div
        className={`relative w-full flex items-center justify-center overflow-hidden ${
          result || previewUrl
            ? "aspect-[4/3] max-h-[45dvh] lg:aspect-auto lg:max-h-none lg:flex-1 lg:min-h-[340px] bg-[#FAF8F5]"
            : "h-[34dvh] sm:h-[380px] lg:h-auto lg:flex-1 lg:min-h-[340px] bg-[#FAF8F5]"
        }`}
      >
        {result ? (
          tapZoom > 1 ? (
            <div className="w-full h-full overflow-auto touch-pan-x touch-pan-y flex items-start justify-start">
              <img
                src={activeImageSrc}
                alt={showOverlay ? "Annotated Erythrocyte Overlay" : "Raw Erythrocyte Field"}
                className="max-w-none object-contain select-none"
                style={{ width: `${tapZoom * 100}%`, height: `${tapZoom * 100}%` }}
              />
            </div>
          ) : (
            <Lens
              zoomFactor={2.2}
              lensSize={160}
              isStatic={false}
              ariaLabel="Microscope Field Magnifier"
              className="w-full h-full flex items-center justify-center"
            >
              <img
                src={activeImageSrc}
                alt={showOverlay ? "Annotated Erythrocyte Overlay" : "Raw Erythrocyte Field"}
                className="w-full h-full object-contain pointer-events-none select-none max-h-[480px]"
              />
            </Lens>
          )
        ) : isLoading ? (
          <div className="relative w-full h-full flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Smear scanning"
                className="w-full h-full object-contain opacity-70"
              />
            ) : (
              <div className="text-slate-400 text-xs font-medium">Analyzing smear...</div>
            )}
          </div>
        ) : previewUrl ? (
          <img src={previewUrl} alt="Smear Preview" className="w-full h-full object-contain" />
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            onClick={onBrowseClick}
            className="w-full h-full bg-[#FAF8F5] flex flex-col items-center justify-center text-center p-6 sm:p-8 cursor-pointer hover:bg-[#EFECE6]/50 transition-colors space-y-3"
          >
            <div className="w-12 h-12 rounded-xl bg-[#EFECE6] border border-[#DFD9CE] flex items-center justify-center text-[#0891B2]">
              <Microscope className="w-6 h-6" />
            </div>
            <div className="max-w-sm space-y-1">
              <div className="font-display text-xl text-[#2C221E]">No smear image selected</div>
              <p className="text-xs text-[#6B5B54] leading-relaxed">
                <span className="hidden lg:inline">
                  Drag and drop a peripheral blood smear (JPG/PNG) here, click to browse, or load a
                  control sample above.
                </span>
                <span className="lg:hidden">
                  Tap below to capture or choose a blood smear photo, or load a control sample above.
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <span className="inline-flex items-center space-x-1.5 text-xs font-semibold text-[#2C221E] bg-[#EFECE6] border border-[#DFD9CE] px-3.5 py-2 rounded-lg">
                <UploadCloud className="w-3.5 h-3.5 text-[#0891B2]" />
                <span>Select Image</span>
              </span>
              {onCameraClick && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCameraClick();
                  }}
                  className="md:hidden inline-flex items-center space-x-1.5 text-xs font-semibold text-[#FAF8F5] bg-[#C81E32] hover:bg-[#A81829] px-3.5 py-2 rounded-lg cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Take Photo</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Legend Footer (Color-Blind-Safe Okabe-Ito Palette) */}
      {result ? (
        <div className="px-4 py-2.5 border-t border-[#DFD9CE] bg-[#EFECE6]/70 flex items-center gap-x-4 gap-y-1.5 overflow-x-auto text-[11px] font-medium text-[#2C221E] shrink-0">
          <div className="flex items-center space-x-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#009E73" }} />
            <span>Normal ({normalCount})</span>
          </div>
          <div className="flex items-center space-x-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#D55E00" }} />
            <span>Sickle ({result.hematology_metrics.sickle_cell_count})</span>
          </div>
          <div className="flex items-center space-x-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#E69F00" }} />
            <span>Pairs ({doubletCount != null ? doubletCount : "Excluded"})</span>
          </div>
          <div className="flex items-center space-x-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#0072B2" }} />
            <span>Oval ({elliptoCount})</span>
          </div>
        </div>
      ) : (
        <div className="px-4 py-2 border-t border-[#DFD9CE] bg-[#EFECE6]/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B5B54] shrink-0">
          <span>JPG / PNG supported</span>
          <span className="font-telemetry">40&times; &amp; 100&times; Optics</span>
        </div>
      )}
    </div>
  );
}
