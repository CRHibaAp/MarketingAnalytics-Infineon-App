"""
Scheduled job: pull data from Google Ads API and upsert into PostgreSQL.

This job runs on a cron schedule (default: daily at 2 AM).
"""

from __future__ import annotations

import logging
from datetime import date, timedelta

from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.database import SessionLocal
from app.models.campaign import Campaign
from app.models.keyword import Keyword
from app.models.ad import Ad
from app.models.location import Location
from app.services.google_ads import (
    fetch_campaign_performance,
    fetch_keyword_performance,
    fetch_ad_performance,
    fetch_location_performance,
)

logger = logging.getLogger(__name__)


def run_google_ads_sync(
    start_date: str | None = None,
    end_date: str | None = None,
    tenant_id: str | None = None,
) -> dict:
    """Execute a full Google Ads data sync.

    Fetches campaigns, keywords, ads, and locations, then upserts into the DB.
    Returns a summary dict with counts.
    """
    if start_date is None:
        start_date = (date.today() - timedelta(days=30)).isoformat()
    if end_date is None:
        end_date = date.today().isoformat()

    logger.info("Starting Google Ads sync for %s → %s", start_date, end_date)
    summary: dict[str, int] = {}

    # ── Campaigns ────────────────────────────────────────────────────────
    campaigns = fetch_campaign_performance(start_date, end_date)
    if campaigns:
        _upsert_campaigns(campaigns, tenant_id)
    summary["campaigns"] = len(campaigns)

    # ── Keywords ─────────────────────────────────────────────────────────
    keywords = fetch_keyword_performance(start_date, end_date)
    if keywords:
        _upsert_keywords(keywords, tenant_id)
    summary["keywords"] = len(keywords)

    # ── Ads ──────────────────────────────────────────────────────────────
    ads = fetch_ad_performance(start_date, end_date)
    if ads:
        _upsert_ads(ads, tenant_id)
    summary["ads"] = len(ads)

    # ── Locations ────────────────────────────────────────────────────────
    locations = fetch_location_performance(start_date, end_date)
    if locations:
        _upsert_locations(locations, tenant_id)
    summary["locations"] = len(locations)

    logger.info("Google Ads sync completed: %s", summary)
    return summary


# ── upsert helpers ───────────────────────────────────────────────────────────


def _upsert_campaigns(rows: list[dict], tenant_id: str | None) -> None:
    db = SessionLocal()
    try:
        for row in rows:
            row["tenant_id"] = tenant_id
            stmt = (
                pg_insert(Campaign)
                .values(**row)
                .on_conflict_do_update(
                    index_elements=["id"],
                    set_={k: v for k, v in row.items() if k != "id"},
                )
            )
            db.execute(stmt)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to upsert campaigns")
    finally:
        db.close()


def _upsert_keywords(rows: list[dict], tenant_id: str | None) -> None:
    db = SessionLocal()
    try:
        for row in rows:
            row["tenant_id"] = tenant_id
            stmt = (
                pg_insert(Keyword)
                .values(**row)
                .on_conflict_do_update(
                    index_elements=["id"],
                    set_={k: v for k, v in row.items() if k != "id"},
                )
            )
            db.execute(stmt)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to upsert keywords")
    finally:
        db.close()


def _upsert_ads(rows: list[dict], tenant_id: str | None) -> None:
    db = SessionLocal()
    try:
        for row in rows:
            row["tenant_id"] = tenant_id
            stmt = (
                pg_insert(Ad)
                .values(**row)
                .on_conflict_do_update(
                    index_elements=["id"],
                    set_={k: v for k, v in row.items() if k != "id"},
                )
            )
            db.execute(stmt)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to upsert ads")
    finally:
        db.close()


def _upsert_locations(rows: list[dict], tenant_id: str | None) -> None:
    db = SessionLocal()
    try:
        for row in rows:
            row["tenant_id"] = tenant_id
            stmt = (
                pg_insert(Location)
                .values(**row)
                .on_conflict_do_update(
                    index_elements=["id"],
                    set_={k: v for k, v in row.items() if k != "id"},
                )
            )
            db.execute(stmt)
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Failed to upsert locations")
    finally:
        db.close()
