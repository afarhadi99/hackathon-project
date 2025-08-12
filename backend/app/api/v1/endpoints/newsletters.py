from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
import sqlalchemy as sa
from app.db.session import get_session
from app.db.models.user import User
from app.db.models.project import Project
from app.db.models.newsletter import Newsletter
from app.schemas.newsletter import NewsletterConfig, NewsletterPreview, NewsletterPublish
from app.services.ao_service import ao_service
from app.services.publish_service import publish_service, render_index, render_archive, render_issue_page, render_rss, theme_css
from .projects import current_user
from datetime import datetime

router = APIRouter()

@router.post("/{project_id}/generate", response_model=NewsletterPreview)
async def generate(project_id: str, cfg: NewsletterConfig, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    resp = await ao_service.send(project.ao_agent_process_id, "GenerateNewsletter", tags={"Title": cfg.title, "Subject": cfg.subject, "Logo": cfg.logo_url or ""})
    html = resp.get("data", "")
    if not html:
        raise HTTPException(400, "Agent did not return preview")
    nl = Newsletter(project_id=project.id, title=cfg.title, subject=cfg.subject, body_html=html)
    db.add(nl)
    await db.commit()
    await db.refresh(nl)
    return NewsletterPreview(newsletter_id=nl.id, html_content=html)

@router.post("/{project_id}/publish")
async def publish(project_id: str, body: NewsletterPublish, db: AsyncSession = Depends(get_session), user: User = Depends(current_user)):
    project = (await db.execute(sa.select(Project).where(Project.id == project_id, Project.user_id == user.id))).scalar_one_or_none()
    if not project: raise HTTPException(404, "Project not found")
    nl = (await db.execute(sa.select(Newsletter).where(Newsletter.id == body.newsletter_id, Newsletter.project_id == project.id))).scalar_one_or_none()
    if not nl: raise HTTPException(404, "Newsletter not found")

    res = await db.execute(sa.select(Newsletter).where(Newsletter.project_id == project.id).order_by(Newsletter.published_at.desc().nullslast(), Newsletter.title.desc()))
    issues = res.scalars().all()
    if nl not in issues: issues.insert(0, nl)

    def mk_issue(n: Newsletter, idx: int):
        slug = f"issue-{idx+1}"
        dt = n.published_at or datetime.utcnow()
        return {
            "slug": slug,
            "title": n.title,
            "date": dt.strftime("%Y-%m-%d"),
            "rfc2822": dt.strftime("%a, %d %b %Y %H:%M:%S GMT"),
            "html": n.body_html
        }
    issue_dicts = [mk_issue(n, i) for i, n in enumerate(issues)]
    latest = issue_dicts[0]
    base_url = "."

    css = theme_css(project.template_key)
    files = {
        "index.html": render_index(project.name, project.logo_url, latest, base_url),
        "archive.html": render_archive(project.name, issue_dicts),
        "assets/styles.css": css,
        "rss.xml": render_rss(project.name, base_url, issue_dicts),
    }
    for it in issue_dicts:
        files[f"issues/{it['slug']}.html"] = render_issue_page(it["title"], it["html"])

    manifest_id = await publish_service.publish_site(files)
    nl.arweave_tx_id = manifest_id
    nl.published_at = datetime.utcnow()
    project.permaweb_url = f"https://arweave.net/{manifest_id}"
    await db.commit()

    if project.arns_name:
        await publish_service.update_arns(project.arns_name, manifest_id)

    return {"permaweb_url": project.permaweb_url, "tx_id": manifest_id}