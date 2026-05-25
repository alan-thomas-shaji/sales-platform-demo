"""
app/seed/seed_data.py
---------------------
Realistic demo data seeder for the Sales Platform application.

Generates believable IT-services company data that makes dashboard metrics
look populated and meaningful.

Volume (defaults):
    10  Accounts
    20  Contacts      (2 per account)
    25  Leads
    20  Opportunities (linked to leads & accounts)
    60  Activities    (mix of email / call / meeting / note / task)
    40  Deliverables  (2 per opportunity)
    50  HandoffChecklistItems (2-3 per closed-won opportunity)

Usage
-----
Run directly via Python (from backend/):
    python -m app.seed.seed_data

Or call `run_seed()` programmatically (e.g. from a CLI command or test fixture).
"""

import random
import logging

from faker import Faker
from sqlmodel import Session, select

from app.db.database import engine
from app.db.init_db import init_db

from app.models.account import Account
from app.models.contact import Contact
from app.models.lead import Lead, PipelineType, LeadStage, LeadSource
from app.models.opportunity import Opportunity, OpportunityStage
from app.models.activity import Activity, ActivityType
from app.models.deliverable import Deliverable, DeliverableType, DeliverableStatus, DeliverablePriority
from app.models.handoff_checklist_item import HandoffChecklistItem

from app.seed.helpers import random_date_past, random_date_future, weighted_choice

logger = logging.getLogger(__name__)
fake = Faker()
Faker.seed(42)
random.seed(42)


# ---------------------------------------------------------------------------
# Domain constants – IT services flavour
# ---------------------------------------------------------------------------

IT_INDUSTRIES = [
    "Cloud Infrastructure",
    "Managed IT Services",
    "Cybersecurity",
    "Software Development",
    "Data & Analytics",
    "DevOps Consulting",
    "Enterprise SaaS",
    "AI / Machine Learning",
    "IT Staffing",
    "Digital Transformation",
]

COMPANY_SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"]

JOB_TITLES = [
    "CTO", "VP of Engineering", "Head of IT", "IT Director",
    "Engineering Manager", "Solutions Architect", "DevOps Lead",
    "Security Manager", "Cloud Architect", "Product Manager",
]

LEAD_TITLES = [
    "Cloud Migration Inquiry",
    "Managed Services Evaluation",
    "Security Audit Request",
    "DevOps Transformation",
    "Data Platform Modernisation",
    "SaaS Platform Integration",
    "IT Infrastructure Overhaul",
    "Zero-Trust Security Implementation",
    "AI/ML Pilot Programme",
    "ERP System Replacement",
]

OPPORTUNITY_NAMES = [
    "Cloud Migration – Phase 1",
    "Managed SOC Annual Contract",
    "DevOps Toolchain Rollout",
    "Data Warehouse Modernisation",
    "Zero-Trust Network Deployment",
    "SaaS Integration Platform",
    "24/7 Infrastructure Monitoring",
    "AI-Powered Analytics Suite",
    "ERP Cloud Lift & Shift",
    "Endpoint Security Deployment",
    "Kubernetes Platform Build",
    "Disaster Recovery Programme",
]

OWNER_NAMES = [
    "Priya Sharma", "James O'Brien", "Mei-Ling Chen",
    "Carlos Reyes", "Aisha Mohammed", "Tom Lindqvist",
    "Fatima Al-Rashid", "Dmitri Volkov", "Sarah Kim",
]

ACTIVITY_TEMPLATES: dict[ActivityType, list[str]] = {
    ActivityType.EMAIL: [
        "Sent product overview deck",
        "Follow-up after demo call",
        "Pricing clarification sent",
        "Contract terms email",
        "Introductory outreach",
        "Responded to security questionnaire",
    ],
    ActivityType.CALL: [
        "Discovery call with stakeholders",
        "Technical deep-dive call",
        "Budget & timeline alignment",
        "Executive sponsor call",
        "Quarterly review call",
        "Reference check call",
    ],
    ActivityType.MEETING: [
        "On-site requirements workshop",
        "Solution demo presentation",
        "Legal contract review meeting",
        "Kickoff planning session",
        "Security review meeting",
        "Business case presentation",
    ],
    ActivityType.NOTE: [
        "Prospect mentioned competitor evaluation",
        "Champion confirmed internal budget approval",
        "IT team requested SOC 2 report",
        "Decision expected end of quarter",
        "Legal review in progress",
        "Positive feedback on pilot results",
    ],
    ActivityType.TASK: [
        "Prepare custom pricing proposal",
        "Schedule technical demo",
        "Send SOW draft for review",
        "Arrange reference customer call",
        "Complete security questionnaire",
        "Update CRM with discovery notes",
    ],
    ActivityType.PROPOSAL_SENT: [
        "Full commercial proposal delivered",
        "SOW v2 with revised scope sent",
        "Renewal proposal submitted",
        "Pilot-to-production proposal sent",
    ],
}

