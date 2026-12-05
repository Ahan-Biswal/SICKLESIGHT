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
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Microscopic Field Viewer</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {result
              ? "Hover on desktop or tap zoom controls to inspect cells"
              : isLoading
              ? "Processing blood smear image..."
              : selectedFile
              ? `${selectedFile.name} \u2022 Ready for screening`
              : "400\u00d7 / 1000\u00d7 peripheral blood smear"}
          </p>
        </div>

        {result && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 border border-slate-200">
              {([1, 2, 3] as const).map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setTapZoom(z)}
                  aria-label={`Set magnification ${z}x`}
                  className={`min-h-8 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    tapZoom === z
                      ? "bg-white text-sky-700 shadow-xs font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {z}&times;
                </button>
              ))}
            </div>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/70 border border-slate-200">
              <button
                type="button"
                onClick={() => setShowOverlay(true)}
                className={`min-h-8 px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  showOverlay
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Annotated Overlay
              </button>
              <button
                type="button"
                onClick={() => setShowOverlay(false)}
                className={`min-h-8 px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  !showOverlay
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Raw Smear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Optical Canvas */}
      <div className="relative w-full h-[360px] sm:h-[420px] lg:h-[480px] bg-slate-950 flex items-center justify-center overflow-hidden">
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
            className="w-full h-full bg-slate-50 flex flex-col items-center justify-center text-center p-8 cursor-pointer hover:bg-slate-100/80 transition-colors space-y-3"
          >
            <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-500 shadow-xs">
              <Microscope className="w-6 h-6" />
            </div>
            <div className="max-w-sm space-y-1">
              <div className="text-sm font-semibold text-slate-800">No smear image selected</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Drag and drop a peripheral blood smear image (JPG/PNG) here, click to browse, or load a
                control sample above.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <span className="inline-flex items-center space-x-1.5 text-xs font-medium text-sky-700 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-lg">
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Select Image</span>
              </span>
              {onCameraClick && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCameraClick();
                  }}
                  className="md:hidden inline-flex items-center space-x-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 px-3 py-1.5 rounded-lg cursor-pointer"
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
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#009E73" }} />
            <span>Normal Discocytes ({normalCount})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#D55E00" }} />
            <span>Sickle Cells ({result.hematology_metrics.sickle_cell_count})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#E69F00" }} />
            <span>Touching Pairs ({doubletCount != null ? doubletCount : "Rejected"})</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: "#0072B2" }} />
            <span>Oval Cells ({elliptoCount})</span>
          </div>
        </div>
      ) : (
        <div className="px-5 py-2.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Supported formats: JPG, PNG</span>
          <span>Automatic optical scale adjustment</span>
        </div>
      )}
    </div>
  );
}
