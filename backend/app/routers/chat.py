"""
POST /api/chat — replaces the Supabase chat-assistant edge function.
"""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign
from app.models.keyword import Keyword
from app.models.ad import Ad
from app.models.location import Location
from app.models.competitor import Competitor
from app.services.openai_service import chat_completion
from app.schemas.chat import ChatRequest, ChatResponse

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
async def chat(req: ChatRequest, db: Session = Depends(get_db)):
    message = req.message
    conversation_history = req.conversationHistory or []

    analysis = _analyze_query(message.lower())
    all_data: dict = {}

    # Fetch data based on query analysis
    if analysis["needsROAS"]:
        roas_data = []
        for model, label in [
            (Campaign, "campaigns"),
            (Ad, "ads"),
            (Keyword, "keywords"),
            (Location, "locations"),
        ]:
            rows = (
                db.query(model)
                .filter(model.roas.isnot(None))
                .order_by(desc(model.roas))
                .limit(15)
                .all()
            )
            for r in rows:
                name = getattr(r, "campaign", None) or getattr(r, "ad_name", None) or getattr(r, "keyword", None) or getattr(r, "location", None) or ""
                name = str(name).strip()
                if not name or name == "--":
                    continue
                roas_data.append({
                    "name": name,
                    "roas": float(r.roas) if r.roas else 0,
                    "cost": float(r.cost) if r.cost else 0,
                    "revenue": float(getattr(r, "revenue", 0) or 0),
                    "type": label,
                })
        roas_data.sort(key=lambda x: x["roas"], reverse=True)
        all_data["roas"] = roas_data[:15]

    if analysis["needsCampaigns"]:
        rows = db.query(Campaign).order_by(desc(Campaign.cost)).limit(15).all()
        all_data["campaigns"] = [_fmt(r) for r in rows]

    if analysis["needsKeywords"]:
        rows = db.query(Keyword).order_by(desc(Keyword.cost)).limit(15).all()
        all_data["keywords"] = [_fmt(r) for r in rows]

    if analysis["needsLocations"]:
        rows = db.query(Location).order_by(desc(Location.cost)).limit(15).all()
        all_data["locations"] = [_fmt(r) for r in rows]

    if analysis["needsAds"]:
        rows = db.query(Ad).order_by(desc(Ad.cost)).limit(15).all()
        all_data["ads"] = [_fmt(r) for r in rows]

    if analysis["needsCompetitors"]:
        rows = db.query(Competitor).order_by(desc(Competitor.competitor_relevance)).limit(20).all()
        all_data["competitors"] = [
            {"name": r.domain, "organic_traffic": r.organic_traffic, "common_keywords": r.common_keywords}
            for r in rows
        ]

    if analysis["needsOverview"]:
        all_data["overview"] = {
            "campaigns": [_fmt(r) for r in db.query(Campaign).limit(20).all()],
            "locations": [_fmt(r) for r in db.query(Location).limit(20).all()],
            "keywords": [_fmt(r) for r in db.query(Keyword).limit(20).all()],
            "ads": [_fmt(r) for r in db.query(Ad).limit(20).all()],
        }

    # Fallback: if nothing matched, return campaign data
    if not all_data:
        rows = db.query(Campaign).order_by(desc(Campaign.cost)).limit(15).all()
        if rows:
            all_data["campaigns"] = [_fmt(r) for r in rows]

    data_context = json.dumps(all_data, default=str)

    system_prompt = _build_system_prompt(data_context, analysis)

    ai_response = await chat_completion(
        system_prompt=system_prompt,
        user_message=message,
        conversation_history=conversation_history,
        temperature=0.2,
        max_tokens=800,
    )

    if not ai_response:
        ai_response = (
            "I'm Lexora Insight, specialized in marketing analytics for Infineon. "
            "Ask me about campaigns, revenue, costs, or performance metrics."
        )

    return ChatResponse(
        response=ai_response,
        hasData=bool(all_data),
        chartData=None,
    )


# ── helpers ──────────────────────────────────────────────────────────────────

def _fmt(row) -> dict:
    """Quick formatter that extracts name + numeric fields."""
    name = (
        getattr(row, "campaign", None)
        or getattr(row, "ad_name", None)
        or getattr(row, "keyword", None)
        or getattr(row, "location", None)
        or getattr(row, "domain", None)
        or ""
    )
    d: dict = {"name": str(name).strip()}
    for attr in ("cost", "revenue", "roas", "ctr", "clicks", "conversions",
                 "engagementrate", "engagement_rate", "avgcost", "avg_cost"):
        val = getattr(row, attr, None)
        if val is not None:
            d[attr] = float(val)
    return d


def _analyze_query(query: str) -> dict:
    lq = query.lower()
    return {
        "needsROAS": any(k in lq for k in ("roas", "return on ad spend", "return on investment", "roi")),
        "needsCampaigns": "campaign" in lq,
        "needsKeywords": any(k in lq for k in ("keyword", "search term")),
        "needsLocations": any(k in lq for k in ("location", "geographic", "region", "city", "country")),
        "needsAds": any(k in lq for k in (" ad ", " ads ", "advertisement", "creative")),
        "needsCompetitors": any(k in lq for k in ("competitor", "competition", "rival")),
        "needsOverview": any(k in lq for k in ("overview", "summary", "all data")),
        "primaryCategory": None,
    }


def _build_system_prompt(data_context: str, analysis: dict) -> str:
    return f"""You are Lexora Insight, an intelligent analytics advisor for Infineon Technologies' marketing campaign dashboard.

ABOUT LEXORA AND YOUR CLIENT:
Lexora is an advanced marketing analytics platform specifically designed for Infineon Technologies, a global leader in semiconductor solutions.

CRITICAL ANTI-HALLUCINATION RULES:
1. ONLY use data explicitly provided in the data context below
2. NEVER make up numbers, metrics, or campaign names
3. If you don't have data to answer a question, clearly state it
4. Only discuss metrics that exist in the provided data
5. When citing numbers, reference actual names from the data

ANALYTICS DATA AVAILABLE:
{data_context}

IMPORTANT:
- Provide text-based analysis and insights ONLY — NO charts
- Be specific with numbers and names from the data
- Every recommendation must include specific items and numbers
- Focus on clear, structured text explanations
- You MUST politely decline questions unrelated to marketing analytics"""