HANDOFF_CHECKLIST_TEMPLATES = [
    "Signed contract uploaded to document store",
    "Kickoff meeting scheduled with CS team",
    "Technical onboarding pack shared with client",
    "Billing details confirmed in finance system",
    "CRM opportunity marked as Closed Won",
    "Implementation timeline agreed and signed off",
    "Security credentials provisioned for client",
    "Success metrics and KPIs documented",
    "Customer Slack channel created",
    "Account handed off to Customer Success Manager",
]


# ---------------------------------------------------------------------------
# Seeder functions – one per entity type
# ---------------------------------------------------------------------------

def _seed_accounts(session: Session, n: int = 10) -> list[Account]:
    accounts = []
    for _ in range(n):
        account = Account(
            name=fake.company() + " " + random.choice(["Ltd", "Inc", "LLC", "GmbH", "Pty"]),
            industry=random.choice(IT_INDUSTRIES),
            website="https://www." + fake.domain_name(),
            company_size=weighted_choice(
                COMPANY_SIZES,
                weights=[5, 20, 35, 25, 15],   # most accounts are mid-size
            ),
        )
        session.add(account)
        accounts.append(account)

    session.flush()   # assigns PKs without committing
    logger.info("Seeded %d accounts.", len(accounts))
    return accounts


def _seed_contacts(session: Session, accounts: list[Account]) -> list[Contact]:
    contacts = []
    for account in accounts:
        # 2-3 contacts per account
        for _ in range(random.randint(2, 3)):
            contact = Contact(
                account_id=account.id,
                first_name=fake.first_name(),
                last_name=fake.last_name(),
                email=fake.unique.email(),
                phone=fake.phone_number()[:30],
                title=random.choice(JOB_TITLES),
            )
            session.add(contact)
            contacts.append(contact)

    session.flush()
    logger.info("Seeded %d contacts.", len(contacts))
    return contacts


def _seed_leads(
    session: Session,
    accounts: list[Account],
    contacts: list[Contact],
    n: int = 25,
) -> list[Lead]:
    leads = []

    for _ in range(n):
        account = random.choice(accounts)
        # pick a contact that belongs to this account (or None)
        acct_contacts = [c for c in contacts if c.account_id == account.id]
        contact = random.choice(acct_contacts) if acct_contacts else None

        pipeline_type = weighted_choice(
            [PipelineType.MQL, PipelineType.SQL],
            weights=[45, 55],
        )

        if pipeline_type == PipelineType.MQL:
            stage = weighted_choice(
                [
                    LeadStage.MARKETING_QUALIFIED,
                    LeadStage.ASSIGNED_TO_SALES,
                    LeadStage.NEW,
                    LeadStage.CONTACTED,
                ],
                [35, 30, 20, 15],
            )
        else:
            stage = weighted_choice(
                [
                    LeadStage.SALES_ACCEPTED,
                    LeadStage.CONTACTED,
                    LeadStage.QUALIFIED,
                    LeadStage.CONVERTED,
                    LeadStage.LOST,
                ],
                [20, 25, 30, 15, 10],
            )

        # Estimate correlates loosely with company size
        size_multipliers = {"1-10": 1, "11-50": 2, "51-200": 4, "201-500": 8, "500+": 15}
        base = random.randint(10_000, 50_000)
        multiplier = size_multipliers.get(account.company_size or "51-200", 4)
        estimated_value = round(base * multiplier * random.uniform(0.8, 1.2), -2)

        lead = Lead(
            account_id=account.id,
            contact_id=contact.id if contact else None,
            title=random.choice(LEAD_TITLES),
            pipeline_type=pipeline_type,
            stage=stage,
            source=random.choice(list(LeadSource)),
            estimated_value=estimated_value,
            notes=fake.sentence(nb_words=12) if random.random() > 0.4 else None,
        )
        session.add(lead)
        leads.append(lead)

    session.flush()
    logger.info("Seeded %d leads.", len(leads))
    return leads


