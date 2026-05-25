"""
app/api/v1/handoff.py
---------------------
Delivery handoff checklist endpoints (nested under opportunities).
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select

from app.db.session import get_session
from app.models.handoff_checklist_item import HandoffChecklistItem
from app.models.opportunity import Opportunity, OpportunityStage
from app.schemas.handoff import (
    HandoffChecklistItemRead,
    HandoffChecklistItemUpdate,
    HandoffChecklistResponse,
)

# Stages that require a sales → CS handoff checklist.
HANDOFF_STAGES = (OpportunityStage.CLOSED_WON, OpportunityStage.DELIVERY_HANDOFF)

router = APIRouter(prefix="/opportunities", tags=["Handoff"])


def _get_opportunity_or_404(opportunity_id: int, session: Session) -> Opportunity:
    opportunity = session.get(Opportunity, opportunity_id)
    if not opportunity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Opportunity {opportunity_id} not found.",
        )
    return opportunity


def _require_handoff_stage(opportunity: Opportunity) -> None:
    if opportunity.stage not in HANDOFF_STAGES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Handoff checklist is only available for closed won or delivery handoff opportunities.",
        )


def _build_checklist_response(items: list[HandoffChecklistItem]) -> HandoffChecklistResponse:
    completed = sum(1 for item in items if item.completed)
    return HandoffChecklistResponse(
        items=[HandoffChecklistItemRead.model_validate(item) for item in items],
        completed_count=completed,
        total_count=len(items),
    )


@router.get(
    "/{opportunity_id}/handoff-checklist",
    response_model=HandoffChecklistResponse,
    summary="Get handoff checklist for an opportunity",
)
def get_handoff_checklist(
    opportunity_id: int,
    session: Session = Depends(get_session),
) -> HandoffChecklistResponse:
    """Return checklist items and completion progress for a handoff-eligible deal."""
    opportunity = _get_opportunity_or_404(opportunity_id, session)
    _require_handoff_stage(opportunity)

    items = list(
        session.exec(
            select(HandoffChecklistItem)
            .where(HandoffChecklistItem.opportunity_id == opportunity_id)
            .order_by(HandoffChecklistItem.id)  # type: ignore[arg-type]
        ).all()
    )
    return _build_checklist_response(items)


@router.patch(
    "/{opportunity_id}/handoff-checklist/{item_id}",
    response_model=HandoffChecklistItemRead,
    summary="Update a handoff checklist item",
)
def update_handoff_checklist_item(
    opportunity_id: int,
    item_id: int,
    body: HandoffChecklistItemUpdate,
    session: Session = Depends(get_session),
) -> HandoffChecklistItem:
    """Toggle completion state for a single checklist item."""
    opportunity = _get_opportunity_or_404(opportunity_id, session)
    _require_handoff_stage(opportunity)

    item = session.get(HandoffChecklistItem, item_id)
    if not item or item.opportunity_id != opportunity_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Handoff checklist item {item_id} not found for this opportunity.",
        )

    item.completed = body.completed
    session.add(item)
    session.commit()
    session.refresh(item)
    return item
