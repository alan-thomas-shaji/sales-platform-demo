"""
app/models/demo_integration_connection.py
-----------------------------------------
SQLModel table model for the `demo_integration_connections` table.

Tracks which third-party integrations (CRM, email, calendar, etc.) have been
connected to the demo platform and their current sync status.  Designed for
demo / showcase purposes — not a production OAuth token store.
"""

from __future__ import annotations

import enum
from datetime import datetime, timezone
from typing import Optional

from sqlmodel import Field, SQLModel


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class IntegrationProvider(str, enum.Enum):
    """
    Supported third-party integration providers shown in the demo UI.

    SALESFORCE  – Salesforce CRM.
    HUBSPOT     – HubSpot CRM / Marketing.
    GMAIL       – Google Workspace email.
    OUTLOOK     – Microsoft 365 email and calendar.
    SLACK       – Slack messaging and notifications.
    CALENDLY    – Calendly scheduling.
    OTHER       – generic / custom integration.
    """
    SALESFORCE = "salesforce"
    HUBSPOT    = "hubspot"
    GMAIL      = "gmail"
    OUTLOOK    = "outlook"
    SLACK      = "slack"
    CALENDLY   = "calendly"
    OTHER      = "other"


class IntegrationStatus(str, enum.Enum):
    """
    Current state of the integration connection.

    CONNECTED    – active and syncing successfully.
    DISCONNECTED – manually unlinked by the user.
    ERROR        – connection exists but last sync failed.
    PENDING      – OAuth flow started but not yet completed.
    """
    CONNECTED    = "connected"
    DISCONNECTED = "disconnected"
    ERROR        = "error"
    PENDING      = "pending"


# ---------------------------------------------------------------------------
# DemoIntegrationConnection
# ---------------------------------------------------------------------------

class DemoIntegrationConnection(SQLModel, table=True):
    """
    Represents a single configured integration with a third-party provider.

    No relationships: integration connections are global platform-level
    records, not tied to a specific Account or Opportunity in the demo.
    """

    __tablename__ = "demo_integration_connections"

    # ------------------------------------------------------------------
    # Primary key
    # ------------------------------------------------------------------
    id: Optional[int] = Field(default=None, primary_key=True)

    # ------------------------------------------------------------------
    # Core fields
    # ------------------------------------------------------------------
    provider: IntegrationProvider = Field(index=True)
    status: IntegrationStatus = Field(
        default=IntegrationStatus.PENDING,
        index=True,
    )

    # Timestamp of the most recent successful connection / OAuth exchange.
    connected_at: Optional[datetime] = Field(default=None)

    # ------------------------------------------------------------------
    # Timestamps
    # ------------------------------------------------------------------
    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc),
    )

    # ------------------------------------------------------------------
    # Computed helpers (not persisted)
    # ------------------------------------------------------------------
    @property
    def is_active(self) -> bool:
        """True only when the connection is live and syncing."""
        return self.status == IntegrationStatus.CONNECTED
