# Data sources
No real-world statistics, charts or listener numbers are used or shown; all game figures are invented. The one real-data feature is **Live news mode** (headlines only, see NEWS_ENGINE.md), whose source the owner approved below.

## Registry
Any future real data must be listed in two places before it can load:
1. this file, with source, license, terms, refresh method and the owner's approval, and
2. `DATA_SOURCE_RECORDS` in `src/engine/licensing.ts`, with `status: 'approved'`, `approvedBy` (the owner's name) and `approvedOn`.

Content packs that reference a `sourceId` not in the registry cannot load real people. No scraping or paywall bypass, and no fabricated figures presented as real. Runtime fetching is limited to news sources whose record here is approved.

| id | name | license | terms | approved by | approved on | status |
|---|---|---|---|---|---|---|
| gdelt | The GDELT Project (DOC 2.0 API): headlines, outlet, link, counts | "Unlimited and unrestricted use for any academic, commercial, or governmental use of any kind without fee"; citation and link required | https://www.gdeltproject.org/about.html (checked 2026-12-12) | Brendan (owner) | 2026-12-12 | **approved** |
