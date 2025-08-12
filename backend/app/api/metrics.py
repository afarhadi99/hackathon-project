from fastapi import APIRouter, Response
from app.db.session import AsyncSessionLocal
from sqlalchemy import text

router = APIRouter()

@router.get("/metrics")
async def metrics():
    async with AsyncSessionLocal() as db:
        res = await db.execute(text("SELECT COUNT(*) FROM projects"))
        projects = res.scalar_one()
        res = await db.execute(text("SELECT COUNT(*) FROM sources"))
        sources = res.scalar_one()
        res = await db.execute(text("SELECT COUNT(*) FROM newsletters"))
        newsletters = res.scalar_one()
    lines = [
        "# HELP permapress_projects_total Count of projects",
        "# TYPE permapress_projects_total gauge",
        f"permapress_projects_total {projects}",
        "# HELP permapress_sources_total Count of sources",
        "# TYPE permapress_sources_total gauge",
        f"permapress_sources_total {sources}",
        "# HELP permapress_newsletters_total Count of newsletters",
        "# TYPE permapress_newsletters_total gauge",
        f"permapress_newsletters_total {newsletters}",
    ]
    return Response("\n".join(lines) + "\n", media_type="text/plain")