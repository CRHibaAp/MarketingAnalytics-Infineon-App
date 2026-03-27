"""
POST /api/sales-assets — replaces the generate-sales-asset edge function.
"""

from fastapi import APIRouter
from app.schemas.lead_gen import SalesAssetRequest, SalesAssetResponse

router = APIRouter(prefix="/api/sales-assets", tags=["sales-assets"])


@router.post("", response_model=SalesAssetResponse)
async def generate_sales_asset(req: SalesAssetRequest):
    try:
        metrics = req.metrics or {}
        roas = f"{metrics.get('roas', 0):.1f}x" if metrics.get("roas") else "high"
        avg_cost = f"${metrics.get('avgCost', 0):.2f}" if metrics.get("avgCost") else "competitive"

        content = {
            "headline": f"Enhance Your Semiconductor Solutions with {req.productName}",
            "description": req.productDescription,
            "targetMarket": (
                "Industrial and automotive manufacturers, IoT device makers, "
                "and electronics engineers seeking high-performance semiconductor "
                "solutions for mission-critical applications."
            ),
            "businessValue": [
                f"Proven {roas} return on marketing investment",
                f"Cost-effective solution at {avg_cost} average cost",
                "Enhanced reliability and performance for demanding applications",
                "Comprehensive technical support and documentation",
                "Industry-leading quality standards and certifications",
            ],
            "keyFeatures": [
                "High-performance semiconductor technology",
                "Wide operating temperature range",
                "Low power consumption design",
                "Robust EMC and ESD protection",
                "Multiple package options for diverse applications",
                "AEC-Q100 qualified for automotive applications",
            ],
            "competitiveAdvantages": [
                "Infineon's 50+ years of semiconductor expertise",
                "Industry-leading reliability and quality",
                "Comprehensive ecosystem support and development tools",
                "Global supply chain and technical support",
                "Commitment to innovation and sustainability",
            ],
        }

        return SalesAssetResponse(
            success=True,
            salesAsset={
                "title": f"{req.productName} Sales Flyer",
                "asset_type": "flyer",
                "content": content,
            },
        )
    except Exception as exc:
        return SalesAssetResponse(success=False, error=str(exc))
