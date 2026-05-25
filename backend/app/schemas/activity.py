"""
app/schemas/activity.py
-----------------------
Pydantic schemas for the Activity resource.

ActivityRead  — serialises an Activity row with human-readable entity names.
ActivityCreate — validates incoming POST bodies for activity creation.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.activity import ActivityType


# ---------------------------------------------------------------------------
# Read
# ---------------------------------------------------------------------------

class ActivityRead(BaseModel):
    """Full representation of an activity returned by GET endpoints."""

    id: int
    type: ActivityType
    title: str
    description: Optional[str] = None

    # FK ids
    account_id: Optional[int] = None
    lead_id: Optional[int] = None
    opportunity_id: Optional[int] = None

    # Computed display names (populated in the router)
    account_name: Optional[str] = None
    lead_name: Optional[str] = None
    opportunity_name: Optional[str] = None

    created_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

class ActivityCreate(BaseModel):
    """Payload for POST /api/v1/activities."""

    type: ActivityType = Field(description="Activity type discriminator")
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)

    # At least one entity link is recommended but not enforced –
    # standalone activities (e.g. general notes) are valid.
    account_id: Optional[int] = None
    lead_id: Optional[int] = None
    opportunity_id: Optional[int] = None
