"""
app/api/v1/accounts.py
----------------------
Router for Account resources.
"""

from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from sqlalchemy.orm import selectinload

from app.db.session import get_session
from app.models.account import Account, AccountStatus
from app.models.opportunity import OpportunityStage
from app.schemas.account import AccountCreate, AccountRead, AccountUpdate

router = APIRouter(tags=["Accounts"])


@router.get("/", response_model=List[AccountRead])
def list_accounts(
    session: Session = Depends(get_session),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    status: Optional[AccountStatus] = None,
    search: Optional[str] = None,
):
    query = select(Account).options(selectinload(Account.opportunities), selectinload(Account.contacts))

    if status:
        query = query.where(Account.status == status)
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            (Account.name.ilike(search_pattern)) | 
            (Account.industry.ilike(search_pattern))
        )

    # Count total
    from sqlalchemy import func
    count_query = select(func.count()).select_from(query.subquery())
    total = session.exec(count_query).one()

    # Paginate
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size).order_by(Account.created_at.desc())
    
    db_accounts = session.exec(query).all()
    
    # Map to schema
    results = []
    for acc in db_accounts:
        acc_dict = acc.model_dump()
        # Compute fields safely
        if acc.opportunities:
            open_opps = sum(1 for o in acc.opportunities if o.stage not in [OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST])
        else:
            open_opps = 0
            
        acc_dict["open_opportunities_count"] = open_opps
        acc_dict["contacts_count"] = len(acc.contacts) if acc.contacts else 0
        results.append(AccountRead(**acc_dict))

    return results


@router.get("/{account_id}", response_model=AccountRead)
def get_account(account_id: int, session: Session = Depends(get_session)):
    acc = session.exec(select(Account).where(Account.id == account_id).options(selectinload(Account.opportunities), selectinload(Account.contacts))).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
        
    acc_dict = acc.model_dump()
    if acc.opportunities:
        open_opps = sum(1 for o in acc.opportunities if o.stage not in [OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST])
    else:
        open_opps = 0
        
    acc_dict["open_opportunities_count"] = open_opps
    acc_dict["contacts_count"] = len(acc.contacts) if acc.contacts else 0
    
    return AccountRead(**acc_dict)


@router.post("/", response_model=AccountRead)
def create_account(
    payload: AccountCreate,
    session: Session = Depends(get_session)
):
    acc = Account.model_validate(payload)
    session.add(acc)
    session.commit()
    session.refresh(acc)
    
    acc_dict = acc.model_dump()
    acc_dict["open_opportunities_count"] = 0
    acc_dict["contacts_count"] = 0
    return AccountRead(**acc_dict)


@router.patch("/{account_id}", response_model=AccountRead)
def update_account(
    account_id: int,
    payload: AccountUpdate,
    session: Session = Depends(get_session)
):
    acc = session.exec(select(Account).where(Account.id == account_id).options(selectinload(Account.opportunities), selectinload(Account.contacts))).first()
    if not acc:
        raise HTTPException(status_code=404, detail="Account not found")
        
    update_data = payload.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(acc, k, v)
        
    session.add(acc)
    session.commit()
    session.refresh(acc)
    
    acc_dict = acc.model_dump()
    if acc.opportunities:
        open_opps = sum(1 for o in acc.opportunities if o.stage not in [OpportunityStage.CLOSED_WON, OpportunityStage.CLOSED_LOST])
    else:
        open_opps = 0
        
    acc_dict["open_opportunities_count"] = open_opps
    acc_dict["contacts_count"] = len(acc.contacts) if acc.contacts else 0
    
    return AccountRead(**acc_dict)
