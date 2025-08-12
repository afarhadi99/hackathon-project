import base64
import hashlib
from typing import Optional

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.asymmetric.utils import Prehashed

def _b64url_decode(s: str) -> bytes:
    pad = '=' * (-len(s) % 4)
    return base64.urlsafe_b64decode(s + pad)

def arweave_address_from_pubkey(pubkey_b64url: str) -> str:
    owner_bytes = _b64url_decode(pubkey_b64url)
    digest = hashlib.sha256(owner_bytes).digest()
    return base64.urlsafe_b64encode(digest).decode().rstrip("=")

def verify_arweave_signature(message: bytes, signature_b64url: str, owner_pubkey_b64url: str) -> bool:
    try:
        signature = _b64url_decode(signature_b64url)
        owner_bytes = _b64url_decode(owner_pubkey_b64url)
        n = int.from_bytes(owner_bytes, byteorder="big", signed=False)
        e = 65537
        public_key = rsa.RSAPublicNumbers(e, n).public_key()
        digest = hashlib.sha256(message).digest()
        public_key.verify(
            signature,
            digest,
            padding.PSS(mgf=padding.MGF1(hashes.SHA256()), salt_length=padding.PSS.MAX_LENGTH),
            Prehashed(hashes.SHA256()),
        )
        return True
    except Exception:
        return False