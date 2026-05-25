"""
app/api/v1/health.py
--------------------
Health-check routes.

Provides two endpoints:
  GET /api/v1/health        – lightweight liveness probe (no DB required).
  GET /api/v1/health/db     – readiness probe that verifies DB connectivity.

Design notes:
  - Liveness vs readiness is a standard Kubernetes / cloud pattern worth
    explaining in an interview: the liveness probe tells the scheduler the
    process is alive; the readiness probe tells it the app can serve traffic.
  - Both return a consistent { "status": "...", "detail": "..." } shape so
    orchestration tools and the frontend can parse them uniformly.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from sqlalchemy import text

from app.db.database import engine

router = APIRouter(prefix="/health", tags=["Health"])


# ---------------------------------------------------------------------------
# Liveness probe  –  is the process running?
# ---------------------------------------------------------------------------

@router.get("", summary="Liveness probe")
def liveness() -> dict:
    """
    Returns 200 immediately.

    Use this endpoint to confirm the FastAPI process is alive and the web
    server is accepting connections.  No database call is made.
    """
    return {
        "status": "ok",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# Readiness probe  –  can the app serve real requests?
# ---------------------------------------------------------------------------

@router.get("/db", summary="Readiness probe – database connectivity")
def readiness() -> dict:
    """
    Verifies that the application can reach the database.

    Returns 200 when the DB is reachable, 503 otherwise.
    Use this endpoint in health checks that gate traffic routing.
    """
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {
            "status": "ok",
            "database": "reachable",
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Database unreachable: {exc}",
        )
