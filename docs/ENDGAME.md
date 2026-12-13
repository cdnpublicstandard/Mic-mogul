# Endgame — the Legend interview

The only career victory: a Legend interview that is **booked, recorded, completed and published** and meets the success bar. Being #1, rich, or a guest on the Legend's show does not win.

## Access score (0–100) — `systems/endgame.ts`
| Part | Weight |
|---|---|
| Audience reach (log of listeners) | 0.17 |
| Recent interview quality | 0.15 |
| Relationships with the Legend's circle (10 guests) + referrals | 0.15 |
| Cultural relevance (fame) | 0.13 |
| Reputation (guests, industry, public) | 0.10 |
| Credibility | 0.10 |
| Recent guest satisfaction | 0.08 |
| Professional conduct | 0.06 |
| Direct rapport with the Legend | 0.06 |

## Gates (all required)
Score ≥ 74 + difficulty offset (beginner −6, normal 0, professional +7, expert +10, legendary +11) · ≥250,000 listeners · no active crisis · not in cooldown · ≥5 recording hours/week · at least one path.

## Paths (any one)
Top-25 show · a referral from the Legend's circle · fame 75+ · credibility 80+ with 10+ strong guest episodes.

## After a yes
Negotiate location, length, topics and editorial terms. Each week before recording the booking can be cancelled or rescheduled (risk rises with scandals, cancellation risk and weak rapport). The final episode must reach guest satisfaction ≥75 and quality ≥79 (raised on harder difficulties; career targets have their own bars). The final guest has heard every question before, so each move earns 62% of what it would in an ordinary interview (`LEGEND_PRESSURE`). A failed attempt costs reputation and 20 trust, starts a 39-week wait, and raises the access bar for the next approach by 4 points per miss (up to 12); the player can recover and try again. (2.0 Phase 13: before, every bot that booked the final interview won it on the first try; now about half of first attempts miss.)

## Career Expansion v3 — two levels, ten ultimate interviews (`content/careerTargets.ts`)
A new career picks a **level** (Beginner, $5,000 start; Expert, $500 start; both scaled by background) and one of five **ultimate interview targets** for that level. The target replaces the Legend for that career: the same access score, road, booking and final-episode rules apply, with the target's own numbers. Careers started before v3 (and the bots' classic runs) keep the original Legend path above.

All ten targets are **fictional gameplay profiles**. The owner's list of the real people they stand in for is held privately, outside this public repository, and no real name, likeness or biography appears in playable content. Real-person versions would need a granted license record (see LICENSING.md); none exist.

| Level | Target | Access threshold | Listeners | Relevant episodes | Credibility | Skill | Referrals | Final sat/quality | Score focus | Lead weeks |
|---|---|---|---|---|---|---|---|---|---|---|
| beginner | Mira Sterling — The Venture Builder | 57 | 15,000 | 4 | 48 | businessManagement 25 | 0 | 58/58 | credibility | 2–4 |
| beginner | Mateo Solís — The Culinary Icon | 57 | 20,000 | 4 | 46 | storytelling 25 | 0 | 60/58 | satisfaction | 2–5 |
| beginner | Dr. Leila Haddad — The Cosmic Guide | 59 | 12,000 | 5 | 59 | factChecking 28 | 0 | 59/61 | credibility | 2–4 |
| beginner | Jun Park — The Action Sports Pioneer | 58 | 22,000 | 4 | 47 | networking 26 | 1 | 59/58 | circle | 2–5 |
| beginner | Rex Calloway — The Broadcast Titan | 64 | 75,000 | 6 | 55 | interviewing 30 | 1 | 62/63 | reach | 3–6 |
| expert | Celia Rourke — The Improvisation Legend | 70 | 65,000 | 8 | 68 | humour 47 | 2 | 73/70 | satisfaction | 2–4 |
| expert | Darius Okafor — The Court Legend | 72 | 220,000 | 9 | 70 | interviewing 50 | 2 | 73/73 | reach | 4–8 |
| expert | MOSAIC — The Invisible Artist | 73 | 35,000 | 10 | 80 | listening 50 | 2 | 78/75 | conduct | 3–7 |
| expert | August Vale — The Screen Icon | 72 | 125,000 | 10 | 75 | research 52 | 2 | 75/76 | circle | 5–9 |
| expert | Inez Marlowe — The Timeless Songwriter | 73 | 80,000 | 12 | 78 | research 55 | 2 | 77/78 | interviewing | 4–8 |

