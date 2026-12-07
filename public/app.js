(() => {
  const CITY_ALIASES = {
    bangalore: "Bengaluru",
    gurgaon: "Gurugram",
    delhi: "New Delhi",
    "navi mumbai": "Mumbai",
  };
  const TRACKING_PARAMS = new Set(["ref", "source", "fbclid", "gclid", "mc_cid", "mc_eid"]);

  const form = document.getElementById("filter-form");
  const searchInput = document.getElementById("search-input");
  const citySelect = document.getElementById("city-select");
  const resetBtn = document.getElementById("reset-btn");
  const emptyResetBtn = document.getElementById("empty-reset-btn");
  const statusEl = document.getElementById("results-status");
  const sourceEl = document.getElementById("data-source");
  const listEl = document.getElementById("job-list");
  const emptyEl = document.getElementById("empty-state");

  let staticJobsCache = null;

  function normalizeCity(city) {
    const c = (city || "").trim().replace(/\s+/g, " ").toLowerCase();
    if (CITY_ALIASES[c]) return CITY_ALIASES[c];
    return c.replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  function minYears(experience) {
    const e = (experience || "").toLowerCase();
    if (e.includes("fresher") || e.includes("intern")) return 0;
    const nums = e.match(/\d+/g);
    return nums ? Math.min(...nums.map(Number)) : null;
  }

  function isFresher(job) {
    const y = minYears(job.experience);
    return y !== null && y <= 1;
  }

  function canonicalUrl(raw) {
    if (!raw) return null;
    try {
      const u = new URL(raw.trim());
      for (const k of [...u.searchParams.keys()]) {
        if (k.toLowerCase().startsWith("utm_") || TRACKING_PARAMS.has(k.toLowerCase())) {
          u.searchParams.delete(k);
        }
      }
      u.hash = "";
      return `${u.protocol}//${u.host}${u.pathname.replace(/\/$/, "")}${u.search}`;
    } catch {
      return raw.trim();
    }
  }

  function dedupe(jobs) {
    const seenKeys = new Set();
    const seenUrls = new Set();
    const out = [];
    for (const j of jobs) {
      const key = `${j.company.trim().toLowerCase()}|${j.title.trim().toLowerCase()}|${normalizeCity(j.city).toLowerCase()}`;
      const url = canonicalUrl(j.url);
      if (seenKeys.has(key) || (url && seenUrls.has(url))) continue;
      seenKeys.add(key);
      if (url) seenUrls.add(url);
      out.push(j);
    }
    return out;
  }

  function searchLocal(jobs, city, q) {
    const targetCity = city ? normalizeCity(city) : null;
    const query = q ? q.trim().toLowerCase() : null;
    return dedupe(jobs)
      .filter(isFresher)
      .map((j) => ({ ...j, city: normalizeCity(j.city) }))
      .filter((j) => (!targetCity || j.city === targetCity) && (!query || j.title.toLowerCase().includes(query)))
      .sort((a, b) => (b.posted_on || "").localeCompare(a.posted_on || ""));
  }

  async function fetchJobs(city, q) {
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (q) params.set("q", q);
    const qs = params.toString();

    try {
      const res = await fetch(`/jobs${qs ? `?${qs}` : ""}`);
      if (res.ok) {
        sourceEl.textContent = "API: /jobs";
        return await res.json();
      }
    } catch {
      // Fall back to static JSON when hosted without Python backend
    }

    if (!staticJobsCache) {
      let res = await fetch("./data/jobs.json");
      if (!res.ok) res = await fetch("../data/jobs.json");
      if (!res.ok) throw new Error("Unable to load job data");
      staticJobsCache = await res.json();
    }
    sourceEl.textContent = "Static: data/jobs.json";
    return searchLocal(staticJobsCache, city, q);
  }

  function populateCities(jobs) {
    if (citySelect.options.length > 1) return;
    const cities = [...new Set(jobs.map((j) => j.city))].sort((a, b) => a.localeCompare(b));
    for (const city of cities) {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      citySelect.appendChild(opt);
    }
  }

  function createBadge(text, isAccent = false) {
    const li = document.createElement("li");
    li.className = isAccent ? "badge badge-accent" : "badge";
    li.textContent = text;
    return li;
  }

  function renderJobs(jobs, city, q) {
    listEl.replaceChildren();
    const hasFilter = Boolean(city || q);
    resetBtn.hidden = !hasFilter;

    const filterBits = [];
    if (city) filterBits.push(`in ${city}`);
    if (q) filterBits.push(`matching "${q}"`);
    const suffix = filterBits.length ? ` ${filterBits.join(" ")}` : "";
    statusEl.textContent = `${jobs.length} fresher ${jobs.length === 1 ? "job" : "jobs"}${suffix}`;

    if (jobs.length === 0) {
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    const fragment = document.createDocumentFragment();
    for (const job of jobs) {
      const card = document.createElement("li");
      card.className = "job-card";

      const top = document.createElement("div");
      top.className = "job-top";

      const title = document.createElement("h2");
      title.className = "job-title";
      title.textContent = job.title;

      const company = document.createElement("p");
      company.className = "job-company";
      company.textContent = job.company;

      top.append(title, company);

      const meta = document.createElement("ul");
      meta.className = "job-meta";
      meta.append(
        createBadge(job.city, true),
        createBadge(job.experience),
      );

      const footer = document.createElement("div");
      footer.className = "job-footer";

      const date = document.createElement("span");
      date.className = "job-date";
      date.textContent = job.posted_on ? `Posted ${job.posted_on}` : "Recent";

      const link = document.createElement("a");
      link.className = "job-link";
      link.href = job.url || "#";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "View role";

      footer.append(date, link);
      card.append(top, meta, footer);
      fragment.appendChild(card);
    }

    listEl.appendChild(fragment);
  }

  async function applyFilters() {
    const city = citySelect.value.trim();
    const q = searchInput.value.trim();
    try {
      const jobs = await fetchJobs(city, q);
      if (!city && !q) populateCities(jobs);
      renderJobs(jobs, city, q);
    } catch (err) {
      statusEl.textContent = "Could not load jobs right now.";
      listEl.replaceChildren();
      emptyEl.hidden = false;
    }
  }

  let debounceTimer = null;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(applyFilters, 180);
  });

  citySelect.addEventListener("change", applyFilters);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    applyFilters();
  });

  function clearFilters() {
    searchInput.value = "";
    citySelect.value = "";
    applyFilters();
    searchInput.focus();
  }

  resetBtn.addEventListener("click", clearFilters);
  emptyResetBtn.addEventListener("click", clearFilters);

  (async () => {
    const initialParams = new URLSearchParams(window.location.search);
    const initialQ = initialParams.get("q") || "";
    const initialCity = initialParams.get("city") || "";
    const allJobs = await fetchJobs("", "");
    populateCities(allJobs);
    if (initialQ) searchInput.value = initialQ;
    if (initialCity) citySelect.value = normalizeCity(initialCity);
    if (initialQ || initialCity) {
      await applyFilters();
    } else {
      renderJobs(allJobs, "", "");
    }
  })().catch(() => {
    statusEl.textContent = "Could not load jobs right now.";
  });
})();

