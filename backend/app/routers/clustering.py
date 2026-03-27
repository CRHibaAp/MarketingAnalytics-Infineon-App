"""
POST /api/clustering/{entity} — replaces campaign-clustering, keyword-clustering,
ad-clustering, and location-clustering edge functions.

Performs simple k-means-style clustering in Python (no sklearn dependency needed).
"""

from __future__ import annotations

import math
import random
from typing import Any

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.campaign import Campaign
from app.models.keyword import Keyword
from app.models.ad import Ad
from app.models.location import Location

router = APIRouter(prefix="/api/clustering", tags=["clustering"])

MODEL_MAP = {
    "campaigns": Campaign,
    "keywords": Keyword,
    "ads": Ad,
    "locations": Location,
}

NUMERIC_FIELDS = {
    "campaigns": ["cost", "clicks", "ctr", "conversions", "engagementrate", "roas"],
    "keywords": ["cost", "clicks", "ctr", "conversions", "engagementrate", "roas"],
    "ads": ["cost", "clicks", "ctr", "conversions", "engagement_rate", "roas"],
    "locations": ["cost", "clicks", "ctr", "conversions", "roas"],
}


@router.post("/{entity}")
def cluster_entity(
    entity: str = Path(..., regex="^(campaigns|keywords|ads|locations)$"),
    db: Session = Depends(get_db),
    k: int = 4,
):
    """Run simple k-means clustering on the given entity and return labels + centers."""
    model = MODEL_MAP[entity]
    rows = db.query(model).all()

    if not rows:
        return {"clusters": [], "centers": [], "labels": []}

    fields = NUMERIC_FIELDS[entity]
    vectors = []
    for r in rows:
        vec = []
        for f in fields:
            val = getattr(r, f, None)
            vec.append(float(val) if val is not None else 0.0)
        vectors.append(vec)

    # Min-max normalize
    mins = [min(v[i] for v in vectors) for i in range(len(fields))]
    maxs = [max(v[i] for v in vectors) for i in range(len(fields))]
    norm = []
    for v in vectors:
        norm.append([
            (v[i] - mins[i]) / (maxs[i] - mins[i]) if maxs[i] != mins[i] else 0.0
            for i in range(len(fields))
        ])

    # Simple k-means
    labels, centers = _kmeans(norm, k=min(k, len(norm)), max_iter=50)

    # Build response matching what the frontend clustering components expect
    clusters: list[dict[str, Any]] = []
    for idx, r in enumerate(rows):
        name = (
            getattr(r, "campaign", None)
            or getattr(r, "ad_name", None)
            or getattr(r, "keyword", None)
            or getattr(r, "location", None)
            or ""
        )
        entry: dict[str, Any] = {"name": str(name), "cluster": labels[idx]}
        for f in fields:
            val = getattr(r, f, None)
            entry[f] = float(val) if val is not None else 0.0
        clusters.append(entry)

    return {"clusters": clusters, "centers": centers, "labels": labels}


# ── tiny k-means ─────────────────────────────────────────────────────────────

def _kmeans(data: list[list[float]], k: int, max_iter: int = 50):
    n = len(data)
    dim = len(data[0]) if data else 0
    if n == 0 or dim == 0:
        return [], []

    # Init centers randomly
    random.seed(42)
    center_idxs = random.sample(range(n), k)
    centers = [list(data[i]) for i in center_idxs]

    labels = [0] * n

    for _ in range(max_iter):
        changed = False
        # Assign
        for i, point in enumerate(data):
            best_c = 0
            best_d = float("inf")
            for c, center in enumerate(centers):
                d = sum((point[j] - center[j]) ** 2 for j in range(dim))
                if d < best_d:
                    best_d = d
                    best_c = c
            if labels[i] != best_c:
                labels[i] = best_c
                changed = True

        if not changed:
            break

        # Update centers
        for c in range(k):
            members = [data[i] for i in range(n) if labels[i] == c]
            if members:
                centers[c] = [
                    sum(m[j] for m in members) / len(members) for j in range(dim)
                ]

    return labels, centers
