from fastapi.testclient import TestClient

from app import app
from jobfeed.feed import load, search

client = TestClient(app)


def test_search_filters_city_role_and_sorts_newest_first():
    jobs = load("data/jobs.json")
    results = search(jobs, city="pune", role_contains="analyst")
    assert len(results) >= 1
    assert all(j["city"] == "Pune" for j in results)
    assert all("analyst" in j["title"].lower() for j in results)
    dates = [j["posted_on"] for j in results]
    assert dates == sorted(dates, reverse=True)


def test_search_city_alias_and_fresher_only_toggle():
    sample = [
        {"company": "A", "title": "Backend Engineer", "city": "Bangalore", "experience": "0-2 yrs", "posted_on": "2026-11-01", "url": "https://x/1"},
        {"company": "B", "title": "Backend Engineer", "city": "Bengaluru", "experience": "5+ years", "posted_on": "2026-11-10", "url": "https://x/2"},
    ]
    fresher_only = search(sample, city="bangalore", fresher_only=True)
    assert [j["company"] for j in fresher_only] == ["A"]

    all_roles = search(sample, city="Bengaluru", fresher_only=False)
    assert [j["company"] for j in all_roles] == ["B", "A"]


def test_get_jobs_endpoint():
    resp = client.get("/jobs", params={"city": "bangalore", "q": "developer"})
    assert resp.status_code == 200
    data = resp.json()
    assert len(data) > 0
    assert all(j["city"] == "Bengaluru" for j in data)
    assert all("developer" in j["title"].lower() for j in data)
    dates = [j["posted_on"] for j in data]
    assert dates == sorted(dates, reverse=True)


def test_root_serves_mobile_ui():
    resp = client.get("/")
    assert resp.status_code == 200
    assert "Fresher Job Feed" in resp.text

