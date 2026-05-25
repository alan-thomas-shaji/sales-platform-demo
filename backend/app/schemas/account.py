"""
app/schemas/account.py
----------------------
Pydantic schemas for the Account API.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.account import AccountStatus


class AccountBase(BaseModel):
    """Fields shared by all Account schemas."""
    model_config = ConfigDict(from_attributes=True)

    name: str
    industry: Optional[str] = None
    website: Optional[str] = None
    company_size: Optional[str] = None
    status: AccountStatus = AccountStatus.PROSPECT
    arr: float = 0.0
    health_score: Optional[int] = None
    renewal_date: Optional[str] = None
    owner_name: Optional[str] = None


class AccountRead(AccountBase):
    """Full account representation including computed fields."""
    id: int
    created_at: datetime
    
    open_opportunities_count: int = 0
    contacts_count: int = 0


class AccountCreate(AccountBase):
    """Payload for POST /accounts"""
    name: str = Field(min_length=1, max_length=255)


class AccountUpdate(BaseModel):
    """Payload for PATCH /accounts/{id}"""
    name: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    company_size: Optional[str] = None
    status: Optional[AccountStatus] = None
    arr: Optional[float] = None
    health_score: Optional[int] = None
    renewal_date: Optional[str] = None
    owner_name: Optional[str] = None
