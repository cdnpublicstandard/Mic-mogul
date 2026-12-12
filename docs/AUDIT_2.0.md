# Mic Mogul 2.0 — audit of v1.2.0 and roadmap

_Audit date: 2026-12-12. Rollback point: git tag `v1.2.0` (commit b931a17), also in the project git bundle._

## Baseline (actually executed on 2026-12-12, before any 2.0 change)
| Check | Command | Result |
|---|---|---|
| Install | `npm ci` | clean |
| Type check + build | `npm run build` | clean; largest chunk is the charts library (469 kB, 131 kB gzip) |
| Unit tests | `npm test` | 85 / 85 passed (11 files) |
| Browser tests | `npx playwright test` | 24 / 24 passed (desktop + Pixel 7, WCAG AA axe scans in both themes) |
| Last big batch (from PROGRESS.md) | 4,410 careers | 49.3% wins, bankruptcy 0.0%, left 39.0% vs right 40.6% |

Code size: ~720 kB of TypeScript, 26 engine systems, 21 screens. Engine is pure and deterministic (seeded `Rng`), state is one JSON `GameState`, save version 9 with 8 migrations.

## Findings: weaknesses confirmed in the code

### Disconnected or ineffective
1. **Trending topics do nothing.** `themes[id].popularity` and `.saturation` are updated (world drift, publishing, copycats) but nothing reads them except two UI bars. Audience appeal, reach, virality, booking, sponsors and rivals all ignore them. _Confirmed by grep: no engine read outside `world.ts` and the publish increment._
2. **Political identity comes from the guest, not the host.** `episodeSlant` = guest politics × 0.6 + theme slant. What the host asks, challenges or endorses has no effect, so challenging a guest and fawning over them send the same political signal.
3. **Guest conditions are decorative.** `Booking.conditions` is a free-text array (only ever `'Guest chose topics'`). Nothing is negotiated or enforced: topics, length, edit rights, exclusivity, publication date, location.
4. **World events are isolated.** `weeklyWorld` picks one unrelated headline (22%/week) that bumps theme popularity. No storylines, elections, economy, or follow-on effects; guests and rivals do not react.
5. **Guests are static.** Fame, career and politics never change after generation. No guest remembers that you supported them early once they become famous. No guest ever approaches you.
6. **Rivals do not compete for attention.** Each rival grows on its own logistic curve; the player's growth is unaffected by rivals in the same category. Competing offers for the same guest do not exist (rivals only "poach" an existing booking at random).
7. **Influence is a number with no use.** `state.influence` is computed weekly and shown, but nothing spends it or changes the world with it.
8. **Late-game wealth runs away.** Batch careers end with tens of millions in cash and nothing meaningful to spend it on (KNOWN_ISSUES). Bankruptcy is 0.0% in 10,000 bot careers, so money carries no real risk.

### Interviews
9. Turn effects depend mainly on category × a few guest numbers. The best play is "rotate the high-value categories" (only repetition is penalised). No claims to check, no contradictions, no threads to pursue, little memory of earlier answers beyond one callback.

### Systems that work and should be kept
- Deterministic engine, save migrations, determinism test, political symmetry test, sharded batch sims.
- Booking factor breakdown with hidden factors, feuds/alliances, endorsements, press cycles, lawsuits, crises with truth values, business layer, Legend arc, post-victory legacy, Quick/In-depth play styles, energy schedule, number-input fix, phone top bar, sponsor renewal cap.

## Roadmap (priority order, one commit per phase)
| Phase | Focus | Key changes |
|---|---|---|
| 1 | Audit fixes + living world | Topic heat (emerging/hot/saturated/cold) feeding appeal, reach, virality, rival pressure, guest demand and sponsors. Host framing (neutral / challenge / endorse / investigate / promote) drives political identity. Negotiated guest contracts enforced in both play styles. Connected world storylines, economy cycle and a fictional election cycle. |
| 2 | Guests and interviews | Guest personality (ego, honesty, humour, ambition, media strategy, goals), life changes over time (fame, career moves, politics, companies, retirement, starting a rival show), memory of early support. Conversation engine: claims with hidden truth, contradictions from past statements, threads that open and close, evidence requests, rapport, momentum. |
| 3 | Rivals and booking market | Rivals as businesses with goals, rivalry with the player, shared audience attention per category, competing offers, guest approaches, promo tours, last-minute and replacement guests, invitations onto rival shows, acquisitions and public challenges. |
| 4 | Politics and influence | Audience blocs (progressive, conservative, centrist, libertarian, populist, independent, non-political) with standing that follows host behaviour. Influence campaigns (candidate, cause, product, charity, investigation) with resistance and diminishing returns that change the simulated world. Symmetry tests. |
| 5 | Business, personal life, crises | Taxes, insurance, overhead that scales with size, investments, selling equity; family and friends with needs; multi-stage crises with stakeholders. Fix runaway wealth. |
| 6 | Stages, automation, modes | Six career stages that unlock mechanics; delegation policies and multi-week advance with auto-pauses; scenarios (short, extended, disgraced, broke, rival ex-partner, niche, network, high-credibility), seeded challenge codes. |
| 7 | Legend and legacy | 12-step Legend road with its own final-interview format, victory presentation, career retrospective, annual reviews. |
| 8 | Interface | Newsroom, booking calendar, relationship map, rival comparisons, career timeline, stage-based studio visuals, mobile polish. |
| 9 | Testing and release | 10,000-career batch, strategy/difficulty/background comparison, exploit hunt, docs, playtest plan, release readiness, ChatGPT export. |

Real-world data and licensed real people stay behind `licensing.ts` and are not needed for any of the above.
