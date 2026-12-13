/**
 * Quick Run story content (v2.3.0): fictional guest personalities, the stories they hold back,
 * follow-ups and recoveries, read-the-room cues, episode openers and the Legend's callbacks.
 *
 * Everything here is invented. Personalities and stories are only ever given to FICTIONAL guests.
 * Real people get the neutral "passion" thread (a topic they light up about, from their public work)
 * and safe, non-biographical lines: no private life, health, family, scandal or claims.
 */
import type { QRMove } from './quickRun'

/** {first} = guest's first name, {t} = the episode topic, {prev} = a previous guest, {ref} = who referred them. */

export interface Quirk {
  id: string
  /** Shown on the booking card so every fictional guest has a recognisable personality. */
  label: string
  icon: string
  intro: string[]
  /** Little in-character tags added to some answers. */
  tag: string[]
  /** What they hate: the move most likely to flop with them. */
  hates: QRMove
  /** What they love: nudges their style knobs. */
  loves: QRMove
}

export const QUIRKS: Quirk[] = [
  { id: 'storyteller', label: 'Storyteller', icon: '📖', loves: 'warm', hates: 'digging',
    intro: ['Before we start, did I ever tell you how I nearly missed this? No? Good, that’s a story for later.', 'I brought notes. I won’t use them. I never use them.', 'Okay. Where do I even begin. Actually, you begin. You’re the host.'],
    tag: ['Anyway, that’s the short version.', 'And that’s only half of it.', 'I could do an hour on that alone.', 'Long story. Longer than that, honestly.'] },
  { id: 'deadpan', label: 'Deadpan', icon: '😐', loves: 'play', hates: 'warm',
    intro: ['Thanks for having me. I’m thrilled. This is my thrilled face.', 'I was told there would be snacks. I see no snacks.', 'Hello. I’m told this is live. I’ve made peace with that.'],
    tag: ['I’m very excited about it. You can tell.', 'That was a joke. Probably.', 'Write that down. Don’t, actually.', 'Next question. Kidding. Mostly.'] },
  { id: 'hype', label: 'Hype machine', icon: '📣', loves: 'play', hates: 'digging',
    intro: ['LET’S GO! Sorry. Is the mic loud? I’m loud.', 'This is the best show. I tell everyone. I told my dentist.', 'Okay I had three coffees, let’s do this!'],
    tag: ['Let’s GO.', 'Huge. Massive. Enormous.', 'Put that on a T-shirt.', 'I’m getting chills, honestly.'] },
  { id: 'nervous', label: 'First-timer nerves', icon: '😅', loves: 'warm', hates: 'tough',
    intro: ['Sorry, is it on? It’s on. Okay. Hi. Hello.', 'I practised this in the car. The car loved it.', 'My mum is listening. Hi, Mum. Sorry. Go ahead.'],
    tag: ['Sorry, was that too long?', 'Is that okay? That’s okay.', 'Phew. Okay.', 'I can’t believe I said that out loud.'] },
  { id: 'professor', label: 'Professor', icon: '🎓', loves: 'digging', hates: 'play',
    intro: ['Happy to be here. I should warn you, I have diagrams.', 'I’ll try to keep the footnotes to a minimum.', 'Let’s be precise today. Within reason.'],
    tag: ['Which is, to be fair, a simplification.', 'There’s a paper on that. Several, actually.', 'Footnote: I could be wrong. I’m not.', 'Fascinating, isn’t it?'] },
  { id: 'scrapper', label: 'Scrapper', icon: '🥊', loves: 'tough', hates: 'warm',
    intro: ['Go on then. Ask me the hard stuff.', 'People say I’m difficult. I say I’m right.', 'I don’t do softballs. Fair warning.'],
    tag: ['Next.', 'And I’d say it again.', 'You can quote me.', 'Come at me.'] },
  { id: 'dreamer', label: 'Dreamer', icon: '🌙', loves: 'ideas', hates: 'digging',
    intro: ['I’ve been thinking about the future all morning. Sorry if I drift.', 'Do you ever look at a microphone and think about time?', 'Let’s go somewhere big today.'],
    tag: ['But who knows, really.', 'It keeps me up at night, in a good way.', 'That’s where it gets beautiful.', 'Imagine that.'] },
  { id: 'gossip', label: 'Gossip', icon: '🗣️', loves: 'play', hates: 'ideas',
    intro: ['Okay, I have tea. Not literally. Well, also literally.', 'I can’t name names. I will hint at names.', 'Is this off the record? It’s never off the record, is it.'],
    tag: ['You didn’t hear it from me.', 'Allegedly. Ha.', 'I’ve said too much. I’ll say more.', 'Anyway! Moving on.'] },
  { id: 'mentor', label: 'Mentor', icon: '🧭', loves: 'ideas', hates: 'tough',
    intro: ['Thank you for doing this. Shows like yours matter.', 'I like your questions already, and you haven’t asked any.', 'Let’s make this useful for someone listening.'],
    tag: ['If one person takes that away, that’s enough.', 'That’s what I tell every young person.', 'Be kind to yourself on that one.', 'It took me years to learn that.'] },
  { id: 'grinder', label: 'Grinder', icon: '⏱️', loves: 'digging', hates: 'ideas',
    intro: ['I’ve got a hard stop in forty minutes, so let’s be efficient.', 'I already did a workout and two calls today. Let’s go.', 'Ask me anything. Quickly.'],
    tag: ['Simple as that.', 'Reps. It’s always reps.', 'No shortcuts.', 'That’s the system.'] },
]
export const QUIRK_BY_ID = new Map(QUIRKS.map((q) => [q.id, q]))

