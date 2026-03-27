"""
Serper API service — searches Google for lead contacts on LinkedIn,
Reddit, and Quora.
"""

from __future__ import annotations

import logging
import re
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

SERPER_URL = "https://google.serper.dev/search"


async def search_leads(
    product_name: str,
    product_description: str,
    subcategory: str,
    search_query: str | None = None,
) -> list[dict[str, Any]]:
    """Return deduplicated lead contacts from LinkedIn, Reddit, Quora."""
    if not settings.SERPER_API_KEY:
        logger.warning("SERPER_API_KEY not set — skipping lead search.")
        return []

    search_terms = (
        [search_query] if search_query else _extract_search_terms(product_name, product_description, subcategory)
    )

    platforms = ["linkedin.com", "reddit.com", "quora.com"]
    all_leads: list[dict[str, Any]] = []

    async with httpx.AsyncClient(timeout=30) as client:
        for term in search_terms:
            for platform in platforms:
                query = f"site:{platform} {term}"
                try:
                    resp = await client.post(
                        SERPER_URL,
                        headers={
                            "X-API-KEY": settings.SERPER_API_KEY,
                            "Content-Type": "application/json",
                        },
                        json={"q": query, "num": 10},
                    )
                    if resp.status_code == 200:
                        results = resp.json().get("organic", [])
                        for r in results:
                            all_leads.append(_extract_contact(r, platform))
                except Exception as exc:
                    logger.error("Serper error for %s: %s", platform, exc)

    return _deduplicate(all_leads)[:50]


# ── helpers ──────────────────────────────────────────────────────────────────


def _extract_search_terms(
    product_name: str, description: str, subcategory: str
) -> list[str]:
    terms: list[str] = []
    parts = product_name.split("_")
    if len(parts) >= 2:
        product_line = parts[1].split(".")[0]
        terms.append(f"Infineon {product_line}")
        terms.append(f"{product_line} semiconductor")
        terms.append(f"{product_line} applications")
    if subcategory:
        terms.append(f"Infineon {subcategory}")
        terms.append(f"{subcategory} solutions")
    return terms[:5]


def _extract_contact(result: dict, platform: str) -> dict[str, Any]:
    platform_name = (
        "LinkedIn"
        if "linkedin" in platform
        else "Reddit"
        if "reddit" in platform
        else "Quora"
        if "quora" in platform
        else "Other"
    )

    name = ""
    title = ""
    company = ""
    linkedin_url = ""
    link = result.get("link", "")
    snippet = result.get("snippet", "")[:500]
    result_title = result.get("title", "")

    if platform_name == "LinkedIn":
        m = re.match(r"^([^-|]+)", result_title)
        if m:
            name = m.group(1).strip().replace(" | LinkedIn", "")
        job = re.search(r"-\s*([^|]+)\s+at\s+([^|]+)", result_title, re.I) or re.search(
            r"([\w\s]+)\s+at\s+([\w\s&,.-]+)", snippet, re.I
        )
        if job:
            title = job.group(1).strip()
            company = job.group(2).strip().replace(" | LinkedIn", "")
        linkedin_url = link
    elif platform_name == "Reddit":
        m = re.search(r"/u(?:ser)?/([^/]+)", link)
        if m:
            name = f"u/{m.group(1)}"
    elif platform_name == "Quora":
        m = re.search(r"profile/([^/]+)", link)
        if m:
            name = m.group(1).replace("-", " ")

    return {
        "name": name or "Unknown",
        "title": title,
        "company": company,
        "email": "",
        "linkedin_url": linkedin_url,
        "discussion_url": link,
        "snippet": snippet,
        "platform": platform_name,
        "intent_score": _intent_score(snippet),
    }


def _intent_score(text: str) -> float:
    score = 5.0
    lower = text.lower()
    for kw in ["looking for", "need", "searching", "recommend", "buy", "purchase", "solution", "help", "problem"]:
        if kw in lower:
            score += 1.5
    for kw in ["interested", "considering", "thinking about", "anyone use", "reviews"]:
        if kw in lower:
            score += 0.5
    return min(round(score, 1), 10.0)


def _deduplicate(leads: list[dict]) -> list[dict]:
    seen: set[str] = set()
    unique: list[dict] = []
    for lead in leads:
        url = lead.get("discussion_url", "")
        if url not in seen:
            seen.add(url)
            unique.append(lead)
    return unique
