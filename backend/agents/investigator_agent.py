"""
CyberShield.Ai — Investigator Agent (Gemini-enhanced)
Drafts formal FIRs, maps IT Act / BNS statutory sections,
and builds AI-powered investigation plans when Gemini is available.
"""

import datetime
import random
from typing import Dict, Any, Optional


class InvestigatorAgent:

    @classmethod
    def generate_fir(
        cls,
        case: Any,
        citizen_name: str,
        officer_name: str,
        iocs: Dict[str, Any] = None,
        gemini_fn=None,          # optional call_gemini reference
    ) -> Dict[str, Any]:
        year = datetime.datetime.utcnow().year
        fir_number = f"FIR/CYBER/{year}/{random.randint(1000, 9999)}"
        police_station = "Special Cyber Crime Police Station, Central Command"

        cat = (case.category or "financial_fraud").lower()
        if "financial" in cat or "crypto" in cat:
            sections = (
                "Section 66C (Identity Theft), Section 66D (Cheating by Personation using computer resource) "
                "of Information Technology Act 2000; read with Section 318(4) (Cheating) & "
                "Section 336 (Forgery) of Bharatiya Nyaya Sanhita (BNS) / Section 420 IPC."
            )
        elif "ransomware" in cat or "corporate" in cat:
            sections = (
                "Section 43 (Damage to computer system), Section 66 (Computer related offences), "
                "Section 66F (Cyber Terrorism / Extortion) of IT Act 2000; "
                "read with Extortion and Criminal Conspiracy provisions of BNS."
            )
        elif "harassment" in cat or "identity" in cat:
            sections = (
                "Section 66E (Violation of Privacy), Section 67 (Publishing obscene information in electronic form) "
                "of IT Act 2000; read with Section 356 (Defamation / Cyberstalking) & "
                "Criminal Intimidation provisions of BNS."
            )
        elif "phishing" in cat:
            sections = (
                "Section 66C (Identity Theft), Section 66D (Cheating by Personation) of IT Act 2000; "
                "read with Section 318 BNS (Cheating) and Section 465 IPC (Forgery)."
            )
        else:
            sections = (
                "Section 66 (Computer Related Offences), Section 66D of IT Act 2000; "
                "read with applicable criminal fraud laws under BNS 2023."
            )

        ioc_summary = []
        if iocs:
            if iocs.get("ips"):      ioc_summary.append(f"Originating IP Addresses: {', '.join(iocs['ips'][:3])}")
            if iocs.get("crypto_wallets"): ioc_summary.append(f"Destination Crypto Wallets: {', '.join(iocs['crypto_wallets'][:2])}")
            if iocs.get("upi_ids"):  ioc_summary.append(f"Beneficiary UPI Handles: {', '.join(iocs['upi_ids'][:3])}")
            if iocs.get("emails"):   ioc_summary.append(f"Suspect Email IDs: {', '.join(iocs['emails'][:3])}")
            if iocs.get("urls"):     ioc_summary.append(f"Phishing Infrastructure: {', '.join(iocs['urls'][:2])}")

        accused_details = (
            case.suspect_details if case.suspect_details else
            ("Unknown cyber syndicate. Technical trace points: " + ("; ".join(ioc_summary) if ioc_summary else "Trace pending."))
        )

        # Try Gemini-enhanced FIR sections
        if gemini_fn:
            try:
                prompt = (
                    f"You are a cybercrime legal expert drafting an FIR for Indian courts. "
                    f"Based on the case below, provide ONLY the exact Indian legal sections (IT Act 2000, BNS 2023, IPC) "
                    f"that apply, in one paragraph. Be precise and cite section numbers.\n\n"
                    f"Crime Category: {cat.replace('_', ' ').title()}\n"
                    f"Case Summary: {case.description[:400]}\n"
                    f"Financial Loss: ₹{getattr(case, 'financial_loss', 0):,.0f}\n"
                    f"Suspect Details: {accused_details[:200]}\n\n"
                    f"Legal Sections:"
                )
                ai_sections = gemini_fn(prompt, temperature=0.2, max_tokens=350)
                if ai_sections and len(ai_sections) > 30:
                    sections = ai_sections.strip()
            except Exception:
                pass

        statement = (
            f"The complainant, {citizen_name}, lodged grievance regarding {case.category.replace('_', ' ').title()} "
            f"on or around {case.incident_date or 'the recent period'}. "
            f"Total monetary/operational impact: ₹{getattr(case, 'financial_loss', 0.0):,.2f}. "
            f"Victim's account: \"{case.description}\""
        )

        # Try Gemini-enhanced investigation plan
        default_plan = (
            "1. SECTION 91 NOTICE: Issue urgent legal requisition to beneficiary bank/payment gateway "
            "to freeze debited funds and provide KYC & IP transaction logs.\n"
            "2. ISP PRESERVATION: Requisition IPDR & Carrier NAT logs from Telecom Service Providers.\n"
            "3. REGISTRAR TAKEDOWN: Submit abuse takedown order and WHOIS history requisition for fraudulent domains.\n"
            "4. CRYPTO TRACE: Submit wallet addresses to Chainalysis/Crystal Blockchain for CEX off-ramp identification.\n"
            "5. EVIDENCE INTEGRITY: Execute cryptographic hash verification per Section 65B IT Act standards."
        )

        if gemini_fn:
            try:
                prompt = (
                    f"As a senior cybercrime investigator, write a detailed 5-step investigation plan for:\n"
                    f"Crime: {cat.replace('_', ' ').title()}\n"
                    f"Case: {case.description[:300]}\n"
                    f"IOCs found: {'; '.join(ioc_summary) if ioc_summary else 'None yet'}\n"
                    f"Financial loss: ₹{getattr(case, 'financial_loss', 0):,.0f}\n\n"
                    f"Write a numbered 5-step investigation plan with legal citations:"
                )
                ai_plan = gemini_fn(prompt, temperature=0.5, max_tokens=600)
                if ai_plan and len(ai_plan) > 100:
                    default_plan = ai_plan.strip()
            except Exception:
                pass

        return {
            "fir_number": fir_number,
            "police_station": police_station,
            "acts_and_sections": sections,
            "complainant_statement": statement,
            "accused_details": accused_details,
            "investigation_plan": default_plan,
            "investigating_officer": officer_name or "Assigned Cyber Cell Inspector",
            "date_of_registration": datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        }
