"""
app/schemas/handoff.py
----------------------
Pydantic schemas for delivery handoff checklist API.
"""

from pydantic import BaseModel, ConfigDict, Field


class HandoffChecklistItemRead(BaseModel):
    """Single checklist row returned to the client."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    opportunity_id: int
    title: str
    completed: bool


class HandoffChecklistItemUpdate(BaseModel):
    """Request body for toggling a checklist item."""

    completed: bool


class HandoffChecklistResponse(BaseModel):
    """Checklist for an opportunity with aggregate progress."""

    items: list[HandoffChecklistItemRead]
    completed_count: int = Field(description="Number of completed items")
    total_count: int = Field(description="Total checklist items")
