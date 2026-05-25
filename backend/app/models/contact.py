"""
app/models/contact.py
---------------------
SQLModel table model for the `contacts` table.

A Contact represents an individual person associated with an Account.
"""



from datetime import datetime, timezone
from typing import TYPE_CHECKING, List, Optional

from sqlmodel import Field, Relationship, SQLModel

if TYPE_CHECKING:
    # Imported for type hints only – avoids circular imports at runtime.
    from app.models.account import Account
    from app.models.lead import Lead


# ---------------------------------------------------------------------------
# Contact
# ---------------------------------------------------------------------------

class Contact(SQLModel, table=True):
    """
    Represents a person (contact) linked to an Account in the CRM.

    Relationships:
        account → the parent Account this contact belongs to.
    """

    __tablename__ = "contacts"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Foreign key
    # ------------------------------------------------------------------
    account_id: Optional[int] = Field(
        default=None,
        foreign_key="accounts.id",
        index=True,
    )

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    email: str = Field(index=True, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=30)
    title: Optional[str] = Field(default=None, max_length=150)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Relationships
    # ------------------------------------------------------------------
    account: Optional["Account"] = Relationship(back_populates="contacts")
    leads: List["Lead"] = Relationship(back_populates="contact")

    # ------------------------------------------------------------------
    # Computed helpers (not persisted)
    # ------------------------------------------------------------------
    @property
    def full_name(self) -> str:
        """Convenience accessor used in serialisation / display."""
        return f"{self.first_name} {self.last_name}"
