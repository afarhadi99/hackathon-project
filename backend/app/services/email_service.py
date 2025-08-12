import os
import httpx
from typing import Optional

RESEND_API_KEY = os.getenv("RESEND_API_KEY")
RESEND_API_URL = "https://api.resend.com/emails"

class EmailService:
    async def send_email(self, to: str, subject: str, html: str, from_addr: Optional[str] = None) -> bool:
        from_addr = from_addr or "no-reply@perma-press.example"
        if not RESEND_API_KEY:
            return True
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                RESEND_API_URL,
                headers={"Authorization": f"Bearer {RESEND_API_KEY}", "Content-Type": "application/json"},
                json={"from": from_addr, "to": [to], "subject": subject, "html": html},
            )
            return resp.status_code in (200, 202)

email_service = EmailService()