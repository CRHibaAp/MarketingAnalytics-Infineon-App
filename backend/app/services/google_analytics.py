"""
Google Analytics 4 (GA4) API service.

Authenticates via OAuth 2.0, pulls traffic-source data, and maps GA4
dimensions/metrics to Lexora's ``traffic_analytics`` table.

Fill in your credentials in .env — see .env.example for the keys.
"""

from __future__ import annotations

import logging
from typing import Any

from app.config import settings

logger = logging.getLogger(__name__)


def _get_credentials():
    """Build OAuth2 credentials from env vars. Returns None if not configured."""
    if not all([
        settings.GA4_CLIENT_ID,
        settings.GA4_CLIENT_SECRET,
        settings.GA4_REFRESH_TOKEN,
        settings.GA4_PROPERTY_ID,
    ]):
        logger.warning("GA4 credentials not configured — skipping.")
        return None

    try:
        from google.oauth2.credentials import Credentials

        return Credentials(
            token=None,
            refresh_token=settings.GA4_REFRESH_TOKEN,
            client_id=settings.GA4_CLIENT_ID,
            client_secret=settings.GA4_CLIENT_SECRET,
            token_uri="https://oauth2.googleapis.com/token",
        )
    except Exception as exc:
        logger.error("Failed to create GA4 credentials: %s", exc)
        return None


# ── Traffic by source/medium ─────────────────────────────────────────────────


def fetch_traffic_by_source(
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
) -> list[dict[str, Any]]:
    """
    Pull monthly traffic data broken down by default channel grouping.

    Returns a flat list of dicts matching the Lexora ``traffic_analytics``
    table schema.
    """
    creds = _get_credentials()
    if creds is None:
        return []

    try:
        from google.analytics.data_v1beta import BetaAnalyticsDataClient
        from google.analytics.data_v1beta.types import (
            RunReportRequest,
            DateRange,
            Dimension,
            Metric,
        )

        client = BetaAnalyticsDataClient(credentials=creds)
        property_id = settings.GA4_PROPERTY_ID

        request = RunReportRequest(
            property=f"properties/{property_id}",
            date_ranges=[DateRange(start_date=start_date, end_date=end_date)],
            dimensions=[
                Dimension(name="yearMonth"),
                Dimension(name="sessionDefaultChannelGroup"),
            ],
            metrics=[
                Metric(name="sessions"),
                Metric(name="totalUsers"),
                Metric(name="engagedSessions"),
                Metric(name="bounceRate"),
                Metric(name="averageSessionDuration"),
            ],
        )

        response = client.run_report(request)

        rows: list[dict[str, Any]] = []
        for row in response.rows:
            year_month = row.dimension_values[0].value  # e.g. "202401"
            channel = row.dimension_values[1].value  # e.g. "Organic Search"

            formatted_month = f"{year_month[:4]}-{year_month[4:]}"

            rows.append(
                {
                    "target": f"properties/{property_id}",
                    "target_type": "ga4_property",
                    "metric": channel,
                    "database": "ga4",
                    "summary": int(row.metric_values[0].value),  # sessions
                    "month": formatted_month,
                    "value": int(row.metric_values[0].value),
                }
            )

        return rows

    except Exception as exc:
        logger.error("GA4 traffic query failed: %s", exc)
        return []


# ── Bot / non-human traffic ──────────────────────────────────────────────────


def fetch_bot_traffic(
    start_date: str = "2024-01-01",
    end_date: str = "2024-12-31",
) -> list[dict[str, Any]]:
    """
    Pull session data useful for bot-traffic analysis.

    GA4 doesn't expose a direct "bot" dimension, but we approximate by
    looking at sessions with 0 engagement and very short durations.
    """
    creds = _get_credentials()
    if creds is None:
        return []

    try:
        from google.analytics.data_v1beta import BetaAnalyticsDataClient
        from google.analytics.data_v1beta.types import (
            RunReportRequest,
            DateRange,
            Dimension,
            Metric,
        )

        client = BetaAnalyticsDataClient(credentials=creds)
        property_id = settings.GA4_PROPERTY_ID

        request = RunReportRequest(
            property=f"properties/{property_id}",
            date_ranges=[DateRange(start_date=start_date, end_date=end_date)],
            dimensions=[
                Dimension(name="yearMonth"),
                Dimension(name="sessionDefaultChannelGroup"),
            ],
            metrics=[
                Metric(name="sessions"),
                Metric(name="engagedSessions"),
                Metric(name="bounceRate"),
            ],
        )

        response = client.run_report(request)

        rows: list[dict[str, Any]] = []
        for row in response.rows:
            year_month = row.dimension_values[0].value
            channel = row.dimension_values[1].value
            sessions = int(row.metric_values[0].value)
            engaged = int(row.metric_values[1].value)
            non_engaged = sessions - engaged

            formatted_month = f"{year_month[:4]}-{year_month[4:]}"

            rows.append(
                {
                    "target": f"properties/{property_id}",
                    "target_type": "ga4_property",
                    "metric": f"Bot-like ({channel})",
                    "database": "ga4",
                    "summary": non_engaged,
                    "month": formatted_month,
                    "value": non_engaged,
                }
            )

        return rows

    except Exception as exc:
        logger.error("GA4 bot-traffic query failed: %s", exc)
        return []
