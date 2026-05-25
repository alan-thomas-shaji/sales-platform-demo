"""
database.py
-----------
Central engine configuration for the SQLite database.

Responsibilities:
  - Build the SQLAlchemy/SQLModel engine with appropriate SQLite pragmas.
  - Expose a single `engine` instance that is imported by the rest of the app.

Design notes:
  - `check_same_thread=False` is required for SQLite when a single connection
    can be accessed from multiple threads (FastAPI uses a thread pool).
  - WAL mode improves concurrent read performance for SQLite.
  - `echo` is driven by settings so SQL statements are only logged in debug.
"""

from sqlmodel import create_engine
from sqlalchemy import event
from sqlalchemy.engine import Engine

from app.core.config import settings  # centralised settings (DATABASE_URL, DEBUG)

# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------

engine = create_engine(
    settings.DATABASE_URL,
    # SQLite-specific: allow the same connection across multiple threads.
    connect_args={"check_same_thread": False},
    # Echo SQL statements when running in debug/development mode.
    echo=settings.DEBUG,
)


# ---------------------------------------------------------------------------
# SQLite pragmas – applied once per new connection
# ---------------------------------------------------------------------------

@event.listens_for(Engine, "connect")
def set_sqlite_pragma(dbapi_connection, connection_record) -> None:  # type: ignore[type-arg]
    """
    Enforce foreign-key constraints and enable WAL journal mode.

    SQLite disables FK enforcement by default; this listener re-enables it
    every time a raw DBAPI connection is handed out by the pool.
    WAL (Write-Ahead Logging) allows concurrent reads during a write.
    """
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.execute("PRAGMA journal_mode=WAL")
    cursor.close()
