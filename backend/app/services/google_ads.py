"""
Google Ads API service.

Authenticates via OAuth 2.0, pulls campaign / keyword / ad / location
performance data, and maps the fields to Lexora's DB columns.

Fill in your credentials in .env — see .env.example for the keys.
"""

from __future__ import annotations

import logging
from typing import Any

from app.config import settings

logger = logging.getLogger(__name__)


def _get_client():
    """Return a GoogleAdsClient configured from env vars.

    Returns None if credentials are not yet provided.
    """
    if not all([
        settings.GOOGLE_ADS_CLIENT_ID,
        settings.GOOGLE_ADS_CLIENT_SECRET,
        settings.GOOGLE_ADS_DEVELOPER_TOKEN,
        settings.GOOGLE_ADS_REFRESH_TOKEN,
        settings.GOOGLE_ADS_CUSTOMER_ID,
    ]):
        logger.warning("Google Ads credentials not configured — skipping.")
        return None

    try:
        from google.ads.googleads.client import GoogleAdsClient

        credentials = {
            "client_id": settings.GOOGLE_ADS_CLIENT_ID,
            "client_secret": settings.GOOGLE_ADS_CLIENT_SECRET,
            "developer_token": settings.GOOGLE_ADS_DEVELOPER_TOKEN,
            "refresh_token": settings.GOOGLE_ADS_REFRESH_TOKEN,
            "login_customer_id": settings.GOOGLE_ADS_LOGIN_CUSTOMER_ID
            or settings.GOOGLE_ADS_CUSTOMER_ID,
            "use_proto_plus": True,
        }
        return GoogleAdsClient.load_from_dict(credentials)
    except Exception as exc:
        logger.error("Failed to create Google Ads client: %s", exc)
        return None


# ── Campaign data ────────────────────────────────────────────────────────────


def fetch_campaign_performance(
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
) -> list[dict[str, Any]]:
    """Pull campaign-level metrics from Google Ads.

    Returns a list of dicts matching the Lexora ``campaigns`` table columns.
    """
    client = _get_client()
    if client is None:
        return []

    customer_id = settings.GOOGLE_ADS_CUSTOMER_ID.replace("-", "")
    ga_service = client.get_service("GoogleAdsService")

    query = f"""
        SELECT
            campaign.id,
            campaign.name,
            metrics.clicks,
            metrics.cost_micros,
            metrics.average_cost,
            metrics.conversions_value,
            metrics.interactions,
            metrics.interaction_rate,
            metrics.engagements,
            metrics.engagement_rate,
            metrics.ctr,
            metrics.conversions,
            metrics.average_cpc
        FROM campaign
        WHERE segments.date BETWEEN '{start_date}' AND '{end_date}'
        ORDER BY metrics.cost_micros DESC
    """

    rows: list[dict[str, Any]] = []
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query)
        for batch in response:
            for row in batch.results:
                m = row.metrics
                rows.append(
                    {
                        "campaign_id": str(row.campaign.id),
                        "campaign": row.campaign.name,
                        "clicks": m.clicks,
                        "cost": m.cost_micros / 1_000_000,
                        "avgcost": m.average_cost / 1_000_000 if m.average_cost else 0,
                        "convvalue": m.conversions_value,
                        "interactions": m.interactions,
                        "interactionrate": m.interaction_rate,
                        "engagements": m.engagements,
                        "engagementrate": m.engagement_rate,
                        "ctr": m.ctr,
                        "conversions": m.conversions,
                        "avgcpc": m.average_cpc / 1_000_000 if m.average_cpc else 0,
                    }
                )
    except Exception as exc:
        logger.error("Google Ads campaign query failed: %s", exc)

    return rows


# ── Keyword data ─────────────────────────────────────────────────────────────


def fetch_keyword_performance(
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
) -> list[dict[str, Any]]:
    """Pull keyword-level metrics from Google Ads."""
    client = _get_client()
    if client is None:
        return []

    customer_id = settings.GOOGLE_ADS_CUSTOMER_ID.replace("-", "")
    ga_service = client.get_service("GoogleAdsService")

    query = f"""
        SELECT
            ad_group_criterion.criterion_id,
            ad_group_criterion.keyword.text,
            campaign.id,
            campaign.name,
            ad_group.name,
            metrics.clicks,
            metrics.cost_micros,
            metrics.average_cost,
            metrics.conversions_value,
            metrics.interactions,
            metrics.interaction_rate,
            metrics.engagements,
            metrics.engagement_rate,
            metrics.ctr,
            metrics.conversions,
            metrics.average_cpc
        FROM keyword_view
        WHERE segments.date BETWEEN '{start_date}' AND '{end_date}'
        ORDER BY metrics.cost_micros DESC
    """

    rows: list[dict[str, Any]] = []
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query)
        for batch in response:
            for row in batch.results:
                m = row.metrics
                rows.append(
                    {
                        "keyword_id": str(row.ad_group_criterion.criterion_id),
                        "keyword": row.ad_group_criterion.keyword.text,
                        "campaign_id": str(row.campaign.id),
                        "campaign": row.campaign.name,
                        "adgroup": row.ad_group.name,
                        "clicks": m.clicks,
                        "cost": m.cost_micros / 1_000_000,
                        "avgcost": m.average_cost / 1_000_000 if m.average_cost else 0,
                        "convvalue": m.conversions_value,
                        "interactions": m.interactions,
                        "interactionrate": m.interaction_rate,
                        "engagements": m.engagements,
                        "engagementrate": m.engagement_rate,
                        "ctr": m.ctr,
                        "conversions": m.conversions,
                        "avgcpc": m.average_cpc / 1_000_000 if m.average_cpc else 0,
                    }
                )
    except Exception as exc:
        logger.error("Google Ads keyword query failed: %s", exc)

    return rows