/** A fictional guest's held-back story: hinted at when they warm up, told if you ask. */
export interface Arc {
  id: string
  kind: 'heart' | 'funny' | 'wild'
  /** Dropped into an answer once rapport is high enough. */
  hook: string
  /** The question you get to ask about it. */
  ask: string
  good: string
  ok: string
  bad: string
}

export const ARCS: Arc[] = [
  { id: 'van', kind: 'funny', hook: 'I lived in a van behind a bowling alley for a year, but that’s a whole other episode.', ask: 'Wait. Go back. You lived behind a bowling alley?',
    good: 'Fourteen months! The owner let me shower there if I fixed the pinsetter. I still can’t bowl, but I can fix anything with a coat hanger and a prayer.', ok: 'For a while, yeah. It was cheap and the snacks were close.', bad: 'Did I say that? Let’s not get into the van.' },
  { id: 'letter', kind: 'heart', hook: 'There’s a letter in my wallet I’ve carried for ten years. Anyway.', ask: '{first}, what’s the letter in your wallet?',
    good: 'It’s from a teacher who told me I’d be fine. I wasn’t fine for a long time. But I kept it, and one day I was. I read it before every big thing. I read it in your car park.', ok: 'Just a note from someone who believed in me. It matters more than it should.', bad: 'That’s mine. Sorry. Some things stay in the wallet.' },
  { id: 'rival', kind: 'wild', hook: 'I had a rival once. A real one. We don’t talk about Gary.', ask: 'I have to ask. Who is Gary?',
    good: 'Gary sold the same thing as me, at the same market, for six years. We hated each other. Now he’s my business partner and the best friend I’ve got. Don’t tell him I said that.', ok: 'Gary is a man with a booth and opinions. We’re fine now.', bad: 'Nope. Gary is not a topic.' },
  { id: 'fail', kind: 'heart', hook: 'My first launch failed so badly it made the local news. In a bad way.', ask: 'You can’t drop that and move on. What happened with the launch?',
    good: 'Nobody came. Not one person. I cried in a storage cupboard. Then a cleaner told me her son loved what I made, and I went back the next day. That cleaner is why I’m here.', ok: 'It flopped. I learned a lot. Mostly about flopping.', bad: 'Old news. Literally. Let’s skip it.' },
  { id: 'twin', kind: 'funny', hook: 'People confuse me with my twin all the time. I don’t have a twin.', ask: 'Hold on. People think you have a twin?',
    good: 'There’s a man three towns over who looks exactly like me. We met once by accident at a petrol station and just stared at each other. Now we send each other birthday cards. It’s the strangest friendship I have.', ok: 'Some guy looks like me. It’s weird. We’re cool.', bad: 'It’s not that interesting, honestly.' },
  { id: 'mountain', kind: 'wild', hook: 'The night I got stuck on a mountain changed everything, but I don’t really tell that one.', ask: 'Tell me about the night on the mountain.',
    good: 'Twelve hours in a snow hole with a granola bar and a stranger. We talked all night so we wouldn’t sleep. By sunrise I’d decided to quit my job. He became my first customer.', ok: 'Got lost, got cold, got found. Changed my priorities.', bad: 'I’d rather keep that one for myself.' },
  { id: 'gran', kind: 'heart', hook: 'Everything I know about this, I learned from my grandmother. She was terrifying.', ask: 'I need to know about your terrifying grandmother.',
    good: 'Five foot nothing and scared of no one. She’d make me redo homework in pen so I couldn’t hide mistakes. Every time I want to cut a corner I hear her say “in pen”. It’s on the wall of my office now. In pen.', ok: 'She was strict and brilliant. I miss her.', bad: 'She was great. That’s all I’ll say.' },
  { id: 'audition', kind: 'funny', hook: 'I once auditioned for something by accident. I was just looking for the toilets.', ask: 'How do you audition by accident?',
    good: 'Wrong door. A woman said “you’re late, go”, so I went. I sang the only song I knew, which was an advert jingle. I didn’t get the part. I got the advert. Ran for two years.', ok: 'Wrong room, long story, I sang a jingle. It worked out.', bad: 'It was embarrassing enough the first time.' },
  { id: 'bet', kind: 'wild', hook: 'This whole career started because I lost a bet.', ask: 'Okay, what was the bet?',
    good: 'My brother bet me I couldn’t last thirty days doing this. Day thirty-one I realised I didn’t want to stop. He still thinks he won. Technically he did. I owe him a lot of pizza.', ok: 'A stupid bet with my brother. I lost. Then I kind of won.', bad: 'I’m not proud of the bet.' },
  { id: 'fan', kind: 'heart', hook: 'There’s one fan who’s been at every single thing I’ve done. Every one.', ask: 'Who’s the fan who never misses?',
    good: 'An older man called Walter. Front row, every time, for nine years. Last year I found out he drives four hours each way. I bought him a better car seat. He said it was “adequate”. I love Walter.', ok: 'A guy called Walter. He’s always there. It means a lot.', bad: 'I’d rather not put him on the spot.' },
  { id: 'job', kind: 'funny', hook: 'My worst job was dressing up as a giant sandwich. I was a very good sandwich.', ask: 'Talk to me about the sandwich years.',
    good: 'Eight months as a six-foot club sandwich outside a deli. A kid asked if I was sad. I said, “I’m bread, I don’t have feelings.” Somehow that’s still the best review I’ve ever had.', ok: 'Sandwich costume. Hot. Humbling. Character-building.', bad: 'Let’s leave the sandwich in the past.' },
  { id: 'storm', kind: 'wild', hook: 'I made my biggest decision during a power cut. Long story.', ask: 'What happened in the power cut?',
    good: 'Whole street went dark. I sat on the floor with a candle and wrote down everything I wanted. Three things. I’ve done two. The third is a secret, but it involves a boat.', ok: 'Lights went out, I made a list. Still working through it.', bad: 'Just a power cut. Nothing to see.' },
  { id: 'mistake', kind: 'heart', hook: 'I made a mistake once that I still think about every week.', ask: 'What’s the mistake you can’t let go of?',
    good: 'I didn’t call someone back. I thought there’d be time. Now I call everyone back, even the wrong numbers. Especially the wrong numbers. Some of them are lovely.', ok: 'I missed something important once. I try not to now.', bad: 'Some things you keep. Sorry.' },
  { id: 'parrot', kind: 'funny', hook: 'My parrot has more followers than me. It’s a whole thing.', ask: 'I’m sorry, your parrot has a following?',
    good: 'Biscuit says one word: “Rubbish.” He says it at the telly, at the news, at me. People love it. He’s got a sponsorship offer. I don’t.', ok: 'He says “rubbish” at everything. The internet loves him.', bad: 'Let’s not make this about the bird.' },
  { id: 'road', kind: 'wild', hook: 'I once drove the wrong way across the whole country. On purpose, sort of.', ask: 'Why did you drive across the country the wrong way?',
    good: 'I flipped a coin at every junction for a week. Ended up in a fishing town I’d never heard of, met the people who funded my first project, and learned to gut a fish. Only one of those was useful.', ok: 'Coin flips at every junction. Ended up somewhere great.', bad: 'That trip is a blur. Next question.' },
  { id: 'kid', kind: 'heart', hook: 'The best advice I ever got was from a nine-year-old.', ask: 'What did the nine-year-old tell you?',
    good: 'I was doing a school visit, all nervous, and a kid put her hand up and said, “Why do you look scared if you like it?” I didn’t have an answer. I’ve tried to look like I like it ever since.', ok: 'A kid asked why I looked scared doing what I love. Fair point.', bad: 'Ha. That’s a long one. Another time.' },
]
export const ARC_BY_ID = new Map(ARCS.map((a) => [a.id, a]))

