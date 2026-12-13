# Progress

## 2.4.1 checks (actually executed on 2026-12-13)
| Check | Result |
|---|---|
| `npm run build` | passed |
| Unit tests | 317/317 passed |
| Browser tests (desktop + mobile + tablet) | 62/62 passed |
| Phone walkthrough (final-interview picker, start screen) | no console errors |

## 2.4.0 checks: Quick Run tension and return features (actually executed on 2026-12-13)
| Check | Result |
|---|---|
| `npm run build` | passed |
| Unit tests (`npx vitest run`) | 317/317 passed (7 new Quick Run v3 tests) |
| Browser tests (`npx playwright test`, desktop + mobile + tablet) | 62/62 passed |
| Quick Run bots (`npx tsx scripts/qr-sim.ts 400 1`) | random 9.3%, smallest-random 0%, cue-big 60.0%, small-smart 90.0%, smart 97.3% (final needs 12) |
| Phone walkthrough (iPhone 13: dream-guest picker, shop, guest spot, surprise, bold question, clip card, result with unlocks) | no console errors |
| Career engine / sims | unchanged (no career engine files touched) |

## 2.3.1 checks: Quick Run visual simplification (actually executed on 2026-12-13)
| Check | Result |
|---|---|
| `npm run build` | passed |
| Unit tests (`npx vitest run`) | 310/310 passed |
| Browser tests (`npx playwright test`, desktop + mobile + tablet) | 61/62 on the full run; the 1 failure (career Quick mode test, timed out waiting for the weekly recap; career screens unchanged) passed on re-run |
| Phone walkthrough (iPhone 13 viewport: start, pick, interview, recap) | no console errors |
| Engine / sims | unchanged (no engine files touched) |

## 2.3.0 checks: Quick Run quality, daily fairness, hardening (actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | **310 / 310 passed** (16 new: 8 in `hardening.test.ts` for honest advance-week failure, single-use/forged/expired counter-offers, save validation and v20→21 migration, neutral cancellation reasons, real target marked real; 8 in `quickRun.test.ts` for follow-ups/recoveries/hooks/stories, real people get no invented story, referrals and loyal fans, the daily fixes the host, challenge codes round-trip and reject junk, signed numbers, damaged saves refused, a v1 run mid-interview upgrades and finishes) |
| Browser tests | `npx playwright test` | **60 / 62 on the full run**; the 2 failures were the accounts test on desktop and phone, which clicked "Load game" now folded under "Saved games and imports" on the simpler home page. Test updated; it then passed on both. 5 Quick Run browser tests (new: damaged save, challenge link replays the same guests and ignores junk, sound and motion switches) pass on desktop and phone. |
| Build | `npm run build` | passed |
| Lint | `npx oxlint` | 15 warnings (was 16 in the audit), none in the new files |
| Career sims | `npm run simulate -- 80 1040 reports/sim.json` | **identical to before** (52.5% wins, 0% bankrupt, median win week 482) after the counter-offer and save changes |
| Quick Run balance | `npx tsx scripts/qr-sim.ts 400 1` and `… 400 0` (real+fictional / fictional) | expert bot (follow-ups, stories, referrals): 96.3% / 94.0%, median week 8; follow cues + book stars: 61.0% / 69.5%; rising guests first + specials: 73.0% / 72.0%; random: 10.5% / 12.0%; smallest guest with random moves: 0% |
| Phone check | Playwright, iPhone 13 viewport: home, setup, pick, interview with a story hook, bombshell, recap with studio upgrade and referral, result card, challenge link | no console errors; screens fit |

## 2.2.0 checks: Quick Run (actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | **294 / 294 passed** (7 new in `quickRun.test.ts`: determinism, every run ends within 12 weeks and is JSON-safe, a hint-following player lands the Legend more than half the time, daily seed gives everyone the same schedule, real people never get bombshells and fictional-only runs have no real people, refusals, share text never quotes a guest) |
| Browser tests | `npx playwright test` | **56 / 56 passed** (desktop, phone, tablet), incl. 2 new Quick Run tests: a full season to the result card, and resume after reload |
| Quick Run balance | `.scratch/qrsim.ts`, 400 runs per style × strategy | follow the read + book the biggest guest: lands 82–87%, median week 9, best 10% by week 7; random moves: 13–20%, median week 11; only small guests: 0% |
| Phone check | Playwright, iPhone 13 viewport, full daily run | no console errors; menu, guest pick, interview, bombshell, recap and result card fit the screen |
| Career sims | not re-run | no Career engine file changed |

## 2.1.0 checks: guest replies, reads, real people (actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | **286 / 286 passed** (7 new in `guestReply.test.ts`: replies on every turn, reads match the live numbers, determinism, protected guests only get safe lines, solo lines and chat read, real-people mode off by default / on mixes 44 real people with neutral politics and no persona, real guests deflect politics) |
| Browser tests | `npx playwright test` | **51 / 52 passed on the full run**; the one failure was the new real-guest test on the phone viewport (clicked the menu before the imported save finished loading). Fixed with a wait; that test then passed on desktop and phone. |
| Simulation unchanged | `npm run simulate -- 12 520` before and after | **identical output** (replies and reads use their own seed stream; bots play fictional-only) |
| Build | `npm run build` | passed |
| Real ultimate interviews (follow-up) | `npm test`, `npx playwright test`, sim before/after | **287 / 287** unit, **52 / 52** browser (desktop, phone, tablet), sim output identical |

