"""
app/schemas/lead.py
-------------------
Pydantic / SQLModel schemas for the Lead API surface.

Schema layering
---------------
LeadBase          – shared field definitions (no PK, no timestamps).
LeadRead          – full read response, includes id + created_at.
LeadSummary       – lightweight list-view response (omits notes).
LeadStageUpdate   – request body for PATCH /leads/{id}/stage.
ConvertLeadRequest – optional request body for POST /leads/{id}/convert.

Using separate Read / Summary shapes is a common interview talking point:
the list endpoint returns summary objects to keep payloads small, while the
detail endpoint returns the full object.
"""

from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator

from app.models.lead import LeadSource, LeadStage, PipelineType
from app.models.opportunity import OpportunityStage


# ---------------------------------------------------------------------------
# Lead schemas
# ---------------------------------------------------------------------------

class LeadBase(BaseModel):
    """Fields shared by all Lead response schemas."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    account_id: Optional[int]
    contact_id: Optional[int]
    title: str
    pipeline_type: PipelineType
    stage: LeadStage
    source: Optional[LeadSource]
    estimated_value: Optional[float]
    created_at: datetime

    # Hydrated fields from joined Account and Contact
    company_name: Optional[str] = None
    contact_first_name: Optional[str] = None
    contact_last_name: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    owner_name: Optional[str] = None

class LeadCreate(BaseModel):
    """Schema for creating a new lead."""
    first_name: str
    last_name: str
    email: str
    company: str
    title: str
    source: LeadSource
    estimated_value: Optional[float] = None



class LeadSummary(LeadBase):
    """
    Lightweight representation used in list responses.
    Omits `notes` to keep the payload small.
    """


class LeadRead(LeadBase):
    """Full lead detail including notes."""

    notes: Optional[str]


# ---------------------------------------------------------------------------
# Request bodies
# ---------------------------------------------------------------------------

class LeadStageUpdate(BaseModel):
    """Request body for PATCH /leads/{id}/stage."""

    stage: LeadStage

    @field_validator("stage")
    @classmethod
    def stage_must_not_be_converted(cls, v: LeadStage) -> LeadStage:
        """
        CONVERTED is set automatically by the convert endpoint – reject it here.
        Prevents clients from manually jumping to CONVERTED without creating
        an Opportunity, which would leave the data in an inconsistent state.
        """
        if v == LeadStage.CONVERTED:
            raise ValueError(
                "Use POST /leads/{id}/convert-to-opportunity to convert a lead."
            )
        return v


class ConvertLeadRequest(BaseModel):
    """
    Optional request body for POST /leads/{id}/convert-to-opportunity.

    All fields are optional – sensible defaults are derived from the lead
    when not supplied.
    """

    opportunity_name: Optional[str] = None
    """Defaults to the lead's title if omitted."""

    value: Optional[float] = None
    """Defaults to the lead's estimated_value if omitted."""

    expected_close_date: Optional[date] = None
    owner_name: Optional[str] = None
    stage: OpportunityStage = OpportunityStage.QUALIFIED_OPPORTUNITY


# ---------------------------------------------------------------------------
# Opportunity response schema (returned by the convert endpoint)
# ---------------------------------------------------------------------------

class OpportunityRead(BaseModel):
    """Minimal opportunity read schema used as the convert-endpoint response."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    lead_id: Optional[int]
    account_id: Optional[int]
    name: str
    stage: OpportunityStage
    value: Optional[float]
    expected_close_date: Optional[date]
    owner_name: Optional[str]
    created_at: datetime
