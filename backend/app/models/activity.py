"""
app/models/activity.py
----------------------
SQLModel table model for the `activities` table.

A unified activity log covering every customer-facing or internal action
taken against an Account, Lead, or Opportunity (email, call, meeting, etc.).
Multiple optional FKs let a single activity be linked to any combination
of account / lead / opportunity without duplicating the table.
"""



import enum
from datetime import date, datetime, timezone
from typing import TYPE_CHECKING, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    from app.models.account import Account
    from app.models.lead import Lead
    from app.models.opportunity import Opportunity


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class ActivityType(str, enum.Enum):
    """
    Discriminator for the kind of customer-facing or internal activity.

    EMAIL           – outbound or inbound email correspondence.
    MEETING         – scheduled face-to-face or virtual meeting.
    CALL            – phone or video call.
    NOTE            – free-text internal note logged against the record.
    TASK            – action item assigned to a team member.
    PROPOSAL_SENT   – formal proposal or quote dispatched to the prospect.
    """
    EMAIL         = "email"
    MEETING       = "meeting"
    CALL          = "call"
    NOTE          = "note"
    TASK          = "task"
    PROPOSAL_SENT = "proposal_sent"


# ---------------------------------------------------------------------------
# Activity
# ---------------------------------------------------------------------------

class Activity(SQLModel, table=True):
    """
    A single logged action within the sales workflow.

    An Activity can be linked to an Account, a Lead, an Opportunity, or any
    combination of the three – all FK columns are optional so the model stays
    flexible across different parts of the pipeline.

    Relationships:
        account     → parent Account (many-to-one, optional).
        lead        → associated Lead (many-to-one, optional).
        opportunity → associated Opportunity (many-to-one, optional).
    """

    __tablename__ = "activities"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Foreign keys  (all optional – activity can be standalone)
    # ------------------------------------------------------------------
    account_id: Optional[int] = Field(
        default=None,
        foreign_key="accounts.id",
        index=True,
    )
    lead_id: Optional[int] = Field(
        default=None,
        foreign_key="leads.id",
        index=True,
    )
    opportunity_id: Optional[int] = Field(
        default=None,
        foreign_key="opportunities.id",
        index=True,
    )

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    type: ActivityType = Field(index=True)
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None)

    # Future action date (relevant for TASK / MEETING / CALL types).
    due_date: Optional[date] = Field(default=None)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    account: Optional["Account"] = Relationship(back_populates="activities")
    lead: Optional["Lead"] = Relationship(back_populates="activities")
    opportunity: Optional["Opportunity"] = Relationship(back_populates="activities")
