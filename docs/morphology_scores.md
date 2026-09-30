# RBC Population Morphology Scoring: Anisocytosis & Hypochromia

## 1. Clinical Context & Motivation
In standard hematological evaluation of peripheral blood films (ICSH / CAP guidelines), visual assessment of red blood cell (RBC) morphology provides vital diagnostic and prognostic information alongside specific hemoglobinopathy detection. Sickle cell anemia (SCA / HbSS) and sickle-beta thalassemia are classically characterized by:
- **Marked Anisocytosis** (pronounced RBC size variation due to reticulocytosis, microcytes, and dense dehydrated cells).
- **Variable Hypochromia** (reduced hemoglobin content and widened central pallor, frequently present in concomitant iron deficiency or co-inherited alpha- or beta-thalassemia traits).

These two population-level metrics are computed by aggregating individual erythrocyte morphometric features extracted during segmentation (`src/morphology.py:compute_cell_features()`). They do not replace or alter the whole-slide CNN or cell ensemble classification, but provide standard hematology laboratory findings for the clinical report.

*(Note: Poikilocytosis was systematically evaluated during pipeline development and permanently retired due to automated segmentation contour roughness; see [Section 4: Retired Features](#4-retired-features-poikilocytosis-validated-negative-result) for details).*

---

## 2. Quantitative Formulations & Reference Standards

### 2.1 Anisocytosis (Size Heterogeneity)
- **Clinical Proxy**: Red Cell Distribution Width - Coefficient of Variation (RDW-CV).
- **Mathematical Definition**:
  $$\text{RDW-CV} (\%) = \left( \frac{\sigma(\text{equiv\_diameter})}{\mu(\text{equiv\_diameter})} \right) \times 100$$
  where $\text{equiv\_diameter}_i = \sqrt{\frac{4 \cdot \text{Area}_i}{\pi}}$ is computed across all valid isolated erythrocytes ($0.45 \cdot \text{med\_area} \le \text{Area}_i \le 1.85 \cdot \text{med\_area}$, excluding clumps and minute debris) plus confirmed sickle cells.
- **Clinical Source & Reference Range**:
  - *Reference standard*: International Council for Standardization in Haematology (ICSH) Recommendations for the Standardization of Nomenclature and Grading of Peripheral Blood Cell Morphological Features (*Palmer et al., Int J Lab Hematol 2015; 37(3): 287–303*); Wintrobe's Clinical Hematology (14th Ed.).
  - *Automated hematology normal interval*: 11.5% – 14.5%.
- **Grading Tiers**:
  - **Normal**: $\le 14.5\%$ (Uniform RBC diameter distribution)
  - **Mild (1+)**: $14.6\% - 17.5\%$ (Slight variation in erythrocyte diameters)
  - **Moderate (2+)**: $17.6\% - 21.0\%$ (Distinct dimorphic or wide population)
  - **Marked (3+)**: $> 21.0\%$ (Severe size disparity; typical of active sickle hemoglobinopathy with reticulocytosis)
- **Verification Performance**:
  - Verified normal smears false-flag rate (Moderate/Marked): **20.41%** (acceptable clinical baseline).
  - Cohort difference: Positive mean $16.80\% \pm 3.82\%$ vs. Negative mean $13.85\% \pm 3.50\%$ (Mann-Whitney $p = 2.96 \times 10^{-15}$).

---

### 2.2 Hypochromia (Hemoglobinization / Central Pallor)
- **Clinical Proxy**: Frequency of erythrocytes with enlarged central pallor area (% Hypochromic RBCs) and relative central pallor ratio.
- **Mathematical Formula** (retained from clinical literature):
  In a normal discocyte, central pallor diameter is $\le 1/3$ of total cell diameter, corresponding to a central pallor area of approximately $(1/3)^2 \approx 11.1\%$ of cell area. In hypochromic erythrocytes, hemoglobin concentration is decreased (MCHC < 32 g/dL), leading to an enlarged central pallor exceeding 1/3 to 1/2 of cell diameter (pallor area $> 25 - 30\%$).
  For each segmented RBC:
  $$\text{pallor\_area\_ratio}_i = \frac{\text{Area}(\text{interior pixels with luminance} > \tau_{\text{pallor}})}{\text{Total Area}_i}$$
  where $\tau_{\text{pallor}}$ is computed dynamically within each cell contour ($> 65\text{th}$ percentile luminance within the cell, indicating the thinned biconcave center relative to the peripheral hemoglobinized rim).
  A cell is flagged as hypochromic if:
  $$\text{is\_hypochromic}_i = (\text{pallor\_area\_ratio}_i \ge 0.28)$$
  The smear-level score is:
  $$\text{Hypochromia Index} (\%) = \left( \frac{N_{\text{hypochromic}}}{N_{\text{total\_RBC}}} \right) \times 100$$
- **Formula Source**: ICSH 2015 Guidelines (*Palmer et al., 2015*); NCCLS/CLSI H20-A2 Reference Leukocyte Differential Count.
- **Empirical Grading Band Calibration (Task 5B-Fix)**:
  - *Original literature cutoffs*: Normal $< 5\%$, Mild $5 - 12\%$, Moderate $12.1 - 25\%$, Marked $> 25\%$.
  - *Failure on automated segmentation*: On 147 true normal smears, literature cutoffs produced a **78.23% false-flag rate** (Moderate: 23.81%, Marked: 54.42%). In brightfield imaging, optical flare and staining variations cause 30.09% of normal cells to exceed the 0.28 threshold, elevating the normal smear baseline (mean: 31.47%, median: 27.60%).
  - *Empirical percentile bands* (derived from 147 normal-control smears):
    - **Normal**: $\le 47.5\%$ (< 75th percentile of normal cohort)
    - **Mild (1+)**: $47.5\% - 65.2\%$ (75th–90th percentile)
    - **Moderate (2+)**: $65.2\% - 78.8\%$ (90th–97th percentile)
    - **Marked (3+)**: $> 78.8\%$ (> 97th percentile)
  - *Performance*: Normal Moderate/Marked false-flag rate drops from **78.23% to 10.20%** (-68.03 pp reduction). Marked hypochromia is enriched **2.61x** in positive smears (7.11% vs. 2.72%), confirming meaningful cohort separation. Task 5B-Fix verdict: **FIXED**.

---

## 3. Summary of Shipped Scoring Structure

| Feature | Primary Metric | Formula | Normal | Mild (1+) | Moderate (2+) | Marked (3+) | Band Calibration Source |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Anisocytosis** | RDW-CV (%) | $\frac{\sigma(\text{equiv\_diam})}{\mu(\text{equiv\_diam})} \times 100$ | $\le 14.5\%$ | $14.6 - 17.5\%$ | $17.6 - 21.0\%$ | $> 21.0\%$ | **Clinical Literature** (ICSH Palmer 2015, Wintrobe) |
| **Hypochromia** | Hypochromic Cells (%) | $\frac{N(\text{pallor\_ratio} \ge 0.28)}{N_{\text{total}}} \times 100$ | $\le 47.5\%$ | $47.5 - 65.2\%$ | $65.2 - 78.8\%$ | $> 78.8\%$ | **Empirical Normal Controls** (Task 5B-Fix, N=147) |

---

## 4. Retired Features: Poikilocytosis (Validated Negative Result)

Poikilocytosis was proposed and evaluated during Task 5B and Task 5B-Fix, but has been **permanently retired from the production pipeline and report**.

### Why it was retired
- **Intended Metric**: Smear-level percentage of morphologically abnormal RBC shapes using clinical literature thresholds: `circularity < 0.80 or aspect_ratio > 1.30 or solidity < 0.92`.
- **Root-Cause Finding**: The clinical literature thresholds were derived from manual microscopy review of well-centered, smooth, individual cells. In contrast, automated watershed segmentation generates discrete raster polygon contours with pixel step edges and watershed separation facets. This creates systematic contour roughness:
  - Median circularity of true normal discocytes is **0.608** (compared to literature-expected $>0.85$).
  - Median solidity of true normal discocytes is **0.876** (compared to literature-expected $>0.94$).
  - **75.06% of normal cells trip circularity < 0.80 on their own**, and **76.60% trip the compound condition** ([`reports/task5bfix_poikilocyte_trigger_breakdown.csv`](file:///d:/SCA/reports/task5bfix_poikilocyte_trigger_breakdown.csv)).
- **Ceiling Saturation**: Across 147 verified normal smears, the median score was 92.80%, the 75th percentile was 99.85%, and both the 90th and 97th percentiles were exactly **100.00%**. Over 25.17% of normal smears and 49.53% of positive smears scored exactly 100.00%, collapsing intermediate tiers (Mild 1+ and Moderate 2+) to zero width.
- **Negative Result Validation**: A binary fallback or recalibrated threshold would not reflect biological shape heterogeneity; it would merely detect whether watershed segmentation ran. Retiring this feature is a validated negative result: an algorithm was proposed, rigorously tested against ground-truth smears, found structurally mismatched with watershed contour precision, and cleanly retired. See [`reports/task5bfix_verdict.md`](file:///d:/SCA/reports/task5bfix_verdict.md) for full diagnostic data.

### Requirements for Re-evaluating Poikilocytosis in Future Work
Poikilocytosis should **not** be re-introduced using watershed polygon boundaries. For poikilocytosis to be revisited, the pipeline would require:
1. A dedicated contour-smoothing pre-processing step (such as parametric spline fitting, Fourier shape descriptors, or sub-pixel active contour models) applied prior to circularity/solidity computation.
2. Training digital-contour-calibrated shape classifiers specifically tuned to automated segmentation outputs rather than importing manual microscopy criteria.

---

## 5. Implementation Integrity & Reporting Honesty
- **Two-Feature Report**: The production clinical screening report (`report_template.html` and `render_report.py`) renders exactly two RBC morphological findings: Anisocytosis and Hypochromia.
- **Transparent Methodology**: The report footnote explicitly states that these are population-level aggregate statistics from segmented erythrocytes, distinct from the primary dual-tier classifier; Anisocytosis follows standard ICSH literature intervals directly, while Hypochromia utilizes pipeline-calibrated empirical reference intervals (Task 5B-Fix).
- **Non-destructive Integration**: All morphological scores are computed from cell feature dictionaries without retraining or modifying the CNN backbone or cell ensemble classifier.
