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

## How guests decide (2.0 Phase 6)
Every booking factor is tagged with what it is about: money, your audience size, your reputation, relationships, the topics, fit with their values, avoiding risk, or their schedule. Each fictional guest weighs these groups differently, from their persona (`systems/guestDecision.ts`):
- Goal: fame-seekers weigh audience size, money-motivated guests weigh the fee, legacy-minded guests weigh reputation, cause-driven guests weigh topics and values, comeback guests welcome exposure and worry less about risk.
- Negotiation style: fee-aware and tough negotiators weigh money more; relationship-driven guests weigh relationships.
- Ego raises reputation's weight; tolerance for controversy lowers the weight of risk.
Weights stay between 0.5 and 1.8 and never depend on politics. Real, licensed and Legend guests use neutral weights (no invented preferences). The guest profile shows what they care about most and least once you know them well enough.

Paying above the asking fee helps only a little (at most about +6 before weighting), so the highest bid does not win on its own. The Legend has no fee factor at all: access depends on reach, interviewing, reputation, credibility, the Legend's circle, fame, guest satisfaction, conduct and rapport, never cash.


## Bidding wars (2.0 Phase 8)
Code: `systems/bidding.ts`; UI `ui/components/bidding.tsx` (Dashboard and Guests).

When you invite a well-known fictional guest (fame 45+) who is interested (score ≥ 0) and a bigger rival is courting them that fortnight, the invitation opens a **bidding war** instead of an instant answer. Real and licensed people, the Legend and the Legend's circle never enter one.

- **Offers.** Yours is your fee, topics, date and concessions (travel, edit approval, exclusive). A rival's is a fee, plus maybe an exclusive, travel and promotion across its network, set by its strategy and cash.
- **How the guest decides.** The same factors and the same personal weights as an ordinary invitation (`guestDecision.ts`). For a rival, that means its audience, its standing with guests (from its quality), how well its politics fit the guest (symmetric), its studio, its host's private contacts with the guest (hidden), the guest's own subject, the fee and its extras. Fees use one shared curve: below the ask hurts a lot, above it adds at most +6. The best score at the deadline wins, if it clears the usual bar of 8. Otherwise the guest turns everyone down. Each side has a small fixed random element per war.
- **During the war (1–2 weeks).** A rival that is behind may raise twice (fee +20–45%, maybe an exclusive, travel or promotion) if it can afford it. It withdraws if it is hopelessly behind or out of money. If you are behind, the guest's team asks for a better fee (money-minded guests) or better terms. You can raise your fee, offer travel or edit approval, or withdraw. Fees on the table are held back from available cash.
- **What you learn (intel 0–3)** comes from networking, negotiation, a booker, the booking agency and analytics:
  - 0: only that "another podcast" is in.
  - 1: which show it is, and its extras.
  - 2: whether you are currently ahead.
  - 3: their approximate fee.
- **Outcomes.** If you win, the guest is booked with your terms and remembers you chose them. If you lose, the rival records them (and may sign them exclusively for 8 weeks), and its rivalry with you grows.
