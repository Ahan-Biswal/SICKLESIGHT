import React from "react";
import { DocsShell, DocsSectionItem } from "@/components/docs/DocsShell";

const sections: DocsSectionItem[] = [
  { id: "overview", num: "01", title: "What SickleSight Does", iconKey: "microscope" },
  { id: "how-it-works", num: "02", title: "How the Process Works", iconKey: "steps" },
  { id: "cell-types", num: "03", title: "How Cells Are Identified", iconKey: "shapes" },
  { id: "understanding-results", num: "04", title: "Understanding Your Results", iconKey: "file" },
  { id: "batch-guide", num: "05", title: "Single & Batch Screening", iconKey: "layers" },
  { id: "tips-privacy", num: "06", title: "Image Tips & Data Privacy", iconKey: "shield" },
];

export default function DocumentationPage() {
  return (
    <DocsShell sections={sections}>
            {/* 1. What SickleSight Does */}
            <section
              id="overview"
              className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
            >
              <div className="text-xs font-semibold text-sky-700 border-b border-slate-100 pb-2.5">
                01 // Overview
              </div>
              <h2 className="text-xl font-bold text-slate-900">What SickleSight Does</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                SickleSight is an automated blood smear screening tool designed to assist clinicians
                and laboratory staff in checking microscope photos for signs of sickle cell anemia.
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                Healthy red blood cells are smooth, round, and flexible so they travel easily through
                blood vessels. In sickle cell disease, some red blood cells stiffen and bend into
                crescent or &ldquo;sickle&rdquo; shapes with pointed ends. SickleSight locates the
                individual cells in a smear photo, measures their shapes, counts how many sickled
                cells are present, and generates a clear summary report.
              </p>
            </section>

            {/* 2. Step-by-Step Process */}
            <section
              id="how-it-works"
              className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
            >
              <div className="text-xs font-semibold text-sky-700 border-b border-slate-100 pb-2.5">
                02 // Step-by-Step Process
              </div>
              <h2 className="text-xl font-bold text-slate-900">How the Screening Process Works</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every blood smear image goes through four automatic steps from upload to final report:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-semibold text-sky-700">Step 1 // Upload &amp; Cleanup</div>
                  <div className="font-semibold text-slate-900 text-sm">Prepare the Microscope Photo</div>
                  <p className="text-slate-600 leading-relaxed">
                    Dark circular borders around the microscope lens and faint background glare are
                    removed so only clearly stained red blood cells are examined.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-semibold text-sky-700">Step 2 // Zoom Adjustment</div>
                  <div className="font-semibold text-slate-900 text-sm">Adjust for Camera Magnification</div>
                  <p className="text-slate-600 leading-relaxed">
                    Different microscopes and phone adapters capture images at different zoom levels.
                    SickleSight automatically scales measurements using normal round cells in the same
                    photo.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-semibold text-sky-700">Step 3 // Shape Review</div>
                  <div className="font-semibold text-slate-900 text-sm">Check Each Cell Carefully</div>
                  <p className="text-slate-600 leading-relaxed">
                    Each cell is inspected for crescent bending and sharp pointed tips, separating
                    genuine sickle cells from harmless oval cells or pairs of touching cells.
                  </p>
                </div>

                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="text-[11px] font-semibold text-sky-700">Step 4 // Report &amp; Review</div>
                  <div className="font-semibold text-slate-900 text-sm">Generate Visual Summary</div>
                  <p className="text-slate-600 leading-relaxed">
                    The system calculates the percentage of sickled cells, highlights every cell on the
                    smear with color-coded markers, and prepares a printable laboratory report.
                  </p>
                </div>
              </div>
            </section>

            {/* 3. How Cells Are Identified */}
            <section
              id="cell-types"
              className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
            >
              <div className="text-xs font-semibold text-sky-700 border-b border-slate-100 pb-2.5">
                03 // Visual Overlay Guide
              </div>
              <h2 className="text-xl font-bold text-slate-900">How Cells Are Identified</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                After screening completes, the Microscopic Field Viewer highlights cells with four
                colors so you can verify exactly what was counted and what was filtered out:
              </p>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="p-3 font-semibold">Highlight Color</th>
                      <th className="p-3 font-semibold">Cell Group</th>
                      <th className="p-3 font-semibold">What It Means</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="p-3 font-semibold" style={{ color: "#009E73" }}>
                        Teal Green
                      </td>
                      <td className="p-3 font-medium">Normal Red Blood Cells</td>
                      <td className="p-3">Round, smooth, healthy cells counted in the normal baseline.</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold" style={{ color: "#D55E00" }}>
                        Vermillion (Orange-Red)
                      </td>
                      <td className="p-3 font-medium">Sickle Cells</td>
                      <td className="p-3">
                        Stretched, curved cells with pointed ends flagged and shown in the preview
                        gallery.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold" style={{ color: "#E69F00" }}>
                        Amber / Orange
                      </td>
                      <td className="p-3 font-medium">Touching Cell Pairs</td>
                      <td className="p-3">
                        Two normal cells resting side-by-side. Filtered out so they are not miscounted
                        as sickle cells.
                      </td>
                    </tr>
                    <tr>
                      <td className="p-3 font-semibold" style={{ color: "#0072B2" }}>
                        Deep Blue
                      </td>
                      <td className="p-3 font-medium">Oval Cells</td>
                      <td className="p-3">
                        Smooth oval-shaped cells with rounded ends, separated from pointed sickle
                        cells.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 4. Understanding Your Results */}
            <section
              id="understanding-results"
              className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
            >
              <div className="text-xs font-semibold text-sky-700 border-b border-slate-100 pb-2.5">
                04 // Reading Your Report
              </div>
              <h2 className="text-xl font-bold text-slate-900">Understanding Your Results</h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                The summary banner shows whether significant sickled cells were found along with the{" "}
                <strong>Sickling Index</strong> (the percentage of all analyzed red blood cells that
                showed sickled shapes).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200 space-y-1">
                  <div className="font-semibold text-emerald-900">Negative (Normal)</div>
                  <p className="text-emerald-800 leading-relaxed">
                    No significant sickle-shaped cells were found in the image. Red blood cells appear
                    predominantly round and regular.
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 space-y-1">
                  <div className="font-semibold text-amber-900">Positive — Mild</div>
                  <p className="text-amber-800 leading-relaxed">
                    A small number of sickle-shaped cells were detected. Follow-up blood testing is
                    recommended to confirm.
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-orange-50/70 border border-orange-200 space-y-1">
                  <div className="font-semibold text-orange-900">Positive — Moderate</div>
                  <p className="text-orange-800 leading-relaxed">
                    A clear proportion of sickled cells was observed across the field. Standard
                    confirmatory laboratory testing is advised.
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-rose-50/70 border border-rose-200 space-y-1">
                  <div className="font-semibold text-rose-900">Positive — Severe</div>
                  <p className="text-rose-800 leading-relaxed">
                    A high percentage of sickled cells was found. Prompt clinical review and
                    confirmatory testing are strongly recommended.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">Medical Screening Notice:</strong> SickleSight is a
                visual screening aid and does not replace a full medical diagnosis. Any positive or
                uncertain result should be reviewed by a qualified healthcare professional alongside
                standard blood tests (such as hemoglobin electrophoresis or HPLC).
              </div>
            </section>

            {/* 5. Single & Batch Screening */}
            <section
              id="batch-guide"
              className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
            >
              <div className="text-xs font-semibold text-sky-700 border-b border-slate-100 pb-2.5">
                05 // Using the Workstation
              </div>
              <h2 className="text-xl font-bold text-slate-900">Single &amp; Batch Screening</h2>
              <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 leading-relaxed">
                <li>
                  <strong>Single Smear Screening:</strong> Enter optional patient details, upload one
                  blood smear photo (or pick one of the built-in Normal / Positive reference samples),
                  and click <em>Run Diagnostic Screening</em>. You can toggle between the raw image
                  and the color-marked overlay, hover to zoom in, and view or print the report.
                </li>
                <li>
                  <strong>Batch Screening:</strong> Switch to the <em>Batch Screening</em> tab to
                  drop multiple smear images at once. Assign a Patient ID to each image (individually
                  or in bulk), run screening across the queue, filter by Positive or Normal results,
                  and export a CSV summary spreadsheet.
                </li>
              </ul>
            </section>

            {/* 6. Tips & Privacy */}
            <section
              id="tips-privacy"
              className="scroll-mt-24 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4"
            >
              <div className="text-xs font-semibold text-sky-700 border-b border-slate-100 pb-2.5">
                06 // Best Practices &amp; Privacy
              </div>
              <h2 className="text-xl font-bold text-slate-900">Image Quality Tips &amp; Data Privacy</h2>
              <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
                <p>
                  <strong className="text-slate-900">For best screening accuracy:</strong> Use a
                  well-focused microscope image from a thin area of the smear where red blood cells
                  mostly sit separately rather than stacked in thick clumps, and avoid heavy glare or
                  motion blur.
                </p>
                <p>
                  <strong className="text-slate-900">Automatic 24-hour data removal:</strong> Uploaded
                  smear images and temporary screening records are automatically deleted after 24
                  hours. If you need to keep a copy of a result, use <em>View Report</em> or{" "}
                  <em>Export PDF</em> right after screening.
                </p>
              </div>
            </section>
    </DocsShell>
  );
}
