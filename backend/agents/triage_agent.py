"""
CyberShield.Ai — Agentic Triage Agent (Gemini-enhanced)
Classifies cybercrime, scores threat severity, and extracts IOCs.
When Gemini is available the AI also generates a rich natural-language triage summary.
"""

import re
import os
import json
from typing import Dict, Any, List, Optional


class TriageAgent:
    IPV4_REGEX = r"\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b"
    EMAIL_REGEX = r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b"
    URL_REGEX = r"https?://(?:[-\w.]|(?:%[\da-fA-F]{2}))+[^\s]*"
    PHONE_REGEX = r"(?:\+?\d{1,3}[-.\\s]?)?\(?\d{3}\)?[-.\\s]?\d{3}[-.\\s]?\d{4}\b"
    BTC_REGEX = r"\b(?:[13][a-km-zA-HJ-NP-Z1-9]{25,34}|bc1[a-z0-9]{39,59})\b"
    ETH_REGEX = r"\b0x[a-fA-F0-9]{40}\b"
    TRON_REGEX = r"\bT[A-Za-z1-9]{33}\b"
    UPI_REGEX = r"\b[a-zA-Z0-9.\-_]{2,49}@[a-zA-Z]{2,}\b"

    CATEGORY_KEYWORDS = {
        "ransomware_malware": ["ransom", "encrypt", ".locked", "decryptor", "malware", "trojan", "virus",
                                "pay bitcoin", "tor browser", "lockbit", "blackcat", "wannacry"],
        "financial_fraud": ["bank", "upi", "unauthorized transaction", "card debited", "otp fraud",
                            "netbanking", "cheated money", "investment fraud", "part time job scam",
                            "task scam", "trading fraud", "neft", "rtgs", "ifsc"],
        "phishing_scam": ["fake link", "phishing", "sms link", "click link", "spoofed website",
                          "kyc update", "electricity bill link", "gift voucher", "fake login", "credential"],
        "identity_theft": ["impersonat", "fake profile", "stolen identity", "aadhar misuse",
                           "pan card", "sim swap", "social media hacked", "hacked account", "account takeover"],
        "cyber_harassment": ["blackmail", "extortion", "threat", "harass", "stalking", "morphed photo",
                             "deepfake", "sextortion", "defamation", "abusive messages", "revenge porn"],
        "crypto_fraud": ["crypto", "bitcoin", "binance", "metamask", "fake wallet", "usdt scam",
                         "telegram crypto", "mining pool", "airdrop scam", "nft fraud"],
        "corporate_breach": ["database leaked", "api key exposed", "server compromised", "insider threat",
                             "data exfiltration", "customer data stolen", "ddos", "ransomware attack on"],
    }

    @classmethod
    def extract_iocs(cls, text: str) -> Dict[str, List[str]]:
        if not text:
            return {"ips": [], "emails": [], "urls": [], "phones": [], "crypto_wallets": [], "upi_ids": []}
        ips = [ip for ip in re.findall(cls.IPV4_REGEX, text)
               if not ip.startswith(("0.", "255.", "127.", "192.168.", "10."))]
        emails = list(set(re.findall(cls.EMAIL_REGEX, text)))
        urls = list(set(re.findall(cls.URL_REGEX, text)))
        crypto = list(set(re.findall(cls.BTC_REGEX, text) + re.findall(cls.ETH_REGEX, text) + re.findall(cls.TRON_REGEX, text)))
        common_domains = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com", "proton.me"}
        upi_ids = [u for u in re.findall(cls.UPI_REGEX, text) if not any(u.endswith("@" + d) for d in common_domains)]
        phones = list(set(re.findall(cls.PHONE_REGEX, text)))
        return {"ips": ips, "emails": emails, "urls": urls, "phones": phones, "crypto_wallets": crypto, "upi_ids": upi_ids}

    @classmethod
    def classify_and_score(
        cls,
        title: str,
        description: str,
        financial_loss: float = 0.0,
        evidence_count: int = 0,
        gemini_fn=None,          # optional call_gemini reference
    ) -> Dict[str, Any]:
        full_text = f"{title} {description}".lower()

        # Category scoring
        category_scores = {cat: 0 for cat in cls.CATEGORY_KEYWORDS}
        for cat, kws in cls.CATEGORY_KEYWORDS.items():
            for kw in kws:
                if kw in full_text:
                    category_scores[cat] += 2
        best_category = max(category_scores, key=category_scores.get)
        if category_scores[best_category] == 0:
            best_category = "financial_fraud" if financial_loss > 0 else "other"

        # Threat scoring
        base_score = 30
        if financial_loss > 500000: base_score += 45
        elif financial_loss > 100000: base_score += 35
        elif financial_loss > 10000: base_score += 25
        elif financial_loss > 1000: base_score += 12

        if any(w in full_text for w in ["sextortion", "deepfake", "blackmail", "revenge porn"]): base_score += 35
        if any(w in full_text for w in ["ransomware", "lockbit", ".locked", "wannacry"]): base_score += 40
        if any(w in full_text for w in ["sim swap", "account takeover", "aadhar misuse"]): base_score += 20
        if evidence_count > 0: base_score += min(10, evidence_count * 3)

        iocs = cls.extract_iocs(full_text)
        total_iocs = sum(len(v) for v in iocs.values())
        base_score += min(15, total_iocs * 3)
        threat_score = min(100, max(15, base_score))

        if threat_score >= 80: severity = "critical"
        elif threat_score >= 60: severity = "high"
        elif threat_score >= 40: severity = "medium"
        else: severity = "low"

        # Gemini-enhanced summary
        ai_summary = None
        if gemini_fn:
            try:
                prompt = (
                    f"You are a cybercrime triage AI. Analyze this case and give a 2-3 sentence "
                    f"professional triage summary for law enforcement.\n\n"
                    f"Crime Category: {best_category.replace('_', ' ').title()}\n"
                    f"Severity: {severity.upper()} (Threat Score {threat_score}/100)\n"
                    f"Financial Loss: ₹{financial_loss:,.0f}\n"
                    f"Case Title: {title}\n"
                    f"Case Description: {description[:500]}\n"
                    f"Extracted IOCs: {total_iocs} total\n\n"
                    f"Write the triage summary starting with 'Case triaged as [CATEGORY]':"
                )
                ai_summary = gemini_fn(prompt, temperature=0.4, max_tokens=300)
            except Exception:
                pass

        if not ai_summary:
            ai_summary = (
                f"Case triaged as [{best_category.upper().replace('_', ' ')}] with {severity.upper()} severity "
                f"(Threat Score: {threat_score}/100). "
                f"Financial exposure: ₹{financial_loss:,.2f}. "
                f"Detected {total_iocs} IOCs (IPs: {len(iocs['ips'])}, URLs: {len(iocs['urls'])}, "
                f"Crypto Wallets: {len(iocs['crypto_wallets'])}, Phones/Handles: {len(iocs['phones']) + len(iocs['upi_ids'])}). "
                f"Priority handling recommended."
            )

        return {
            "category": best_category,
            "severity": severity,
            "threat_score": threat_score,
            "iocs": iocs,
            "ai_triage_summary": ai_summary,
        }