/** Real people: a neutral "passion" thread about a topic from their public work. No biography. */
export const PASSION = {
  hook: ['Honestly, {t} is the thing I could talk about all night.', 'If you ever want to lose me for an hour, just say “{t}”.'],
  ask: ['You lit up when {t} came up. Why does it still grab you?', 'Let’s spend some time on {t}. What keeps pulling you back to it?'],
  good: ['That’s the stuff that keeps me curious. The more I learn about {t}, the less I feel like I know.', 'You get it. {t} is where I have the most fun.'],
  ok: ['It’s just something I enjoy. Hard to explain.', 'It’s been a big part of what I do.'],
  bad: ['Maybe another time. I’d rather keep it light today.'],
}

/** A follow-up rides the last good answer. */
export const FOLLOW_ASK = [
  'Hang on, go back to that. What happened next?',
  'You can’t just say that and move on. Keep going.',
  'Stay there for a second. Why did that matter so much?',
  'That’s the bit I want. Tell me more about that.',
  'Wait, I want to hear the rest of that one.',
]
export const FOLLOW_REPLY = {
  good: ['Okay, fine. Here’s the part I usually leave out.', 'Nobody ever asks the second question. Alright.', 'Since you asked twice, I’ll tell you properly.'],
  ok: ['There’s not a lot more to it, but sure.', 'Well, that’s roughly it, but okay.'],
  bad: ['I think I said all I want to say about that.', 'We’re going in circles a bit.'],
}

