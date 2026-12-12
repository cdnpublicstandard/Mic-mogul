# Known issues

- **Balance:** bots never go bankrupt (0% in 80 careers); late-game cash grows into the tens of millions with little to spend it on.
- **Balance:** strategy spread (grinder 33% vs networker 64%) is wide. Per-strategy numbers in the 80-career run use ~11 careers each and swing a lot; the left/right check uses a 200-seed paired test instead (no bias found).
- **Balance:** overall win rate dipped to 42.5% after Phase 6; professional/expert/legendary are 29/21/14%. Retune in Phase 10.
- **Balance:** a career with the "unemployed" background loses ~$1.7k/month early and the dashboard shows no runway warning.
- **Balance:** bots recover from ~99% of crises because they investigate first and always pick the matching response; human players will do worse. The sensational strategy's peak audience (up to ~7M) is high.
- **Performance:** the charts library is a 469 kB chunk (131 kB gzipped), loaded when a chart screen first opens.
- **Accessibility:** automated WCAG 2 AA checks (axe) pass on all 21 screens in both themes; no manual screen-reader pass has been done yet.
- **Not built:** translations (i18n). All text is English; numbers and money use fixed English formatting.
- **Not built:** cloud saves, AI text generation, real-world data. These are not shown as working in the UI.
