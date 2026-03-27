from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.keyword import Keyword

router = APIRouter(prefix="/api/keywords", tags=["keywords"])


@router.get("")
def list_keywords(
    limit: int = Query(500, ge=1, le=5000),
    order_by: str = Query("cost"),
    ascending: bool = Query(False),
    db: Session = Depends(get_db),
):
    col = getattr(Keyword, order_by, Keyword.cost)
    q = db.query(Keyword).order_by(col.asc() if ascending else desc(col)).limit(limit)
    rows = q.all()
    return [_row_to_dict(r) for r in rows]


def _row_to_dict(r: Keyword) -> dict:
    return {
        "id": r.id,
        "keyword_id": r.keyword_id,
        "keyword": r.keyword,
        "campaign_id": r.campaign_id,
        "campaign": r.campaign,
        "location": r.location,
        "adgroup": r.adgroup,
        "cost": float(r.cost) if r.cost else 0,
        "avgcost": float(r.avgcost) if r.avgcost else 0,
        "convvalue": float(r.convvalue) if r.convvalue else 0,
        "interactions": r.interactions,
        "interactionrate": float(r.interactionrate) if r.interactionrate else 0,
        "engagements": r.engagements,
        "engagementrate": float(r.engagementrate) if r.engagementrate else 0,
        "ctr": float(r.ctr) if r.ctr else 0,
        "conversions": float(r.conversions) if r.conversions else 0,
        "revenue": float(r.revenue) if r.revenue else 0,
        "clicks": r.clicks,
        "global_average": float(r.global_average) if r.global_average else None,
        "global_avg_engagement_rate": float(r.global_avg_engagement_rate) if r.global_avg_engagement_rate else None,
        "global_avg_cost": float(r.global_avg_cost) if r.global_avg_cost else None,
        "total_cost": float(r.total_cost) if r.total_cost else None,
        "max_ctr": float(r.max_ctr) if r.max_ctr else None,
        "max_conversions": float(r.max_conversions) if r.max_conversions else None,
        "avgcpc": float(r.avgcpc) if r.avgcpc else 0,
        "roas": float(r.roas) if r.roas else None,
        "min_expenseindex": float(r.min_expenseindex) if r.min_expenseindex else None,
        "max_expenseindex": float(r.max_expenseindex) if r.max_expenseindex else None,
        "sheet_types": r.sheet_types or [],
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }
