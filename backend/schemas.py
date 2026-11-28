import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr

# Auth Schemas
class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    password: str
    role: Optional[str] = "citizen" # citizen, officer, admin
    badge_number: Optional[str] = None
    jurisdiction: Optional[str] = "Central Cyber Crime Cell"
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    badge_number: Optional[str] = None
    jurisdiction: Optional[str] = None
    phone: Optional[str] = None
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

# Case Schemas
class CaseCreate(BaseModel):
    title: str
    description: str
    category: Optional[str] = "financial_fraud"
    financial_loss: Optional[float] = 0.0
    incident_date: Optional[str] = None
    victim_name: str
    victim_contact: Optional[str] = None
    suspect_details: Optional[str] = None
    jurisdiction: Optional[str] = "Central Cyber Crime Cell"
    filing_channel: Optional[str] = "web_form"

class CaseStatusUpdate(BaseModel):
    status: str
    notes: Optional[str] = None

class CaseAssign(BaseModel):
    officer_id: int

class TimelineLogOut(BaseModel):
    id: int
    action: str
    actor_name: str
    actor_role: str
    notes: Optional[str] = None
    timestamp: datetime.datetime

    class Config:
        from_attributes = True

class EvidenceOut(BaseModel):
    id: int
    filename: str
    original_name: str
    file_size: int
    mime_type: str
    is_encrypted: bool
    sha256_hash: str
    md5_hash: str
    scan_status: str
    scan_report_json: Optional[str] = None
    uploaded_at: datetime.datetime

    class Config:
        from_attributes = True

class FIRDraftOut(BaseModel):
    id: int
    fir_number: str
    police_station: str
    acts_and_sections: str
    complainant_statement: str
    accused_details: Optional[str] = None
    investigation_plan: Optional[str] = None
    generated_by_ai: bool
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class CaseOut(BaseModel):
    id: int
    case_number: str
    title: str
    description: str
    category: str
    severity: str
    status: str
    financial_loss: float
    incident_date: Optional[str] = None
    victim_name: str
    victim_contact: Optional[str] = None
    suspect_details: Optional[str] = None
    jurisdiction: str
    citizen_id: int
    assigned_officer_id: Optional[int] = None
    threat_score: int
    iocs_json: Optional[str] = None
    ai_triage_summary: Optional[str] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime

    class Config:
        from_attributes = True

class CaseDetailOut(CaseOut):
    evidence_list: List[EvidenceOut] = []
    timeline_logs: List[TimelineLogOut] = []
    fir_draft: Optional[FIRDraftOut] = None
    assigned_officer: Optional[UserOut] = None
    citizen: Optional[UserOut] = None

# AI & Chat Schemas
class CitizenChatRequest(BaseModel):
    message: str
    case_id: Optional[int] = None

class CitizenChatResponse(BaseModel):
    reply: str
    recommended_actions: List[str] = []

class IntegrityVerifyResponse(BaseModel):
    evidence_id: int
    status: str
    is_valid: bool
    computed_sha256: Optional[str] = None
    expected_sha256: str
    message: str
    timestamp: str

class GeminiPromptRequest(BaseModel):
    prompt: str
    system_instruction: Optional[str] = (
        "You are CyberShield AI, an advanced digital forensics, cyber investigation, "
        "and statutory legal advisor. Provide detailed, actionable, and secure guidance."
    )
    temperature: Optional[float] = 0.7

class GeminiPromptResponse(BaseModel):
    status: str
    prompt: str
    response: str
    model: str
