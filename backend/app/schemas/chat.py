from pydantic import BaseModel


class ChatRequest(BaseModel):
    message: str
    conversationHistory: list[dict] | None = []


class ChatResponse(BaseModel):
    response: str
    hasData: bool = False
    chartData: dict | None = None
