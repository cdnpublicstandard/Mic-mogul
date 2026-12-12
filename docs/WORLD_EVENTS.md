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
