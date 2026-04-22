# 🛣️ RetroScan AI — Intelligent Road Safety Assessment

> AI-powered retroreflectivity measurement for NHAI highways using vehicle-mounted camera footage

**Built for NHAI 6th Innovation Hackathon 2026** | Track: Road Safety & Infrastructure Monitoring

---

## 🎯 Problem
Every year, NHAI spends thousands of crores repainting markings and signs across 1.46 lakh km of highways. Manual inspection is slow, inherently subjective, and exposes workers to fast-moving traffic. Roads often deteriorate past safe visibility thresholds without authorities knowing until formal complaints are filed.

## 💡 Solution
RetroScan AI democratizes and expedites this process. Just upload standard dashcam footage. Within seconds, our AI framework analyzes retroreflectivity indices, generates degradation forecasts over the next 6 months, and projects maintenance costs aligned perfectly to standard NHAI rates. Download the PDF report and attach it directly to maintenance dockets.

## 🖥️ Screenshots

<div align="center">
  <img src="assets/Dashboard.png" alt="RetroScan AI Dashboard Overview" width="800"/>
  <br/><br/>
  <img src="assets/Frames.png" alt="Annotated ML Frames & Forecasts" width="800"/>
  <br/><br/>
  <img src="assets/cost.png" alt="Maintenance Cost Estimate" width="800"/>
  <br/><br/>
  <img src="assets/Validations.png" alt="Standards Validation" width="800"/>
  <br/><br/>
  <img src="assets/Conditions.png" alt="Conditions Coverage" width="800"/>
</div>

## 🤖 AI/ML Pipeline
- **CLIP ViT-B/32** zero-shot classification for road condition assessment
- **OpenCV 4** rule-based detection (HSV color filtering, Canny edge detection, connected components)
- **Ensemble scoring** combining ML classification with computer vision heuristics
- **Linear degradation model** calibrated against highway research literature

## 📊 What It Measures
- Lane marking visibility (white and yellow paint retroreflectivity)
- Road sign visibility (retroreflective sheeting condition)
- Road stud visibility (cat's eye reflector brightness)
- 6-month degradation forecast
- Maintenance cost estimation using NHAI standard rates

## 🏗️ Architecture
```
Dashcam Video ──> OpenCV Frame Extraction ──> Ensemble AI Scoring 
                                                 │ (OpenCV Heuristics + CLIP ViT-b/32)
                                                 ▼
Cost & Area Estimation <── Linear Degradation Predictive Model
      │
      ▼
React Dashboard & PDF Report Generation
```

## 📋 Standards Compliance
- IRC:35-2015 (Road Markings)
- IRC:67 (Road Signs)
- Unsafe threshold calibrated to maintenance minimum (80 mcd/lux/m²)

## 🌦️ Supported Conditions
Day | Night | Dry | Wet | Foggy | With/Without Streetlight | Vehicle-mounted | Drone-compatible

## 🚀 Quick Start
**Backend (Python):**
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt transformers torch Pillow
uvicorn main:app --reload --port 8000
```
**Frontend (React/Vite):**
```bash
cd frontend
npm install --legacy-peer-deps
npm run dev
# Opens at http://localhost:3000
```

## 📁 Project Structure
```
retroscan-ai/
├── frontend/          (React 18 + Vite + Tailwind + Framer Motion)
│   └── src/components/(Dashboards, MapView, Metric Analytics)
└── backend/           (FastAPI REST framework)
    ├── ml_classifier.py     (OpenAI CLIP Zero-shot classification)
    ├── analyzer.py          (OpenCV Ensemble + Model integration)
    ├── predictor.py         (Decay algorithms)
    ├── cost_estimator.py    (NHAI Budget logic)
    ├── validation.py        (IRC standard mapping)
    └── report_generator.py  (PDF Output)
```

## 🛤️ Deployment Roadmap
Phase 1 (Now) → Phase 2 (3 months) → Phase 3 (6 months) → Phase 4 (12 months)
*Prototype Phase → Sensor Calibration → Fine-tuned specific YOLOv8 Model → National Fleet Integration*

## 👥 Team
[Placeholder for team details]

## 📄 License
Built for NHAI 6th Innovation Hackathon 2026.
