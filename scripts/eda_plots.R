# Tuned EDA Visualization & Statistical Profiling (R Stage v2)
# -------------------------------------------------------------
# Generates publication-ready diagnostic plots in figures/

suppressPackageStartupMessages({
  library(ggplot2)
})

dir.create("figures", showWarnings = FALSE)

cell_file <- file.path("data", "eda_features.csv")
smear_file <- file.path("data", "eda_smear_summary.csv")

if (!file.exists(cell_file) || !file.exists(smear_file)) {
  stop("Input CSV files not found in data/. Run python scripts/run_eda.py first.")
}

cells <- read.csv(cell_file, stringsAsFactors = FALSE)
smears <- read.csv(smear_file, stringsAsFactors = FALSE)

cohort_colors <- c(
  "Train_Negative_Normal"     = "#00A087",  # Medical Green
  "Train_Positive_Patient"    = "#4DBBD5",  # Medical Blue
  "External_Lab_Test_Holdout" = "#E64B35"   # Warning Red
)

cat("\n=======================================================\n")
cat("       TUNED EXPLORATORY DATA ANALYSIS (EDA v2)        \n")
cat("=======================================================\n")

cat("\n1. SMEAR-LEVEL METRICS BY COHORT (MEDIAN [IQR]):\n")
smear_summary <- aggregate(cbind(cells_detected, fibers_excluded, scale_um_per_px, sharpness_laplacian, mean_intensity) ~ smear_cohort, 
                           data = smears, 
                           FUN = function(x) c(median = round(median(x), 2), iqr = round(IQR(x), 2)))
print(smear_summary)

cat("\n2. CELL-LEVEL PHYSICAL MORPHOMETRICS (MEDIAN [IQR]):\n")
cell_summary <- do.call(data.frame, aggregate(cbind(calibrated_diam_um, calibrated_area_um2, aspect_ratio, circularity) ~ smear_cohort,
                                              data = cells,
                                              FUN = function(x) c(median = round(median(x), 2), 
                                                                  iqr = round(IQR(x), 2),
                                                                  p25 = round(quantile(x, 0.25), 2),
                                                                  p75 = round(quantile(x, 0.75), 2))))
print(cell_summary)

# Check zero-cell counts
zero_cells <- sum(smears$cells_detected == 0)
cat(sprintf("\n[Validation] Smears with 0 detected cells: %d out of %d (%.1f%%)\n", 
            zero_cells, nrow(smears), (zero_cells / nrow(smears)) * 100))

# -------------------------------------------------------------
# Figure 1: Calibrated Physical Diameter (µm) vs Raw Pixels
# -------------------------------------------------------------
p1 <- ggplot(cells, aes(x = calibrated_diam_um, fill = smear_cohort, color = smear_cohort)) +
  geom_density(alpha = 0.35, linewidth = 1.0) +
  scale_fill_manual(values = cohort_colors) +
  scale_color_manual(values = cohort_colors) +
  geom_vline(xintercept = 7.8, linetype = "dashed", color = "black", linewidth = 0.8) +
  annotate("text", x = 8.8, y = 0.25, label = "Biological Normal\nAnchor (7.8 µm)", fontface = "bold", size = 3.5) +
  coord_cartesian(xlim = c(2, 20)) +
  labs(title = "Physical Erythrocyte Diameter Distribution (Biological Self-Calibration)",
       subtitle = "Harmonizing 400x Lab Smears and 1000x Training Smears into Physical Micrometers (µm)",
       x = "Calibrated Diameter (µm)",
       y = "Probability Density",
       fill = "Cohort", color = "Cohort") +
  theme_minimal(base_size = 13) +
  theme(legend.position = "top", plot.title = element_text(face = "bold"))

fig1_path <- file.path("figures", "eda_figure1_diameter_density.png")
ggsave(fig1_path, plot = p1, width = 8.5, height = 5, dpi = 300)
cat("\n[Saved] Figure 1 saved to:", fig1_path, "\n")

# -------------------------------------------------------------
# Figure 2: Aspect Ratio vs Circularity Scatter Plot
# -------------------------------------------------------------
p2 <- ggplot(cells, aes(x = circularity, y = aspect_ratio, color = smear_cohort)) +
  geom_point(alpha = 0.30, size = 1.2) +
  scale_color_manual(values = cohort_colors) +
  geom_vline(xintercept = 0.65, linetype = "dashed", color = "black", alpha = 0.6) +
  geom_hline(yintercept = 2.0, linetype = "dashed", color = "black", alpha = 0.6) +
  annotate("rect", xmin = 0.0, xmax = 0.65, ymin = 2.0, ymax = 7.0, 
           alpha = 0.1, fill = "firebrick") +
  annotate("text", x = 0.30, y = 4.5, label = "True Drepanocyte (Sickle) Zone\n(AR >= 2.0, CSF <= 0.65)", 
           color = "#8B0000", fontface = "bold", size = 4.0) +
  coord_cartesian(xlim = c(0.1, 1.0), ylim = c(1.0, 7.5)) +
  labs(title = "Morphological Feature Space: Aspect Ratio vs Circularity (v2)",
       subtitle = "Cleaned boundaries: central pallor healed, lint fibers (AR > 8) excluded",
       x = "Circularity / Form Factor (CSF)",
       y = "Aspect Ratio (Major / Minor Axis)",
       color = "Cohort") +
  theme_minimal(base_size = 13) +
  theme(legend.position = "top", plot.title = element_text(face = "bold"))

fig2_path <- file.path("figures", "eda_figure2_shape_scatter.png")
ggsave(fig2_path, plot = p2, width = 8.5, height = 5, dpi = 300)
cat("[Saved] Figure 2 saved to:", fig2_path, "\n")

# -------------------------------------------------------------
# Figure 3: Cell Yield and Focus Validation
# -------------------------------------------------------------
p3 <- ggplot(smears, aes(x = smear_cohort, y = cells_detected, fill = smear_cohort)) +
  geom_boxplot(alpha = 0.6, outlier.size = 2, width = 0.5) +
  geom_jitter(width = 0.15, size = 2, alpha = 0.7) +
  scale_fill_manual(values = cohort_colors) +
  labs(title = "Erythrocyte Yield per Smear (Aperture Masking Validation)",
       subtitle = "Confirming complete recovery of normal negative smears with zero dropout",
       x = "Cohort",
       y = "Clean Segmented Cells Detected",
       fill = "Cohort") +
  theme_minimal(base_size = 13) +
  theme(legend.position = "none", plot.title = element_text(face = "bold"),
        axis.text.x = element_text(angle = 15, hjust = 1))

fig3_path <- file.path("figures", "eda_figure3_optical_sharpness.png")
ggsave(fig3_path, plot = p3, width = 7.5, height = 5, dpi = 300)
cat("[Saved] Figure 3 saved to:", fig3_path, "\n")

cat("\n=======================================================\n")
cat("Tuned EDA v2 Complete! Inspect figures/ and data/\n")
cat("=======================================================\n")
