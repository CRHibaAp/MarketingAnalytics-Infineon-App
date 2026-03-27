import uuid
from datetime import datetime, timezone

from sqlalchemy import String, Integer, Numeric, DateTime, ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Ad(Base):
    __tablename__ = "ads"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tenant_id: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    campaign_id: Mapped[str | None] = mapped_column(String, nullable=True)
    campaign: Mapped[str] = mapped_column(String, nullable=False)
    ad_id: Mapped[str | None] = mapped_column(String, nullable=True)
    ad_name: Mapped[str | None] = mapped_column(String, nullable=True)
    ad_group_id: Mapped[str | None] = mapped_column(String, nullable=True)
    ad_group: Mapped[str | None] = mapped_column(String, nullable=True)
    cost: Mapped[float] = mapped_column(Numeric, default=0)
    avg_cost: Mapped[float] = mapped_column(Numeric, default=0)
    conv_value: Mapped[float] = mapped_column(Numeric, default=0)
    interactions: Mapped[int] = mapped_column(Integer, default=0)
    interaction_rate: Mapped[float] = mapped_column(Numeric, default=0)
    engagements: Mapped[int] = mapped_column(Integer, default=0)
    engagement_rate: Mapped[float] = mapped_column(Numeric, default=0)
    ctr: Mapped[float] = mapped_column(Numeric, default=0)
    conversions: Mapped[float] = mapped_column(Numeric, default=0)
    conversions_by_conv_time: Mapped[float] = mapped_column(Numeric, default=0)
    revenue: Mapped[float] = mapped_column(Numeric, default=0)
    impressions: Mapped[int] = mapped_column(Integer, default=0)
    clicks: Mapped[int] = mapped_column(Integer, default=0)
    final_url: Mapped[str | None] = mapped_column(String, nullable=True)
    global_average: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    global_avg_engagements: Mapped[float | None] = mapped_column(
        Numeric, nullable=True
    )
    global_avg_cost: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    total_cost: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    total_convvalue: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    total_interactions: Mapped[int | None] = mapped_column(Integer, nullable=True)
    total_conversions: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    roas: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    min_expenseindex: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    max_expenseindex: Mapped[float | None] = mapped_column(Numeric, nullable=True)
    sheet_types: Mapped[list[str] | None] = mapped_column(
        ARRAY(String), default=list
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
