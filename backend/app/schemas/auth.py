from pydantic import BaseModel

class ChallengeRequest(BaseModel):
    address: str

class ChallengeResponse(BaseModel):
    nonce: str

class VerifyRequest(BaseModel):
    address: str
    public_key: str  # base64url modulus "owner"
    signature: str   # base64url
    nonce: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"