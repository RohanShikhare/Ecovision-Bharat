
"""
Hybrid Waste Detection Ensemble v14.0
Features:
- COCO trash-object detection (YOLOv8)
- Scene-level litter estimation in ground ROI
- Hybrid severity scoring for better large-pile assessment
"""

import cv2
import numpy as np
import sys
from pathlib import Path
from ultralytics import YOLO
import warnings
warnings.filterwarnings('ignore')

class PureTrashEnsemble:
    
    def __init__(self):
        self.models = {}
        self.model_info = {}
        # Max size allowed for any single box (40% of image - allows giant trash piles)
        self.MAX_BOX_AREA_RATIO = 0.40 
        # Only lower region is used for scene litter estimate (ignore sky/buildings).
        self.GROUND_ROI_START = 0.42
        self._download_and_load_models()
    
    def _download_and_load_models(self):
        local_weights = Path(__file__).resolve().parent / 'yolov8n.pt'
        configs = [
            {
                'name': 'yolov8n_coco',
                # Live model download URL commented out for offline execution:
                # 'url': 'https://github.com/ultralytics/assets/releases/download/v8.2.0/yolov8n.pt',
                'path': str(local_weights if local_weights.exists() else Path('yolov8n.pt')),
                'color': (0, 165, 255),
                # Extended trash classes: backpack(24), handbag(26), suitcase(28), frisbee(33),
                # sports ball(37), bottle(39), wine glass(40), cup(41), fork(42), knife(43),
                # spoon(44), bowl(45), banana(46), apple(47), orange(48), broccoli(49), carrot(50),
                # hot dog(51), pizza(52), donut(53), cake(54), chair(56), couch(57), potted plant(58),
                # bed(59), dining table(60), toilet(61), tv(62), laptop(63), mouse(64), remote(65),
                # keyboard(66), microwave(67), oven(68), toaster(69), sink(70), refrigerator(71)
                'filter_classes': [24, 26, 28, 33, 37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 
                                 49, 50, 51, 52, 53, 54, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71]
            }
        ]

        for cfg in configs:
            print(f"Loading: {cfg['name']}")
            try:
                # Try to load directly first - ultralytics auto-downloads nano models
                model = YOLO(cfg['path'])
                self.models[cfg['name']] = model
                self.model_info[cfg['name']] = {
                    'classes': model.names,
                    'color': cfg['color'],
                    'filter_classes': cfg.get('filter_classes', None)
                }
                print(f"  Loaded: {cfg['name']}")
            except Exception as e:
                print(f"  Load failed: {e}")
                    
    def _run_inference(self, model_name, image, conf_threshold):
        model = self.models[model_name]
        info = self.model_info[model_name]
        img_area = image.shape[0] * image.shape[1]
        
        try:
            results = model.predict(image, classes=info.get('filter_classes', None), 
                                    conf=conf_threshold, verbose=False, imgsz=640)[0]
            
            if results.boxes is None or len(results.boxes) == 0: return []
                
            detections = []
            for box, conf, cls_id in zip(
                results.boxes.xyxy.cpu().numpy(),
                results.boxes.conf.cpu().numpy(),
                results.boxes.cls.cpu().numpy()
            ):
                width = box[2] - box[0]
                height = box[3] - box[1]
                box_area = width * height
                box_area_ratio = box_area / img_area
                
                # Reject massive ghost boxes (like whole walls)
                if box_area_ratio > self.MAX_BOX_AREA_RATIO: 
                    continue 
                    
                # Reject extreme aspect ratios (pillars, pipes)
                if height > 0 and width > 0:
                    aspect_ratio = max(width/height, height/width)
                    if aspect_ratio > 4.5: 
                        continue
                
                detections.append({
                    'box': box, 
                    'confidence': float(conf),
                    'class_id': int(cls_id),
                    'class_name': 'Trash', # Everything is Trash
                    'color': info['color'],
                    'area': box_area,
                    'source_model': model_name
                })
            return detections
        except Exception:
            return []

    def infer_image(self, image, conf_threshold=0.15, nms_iou=0.55):
        """Run inference on an in-memory image and return both visuals and API-ready payload."""
        if image is None:
            raise ValueError("Image is empty")
        if not self.models:
            raise ValueError("No models loaded")

        original_image = image.copy()

        print("\nProcessing environment scan...")
        
        # Apply Lighting Enhancement (CLAHE) to see into shadows
        lab = cv2.cvtColor(original_image, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        cl = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8)).apply(l)
        enhanced_image = cv2.cvtColor(cv2.merge((cl,a,b)), cv2.COLOR_LAB2BGR)
        
        raw_detections = []
        for model_name in self.models.keys():
            dets = self._run_inference(model_name, enhanced_image, conf_threshold)
            raw_detections.extend(dets)
            
        # Merge overlapping guesses directly (No human filtering needed!)
        final_detections = self._nms_merge(raw_detections, nms_iou)

        # Fallback for mixed garbage piles that do not map cleanly to COCO labels.
        # If model detections are missing, create proxy detections from scene blobs.
        if len(final_detections) == 0:
            proxy_detections = self._proxy_detections_from_scene(original_image)
            final_detections.extend(proxy_detections)

        # --- DETECTION COVERAGE CALCULATION ---
        img_h, img_w = original_image.shape[:2]
        total_pixels = img_h * img_w
        mask = np.zeros((img_h, img_w), dtype=np.uint8)
        
        for det in final_detections:
            x1, y1, x2, y2 = map(int, det['box'])
            cv2.rectangle(mask, (x1, y1), (x2, y2), 255, -1) 
            
        trash_pixels = cv2.countNonZero(mask)
        coverage_pct = (trash_pixels / total_pixels) * 100

        scene_litter_pct, hotspot_pct = self._estimate_scene_litter(original_image)
        hybrid_score = self._compute_hybrid_score(
            det_coverage_pct=coverage_pct,
            det_count=len(final_detections),
            scene_litter_pct=scene_litter_pct,
            hotspot_pct=hotspot_pct
        )

        severity, color = self._score_to_severity(hybrid_score)
            
        stats = {
            'count': len(final_detections),
            'coverage': coverage_pct,
            'scene_litter': scene_litter_pct,
            'hotspot': hotspot_pct,
            'hybrid_score': hybrid_score,
            'severity': severity,
            'color': color,
            'image_width': int(img_w),
            'image_height': int(img_h)
        }

        serialized_detections = []
        for det in final_detections:
            x1, y1, x2, y2 = [float(v) for v in det['box']]
            serialized_detections.append({
                'bbox_xyxy': [round(x1, 2), round(y1, 2), round(x2, 2), round(y2, 2)],
                'confidence': round(float(det['confidence']), 4),
                'class_id': int(det['class_id']),
                'label': det['class_name'],
                'source_model': det['source_model']
            })
        
        # Draw on the original un-enhanced image for the final output
        annotated = self._draw_results(original_image.copy(), final_detections, stats)
        payload = {
            'model': {
                'name': 'Hybrid Waste Detection Ensemble',
                'version': '14.1'
            },
            'stats': stats,
            'detections': serialized_detections
        }
        return annotated, payload

    def _proxy_detections_from_scene(self, image, max_boxes=6):
        """Create coarse proxy detections from scene clutter when YOLO returns none.

        This keeps detection-coverage meaningful for large mixed piles that are
        poorly represented by COCO object classes. Specifically tuned to detect
        garbage bags and dark waste piles that YOLO misses.
        """
        h, w = image.shape[:2]
        y0 = int(h * self.GROUND_ROI_START)
        roi = image[y0:, :]
        roi_h, roi_w = roi.shape[:2]
        roi_pixels = max(1, roi_h * roi_w)

        hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
        sat = hsv[:, :, 1]
        val = hsv[:, :, 2]

        gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
        blur = cv2.GaussianBlur(gray, (5, 5), 0)
        lap = cv2.Laplacian(blur, cv2.CV_32F, ksize=3)
        texture = cv2.convertScaleAbs(lap)

        sat_thr = np.percentile(sat, 50)
        tex_thr = np.percentile(texture, 50)

        sat_mask = sat > sat_thr
        tex_mask = texture > tex_thr
        bright_mask = val > 30

        green_mask = (
            (hsv[:, :, 0] >= 35) & (hsv[:, :, 0] <= 95) &
            (sat > 35) & (val > 35)
        )

        # NEW: Also detect dark objects (garbage bags, dark waste piles) with lower brightness threshold
        dark_object_mask = (val < 120) & (val > 10) & (sat > 15) & (~green_mask)

        candidate = ((sat_mask & tex_mask & bright_mask) | dark_object_mask) & (~green_mask)
        candidate = candidate.astype(np.uint8) * 255

        kernel = np.ones((3, 3), np.uint8)
        candidate = cv2.morphologyEx(candidate, cv2.MORPH_CLOSE, kernel, iterations=2)
        candidate = cv2.morphologyEx(candidate, cv2.MORPH_OPEN, kernel, iterations=1)

        num_labels, labels, cc_stats, _ = cv2.connectedComponentsWithStats(candidate, connectivity=8)
        min_blob_area = max(120, int(roi_pixels * 0.0025))

        proxies = []
        for i in range(1, num_labels):
            area = int(cc_stats[i, cv2.CC_STAT_AREA])
            if area < min_blob_area:
                continue

            x = int(cc_stats[i, cv2.CC_STAT_LEFT])
            y = int(cc_stats[i, cv2.CC_STAT_TOP]) + y0
            bw = int(cc_stats[i, cv2.CC_STAT_WIDTH])
            bh = int(cc_stats[i, cv2.CC_STAT_HEIGHT])

            x1 = max(0, x)
            y1 = max(0, y)
            x2 = min(w - 1, x + bw)
            y2 = min(h - 1, y + bh)

            box_area = float(max(1, (x2 - x1) * (y2 - y1)))
            confidence = min(0.55, 0.20 + (area / roi_pixels) * 4.0)

            proxies.append({
                'box': np.array([x1, y1, x2, y2], dtype=np.float32),
                'confidence': float(confidence),
                'class_id': -1,
                'class_name': 'TrashProxy',
                'color': (0, 200, 255),
                'area': box_area,
                'source_model': 'scene_proxy'
            })

        proxies.sort(key=lambda d: d['area'], reverse=True)
        return proxies[:max_boxes]

    def ensemble_detect(self, image_path, conf_threshold=0.15, nms_iou=0.55):
        """Backward-compatible file-path inference used by existing scripts."""
        original_image = cv2.imread(image_path)
        if original_image is None:
            raise ValueError("Cannot load image")

        annotated, payload = self.infer_image(original_image, conf_threshold, nms_iou)
        return annotated, payload['stats']

    def infer_from_path(self, image_path, conf_threshold=0.15, nms_iou=0.55):
        """Integration-friendly file-path inference that returns full payload."""
        original_image = cv2.imread(image_path)
        if original_image is None:
            raise ValueError("Cannot load image")
        return self.infer_image(original_image, conf_threshold, nms_iou)

    def _estimate_scene_litter(self, image):
        """Estimate litter coverage from scene texture/color in ground ROI.

        This compensates for detector misses on mixed garbage piles where
        object categories are not explicitly represented in COCO.
        Includes specific detection for dark garbage piles and black bags.
        """
        h, w = image.shape[:2]
        y0 = int(h * self.GROUND_ROI_START)
        roi = image[y0:, :]
        roi_h, roi_w = roi.shape[:2]
        roi_pixels = max(1, roi_h * roi_w)

        hsv = cv2.cvtColor(roi, cv2.COLOR_BGR2HSV)
        sat = hsv[:, :, 1]
        val = hsv[:, :, 2]

        gray = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
        blur = cv2.GaussianBlur(gray, (5, 5), 0)
        lap = cv2.Laplacian(blur, cv2.CV_32F, ksize=3)
        texture = cv2.convertScaleAbs(lap)

        sat_thr = np.percentile(sat, 55)
        tex_thr = np.percentile(texture, 55)

        sat_mask = sat > sat_thr
        tex_mask = texture > tex_thr
        bright_mask = val > 35

        # Exclude green vegetation to reduce false litter on trees/parks.
        green_mask = (
            (hsv[:, :, 0] >= 35) & (hsv[:, :, 0] <= 95) &
            (sat > 35) & (val > 35)
        )

        debris_core = sat_mask & tex_mask & bright_mask & (~green_mask)
        debris_color = (sat > 75) & bright_mask & (~green_mask)
        
        # NEW: Detect dark garbage piles and black bags (low brightness, but has local variance)
        # This captures garbage bags, dark waste piles that traditional detection misses
        dark_debris = (val < 100) & (val > 15) & (sat > 20) & (tex_mask) & (~green_mask)
        
        candidate = (debris_core | debris_color | dark_debris).astype(np.uint8) * 255

        kernel = np.ones((3, 3), np.uint8)
        candidate = cv2.morphologyEx(candidate, cv2.MORPH_CLOSE, kernel, iterations=2)
        candidate = cv2.morphologyEx(candidate, cv2.MORPH_OPEN, kernel, iterations=1)

        # Keep medium/large connected patches; remove tiny speckles.
        num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(candidate, connectivity=8)
        cleaned = np.zeros_like(candidate)
        min_blob_area = max(30, int(roi_pixels * 0.00008))
        largest_blob = 0
        for i in range(1, num_labels):
            area = stats[i, cv2.CC_STAT_AREA]
            if area >= min_blob_area:
                cleaned[labels == i] = 255
                if area > largest_blob:
                    largest_blob = area

        litter_pixels = cv2.countNonZero(cleaned)
        litter_pct = (litter_pixels / roi_pixels) * 100.0
        hotspot_pct = (largest_blob / roi_pixels) * 100.0
        return litter_pct, hotspot_pct

    def _compute_hybrid_score(self, det_coverage_pct, det_count, scene_litter_pct, hotspot_pct):
        """Blend model detections and scene evidence into a robust [0,1] score."""
        det_coverage_score = min(det_coverage_pct / 8.0, 1.0)
        scene_score = min(scene_litter_pct / 45.0, 1.0)
        density_score = min(det_count / 12.0, 1.0)
        hotspot_score = min(hotspot_pct / 25.0, 1.0)

        base = (0.45 * scene_score) + (0.20 * det_coverage_score) + (0.15 * density_score) + (0.20 * hotspot_score)

        # Escalate scenes containing one dominant pile/hotspot.
        if hotspot_pct > 18.0 and scene_litter_pct > 25.0:
            base += 0.08

        return min(base, 1.0)

    def _score_to_severity(self, score):
        if score < 0.12:
            return "CLEAN / LOW", (0, 255, 0)
        if score < 0.32:
            return "MODERATE", (0, 255, 255)
        if score < 0.58:
            return "HIGH", (0, 165, 255)
        return "SEVERE", (0, 0, 255)

    def _nms_merge(self, detections, iou_threshold):
        if not detections: return []
        detections = sorted(detections, key=lambda x: x['confidence'], reverse=True)
        keep = []
        while len(detections) > 0:
            current = detections[0]
            keep.append(current)
            remaining = []
            for det in detections[1:]:
                x_left, y_top = max(current['box'][0], det['box'][0]), max(current['box'][1], det['box'][1])
                x_right, y_bottom = min(current['box'][2], det['box'][2]), min(current['box'][3], det['box'][3])
                if x_right > x_left and y_bottom > y_top:
                    intersection = (x_right - x_left) * (y_bottom - y_top)
                    union = current['area'] + det['area'] - intersection
                    iou = intersection / (union + 1e-6)
                    if iou < iou_threshold:
                        remaining.append(det)
                else:
                    remaining.append(det)
            detections = remaining
        return keep

    def _draw_results(self, image, trash_detections, stats):
        h, w = image.shape[:2]
        
        for det in trash_detections:
            x1, y1, x2, y2 = map(int, det['box'])
            color = det['color']
            cv2.rectangle(image, (x1, y1), (x2, y2), color, 2)
            
            label = f"{det['class_name']} {det['confidence']:.2f}"
            (text_w, text_h), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.5, 1)
            cv2.rectangle(image, (x1, max(0, y1-text_h-6)), (x1+text_w, max(0, y1)), color, -1)
            cv2.putText(image, label, (x1, max(0, y1-3)), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 0), 1)
            
        panel_w = min(520, max(260, w - 40))
        panel_h = min(190, max(130, int(h * 0.45)))
        x1 = max(5, w - panel_w - 20)
        x2 = max(x1 + 10, w - 20)
        y1 = 20
        y2 = min(h - 5, y1 + panel_h)

        overlay = image.copy()
        cv2.rectangle(overlay, (x1, y1), (x2, y2), (0, 0, 0), -1)
        cv2.addWeighted(overlay, 0.7, image, 0.3, 0, image)

        text_x = x1 + 10
        usable_h = max(80, y2 - y1)
        fs_title = max(0.45, min(0.70, panel_w / 760.0))
        fs_body = max(0.40, min(0.62, panel_w / 840.0))
        fs_status = max(0.45, min(0.75, panel_w / 700.0))

        line1 = y1 + int(usable_h * 0.18)
        line2 = y1 + int(usable_h * 0.36)
        line3 = y1 + int(usable_h * 0.52)
        line4 = y1 + int(usable_h * 0.68)
        line5 = y1 + int(usable_h * 0.84)

        cv2.putText(image, "HYBRID CLEANLINESS", (text_x, line1), cv2.FONT_HERSHEY_SIMPLEX, fs_title, (255, 255, 255), 2)
        cv2.putText(image, f"Det Coverage: {stats['coverage']:.2f}%", (text_x, line2), cv2.FONT_HERSHEY_SIMPLEX, fs_body, (210, 210, 210), 1)
        cv2.putText(image, f"Scene Litter: {stats['scene_litter']:.2f}%", (text_x, line3), cv2.FONT_HERSHEY_SIMPLEX, fs_body, (210, 210, 210), 1)
        cv2.putText(image, f"Hotspot: {stats['hotspot']:.2f}%", (text_x, line4), cv2.FONT_HERSHEY_SIMPLEX, fs_body, (210, 210, 210), 1)
        cv2.putText(image, f"STATUS: {stats['severity']}", (text_x, line5), cv2.FONT_HERSHEY_SIMPLEX, fs_status, stats['color'], 2)
        
        return image

def main():
    print("=" * 70)
    print("SMART WASTE DETECTION ENSEMBLE (v14.0 - HYBRID SCORING)")
    print("Optimized for severe mixed-waste street scenes.")
    print("=" * 70)
    
    ensemble = PureTrashEnsemble()
    image_path = sys.argv[1] if len(sys.argv) > 1 else "indian_street.jpg"
    
    try:
        annotated, stats = ensemble.ensemble_detect(
            image_path,
            conf_threshold=0.15, # Great baseline for trash without worrying about humans
            nms_iou=0.60         
        )
        output_path = f"output_{Path(image_path).stem}.jpg"
        cv2.imwrite(output_path, annotated)
        print(f"\nOutput saved: {output_path}")
        print(
            "Stats -> "
            f"Detections: {stats['count']}, "
            f"Coverage: {stats['coverage']:.2f}%, "
            f"SceneLitter: {stats['scene_litter']:.2f}%, "
            f"Hotspot: {stats['hotspot']:.2f}%, "
            f"HybridScore: {stats['hybrid_score']:.2f}, "
            f"Status: {stats['severity']}"
        )
    except Exception as e:
        print(f"\nDetection failed: {e}")

if __name__ == "__main__":
    main()