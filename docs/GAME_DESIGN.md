# Game design

**Fantasy:** start with a cheap mic and a day job; grow a show, a reputation and a network until the biggest host in the medium agrees to sit down with you.

**Core loop (one week):** plan 168 hours → book guests / prep → record (interview or solo) → publish or discard → advance week (audience, money, relationships, world and crises update) → respond to events.

**Pillars**
1. Every number has visible causes (factor breakdowns on bookings, ledger on money, segment appeal on audience).
2. Several viable routes to the Legend (reach, circle, fame, credibility) — no single dominant strategy, no ideology requirement.
3. Consequences persist: guests remember treatment, hidden history surfaces, crises escalate if ignored.
4. Deterministic and testable: same seed, same choices, same career.

**Screens:** Dashboard, Planner, Guests, Studio, Interview, Publish, Episodes, Audience, Reputation, Competitors, News, Finance, Sponsors, Equipment, Personal, Crises, Objective, Achievements, History, Saves, Settings, Help.

See GAME_RULES.md for numbers and the engine docs for each system.

## Play styles (1.2.0)
- **In-depth**: every screen and decision is the player's.
- **Quick**: five tabs (Home, Guests, Record, Episodes, The Legend). The player books, records and publishes with one tap each; `systems/autopilot.ts` runs the management chores each week with fixed, deterministic rules (no hidden information). The Legend interview is never auto-hosted. Switchable at any time; stored in `config.playStyle`.
