"""
CyberShield.Ai — Agentic AI Router
All endpoints now use real Google Gemini (gemini-1.5-flash) via the
centralized gemini_client module. Graceful fallback when no key is set.
"""

import json
import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from backend.database import get_db
from backend.models.models import Case, Evidence, User, CaseTimeline, FIRDraft
from backend.schemas import (
    CitizenChatRequest,
    CitizenChatResponse,
    FIRDraftOut,
    GeminiPromptRequest,
    GeminiPromptResponse,
)
from backend.security.auth import get_current_user, require_roles
from backend.agents.triage_agent import TriageAgent
from backend.agents.forensics_agent import ForensicsAgent
from backend.agents.investigator_agent import InvestigatorAgent
from backend.agents.citizen_bot import CitizenAssistantAgent
from backend.security.encryption import read_decrypted_file
from backend.routers.websocket_manager import manager
from backend.gemini_client import call_gemini, is_configured, GEMINI_MODEL

router = APIRouter(prefix="/ai", tags=["Agentic AI Investigation System"])

# ─── Helper ───────────────────────────────────────────────────────────────────
def _gemini_or_none():
    """Return call_gemini if the API key is configured, else None (triggers fallback)."""
    return call_gemini if is_configured() else None


# ─── 1. AI Triage ─────────────────────────────────────────────────────────────
@router.post("/cases/{case_id}/triage")
async def run_ai_triage(
    case_id: int,
    current_user: User = Depends(require_roles(["officer", "admin"])),
    db: Session = Depends(get_db),
):
    """Re-run Gemini-enhanced triage on a case: classify, score threat, extract IOCs."""
    case_obj = db.query(Case).filter(Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    triage_result = TriageAgent.classify_and_score(
        title=case_obj.title,
        description=f"{case_obj.description} {case_obj.suspect_details or ''}",
        financial_loss=case_obj.financial_loss or 0.0,
        gemini_fn=_gemini_or_none(),
    )

    case_obj.category = triage_result["category"]
    case_obj.severity = triage_result["severity"]
    case_obj.threat_score = triage_result["threat_score"]
    case_obj.iocs_json = json.dumps(triage_result["iocs"])
    case_obj.ai_triage_summary = triage_result["ai_triage_summary"]

    log = CaseTimeline(
        case_id=case_id,
        actor_id=current_user.id,
        actor_name=f"{current_user.full_name} via Triage Agent",
        actor_role="ai_agent",
        action="AI_TRIAGE_REEVALUATED",
        notes=(
            f"Gemini AI re-scored Threat Level: {case_obj.threat_score}/100. "
            f"Category: [{case_obj.category.upper()}]. "
            f"AI Engine: {'Gemini ' + GEMINI_MODEL if is_configured() else 'Local Heuristic'}"
        ),
    )
    db.add(log)
    db.commit()
    db.refresh(case_obj)

    await manager.broadcast_case_update(case_id, "AI_TRIAGE_UPDATED", {
        "threat_score": case_obj.threat_score,
        "severity": case_obj.severity,
        "category": case_obj.category,
        "summary": case_obj.ai_triage_summary,
        "ai_powered": is_configured(),
    })

    return {
        "success": True,
        "ai_powered": is_configured(),
        "model": GEMINI_MODEL if is_configured() else "local_heuristic",
        "triage": triage_result,
    }


# ─── 2. AI Forensics ──────────────────────────────────────────────────────────
@router.post("/cases/{case_id}/forensics")
def run_ai_forensics(
    case_id: int,
    current_user: User = Depends(require_roles(["officer", "admin"])),
    db: Session = Depends(get_db),
):
    """Run Gemini-enhanced forensic analysis on all encrypted evidence in a case."""
    case_obj = (
        db.query(Case)
        .options(joinedload(Case.evidence_list))
        .filter(Case.id == case_id)
        .first()
    )
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    case_iocs = json.loads(case_obj.iocs_json) if case_obj.iocs_json else {}
    exhibits_forensics = []

    for ev in case_obj.evidence_list:
        try:
            decrypted_bytes = read_decrypted_file(ev.encrypted_file_path)
            f_report = ForensicsAgent.analyze_evidence(
                data=decrypted_bytes,
                original_filename=ev.original_name,
                sha256_hash=ev.sha256_hash,
                case_iocs=case_iocs,
                gemini_fn=_gemini_or_none(),
            )
            exhibits_forensics.append(f_report)
        except Exception as e:
            exhibits_forensics.append({
                "evidence_name": ev.original_name,
                "error": f"Failed to decrypt/analyze: {str(e)}",
            })

    log = CaseTimeline(
        case_id=case_id,
        actor_id=current_user.id,
        actor_name="CyberShield Forensics Agent",
        actor_role="ai_agent",
        action="FORENSIC_ANALYSIS_COMPLETED",
        notes=(
            f"Gemini forensic analysis completed on {len(case_obj.evidence_list)} evidence items. "
            f"AI Engine: {'Gemini ' + GEMINI_MODEL if is_configured() else 'Local Shannon Entropy'}"
        ),
    )
    db.add(log)
    db.commit()

    return {
        "case_id": case_id,
        "case_number": case_obj.case_number,
        "forensics_timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "evidence_analyzed_count": len(case_obj.evidence_list),
        "ai_powered": is_configured(),
        "model": GEMINI_MODEL if is_configured() else "local_heuristic",
        "exhibits": exhibits_forensics,
        "global_iocs": case_iocs,
    }


# ─── 3. FIR Generation ────────────────────────────────────────────────────────
@router.post("/cases/{case_id}/generate-fir", response_model=FIRDraftOut)
async def generate_fir_draft(
    case_id: int,
    current_user: User = Depends(require_roles(["officer", "admin"])),
    db: Session = Depends(get_db),
):
    """Generate a Gemini-powered formal FIR with IT Act / BNS legal sections."""
    case_obj = (
        db.query(Case)
        .options(
            joinedload(Case.citizen),
            joinedload(Case.assigned_officer),
            joinedload(Case.fir_draft),
        )
        .filter(Case.id == case_id)
        .first()
    )
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    iocs = json.loads(case_obj.iocs_json) if case_obj.iocs_json else {}
    citizen_name = case_obj.victim_name or (case_obj.citizen.full_name if case_obj.citizen else "Complainant")
    officer_name = case_obj.assigned_officer.full_name if case_obj.assigned_officer else current_user.full_name

    fir_data = InvestigatorAgent.generate_fir(
        case=case_obj,
        citizen_name=citizen_name,
        officer_name=officer_name,
        iocs=iocs,
        gemini_fn=_gemini_or_none(),
    )

    if case_obj.fir_draft:
        draft = case_obj.fir_draft
        draft.acts_and_sections = fir_data["acts_and_sections"]
        draft.complainant_statement = fir_data["complainant_statement"]
        draft.accused_details = fir_data["accused_details"]
        draft.investigation_plan = fir_data["investigation_plan"]
    else:
        draft = FIRDraft(
            case_id=case_id,
            fir_number=fir_data["fir_number"],
            police_station=fir_data["police_station"],
            acts_and_sections=fir_data["acts_and_sections"],
            complainant_statement=fir_data["complainant_statement"],
            accused_details=fir_data["accused_details"],
            investigation_plan=fir_data["investigation_plan"],
            generated_by_ai=True,
        )
        db.add(draft)

    if case_obj.status in ["reported", "under_triage", "assigned"]:
        case_obj.status = "fir_registered"

    log = CaseTimeline(
        case_id=case_id,
        actor_id=current_user.id,
        actor_name="CyberShield Legal Agent",
        actor_role="ai_agent",
        action="FIR_GENERATED",
        notes=(
            f"Drafted electronic FIR #{fir_data['fir_number']} with Gemini AI legal section mapping. "
            f"Sections: {fir_data['acts_and_sections'][:60]}..."
        ),
    )
    db.add(log)
    db.commit()
    db.refresh(draft)

    await manager.broadcast_case_update(case_id, "FIR_REGISTERED", {
        "case_id": case_id,
        "fir_number": draft.fir_number,
        "acts_and_sections": draft.acts_and_sections,
        "ai_powered": is_configured(),
    })

    return draft


# ─── 4. Citizen Copilot ───────────────────────────────────────────────────────
@router.post("/citizen-copilot", response_model=CitizenChatResponse)
def citizen_copilot_chat(
    chat_in: CitizenChatRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Citizen crisis chatbot. Uses Gemini for personalized advice;
    falls back to curated emergency guidance when no API key is set.
    """
    reply = CitizenAssistantAgent.get_guidance(
        query=chat_in.message,
        gemini_fn=_gemini_or_none(),
    )

    actions = [
        "Preserve original SMS and transaction receipts immediately",
        "Export email with full MIME headers (Show Original / View Source)",
        "Do not forward or pay any further extortion demands",
        "Securely upload evidence to CyberShield for SHA-256 forensic sealing",
    ]
    return CitizenChatResponse(reply=reply, recommended_actions=actions)


# ─── 5. Direct Gemini Prompt (AI Hub) ────────────────────────────────────────
@router.post("/gemini-prompt", response_model=GeminiPromptResponse)
def gemini_prompt_endpoint(
    req: GeminiPromptRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Direct Gemini prompt API used by the AI Intelligence Hub frontend panel.
    Receives user prompts, forwards to Gemini, returns structured response.
    """
    if not is_configured():
        # Graceful fallback — platform never breaks without a key
        fallback = (
            f"**CyberShield AI** received your query: *\"{req.prompt}\"*\n\n"
            f"⚡ **Live Gemini AI is not yet activated.**\n\n"
            f"To enable real AI responses:\n"
            f"1. Get a free API key at [https://aistudio.google.com](https://aistudio.google.com/app/apikey)\n"
            f"2. Set the environment variable: `$env:GEMINI_API_KEY = \"AIzaSy...\"`\n"
            f"3. Restart the backend: `python -m uvicorn backend.main:app --port 8080`\n\n"
            f"**Emergency Helpline: 1930** | Evidence vault fully operational."
        )
        return GeminiPromptResponse(
            status="no_api_key",
            prompt=req.prompt,
            response=fallback,
            model="fallback",
        )

    system = req.system_instruction or (
        "You are CyberShield AI, an expert digital forensics, cybercrime investigation, "
        "and legal advisor specializing in Indian IT Act 2000, BNS 2023, cyber threat intelligence, "
        "incident response, and evidence chain of custody. "
        "Provide precise, actionable responses with legal citations. Format using markdown."
    )

    reply = call_gemini(
        prompt=req.prompt,
        system_instruction=system,
        temperature=req.temperature or 0.6,
        max_tokens=2048,
    )

    if not reply:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Gemini model generation failed. Check API key validity or quota.",
        )

    return GeminiPromptResponse(
        status="success",
        prompt=req.prompt,
        response=reply,
        model=GEMINI_MODEL,
    )


# ─── 6. AI Status Check ───────────────────────────────────────────────────────
@router.get("/status")
def ai_status():
    """Check whether Gemini AI is configured and active."""
    return {
        "ai_configured": is_configured(),
        "model": GEMINI_MODEL if is_configured() else "local_heuristic",
        "status": "GEMINI_ACTIVE" if is_configured() else "FALLBACK_MODE",
        "endpoints": [
            "/api/ai/cases/{id}/triage",
            "/api/ai/cases/{id}/forensics",
            "/api/ai/cases/{id}/generate-fir",
            "/api/ai/citizen-copilot",
            "/api/ai/gemini-prompt",
        ],
    }
