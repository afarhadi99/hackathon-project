from typing import Dict, List
from app.core.config import settings
import httpx

THEME_CSS_DARK = """
:root{--bg:#0b0d10;--fg:#e5e7eb;--muted:#9ca3af;--accent:#60a5fa}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg)}
.container{max-width:860px;margin:0 auto;padding:24px}
header{display:flex;align-items:center;gap:12px;margin-bottom:24px}
header img{height:48px}
a{color:var(--accent);text-decoration:none}
.card{border:1px solid #1f2937;border-radius:8px;padding:16px;background:#111827;margin-bottom:16px}
footer{margin-top:48px;color:var(--muted);font-size:12px}
"""
THEME_CSS_LIGHT = """
:root{--bg:#ffffff;--fg:#111827;--muted:#6b7280;--accent:#2563eb}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--fg)}
.container{max-width:860px;margin:0 auto;padding:24px}
header{display:flex;align-items:center;gap:12px;margin-bottom:24px}
header img{height:48px}
a{color:var(--accent);text-decoration:none}
.card{border:1px solid #e5e7eb;border-radius:8px;padding:16px;background:#f9fafb;margin-bottom:16px}
footer{margin-top:48px;color:var(--muted);font-size:12px}
"""

def theme_css(key: str|None) -> str:
    if key == "light":
        return THEME_CSS_LIGHT
    return THEME_CSS_DARK

def render_index(project_name: str, logo: str|None, latest: Dict, base_url: str) -> str:
    logo_html = f"<img src='{logo}' alt='logo' />" if logo else ""
    body = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{project_name} — Home</title><link rel="stylesheet" href="assets/styles.css"></head>
<body><div class="container">
<header>{logo_html}<h1>{project_name}</h1></header>
<section class="card">
  <h2>Latest Issue</h2>
  <div><a href="issues/{latest['slug']}.html">{latest['title']}</a></div>
  <small class="muted">{latest['date']}</small>
</section>
<section class="card">
  <h2>Archive</h2>
  <p>See all issues in the <a href="archive.html">archive</a>.</p>
</section>
<footer>Powered by Perma-Press on Arweave • <a href="rss.xml">RSS</a></footer>
</div></body></html>"""
    return body

def render_archive(project_name: str, issues: List[Dict]) -> str:
    items = "\n".join([f"<li><a href='issues/{i['slug']}.html'>{i['title']}</a> <small class='muted'>({i['date']})</small></li>" for i in issues])
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{project_name} — Archive</title><link rel="stylesheet" href="assets/styles.css"></head>
<body><div class="container">
<header><h1>Archive</h1></header>
<ul>{items}</ul>
<footer><a href="index.html">Home</a></footer>
</div></body></html>"""

def render_issue_page(title: str, body_html: str) -> str:
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title><link rel="stylesheet" href="../assets/styles.css"></head>
<body><div class="container">
<header><h1>{title}</h1></header>
<main class="card">{body_html}</main>
<footer><a href="../index.html">Home</a></footer>
</div></body></html>"""

def render_rss(project_name: str, base_url: str, issues: List[Dict]) -> str:
    items = "\n".join([f"""
<item>
  <title>{i['title']}</title>
  <link>{base_url}/issues/{i['slug']}.html</link>
  <guid isPermaLink="true">{base_url}/issues/{i['slug']}.html</guid>
  <pubDate>{i['rfc2231']}</pubDate>
</item>""" for i in issues[:20]])
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>{project_name}</title>
  <link>{base_url}</link>
  <description>{project_name} Newsletter</description>
  {items}
</channel>
</rss>"""

class PublishService:
    async def publish_site(self, files: Dict[str, str]) -> str:
        async with httpx.AsyncClient(timeout=180) as client:
            resp = await client.post(f"{settings.AO_BRIDGE_URL}/upload-manifest", json={"files": files})
            resp.raise_for_status()
            return resp.json()["manifestId"]

    async def update_arns(self, name: str, manifest_id: str) -> bool:
        # stub for ARNS update flow; integrate AR.IO when available
        return True

publish_service = PublishService()