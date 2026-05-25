"""
app/schemas/opportunity.py
--------------------------
Pydantic schemas for the Opportunity API.
"""

from datetime import date, datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.opportunity import OpportunityStage


class OpportunityBase(BaseModel):
    """Fields shared by all Opportunity response schemas."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    lead_id: Optional[int]
    account_id: Optional[int]
    name: str
    stage: OpportunityStage
    value: Optional[float]
    expected_close_date: Optional[date]
    probability: Optional[int]
    owner_name: Optional[str]
    account_name: Optional[str] = None
    created_at: datetime


class OpportunitySummary(OpportunityBase):
    """Lightweight representation used in list and pipeline responses."""


class OpportunityRead(OpportunityBase):
    """Full opportunity detail."""


class OpportunityStageUpdate(BaseModel):
    """Request body for PATCH /opportunities/{id}/stage."""

    stage: OpportunityStage


class OpportunityCreate(BaseModel):
    """Request body for POST /opportunities."""

    name: str = Field(min_length=1, max_length=255)
    account_id: Optional[int] = None
    lead_id: Optional[int] = None
    stage: OpportunityStage = OpportunityStage.QUALIFIED_OPPORTUNITY
    value: Optional[float] = Field(default=None, ge=0)
    expected_close_date: Optional[date] = None
    probability: Optional[int] = Field(default=50, ge=0, le=100)
    owner_name: Optional[str] = None


class PipelineResponse(BaseModel):
    """Response schema for the GET /opportunities/pipeline endpoint."""
    
    stages: Dict[str, List[OpportunitySummary]]
