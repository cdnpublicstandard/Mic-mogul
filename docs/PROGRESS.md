# Progress

_Last updated: 2026-12-12. Current phase: **Phase 8 complete (road to the Legend, legacy mode); Phase 9 next.**_

## Test results (actually executed on 2026-12-12, after Phase 8)
| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | clean |
| Production build | `npm run build` | succeeds; one JS chunk ~967 kB (Vite size warning) |
| Unit tests | `npm test` | **70 / 70 passed** (Vitest, ~2 s) |
| Browser tests | `npm run test:e2e` | **12 / 12 passed** (6 specs × desktop + Pixel 7 mobile, incl. axe scan, the example guest pack, and legacy mode after an imported winning save) |
| Batch balance | `npm run simulate -- 80 1040` | 80 bot careers, 308 s, results below |
| Political symmetry | `npx tsx scripts/lean-check.ts 40 <offset>` ×5 | 200 paired careers (same seed, only lean differs): left 89 wins, right 81; discordant pairs 35 vs 34 |

### Batch simulation after Phase 8 (80 careers, 308 s)
- Victory 45%, deadline 51.3%, bankruptcy 0%, crisis recovery 99.6%, Legend booked in 45% of careers, median peak ~530k.
- By difficulty: beginner 76.2% · normal 64.7% · professional 28.6% · expert 21.4% · legendary 14.3%.
- By strategy (n≈11): balanced 66.7%, credible 54.5%, networker 54.5%, leftLean 45.5%, sensational 41.7%, grinder 33.3%, rightLean 18.2%. The runner gives each strategy the same 11 seeds every time, so the lean gap repeats; the 200-seed paired test (below) is the real symmetry check.
- Up from 42.5% after Phase 6: the guest-spot invitation adds Legend rapport (bots accept or decline at random).

### Batch simulation after Phase 6 (80 careers, 320 s)
- Victory 42.5%, deadline 53.8%, bankruptcy 0%, crisis recovery 100%, median peak listeners ~532k.
- By difficulty: beginner 71.4% · normal 58.8% · professional 28.6% · expert 21.4% · legendary 14.3%.
- By strategy (n≈11): networker 63.6%, balanced 58.3%, credible 45.5%, leftLean 45.5%, sensational 33.3%, grinder 33.3%, rightLean 18.2%.
- The 27-point lean gap in this run prompted a dedicated paired test: 200 seeds, each played once left and once right with everything else identical. Left won 89, right 81 (44.5% vs 40.5%). Of the seeds where only one side won, 35 went left and 34 went right, so there is no sign of a systematic bias; the n≈11 gap is noise. Right-leaning careers reached higher average peak audiences in 3 of the 5 batches. Content checks over 200 seeds: the Legend's economic lean averages −0.04 (105 left, 95 right) and the Legend's circle −0.01.
- Overall wins fell from 50% (Phase 5) to 42.5%, mainly because rivals now poach bookings and the ad market can dip. Phase 10 will retune with a much larger run.

### Batch simulation after Phase 5 (80 careers)
- Victory 50%. By difficulty: beginner 81% · normal 82.4% · professional 35.7% · expert 28.6% · legendary 0% (legendary offset then lowered from +13 to +11).
- A 40-career A/B with business features switched off won 62.5% vs 72.5% with them, so the access threshold went from 72 to 74.

### Batch simulation after Phase 4 (80 careers)
- Victory 52.5%, deadline 45%, bankruptcy 0%, crisis recovery 99.3%.
- By difficulty: beginner 90.5% · normal 76.5% · professional 35.7% · expert 28.6% · legendary 7.1%.
- By strategy (n≈11): networker 81.8%, credible 72.7%, balanced 50%, rightLean 54.5%, leftLean 45.5%, sensational 41.7%, grinder 25%.

