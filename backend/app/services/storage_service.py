import base64
import httpx
import hashlib
from app.core.config import settings

def sha256_hex(data: bytes) -> str:
    import hashlib as _h
    return _h.sha256(data).hexdigest()

async def upload_bytes_to_gateway(name: str, data: bytes, content_type: str) -> str:
    payload = {
        "name": name,
        "contentType": content_type,
        "dataBase64": base64.b64encode(data).decode()
    }
    async with httpx.AsyncClient(timeout=180) as client:
        resp = await client.post(f"{settings.AO_BRIDGE_URL}/upload-file", json=payload)
        resp.raise_for_status()
        return resp.json().get("txId", "")