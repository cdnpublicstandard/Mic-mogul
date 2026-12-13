# World events and career events

**203 fictional career events** (tested ≥ 200, all ids unique):
- 55 personal-history templates (negative, positive and neutral, some tied to backgrounds),
- 92 world events (news cycles, markets, science, sport, culture, platform shifts),
- 56 player decisions (family, health, money, ethics, industry, opportunities).

Political events are written so no side is favoured. Effects go through `applyEffect`, which can change money, wellbeing, reputation, traits, fame, skills and audience. It can never touch victory rules.

## World simulation (Phase 6)
- **Ad-market cycle:** a slow random walk between 75% and 125% of normal ad rates, shown on the Finance screen. Simulated, not real data.
- **Copycats:** when one of your episodes goes viral, rivals pile onto its topics (saturation rises).
- **Poaching:** aggressive rival shows slightly bigger than yours occasionally poach a guest you booked for a later week.
- Event cash effects now appear on the weekly statement (`events` line), together with every other operating cash movement (see FINANCIAL_ENGINE.md).

## 2.0: topic heat (`systems/topics.ts`)
Every theme has popularity (public interest), saturation (how many shows already cover it) and momentum (recent change). These give a phase:

| Phase | Rule (simplified) | Effect |
|---|---|---|
| 🚨 Breaking | popularity ≥ 50, rising ≥ 0.8/wk, saturation < 45 | reach ×≈1.6–2.1, appeal +, sponsors notice |
| 🔥 Hot | popularity ≥ 58 | reach and appeal up; rivals pile in, raising saturation |
| Steady | otherwise | neutral |
| 🥱 Oversaturated | popularity ≥ 55 and saturation ≥ 62 | appeal and reach down; crowded attention |
| 🧊 Cold | popularity < 25 | low reach |

Heat feeds: segment appeal (`segmentAppeal`), cold reach and crowding (`applyEpisode`), virality at publish, guest demand and fees (`bookingFactors`, `expectedFee`), sponsor offer odds, pay and industry mix (`generateSponsorOffers`), and rival growth in categories with a hot story (`weeklyCompetitors`). Evergreen topics swing less. Test: a breaking topic gains >1.4× the listeners of the same episode on a saturated topic (`phase1.test.ts`).

## 2.0: living world (`systems/livingWorld.ts`, `content/storylines.ts`)
- **Economy:** an index in −1..1 with momentum and mean reversion; phases boom / steady / slowdown / recession. The ad market follows it, sponsor odds and pay follow it, and fictional business launches and failures change entrepreneurs' fame.
- **Election:** a fictional national election every 208 weeks (first between weeks 70 and 130). Primaries (40 weeks out) pick candidates from fictional politicians, one from each side of the economic axis plus the nearest to the centre. Support drifts, debates move it, and your interviews with a candidate move it (neutral interviews add name recognition, endorsing or promoting helps, challenging hurts), scaled by your reach. Results change fame and careers; politics themes heat up during the campaign.
- **Storylines:** 17 multi-stage fictional stories (layoff wave, AI breakthrough, corporate papers, championship season, energy breakthrough, rent squeeze, platform shake-up, friendship movement, trade standoff, farewell tour, comedy controversy, miracle supplement, space mission, token frenzy, reopened case, founder gold rush, exclusive-rights war). Triggered by the economy, the season or at random; stages heat topics, push saturation up week by week as rivals pile in, shift the economy and ad market, boost platforms, raise involved guests' fame, send them on promo tours or into retirement, and change rival trends. Some stages branch on the economy or on how much your show covered the story (e.g. the reopened case is overturned only if you covered it).
- **Chronicle:** a short memory of major events (`world.chronicle`) for later references and the career retrospective.
