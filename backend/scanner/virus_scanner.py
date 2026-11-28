import re
import datetime
from typing import Dict, Any, List

EICAR_SIGNATURE = b"X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"

SUSPICIOUS_SCRIPT_PATTERNS = [
    (rb"(?i)powershell(\.exe)?\s+(-[a-z\s]*enc|\-w\s+hidden|\-nop)", "Obfuscated PowerShell Execution Command"),
    (rb"(?i)invoke-expression|iex\s*\(", "In-Memory Script Execution (Invoke-Expression)"),
    (rb"(?i)downloadstring|downloaddata", "Malicious Remote Payload Downloader (WebClient)"),
    (rb"(?i)wscript\.shell|shell\.application", "Windows Script Host Shell Execution Hook"),
    (rb"(?i)auto_open|autoexec|document_open|workbook_open", "VBA Malicious Macro Execution Vector"),
    (rb"(?i)eval\s*\(\s*base64_decode", "PHP Web Shell / Obfuscated Backdoor Vector"),
    (rb"(?i)all\s+your\s+files\s+(have\s+been|are)\s+encrypted", "Known Ransomware Note Extortion Pattern"),
    (rb"(?i)c99shell|r57shell|b374k", "Known Web Shell Signature"),
    (rb"(?i)<script[^>]*>.*?(eval|unescape|document\.write\(String\.fromCharCode).*?</script>", "Obfuscated Cross-Site Script / Exploit Kit")
]

class VirusScanner:
    """
    Automated Deep Malware & Virus Scanner for CyberShield.Ai
    Performs signature matching, disguised executable header detection, 
    macro/script payload heuristics, and ransomware pattern recognition.
    """
    ENGINE_VERSION = "CyberShield ThreatHunter v3.2-HEURISTICS"

    @classmethod
    def scan_file_bytes(cls, data: bytes, filename: str, mime_type: str) -> Dict[str, Any]:
        findings: List[str] = []
        threat_detected = False
        verdict = "clean"
        risk_score = 0
        detected_threat_name = None

        # 1. EICAR Test Virus Standard Check
        if EICAR_SIGNATURE in data:
            threat_detected = True
            verdict = "infected"
            risk_score = 100
            detected_threat_name = "EICAR-Standard-AV-Test-Payload (Sign.Malware.Test)"
            findings.append("Signature matched: EICAR Standard Antivirus Test Pattern")

        # 2. Executable Header Mismatch Check (Disguised PE / ELF binary)
        ext = filename.lower().split(".")[-1] if "." in filename else ""
        safe_doc_extensions = {"pdf", "png", "jpg", "jpeg", "docx", "xlsx", "txt", "csv"}
        
        if len(data) >= 2 and data[:2] == b"MZ":
            if ext in safe_doc_extensions:
                threat_detected = True
                verdict = "infected"
                risk_score = 95
                detected_threat_name = "Win32.DisguisedPE.TrojanDropper"
                findings.append(f"CRITICAL: File disguised as '{ext}' contains Windows Portable Executable (MZ/PE) binary header!")
            else:
                findings.append("Executable binary structure detected (MZ/PE header).")
                risk_score = max(risk_score, 40)
                verdict = "suspicious" if verdict != "infected" else verdict

        elif len(data) >= 4 and data[:4] == b"\x7fELF":
            if ext in safe_doc_extensions:
                threat_detected = True
                verdict = "infected"
                risk_score = 95
                detected_threat_name = "Linux.DisguisedELF.Backdoor"
                findings.append(f"CRITICAL: File disguised as '{ext}' contains Linux ELF executable binary header!")

        # 3. Pattern Matching for Malicious Scripts, Shells, and Ransomware
        for pattern, label in SUSPICIOUS_SCRIPT_PATTERNS:
            if re.search(pattern, data):
                findings.append(f"Heuristic Alert: {label}")
                risk_score = min(100, risk_score + 35)

        # 4. High-Risk Verdict Determination
        if risk_score >= 80:
            verdict = "infected"
            if not detected_threat_name:
                detected_threat_name = "Heur.MaliciousScript.HighRisk"
        elif risk_score >= 30:
            verdict = "suspicious"
            if not detected_threat_name:
                detected_threat_name = "Heur.SuspiciousArtifact.MediumRisk"

        return {
            "verdict": verdict, # clean, suspicious, infected
            "threat_detected": threat_detected or (verdict == "infected"),
            "threat_name": detected_threat_name if threat_detected or verdict == "infected" else ("None" if verdict == "clean" else "Suspicious Pattern"),
            "risk_score": risk_score,
            "findings": findings if findings else ["No known malicious signatures or malicious patterns detected."],
            "scanned_size_bytes": len(data),
            "engine": cls.ENGINE_VERSION,
            "scan_timestamp": datetime.datetime.utcnow().isoformat() + "Z"
        }
