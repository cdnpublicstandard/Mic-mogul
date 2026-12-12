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

## 2.0: personalities and lives (`content/personas.ts`, `systems/guestLife.ts`)
- **Personality** (deterministic per career seed and guest): intelligence, humour, ambition, honesty, credibility, emotional intelligence, ego, controversy tolerance, a media strategy (open, guarded, provocative, promotional), a negotiation style, a goal (fame, influence, money, legacy, cause, comeback), a current career, and up to three public claims. The profile reveals more as you research them or have them on.
- **Lives.** Each week one to three fictional guests have a life event: a breakout or a slide, an award, a new project (they are keen to promote it), a fictional controversy, a career change, entering politics, falling out or making up with someone in their circle, stepping away for a while, retiring, or starting their own podcast (which becomes a rival show). Events appear in the guest's "In the news" list and in the news feed.
- **Consequences.** A controversy costs you if you recently endorsed or promoted that guest, and helps if you challenged them. Away or retired guests cannot be booked. Guests in politics are warier. Guests with a booked date on your show, and the Legend's circle, are never sent away or retired.
- **Early support.** The first time a guest appears, their fame is recorded. Once they are 20+ fame bigger, they remember you had them on early (relationship boost, a milestone), and invitations get "You had them on before they were famous".
- Protected people (licensed real people and the Legend) never get personas or life events.

## 2.0: the booking market
- **Competing offers.** Well-known guests may also be weighing an offer from a bigger show (a visible factor naming the rival; larger penalty the bigger they are than you). Deterministic per guest and fortnight.
- **Pitches.** Guests and agents pitch themselves: someone promoting a project, a guest who remembers you had them on early, a rising name, someone who wants to tell their side, or an agent. Bigger, better-liked shows get more pitches (up to four open; each lasts about two weeks). Promotional, grateful, comeback and stand-in pitches waive the fee.
- **Cancellations** now give a reason (scheduling clash, illness, family emergency, double-booking, controversy). A cancellation or poaching inside the next two or three weeks offers up to two last-minute stand-ins for the same slot.
- Quick mode's autopilot and the test bots accept pitches that fill a gap, and answer feuds (bots by strategy; Quick mode offers a truce).
