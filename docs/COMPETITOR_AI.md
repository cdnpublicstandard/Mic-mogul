# Competitor AI
100 fictional shows, including the Legend's. Each has a strategy (big guests, quality, controversy, niche, volume, network), a category, quality, cash, staff and aggression.
- Growth is logistic toward a cap of up to 9M (the Legend's show stays at 9–14M). The weekly trend is clamped to ±2% and mean-reverts.
- Shows book guests, invest in quality, hire staff, suffer fictional scandals, go on hiatus, retire, go defunct, pivot category, and are replaced by new launches.
- **Reacting to you:** close rivals in your category ramp up marketing when you catch up. Aggressive, slightly bigger rivals can poach a guest you booked for later. Your viral topics attract copycats.
- Players below the smallest tracked show get a long-tail rank estimate.
- Cross-promotion deals and network signings (Phase 5) let you work with them instead.

## 2.0: rivals as businesses and the booking market (`systems/market.ts`)
- **Attitude.** Each rival has a `rivalry` score (−100 ally … +100 bitter rival). Shows of similar size in your category grow more hostile each week, faster if aggressive. Poaching your guest adds to it; a cross-promotion lowers it.
- **Feuds.** A bitter rival may call you out. You can fire back (this week's episode gets more viral reach and controversy; industry standing and professionalism drop; the rivalry deepens), offer a truce (industry standing up; the rival may become an ally), or ignore it (a little more professional). Unanswered feuds fade after two weeks.
- **Allies** occasionally give you a shout-out that brings listeners.
- **Attention competition.** Big rivals announce a major episode on a (usually hot) topic for next week. Publishing on the same topic that week costs 20% of the episode's viral reach and some engagement. The Record screen warns you.
- **Exclusives.** Big-guest shows sometimes sign a well-known guest exclusively for 6–12 weeks; they cannot be booked by you until it ends.
- **Promo tours.** Guests promoting a project do the rounds on rival shows. After two or more rival appearances in a month they are easier to book but less novel (viral ×0.85, or ×0.7 after three).
- **Guest-run shows** (from guests who start podcasts) are ordinary rivals; their host is warier of appearing on your show.
