"""
app/models/opportunity.py
-------------------------
SQLModel table model for the `opportunities` table.

An Opportunity is a revenue-generating deal that was promoted from a Lead.
It tracks the deal's current stage, monetary value, expected close date,
and the owner responsible for closing it.
"""



import enum
from datetime import date, datetime, timezone
from typing import TYPE_CHECKING, List, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    # Runtime-safe forward references – avoids circular imports.
    from app.models.lead import Lead
    from app.models.account import Account
    from app.models.activity import Activity
    from app.models.deliverable import Deliverable
    from app.models.handoff_checklist_item import HandoffChecklistItem


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class OpportunityStage(str, enum.Enum):
    """
    Standard B2B sales funnel stages for an Opportunity.
    """
    QUALIFIED_OPPORTUNITY = "qualified_opportunity"
    DISCOVERY             = "discovery"
    SOLUTIONING           = "solutioning"
    PROPOSAL_DRAFTING     = "proposal_drafting"
    PROPOSAL_SENT         = "proposal_sent"
    NEGOTIATION           = "negotiation"
    CLOSED_WON            = "closed_won"
    CLOSED_LOST           = "closed_lost"
    DELIVERY_HANDOFF      = "delivery_handoff"


# ---------------------------------------------------------------------------
# Opportunity
# ---------------------------------------------------------------------------

class Opportunity(SQLModel, table=True):
    """
    A qualified sales deal being actively pursued.

    Relationships:
        lead    → the originating Lead (many-to-one, optional for traceability).
        account → the Account this deal belongs to (many-to-one).
    """

    __tablename__ = "opportunities"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Foreign keys
    # ------------------------------------------------------------------
    lead_id: Optional[int] = Field(
        default=None,
        foreign_key="leads.id",
        index=True,
        # Nullable: allows opportunities created without a prior lead record.
    )
    account_id: Optional[int] = Field(
        default=None,
        foreign_key="accounts.id",
        index=True,
    )

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    name: str = Field(min_length=1, max_length=255)

    stage: OpportunityStage = Field(
        default=OpportunityStage.QUALIFIED_OPPORTUNITY,
        index=True,
    )

    # Confirmed deal value in the account's currency.
    value: Optional[float] = Field(default=None, ge=0)

    # Target date by which the deal is expected to close.
    expected_close_date: Optional[date] = Field(default=None)

    # Probability of closing the deal (0-100)
    probability: Optional[int] = Field(default=50, ge=0, le=100)

    # Sales rep or team member owning this deal.
    owner_name: Optional[str] = Field(default=None, max_length=150)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    lead: Optional["Lead"] = Relationship(back_populates="opportunities")
    account: Optional["Account"] = Relationship(back_populates="opportunities")
    activities: List["Activity"] = Relationship(back_populates="opportunity")
    deliverables: List["Deliverable"] = Relationship(back_populates="opportunity")
    handoff_checklist_items: List["HandoffChecklistItem"] = Relationship(back_populates="opportunity")

    # ------------------------------------------------------------------
    # Computed helpers (not persisted)
    # ------------------------------------------------------------------
    @property
    def is_closed(self) -> bool:
        """True for both CLOSED_WON and CLOSED_LOST stages."""
        return self.stage in (OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST, OpportunityStage.DELIVERY_HANDOFF)

    @property
    def is_won(self) -> bool:
        """True only when the deal was successfully closed."""
        return self.stage == OpportunityStage.CLOSED_WON

    @property
    def account_name(self) -> Optional[str]:
        return self.account.name if self.account else None
