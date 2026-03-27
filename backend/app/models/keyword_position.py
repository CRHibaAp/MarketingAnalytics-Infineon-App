import uuid
from datetime import datetime, date, timezone

from sqlalchemy import String, Integer, Numeric, DateTime, Date, BigInteger
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class KeywordPosition(Base):
    __tablename__ = "keyword_positions"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tenant_id: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    keyword: Mapped[str] = mapped_column(String, nullable=False, default="", index=True)
    position: Mapped[int] = mapped_column(Integer, default=0, index=True)
    previous_position: Mapped[int] = mapped_column(Integer, default=0)
    search_volume: Mapped[int] = mapped_column(Integer, default=0)
    keyword_difficulty: Mapped[int] = mapped_column(Integer, default=0)
    cpc: Mapped[float] = mapped_column(Numeric, default=0)
    url: Mapped[str] = mapped_column(String, default="")
    traffic: Mapped[int] = mapped_column(Integer, default=0)
    traffic_percentage: Mapped[float] = mapped_column(Numeric, default=0)
    traffic_cost: Mapped[float] = mapped_column(Numeric, default=0)
    competition: Mapped[float] = mapped_column(Numeric, default=0)
    number_of_results: Mapped[int] = mapped_column(BigInteger, default=0)
    trends: Mapped[str] = mapped_column(String, default="")
    timestamp: Mapped[date] = mapped_column(Date, default=date.today)
    serp_features: Mapped[str] = mapped_column(String, default="")
    keyword_intents: Mapped[str] = mapped_column(String, default="")
    position_type: Mapped[str] = mapped_column(String, default="Organic")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
