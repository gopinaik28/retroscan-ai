"""
RetroScan AI — FastAPI Backend
================================
This is the main server file. It handles all HTTP requests from the frontend.

Think of this as the "control centre" that:
1. Receives road videos
2. Tells the analyzer to process them
3. Returns visibility scores, predictions, and cost estimates
4. Generates PDF reports for NHAI officers

To run: uvicorn main:app --reload --port 8000

RetroScan AI — Production Scalability Notes
============================================
Current: Single-server FastAPI + file-based history (hackathon prototype)

Production deployment path:
- Database: PostgreSQL for multi-user road analysis history
- Auth: Role-based access (Regional Engineer, State Head, National Dashboard)
- Cloud: Deployable on NHAI's existing NIC cloud infrastructure
- API Gateway: Rate-limited REST API serving web dashboard + mobile app + bulk pipeline
- Storage: S3-compatible object storage for video uploads and annotated frames
- Queue: Celery + Redis for async video processing at scale
- Monitoring: Prometheus + Grafana for system health tracking

The API-first architecture means the same backend serves:
1. Web dashboard (current React frontend)
2. Mobile app (future React Native / Flutter)
3. Bulk processing CLI (batch analyze 100 road segments overnight)
4. Integration API (plug into NHAI's existing maintenance management system)
"""

import uuid
import json
from pathlib import Path
from typing import Any, Dict

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Any, Dict

from analyzer import analyze_video, save_annotated_frames
from predictor import predict_degradation
from cost_estimator import estimate_cost
from report_generator import generate_pdf_report
from validation import VALIDATION_DATA

# ──────────────────────────────────────────────────
# App setup
# ──────────────────────────────────────────────────

app = FastAPI(
    title="RetroScan AI",
    description="Road safety retroreflectivity analysis for NHAI",
    version="1.0.0",
)

# Allow the React frontend (running on port 3000) to call this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Folder where uploaded videos and extracted frames are stored
UPLOAD_DIR = Path("uploads")
FRAMES_DIR = Path("frames")
REPORTS_DIR = Path("reports")
HISTORY_FILE = Path("history.json")

for d in [UPLOAD_DIR, FRAMES_DIR, REPORTS_DIR]:
    d.mkdir(exist_ok=True)

# In-memory job store (in production this would be a database)
# Stores analysis results keyed by job_id
job_store: dict = {}


# ── History helpers ──────────────────────────────────
def _load_history() -> list:
    if HISTORY_FILE.exists():
        try:
            with open(HISTORY_FILE) as f:
                return json.load(f)
        except Exception:
            return []
    return []

def _append_history(record: dict) -> None:
    history = _load_history()
    history.insert(0, record)          # newest first
    with open(HISTORY_FILE, "w") as f:
        json.dump(history[:200], f)    # keep max 200 records


# ──────────────────────────────────────────────────
# Request / Response models
# ──────────────────────────────────────────────────

class PredictRequest(BaseModel):
    current_score: float         # The lane visibility score right now (0–100)
    traffic_volume: str          # "low", "medium", or "high"
    weather: str                 # "day", "night", "rain", or "fog"
    age_months: int              # How old the current road marking is

class CostRequest(BaseModel):
    road_length_km: float        # Length of the road stretch in kilometres
    cost_per_sqm: float          # User-entered cost — always required, no default
    marking_width_m: float = 0.1 # Width of the lane marking (default 0.1m)

class ReportRequest(BaseModel):
    road_name: str
    km_start: str
    km_end: str
    weather: str
    traffic: str
    age_months: int
    lane_visibility: float
    sign_visibility: float
    stud_visibility: float
    prediction_months: int
    area: float
    total_cost: float
    priority: str
    road_length_km: float           # Used in the cost breakdown table
    cost_per_sqm: float             # User-entered value — must NOT be hardcoded
    frames_analyzed: int = 120
    features_detected: int = 87
    analysis_date: str = ""
    ml_model: str = ""
    scoring_method: str = ""