# ── Ad data ──────────────────────────────────────────────────────────────────


def fetch_ad_performance(
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
) -> list[dict[str, Any]]:
    """Pull ad-level metrics from Google Ads."""
    client = _get_client()
    if client is None:
        return []

    customer_id = settings.GOOGLE_ADS_CUSTOMER_ID.replace("-", "")
    ga_service = client.get_service("GoogleAdsService")

    query = f"""
        SELECT
            ad_group_ad.ad.id,
            ad_group_ad.ad.name,
            ad_group.id,
            ad_group.name,
            campaign.id,
            campaign.name,
            ad_group_ad.ad.final_urls,
            metrics.clicks,
            metrics.impressions,
            metrics.cost_micros,
            metrics.average_cost,
            metrics.conversions_value,
            metrics.interactions,
            metrics.interaction_rate,
            metrics.engagements,
            metrics.engagement_rate,
            metrics.ctr,
            metrics.conversions,
            metrics.conversions_by_conversion_date
        FROM ad_group_ad
        WHERE segments.date BETWEEN '{start_date}' AND '{end_date}'
        ORDER BY metrics.cost_micros DESC
    """

    rows: list[dict[str, Any]] = []
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query)
        for batch in response:
            for row in batch.results:
                m = row.metrics
                ad = row.ad_group_ad.ad
                final_urls = list(ad.final_urls) if ad.final_urls else []
                rows.append(
                    {
                        "ad_id": str(ad.id),
                        "ad_name": ad.name or "",
                        "ad_group_id": str(row.ad_group.id),
                        "ad_group": row.ad_group.name,
                        "campaign_id": str(row.campaign.id),
                        "campaign": row.campaign.name,
                        "final_url": final_urls[0] if final_urls else "",
                        "clicks": m.clicks,
                        "impressions": m.impressions,
                        "cost": m.cost_micros / 1_000_000,
                        "avg_cost": m.average_cost / 1_000_000 if m.average_cost else 0,
                        "conv_value": m.conversions_value,
                        "interactions": m.interactions,
                        "interaction_rate": m.interaction_rate,
                        "engagements": m.engagements,
                        "engagement_rate": m.engagement_rate,
                        "ctr": m.ctr,
                        "conversions": m.conversions,
                        "conversions_by_conv_time": m.conversions_by_conversion_date,
                    }
                )
    except Exception as exc:
        logger.error("Google Ads ad query failed: %s", exc)

    return rows


# ── Location data ────────────────────────────────────────────────────────────


def fetch_location_performance(
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
) -> list[dict[str, Any]]:
    """Pull location-level metrics from Google Ads."""
    client = _get_client()
    if client is None:
        return []

    customer_id = settings.GOOGLE_ADS_CUSTOMER_ID.replace("-", "")
    ga_service = client.get_service("GoogleAdsService")

    query = f"""
        SELECT
            campaign_criterion.location.geo_target_constant,
            campaign.name,
            metrics.clicks,
            metrics.cost_micros,
            metrics.average_cost,
            metrics.conversions_value,
            metrics.interactions,
            metrics.interaction_rate,
            metrics.ctr,
            metrics.conversions,
            metrics.average_cpc
        FROM location_view
        WHERE segments.date BETWEEN '{start_date}' AND '{end_date}'
        ORDER BY metrics.cost_micros DESC
    """

    rows: list[dict[str, Any]] = []
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query)
        for batch in response:
            for row in batch.results:
                m = row.metrics
                rows.append(
                    {
                        "location": str(
                            row.campaign_criterion.location.geo_target_constant
                        ),
                        "campaign": row.campaign.name,
                        "clicks": m.clicks,
                        "cost": m.cost_micros / 1_000_000,
                        "avgcost": m.average_cost / 1_000_000 if m.average_cost else 0,
                        "convvalue": m.conversions_value,
                        "interactions": m.interactions,
                        "interactionrate": m.interaction_rate,
                        "ctr": m.ctr,
                        "conversions": m.conversions,
                        "avgcpc": m.average_cpc / 1_000_000 if m.average_cpc else 0,
                    }
                )
    except Exception as exc:
        logger.error("Google Ads location query failed: %s", exc)

    return rows
