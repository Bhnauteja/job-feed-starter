"""FastAPI server exposing GET /jobs and the mobile-first fresher job feed UI."""
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from jobfeed.feed import load, search

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "jobs.json"
PUBLIC_DIR = BASE_DIR / "public"

app = FastAPI(title="Pehla Kadam Fresher Job Feed", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


def _get_jobs():
    return load(str(DATA_PATH))


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/jobs")
def get_jobs(
    city: Optional[str] = Query(default=None, description="Filter by city (case/alias insensitive)"),
    q: Optional[str] = Query(default=None, description="Case-insensitive substring match on job title"),
    fresher_only: bool = Query(default=True, description="Include only fresher-eligible roles (<= 1 yr)"),
):
    return search(_get_jobs(), city=city, role_contains=q, fresher_only=fresher_only)


app.mount("/data", StaticFiles(directory=BASE_DIR / "data"), name="data")
if PUBLIC_DIR.exists():
    app.mount("/", StaticFiles(directory=PUBLIC_DIR, html=True), name="public")