# ──────────────────────────────────────────────────
# Endpoints
# ──────────────────────────────────────────────────

@app.get("/")
def root():
    """Quick health check — confirms the server is running."""
    return {"status": "ok", "app": "RetroScan AI", "version": "1.0.0"}


@app.post("/upload-video")
async def upload_video(video: UploadFile = File(...)):
    """
    Step 1 — Receive a road video from the user.

    The frontend sends the MP4 file here. We save it to disk and
    return a job_id so the frontend can check on progress.
    """
    # Validate that the file is actually a video
    if not video.content_type or not video.content_type.startswith("video/"):
        raise HTTPException(status_code=400, detail="File must be a video (MP4, MOV, AVI, MKV)")

    # Create a unique ID for this analysis job
    job_id = str(uuid.uuid4())[:8]

    # Save the video file to disk
    video_path = UPLOAD_DIR / f"{job_id}_{video.filename}"
    with open(video_path, "wb") as f:
        content = await video.read()
        f.write(content)

    # Store the job info so we can retrieve it later
    job_store[job_id] = {
        "status": "uploaded",
        "video_path": str(video_path),
        "results": None,
    }

    return {"job_id": job_id, "status": "uploaded", "filename": video.filename}


@app.get("/analyze/{job_id}")
def analyze(job_id: str):
    """
    Step 2 — Extract video frames and calculate visibility scores.

    This is where the real work happens. We:
    1. Pull frames from the video at 1 frame per second
    2. Run brightness analysis on each frame to detect road markings
    3. Calculate visibility percentages for lanes, signs, and studs
    """
    if job_id not in job_store:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found")

    job = job_store[job_id]
    video_path = job["video_path"]

    # Run the analysis (this calls analyzer.py)
    frames_dir = FRAMES_DIR / job_id
    frames_dir.mkdir(exist_ok=True)

    try:
        results = analyze_video(video_path, str(frames_dir))
        # Save annotated frames (non-blocking — failure doesn't break analysis)
        try:
            from pathlib import Path as _P
            raw_frames = sorted(_P(str(frames_dir)).glob("frame_*.jpg"), key=lambda p: p.name)
            save_annotated_frames([str(p) for p in raw_frames], str(frames_dir))
        except Exception:
            pass
        job_store[job_id]["results"] = results
        job_store[job_id]["status"] = "analyzed"
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


@app.post("/predict")
def predict(req: PredictRequest):
    """
    Step 3 — Predict how the road marking will degrade over the next 6 months.

    Inputs: current visibility score, traffic volume, weather, marking age.
    Output: predicted scores for each of the next 6 months.
    """
    predictions = predict_degradation(
        current_score=req.current_score,
        traffic_volume=req.traffic_volume,
        weather=req.weather,
        age_months=req.age_months,
    )
    return predictions


@app.post("/estimate-cost")
def cost(req: CostRequest):
    """
    Step 4 — Calculate how much it will cost to repaint this road stretch.

    Formula: area (sq.m) = road_length × 1000 × marking_width
             total cost (₹) = area × cost_per_sq.m
    """
    result = estimate_cost(
        road_length_km=req.road_length_km,
        marking_width_m=req.marking_width_m,
        cost_per_sqm=req.cost_per_sqm,
    )
    return result


