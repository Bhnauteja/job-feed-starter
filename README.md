# job-feed-starter

A Python fresher job feed (`jobfeed/feed.py`) over `data/jobs.json` (325 fictional posts), extended with `search()`, a FastAPI `GET /jobs` API (`app.py`), and a mobile-first web UI (`public/`).

## Run Tests

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest -q
```

## Run Server (API + Mobile-First UI)

```bash
uvicorn app:app --reload
```

- Web UI: `http://127.0.0.1:8000/`
- API endpoint: `GET http://127.0.0.1:8000/jobs?city=Pune&q=analyst`
