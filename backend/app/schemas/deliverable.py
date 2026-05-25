from datetime import date, datetime
from typing import Optional

from sqlmodel import SQLModel

from app.models.deliverable import DeliverableStatus, DeliverableType, DeliverablePriority


# ---------------------------------------------------------------------------
# Shared Base Schema
# ---------------------------------------------------------------------------

class DeliverableBase(SQLModel):
    title: str
    type: DeliverableType
    status: DeliverableStatus = DeliverableStatus.NOT_STARTED
    priority: DeliverablePriority = DeliverablePriority.MEDIUM
    description: Optional[str] = None
    notes: Optional[str] = None
    owner_name: Optional[str] = None
    due_date: Optional[date] = None
    opportunity_id: Optional[int] = None


# ---------------------------------------------------------------------------
# Create Schema
# ---------------------------------------------------------------------------

class DeliverableCreate(DeliverableBase):
    pass


# ---------------------------------------------------------------------------
# Update Schema
# ---------------------------------------------------------------------------

class DeliverableUpdate(SQLModel):
    title: Optional[str] = None
    type: Optional[DeliverableType] = None
    status: Optional[DeliverableStatus] = None
    priority: Optional[DeliverablePriority] = None
    description: Optional[str] = None
    notes: Optional[str] = None
    owner_name: Optional[str] = None
    due_date: Optional[date] = None
    opportunity_id: Optional[int] = None


# ---------------------------------------------------------------------------
# Read Schema
# ---------------------------------------------------------------------------

class DeliverableRead(DeliverableBase):
    id: int
    created_at: datetime
    updated_at: datetime
    opportunity_name: Optional[str] = None

class DeliverableStats(SQLModel):
    total: int
    not_started: int
    in_progress: int
    internal_review: int
    sent_to_client: int
    approved: int
    completed: int
