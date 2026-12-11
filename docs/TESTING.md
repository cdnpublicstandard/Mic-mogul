# Testing
- `npm test` — Vitest unit tests in `src/engine/engine.test.ts` (content counts, determinism, saves, ledger exactness, credit cap, bankruptcy, booking rules, relationship memory, walkouts, classifier, audience bounds, competitor bounds, political symmetry, crises, victory/failure).
- `npm run test:e2e` — Playwright (`tests/e2e/career.spec.ts`): solo record→publish→advance→reload, guest invite, all nav screens render, axe accessibility scan; desktop + mobile.
- `npm run simulate -- <n> <maxWeeks> <out.json>` — batch bot careers for balance.
Record real results in PROGRESS.md; never mark untested work as passing.
