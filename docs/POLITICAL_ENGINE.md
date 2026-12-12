# Political engine
- 13 axes in −1..1 (economic, social, cultural, institutional trust, establishment, civil liberties, internationalism, environment, populism, engagement, openness, evidence, partisanship).
- Public identity is an exponential moving average of published episodes' slant.
- Booking uses distance on 7 key axes; audience segments react to distance from their own vector.
- **Stance moments (Phase 2):** about twice a year, once you have 5k+ listeners, a fictional hot-button debate asks for your take. Side A and side B have exactly mirrored effects (tested); "lay out both sides" raises fairness and openness; silence does nothing.
- **Viewpoint diversity:** spread of political lean across your last 20 guests (0–100, either direction counts). High diversity slowly builds journalist and political-group reputation; very low diversity erodes independence. Shown on the Reputation screen.
- **Whiplash:** after 12+ episodes, an episode far from your established identity costs some listeners and trust, whatever the direction.
- No ideology is required to win. Unit tests check booking symmetry, balanced segment pool and mirrored stance effects.

## 2.0: framing (`systems/framing.ts`)
Public political identity now comes from what the host does, not who the guest is. Each move adds to a stance tally: neutral (friendly, personal, humour, letting them talk), challenge (challenging, adversarial), investigate (investigative, evidence), endorse ("👍 Agree"), promote ("📣 Promote"), and voiced host opinions (political questions). The episode is framed as neutral, challenge, endorse, investigate or promote.

The published slant = guest position × weight (0.14 baseline association, + endorse share × 0.75, + promote share × 1.0, − challenge share × 0.45, − investigate share × 0.1) + host outlook × share of voiced opinions + topic slant × 0.25. Endorsing and promoting raise the partisanship signal; neutral and investigative interviews raise openness; investigating raises the evidence signal. Reputation: challenge → independence up (fairness up if the guest still felt fairly treated); endorse/promote → independence down (more for contested guests); investigate → accuracy and independence up; neutral → fairness up. A mirrored guest always produces a mirrored slant (tested).
