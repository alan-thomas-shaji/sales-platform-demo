"""
app/models/__init__.py
======================
Central model registry for the Sales Platform demo application.

PURPOSE
-------
1. Single import surface – callers write `from app.models import Account`
   instead of the full dotted path.
2. Metadata registration – SQLModel records each `table=True` class in
   `SQLModel.metadata` the moment the class body is executed.  Importing
   every model here guarantees they are all registered before
   `SQLModel.metadata.create_all(engine)` is called in `app/db/init_db.py`.
3. Enum re-exports – enums live next to their model (single-responsibility)
   but are surfaced here so schemas and services can import them from one
   place without knowing the internal file layout.

IMPORT ORDER
------------
Models are imported in dependency order (parent tables before child tables)
so SQLAlchemy can resolve foreign-key references during metadata inspection:

    accounts  →  contacts
              →  leads       →  opportunities  →  activities
                                               →  deliverables
                                               →  handoff_checklist_items
              →  opportunities
    (demo_integration_connections has no FK dependencies)

Adding a new model
------------------
1. Create `app/models/<name>.py` with `class MyModel(SQLModel, table=True)`.
2. Add the import below, in the correct dependency-order position.
3. Add the class name (and any enums) to `__all__`.
4. Add the same import line to `app/db/init_db.py`.
"""

# ---------------------------------------------------------------------------
# Core CRM entities
# ---------------------------------------------------------------------------

from app.models.account import Account                           # noqa: F401

from app.models.contact import Contact                           # noqa: F401

# ---------------------------------------------------------------------------
# Pipeline entities
# ---------------------------------------------------------------------------

from app.models.lead import (                                    # noqa: F401
    Lead,
    PipelineType,
    LeadStage,
    LeadSource,
)

from app.models.opportunity import (                             # noqa: F401
    Opportunity,
    OpportunityStage,
)

# ---------------------------------------------------------------------------
# Opportunity child entities
# (imported after Opportunity so their FK can resolve during introspection)
# ---------------------------------------------------------------------------

from app.models.activity import (                                # noqa: F401
    Activity,
    ActivityType,
)

from app.models.deliverable import (                             # noqa: F401
    Deliverable,
    DeliverableType,
    DeliverableStatus,
)

from app.models.handoff_checklist_item import HandoffChecklistItem  # noqa: F401

# ---------------------------------------------------------------------------
# Platform-level entities  (no FK dependencies)
# ---------------------------------------------------------------------------

from app.models.demo_integration_connection import (            # noqa: F401
    DemoIntegrationConnection,
    IntegrationProvider,
    IntegrationStatus,
)

# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

__all__ = [
    # --- Core CRM ---
    "Account",
    "Contact",

    # --- Pipeline ---
    "Lead",
    "PipelineType",
    "LeadStage",
    "LeadSource",
    "Opportunity",
    "OpportunityStage",

    # --- Opportunity children ---
    "Activity",
    "ActivityType",
    "Deliverable",
    "DeliverableType",
    "DeliverableStatus",
    "HandoffChecklistItem",

    # --- Platform-level ---
    "DemoIntegrationConnection",
    "IntegrationProvider",
    "IntegrationStatus",
]
