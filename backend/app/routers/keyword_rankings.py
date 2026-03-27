from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.keyword_position import KeywordPosition

router = APIRouter(prefix="/api/keyword-rankings", tags=["keyword-rankings"])


@router.get("")
def list_keyword_rankings(
    limit: int = Query(500, ge=1, le=5000),
    order_by: str = Query("traffic_cost"),
    ascending: bool = Query(False),
    db: Session = Depends(get_db),
):
    col = getattr(KeywordPosition, order_by, KeywordPosition.traffic_cost)
    q = (
        db.query(KeywordPosition)
        .order_by(col.asc() if ascending else desc(col))
        .limit(limit)
    )
    rows = q.all()
    return [_row_to_dict(r) for r in rows]


def _row_to_dict(r: KeywordPosition) -> dict:
    return {
        "id": r.id,
        "keyword": r.keyword,
        "position": r.position,
        "previous_position": r.previous_position,
        "search_volume": r.search_volume,
        "keyword_difficulty": r.keyword_difficulty,
        "cpc": float(r.cpc) if r.cpc else 0,
        "url": r.url,
        "traffic": r.traffic,
        "traffic_percentage": float(r.traffic_percentage) if r.traffic_percentage else 0,
        "traffic_cost": float(r.traffic_cost) if r.traffic_cost else 0,
        "competition": float(r.competition) if r.competition else 0,
        "number_of_results": r.number_of_results,
        "trends": r.trends,
        "timestamp": r.timestamp.isoformat() if r.timestamp else None,
        "serp_features": r.serp_features,
        "keyword_intents": r.keyword_intents,
        "position_type": r.position_type,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }
