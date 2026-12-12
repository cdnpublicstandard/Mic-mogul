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

## 2.0: conversation layer (`systems/conversation.ts`)
- **Claims.** Every fictional guest has up to three public claims about their topics (from `content/personas.ts`). Each is true, exaggerated or false; dishonest guests make more weak claims. The truth is hidden. When a guest makes a claim mid-answer, a "claim on the table" card appears with a clue: your fact sheet may flag it, strong research may say it sounds right, and research of 40+ or opposition research may turn up an earlier statement that contradicts it.
- **Testing a claim.** 📑 *Ask for evidence* is fair: a true claim holds up (information and credibility), an exaggeration is walked back, a false claim is exposed. ⚔️ *Challenge it* is a gamble: great against a weak claim (viral, credibility), but against a true claim it is *unfair* (credibility down, fairness down on publish, the guest resents it). 🗂️ *Confront with the record* appears only when your research found a contradiction; it exposes a false claim dramatically, or gives a thoughtful answer if they genuinely changed their mind.
- **Letting it pass.** If you ask something else, the claim stands on the record. False claims aired unchallenged cost accuracy and journalist standing at publish, and with a large audience can become a misinformation crisis about your show. Exposed claims raise accuracy and journalist standing; egotistical guests resent being tested, humble ones respect it.
- **Threads.** A good answer may open a thread ("hints at a falling-out nobody has written about"). Following up on the next turn pays a large information and engagement bonus; it fades after that.
- **Personality.** Humour, ego, intelligence, emotional intelligence, controversy tolerance and media strategy scale how each question type lands (`personaMods`).
- **Memory.** Returning guests open with a line that remembers last time (warmly, coolly, or warily if you fact-checked them).
- Bots and Quick mode's "Finish it for me" use only what the player can see (the clue), never the hidden truth.
- Protected guests (licensed real people and the Legend) make no claims and get no persona.
