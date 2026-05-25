"""
app/api/v1/leads.py
-------------------
REST router for the Lead resource.

Endpoints
---------
GET  /leads                    List all leads (paginated, filterable by stage).
GET  /leads/{lead_id}          Get a single lead by ID.
PATCH /leads/{lead_id}/stage   Update only the lead's stage.
POST  /leads/{lead_id}/convert-to-opportunity
                               Convert a qualified lead into an Opportunity.

Architecture notes
------------------
- Route handlers stay thin: validate input → call query/mutation → return schema.
- All DB access goes through the injected `Session` – no raw SQL, no ORM magic
  outside of SQLModel's `select()`.
- The convert endpoint is a POST (state-changing, non-idempotent) with a
  sub-resource path (`/leads/{id}/convert-to-opportunity`) – a clean REST
  pattern for domain actions that don't map to standard CRUD.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, or_
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.models.account import Account
from app.models.contact import Contact
from app.models.lead import (
    Lead,
    LeadStage,
    PipelineType,
    MQL_CONVERTIBLE_STAGES,
    SQL_PROGRESSION_STAGES,
)
from app.models.opportunity import Opportunity, OpportunityStage
from app.schemas.lead import (
    ConvertLeadRequest,
    LeadRead,
    LeadStageUpdate,
    LeadSummary,
    OpportunityRead,
    LeadCreate,
)

router = APIRouter(prefix="/leads", tags=["Leads"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_lead_or_404(lead_id: int, session: Session) -> Lead:
    """
    Fetch a lead by PK or raise a 404.

    Centralising this avoids repeating the same DB call + error check in
    every endpoint – a pattern worth mentioning in an interview.
    """
    # Eagerly load relationships so properties like contact_first_name work
    statement = select(Lead).where(Lead.id == lead_id).options(
        selectinload(Lead.account),
        selectinload(Lead.contact),
    )
    lead = session.exec(statement).first()
    if not lead:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lead {lead_id} not found.",
        )
    return lead


# ---------------------------------------------------------------------------
# GET /leads
# ---------------------------------------------------------------------------

@router.get("", response_model=List[LeadSummary], summary="List leads")
def list_leads(
    stage: Optional[LeadStage] = Query(default=None, description="Filter by stage"),
    search: Optional[str] = Query(default=None, description="Search term for name, email, company, title"),
    limit: int = Query(default=50, ge=1, le=200, description="Max records to return"),
    offset: int = Query(default=0, ge=0, description="Pagination offset"),
    session: Session = Depends(get_session),
) -> List[Lead]:
    """
    Return a paginated list of leads, optionally filtered by `stage` and `search`.

    Uses the lightweight `LeadSummary` schema to keep list payloads small.
    """
    query = select(Lead).options(
        selectinload(Lead.account),
        selectinload(Lead.contact),
    )

    if search:
        query = query.join(Account, isouter=True).join(Contact, isouter=True)
        search_term = f"%{search}%"
        query = query.where(
            or_(
                Contact.first_name.ilike(search_term),
                Contact.last_name.ilike(search_term),
                Contact.email.ilike(search_term),
                Contact.phone.ilike(search_term),
                Account.name.ilike(search_term),
                Lead.title.ilike(search_term),
            )
        )

    if stage:
        query = query.where(Lead.stage == stage)

    query = query.offset(offset).limit(limit)
    return list(session.exec(query).all())

# ---------------------------------------------------------------------------
# POST /leads
# ---------------------------------------------------------------------------

@router.post("", response_model=LeadRead, status_code=status.HTTP_201_CREATED, summary="Create lead")
def create_lead(
    body: LeadCreate,
    session: Session = Depends(get_session),
) -> Lead:
    """Create a new lead, and auto-create the Account and Contact."""
    
    # 1. Ensure an Account exists or create it
    account = session.exec(select(Account).where(Account.name == body.company)).first()
    if not account:
        account = Account(name=body.company)
        session.add(account)
        session.flush()

    # 2. Ensure a Contact exists or create it
    contact = session.exec(select(Contact).where(Contact.email == body.email)).first()
    if not contact:
        contact = Contact(
            account_id=account.id,
            first_name=body.first_name,
            last_name=body.last_name,
            email=body.email,
        )
        session.add(contact)
        session.flush()

    # 3. Create the Lead
    lead = Lead(
        account_id=account.id,
        contact_id=contact.id,
        title=body.title,
        source=body.source,
        estimated_value=body.estimated_value,
        stage=LeadStage.MARKETING_QUALIFIED,
        pipeline_type=PipelineType.MQL,
    )
    session.add(lead)
    session.commit()
    session.refresh(lead)

    # Re-fetch to ensure relationships are loaded for Pydantic properties
    return _get_lead_or_404(lead.id, session)


# ---------------------------------------------------------------------------
# GET /leads/{lead_id}
# ---------------------------------------------------------------------------

@router.get("/{lead_id}", response_model=LeadRead, summary="Get lead by ID")
def get_lead(
    lead_id: int,
    session: Session = Depends(get_session),
) -> Lead:
    """Return the full detail for a single lead, including notes."""
    return _get_lead_or_404(lead_id, session)


# ---------------------------------------------------------------------------
# PATCH /leads/{lead_id}/stage
# ---------------------------------------------------------------------------

@router.patch(
    "/{lead_id}/stage",
    response_model=LeadRead,
    summary="Update lead stage",
)
def update_lead_stage(
    lead_id: int,
    body: LeadStageUpdate,
    session: Session = Depends(get_session),
) -> Lead:
    """
    Transition a lead to a new pipeline stage.

    The `CONVERTED` stage is reserved for the `/convert-to-opportunity` endpoint
    and is rejected here by the `LeadStageUpdate` validator.
    """
    lead = _get_lead_or_404(lead_id, session)

    # Guard: a CONVERTED lead is immutable via this endpoint.
    if lead.stage == LeadStage.CONVERTED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Lead is already converted. Manage it through its Opportunity.",
        )

    if lead.pipeline_type == PipelineType.SQL:
        if body.stage not in SQL_PROGRESSION_STAGES and body.stage != LeadStage.LOST:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid stage {body.stage.value} for an SQL lead.",
            )
    elif lead.pipeline_type == PipelineType.MQL:
        if body.stage in (LeadStage.SALES_ACCEPTED, LeadStage.QUALIFIED):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Use POST /leads/{id}/convert-to-sql before moving to SQL stages.",
            )

    lead.stage = body.stage
    session.add(lead)
    session.commit()
    session.refresh(lead)
    return lead


# ---------------------------------------------------------------------------
# POST /leads/{lead_id}/convert-to-sql
# ---------------------------------------------------------------------------

@router.post(
    "/{lead_id}/convert-to-sql",
    response_model=LeadRead,
    summary="Convert MQL lead to SQL pipeline",
)
def convert_mql_to_sql(
    lead_id: int,
    session: Session = Depends(get_session),
) -> Lead:
    """
    Promote a marketing-qualified lead into the sales pipeline.

    Sets pipeline_type = SQL and stage = sales_accepted.
    """
    lead = _get_lead_or_404(lead_id, session)

    if lead.pipeline_type != PipelineType.MQL:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Lead is already in the SQL pipeline.",
        )

    if lead.stage not in MQL_CONVERTIBLE_STAGES:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Lead must be Marketing Qualified or Assigned to Sales "
                "before converting to SQL."
            ),
        )

    if lead.stage in (LeadStage.CONVERTED, LeadStage.LOST):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Cannot convert a closed lead to SQL.",
        )

    lead.pipeline_type = PipelineType.SQL
    lead.stage = LeadStage.SALES_ACCEPTED
    session.add(lead)
    session.commit()
    session.refresh(lead)
    return lead


# ---------------------------------------------------------------------------
# POST /leads/{lead_id}/convert-to-opportunity
# ---------------------------------------------------------------------------

@router.post(
    "/{lead_id}/convert-to-opportunity",
    response_model=OpportunityRead,
    status_code=status.HTTP_201_CREATED,
    summary="Convert lead to opportunity",
)
def convert_lead_to_opportunity(
    lead_id: int,
    body: ConvertLeadRequest = Depends(),   # all fields optional – body may be {}
    session: Session = Depends(get_session),
) -> Opportunity:
    """
    Promote a Lead to an Opportunity.

    Business rules enforced:
    - The lead must not already be CONVERTED (idempotency guard).
    - The lead must not be LOST.
    - The new Opportunity inherits `account_id` and `lead_id` automatically,
      preserving full traceability back to the originating lead.
    - The lead's stage is set to CONVERTED atomically in the same transaction.

    Request body is fully optional – all fields fall back to sensible defaults
    derived from the lead itself.
    """
    lead = _get_lead_or_404(lead_id, session)

    # --- Guard: already converted ---
    if lead.stage == LeadStage.CONVERTED:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Lead has already been converted to an Opportunity.",
        )

    # --- Guard: lost leads cannot be converted ---
    if lead.stage == LeadStage.LOST:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A LOST lead cannot be converted. Update the stage first.",
        )

    if lead.pipeline_type != PipelineType.SQL:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Lead must be in the SQL pipeline. Convert from MQL first.",
        )

    if lead.stage != LeadStage.QUALIFIED:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Lead must be in the Qualified stage before creating an opportunity.",
        )

    # --- Build the Opportunity ---
    opportunity = Opportunity(
        lead_id=lead.id,
        account_id=lead.account_id,                               # inherit from lead
        name=body.opportunity_name or lead.title,                 # default to lead title
        stage=body.stage,
        value=body.value if body.value is not None else lead.estimated_value,
        expected_close_date=body.expected_close_date,
        owner_name=body.owner_name,
    )

    # --- Mark the lead as converted (same transaction) ---
    lead.stage = LeadStage.CONVERTED

    session.add(opportunity)
    session.add(lead)
    session.commit()
    session.refresh(opportunity)

    return opportunity
