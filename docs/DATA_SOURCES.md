# Data sources
**None.** All data is invented. No real-world statistics, charts or listener numbers are used or shown.

## Registry
Any future real data must be listed in two places before it can load:
1. this file, with source, license, terms, refresh method and the owner's approval, and
2. `DATA_SOURCE_RECORDS` in `src/engine/licensing.ts`, with `status: 'approved'`, `approvedBy` (the owner's name) and `approvedOn`.

Content packs that reference a `sourceId` not in the registry cannot load real people. No scraping or paywall bypass, no fetched data at runtime, and no fabricated figures presented as real.

| id | name | license | terms | approved by | approved on | status |
|---|---|---|---|---|---|---|
| _(none)_ | | | | | | |
