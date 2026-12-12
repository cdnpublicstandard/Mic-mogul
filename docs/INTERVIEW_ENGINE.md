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

All numbers come from the engine. Any future AI text may only rewrite the wording of questions and answers.
