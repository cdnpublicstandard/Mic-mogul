# Known issues

- **Visual library:** neither supplied patch applied to this codebase, so the art was merged by hand; the packages' Studio Kit gameplay was not merged. 4 promotional WebP photos with unverified rights are not in the repository. Future-concept art (concept gear, property, most environments, 9 badges, 11 career events) is not shown until its systems exist. The week recap compares against the state at the start of the week, which resets if you reload mid-week. On phones the equipment store table scrolls sideways.
- **2.0 guests:** guests with a booked date are never sent away or retired (they can still cancel through the normal cancellation roll). Guest-run podcasts become ordinary rival shows (no special behaviour yet).
- **2.0 market:** co-hosts and partnerships are unchanged from 1.x in this phase (the spec's co-host depth is planned for Phase 5's business work). You cannot counter a rival's competing offer directly; offering a fee, edit approval, travel or the topics they want is how you compete.
- **2.0 newsroom:** Live mode uses GDELT (owner-approved 2026-12-12). The GDELT adapter is tested only against offline fixtures (this build environment cannot reach api.gdeltproject.org), and browsers may block the request if GDELT does not send CORS headers; the private play link may also block outside requests. Either way the game falls back to simulated stories. No historical snapshot ships with the game. Live debates, live broadcasts and documentaries are planned for Phase 9. Simulated story text comes from 62 templates, so long careers repeat shapes. Keyed sources would need a server-side proxy, which is not built.
- **2.0 blocs and influence:** bloc standing does not yet affect sponsors directly (only through audience appeal and booking). Campaign targets are fictional lists; investigations pick from fictional companies and active storylines. The browser tests do not click through a campaign; a scripted browser check did (see PROGRESS.md).
- **2.0 balance drift:** the standard 80-career bot run has risen each phase (51.8% → 55.0% → 58.8% → 65.0%), mostly in the balanced, credible and networker bots. The economy is reworked in Phase 7 (limited starting capital, real costs), and win rates will be retuned toward ~50% then, with a large batch.
- **2.0 interviews:** claims and threads use template text (10 claim shapes, 5 contradiction shapes, 6 thread hooks), so long careers will repeat phrasing. The browser tests do not yet click through a claim; a scripted browser check did (see PROGRESS.md).

- **Quick mode** is easier than In-depth: a scripted one-tap player won 14 of 16 normal careers. Its autopilot never takes network deals, co-hosts, cross-promotions or tours.
- **Quick mode** on phones: the live-read rings sit below the question cards, so you scroll to see them.
- **Balance:** bots almost never go bankrupt (0.0% in 10,000 careers); late-game cash grows into the tens of millions with little to spend it on.
- **Balance:** strategy spread in 10,000 careers is 37–70% (networker best, sensational and the two lean-restricted bots lowest).
- **Balance:** backgrounds win 44–54% for bots (210 careers each, about ±3.4 points of noise). The earlier 35–77% figure was a test-runner artefact, now fixed.
- **Balance:** a career with the "unemployed" background loses ~$1.7k/month early and the dashboard shows no runway warning.
- **Balance:** bots recover from ~99% of crises because they investigate first and always pick the matching response; human players will do worse. The sensational strategy's peak audience (up to ~7M) is high.
- **Performance:** the charts library is a 469 kB chunk (131 kB gzipped), loaded when a chart screen first opens.
- **Accessibility:** automated WCAG 2 AA checks (axe) pass on all 21 screens in both themes; no manual screen-reader pass has been done yet.
- **Not built:** translations (i18n). All text is English; numbers and money use fixed English formatting.
- **Not built:** cloud saves, AI text generation, real-world data. These are not shown as working in the UI.