@app.post("/generate-report")
def generate_report(req: ReportRequest):
    """
    Step 5 — Generate a PDF report for download.

    This creates a professional report that an NHAI officer can
    print and attach to a maintenance work order.
    """
    report_path = REPORTS_DIR / f"RetroScan_{req.road_name.replace(' ', '_')}_{req.km_start}_{req.km_end}.pdf"

    try:
        generate_pdf_report(
            report_data=req.dict(),
            output_path=str(report_path),
        )
        return FileResponse(
            path=str(report_path),
            media_type="application/pdf",
            filename=report_path.name,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Report generation failed: {str(e)}")


@app.post("/reannotate/{job_id}")
def reannotate(job_id: str):
    """Re-run annotation on already-extracted frames (useful after tuning)."""
    frames_path = FRAMES_DIR / job_id
    if not frames_path.exists():
        raise HTTPException(status_code=404, detail="No frames for this job")
    # Delete old annotated files
    for f in frames_path.glob("ann_*.jpg"):
        f.unlink()
    raw = sorted(frames_path.glob("frame_*.jpg"), key=lambda p: p.name)
    save_annotated_frames([str(p) for p in raw], str(frames_path))
    return {"status": "ok", "annotated": len(list(frames_path.glob("ann_*.jpg")))}


@app.get("/frames/{job_id}")
def list_frames(job_id: str):
    """Return URLs for annotated (or raw) frames for the frame gallery."""
    frames_path = FRAMES_DIR / job_id
    if not frames_path.exists():
        return {"frames": []}
    # Prefer annotated frames; fall back to raw if annotation hasn't run yet
    ann = sorted(frames_path.glob("ann_frame_*.jpg"), key=lambda p: p.name)
    if ann:
        return {"frames": [f"/api/frame/{job_id}/{p.name}" for p in ann]}
    raw = sorted(frames_path.glob("frame_*.jpg"), key=lambda p: p.name)
    return {"frames": [f"/api/frame/{job_id}/{p.name}" for p in raw[:6]]}


@app.get("/frame/{job_id}/{filename}")
def get_frame(job_id: str, filename: str):
    """Serve a single frame image file."""
    frame_path = FRAMES_DIR / job_id / filename
    if not frame_path.exists():
        raise HTTPException(status_code=404, detail="Frame not found")
    return FileResponse(str(frame_path), media_type="image/jpeg")


@app.get("/history")
def get_history():
    """Return all previously analyzed road segments, newest first."""
    return _load_history()


@app.post("/history")
def save_history(record: Dict[str, Any]):
    """Save one completed analysis result to the persistent history file."""
    _append_history(record)
    return {"status": "saved"}


@app.get("/validation")
def get_validation():
    """Return the ground-truth validation dataset mappings."""
    return VALIDATION_DATA


@app.get("/model-info")
def get_model_info():
    """Return details about the currently active machine learning model."""
    from ml_classifier import ML_AVAILABLE
    if ML_AVAILABLE:
        return {
            "model_name": "OpenAI CLIP ViT-B/32",
            "type": "Zero-shot Vision-Language Model",
            "scoring_method": "Ensemble (0.4 OpenCV + 0.6 CLIP)",
            "status": "Ready",
            "description": "Zero-shot text-to-image classification matching frame extractions against specific road decay semantic prompts."
        }
    else:
        return {
            "model_name": "OpenAI CLIP ViT-B/32 (Failed to Load)",
            "type": "Zero-shot Vision-Language Model",
            "scoring_method": "OpenCV Vision Heuristic Fallback",
            "status": "Unavailable",
            "description": "ML dependencies failed to initialize. Falling back gracefully to OpenCV brightness/edge detection heuristics."
        }


@app.get("/capabilities")
def get_capabilities():
    """Return system capabilities including drone support and ML models."""
    return {
        "capture_methods": ["vehicle_mounted_dashcam", "drone_camera", "handheld_phone"],
        "supported_formats": ["MP4", "MOV", "AVI", "MKV"],
        "supported_conditions": ["day", "night", "dry", "wet", "foggy", "streetlight", "no_streetlight"],
        "ai_models": ["CLIP ViT-B/32 (zero-shot)", "OpenCV 4 (rule-based)"],
        "scoring_method": "ensemble",
        "standards": ["IRC:35-2015", "IRC:67"],
        "offline_capable": True
    }


@app.get("/sample-data")
def get_sample_data():
    """Return the 3 pre-computed demo scenarios for the hackathon demo."""
    sample_path = Path("../sample_data/results/scenarios.json")
    if sample_path.exists():
        with open(sample_path) as f:
            return json.load(f)
    return []
