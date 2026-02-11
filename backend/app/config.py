from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Application
    app_name: str = "Debt Paydown Planner"
    debug: bool = False

    # Database
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/debtplan"
    database_url_sync: str = "postgresql://postgres:postgres@localhost:5432/debtplan"

    # Authentication
    secret_key: str = "change-this-in-production-use-a-real-secret-key"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 24 hours

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # Email (SendGrid)
    sendgrid_api_key: str = ""
    from_email: str = "noreply@debtplan.app"

    # Frontend URL (for email links)
    frontend_url: str = "http://localhost:3000"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    return Settings()
