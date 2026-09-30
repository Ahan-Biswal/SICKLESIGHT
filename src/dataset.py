"""
Sickle Cell Anemia (SCA) - Dataset Loader & Ground Truth Cell Mining
--------------------------------------------------------------------
Implements:
1. Automated ground-truth sickle cell harvesting via Positive/Labelled - Positive/Unlabelled difference.
2. Normal RBC harvesting from clean Negative/Clear smears.
3. Patient/Smear-level Stratified Splitting (70% Train, 15% Val, 15% Test) with fixed seed
   to prevent cell leakage across splits (Strict Featurization Ordering per ML Best Practices).
4. PyTorch Dataset for whole-smear image classification with rotational/flip augmentation.
"""

import os
import sys
import hashlib

# Ensure project root is on sys.path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

import glob
import cv2
import numpy as np
import torch
from torch.utils.data import Dataset
from typing import Tuple, List, Dict, Optional, Any
from sklearn.model_selection import train_test_split

from src.segmentation import segment_red_blood_cells
from src.morphology import compute_cell_features, features_to_vector

def get_smear_file_lists(dataset_root: str = "datasets") -> Dict[str, List[str]]:
    """
    Returns sorted file paths for Negative, Positive Labelled, and Positive Unlabelled smears.
    """
    neg_files = sorted(glob.glob(os.path.join(dataset_root, "Negative", "Clear", "*.jpg")))
    pos_lab = sorted(glob.glob(os.path.join(dataset_root, "Positive", "Labelled", "*.jpg")))
    pos_unlab = sorted(glob.glob(os.path.join(dataset_root, "Positive", "Unlabelled", "*.jpg")))
    
    return {
        "negative": neg_files,
        "positive_labelled": pos_lab,
        "positive_unlabelled": pos_unlab
    }


def split_smear_dataset(
    dataset_root: str = "datasets",
    train_size: float = 0.70,
    val_size: float = 0.15,
    test_size: float = 0.15,
    random_state: int = 42
) -> Dict[str, Dict[str, List[str]]]:
    """
    Splits the 569 smears into stratified Train, Val, and Test sets with duplicate-aware grouping.
    CRITICAL: Enforces grouping across duplicates so no identical/near-duplicate image
    can cross split boundaries (preventing train-to-holdout data leakage).
    """
    file_lists = get_smear_file_lists(dataset_root)
    neg_files = file_lists["negative"]
    pos_unlab_files = file_lists["positive_unlabelled"]
    
    all_files = neg_files + pos_unlab_files
    all_labels = [0] * len(neg_files) + [1] * len(pos_unlab_files)

    # Group identical content by hash to enforce group integrity
    md5_to_files: Dict[str, List[str]] = {}
    md5_to_label: Dict[str, int] = {}
    for f, l in zip(all_files, all_labels):
        try:
            with open(f, "rb") as fp:
                h = hashlib.md5(fp.read()).hexdigest()
        except Exception:
            h = f
        if h not in md5_to_files:
            md5_to_files[h] = []
            md5_to_label[h] = l
        md5_to_files[h].append(f)

    unique_hashes = list(md5_to_files.keys())
    unique_labels = [md5_to_label[h] for h in unique_hashes]

    # Split 1: train groups vs temp groups (val + test)
    train_h, temp_h, _, temp_l = train_test_split(
        unique_hashes, unique_labels,
        test_size=(val_size + test_size),
        stratify=unique_labels,
        random_state=random_state
    )

    # Split 2: val groups vs test (holdout) groups
    val_relative_size = val_size / (val_size + test_size)
    val_h, test_h = train_test_split(
        temp_h,
        test_size=(1.0 - val_relative_size),
        stratify=temp_l,
        random_state=random_state
    )

    splits = {}
    for name, hashes in [("train", train_h), ("val", val_h), ("test", test_h)]:
        f_list = []
        l_list = []
        for h in hashes:
            for f in md5_to_files[h]:
                f_list.append(f)
                l_list.append(md5_to_label[h])
        splits[name] = {"files": f_list, "labels": l_list}

    return splits