def _seed_opportunities(
    session: Session,
    leads: list[Lead],
    accounts: list[Account],
    n: int = 20,
) -> list[Opportunity]:
    opportunities = []

    # Use converted leads first, then fill from all leads
    converted_leads = [l for l in leads if l.stage == LeadStage.CONVERTED]
    lead_pool = converted_leads + [l for l in leads if l not in converted_leads]
    lead_pool = lead_pool[:n]   # cap at n

    stage_choices = list(OpportunityStage)
    stage_weights = [10, 15, 15, 10, 10, 10, 20, 5, 5]   # bias toward active + closed-won

    for lead in lead_pool:
        account = next((a for a in accounts if a.id == lead.account_id), random.choice(accounts))
        stage = weighted_choice(stage_choices, stage_weights)

        # Value is higher than the lead estimate (deal is now confirmed)
        base_value = (lead.estimated_value or 50_000) * random.uniform(1.0, 1.5)
        value = round(base_value, -2)

        # Closed deals have a past close date; active deals have a future one
        if stage in (OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST, OpportunityStage.DELIVERY_HANDOFF):
            close_date = random_date_past(days_back=120)
        else:
            close_date = random_date_future(days_ahead=90)

        opp = Opportunity(
            lead_id=lead.id,
            account_id=account.id,
            name=random.choice(OPPORTUNITY_NAMES),
            stage=stage,
            value=value,
            expected_close_date=close_date,
            owner_name=random.choice(OWNER_NAMES),
        )
        session.add(opp)
        opportunities.append(opp)

    session.flush()
    logger.info("Seeded %d opportunities.", len(opportunities))
    return opportunities


def _seed_activities(
    session: Session,
    accounts: list[Account],
    leads: list[Lead],
    opportunities: list[Opportunity],
) -> list[Activity]:
    activities = []

    activity_types = list(ActivityType)
    # Weight distribution: emails and calls dominate day-to-day
    type_weights = [30, 15, 20, 15, 15, 5]

    for opp in opportunities:
        # 2-4 activities per opportunity
        for _ in range(random.randint(2, 4)):
            activity_type = weighted_choice(activity_types, type_weights)
            title = random.choice(ACTIVITY_TEMPLATES[activity_type])

            due_date = None
            if activity_type in (ActivityType.TASK, ActivityType.MEETING, ActivityType.CALL):
                due_date = random_date_future(days_ahead=30)

            activity = Activity(
                account_id=opp.account_id,
                lead_id=opp.lead_id,
                opportunity_id=opp.id,
                type=activity_type,
                title=title,
                description=fake.sentence(nb_words=10) if random.random() > 0.5 else None,
                due_date=due_date,
            )
            session.add(activity)
            activities.append(activity)

    # Add a handful of account-level and lead-level activities too
    for lead in random.sample(leads, min(8, len(leads))):
        activity_type = weighted_choice(
            [ActivityType.EMAIL, ActivityType.CALL, ActivityType.NOTE],
            weights=[40, 35, 25],
        )
        activity = Activity(
            account_id=lead.account_id,
            lead_id=lead.id,
            opportunity_id=None,
            type=activity_type,
            title=random.choice(ACTIVITY_TEMPLATES[activity_type]),
            description=fake.sentence(nb_words=8) if random.random() > 0.5 else None,
        )
        session.add(activity)
        activities.append(activity)

    session.flush()
    logger.info("Seeded %d activities.", len(activities))
    return activities


