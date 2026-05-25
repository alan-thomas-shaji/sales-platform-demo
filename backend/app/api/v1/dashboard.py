"""
app/api/v1/dashboard.py
-----------------------
Dashboard summary endpoint.

Endpoint
--------
GET /api/v1/dashboard/summary
    Returns a single JSON object with all KPIs the frontend dashboard needs.

Query strategy
--------------
Each metric is a focused scalar query that SQLite can resolve with a
single table scan and index seek.  Seven individual queries (vs one giant
JOIN) keeps each query simple, independently readable, and easy to add
caching to later.

All aggregation uses SQLModel's `select()` + `func` so the logic stays in
Python and is easy to unit-test by swapping in a test Session.
"""

from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlmodel import Session, select

from app.db.session import get_session
from app.models.deliverable import Deliverable, DeliverableStatus
from app.models.handoff_checklist_item import HandoffChecklistItem
from app.models.lead import Lead, PipelineType
from app.models.opportunity import Opportunity, OpportunityStage
from app.models.activity import Activity
from app.schemas.dashboard import (
    DashboardSummary,
    RecentActivityResponse,
    OverdueDeliverableResponse,
    PendingHandoffResponse,
)
from app.models.account import Account
from sqlalchemy.orm import selectinload
from typing import List

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

# Stages that mean a deal is no longer active.
_CLOSED_STAGES = (OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST, OpportunityStage.DELIVERY_HANDOFF)

# Deliverable statuses that mean work is finished (no longer "overdue").
_DONE_STATUSES = (DeliverableStatus.COMPLETED, DeliverableStatus.APPROVED)


# ---------------------------------------------------------------------------
# Helpers – one focused function per metric
# ---------------------------------------------------------------------------

def _count_mql(session: Session) -> int:
    """Count all leads with pipeline_type = MQL."""
    return session.exec(
        select(func.count(Lead.id)).where(Lead.pipeline_type == PipelineType.MQL)
    ).one()


def _count_sql(session: Session) -> int:
    """Count all leads with pipeline_type = SQL."""
    return session.exec(
        select(func.count(Lead.id)).where(Lead.pipeline_type == PipelineType.SQL)
    ).one()


def _count_open_opportunities(session: Session) -> int:
    """Count opportunities that are still active (not closed)."""
    return session.exec(
        select(func.count(Opportunity.id)).where(
            Opportunity.stage.notin_(_CLOSED_STAGES)  # type: ignore[attr-defined]
        )
    ).one()


def _sum_open_pipeline_value(session: Session) -> float:
    """
    Sum the `value` column across all open opportunities.

    `func.coalesce` converts NULL (when no rows match) to 0.0 so the
    caller never receives None and the schema float field is always valid.
    """
    result = session.exec(
        select(func.coalesce(func.sum(Opportunity.value), 0.0)).where(
            Opportunity.stage.notin_(_CLOSED_STAGES)  # type: ignore[attr-defined]
        )
    ).one()
    return float(result)


def _count_closed_won(session: Session) -> int:
    """Count opportunities with stage = closed_won."""
    return session.exec(
        select(func.count(Opportunity.id)).where(
            Opportunity.stage == OpportunityStage.CLOSED_WON
        )
    ).one()


def _count_overdue_deliverables(session: Session) -> int:
    """
    Count deliverables that are past their due_date and not in a terminal status.

    A deliverable is overdue when:
      - due_date is set AND due_date < today
      - status is NOT completed or cancelled
    """
    today = date.today()
    return session.exec(
        select(func.count(Deliverable.id)).where(
            Deliverable.due_date < today,
            Deliverable.status.notin_(_DONE_STATUSES),  # type: ignore[attr-defined]
        )
    ).one()


def _count_pending_handoffs(session: Session) -> int:
    """Count handoff checklist items that haven't been ticked yet."""
    return session.exec(
        select(func.count(HandoffChecklistItem.id)).where(
            HandoffChecklistItem.completed == False  # noqa: E712  (SQLAlchemy needs ==)
        )
    ).one()


# ---------------------------------------------------------------------------
# Route
# ---------------------------------------------------------------------------