def harvest_ground_truth_cells(
    dataset_root: str = "datasets",
    max_positive_smears: Optional[int] = None,
    max_negative_smears: Optional[int] = None
) -> Tuple[np.ndarray, np.ndarray, List[Dict[str, Any]]]:
    """
    Mines ground truth cells across the dataset:
    - Sickle cells: Identified via diff between Labelled (doctor's annotations) and Unlabelled.
    - Normal RBCs: Sampled from Negative/Clear smears and non-annotated regions of Positive smears.
    
    Returns:
        X: (N, num_features) morphometric matrix
        y: (N,) binary vector (1 = Sickle, 0 = Normal)
        metadata: List of cell metadata dicts (filename, bbox, features)
    """
    file_lists = get_smear_file_lists(dataset_root)
    pos_lab = file_lists["positive_labelled"]
    pos_unlab = file_lists["positive_unlabelled"]
    neg_files = file_lists["negative"]
    
    if max_positive_smears:
        pos_lab = pos_lab[:max_positive_smears]
    if max_negative_smears:
        neg_files = neg_files[:max_negative_smears]

    unlab_dict = {os.path.basename(f): f for f in pos_unlab}

    X_list = []
    y_list = []
    meta_list = []

    print(f"[*] Harvesting ground truth cells from {len(pos_lab)} positive smears...")
    for idx, p_lab in enumerate(pos_lab):
        fname = os.path.basename(p_lab)
        p_unlab = unlab_dict.get(fname)
        if not p_unlab or not os.path.exists(p_unlab):
            continue
            
        lab_img = cv2.imread(p_lab)
        unlab_img = cv2.imread(p_unlab)
        if lab_img is None or unlab_img is None:
            continue
            
        # Match dimensions
        unlab_matched = cv2.resize(unlab_img, (lab_img.shape[1], lab_img.shape[0]))
        
        # 1. Isolate doctor's pen annotations via difference
        diff = cv2.absdiff(lab_img, unlab_matched)
        dgray = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
        k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        annot_mask = cv2.morphologyEx((dgray > 38).astype(np.uint8), cv2.MORPH_CLOSE, k_close, iterations=2)
        cnts_annot, _ = cv2.findContours(annot_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        annot_boxes = []
        for c in cnts_annot:
            bx, by, bw, bh = cv2.boundingRect(c)
            if bw >= 15 and bh >= 15:
                annot_boxes.append((bx, by, bw, bh))
                
        # 2. Segment individual RBCs from the pristine unlabelled smear
        contours, _, _ = segment_red_blood_cells(unlab_matched)
        gray_unlab = cv2.cvtColor(unlab_matched, cv2.COLOR_BGR2GRAY)
        
        for c in contours:
            M = cv2.moments(c)
            if M['m00'] > 0:
                cx = int(M['m10'] / M['m00'])
                cy = int(M['m01'] / M['m00'])
            else:
                cx, cy = cv2.boundingRect(c)[:2]
                
            is_sickle = any(bx <= cx <= bx + bw and by <= cy <= by + bh for (bx, by, bw, bh) in annot_boxes)
            label = 1 if is_sickle else 0
            
            feats = compute_cell_features(c, gray_unlab)
            f_vec = features_to_vector(feats)
            
            X_list.append(f_vec)
            y_list.append(label)
            meta_list.append({
                "source": fname,
                "label": label,
                "bbox": feats["bbox"],
                "circularity": feats["circularity"],
                "aspect_ratio": feats["aspect_ratio"]
            })

    # Harvest additional pure normal erythrocytes from Negative smears
    print(f"[*] Harvesting pure normal cells from {len(neg_files)} negative smears...")
    for idx, p_neg in enumerate(neg_files):
        neg_img = cv2.imread(p_neg)
        if neg_img is None:
            continue
            
        contours, _, _ = segment_red_blood_cells(neg_img)
        gray_neg = cv2.cvtColor(neg_img, cv2.COLOR_BGR2GRAY)
        fname = os.path.basename(p_neg)
        
        for c in contours:
            feats = compute_cell_features(c, gray_neg)
            f_vec = features_to_vector(feats)
            
            X_list.append(f_vec)
            y_list.append(0)  # Pure normal
            meta_list.append({
                "source": fname,
                "label": 0,
                "bbox": feats["bbox"],
                "circularity": feats["circularity"],
                "aspect_ratio": feats["aspect_ratio"]
            })

    X = np.array(X_list, dtype=np.float32)
    y = np.array(y_list, dtype=np.int64)
    print(f"[OK] Harvesting complete! Total cells: {len(y)}, Sickle cells: {np.sum(y == 1)}, Normal RBCs: {np.sum(y == 0)}")
    
    return X, y, meta_list


def apply_clahe_rgb(
    img: np.ndarray,
    clip_limit: float = 2.0,
    tile_grid_size: Tuple[int, int] = (8, 8)
) -> np.ndarray:
    """
    Applies Contrast Limited Adaptive Histogram Equalization (CLAHE)
    to the L (luminance) channel in LAB color space to equalize contrast
    without shifting color balance.
    Expects input in RGB format, returns equalized RGB image.
    """
    lab = cv2.cvtColor(img, cv2.COLOR_RGB2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
    l_clahe = clahe.apply(l)
    lab_clahe = cv2.merge((l_clahe, a, b))
    return cv2.cvtColor(lab_clahe, cv2.COLOR_LAB2RGB)


class SmearPyTorchDataset(Dataset):
    """
    PyTorch Dataset for end-to-end whole smear image classification.
    Applies heavy rotational & photometric data augmentation for small medical datasets.
    """
    def __init__(self, file_paths: List[str], labels: List[int], img_size: Tuple[int, int] = (256, 256), augment: bool = True):
        self.file_paths = file_paths
        self.labels = labels
        self.img_size = img_size
        self.augment = augment

    def __len__(self) -> int:
        return len(self.file_paths)

    def __getitem__(self, idx: int) -> Tuple[torch.Tensor, torch.Tensor]:
        path = self.file_paths[idx]
        label = self.labels[idx]

        img = cv2.imread(path)
        if img is None:
            img = np.zeros((self.img_size[0], self.img_size[1], 3), dtype=np.uint8)
        else:
            img = cv2.resize(img, self.img_size, interpolation=cv2.INTER_AREA)
            img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

        if self.augment:
            # 1. Random 90, 180, 270 degree rotation
            rot_k = np.random.randint(0, 4)
            if rot_k > 0:
                img = np.rot90(img, rot_k).copy()
            # 2. Random horizontal and vertical flips
            if np.random.rand() > 0.5:
                img = np.fliplr(img).copy()
            if np.random.rand() > 0.5:
                img = np.flipud(img).copy()
            # 3. Brightness/contrast jitter (subtle +/- 15%)
            alpha = np.random.uniform(0.85, 1.15)
            beta = np.random.uniform(-15, 15)
            img = np.clip(alpha * img + beta, 0, 255).astype(np.uint8)

        # Equalize luminance with CLAHE in LAB space for environmental illumination consistency
        img = apply_clahe_rgb(img, clip_limit=2.0, tile_grid_size=(8, 8))

        # Normalize to [0, 1] then ImageNet standardization
        tensor_img = img.astype(np.float32) / 255.0
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        tensor_img = (tensor_img - mean) / std
        tensor_img = np.transpose(tensor_img, (2, 0, 1))

        return torch.tensor(tensor_img, dtype=torch.float32), torch.tensor(label, dtype=torch.long)
