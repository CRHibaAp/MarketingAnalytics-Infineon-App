"""
POST /api/insights — replaces the Supabase actionable-insights edge function.
"""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends
from sqlalchemy import desc, asc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign
from app.models.keyword import Keyword
from app.models.ad import Ad
from app.models.location import Location
from app.models.keyword_position import KeywordPosition
from app.models.competitor import Competitor
from app.models.traffic import TrafficAnalytics
from app.services.openai_service import generate_insights_json

router = APIRouter(prefix="/api/insights", tags=["insights"])


@router.post("")
async def actionable_insights(db: Session = Depends(get_db)):
    """Gather top/bottom data from every table, send to OpenAI, return insights."""

    # Campaigns
    top_campaigns = db.query(Campaign).order_by(desc(Campaign.cost)).limit(20).all()
    bottom_campaigns = db.query(Campaign).order_by(asc(Campaign.cost)).limit(20).all()

    # Keywords
    top_keywords = db.query(Keyword).order_by(desc(Keyword.cost)).limit(20).all()
    bottom_keywords = db.query(Keyword).order_by(asc(Keyword.cost)).limit(20).all()

    # Ads
    top_ads = db.query(Ad).order_by(desc(Ad.cost)).limit(20).all()
    bottom_ads = db.query(Ad).order_by(asc(Ad.cost)).limit(20).all()

    # Locations
    top_locations = db.query(Location).order_by(desc(Location.cost)).limit(20).all()
    bottom_locations = db.query(Location).order_by(asc(Location.cost)).limit(20).all()

    # Keyword rankings
    top_rankings = db.query(KeywordPosition).order_by(desc(KeywordPosition.traffic_cost)).limit(20).all()
    bottom_rankings = db.query(KeywordPosition).order_by(asc(KeywordPosition.position)).limit(20).all()

    # Competitors
    top_competitors = db.query(Competitor).order_by(desc(Competitor.competitor_relevance)).limit(20).all()

    # Traffic
    recent_traffic = db.query(TrafficAnalytics).order_by(desc(TrafficAnalytics.month)).limit(12).all()

    insight_data = {
        "campaigns": {
            "top20": [_serialize(r) for r in top_campaigns],
            "bottom20": [_serialize(r) for r in bottom_campaigns],
        },
        "keywords": {
            "top20": [_serialize(r) for r in top_keywords],
            "bottom20": [_serialize(r) for r in bottom_keywords],
        },
        "ads": {
            "top20": [_serialize(r) for r in top_ads],
            "bottom20": [_serialize(r) for r in bottom_ads],
        },
        "locations": {
            "top20": [_serialize(r) for r in top_locations],
            "bottom20": [_serialize(r) for r in bottom_locations],
        },
        "keywordRankings": {
            "top20": [_serialize(r) for r in top_rankings],
            "bottom20": [_serialize(r) for r in bottom_rankings],
        },
        "competitors": {
            "top20": [_serialize(r) for r in top_competitors],
        },
        "traffic": {
            "recent": [_serialize(r) for r in recent_traffic],
        },
    }

    data_stats = {
        "campaignsAnalyzed": len(top_campaigns) + len(bottom_campaigns),
        "keywordsAnalyzed": len(top_keywords) + len(bottom_keywords),
        "adsAnalyzed": len(top_ads) + len(bottom_ads),
        "locationsAnalyzed": len(top_locations) + len(bottom_locations),
        "keywordRankingsAnalyzed": len(top_rankings) + len(bottom_rankings),
        "competitorsAnalyzed": len(top_competitors),
        "trafficMonthsAnalyzed": len(recent_traffic),
    }

    prompt = _build_prompt(insight_data)
    result = await generate_insights_json(prompt)

    if result:
        return {"success": True, "data": result, "dataStats": data_stats}

    # Fallback: generate rule-based insights
    return {
        "success": True,
        "data": _fallback_insights(insight_data),
        "dataStats": data_stats,
    }


# ── helpers ──────────────────────────────────────────────────────────────────

def _serialize(row) -> dict:
    """Convert an ORM row to a plain dict, casting Decimals to floats."""
    d = {}
    for col in row.__table__.columns:
        val = getattr(row, col.name)
        if val is not None and hasattr(val, "__float__"):
            try:
                d[col.name] = float(val)
            except (TypeError, ValueError):
                d[col.name] = val
        else:
            d[col.name] = val
    return d


def _build_prompt(data: dict) -> str:
    return f"""You are an expert marketing analytics advisor. Analyze the following marketing campaign data and provide the TOP 10 most actionable insights.

IMPORTANT CONTEXT: All data represents annual (12-month) campaign performance metrics.

DATA:
{json.dumps(data, default=str)}

FORMAT YOUR RESPONSE AS:
Provide exactly 10 actionable insights in this JSON format:
{{
  "insights": [
    {{
      "priority": 1,
      "title": "Brief title (max 60 chars)",
      "description": "Detailed explanation with specific data points",
      "action": "Specific recommended action",
      "impact": "high/medium/low",
      "category": "cost-optimization/engagement/roas/geographic/keyword-performance/seo/competitive-intelligence/traffic-growth"
    }}
  ],
  "summary": "2-3 sentence executive summary of overall findings"
}}

IMPORTANT:
- Be specific with numbers and percentages
- Compare high vs low performers
- Focus on actionable recommendations
- Prioritize insights by potential impact"""


def _fallback_insights(data: dict) -> dict:
    """Rule-based fallback when OpenAI is unavailable."""
    insights = []
    priority = 1

    campaigns_top = data["campaigns"]["top20"]
    if campaigns_top:
        top = campaigns_top[0]
        insights.append({
            "priority": priority,
            "title": "High-Cost Campaign Concentration Detected",
            "description": f"Top campaign \"{top.get('campaign', 'N/A')}\" costs €{top.get('cost', 0):.2f}.",
            "action": "Review high-cost campaigns for ROI.",
            "impact": "high",
            "category": "cost-optimization",
        })
        priority += 1

    while len(insights) < 10:
        insights.append({
            "priority": priority,
            "title": "Continue Monitoring Performance",
            "description": "Regular analysis helps identify trends early.",
            "action": "Set up weekly reviews.",
            "impact": "low",
            "category": "cost-optimization",
        })
        priority += 1

    return {
        "insights": insights[:10],
        "summary": "Analysis completed. Review the insights below for optimization opportunities.",
    }
