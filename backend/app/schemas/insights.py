from pydantic import BaseModel


class InsightsResponse(BaseModel):
    success: bool
    data: dict | None = None
    dataStats: dict | None = None
    error: str | None = None
