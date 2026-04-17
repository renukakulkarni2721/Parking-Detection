# 🅿️ ParkSense AI — Smart Parking Detection System

> AI-powered parking lot analysis using **YOLOv8** + **OpenCV** + **FastAPI** + **Next.js**

![ParkSense Architecture](https://via.placeholder.com/900x400/0d1117/00e87a?text=ParkSense+AI+Architecture)

---

## 🎯 What It Does

Upload a photo or video of any parking lot and ParkSense AI will:

| Feature | Detail |
|---|---|
| 🚗 **Vehicle Detection** | YOLOv8 detects cars, motorcycles, trucks, and buses |
| 🟢 **Empty Space Identification** | Connected-component analysis on the occupancy grid |
| 🌡️ **Heatmap Overlay** | Green = empty · Yellow = partial · Red = occupied |
| 📐 **Capacity Estimation** | Geometric reasoning → how many cars & scooters fit |
| 📹 **Video Support** | Frame sampling + aggregation for stable results |
| 📊 **Dashboard** | Live stats: counts, occupancy %, timeline chart |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         ParkSense AI Stack                          │
├──────────────────┬──────────────────────┬───────────────────────────┤
│  Next.js 14      │   FastAPI (Python)   │    AI / CV Layer          │
│  Tailwind CSS    │   Uvicorn server     │    YOLOv8 (ultralytics)   │
│  Framer Motion   │   Background tasks   │    OpenCV image proc      │
│  Recharts        │   Static file serve  │    NumPy geometry         │
│  react-dropzone  │   CORS middleware    │    Heatmap generation     │
└──────────────────┴──────────────────────┴───────────────────────────┘
```

### Request Flow

```
User Upload → /upload → Background Task → ParkingDetector (YOLO)
                                        → SpaceEstimator (geometry)
                                        → HeatmapGenerator (OpenCV)
                                        → Save outputs to disk
Poll /analyze/{job_id} → Return JSON + base64 images → UI renders
```

---

## 🚀 Quick Start

### Option A — Docker Compose (Recommended)

```bash
git clone https://github.com/your-org/parksense-ai
cd parksense-ai
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- Swagger Docs: http://localhost:8000/docs

> **Note:** First run downloads ~6 MB of YOLOv8 weights automatically.

---

### Option B — Manual Setup

#### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start server
uvicorn main:app --reload --port 8000
```

The server will download YOLOv8 nano weights (`yolov8n.pt`, ~6 MB) on first startup.

#### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Open http://localhost:3000

---

## 📁 Project Structure

```
parksense-ai/
├── backend/
│   ├── main.py                 # FastAPI app, endpoints, lifespan
│   ├── models/
│   │   ├── detector.py         # YOLOv8 vehicle detector wrapper
│   │   └── space_estimator.py  # Geometric capacity estimation
│   ├── utils/
│   │   ├── image_processor.py  # Single-frame pipeline
│   │   ├── video_processor.py  # Frame-sampling video pipeline
│   │   └── heatmap.py          # OpenCV heatmap generator
│   ├── routers/
│   │   └── results.py          # Historical results endpoints
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Main dashboard page
│   │   │   ├── layout.tsx      # Root layout + fonts
│   │   │   └── globals.css     # Base styles + CSS utilities
│   │   ├── components/
│   │   │   ├── Header.tsx
│   │   │   ├── UploadZone.tsx  # Drag & drop upload
│   │   │   ├── ProcessingIndicator.tsx
│   │   │   ├── ResultsPanel.tsx # Image viewer + toggle
│   │   │   ├── StatsCards.tsx  # Metric cards
│   │   │   └── OccupancyChart.tsx # Timeline recharts
│   │   ├── lib/
│   │   │   ├── api.ts          # Typed API client
│   │   │   └── utils.ts        # cn() helper
│   │   └── types/
│   │       └── api.ts          # TypeScript interfaces
│   ├── package.json
│   ├── tailwind.config.js
│   └── Dockerfile
└── docker-compose.yml
```

---

## 🔌 API Reference

### POST `/upload`
Upload an image or video.

```json
// Response
{ "job_id": "uuid", "status": "queued", "media_type": "image" }
```

### GET `/analyze/{job_id}`
Poll job status and retrieve results.

```json
// Response (completed)
{
  "job_id": "...",
  "status": "completed",
  "progress": 100,
  "result": {
    "vehicles": { "cars": 12, "bikes": 3, "total": 15 },
    "empty_spaces": 4,
    "occupancy_ratio": 0.65,
    "estimated_capacity": { "cars": 8, "scooters": 42 },
    "annotated_media_url": "/outputs/annotated/uuid_annotated.jpg",
    "heatmap_url": "/outputs/heatmaps/uuid_heatmap.jpg",
    "annotated_b64": "...",
    "heatmap_b64": "..."
  }
}
```

### GET `/health`
Health check.

---

## ⚙️ Configuration

| Variable | Default | Description |
|---|---|---|
| `YOLO_MODEL_SIZE` | `n` | `n/s/m/l/x` — larger = more accurate but slower |
| `CONF_THRESHOLD` | `0.35` | Detection confidence threshold |
| `FRAME_INTERVAL` | `1.0` | Seconds between video frames analysed |
| `MAX_FILE_SIZE` | `100 MB` | Upload size limit |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend URL for frontend |

---

## 🧠 Space Estimation Logic

1. **Calibration** — Median car bounding box area → pixels per m²
2. **Occupancy Grid** — Boolean H×W mask from dilated bounding boxes
3. **Free Regions** — Connected-component analysis (8-connectivity) with morphological opening to remove noise
4. **Perspective Scaling** — Regions near the top of the frame (farther away) are scaled up to account for foreshortening
5. **Packing Estimate** — `real_area_m² × packing_efficiency / vehicle_size_m²`

| Vehicle | Real Size | Packing Efficiency |
|---|---|---|
| Car | 4.8m × 2.0m = 9.6 m² | 70% |
| Scooter | 1.8m × 0.8m = 1.44 m² | 80% |

---

## 🚀 Production Deployment Tips

- **GPU**: Install `torch` with CUDA and set `device='cuda'` in `ParkingDetector` for 10-50× speedup
- **Model size**: Use `yolov8s` or `yolov8m` for better accuracy on complex lots
- **Workers**: Use Gunicorn + Uvicorn workers for multi-core CPU inference
- **Storage**: Replace in-memory job store with Redis; move outputs to S3/GCS
- **Auth**: Add API key middleware for production access control

---

## 📄 License

MIT — Free for commercial and personal use.
