# Progress

_Last updated: 2026-12-11. Current phase: **Phase 2 complete (relationships and politics); Phase 3 next.**_

## Test results (actually executed on 2026-12-11)
| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | clean |
| Production build | `npm run build` | succeeds; one JS chunk ~967 kB (Vite size warning) |
| Unit tests | `npm test` | **40 / 40 passed** (Vitest, ~2 s) |
| Browser tests | `npm run test:e2e` | **8 / 8 passed** (4 specs × desktop + Pixel 7 mobile, incl. axe scan; guest-invite spec fixed for unaffordable fees and re-run) |
| Batch balance | `npm run simulate -- 80 1040` | 80 bot careers, 267 s, results below |

### Batch simulation after Phase 2 (80 careers, 264 s)
- Victory 50%, deadline 45%, bankruptcy 0%, crisis recovery 100%.
- By difficulty: beginner 76.2% · normal 76.5% · professional 50% · expert 21.4% · legendary 7.1%.
- By strategy (n≈11 each): networker 72.7%, balanced 58.3%, leftLean 54.5%, rightLean 54.5%, sensational 41.7%, credible 36.4%, grinder 33.3%.

### Batch simulation at Phase 1 (80 careers, max 20 in-game years)
- Victory 51.3%, losses 48.8% (deadline 46.3%, bankruptcy 0%), median win week 862, median peak listeners ~339k, crisis recovery 99.4%.
- By difficulty: beginner 81% · normal 70.6% · professional 50% · expert 28.6% · legendary 7.1%.
- By strategy (n≈11 each, noisy): credible/networker/rightLean 63.6%, balanced/sensational 50%, leftLean 36.4%, grinder 33.3%. The left/right gap is within noise at this sample size and needs a larger run (see KNOWN_ISSUES).
- The 10,000-career target from the spec has **not** been run yet.

## Completed
- Deterministic engine: seeded RNG in state, pure `apply()`, versioned saves with migrations and validation, import/export, 3 localStorage slots + autosave.
- New career wizard: name, show, 22 categories, 11 formats, 20 backgrounds, 5 difficulties, starting city/politics, randomised personal history (hidden until discovered).
- Weekly loop: 168-hour time planner, burnout, skills with diminishing returns, day job, research bank, networking.
- Guests: 500 fictional guests (23 archetypes) with personality, politics, fees, agents, dealbreakers, relationship graph; booking with factor breakdown, counter-offers, anti-spam, referrals, memory of past treatment.
- Interviews: round-based with question categories, trust meter, walkouts, free-text question classifier, solo episodes, publish/discard, episode metrics.
- Audience: 20 segments with per-segment appeal, growth, churn, fatigue, trust; analytics screens with charts.
- Reputation (13 groups), 10 public traits, fame, influence, 13-axis politics with symmetric scoring.
- Finance: ledger, sponsors (56), equipment (52), 7 studio levels, credit and debt, insolvency, valuation.
- Competitors: 100 fictional shows incl. the Legend's show, rankings and category charts.
- Crises: personal-history discovery, 7 response options, escalation; world events (50) and decisions (21); news feed and tips.
- Endgame: access score (9 weighted parts), gates, 4 paths, negotiated terms, cancellations and reschedules, final interview evaluation, cooldown after failure. Victory and loss screens.
- 31 achievements; 22 UI screens; dark/light theme; keyboard shortcut Alt+N; mobile layout.

## Completed in Phase 2
- Guest-to-guest feuds and alliances (seeded, public or private) that change booking odds for 12 weeks after an appearance.
- Right-of-reply requests from rivals; bridge-building when both sides are hosted fairly; new public feuds in the news.
- Public praise and criticism from guests, rippling to their allies.
- Symmetric hot-button stance moments, viewpoint diversity score, tone whiplash.
- Save version 2 with migration from version 1 (tested).

## Partial
- Career events: ~106 of the 200 requested (35 history templates, 50 world events, 21 decisions).
- Influence engine: tracked and shown, few mechanics depend on it yet.
- Accessibility: axe passes on serious/critical except colour contrast, which is excluded and not yet audited.

## Outstanding (by phase)
- Phase 3: advanced interviews (prep packs, live follow-ups, clip moments).
- Phase 4: richer scandals (press cycles, lawsuits, sponsor fallout chains).
- Phase 5: business (employees, co-hosts, partnerships, network/company acquisition, live tours, merch).
- Phase 6: world sim (platform policy shifts, election cycles, market downturns).
- Phase 7: real data — not started; needs licensed sources and owner approval.
- Phase 8: endgame expansion (multi-part Legend arc, post-victory sandbox).
- Phase 9–10: polish, code-splitting, i18n, 10,000-career balancing, deployment (needs approval).
- Optional cloud saves (Supabase) — not started; not required for local play.

## Blockers
- GitHub repo not reachable yet (the Claude GitHub App needs access to it); code is committed locally and backed up in project files.

## Next actions
1. Push to the repo the owner chooses.
2. Run a 1,000+ career batch and tune the strategy spread.
3. Fill the career-event library to 200+.
4. Phase 3: advanced interviews (prep packs, live follow-ups, clip moments).
