import os
import hashlib
import base64
from cryptography.fernet import Fernet

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")


def _get_fernet() -> Fernet:
    key = hashlib.sha256(SECRET_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt_key(plaintext: str) -> str:
    if not plaintext:
        return ""
    return _get_fernet().encrypt(plaintext.encode()).decode()


def decrypt_key(ciphertext: str) -> str:
    if not ciphertext:
        return ""
    try:
        return _get_fernet().decrypt(ciphertext.encode()).decode()
    except Exception:
        # Fallback: existing unencrypted data, will be re-encrypted on next save
        return ciphertext