- **Relevant episodes** are guest episodes of quality 55+ on the target's themes. Three story beats fire as you reach 1, half, and all of them.
- **Professional network:** each target gets its own 10-person circle drawn from its fields (fame 30+, never real people). Booking suggestions favour guests who share the target's themes.
- **Score focus:** 24% of the access score is moved onto the part the target cares about most.
- **Terms:** each target prefers a location, length and editorial arrangement, revealed once they notice you. Matching them helps the yes; the wrong terms or a known dealbreaker (hostile hosting, poor audio, recent controversy, partisan show) cost points.
- **Victory:** the target's episode must cover one of its themes and reach its satisfaction and quality bar.
- Balance results for all ten paths are in PROGRESS.md.

## Losses
Bankruptcy (10 weeks insolvent), health reaching 0, average reputation < 6 after week 26, escalated crisis with no platforms, or the career deadline.

## The road to the Legend (Phase 8) — `systems/legacy.ts`
1. **Noticed.** Once you have 100,000 listeners and an access score within 14 of your threshold, the Legend mentions your show on air (+5 trust, once).
2. **Guest spot (optional).** At least 8 weeks later, with fame 40+, each week has a 15% chance of an invitation to appear on the Legend's show. Accepting costs 15 energy; charisma, humour, storytelling, energy and luck decide the result: great (+15 trust, +4 fame, +8% audience), fine (+6 trust, +1.5 fame, +3%) or rough (−4 trust). Declining has no cost, and the invitation never returns. A guest spot never counts as the victory.
3. **Booked** and 4. **the interview** work as before. The Objective screen shows the four steps.

## The twelve-step road (2.0 Phase 11) — `systems/legendRoad.ts`

The Objective screen shows the road as a twelve-step timeline (spec §27). Steps are read from the
career; three add new play. The access gates above still decide whether a request can be made.

1. **Become noticed**: the Legend notices the show (Phase 8 arc).
2. **Build influence**: major broadcaster stage (100,000 listeners) or fame 50.
3. **Establish credibility**: credibility at the target's bar (60 on the classic path).
4. **Develop industry relationships**: two people in the circle trust you.
5. **Secure referrals**: the referrals the target needs (1 on the classic path).
6. **Negotiate access**: all access gates met.
7. **Compete for the slot (new)**: once eligible, the biggest rival show also wants the interview. A pitch meeting (decision) asks you to lead with your audience, your interviews or your relationships; the matching access component (plus noise) is compared with the rival's strength. Winning adds 8 to the next booking request and a little trust; losing or skipping takes 5 off. One pitch per 26 weeks.
8. **Secure the interview**: the booking.
9. **Prepare extensively (new)**: the final interview allows four prep sessions instead of two (three recommended).
10. **Conduct the interview (new)**: a unique event. Ten named segments (Cold open … Closing); a narrated opening built from your career (years, episodes, your best interview, who vouched for you); the room starts warmer or cooler depending on referrals, the guest appearance, the pitch, earlier failed attempts and whether you own your mistakes; and at segment six the conversation turns to you with one question picked from your own record (a mistake you made, a guest who walked out, a one-sided reputation, sponsors, or why you started). Answer honestly, with humour, or deflect. Nothing else can happen until you answer. The political version of the question is the same for either side.
11. **Publish the episode**: unchanged victory rule.
12. **Live with the consequences (new)**: on a win, industry and sponsor reputation rise, the circle trusts you more, the biggest rival loses a few listeners, and a short epilogue is shown on the end screen; on a miss, the epilogue explains the 39-week wait and the comeback path.

All Legend dialogue is narration, never a quotation, so nothing is put in a real person's mouth even when a license is granted.

## After victory: legacy mode
The victory screen shows a **legacy score** (0–1000: peak audience, credibility, rank, achievements, legacy goals, speed) and offers **Keep playing**. In legacy mode:
- the win is permanent; there is no deadline; anything that would end the career (bankruptcy, health, reputation, de-platforming) retires you as a winner instead of a loss;
- 8 legacy goals: Number one, Two million listeners, Return visit (a second successful Legend interview, available after a 26-week cooldown), Media empire (own a network with 3 signed shows), Fifty million valuation, Trusted voice (credibility 85 + viewpoint diversity 60), Three hundred episodes, Clean record (two years after victory with no new crisis);
- **Retire** ends the career at any time.
Save version 7 adds `endgame.arc` and `postVictory`.
