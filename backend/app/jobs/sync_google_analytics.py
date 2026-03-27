"""
Scheduled job: pull data from Google Analytics 4 API and upsert into PostgreSQL.

This job runs on a cron schedule (default: daily at 3 AM).
"""

from __future__ import annotations

import logging
from datetime import date, timedelta

from app.database import SessionLocal
from app.models.traffic import TrafficAnalytics
from app.services.google_analytics import fetch_traffic_by_source, fetch_bot_traffic

logger = logging.getLogger(__name__)


def run_ga4_sync(
    start_date: str | None = None,
    end_date: str | None = None,
    tenant_id: str | None = None,
) -> dict:
    """Execute a full GA4 traffic data sync.

    Fetches traffic-by-source and bot traffic, then upserts into the DB.
    """
    if start_date is None:
        start_date = (date.today() - timedelta(days=90)).isoformat()
    if end_date is None:
        end_date = date.today().isoformat()

    logger.info("Starting GA4 sync for %s → %s", start_date, end_date)
    summary: dict[str, int] = {}

    # ── Traffic by source ────────────────────────────────────────────────
    traffic_rows = fetch_traffic_by_source(start_date, end_date)
    if traffic_rows:
        _upsert_traffic(traffic_rows, tenant_id)
    summary["traffic_rows"] = len(traffic_rows)

    # ── Bot traffic ──────────────────────────────────────────────────────
    bot_rows = fetch_bot_traffic(start_date, end_date)
    if bot_rows:
        _upsert_traffic(bot_rows, tenant_id)
    summary["bot_rows"] = len(bot_rows)

    logger.info("GA4 sync completed: %s", summary)
    return summary


def _upsert_traffic(rows: list[dict], tenant_id: str | None) -> None:
    db = SessionLocal()
    try:
        for row in rows:
            row["tenant_id"] = tenant_id
            # Check for existing record with same metric + month + target
            existing = (
                db.query(TrafficAnalytics)
                .filter_by(
                    metric=row["metric"],
                    month=row["month"],
                    target=row["target"],
                    tenant_id=tenant_id,
                )
                .first()
            )
            if existing:
                existing.value = row["value"]
                existing.summary = row["summary"]
            else:
                db.add(TrafficAnalytics(**row))
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to upsert traffic data")
    finally:
        db.close()