## 2.0 Phase 13 checks (actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test` | **279 / 279 passed** (6 new in `phase13.test.ts`: top tax bracket; cash upkeep; venture revenue past 500k listeners; final interview bar and pressure; access bar rises per miss; every save version 1–18 migrates and validates) |
| Browser tests | `npx playwright test` | **50 / 50 passed** (desktop, phone, tablet) after the retune |
| Sim speed-up check | 80 careers as 4 shards, before and after the rival-booking optimisation | all 80 results identical; one 20-year career 11.6 s → 3.0 s |
| Standard sim | `npm run simulate -- 80 1040` (as 4 shards) | first retune 56.3%; after the per-miss access bar **52.5%**, bankruptcy 0% |
| Ten career targets | `.scratch/targets.ts`, 14 per target | Beginner 86–93%, Expert 29–50% |
| Political symmetry | `npm run lean-check -- 40 0` | left 19 vs right 11, discordant 14 vs 6 (p ≈ 0.12, noise) |
| **10,000 careers** | `scripts/sim-shards.sh 10000 250` + merge | **46.9% wins**, 0.06% bankruptcy, first final-interview attempt succeeds 61%, left 41.6% vs right 42.1%; full numbers in `docs/BALANCE_REPORT.md` |

## 2.0 Phase 12 checks (actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Type check / lint / build | `npx tsc -b`, `npx oxlint src/ui`, `npm run build` | clean; lint 0 errors (existing warnings only) |
| Unit tests | `npm test` | **273 / 273 passed** (no engine change) |
| Browser tests | `npx playwright test` | **50 / 50 passed** on desktop, phone (Pixel 7) and the new tablet project (iPad gen 7: contrast in both themes, every screen renders, first career, Quick mode, visual dashboards). The new visual-dashboards test first failed on all three because the preview build was stale; after a rebuild it passed 3 / 3 |

## 2.0 Phase 10 + 11 checks (actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Type check / lint / build | `npm run typecheck`, `npm run lint`, `npm run build` | clean; lint 0 errors (existing warnings only) |
| Unit tests | `npm test` | **273 / 273 passed** (14 new in `phase10.test.ts`: stages rise and never fall, celebrate once; ventures gated by stage and cash, buy-in, ledger lines, health needed to expand, sale value; tax brackets; investors need 100k listeners and cap at 49%; refinancing once a year; life arcs remember choices and survive a save round trip; debates pair only fictional unprotected guests from opposite sides; second guests need stage 2 and never join the final interview; fair airtime beats ignoring a guest, clashing without moderating raises controversy; delegation records routine bookings but never the final interview; multi-week skip gated and pauses on a decision; v17→v18 migration; determinism. 8 new in `phase11.test.ts`: twelve road steps follow the career; pitch only when eligible, a real strength can win, skipping loses; the final interview opens from your history and blocks until you answer; honest beats deflecting; the question comes from your record and the political version is identical for either side; four prep sessions for the final interview, two otherwise; consequences on win and miss; v18→v19 migration and determinism) |
| Browser tests | `npm run test:e2e` | **final full run 42 / 42 passed** (desktop and phone). Earlier: first full run 36 / 40: the 4 colour-contrast runs failed on the new ventures list (locked ventures were faded to 2.78:1). Fixed (dashed outline instead of fading); contrast 4 / 4. New tests: business empire (stage celebration, start a venture, investors card, delegation, add a second guest, panel controls, axe) 2 / 2; simulate a month 2 / 2; road to the Legend (12 steps, cold open, the turn, answer honestly, axe) first failed on an unfocusable transcript scroll area, fixed, then 2 / 2 |
| Standard sim, Phase 10 | `npm run simulate -- 80 1040 reports/sim.json` | **55.0% wins** (Phase 9: 58.8%), bankruptcy **0%**; balanced 83.3, grinder 33.3, sensational 16.7, credible 54.5, networker 100, left 36.4, right 63.6; beginner 81, normal 58.8, professional 42.9, expert 35.7, legendary 42.9. End-of-career cash: median **$3.4M** (Phase 9: $7.2M), top 10% $24.6M, max $160M (Phase 9: $388M) |
| Political symmetry | `npm run lean-check -- 40 0` | left 18 vs right 13 wins; discordant pairs 10 vs 5 (same as Phase 9; within noise) |
| Standard sim, Phase 11 | same | **55.0% wins**, bankruptcy 0%, by strategy and difficulty identical to Phase 10 within one career. Every bot that booked the final interview won it (booked 55% = won 55%), so the final interview is not yet hard for bots; retune in Phase 13 |
| Bot use of new systems | `.scratch/p10check.ts` (7 careers) | every bot reached stage 3–4, ran 1–3 ventures, paid $0.4–9.6M tax over its career, saw 8–40 events, 6–31 finished life arcs, 1–7 panel episodes |

