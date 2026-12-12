# Financial engine
Weekly ledger: ad revenue (per listener, by quality), sponsors, memberships, day job, minus rent/studio, equipment upkeep, guest fees, marketing, interest. Ledger totals match cash change exactly (tested). Credit limit from income and reputation; auto-borrow when short; 10 insolvent weeks = bankruptcy. 52 equipment items, 7 studio levels, 56 sponsors with category fit and brand-safety rules. Company valuation shown on Finance.

## Business lines (Phase 5)
Salaries, merch revenue and costs, live-show revenue and touring costs, network guarantee and revenue share, signed-show revenue and network operations, and the co-host's share all appear as separate ledger lines. See PARTNERSHIP_SYSTEM.md.

## Every cash movement is on the statement (Phase 6)
Operating cash changes (events, crisis costs, legal fees and verdicts, equipment and studio purchases, business one-offs) go through `cashFlow` in `systems/ledger.ts` and land in the current week's statement row. Loans and repayments are financing and stay off the statement. A unit test checks that each week's statement matches the change in cash.

Sponsor renewals (1.2.0): a renewing sponsor offers +10%, capped at the best fresh offer for the current audience and sponsor reputation (`sponsorPayCap`), so pay no longer compounds without limit.
