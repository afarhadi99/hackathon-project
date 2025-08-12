import pytest

@pytest.mark.asyncio
async def test_unsubscribe_requires_params(client):
    r = await client.get("/api/v1/subscribers/unsubscribe")
    assert r.status_code in (400, 422)