"""
RetroScan AI — Video Analyzer
================================
This module does the actual computer vision work.

It takes a road video, pulls out one frame per second,
and measures how bright (visible) the road markings are.

Brighter markings = better retroreflectivity = safer road.

If YOLOv8 is available, we use it for precise feature detection.
If not, we fall back to OpenCV brightness analysis — same output format.
"""

import cv2
import numpy as np
from pathlib import Path
from typing import Optional

from ml_classifier import classify_frame


# ──────────────────────────────────────────────────
# YOLOv8 setup (optional — falls back gracefully)
# ──────────────────────────────────────────────────

_yolo_model = None

def _load_yolo():
    """Try to load YOLOv8. If it's not installed, return None."""
    global _yolo_model
    if _yolo_model is not None:
        return _yolo_model
    try:
        from ultralytics import YOLO
        # Use the small model — fast enough for demo, accurate enough for highway features
        _yolo_model = YOLO("yolov8n.pt")
        return _yolo_model
    except ImportError:
        return None
    except Exception:
        return None


# ──────────────────────────────────────────────────
# Frame extraction
# ──────────────────────────────────────────────────

def extract_frames(video_path: str, output_dir: str, fps: int = 1) -> list[str]:
    """
    Pull one frame per second from the road video.

    Why 1 fps? For a 2 km road driven at 60 km/h, the video is ~2 minutes.
    At 1 fps that gives us 120 representative frames — enough to be accurate,
    fast enough to process in real time.

    Returns: list of file paths to saved frames
    """
    cap = cv2.VideoCapture(video_path)

    if not cap.isOpened():
        raise ValueError(f"Cannot open video file: {video_path}")

    # Work out the frame interval (e.g., at 30 fps video → take every 30th frame)
    video_fps = cap.get(cv2.CAP_PROP_FPS) or 30
    frame_interval = max(1, int(video_fps / fps))


    frame_paths = []
    frame_count = 0
    saved_count = 0

    output_path = Path(output_dir)
    output_path.mkdir(parents=True, exist_ok=True)

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        # Save this frame if it's at the right interval
        if frame_count % frame_interval == 0:
            frame_file = str(output_path / f"frame_{saved_count:04d}.jpg")
            cv2.imwrite(frame_file, frame)
            frame_paths.append(frame_file)
            saved_count += 1

        frame_count += 1

        # Safety cap — 30 frames is more than enough for accurate scoring
        if saved_count >= 30:
            break

    cap.release()
    return frame_paths


# ──────────────────────────────────────────────────
# Visibility scoring (per frame)
# ──────────────────────────────────────────────────

def score_lane_visibility(frame: np.ndarray) -> float:
    """
    Check how visible the lane markings are in this frame.

    Method:
    1. Convert to grayscale
    2. Focus on the bottom half of the frame (where road markings are)
    3. Use Canny edge detection to find the markings
    4. Measure the brightness of detected marking regions

    Returns: a score from 0 to 100
    """
    height, width = frame.shape[:2]

    # Focus on lower 60% of the frame — that's where the road is
    road_region = frame[int(height * 0.4):, :]

    # Convert to grayscale — we're measuring brightness, not color
    gray = cv2.cvtColor(road_region, cv2.COLOR_BGR2GRAY)

    # Apply Gaussian blur to reduce noise from road texture
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Canny edge detection finds the bright edges (lane markings)
    edges = cv2.Canny(blurred, threshold1=50, threshold2=150)

    # Dilate edges slightly to capture the full marking width
    kernel = np.ones((3, 3), np.uint8)
    dilated = cv2.dilate(edges, kernel, iterations=1)

    # Mask the original frame to only look at marking regions
    marking_pixels = gray[dilated > 0]

    if len(marking_pixels) == 0:
        return 20.0  # If no edges found, assume very low visibility

    # Average brightness of the marking pixels (0–255)
    avg_brightness = float(np.mean(marking_pixels))

    # Normalize to 0–100 score (255 → 100, 0 → 0)
    raw_score = (avg_brightness / 255.0) * 100

    # Apply a slight boost for night conditions where anything visible matters more
    return min(100.0, raw_score)


