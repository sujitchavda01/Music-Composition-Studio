"""
Surli - FastAPI Main Application
"""

import asyncio
import json
import os
import sys

# Ensure project root is in sys.path so 'backend' package is always resolvable
project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if project_root not in sys.path:
    sys.path.insert(0, project_root)

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.api.routes import router as api_router, MIDI_EXPORT_DIR

app = FastAPI(
    title="Surli AI Music Composition Studio",
    description="Backend API for Surli Studio",
    version="1.0.0"
)

# CORS configuration for local development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routes
app.include_router(api_router, prefix="/api")

# Static files for MIDI downloads
os.makedirs(MIDI_EXPORT_DIR, exist_ok=True)
app.mount("/static/midi", StaticFiles(directory=MIDI_EXPORT_DIR), name="midi_static")

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "Surli AI Backend", "project": "SURLI"}

@app.websocket("/ws/generate")
async def websocket_generation(websocket: WebSocket):
    """
    WebSocket endpoint that provides live step-by-step composition updates
    giving users rich DAW-like visual feedback during composition.
    """
    await websocket.accept()
    try:
        data = await websocket.receive_text()
        req_json = json.loads(data)

        # Broadcast progress updates
        stages = [
            ("seed_analysis", "Analyzing musical input contour & grid...", 15),
            ("markov_transitions", f"Computing {req_json.get('genre', 'genre')} Markov melodic transitions...", 45),
            ("harmonic_tension", "Harmonizing emotional tension curve across timeline...", 75),
            ("voice_leading", "Applying voice leading & consonant cadential closure...", 90),
            ("midi_render", "Rendering multi-track MIDI & audio synthesizer tracks...", 100),
        ]

        for stage_id, message, percent in stages:
            await websocket.send_json({
                "stage": stage_id,
                "message": message,
                "progress": percent
            })
            await asyncio.sleep(0.2)

        await websocket.send_json({
            "stage": "complete",
            "message": "Compositions ready!",
            "progress": 100
        })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.send_json({"stage": "error", "message": str(e), "progress": 0})
        except:
            pass

# Mount frontend production build if available
FRONTEND_DIST = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")
if os.path.exists(FRONTEND_DIST):
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend_static")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
