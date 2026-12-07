# Notes

- **What broke:** `normalize_city` missed uppercase/titlecase aliases (`"Bangalore"`), `min_years` grabbed `nums[-1]` (max years) instead of the smallest number, and `dedupe` matched raw strings/URLs so uppercase titles and `?utm_source=feed` duplicates slipped through.
- **What changed:** Lowercased/normalized whitespace in `normalize_city`; switched `min_years` to `min(...)`; updated `dedupe` to normalize `(company, title, city)` case-insensitively and strip `utm_*`/tracking query params from URLs.
- **Extended (Backend + Frontend):** Added `search(jobs, city=None, role_contains=None, fresher_only=True)` sorted newest first, exposed `GET /jobs?city=...&q=...` via FastAPI (`app.py`), and built a mobile-first responsive UI (`public/`) with city filter and search box.
- **What I threw away:** Dropped client-side polling/heavy frameworks in favor of vanilla HTML/CSS/JS that queries `/jobs` with a static `data/jobs.json` fallback.