/** A recovery steadies things after a flop. Safe, small, and it rebuilds trust. */
export const RECOVER_ASK = [
  'Fair enough. Let’s back up. What got you into {t} in the first place?',
  'I came in too hot there. Tell me about your week.',
  'Let me try that again. What are you proudest of lately?',
  'Okay, reset. What’s something you’re excited about right now?',
]
export const RECOVER_REPLY = ['Ha. Okay, yeah. I can talk about that.', 'Thanks. That’s an easier one. Let me think.', 'Sure. That I’m happy to talk about.']

/**
 * Read-the-room cues: what you notice, not what to do. Usually they point at the move that will land,
 * sometimes at the second-best one, and they never mention follow-ups or stories.
 */
export const CUES: Record<QRMove, string[]> = {
  warm: ['They keep mentioning the people who helped them.', 'Their voice softened on that last answer.', 'They brought a photo and keep glancing at it.', 'They’re leaning in, relaxed, almost chatty.'],
  tough: ['They keep half-smiling like they’re waiting for a fight.', 'They just dismissed their critics a little too fast.', 'They’re sitting forward, arms crossed, ready.', 'They sound very sure of themselves.'],
  play: ['They laughed at the intro music.', 'They keep cracking little jokes off-mic.', 'They’re fidgeting with the mic stand, grinning.', 'They did a voice when they said hello.'],
  ideas: ['They keep staring out the window, somewhere far away.', 'They used the word “future” twice already.', 'They paused for a long time before the last answer.', 'They keep zooming out when you ask about specifics.'],
  digging: ['They brought notes. Real ones, with numbers.', 'They corrected a small detail in your intro.', 'They keep explaining how things actually work.', 'Their eyes lit up at a technical word.'],
}
/** What they visibly dislike (a warning, not an instruction). */
export const WARN: Record<QRMove, string> = {
  warm: 'They tensed up when the green room got personal.',
  tough: 'They flinched when a producer mentioned critics.',
  play: 'They didn’t laugh at your opening joke.',
  ideas: 'They rolled their eyes at the word “vision” earlier.',
  digging: 'They glazed over during the sound check numbers.',
}
export const STORY_CUE = 'There’s something they keep almost saying.'

