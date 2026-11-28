import hashlib
import os
from typing import Tuple, Dict, Any
from cryptography.fernet import Fernet
from backend.config import settings

# Initialize Fernet cipher with configuration key
try:
    _cipher = Fernet(settings.ENCRYPTION_KEY.encode())
except Exception:
    # If the key provided isn't a valid 32-byte urlsafe base64 string, generate a valid deterministic one
    import base64
    padded_key = base64.urlsafe_b64encode(settings.SECRET_KEY.encode().ljust(32)[:32])
    _cipher = Fernet(padded_key)

def calculate_hashes(data: bytes) -> Dict[str, str]:
    """Calculate SHA-256 and MD5 cryptographic digests for immutable chain of custody."""
    sha256 = hashlib.sha256(data).hexdigest()
    md5 = hashlib.md5(data).hexdigest()
    return {
        "sha256": sha256,
        "md5": md5
    }

def encrypt_bytes(data: bytes) -> bytes:
    """Encrypt raw bytes using AES-based Fernet authenticated encryption."""
    return _cipher.encrypt(data)

def decrypt_bytes(encrypted_data: bytes) -> bytes:
    """Decrypt encrypted ciphertext back to plaintext bytes."""
    return _cipher.decrypt(encrypted_data)

def save_encrypted_file(data: bytes, dest_filename: str) -> Tuple[str, Dict[str, str], int]:
    """
    1. Computes pre-encryption SHA-256 and MD5 hashes (representing original evidence).
    2. Encrypts the payload with AES-Fernet.
    3. Saves encrypted binary to the secure vault directory.
    Returns: (vault_file_path, hashes, original_size)
    """
    hashes = calculate_hashes(data)
    encrypted_payload = encrypt_bytes(data)
    
    file_path = os.path.join(settings.VAULT_DIR, dest_filename)
    with open(file_path, "wb") as f:
        f.write(encrypted_payload)
        
    return file_path, hashes, len(data)

def read_decrypted_file(file_path: str) -> bytes:
    """Read an encrypted file from the vault and return decrypted plaintext bytes."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Vault file not found: {file_path}")
    
    with open(file_path, "rb") as f:
        encrypted_data = f.read()
        
    return decrypt_bytes(encrypted_data)

def verify_evidence_integrity(file_path: str, expected_sha256: str) -> Dict[str, Any]:
    """
    Forensic integrity verification:
    Decrypts the evidence in-memory and recalculates its SHA-256 hash.
    Compares against the timestamped digest recorded at time of upload.
    Returns audit verification report.
    """
    try:
        decrypted_data = read_decrypted_file(file_path)
        computed_sha256 = hashlib.sha256(decrypted_data).hexdigest()
        is_valid = (computed_sha256.lower() == expected_sha256.lower())
        
        return {
            "status": "VERIFIED" if is_valid else "TAMPERED",
            "is_valid": is_valid,
            "computed_sha256": computed_sha256,
            "expected_sha256": expected_sha256,
            "message": "Cryptographic integrity intact. Evidence matches exact upload signature." if is_valid else "ALERT: Hash mismatch! File may have been modified or corrupted."
        }
    except Exception as e:
        return {
            "status": "ERROR",
            "is_valid": False,
            "computed_sha256": None,
            "expected_sha256": expected_sha256,
            "message": f"Verification failed with error: {str(e)}"
        }
