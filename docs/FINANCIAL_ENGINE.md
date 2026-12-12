# Financial engine
Weekly ledger: ad revenue (per listener, by quality), sponsors, memberships, day job, minus rent/studio, equipment upkeep, guest fees, marketing, interest. Ledger totals match cash change exactly (tested). Credit limit from income and reputation; auto-borrow when short; 10 insolvent weeks = bankruptcy. 52 equipment items, 7 studio levels, 56 sponsors with category fit and brand-safety rules. Company valuation shown on Finance.

## Business lines (Phase 5)
Salaries, merch revenue and costs, live-show revenue and touring costs, network guarantee and revenue share, signed-show revenue and network operations, and the co-host's share all appear as separate ledger lines. See PARTNERSHIP_SYSTEM.md.

## Every cash movement is on the statement (Phase 6)
Operating cash changes (events, crisis costs, legal fees and verdicts, equipment and studio purchases, business one-offs) go through `cashFlow` in `systems/ledger.ts` and land in the current week's statement row. Loans and repayments are financing and stay off the statement. A unit test checks that each week's statement matches the change in cash.

Sponsor renewals (1.2.0): a renewing sponsor offers +10%, capped at the best fresh offer for the current audience and sponsor reputation (`sponsorPayCap`), so pay no longer compounds without limit.

## Assets, property and commitments (2.0 Phase 7)
Code: `systems/assets.ts`, `content/property.ts`, `content/perks.ts`, UI in `ui/components/assets.tsx`.

**Starting capital.** Cash at the start depends on difficulty (Beginner $15,000, Normal $5,000, Professional $2,000, Expert $1,000, Legendary $500), scaled by background: `base × clamp(√(background cash / 5,000), 0.4, 6)`, rounded to $50. A sandbox can still set any amount. Everyone starts in their bedroom with seven pieces of free or second-hand starter gear.

**Equipment.** Each kind of gear improves named studio attributes (audio, video, comfort, reliability, production speed, research, clip potential, remote guests, livestreaming, security). Only the best item of a kind counts in full, a second adds 20%, the rest nothing, so ten microphones are no better than one good one and a backup. Every item has a condition: new 100%, used 55%. It wears each week (used gear twice as fast) and worn gear counts for less in production quality (up to 30% less, normalised so well-kept gear counts in full). Servicing restores it. Failures are likelier on worn, unreliable gear; a repair costs 25% of the price, or a $50 excess with insurance or on leased gear.
- Buy new (full price), used (60%), or lease (2.5% of the price a week, four weeks up front, return any time, never resells).
- Resale: 60% of the price, scaled by condition and age (−15% a year, floor 30%), and 20% less for used gear.
- Gear still can't fix a weak interview: production quality is one input to episode quality, capped by studio level.

**Property.** Ten fictional listings cover studio levels 1–7. Each has rent, fit-out, purchase price, utilities, maintenance, sound, privacy, comfort, prestige, rooms and a minimum audience. You can:
- rent month to month (4-week deposit back when you leave),
- take a 52-week lease (15% cheaper, renews automatically, costs 8 weeks' rent to break),
- or buy (20% down, 15-year mortgage at 6%, upkeep, value drifts slowly, 5% to sell; equity counts in personal wealth).
- Leased or owned studios with two or more rooms can be sublet for 18% of the rent a week.
- Renting is never strictly worse: it is cheaper to start and to leave. Moving sets the studio level (production ceiling, staff room). The old one-step "Upgrade studio" button (used by Quick mode and bots) rents the next standard listing.

**Services and perks.** Twelve weekly services, each with one measurable effect: insurance, catering, analytics (reveals hidden booking factors), guest transport, research service, social team (+10% clip reach), conference circuit, legal retainer (halves claims and fees), PR firm (crisis damage −25%), booking agency (+5 per invitation), security (+6 with very famous guests), VIP hospitality. Studio comfort and prestige add up to +8 with well-known guests. None of this touches Legend access.

**Reserved cash.** Fees for booked guests are held back. Purchases, moves, perks and new fee offers check *available* cash (cash minus what is promised), so the same money can't be committed twice. The Finance screen lists cash, held money, available cash and the next four weeks of commitments.
