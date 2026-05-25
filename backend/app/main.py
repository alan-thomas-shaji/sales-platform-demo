"""
app/main.py
-----------
FastAPI application factory and startup configuration.

Responsibilities
----------------
1. Create the FastAPI application instance with metadata.
2. Configure CORS middleware so the React/Vite frontend can call the API.
3. Register the top-level API router under the versioned prefix.
4. Run database initialisation (create tables) on startup.
5. Optionally seed demo data on first boot.

Architecture note
-----------------
This file is intentionally kept thin.  All route logic lives in
`app/api/`, all DB logic lives in `app/db/`, and all settings live in
`app/core/config.py`.  main.py only wires them together.
"""

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.router import api_router
from app.db.init_db import init_db
from app.seed.seed_data import run_seed

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------

def create_app() -> FastAPI:
    """
    Build and configure the FastAPI application.

    Using a factory function (rather than a bare module-level `app = FastAPI()`)
    makes the app easier to test – tests can call `create_app()` to get a
    fresh instance with overridden settings.
    """
    application = FastAPI(
        title=settings.APP_NAME,
        description="CRM-style sales pipeline demo built with FastAPI + SQLModel.",
        version="0.1.0",
        # Docs are always enabled; in production you'd gate these behind auth.
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    # ------------------------------------------------------------------
    # Middleware
    # ------------------------------------------------------------------
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # ------------------------------------------------------------------
    # Routers
    # ------------------------------------------------------------------
    # Mount the entire v1 API under /api/v1.
    # All future resources (accounts, leads, opportunities …) are added
    # to api/router.py – main.py never needs to change.
    application.include_router(api_router, prefix=settings.API_PREFIX)

    # ------------------------------------------------------------------
    # Lifecycle hooks
    # ------------------------------------------------------------------
    @application.on_event("startup")
    def on_startup() -> None:
        """
        Executed once when Uvicorn starts the server process.

        1. `init_db()` – creates all SQLModel tables (idempotent).
        2. `run_seed()` – populates demo data if the DB is empty.
        """
        logger.info("Starting up %s …", settings.APP_NAME)
        init_db()
        run_seed()          # no-op if data already exists
        logger.info("Startup complete.")

    @application.on_event("shutdown")
    def on_shutdown() -> None:
        """Executed when Uvicorn shuts down gracefully."""
        logger.info("Shutting down %s.", settings.APP_NAME)

    return application


# ---------------------------------------------------------------------------
# WSGI / ASGI entry point
# ---------------------------------------------------------------------------

# `app` is the name Uvicorn looks for:  uvicorn app.main:app --reload
app = create_app()