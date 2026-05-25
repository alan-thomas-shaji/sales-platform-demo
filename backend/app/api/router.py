"""
app/api/router.py
-----------------
Top-level API router.

All versioned sub-routers are registered here and then mounted onto the
FastAPI app in `main.py` under the API_PREFIX (e.g. /api/v1).

Adding a new resource
---------------------
1. Create `app/api/v1/<resource>.py` with its own `APIRouter`.
2. Import and include it here with an appropriate prefix and tags.

   Example:
       from app.api.v1 import accounts
       api_router.include_router(accounts.router, prefix="/accounts", tags=["Accounts"])
"""

from fastapi import APIRouter

from app.api.v1.health import router as health_router
from app.api.v1.leads import router as leads_router
from app.api.v1.dashboard import router as dashboard_router

from app.api.v1.opportunities import router as opportunities_router
from app.api.v1.handoff import router as handoff_router
from app.api.v1.deliverables import router as deliverables_router

# ---------------------------------------------------------------------------
# Root router – mounted at settings.API_PREFIX in main.py
# ---------------------------------------------------------------------------

api_router = APIRouter()

# --- System / infrastructure ---
api_router.include_router(health_router)

# --- CRM resources ---
api_router.include_router(leads_router)
api_router.include_router(dashboard_router)
api_router.include_router(opportunities_router)
api_router.include_router(handoff_router)
api_router.include_router(deliverables_router, prefix="/deliverables", tags=["Deliverables"])

from app.api.v1 import accounts
api_router.include_router(accounts.router, prefix="/accounts", tags=["Accounts"])

from app.api.v1 import activities
api_router.include_router(activities.router, prefix="/activities", tags=["Activities"])

# from app.api.v1 import contacts
# api_router.include_router(contacts.router, prefix="/contacts", tags=["Contacts"])


