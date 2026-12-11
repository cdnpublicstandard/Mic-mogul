# Relationship engine

## Player ↔ guest
`state.relationships[guestId]` holds trust, respect, friendship (−100..100) and up to 12 memories (good interview, walkout, shelved recording, mocked on air...). Trust drives future bookings and circle referrals toward the Legend. A guest's connections hear about how they were treated.

## Guest ↔ guest ties (Phase 2) — `systems/social.ts`
- `state.ties`: alliances and feuds between fictional guests, generated from the seed on its own RNG stream (~740 alliances, ~85 feuds per world). Some are public (shown on the guest profile), others private (they still affect booking, shown only as vague reasons).
- **Booking effects** for 12 weeks after an appearance:
  - hosted their rival → penalty, unless the guest loves a debate (then they want to answer);
  - hosted their ally and the ally was happy → bonus; ally was unhappy → penalty.
- **Right of reply:** a controversial episode can prompt a public rival to ask for airtime. Offer (fairness up, +22 booking bonus for 8 weeks), mock (fame up, fairness and their allies' trust down), or ignore.
- **Bridge-building:** hosting both sides of a feud with good satisfaction raises fairness and can cool the feud.
- **Endorsements:** very happy guests may praise the show publicly (fame, small listener lift, their allies warm to you); walkouts or very unhappy guests criticise it (guest reputation and allies' trust drop).
- New public feuds appear in the news over time.
