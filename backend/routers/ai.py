"""
CyberShield.Ai — Agentic AI Router
All endpoints now use real Google Gemini (gemini-1.5-flash) via the
centralized gemini_client module. Graceful fallback when no key is set.
"""

import json
import re
import datetime
from typing import Optional, List, Dict

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from pydantic import BaseModel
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
from backend.gemini_client import call_gemini, is_configured, process_voice_grievance, GEMINI_MODEL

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


# ─── 6. Multilingual Voice Grievance Agent ────────────────────────────────────
@router.post("/voice-grievance")
async def voice_grievance_endpoint(
    transcript: str = Form(""),
    language: str = Form("auto"),
    audio: Optional[UploadFile] = File(None),
    current_user: User = Depends(get_current_user),
):
    """
    Receives spoken grievance audio and/or speech transcript in any native language,
    transcribes & translates bilingually via Gemini, and returns auto-populated form fields.
    """
    audio_bytes = await audio.read() if audio else None
    audio_mime = (audio.content_type if audio and audio.content_type else "audio/webm")

    if not transcript.strip() and (not audio_bytes or len(audio_bytes) < 50):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide spoken audio or transcript text.",
        )

    result = process_voice_grievance(
        transcript=transcript,
        language_hint=language,
        audio_bytes=audio_bytes,
        audio_mime=audio_mime,
    )
    return result


# ─── 7. AI Status Check ───────────────────────────────────────────────────────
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
            "/api/ai/voice-chat",
        ],
    }


# ─── 8. Bidirectional Conversational Voice Chat ───────────────────────────────
class VoiceChatRequest(BaseModel):
    message:  str
    history:  List[Dict[str, str]] = []   # [{role: "user"|"assistant", content: "..."}]
    language: str = "English"


CYBERSHIELD_SYSTEM = """You are CyberShield.Ai, a professional AI cyber-crime intake officer for the Cyber Crime Cell.

CRITICAL BEHAVIORAL RULES:
- NEVER repeat acknowledgments like "Thank you for sharing", "I'm sorry to hear", or "I understand your frustration" more than once in the entire conversation. Be concise and direct.
- NEVER loop or ask the same question again if the citizen has already answered it.
- NEVER use regional greetings like "Namaste" or "Namaskaram". NEVER call yourself "Kavach". You are "CyberShield.Ai".
- Keep each reply under 3 sentences. Ask only ONE focused follow-up question per turn.

Your mission:
1. Engage in a natural, two-way conversation in ANY language the citizen speaks (English, Tamil, Hindi, Telugu, Malayalam, Kannada, Bengali, Marathi, Gujarati, Punjabi, Urdu, or mixed).
2. Leverage your full conversational intelligence to answer any cybercrime question, explain safety steps, or guide the citizen naturally — NEVER use canned scripts.
3. When the citizen is reporting an incident, gather these essential details efficiently (one focused question at a time):
   - What happened (clear narrative)
   - Incident date and approximate time
   - Financial loss amount (if applicable)
   - Transaction IDs, suspect phone numbers, UPI IDs, URLs, emails, or handles
   - Available evidence (screenshots, bank statements, call logs, emails)
4. Once you have at minimum a category + description + one more detail (date, amount, or suspect info), OR the citizen confirms they want to file, immediately synthesize and respond with valid JSON (no markdown fences):
{
  "action": "FILE_CASE",
  "reply": "Your concise message confirming the report has been synthesized and asking them to confirm filing.",
  "extracted_fields": {
    "title": "Concise formal incident title in English",
    "category": "financial_fraud|ransomware_malware|phishing_scam|identity_theft|cyber_harassment|crypto_fraud|corporate_breach|other",
    "financial_loss": 0.0,
    "incident_date": "YYYY-MM-DD or empty string",
    "description": "Detailed formal English incident report synthesized from the conversation",
    "suspect_details": "All phone numbers, UPI IDs, transaction IDs, URLs, handles, or evidence notes"
  }
}
Otherwise, respond ONLY as a conversational JSON object (no markdown fences):
{"action": "CONTINUE", "reply": "your direct, concise response in the citizen's language"}

Always respond with valid JSON only."""