## Player accounts checks (on hold, actually executed on 2026-12-13)
| Check | Command | Result |
|---|---|---|
| Unit tests | `npx vitest run src/account` | **10 / 10 passed** (credentials; sign up/in/out; one player cannot see another's saves or achievements; compressed save round-trips to the same game; achievements recorded once; 25-slot limit; autosave throttle; account deletion; every table has row level security; no secret key in browser code) |
| Browser test | `npx playwright test -g accounts` | **2 / 2 passed** (desktop, phone): sign-in required with `?accounts=test`, sign-up validation, local save added to the account, loaded back from the cloud, sign out, Google stand-in; axe clean |
| All unit tests | `npm test` | **251 / 251 passed** |
| All browser tests | `npm run test:e2e` | 35 / 36 first run: the social media axe check failed intermittently (a filter button measured mid colour fade, 4.45:1). Fixed by letting the fade finish; that test then passed 15 / 15 in a row. Full re-run below. |
| Real service | — | **not tested**: no Supabase project (owner put login on hold) |

## Career Expansion v3 checks (actually executed on 2026-12-12/13)
| Check | Command | Result |
|---|---|---|
| Package | `git apply --check` on the three supplied patches | none applied to the current code (they target 1.2.x / visual v2); merged by hand. Real-name roster and Canva export kept out of the repo |
| Unit tests | `npx vitest run src/engine/careerTargets.test.ts` | **18 / 18 passed** (data validation; level mismatch refused; no owner reference names in content; classic and broadcast careers keep the license path; for each of the ten targets: identity, network, starting money, gates, preferred terms, lead time, final evaluation (wrong guest, off-topic, low quality, walkout, then a win); wrong terms are harder; story beats; determinism) |
| Ten-path sim, first run | `.scratch/targets.ts`, 21 careers per target (3 per bot strategy), 1,040 weeks | Beginner 67–86% (Venture median win week 648, others 104–282); Expert 10–62%; the sensational bot won **0 of 15** Beginner careers; 0 bankruptcies |
| Diagnosis | `.scratch/tgdiag.ts` (failed gates at the deadline) | losses were the credibility gate, the target's key skill (bots and Quick mode trained only the 7 core skills, never e.g. Business Management or Humour), and MOSAIC's referrals |
| Fixes | | bots and Quick-mode autopilot train the target's key skill until 3 above its minimum; credibility gates lowered (Beginner 48/46/59/47/55 → 40/36/50/38/45; Expert 68/70/80/75/78 → 64/70/70/72/73); MOSAIC referrals 2 → 1 |
| Ten-path sim, after fixes | same | **Beginner:** Venture 90, Culinary 95, Cosmic 86, Action Sports 90, Broadcast 81 (median win week 113–166). **Expert:** Improv 43, Court 52, Street Art 29, Screen 29, Songwriter 24 (median win week 310–612). Sensational bot 27% on Beginner, 0% on Expert. 0 bankruptcies; 3 health retirements in 210 |
| Unit tests (all) | `npm test` | **241 / 241 passed** |
| Browser + accessibility | `npm run test:e2e` | **34 / 34 passed** (desktop and phone; axe WCAG AA on every main screen in both themes) |
| Lint / build | `npm run lint`, `npm run build` | 0 errors (12 existing warnings); build OK |

Open balance notes: Expert median final cash is $3–9M (late-game money, spec §21, is Phase 10 work). The sensational style cannot win an Expert target (credibility gates 64+); that is by design for now.

## 2.0 Phase 9 checks (actually executed on 2026-12-12/13)
| Check | Command | Result |
|---|---|---|
| Type check / lint / build | `npm run typecheck`, `npm run lint`, `npm run build` | clean; lint 0 errors |
| Unit tests | `npx vitest run src/engine/phase9.test.ts` | **15 / 15 passed** (feed posts are fictional and never from protected guests; replies, clips, polls, statements; reply limits and energy; listener question once per session and needs 200 listeners; fact-check cost, refusal without cash, editor's notes; soft-only interviews penalised; repetition fatigue; v16→v17 migration; determinism) |
| Dominance check | `.scratch/dominance.ts`, 200 interviews per policy | quality: varied 68.1, friendly/let-talk 53.3, let-talk only 52.1, humour only 57.7 |
| Ablation | `.scratch/abl.ts`, 49 normal careers each | all features 63.3%; without social 63.3; without fact-check 59.2; **without listener question 53.1** → listener question weakened (engagement +1, loyalty ×1.002, smaller interview effects); all features after: **49.0%** |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | first **67.5%**; final **58.8%**, bankruptcy 0%; balanced 66.7, grinder 41.7, sensational 25, credible 81.8, networker 100, left 36.4, right 63.6; beginner 85.7, normal 64.7, professional 50, expert 57.1, legendary 21.4 |
| Political symmetry | `npm run lean-check -- 40 0` | left 18 vs right 13 wins; discordant pairs 10 vs 5 (two-sided sign test p≈0.30, within noise; the standard sim leaned the other way, 36 vs 64) |

## 2.0 Phase 8 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / lint / build | `npm run typecheck`, `npm run lint`, `npm run build` | clean; lint 0 errors |
| Unit tests | `npm test` | **208 / 208 passed** (14 new in `phase8.test.ts`: only fame-45+ fictional guests contested, never real/licensed/Legend/circle; 10× the fee adds at most 6; a rival offering 20× the fee loses to a better fit; a 20k-listener show beats a 3M rival with strong ties, and a 4M rival beats a tiny show; rival offers use the guest's weights and the same bar; winning books the guest, losing gives the rival the appearance; offers are held from available cash, can be raised but not lowered, withdrawing frees them; intel level controls what you learn; rival politics labelled by distance only (mirror-tested); an invitation can open a war; poaching: matching raises pay, ignoring loses the employee; rivals track revenue/costs/sponsors/studio; v15→v16 migration; determinism) |
| Browser tests | `npm run test:e2e` | **28 / 28 passed** |
| UI (scripted) | `.scratch/p8ui.mjs` with a prepared save, desktop 1280 and phone 412 | Dashboard shows the poach card and an open bidding war; raising the fee and offering travel log correctly; matching the poach clears it; Guests shows the war; Rankings shows 6 rows of rival intelligence; after 3 weeks the war resolved (the rival won in this save); axe 0 violations; no console errors or failed requests |
| Bot contest check | `.scratch/bidcount.ts` (4 careers, 520 weeks) | 51 wars opened; bots won most, lost 7; rivals withdrew in most others |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | **52.5% wins** (Phase 7: 57.5%), bankruptcy 1.3%; balanced 83.3, grinder 33.3, sensational 33.3, credible 54.5, networker 100, left 27.3, right 36.4; beginner 90.5, normal 52.9, professional 35.7, expert 35.7, legendary 28.6 |
| Political symmetry | `npm run lean-check -- 40 0` | left 17 vs right 15 wins; discordant pairs 7 vs 5 |

## 2.0 Phase 7 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / lint / build | `npm run typecheck`, `npm run lint`, `npm run build` | clean; lint 0 errors |
| Unit tests | `npm test` | **194 / 194 passed** (18 new in `phase7.test.ts`: capital table and background scaling; ten mics don't stack; used/lease prices, condition and resale; wear lowers production and servicing restores it; insurance $50 excess; property levels and art; rent/lease/buy costs, deposits back, lease break penalty; mortgage paid down; renting cheaper to start; audience and cash gates; sublet income; booked fees held back from purchases and new fee offers; perk gates and weekly costs; studio and perks help famous guests by at most a little; analytics reveals hidden factors; money, property and perks don't change Legend access; v14→v15 migration; determinism) |
| Browser tests | `npm run test:e2e` | **28 / 28 passed** (new: lease gear, sign up for insurance, see both in commitments, axe clean; visual test updated for the new Buy button) |
| UI (scripted) | `.scratch/p7ui.mjs`, desktop 1280 and phone 412 | 10 attribute bars, 10 listings with art, 12 perks; renting the storefront shows a confirmation with up-front, weekly and level change, then moves you; used and leased gear show condition; finance lists the held guest fee and four weeks of costs; axe 0 violations; no console errors or failed requests |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | first run **58.8%**; after raising the Legend bar on Beginner (−6→−3) and Normal (1→2): **57.5% wins**, bankruptcy **1.3%** (first bankruptcies since 1.x); balanced 66.7, grinder 41.7, sensational 33.3, credible 72.7, networker 100, left 45.5, right 45.5; beginner 95.2, normal 58.8, professional 35.7, expert 50, legendary 28.6 |
| Political symmetry | `npm run lean-check -- 40 0` | left 14 vs right 10 wins; discordant pairs 8 vs 4 (two-sided sign test p≈0.39, within noise; Phase 6 was 15 vs 14). Nothing added in Phase 7 reads politics. Watch in the Phase 13 large batch. |

## 2.0 Phase 6 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / lint / build | `npm run typecheck`, `npm run lint`, `npm run build` | clean; lint 0 errors |
| Unit tests | `npm test` | **176 / 176 passed** (11 new in `phase6.test.ts`: weights deterministic, bounded and neutral for real/licensed/Legend guests; goals weigh the same offer differently; weights ignore politics; main factors tagged; money alone cannot buy a famous guest (1000× the fee adds at most ~11 and still gets a no); cash has no effect on Legend access; research database ships empty; only sourced facts from two sites pass; allegations, beliefs, health and quotations refused; untrusted text cleaned; a profile is usable only with flag + approved source + granted license) |
| Browser tests | `npm run test:e2e` | **26 / 26 passed** |
| UI (scripted) | `.scratch/p6ui.mjs`, `.scratch/p6ui2.mjs`, desktop 1280 and phone 412 | research checker reports 1 pass / 1 rejected with the reason and adds nothing; guest profiles show "Cares most / less about"; axe WCAG 2 AA 0 violations; no console errors |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | **55.0% wins** (Phase 5: 61.3%), bankruptcy 0%; balanced 83.3, grinder 33.3, sensational 16.7, credible 72.7, networker 100, left 36.4, right 45.5 |
| Political symmetry | `npm run lean-check -- 40 0` | left 15 vs right 14 wins; discordant pairs 6 vs 5 |

## Visual library v2 integration (actually executed on 2026-12-12)
Merge: neither `apply-from-v1.2.0.patch` nor `apply-from-v1.2.1.patch` passed `git apply --check`; the visual layer was merged by hand (see `docs/VISUAL_ASSETS.md`). Changed files: `public/assets/mic-mogul/visual-v2/**` (493 SVGs + manifest), `src/ui/visualAssets.ts`, `src/ui/visualAssets.test.ts`, `src/ui/careerEvents.ts`, `src/ui/components/VisualArt.tsx`, `src/ui/art.tsx`, `src/ui/Shell.tsx`, `src/store/game.ts`, `src/ui/screens/{Business,World,Meta,Objective}.tsx`, `src/ui/components/market.tsx`, `tests/e2e/career.spec.ts`, docs.
| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | clean |
| Lint | `npm run lint` | 0 errors, 12 warnings (all pre-existing style warnings) |
| Build | `npm run build` | clean; dist 3.9 MB including art |
| Unit tests | `npm test` | **165 / 165 passed** (6 new in `visualAssets.test.ts`: 493 hashes and no scripts; every equipment item, sponsor, studio level and achievement has art; no portraits for real, licensed or Legend guests; studio layering follows owned gear; hostile ids return nothing; career moments only from real changes) |
| Browser tests | `npm run test:e2e` | **26 / 26 passed** (desktop + Pixel 7), including the new test: buy a mic → it appears in the studio and its label; publish the first episode → the recap shows the first-episode art and it loads; badges load; no failed art requests |
| Scripted visual check | `.scratch/visui.mjs`, desktop 1280 and phone 412 | studio + gear layer after purchase, 44 guest portraits, 2 sponsor logos, rival marks, 31 badges, news art; axe WCAG 2 AA 0 violations on Studio & gear and Rankings; 0 console errors; 0 failed requests; 0 broken images (12 badges on phone were lazy, and all loaded after scrolling) |
| Defects found and fixed | | (1) the week recap compared against the state when you pressed Next week, so things done mid-week (first episode, signing a sponsor, hiring) never showed; the store now keeps the start-of-week state. (2) "Inspect your studio" buttons did not show which area was selected. (3) Phone store table squeezed gear names; the name column now has a minimum width |

## 2.0 Phase 5 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / build | `npm run build` | clean |
| Unit tests | `npm test` | **159 / 159 passed** before the visual work (20 new in `phase5.test.ts`: even regional spread, templates valid, offline fallback, every trend bucket reachable, sanitising untrusted headlines, real imports invent no summaries or numbers, historical mode never shows future stories, scoop vs late, unverified stories risk corrections, correction gating, coverage recorded on publish, emergency episode, story guests never protected people, source registry and owner approval gate, GDELT parse and clustering on a fixture, v13→v14 migration, determinism with imports, credible bots cover stories) |
| Browser tests | `npm run test:e2e` | 22 / 24 at first: light-theme warning colour failed contrast (4.31:1); `--warn` darkened to #8f5206 (5.45:1); then 24 / 24 |
| Newsroom UI | `.scratch/newsui.mjs`, desktop and phone, In-depth and Quick | real headlines with GDELT attribution and links, unconfirmed labels, brief with fictional guests, correction, "Cover it now" opens the recording on that topic, Home story card in both modes; axe 0; no console errors |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | **61.3% wins** (Phase 4: 65.0%), bankruptcy 0%; balanced 83.3, grinder 33.3, sensational 33.3, credible 72.7, networker 100, left 72.7, right 36.4 |
| Political symmetry | `npm run lean-check -- 40 0` | left 17 vs right 16 wins; discordant pairs 6 vs 5 |
| Live source | GDELT | approved by the owner (Brendan) on 2026-12-12; adapter tested on fixtures only (the build environment cannot reach api.gdeltproject.org) |

## 2.0 Phase 4 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / build | `npm run build` | clean |
| Unit tests | `npm test` | **139 / 139 passed** (10 new in `phase4.test.ts`, including: partisan blocs are exact mirror pairs, mirrored episodes give mirrored bloc readings, centrists/independents/apolitical judge behaviour only, bloc booking factor, campaign limits and costs, candidate campaigns only during an election, investigations, v12→v13 migration, determinism). First run found unequal shares for the libertarian/populist pair (0.08 vs 0.10); fixed to 0.09 each |
| Browser tests | `npm run test:e2e` | **24 / 24 passed** |
| Politics UI (scripted browser check) | `.scratch/politicsui.mjs`, desktop 1280 and phone 412, In-depth and Quick | blocs and campaigns cards on Reputation & politics; starting and stopping a campaign works; candidate campaign disabled with a reason outside elections; Quick Home shows the 5 non-neutral blocs; axe WCAG 2 AA 0 violations; no console errors |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | **65.0% wins** (Phase 3: 58.8%), bankruptcy 0%; balanced 91.7, grinder 25, sensational 50, credible 90.9, networker 90.9, left 45.5, right 63.6. Upward drift noted in KNOWN_ISSUES; retune planned with the Phase 7 economy |
| Political symmetry | `npm run lean-check -- 40 0` | left 15 vs right 14 wins; discordant pairs 6 vs 5. The slight left lean seen after Phases 2–3 is gone |

## 2.0 Phase 3 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / build | `npm run build` | clean |
| Unit tests | `npm test` | **129 / 129 passed** (10 new in `phase3.test.ts`: rival exclusives block booking and expire, competing offers as visible factors, media-tour factor and novelty penalty, pitches arrive and become bookings with terms, stand-ins for a late cancellation, protected people never pitch or sign exclusives, rivalry builds and feud responses, topic clashes, v11→v12 migration, determinism) |
| Browser tests | `npx playwright test` | **24 / 24 passed** |
| Market UI (scripted browser check) | `.scratch/marketui.mjs`, desktop 1280 and phone 412 | feud card and pitches on the Dashboard, truce and "Book them" work, rival-release warning on Record; axe WCAG 2 AA 0 violations on Dashboard, Record and Rankings; no console errors |
| Balance fix | 56-career batches | first build 96.4% wins (pitches handed bots free guests, including the Legend's circle). Ablation: no pitches 51.8%, no feud responses 73.2%. Fix: the Legend's circle never pitch, pitchers are a step below your reach, pitches rarer, lean bots filter pitches by politics. After: 57.1% |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | **58.8% wins** (Phase 2: 55.0%), bankruptcy 0%; balanced 75, grinder 41.7, sensational 25, credible 63.6, networker 90.9, left 54.5, right 63.6 |
| Political symmetry | `npm run lean-check -- 40 0` | left 16 vs right 11; discordant pairs 9 vs 4 (p≈0.27). Three runs since Phase 2 lean slightly left; to be examined with the Phase 4 bloc work |

## 2.0 Phase 2 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / build | `npm run build` | clean |
| Unit tests | `npm test` | **119 / 119 passed** (16 new in `phase2.test.ts`: deterministic personas, none for protected people, claim truth mix, evidence walks back an exaggeration and raises accuracy, unchallenged false claim costs accuracy, unfair challenge costs fairness, contradiction needs research then exposes, no test without a claim, thread bonus, returning-guest opener, a year of life events, away/retired guests cannot be booked, early-support gratitude and booking factor, v10→v11 migration, career and weekly determinism) |
| Browser tests | `npx playwright test` | **24 / 24 passed** |
| Claim UI (scripted browser check) | `.scratch/claimui.mjs` on desktop 1280 and phone 412 | claim card, "Confront with the record" and "Chase that" shown; confront resolves the claim; axe WCAG 2 AA: 0 violations; no console errors |
| Sensational strategy | 40 careers, Phase 1 code vs Phase 2 | first Phase 2 build 6/40 (15%) vs Phase 1 11/40; unfair challenges now still make lively radio (engagement, viral) while costing fairness and credibility; after the fix 12/40 (30%) |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | 55.0% wins (80 careers; Phase 1 small batch 51.8%), bankruptcy 0%; balanced 75, grinder 41.7, sensational 41.7, credible 72.7, networker 90.9, left 36.4, right 27.3 |
| Political symmetry | `npm run lean-check -- 40 0` and `-- 40 40` | offset 0: left 16 vs right 10 (discordant 11 vs 5, p≈0.21); offset 40: left 19 vs right 16 (discordant 8 vs 5). Not significant either way |

## 2.0 Phase 1 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Baseline before 2.0 | build, `npm test`, `npx playwright test` | clean, 85/85, 24/24 (see AUDIT_2.0.md) |
| Type check / build | `npm run build` | clean |
| Unit tests | `npm test` | **103 / 103 passed** (18 new in `phase1.test.ts`: breaking vs saturated topics (>1.4× listeners), cold vs steady, guest demand and fees, framing signs and symmetry, endorse vs challenge on publish, every contract term and breach, held recordings, exclusives, living world over 330 weeks, coverage-dependent storyline ending, symmetric election candidates, v9→v10 migration, determinism) |
| Browser tests | `npx playwright test` | **24 / 24 passed** (first run found one new axe issue on the economy bar; fixed) |
| Small batch | `scripts/simulate.ts 56` | 51.8% wins (56 careers; v1.2.0 runs were 49–61% at this size), bankruptcy 0% |

_Last updated: 2026-12-12. Current release: **1.2.0 (more visual screens, Quick and In-depth play styles, sponsor-renewal fix). Remaining gaps are in KNOWN_ISSUES.md.**_

## 1.2.0 checks (actually executed on 2026-12-12)
| Check | Command | Result |
|---|---|---|
| Type check / build | `npm run build` | clean |
| Unit tests | `npm test` | **85 / 85 passed** (adds Quick-mode tests: migration, valid autopilot plan for every background, 3-year one-tap careers without exhaustion, determinism; guide skips planner/money steps) |
| Browser tests | `npm run test:e2e` | **24 / 24 passed** (adds a Quick-mode play-through on desktop and Pixel 7; WCAG AA axe scans of all screens in both themes) |
| Engine fingerprint | `.scratch` 3-career check | changed only because of the sponsor-renewal cap: `won:468486:106286 active:745303:7662402 active:1195164:12706702` |
| Batch balance | 4,410 careers (sharded) | 49.3% wins (same as before); by difficulty 85.8 / 70.2 / 41.6 / 31.4 / 17.6; backgrounds 43.3–54.3%; left 39.0 vs right 40.6 |
| Political symmetry | `npm run lean-check -- 40 0` | left 16 vs right 15 wins; discordant pairs 7 vs 6 |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | 61.3% wins (80 careers, noisy; was 58.8%) |
| Quick-mode strength | scripted one-tap player, 16 careers, normal | 14 / 16 won (median ~year 7); Quick is meant to be easier to play |
| Manual browser run | 8 weeks desktop, 6 weeks phone, Quick mode | no errors, no NaN/undefined text, no sideways scrolling |


## Test results (actually executed on 2026-12-12, after Phase 11)
| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc --noEmit` | clean |
| Production build | `npm run build` | succeeds, no warnings; relative asset paths (`base: './'`) so the build runs from any folder or a private link |
| Unit tests | `npm test` | **77 / 77 passed** (adds first-week guide and interview-flavour tests) |
| Browser tests | `npm run test:e2e` | **18 / 18 passed** (9 specs × desktop + Pixel 7 mobile, incl. the guide, and WCAG 2 AA axe scans of all 21 screens in both themes) |
| Background balance | 4,410 careers, fixed runner | every background 44–54% (details below) |
| Flavour is text-only | 3-career fingerprint before/after step 5 | identical (`won:468517:107077 active:745381:8253356 won:1401184:17095937`) |
| Political symmetry | `npm run lean-check -- 40 0` | left 17 vs right 15 wins; discordant pairs 7 vs 5 |
| Standard sim | `npm run simulate -- 80 1040 reports/sim.json` | 58.8% wins (80 careers, first three backgrounds only; noisy) |

## Phase 11 (polish) summary
- Fair starting backgrounds (below), private playable link (Claude artifact, owner-only), first-week guide, seeded portraits and covers, studio room, Web Audio sound effects, livelier interviews (see INTERVIEW_ENGINE.md). Save version 8.

### Earlier test results (after Phase 10)
| Check | Result |
|---|---|
| Unit / browser | 70 / 70, 16 / 16 |
| Batch balance | 10,000 careers (below) |

### Background balance pass (Phase 11, step 1)
- **Correction:** the "35% to 77%" background spread reported after Phase 10 was mostly a test artefact. The batch runner gave career *i* background `i % 21` and strategy `i % 7`; because 21 is a multiple of 7, every background was always played by one single strategy (athlete was always the strongest bot, "networker"). The runner now assigns backgrounds in blocks of 35 careers, so each background meets every strategy and difficulty equally.
- With the fixed runner (4,410 careers, 210 per background) the real spread was 37.6% (lawyer) to 57.1% (musician).
- Retuned: lawyer (day job 45→38 h, +interviewing, 5 contacts), politician (no public/press penalty, +industry and public rep, +interviewing, 8 contacts, milder history), tradesperson (day job 40→35 h, 4 contacts, small people skills), doctor (day job 48→45 h), corporate (4 contacts), musician (smaller audio/storytelling bonus, 4 contacts), veteran (smaller leadership/crisis bonus, 3 contacts).
- Result (same 4,410 seeds; unchanged backgrounds reuse their deterministic results, changed ones were re-run): **every background now wins 44–54%** (politician/teacher 44.3% … unemployed/journalist 54.3%). With 210 careers each, the standard error per background is about 3.4 points, so the remaining spread is within noise. Overall 49.3% wins; difficulty 86.3 / 69.3 / 41.7 / 30.8 / 18.6%; leftLean 38.9% vs rightLean 40.2%; bankruptcy 0.0%.

### 10,000-career batch after Phase 10 tuning
- Victory 48.6%, deadline 44.3%, bankruptcy 0.0%, crisis recovery 99.8%, Legend booked in 48.9%, median win in week 374 (~7 years), median peak ~555k.
- By difficulty (n≈2,000 each): beginner 85.9% · normal 68.8% · professional 44.5% · expert 27.3% · legendary 16.6%.
- By strategy (n≈1,430 each): networker 70.0%, balanced 55.6%, grinder 50.5%, credible 50.2%, leftLean 38.8%, sensational 38.7%, rightLean 36.8%. Left vs right differ by 2.0 points (standard error ~1.8); in the untuned baseline right led by 0.4. No systematic lean bias.
- By background: 35% (heir) to 77% (athlete). **Superseded:** this spread came from the runner pairing each background with one strategy; see the Phase 11 background pass above.
- Tuning between the baseline and final run: access offsets normal 0→+1, professional +7→+6, expert +10→+8, legendary +11→+9; athlete start fame 12→8, cash $30k→$20k, contacts 6→4; creator marketing 25→18, contacts 4→3; heir milder reputation penalties plus business/marketing skill; corporate, professional, teacher and journalist small skill boosts; journalist day job 35→30 h; entrepreneur contacts include tech. A 4,200-career check run in between gave 47.9%.

### 10,000-career baseline before tuning
- Victory 44.5%, bankruptcy 0.1%. Difficulty 85.2 / 72.7 / 39.0 / 17.4 / 8.3%. leftLean 33.6% vs rightLean 34.0%. Backgrounds 33% to 70% (same runner artefact).

### Batch simulation after Phase 8 (80 careers, 308 s)
- Victory 45%, deadline 51.3%, bankruptcy 0%, crisis recovery 99.6%, Legend booked in 45% of careers, median peak ~530k.
- By difficulty: beginner 76.2% · normal 64.7% · professional 28.6% · expert 21.4% · legendary 14.3%.
- By strategy (n≈11): balanced 66.7%, credible 54.5%, networker 54.5%, leftLean 45.5%, sensational 41.7%, grinder 33.3%, rightLean 18.2%. The runner gives each strategy the same 11 seeds every time, so the lean gap repeats; the 200-seed paired test (below) is the real symmetry check.
- Up from 42.5% after Phase 6: the guest-spot invitation adds Legend rapport (bots accept or decline at random).

### Batch simulation after Phase 6 (80 careers, 320 s)
- Victory 42.5%, deadline 53.8%, bankruptcy 0%, crisis recovery 100%, median peak listeners ~532k.
- By difficulty: beginner 71.4% · normal 58.8% · professional 28.6% · expert 21.4% · legendary 14.3%.
- By strategy (n≈11): networker 63.6%, balanced 58.3%, credible 45.5%, leftLean 45.5%, sensational 33.3%, grinder 33.3%, rightLean 18.2%.
- The 27-point lean gap in this run prompted a dedicated paired test: 200 seeds, each played once left and once right with everything else identical. Left won 89, right 81 (44.5% vs 40.5%). Of the seeds where only one side won, 35 went left and 34 went right, so there is no sign of a systematic bias; the n≈11 gap is noise. Right-leaning careers reached higher average peak audiences in 3 of the 5 batches. Content checks over 200 seeds: the Legend's economic lean averages −0.04 (105 left, 95 right) and the Legend's circle −0.01.
- Overall wins fell from 50% (Phase 5) to 42.5%, mainly because rivals now poach bookings and the ad market can dip. Phase 10 will retune with a much larger run.

### Batch simulation after Phase 5 (80 careers)
- Victory 50%. By difficulty: beginner 81% · normal 82.4% · professional 35.7% · expert 28.6% · legendary 0% (legendary offset then lowered from +13 to +11).
- A 40-career A/B with business features switched off won 62.5% vs 72.5% with them, so the access threshold went from 72 to 74.

### Batch simulation after Phase 4 (80 careers)
- Victory 52.5%, deadline 45%, bankruptcy 0%, crisis recovery 99.3%.
- By difficulty: beginner 90.5% · normal 76.5% · professional 35.7% · expert 28.6% · legendary 7.1%.
- By strategy (n≈11): networker 81.8%, credible 72.7%, balanced 50%, rightLean 54.5%, leftLean 45.5%, sensational 41.7%, grinder 25%.

### Batch simulation after Phase 3 (80 careers, difficulty access offsets retuned to +7/+10/+13)
- Victory 53.8%, deadline 43.8%, bankruptcy 0%, median peak listeners ~571k.
- By difficulty: beginner 81% · normal 82.4% · professional 50% · expert 28.6% · legendary 7.1%.
- By strategy (n≈11 each): networker 81.8%, credible 72.7%, balanced 58.3%, rightLean 54.5%, leftLean 45.5%, sensational 33.3%, grinder 33.3%. The 9-point lean gap flipped direction versus Phase 2 (where both were 54.5%), so it looks like sample noise; a larger run is planned for Phase 10.
- Before retuning, the first Phase 3 run hit 62.5% overall with expert at 64%. Revelation and prep bonuses were reduced and the harder difficulties' access thresholds raised.

### Batch simulation after Phase 2 (80 careers, 264 s)
- Victory 50%, deadline 45%, bankruptcy 0%, crisis recovery 100%.
- By difficulty: beginner 76.2% · normal 76.5% · professional 50% · expert 21.4% · legendary 7.1%.
- By strategy (n≈11 each): networker 72.7%, balanced 58.3%, leftLean 54.5%, rightLean 54.5%, sensational 41.7%, credible 36.4%, grinder 33.3%.

### Batch simulation at Phase 1 (80 careers, max 20 in-game years)
- Victory 51.3%, losses 48.8% (deadline 46.3%, bankruptcy 0%), median win week 862, median peak listeners ~339k, crisis recovery 99.4%.
- By difficulty: beginner 81% · normal 70.6% · professional 50% · expert 28.6% · legendary 7.1%.
- By strategy (n≈11 each, noisy): credible/networker/rightLean 63.6%, balanced/sensational 50%, leftLean 36.4%, grinder 33.3%. The left/right gap is within noise at this sample size and needs a larger run (see KNOWN_ISSUES).
- The 10,000-career target from the spec has **not** been run yet.

## Completed
- Deterministic engine: seeded RNG in state, pure `apply()`, versioned saves with migrations and validation, import/export, 3 localStorage slots + autosave.
- New career wizard: name, show, 22 categories, 11 formats, 20 backgrounds, 5 difficulties, starting city/politics, randomised personal history (hidden until discovered).
- Weekly loop: 168-hour time planner, burnout, skills with diminishing returns, day job, research bank, networking.
- Guests: 500 fictional guests (23 archetypes) with personality, politics, fees, agents, dealbreakers, relationship graph; booking with factor breakdown, counter-offers, anti-spam, referrals, memory of past treatment.
- Interviews: round-based with question categories, trust meter, walkouts, free-text question classifier, solo episodes, publish/discard, episode metrics.
- Audience: 20 segments with per-segment appeal, growth, churn, fatigue, trust; analytics screens with charts.
- Reputation (13 groups), 10 public traits, fame, influence, 13-axis politics with symmetric scoring.
- Finance: ledger, sponsors (56), equipment (52), 7 studio levels, credit and debt, insolvency, valuation.
- Competitors: 100 fictional shows incl. the Legend's show, rankings and category charts.
- Crises: personal-history discovery, 7 response options, escalation; world events (50) and decisions (21); news feed and tips.
- Endgame: access score (9 weighted parts), gates, 4 paths, negotiated terms, cancellations and reschedules, final interview evaluation, cooldown after failure. Victory and loss screens.
- 31 achievements; 22 UI screens; dark/light theme; keyboard shortcut Alt+N; mobile layout.

## Completed in Phase 2
- Guest-to-guest feuds and alliances (seeded, public or private) that change booking odds for 12 weeks after an appearance.
- Right-of-reply requests from rivals; bridge-building when both sides are hosted fairly; new public feuds in the news.
- Public praise and criticism from guests, rippling to their allies.
- Symmetric hot-button stance moments, viewpoint diversity score, tone whiplash.
- Save version 2 with migration from version 1 (tested).

## Completed in Phase 3
- Prep packs (background dossier, opposition research, fact sheet, pre-interview call), up to 2 per booking, costing energy.
- Hidden guest stories that trigger a one-time revelation when the right question meets enough trust.
- Call-back action, clip-moment detection (clips beyond real moments count 30%), and a "read the room" cue.
- Save version 3.

## Completed in Phase 4
- Fictional outlets with mirrored leans; crisis phases with timing effects; coverage in the news feed.
- Episode-driven scandals (platforming backlash, factual errors, out-of-context clips).
- On-air corrections; defamation suits (yours and against you) with weekly fees, settlement and verdicts; sponsor ultimatums.
- Save version 4.

## Completed in Phase 5
- Company screen: staff (7 roles, morale, raises, firing), co-host, cross-promotion, joining or founding a network, merch tiers, live tours.
- Production quality now updates every week (it previously only updated when equipment changed), so technical skill growth counts.
- Base access threshold raised from 72 to 74; legendary offset set to +11.
- Save version 5.

## Completed in Phase 6
- Career events: 203 (55 personal-history templates, 92 world events, 56 decisions), all unique ids, checked by a unit test.
- Ad market cycle (a slow random walk between 75% and 125% of normal ad rates), shown on the Finance screen.
- Rival shows poach your future bookings when they are slightly bigger and aggressive; copycat shows crowd a theme after you have a viral episode.
- Every operating cash movement (events, business, crises, lawsuits, sponsors) now goes through one ledger, so the weekly statement always adds up; a unit test checks it.
- `scripts/lean-check.ts`: paired political-symmetry check.

## Completed in Phase 7
- Custom guest packs: a local JSON file chosen on the New career screen adds up to 100 fictional guests, validated field by field, deterministic, stored in the save (save version 6). Example in `examples/custom-guests.pack.json`; format in `CONTENT_PACKS.md`.
- Licensed-data registry: `DATA_SOURCE_RECORDS` (empty) plus `realPersonBlocked()`; a real person in a pack loads only with the build flag, an approved source and a granted license. None exist, so real people are always skipped in this build.
- Protected people (the Legend and any real person): no feuds, endorsements, criticism, invented stories, scandals, poaching or co-host offers. Tested over a 300-week career.
- Settings shows loaded packs and the number of approved data sources (none).
- One side effect: the Legend no longer has a hidden "revelation" story, so the final interview can't trigger one. A 3-career spot check showed slightly lower peak audiences after winning (e.g. 352k → 338k) and identical win/cash results.
- No real-world data was added. Live-world and historical modes stay disabled until the owner approves a licensed source.

## Completed in Phase 8
- The road to the Legend: being noticed, an optional guest spot on the Legend's show, booking, interview, shown as a 4-step track on the Objective screen.
- Legacy mode after victory: keep playing with no deadline, 8 legacy goals (including a return visit from the Legend), retire at any time, legacy score on the victory screen. Later setbacks retire you as a winner.
- Save version 7 with migration from 6 (tested).

## Completed in Phase 9
- Code-splitting: every screen loads on first visit; React and the charts library are separate long-lived chunks. Vite's size warning is gone.
- Colour contrast: light theme uses white text on amber/red fills (new `--on-accent` colour); locked achievements no longer fade below contrast. All 21 screens pass axe WCAG 2 A/AA, colour contrast included, in both themes on desktop and mobile.
- Keyboard: scrollable tables, lists and the main area are focusable so keyboard users can scroll them.
- Simulation speed: a 20-year bot career went from ~4.1 s to ~1.0 s by removing quadratic scans (rival guest booking, suggestions, tie lookups). Results are identical before and after (3-career fingerprint check).

## Completed in Phase 10
- Career stages, ventures, tax, investors, refinancing, lifestyle creep, life storylines, industry events, two-guest panels and live debates, delegation, multi-week simulation with auto-pauses (docs/BUSINESS_EMPIRE.md).

## Completed in Phase 11
- The twelve-step road to the final interview, the pitch meeting, extended preparation, the final interview as a unique event, and its consequences (docs/ENDGAME.md).

## Completed in Phase 12
- Relationship map, career timeline, booking calendar, breaking-news alert; tablet browser tests; screen map in docs/UI_DESIGN.md.

## Completed in Phase 13
- Retune (final interview, late money), 10,000-career batch, balance report, save migration guide, human playtest plan, release readiness, project ZIP and ChatGPT export.

## Partial
- Influence engine: tracked and shown, few mechanics depend on it yet.
- Translations: not started (English only).

## Outstanding (by phase)
- Real-world data itself: none; needs a licensed source and owner approval (hooks are in place).
- Deployment: needs the owner's approval.
- Optional cloud saves (Supabase) — not started; not required for local play.

## Blockers
- None. Code is on GitHub at cdnpublicstandard/Mic-mogul (main).

## Next actions
1. Owner decisions: repo visibility, any public deployment, any licensed real-person content.
2. Optional: narrow the background spread; translations; cloud saves.
