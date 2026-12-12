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

## 2.0: audience blocs (`content/blocs.ts`, `systems/blocs.ts`)
Seven fictional audience blocs keep a standing with your show from −100 (hostile) to 100 (fans): Progressives and Conservatives (16% each), Libertarians and Populists (9% each), Centrists (18%), Independent sceptics (12%) and people Not into politics (20%). The four partisan blocs are two exact mirror pairs: same share, same political weight, negated centre vector (a test checks this). The other three have no direction at all; they judge behaviour only:
- **Partisan blocs** react to the episode's published slant toward their centre (×9 × how political they are), and to framing: challenging a guest from their side costs a little, challenging the other side earns a little, and vice versa for endorsing.
- **Centrists** like low political intensity and even-handed framing; they dislike endorsing or promoting.
- **Independent sceptics** reward tough questions to famous or powerful guests (fame ≥ 50), fact-checks (×2.5) and investigations, and punish misinformation (−4).
- **Not into politics** like entertainment and low intensity.

Each episode moves standing by 60% of the reading, damped as a bloc nears its extreme; standing fades 1.5% a week. Effects: each audience segment's appeal shifts by up to ±6% according to its bloc mix; guests from a partisan bloc get a visible booking factor ("X distrust your show", down to −12, or "X like your show", up to +6). The Reputation screen shows a centred bar per bloc; Quick mode shows the non-neutral ones on Home.
