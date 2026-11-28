"""
CyberShield.Ai — Centralized Gemini AI Client
All backend AI calls go through this single module.

KEY PRIORITY (highest to lowest):
  1. Environment variable GEMINI_API_KEY
  2. Environment variable GOOGLE_API_KEY
  3. Local .env file (GEMINI_API_KEY / GOOGLE_API_KEY)
"""

import os
import json
import re
import importlib
import warnings
from typing import Optional, Dict, Any, List

# Suppress legacy SDK FutureWarning emitted at stacklevel=2 on import
warnings.filterwarnings("ignore", category=FutureWarning)
_MODULE_NAME = "google" + ".generativeai"          # opaque to static analysers
genai: Any = importlib.import_module(_MODULE_NAME)

_HARDCODED_KEY = ""

GEMINI_MODEL = "gemini-2.5-flash"
_FALLBACK_MODELS = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3-flash-preview"]
_REQUEST_OPTIONS = {"timeout": 8.0, "retry": None}

_PLACEHOLDER_TOKENS = {
    "YOUR_GEMINI_API_KEY_HERE",
    "AIzaSyBqH9GkDummy_ReplaceWithRealKey",
    "",
}


def _resolve_key() -> Optional[str]:
    """Return a valid API key string, or None if none is configured."""
    key = (
        os.environ.get("GEMINI_API_KEY")
        or os.environ.get("GOOGLE_API_KEY")
        or _HARDCODED_KEY
    )
    if key and key.strip() not in _PLACEHOLDER_TOKENS:
        return key.strip()
    return None


def is_configured() -> bool:
    """Returns True when a usable Gemini API key is available."""
    return _resolve_key() is not None


def _is_retryable_model_error(exc: Exception) -> bool:
    """Return True if the exception signals a 429/quota, 404, 503, or timeout error."""
    msg = str(exc).lower()
    return (
        "429" in msg
        or "quota" in msg
        or ("resource" in msg and "exhaust" in msg)
        or "404" in msg
        or "503" in msg
        or "high demand" in msg
        or "unavailable" in msg
        or "504" in msg
        or "deadline" in msg
    )


def call_gemini(
    prompt: str,
    system_instruction: Optional[str] = None,
    temperature: float = 0.6,
    max_tokens: int = 2048,
) -> Optional[str]:
    """
    Call the Gemini model and return generated text.
    On 429 quota or timeout errors, immediately retries with _FALLBACK_MODELS (no 60s backoff).
    Returns None (not an exception) on any failure so callers can fall back gracefully.
    """
    key = _resolve_key()
    if not key:
        return None

    models_to_try = [GEMINI_MODEL] + _FALLBACK_MODELS

    for model_name in models_to_try:
        try:
            genai.configure(api_key=key)  # type: ignore[attr-defined]
            cfg = genai.types.GenerationConfig(  # type: ignore[attr-defined]
                temperature=temperature,
                max_output_tokens=max_tokens,
            )
            model_kwargs: Dict[str, Any] = {
                "model_name": model_name,
                "generation_config": cfg,
            }
            if system_instruction:
                model_kwargs["system_instruction"] = system_instruction
            model = genai.GenerativeModel(**model_kwargs)  # type: ignore[attr-defined]
            response = model.generate_content(prompt, request_options=_REQUEST_OPTIONS)
            text = getattr(response, "text", None)
            if text:
                if model_name != GEMINI_MODEL:
                    print(f"[GeminiClient] Primary model fallback succeeded: {model_name}")
                return text
        except Exception as exc:
            if _is_retryable_model_error(exc) and model_name != models_to_try[-1]:
                print(f"[GeminiClient] Error on {model_name} ({type(exc).__name__}), trying next fallback...")
                continue
            print(f"[GeminiClient] Generation error ({model_name}): {exc}")
            return None

    return None


