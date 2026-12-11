# Guest system
- 499 generated guests from 23 archetypes + the Legend = 500 (`content/guests.ts`), seeded so every new game has the same roster for a seed.
- Each guest: fame, category, personality (ego, candour, volatility, warmth), 13-axis politics, fee, agent, dealbreakers, connections; 10 are flagged as the Legend's circle.
- Booking (`systems/booking.ts`): factors include your reach vs their fame, category fit, reputation, politics distance, fee, mutual connections, past treatment, agent, anti-spam. The UI shows the visible factors qualitatively; hidden ones stay hidden.
- Outcomes: accept, counter (fee/terms), decline; bookings land in a future week and can fall through.
