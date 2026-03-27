import uuid
from datetime import datetime, timezone

from sqlalchemy import String, Integer, Numeric, DateTime, ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Keyword(Base):
    __tablename__ = "keywords"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tenant_id: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    keyword_id: Mapped[str | None] = mapped_column(String, nullable=True)
    keyword: Mapped[str | None] = mapped_column(String, nullable=True)
    campaign_id: Mapped[str | None] = mapped_column(String, nullable=True)
    campaign: Mapped[str | None] = mapped_column(String, nullable=True)
    location: Mapped[str | None] = mapped_column(String, nullable=True)
    adgroup: Mapped[str | None] = mapped_column(String, nullable=True)
    cost: Mapped[float] = mapped_column(Numeric, default=0)
    avgcost: Mapped[float] = mapped_column(Numeric, default=0)
    convvalue: Mapped[float] = mapped_column(Numeric, default=0)
    interactions: Mapped[int] = mapped_column(Integer, default=0)
    interactionrate: Mapped[float] = mapped_column(Numeric, default=0)
    engagements: Mapped[int] = mapped_column(Integer, default=0)
    engagementrate: Mapped[float] = mapped_column(Numeric, default=0)
    ctr: Mapped[float] = mapped_column(Numeric, default=0)
    conversions: Mapped[float] = mapped_column(Numeric, default=0)
    revenue: Mapped[float] = mapped_column(Numeric, default=0)
    clicks: Mapped[int] = mapped_column(Integer, default=0)
    global_average: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    global_avg_engagement_rate: Mapped[float | None] = mapped_column(
        Numeric, nullable=True
    )
    global_avg_cost: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    total_cost: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    max_ctr: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    max_conversions: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    avgcpc: Mapped[float] = mapped_column(Numeric, default=0)
    roas: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    min_expenseindex: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    max_expenseindex: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    sheet_types: Mapped[list[str] | None] = mapped_column(
        ARRAY(String), default=list
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
