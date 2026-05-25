"""
app/models/lead.py
------------------
SQLModel table model for the `leads` table.

A Lead represents a sales prospect that has been qualified to some degree.
It links an Account and an optional Contact, carries pipeline metadata, and
eventually graduates into an Opportunity.
"""



import enum
from datetime import datetime, timezone
from typing import TYPE_CHECKING, List, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    # Runtime-safe forward references – avoids circular imports.
    from app.models.account import Account
    from app.models.contact import Contact
    from app.models.opportunity import Opportunity
    from app.models.activity import Activity


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class PipelineType(str, enum.Enum):
    """
    Marketing-Qualified Lead vs Sales-Qualified Lead.

    MQL – identified by marketing activity (ad clicks, form fills, etc.)
    SQL – reviewed and accepted by the sales team for direct pursuit.
    """
    MQL = "MQL"
    SQL = "SQL"


class LeadStage(str, enum.Enum):
    """
    Lifecycle stage of the lead inside the pipeline.

    MQL path
    --------
    MARKETING_QUALIFIED – marketing has qualified the lead.
    ASSIGNED_TO_SALES   – routed to a sales rep for review.

    SQL path (after MQL → SQL conversion)
    -------------------------------------
    SALES_ACCEPTED – sales accepted the lead from marketing.
    CONTACTED      – active sales outreach.
    QUALIFIED      – BANT confirmed; ready for opportunity creation.

    Terminal
    --------
    CONVERTED – promoted to an Opportunity.
    LOST      – disqualified / went cold.

    Legacy aliases (seed / older rows)
    ----------------------------------
    NEW, CONTACTED – treated like MQL stages in conversion guards.
    """
    MARKETING_QUALIFIED = "marketing_qualified"
    ASSIGNED_TO_SALES   = "assigned_to_sales"
    SALES_ACCEPTED      = "sales_accepted"
    NEW                 = "new"
    CONTACTED           = "contacted"
    QUALIFIED           = "qualified"
    CONVERTED           = "converted"
    LOST                = "lost"


# Stages where an MQL lead may be promoted to SQL.
MQL_CONVERTIBLE_STAGES = frozenset({
    LeadStage.MARKETING_QUALIFIED,
    LeadStage.ASSIGNED_TO_SALES,
    LeadStage.NEW,
    LeadStage.CONTACTED,
})

# Stages an SQL lead may move through before opportunity conversion.
SQL_PROGRESSION_STAGES = frozenset({
    LeadStage.SALES_ACCEPTED,
    LeadStage.CONTACTED,
    LeadStage.QUALIFIED,
})


class LeadSource(str, enum.Enum):
    """Origin channel that generated this lead."""
    WEBSITE     = "website"
    REFERRAL    = "referral"
    COLD_OUTREACH = "cold_outreach"
    EVENT       = "event"
    PAID_AD     = "paid_ad"
    OTHER       = "other"


# ---------------------------------------------------------------------------
# Lead
# ---------------------------------------------------------------------------

class Lead(SQLModel, table=True):
    """
    A potential sales opportunity at the pre-qualification stage.

    Relationships:
        account      → parent Account (many-to-one).
        contact      → associated Contact person (many-to-one, optional).
        opportunities → Opportunity rows that were created from this lead.
    """

    __tablename__ = "leads"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Foreign keys
    # ------------------------------------------------------------------
    account_id: Optional[int] = Field(
        default=None,
        foreign_key="accounts.id",
        index=True,
    )
    contact_id: Optional[int] = Field(
        default=None,
        foreign_key="contacts.id",
        index=True,
    )

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    title: str = Field(min_length=1, max_length=255)

    pipeline_type: PipelineType = Field(default=PipelineType.MQL)
    stage: LeadStage = Field(default=LeadStage.NEW, index=True)
    source: Optional[LeadSource] = Field(default=None)

    # Monetary estimate at the lead stage – may be refined on the Opportunity.
    estimated_value: Optional[float] = Field(default=None, ge=0)

    notes: Optional[str] = Field(default=None)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    account: Optional["Account"] = Relationship(back_populates="leads")
    contact: Optional["Contact"] = Relationship(back_populates="leads")
    opportunities: List["Opportunity"] = Relationship(back_populates="lead")
    activities: List["Activity"] = Relationship(back_populates="lead")

    @property
    def company_name(self) -> Optional[str]:
        return self.account.name if self.account else None

    @property
    def contact_first_name(self) -> Optional[str]:
        return self.contact.first_name if self.contact else None

    @property
    def contact_last_name(self) -> Optional[str]:
        return self.contact.last_name if self.contact else None

    @property
    def contact_email(self) -> Optional[str]:
        return self.contact.email if self.contact else None

    @property
    def contact_phone(self) -> Optional[str]:
        return self.contact.phone if self.contact else None

    @property
    def owner_name(self) -> Optional[str]:
        # Leads might not have a direct owner in the model, but we can fallback to account owner
        return self.account.owner_name if self.account else None
