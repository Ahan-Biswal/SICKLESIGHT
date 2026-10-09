import os
import sys

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import cv2
import base64
import numpy as np
import matplotlib.pyplot as plt
from src.pipeline import SCADiagnosticPipeline


def generate_figure5():
    pipeline = SCADiagnosticPipeline()
    img_path = os.path.join(PROJECT_ROOT, 'data', 'external_web_samples', 'wikimedia_sickle_smear.jpg')
    if not os.path.exists(img_path):
        print(f"[!] Warning: Image not found at {img_path}")
        return
    res = pipeline.analyze(img_path)

    annotated_bytes = base64.b64decode(res['visual_evidence']['annotated_image_b64'])
    annotated_img = cv2.imdecode(np.frombuffer(annotated_bytes, np.uint8), cv2.IMREAD_COLOR)
    annotated_rgb = cv2.cvtColor(annotated_img, cv2.COLOR_BGR2RGB)

    raw_img = cv2.imread(img_path)
    raw_rgb = cv2.cvtColor(raw_img, cv2.COLOR_BGR2RGB)

    fig = plt.figure(figsize=(15, 6), dpi=300)
    gs = plt.GridSpec(2, 4, width_ratios=[1.2, 1.2, 0.7, 0.7], height_ratios=[1, 1], wspace=0.15, hspace=0.25)

    # A: Raw Smear
    ax1 = fig.add_subplot(gs[:, 0])
    ax1.imshow(raw_rgb)
    ax1.set_title('A. Raw Photomicrograph\n(Peripheral Blood Smear, SCD)', fontweight='bold', fontsize=11)
    ax1.axis('off')

    # B: 4-Color Annotated Overlay
    ax2 = fig.add_subplot(gs[:, 1])
    ax2.imshow(annotated_rgb)
    ax2.set_title('B. 4-Color Morphological Overlay\n(Green: Normal, Red: Sickle, Yellow: Doublet, Cyan: Oval)', fontweight='bold', fontsize=11)
    ax2.axis('off')

    # Gallery crops (up to 4 crops)
    gallery = res['visual_evidence']['sickle_gallery']
    for i in range(min(4, len(gallery))):
        crop_item = gallery[i]
        c_bytes = base64.b64decode(crop_item['crop_b64'])
        c_img = cv2.imdecode(np.frombuffer(c_bytes, np.uint8), cv2.IMREAD_COLOR)
        c_rgb = cv2.cvtColor(c_img, cv2.COLOR_BGR2RGB)
        
        r_idx = i // 2
        c_idx = 2 + (i % 2)
        ax_crop = fig.add_subplot(gs[r_idx, c_idx])
        ax_crop.imshow(c_rgb)
        ar_val = crop_item['aspect_ratio']
        rtip_val = crop_item['r_tip_min_um']
        ax_crop.set_title(f"Drepanocyte #{i+1}\nAR={ar_val:.2f} | R_tip={rtip_val:.2f} µm", fontsize=9, fontweight='semibold')
        ax_crop.axis('off')

    fig.suptitle('Figure 5: High-Precision Erythrocyte Segmentation & Individual Drepanocyte Audit Gallery', fontsize=13, fontweight='bold', y=0.98)
    out_file = os.path.join(PROJECT_ROOT, 'figures', 'fig5_microscopic_visual_evidence.png')
    plt.savefig(out_file, dpi=300, bbox_inches='tight')
    plt.close()
    print('Figure 5 created successfully at:', out_file)


if __name__ == '__main__':
    generate_figure5()
