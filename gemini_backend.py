"""
CyberShield.Ai — Standalone Gemini Backend (port 8085)
This is an optional STANDALONE server you can run separately alongside the main backend.
The main backend (port 8080) already has /api/ai/gemini-prompt integrated.

Usage:
    python gemini_backend.py

The frontend's api.js calls the MAIN backend at /api/ai/gemini-prompt (port 8080),
not this standalone server. Run this only if you want a separate Gemini microservice.
"""

import os
from typing import Optional
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

# Re-use the shared Gemini client
import sys
sys.path.insert(0, os.path.dirname(__file__))
from backend.gemini_client import call_gemini, is_configured, GEMINI_MODEL

# ─── FastAPI App ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="CyberShield Gemini AI Microservice",
    description=(
        "Standalone Gemini AI backend. "
        "The main CyberShield backend at port 8080 also exposes /api/ai/gemini-prompt. "
        "This service runs on port 8085 as an optional dedicated AI endpoint."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Schemas ──────────────────────────────────────────────────────────────────
class PromptRequest(BaseModel):
    prompt: str
    system_instruction: Optional[str] = (
        "You are CyberShield AI, an expert digital forensics and cybercrime investigation assistant "
        "specializing in Indian IT Act 2000, BNS 2023, threat intelligence, and evidence preservation."
    )
    temperature: Optional[float] = 0.6
    max_output_tokens: Optional[int] = 2048


class PromptResponse(BaseModel):
    status: str
    prompt: str
    response: str
    model: str
    tokens_used: Optional[int] = None


# ─── Endpoints ────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "service": "CyberShield Gemini AI Microservice",
        "status": "ONLINE",
        "model": GEMINI_MODEL,
        "gemini_active": is_configured(),
        "main_backend_endpoint": "http://127.0.0.1:8080/api/ai/gemini-prompt",
        "this_endpoint": "http://127.0.0.1:8085/api/gemini/generate",
    }


@app.get("/health")
def health():
    return {"status": "ok", "gemini_configured": is_configured()}


@app.post("/api/gemini/generate", response_model=PromptResponse)
async def generate_response(request: PromptRequest):
    """
    Receives a user prompt from the frontend, forwards it to Google Gemini,
    and returns the generated response back to the client interface.
    """
    user_prompt = request.prompt.strip()
    if not user_prompt:
        raise HTTPException(status_code=400, detail="Prompt text cannot be empty.")

    if not is_configured():
        fallback = (
            f"**CyberShield AI** received: *\"{user_prompt}\"*\n\n"
            f"⚡ Gemini AI is not yet activated. To enable:\n"
            f"1. Get a free key at https://aistudio.google.com/app/apikey\n"
            f"2. Set: `$env:GEMINI_API_KEY = \"AIzaSy...\"`\n"
            f"3. Restart the server.\n\n"
            f"Emergency Helpline: **1930**"
        )
        return PromptResponse(
            status="no_api_key",
            prompt=user_prompt,
            response=fallback,
            model=f"{GEMINI_MODEL}-fallback",
        )

    reply = call_gemini(
        prompt=user_prompt,
        system_instruction=request.system_instruction,
        temperature=request.temperature or 0.6,
        max_tokens=request.max_output_tokens or 2048,
    )

    if not reply:
        raise HTTPException(status_code=503, detail="Gemini model generation failed.")

    return PromptResponse(
        status="success",
        prompt=user_prompt,
        response=reply,
        model=GEMINI_MODEL,
    )


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8085))
    print(f"\n{'='*60}")
    print(f"  CyberShield Gemini Microservice")
    print(f"  URL: http://127.0.0.1:{port}")
    print(f"  Gemini AI: {'ACTIVE ✓' if is_configured() else 'FALLBACK MODE (set GEMINI_API_KEY)'}")
    print(f"{'='*60}\n")
    uvicorn.run("gemini_backend:app", host="127.0.0.1", port=port, reload=True)
