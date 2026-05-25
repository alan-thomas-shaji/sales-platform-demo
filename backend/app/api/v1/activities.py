"""
app/api/v1/activities.py
------------------------
REST router for the Activity resource.

Endpoints
---------
GET    /activities            List activities with optional entity filters.
POST   /activities            Create a new activity.
DELETE /activities/{id}       Delete an activity by ID.

Architecture notes
------------------
- Eager-loads account, lead, and opportunity relationships so the response
  includes human-readable names without N+1 queries.
- All filters are optional and composable (e.g. ?opportunity_id=3&type=note).
- Results are always sorted newest-first (created_at DESC).
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.models.activity import Activity, ActivityType
from app.schemas.activity import ActivityCreate, ActivityRead

router = APIRouter(tags=["Activities"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _activity_to_read(act: Activity) -> ActivityRead:
    """Map an Activity ORM instance to the read schema with entity names."""
    return ActivityRead(
        id=act.id,  # type: ignore[arg-type]
        type=act.type,
        title=act.title,
        description=act.description,
        account_id=act.account_id,
        lead_id=act.lead_id,
        opportunity_id=act.opportunity_id,
        account_name=act.account.name if act.account else None,
        lead_name=act.lead.title if act.lead else None,
        opportunity_name=act.opportunity.name if act.opportunity else None,
        created_at=act.created_at,
    )


def _base_query():
    """Reusable base select with eager-loaded relationships."""
    return select(Activity).options(
        selectinload(Activity.account),
        selectinload(Activity.lead),
        selectinload(Activity.opportunity),
    )


# ---------------------------------------------------------------------------
# GET /activities
# ---------------------------------------------------------------------------

@router.get(
    "",
    response_model=List[ActivityRead],
    summary="List activities",
)
def list_activities(
    account_id: Optional[int] = Query(default=None, description="Filter by account"),
    lead_id: Optional[int] = Query(default=None, description="Filter by lead"),
    opportunity_id: Optional[int] = Query(default=None, description="Filter by opportunity"),
    type: Optional[ActivityType] = Query(default=None, description="Filter by activity type"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    session: Session = Depends(get_session),
) -> List[ActivityRead]:
    """
    Return activities sorted by created_at DESC, with optional entity filters.

    All filters are composable — pass multiple to narrow results.
    """
    query = _base_query()

    if account_id is not None:
        query = query.where(Activity.account_id == account_id)
    if lead_id is not None:
        query = query.where(Activity.lead_id == lead_id)
    if opportunity_id is not None:
        query = query.where(Activity.opportunity_id == opportunity_id)
    if type is not None:
        query = query.where(Activity.type == type)

    query = query.order_by(Activity.created_at.desc()).offset(offset).limit(limit)  # type: ignore[union-attr]

    activities = session.exec(query).all()
    return [_activity_to_read(act) for act in activities]


# ---------------------------------------------------------------------------
# POST /activities
# ---------------------------------------------------------------------------

@router.post(
    "",
    response_model=ActivityRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create activity",
)
def create_activity(
    body: ActivityCreate,
    session: Session = Depends(get_session),
) -> ActivityRead:
    """
    Log a new activity against any combination of account, lead, opportunity.
    """
    activity = Activity(
        type=body.type,
        title=body.title,
        description=body.description,
        account_id=body.account_id,
        lead_id=body.lead_id,
        opportunity_id=body.opportunity_id,
    )
    session.add(activity)
    session.commit()
    session.refresh(activity)

    # Re-fetch with relationships loaded
    stmt = _base_query().where(Activity.id == activity.id)
    loaded = session.exec(stmt).first()
    if not loaded:
        # Should never happen — we just created it
        raise HTTPException(status_code=500, detail="Failed to reload activity")
    return _activity_to_read(loaded)


# ---------------------------------------------------------------------------
# DELETE /activities/{id}
# ---------------------------------------------------------------------------

@router.delete(
    "/{activity_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete activity",
)
def delete_activity(
    activity_id: int,
    session: Session = Depends(get_session),
) -> None:
    """Remove an activity by ID."""
    activity = session.get(Activity, activity_id)
    if not activity:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Activity {activity_id} not found.",
        )
    session.delete(activity)
    session.commit()
