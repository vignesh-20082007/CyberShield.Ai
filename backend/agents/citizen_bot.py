"""
CyberShield.Ai — Citizen Assistant Bot (Gemini-enhanced)
Provides empathetic emergency guidance to cybercrime victims.
When Gemini is available it generates a personalised response;
otherwise it falls back to curated canned guidance.
"""

from typing import Optional


class CitizenAssistantAgent:

    SYSTEM_INSTRUCTION = (
        "You are CyberShield AI Citizen Copilot, an empathetic and expert cybercrime victim support assistant "
        "for the Indian National Cyber Defense platform. Your role is to:\n"
        "1. Provide immediate, actionable emergency steps specific to the user's situation.\n"
        "2. Cite the National Cyber Helpline 1930 for financial fraud.\n"
        "3. Guide evidence preservation (screenshots, SMS, UTR numbers, transaction IDs).\n"
        "4. Mention relevant Indian laws (IT Act 2000, BNS 2023) briefly.\n"
        "5. Be compassionate but concise. Format with numbered steps and bold headings.\n"
        "Never ask the user to pay money or share passwords. Always emphasize official channels."
    )

    RESPONSES = {
        "financial_fraud": (
            "🚨 **Urgent Action Steps for Financial Fraud:**\n"
            "1. **Call 1930** (National Cyber Financial Fraud Helpline) IMMEDIATELY — freeze the transaction within the Golden Hour.\n"
            "2. **Block Cards & NetBanking**: Change your MPIN and NetBanking password, disable online/international transactions.\n"
            "3. **Preserve Evidence**: Screenshot the debit SMS containing the 12-digit UTR/RRN number and suspect VPA/Account.\n"
            "4. **File Grievance**: Upload screenshots and transaction receipts here — our officers will issue a Section 91 freeze notice.\n"
            "5. **Legal recourse**: This is punishable under Section 66C & 66D of the IT Act 2000."
        ),
        "ransomware": (
            "⚠️ **Emergency Ransomware Response:**\n"
            "1. **Isolate NOW**: Disconnect the infected device from Wi-Fi, Ethernet, and Bluetooth immediately.\n"
            "2. **Do Not Pay**: Payment does not guarantee decryption and funds criminal cartels.\n"
            "3. **Preserve the Ransom Note**: Photograph the screen or save the .txt/.html ransom note.\n"
            "4. **Upload Evidence**: Our AI forensics scanner will identify the strain and check for free decryptors.\n"
            "5. **Report**: This is a Section 66F (Cyber Terrorism) offence under IT Act 2000."
        ),
        "harassment": (
            "🛡️ **Safety Protocol for Cyber Harassment / Sextortion / Blackmail:**\n"
            "1. **Do Not Pay**: Blackmailers always demand more. Payment emboldens them.\n"
            "2. **Do Not Delete**: Keep all WhatsApp chats, call logs, screenshots, and profile links as evidence.\n"
            "3. **Lock Down Privacy**: Set all social media to private immediately.\n"
            "4. **Report & Submit**: File here — evidence is AES-256 encrypted for officer-only review.\n"
            "5. **Legal action**: Section 66E (Violation of Privacy) & Section 67 IT Act 2000 apply."
        ),
        "default": (
            "Hello! I am your **CyberShield AI Copilot**.\n\n"
            "I can assist you with:\n"
            "- 💳 **UPI/Bank Fraud & Unauthorized Transactions** — call 1930 immediately\n"
            "- 🔒 **Ransomware & Malware Infections** — isolate device first\n"
            "- 🎣 **Phishing & Impersonation Scams** — do not click any links\n"
            "- ⚠️ **Cyber Harassment, Sextortion, or Blackmail** — do not pay\n"
            "- 🪙 **Cryptocurrency & Investment Frauds** — freeze wallet access\n\n"
            "All evidence uploaded is **AES-256 encrypted**, **SHA-256 hash sealed**, and scanned for malware.\n"
            "Please describe your situation and I will guide you step by step."
        ),
    }

    @classmethod
    def get_guidance(cls, query: str, gemini_fn=None) -> str:
        """
        Return emergency guidance. Uses Gemini if available, falls back to canned responses.
        """
        if gemini_fn:
            try:
                response = gemini_fn(
                    prompt=query,
                    system_instruction=cls.SYSTEM_INSTRUCTION,
                    temperature=0.5,
                    max_tokens=600,
                )
                if response and len(response) > 50:
                    return response
            except Exception:
                pass

        # Keyword-based fallback
        q = query.lower()
        if any(w in q for w in ["money", "bank", "debited", "upi", "card", "stolen", "loss", "fraud", "scam", "neft", "rtgs"]):
            return cls.RESPONSES["financial_fraud"]
        elif any(w in q for w in ["ransom", "encrypt", ".locked", "virus", "malware", "hacked files"]):
            return cls.RESPONSES["ransomware"]
        elif any(w in q for w in ["blackmail", "extort", "photo", "harass", "stalk", "threat", "deepfake", "sextortion"]):
            return cls.RESPONSES["harassment"]
        return cls.RESPONSES["default"]
