"""
init_db.py
----------
Database initialisation logic.

Responsibilities:
  - `init_db()` – create all tables that are registered in SQLModel's metadata.
    Called once at application startup from `main.py`.
  - `drop_db()` – tear down all tables (useful in tests / local resets).

Design notes:
  - SQLModel.metadata.create_all() is idempotent: it issues CREATE TABLE IF
    NOT EXISTS, so calling it multiple times is always safe.
  - Models must be imported before `create_all()` so SQLModel's metadata
    collector knows about them. The import block below is intentionally kept
    explicit (no wildcard) so that a missing model surfaces as an ImportError
    rather than a silent omission.
  - For production / CI you should use Alembic migrations instead of (or
    alongside) `create_all`. Keep this file for development convenience and
    fast test setup.
"""

import logging

from sqlmodel import SQLModel

from app.db.database import engine

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Model imports – add every new SQLModel table class here
# ---------------------------------------------------------------------------
# These imports have a side-effect: they register the model's table with
# SQLModel.metadata so that create_all() picks it up.
# ---------------------------------------------------------------------------

from app.models.account import Account  # noqa: F401
from app.models.contact import Contact  # noqa: F401
from app.models.lead import Lead        # noqa: F401
from app.models.opportunity import Opportunity  # noqa: F401
from app.models.activity import Activity  # noqa: F401
from app.models.deliverable import Deliverable  # noqa: F401
from app.models.handoff_checklist_item import HandoffChecklistItem  # noqa: F401
from app.models.demo_integration_connection import DemoIntegrationConnection  # noqa: F401



# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def init_db() -> None:
    """
    Create all database tables.

    Safe to call multiple times (idempotent).  Intended to be called once
    from the FastAPI `startup` lifecycle hook in `main.py`:

        @app.on_event("startup")
        def on_startup() -> None:
            init_db()
    """
    logger.info("Initialising database – creating tables if they do not exist.")
    SQLModel.metadata.create_all(engine)
    logger.info("Database initialisation complete.")


def drop_db() -> None:
    """
    Drop all database tables.

    Intended for test teardown or local development resets only.
    NEVER call this in production.
    """
    logger.warning("Dropping all database tables.")
    SQLModel.metadata.drop_all(engine)
    logger.warning("All tables dropped.")
