import pytest

@pytest.mark.asyncio
async def test_projects_requires_auth(client):
    r = await client.get("/api/v1/projects")
    assert r.status_code == 401