def _seed_deliverables(
    session: Session,
    opportunities: list[Opportunity],
) -> list[Deliverable]:
    deliverables = []

    # Typical deliverable set per deal stage
    stage_to_deliverable_types: dict[OpportunityStage, list[DeliverableType]] = {
        OpportunityStage.QUALIFIED_OPPORTUNITY: [DeliverableType.DEMO],
        OpportunityStage.DISCOVERY: [DeliverableType.DEMO, DeliverableType.PROPOSAL],
        OpportunityStage.SOLUTIONING: [DeliverableType.PROPOSAL, DeliverableType.SOW],
        OpportunityStage.PROPOSAL_DRAFTING: [DeliverableType.PROPOSAL, DeliverableType.SOW],
        OpportunityStage.PROPOSAL_SENT: [DeliverableType.SOW, DeliverableType.PROPOSAL],
        OpportunityStage.NEGOTIATION: [DeliverableType.SOW, DeliverableType.TECHNICAL_ASSESSMENT],
        OpportunityStage.CLOSED_WON: [DeliverableType.IMPLEMENTATION_PLAN, DeliverableType.SOW],
        OpportunityStage.CLOSED_LOST: [DeliverableType.PROPOSAL],
        OpportunityStage.DELIVERY_HANDOFF: [DeliverableType.IMPLEMENTATION_PLAN],
    }

    # Status progression correlates with deal stage
    stage_to_status_weights: dict[OpportunityStage, tuple[list, list]] = {
        OpportunityStage.QUALIFIED_OPPORTUNITY: ([DeliverableStatus.NOT_STARTED, DeliverableStatus.IN_PROGRESS], [60, 40]),
        OpportunityStage.DISCOVERY: ([DeliverableStatus.NOT_STARTED, DeliverableStatus.IN_PROGRESS, DeliverableStatus.INTERNAL_REVIEW], [30, 40, 30]),
        OpportunityStage.SOLUTIONING: ([DeliverableStatus.IN_PROGRESS, DeliverableStatus.INTERNAL_REVIEW, DeliverableStatus.SENT_TO_CLIENT], [20, 40, 40]),
        OpportunityStage.PROPOSAL_DRAFTING: ([DeliverableStatus.IN_PROGRESS, DeliverableStatus.INTERNAL_REVIEW, DeliverableStatus.SENT_TO_CLIENT], [20, 40, 40]),
        OpportunityStage.PROPOSAL_SENT: ([DeliverableStatus.INTERNAL_REVIEW, DeliverableStatus.SENT_TO_CLIENT, DeliverableStatus.APPROVED], [20, 40, 40]),
        OpportunityStage.NEGOTIATION: ([DeliverableStatus.SENT_TO_CLIENT, DeliverableStatus.APPROVED], [40, 60]),
        OpportunityStage.CLOSED_WON: ([DeliverableStatus.COMPLETED], [100]),
        OpportunityStage.CLOSED_LOST: ([DeliverableStatus.NOT_STARTED, DeliverableStatus.COMPLETED], [70, 30]),
        OpportunityStage.DELIVERY_HANDOFF: ([DeliverableStatus.COMPLETED], [100]),
    }

    for opp in opportunities:
        types = stage_to_deliverable_types.get(opp.stage, [DeliverableType.OTHER])
        status_opts, status_wts = stage_to_status_weights.get(
            opp.stage, ([DeliverableStatus.NOT_STARTED], [100])
        )

        for d_type in types:
            status = weighted_choice(status_opts, status_wts)
            due_date = (
                random_date_past(days_back=30)
                if opp.stage in (OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST, OpportunityStage.DELIVERY_HANDOFF)
                else random_date_future(days_ahead=45)
            )
            title_prefix = d_type.value.replace("_", " ").title()
            deliverable = Deliverable(
                opportunity_id=opp.id,
                title=f"{title_prefix} - {opp.name}",
                owner_name=opp.owner_name,
                priority=random.choice(list(DeliverablePriority)),
                type=d_type,
                status=status,
                due_date=due_date,
            )
            session.add(deliverable)
            deliverables.append(deliverable)

    session.flush()
    logger.info("Seeded %d deliverables.", len(deliverables))
    return deliverables


def _seed_handoff_checklist(
    session: Session,
    opportunities: list[Opportunity],
) -> list[HandoffChecklistItem]:
    items = []

    # Closed-won and delivery-handoff deals have a handoff checklist
    won_opps = [
        o for o in opportunities
        if o.stage in (OpportunityStage.CLOSED_WON, OpportunityStage.DELIVERY_HANDOFF)
    ]

    for opp in won_opps:
        # Pick 5-8 checklist items per closed deal
        selected = random.sample(HANDOFF_CHECKLIST_TEMPLATES, k=random.randint(5, 8))
        for i, title in enumerate(selected):
            # Earlier items in the list are more likely to be ticked already
            completed = random.random() < (0.9 - i * 0.05)
            item = HandoffChecklistItem(
                opportunity_id=opp.id,
                title=title,
                completed=completed,
            )
            session.add(item)
            items.append(item)

    session.flush()
    logger.info("Seeded %d handoff checklist items.", len(items))
    return items


# ---------------------------------------------------------------------------
# Idempotency guard
# ---------------------------------------------------------------------------

def _already_seeded(session: Session) -> bool:
    """Return True if the accounts table already has rows."""
    return session.exec(select(Account)).first() is not None


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def run_seed(force: bool = False) -> None:
    """
    Populate the database with realistic demo data.

    Args:
        force: If True, seeds even when data already exists (duplicate-safe
               only when the DB was wiped first).  Default is False (skip).
    """
    init_db()   # ensure tables exist

    with Session(engine) as session:
        if not force and _already_seeded(session):
            logger.info("Database already seeded – skipping. Pass force=True to reseed.")
            return

        logger.info("Starting seed run …")

        accounts     = _seed_accounts(session)
        contacts     = _seed_contacts(session, accounts)
        leads        = _seed_leads(session, accounts, contacts)
        opportunities = _seed_opportunities(session, leads, accounts)
        _seed_activities(session, accounts, leads, opportunities)
        _seed_deliverables(session, opportunities)
        _seed_handoff_checklist(session, opportunities)

        session.commit()

    logger.info("Seed complete.")


# ---------------------------------------------------------------------------
# CLI entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import sys
    logging.basicConfig(
        level=logging.INFO,
        format="%(levelname)s  %(name)s  %(message)s",
    )
    force_flag = "--force" in sys.argv
    run_seed(force=force_flag)