def score_sign_visibility(frame: np.ndarray) -> float:
    """
    Check how visible road signs are in this frame.

    Road signs are typically in the upper portion of the frame.
    We look for bright rectangular regions with high contrast.

    Returns: a score from 0 to 100
    """
    height, width = frame.shape[:2]

    # Road signs appear in the upper-middle area of the frame
    sign_region = frame[:int(height * 0.6), int(width * 0.2):int(width * 0.8)]

    gray = cv2.cvtColor(sign_region, cv2.COLOR_BGR2GRAY)

    # Signs should have very high local contrast (bright face, dark background)
    # CLAHE normalizes the histogram to find low-contrast signs in dark conditions
    clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(gray)

    # Threshold to find bright regions (potential signs)
    _, binary = cv2.threshold(enhanced, 200, 255, cv2.THRESH_BINARY)

    # Calculate what percentage of the region is "sign bright"
    bright_percentage = float(np.sum(binary > 0)) / binary.size

    # Translate to a visibility score
    # 5%+ bright regions usually means a sign is visible
    score = min(100.0, bright_percentage * 1200)

    return max(15.0, score)  # Minimum floor — if we can see anything, it's not zero


def score_stud_visibility(frame: np.ndarray) -> float:
    """
    Check how visible road studs (cat's eyes) are in this frame.

    Road studs appear as small, very bright point reflections on the road surface.
    They're especially visible when headlights hit them directly.

    Returns: a score from 0 to 100
    """
    height, width = frame.shape[:2]

    # Studs appear right in the middle of the road surface (center-bottom)
    stud_region = frame[int(height * 0.55):int(height * 0.85), int(width * 0.35):int(width * 0.65)]

    gray = cv2.cvtColor(stud_region, cv2.COLOR_BGR2GRAY)

    # Studs are point sources of very bright light — use a high threshold
    _, binary = cv2.threshold(gray, 220, 255, cv2.THRESH_BINARY)

    # Count the bright spots (should be small circles, not large blobs)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(binary)

    # Count components that look like road studs (small, roughly circular bright spots)
    stud_count = 0
    for i in range(1, num_labels):  # Skip background (label 0)
        area = stats[i, cv2.CC_STAT_AREA]
        w = stats[i, cv2.CC_STAT_WIDTH]
        h = stats[i, cv2.CC_STAT_HEIGHT]
        # Road stud should be small (5–200 px area) and roughly square
        if 5 <= area <= 200 and 0.4 <= (w / max(h, 1)) <= 2.5:
            stud_count += 1

    # 6+ studs visible in a frame → great visibility
    score = min(100.0, stud_count * 16.0)
    return max(10.0, score)


# ──────────────────────────────────────────────────
# YOLOv8 detection (used when model is available)
# ──────────────────────────────────────────────────

def score_with_yolo(frame: np.ndarray) -> dict:
    """
    Use YOLOv8 to detect road features and estimate their visibility.

    YOLOv8 gives us bounding boxes around detected objects.
    We then measure brightness inside those boxes for the visibility score.
    """
    model = _load_yolo()
    if model is None:
        return None

    results = model(frame, verbose=False, conf=0.3)

    lane_scores = []
    sign_scores = []

    for result in results:
        for box in result.boxes:
            cls = int(box.cls[0])
            x1, y1, x2, y2 = map(int, box.xyxy[0])

            # Crop the detected region
            roi = frame[y1:y2, x1:x2]
            if roi.size == 0:
                continue

            gray_roi = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
            brightness = float(np.mean(gray_roi)) / 255.0 * 100

            # COCO class IDs for traffic-related objects:
            # 9 = traffic light, 11 = stop sign, 12 = parking meter
            # Note: YOLOv8 doesn't have a "road marking" class by default.
            # In a full production system, we would fine-tune on NHAI data.
            if cls in [9, 11, 12]:  # Sign-like objects
                sign_scores.append(brightness)
            elif cls in [0, 1, 2, 3, 5, 7]:  # Vehicle/person — helps judge overall scene
                pass
            else:
                lane_scores.append(brightness)

    return {
        "lane": float(np.mean(lane_scores)) if lane_scores else None,
        "sign": float(np.mean(sign_scores)) if sign_scores else None,
        "stud": None,  # Studs not in standard COCO — use brightness method
    }


# ──────────────────────────────────────────────────
# Annotated frame export
# ──────────────────────────────────────────────────

