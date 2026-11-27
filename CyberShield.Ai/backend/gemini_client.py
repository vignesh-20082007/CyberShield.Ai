"""
CyberShield.Ai — Centralized Gemini AI Client
All backend AI calls go through this single module.

KEY PRIORITY (highest to lowest):
  1. Environment variable GEMINI_API_KEY
  2. Environment variable GOOGLE_API_KEY
  3. The key hard-coded below (edit _HARDCODED_KEY for local dev)

To activate live Gemini AI:
  Option A — set env var before starting backend:
      $env:GEMINI_API_KEY = "AIzaSy..."
  Option B — replace _HARDCODED_KEY below with your actual key.

Get a free key at: https://aistudio.google.com/app/apikey
"""

import os
import google.generativeai as genai
from typing import Optional

# ── Edit this line with your actual Gemini API key ────────────────────────────
_HARDCODED_KEY = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY") or "YOUR_GEMINI_API_KEY_HERE"
# ─────────────────────────────────────────────────────────────────────────────

GEMINI_MODEL = "gemini-1.5-flash"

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


def call_gemini(
    prompt: str,
    system_instruction: Optional[str] = None,
    temperature: float = 0.6,
    max_tokens: int = 2048,
) -> Optional[str]:
    """
    Call the Gemini 1.5 Flash model and return generated text.
    Returns None (not an exception) on any failure so callers can fall back gracefully.
    """
    key = _resolve_key()
    if not key:
        return None
    try:
        genai.configure(api_key=key)
        cfg = genai.types.GenerationConfig(
            temperature=temperature,
            max_output_tokens=max_tokens,
        )
        model_kwargs = dict(model_name=GEMINI_MODEL, generation_config=cfg)
        if system_instruction:
            model_kwargs["system_instruction"] = system_instruction
        model = genai.GenerativeModel(**model_kwargs)
        response = model.generate_content(prompt)
        return response.text
    except Exception as exc:
        print(f"[GeminiClient] Generation error: {exc}")
        return None
