# Interview engine

## Turns
Each turn the player asks a question from a category (friendly, personal, investigative, challenging, humorous, philosophical, technical, political, controversial, emotional, adversarial, evidence-based), types one (classified by `classifyQuestion`), or uses an action: follow up, call back, request evidence, let them talk, interrupt, change topic, end early. Guest personality, in-interview trust, host skills, preparation, theme fit and repetition decide the effect. Trust collapsing ends in a walkout.

## Phase 3 additions — `systems/prep.ts`
- **Prep packs** (up to 2 per booking, each costs energy, can be done any week before recording):
  - Background dossier: personal/emotional questions land better; may reveal a hint about the guest's hidden story.
  - Opposition research: challenging/adversarial questions cost less satisfaction and add credibility.
  - Fact sheet: evidence/technical questions give 40% more information.
  - Pre-interview call: +6 starting trust.
- **Hidden stories (revelations):** ~80% of guests have one, deterministic per career. Asking the right category on the right topic once trust is high enough triggers a one-time revelation: big information, engagement and viral boosts, and a guaranteed clip moment.
- **Call back:** once per interview, from segment 4, if an earlier answer was strong. Adds engagement, information and trust.
- **Clip moments:** turns with high viral or engagement are flagged. At publish, clips cut from real moments count fully; extra clips count 30%.
- **Reading the room:** a text cue about the guest's comfort, sharper with higher emotional intelligence.

## Phase 11 additions — livelier interviews (`content/reactions.ts`)
- **Reactions:** about 90 answer lines grouped by question type (warm, tough, facts, play, flow) × how the answer landed (good, ok, bad), naming the topic. On good answers fictional guests sometimes add a persona aside for their field (23 guest types).
- **Viral moments:** a clip moment from a fictional guest gets an invented, generic pull quote about the topic, shown in the transcript.
- **Streaks:** three good answers in a row (or three bad) add a note in the transcript.
- **Highlights:** each published episode keeps its memorable moment (a revelation, else the strongest quote, else the best clip). It shows in the episode list and as "Moment of the week" in the weekly recap.
- **Text only:** flavour text uses its own seeded stream (`hashSeed(seed:week:booking:round:flavour)`), and the original random draw is kept, so simulation results are byte-identical with and without it (checked with a 3-career fingerprint).
- **Protected guests** (licensed real people and the Legend) get only neutral, behaviour-free lines: no persona asides and no invented quotes. Their portraits are initials, not drawn faces.

All numbers come from the engine. Any future AI text may only rewrite the wording of questions and answers.
