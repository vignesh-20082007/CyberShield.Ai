# 🛡️ CyberShield.Ai

> **Next-Generation Cybercrime Investigation & AI Evidence Analysis Platform**  
> Built for citizens, forensic investigators, and law enforcement agencies. Compliant with IT Act 2000 & criminal cyber statutes.

---

## 🚀 Key Architectural Highlights

- **Frontend**: **React 19** with **Vite**, **Tailwind CSS**, and **Lucide Icons** — high-contrast cyber-tech dark UI, real-time WebSocket toast notifications, and interactive dashboards.
- **Backend**: **FastAPI** with Python 3.12 — async WebSocket connection manager, REST endpoints, dependency injection with RBAC authentication.
- **Database**: **PostgreSQL** (Docker) with transparent **SQLite** fallback for zero-configuration instant local development.
- **Role-Based Access Control (RBAC)**:
  - 🛡️ **Citizen**: File grievances, track complaint timeline, upload encrypted exhibits, consult AI Victim Copilot.
  - 👮 **Law Enforcement Officer**: Manage case queues, inspect chain of custody, verify SHA-256 hash integrity, run AI Forensics, draft legal FIRs.
  - 👑 **Admin**: Executive command dashboard, crime distribution metrics, antivirus detection rates, officer allocation.
- **Evidence Vault & Security**:
  - **AES-256 Authenticated Encryption at Rest** (`cryptography.fernet`).
  - **Immutable SHA-256 & MD5 Cryptographic Digests** with live anti-tamper recalculation.
  - **Integrated Deep Virus & Malware Scanner**: Checks disguised PE headers, suspicious script payloads (PowerShell/VBA macros), ransomware notes, and EICAR signatures.
- **Agentic AI Investigation System**:
  - **Triage & Classification Agent**: Categorizes crime types, scores threat urgency (1-100), and extracts technical IOCs (IPs, crypto wallets, URLs, emails, phone handles, UPI VPAs).
  - **Forensics Agent**: Performs Shannon entropy calculation on evidence payloads and correlates IOCs with Cyber Threat Intelligence (CTI).
  - **Investigation & Legal FIR Drafter Agent**: Synthesizes case facts into formal electronic First Information Reports (FIR) mapped to statutory sections (IT Act §66C/66D/43, BNS §318(4) Cheating, §336 Forgery). Formulates 5-step Law Enforcement Action Plans (Section 91 CrPC bank freezes, ISP preservation).
  - **Citizen AI Copilot**: Empathetic, real-time crisis assistant for immediate damage containment (card blocking, 1930 helpline routing).

---

## 🔑 Pre-Seeded Demo Accounts

You can test all 3 user roles immediately using the quick switcher in the top navigation bar or the sign-in modal:

| Role | Email | Password | Identity |
| :--- | :--- | :--- | :--- |
| **Citizen** | `citizen@cybershield.ai` | `Citizen@123` | Aarav Sharma (Victim of task & ransomware attacks) |
| **Officer** | `officer@cybershield.ai` | `Officer@123` | Inspector Vikram Rathore (`CYBER-INV-4091`) |
| **Admin** | `admin@cybershield.ai` | `Admin@123` | Deputy Commissioner Priya Menon (`CYBER-HQ-001`) |

---

## 📋 Pre-Seeded Cybercrime Cases

1. **`CS-2026-8941`** — *Ransomware Extortion Attack on Metro Care Diagnostics Clinic*  
   - **Severity**: Critical (Threat Score: 95/100)
   - **Extracted IOCs**: Bitcoin Wallet `bc1q9v89f7x6e5w4d3c2b1a0z9y8x7w6v5u4t3`, C2 IP `185.220.101.5`, Tor Portal.
   - **Evidence Exhibit**: `RESTORE-MY-FILES.txt` (AES-256 Encrypted in Vault).

2. **`CS-2026-7215`** — *Part-time Work From Home Telegram Task Fraud*  
   - **Severity**: High (Threat Score: 78/100) | Loss: $4,850.00
   - **Extracted IOCs**: WhatsApp `+91 91234 56789`, VPA `merchant-taskpay@icici`.

3. **`CS-2026-3304`** — *Spear Phishing & Business Email Compromise (BEC) Wire Fraud*  
   - **Severity**: Critical (Threat Score: 92/100) | Loss: $120,000.00
   - **Pre-generated FIR**: `FIR/CYBER/2026/4109` with Section 91 preservation mandates.

4. **`CS-2026-1092`** — *Social Media Impersonation and Extortion via Morphed Photos*  
   - **Status**: Resolved | Accused trace completed with Meta compliance.

---

## ⚡ Quickstart Guide

### 1. Run with Local Python & Vite (Instant Setup)

#### Step 1: Start the FastAPI Backend
```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
*The database and seed archives will auto-initialize on startup.*

#### Step 2: Start the React Frontend
```powershell
cd frontend
pnpm dev
```
*Open [http://localhost:5173](http://localhost:5173) in your browser.*

---

### 2. Run with Docker Compose (PostgreSQL + API + Frontend)

```bash
docker-compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API Docs: `http://localhost:8000/docs`
- PostgreSQL: `localhost:5432` (User: `postgres`, DB: `cybershield`)

---

### 3. Run Automated Integration Verification

Execute the comprehensive 12-stage end-to-end test suite:
```powershell
python test_platform.py
```

---

## 🔒 Forensic Evidence Integrity Protocol

```
[ Citizen Upload ] 
       │
       ▼
[ Virus & Malware Heuristic Scanner ] ──► (Infected -> Quarantine Alert)
       │
       ▼ (Clean / Suspicious)
[ SHA-256 & MD5 Cryptographic Digests Calculated ] ──► (Recorded in DB)
       │
       ▼
[ AES-256-GCM Encryption ] ──► (Stored in /backend/encrypted_vault/)
       │
       ▼
[ Officer Anti-Tamper Re-verification ] ──► (Decrypted in-memory -> SHA-256 Re-checked)
                                            Matches ? 🟢 VERIFIED : 🔴 TAMPERED
```

---

## 📡 Real-Time WebSocket Channel Specification

- Global Dashboard Stream: `ws://127.0.0.1:8000/ws/global`
- Case Specific Stream: `ws://127.0.0.1:8000/ws/cases/{case_id}`

### Broadcast Events:
- `NEW_CASE_FILED`: Real-time notification when citizen registers a grievance.
- `CASE_STATUS_UPDATED`: Instant push to citizen when officer advances case status.
- `EVIDENCE_UPLOADED`: Alerts when new exhibits are AES-256 encrypted and sealed.
- `INTEGRITY_VERIFIED`: Forensic cryptographic proof broadcast.
- `FIR_REGISTERED`: Formal electronic FIR draft registration broadcast.
