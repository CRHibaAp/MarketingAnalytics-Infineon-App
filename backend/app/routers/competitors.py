from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.competitor import Competitor

router = APIRouter(prefix="/api/competitors", tags=["competitors"])


@router.get("")
def list_competitors(
    limit: int = Query(500, ge=1, le=5000),
    order_by: str = Query("competitor_relevance"),
    ascending: bool = Query(False),
    db: Session = Depends(get_db),
):
    col = getattr(Competitor, order_by, Competitor.competitor_relevance)
    q = (
        db.query(Competitor)
        .order_by(col.asc() if ascending else desc(col))
        .limit(limit)
    )
    rows = q.all()
    return [_row_to_dict(r) for r in rows]


def _row_to_dict(r: Competitor) -> dict:
    return {
        "id": r.id,
        "domain": r.domain,
        "competitor_relevance": float(r.competitor_relevance) if r.competitor_relevance else 0,
        "common_keywords": r.common_keywords,
        "organic_keywords": r.organic_keywords,
        "organic_traffic": r.organic_traffic,
        "organic_cost": float(r.organic_cost) if r.organic_cost else 0,
        "adwords_keywords": r.adwords_keywords,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }
