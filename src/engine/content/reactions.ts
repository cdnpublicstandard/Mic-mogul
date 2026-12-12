// Interview flavour text (Phase 11). All lines are invented and generic.
// Protected guests (licensed real people and the Legend) only ever get the neutral
// lines in NEUTRAL; persona quirks and invented quotes are for fictional guests only.

export type Mood = 'good' | 'ok' | 'bad'
export type QGroup = 'warm' | 'tough' | 'facts' | 'play' | 'flow'

export const Q_GROUP: Record<string, QGroup> = {
  friendly: 'warm', personal: 'warm', emotional: 'warm',
  challenging: 'tough', adversarial: 'tough', political: 'tough', controversial: 'tough', investigative: 'tough',
  evidence: 'facts', technical: 'facts', philosophical: 'facts',
  humorous: 'play',
  followup: 'flow', letTalk: 'flow', interrupt: 'flow', changeTopic: 'flow',
}

/** {g} = first name, {t} = topic in lower case. */
export const REACTIONS: Record<QGroup, Record<Mood, string[]>> = {
  warm: {
    good: [
      '{g} smiles and opens up about {t} in a way that feels like eavesdropping on a real conversation.',
      '{g} goes quiet for a beat, then answers with a warmth that fills the room.',
      '“I’ve never said this on a show,” {g} starts, and the story that follows is gold.',
      '{g} laughs at a memory, then tells it properly, detail by detail.',
    ],
    ok: [
      '{g} answers kindly, though it’s a story they’ve clearly told before.',
      '{g} keeps it pleasant and a little guarded.',
      '{g} gives a gentle, sincere answer that doesn’t quite go anywhere.',
    ],
    bad: [
      '{g} shifts in their seat. “That’s a bit personal for a first meeting.”',
      '{g} gives a polite non-answer and the warmth drains out of the room.',
      '{g} glances at their publicist off-mic before answering in one sentence.',
    ],
  },
  tough: {
    good: [
      '{g} grins. “Finally, a real question.” They take it head on and win the exchange.',
      '{g} pushes back hard on {t}, and the sparks make for riveting audio.',
      '{g} concedes a point, then lands a counterpunch you didn’t see coming.',
      'The tension is real, but {g} rises to it with a sharp, quotable answer.',
    ],
    ok: [
      '{g} parries with a practised line about {t}.',
      '{g} answers carefully, clearly weighing every word.',
      '{g} acknowledges the criticism without really engaging it.',
    ],
    bad: [
      '{g} stiffens. “I’m not sure that’s fair,” and the room cools noticeably.',
      '{g} folds their arms and gives you nothing.',
      '{g} looks irritated and challenges the premise of the question.',
      '{g} sighs. “We agreed we’d talk about other things.”',
    ],
  },
  facts: {
    good: [
      '{g} lays out the case on {t} so clearly that listeners will be quoting it at dinner.',
      '{g} brightens and walks through the details like a great teacher.',
      '{g} admits what nobody knows yet about {t}, which somehow makes them more convincing.',
    ],
    ok: [
      '{g} gives a thorough, slightly dry answer about {t}.',
      '{g} answers accurately, but it’s more lecture than conversation.',
      '{g} cites the usual sources and moves on.',
    ],
    bad: [
      '{g} gets lost in jargon and you can feel listeners drifting.',
      '{g} bristles at being asked to back it up.',
      '{g} stumbles, unsure of the numbers, and the moment gets awkward.',
    ],
  },
  play: {
    good: [
      '{g} cracks up, and the two of you riff for a minute that will clip beautifully.',
      '{g} fires back a joke even better than yours.',
      'The bit lands. {g} is wiping their eyes.',
    ],
    ok: [
      '{g} chuckles politely and steers back to {t}.',
      '{g} plays along for a moment.',
    ],
    bad: [
      'The joke misses. {g} offers a thin smile.',
      '{g} doesn’t find it funny, and lets you know.',
    ],
  },
  flow: {
    good: [
      '{g} takes the opening and runs with it, building to the best answer so far.',
      'Given room, {g} connects {t} to something unexpected and fascinating.',
      '{g} picks up the thread and the conversation finds a real rhythm.',
    ],
    ok: [
      '{g} keeps going, solid if unspectacular.',
      '{g} circles back to an earlier point.',
      '{g} adds a little more, then waits for your next question.',
    ],
    bad: [
      '{g} loses the thread. “Sorry, where was I?”',
      '{g} seems thrown by the change of pace.',
      'The rhythm stalls and there’s an awkward silence.',
    ],
  },
}

