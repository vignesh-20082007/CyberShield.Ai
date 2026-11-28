import os
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "CyberShield.Ai"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"

    # Security & JWT
    SECRET_KEY: str = os.getenv("SECRET_KEY", "cybershield-super-secret-jwt-key-2026-production-grade-sec")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30  # 30 days persistent session

    # Encryption at rest (AES-256 via Fernet)
    ENCRYPTION_KEY: str = os.getenv(
        "ENCRYPTION_KEY",
        "gZ3QvQn_oH5jK7pL2vM9xR1sT4uW6yA8cD0eF2gH4jK=",  # standard 32-byte urlsafe base64 key
    )

    # Database URL
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./cybershield.db")

    # Upload and Vault paths
    UPLOAD_DIR: str = os.path.join(os.getcwd(), "backend", "uploads")
    VAULT_DIR: str = os.path.join(os.getcwd(), "backend", "encrypted_vault")

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
        "*",
    ]

    model_config = SettingsConfigDict(env_file=".env", extra="allow")


settings = Settings()

# Ensure directories exist
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
os.makedirs(settings.VAULT_DIR, exist_ok=True)
