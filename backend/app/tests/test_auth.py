import pytest

@pytest.mark.asyncio
async def test_auth_endpoints_exist(client):
    r = await client.post("/api/v1/auth/challenge", json={"address": "TEST"})
    assert r.status_code in (200, 400)