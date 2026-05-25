"""
session.py
----------
SQLModel session factory and context manager.

Responsibilities:
  - Provide `get_session()` – a FastAPI dependency that yields a database
    session, commits on success, and rolls back on error.
  - Provide `SessionLocal` for use outside of a request context (e.g., CLI
    scripts, background tasks, tests).

Design notes:
  - `Session` is imported from `sqlmodel` (not `sqlalchemy.orm`) so that
    SQLModel models work seamlessly without extra configuration.
  - The dependency uses `try / except / finally` instead of a plain
    `with Session(...) as session` so that error handling is explicit and
    easy to extend (e.g., adding structured logging).
"""

from contextlib import contextmanager
from typing import Generator

from sqlmodel import Session

from app.db.database import engine


# ---------------------------------------------------------------------------
# Session factory (plain callable – useful for scripts / background workers)
# ---------------------------------------------------------------------------

def SessionLocal() -> Session:
    """Return a new, un-managed Session bound to the shared engine."""
    return Session(engine)


# ---------------------------------------------------------------------------
# Context-manager helper (non-FastAPI usage)
# ---------------------------------------------------------------------------

@contextmanager
def get_db_context() -> Generator[Session, None, None]:
    """
    Yield a session as a context manager.

    Usage (outside of FastAPI request lifecycle):
        with get_db_context() as db:
            db.add(some_model)
            db.commit()
    """
    session = Session(engine)
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


# ---------------------------------------------------------------------------
# FastAPI dependency
# ---------------------------------------------------------------------------

def get_session() -> Generator[Session, None, None]:
    """
    FastAPI dependency that supplies a scoped database session per request.

    Usage in a route:
        from fastapi import Depends
        from app.db.session import get_session

        @router.get("/items")
        def list_items(db: Session = Depends(get_session)):
            ...

    Lifecycle:
        1. Open a new Session before the route handler is called.
        2. Yield the Session to the route handler.
        3. Commit if the handler returns normally.
        4. Roll back if the handler raises an exception.
        5. Always close the Session so the connection is returned to the pool.
    """
    session = Session(engine)
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
