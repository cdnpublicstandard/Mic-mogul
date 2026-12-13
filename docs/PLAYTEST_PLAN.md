# Human playtest plan

Automated runs (unit tests, browser tests and 10,000 bot careers) show that the game works, is balanced for scripted strategies and does not crash. They do **not** show that the game is fun, clear or fair to a person. This plan covers what only people can tell us.

## Goals
1. **First hour:** can a new player start a career, record, publish and understand why their numbers moved, without help?
2. **Mode fit:** do Quick and In-depth players each find the right amount to do?
3. **Mid-game pacing:** does the game stay interesting between roughly 1,000 and 100,000 listeners, where careers are longest?
4. **The final interview:** does it feel like a unique event that reflects the player's career, and is it hard but fair (players understand why they missed and what to do next)?
5. **Fairness and tone:** do players of different political views feel the game treats their views evenly? Does any content feel like it is about real people?
6. **Devices and access:** does it work on a phone, a tablet and a desktop, with a keyboard only and with a screen reader?

## Who
- 12–20 players in three rounds of 4–7.
- Mix: people who play management sims, podcast listeners who rarely play games, and at least two people who use a screen reader or keyboard only.
- A spread of self-described political views (asked only as an optional, anonymous question, never required).
- Adults only. Get written consent to record the screen and voice; no personal data goes into saves or reports.

## Setup
- Private build only (the owner's private play link or a local `npm run preview`). No public deployment without the owner's approval.
- Fresh browser profile per session; difficulty and mode chosen by the player.
- Facilitator script: introduce the game in one sentence, then stay quiet. Answer only "what would you do if I weren't here?" until the session ends.

## Sessions
| Round | Length | Focus | Tasks |
|---|---|---|---|
| 1 | 60 min | First hour | Start a career (half Quick, half In-depth), play until the first sponsor or 10 weeks, think aloud. |
| 2 | 2 × 60 min, a week apart | Mid-game and saves | Load a prepared save at about 20,000 listeners; play, then come back a week later to the same save. Try a venture, a panel and a month skip. |
| 3 | 90 min | Endgame | Load a prepared save one step from the final interview (one per career level and target); play the pitch, prepare and record the final interview. |

Prepared saves are made with the same scripts the browser tests use (`tests/e2e/career.spec.ts` shows how) and are fictional throughout.

## What we measure
- **Task success and time:** first episode published, first guest booked, first sponsor signed, final interview recorded.
- **Confusion points:** every moment the player says "what?" or hunts for something for more than 30 seconds (from the recording).
- **Questionnaire after each session (1–7 scales):** fun, clarity, sense of progress, fairness of the final interview, would play again, felt politically even-handed. Plus open questions: best moment, worst moment, what would you change.
- **Telemetry:** none is built in. Facilitators note the week reached, listeners, cash and how many final-interview attempts, from the save file the player exports at the end (with consent).

## Success thresholds for a release candidate
- 80% of first-time players publish an episode within 10 minutes without help.
- Median "fun" score 5 or higher; no group (Quick, In-depth, screen-reader users) below 4.
- At least 70% of endgame testers say the final interview felt different from an ordinary interview, and at least 70% of those who missed it can say why.
- No tester believes a character or show is a real person or that the game endorses a political side.
- No blocking accessibility problem in any round.

## After each round
1. Log each problem in `docs/KNOWN_ISSUES.md` with how many testers hit it.
2. Fix the top problems, rerun `npm test`, `npm run test:e2e` and the 80-career sim, and record results in `docs/PROGRESS.md`.
3. Only then run the next round with new players.
