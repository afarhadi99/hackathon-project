import httpx
from app.core.config import settings

class AOService:
    def __init__(self):
        self.base = settings.AO_BRIDGE_URL

    async def spawn_agent(self, owner_address: str, project_name: str, logo: str|None):
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(f"{self.base}/spawn-bundle", json={
                "owner": owner_address,
                "projectName": project_name,
                "logo": logo
            })
            resp.raise_for_status()
            return resp.json()

    async def register_inbox(self, project_id: str, inbox_process_id: str):
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"{self.base}/register-inbox", json={
                "projectId": project_id,
                "inboxProcessId": inbox_process_id
            })
            resp.raise_for_status()
            return True

    async def register_scheduler(self, project_id: str, scheduler_process_id: str, agent_process_id: str):
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(f"{self.base}/register-scheduler", json={
                "projectId": project_id,
                "schedulerProcessId": scheduler_process_id,
                "agentProcessId": agent_process_id
            })
            resp.raise_for_status()
            return True

    async def send(self, process_id: str, action: str, tags: dict[str, str] | None = None, data: str | None = None):
        payload = {"processId": process_id, "action": action, "tags": tags or {}, "data": data or ""}
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(f"{self.base}/send", json=payload)
            resp.raise_for_status()
            return resp.json()

ao_service = AOService()