"""
OpenAI GPT service — wraps chat completions for the chatbot and insights.
"""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions"


async def chat_completion(
    system_prompt: str,
    user_message: str,
    conversation_history: list[dict[str, str]] | None = None,
    temperature: float = 0.2,
    max_tokens: int = 800,
    model: str = "gpt-3.5-turbo",
) -> str:
    """Send a chat completion request to OpenAI and return the text."""
    if not settings.OPENAI_API_KEY:
        logger.warning("OPENAI_API_KEY not set — returning fallback.")
        return ""

    messages = [{"role": "system", "content": system_prompt}]
    if conversation_history:
        messages.extend(conversation_history)
    messages.append({"role": "user", "content": user_message})

    async with httpx.AsyncClient(timeout=60) as client:
        resp = await client.post(
            OPENAI_CHAT_URL,
            headers={
                "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens,
            },
        )

    if resp.status_code != 200:
        logger.error("OpenAI error %s: %s", resp.status_code, resp.text)
        return ""

    data = resp.json()
    return data["choices"][0]["message"]["content"]


async def generate_insights_json(
    prompt: str,
    model: str = "gpt-3.5-turbo",
) -> dict[str, Any] | None:
    """Send a prompt expecting JSON back. Returns parsed dict or None."""
    text = await chat_completion(
        system_prompt=(
            "You are an expert marketing analytics advisor specializing in "
            "data-driven campaign optimization. IMPORTANT: All data represents "
            "annual (12-month) performance metrics. Provide insights in valid "
            "JSON format only."
        ),
        user_message=prompt,
        temperature=0.7,
        max_tokens=2000,
        model=model,
    )
    if not text:
        return None
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        logger.error("Failed to parse OpenAI JSON response")
        return None