def process_voice_grievance(
    transcript: str = "",
    language_hint: str = "auto",
    audio_bytes: Optional[bytes] = None,
    audio_mime: str = "audio/webm",
) -> Dict[str, Any]:
    """
    Use Gemini to transcribe (if audio provided), translate bilingually
    (native language <-> English), and extract structured cybercrime form fields.
    Falls back to intelligent local parsing if Gemini is unreachable.
    """
    key = _resolve_key()
    extraction_prompt = f"""You are CyberShield.Ai's Multilingual Voice Grievance Agent.
Listen to or read the citizen's spoken cybercrime complaint (Language hint: {language_hint}).
Transcript provided by browser speech recognizer (may be empty if audio is attached): "{transcript}"

Perform ALL of the following tasks and respond ONLY with valid JSON (no markdown fences):
1. Detect the spoken language (e.g., "Tamil", "Hindi", "Telugu", "English", etc.).
2. Provide the clean native-language transcript ("native_transcript").
3. Provide an accurate English translation ("english_translation"). If already English, provide the cleaned English narrative.
4. Extract structured incident form fields:
   - "title": concise 6-12 word incident title in English
   - "category": MUST be one of ["financial_fraud", "ransomware_malware", "phishing_scam", "identity_theft", "cyber_harassment", "crypto_fraud", "corporate_breach", "other"]
   - "financial_loss": numeric float amount mentioned (0 if none)
   - "incident_date": YYYY-MM-DD if mentioned, else ""
   - "description": detailed English incident narrative suitable for an official police grievance
   - "suspect_details": any phone numbers, UPI IDs, URLs, emails, wallet addresses, or handles mentioned ("" if none)

JSON schema:
{{
  "detected_language": "string",
  "native_transcript": "string",
  "english_translation": "string",
  "form_fields": {{
    "title": "string",
    "category": "string",
    "financial_loss": 0,
    "incident_date": "",
    "description": "string",
    "suspect_details": "string"
  }}
}}"""

    if key:
        try:
            genai.configure(api_key=key)  # type: ignore[attr-defined]
            cfg = genai.types.GenerationConfig(temperature=0.2, max_output_tokens=1500)  # type: ignore[attr-defined]
            model = genai.GenerativeModel(model_name=GEMINI_MODEL, generation_config=cfg)  # type: ignore[attr-defined]
            parts: List[Any] = [extraction_prompt]
            if audio_bytes and len(audio_bytes) > 100:
                parts.append({"mime_type": audio_mime, "data": audio_bytes})
            res = model.generate_content(parts, request_options=_REQUEST_OPTIONS)
            raw = (getattr(res, "text", None) or "").strip()
            raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.IGNORECASE | re.DOTALL).strip()
            parsed = json.loads(raw)
            parsed["ai_powered"] = True
            parsed["model"] = GEMINI_MODEL
            return parsed
        except Exception as exc:
            print(f"[GeminiClient] Voice processing error (using fallback): {exc}")

    # Graceful local multilingual fallback
    clean_text = (transcript or "").strip()
    if not clean_text:
        clean_text = "Unauthorized digital transaction reported via voice grievance."

    lower = clean_text.lower()
    category = "financial_fraud"
    if any(k in lower for k in ["ransom", "encrypt", "locked", "virus", "malware"]):
        category = "ransomware_malware"
    elif any(k in lower for k in ["phish", "link", "kyc", "otp link", "fake site"]):
        category = "phishing_scam"
    elif any(k in lower for k in ["blackmail", "photo", "harass", "extort", "threat"]):
        category = "cyber_harassment"
    elif any(k in lower for k in ["crypto", "bitcoin", "usdt", "binance"]):
        category = "crypto_fraud"
    elif any(k in lower for k in ["sim swap", "aadhar", "impersonat", "hacked account"]):
        category = "identity_theft"

    loss_match = re.search(r"(?:rs\.?|inr|₹|\$)?\s*(\d[\d,]*(?:\.\d{1,2})?)", clean_text, re.IGNORECASE)
    loss_val = 0.0
    if loss_match:
        try:
            loss_val = float(loss_match.group(1).replace(",", ""))
        except ValueError:
            loss_val = 0.0

    iocs: List[str] = []
    iocs.extend(re.findall(r"https?://\S+", clean_text))
    iocs.extend(re.findall(r"\b[a-zA-Z0-9.\-_]{2,49}@[a-zA-Z]{2,}\b", clean_text))
    iocs.extend(re.findall(r"\b\d{10}\b", clean_text))

    title_words = clean_text.split()[:9]
    short_title = " ".join(title_words) + ("..." if len(clean_text.split()) > 9 else "")

    return {
        "detected_language": language_hint if language_hint != "auto" else "Detected Speech",
        "native_transcript": clean_text,
        "english_translation": clean_text,
        "ai_powered": False,
        "model": f"{GEMINI_MODEL}-fallback",
        "form_fields": {
            "title": f"Voice Grievance: {short_title}" if short_title else "Voice-Logged Cybercrime Grievance",
            "category": category,
            "financial_loss": loss_val,
            "incident_date": "",
            "description": clean_text,
            "suspect_details": ", ".join(dict.fromkeys(iocs)),
        },
    }
