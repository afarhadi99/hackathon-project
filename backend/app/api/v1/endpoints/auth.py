from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import secrets, time
from app.db.session import get_session
from app.db.models.user import User
from app.schemas.auth import ChallengeRequest, ChallengeResponse, VerifyRequest, TokenResponse
from app.core.security import arweave_address_from_pubkey, verify_arweave_signature
from jose import jwt
from app.core.config import settings
import sqlalchemy as sa
from datetime import datetime, timedelta

router = APIRouter()
NONCES: dict[str, tuple[str, float]] = {}

def _issue_tokens(user_id: str, address: str):
    now = datetime.utcnow()
    access = jwt.encode(
        {"sub": user_id, "addr": address, "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)},
        settings.SECRET_KEY,
        algorithm="HS256",
    )
    refresh = jwt.encode(
        {"sub": user_id, "addr": address, "exp": now + timedelta(minutes=settings.REFRESH_TOKEN_EXPIRE_MINUTES)},
        settings.REFRESH_SECRET,
        algorithm="HS256",
    )
    return access, refresh

@router.post("/challenge", response_model=ChallengeResponse)
async def challenge(payload: ChallengeRequest):
    nonce = secrets.token_urlsafe(16)
    NONCES[payload.address] = (nonce, time.time() + 300)
    return ChallengeResponse(nonce=nonce)

@router.post("/verify")
async def verify(payload: VerifyRequest, db: AsyncSession = Depends(get_session)):
    rec = NONCES.get(payload.address)
    if not rec:
        raise HTTPException(400, "No challenge for address")
    nonce, exp = rec
    if nonce != payload.nonce or time.time() > exp:
        raise HTTPException(400, "Invalid or expired nonce")
    message = f"Perma-Press Login:{payload.nonce}".encode()
    if not verify_arweave_signature(message, payload.signature, payload.public_key):
        raise HTTPException(401, "Invalid signature")
    derived = arweave_address_from_pubkey(payload.public_key)
    if derived != payload.address:
        raise HTTPException(401, "Pubkey/address mismatch")
    del NONCES[payload.address]
    result = await db.execute(sa.select(User).where(User.arweave_address == payload.address))
    user = result.scalar_one_or_none()
    if not user:
        user = User(arweave_address=payload.address)
        db.add(user)
        await db.commit()
        await db.refresh(user)
    access, refresh = _issue_tokens(str(user.id), user.arweave_address)
    return {"access_token": access, "refresh_token": refresh, "token_type": "bearer"}

@router.post("/refresh", response_model=TokenResponse)
async def refresh(body: dict):
    token = body.get("refresh_token")
    if not token:
        raise HTTPException(400, "Missing refresh_token")
    try:
        payload = jwt.decode(token, settings.REFRESH_SECRET, algorithms=["HS256"])
    except Exception:
        raise HTTPException(401, "Invalid refresh token")
    user_id = payload.get("sub")
    addr = payload.get("addr")
    access, _ = _issue_tokens(user_id, addr)
    return TokenResponse(access_token=access)