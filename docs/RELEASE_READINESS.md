# Commercial release readiness assessment

Date: 2026-12-13, at the end of 2.0 Phase 13; content row updated for v2.3.0 (real-people decision). Honest status, not a sales pitch. **Verdict: ready for private playtesting; not yet ready for a paid public release.** The game is feature-complete against the 2.0 spec and well tested by machines, but it has not been played by outside people, it has no store presence, and several business and legal decisions belong to the owner.

## Scorecard
| Area | Status | Evidence | What's left |
|---|---|---|---|
| Core game loop | Ready | Careers run from start to victory or failure in every mode; 10,000-career batch has no crashes (`docs/BALANCE_REPORT.md`) | Human playtests (`docs/PLAYTEST_PLAN.md`) |
| Balance | Good for bots | Win rate near 50% across strategies, difficulties and both levels; final interview now fails on many first attempts; late-game cash cut (`docs/BALANCE_REPORT.md`) | Tune again from human results; bots are not people |
| Fun and clarity | **Unknown** | No outside player has played 2.0 | Playtest rounds 1–3 |
| Stability and saves | Ready | 19 save versions migrate forward; unit tests cover every version (`docs/SAVE_MIGRATIONS.md`) | Long-term save corruption reports only come from real players |
| Devices and accessibility | Good | Browser tests on desktop, phone and tablet; axe WCAG 2 A/AA on every screen in both themes | Screen-reader users in playtests; Safari and Firefox are not in the automated runs |
| Performance | Acceptable | Static site, about 1.8 MB of JavaScript before compression (about 0.5 MB gzipped), lazy-loaded screens | Test on low-end phones; images could be compressed further |
| Content and legal | **Owner decision: real people on by default** | Since 2026-12-13 Quick Run and new careers mix real, living public figures (content/realPeople.ts, Joe Rogan as the Legend) into the fictional cast on both the private link and the public tester site, by the owner's choice. Guardrails in code and tests: simulated from public persona, on-screen notice, no drawn likenesses, no elected officials, neutral politics, contested pushes deflected, no scandals, health, family or private-life claims (v2.3.0 also removed invented personal cancellation reasons). "Fictional cast only" is one tap away. No fabricated real statistics; GDELT under its stated terms | No licence or permission from any real person is held. The owner's choice is not a rights agreement: get a legal review of names, personas and lines before any paid release, plus a trademark search on "Mic Mogul" |
| Real-world news | Optional | Live mode reads GDELT, falls back to simulated news; tested against fixtures only | Verify in a real browser on the chosen host (CORS) |
| Accounts and cloud saves | On hold | Code is built and off by default (`docs/ACCOUNTS.md`) | Owner decision: Supabase project, Google sign-in client, privacy policy |
| Hosting | Public tester site | Owner-approved free GitHub Pages tester site (https://cdnpublicstandard.github.io/Mic-mogul/) plus the private link; no payments, no accounts | Decide the commercial host and store |
| Monetisation | Not built | No payments in the code (`docs/MONETIZATION.md`) | Owner decision on price model; store accounts (Steam, itch.io, app stores) |
| Translations | Not started | English only | Optional for launch |
| Repository | Public on GitHub | — | Owner decision on making it private before sale |

## Risks
1. **Nobody outside has played it.** Bots win about half the time, but they play differently from people. The biggest risk to a commercial release is that the game is too long, too dense or unclear for real players. Mitigation: three playtest rounds before any launch decision.
2. **Real-person content.** By the owner's decision (2026-12-13) real people appear by default, including Joe Rogan as the Legend, on the private and public builds. No licence is held. The guardrails above limit the risk but are not legal clearance; selling the game with real names and personas needs a legal review first. The fictional cast ("Fictional cast only") remains a complete fallback if a review says to switch the default.
3. **Political content.** Scoring is symmetric and tested, and the paired lean check shows no structural advantage, but perception matters. Playtests should include players across the spectrum.
4. **News feed.** Live news depends on a free third-party service that can change its terms or availability. The game works without it.
5. **Browser storage.** Local saves can be cleared by the browser. Export/import exists; cloud saves are built but on hold.

## Recommended path to a paid release
1. Run playtest round 1 with the private build; fix the top problems.
2. Owner decisions: price model and store; whether to host publicly; whether to turn on accounts; whether to make the repository private.
3. Legal: trademark search, terms of sale, privacy policy (needed if accounts go live), review of the licensing gate.
4. Rounds 2 and 3; retune; rerun the 10,000-career batch.
5. Store page assets (the promo photos the owner holds rights to can be used), then a soft launch (for example itch.io) before larger stores.

Nothing in this list has been purchased, published or deployed; each step that costs money or goes public waits for the owner.
