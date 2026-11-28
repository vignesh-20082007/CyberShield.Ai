import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, Float, DateTime, ForeignKey
)
from sqlalchemy.orm import relationship
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(50), default="citizen", nullable=False) # citizen, officer, admin
    badge_number = Column(String(100), nullable=True)
    jurisdiction = Column(String(255), default="Central Cyber Crime Cell")
    phone = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    filed_cases = relationship("Case", back_populates="citizen", foreign_keys="Case.citizen_id")
    assigned_cases = relationship("Case", back_populates="assigned_officer", foreign_keys="Case.assigned_officer_id")
    evidence_items = relationship("Evidence", back_populates="uploader")

class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_number = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(100), nullable=False, default="financial_fraud")
    severity = Column(String(50), nullable=False, default="medium") # low, medium, high, critical
    status = Column(String(50), nullable=False, default="reported") # reported, under_triage, assigned, under_investigation, fir_registered, resolved, closed
    financial_loss = Column(Float, default=0.0)
    incident_date = Column(String(100), nullable=True)
    victim_name = Column(String(255), nullable=False)
    victim_contact = Column(String(100), nullable=True)
    suspect_details = Column(Text, nullable=True)
    jurisdiction = Column(String(255), default="Central Cyber Crime Cell")
    
    citizen_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    assigned_officer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    # AI-extracted metadata
    iocs_json = Column(Text, nullable=True) # JSON string of extracted IOCs
    ai_triage_summary = Column(Text, nullable=True)
    threat_score = Column(Integer, default=50) # 1 - 100
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    # Relationships
    citizen = relationship("User", back_populates="filed_cases", foreign_keys=[citizen_id])
    assigned_officer = relationship("User", back_populates="assigned_cases", foreign_keys=[assigned_officer_id])
    evidence_list = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    timeline_logs = relationship("CaseTimeline", back_populates="case", cascade="all, delete-orphan", order_by="CaseTimeline.timestamp.asc()")
    fir_draft = relationship("FIRDraft", back_populates="case", uselist=False, cascade="all, delete-orphan")

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    original_name = Column(String(255), nullable=False)
    file_size = Column(Integer, nullable=False)
    mime_type = Column(String(100), nullable=False)
    encrypted_file_path = Column(String(500), nullable=False)
    is_encrypted = Column(Boolean, default=True)
    
    # Integrity Checksums
    sha256_hash = Column(String(64), nullable=False, index=True)
    md5_hash = Column(String(32), nullable=False)
    
    # Virus / Malware Scanning
    scan_status = Column(String(50), default="clean") # clean, suspicious, infected, error
    scan_report_json = Column(Text, nullable=True)
    
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    case = relationship("Case", back_populates="evidence_list")
    uploader = relationship("User", back_populates="evidence_items")

class CaseTimeline(Base):
    __tablename__ = "case_timeline"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    actor_name = Column(String(255), default="System")
    actor_role = Column(String(50), default="system")
    action = Column(String(100), nullable=False)
    notes = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="timeline_logs")

class FIRDraft(Base):
    __tablename__ = "fir_drafts"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), unique=True, nullable=False)
    fir_number = Column(String(100), unique=True, nullable=False)
    police_station = Column(String(255), default="Special Cyber Crime Cell, Cyber Bhawan")
    acts_and_sections = Column(Text, nullable=False)
    complainant_statement = Column(Text, nullable=False)
    accused_details = Column(Text, nullable=True)
    investigation_plan = Column(Text, nullable=True)
    generated_by_ai = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    case = relationship("Case", back_populates="fir_draft")

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, nullable=True)
    sender = Column(String(50), nullable=False) # user, ai_copilot, officer
    sender_id = Column(Integer, nullable=True)
    message = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
