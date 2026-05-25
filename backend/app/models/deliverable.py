"""
app/models/deliverable.py
-------------------------
SQLModel table model for the `deliverables` table.

A Deliverable is a concrete output or artefact (e.g. a contract, demo recording,
SOW) tied to an Opportunity that must be produced before the deal can close.
"""

import enum
from datetime import date, datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.opportunity import Opportunity


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class DeliverableType(str, enum.Enum):
    SOW = "sow"
    PROPOSAL = "proposal"
    ESTIMATE = "estimate"
    DEMO = "demo"
    TECHNICAL_ASSESSMENT = "technical_assessment"
    IMPLEMENTATION_PLAN = "implementation_plan"
    OTHER = "other"


class DeliverableStatus(str, enum.Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    INTERNAL_REVIEW = "internal_review"
    SENT_TO_CLIENT = "sent_to_client"
    APPROVED = "approved"
    COMPLETED = "completed"


class DeliverablePriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


# ---------------------------------------------------------------------------
# Deliverable
# ---------------------------------------------------------------------------

class Deliverable(SQLModel, table=True):
    """
    A tracked output required to advance or close an Opportunity.

    Relationships:
        opportunity → the parent Opportunity (many-to-one).
    """

    __tablename__ = "deliverables"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    title: str = Field(index=True)
    type: DeliverableType = Field(index=True)
    status: DeliverableStatus = Field(
        default=DeliverableStatus.NOT_STARTED,
        index=True,
    )
    priority: DeliverablePriority = Field(
        default=DeliverablePriority.MEDIUM,
        index=True,
    )

    # ------------------------------------------------------------------
    # Additional Details
    # ------------------------------------------------------------------
    description: Optional[str] = Field(default=None)
    notes: Optional[str] = Field(default=None)
    owner_name: Optional[str] = Field(default=None, index=True)

    # Target completion date for this deliverable.
    due_date: Optional[date] = Field(default=None)

    # ------------------------------------------------------------------
    # Foreign key
    # ------------------------------------------------------------------
    opportunity_id: Optional[int] = Field(
        default=None,
        foreign_key="opportunities.id",
        index=True,
    )

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    opportunity: Optional["Opportunity"] = Relationship(back_populates="deliverables")

    # ------------------------------------------------------------------
    # Computed helpers (not persisted)
    # ------------------------------------------------------------------
    @property
    def is_done(self) -> bool:
        """True when the deliverable is in a terminal state."""
        return self.status in (DeliverableStatus.COMPLETED, DeliverableStatus.APPROVED)

    @property
    def opportunity_name(self) -> Optional[str]:
        """Convenience property for the parent opportunity name."""
        return self.opportunity.name if self.opportunity else None
