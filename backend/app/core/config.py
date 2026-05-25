"""
app/core/config.py
------------------
Application-wide settings loaded from environment variables (with sane
defaults for local development).

Uses Pydantic v2's BaseSettings so every value can be overridden via:
  - A `.env` file in the project root
  - Real environment variables (take precedence over .env)

Install dependency:
    pip install pydantic-settings
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # ------------------------------------------------------------------
    # Database
    # ------------------------------------------------------------------
    # Default: SQLite file next to the backend root (`app.db`).
    # Override in .env:  DATABASE_URL=sqlite:///./mydb.db
    DATABASE_URL: str = "sqlite:///./app.db"

    # ------------------------------------------------------------------
    # Application
    # ------------------------------------------------------------------
    APP_NAME: str = "Sales Platform Demo"
    DEBUG: bool = False

    # Prefix for all versioned API routes, e.g. /api/v1
    API_PREFIX: str = "/api/v1"

    # Comma-separated origins allowed by CORS.
    # Override in .env:  ALLOWED_ORIGINS=https://myapp.com
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:3000",   # React / Next.js dev server
        "http://localhost:5173",   # Vite dev server
        "http://localhost:8080",   # generic frontend alt port
    ]

    # ------------------------------------------------------------------
    # Pydantic-Settings configuration
    # ------------------------------------------------------------------
    model_config = SettingsConfigDict(
        env_file=".env",          # load from .env if present
        env_file_encoding="utf-8",
        case_sensitive=False,     # DATABASE_URL == database_url
        extra="ignore",           # ignore unknown env vars
    )


# Module-level singleton – import this everywhere:
#   from app.core.config import settings
settings = Settings()
