from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.traffic import TrafficAnalytics

router = APIRouter(prefix="/api/traffic", tags=["traffic"])


@router.get("")
def list_traffic(
    limit: int = Query(500, ge=1, le=5000),
    order_by: str = Query("month"),
    ascending: bool = Query(False),
    db: Session = Depends(get_db),
):
    col = getattr(TrafficAnalytics, order_by, TrafficAnalytics.month)
    q = (
        db.query(TrafficAnalytics)
        .order_by(col.asc() if ascending else desc(col))
        .limit(limit)
    )
    rows = q.all()
    return [_row_to_dict(r) for r in rows]


def _row_to_dict(r: TrafficAnalytics) -> dict:
    return {
        "id": r.id,
        "target": r.target,
        "target_type": r.target_type,
        "metric": r.metric,
        "database": r.database,
        "summary": float(r.summary) if r.summary else 0,
        "month": r.month,
        "value": float(r.value) if r.value else 0,
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }
