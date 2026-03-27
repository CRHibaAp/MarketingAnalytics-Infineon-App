from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.ad import Ad

router = APIRouter(prefix="/api/ads", tags=["ads"])


@router.get("")
def list_ads(
    limit: int = Query(500, ge=1, le=5000),
    order_by: str = Query("cost"),
    ascending: bool = Query(False),
    db: Session = Depends(get_db),
):
    col = getattr(Ad, order_by, Ad.cost)
    q = db.query(Ad).order_by(col.asc() if ascending else desc(col)).limit(limit)
    rows = q.all()
    return [_row_to_dict(r) for r in rows]


def _row_to_dict(r: Ad) -> dict:
    return {
        "id": r.id,
        "campaign_id": r.campaign_id,
        "campaign": r.campaign,
        "ad_id": r.ad_id,
        "ad_name": r.ad_name,
        "ad_group_id": r.ad_group_id,
        "ad_group": r.ad_group,
        "cost": float(r.cost) if r.cost else 0,
        "avg_cost": float(r.avg_cost) if r.avg_cost else 0,
        "conv_value": float(r.conv_value) if r.conv_value else 0,
        "interactions": r.interactions,
        "interaction_rate": float(r.interaction_rate) if r.interaction_rate else 0,
        "engagements": r.engagements,
        "engagement_rate": float(r.engagement_rate) if r.engagement_rate else 0,
        "ctr": float(r.ctr) if r.ctr else 0,
        "conversions": float(r.conversions) if r.conversions else 0,
        "conversions_by_conv_time": float(r.conversions_by_conv_time) if r.conversions_by_conv_time else 0,
        "revenue": float(r.revenue) if r.revenue else 0,
        "impressions": r.impressions,
        "clicks": r.clicks,
        "final_url": r.final_url,
        "global_average": float(r.global_average) if r.global_average else None,
        "global_avg_engagements": float(r.global_avg_engagements) if r.global_avg_engagements else None,
        "global_avg_cost": float(r.global_avg_cost) if r.global_avg_cost else None,
        "total_cost": float(r.total_cost) if r.total_cost else None,
        "total_convvalue": float(r.total_convvalue) if r.total_convvalue else None,
        "total_interactions": r.total_interactions,
        "total_conversions": float(r.total_conversions) if r.total_conversions else None,
        "roas": float(r.roas) if r.roas else None,
        "min_expenseindex": float(r.min_expenseindex) if r.min_expenseindex else None,
        "max_expenseindex": float(r.max_expenseindex) if r.max_expenseindex else None,
        "sheet_types": r.sheet_types or [],
        "created_at": r.created_at.isoformat() if r.created_at else None,
    }
