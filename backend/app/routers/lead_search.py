"""
POST /api/lead-search — replaces the Supabase serper-lead-search edge function.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.lead_gen import LeadContact
from app.schemas.lead_gen import LeadSearchRequest, LeadSearchResponse
from app.services.serper_service import search_leads

router = APIRouter(prefix="/api/lead-search", tags=["lead-search"])


@router.post("", response_model=LeadSearchResponse)
async def lead_search(req: LeadSearchRequest, db: Session = Depends(get_db)):
    try:
        leads = await search_leads(
            product_name=req.productName,
            product_description=req.productDescription,
            subcategory=req.subcategory,
            search_query=req.searchQuery,
        )

        # Persist to DB
        for lead in leads:
            db.add(
                LeadContact(
                    category=req.category,
                    subcategory=req.subcategory,
                    datasheet_id=req.datasheetId,
                    platform=lead["platform"],
                    name=lead["name"],
                    title=lead["title"],
                    company=lead["company"],
                    email=lead["email"],
                    linkedin_url=lead["linkedin_url"],
                    discussion_url=lead["discussion_url"],
                    snippet=lead["snippet"],
                    intent_score=lead["intent_score"],
                )
            )
        db.commit()

        return LeadSearchResponse(
            success=True,
            leads=leads,
            searchTerms=[req.searchQuery] if req.searchQuery else [],
            totalResults=len(leads),
        )
    except Exception as exc:
        db.rollback()
        return LeadSearchResponse(success=False, error=str(exc))
