"""
Lexora API — FastAPI application entry point.
"""

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base

# Import all models so they're registered with the metadata
from app.models import *  # noqa: F401, F403

from app.routers import (
    auth,
    campaigns,
    keywords,
    ads,
    locations,
    traffic,
    competitors,
    keyword_rankings,
    chat,
    insights,
    clustering,
    lead_search,
    sales_assets,
    competitive_intel,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ── Lifespan: DB init + scheduler ────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup (Alembic is preferred for prod, but this
    # ensures the DB is ready for first-time docker-compose up).
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables created / verified.")

    # Start APScheduler for Google Ads + GA4 sync jobs
    _start_scheduler()

    yield

    # Shutdown
    logger.info("Shutting down Lexora API")


app = FastAPI(
    title="Lexora API",
    version="0.1.0",
    description="Marketing Analytics Backend for Infineon Technologies",
    lifespan=lifespan,
)

# ── CORS ─────────────────────────────────────────────────────────────────────

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────

app.include_router(auth.router)
app.include_router(campaigns.router)
app.include_router(keywords.router)
app.include_router(ads.router)
app.include_router(locations.router)
app.include_router(traffic.router)
app.include_router(competitors.router)
app.include_router(keyword_rankings.router)
app.include_router(chat.router)
app.include_router(insights.router)
app.include_router(clustering.router)
app.include_router(lead_search.router)
app.include_router(sales_assets.router)
app.include_router(competitive_intel.router)


# ── Health check ─────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok"}


# ── Sync trigger (manual) ───────────────────────────────────────────────────

@app.post("/api/sync/google-ads")
def trigger_google_ads_sync():
    from app.jobs.sync_google_ads import run_google_ads_sync

    result = run_google_ads_sync()
    return {"status": "completed", "summary": result}


@app.post("/api/sync/ga4")
def trigger_ga4_sync():
    from app.jobs.sync_google_analytics import run_ga4_sync

    result = run_ga4_sync()
    return {"status": "completed", "summary": result}


# ── Scheduler ────────────────────────────────────────────────────────────────

def _start_scheduler():
    """Start APScheduler to run Google Ads + GA4 syncs on a cron."""
    try:
        from apscheduler.schedulers.background import BackgroundScheduler
        from apscheduler.triggers.cron import CronTrigger

        scheduler = BackgroundScheduler()

        # Google Ads sync
        ads_parts = settings.SYNC_GOOGLE_ADS_CRON.split()
        if len(ads_parts) == 5:
            scheduler.add_job(
                _run_ads_sync,
                CronTrigger(
                    minute=ads_parts[0],
                    hour=ads_parts[1],
                    day=ads_parts[2],
                    month=ads_parts[3],
                    day_of_week=ads_parts[4],
                ),
                id="sync_google_ads",
                replace_existing=True,
            )

        # GA4 sync
        ga4_parts = settings.SYNC_GA4_CRON.split()
        if len(ga4_parts) == 5:
            scheduler.add_job(
                _run_ga4_sync,
                CronTrigger(
                    minute=ga4_parts[0],
                    hour=ga4_parts[1],
                    day=ga4_parts[2],
                    month=ga4_parts[3],
                    day_of_week=ga4_parts[4],
                ),
                id="sync_ga4",
                replace_existing=True,
            )

        scheduler.start()
        logger.info("APScheduler started with Google Ads + GA4 sync jobs.")
    except Exception as exc:
        logger.warning("Scheduler not started: %s", exc)


def _run_ads_sync():
    from app.jobs.sync_google_ads import run_google_ads_sync

    run_google_ads_sync()


def _run_ga4_sync():
    from app.jobs.sync_google_analytics import run_ga4_sync

    run_ga4_sync()
