<div align="center">
<img width="324" height="308" alt="WhatsApp Image 2026-11-27 at 8 57 18 PM" src="https://github.com/user-attachments/assets/30bc2d71-151d-4ba4-aac2-791e3f5a1e5b" />

# 🛡️ CyberShield-Ai
### India's First AI-Powered Cybercrime Grievance & Digital Forensics Portal

[[https://img.shields.io/badge/License-MIT-blue.svg]](https://opensource.org/licenses/MIT)
[[https://img.shields.io/badge/AI%20Engine-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white]](https://deepmind.google/technologies/gemini/)
[[https://img.shields.io/badge/Tracking-Live%20WebSockets-00C853]](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
[[https://img.shields.io/badge/Evidence%20Vault-AES--256%20Encrypted-critical]](#%EF%B8%8F-security--chain-of-custody)

**Turning hours of manual cybercrime reporting into seconds of intelligent, forensic-ready action.**

[Overview](#-overview) • [Why CyberShield-Ai](#-why-cybershield-ai-legacy-vs-next-gen) • [Core Features](#-pioneering-features) • [Architecture](#-architecture--tech-stack) • [Getting Started](#-getting-started)

</div>

---

## 📌 Overview

**CyberShield-Ai** is a pioneering next-generation cybercrime grievance redressal platform built to bridge the gap between distressed citizens and cyber forensics teams. Unlike conventional static complaint forms that leave victims in the dark for weeks, CyberShield-Ai leverages **Google Gemini AI**, **real-time WebSockets**, and a **military-grade encrypted evidence vault** to triage threats instantly, preserve tamper-proof digital evidence, and stream live investigation updates.

---

## ⚡ Why CyberShield-Ai? (Legacy vs. Next-Gen)

Traditional grievance portals were built as passive data-entry forms. CyberShield-Ai is built as an **active, intelligent defense and forensics pipeline**:

| Capability | 🏛️ Legacy Grievance Portals | 🛡️ CyberShield-Ai |
| :--- | :--- | :--- |
| **Complaint Intake** | Static, confusing multi-page forms with manual categorization | **Real-Time AI Triage** that auto-classifies crime type, urgency, and applicable sections |
| **Evidence Handling** | Unencrypted file uploads prone to tampering or metadata loss | **Military-Grade Encrypted Vault** with SHA-256 cryptographic hashing for chain-of-custody |
| **Forensic Analysis** | Manual review taking days or weeks before initial inspection | **Gemini-Driven Forensics** for instant phishing URL, screenshot, log, and scam pattern analysis |
| **Case Tracking** | Static ticket numbers with zero real-time visibility | **Live WebSocket Tracking** for instant status transitions, officer notes, and alerts |
| **Prioritization** | First-in, first-out queue regardless of financial or safety risk | **Automated Severity Scoring** to escalate active financial fraud & critical threats immediately |

---

## 🚀 Pioneering Features

### 1. 🧠 Real-Time AI Triage & Severity Scoring
- **Instant Threat Classification:** Automatically identifies phishing, UPI/banking fraud, identity theft, ransomware, social media impersonation, and cyberbullying from natural-language descriptions.
- **Dynamic Priority Routing:** Assigns a real-time risk score (Critical, High, Medium, Low) so active financial drains and time-sensitive breaches reach response teams immediately.
- **Smart Guided Intake:** Eliminates user confusion by extracting key indicators (transaction IDs, suspect handles, timestamps, URLs) directly from victim narratives.

### 2. 🔍 Gemini-Driven Digital Forensics
- **Multimodal Evidence Inspection:** Analyzes uploaded screenshots, suspicious emails, SMS headers, QR codes, and system logs using Google Gemini.
- **IOC Extraction:** Automatically extracts Indicators of Compromise (malicious URLs, IP addresses, domain patterns, wallet/UPI IDs) into structured forensic summaries.
- **Actionable Investigator Briefs:** Generates concise, ready-to-act technical briefs so cyber officers spend time investigating rather than sifting through raw attachments.

### 3. 🔐 Military-Grade Encrypted Evidence Vault
- **End-to-End Encryption:** Secures sensitive victim documents, financial statements, and screenshots using **AES-256** encryption at rest.
- **Tamper-Proof Chain of Custody:** Computes **SHA-256** cryptographic hashes upon upload to verify evidence integrity from submission through legal proceedings.
- **Zero-Trust Access Control:** Role-based access ensures only authorized investigators and verified case owners can inspect protected artifacts.

### 4. 📡 Live WebSocket Case Tracking
- **Zero-Refresh Updates:** Powered by persistent WebSocket connections for sub-second status updates as cases move from *Submitted → AI Triaged → Under Investigation → Resolved*.
- **Real-Time Alerts:** Instant notifications when an investigator requests additional evidence, flags a critical IOC, or updates case milestones.

---

## 🏗️ Architecture & Tech Stack

```text
┌─────────────────────┐      WebSockets / HTTPS      ┌──────────────────────────┐
│   Citizen & Officer │ ◄──────────────────────────► │   Backend API & Socket   │
│   Web Portal (UI)   │                              │         Server           │
└─────────────────────┘                              └────────────┬─────────────┘
                                                                  │
                        ┌─────────────────────────────────────────┼─────────────────────────────┐
                        ▼                                         ▼                             ▼
           ┌─────────────────────────┐             ┌──────────────────────────┐    ┌─────────────────────────┐
           │   Google Gemini Engine  │             │  AES-256 Evidence Vault  │    │   Case & Audit Store    │
           │  (Triage & Forensics)   │             │   (SHA-256 Integrity)    │    │  (Real-Time Telemetry)  │
           └─────────────────────────┘             └──────────────────────────┘    └─────────────────────────┘
```

- **Frontend:** Modern responsive web interface with real-time state sync
- **Backend & Real-Time Layer:** REST API + WebSocket server for live bidirectional updates
- **AI & Forensics Engine:** Google Gemini API for multimodal analysis, triage, and IOC extraction
- **Security Layer:** AES-256 encryption, SHA-256 integrity hashing, and role-based access control

---

## 🛠️ Getting Started

### Prerequisites
- Node.js (v18+) / Python (v3.10+) *(depending on your active runtime)*
- Google Gemini API Key
- Environment configuration for database & encryption keys

### Installation

1. **Clone the repository**
   ```bash
   git clone [https://github.com/](https://github.com/)<your-username>/CyberShield-Ai.git
   cd CyberShield-Ai
   ```

2. **Configure environment variables**
   Create a `.env` file in the root directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   VAULT_ENCRYPTION_KEY=your_32_byte_aes_256_key
   DATABASE_URL=your_database_connection_string
   WEBSOCKET_PORT=8080
   ```

3. **Install dependencies & run**
   ```bash
   npm install
   npm run dev
   ```
   *(If your backend uses Python/FastAPI, install via `pip install -r requirements.txt` and start the server.)*

---

## 🛡️ Security & Compliance Principles

- **Privacy-First Handling:** Sensitive PII and financial records are isolated and encrypted before storage.
- **Auditability:** Every evidence access and status transition is logged with immutable timestamps.
- **Responsible AI:** AI outputs assist triage and forensic summarization while keeping final investigative decisions with human officers.

---

## 🤝 Contributing

Contributions that strengthen cyber defense, improve forensic accuracy, or enhance accessibility are welcome:
1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

<div align="center">
  <sub>Built with ❤️ to make India's cyberspace safer, faster, and more resilient.</sub>
</div>