/** For protected guests: neutral, behaviour-free descriptions. */
export const NEUTRAL: Record<Mood, string[]> = {
  good: ['A strong exchange. The conversation is flowing.', 'This segment lands well with the audience.', 'An engaging answer that listeners will remember.'],
  ok: ['A steady exchange.', 'The conversation moves along.', 'A reasonable answer.'],
  bad: ['The exchange doesn’t land. The energy dips.', 'This segment feels flat.', 'An awkward moment in the conversation.'],
}

/** Persona asides, added sometimes on good answers (fictional guests only). */
export const PERSONA: Record<string, string[]> = {
  comedian: ['They do a voice. It works.', 'They turn it into a bit, then land the real point.'],
  actor: ['They act out the scene, playing every part.', 'They drop into a stage whisper for the punchline.'],
  musician: ['They hum the melody that changed their life.', 'They tap out a rhythm on the desk.'],
  athlete: ['They describe it like the last seconds of a final.', 'They talk about it like a training plan.'],
  scientist: ['They sketch it in the air with both hands.', '“Here’s the beautiful part,” they say.'],
  academic: ['They add a footnote that turns out to be the best part.', 'They thank you for the question, sincerely.'],
  historian: ['They connect it to a story from three centuries ago.', 'They bring the past alive in a few sentences.'],
  medical: ['They explain it the way they would to a nervous patient.', 'They share a case that stayed with them.'],
  tech: ['They describe the moment the prototype finally worked.', 'They predict where it’s heading in five years.'],
  entrepreneur: ['They admit the company nearly died twice.', 'They talk about the first customer by name.'],
  billionaire: ['They admit money didn’t fix what they hoped it would.', 'They talk about the deal that almost broke them.'],
  investor: ['They explain the bet everyone laughed at.', 'They give away a rule of thumb for free.'],
  executive: ['They describe the meeting where it all changed.', 'They admit what they’d do differently.'],
  economist: ['They make the numbers sound like a thriller.', 'They draw a surprising line from {t} to grocery prices.'],
  politician: ['They drop the talking points for a moment.', 'They tell a story from the campaign trail.'],
  formerLeader: ['They describe a decision made at 3 a.m.', 'They admit what the job cost them.'],
  journalist: ['They describe the source who changed everything.', 'They walk you through how the story broke.'],
  author: ['They read a line from memory.', 'They describe the chapter they almost cut.'],
  activist: ['They describe the first rally, when six people showed up.', 'They talk about the win nobody noticed.'],
  religious: ['They answer slowly, with real care.', 'They share a parable that fits perfectly.'],
  influencer: ['They admit what the camera never shows.', 'They talk about the post that changed their life.'],
  podcaster: ['They compliment your question, host to host.', 'They share a story from their own show’s early days.'],
  emerging: ['You can hear how much this moment means to them.', 'They speak fast, excited, and it’s infectious.'],
}

/** Invented pull quotes for viral moments with fictional guests. {t} = topic. */
export const QUOTES: string[] = [
  'Everyone gets {t} wrong because they start at the end.',
  'If {t} were easy, someone would have fixed it already.',
  'I was wrong about {t} for ten years, and it was the best thing that happened to me.',
  'Nobody wants to hear this, but {t} is mostly about patience.',
  'The day I stopped pretending about {t}, everything got easier.',
  'Half of what you’ve heard about {t} is marketing.',
  'You don’t understand {t} until it costs you something.',
  'My mother taught me more about {t} than any expert.',
  'The best decision I ever made about {t} looked like a mistake for a year.',
  'Ask me about {t} at two in the morning and you’ll get the real answer.',
  'Everyone talks about {t}. Almost nobody does the boring part.',
  'I failed at {t} in public, and it was the most useful thing I ever did.',
]

export const STREAK = [
  'The room is buzzing. This is turning into a special episode.',
  'Three great answers in a row. You can feel the episode coming together.',
  'You and your guest are completely in sync now.',
]

export const SLUMP = [
  'Three rough exchanges in a row. Time to change approach.',
  'The conversation is stuck. Try a different kind of question.',
]
