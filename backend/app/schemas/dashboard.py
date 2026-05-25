"""
app/schemas/dashboard.py
------------------------
Response schema for the dashboard summary endpoint.

Each field maps directly to a metric shown in the frontend dashboard.
Keeping this as a flat schema (rather than nested groups) makes the
frontend consume it with zero transformation.
"""

from typing import Optional
from pydantic import BaseModel, Field


class DashboardSummary(BaseModel):
    """
    Aggregate metrics returned by GET /api/v1/dashboard/summary.

    Pipeline metrics
    ----------------
    mql_count           – leads with pipeline_type = MQL (any stage).
    sql_count           – leads with pipeline_type = SQL (any stage).
    open_opportunities  – opportunities NOT in closed_won / closed_lost.
    open_pipeline_value – sum of `value` across all open opportunities.
    closed_won_count    – opportunities with stage = closed_won.

    Operational metrics
    -------------------
    overdue_deliverables – deliverables past their due_date and not complete/cancelled.
    pending_handoffs     – handoff checklist items not yet ticked (completed = False).
    """

    # --- Pipeline ---
    mql_count: int = Field(description="Leads in the MQL pipeline")
    sql_count: int = Field(description="Leads in the SQL pipeline")
    open_opportunities: int = Field(description="Opportunities not yet closed")
    open_pipeline_value: float = Field(description="Sum of value across open opportunities")
    closed_won_count: int = Field(description="Deals successfully closed")

    # --- Operational ---
    overdue_deliverables: int = Field(description="Deliverables past due date, not done")
    pending_handoffs: int = Field(description="Handoff checklist items not yet completed")


class RecentActivityResponse(BaseModel):
    """Schema for the Recent Activity feed."""
    id: int
    type: str
    title: str
    subtitle: str
    timestamp: str  # e.g., ISO string, or let FastAPI serialize datetime
    meta: Optional[str] = None


class OverdueDeliverableResponse(BaseModel):
    """Schema for the Overdue Deliverables widget."""
    id: int
    title: str
    account: str
    priority: str
    days_overdue: int
    assignee_initials: str
    due_date: str


class PendingHandoffResponse(BaseModel):
    """Schema for the Pending Handoffs dashboard widget."""
    id: int
    title: str
    opportunity_id: int
    opportunity_name: str
    account_name: str

