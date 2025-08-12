from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from .projects import current_user
from app.core.config import settings
from app.services.storage_service import upload_bytes_to_gateway

router = APIRouter()

def _is_image(ct: str) -> bool:
    return ct.startswith("image/")

@router.post("/uploads/logo")
async def upload_logo(file: UploadFile = File(...), db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    data = await file.read()
    if len(data) > min(settings.MAX_UPLOAD_BYTES, 5 * 1024 * 1024):
        raise HTTPException(413, "Image too large")
    if not _is_image(file.content_type or ""):
        raise HTTPException(415, f"Unsupported content type: {file.content_type}")
    tx_id = await upload_bytes_to_gateway(file.filename, data, file.content_type or "application/octet-stream")
    if not tx_id:
        raise HTTPException(500, "Upload failed")
    url = f"{settings.ARWEAVE_GATEWAY.rstrip('/')}/{tx_id}"
    return { "tx_id": tx_id, "url": url }