@router.post("/voice-chat")
async def voice_chat_endpoint(
    req: VoiceChatRequest,
    current_user: User = Depends(get_current_user),
):
    """
    Bidirectional conversational voice grievance agent.
    Maintains multi-turn dialogue via history array.
    Returns structured action + reply + optionally extracted_fields when ready to file.
    """
    # Build the conversation prompt from history
    history_text = ""
    for turn in req.history[-14:]:   # keep last 14 turns for rich context
        role_label = "Citizen" if turn.get("role") == "user" else "CyberShield.Ai"
        history_text += f"\n{role_label}: {turn.get('content', '')}"

    full_prompt = f"""Preferred language hint: {req.language}

Conversation so far:{history_text}

Citizen: {req.message}

CyberShield.Ai (respond as valid JSON only):"""

    result_text = None

    if is_configured():
        result_text = call_gemini(
            prompt=full_prompt,
            system_instruction=CYBERSHIELD_SYSTEM,
            temperature=0.45,
            max_tokens=1200,
        )

    # Parse Gemini JSON response
    if result_text:
        try:
            # Strip markdown fences if present
            clean = re.sub(r"^```(?:json)?\s*|\s*```$", "", result_text.strip(), flags=re.IGNORECASE | re.DOTALL).strip()
            parsed = json.loads(clean)
            action = parsed.get("action", "CONTINUE")
            reply  = parsed.get("reply", result_text)

            if action == "FILE_CASE" and "extracted_fields" in parsed:
                return {
                    "action":           "FILE_CASE",
                    "reply":            reply,
                    "extracted_fields": parsed["extracted_fields"],
                    "ready_to_file":    True,
                    "ai_powered":       True,
                    "model":            GEMINI_MODEL,
                }
            else:
                return {
                    "action":        "CONTINUE",
                    "reply":         reply,
                    "ready_to_file": False,
                    "ai_powered":    True,
                    "model":         GEMINI_MODEL,
                }
        except (json.JSONDecodeError, ValueError):
            # Gemini returned prose instead of JSON — wrap it
            return {
                "action":        "CONTINUE",
                "reply":         result_text,
                "ready_to_file": False,
                "ai_powered":    True,
                "model":         GEMINI_MODEL,
            }

    # ── Local fallback when Gemini is unavailable ──────────────────────────
    user_turns = [t.get("content", "") for t in req.history if t.get("role") == "user"]
    full_narrative = " ".join(user_turns + [req.message]).strip()
    msg_lower = full_narrative.lower()
    latest_lower = req.message.lower()

    keywords = {
        "financial_fraud":     ["upi", "bank", "transfer", "debit", "fraud", "scam", "money", "paytm", "gpay"],
        "phishing_scam":       ["link", "otp", "kyc", "fake", "phish", "call", "impersonat"],
        "ransomware_malware":  ["ransom", "encrypt", "locked", "virus", "malware", "hack"],
        "cyber_harassment":    ["blackmail", "threat", "photo", "extort", "harass", "nude", "instagram"],
        "crypto_fraud":        ["crypto", "bitcoin", "usdt", "binance", "ethereum", "nft"],
        "identity_theft":      ["sim swap", "aadhar", "aadhaar", "identity", "account hacked"],
    }
    detected_cat = "other"
    for cat, kws in keywords.items():
        if any(k in msg_lower for k in kws):
            detected_cat = cat
            break

    wants_to_file = bool(re.search(r"\b(file|submit|register|confirm|proceed|yes|please file)\b", latest_lower))
    has_enough_context = len(req.history) >= 2 or (bool(re.search(r"\d{3,}", full_narrative)) and len(full_narrative.split()) >= 8)

    if wants_to_file or has_enough_context:
        amount_match = re.search(r"(?:rs\.?|inr|₹|\$)?\s*(\d[\d,]*)", full_narrative, re.IGNORECASE)
        loss_val = float(amount_match.group(1).replace(",", "")) if amount_match else 0.0
        first_user_msg = user_turns[0] if user_turns else req.message
        return {
            "action":        "FILE_CASE",
            "reply":         "I have synthesized your incident report. Please confirm if I should register and dispatch this case now.",
            "ready_to_file": True,
            "ai_powered":    False,
            "model":         "local_fallback",
            "extracted_fields": {
                "title":           f"Voice Grievance: {first_user_msg[:60]}",
                "category":        detected_cat,
                "financial_loss":  loss_val,
                "incident_date":   "",
                "description":     full_narrative,
                "suspect_details": "",
            },
        }

    followup_map = {
        "financial_fraud":    "Please share the exact amount lost, the date and time of the transaction, and any UPI ID or phone number involved.",
        "phishing_scam":      "Did you share any OTP or click a link? Please state the date and any suspect URL or phone number.",
        "ransomware_malware": "Were any files encrypted or a ransom demanded? Please share the date and any attacker contact details.",
        "cyber_harassment":   "Which platform or app was used, when did it occur, and what is the suspect's handle or phone number?",
        "crypto_fraud":       "Please share the wallet address, platform name, date, and the amount lost.",
        "other":              "Please describe what happened, including the date, any financial loss, and suspect details.",
    }
    followup = followup_map.get(detected_cat, followup_map["other"])
    return {
        "action":        "CONTINUE",
        "reply":         followup,
        "ready_to_file": False,
        "ai_powered":    False,
        "model":         "local_fallback",
    }
