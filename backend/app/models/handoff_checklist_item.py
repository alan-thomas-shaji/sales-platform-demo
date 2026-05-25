"""
app/models/handoff_checklist_item.py
-------------------------------------
SQLModel table model for the `handoff_checklist_items` table.

A HandoffChecklistItem is a single checkbox in a post-sale handoff checklist
attached to an Opportunity.  When all items are completed the deal is ready
to transition from Sales to Customer Success.
"""



from datetime import datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.opportunity import Opportunity


# ---------------------------------------------------------------------------
# HandoffChecklistItem
# ---------------------------------------------------------------------------

class HandoffChecklistItem(SQLModel, table=True):
    """
    A single checklist item for the sales → customer-success handoff.

    Keeping this as a flat row (rather than a JSON blob) lets the front-end
    render progress bars and let reps tick items off individually.

    Relationships:
        opportunity → the parent Opportunity (many-to-one).
    """

    __tablename__ = "handoff_checklist_items"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Foreign key
    # ------------------------------------------------------------------
    opportunity_id: Optional[int] = Field(
        default=None,
        foreign_key="opportunities.id",
        index=True,
    )

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    title: str = Field(min_length=1, max_length=255)

    # Simple boolean flag – no intermediate states needed for a checklist.
    completed: bool = Field(default=False)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    opportunity: Optional["Opportunity"] = Relationship(
        back_populates="handoff_checklist_items"
    )