def save_annotated_frames(frame_paths: list, output_dir: str, max_frames: int = 6) -> list:
    """
    Draw detected features on evenly-spaced frames and save annotated copies.
    Uses HSV color-based detection so we find actual road paint, not random edges.
    """
    if not frame_paths:
        return []

    step = max(1, len(frame_paths) // max_frames)
    selected = frame_paths[::step][:max_frames]
    annotated_paths = []

    for frame_path in selected:
        frame = cv2.imread(frame_path)
        if frame is None:
            continue

        ann = frame.copy()
        h, w = frame.shape[:2]
        hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)

        # ── Lane markings: HSV color detection for WHITE and YELLOW paint ──
        # White paint: low saturation, high brightness
        white_mask  = cv2.inRange(hsv, (0,   0, 190), (180,  45, 255))
        # Yellow paint: hue 15–38, medium saturation, high brightness
        yellow_mask = cv2.inRange(hsv, (15,  60, 130), (38,  255, 255))
        lane_mask = cv2.bitwise_or(white_mask, yellow_mask)

        # Focus only on the road surface (lower 55%, center 80%)
        road_y = int(h * 0.45)
        road_x1, road_x2 = int(w * 0.10), int(w * 0.90)
        lane_mask[:road_y, :]    = 0
        lane_mask[:, :road_x1]  = 0
        lane_mask[:, road_x2:]  = 0

        # Clean up noise, then draw contours
        k = np.ones((3, 3), np.uint8)
        lane_mask = cv2.morphologyEx(lane_mask, cv2.MORPH_OPEN,  k, iterations=1)
        lane_mask = cv2.morphologyEx(lane_mask, cv2.MORPH_CLOSE, k, iterations=2)
        lane_cnts, _ = cv2.findContours(lane_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for cnt in lane_cnts:
            if cv2.contourArea(cnt) < 80:
                continue
            x, y, bw, bh = cv2.boundingRect(cnt)
            if bw < 12 and bh < 12:   # skip single pixel noise
                continue
            cv2.drawContours(ann, [cnt], -1, (0, 220, 220), 2)

        # ── Road signs: edge-based rect detection in the roadside band ──
        # Limit to middle height (avoid pure sky and pure road)
        sy1, sy2 = int(h * 0.18), int(h * 0.60)
        sx1, sx2 = int(w * 0.08), int(w * 0.92)
        sign_roi  = frame[sy1:sy2, sx1:sx2]
        gray_s    = cv2.cvtColor(sign_roi, cv2.COLOR_BGR2GRAY)
        # Canny finds sharp rectangle outlines of sign panels
        edges_s   = cv2.Canny(cv2.GaussianBlur(gray_s, (3, 3), 0), 60, 180)
        edges_s   = cv2.dilate(edges_s, np.ones((4, 4), np.uint8), iterations=2)
        scnts, _  = cv2.findContours(edges_s, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        rh, rw    = sign_roi.shape[:2]
        for cnt in scnts:
            area = cv2.contourArea(cnt)
            if area < 900:
                continue
            x, y, bw, bh = cv2.boundingRect(cnt)
            # Must be smaller than 35% of the ROI in each dimension
            if bw > rw * 0.35 or bh > rh * 0.40:
                continue
            # Must be at least 25×25 px
            if bw < 25 or bh < 25:
                continue
            # Aspect ratio — signs are roughly square or slightly wide
            aspect = bw / max(bh, 1)
            if aspect > 3.5 or aspect < 0.25:
                continue
            # Solidity — must be a fairly solid blob, not a scattered tree outline
            hull_area = cv2.contourArea(cv2.convexHull(cnt))
            if hull_area > 0 and area / hull_area < 0.40:
                continue
            xf, yf = x + sx1, y + sy1
            cv2.rectangle(ann, (xf, yf), (xf + bw, yf + bh), (0, 200, 0), 2)
            cv2.putText(ann, 'Sign', (xf, max(0, yf - 5)),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.40, (0, 200, 0), 1)

        # ── Road studs: bright point reflections on road centre ──
        uy1, uy2 = int(h * 0.55), int(h * 0.85)
        ux1, ux2 = int(w * 0.30), int(w * 0.70)
        stud_roi  = frame[uy1:uy2, ux1:ux2]
        gray_u    = cv2.cvtColor(stud_roi, cv2.COLOR_BGR2GRAY)
        _, stb    = cv2.threshold(gray_u, 220, 255, cv2.THRESH_BINARY)
        nl, _, stats, centroids = cv2.connectedComponentsWithStats(stb)
        for i in range(1, nl):
            a  = stats[i, cv2.CC_STAT_AREA]
            sw = stats[i, cv2.CC_STAT_WIDTH]
            sh = stats[i, cv2.CC_STAT_HEIGHT]
            if 5 <= a <= 200 and 0.4 <= (sw / max(sh, 1)) <= 2.5:
                cx = int(centroids[i][0]) + ux1
                cy = int(centroids[i][1]) + uy1
                cv2.circle(ann, (cx, cy), 9, (0, 140, 255), 2)
                cv2.putText(ann, 'Stud', (cx + 11, cy),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.32, (0, 140, 255), 1)

        # ── Legend ──
        cv2.rectangle(ann, (8, 8), (200, 78), (20, 20, 20), -1)
        cv2.rectangle(ann, (8, 8), (200, 78), (80, 80, 80), 1)
        cv2.putText(ann, 'RetroScan AI',  (14, 26), cv2.FONT_HERSHEY_SIMPLEX, 0.48, (80, 180, 232), 1)
        cv2.putText(ann, 'Lane (yellow)', (14, 43), cv2.FONT_HERSHEY_SIMPLEX, 0.34, (0, 220, 220), 1)
        cv2.putText(ann, 'Sign (green)',  (14, 57), cv2.FONT_HERSHEY_SIMPLEX, 0.34, (0, 200, 0), 1)
        cv2.putText(ann, 'Stud (orange)', (14, 71), cv2.FONT_HERSHEY_SIMPLEX, 0.34, (0, 140, 255), 1)

        out = str(Path(output_dir) / f"ann_{Path(frame_path).name}")
        cv2.imwrite(out, ann)
        annotated_paths.append(out)

    return annotated_paths


# ──────────────────────────────────────────────────
# Main analysis function
# ──────────────────────────────────────────────────

def analyze_video(video_path: str, frames_dir: str) -> dict:
    """
    Full analysis pipeline: extract frames → score each frame → return final scores.

    Returns a dictionary with:
    - lane_visibility: 0–100 score for lane markings
    - sign_visibility: 0–100 score for road signs
    - stud_visibility: 0–100 score for road studs
    - frames_analyzed: how many frames were processed
    - features_detected: estimated count of detected features
    """
    # Step 1: Extract frames from video (1 frame per second)
    frame_paths = extract_frames(video_path, frames_dir, fps=1)

    if not frame_paths:
        raise ValueError("Could not extract any frames from the video")

    lane_scores_cv = []
    sign_scores_cv = []
    stud_scores_cv = []
    
    lane_scores_ml = []
    sign_scores_ml = []
    stud_scores_ml = []

    # Step 2: Score each frame
    for frame_path in frame_paths:
        frame = cv2.imread(frame_path)
        if frame is None:
            continue

        # Try YOLO first, fall back to brightness analysis
        yolo_result = score_with_yolo(frame)

        if yolo_result:
            if yolo_result["lane"] is not None:
                lane_scores_cv.append(yolo_result["lane"])
            else:
                lane_scores_cv.append(score_lane_visibility(frame))

            if yolo_result["sign"] is not None:
                sign_scores_cv.append(yolo_result["sign"])
            else:
                sign_scores_cv.append(score_sign_visibility(frame))
        else:
            # Pure OpenCV brightness analysis (demo fallback)
            lane_scores_cv.append(score_lane_visibility(frame))
            sign_scores_cv.append(score_sign_visibility(frame))

        stud_scores_cv.append(score_stud_visibility(frame))
        
        # Try ML Classification (CLIP)
        ml_res = classify_frame(frame_path)
        if ml_res:
            lane_scores_ml.append(ml_res["lane_score"])
            sign_scores_ml.append(ml_res["sign_score"])
            stud_scores_ml.append(ml_res["stud_score"])

    # Step 3: Aggregate — use median to be robust against outlier frames
    def aggregate(scores: list) -> float:
        if not scores:
            return 50.0
        return round(float(np.median(scores)), 1)

    lane_cv_final = aggregate(lane_scores_cv)
    sign_cv_final = aggregate(sign_scores_cv)
    stud_cv_final = aggregate(stud_scores_cv)
    
    # Check if ML was successful
    if lane_scores_ml:
        lane_ml_final = aggregate(lane_scores_ml)
        sign_ml_final = aggregate(sign_scores_ml)
        stud_ml_final = aggregate(stud_scores_ml)
        
        # Ensemble Score = (0.4 x OpenCV) + (0.6 x ML)
        lane_final = round((0.4 * lane_cv_final) + (0.6 * lane_ml_final), 1)
        sign_final = round((0.4 * sign_cv_final) + (0.6 * sign_ml_final), 1)
        stud_final = round((0.4 * stud_cv_final) + (0.6 * stud_ml_final), 1)
        
        method = "ensemble (OpenCV + CLIP)"
        ml_model = "CLIP ViT-B/32 zero-shot"
    else:
        lane_final = lane_cv_final
        sign_final = sign_cv_final
        stud_final = stud_cv_final
        method = "YOLOv8" if _yolo_model else "OpenCV Brightness Analysis"
        ml_model = "Not Available"

    # Rough count of features detected
    features_detected = (
        sum(1 for s in lane_scores_cv if s > 30) +
        sum(1 for s in sign_scores_cv if s > 30) +
        sum(1 for s in stud_scores_cv if s > 30)
    )

    return {
        "lane_visibility": lane_final,
        "sign_visibility": sign_final,
        "stud_visibility": stud_final,
        "frames_analyzed": len(frame_paths),
        "features_detected": features_detected,
        "method": method,
        "ml_model": ml_model,
        "scoring_method": method,
    }
