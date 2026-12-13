# Testing and balancing report (2.0)

Date: 2026-12-13, code at the 2.0 Phase 13 retune (commit 9bf74da). Every number below comes from runs that actually executed; raw summaries are in `reports/`.

**What this does and doesn't show.** Bots follow seven scripted strategies. Their results show that the rules are stable, that no single strategy or political leaning wins by construction, and that the final interview is a real hurdle. They do not show that the game is fun or that people will find the same balance; that needs human playtests (`docs/PLAYTEST_PLAN.md`).

## 10,000-career batch
Command: `scripts/sim-shards.sh 10000 250 <dir> 4` then `npx tsx scripts/merge-sims.ts reports/sim-10k.json <dir>/shard-*.json`; detailed breakdown from `.scratch/report10k.py` saved as `reports/sim-10k-report.txt`. 40 shards, about 90 minutes on 4 cores. Career *i* uses seed 1000+*i*, strategy *i* mod 7, difficulty (*i* div 7) mod 5 and background (*i* div 35) mod 21; each career runs up to 20 in-game years (1,040 weeks). Classic Legend path; the ten career targets are checked separately below.

| Measure | Result |
|---|---|
| Careers | 10,000, no crashes |
| Wins | **46.9%** (±1.0, 95% interval) |
| Bankruptcy | 0.06% |
| Reached the final interview | 51.5% |
| Booked it but never won | 457 careers (4.6%) |
| First attempt succeeds (of careers that booked) | **61.0%** |
| All attempts that succeed | 59.8% |
| Winners by attempts | 1: 3,141 · 2: 992 · 3: 351 · 4: 143 · 5+: 61 |
| Median week of victory | 527 (about year 10) |
| Average episode quality | 75.2 |
| Crises resolved | 99.8% (10.4 per career) |

### By strategy
| Strategy | Win % |
|---|---|
| networker | 78.4 |
| balanced | 61.7 |
| credible | 57.8 |
| rightLean | 42.1 |
| leftLean | 41.6 |
| grinder | 30.8 |
| sensational | 15.9 |

Relationship-building and credible play are rewarded; volume-only and sensational play are not, which is intended. No strategy wins every time.

### By difficulty
| Difficulty | Win % |
|---|---|
| beginner | 79.6 |
| normal | 63.5 |
| professional | 41.2 |
| expert | 28.9 |
| legendary | 21.1 |

### By background
All 21 backgrounds win between 36.9% (doctor) and 55.7% (comedian); each has 455–490 careers (±4.4–4.6 points). See `reports/sim-10k-report.txt`.

### Political symmetry
Left-leaning and right-leaning bots play the same strategy apart from their lean: **41.6% vs 42.1%** (difference −0.5 points, z = −0.27, not significant). The paired lean check (`npm run lean-check -- 40 0`, 40 seeds played both ways) gave 19 vs 11 wins with 14 vs 6 discordant pairs; at that sample size this is within noise (two-sided sign test p ≈ 0.12), and the 1,428-career comparison above is the stronger evidence. Unit tests also check that scoring is symmetric.

### Final interview (spec §27, §30)
Before Phase 13, every bot that booked the final interview won it on the first try. Now:
- the final guest has heard every question, so each move earns 62% as much (`LEGEND_PRESSURE`);
- the bar is satisfaction 75 / quality 79 on Normal (higher on harder difficulties);
- a miss means a 39-week wait, −20 trust, and a higher access bar next time (+4 per miss, up to +12).

Result: 39% of careers that reach it miss the first attempt, and 457 careers reached it but never won.

### Late-game money (spec §21)
| | Phase 9 | Phase 10 | Phase 13 (80 careers) | Phase 13 (10,000 careers) |
|---|---|---|---|---|
| Median end cash | $7.2M | $3.4M | $3.3M | $4.0M |
| Top 10% from | — | $24.6M | $18.5M | $22.5M |
| Top 1% from | — | — | — | $149M |
| Richest | $388M | $160M | $52.9M | $508M |

Ordinary careers end with a few million. The rare extreme cases (about 1 in 100) are 20-year careers that grow past 20 million listeners. That is larger than the Legend's own show, and they still miss the final interview on hard difficulties, so they keep earning for the full 20 years. This tail is a known issue (`docs/KNOWN_ISSUES.md`); the planned fix is to cap audience growth and advertiser demand at that size.

## Ten career targets (Career Expansion v3)
`.scratch/targets.ts` with 14 careers per target (two per strategy):

| Level | Target win % |
|---|---|
| Beginner (venture, kitchen, cosmos, skate, broadcast) | 86–93 |
| Expert (improv, court, street-art, cinema, songwriter) | 29–50 |

## Standard 80-career run (CLAUDE.md check)
`npm run simulate -- 80 1040` (run as 4 shards of 20, identical results): **52.5% wins**, 0% bankruptcy (`reports/sim.json`).

## Automated tests
| Suite | Result |
|---|---|
| Unit (`npm test`) | 279 / 279 passed |
| Browser (`npx playwright test`) | 50 / 50 passed: desktop, Pixel 7 phone, iPad tablet; axe WCAG 2 A/AA on every screen in both themes |
| Type check, lint, build | clean (lint warnings only) |

## Performance
Rival shows used to rescan every booking for each guest they considered. They now build the lists once per pick. A 20-year career dropped from 11.6 s to 3.0 s, and an 80-career check gave identical results before and after.
