from pydantic import BaseModel


class LeadSearchRequest(BaseModel):
    category: str
    subcategory: str
    productName: str
    productDescription: str = ""
    searchQuery: str | None = None
    datasheetId: str | None = None


class LeadSearchResponse(BaseModel):
    success: bool
    leads: list[dict] = []
    searchTerms: list[str] = []
    totalResults: int = 0
    error: str | None = None


class SalesAssetRequest(BaseModel):
    productName: str
    productDescription: str = ""
    metrics: dict = {}


class SalesAssetResponse(BaseModel):
    success: bool
    salesAsset: dict | None = None
    error: str | None = None


class CompetitiveIntelRequest(BaseModel):
    productName: str
    productDescription: str = ""
    metrics: dict = {}


class CompetitiveIntelResponse(BaseModel):
    success: bool
    intelligence: list[dict] = []
    error: str | None = None
