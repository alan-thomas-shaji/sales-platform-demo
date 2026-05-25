from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select, func, or_

from app.db.session import get_session
from app.models.deliverable import Deliverable, DeliverableStatus
from app.schemas.deliverable import DeliverableCreate, DeliverableRead, DeliverableUpdate, DeliverableStats
from app.models.opportunity import Opportunity
from sqlalchemy.orm import selectinload

router = APIRouter()

@router.get("", response_model=list[DeliverableRead])
def list_deliverables(
    session: Session = Depends(get_session),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    status: str | None = None,
    opportunity_id: int | None = None,
    search: str | None = None,
) -> Any:
    statement = select(Deliverable).options(selectinload(Deliverable.opportunity))

    if status:
        statement = statement.where(Deliverable.status == status)
    if opportunity_id:
        statement = statement.where(Deliverable.opportunity_id == opportunity_id)
    if search:
        search_term = f"%{search}%"
        # Search by title, opportunity name, or owner name
        # Since opportunity_name is a property on the model but not a db column,
        # we need to join opportunity to search by its name if search is provided.
        statement = statement.outerjoin(Opportunity, Deliverable.opportunity_id == Opportunity.id)
        statement = statement.where(
            or_(
                Deliverable.title.ilike(search_term),
                Deliverable.owner_name.ilike(search_term),
                Opportunity.name.ilike(search_term)
            )
        )

    statement = statement.order_by(Deliverable.due_date.desc().nulls_last())
    statement = statement.offset((page - 1) * page_size).limit(page_size)
    
    deliverables = session.exec(statement).all()
    return deliverables

@router.get("/stats", response_model=DeliverableStats)
def get_deliverable_stats(session: Session = Depends(get_session)) -> Any:
    deliverables = session.exec(select(Deliverable)).all()
    
    total = len(deliverables)
    not_started = sum(1 for d in deliverables if d.status == DeliverableStatus.NOT_STARTED)
    in_progress = sum(1 for d in deliverables if d.status == DeliverableStatus.IN_PROGRESS)
    internal_review = sum(1 for d in deliverables if d.status == DeliverableStatus.INTERNAL_REVIEW)
    sent_to_client = sum(1 for d in deliverables if d.status == DeliverableStatus.SENT_TO_CLIENT)
    approved = sum(1 for d in deliverables if d.status == DeliverableStatus.APPROVED)
    completed = sum(1 for d in deliverables if d.status == DeliverableStatus.COMPLETED)
    
    return DeliverableStats(
        total=total,
        not_started=not_started,
        in_progress=in_progress,
        internal_review=internal_review,
        sent_to_client=sent_to_client,
        approved=approved,
        completed=completed
    )

@router.get("/{id}", response_model=DeliverableRead)
def get_deliverable(id: int, session: Session = Depends(get_session)) -> Any:
    statement = select(Deliverable).options(selectinload(Deliverable.opportunity)).where(Deliverable.id == id)
    deliverable = session.exec(statement).first()
    if not deliverable:
        raise HTTPException(status_code=404, detail="Deliverable not found")
    return deliverable

@router.post("", response_model=DeliverableRead, status_code=201)
def create_deliverable(
    deliverable_in: DeliverableCreate, session: Session = Depends(get_session)
) -> Any:
    deliverable = Deliverable.model_validate(deliverable_in)
    session.add(deliverable)
    session.commit()
    session.refresh(deliverable)
    return deliverable

@router.patch("/{id}", response_model=DeliverableRead)
def update_deliverable(
    id: int, deliverable_in: DeliverableUpdate, session: Session = Depends(get_session)
) -> Any:
    statement = select(Deliverable).options(selectinload(Deliverable.opportunity)).where(Deliverable.id == id)
    deliverable = session.exec(statement).first()
    if not deliverable:
        raise HTTPException(status_code=404, detail="Deliverable not found")

    update_data = deliverable_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(deliverable, field, value)

    session.add(deliverable)
    session.commit()
    session.refresh(deliverable)
    return deliverable

@router.delete("/{id}", status_code=204)
def delete_deliverable(id: int, session: Session = Depends(get_session)) -> None:
    deliverable = session.get(Deliverable, id)
    if not deliverable:
        raise HTTPException(status_code=404, detail="Deliverable not found")
    session.delete(deliverable)
    session.commit()
