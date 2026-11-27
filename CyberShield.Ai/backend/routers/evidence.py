import os
import uuid
import json
import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from fastapi.responses import StreamingResponse
import io
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.models import Case, Evidence, User, CaseTimeline
from backend.schemas import EvidenceOut, IntegrityVerifyResponse
from backend.security.auth import get_current_user, require_roles
from backend.security.encryption import (
    save_encrypted_file,
    read_decrypted_file,
    verify_evidence_integrity
)
from backend.scanner.virus_scanner import VirusScanner
from backend.routers.websocket_manager import manager

router = APIRouter(prefix="/evidence", tags=["Evidence Vault & Integrity"])

@router.post("/upload/{case_id}", response_model=EvidenceOut, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    case_id: int,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    case_obj = db.query(Case).filter(Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    if current_user.role == "citizen" and case_obj.citizen_id != current_user.id:
        raise HTTPException(status_code=403, detail="Cannot upload evidence to another citizen's case")

    file_bytes = await file.read()
    if len(file_bytes) == 0:
        raise HTTPException(status_code=400, detail="Cannot upload empty file")
    if len(file_bytes) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size exceeds maximum allowed 50MB limit")

    original_filename = file.filename or "evidence.bin"
    mime_type = file.content_type or "application/octet-stream"

    # 1. Automatic Virus / Malware Scanning
    scan_report = VirusScanner.scan_file_bytes(
        data=file_bytes,
        filename=original_filename,
        mime_type=mime_type
    )

    # 2. Cryptographic Hashing and AES-256 Encryption at Rest
    unique_vault_name = f"vault_{uuid.uuid4().hex}_{original_filename}.enc"
    vault_path, hashes, original_size = save_encrypted_file(file_bytes, unique_vault_name)

    # 3. Store Evidence Record
    evidence = Evidence(
        case_id=case_id,
        filename=unique_vault_name,
        original_name=original_filename,
        file_size=original_size,
        mime_type=mime_type,
        encrypted_file_path=vault_path,
        is_encrypted=True,
        sha256_hash=hashes["sha256"],
        md5_hash=hashes["md5"],
        scan_status=scan_report["verdict"],
        scan_report_json=json.dumps(scan_report),
        uploaded_by_id=current_user.id
    )
    db.add(evidence)
    db.flush()

    # 4. Timeline Log
    scan_alert = f" [MALWARE DETECTED: {scan_report.get('threat_name')}]" if scan_report["verdict"] == "infected" else ""
    log = CaseTimeline(
        case_id=case_id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="EVIDENCE_SECURED",
        notes=(
            f"Uploaded exhibit '{original_filename}' ({original_size / 1024:.1f} KB). "
            f"AES-256 Encrypted. SHA-256: {hashes['sha256'][:16]}... "
            f"AV Verdict: [{scan_report['verdict'].upper()}]{scan_alert}"
        )
    )
    db.add(log)
    db.commit()
    db.refresh(evidence)

    # 5. Broadcast real-time evidence upload update
    await manager.broadcast_case_update(case_id, "EVIDENCE_UPLOADED", {
        "case_id": case_id,
        "evidence_id": evidence.id,
        "original_name": original_filename,
        "sha256_hash": hashes["sha256"],
        "scan_status": scan_report["verdict"],
        "threat_detected": scan_report.get("threat_detected", False),
        "threat_name": scan_report.get("threat_name")
    })

    return evidence

@router.get("/{evidence_id}/download")
def download_decrypted_evidence(
    evidence_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ev = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence not found")

    case_obj = db.query(Case).filter(Case.id == ev.case_id).first()
    if current_user.role == "citizen" and case_obj.citizen_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied to this evidence file")

    try:
        decrypted_bytes = read_decrypted_file(ev.encrypted_file_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decryption failed: {str(e)}")

    stream = io.BytesIO(decrypted_bytes)
    return StreamingResponse(
        stream,
        media_type=ev.mime_type or "application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{ev.original_name}"'}
    )

@router.post("/{evidence_id}/verify-integrity", response_model=IntegrityVerifyResponse)
async def verify_integrity(
    evidence_id: int,
    current_user: User = Depends(require_roles(["officer", "admin"])),
    db: Session = Depends(get_db)
):
    ev = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence not found")

    report = verify_evidence_integrity(
        file_path=ev.encrypted_file_path,
        expected_sha256=ev.sha256_hash
    )

    log = CaseTimeline(
        case_id=ev.case_id,
        actor_id=current_user.id,
        actor_name=current_user.full_name,
        actor_role=current_user.role,
        action="HASH_INTEGRITY_VERIFIED",
        notes=(
            f"Forensic SHA-256 verification executed for '{ev.original_name}'. "
            f"Result: [{report['status']}]. Digest: {report['computed_sha256'] or 'N/A'}"
        )
    )
    db.add(log)
    db.commit()

    await manager.broadcast_case_update(ev.case_id, "INTEGRITY_VERIFIED", {
        "evidence_id": evidence_id,
        "is_valid": report["is_valid"],
        "status": report["status"],
        "sha256": report["computed_sha256"]
    })

    return IntegrityVerifyResponse(
        evidence_id=evidence_id,
        status=report["status"],
        is_valid=report["is_valid"],
        computed_sha256=report["computed_sha256"],
        expected_sha256=report["expected_sha256"],
        message=report["message"],
        timestamp=datetime.datetime.utcnow().isoformat()
    )