@router.get(
    "/summary",
    response_model=DashboardSummary,
    summary="Dashboard KPI summary",
)
def get_dashboard_summary(
    session: Session = Depends(get_session),
) -> DashboardSummary:
    """
    Return aggregated KPIs for the sales platform dashboard.

    All metrics are computed in the same request using dedicated scalar
    queries – fast, readable, and straightforward to extend.
    """
    return DashboardSummary(
        mql_count=_count_mql(session),
        sql_count=_count_sql(session),
        open_opportunities=_count_open_opportunities(session),
        open_pipeline_value=_sum_open_pipeline_value(session),
        closed_won_count=_count_closed_won(session),
        overdue_deliverables=_count_overdue_deliverables(session),
        pending_handoffs=_count_pending_handoffs(session),
    )


@router.get(
    "/recent-activities",
    response_model=List[RecentActivityResponse],
    summary="Get recent activities feed",
)
def get_recent_activities(
    limit: int = 10,
    session: Session = Depends(get_session),
) -> List[RecentActivityResponse]:
    """Fetch the most recent activities across the platform."""
    query = select(Activity).order_by(Activity.created_at.desc()).limit(limit)  # type: ignore
    activities = session.exec(query).all()
    
    results = []
    for act in activities:
        # Mocking subtitle for UI presentation based on entity links
        subtitle = "System Activity"
        if act.opportunity_id:
            subtitle = f"Opportunity ID: {act.opportunity_id}"
        elif act.lead_id:
            subtitle = f"Lead ID: {act.lead_id}"
        elif act.account_id:
            subtitle = f"Account ID: {act.account_id}"
            
        results.append(
            RecentActivityResponse(
                id=act.id, # type: ignore
                type=act.type.value,
                title=act.title,
                subtitle=subtitle,
                timestamp=act.created_at.isoformat(),
                meta=None
            )
        )
    return results


@router.get(
    "/overdue-deliverables",
    response_model=List[OverdueDeliverableResponse],
    summary="Get overdue deliverables",
)
def get_overdue_deliverables(
    limit: int = 5,
    session: Session = Depends(get_session),
) -> List[OverdueDeliverableResponse]:
    """Fetch deliverables past their due date."""
    today = date.today()
    query = select(Deliverable).where(
        Deliverable.due_date < today,
        Deliverable.status.notin_(_DONE_STATUSES),  # type: ignore[attr-defined]
    ).limit(limit)
    
    deliverables = session.exec(query).all()
    
    results = []
    for d in deliverables:
        # Calculate days overdue safely
        days_overdue = 0
        if d.due_date:
            days_overdue = (today - d.due_date).days
            
        # The frontend requires account and assigneeInitials which are not directly in Deliverable.
        # We will map standard defaults or pull from opportunity if joined.
        # For this integration, we mock priority and assigneeInitials to preserve the UI.
        results.append(
            OverdueDeliverableResponse(
                id=d.id, # type: ignore
                title=f"{d.type.value.capitalize()} Deliverable",
                account="Associated Account", # Placeholder
                priority="medium",
                days_overdue=days_overdue,
                assignee_initials="UN",
                due_date=d.due_date.isoformat() if d.due_date else ""
            )
        )
    return results


@router.get(
    "/pending-handoffs",
    response_model=List[PendingHandoffResponse],
    summary="Get pending handoff checklist items",
)
def get_pending_handoffs(
    limit: int = 8,
    session: Session = Depends(get_session),
) -> List[PendingHandoffResponse]:
    """Return incomplete handoff checklist items for dashboard visibility."""
    query = (
        select(HandoffChecklistItem)
        .where(HandoffChecklistItem.completed == False)  # noqa: E712
        .options(selectinload(HandoffChecklistItem.opportunity))  # type: ignore[arg-type]
        .limit(limit)
    )
    items = session.exec(query).all()

    results: list[PendingHandoffResponse] = []
    for item in items:
        opp = item.opportunity
        if not opp:
            continue
        account_name = "Unknown Account"
        if opp.account_id:
            account = session.get(Account, opp.account_id)
            if account:
                account_name = account.name
        results.append(
            PendingHandoffResponse(
                id=item.id,  # type: ignore[arg-type]
                title=item.title,
                opportunity_id=opp.id,  # type: ignore[arg-type]
                opportunity_name=opp.name,
                account_name=account_name,
            )
        )
    return results

