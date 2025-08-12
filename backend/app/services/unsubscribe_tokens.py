from datetime import datetime, timedelta
from jose import jwt
from app.core.config import settings

def sign_unsub_token(subscriber_id: str, ttl_hours: int = 365*5) -> str:
    now = datetime.utcnow()
    exp = now + timedelta(hours=ttl_hours)
    return jwt.encode({"sid": subscriber_id, "exp": exp}, settings.REFRESH_SECRET, algorithm="HS256")

def verify_unsub_token(token: str) -> str | None:
    try:
        payload = jwt.decode(token, settings.REFRESH_SECRET, algorithms=["HS256"])
        return payload.get("sid")
    except Exception:
        return None