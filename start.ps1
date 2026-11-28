Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "        CyberShield.Ai - Cybercrime Defense Platform        " -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Run database initialization and verification
Write-Host "`n[1/3] Initializing Database & Seed Archives..." -ForegroundColor Yellow
python -c "
from backend.database import engine, Base, SessionLocal
from backend.seed_data import seed_database
Base.metadata.create_all(bind=engine)
db = SessionLocal()
seed_database(db)
db.close()
print('[OK] CyberShield Database & Pre-seeded Cases Ready.')
"

# 2. Start Backend FastAPI Server
Write-Host "`n[2/3] Launching FastAPI Backend on http://127.0.0.1:8000 ..." -ForegroundColor Yellow
$backendProcess = Start-Process -FilePath "python" -ArgumentList "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload" -PassThru

# 3. Start Frontend Vite Dev Server
Write-Host "`n[3/3] Launching React Vite Frontend on http://localhost:5173 ..." -ForegroundColor Yellow
Set-Location frontend
pnpm.cmd dev --host

# Cleanup if stopped
if ($backendProcess) {
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
}
