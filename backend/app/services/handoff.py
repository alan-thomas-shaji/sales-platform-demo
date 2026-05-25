"""
Ensure a delivery handoff checklist exists when a deal enters a handoff stage.
"""

from sqlmodel import Session, select, func

from app.models.handoff_checklist_item import HandoffChecklistItem
from app.models.opportunity import OpportunityStage

# Shared with seed — first 7 items for deals that close via drag-and-drop
HANDOFF_CHECKLIST_TEMPLATES = [
    "Signed contract uploaded to document store",
    "Kickoff meeting scheduled with CS team",
    "Technical onboarding pack shared with client",
    "Billing details confirmed in finance system",
    "CRM opportunity marked as Closed Won",
    "Implementation timeline agreed and signed off",
    "Security credentials provisioned for client",
]

_HANDOFF_STAGES = (OpportunityStage.CLOSED_WON, OpportunityStage.DELIVERY_HANDOFF)


def ensure_handoff_checklist(session: Session, opportunity_id: int) -> None:
    """Create default checklist rows when none exist (e.g. after drag to Closed Won)."""
    count = session.exec(
        select(func.count(HandoffChecklistItem.id)).where(
            HandoffChecklistItem.opportunity_id == opportunity_id
        )
    ).one()
    if count and count > 0:
        return

    for i, title in enumerate(HANDOFF_CHECKLIST_TEMPLATES):
        session.add(
            HandoffChecklistItem(
                opportunity_id=opportunity_id,
                title=title,
                completed=i < 2,
            )
        )


def maybe_seed_handoff_for_stage(
    session: Session,
    opportunity_id: int,
    stage: OpportunityStage,
) -> None:
    if stage in _HANDOFF_STAGES:
        ensure_handoff_checklist(session, opportunity_id)