/** Openers: the first thing a guest says when the red light comes on. */
export const REAL_OPENERS = ['Thanks for having me. Let’s do it.', 'Good to be here. I’ve heard good things about the show.', 'Alright, let’s have a conversation.', 'Happy to be here. Fire away.']
export const RETURN_OPENERS = ['Back again! Last time we ended up on {t}. I’ve been thinking about it since.', 'Round two. I told everyone about our last episode.', 'I came back because the last one was the most fun I’ve had on a mic.']
export const REFERRAL_OPENERS = ['{ref} told me I had to do this show. So here I am.', '{ref} wouldn’t stop talking about you. No pressure.', 'Okay, {ref} said you’re the real deal. Prove it.']

/** The Legend's final interview: your track record matters. {best} = your best episode's guest. */
export const LEGEND_CALLBACK_ASK = ['Before we start: did you hear my episode with {best}?', 'People keep bringing up my episode with {best}. Can I tell you about it?']
export const LEGEND_CALLBACK_REPLY = {
  good: ['The {best} episode? Yeah. People sent me that clip. That’s a big part of why you’re sitting here.', 'I heard about the {best} one. That’s the kind of conversation I like.'],
  ok: ['I think someone mentioned that one to me. Cool.', 'Yeah, I heard bits of it.'],
  bad: ['I didn’t catch that one, honestly.', 'I don’t really listen to other shows, man.'],
}

/** Studio levels by listeners: the room grows with the show. Art: studios/level-N. */
export const STUDIO_LEVELS: { at: number; name: string }[] = [
  { at: 0, name: 'Spare bedroom' },
  { at: 4_000, name: 'Garage studio' },
  { at: 20_000, name: 'Downtown loft' },
  { at: 60_000, name: 'Proper studio' },
  { at: 140_000, name: 'Skyline studio' },
  { at: 280_000, name: 'Network studio' },
  { at: 450_000, name: 'Flagship studio' },
]
export function studioLevel(listeners: number): number {
  let lv = 1
  STUDIO_LEVELS.forEach((s, i) => { if (listeners >= s.at) lv = i + 1 })
  return lv
}

/** Flavour for the live chat ticker in the studio (UI only). */
export const CHAT: Record<'good' | 'ok' | 'bad' | 'clip' | 'story', string[]> = {
  good: ['🔥🔥🔥', 'this is gold', 'ok this is good', 'no way 😭', 'great question', 'LOL', 'subscribed'],
  ok: ['👍', 'solid', 'go on…', 'interesting', 'hmm', 'fair'],
  bad: ['awkward 😬', 'skip', 'yikes', 'uhhh', 'oof', 'cringe'],
  clip: ['🎬 CLIP THAT', 'going viral rn', 'sending this to everyone', '🔥 CLIP 🔥'],
  story: ['WAIT WHAT', '😭😭😭', 'best story ever', 'I’m crying'],
}
