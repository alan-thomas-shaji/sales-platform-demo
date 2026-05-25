"""
app/db/__init__.py
------------------
Exposes the most commonly-imported db symbols so callers can write:

    from app.db import engine, get_session, init_db
"""

from app.db.database import engine
from app.db.session import get_session, get_db_context, SessionLocal
from app.db.init_db import init_db, drop_db

__all__ = [
    "engine",
    "get_session",
    "get_db_context",
    "SessionLocal",
    "init_db",
    "drop_db",
]
