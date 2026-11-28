import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.database import engine, Base, SessionLocal
from backend.routers import auth, cases, evidence, ai, analytics
from backend.routers.websocket_manager import manager
from backend.seed_data import seed_database

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create tables and seed default realistic dataset
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
        
    yield
    # Shutdown
    engine.dispose()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="CyberShield.Ai - Next-Generation Cybercrime Grievance & Law Enforcement Investigation Platform",
    lifespan=lifespan
)

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(cases.router, prefix=settings.API_V1_STR)
app.include_router(evidence.router, prefix=settings.API_V1_STR)
app.include_router(ai.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)

# Real-Time WebSocket Endpoints
@app.websocket("/ws/global")
async def websocket_global_endpoint(websocket: WebSocket):
    await manager.connect(websocket, case_id=None)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, case_id=None)

@app.websocket("/ws/cases/{case_id}")
async def websocket_case_endpoint(websocket: WebSocket, case_id: int):
    await manager.connect(websocket, case_id=case_id)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket, case_id=case_id)

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "status": "OPERATIONAL",
        "version": settings.VERSION,
        "docs_url": "/docs",
        "description": "Secure Cybercrime Investigation & AI Evidence Analysis Platform"
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "database": "connected",
        "encryption_vault": "active",
        "antivirus_heuristics": "online",
        "ai_agents": "ready"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
