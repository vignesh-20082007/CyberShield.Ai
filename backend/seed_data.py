import json
import datetime
from sqlalchemy.orm import Session

from backend.models.models import User, Case, Evidence, CaseTimeline, FIRDraft
from backend.security.auth import get_password_hash
from backend.security.encryption import save_encrypted_file
from backend.scanner.virus_scanner import VirusScanner

def seed_database(db: Session):
    # Check if already seeded
    if db.query(User).first():
        return

    print("[SEED] Initializing default users and realistic cybercrime case archives...")

    # 1. Create Default Users
    citizen = User(
        email="citizen@cybershield.ai",
        full_name="Aarav Sharma",
        hashed_password=get_password_hash("Citizen@123"),
        role="citizen",
        jurisdiction="South District",
        phone="+91 98765 43210"
    )
    officer = User(
        email="officer@cybershield.ai",
        full_name="Inspector Vikram Rathore",
        hashed_password=get_password_hash("Officer@123"),
        role="officer",
        badge_number="CYBER-INV-4091",
        jurisdiction="Special Cyber Crime Cell, Zone 1",
        phone="+91 99887 76655"
    )
    admin = User(
        email="admin@cybershield.ai",
        full_name="Deputy Commissioner Priya Menon",
        hashed_password=get_password_hash("Admin@123"),
        role="admin",
        badge_number="CYBER-HQ-001",
        jurisdiction="Directorate of Cyber Operations",
        phone="+91 91122 33445"
    )
    db.add_all([citizen, officer, admin])
    db.flush()

    # 2. Case 1: Ransomware Extortion Attack
    c1_iocs = {
        "ips": ["185.220.101.5", "104.244.42.1"],
        "emails": ["lockbit_recovery@proton.me"],
        "urls": ["http://lockbit77ransomdec.onion/payment/d89a7f"],
        "crypto_wallets": ["bc1q9v89f7x6e5w4d3c2b1a0z9y8x7w6v5u4t3"],
        "phones": [],
        "upi_ids": []
    }
    case1 = Case(
        case_number="CS-2026-8941",
        title="Ransomware Extortion Attack on Metro Care Diagnostics Clinic",
        description=(
            "On 24th Nov 2026 at 03:15 AM, all central patient radiology databases and PACS servers "
            "were encrypted with .lockbit extension. The attackers dropped a ransom note demanding 1.5 BTC "
            "to wallet bc1q9v89f7x6e5w4d3c2b1a0z9y8x7w6v5u4t3 and provided Tor portal http://lockbit77ransomdec.onion/payment/d89a7f. "
            "Outbound telemetry showed command-and-control connection to 185.220.101.5."
        ),
        category="ransomware_malware",
        severity="critical",
        status="under_investigation",
        financial_loss=45000.0,
        incident_date="2026-11-24",
        victim_name="Aarav Sharma (Director, Metro Care)",
        victim_contact="+91 98765 43210",
        suspect_details="LockBit 3.0 Syndicate affiliate operating from C2 IP 185.220.101.5",
        jurisdiction="Special Cyber Crime Cell, Zone 1",
        citizen_id=citizen.id,
        assigned_officer_id=officer.id,
        threat_score=95,
        iocs_json=json.dumps(c1_iocs),
        ai_triage_summary="CRITICAL SEVERITY: Active ransomware outbreak with C2 infrastructure and cryptocurrency extortion demand. Immediate host isolation and memory artifact preservation required."
    )
    db.add(case1)
    db.flush()

    sample_ransom_note = (
        b"=== LOCKBIT 3.0 RANSOM NOTE ===\n"
        b"All your files have been encrypted using military grade AES-256 and RSA-4096 algorithms.\n"
        b"Any attempt to decrypt using third party software will permanently corrupt your data.\n"
        b"Pay 1.5 BTC to Bitcoin Address: bc1q9v89f7x6e5w4d3c2b1a0z9y8x7w6v5u4t3\n"
        b"Contact Tor Portal: http://lockbit77ransomdec.onion/payment/d89a7f\n"
    )
    vpath1, h1, sz1 = save_encrypted_file(sample_ransom_note, "evidence_ransom_note_CS8941.txt.enc")
    scan1 = VirusScanner.scan_file_bytes(sample_ransom_note, "ransom_note.txt", "text/plain")
    ev1 = Evidence(
        case_id=case1.id,
        filename="evidence_ransom_note_CS8941.txt.enc",
        original_name="RESTORE-MY-FILES.txt",
        file_size=sz1,
        mime_type="text/plain",
        encrypted_file_path=vpath1,
        is_encrypted=True,
        sha256_hash=h1["sha256"],
        md5_hash=h1["md5"],
        scan_status=scan1["verdict"],
        scan_report_json=json.dumps(scan1),
        uploaded_by_id=citizen.id
    )
    db.add(ev1)

    t1_1 = CaseTimeline(
        case_id=case1.id,
        actor_id=citizen.id,
        actor_name=citizen.full_name,
        actor_role="citizen",
        action="GRIEVANCE_FILED",
        notes="Grievance filed with initial ransom note exhibit."
    )
    t1_2 = CaseTimeline(
        case_id=case1.id,
        actor_id=None,
        actor_name="CyberShield Triage Agent",
        actor_role="ai_agent",
        action="AI_TRIAGE_COMPLETED",
        notes="Triaged as CRITICAL. Threat Score: 95/100. Extracted 1 BTC address, 1 TOR URL, 2 C2 IPs."
    )
    t1_3 = CaseTimeline(
        case_id=case1.id,
        actor_id=admin.id,
        actor_name=admin.full_name,
        actor_role="admin",
        action="OFFICER_ASSIGNED",
        notes="Assigned to Inspector Vikram Rathore for immediate digital forensics acquisition."
    )
    db.add_all([t1_1, t1_2, t1_3])

    # 3. Case 2: Telegram Task Scam
    c2_iocs = {
        "ips": [],
        "emails": ["support@global-hr-careers.org"],
        "urls": ["https://task-portal-reward99.in/v2"],
        "crypto_wallets": [],
        "phones": ["+91 91234 56789"],
        "upi_ids": ["merchant-taskpay@icici", "payout99@paytm"]
    }
    case2 = Case(
        case_number="CS-2026-7215",
        title="Part-time Work From Home Telegram Task Fraud",
        description=(
            "Complainant was approached on WhatsApp from +91 91234 56789 offering ₹5,000 daily for rating hotel listings. "
            "After initial small payout of ₹300, complainant was added to Telegram group and persuaded to invest into "
            "VIP Task Schemes via UPI transfer to merchant-taskpay@icici and payout99@paytm. Total debited: $4,850."
        ),
        category="financial_fraud",
        severity="high",
        status="assigned",
        financial_loss=4850.0,
        incident_date="2026-11-20",
        victim_name="Aarav Sharma",
        victim_contact="+91 98765 43210",
        suspect_details="WhatsApp handle +91 91234 56789, Telegram admin @GlobalHR_Task99",
        jurisdiction="Special Cyber Crime Cell, Zone 1",
        citizen_id=citizen.id,
        assigned_officer_id=officer.id,
        threat_score=78,
        iocs_json=json.dumps(c2_iocs),
        ai_triage_summary="HIGH SEVERITY: Multi-layered financial task fraud. Beneficiary UPI VPAs identified. Immediate Section 91 debit-freeze notice to payment gateways recommended."
    )
    db.add(case2)

    # 4. Case 3: Corporate Spear Phishing with Generated FIR
    c3_iocs = {
        "ips": ["194.26.29.112"],
        "emails": ["ceo-office@exec-secure-verify.com"],
        "urls": ["https://login-microsoft365-verify.com/auth"],
        "crypto_wallets": [],
        "phones": [],
        "upi_ids": []
    }
    case3 = Case(
        case_number="CS-2026-3304",
        title="Spear Phishing & Business Email Compromise (BEC) Wire Fraud",
        description=(
            "Finance department received spoofed email purportedly from CEO requesting urgent wire transfer of $120,000 "
            "for an overseas vendor contract. The email originated from lookalike domain exec-secure-verify.com hosted on 194.26.29.112."
        ),
        category="corporate_breach",
        severity="critical",
        status="fir_registered",
        financial_loss=120000.0,
        incident_date="2026-11-15",
        victim_name="Apex Logistics Financial Controller",
        victim_contact="+91 98111 22334",
        suspect_details="Domain registered via NameCheap with privacy protection, IP 194.26.29.112",
        jurisdiction="Directorate of Cyber Operations",
        citizen_id=citizen.id,
        assigned_officer_id=officer.id,
        threat_score=92,
        iocs_json=json.dumps(c3_iocs),
        ai_triage_summary="CRITICAL SEVERITY: High-value BEC wire fraud. Lookalike domain used for corporate impersonation. Formal FIR registered."
    )
    db.add(case3)
    db.flush()

    fir3 = FIRDraft(
        case_id=case3.id,
        fir_number="FIR/CYBER/2026/4109",
        police_station="Special Cyber Crime Police Station, Central Command",
        acts_and_sections="Section 66C (Identity Theft), Section 66D (Cheating by Impersonation) of IT Act 2000; Section 318(4) & Section 336 of BNS / Section 420 IPC",
        complainant_statement="The complainant reported unauthorized electronic deception and wire transfer fraud of $120,000.00 perpetrated through spoofed domain exec-secure-verify.com.",
        accused_details="Unknown cyber syndicate operating from IP 194.26.29.112, Lookalike Domain: exec-secure-verify.com",
        investigation_plan="1. Freeze beneficiary accounts under Section 91 CrPC.\n2. Requisition domain zone records and WHOIS history.\n3. Request IPDR telemetry from upstream ISP.",
        generated_by_ai=True
    )
    db.add(fir3)

    # 5. Case 4: Resolved Case
    c4_iocs = {
        "ips": [],
        "emails": [],
        "urls": ["https://instagram.com/fake_profile_test_99"],
        "crypto_wallets": [],
        "phones": ["+91 97777 88888"],
        "upi_ids": []
    }
    case4 = Case(
        case_number="CS-2026-1092",
        title="Social Media Impersonation and Extortion via Morphed Photos",
        description="Fake Instagram profile created using complainant's photos, demanding money to take it down.",
        category="cyber_harassment",
        severity="medium",
        status="resolved",
        financial_loss=500.0,
        incident_date="2026-11-05",
        victim_name="Riya Verma",
        victim_contact="+91 94444 55555",
        suspect_details="Instagram account @fake_profile_test_99 (now suspended)",
        jurisdiction="South District",
        citizen_id=citizen.id,
        assigned_officer_id=officer.id,
        threat_score=55,
        iocs_json=json.dumps(c4_iocs),
        ai_triage_summary="RESOLVED: Accused IP trace completed with Meta compliance. Profile taken down, undertaking executed."
    )
    db.add(case4)

    db.commit()
    print("[SEED] Successfully populated database with default accounts and 4 realistic cybercrime cases.")
