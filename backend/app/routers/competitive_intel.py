"""
POST /api/competitive-intel — replaces the generate-competitive-intelligence edge function.
"""

from fastapi import APIRouter
from app.schemas.lead_gen import CompetitiveIntelRequest, CompetitiveIntelResponse

router = APIRouter(prefix="/api/competitive-intel", tags=["competitive-intel"])

DEFAULT_COMPETITORS = ["Texas Instruments", "STMicroelectronics", "NXP Semiconductors"]


@router.post("", response_model=CompetitiveIntelResponse)
async def generate_competitive_intel(req: CompetitiveIntelRequest):
    try:
        records = []
        for competitor_name in DEFAULT_COMPETITORS:
            records.append(
                _generate(req.productName, req.productDescription, competitor_name)
            )
        return CompetitiveIntelResponse(success=True, intelligence=records)
    except Exception as exc:
        return CompetitiveIntelResponse(success=False, error=str(exc))


def _generate(product_name: str, description: str, competitor_name: str) -> dict:
    return {
        "competitor_name": competitor_name,
        "strengths": [
            f"{competitor_name} has strong brand recognition in the semiconductor industry",
            "Established customer base with proven track record",
            "Wide product portfolio across multiple segments",
            "Global manufacturing and distribution network",
        ],
        "weaknesses": [
            "Higher pricing compared to market average",
            "Longer lead times for custom solutions",
            "Limited flexibility in small volume orders",
            "Complex ordering and qualification processes",
        ],
        "market_position": (
            f"{competitor_name} is positioned as a major semiconductor provider "
            "with significant market share, targeting automotive, industrial, "
            "and consumer electronics segments."
        ),
        "our_advantages": [
            f"Infineon's {product_name} offers superior performance-to-cost ratio",
            "Industry-leading reliability with comprehensive quality certifications",
            "Faster time-to-market with extensive development resources",
            "Flexible ordering options for both high and low volumes",
            "Dedicated technical support and application engineering",
        ],
        "recommendations": (
            f"Position Infineon against {competitor_name} by emphasizing superior "
            "technical support, faster delivery times, and better value proposition. "
            "Target customers frustrated with long lead times and inflexible ordering "
            "minimums."
        ),
    }
