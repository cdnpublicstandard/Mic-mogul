# CLAUDE.md — working rules for Mic Mogul

## Architecture rules
- `src/engine/**` is pure TypeScript: no React, DOM, `Date.now()` or `Math.random()`. All randomness goes through `Rng` (`src/engine/rng.ts`) whose state lives in `state.rngState`. Same seed + same actions = same game. A unit test enforces determinism.
- State is a single JSON-serializable `GameState`. Change it only through `apply(state, action)` / `applyMut` in `engine.ts`. UI never mutates state.
- Bump `SAVE_VERSION` in `types.ts` and add a migration in `save.ts` whenever the shape of `GameState` changes.
- Weekly order of systems lives in `advanceWeekMut` (engine.ts). Changing order changes balance; re-run the batch sim.
- Content lives in `src/engine/content/`. All characters, shows and events are fictional.

## Content and legal rules (permanent)
- Real people (including Joe Rogan) and real podcasts only through `licensing.ts`, and only when a license record is `granted` **and** `VITE_ENABLE_LICENSED_REAL_PERSON_CONTENT=true`. Default is the fictional stand-in.
- Never generate scandals, allegations or negative history for real people or real shows. Never imply endorsement. No voice cloning.
- Never fabricate real-world statistics. Real data needs a documented, licensed source in `docs/DATA_SOURCES.md`.
- No paid services, payment processing, public deployment, or external publishing/communication without explicit approval from the owner.
- AI features (none yet) may write flavour text only. They must never change money, stats, victory rules or simulation results.
- Victory must never depend on a political ideology. Political scoring is symmetric; a test checks this.

## Process rules
- Never report a test as passing unless it ran and passed. Record real results in `docs/PROGRESS.md`.
- Never ship a placeholder in place of a working feature; mark unfinished work in `docs/KNOWN_ISSUES.md`.
- After balance changes run `npm run simulate -- 80 1040 reports/sim.json` and update PROGRESS.md.
- Before committing: `npm run build && npm test` (and `npm run test:e2e` for UI changes).
