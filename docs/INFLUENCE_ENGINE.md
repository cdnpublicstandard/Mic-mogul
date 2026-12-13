# Influence engine
Influence and fame drift weekly from listeners, rank and recent episode impact (see the reputation engine).

## 2.0: influence bank and campaigns (`systems/influence.ts`)
Each week you bank influence equal to a tenth of your influence score (cap 100). Once you have 5,000 listeners you can spend it on up to two campaigns at once. Starting needs twice the weekly cost banked; a campaign stalls if the bank runs dry. Everything is fictional and happens only inside the game; nothing suggests a real election, market or public opinion was affected.

| Campaign | Weeks | Cost / week | What it does |
|---|---|---|---|
| 🗳️ Back a candidate | 6 | 6 | Only while the fictional election is in primaries, campaign or final stage. Moves the race toward your candidate by reach × influence. The opposite partisan bloc resists (−3 standing a week), your candidate's bloc warms (+2), centrists (−1.5) and independents (−1) cool, independence slips |
| 📢 Champion a cause | 6 | 4 | Raises a topic's popularity, with diminishing returns on topics already high |
| 💝 Charity fundraiser | 4 | 3 | Raises money for a fictional charity; small goodwill with every bloc |
| 🛍️ Promote a product | 4 | 3 | Sponsorship income for a fictional product; costs independence and honesty |
| 🔍 Investigate a company | 8 | 5 | Progress from research skills; on completion a deterministic 55% chance of a scoop (fictional wrongdoing), which boosts the next episodes' virality (+12) and credibility (+5) for two weeks |

Repeating the same kind within a year weakens each new one (1 / (1 + 0.5n)). No campaign is needed to win. Bots: lean bots back their side's candidate, credible bots investigate, networkers run charities, grinders and sensational bots promote products, balanced bots champion a cause they care about.
