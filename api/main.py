import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, ConfigDict, StringConstraints
from sqlalchemy import DateTime, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from typing import Annotated

from assistant import Suggestion, assistant

engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///./leads.db"))

Stage = Literal["New enquiry", "Contacted", "Follow-up due", "Booked", "Closed"]
ShortText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
Message = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class Base(DeclarativeBase):
    pass


class Lead(Base):
    __tablename__ = "leads"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    service: Mapped[str]
    suburb: Mapped[str]
    message: Mapped[str]
    stage: Mapped[str] = mapped_column(default="New enquiry")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    stage_changed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Enquiry(BaseModel):
    name: ShortText
    service: ShortText
    suburb: ShortText
    message: Message


class LeadView(Enquiry):
    model_config = ConfigDict(from_attributes=True)
    id: int
    stage: Stage
    created_at: datetime
    stage_changed_at: datetime | None


class StageChange(BaseModel):
    stage: Stage


def utc_now():
    return datetime.now(timezone.utc)


@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    if os.getenv("SEED_DEMO") == "1":
        with Session(engine) as session:
            if session.scalar(select(Lead.id).limit(1)) is None:
                session.add_all([
                    Lead(name="Jason Peters", service="Move-out clean", suburb="Durbanville",
                         message="I need a move-out clean next Friday.", stage="Follow-up due",
                         created_at=utc_now()),
                    Lead(name="Thandi Mokoena", service="Deep cleaning", suburb="Bellville",
                         message="Hi, I need a deep clean in Bellville on Saturday. WhatsApp me after 5, please.",
                         created_at=utc_now()),
                ])
                session.commit()
    yield


app = FastAPI(title="Lead Relay", lifespan=lifespan)


def database():
    with Session(engine) as session:
        yield session


Database = Annotated[Session, Depends(database)]


@app.get("/api/leads", response_model=list[LeadView])
def list_leads(db: Database):
    return db.scalars(select(Lead).order_by(Lead.id.desc())).all()


@app.post("/api/leads", response_model=LeadView, status_code=201)
def create_lead(enquiry: Enquiry, db: Database):
    lead = Lead(**enquiry.model_dump(), created_at=utc_now())
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


@app.put("/api/leads/{lead_id}", response_model=LeadView)
def update_enquiry(lead_id: int, enquiry: Enquiry, db: Database):
    lead = find_lead(lead_id, db)
    for field, value in enquiry.model_dump().items():
        setattr(lead, field, value)
    db.commit()
    db.refresh(lead)
    return lead


def find_lead(lead_id: int, db: Session) -> Lead:
    lead = db.get(Lead, lead_id)
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@app.patch("/api/leads/{lead_id}/stage", response_model=LeadView)
def change_stage(lead_id: int, change: StageChange, db: Database):
    lead = find_lead(lead_id, db)
    if lead.stage != change.stage:
        lead.stage = change.stage
        lead.stage_changed_at = utc_now()
        db.commit()
        db.refresh(lead)
    return lead


@app.get("/api/leads/{lead_id}/suggestion", response_model=Suggestion)
def suggest_action(lead_id: int, db: Database):
    lead = find_lead(lead_id, db)
    result = assistant.invoke({
        "service": lead.service,
        "message": lead.message,
        "stage": lead.stage,
    })
    return result["suggestion"]
