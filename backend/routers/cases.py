import random
import datetime
import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from backend.database import get_db
from backend.models.models import Case, User, CaseTimeline, Evidence, FIRDraft
from backend.schemas import CaseCreate, CaseOut, CaseDetailOut, CaseStatusUpdate, CaseAssign
from backend.security.auth import get_current_user, require_roles
from backend.agents.triage_agent import TriageAgent
from backend.routers.websocket_manager import manager
from backend.gemini_client import call_gemini, is_configured

router = APIRouter(prefix="/cases", tags=["Cases & Grievances"])

def generate_case_number() -> str:
    year = datetime.datetime.utcnow().year
    random_num = random.randint(1000, 9999)
    return f"CS-{year}-{random_num}"

@router.post("", response_model=CaseDetailOut, status_code=status.HTTP_201_CREATED)
async def create_grievance(
    case_in: CaseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case_num = generate_case_number()
    
    # 1. Run AI Agent Triage (with Gemini enhancement when configured)
    triage_result = TriageAgent.classify_and_score(
        title=case_in.title,
        description=f"{case_in.description} {case_in.suspect_details or ''}",
        financial_loss=case_in.financial_loss or 0.0,
        gemini_fn=call_gemini if is_configured() else None,
    )

    # Auto-assign designated duty officer for immediate action
    duty_officer = (
        db.query(User)
        .filter(User.role == "officer")
        .order_by(User.id.asc())
        .first()
    )

    new_case = Case(
        case_number=case_num,
        title=case_in.title,
        description=case_in.description,
        category=triage_result["category"] if case_in.category == "financial_fraud" else (case_in.category or triage_result["category"]),
        severity=triage_result["severity"],
        status="under_triage",
        financial_loss=case_in.financial_loss or 0.0,
        incident_date=case_in.incident_date,
        victim_name=case_in.victim_name or current_user.full_name,
        victim_contact=case_in.victim_contact or current_user.phone or current_user.email,
        suspect_details=case_in.suspect_details,
        jurisdiction=case_in.jurisdiction or current_user.jurisdiction or "Central Cyber Crime Cell",
        citizen_id=current_user.id,
        assigned_officer_id=duty_officer.id if duty_officer else None,
        threat_score=triage_result["threat_score"],
        iocs_json=json.dumps(triage_result["iocs"]),
        ai_triage_summary=triage_result["ai_triage_summary"]
    )
    db.add(new_case)
    db.flush()

    channel_label = "Gemini Multilingual Voice Agent" if case_in.filing_channel == "voice_ai" else "Encrypted Web Portal"

    # 2. Add Timeline logs
    log_reported = CaseTimeline(
        case_id=new_case.id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="GRIEVANCE_FILED",
        notes=f"Complaint registered via {channel_label} under reference #{case_num}."
    )
    log_triage = CaseTimeline(
        case_id=new_case.id,
        actor_id=None,
        actor_name="CyberShield Triage Agent",
        actor_role="ai_agent",
        action="AI_TRIAGE_COMPLETED",
        notes=triage_result["ai_triage_summary"]
    )
    log_dispatch = CaseTimeline(
        case_id=new_case.id,
        actor_id=None,
        actor_name="CyberShield Automated Dispatch",
        actor_role="ai_agent",
        action="OFFICER_ADMIN_DISPATCHED",
        notes=(
            f"Immediate alert dispatched to Officers ({duty_officer.full_name if duty_officer else 'Duty Cell'}) "
            f"and Command Administrators."
        )
    )
    db.add(log_reported)
    db.add(log_triage)
    db.add(log_dispatch)
    db.commit()

    full_case = (
        db.query(Case)
        .options(
            joinedload(Case.evidence_list),
            joinedload(Case.timeline_logs),
            joinedload(Case.fir_draft),
            joinedload(Case.citizen),
            joinedload(Case.assigned_officer)
        )
        .filter(Case.id == new_case.id)
        .first()
    )

    # 3. Broadcast WebSocket event to Officers & Administrators
    await manager.broadcast_global("NEW_CASE_FILED", {
        "case_id": full_case.id,
        "case_number": full_case.case_number,
        "title": full_case.title,
        "category": full_case.category,
        "severity": full_case.severity,
        "threat_score": full_case.threat_score,
        "filing_channel": case_in.filing_channel or "web_form",
        "dispatched_to": ["officer", "admin"],
        "assigned_officer": duty_officer.full_name if duty_officer else "Duty Cyber Cell",
    })

    return full_case

@router.get("", response_model=List[CaseOut])
def list_cases(
    status_filter: Optional[str] = Query(None, alias="status"),
    category_filter: Optional[str] = Query(None, alias="category"),
    severity_filter: Optional[str] = Query(None, alias="severity"),
    search: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Case).order_by(Case.created_at.desc())

    if current_user.role == "citizen":
        query = query.filter(Case.citizen_id == current_user.id)
    
    if status_filter:
        query = query.filter(Case.status == status_filter)
    if category_filter:
        query = query.filter(Case.category == category_filter)
    if severity_filter:
        query = query.filter(Case.severity == severity_filter)
    if search:
        search_like = f"%{search}%"
        query = query.filter(
            (Case.title.ilike(search_like)) |
            (Case.case_number.ilike(search_like)) |
            (Case.description.ilike(search_like)) |
            (Case.victim_name.ilike(search_like))
        )

    return query.all()

@router.get("/{case_id}", response_model=CaseDetailOut)
def get_case_details(
    case_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case_obj = (
        db.query(Case)
        .options(
            joinedload(Case.evidence_list),
            joinedload(Case.timeline_logs),
            joinedload(Case.fir_draft),
            joinedload(Case.citizen),
            joinedload(Case.assigned_officer)
        )
        .filter(Case.id == case_id)
        .first()
    )

    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    if current_user.role == "citizen" and case_obj.citizen_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied to this case record")

    return case_obj

@router.patch("/{case_id}/status", response_model=CaseDetailOut)
async def update_case_status(
    case_id: int,
    status_update: CaseStatusUpdate,
    current_user: User = Depends(require_roles(["officer", "admin"])),
    db: Session = Depends(get_db)
):
    case_obj = (
        db.query(Case)
        .options(
            joinedload(Case.evidence_list),
            joinedload(Case.timeline_logs),
            joinedload(Case.fir_draft),
            joinedload(Case.citizen),
            joinedload(Case.assigned_officer)
        )
        .filter(Case.id == case_id)
        .first()
    )
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    old_status = case_obj.status
    case_obj.status = status_update.status
    case_obj.updated_at = datetime.datetime.utcnow()

    log = CaseTimeline(
        case_id=case_id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="STATUS_CHANGED",
        notes=f"Status transitioned from [{old_status.upper()}] to [{status_update.status.upper()}]. {status_update.notes or ''}".strip()
    )
    db.add(log)
    db.commit()
    db.refresh(case_obj)

    await manager.broadcast_case_update(case_id, "CASE_STATUS_UPDATED", {
        "case_id": case_id,
        "old_status": old_status,
        "new_status": status_update.status,
        "updated_by": current_user.full_name,
        "timestamp": datetime.datetime.utcnow().isoformat()
    })

    return case_obj

@router.post("/{case_id}/assign", response_model=CaseDetailOut)
async def assign_officer(
    case_id: int,
    assign_in: CaseAssign,
    current_user: User = Depends(require_roles(["officer", "admin"])),
    db: Session = Depends(get_db)
):
    case_obj = (
        db.query(Case)
        .options(
            joinedload(Case.evidence_list),
            joinedload(Case.timeline_logs),
            joinedload(Case.fir_draft),
            joinedload(Case.citizen),
            joinedload(Case.assigned_officer)
        )
        .filter(Case.id == case_id)
        .first()
    )
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    officer = db.query(User).filter(User.id == assign_in.officer_id).first()
    if not officer or officer.role not in ["officer", "admin"]:
        raise HTTPException(status_code=400, detail="Invalid officer selected for assignment")

    case_obj.assigned_officer_id = officer.id
    if case_obj.status in ["reported", "under_triage"]:
        case_obj.status = "assigned"

    log = CaseTimeline(
        case_id=case_id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="OFFICER_ASSIGNED",
        notes=f"Investigation assigned to {officer.full_name} ({officer.badge_number or 'Cyber Crime Cell'})."
    )
    db.add(log)
    db.commit()
    db.refresh(case_obj)

    await manager.broadcast_case_update(case_id, "OFFICER_ASSIGNED", {
        "case_id": case_id,
        "officer_name": officer.full_name,
        "badge_number": officer.badge_number
    })

    return case_obj
