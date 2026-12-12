# News engine (2.0 Phase 5)

The newsroom turns news into podcast decisions: what to follow, how much to research, when to go on air, and who could talk about it. Code: `src/engine/systems/newsroom.ts` (pure, deterministic), `src/engine/content/newsgen.ts`, `regions.ts`, `newsKeywords.ts`; browser-side source adapters in `src/news/`; UI in `src/ui/components/newsroom.tsx` (News & trends screen, a "Story to cover" card on Home, a coverage note on the publish screen).

## World modes
| Mode | Where stories come from | Notes |
|---|---|---|
| 🧪 Simulated (default) | Generated in-game from 62 templates | Every place, company, team and person is invented. Fully offline. Stories rotate evenly through seven world regions (a test checks the spread is exactly even). |
| 📡 Live | A permitted, free source adapter in the browser (GDELT) | Real headline, outlet, link, timestamps and the provider's counts only. No summaries or facts are added. If nothing real arrives for two weeks, simulated stories fill in (the offline fallback). GDELT was approved by the owner on 2026-12-12 (see DATA_SOURCES.md). |
| 📚 Historical | A dated snapshot file the player loads | Week N releases only stories dated before the in-game date for week N, never later ones (tested). No snapshot ships with the game. |

The engine never fetches anything. Real stories enter through the `importStories` action as data, so saves replay deterministically.

## Story lifecycle
Each story has a topic (one of the 110 game topics; real headlines are filed by keyword), a region, provenance, sources (outlet, link, published/fetched times), indicators, heat, momentum, a deadline, rivals covering it, and your research.
- **Measured vs gameplay.** For real stories, article/outlet/region/language counts come from the provider and are labelled "measured". For simulated stories they are labelled "simulated". Heat, deadlines, rival interest and research are always gameplay scores, and the UI says so.
- **Simulated stories** rise and fade on a life curve (peak in week 1, ×0.72 a week after). Scheduled ("upcoming") ones build toward their date. First reports may be true, partly true or false (hidden until your research reaches 60%).
- **Real stories** are never given invented developments: interest simply fades ×0.8 a week. "Confirmed" means two or more outlets reported it.
- **Rivals** in the same category (or news shows) pick up hot stories each week; a crowded story is worth less.
- Hot stories raise the popularity of their topic, which ties into topic heat (Phase 1).

## Trend buckets (explainable)
Breaking, Rising, Worldwide, Established, Declining, Oversaturated, Emerging, Underreported, Upcoming. Every story shows the reason for its bucket ("Heat up 9 this week", "5 rival shows already cover it", "Reported in 5 regions", "Heat 60 but only 1 outlet and 0 rival shows"). The dashboard filters by bucket, by region, and by stories you follow.

## What you can do with a story
- **Follow** (up to 6): research grows each week from your research skill and any researcher or producer you assign.
- **Commission research** (cash, scales with heat): +35% at once.
- **Make it the next episode**: your next episode on that topic covers it. Following is enough if the topic matches.
- **Cover it now**: records a solo episode on it right away; with no studio time left, an **emergency episode** ($250, 12 energy, once a week).
- **Brief & guests**: questions worth asking, the coverage window, business appeal, risks, rivals on it, and fictional guests who could talk about the topic. Guests are offered as commentators on the topic; nobody is presented as part of the story, and real people are never matched to news.
- **Issue a correction** after coverage that needed one: recovers some accuracy, honesty and journalist trust.

## Speed versus accuracy
Timing at release: **scoop** (fresh and no rivals) +14 viral, **early** +9, **on time** +4, **late** −2, scaled by heat and reduced by up to 60% for crowding. Research ≥ 60% adds credibility and accuracy. Without it there is a correction risk: simulated false reports about 75%, partly true 35%, true 4%; real unconfirmed stories 20%, confirmed 5% (shrinking as research grows). For real stories a correction means "you got ahead of the facts (in the game)"; it never says anything about whether the real report was true.

## Safety
- Imported text is untrusted: markup and control characters stripped, length-capped, only http(s) links without credentials, numbers clamped, at most 200 items per import, rendered as plain text, links open with `noopener noreferrer nofollow`.
- No credentials are used. Sources needing a key would need a server-side proxy (not built); nothing secret is ever put in browser code or saves.
- The source registry (`src/news/registry.ts`) lists every source named in the spec with its permission status; only free, permitted sources with an owner-approved record in `licensing.ts` can be fetched. Paid or licensed sources are listed but off.
- Rate limits and caching: at most one fetch every 5 minutes, 6 seconds between requests, 30-minute cache, 15-second timeout. Any failure falls back to simulated stories.
- Nothing in the game suggests a player's show changed real events.

## Automated players
Bots follow the hottest story in their interests (sensational bots chase the hottest story anywhere), credible bots commission research and wait for 60% before covering, and solo episodes cover a ready story. Quick mode's autopilot follows the top story in your interests, and Home shows a one-tap "Story to cover".
