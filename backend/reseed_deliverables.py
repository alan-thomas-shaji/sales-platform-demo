from app.db.init_db import init_db
from app.db.database import engine
from sqlmodel import Session, select
from app.models.opportunity import Opportunity
from app.seed.seed_data import _seed_deliverables
import sqlite3

print("Dropping deliverables table...")
conn = sqlite3.connect("app.db")
conn.execute("DROP TABLE IF EXISTS deliverables")
conn.commit()
conn.close()

print("Init DB...")
init_db()
print("Reseeding deliverables...")
with Session(engine) as session:
    opps = session.exec(select(Opportunity)).all()
    _seed_deliverables(session, opps)
    session.commit()
print("Done!")
