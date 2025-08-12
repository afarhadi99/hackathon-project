from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Perma-Press API"
    API_V1_PREFIX: str = "/api/v1"
    SECRET_KEY: str = "CHANGE_ME"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_SECRET: str = "CHANGE_ME_REFRESH"
    REFRESH_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7

    DATABASE_URL: str

    AO_BRIDGE_URL: str = "http://ao-bridge:8787"
    AO_APUS_PROCESS_ID: str = "APUS_MAIN_PROCESS_ID"
    AO_RANDAO_PROCESS_ID: str = "RANDAO_PROCESS_ID"

    ARWEAVE_GATEWAY: str = "https://arweave.net"
    IRYS_NODE_URL: str = "https://node2.irys.xyz"

    FRONTEND_ORIGINS: str = "http://localhost:3000"
    MAX_UPLOAD_BYTES: int = 50 * 1024 * 1024
    ALLOWED_UPLOAD_CONTENT_TYPES: str = "application/pdf,text/plain,text/markdown,application/zip,application/x-zip-compressed,video/mp4,audio/mpeg,application/vnd.openxmlformats-officedocument.wordprocessingml.document"

    BACKEND_PUBLIC_BASE_URL: str = "http://localhost:8000"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

settings = Settings()