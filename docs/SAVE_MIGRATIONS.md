# Save migrations

Every save carries `saveVersion`. On load, `migrate()` in `src/engine/save.ts` runs each step in `MIGRATIONS` from the save's version up to `SAVE_VERSION` (currently **19**), one version at a time. A save from a newer game version is refused with a message instead of being damaged. After migrating, `validateState()` checks the required fields before the game uses it.

Rules for anyone changing `GameState` (also in `CLAUDE.md`):
1. Bump `SAVE_VERSION` in `src/engine/types.ts`.
2. Add a step keyed by the **old** version that fills in the new fields with neutral values (never with random content that would change an old career's history).
3. Add a unit test that loads a save of the previous version and checks the new fields, and that determinism still holds afterwards.

## Version history

| From → to | Release | What the step does |
|---|---|---|
| 1 → 2 | 1.x Phase 2 | Generates guest feuds and alliances from the save's own seed; adds an empty endorsements list. |
| 2 → 3 | 1.x Phase 3 | Nothing to fill (interview prep fields are optional). |
| 3 → 4 | 1.x Phase 4 | Empty lawsuits list. |
| 4 → 5 | 1.x Phase 5 | Empty business (staff, co-hosts, partnerships). |
| 5 → 6 | 1.x Phase 7 | Empty content-pack list. |
| 6 → 7 | 1.x Phase 8 | Legend arc state; post-victory mode off. |
| 7 → 8 | 1.1 | Nothing to fill (interview flavour fields are optional). |
| 8 → 9 | 1.2 | Play style set to In-depth for older careers. |
| 9 → 10 | 2.0 Phase 1 | Living world (from the save's seed) and an empty held-recordings list. Bookings made before 2.0 keep no contract terms. |
| 10 → 11 | 2.0 Phase 2 | Every existing guest gets a fictional personality (claims, goals, history), seeded from the save. |
| 11 → 12 | 2.0 Phase 3 | Empty booking market (pitches, rival exclusives, rival moves). |
| 12 → 13 | 2.0 Phase 4 | Audience blocs at neutral standing, no influence, no campaigns. |
| 13 → 14 | 2.0 Phase 5 | Empty newsroom; world mode set to Simulated (no network use until the player chooses Live). |
| 14 → 15 | 2.0 Phase 7 | Studio level becomes the matching property listing; owned gear gets condition 85; no perks. |
| 15 → 16 | 2.0 Phase 8 | No bidding wars, no poaching attempt. |
| 16 → 17 | 2.0 Phase 9 | Social media with followers at 30% of current listeners. |
| 17 → 18 | 2.0 Phase 10 | Career stage computed from current listeners (no celebration replayed), no ventures, empty life and events. |
| 18 → 19 | 2.0 Phase 11 | Empty road-to-the-Legend record (the twelve steps are worked out from the career itself). |

Phases 12 and 13 did not change the save shape.

## What players see
- Older saves load without a prompt. Nothing already earned is lost: money, listeners, relationships, episodes and achievements are copied unchanged.
- New systems start empty or neutral and fill in as the career continues.
- Exported save files use the same format and the same migration path.
- Cloud saves (on hold, see `docs/ACCOUNTS.md`) store the same JSON and would migrate the same way.

## Tests
`src/engine/phase13.test.ts` takes a current career, labels it with every older version from 1 to 18 in turn, migrates it and checks it validates. Focused tests check what individual steps fill in (versions 6, 8, 9, 10, 13, 16 and 18 in `legacy`, `quick`, `phase1`, `phase2`, `phase5`, `phase9` and `phase11` tests), and `engine.test.ts` checks that a save from a newer version is refused. See `docs/PROGRESS.md` for the latest executed results.

## Version 21 (2.3.0)
The game now stores counter-offers it makes (`pendingCounters`), so each can be accepted once, in the week it was made, on its own terms. Migration 20 → 21 adds an empty list. Saves are also checked more strictly on load (config, player, show, audience, finances, guest ids, bookings, status) before and after migration, so a damaged file is refused with a reason.

Quick Run keeps its own saved run (not part of `GameState`). Its format went from v1 to v2: `restoreRun` upgrades a v1 run, including one in the middle of an interview, and refuses a damaged one with a message instead of crashing.

## Version 20 (2.1.0)
Interview turns gained optional `reply`, `read` and `speaker` text, and guests an optional `realKey`. Old saves need no conversion (migration 19 → 20 is a no-op).

## Quick Run v3 (game 2.4.0)
Separate from `GameState` (own key `mic-mogul/quickrun/current`). v2 → v3 adds `event` (null), `target` ('broadcast'), `cash` (300), `gear` ([]), `spots` (0), `lastSpot` (-9); an open interview gets `boldAt = -1` so no bold question appears mid-way. Phase `'event'` is new and validated. Stats (`mic-mogul/quickrun/stats`) gain `stars`, `bestScore`, `bestDaily` and a `score` on daily entries; missing values read as 0. `SAVE_VERSION` (career saves) is unchanged.
