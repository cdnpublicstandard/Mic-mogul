# Business empire, life and industry events (2.0 Phase 10)

All companies, charities, awards and figures here are fictional gameplay values, not real business,
tax or financial data.

## Career stages (spec §25)

| Stage | Listeners | Opens |
|---|---|---|
| 🌱 Unknown creator | 0 | The basics |
| 📈 Emerging creator | 1,000 | Conferences, simulate a month at a time, delegation |
| 🎧 Established creator | 10,000 | Video and research ventures, charity events, two-guest panels, simulate a quarter |
| 📡 Major broadcaster | 100,000 | Live debates, award nominations, events / publishing / ad-sales ventures, investors |
| 🏢 Media powerhouse | 500,000 | International studio, documentary unit, offers from big media companies |
| 👑 Industry leader | 2,000,000 | Everything |

The stage is the highest reached; a shrinking show keeps it. Stages are never victory requirements.
Code: `src/engine/systems/stages.ts`. A stage-up shows a one-time celebration (`career.celebrate`, cleared by `ackStage`).

## Ventures (spec §21)

Seven ventures (`src/engine/content/ventures.ts`), each with a buy-in, weekly cost, revenue from
listeners and a flat amount, business hours needed, a weekly risk of a bad stretch, and one effect:

- 🔬 Research department: prep builds faster, fact-checks 40% cheaper.
- 🎬 Video production: a little extra growth and reach.
- 🎟️ Live events: loyal fans and slow fame.
- 📚 Publishing imprint: small credibility and journalist reputation each month.
- 💼 Ad sales house: own advertising income +8% (scaled by health and level).
- 🌍 International studio: new listeners from abroad.
- 🎞️ Documentary unit: a film every 16 weeks, hit or flop.

Health (0–100) drifts with the ratio of business hours (plus producers) to hours needed, business
skill and random shocks. Levels 2 and 3 scale revenue, costs and effects (×1.8, ×2.8) and need
health 50+. Selling pays for recent profit plus part of what was invested, scaled by health.

## Late-game money (spec §21, §23)

- **Tax** on weekly show profit (day job and living costs excluded): 0% to $1,500, 20% to $10,000, 32% to $100,000, 42% above (simulated rates, not real tax law).
- **Advisers and admin:** cash above $1M costs 0.12% a week of the excess (about 6% a year), shown as its own ledger line.
- **Ventures past 500,000 listeners:** each extra listener adds only 35% as much venture revenue.
- **Lifestyle creep:** living costs drift toward base + 0.05% of personal wealth per week.
- **Investors** (major broadcaster and up): sell 10% or 20% of after-tax profit for 85% of the
  company's valuation × share; at most 49%; buy back at 115%.
- **Refinancing:** once a year, 2% fee, only if the offered rate is at least half a point better.

## Life storylines (spec §22)

Nine arcs in `src/engine/systems/lifeStories.ts` (relationship strain and reconciliation, health,
evening classes, a friend's wedding and launch, a family emergency, reinventing the show, mentoring).
Each arc is a chain of decisions (`life:<arc>:<stage>`); choices are stored and later arcs check
earlier outcomes, so the past matters and recovery is possible.

## Industry events (spec §24)

Conferences (stage 1), charity fundraisers and two-guest panels/debates (stage 2), awards (stage 3)
and exclusive media-company deals (stage 4) arrive as decisions, may happen weeks later, and
resolve with consequences. Debates only pair **fictional, unprotected** guests with opposite views;
the live version (stage 3+) adds an audience that amplifies everything. Charity money is simulated.

## Panels and debates (spec §17)

From stage 2 the player can add a second guest (someone who has been on the show or trusts you)
to an ordinary booking for 60% of their fee. In the interview: tap a guest to address them,
**Let them clash** (gripping, clip-worthy, strains both guests) or **Moderate** (trust and
credibility). Uneven airtime costs credibility and upsets the ignored guest; repeated clashes with no
moderation raise controversy. The final interview is always one on one.

## Delegation and multi-week play (spec §25)

In-depth players can hand four chores to staff from Settings (from stage 1): routine episodes
(one ordinary booked guest a week, never the final interview or a panel), social media, sponsor
offers and team upkeep. **⏩ 4 wks / 13 wks** simulates a month (stage 1) or a quarter (stage 2) and
stops early for a decision, crisis, lawsuit, bidding war, event invitation, stage-up, a big or
undelegated booking, low cash, low energy or an undelegated sponsor offer (`systems/timeskip.ts`).
Quick mode keeps its full autopilot, which now also runs ventures cautiously.
