from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign

router = APIRouter(prefix="/api/campaigns", tags=["campaigns"])


@router.get("")
def list_campaigns(
    limit: int = Query(500, ge=1, le=5000),
    order_by: str = Query("cost"),
    ascending: bool = Query(False),
    db: Session = Depends(get_db),
):
    """GET /api/campaigns — returns campaign rows in the same shape Supabase did."""
    col = getattr(Campaign, order_by, Campaign.cost)
    q = db.query(Campaign).order_by(col.asc() if ascending else desc(col)).limit(limit)
    rows = q.all()
    return [_row_to_dict(r) for r in rows]


def _row_to_dict(r: Campaign) -> dict:
    return {
        "id": r.id,
        "campaign_id": r.campaign_id,
        "campaign": r.campaign,
        "clicks": r.clicks,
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
        "avgcpc": float(r.avgcpc) if r.avgcpc else 0,
        "global_average": float(r.global_average) if r.global_average else None,
        "global_avg_engagement": float(r.global_avg_engagement) if r.global_avg_engagement else None,
        "global_avg_cost": float(r.global_avg_cost) if r.global_avg_cost else None,
        "total_cost": float(r.total_cost) if r.total_cost else None,
        "total_ctr": float(r.total_ctr) if r.total_ctr else None,
        "avg_conversions": float(r.avg_conversions) if r.avg_conversions else None,
        "roas": float(r.roas) if r.roas else None,
        "min_expenseindex": float(r.min_expenseindex) if r.min_expenseindex else None,
        "max_expenseindex": float(r.max_expenseindex) if r.max_expenseindex else None,
        "sheet_types": r.sheet_types or [],
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }
