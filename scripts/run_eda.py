"""
Master EDA Pipeline Runner (Python + R Subprocess)
--------------------------------------------------
Orchestrates:
1. scripts/eda_extract.py (Feature extraction from datasets/ and testing_images/)
2. scripts/eda_plots.R    (Statistical analysis & publication-quality ggplot2 plots)

Usage:
  python scripts/run_eda.py         (Fast sample mode: 30 smears per cohort)
  python scripts/run_eda.py --full  (Full dataset mode: all 569 smears in datasets/)
"""

import sys
import os
import glob
import shutil
import subprocess

def get_rscript_path() -> str:
    if path := shutil.which("Rscript"):
        return path
    candidates = glob.glob(r"C:\Program Files\R\R-*\bin\Rscript.exe")
    if candidates:
        return candidates[-1]
    raise FileNotFoundError("Rscript.exe not found in PATH or standard Program Files.")

def main():
    extra_args = sys.argv[1:]

    print("\n" + "="*65)
    print("      STAGE 1: EXTRACTING OPTICAL & MORPHOMETRIC DATA      ")
    print("="*65)
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    env = os.environ.copy()
    env["PYTHONPATH"] = project_root + os.pathsep + env.get("PYTHONPATH", "")

    cmd_py = [sys.executable, "scripts/eda_extract.py"] + extra_args
    res_py = subprocess.run(cmd_py, cwd=project_root, env=env)
    if res_py.returncode != 0:
        print("[!] Python extraction failed. Exiting.")
        sys.exit(res_py.returncode)

    print("\n" + "="*65)
    print("      STAGE 2: STATISTICAL EDA & GGPLOT2 VISUALIZATION      ")
    print("="*65)
    rscript = get_rscript_path()
    print(f"--> Using Rscript at: {rscript}")
    res_r = subprocess.run([rscript, "scripts/eda_plots.R"], cwd=project_root)
    if res_r.returncode != 0:
        print("[!] R plotting script failed. Exiting.")
        sys.exit(res_r.returncode)

    print("\n" + "="*65)
    print("   EDA PIPELINE COMPLETE! CHECK figures/ AND data/ FOLDERS  ")
    print("="*65 + "\n")

if __name__ == "__main__":
    main()
