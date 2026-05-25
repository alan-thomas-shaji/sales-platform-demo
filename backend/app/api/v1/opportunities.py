"""
app/api/v1/opportunities.py
---------------------------
REST router for the Opportunity resource.

Endpoints
---------
GET  /opportunities                List all opportunities (paginated).
GET  /opportunities/pipeline       Get all open opportunities grouped by stage.
POST /opportunities                Create a new opportunity directly.
GET  /opportunities/{id}           Get a single opportunity by ID.
PATCH /opportunities/{id}/stage    Update only the opportunity's stage.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select, or_
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.models.account import Account
from app.models.opportunity import Opportunity, OpportunityStage
from app.schemas.opportunity import (
    OpportunityCreate,
    OpportunityRead,
    OpportunityStageUpdate,
    OpportunitySummary,
    PipelineResponse,
)
from app.services.handoff import maybe_seed_handoff_for_stage

router = APIRouter(prefix="/opportunities", tags=["Opportunities"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_opportunity_or_404(opportunity_id: int, session: Session) -> Opportunity:
    """Fetch an opportunity by PK or raise a 404."""
    query = select(Opportunity).where(Opportunity.id == opportunity_id).options(
        selectinload(Opportunity.account)
    )
    opportunity = session.exec(query).first()
    if not opportunity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Opportunity {opportunity_id} not found.",
        )
    return opportunity


# ---------------------------------------------------------------------------
# GET /opportunities/pipeline
# ---------------------------------------------------------------------------

@router.get("/pipeline", response_model=PipelineResponse, summary="Get opportunity pipeline")
def get_pipeline(session: Session = Depends(get_session)) -> PipelineResponse:
    """
    Return open opportunities grouped by stage.

    Useful for rendering a kanban-style pipeline board.
    Closed and handoff stages are excluded by default to keep the board focused.
    """
    closed_stages = [
        OpportunityStage.CLOSED_WON,
        OpportunityStage.CLOSED_LOST,
        OpportunityStage.DELIVERY_HANDOFF,
    ]
    
    query = select(Opportunity).where(Opportunity.stage.notin_(closed_stages)).options(  # type: ignore[attr-defined]
        selectinload(Opportunity.account)
    )
    open_opportunities = session.exec(query).all()

    # Group by stage
    stages_map = {stage.value: [] for stage in OpportunityStage if stage not in closed_stages}
    
    for opp in open_opportunities:
        if opp.stage.value in stages_map:
            stages_map[opp.stage.value].append(opp)
            
    return PipelineResponse(stages=stages_map)


# ---------------------------------------------------------------------------
# GET /opportunities
# ---------------------------------------------------------------------------

@router.get("", response_model=List[OpportunitySummary], summary="List opportunities")
def list_opportunities(
    stage: Optional[OpportunityStage] = Query(default=None, description="Filter by stage"),
    search: Optional[str] = Query(default=None, description="Search term"),
    limit: int = Query(default=50, ge=1, le=200, description="Max records to return"),
    offset: int = Query(default=0, ge=0, description="Pagination offset"),
    session: Session = Depends(get_session),
) -> List[Opportunity]:
    """Return a paginated list of opportunities, optionally filtered by `stage` and `search`."""
    query = select(Opportunity).options(
        selectinload(Opportunity.account)
    )

    if search:
        query = query.join(Account, isouter=True)
        search_term = f"%{search}%"
        query = query.where(
            or_(
                Opportunity.name.ilike(search_term),
                Opportunity.owner_name.ilike(search_term),
                Account.name.ilike(search_term),
            )
        )

    if stage:
        query = query.where(Opportunity.stage == stage)

    query = query.offset(offset).limit(limit)
    return list(session.exec(query).all())


# ---------------------------------------------------------------------------
# POST /opportunities
# ---------------------------------------------------------------------------

@router.post("", response_model=OpportunityRead, status_code=status.HTTP_201_CREATED, summary="Create opportunity")
def create_opportunity(
    body: OpportunityCreate,
    session: Session = Depends(get_session),
) -> Opportunity:
    """
    Create a new opportunity directly (bypassing the Lead conversion flow).
    
    This is useful for deals that originate from existing customers where
    a Lead qualification phase isn't necessary.
    """
    opportunity = Opportunity.model_validate(body)
    session.add(opportunity)
    session.commit()
    session.refresh(opportunity)
    return opportunity


# ---------------------------------------------------------------------------
# GET /opportunities/{id}
# ---------------------------------------------------------------------------

@router.get("/{opportunity_id}", response_model=OpportunityRead, summary="Get opportunity by ID")
def get_opportunity(
    opportunity_id: int,
    session: Session = Depends(get_session),
) -> Opportunity:
    """Return the full detail for a single opportunity."""
    return _get_opportunity_or_404(opportunity_id, session)


# ---------------------------------------------------------------------------
# PATCH /opportunities/{id}/stage
# ---------------------------------------------------------------------------

@router.patch("/{opportunity_id}/stage", response_model=OpportunityRead, summary="Update opportunity stage")
def update_opportunity_stage(
    opportunity_id: int,
    body: OpportunityStageUpdate,
    session: Session = Depends(get_session),
) -> Opportunity:
    """Transition an opportunity to a new pipeline stage."""
    opportunity = _get_opportunity_or_404(opportunity_id, session)

    opportunity.stage = body.stage
    session.add(opportunity)
    session.flush()
    maybe_seed_handoff_for_stage(session, opportunity_id, body.stage)
    session.commit()
    session.refresh(opportunity)
    return opportunity
