# Known issues

- **Balance:** bots never go bankrupt (0% in 80 careers); late-game cash grows into the tens of millions with little to spend it on.
- **Balance:** strategy spread (grinder 33% vs credible 64%) and left/right gap measured on ~11 careers each; not statistically meaningful yet.
- **Balance:** a career with the "unemployed" background loses ~$1.7k/month early and the dashboard shows no runway warning.
- **Balance:** bots recover from ~99% of crises because they investigate first and always pick the matching response; human players will do worse. The sensational strategy's peak audience (up to ~7M) is high.
- **Content:** ~106 career events vs 200 target; repeats are noticeable after ~5 in-game years.
- **Performance:** single 967 kB JS bundle; no code-splitting yet. A 20-year bot career takes ~3–5 s.
- **Accessibility:** colour contrast not audited (excluded from the axe test).
- **Tests:** Playwright config points at a system Chrome path; other machines need to change it.
- **Not built:** employees, co-hosts, partnerships, media network, cloud saves, AI text generation, real-world data. These are not shown as working in the UI.
