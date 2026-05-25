"""
app/models/account.py
---------------------
SQLModel table model for the `accounts` table.

An Account represents a company or organisation tracked in the sales platform.
"""



from datetime import datetime, timezone
from typing import TYPE_CHECKING, List, Optional

from sqlmodel import Field, Relationship, SQLModel
from enum import Enum

if TYPE_CHECKING:
    # Imported for type hints only – avoids circular imports at runtime.
    from app.models.contact import Contact
    from app.models.lead import Lead
    from app.models.opportunity import Opportunity
    from app.models.activity import Activity


# ---------------------------------------------------------------------------
# Enums / literals
# ---------------------------------------------------------------------------

class CompanySize(str):
    """
    Thin string alias used as a column value.
    Not a true Enum so SQLite stores a plain string without extra schema.

    Accepted values: "1-10", "11-50", "51-200", "201-500", "500+"
    """

class AccountStatus(str, Enum):
    ACTIVE = "active"
    AT_RISK = "at_risk"
    PROSPECT = "prospect"
    CHURNED = "churned"


# ---------------------------------------------------------------------------
# Account
# ---------------------------------------------------------------------------

class Account(SQLModel, table=True):
    """
    Represents a company (account) in the CRM.

    Relationships:
        contacts → list of Contact rows whose account_id == this Account's id.
    """

    __tablename__ = "accounts"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    name: str = Field(index=True, min_length=1, max_length=255)
    industry: Optional[str] = Field(default=None, max_length=100)
    website: Optional[str] = Field(default=None, max_length=255)

    # e.g. "1-10", "11-50", "51-200", "201-500", "500+"
    company_size: Optional[str] = Field(default=None, max_length=20)

    # CRM Fields
    status: AccountStatus = Field(default=AccountStatus.PROSPECT)
    arr: float = Field(default=0.0)
    health_score: Optional[int] = Field(default=None) # 0 to 100
    renewal_date: Optional[str] = Field(default=None, max_length=50)
    owner_name: Optional[str] = Field(default=None, max_length=255)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    contacts: List["Contact"] = Relationship(back_populates="account")
    leads: List["Lead"] = Relationship(back_populates="account")
    opportunities: List["Opportunity"] = Relationship(back_populates="account")
    activities: List["Activity"] = Relationship(back_populates="account")