### Batch simulation after Phase 3 (80 careers, difficulty access offsets retuned to +7/+10/+13)
- Victory 53.8%, deadline 43.8%, bankruptcy 0%, median peak listeners ~571k.
- By difficulty: beginner 81% · normal 82.4% · professional 50% · expert 28.6% · legendary 7.1%.
- By strategy (n≈11 each): networker 81.8%, credible 72.7%, balanced 58.3%, rightLean 54.5%, leftLean 45.5%, sensational 33.3%, grinder 33.3%. The 9-point lean gap flipped direction versus Phase 2 (where both were 54.5%), so it looks like sample noise; a larger run is planned for Phase 10.
- Before retuning, the first Phase 3 run hit 62.5% overall with expert at 64%. Revelation and prep bonuses were reduced and the harder difficulties' access thresholds raised.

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

## Completed in Phase 3
- Prep packs (background dossier, opposition research, fact sheet, pre-interview call), up to 2 per booking, costing energy.
- Hidden guest stories that trigger a one-time revelation when the right question meets enough trust.
- Call-back action, clip-moment detection (clips beyond real moments count 30%), and a "read the room" cue.
- Save version 3.

## Completed in Phase 4
- Fictional outlets with mirrored leans; crisis phases with timing effects; coverage in the news feed.
- Episode-driven scandals (platforming backlash, factual errors, out-of-context clips).
- On-air corrections; defamation suits (yours and against you) with weekly fees, settlement and verdicts; sponsor ultimatums.
- Save version 4.

## Completed in Phase 5
- Company screen: staff (7 roles, morale, raises, firing), co-host, cross-promotion, joining or founding a network, merch tiers, live tours.
- Production quality now updates every week (it previously only updated when equipment changed), so technical skill growth counts.
- Base access threshold raised from 72 to 74; legendary offset set to +11.
- Save version 5.

## Completed in Phase 6
- Career events: 203 (55 personal-history templates, 92 world events, 56 decisions), all unique ids, checked by a unit test.
- Ad market cycle (a slow random walk between 75% and 125% of normal ad rates), shown on the Finance screen.
- Rival shows poach your future bookings when they are slightly bigger and aggressive; copycat shows crowd a theme after you have a viral episode.
- Every operating cash movement (events, business, crises, lawsuits, sponsors) now goes through one ledger, so the weekly statement always adds up; a unit test checks it.
- `scripts/lean-check.ts`: paired political-symmetry check.

## Completed in Phase 7
- Custom guest packs: a local JSON file chosen on the New career screen adds up to 100 fictional guests, validated field by field, deterministic, stored in the save (save version 6). Example in `examples/custom-guests.pack.json`; format in `CONTENT_PACKS.md`.
- Licensed-data registry: `DATA_SOURCE_RECORDS` (empty) plus `realPersonBlocked()`; a real person in a pack loads only with the build flag, an approved source and a granted license. None exist, so real people are always skipped in this build.
- Protected people (the Legend and any real person): no feuds, endorsements, criticism, invented stories, scandals, poaching or co-host offers. Tested over a 300-week career.
- Settings shows loaded packs and the number of approved data sources (none).
- One side effect: the Legend no longer has a hidden "revelation" story, so the final interview can't trigger one. A 3-career spot check showed slightly lower peak audiences after winning (e.g. 352k → 338k) and identical win/cash results.
- No real-world data was added. Live-world and historical modes stay disabled until the owner approves a licensed source.

## Completed in Phase 8
- The road to the Legend: being noticed, an optional guest spot on the Legend's show, booking, interview, shown as a 4-step track on the Objective screen.
- Legacy mode after victory: keep playing with no deadline, 8 legacy goals (including a return visit from the Legend), retire at any time, legacy score on the victory screen. Later setbacks retire you as a winner.
- Save version 7 with migration from 6 (tested).

## Partial
- Influence engine: tracked and shown, few mechanics depend on it yet.
- Accessibility: axe passes on serious/critical except colour contrast, which is excluded and not yet audited.

## Outstanding (by phase)
- Real-world data itself: none; needs a licensed source and owner approval (hooks are in place).
- Phase 9–10: polish, code-splitting, i18n, 10,000-career balancing, deployment (needs approval).
- Optional cloud saves (Supabase) — not started; not required for local play.

## Blockers
- None. Code is on GitHub at cdnpublicstandard/Mic-mogul (main).

## Next actions
1. Phase 9: polish, code-splitting, colour-contrast audit, accessibility.
2. Phase 10: 1,000+ career batch and retune the strategy spread.
