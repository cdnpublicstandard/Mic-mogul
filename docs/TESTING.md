# Testing
- `npm test`: Vitest unit tests in `src/engine/*.test.ts` (engine, social, prep, press, business, packs, legacy): content counts, determinism, saves and migrations, ledger exactness, credit cap, bankruptcy, booking rules, relationship memory, walkouts, classifier, audience and competitor bounds, political symmetry, crises, victory and failure, content-pack validation and licensing gate, protected-person rules, Legend arc, legacy mode.
- `npm run test:e2e`: Playwright, desktop and Pixel 7 mobile.
  - `tests/e2e/career.spec.ts`: solo record, publish, advance, reload; guest invite; every screen renders; dashboard axe scan; loading the example guest pack; legacy mode from an imported winning save.
  - `tests/e2e/contrast.spec.ts`: axe WCAG 2 A/AA (colour contrast included) on all 21 screens in dark and light themes.
- Balance: `npm run simulate`, `scripts/sim-shards.sh` + `scripts/merge-sims.ts` for large batches, `npm run lean-check` for the paired political-symmetry test.
Record real results in PROGRESS.md; never mark untested work as passing.
