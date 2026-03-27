import uuid
from datetime import datetime, timezone

from sqlalchemy import String, Integer, Numeric, DateTime
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Competitor(Base):
    __tablename__ = "competitors"

    id: Mapped[str] = mapped_column(
        String, primary_key=True, default=lambda: str(uuid.uuid4())
    )
    tenant_id: Mapped[str | None] = mapped_column(String, nullable=True, index=True)
    domain: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    competitor_relevance: Mapped[float] = mapped_column(Numeric(4, 2), default=0)
    common_keywords: Mapped[int] = mapped_column(Integer, default=0)
    organic_keywords: Mapped[int] = mapped_column(Integer, default=0)
    organic_traffic: Mapped[int] = mapped_column(Integer, default=0)
    organic_cost: Mapped[float] = mapped_column(Numeric(12, 2), default=0)
    adwords_keywords: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )
