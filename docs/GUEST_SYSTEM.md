# Guest system
- 499 generated guests from 23 archetypes + the Legend = 500 (`content/guests.ts`), seeded so every new game has the same roster for a seed.
- Each guest: fame, category, personality (ego, candour, volatility, warmth), 13-axis politics, fee, agent, dealbreakers, connections; 10 are flagged as the Legend's circle.
- Booking (`systems/booking.ts`): factors include your reach vs their fame, category fit, reputation, politics distance, fee, mutual connections, past treatment, agent, anti-spam. The UI shows the visible factors qualitatively; hidden ones stay hidden.
- Outcomes: accept, counter (fee/terms), decline; bookings land in a future week and can fall through.

## 2.0: contracts (`systems/contracts.ts`)
Every accepted booking carries negotiated terms, generated from the guest's profile and the topics agreed:
- **Off-limits topics** (their sensitive topics you did not agree to discuss). Switching to one mid-interview is a breach.
- **Length** (famous guests give 5–6 questions). "Keep going" past it is fine if they are happy (satisfaction ≥ 72); otherwise it is a breach.
- **Edit rights:** *no cuts* (no tight edit, nothing removed) or *edit approval* (no sensational headline).
- **Publication dates:** an embargo (do not publish before their launch) and/or a deadline. Embargoed recordings are held automatically at week end; held recordings can be published later or released early (breach). A held recording past its deadline is a breach; after 8 weeks it is shelved.
- **Plug:** mention their project ("📌 Mention…"). Promoting it also counts, but promoting changes your framing.
- **Exclusive** (you can ask; harder yes): rivals cannot book them until the agreed week; the episode gets a buzz bonus.
- **Location:** remote (worse sound, a little less trust) or at their place if you offered (travel cost, energy, more trust).
- **Fee:** what they expect, higher when their field is in the news.

You can sweeten an invitation with edit approval, travel or (negatively) an exclusive request. Breaches cost guest trust, respect and friendship; their agent and friends hear about it; guest and industry reputation, reliability and commercial reliability fall; well-known guests may sue over edit, date or topic breaches. Quick mode and bots follow the terms automatically (`compliantOptions`, auto-hold, auto-plug); an In-depth player sees a warning before publishing in breach.
