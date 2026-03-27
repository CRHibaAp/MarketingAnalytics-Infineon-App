from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables / .env file."""

    # Database
    DATABASE_URL: str = "postgresql+psycopg://lexora:lexora_secret@db:5432/lexora"

    # Auth
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRATION_MINUTES: int = 60

    # Google Ads
    GOOGLE_ADS_CLIENT_ID: str | None = None
    GOOGLE_ADS_CLIENT_SECRET: str | None = None
    GOOGLE_ADS_DEVELOPER_TOKEN: str | None = None
    GOOGLE_ADS_REFRESH_TOKEN: str | None = None
    GOOGLE_ADS_CUSTOMER_ID: str | None = None
    GOOGLE_ADS_LOGIN_CUSTOMER_ID: str | None = None

    # Google Analytics 4
    GA4_PROPERTY_ID: str | None = None
    GA4_CLIENT_ID: str | None = None
    GA4_CLIENT_SECRET: str | None = None
    GA4_REFRESH_TOKEN: str | None = None

    # OpenAI
    OPENAI_API_KEY: str | None = None

    # Serper
    SERPER_API_KEY: str | None = None

    # Sync schedules (cron)
    SYNC_GOOGLE_ADS_CRON: str = "0 2 * * *"
    SYNC_GA4_CRON: str = "0 3 * * *"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
