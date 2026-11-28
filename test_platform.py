import sys
import os
import io
import asyncio
from fastapi.testclient import TestClient

from backend.main import app
from backend.database import engine, Base, SessionLocal
from backend.seed_data import seed_database
from backend.scanner.virus_scanner import VirusScanner, EICAR_SIGNATURE
from backend.security.encryption import calculate_hashes, verify_evidence_integrity

def run_tests():
    print("=" * 60)
    print("  CYBERSHIELD.AI - COMPREHENSIVE END-TO-END VERIFICATION")
    print("=" * 60)

    # 1. Initialize DB and Seed
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()
    print("[✓] Database initialized and seeded successfully.")

    client = TestClient(app)

    # 2. Test Health Endpoint
    res = client.get("/api/health")
    assert res.status_code == 200, f"Health check failed: {res.text}"
    print("[✓] Health Check PASSED: ", res.json())

    # 3. Test Authentication for all 3 roles
    roles_credentials = [
        ("citizen@cybershield.ai", "Citizen@123", "citizen"),
        ("officer@cybershield.ai", "Officer@123", "officer"),
        ("admin@cybershield.ai", "Admin@123", "admin"),
    ]
    tokens = {}
    for email, password, expected_role in roles_credentials:
        login_res = client.post("/api/auth/login", json={"email": email, "password": password})
        assert login_res.status_code == 200, f"Login failed for {email}: {login_res.text}"
        data = login_res.json()
        assert data["user"]["role"] == expected_role
        tokens[expected_role] = data["access_token"]
        print(f"[✓] Auth PASSED for role [{expected_role.upper()}]: {data['user']['full_name']}")

    citizen_headers = {"Authorization": f"Bearer {tokens['citizen']}"}
    officer_headers = {"Authorization": f"Bearer {tokens['officer']}"}
    admin_headers = {"Authorization": f"Bearer {tokens['admin']}"}

    # 4. Test Grievance Submission with AI Triage
    grievance_payload = {
        "title": "Crypto Scam via Fake Telegram Investment Pool",
        "category": "crypto_fraud",
        "financial_loss": 8500.0,
        "incident_date": "2026-11-26",
        "description": "Scammer contacted on Telegram directing to deposit USDT to TRON address TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t from IP 192.88.99.1. Fake portal: https://super-crypto-rewards-ai.com.",
        "suspect_details": "Admin @CryptoKing99, TRON TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
        "victim_name": "Aarav Sharma",
        "victim_contact": "+91 98765 43210"
    }
    case_res = client.post("/api/cases", json=grievance_payload, headers=citizen_headers)
    assert case_res.status_code == 201, f"Create case failed: {case_res.text}"
    case_data = case_res.json()
    case_id = case_data["id"]
    print(f"[✓] Grievance Filing PASSED: Created #{case_data['case_number']}")
    print(f"    AI Triage Threat Score: {case_data['threat_score']}/100, Severity: {case_data['severity']}")
    assert case_data["threat_score"] >= 45

    # 5. Test Evidence Upload with AES-256 Encryption & Automatic Virus Scanning
    # Test A: Clean File
    clean_content = b"Transaction Receipt: $8500 transfer to TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t confirmed."
    upload_res = client.post(
        f"/api/evidence/upload/{case_id}",
        files={"file": ("receipt.pdf", io.BytesIO(clean_content), "application/pdf")},
        headers=citizen_headers
    )
    assert upload_res.status_code == 201, f"Upload clean evidence failed: {upload_res.text}"
    ev_data = upload_res.json()
    assert ev_data["is_encrypted"] is True
    assert ev_data["scan_status"] == "clean"
    clean_ev_id = ev_data["id"]
    print(f"[✓] Evidence Upload PASSED: Encrypted with AES-256, SHA-256: {ev_data['sha256_hash'][:24]}...")
    print(f"    Virus Scan Verdict: [{ev_data['scan_status'].upper()}]")

    # Test B: Malware EICAR Detection Check
    eicar_content = EICAR_SIGNATURE
    eicar_res = client.post(
        f"/api/evidence/upload/{case_id}",
        files={"file": ("sample_malware.exe", io.BytesIO(eicar_content), "application/octet-stream")},
        headers=citizen_headers
    )
    assert eicar_res.status_code == 201
    eicar_ev = eicar_res.json()
    assert eicar_ev["scan_status"] == "infected"
    print(f"[✓] Automatic Malware Scanner PASSED: Detected verdict [{eicar_ev['scan_status'].upper()}] for EICAR sample.")

    # 6. Test Forensic Hash Integrity Verification (Tamper Detection)
    verify_res = client.post(f"/api/evidence/{clean_ev_id}/verify-integrity", headers=officer_headers)
    assert verify_res.status_code == 200
    v_data = verify_res.json()
    assert v_data["is_valid"] is True
    assert v_data["status"] == "VERIFIED"
    print(f"[✓] Forensic Hash Integrity Verification PASSED: {v_data['message']}")

    # 7. Test Decrypted Download
    dl_res = client.get(f"/api/evidence/{clean_ev_id}/download", headers=officer_headers)
    assert dl_res.status_code == 200
    assert dl_res.content == clean_content
    print("[✓] Decrypted Stream Download PASSED: Decrypted payload bit-for-bit identical to original.")

    # 8. Test Agentic AI Forensics
    forensics_res = client.post(f"/api/ai/cases/{case_id}/forensics", headers=officer_headers)
    assert forensics_res.status_code == 200
    f_data = forensics_res.json()
    assert len(f_data["exhibits"]) > 0
    print(f"[✓] AI Forensics Agent PASSED: Analyzed {f_data['evidence_analyzed_count']} exhibits. Entropy calculated.")

    # 9. Test Agentic FIR Drafter
    fir_res = client.post(f"/api/ai/cases/{case_id}/generate-fir", headers=officer_headers)
    assert fir_res.status_code == 200
    fir_data = fir_res.json()
    assert "Section 66" in fir_data["acts_and_sections"]
    print(f"[✓] AI Legal FIR Drafter PASSED: Generated FIR #{fir_data['fir_number']}")
    print(f"    Sections: {fir_data['acts_and_sections']}")

    # 10. Test Case Status Transition by Officer
    status_res = client.patch(
        f"/api/cases/{case_id}/status",
        json={"status": "under_investigation", "notes": "Subpoena dispatched to registrar"},
        headers=officer_headers
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "under_investigation"
    print("[✓] Case Status Transition PASSED: New status 'under_investigation'")

    # 11. Test Citizen AI Copilot Chat
    chat_res = client.post(
        "/api/ai/citizen-copilot",
        json={"message": "I sent money to a fake investment manager on Telegram. How do I get it back?"},
        headers=citizen_headers
    )
    assert chat_res.status_code == 200
    chat_data = chat_res.json()
    assert "1930" in chat_data["reply"] or "bank" in chat_data["reply"].lower()
    print("[✓] Citizen AI Copilot Chat PASSED: Response returned with emergency guidance.")

    # 12. Test Admin Analytics Dashboard
    analytics_res = client.get("/api/analytics/dashboard", headers=admin_headers)
    assert analytics_res.status_code == 200
    ad = analytics_res.json()
    assert ad["kpis"]["total_cases"] >= 5
    assert ad["kpis"]["total_evidence_secured"] >= 3
    print(f"[✓] Admin Analytics Dashboard PASSED:")
    print(f"    Total Cases: {ad['kpis']['total_cases']}, Clearance Rate: {ad['kpis']['clearance_rate_pct']}%, Loss: ${ad['kpis']['total_loss_amount']:,.2f}")

    print("\n" + "=" * 60)
    print("  ALL 12/12 END-TO-END INTEGRATION TESTS PASSED WITH 100% SUCCESS!")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
